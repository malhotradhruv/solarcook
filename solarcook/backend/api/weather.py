"""FastAPI router for weather ingestion, latitude tilt advisory, and solar cooking feasibility."""

import datetime
from typing import List, Optional

from fastapi import APIRouter, HTTPException, Query

from constants import PRESET_CITIES
from schemas.weather import CityPresetResponse, WeatherFeasibilityResponse
from services.weather_service import get_weather_feasibility

router = APIRouter(prefix="/api/weather", tags=["weather"])


@router.get("/cities", response_model=List[CityPresetResponse], summary="Get preset reference cities")
async def get_preset_cities() -> List[CityPresetResponse]:
    """Retrieve pre-calibrated reference cities including Bengaluru, New Delhi, and Viseu (Portugal)."""
    return [
        CityPresetResponse(
            id=city.id,
            name=city.name,
            latitude=city.latitude,
            longitude=city.longitude,
            timezone=city.timezone,
            region=city.region,
        )
        for city in PRESET_CITIES.values()
    ]


@router.get(
    "/feasibility",
    response_model=WeatherFeasibilityResponse,
    summary="Get meteorological cooking feasibility and tilt advisory",
)
async def get_feasibility_report(
    city: Optional[str] = Query(
        default="bengaluru",
        description="Case-insensitive preset city key (e.g. 'bengaluru', 'delhi', 'viseu'). Ignored if lat and lon are provided.",
    ),
    lat: Optional[float] = Query(default=None, ge=-90.0, le=90.0, description="Custom latitude in decimal degrees"),
    lon: Optional[float] = Query(default=None, ge=-180.0, le=180.0, description="Custom longitude in decimal degrees"),
    location_name: Optional[str] = Query(default=None, description="Display name for custom coordinates"),
    target_date: Optional[datetime.date] = Query(
        default=None,
        description="Target simulation calendar date (YYYY-MM-DD). Defaults to forecast local today.",
    ),
    simulate_cloud_drop: bool = Query(
        default=False,
        description="When True, induces midday cloud drop between 12:00-13:00 to test thermal buffering live.",
    ),
) -> WeatherFeasibilityResponse:
    """Evaluate weather conditions, optimal glazing tilt, and hourly GO/CAUTION/NO-GO cooking feasibility."""
    # Determine target latitude, longitude, and display name
    if lat is not None and lon is not None:
        latitude = lat
        longitude = lon
        loc_name = location_name or f"Custom ({lat:.2f}°, {lon:.2f}°)"
    elif city:
        city_key = city.lower().strip()
        if city_key not in PRESET_CITIES:
            raise HTTPException(
                status_code=400,
                detail=f"Unknown city preset '{city}'. Available presets: {list(PRESET_CITIES.keys())}. Or provide 'lat' and 'lon'.",
            )
        preset = PRESET_CITIES[city_key]
        latitude = preset.latitude
        longitude = preset.longitude
        loc_name = location_name or preset.name
    else:
        preset = PRESET_CITIES["bengaluru"]
        latitude = preset.latitude
        longitude = preset.longitude
        loc_name = location_name or preset.name

    return await get_weather_feasibility(
        latitude=latitude,
        longitude=longitude,
        location_name=loc_name,
        target_date=target_date,
        simulate_cloud_drop=simulate_cloud_drop,
    )
