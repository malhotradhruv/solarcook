"""SolarCook Biomass, Carbon & Indoor Air Quality Impact Engine.

Calculates thermodynamic-to-biomass displacement, CO2 emissions avoidance,
indoor particulate matter (PM2.5) health equivalents, SQLite persistence,
and community-scale (1 to 1,000+ households/year) clean-cooking projections.
"""

import datetime
from dataclasses import dataclass
from typing import Any, Dict, List, Optional, Tuple

from constants import (
    CO2_KG_PER_KG_FIREWOOD,
    DISH_PRESETS,
    FIREWOOD_LOWER_HEATING_VALUE_J_KG,
    PM25_GRAMS_PER_KG_FIREWOOD,
    TRADITIONAL_STOVE_EFFICIENCY,
)
from database import get_db_connection
from schemas.impact import (
    CommunityProjectionResponse,
    LedgerTotalsResponse,
    LoggedMealResponse,
    MealLogCreateRequest,
    ScalingCurvePoint,
)

# Reference conversion constants
CO2_ANNUAL_ABSORPTION_PER_TREE_KG = 21.77  # kg CO2 absorbed/year by a mature tree
WHO_DAILY_PM25_LIMIT_GRAMS = 0.000300  # 15 ug/m^3 * 20 m^3/day = 300 ug = 0.0003 g
INDOOR_KITCHEN_INTAKE_FRACTION = 0.04  # 4% of smoke inhaled directly by kitchen occupants

# Community model assumptions
SOLAR_COOKING_DAYS_PER_YEAR = 260
SOLAR_MEALS_PER_DAY_PER_HOUSEHOLD = 1.5
ASSUMED_SOLAR_MEALS_PER_HOUSEHOLD_YEAR = int(SOLAR_COOKING_DAYS_PER_YEAR * SOLAR_MEALS_PER_DAY_PER_HOUSEHOLD)  # 390


@dataclass(frozen=True)
class MealImpactMetrics:
    """Calculated biomass and atmospheric impact figures for a single meal."""

    useful_thermal_energy_kj: float
    useful_thermal_energy_mj: float
    firewood_saved_kg: float
    co2_avoided_kg: float
    pm25_avoided_g: float
    clean_kitchen_hours: float
    who_daily_pm25_budgets_spared: float
    mature_trees_preserved_annual_equiv: float


