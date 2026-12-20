"""Unit and integration tests for SolarCook Live Weather Ingestion & Tilt API (Phase 2).

Tests Cooper's solar declination and tilt angle calculator, deterministic hourly
feasibility classification, Open-Meteo payload parsing, simulated cloud drop,
and FastAPI endpoints with mocked HTTP clients.
"""

import datetime
from typing import Any, Dict
from unittest.mock import AsyncMock, patch

import httpx
import pytest
from fastapi.testclient import TestClient

from constants import MAX_PRACTICAL_TILT_DEG, MIN_PRACTICAL_TILT_DEG, PRESET_CITIES
from main import app
from services.weather_service import (
    calculate_optimal_tilt,
    classify_hour_feasibility,
    clear_weather_cache,
    get_weather_feasibility,
)

client = TestClient(app)


# Sample 48-hour synthetic Open-Meteo forecast payload for mocking
def generate_mock_open_meteo_payload(base_date: str = "2026-06-21") -> Dict[str, Any]:
    """Generate a realistic 2-day Open-Meteo response with daytime bell curve."""
    timestamps = []
    shortwave = []
    cloud = []
    temp = []
    wind = []

    start = datetime.datetime.fromisoformat(f"{base_date}T00:00:00")
    for hour_idx in range(48):
        dt = start + datetime.timedelta(hours=hour_idx)
        timestamps.append(dt.strftime("%Y-%m-%dT%H:%M"))
        hour = dt.hour

        # Realistic diurnal solar curve (peak ~800 W/m^2 around noon)
        if 6 <= hour <= 18:
            # Solar peak at 13:00
            solar_flux = max(0.0, 850.0 * (1.0 - ((hour - 13) / 6.0) ** 2))
        else:
            solar_flux = 0.0

        shortwave.append(round(solar_flux, 1))
        cloud.append(20.0)  # Clear/scattered (20%)
        temp.append(26.0 + 4.0 * (hour >= 12 and hour <= 16))
        wind.append(2.2)  # Calm wind (2.2 m/s <= 3.0 m/s GO limit)

    return {
        "latitude": 40.66,
        "longitude": -7.91,
        "timezone": "Europe/Lisbon",
        "hourly": {
            "time": timestamps,
            "shortwave_radiation": shortwave,
            "cloud_cover": cloud,
            "temperature_2m": temp,
            "wind_speed_10m": wind,
        },
    }


# ==============================================================================
# 1. Glazing Tilt Calculator Tests
# ==============================================================================


def test_tilt_calculator_viseu_summer():
    """Verify tilt for Viseu (40.66 N) around summer solstice matches Silva et al. (15-17.5 deg South)."""
    # June 21 summer solstice
    viseu_lat = 40.6566
    summer_solstice = datetime.date(2025, 6, 21)
    advisory = calculate_optimal_tilt(latitude=viseu_lat, target_date=summer_solstice)

    # In mid-summer, delta ~ +23.45 deg, raw tilt |40.66 - 23.45| = 17.2 deg
    assert 15.0 <= advisory.recommended_tilt_deg <= 17.5
    assert advisory.azimuth_direction == "South"
    assert advisory.solar_declination_deg > 23.0
    assert advisory.latitude_deg == round(viseu_lat, 4)
    assert "Adapts Silva et al." in advisory.calibration_note


def test_tilt_calculator_bengaluru_november():
    """Verify tilt for Bengaluru (12.97 N) in November (~32-33 deg South)."""
    bengaluru_lat = 12.9716
    nov_date = datetime.date(2025, 11, 20)
    advisory = calculate_optimal_tilt(latitude=bengaluru_lat, target_date=nov_date)

    # In late Nov, delta ~ -19.5 deg, raw tilt |12.97 - (-19.5)| ~ 32.5 to 33.0 deg
    assert 31.0 <= advisory.recommended_tilt_deg <= 34.0
    assert advisory.azimuth_direction == "South"
    assert advisory.solar_declination_deg < -18.0


def test_tilt_calculator_bounds_clamping():
    """Verify clamping to [MIN_PRACTICAL_TILT_DEG, MAX_PRACTICAL_TILT_DEG]."""
    # 1. Equator on equinox: |0.0 - 0.0| = 0.0 deg -> clamped to MIN_PRACTICAL_TILT_DEG (10.0)
    equator_advisory = calculate_optimal_tilt(latitude=0.0, target_date=datetime.date(2025, 3, 21))
    assert equator_advisory.recommended_tilt_deg == MIN_PRACTICAL_TILT_DEG
    assert equator_advisory.azimuth_direction == "Zenith / Flat"

    # 2. Polar latitude (80 N) in winter: |80 - (-23)| = 103 deg -> clamped to MAX_PRACTICAL_TILT_DEG (60.0)
    polar_advisory = calculate_optimal_tilt(latitude=80.0, target_date=datetime.date(2025, 12, 21))
    assert polar_advisory.recommended_tilt_deg == MAX_PRACTICAL_TILT_DEG
    assert polar_advisory.azimuth_direction == "South"

    # 3. Southern hemisphere (Sydney, -33.86 S) in June: delta ~ +23.4 deg -> faces North
    sydney_advisory = calculate_optimal_tilt(latitude=-33.86, target_date=datetime.date(2025, 6, 21))
    assert sydney_advisory.azimuth_direction == "North"
    assert sydney_advisory.recommended_tilt_deg >= 50.0


