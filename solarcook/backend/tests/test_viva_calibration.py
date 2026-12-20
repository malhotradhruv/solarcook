"""End-to-End Scientific Calibration and Integration Test Suite.

Grounded strictly in the experimental solar box cooker validation study by
Silva et al. (2025) ("Thermal Performance Optimization and Field Validation
of an Advanced Solar Box Cooker with Sensible Heat Storage").

Validates:
1. Viseu summer clear-sky benchmark reproduction (180°C vs 150°C, 38% vs 25% eta,
   3.2 h vs 1.5 h retention, 30% conductive loss reduction, 40% fluctuation damping).
2. All 4 standardized dish profiles scheduling (vegetables 60m, rice 90m, bread 110m, cake 120m).
3. Midday transient cloud drop stress testing with 5 kg sensible steel plate thermal buffering.
4. Complete end-to-end user journey across Weather, Thermal, Sandbox, and Impact engines.
"""

import os
import tempfile
import pytest
from fastapi.testclient import TestClient

from constants import (
    APERTURE_AREA_M2,
    COLLECTOR_LENGTH_M,
    COLLECTOR_WIDTH_M,
    ROCK_WOOL_CONDUCTIVITY_W_MK,
    DEFAULT_INSULATION_THICKNESS_M,
    DEFAULT_STEEL_MASS_KG,
    OPTIMIZED_PEAK_TEMP_C,
    CONVENTIONAL_PEAK_TEMP_C,
    OPTIMIZED_BENCHMARK_EFFICIENCY,
    CONVENTIONAL_BENCHMARK_EFFICIENCY,
    OPTIMIZED_RETENTION_ABOVE_100C_HOURS,
    CONVENTIONAL_RETENTION_ABOVE_100C_HOURS,
    CONDUCTIVE_LOSS_REDUCTION_PCT,
    FLUCTUATION_DAMPENING_PCT,
    PAPER_OPTIMAL_TILT_DEG,
    DISH_PRESETS,
)
from database import get_db_connection, init_db, set_db_path
from main import app


@pytest.fixture(autouse=True)
def isolated_test_db():
    """Create isolated SQLite database for clean integration test execution."""
    fd, path = tempfile.mkstemp(suffix="_viva_test.db")
    os.close(fd)
    set_db_path(path)
    init_db(path)
    yield path
    try:
        if os.path.exists(path):
            os.remove(path)
    except Exception:
        pass


@pytest.fixture
def client():
    """FastAPI TestClient instance."""
    with TestClient(app) as test_client:
        yield test_client


# ==============================================================================
# 1. Viseu Summer Benchmark Reproduction (Silva et al., 2025)
# ==============================================================================

