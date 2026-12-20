"""SolarCook 7-Day Weekly Outlook & Multi-City Comparative Matrix Service.

Implements:
1. 7-Day solar cooking outlook aggregator, evaluating daily weather feasibility
   and lumped-capacitance thermal trajectories (Silva et al. 2025) across a full week.
2. Concurrent multi-city comparison engine (asyncio.gather) evaluating Bengaluru (12.97° N),
   New Delhi (28.61° N), and Viseu, Portugal (40.66° N — experimental study site).
"""

import asyncio
import datetime
from typing import Any, Dict, List, Literal, Optional, Tuple

import httpx
from fastapi import HTTPException

from constants import (
    DISH_PRESETS,
    PRESET_CITIES,
)
from schemas.planner import (
    CityComparisonItem,
    CityComparisonResponse,
    DailyPlannerItem,
    MergedHourlyChartPoint,
    WeeklyPlannerResponse,
)
from services.thermal_engine import run_transient_thermal_simulation
from services.weather_service import (
    calculate_optimal_tilt,
    classify_hour_feasibility,
    fetch_open_meteo_forecast,
)

# Canonical 3 cities specified by Silva et al. (2025) comparative benchmark
CANONICAL_COMPARISON_CITIES = [
    {
        "city_id": "bengaluru",
        "location_name": "Bengaluru, India (12.97° N)",
        "latitude": 12.97,
        "longitude": 77.59,
        "description": "Tropical Plateau — High solar zenith elevation",
    },
    {
        "city_id": "delhi",
        "location_name": "New Delhi, India (28.61° N)",
        "latitude": 28.61,
        "longitude": 77.20,
        "description": "Indo-Gangetic Plain — Intermediate subtropical latitude",
    },
    {
        "city_id": "viseu",
        "location_name": "Viseu, Portugal (40.66° N — Study Site)",
        "latitude": 40.66,
        "longitude": -7.91,
        "description": "Temperate Iberian — Silva et al. (2025) experimental validation site",
    },
]


