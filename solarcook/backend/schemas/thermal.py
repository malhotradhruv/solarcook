"""Pydantic v2 schemas for transient thermal simulation, meal scheduling, and interactive sandbox."""

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class HourlyThermalPoint(BaseModel):
    """Hourly thermal trajectory data point (09:00 to 17:00)."""

    time_label: str = Field(..., description="Hour label formatted as 'HH:00'")
    irradiance_wm2: float = Field(..., description="Solar flux [W/m^2]")
    ambient_temp_c: float = Field(..., description="Ambient temperature [deg C]")
    optimized_temp_c: float = Field(..., description="Optimized oven internal temperature [deg C]")
    conventional_temp_c: float = Field(..., description="Conventional oven internal temperature [deg C]")
    safe_threshold_c: float = Field(default=100.0, description="Safe boiling/pasteurization threshold [deg C]")


class HighResThermalPoint(BaseModel):
    """15-minute sub-sampled thermal data point for smooth charting and 3D visualization."""

    minute_offset: int = Field(..., description="Minutes from simulation start (0 to 480)")
    time_label: str = Field(..., description="Clock time label (e.g. '09:15')")
    irradiance_wm2: float = Field(..., description="Interpolated solar flux [W/m^2]")
    ambient_temp_c: float = Field(..., description="Ambient temperature [deg C]")
    optimized_temp_c: float = Field(..., description="Optimized oven temperature [deg C]")
    conventional_temp_c: float = Field(..., description="Conventional oven temperature [deg C]")
    safe_threshold_c: float = Field(default=100.0, description="Safe boiling/pasteurization threshold [deg C]")


class CookWindow(BaseModel):
    """Contiguous time interval for food preparation."""

    start_time: str = Field(..., description="Cooking start time (e.g. '11:15')")
    end_time: str = Field(..., description="Cooking end time (e.g. '12:45')")
    duration_min: int = Field(..., description="Window duration in minutes")
    mean_temp_c: float = Field(..., description="Average chamber temperature during window [deg C]")
    min_temp_c: float = Field(..., description="Minimum chamber temperature during window [deg C]")
    max_temp_c: float = Field(..., description="Peak chamber temperature during window [deg C]")
    stability_band_c: float = Field(..., description="Temperature fluctuation span (+/- deg C) in window")


class CloudSurvivalVerdict(BaseModel):
    """Cloud-interruption resilience analysis and thermal buffer evaluation."""

    survives_cloud_drop: bool = Field(
        ...,
        description="Whether optimized oven maintains >= 100 deg C through midday transient cloud cover",
    )
    verdict_badge: Literal["SURVIVES_PASSING_CLOUDS", "MARGINAL_BUFFER", "INSUFFICIENT_SOLAR_CHARGE"] = Field(
        ...,
        description="Categorical cloud survival badge",
    )
    min_temp_during_window_c: float = Field(
        ...,
        description="Lowest temperature recorded inside the selected cooking window [deg C]",
    )
    thermal_buffer_margin_c: float = Field(
        ...,
        description="Margin above 100 deg C safe cooking threshold [deg C]",
    )
    explanation: str = Field(..., description="Detailed diagnostic explanation comparing both ovens")


class MealScheduleRecommendation(BaseModel):
    """Sliding-window recommendation for food preparation schedules."""

    is_cookable: bool = Field(..., description="Whether a safe contiguous cooking window >= 100 deg C was found")
    dish_name: str = Field(..., description="Name of selected food preset")
    dish_duration_min: int = Field(..., description="Required cooking duration in minutes")
    best_window: Optional[CookWindow] = Field(None, description="Optimal high-temperature low-variance window")
    earliest_valid_window: Optional[CookWindow] = Field(None, description="Earliest window satisfying >= 100 deg C")
    closest_near_miss_window: Optional[CookWindow] = Field(
        None, description="Highest-scoring candidate window if no 100% compliant window was found"
    )
    conventional_oven_succeeds: bool = Field(
        ...,
        description="Whether conventional oven also maintains >= 100 deg C across best_window",
    )
    cloud_survival_verdict: CloudSurvivalVerdict = Field(
        ..., description="Evaluation of thermal storage buffering during cloud transitions"
    )


