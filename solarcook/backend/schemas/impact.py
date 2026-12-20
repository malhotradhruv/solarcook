"""Pydantic v2 schemas for biomass displacement, carbon emissions avoidance, and health metrics."""

from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class MealLogCreateRequest(BaseModel):
    """Payload to log a completed solar cooking session into the SQLite ledger."""

    dish_id: Literal["vegetables", "rice", "bread", "cake"] = Field(
        ...,
        description="Validated food profile key",
    )
    location_name: str = Field(
        default="Bengaluru, India",
        description="Cooking geographical location",
    )
    food_mass_kg: float = Field(
        ...,
        gt=0.1,
        le=10.0,
        description="Mass of food/water cooked [kg]",
    )
    duration_min: Optional[int] = Field(
        default=None,
        ge=10,
        le=360,
        description="Actual cooking duration [minutes] (defaults to dish preset duration)",
    )
    peak_temp_c: float = Field(
        default=165.0,
        ge=50.0,
        le=250.0,
        description="Peak chamber temperature attained during session [deg C]",
    )
    thermal_efficiency_pct: float = Field(
        default=38.0,
        ge=1.0,
        le=95.0,
        description="Session thermal conversion efficiency eta [%]",
    )
    useful_thermal_energy_kj: Optional[float] = Field(
        default=None,
        gt=0.0,
        description="Useful thermal energy Q [kJ] from Phase 3 simulation (computed if omitted)",
    )
    notes: Optional[str] = Field(
        default=None,
        max_length=240,
        description="User notes or observation details",
    )


class LoggedMealResponse(BaseModel):
    """Recorded solar cooking event with associated biomass and air-quality impact."""

    id: int
    dish_id: str
    dish_name: str
    location_name: str
    food_mass_kg: float
    duration_min: int
    peak_temp_c: float
    thermal_efficiency_pct: float
    useful_thermal_energy_kj: float
    firewood_saved_kg: float
    co2_avoided_kg: float
    pm25_avoided_g: float
    notes: Optional[str] = None
    logged_at: str

    # Human-centered ecological & health equivalents
    clean_kitchen_hours: float
    who_daily_pm25_budgets_spared: float
    mature_trees_preserved_annual_equiv: float


class MealsListResponse(BaseModel):
    """Paginated collection of logged meal records."""

    meals: List[LoggedMealResponse]
    count: int


class LedgerTotalsResponse(BaseModel):
    """Cumulative totals and averages across all recorded meals in the SQLite database."""

    total_meals_logged: int
    total_thermal_energy_mj: float
    total_firewood_saved_kg: float
    total_co2_avoided_kg: float
    total_pm25_avoided_g: float
    total_clean_cooking_hours: float
    mean_thermal_efficiency_pct: float
    avg_firewood_saved_per_meal_kg: float
    avg_co2_avoided_per_meal_kg: float
    avg_pm25_avoided_per_meal_g: float


class ScalingCurvePoint(BaseModel):
    """Individual point on the 1 to 1,000 households community scaling curve."""

    households: int
    annual_community_meals: int
    annual_firewood_saved_tonnes: float
    annual_co2_avoided_tonnes: float
    annual_pm25_avoided_kg: float
    annual_mature_trees_preserved: float


class CommunityProjectionResponse(BaseModel):
    """Annual community-wide clean cooking projections based on user ledger metrics."""

    households_count: int
    assumed_solar_meals_per_household_year: int
    annual_community_meals: int
    annual_firewood_saved_kg: float
    annual_firewood_saved_tonnes: float
    annual_co2_avoided_kg: float
    annual_co2_avoided_tonnes: float
    annual_pm25_avoided_kg: float
    annual_mature_trees_preserved: float
    annual_clean_kitchen_hours: float


class ImpactSummaryResponse(BaseModel):
    """Composite response uniting cumulative ledger, community projection, and scaling curve."""

    ledger_totals: LedgerTotalsResponse
    community_projection: CommunityProjectionResponse
    scaling_curve: List[ScalingCurvePoint]
    recent_meals: List[LoggedMealResponse]


class MealLogCreateResponse(BaseModel):
    """Response returned upon successfully inserting a new meal record."""

    meal: LoggedMealResponse
    ledger_totals: LedgerTotalsResponse
