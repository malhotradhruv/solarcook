"""Unit and Integration Tests for SolarCook Constants and FastAPI Endpoints.

Validates experimental benchmarks from Silva et al. (2025), including aperture area,
thermal conductivity, efficiency metrics, dish cooking durations, and API serialization.
"""

import pytest
from fastapi.testclient import TestClient

from constants import (
    APERTURE_AREA_M2,
    CHAMBER_VOLUME_M3,
    COLLECTOR_HEIGHT_M,
    COLLECTOR_LENGTH_M,
    COLLECTOR_WIDTH_M,
    CONDUCTIVE_LOSS_REDUCTION_PCT,
    CONVENTIONAL_BENCHMARK_EFFICIENCY,
    CONVENTIONAL_OVERALL_HEAT_LOSS_U_W_M2K,
    DEFAULT_INSULATION_THICKNESS_M,
    DEFAULT_STEEL_MASS_KG,
    DISH_PRESETS,
    DOUBLE_GLAZING_TRANSMITTANCE,
    FLUCTUATION_DAMPENING_PCT,
    INTERIOR_ABSORPTIVITY,
    OPTICAL_EFFICIENCY_CONVENTIONAL,
    OPTICAL_EFFICIENCY_OPTIMIZED,
    OPTIMIZED_BENCHMARK_EFFICIENCY,
    OPTIMIZED_OVERALL_HEAT_LOSS_U_W_M2K,
    OPTIMIZED_PEAK_TEMP_C,
    PRESET_CITIES,
    ROCK_WOOL_CONDUCTIVITY_W_MK,
    SAFE_COOKING_THRESHOLD_C,
    STANDARD_TEST_DURATION_MIN,
    STANDARD_TEST_DURATION_SEC,
    STEEL_SPECIFIC_HEAT_J_KGK,
    CookingFeasibilityStatus,
    OvenConfiguration,
    get_all_constants_dict,
)
from main import app

client = TestClient(app)


def test_geometry_constants():
    """Verify physical dimensions, aperture area, and chamber volume adhere to Silva et al. (2025)."""
    assert COLLECTOR_LENGTH_M == 1.20
    assert COLLECTOR_WIDTH_M == 0.60
    assert COLLECTOR_HEIGHT_M == 0.45
    # Aperture area: 1.20 * 0.60 = 0.72 m^2
    assert APERTURE_AREA_M2 == 0.72
    assert pytest.approx(COLLECTOR_LENGTH_M * COLLECTOR_WIDTH_M, rel=1e-5) == APERTURE_AREA_M2
    # Chamber volume: 1.20 * 0.60 * 0.45 = 0.324 m^3
    assert CHAMBER_VOLUME_M3 == 0.324
    assert pytest.approx(COLLECTOR_LENGTH_M * COLLECTOR_WIDTH_M * COLLECTOR_HEIGHT_M, rel=1e-5) == CHAMBER_VOLUME_M3


def test_insulation_and_heat_loss():
    """Verify insulation material conductivity and 30% conductive loss reduction."""
    assert ROCK_WOOL_CONDUCTIVITY_W_MK == 0.04
    assert DEFAULT_INSULATION_THICKNESS_M == 0.05
    assert CONDUCTIVE_LOSS_REDUCTION_PCT == 30.0
    assert CONVENTIONAL_OVERALL_HEAT_LOSS_U_W_M2K == 4.20
    assert OPTIMIZED_OVERALL_HEAT_LOSS_U_W_M2K == 2.94
    # Check 30% reduction formula: 4.20 * (1 - 0.30) == 2.94
    expected_optimized_u = CONVENTIONAL_OVERALL_HEAT_LOSS_U_W_M2K * (1.0 - CONDUCTIVE_LOSS_REDUCTION_PCT / 100.0)
    assert pytest.approx(expected_optimized_u, rel=1e-5) == OPTIMIZED_OVERALL_HEAT_LOSS_U_W_M2K


def test_thermal_mass_properties():
    """Verify carbon steel sensible heat storage parameters and damping metric."""
    assert DEFAULT_STEEL_MASS_KG == 5.0
    assert STEEL_SPECIFIC_HEAT_J_KGK == 490.0
    assert FLUCTUATION_DAMPENING_PCT == 40.0


def test_optical_properties():
    """Verify optical transmittance, absorptivity, and effective optical efficiencies."""
    assert DOUBLE_GLAZING_TRANSMITTANCE == 0.82
    assert INTERIOR_ABSORPTIVITY == 0.96
    assert OPTICAL_EFFICIENCY_OPTIMIZED == 0.787
    assert OPTICAL_EFFICIENCY_CONVENTIONAL == 0.684


