"""Unit and integration tests for SolarCook Thermal Physics Engine & Meal Scheduler (Phase 3).

Validates thermodynamic formulas, benchmark calibration against Silva et al. (2025),
downsampled series dimensions, sliding-window meal scheduler, cloud-interruption survival,
and FastAPI endpoints.
"""

from typing import List
import numpy as np
import pytest
from fastapi.testclient import TestClient

from constants import (
    APERTURE_AREA_M2,
    DEFAULT_STEEL_MASS_KG,
    DISH_PRESETS,
    SAFE_COOKING_THRESHOLD_C,
    STANDARD_TEST_DURATION_SEC,
)
from main import app
from schemas.thermal import ThermalSandboxRequest
from services.thermal_engine import (
    calculate_conductive_loss_u,
    calculate_lumped_capacitance,
    calculate_overall_heat_loss,
    calculate_sandbox_telemetry,
    compute_thermal_efficiency,
    compute_useful_energy_kj,
    generate_reference_viseu_weather,
    get_benchmark_comparison_data,
    run_transient_thermal_simulation,
)

client = TestClient(app)


# ==============================================================================
# 1. Standardized Thermal Efficiency & Heat Loss Decomposition
# ==============================================================================


def test_compute_thermal_efficiency_exact():
    """Verify eta = (m * Cp * Delta_T) / (A0 * t * I) against exact hand calculation.

    For m = 1.0 kg, Cp = 3900 J/(kg*K), Delta_T = 50.0 K,
    A0 = 0.72 m^2, t = 3600 s, I = 750 W/m^2:
        Numerator: 1.0 * 3900 * 50.0 = 195,000 J
        Denominator: 0.72 * 3600 * 750 = 1,944,000 J
        eta = 195,000 / 1,944,000 = 0.10030864... (~10.03%)
    """
    m = 1.0
    cp = 3900.0
    delta_t = 50.0
    irradiance = 750.0
    duration = 3600

    expected_eta = (m * cp * delta_t) / (APERTURE_AREA_M2 * duration * irradiance)
    actual_eta = compute_thermal_efficiency(
        food_mass_kg=m,
        specific_heat_j_kgk=cp,
        delta_t_c=delta_t,
        irradiance_wm2=irradiance,
        duration_sec=duration,
    )

    assert pytest.approx(actual_eta, rel=1e-5) == expected_eta
    assert pytest.approx(actual_eta, rel=1e-3) == 0.1003


def test_compute_useful_energy_kj():
    """Verify sensible heat energy Q = m * Cp * Delta_T in kJ."""
    m = 1.2
    cp = 3600.0  # Steamed rice
    delta_t = 65.0  # 25 C to 90 C

    expected_q = (1.2 * 3600.0 * 65.0) / 1000.0  # 280.8 kJ
    actual_q = compute_useful_energy_kj(m, cp, delta_t)
    assert pytest.approx(actual_q, rel=1e-3) == expected_q


def test_heat_loss_decomposition_30_percent_reduction():
    """Verify 5 cm rock wool achieves exact 30.0% conductive heat-loss reduction over conventional."""
    # Conductive loss at 5 cm (0.05 m)
    u_cond_5cm = calculate_conductive_loss_u(0.05)
    assert pytest.approx(u_cond_5cm, rel=1e-3) == 1.26

    # Overall heat loss at 5 cm rock wool under calm wind (v <= 1.5 m/s)
    u_opt_calm = calculate_overall_heat_loss(insulation_thickness_m=0.05, wind_speed_ms=1.2, is_optimized=True)
    assert pytest.approx(u_opt_calm, rel=1e-3) == 2.94

    # Baseline conventional overall heat loss
    u_conv_calm = calculate_overall_heat_loss(insulation_thickness_m=0.05, wind_speed_ms=1.0, is_optimized=False)
    assert pytest.approx(u_conv_calm, rel=1e-3) == 4.20

    # 30% reduction assertion
    loss_reduction = (u_conv_calm - u_opt_calm) / u_conv_calm
    assert pytest.approx(loss_reduction, rel=1e-3) == 0.30