def test_viseu_summer_benchmark_reproduction(client):
    """Verify physical properties and experimental benchmark numbers in Viseu (40.66°N)."""
    # 1. Assert physical geometry and design specifications
    assert COLLECTOR_LENGTH_M * COLLECTOR_WIDTH_M == pytest.approx(APERTURE_AREA_M2, rel=1e-3)
    assert APERTURE_AREA_M2 == 0.72
    assert ROCK_WOOL_CONDUCTIVITY_W_MK == 0.04
    assert DEFAULT_INSULATION_THICKNESS_M == 0.05
    assert DEFAULT_STEEL_MASS_KG == 5.0

    # 2. Assert Viseu summer tilt angle
    # Summer solstice Cooper tilt is |40.66 - 23.45| = 17.21°, empirically rounded to 15-17.5° in paper
    weather_resp = client.get("/api/weather/feasibility?city=viseu&target_date=2026-06-21")
    assert weather_resp.status_code == 200
    weather_data = weather_resp.json()
    tilt = weather_data["tilt_advisory"]["recommended_tilt_deg"]
    assert 15.0 <= tilt <= 17.5, f"Viseu summer tilt {tilt}° out of expected 15-17.5° range"
    assert weather_data["tilt_advisory"]["azimuth_direction"] == "South"

    # 3. Request reference benchmark simulation profile
    sim_resp = client.get(
        "/api/thermal/simulate?city=viseu&use_reference_benchmark_profile=true&dish_id=rice"
    )
    assert sim_resp.status_code == 200
    sim_data = sim_resp.json()
    metrics = sim_data["summary_metrics"]

    # Peak Chamber Temperature: 180°C vs 150°C (tolerance ±3°C)
    assert 177.0 <= metrics["optimized_peak_temp_c"] <= 183.0, (
        f"Optimized peak {metrics['optimized_peak_temp_c']}°C differs from target 180°C"
    )
    assert 147.0 <= metrics["conventional_peak_temp_c"] <= 153.0, (
        f"Conventional peak {metrics['conventional_peak_temp_c']}°C differs from target 150°C"
    )

    # First-Law Thermal Efficiency: 38% vs 25% (tolerance ±1 percentage point)
    assert 37.0 <= metrics["optimized_efficiency_pct"] <= 39.0, (
        f"Optimized eta {metrics['optimized_efficiency_pct']}% differs from target 38%"
    )
    assert 24.0 <= metrics["conventional_efficiency_pct"] <= 26.0, (
        f"Conventional eta {metrics['conventional_efficiency_pct']}% differs from target 25%"
    )

    # Extended Retention Above 100°C: ~3.2 hours (target >= 3.1 h in 15-min discretization) vs ~1.5 hours
    assert 3.1 <= metrics["optimized_hours_above_100c"] <= 3.5, (
        f"Optimized retention {metrics['optimized_hours_above_100c']} h differs from target ~3.2 h"
    )
    assert 1.2 <= metrics["conventional_hours_above_100c"] <= 1.8, (
        f"Conventional retention {metrics['conventional_hours_above_100c']} h differs from ~1.5 h"
    )

    # Conductive Heat-Loss Reduction & Fluctuation Dampening
    assert metrics["conductive_loss_reduction_pct"] == pytest.approx(30.0, abs=1e-1)
    assert metrics["fluctuation_reduction_pct"] == pytest.approx(40.0, abs=1e-1)
    assert 1.0 <= metrics["optimized_stability_band_c"] <= 3.5
    assert metrics["conventional_stability_band_c"] >= 4.0


# ==============================================================================
# 2. All Four Validated Food Profiles Scheduling
# ==============================================================================

@pytest.mark.parametrize(
    "dish_id,expected_duration_min",
    [
        ("vegetables", 60),
        ("rice", 90),
        ("bread", 110),
        ("cake", 120),
    ],
)
def test_all_four_validated_dishes_scheduling(client, dish_id, expected_duration_min):
    """Verify sliding-window scheduler identifies valid >=100°C cooking windows for all recipes."""
    resp = client.get(
        f"/api/thermal/simulate?city=bengaluru&dish_id={dish_id}&use_reference_benchmark_profile=true"
    )
    assert resp.status_code == 200
    data = resp.json()

    schedule = data["meal_schedule"]
    assert schedule["is_cookable"] is True
    assert schedule["dish_duration_min"] == expected_duration_min

    best_window = schedule["best_window"]
    assert best_window is not None
    assert best_window["duration_min"] == expected_duration_min
    assert best_window["min_temp_c"] >= 100.0, (
        f"Dish {dish_id} min window temp {best_window['min_temp_c']}°C dropped below 100°C pasteurization limit"
    )
    assert best_window["mean_temp_c"] >= 120.0
    assert schedule["earliest_valid_window"] is not None


# ==============================================================================
# 3. Live Midday Cloud-Drop Stress Test (5 kg Steel Plate Buffer)
# ==============================================================================

def test_cloud_drop_stress_test_steel_buffering(client):
    """Demonstrate that 5 kg steel plate thermal battery keeps temperature >100°C during cloud drops."""
    resp = client.get(
        "/api/thermal/simulate?city=bengaluru&dish_id=rice&simulate_cloud_drop=true"
    )
    assert resp.status_code == 200
    data = resp.json()

    schedule = data["meal_schedule"]
    verdict = schedule["cloud_survival_verdict"]

    # 1. Optimized oven with 5 kg steel plate survives cloud transient >= 100°C
    assert verdict["survives_cloud_drop"] is True
    assert verdict["verdict_badge"] in ["SURVIVES_PASSING_CLOUDS", "MARGINAL_BUFFER"]
    assert verdict["min_temp_during_window_c"] >= 100.0
    assert verdict["thermal_buffer_margin_c"] >= 0.0

    # 2. Conventional baseline oven (lacking sensible heat storage) fails
    assert schedule["conventional_oven_succeeds"] is False, (
        "Conventional oven should fail (<100°C) during 12:00-13:00 300 W/m^2 cloud drop"
    )


