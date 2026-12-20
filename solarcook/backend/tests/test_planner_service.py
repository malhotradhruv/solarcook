"""Unit and integration tests for SolarCook 7-Day Planner & Multi-City Comparison Service (Phase 10)."""

import datetime
from typing import Any, Dict
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

from main import app
from services.planner_service import (
    CANONICAL_COMPARISON_CITIES,
    get_multi_city_comparison,
    get_weekly_cooking_outlook,
)
from services.weather_service import clear_weather_cache

client = TestClient(app)


def generate_mock_7day_payload(base_date: str = "2026-06-21") -> Dict[str, Any]:
    """Generate 7 days (168 hours) of realistic synthetic Open-Meteo hourly weather."""
    timestamps = []
    shortwave = []
    cloud = []
    temp = []
    wind = []

    start = datetime.datetime.fromisoformat(f"{base_date}T00:00:00")
    for hour_idx in range(168):
        dt = start + datetime.timedelta(hours=hour_idx)
        timestamps.append(dt.strftime("%Y-%m-%dT%H:%M"))
        hour = dt.hour
        day_num = hour_idx // 24

        # Day 4 has overcast skies (cloud 75%, peak 320 W/m^2) to test variability
        peak_irr = 320.0 if day_num == 4 else 840.0
        cld_pct = 75.0 if day_num == 4 else 18.0

        if 6 <= hour <= 18:
            solar_flux = max(0.0, peak_irr * (1.0 - ((hour - 13) / 6.0) ** 2))
        else:
            solar_flux = 0.0

        shortwave.append(round(solar_flux, 1))
        cloud.append(cld_pct)
        temp.append(26.0 + 4.0 * (12 <= hour <= 16))
        wind.append(2.3)

    return {
        "latitude": 12.97,
        "longitude": 77.59,
        "timezone": "Asia/Kolkata",
        "hourly": {
            "time": timestamps,
            "shortwave_radiation": shortwave,
            "cloud_cover": cloud,
            "temperature_2m": temp,
            "wind_speed_10m": wind,
        },
    }


def generate_mock_2day_payload(base_date: str = "2026-06-21") -> Dict[str, Any]:
    """Generate 2 days (48 hours) of synthetic Open-Meteo hourly weather."""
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

        if 6 <= hour <= 18:
            solar_flux = max(0.0, 800.0 * (1.0 - ((hour - 13) / 6.0) ** 2))
        else:
            solar_flux = 0.0

        shortwave.append(round(solar_flux, 1))
        cloud.append(20.0)
        temp.append(27.0 + 3.0 * (12 <= hour <= 16))
        wind.append(2.0)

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


@pytest.fixture(autouse=True)
def reset_cache():
    clear_weather_cache()
    yield
    clear_weather_cache()


@pytest.mark.asyncio
async def test_weekly_cooking_outlook_aggregation():
    """Verify 7-day outlook yields exactly 7 days with thermal and dish predictions."""
    mock_payload = generate_mock_7day_payload("2026-06-21")

    with patch("services.planner_service.fetch_open_meteo_forecast", return_value=mock_payload):
        res = await get_weekly_cooking_outlook(
            latitude=12.97,
            longitude=77.59,
            location_name="Bengaluru, India",
        )

        assert res.location_name == "Bengaluru, India"
        assert res.latitude == 12.97
        assert len(res.days) == 7
        assert res.total_cookable_days >= 5

        # First day should be clear and have cookable dishes
        day0 = res.days[0]
        assert day0.overall_status in ("GO", "CAUTION")
        assert day0.predicted_peak_temp_c >= 120.0
        assert "rice" in day0.cookable_dishes
        assert len(day0.cookable_dishes) >= 1
        assert "min" in day0.best_dish_recommendation


@pytest.mark.asyncio
async def test_multi_city_comparison_concurrent():
    """Verify concurrent evaluation of Bengaluru, Delhi, and Viseu (Study Site)."""
    mock_2day = generate_mock_2day_payload("2026-06-21")

    with patch("services.planner_service.fetch_open_meteo_forecast", return_value=mock_2day):
        res = await get_multi_city_comparison(
            dish_id="rice",
            simulate_cloud_drop=False,
        )

        assert res.selected_dish_id == "rice"
        assert len(res.cities) == 3

        city_ids = [c.city_id for c in res.cities]
        assert "bengaluru" in city_ids
        assert "delhi" in city_ids
        assert "viseu" in city_ids

        # Check merged chart series has 9 hourly points (09:00 - 17:00)
        assert len(res.merged_hourly_chart) == 9
        first_pt = res.merged_hourly_chart[0]
        assert first_pt.time_label == "09:00"
        assert first_pt.safe_threshold_c == 100.0
        assert first_pt.bengaluru_temp_c > 0
        assert first_pt.delhi_temp_c > 0
        assert first_pt.viseu_temp_c > 0


def test_api_planner_weekly_endpoint():
    """Verify GET /api/planner/weekly returns 200 with schema compliance."""
    mock_payload = generate_mock_7day_payload("2026-06-21")

    with patch("services.planner_service.fetch_open_meteo_forecast", return_value=mock_payload):
        response = client.get("/api/planner/weekly?city=bengaluru")
        assert response.status_code == 200
        data = response.json()
        assert "days" in data
        assert len(data["days"]) == 7
        assert data["location_name"] == "Bengaluru, India"


def test_api_planner_weekly_custom_coords():
    """Verify GET /api/planner/weekly with custom coordinates."""
    mock_payload = generate_mock_7day_payload("2026-06-21")

    with patch("services.planner_service.fetch_open_meteo_forecast", return_value=mock_payload):
        response = client.get("/api/planner/weekly?lat=13.08&lon=80.27&location_name=Chennai")
        assert response.status_code == 200
        data = response.json()
        assert data["location_name"] == "Chennai"
        assert len(data["days"]) == 7


def test_api_planner_compare_cities_endpoint():
    """Verify GET /api/planner/compare-cities returns 200 with all 3 cities and merged chart."""
    mock_payload = generate_mock_2day_payload("2026-06-21")

    with patch("services.planner_service.fetch_open_meteo_forecast", return_value=mock_payload):
        response = client.get("/api/planner/compare-cities?dish_id=rice&simulate_cloud_drop=false")
        assert response.status_code == 200
        data = response.json()
        assert len(data["cities"]) == 3
        assert len(data["merged_hourly_chart"]) == 9
        assert data["selected_dish_id"] == "rice"


def test_api_planner_compare_cities_invalid_dish():
    """Verify 400 Bad Request on unrecognized dish ID."""
    response = client.get("/api/planner/compare-cities?dish_id=pizza")
    assert response.status_code == 400
    assert "Invalid dish_id" in response.json()["detail"]