# ==============================================================================
# 2. Silva et al. (2025) Benchmark Reproduction & Viseu Reference Curve
# ==============================================================================


def test_benchmark_reproduction_viseu_clear_sky():
    """Verify peak temp reaches 175-185 C, retention >100 C is >= 3.0 h, and efficiency is ~38%."""
    ref_weather = generate_reference_viseu_weather()

    hourly_pts, high_res_pts, metrics, schedule = run_transient_thermal_simulation(
        hourly_irradiance=ref_weather["irradiance_wm2"],
        hourly_ambient_temp=ref_weather["ambient_temp_c"],
        hourly_wind_speed=ref_weather["wind_speed_ms"],
        hourly_cloud_cover=ref_weather["cloud_cover_pct"],
        dish_id="rice",
        insulation_thickness_cm=5.0,
        steel_mass_kg=5.0,
        simulate_cloud_drop=False,
    )

    # 1. Downsampling dimensions
    assert len(high_res_pts) == 33  # 0 to 480 min at 15-min intervals
    assert len(hourly_pts) == 9  # 09:00 to 17:00 at 60-min intervals
    assert high_res_pts[0].time_label == "09:00"
    assert high_res_pts[-1].time_label == "17:00"
    assert hourly_pts[0].time_label == "09:00"
    assert hourly_pts[-1].time_label == "17:00"

    # 2. Peak temperature benchmark (175-185 C for opt, 145-155 C for conv)
    assert 175.0 <= metrics.optimized_peak_temp_c <= 185.0
    assert 145.0 <= metrics.conventional_peak_temp_c <= 155.0

    # 3. Hours above 100 C safe threshold (>= 3.0 h for opt)
    assert metrics.optimized_hours_above_100c >= 3.0
    assert metrics.optimized_hours_above_100c > metrics.conventional_hours_above_100c

    # 4. Standardized efficiency eta (~38% vs ~25%)
    assert pytest.approx(metrics.optimized_efficiency_pct, abs=1.5) == 38.0
    assert pytest.approx(metrics.conventional_efficiency_pct, abs=1.5) == 25.0

    # 5. Stability bands under clouds
    assert metrics.optimized_stability_band_c < metrics.conventional_stability_band_c


def test_steel_mass_monotonic_retention_and_damping():
    """Verify increasing steel mass from 0 to 10 kg monotonically increases retention and dampens swings."""
    ref_weather = generate_reference_viseu_weather()

    steel_masses = [0.0, 2.5, 5.0, 7.5, 10.0]
    retention_hours = []

    for sm in steel_masses:
        _, _, metrics, _ = run_transient_thermal_simulation(
            hourly_irradiance=ref_weather["irradiance_wm2"],
            hourly_ambient_temp=ref_weather["ambient_temp_c"],
            hourly_wind_speed=ref_weather["wind_speed_ms"],
            hourly_cloud_cover=ref_weather["cloud_cover_pct"],
            dish_id="rice",
            insulation_thickness_cm=5.0,
            steel_mass_kg=sm,
            simulate_cloud_drop=False,
        )
        retention_hours.append(metrics.optimized_hours_above_100c)

    # Monotonicity check: retention hours above 100 C should be non-decreasing
    for idx in range(len(retention_hours) - 1):
        assert retention_hours[idx + 1] >= retention_hours[idx] - 0.05


