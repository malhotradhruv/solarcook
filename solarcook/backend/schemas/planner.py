"""Pydantic v2 schemas for 7-day weekly outlook and multi-city comparison matrix."""

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class DailyPlannerItem(BaseModel):
    """Suitability and thermal prediction for a single forecast day."""

    date: str = Field(..., description="Forecast calendar date (YYYY-MM-DD)")
    day_name: str = Field(..., description="Short formatted day label (e.g. 'Wed, Nov 25')")
    day_of_week: str = Field(..., description="Full day of week (e.g. 'Wednesday')")
    overall_status: Literal["GO", "CAUTION", "NO-GO"] = Field(
        ..., description="Meteorological & thermal cooking feasibility classification"
    )
    peak_irradiance_wm2: float = Field(..., description="Maximum global solar irradiance between 09:00-17:00 [W/m^2]")
    mean_wind_speed_ms: float = Field(..., description="Mean wind velocity between 09:00-17:00 [m/s]")
    recommended_tilt_deg: float = Field(..., description="Latitude & Cooper-declination adjusted glazing tilt [deg]")
    predicted_peak_temp_c: float = Field(..., description="Predicted peak chamber temperature in 5kg steel oven [deg C]")
    hours_above_100c: float = Field(..., description="Predicted hours chamber maintains >= 100 deg C [hours]")
    cookable_dishes: List[str] = Field(
        ..., description="List of dish IDs (vegetables, rice, bread, cake) viable on this day"
    )
    best_dish_recommendation: str = Field(
        ..., description="Highest-energy dish preset viable on this forecast day"
    )
    hourly_summary: Optional[List[Dict[str, Any]]] = Field(
        default=None, description="Optional brief 9-point hourly preview (09:00-17:00)"
    )


class WeeklyPlannerResponse(BaseModel):
    """7-day forward-looking weekly solar cooking outlook response."""

    location_name: str = Field(..., description="Location label")
    latitude: float = Field(..., description="Latitude in decimal degrees")
    longitude: float = Field(..., description="Longitude in decimal degrees")
    total_cookable_days: int = Field(..., description="Number of days in the week classified as GO or CAUTION")
    optimal_go_days: int = Field(..., description="Number of days classified as prime GO")
    days: List[DailyPlannerItem] = Field(..., description="7 daily forecast outlook items")


class CityComparisonItem(BaseModel):
    """Side-by-side comparative telemetry for a single canonical city."""

    city_id: str = Field(..., description="Canonical identifier ('bengaluru', 'delhi', 'viseu')")
    location_name: str = Field(..., description="Descriptive city name")
    latitude_deg: float = Field(..., description="Latitude [deg N]")
    longitude_deg: float = Field(..., description="Longitude [deg E/W]")
    recommended_tilt_deg: float = Field(..., description="Latitude-optimized glazing tilt [deg]")
    azimuth_direction: str = Field(..., description="Optimal aperture facing direction (e.g. 'South')")
    solar_declination_deg: float = Field(..., description="Cooper declination angle [deg]")
    peak_irradiance_wm2: float = Field(..., description="Peak diurnal irradiance [W/m^2]")
    mean_wind_speed_ms: float = Field(..., description="Mean daytime wind speed [m/s]")
    overall_status: Literal["GO", "CAUTION", "NO-GO"] = Field(
        ..., description="Feasibility classification"
    )
    optimized_peak_temp_c: float = Field(..., description="Peak stagnation temperature in 5kg steel oven [deg C]")
    optimized_hours_above_100c: float = Field(..., description="Duration chamber sustains >= 100 deg C [hours]")
    optimized_efficiency_pct: float = Field(..., description="First-law thermal efficiency eta [%]")
    best_window: Optional[str] = Field(None, description="Recommended cooking window (e.g. '11:15 - 12:45')")
    survives_cloud_drop: bool = Field(..., description="Whether oven sustains >= 100 deg C during cloud perturbation")
    hourly_temps: List[float] = Field(..., description="9 hourly temperatures from 09:00 to 17:00 [deg C]")


class MergedHourlyChartPoint(BaseModel):
    """Overlay chart point for synchronized multi-city Recharts comparison."""

    time_label: str = Field(..., description="Clock hour (e.g. '09:00', '12:00')")
    bengaluru_temp_c: float = Field(..., description="Bengaluru chamber temperature [deg C]")
    delhi_temp_c: float = Field(..., description="New Delhi chamber temperature [deg C]")
    viseu_temp_c: float = Field(..., description="Viseu, PT chamber temperature [deg C]")
    safe_threshold_c: float = Field(default=100.0, description="100 deg C safe cooking threshold")


class CityComparisonResponse(BaseModel):
    """Multi-city side-by-side comparative matrix response."""

    selected_dish_id: str = Field(..., description="Dish preset evaluated")
    selected_dish_name: str = Field(..., description="Dish display name")
    simulate_cloud_drop: bool = Field(..., description="Whether cloud-drop perturbation was applied")
    target_date: str = Field(..., description="Forecast date evaluated (YYYY-MM-DD)")
    cities: List[CityComparisonItem] = Field(..., description="Telemetry items for Bengaluru, Delhi, Viseu")
    merged_hourly_chart: List[MergedHourlyChartPoint] = Field(
        ..., description="9-point synchronized hourly comparison curve data"
    )
