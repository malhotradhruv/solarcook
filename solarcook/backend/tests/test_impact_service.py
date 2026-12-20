"""Unit and integration tests for Biomass, Carbon & Health Impact Engine and SQLite persistence (Phase 4).

Tests thermodynamic-to-biomass conversion formulas, SQLite WAL persistence across sessions,
seed behavior on empty database, CRUD meal operations, and community scaling linearity (1 to 1,000 households).
"""

import os
import pytest
from fastapi.testclient import TestClient

from constants import (
    CO2_KG_PER_KG_FIREWOOD,
    FIREWOOD_LOWER_HEATING_VALUE_J_KG,
    PM25_GRAMS_PER_KG_FIREWOOD,
    TRADITIONAL_STOVE_EFFICIENCY,
)
from database import get_db_connection, init_db, set_db_path
from main import app
from services.impact_service import (
    calculate_community_projection,
    calculate_meal_impact,
    delete_logged_meal,
    get_ledger_totals,
    get_logged_meals,
)

client = TestClient(app)


@pytest.fixture(autouse=True)
def setup_isolated_test_database(tmp_path):
    """Ensure every test runs against an isolated temporary SQLite database."""
    test_db = str(tmp_path / "test_meals.db")
    set_db_path(test_db)
    init_db(test_db)
    yield test_db
    # Clean up connection if any remains
    set_db_path(os.path.join(os.path.dirname(__file__), "..", "meals.db"))


# ==============================================================================
# 1. Thermodynamic-to-Biomass & Emission Conversion Physics Tests
# ==============================================================================


def test_energy_to_biomass_conversion_exact():
    """Verify exact formula: firewood_kg = Q_MJ / (0.15 * 16.0) = Q_MJ / 2.4."""
    # Given an exact useful energy Q = 2.4 MJ = 2400 kJ:
    # E_biomass = 2.4 / 0.15 = 16.0 MJ
    # Firewood saved = 16.0 / 16.0 = 1.0 kg exactly!
    impact = calculate_meal_impact(
        dish_id="rice",
        food_mass_kg=1.0,
        useful_thermal_energy_kj=2400.0,
    )

    assert pytest.approx(impact.useful_thermal_energy_mj, rel=1e-4) == 2.4
    assert pytest.approx(impact.firewood_saved_kg, rel=1e-4) == 1.0
    assert pytest.approx(impact.co2_avoided_kg, rel=1e-4) == 1.65  # 1.0 * 1.65
    assert pytest.approx(impact.pm25_avoided_g, rel=1e-4) == 8.5  # 1.0 * 8.5
    assert impact.who_daily_pm25_budgets_spared > 0.0
    assert impact.mature_trees_preserved_annual_equiv > 0.0


def test_meal_impact_automatic_sensible_heat():
    """Verify sensible heating calculation when useful_thermal_energy_kj is omitted."""
    # Rice preset: Cp = 3600 J/kg*K, duration = 90 min
    # m = 1.2 kg, Delta T = 75 K, maintenance = 1 + 0.25*(90/60) = 1.375
    # Q_joules = 1.2 * 3600 * 75 * 1.375 = 445,500 J = 445.5 kJ = 0.4455 MJ
    impact = calculate_meal_impact(
        dish_id="rice",
        food_mass_kg=1.2,
        duration_min=90,
    )

    expected_q_kj = 445.5
    expected_q_mj = 0.4455
    expected_firewood = expected_q_mj / (TRADITIONAL_STOVE_EFFICIENCY * (FIREWOOD_LOWER_HEATING_VALUE_J_KG / 1e6))
    expected_co2 = expected_firewood * CO2_KG_PER_KG_FIREWOOD
    expected_pm25 = expected_firewood * PM25_GRAMS_PER_KG_FIREWOOD

    assert pytest.approx(impact.useful_thermal_energy_kj, abs=1e-1) == expected_q_kj
    assert pytest.approx(impact.firewood_saved_kg, abs=1e-3) == expected_firewood
    assert pytest.approx(impact.co2_avoided_kg, abs=1e-3) == expected_co2
    assert pytest.approx(impact.pm25_avoided_g, abs=1e-2) == expected_pm25


# ==============================================================================
# 2. Database Persistence & Startup Seeding Tests
# ==============================================================================


