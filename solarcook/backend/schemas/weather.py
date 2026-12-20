"""Pydantic v2 schemas for meteorological data, solar tilt advisory, and cooking feasibility."""

from typing import List, Literal
from pydantic import BaseModel, Field


class HourlyWeatherPoint(BaseModel):
    """Hourly meteorological observation and solar cooking feasibility classification."""

    timestamp: str = Field(..., description="ISO 8601 timestamp in local solar time (e.g., '2026-11-24T09:00')")
    hour_label: str = Field(..., description="Human-readable hour label (e.g., '09:00')")
    irradiance_wm2: float = Field(..., description="Global/surface shortwave solar irradiance [W/m^2]")
    cloud_cover_pct: float = Field(..., ge=0.0, le=100.0, description="Total sky cloud cover percentage [%]")
    ambient_temp_c: float = Field(..., description="2-meter ambient dry-bulb temperature [deg C]")
    wind_speed_ms: float = Field(..., ge=0.0, description="10-meter surface wind speed [m/s]")
    status: Literal["GO", "CAUTION", "NO-GO"] = Field(..., description="Deterministic cooking suitability status")
    within_validated_irradiance_band: bool = Field(
        ...,
        description="Whether irradiance is within Silva et al. (2025) validated 400-900 W/m^2 operating band",
    )
    within_validated_wind_limit: bool = Field(
        ...,
        description="Whether wind speed is <= 3.0 m/s as validated in field tests",
    )
    advisory_reason: str = Field(..., description="Concise diagnostic rationale explaining the feasibility status")


class TiltAdvisory(BaseModel):
    """Optimal glazing tilt and orientation geometry calculated via Cooper's declination model."""

    recommended_tilt_deg: float = Field(
        ...,
        description="Glazing tilt angle relative to horizontal plane [degrees], clamped to [10.0, 60.0]",
    )
    azimuth_direction: str = Field(
        ...,
        description="Collector facing direction ('South', 'North', or 'Zenith / Flat')",
    )
    solar_declination_deg: float = Field(
        ...,
        description="Solar declination angle delta for the target date [degrees]",
    )
    latitude_deg: float = Field(..., description="Collector geographic latitude [degrees]")
    calibration_note: str = Field(
        ...,
        description="Explanation of how the tilt adapts Silva et al.'s 15.0 deg reference tilt at 40 deg N",
    )


class CityPresetResponse(BaseModel):
    """Pre-calibrated reference city preset."""

    id: str
    name: str
    latitude: float
    longitude: float
    timezone: str
    region: str


class WeatherFeasibilityResponse(BaseModel):
    """Comprehensive weather feasibility report and solar cooking envelope."""

    location_name: str = Field(..., description="Display name of target location")
    latitude: float = Field(..., description="Latitude of target location")
    longitude: float = Field(..., description="Longitude of target location")
    timezone: str = Field(..., description="Local solar timezone string (e.g. 'Asia/Kolkata')")
    date: str = Field(..., description="Target date in ISO format (YYYY-MM-DD)")
    simulate_cloud_drop: bool = Field(
        ...,
        description="Whether midday transient cloud perturbation was applied (12:00-13:00)",
    )
    overall_status: Literal["GO", "CAUTION", "NO-GO"] = Field(
        ...,
        description="Aggregate cooking window feasibility status across 09:00-17:00",
    )
    go_hours_count: int = Field(..., description="Number of hours in cooking window classified as GO")
    peak_irradiance_wm2: float = Field(
        ...,
        description="Maximum solar irradiance inside the 09:00-17:00 cooking window [W/m^2]",
    )
    mean_wind_speed_ms: float = Field(
        ...,
        description="Average wind speed inside the 09:00-17:00 cooking window [m/s]",
    )
    tilt_advisory: TiltAdvisory = Field(..., description="Latitude and seasonal tilt geometry advisory")
    cooking_window_hourly: List[HourlyWeatherPoint] = Field(
        ...,
        description="9 hourly records covering the standardized 09:00 to 17:00 cooking window",
    )
    full_day_hourly: List[HourlyWeatherPoint] = Field(
        ...,
        description="All 24 hourly records for the target calendar date",
    )
