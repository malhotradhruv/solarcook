"""FastAPI APIRouter for 7-Day Solar Cooking Outlook & Multi-City Comparison Matrix."""

from typing import Optional
from fastapi import APIRouter, HTTPException, Query

from constants import DISH_PRESETS, PRESET_CITIES
from schemas.planner import CityComparisonResponse, WeeklyPlannerResponse
from services.planner_service import (
    get_multi_city_comparison,
    get_weekly_cooking_outlook,
)

router = APIRouter(prefix="/api/planner", tags=["Planner"])


@router.get(
    "/weekly",
    response_model=WeeklyPlannerResponse,
    summary="7-Day Solar Cooking Weekly Outlook",
    description="Evaluates forward 7-day meteorological forecasts and lumped-capacitance thermal trajectories (Silva et al. 2025).",
)
async def get_weekly_outlook(
    city: Optional[str] = Query(
        None, description="Preset city identifier ('bengaluru', 'delhi', 'viseu')"
    ),
    lat: Optional[float] = Query(
        None, ge=-90.0, le=90.0, description="Custom latitude in decimal degrees"
    ),
    lon: Optional[float] = Query(
        None, ge=-180.0, le=180.0, description="Custom longitude in decimal degrees"
    ),
    location_name: Optional[str] = Query(
        None, description="Optional custom location label"
    ),
) -> WeeklyPlannerResponse:
    # 1. Resolve coordinates
    if lat is not None and lon is not None:
        resolved_lat = lat
        resolved_lon = lon
        resolved_name = location_name or f"Custom ({lat:.2f}°, {lon:.2f}°)"
    elif city:
        city_lower = city.lower().strip()
        if city_lower not in PRESET_CITIES:
            raise HTTPException(
                status_code=400,
                detail=f"Unknown preset city '{city}'. Valid options: {list(PRESET_CITIES.keys())}",
            )
        preset = PRESET_CITIES[city_lower]
        resolved_lat = preset.latitude
        resolved_lon = preset.longitude
        resolved_name = preset.name
    else:
        # Default to Bengaluru
        preset = PRESET_CITIES["bengaluru"]
        resolved_lat = preset.latitude
        resolved_lon = preset.longitude
        resolved_name = preset.name

    try:
        return await get_weekly_cooking_outlook(
            latitude=resolved_lat,
            longitude=resolved_lon,
            location_name=resolved_name,
        )
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=500, detail=f"Failed to generate 7-day weekly outlook: {str(exc)}"
        ) from exc


@router.get(
    "/compare-cities",
    response_model=CityComparisonResponse,
    summary="Multi-City Side-by-Side Comparison Matrix",
    description="Concurrently simulates and contrasts Bengaluru, New Delhi, and Viseu (Silva et al. 2025 Study Site).",
)
async def compare_cities(
    dish_id: str = Query("rice", description="Validated food preset ('rice', 'vegetables', 'bread', 'cake')"),
    simulate_cloud_drop: bool = Query(
        False, description="Whether to simulate 12:00-13:00 midday passing cloud drop"
    ),
) -> CityComparisonResponse:
    dish_key = dish_id.lower().strip()
    if dish_key not in DISH_PRESETS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid dish_id '{dish_id}'. Valid presets: {list(DISH_PRESETS.keys())}",
        )

    try:
        return await get_multi_city_comparison(
            dish_id=dish_key,
            simulate_cloud_drop=simulate_cloud_drop,
        )
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=500, detail=f"Failed to execute multi-city comparison: {str(exc)}"
        ) from exc