def test_initial_db_seeding():
    """Verify that an empty database is seeded on startup with 3 baseline verified meals."""
    meals, count = get_logged_meals(limit=10)
    assert count == 3
    assert len(meals) == 3

    dishes = {m.dish_id for m in meals}
    assert dishes == {"rice", "vegetables", "bread"}

    totals = get_ledger_totals()
    assert totals.total_meals_logged == 3
    assert totals.total_firewood_saved_kg > 0.0
    assert totals.total_co2_avoided_kg > 0.0


def test_meal_logging_persistence_across_sessions(setup_isolated_test_database):
    """Verify POST /api/meals/log inserts a row that persists across connection re-openings."""
    payload = {
        "dish_id": "cake",
        "location_name": "Bengaluru, India",
        "food_mass_kg": 1.5,
        "duration_min": 120,
        "peak_temp_c": 170.0,
        "thermal_efficiency_pct": 38.0,
        "useful_thermal_energy_kj": 650.0,
        "notes": "Moist sponge cake baked under stable solar flux",
    }

    response = client.post("/api/meals/log", json=payload)
    assert response.status_code == 201
    data = response.json()
    new_meal_id = data["meal"]["id"]

    assert data["meal"]["dish_id"] == "cake"
    assert data["meal"]["food_mass_kg"] == 1.5
    assert data["meal"]["firewood_saved_kg"] > 0.0
    assert data["ledger_totals"]["total_meals_logged"] == 4

    # Close and re-open database connection to verify physical disk persistence
    test_db = setup_isolated_test_database
    with get_db_connection(test_db) as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM logged_meals WHERE id = ?;", (new_meal_id,))
        row = cursor.fetchone()
        assert row is not None
        assert row["dish_id"] == "cake"
        assert row["food_mass_kg"] == 1.5


def test_get_meals_list_endpoint():
    """Verify GET /api/meals pagination and count."""
    response = client.get("/api/meals?limit=2")
    assert response.status_code == 200
    data = response.json()
    assert data["count"] == 3
    assert len(data["meals"]) == 2


def test_delete_meal_lifecycle():
    """Verify DELETE /api/meals/{meal_id} deletes record and returns 404 subsequently."""
    # Initial count is 3
    response_del = client.delete("/api/meals/1")
    assert response_del.status_code == 200
    assert response_del.json()["status"] == "deleted"

    # Subsequent deletion must return 404
    response_del2 = client.delete("/api/meals/1")
    assert response_del2.status_code == 404

    # Verify count decremented
    meals, count = get_logged_meals(limit=10)
    assert count == 2
    assert 1 not in {m.id for m in meals}


# ==============================================================================
# 3. Community-Scale Impact Projections & Linearity
# ==============================================================================


def test_community_projection_scaling_linearity():
    """Verify changing households=1 to households=1000 scales projections exactly 1000x."""
    proj_1, _ = calculate_community_projection(households=1)
    proj_1000, curve = calculate_community_projection(households=1000)

    # Community meals scaling
    assert proj_1.annual_community_meals == 390
    assert proj_1000.annual_community_meals == 390_000
    assert proj_1000.annual_community_meals == proj_1.annual_community_meals * 1000

    # Firewood saved scaling (within rounding tolerance)
    assert pytest.approx(proj_1000.annual_firewood_saved_kg, rel=1e-2) == proj_1.annual_firewood_saved_kg * 1000
    assert pytest.approx(proj_1000.annual_co2_avoided_kg, rel=1e-2) == proj_1.annual_co2_avoided_kg * 1000
    assert pytest.approx(proj_1000.annual_pm25_avoided_kg, rel=1e-2) == proj_1.annual_pm25_avoided_kg * 1000

    # Verify scaling curve has 6 standard points [1, 10, 50, 100, 500, 1000]
    assert len(curve) == 6
    assert [pt.households for pt in curve] == [1, 10, 50, 100, 500, 1000]
    assert curve[0].households == 1
    assert curve[-1].households == 1000
    assert curve[-1].annual_firewood_saved_tonnes > curve[0].annual_firewood_saved_tonnes


def test_get_impact_summary_endpoint():
    """Verify GET /api/impact/summary endpoint with households query param."""
    response = client.get("/api/impact/summary?households=50")
    assert response.status_code == 200
    data = response.json()

    assert "ledger_totals" in data
    assert "community_projection" in data
    assert "scaling_curve" in data
    assert "recent_meals" in data

    assert data["community_projection"]["households_count"] == 50
    assert data["community_projection"]["annual_community_meals"] == 50 * 390
    assert len(data["scaling_curve"]) == 6
    assert len(data["recent_meals"]) <= 10