def calculate_meal_impact(
    dish_id: str,
    food_mass_kg: float,
    duration_min: Optional[int] = None,
    useful_thermal_energy_kj: Optional[float] = None,
) -> MealImpactMetrics:
    """Compute thermodynamic-to-biomass, carbon, and PM2.5 avoidance figures.

    Args:
        dish_id: Food preset ID ("vegetables", "rice", "bread", "cake").
        food_mass_kg: Mass of prepared food load [kg].
        duration_min: Optional cooking duration [min]. Defaults to preset duration.
        useful_thermal_energy_kj: Optional explicit simulation energy Q [kJ].

    Returns:
        MealImpactMetrics containing physical, carbon, and health metrics.
    """
    dish_preset = DISH_PRESETS.get(dish_id, DISH_PRESETS["rice"])
    actual_duration = duration_min if duration_min is not None else dish_preset.duration_min

    # 1. Useful Solar Thermal Energy Q
    if useful_thermal_energy_kj is not None and useful_thermal_energy_kj > 0.0:
        q_kj = float(useful_thermal_energy_kj)
        q_mj = q_kj / 1000.0
    else:
        # Sensible heating from 25 C to 100 C (Delta T = 75 K) plus duration maintenance
        delta_t = 75.0
        maintenance_factor = 1.0 + 0.25 * (actual_duration / 60.0)
        q_joules = food_mass_kg * dish_preset.specific_heat_j_kgk * delta_t * maintenance_factor
        q_kj = q_joules / 1000.0
        q_mj = q_joules / 1e6

    # 2. Equivalent Firewood Saved
    # E_biomass_MJ = Q_useful_MJ / eta_biomass
    # m_firewood_kg = E_biomass_MJ / LHV_wood_MJ
    # Using eta = 0.15 and LHV = 16.0 MJ/kg: firewood_kg = Q_MJ / (0.15 * 16.0) = Q_MJ / 2.4
    lhv_wood_mj = FIREWOOD_LOWER_HEATING_VALUE_J_KG / 1e6  # 16.0 MJ/kg
    e_biomass_mj = q_mj / TRADITIONAL_STOVE_EFFICIENCY
    firewood_kg = e_biomass_mj / lhv_wood_mj

    # 3. Carbon Emissions Avoided
    co2_kg = firewood_kg * CO2_KG_PER_KG_FIREWOOD

    # 4. Indoor Air Particulate Matter Avoided
    pm25_g = firewood_kg * PM25_GRAMS_PER_KG_FIREWOOD

    # 5. Health & Ecological Equivalents
    clean_hours = actual_duration / 60.0
    inhaled_pm25_g = pm25_g * INDOOR_KITCHEN_INTAKE_FRACTION
    who_budgets = inhaled_pm25_g / WHO_DAILY_PM25_LIMIT_GRAMS
    trees_equiv = co2_kg / CO2_ANNUAL_ABSORPTION_PER_TREE_KG

    return MealImpactMetrics(
        useful_thermal_energy_kj=round(q_kj, 1),
        useful_thermal_energy_mj=round(q_mj, 3),
        firewood_saved_kg=round(firewood_kg, 3),
        co2_avoided_kg=round(co2_kg, 3),
        pm25_avoided_g=round(pm25_g, 2),
        clean_kitchen_hours=round(clean_hours, 2),
        who_daily_pm25_budgets_spared=round(who_budgets, 1),
        mature_trees_preserved_annual_equiv=round(trees_equiv, 4),
    )


def map_row_to_logged_meal(row: Any) -> LoggedMealResponse:
    """Convert SQLite Row into a rich LoggedMealResponse schema."""
    firewood_kg = float(row["firewood_saved_kg"])
    co2_kg = float(row["co2_avoided_kg"])
    pm25_g = float(row["pm25_avoided_g"])
    duration_min = int(row["duration_min"])

    clean_hours = round(duration_min / 60.0, 2)
    who_budgets = round((pm25_g * INDOOR_KITCHEN_INTAKE_FRACTION) / WHO_DAILY_PM25_LIMIT_GRAMS, 1)
    trees_equiv = round(co2_kg / CO2_ANNUAL_ABSORPTION_PER_TREE_KG, 4)

    return LoggedMealResponse(
        id=int(row["id"]),
        dish_id=str(row["dish_id"]),
        dish_name=str(row["dish_name"]),
        location_name=str(row["location_name"]),
        food_mass_kg=round(float(row["food_mass_kg"]), 2),
        duration_min=duration_min,
        peak_temp_c=round(float(row["peak_temp_c"]), 1),
        thermal_efficiency_pct=round(float(row["thermal_efficiency_pct"]), 1),
        useful_thermal_energy_kj=round(float(row["useful_thermal_energy_kj"]), 1),
        firewood_saved_kg=round(firewood_kg, 3),
        co2_avoided_kg=round(co2_kg, 3),
        pm25_avoided_g=round(pm25_g, 2),
        notes=row["notes"],
        logged_at=str(row["logged_at"]),
        clean_kitchen_hours=clean_hours,
        who_daily_pm25_budgets_spared=who_budgets,
        mature_trees_preserved_annual_equiv=trees_equiv,
    )