async def get_weekly_cooking_outlook(
    latitude: float,
    longitude: float,
    location_name: Optional[str] = None,
    client: Optional[httpx.AsyncClient] = None,
) -> WeeklyPlannerResponse:
    """Aggregate a 7-day diurnal solar cooking outlook for a given location.

    Fetches 7 days of hourly meteorological forecast data from Open-Meteo, evaluates
    daily aperture tilt and feasibility classifications, and executes the lumped-capacitance
    thermal solver for each day (09:00-17:00) to determine viable dish recipes.

    Args:
        latitude: Geographic latitude [-90.0 to 90.0].
        longitude: Geographic longitude [-180.0 to 180.0].
        location_name: Optional descriptive label.
        client: Optional httpx.AsyncClient for dependency injection or testing.

    Returns:
        Structured WeeklyPlannerResponse containing 7 DailyPlannerItem records.
    """
    display_location = location_name or f"Location ({latitude:.2f}°, {longitude:.2f}°)"

    # Fetch 7 days of forecast data
    raw_data = await fetch_open_meteo_forecast(
        latitude=latitude,
        longitude=longitude,
        target_date_str="weekly",
        client=client,
        forecast_days=7,
    )

    hourly_data = raw_data.get("hourly", {})
    timestamps: List[str] = hourly_data.get("time", [])
    irradiance_vals: List[float] = [float(v) for v in hourly_data.get("shortwave_radiation", [])]
    cloud_vals: List[float] = [float(v) for v in hourly_data.get("cloud_cover", [])]
    temp_vals: List[float] = [float(v) for v in hourly_data.get("temperature_2m", [])]
    wind_vals: List[float] = [float(v) for v in hourly_data.get("wind_speed_10m", [])]

    if not timestamps:
        raise HTTPException(status_code=502, detail="Open-Meteo returned empty hourly array for weekly forecast")

    # Group daytime data (09:00 to 17:00) by calendar date YYYY-MM-DD
    days_data: Dict[str, Dict[str, List[float]]] = {}
    for ts, irr, cld, tmp, wnd in zip(timestamps, irradiance_vals, cloud_vals, temp_vals, wind_vals):
        date_str = ts.split("T")[0]
        time_part = ts.split("T")[1]
        hour = int(time_part.split(":")[0])

        if 9 <= hour <= 17:
            if date_str not in days_data:
                days_data[date_str] = {
                    "hours": [],
                    "irradiance": [],
                    "cloud_cover": [],
                    "temperature": [],
                    "wind_speed": [],
                }
            days_data[date_str]["hours"].append(float(hour))
            days_data[date_str]["irradiance"].append(irr)
            days_data[date_str]["cloud_cover"].append(cld)
            days_data[date_str]["temperature"].append(tmp)
            days_data[date_str]["wind_speed"].append(wnd)

    daily_items: List[DailyPlannerItem] = []
    total_cookable_days = 0
    optimal_go_days = 0

    # Evaluate each of the forecast days (up to 7 days)
    for date_str, d_metrics in sorted(days_data.items())[:7]:
        irr_list = d_metrics["irradiance"]
        cld_list = d_metrics["cloud_cover"]
        tmp_list = d_metrics["temperature"]
        wnd_list = d_metrics["wind_speed"]

        if len(irr_list) < 5:
            continue

        # Ensure exact 9 points (09:00 to 17:00) for thermal simulation
        while len(irr_list) < 9:
            irr_list.append(irr_list[-1])
            cld_list.append(cld_list[-1])
            tmp_list.append(tmp_list[-1])
            wnd_list.append(wnd_list[-1])

        target_date = datetime.date.fromisoformat(date_str)
        day_name = target_date.strftime("%a, %b %d")
        day_of_week = target_date.strftime("%A")

        tilt_adv = calculate_optimal_tilt(latitude, target_date)
        peak_irr = max(irr_list)
        mean_wind = sum(wnd_list) / len(wnd_list)

        # Classify daily feasibility using the exact same rule as weather_service
        go_hours = 0
        caution_hours = 0
        for h_irr, h_cld, h_tmp, h_wnd in zip(irr_list, cld_list, tmp_list, wnd_list):
            st, _, _, _ = classify_hour_feasibility(h_irr, h_cld, h_tmp, h_wnd)
            if st == "GO":
                go_hours += 1
            elif st == "CAUTION":
                caution_hours += 1

        overall_status: Literal["GO", "CAUTION", "NO-GO"]
        if go_hours >= 4:
            overall_status = "GO"
            optimal_go_days += 1
            total_cookable_days += 1
        elif (go_hours + caution_hours) >= 2:
            overall_status = "CAUTION"
            total_cookable_days += 1
        else:
            overall_status = "NO-GO"

        # Run lumped-capacitance thermal solver (rice as baseline benchmark)
        hourly_series, _, summary_metrics, _ = run_transient_thermal_simulation(
            hourly_irradiance=irr_list,
            hourly_ambient_temp=tmp_list,
            hourly_wind_speed=wnd_list,
            hourly_cloud_cover=cld_list,
            dish_id="rice",
            insulation_thickness_cm=5.0,
            steel_mass_kg=5.0,
            simulate_cloud_drop=False,
        )

        pred_peak_temp = round(summary_metrics.optimized_peak_temp_c, 1)
        hours_above_100c = round(summary_metrics.optimized_hours_above_100c, 1)

        # Check viability across the 4 validated dish presets:
        # vegetables (60m), rice (90m), bread (110m), cake (120m)
        dish_keys = ["vegetables", "rice", "bread", "cake"]
        cookable_dishes: List[str] = []

        for d_key in dish_keys:
            _, _, _, d_sched = run_transient_thermal_simulation(
                hourly_irradiance=irr_list,
                hourly_ambient_temp=tmp_list,
                hourly_wind_speed=wnd_list,
                hourly_cloud_cover=cld_list,
                dish_id=d_key,
                insulation_thickness_cm=5.0,
                steel_mass_kg=5.0,
                simulate_cloud_drop=False,
            )
            if d_sched.is_cookable and d_sched.best_window and d_sched.best_window.min_temp_c >= 100.0:
                cookable_dishes.append(d_key)

        # Best dish recommendation
        if "cake" in cookable_dishes:
            best_dish = "Sponge Cake (120 min)"
        elif "bread" in cookable_dishes:
            best_dish = "Artisan Bread (110 min)"
        elif "rice" in cookable_dishes:
            best_dish = "Steamed Rice (90 min)"
        elif "vegetables" in cookable_dishes:
            best_dish = "Mixed Vegetables (60 min)"
        elif overall_status == "NO-GO":
            best_dish = "None (Insufficient Solar Energy)"
        else:
            best_dish = "Low Solar - Slow Simmer Only"

        daily_items.append(
            DailyPlannerItem(
                date=date_str,
                day_name=day_name,
                day_of_week=day_of_week,
                overall_status=overall_status,
                peak_irradiance_wm2=round(peak_irr, 1),
                mean_wind_speed_ms=round(mean_wind, 1),
                recommended_tilt_deg=tilt_adv.recommended_tilt_deg,
                predicted_peak_temp_c=pred_peak_temp,
                hours_above_100c=hours_above_100c,
                cookable_dishes=cookable_dishes,
                best_dish_recommendation=best_dish,
            )
        )

    return WeeklyPlannerResponse(
        location_name=display_location,
        latitude=round(latitude, 4),
        longitude=round(longitude, 4),
        total_cookable_days=total_cookable_days,
        optimal_go_days=optimal_go_days,
        days=daily_items,
    )