# ==============================================================================
# 2. Hourly Feasibility Classifier Tests
# ==============================================================================


def test_classify_hour_feasibility_go():
    """Rule 2 verification: (650 W/m², 2.5 m/s, 15% cloud) -> GO."""
    status, within_irr, within_wnd, reason = classify_hour_feasibility(
        irradiance_wm2=650.0,
        cloud_cover_pct=15.0,
        ambient_temp_c=28.0,
        wind_speed_ms=2.5,
    )
    assert status == "GO"
    assert within_irr is True
    assert within_wnd is True
    assert "Optimal" in reason


def test_classify_hour_feasibility_caution_moderate_wind():
    """Rule 3 verification: (650 W/m², 4.2 m/s, 15% cloud) -> CAUTION."""
    status, within_irr, within_wnd, reason = classify_hour_feasibility(
        irradiance_wm2=650.0,
        cloud_cover_pct=15.0,
        ambient_temp_c=28.0,
        wind_speed_ms=4.2,
    )
    assert status == "CAUTION"
    assert within_irr is True
    assert within_wnd is False  # > 3.0 m/s
    assert "Moderate wind" in reason


def test_classify_hour_feasibility_caution_cloud_cover():
    """Rule 3 verification: (600 W/m², 2.0 m/s, 55% cloud) -> CAUTION (thermal mass buffer)."""
    status, within_irr, within_wnd, reason = classify_hour_feasibility(
        irradiance_wm2=600.0,
        cloud_cover_pct=55.0,
        ambient_temp_c=25.0,
        wind_speed_ms=2.0,
    )
    assert status == "CAUTION"
    assert within_irr is True
    assert within_wnd is True
    assert "Intermittent cloud cover" in reason


def test_classify_hour_feasibility_no_go_low_irradiance():
    """Rule 1 verification: (250 W/m², 1.0 m/s, 80% cloud) -> NO-GO (<300 W/m² cutoff)."""
    status, within_irr, within_wnd, reason = classify_hour_feasibility(
        irradiance_wm2=250.0,
        cloud_cover_pct=80.0,
        ambient_temp_c=20.0,
        wind_speed_ms=1.0,
    )
    assert status == "NO-GO"
    assert within_irr is False
    assert within_wnd is True
    assert "Insufficient solar irradiance" in reason


def test_classify_hour_feasibility_no_go_severe_wind():
    """Rule 1 verification: (800 W/m², 6.1 m/s, 5% cloud) -> NO-GO (>5.0 m/s convective loss cutoff)."""
    status, within_irr, within_wnd, reason = classify_hour_feasibility(
        irradiance_wm2=800.0,
        cloud_cover_pct=5.0,
        ambient_temp_c=30.0,
        wind_speed_ms=6.1,
    )
    assert status == "NO-GO"
    assert within_irr is True
    assert within_wnd is False
    assert "Excessive convective cooling" in reason


# ==============================================================================
# 3. Weather Service Async Integration & Simulation Tests
# ==============================================================================


@pytest.mark.asyncio
async def test_get_weather_feasibility_mocked():
    """Verify parsing, exact 9-point cooking window (09:00 to 17:00), and tilt integration."""
    clear_weather_cache()
    mock_payload = generate_mock_open_meteo_payload(base_date="2026-06-21")

    mock_client = AsyncMock(spec=httpx.AsyncClient)
    mock_resp = AsyncMock(spec=httpx.Response)
    mock_resp.status_code = 200
    mock_resp.json.return_value = mock_payload
    mock_client.get.return_value = mock_resp

    response = await get_weather_feasibility(
        latitude=40.6566,
        longitude=-7.9125,
        location_name="Viseu, Portugal",
        target_date=datetime.date(2026, 6, 21),
        simulate_cloud_drop=False,
        client=mock_client,
    )

    assert response.location_name == "Viseu, Portugal"
    assert response.date == "2026-06-21"
    assert response.simulate_cloud_drop is False
    assert len(response.full_day_hourly) == 24

    # Verify strictly 9 points in the cooking window (09:00 to 17:00 inclusive)
    assert len(response.cooking_window_hourly) == 9
    assert response.cooking_window_hourly[0].hour_label == "09:00"
    assert response.cooking_window_hourly[-1].hour_label == "17:00"

    assert response.peak_irradiance_wm2 > 700.0
    assert response.go_hours_count >= 5
    assert response.overall_status == "GO"
    assert response.tilt_advisory.recommended_tilt_deg <= 17.5