class ThermalSummaryMetrics(BaseModel):
    """High-level summary metrics comparing Silva et al. (2025) optimized prototype to baseline."""

    optimized_peak_temp_c: float = Field(..., description="Maximum stagnation temperature in optimized oven [deg C]")
    conventional_peak_temp_c: float = Field(..., description="Maximum stagnation temperature in conventional oven [deg C]")
    optimized_stability_band_c: float = Field(..., description="Optimized temperature oscillation band (+/- deg C)")
    conventional_stability_band_c: float = Field(..., description="Conventional temperature oscillation band (+/- deg C)")
    optimized_hours_above_100c: float = Field(..., description="Total hours chamber sustained >= 100 deg C [hours]")
    conventional_hours_above_100c: float = Field(..., description="Conventional hours chamber sustained >= 100 deg C [hours]")
    optimized_efficiency_pct: float = Field(..., description="Peak thermal efficiency eta for optimized oven [%]")
    conventional_efficiency_pct: float = Field(..., description="Thermal efficiency eta for conventional baseline [%]")
    efficiency_gain_relative_pct: float = Field(..., description="Relative efficiency improvement over conventional [%]")
    conductive_loss_reduction_pct: float = Field(..., description="Conductive heat-loss reduction from rock wool [%]")
    fluctuation_reduction_pct: float = Field(..., description="Temperature fluctuation dampening from steel mass [%]")
    useful_thermal_energy_kj: float = Field(
        ..., description="Useful thermal energy Q delivered to food load [kJ] over standardized window"
    )


class ThermalSimulationResponse(BaseModel):
    """Full diurnal transient thermal simulation report."""

    location_name: str = Field(..., description="Simulation location name")
    date: str = Field(..., description="Simulation date (YYYY-MM-DD)")
    dish: Dict[str, Any] = Field(..., description="Selected dish preset parameters")
    weather_summary: Dict[str, Any] = Field(..., description="Meteorological feasibility context from Phase 2")
    hourly_series: List[HourlyThermalPoint] = Field(..., description="9 hourly trajectory points from 09:00 to 17:00")
    high_res_series: List[HighResThermalPoint] = Field(
        ..., description="33 15-minute interpolated points for smooth charting and 3D visualizer"
    )
    summary_metrics: ThermalSummaryMetrics = Field(..., description="Comparative benchmark metrics")
    meal_schedule: MealScheduleRecommendation = Field(..., description="Meal window recommendation and cloud diagnosis")


class HeatBalanceBreakdown(BaseModel):
    """Decomposition of instantaneous heat balance in Watts at steady-state peak."""

    solar_input_w: float = Field(..., description="Absorbed solar radiation power [W]")
    top_glazing_loss_w: float = Field(..., description="Radiative and convective upward loss through glazing [W]")
    conductive_wall_loss_w: float = Field(..., description="Conductive loss through insulated walls and floor [W]")
    wind_convective_loss_w: float = Field(..., description="External wind-induced convective penalty [W]")
    net_useful_heating_w: float = Field(..., description="Net useful thermal power entering load and storage [W]")


class ThermalSandboxRequest(BaseModel):
    """Stateless parameter set for live interactive thermodynamic sliders."""

    food_mass_kg: float = Field(default=1.0, ge=0.2, le=5.0, description="Food load mass [kg]")
    specific_heat_j_kgk: float = Field(default=3900.0, ge=1000.0, le=5000.0, description="Load specific heat [J/kg*K]")
    irradiance_wm2: float = Field(default=750.0, ge=100.0, le=1200.0, description="Solar irradiance [W/m^2]")
    ambient_temp_c: float = Field(default=28.0, ge=-10.0, le=50.0, description="Ambient temperature [deg C]")
    wind_speed_ms: float = Field(default=2.0, ge=0.0, le=25.0, description="Wind speed [m/s]")
    insulation_thickness_cm: float = Field(default=5.0, ge=1.0, le=12.0, description="Rock wool thickness [cm]")
    steel_mass_kg: float = Field(default=5.0, ge=0.0, le=15.0, description="Carbon steel storage plate mass [kg]")


class ThermalSandboxResponse(BaseModel):
    """Instantaneous thermodynamic calculation for live parameter sliders."""

    thermal_efficiency_pct: float = Field(..., description="Calculated thermal efficiency eta [%]")
    conventional_efficiency_pct: float = Field(..., description="Conventional oven baseline efficiency [%]")
    delta_t_c: float = Field(..., description="Useful temperature rise Delta T over 60 min standardized test [deg C]")
    useful_energy_kj: float = Field(..., description="Thermal energy Q transferred to food load [kJ]")
    predicted_peak_temp_c: float = Field(..., description="Predicted steady-state peak stagnation temperature [deg C]")
    predicted_retention_hours_above_100c: float = Field(
        ..., description="Estimated thermal retention duration above 100 deg C [hours]"
    )
    conductive_loss_reduction_pct: float = Field(..., description="Conductive heat-loss reduction vs conventional [%]")
    fluctuation_dampening_pct: float = Field(..., description="Temperature fluctuation dampening factor [%]")
    heat_balance_breakdown_watts: HeatBalanceBreakdown = Field(
        ..., description="Power balance decomposition in Watts"
    )


class BenchmarkComparisonMetric(BaseModel):
    """Individual comparative row in the benchmark comparison table."""

    metric_name: str
    unit: str
    optimized_value: str
    conventional_value: str
    improvement: str
    scientific_basis: str


class BenchmarkComparisonResponse(BaseModel):
    """Canonical experimental validation table based on Silva et al. (2025)."""

    title: str
    reference_source: str
    metrics: List[BenchmarkComparisonMetric]