async def _simulate_single_city(
    city_meta: Dict[str, Any],
    dish_id: str,
    simulate_cloud_drop: bool,
    client: Optional[httpx.AsyncClient] = None,
) -> Tuple[CityComparisonItem, str]:
    """Fetch live forecast and run thermal physics simulation for a single canonical city."""
    city_id = city_meta["city_id"]
    lat = city_meta["latitude"]
    lon = city_meta["longitude"]
    loc_name = city_meta["location_name"]

    raw_data = await fetch_open_meteo_forecast(
        latitude=lat,
        longitude=lon,
        target_date_str="today",
        client=client,
        forecast_days=2,
    )

    hourly_data = raw_data.get("hourly", {})
    timestamps: List[str] = hourly_data.get("time", [])
    irradiance_vals: List[float] = [float(v) for v in hourly_data.get("shortwave_radiation", [])]
    cloud_vals: List[float] = [float(v) for v in hourly_data.get("cloud_cover", [])]
    temp_vals: List[float] = [float(v) for v in hourly_data.get("temperature_2m", [])]
    wind_vals: List[float] = [float(v) for v in hourly_data.get("wind_speed_10m", [])]

    if not timestamps:
        raise HTTPException(status_code=502, detail=f"No forecast timestamps for {city_id}")

    target_date_str = timestamps[0].split("T")[0]
    target_date = datetime.date.fromisoformat(target_date_str)

    tilt_adv = calculate_optimal_tilt(lat, target_date)

    irr_9: List[float] = []
    cld_9: List[float] = []
    tmp_9: List[float] = []
    wnd_9: List[float] = []

    for ts, irr, cld, tmp, wnd in zip(timestamps, irradiance_vals, cloud_vals, temp_vals, wind_vals):
        if ts.startswith(target_date_str):
            hour = int(ts.split("T")[1].split(":")[0])
            if 9 <= hour <= 17:
                irr_9.append(irr)
                cld_9.append(cld)
                tmp_9.append(tmp)
                wnd_9.append(wnd)

    while len(irr_9) < 9:
        irr_9.append(irr_9[-1] if irr_9 else 650.0)
        cld_9.append(cld_9[-1] if cld_9 else 15.0)
        tmp_9.append(tmp_9[-1] if tmp_9 else 25.0)
        wnd_9.append(wnd_9[-1] if wnd_9 else 2.0)

    # Classify overall status using the exact same rule as weather_service
    go_h = sum(1 for i, c, t, w in zip(irr_9, cld_9, tmp_9, wnd_9) if classify_hour_feasibility(i, c, t, w)[0] == "GO")
    caution_h = sum(1 for i, c, t, w in zip(irr_9, cld_9, tmp_9, wnd_9) if classify_hour_feasibility(i, c, t, w)[0] == "CAUTION")
    peak_irr = max(irr_9)
    mean_wind = sum(wnd_9) / len(wnd_9)

    overall_status: Literal["GO", "CAUTION", "NO-GO"]
    if go_h >= 4:
        overall_status = "GO"
    elif (go_h + caution_h) >= 2:
        overall_status = "CAUTION"
    else:
        overall_status = "NO-GO"

    # Run lumped-capacitance simulation
    hourly_series, _, summary_metrics, meal_sched = run_transient_thermal_simulation(
        hourly_irradiance=irr_9,
        hourly_ambient_temp=tmp_9,
        hourly_wind_speed=wnd_9,
        hourly_cloud_cover=cld_9,
        dish_id=dish_id,
        insulation_thickness_cm=5.0,
        steel_mass_kg=5.0,
        simulate_cloud_drop=simulate_cloud_drop,
    )

    best_win_str = None
    if meal_sched.best_window:
        best_win_str = f"{meal_sched.best_window.start_time} - {meal_sched.best_window.end_time}"

    hourly_temps = [round(p.optimized_temp_c, 1) for p in hourly_series]

    item = CityComparisonItem(
        city_id=city_id,
        location_name=loc_name,
        latitude_deg=lat,
        longitude_deg=lon,
        recommended_tilt_deg=tilt_adv.recommended_tilt_deg,
        azimuth_direction=tilt_adv.azimuth_direction,
        solar_declination_deg=tilt_adv.solar_declination_deg,
        peak_irradiance_wm2=round(peak_irr, 1),
        mean_wind_speed_ms=round(mean_wind, 1),
        overall_status=overall_status,
        optimized_peak_temp_c=round(summary_metrics.optimized_peak_temp_c, 1),
        optimized_hours_above_100c=round(summary_metrics.optimized_hours_above_100c, 1),
        optimized_efficiency_pct=round(summary_metrics.optimized_efficiency_pct, 1),
        best_window=best_win_str,
        survives_cloud_drop=meal_sched.cloud_survival_verdict.survives_cloud_drop,
        hourly_temps=hourly_temps,
    )

    return item, target_date_str