@pytest.mark.asyncio
async def test_get_weather_feasibility_simulate_cloud_drop():
    """Verify simulate_cloud_drop reduces irradiance by 55% and raises clouds to 85% at 12:00-13:00."""
    clear_weather_cache()
    mock_payload = generate_mock_open_meteo_payload(base_date="2026-06-21")

    mock_client = AsyncMock(spec=httpx.AsyncClient)
    mock_resp = AsyncMock(spec=httpx.Response)
    mock_resp.status_code = 200
    mock_resp.json.return_value = mock_payload
    mock_client.get.return_value = mock_resp

    resp_normal = await get_weather_feasibility(
        latitude=40.6566,
        longitude=-7.9125,
        target_date=datetime.date(2026, 6, 21),
        simulate_cloud_drop=False,
        client=mock_client,
    )

    # Clear cache to rerun with perturbation
    clear_weather_cache()
    mock_client.get.return_value = mock_resp

    resp_drop = await get_weather_feasibility(
        latitude=40.6566,
        longitude=-7.9125,
        target_date=datetime.date(2026, 6, 21),
        simulate_cloud_drop=True,
        client=mock_client,
    )

    # Locate 12:00 and 13:00 points
    pt_12_normal = next(p for p in resp_normal.cooking_window_hourly if p.hour_label == "12:00")
    pt_12_drop = next(p for p in resp_drop.cooking_window_hourly if p.hour_label == "12:00")

    pt_13_normal = next(p for p in resp_normal.cooking_window_hourly if p.hour_label == "13:00")
    pt_13_drop = next(p for p in resp_drop.cooking_window_hourly if p.hour_label == "13:00")

    # Cloud cover must be 85%
    assert pt_12_drop.cloud_cover_pct == 85.0
    assert pt_13_drop.cloud_cover_pct == 85.0

    # Irradiance should be approximately 45% of original (55% reduction)
    assert pytest.approx(pt_12_drop.irradiance_wm2, rel=1e-2) == round(pt_12_normal.irradiance_wm2 * 0.45, 1)
    assert pytest.approx(pt_13_drop.irradiance_wm2, rel=1e-2) == round(pt_13_normal.irradiance_wm2 * 0.45, 1)

    # High cloud cover triggers CAUTION or NO-GO
    assert pt_12_drop.status in ("CAUTION", "NO-GO")
    assert pt_13_drop.status in ("CAUTION", "NO-GO")


# ==============================================================================
# 4. FastAPI Endpoints Tests
# ==============================================================================


def test_api_weather_cities():
    """Verify GET /api/weather/cities returns all pre-calibrated reference cities."""
    response = client.get("/api/weather/cities")
    assert response.status_code == 200
    cities = response.json()
    assert len(cities) == 3
    city_ids = {c["id"] for c in cities}
    assert city_ids == {"bengaluru", "delhi", "viseu"}

    viseu = next(c for c in cities if c["id"] == "viseu")
    assert pytest.approx(viseu["latitude"], rel=1e-3) == 40.6566
    assert pytest.approx(viseu["longitude"], rel=1e-3) == -7.9125


@patch("services.weather_service.fetch_open_meteo_forecast")
def test_api_weather_feasibility_endpoint(mock_fetch):
    """Verify GET /api/weather/feasibility returns structured feasibility report."""
    clear_weather_cache()
    mock_fetch.return_value = generate_mock_open_meteo_payload(base_date="2026-06-21")

    response = client.get("/api/weather/feasibility?city=viseu&target_date=2026-06-21")
    assert response.status_code == 200
    payload = response.json()

    assert payload["location_name"] == "Viseu, Portugal"
    assert payload["date"] == "2026-06-21"
    assert "tilt_advisory" in payload
    assert len(payload["cooking_window_hourly"]) == 9
    assert len(payload["full_day_hourly"]) == 24
    assert payload["overall_status"] in ("GO", "CAUTION", "NO-GO")


def test_api_weather_feasibility_invalid_city():
    """Verify GET /api/weather/feasibility returns HTTP 400 for unknown city preset."""
    response = client.get("/api/weather/feasibility?city=atlantis")
    assert response.status_code == 400
    detail = response.json()["detail"]
    assert "Unknown city preset 'atlantis'" in detail