# ==============================================================================
# 4. Full End-to-End User Journey E2E Flow
# ==============================================================================

def test_full_user_journey_e2e(client):
    """Execute complete end-to-end user workflow:
    Weather Feasibility -> Thermal Simulation -> Sandbox Calc -> Log Meal -> Community Scaling.
    """
    # Step 1: Query weather feasibility for Bengaluru
    w_resp = client.get("/api/weather/feasibility?city=bengaluru")
    assert w_resp.status_code == 200
    w_data = w_resp.json()
    assert "cooking_window_hourly" in w_data
    assert len(w_data["cooking_window_hourly"]) == 9
    assert w_data["overall_status"] in ["GO", "CAUTION", "NO-GO"]

    # Step 2: Run thermal transient simulation
    sim_resp = client.get(
        "/api/thermal/simulate?city=bengaluru&dish_id=rice&food_mass_kg=1.2"
    )
    assert sim_resp.status_code == 200
    sim_data = sim_resp.json()
    assert sim_data["summary_metrics"]["optimized_peak_temp_c"] > 100.0
    useful_energy_kj = sim_data["summary_metrics"]["useful_thermal_energy_kj"]
    assert useful_energy_kj > 0

    # Step 3: Run interactive sandbox evaluation with custom slider parameters
    sb_payload = {
        "food_mass_kg": 2.0,
        "specific_heat_j_kgk": 3600.0,
        "irradiance_wm2": 850.0,
        "ambient_temp_c": 30.0,
        "wind_speed_ms": 1.5,
        "insulation_thickness_cm": 6.0,
        "steel_mass_kg": 6.0,
    }
    sb_resp = client.post("/api/thermal/sandbox", json=sb_payload)
    assert sb_resp.status_code == 200
    sb_data = sb_resp.json()
    assert sb_data["thermal_efficiency_pct"] > sb_data["conventional_efficiency_pct"]
    assert sb_data["heat_balance_breakdown_watts"]["net_useful_heating_w"] > 0

    # Step 4: Log completed cooking session to SQLite database
    meal_payload = {
        "dish_id": "rice",
        "location_name": "Bengaluru, India",
        "food_mass_kg": 1.2,
        "duration_min": 90,
        "peak_temp_c": 175.5,
        "thermal_efficiency_pct": 38.0,
        "useful_thermal_energy_kj": useful_energy_kj,
        "notes": "E2E automated integration test session",
    }
    log_resp = client.post("/api/meals/log", json=meal_payload)
    assert log_resp.status_code == 201
    log_data = log_resp.json()
    logged_meal = log_data["meal"]
    assert logged_meal["id"] is not None
    assert logged_meal["firewood_saved_kg"] > 0
    assert logged_meal["co2_avoided_kg"] > 0
    assert logged_meal["pm25_avoided_g"] > 0

    # Step 5: Query impact summary with 500 households community scaling
    imp_resp = client.get("/api/impact/summary?households=500")
    assert imp_resp.status_code == 200
    imp_data = imp_resp.json()
    ledger = imp_data["ledger_totals"]
    proj = imp_data["community_projection"]
    curve = imp_data["scaling_curve"]

    # Verify cumulative totals incremented
    assert ledger["total_meals_logged"] >= 4  # 3 initial demo meals + 1 newly logged meal
    assert ledger["total_firewood_saved_kg"] > 0

    # Verify community scaling at 500 households
    assert proj["households_count"] == 500
    expected_annual_meals = 500 * proj["assumed_solar_meals_per_household_year"]
    assert proj["annual_community_meals"] == expected_annual_meals  # 195,000 meals/yr (390 meals/hh/yr)
    assert proj["annual_firewood_saved_tonnes"] > 0
    assert proj["annual_co2_avoided_tonnes"] > 0

    # Verify scaling curve has all 6 standard household tiers
    assert len(curve) == 6
    households_tiers = [p["households"] for p in curve]
    assert households_tiers == [1, 10, 50, 100, 500, 1000]