def test_cloud_drop_survival_90min_rice_window():
    """Verify with simulate_cloud_drop=True, Optimized survives >= 100 C while Conventional dips < 100 C."""
    ref_weather = generate_reference_viseu_weather()

    _, _, _, schedule = run_transient_thermal_simulation(
        hourly_irradiance=ref_weather["irradiance_wm2"],
        hourly_ambient_temp=ref_weather["ambient_temp_c"],
        hourly_wind_speed=ref_weather["wind_speed_ms"],
        hourly_cloud_cover=ref_weather["cloud_cover_pct"],
        dish_id="rice",  # 90-minute dish
        insulation_thickness_cm=5.0,
        steel_mass_kg=5.0,
        simulate_cloud_drop=True,
    )

    # Optimized oven must survive the cloud drop
    assert schedule.is_cookable is True
    assert schedule.best_window is not None
    assert schedule.cloud_survival_verdict.survives_cloud_drop is True
    assert schedule.cloud_survival_verdict.min_temp_during_window_c >= SAFE_COOKING_THRESHOLD_C

    # Conventional oven should fail or have lower temperature
    assert schedule.conventional_oven_succeeds is False


# ==============================================================================
# 3. Sandbox Telemetry & Benchmark Comparison Endpoints
# ==============================================================================


def test_thermal_sandbox_telemetry_stateless():
    """Verify POST /api/thermal/sandbox returns accurate instantaneous thermodynamic telemetry."""
    req_data = {
        "food_mass_kg": 1.2,
        "specific_heat_j_kgk": 3600.0,
        "irradiance_wm2": 800.0,
        "ambient_temp_c": 28.0,
        "wind_speed_ms": 2.0,
        "insulation_thickness_cm": 5.0,
        "steel_mass_kg": 5.0,
    }
    response = client.post("/api/thermal/sandbox", json=req_data)
    assert response.status_code == 200
    res = response.json()

    assert pytest.approx(res["thermal_efficiency_pct"], abs=2.0) == 38.0
    assert pytest.approx(res["conductive_loss_reduction_pct"], abs=1.0) == 30.0
    assert pytest.approx(res["fluctuation_dampening_pct"], abs=1.0) == 40.0
    assert res["predicted_peak_temp_c"] > 165.0
    assert res["useful_energy_kj"] > 500.0
    assert "heat_balance_breakdown_watts" in res
    hb = res["heat_balance_breakdown_watts"]
    assert hb["solar_input_w"] > 0
    assert hb["top_glazing_loss_w"] > 0
    assert hb["conductive_wall_loss_w"] > 0


def test_benchmark_comparison_endpoint():
    """Verify GET /api/thermal/benchmark-comparison returns Silva et al. (2025) validation table."""
    response = client.get("/api/thermal/benchmark-comparison")
    assert response.status_code == 200
    data = response.json()

    assert "Silva et al. (2025)" in data["reference_source"]
    metrics_dict = {m["metric_name"]: m for m in data["metrics"]}

    assert "Peak Stagnation Temperature" in metrics_dict
    assert "180.0 °C" in metrics_dict["Peak Stagnation Temperature"]["optimized_value"]
    assert "150.0 °C" in metrics_dict["Peak Stagnation Temperature"]["conventional_value"]

    assert "Peak Thermal Efficiency (η)" in metrics_dict
    assert "38.0 %" in metrics_dict["Peak Thermal Efficiency (η)"]["optimized_value"]
    assert "25.0 %" in metrics_dict["Peak Thermal Efficiency (η)"]["conventional_value"]

    assert "Thermal Retention (>100°C)" in metrics_dict
    assert "3.2 hours" in metrics_dict["Thermal Retention (>100°C)"]["optimized_value"]
    assert "1.5 hours" in metrics_dict["Thermal Retention (>100°C)"]["conventional_value"]


def test_api_thermal_simulate_endpoint_reference():
    """Verify GET /api/thermal/simulate with use_reference_benchmark_profile=True."""
    response = client.get("/api/thermal/simulate?use_reference_benchmark_profile=true&dish_id=rice")
    assert response.status_code == 200
    data = response.json()

    assert "Viseu" in data["location_name"]
    assert len(data["hourly_series"]) == 9
    assert len(data["high_res_series"]) == 33
    assert data["dish"]["id"] == "rice"
    assert data["summary_metrics"]["optimized_peak_temp_c"] >= 175.0
    assert data["meal_schedule"]["is_cookable"] is True
    assert data["meal_schedule"]["best_window"] is not None
