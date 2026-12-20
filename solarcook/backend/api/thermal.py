"""FastAPI router for transient thermal simulation, meal scheduling, and thermodynamic sandbox."""

import datetime
from typing import Literal, Optional

from fastapi import APIRouter, HTTPException, Query

from constants import DISH_PRESETS, PRESET_CITIES
from schemas.thermal import (
    BenchmarkComparisonResponse,
    ThermalSandboxRequest,
    ThermalSandboxResponse,
    ThermalSimulationResponse,
)
from services.thermal_engine import (
    calculate_sandbox_telemetry,
    generate_reference_viseu_weather,
    get_benchmark_comparison_data,
    run_transient_thermal_simulation,
)
from services.weather_service import get_weather_feasibility

router = APIRouter(prefix="/api/thermal", tags=["thermal"])


@router.get(
    "/simulate",
    response_model=ThermalSimulationResponse,
    summary="Run diurnal transient thermal simulation & meal scheduler",
)
async def simulate_thermal_performance(
    city: Optional[str] = Query(
        default="bengaluru",
        description="Preset city key ('bengaluru', 'delhi', 'viseu'). Ignored if lat/lon provided.",
    ),
    lat: Optional[float] = Query(default=None, ge=-90.0, le=90.0, description="Custom latitude"),
    lon: Optional[float] = Query(default=None, ge=-180.0, le=180.0, description="Custom longitude"),
    location_name: Optional[str] = Query(default=None, description="Custom location name"),
    dish_id: Literal["vegetables", "rice", "bread", "cake"] = Query(
        default="rice",
        description="Validated food preparation profile",
    ),
    food_mass_kg: Optional[float] = Query(
        default=None,
        ge=0.2,
        le=5.0,
        description="Mass of food/water load [kg] (defaults to preset mass)",
    ),
    target_date: Optional[datetime.date] = Query(
        default=None,
        description="Target simulation calendar date (YYYY-MM-DD). Defaults to forecast local today.",
    ),
    insulation_thickness_cm: float = Query(
        default=5.0,
        ge=1.0,
        le=12.0,
        description="Rock wool insulation thickness [cm]",
    ),
    steel_mass_kg: float = Query(
        default=5.0,
        ge=0.0,
        le=15.0,
        description="Carbon steel sensible thermal mass [kg]",
    ),
    simulate_cloud_drop: bool = Query(
        default=False,
        description="When True, induces 12:00-13:00 midday cloud perturbation to test thermal mass buffering live",
    ),
    use_reference_benchmark_profile: bool = Query(
        default=False,
        description="When True, overrides live weather with exact Silva et al. (2025) Viseu clear-sky calibration curve",
    ),
) -> ThermalSimulationResponse:
    """Execute forward numerical integration of dual-oven thermal curves and calculate meal scheduling."""
    if dish_id not in DISH_PRESETS:
        raise HTTPException(
            status_code=400,
            detail=f"Unknown dish '{dish_id}'. Valid options: {list(DISH_PRESETS.keys())}",
        )
    dish_preset = DISH_PRESETS[dish_id]

    if use_reference_benchmark_profile:
        # Use exact clear-sky summer benchmark profile from Silva et al. (2025)
        ref_weather = generate_reference_viseu_weather()
        loc_name = "Viseu, Portugal (Silva et al. 2025 Calibration Benchmark)"
        sim_date = "2025-06-21"
        weather_summary = {
            "source": "Silva et al. (2025) Figure 7 Validation",
            "overall_status": "GO",
            "peak_irradiance_wm2": 885.0,
            "mean_wind_speed_ms": 2.0,
        }
        hourly_irr = ref_weather["irradiance_wm2"]
        hourly_amb = ref_weather["ambient_temp_c"]
        hourly_wnd = ref_weather["wind_speed_ms"]
        hourly_cld = ref_weather["cloud_cover_pct"]
    else:
        # Resolve geographic location
        if lat is not None and lon is not None:
            latitude = lat
            longitude = lon
            loc_name = location_name or f"Custom ({lat:.2f}°, {lon:.2f}°)"
        elif city:
            city_key = city.lower().strip()
            if city_key not in PRESET_CITIES:
                raise HTTPException(
                    status_code=400,
                    detail=f"Unknown city preset '{city}'. Available: {list(PRESET_CITIES.keys())}",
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

        weather_resp = await get_weather_feasibility(
            latitude=latitude,
            longitude=longitude,
            location_name=loc_name,
            target_date=target_date,
            simulate_cloud_drop=False,
        )

        sim_date = weather_resp.date
        weather_summary = {
            "overall_status": weather_resp.overall_status,
            "go_hours_count": weather_resp.go_hours_count,
            "peak_irradiance_wm2": weather_resp.peak_irradiance_wm2,
            "mean_wind_speed_ms": weather_resp.mean_wind_speed_ms,
            "tilt_advisory": weather_resp.tilt_advisory.model_dump(),
        }

        # 9 hourly points covering 09:00 to 17:00
        cooking_window = weather_resp.cooking_window_hourly
        hourly_irr = [p.irradiance_wm2 for p in cooking_window]
        hourly_amb = [p.ambient_temp_c for p in cooking_window]
        hourly_wnd = [p.wind_speed_ms for p in cooking_window]
        hourly_cld = [p.cloud_cover_pct for p in cooking_window]

    hourly_pts, high_res_pts, metrics, schedule = run_transient_thermal_simulation(
        hourly_irradiance=hourly_irr,
        hourly_ambient_temp=hourly_amb,
        hourly_wind_speed=hourly_wnd,
        hourly_cloud_cover=hourly_cld,
        dish_id=dish_id,
        food_mass_kg=food_mass_kg,
        insulation_thickness_cm=insulation_thickness_cm,
        steel_mass_kg=steel_mass_kg,
        simulate_cloud_drop=simulate_cloud_drop,
    )

    dish_dict = {
        "id": dish_preset.id,
        "name": dish_preset.name,
        "duration_min": dish_preset.duration_min,
        "default_mass_kg": dish_preset.default_mass_kg,
        "specific_heat_j_kgk": dish_preset.specific_heat_j_kgk,
        "min_chamber_temp_c": dish_preset.min_chamber_temp_c,
        "description": dish_preset.description,
    }

    return ThermalSimulationResponse(
        location_name=loc_name,
        date=sim_date,
        dish=dish_dict,
        weather_summary=weather_summary,
        hourly_series=hourly_pts,
        high_res_series=high_res_pts,
        summary_metrics=metrics,
        meal_schedule=schedule,
    )


@router.post(
    "/sandbox",
    response_model=ThermalSandboxResponse,
    summary="Stateless thermodynamic calculator for live parameter sliders",
)
async def evaluate_thermal_sandbox(request: ThermalSandboxRequest) -> ThermalSandboxResponse:
    """Compute instantaneous efficiency, Delta T, peak temp, and power balance decomposition."""
    return calculate_sandbox_telemetry(request)


@router.get(
    "/benchmark-comparison",
    response_model=BenchmarkComparisonResponse,
    summary="Canonical benchmark comparison matrix (Silva et al., 2025)",
)
async def get_benchmark_comparison() -> BenchmarkComparisonResponse:
    """Retrieve side-by-side performance metrics comparing optimized prototype to conventional cooker."""
    return get_benchmark_comparison_data()