def test_benchmark_efficiencies_and_temperatures():
    """Verify benchmark efficiencies (38% vs 25%) and thermal retention metrics."""
    assert OPTIMIZED_BENCHMARK_EFFICIENCY == 0.38
    assert CONVENTIONAL_BENCHMARK_EFFICIENCY == 0.25
    assert SAFE_COOKING_THRESHOLD_C == 100.0
    assert OPTIMIZED_PEAK_TEMP_C == 180.0
    assert STANDARD_TEST_DURATION_MIN == 60
    assert STANDARD_TEST_DURATION_SEC == 3600


def test_validated_dish_profiles():
    """Verify all four validated dish durations: Vegetables (60m), Rice (90m), Bread (110m), Cake (120m)."""
    assert len(DISH_PRESETS) == 4
    assert "vegetables" in DISH_PRESETS
    assert "rice" in DISH_PRESETS
    assert "bread" in DISH_PRESETS
    assert "cake" in DISH_PRESETS

    assert DISH_PRESETS["vegetables"].duration_min == 60
    assert DISH_PRESETS["vegetables"].default_mass_kg == 1.0
    assert DISH_PRESETS["vegetables"].min_chamber_temp_c == 100.0

    assert DISH_PRESETS["rice"].duration_min == 90
    assert DISH_PRESETS["rice"].default_mass_kg == 1.2
    assert DISH_PRESETS["rice"].min_chamber_temp_c == 100.0

    assert DISH_PRESETS["bread"].duration_min == 110
    assert DISH_PRESETS["bread"].default_mass_kg == 0.8
    assert DISH_PRESETS["bread"].min_chamber_temp_c == 100.0

    assert DISH_PRESETS["cake"].duration_min == 120
    assert DISH_PRESETS["cake"].default_mass_kg == 1.0
    assert DISH_PRESETS["cake"].min_chamber_temp_c == 100.0


def test_preset_cities():
    """Verify preset geographical cities including Silva et al. (2025) site (Viseu, Portugal)."""
    assert len(PRESET_CITIES) == 3
    assert "bengaluru" in PRESET_CITIES
    assert "delhi" in PRESET_CITIES
    assert "viseu" in PRESET_CITIES

    viseu = PRESET_CITIES["viseu"]
    assert pytest.approx(viseu.latitude, rel=1e-3) == 40.6566
    assert pytest.approx(viseu.longitude, rel=1e-3) == -7.9125
    assert viseu.timezone == "Europe/Lisbon"


def test_enums():
    """Verify operational status and configuration enums."""
    assert CookingFeasibilityStatus.GO.value == "GO"
    assert CookingFeasibilityStatus.CAUTION.value == "CAUTION"
    assert CookingFeasibilityStatus.NO_GO.value == "NO_GO"

    assert OvenConfiguration.OPTIMIZED.value == "OPTIMIZED"
    assert OvenConfiguration.CONVENTIONAL.value == "CONVENTIONAL"


def test_get_all_constants_dict_serialization():
    """Verify serialization dictionary contains all primary sections and matching types."""
    data = get_all_constants_dict()
    assert "geometry" in data
    assert "insulation" in data
    assert "thermal_mass" in data
    assert "optics" in data
    assert "benchmarks" in data
    assert "dish_presets" in data
    assert "preset_cities" in data
    assert "biomass_impact" in data

    assert data["geometry"]["aperture_area_m2"] == 0.72
    assert data["insulation"]["thermal_conductivity_w_mk"] == 0.04
    assert data["benchmarks"]["optimized_benchmark_efficiency"] == 0.38
    assert data["benchmarks"]["conventional_benchmark_efficiency"] == 0.25
    assert data["dish_presets"]["vegetables"]["duration_min"] == 60
    assert data["dish_presets"]["cake"]["duration_min"] == 120


def test_api_health_endpoint():
    """Verify GET /api/health returns HTTP 200 and expected status payload."""
    response = client.get("/api/health")
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["service"] == "SolarCook Thermal & Feasibility Engine"


def test_api_constants_endpoint():
    """Verify GET /api/constants returns HTTP 200 and complete serialized physics dictionary."""
    response = client.get("/api/constants")
    assert response.status_code == 200
    payload = response.json()
    assert payload["geometry"]["aperture_area_m2"] == 0.72
    assert payload["benchmarks"]["optimized_benchmark_efficiency"] == 0.38
    assert payload["benchmarks"]["conventional_benchmark_efficiency"] == 0.25
    assert payload["dish_presets"]["rice"]["duration_min"] == 90
    assert payload["dish_presets"]["bread"]["duration_min"] == 110
    assert payload["preset_cities"]["viseu"]["name"] == "Viseu, Portugal"