def log_meal_record(request: MealLogCreateRequest) -> Tuple[LoggedMealResponse, LedgerTotalsResponse]:
    """Calculate impact, insert into SQLite database, and return the record with updated totals."""
    dish_preset = DISH_PRESETS.get(request.dish_id, DISH_PRESETS["rice"])
    duration = request.duration_min if request.duration_min is not None else dish_preset.duration_min

    impact = calculate_meal_impact(
        dish_id=request.dish_id,
        food_mass_kg=request.food_mass_kg,
        duration_min=duration,
        useful_thermal_energy_kj=request.useful_thermal_energy_kj,
    )

    logged_at_iso = datetime.datetime.now().strftime("%Y-%m-%dT%H:%M:%S")

    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO logged_meals (
                dish_id, dish_name, location_name, food_mass_kg, duration_min,
                peak_temp_c, thermal_efficiency_pct, useful_thermal_energy_kj,
                firewood_saved_kg, co2_avoided_kg, pm25_avoided_g, notes, logged_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
            """,
            (
                request.dish_id,
                dish_preset.name,
                request.location_name,
                request.food_mass_kg,
                duration,
                request.peak_temp_c,
                request.thermal_efficiency_pct,
                impact.useful_thermal_energy_kj,
                impact.firewood_saved_kg,
                impact.co2_avoided_kg,
                impact.pm25_avoided_g,
                request.notes,
                logged_at_iso,
            ),
        )
        conn.commit()
        new_id = cursor.lastrowid

        cursor.execute("SELECT * FROM logged_meals WHERE id = ?;", (new_id,))
        new_row = cursor.fetchone()

    meal_response = map_row_to_logged_meal(new_row)
    totals = get_ledger_totals()
    return meal_response, totals


def get_logged_meals(limit: int = 25) -> Tuple[List[LoggedMealResponse], int]:
    """Retrieve logged meal records sorted in reverse chronological order."""
    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) FROM logged_meals;")
        total_count = cursor.fetchone()[0]

        cursor.execute(
            "SELECT * FROM logged_meals ORDER BY id DESC LIMIT ?;",
            (limit,),
        )
        rows = cursor.fetchall()

    return [map_row_to_logged_meal(r) for r in rows], total_count


def delete_logged_meal(meal_id: int) -> bool:
    """Delete a logged meal record by its database primary key.

    Returns:
        True if record was found and deleted, False otherwise.
    """
    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM logged_meals WHERE id = ?;", (meal_id,))
        conn.commit()
        return cursor.rowcount > 0


def get_ledger_totals() -> LedgerTotalsResponse:
    """Aggregate cumulative recorded metrics across the entire logged meals ledger."""
    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT
                COUNT(*) as count,
                COALESCE(SUM(useful_thermal_energy_kj), 0.0) as sum_energy_kj,
                COALESCE(SUM(firewood_saved_kg), 0.0) as sum_firewood_kg,
                COALESCE(SUM(co2_avoided_kg), 0.0) as sum_co2_kg,
                COALESCE(SUM(pm25_avoided_g), 0.0) as sum_pm25_g,
                COALESCE(SUM(duration_min), 0) as sum_duration_min,
                COALESCE(AVG(thermal_efficiency_pct), 38.0) as avg_efficiency
            FROM logged_meals;
            """
        )
        row = cursor.fetchone()

    count = int(row["count"])
    sum_energy_mj = round(float(row["sum_energy_kj"]) / 1000.0, 2)
    sum_firewood = round(float(row["sum_firewood_kg"]), 2)
    sum_co2 = round(float(row["sum_co2_kg"]), 2)
    sum_pm25 = round(float(row["sum_pm25_g"]), 1)
    clean_hours = round(float(row["sum_duration_min"]) / 60.0, 1)
    avg_eff = round(float(row["avg_efficiency"]), 1)

    if count > 0:
        avg_fw = round(sum_firewood / count, 3)
        avg_co2 = round(sum_co2 / count, 3)
        avg_pm25 = round(sum_pm25 / count, 2)
    else:
        avg_fw = 0.250
        avg_co2 = round(0.250 * CO2_KG_PER_KG_FIREWOOD, 3)
        avg_pm25 = round(0.250 * PM25_GRAMS_PER_KG_FIREWOOD, 2)

    return LedgerTotalsResponse(
        total_meals_logged=count,
        total_thermal_energy_mj=sum_energy_mj,
        total_firewood_saved_kg=sum_firewood,
        total_co2_avoided_kg=sum_co2,
        total_pm25_avoided_g=sum_pm25,
        total_clean_cooking_hours=clean_hours,
        mean_thermal_efficiency_pct=avg_eff,
        avg_firewood_saved_per_meal_kg=avg_fw,
        avg_co2_avoided_per_meal_kg=avg_co2,
        avg_pm25_avoided_per_meal_g=avg_pm25,
    )


