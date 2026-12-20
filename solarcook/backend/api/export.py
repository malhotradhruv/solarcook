"""FastAPI Export Endpoints for Engineering Dossier (PDF) & CSV Ledger.

Grounded in Silva et al. (2025) ("Thermal Performance Optimization and Field Validation
of an Advanced Solar Box Cooker with Sensible Heat Storage").

Exposes:
- GET /api/export/viva-report.pdf: Programmatic vector PDF engineering dossier.
- GET /api/export/ledger.csv: UTF-8 CSV download of SQLite meal ledger.
"""

import io
from typing import Literal, Optional

from fastapi import APIRouter, HTTPException, Query, Response
from fastapi.responses import StreamingResponse

from constants import DISH_PRESETS, PRESET_CITIES
from schemas.impact import ImpactSummaryResponse
from services.impact_service import (
    calculate_community_projection,
    get_ledger_totals,
    get_logged_meals,
)
from services.report_service import export_meals_csv, generate_viva_dossier_pdf
from services.thermal_engine import (
    generate_reference_viseu_weather,
    run_transient_thermal_simulation,
)
from services.weather_service import get_weather_feasibility

router = APIRouter(prefix="/api/export", tags=["export"])


@router.get(
    "/viva-report.pdf",
    summary="Download publication-grade vector PDF engineering dossier",
    response_class=StreamingResponse,
)
async def download_viva_report_pdf(
    city: Optional[str] = Query(default="bengaluru", description="Preset city key"),
    lat: Optional[float] = Query(default=None, ge=-90.0, le=90.0, description="Custom latitude"),
    lon: Optional[float] = Query(default=None, ge=-180.0, le=180.0, description="Custom longitude"),
    location_name: Optional[str] = Query(default=None, description="Custom location name"),
    dish_id: Literal["vegetables", "rice", "bread", "cake"] = Query(
        default="rice", description="Validated food preparation profile"
    ),
    households: int = Query(default=100, ge=1, le=5000, description="Community scaling cohort size"),
    simulate_cloud_drop: bool = Query(
        default=False, description="Whether to simulate 12:00-13:00 midday cloud perturbation"
    ),
    use_reference_benchmark_profile: bool = Query(
        default=False, description="Whether to use exact Silva et al. (2025) Viseu summer profile"
    ),
    target_date: Optional[str] = Query(default=None, description="Target date (YYYY-MM-DD)"),
):
    """Generate and stream a publication-grade vector PDF engineering dossier."""
    if dish_id not in DISH_PRESETS:
        raise HTTPException(
            status_code=400,
            detail=f"Unknown dish '{dish_id}'. Valid options: {list(DISH_PRESETS.keys())}",
        )
    dish_preset = DISH_PRESETS[dish_id]

    try:
        # 1. Weather and geometry ingestion
        if use_reference_benchmark_profile:
            ref_weather = generate_reference_viseu_weather()
            weather_data = {
                "location_name": "Viseu, Portugal (Silva et al. 2025 Field Validation Benchmark)",
                "date": target_date or "2025-06-21",
                "overall_status": "GO",
                "peak_irradiance_wm2": 885.0,
                "mean_wind_speed_ms": 2.0,
                "tilt_advisory": {
                    "recommended_tilt_deg": 15.0,
                    "azimuth_direction": "South",
                    "solar_declination_deg": 23.45,
                },
            }
            hourly_irr = ref_weather["irradiance_wm2"]
            hourly_amb = ref_weather["ambient_temp_c"]
            hourly_wnd = ref_weather["wind_speed_ms"]
            hourly_cld = ref_weather["cloud_cover_pct"]
        else:
            if lat is not None and lon is not None:
                latitude = lat
                longitude = lon
                loc_name = location_name or f"Custom ({lat:.2f}°, {lon:.2f}°)"
            elif city:
                city_key = city.lower().strip()
                if city_key not in PRESET_CITIES:
                    raise HTTPException(
                        status_code=400,
                        detail=f"Unknown city preset '{city}'. Available presets: {list(PRESET_CITIES.keys())}.",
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

            import datetime
            parsed_date = None
            if target_date:
                try:
                    parsed_date = datetime.date.fromisoformat(target_date)
                except ValueError:
                    parsed_date = None

            weather_resp = await get_weather_feasibility(
                latitude=latitude,
                longitude=longitude,
                location_name=loc_name,
                target_date=parsed_date,
                simulate_cloud_drop=simulate_cloud_drop,
            )
            weather_data = weather_resp.model_dump()
            cooking_points = weather_resp.cooking_window_hourly
            hourly_irr = [p.irradiance_wm2 for p in cooking_points]
            hourly_amb = [p.ambient_temp_c for p in cooking_points]
            hourly_wnd = [p.wind_speed_ms for p in cooking_points]
            hourly_cld = [p.cloud_cover_pct for p in cooking_points]

        # 2. Thermal integration simulation
        (
            hourly_points,
            high_res_points,
            summary_metrics,
            meal_schedule,
        ) = run_transient_thermal_simulation(
            hourly_irradiance=hourly_irr,
            hourly_ambient_temp=hourly_amb,
            hourly_wind_speed=hourly_wnd,
            hourly_cloud_cover=hourly_cld,
            dish_id=dish_id,
            food_mass_kg=dish_preset.default_mass_kg,
            insulation_thickness_cm=5.0,
            steel_mass_kg=5.0,
            simulate_cloud_drop=simulate_cloud_drop,
        )

        sim_data = {
            "summary_metrics": summary_metrics.model_dump(),
            "meal_schedule": meal_schedule.model_dump(),
        }

        # 3. Impact ledger totals and community scaling
        totals = get_ledger_totals()
        projection, scaling_curve = calculate_community_projection(
            households=households,
            ledger_totals=totals,
        )
        recent_meals, _ = get_logged_meals(limit=10)
        impact_summary = {
            "ledger_totals": totals.model_dump(),
            "community_projection": projection.model_dump(),
            "scaling_curve": [p.model_dump() for p in scaling_curve],
            "recent_meals": [m.model_dump() for m in recent_meals],
        }

        # 4. Programmatic vector PDF compilation
        pdf_bytes = generate_viva_dossier_pdf(
            weather_data=weather_data,
            sim_data=sim_data,
            impact_summary=impact_summary,
            dish_name=dish_preset.name,
            dish_duration_min=dish_preset.duration_min,
            households=households,
            simulate_cloud_drop=simulate_cloud_drop,
        )

        filename = f"SolarCook_Engineering_Dossier_{dish_id}.pdf"
        return StreamingResponse(
            io.BytesIO(pdf_bytes),
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="{filename}"'},
        )
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate engineering dossier PDF: {str(exc)}",
        )


@router.get(
    "/ledger.csv",
    summary="Download SQLite meal ledger as UTF-8 CSV",
    response_class=Response,
)
def download_ledger_csv():
    """Stream all recorded meal rows from SQLite database as UTF-8 CSV."""
    try:
        csv_data = export_meals_csv()
        return Response(
            content=csv_data,
            media_type="text/csv",
            headers={"Content-Disposition": 'attachment; filename="solarcook_meals_ledger.csv"'},
        )
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to export meals CSV: {str(exc)}",
        )