async def get_multi_city_comparison(
    dish_id: str = "rice",
    simulate_cloud_drop: bool = False,
    client: Optional[httpx.AsyncClient] = None,
) -> CityComparisonResponse:
    """Concurrently evaluate and contrast Bengaluru, New Delhi, and Viseu (Study Site).

    Uses asyncio.gather to concurrently query Open-Meteo and simulate the lumped-capacitance
    thermal response for all three canonical study locations under identical or customized
    load and perturbation parameters.

    Args:
        dish_id: Validated dish preset identifier ('rice', 'vegetables', 'bread', 'cake').
        simulate_cloud_drop: Whether to inject midday 12:00-13:00 cloud cover drop.
        client: Optional HTTP client instance for dependency injection.

    Returns:
        CityComparisonResponse containing 3 CityComparisonItem entries and merged hourly chart data.
    """
    dish_info = DISH_PRESETS.get(dish_id, DISH_PRESETS["rice"])

    # Concurrently execute simulation for the 3 canonical cities
    results = await asyncio.gather(
        *(
            _simulate_single_city(
                city_meta=city,
                dish_id=dish_id,
                simulate_cloud_drop=simulate_cloud_drop,
                client=client,
            )
            for city in CANONICAL_COMPARISON_CITIES
        )
    )

    city_items = [r[0] for r in results]
    target_date_str = results[0][1] if results else datetime.date.today().isoformat()

    # Index by city_id
    city_map = {item.city_id: item for item in city_items}
    beng_item = city_map.get("bengaluru")
    delhi_item = city_map.get("delhi")
    viseu_item = city_map.get("viseu")

    # Generate 9-point synchronized comparative overlay curve
    hours_labels = ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"]
    merged_chart: List[MergedHourlyChartPoint] = []

    for i, h_lbl in enumerate(hours_labels):
        beng_t = beng_item.hourly_temps[i] if beng_item and i < len(beng_item.hourly_temps) else 0.0
        delhi_t = delhi_item.hourly_temps[i] if delhi_item and i < len(delhi_item.hourly_temps) else 0.0
        viseu_t = viseu_item.hourly_temps[i] if viseu_item and i < len(viseu_item.hourly_temps) else 0.0

        merged_chart.append(
            MergedHourlyChartPoint(
                time_label=h_lbl,
                bengaluru_temp_c=beng_t,
                delhi_temp_c=delhi_t,
                viseu_temp_c=viseu_t,
                safe_threshold_c=100.0,
            )
        )

    return CityComparisonResponse(
        selected_dish_id=dish_id,
        selected_dish_name=dish_info.name,
        simulate_cloud_drop=simulate_cloud_drop,
        target_date=target_date_str,
        cities=city_items,
        merged_hourly_chart=merged_chart,
    )