def calculate_community_projection(
    households: int = 100,
    ledger_totals: Optional[LedgerTotalsResponse] = None,
) -> Tuple[CommunityProjectionResponse, List[ScalingCurvePoint]]:
    """Compute annualized clean-cooking community impacts for requested household count.

    Uses 260 clear solar days * 1.5 meals = 390 solar meals/household/year, scaled
    by the user's empirical average meal biomass displacement figures.
    """
    totals = ledger_totals or get_ledger_totals()

    avg_firewood = totals.avg_firewood_saved_per_meal_kg
    avg_co2 = totals.avg_co2_avoided_per_meal_kg
    avg_pm25 = totals.avg_pm25_avoided_per_meal_g
    avg_duration_h = (
        round(totals.total_clean_cooking_hours / totals.total_meals_logged, 2)
        if totals.total_meals_logged > 0
        else 1.5
    )

    annual_meals = households * ASSUMED_SOLAR_MEALS_PER_HOUSEHOLD_YEAR
    annual_fw_kg = round(annual_meals * avg_firewood, 1)
    annual_fw_tonnes = round(annual_fw_kg / 1000.0, 2)
    annual_co2_kg = round(annual_meals * avg_co2, 1)
    annual_co2_tonnes = round(annual_co2_kg / 1000.0, 2)
    annual_pm25_kg = round((annual_meals * avg_pm25) / 1000.0, 2)
    annual_trees = round(annual_co2_kg / CO2_ANNUAL_ABSORPTION_PER_TREE_KG, 1)
    annual_clean_hours = round(annual_meals * avg_duration_h, 1)

    projection = CommunityProjectionResponse(
        households_count=households,
        assumed_solar_meals_per_household_year=ASSUMED_SOLAR_MEALS_PER_HOUSEHOLD_YEAR,
        annual_community_meals=annual_meals,
        annual_firewood_saved_kg=annual_fw_kg,
        annual_firewood_saved_tonnes=annual_fw_tonnes,
        annual_co2_avoided_kg=annual_co2_kg,
        annual_co2_avoided_tonnes=annual_co2_tonnes,
        annual_pm25_avoided_kg=annual_pm25_kg,
        annual_mature_trees_preserved=annual_trees,
        annual_clean_kitchen_hours=annual_clean_hours,
    )

    # Pre-calculated 6-point scaling curve for instant frontend rendering [1, 10, 50, 100, 500, 1000]
    scaling_steps = [1, 10, 50, 100, 500, 1000]
    scaling_curve: List[ScalingCurvePoint] = []

    for h_count in scaling_steps:
        m_count = h_count * ASSUMED_SOLAR_MEALS_PER_HOUSEHOLD_YEAR
        fw_t = round((m_count * avg_firewood) / 1000.0, 2)
        co2_t = round((m_count * avg_co2) / 1000.0, 2)
        pm_kg = round((m_count * avg_pm25) / 1000.0, 2)
        tr = round((m_count * avg_co2) / CO2_ANNUAL_ABSORPTION_PER_TREE_KG, 1)

        scaling_curve.append(
            ScalingCurvePoint(
                households=h_count,
                annual_community_meals=m_count,
                annual_firewood_saved_tonnes=fw_t,
                annual_co2_avoided_tonnes=co2_t,
                annual_pm25_avoided_kg=pm_kg,
                annual_mature_trees_preserved=tr,
            )
        )

    return projection, scaling_curve
