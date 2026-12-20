"""SolarCook Physical & Experimental Constants.

Single source of truth for all thermodynamic, geometric, optical,
meteorological, and environmental parameters validated in the empirical
solar box-cooker study by Silva et al. (2025):
'Thermal Performance Optimization and Field Validation of an Advanced Solar Box Cooker
with Sensible Heat Storage'.

All dimensions and parameters adhere strictly to SI units unless explicitly annotated.
"""

from dataclasses import asdict, dataclass
from enum import Enum
from typing import Any, Dict, Final

# ==============================================================================
# 0. Operational Enums
# ==============================================================================


class CookingFeasibilityStatus(str, Enum):
    """Categorical meteorological suitability status for solar cooking operations."""

    GO = "GO"
    CAUTION = "CAUTION"
    NO_GO = "NO_GO"


class OvenConfiguration(str, Enum):
    """Solar box cooker design configurations evaluated in Silva et al. (2025)."""

    OPTIMIZED = "OPTIMIZED"
    CONVENTIONAL = "CONVENTIONAL"


# ==============================================================================
# 1. Collector & Chamber Geometry (Silva et al., 2025)
# ==============================================================================

COLLECTOR_LENGTH_M: Final[float] = 1.20
"""Length of the solar box cooker collector aperture [m]. (120 cm)"""

COLLECTOR_WIDTH_M: Final[float] = 0.60
"""Width of the solar box cooker collector aperture [m]. (60 cm)"""

COLLECTOR_HEIGHT_M: Final[float] = 0.45
"""Internal height of the solar cooker thermal chamber [m]. (45 cm)"""

APERTURE_AREA_M2: Final[float] = 0.72
"""Gross aperture surface area receiving direct and diffuse solar irradiance [m^2].
Calculated as: A_0 = COLLECTOR_LENGTH_M * COLLECTOR_WIDTH_M = 1.20 * 0.60 = 0.72 m^2.
"""

CHAMBER_VOLUME_M3: Final[float] = 0.324
"""Internal enclosed air chamber volume [m^3].
Calculated as: V_0 = COLLECTOR_LENGTH_M * COLLECTOR_WIDTH_M * COLLECTOR_HEIGHT_M = 0.324 m^3.
"""


# ==============================================================================
# 2. Insulation & Thermal Resistance Specifications
# ==============================================================================

INSULATION_MATERIAL: Final[str] = "Rock Wool"
"""Insulation material lining the outer walls and base of the cooker."""

ROCK_WOOL_CONDUCTIVITY_W_MK: Final[float] = 0.04
"""Effective thermal conductivity of high-density rock wool [W/(m*K)]."""

DEFAULT_INSULATION_THICKNESS_M: Final[float] = 0.05
"""Validated insulation thickness used in optimized prototype [m]. (5.0 cm)"""

MIN_INSULATION_THICKNESS_M: Final[float] = 0.01
"""Parametric sandbox lower bound for insulation thickness [m]. (1.0 cm)"""

MAX_INSULATION_THICKNESS_M: Final[float] = 0.12
"""Parametric sandbox upper bound for insulation thickness [m]. (12.0 cm)"""

CONDUCTIVE_LOSS_REDUCTION_PCT: Final[float] = 30.0
"""Empirically verified conductive heat loss reduction relative to uninsulated/conventional design [%]."""

CONVENTIONAL_OVERALL_HEAT_LOSS_U_W_M2K: Final[float] = 4.20
"""Overall heat loss coefficient (U_L) for baseline unoptimized conventional box cooker [W/(m^2*K)]."""

OPTIMIZED_OVERALL_HEAT_LOSS_U_W_M2K: Final[float] = 2.94
"""Overall heat loss coefficient (U_L) for optimized prototype with 5 cm rock wool [W/(m^2*K)].
Represents 30% reduction: 4.20 * (1 - 0.30) = 2.94 W/(m^2*K).
"""


# ==============================================================================
# 3. Sensible Heat Storage / Thermal Mass (Steel Absorber Plate)
# ==============================================================================

THERMAL_MASS_MATERIAL: Final[str] = "Carbon Steel Plate"
"""Sensible heat storage medium positioned at the base of the cooking chamber."""

DEFAULT_STEEL_MASS_KG: Final[float] = 5.0
"""Experimental steel plate mass validated in Silva et al. (2025) [kg]. (5.0 kg)"""

MIN_STEEL_MASS_KG: Final[float] = 0.0
"""Sandbox lower bound: zero sensible heat storage mass [kg]."""

MAX_STEEL_MASS_KG: Final[float] = 15.0
"""Sandbox upper bound for steel thermal mass [kg]."""

STEEL_SPECIFIC_HEAT_J_KGK: Final[float] = 490.0
"""Specific heat capacity of carbon steel plate [J/(kg*K)]."""

FLUCTUATION_DAMPENING_PCT: Final[float] = 40.0
"""Reduction in internal temperature oscillations during cloud transits afforded by 5 kg steel plate [%]."""


# ==============================================================================
# 4. Optical & Glazing Properties
# ==============================================================================

GLAZING_COVER_TYPE: Final[str] = "Double-Glazed Tempered Glass"
"""Aperture glazing configuration to mitigate convective and radiative upward losses."""

INTERIOR_ABSORPTIVITY: Final[float] = 0.96
"""Solar absorptivity (alpha) of selective matte-black absorber coating (dimensionless, >0.95)."""

DOUBLE_GLAZING_TRANSMITTANCE: Final[float] = 0.82
"""Solar transmittance (tau) of double-glazed low-iron tempered glass cover (dimensionless)."""

CONVENTIONAL_GLAZING_TRANSMITTANCE: Final[float] = 0.76
"""Solar transmittance (tau) of standard single-glazed or untreated cover (dimensionless)."""

OPTICAL_EFFICIENCY_OPTIMIZED: Final[float] = 0.787
"""Effective optical efficiency product (tau * alpha) of the optimized cooker (0.82 * 0.96 = 0.7872 ~ 0.787)."""

OPTICAL_EFFICIENCY_CONVENTIONAL: Final[float] = 0.684
"""Effective optical efficiency product (tau * alpha) of the conventional cooker (0.76 * 0.90 = 0.684)."""


# ==============================================================================
# 5. Experimental Benchmark Metrics (Silva et al., 2025 - Figure 7 & Table 2)
# ==============================================================================

STANDARD_TEST_DURATION_MIN: Final[int] = 60
"""Duration of standardized steady-state international testing protocol [minutes]."""

STANDARD_TEST_DURATION_SEC: Final[int] = 3600
"""Duration of standardized steady-state test [seconds]."""

OPTIMIZED_BENCHMARK_EFFICIENCY: Final[float] = 0.38
"""Peak overall thermal conversion efficiency (eta) of optimized prototype (38%)."""

CONVENTIONAL_BENCHMARK_EFFICIENCY: Final[float] = 0.25
"""Peak overall thermal conversion efficiency (eta) of baseline conventional cooker (25%)."""

SAFE_COOKING_THRESHOLD_C: Final[float] = 100.0
"""Minimum sustained chamber temperature threshold for pasteurization and boiling [deg C]."""

OPTIMIZED_PEAK_TEMP_C: Final[float] = 180.0
"""Stagnation/peak internal chamber temperature measured in optimized cooker [deg C]."""

CONVENTIONAL_PEAK_TEMP_C: Final[float] = 150.0
"""Stagnation/peak internal chamber temperature measured in conventional cooker [deg C]."""

OPTIMIZED_TEMP_STABILITY_BAND_C: Final[float] = 3.0
"""Temperature stability swing band (+/- deg C) in optimized cooker under intermittent solar irradiance."""

CONVENTIONAL_TEMP_STABILITY_BAND_C: Final[float] = 8.0
"""Temperature stability swing band (+/- deg C) in conventional cooker under intermittent solar irradiance."""

OPTIMIZED_RETENTION_ABOVE_100C_HOURS: Final[float] = 3.2
"""Extended thermal retention period maintaining >100 deg C post-sunset / overcast conditions [hours]."""

CONVENTIONAL_RETENTION_ABOVE_100C_HOURS: Final[float] = 1.5
"""Thermal retention period maintaining >100 deg C post-sunset in conventional cooker [hours]."""


# ==============================================================================
# 6. Meteorological Operating Envelope & Glazing Tilt Calibration
# ==============================================================================

IRRADIANCE_MIN_WM2: Final[float] = 400.0
"""Lower boundary of experimental operating direct normal/global solar irradiance [W/m^2]."""

IRRADIANCE_MAX_WM2: Final[float] = 900.0
"""Upper boundary of validated solar irradiance range in field experiments [W/m^2]."""

IRRADIANCE_MARGINAL_MIN_WM2: Final[float] = 300.0
"""Strict lower cutoff irradiance below which solar cooking is non-viable (NO-GO) [W/m^2]."""

WIND_SPEED_GO_MAX_MS: Final[float] = 3.0
"""Maximum ambient wind speed permitting ideal GO operational conditions [m/s]."""

WIND_SPEED_CAUTION_MAX_MS: Final[float] = 5.0
"""Threshold wind speed above which external convective losses enforce a NO-GO state [m/s]."""

CLOUD_COVER_GO_MAX_PCT: Final[float] = 40.0
"""Maximum sky cloud cover percentage for optimal GO solar cooking conditions [%]."""

PAPER_REFERENCE_LATITUDE_DEG: Final[float] = 40.0
"""Reference experimental latitude for field validation (Viseu, Portugal, ~40 deg N) [deg]."""

PAPER_OPTIMAL_TILT_DEG: Final[float] = 15.0
"""Empirically verified fixed glazing tilt angle at latitude 40 deg N [deg]."""

MIN_PRACTICAL_TILT_DEG: Final[float] = 10.0
"""Practical minimum tilt angle to ensure self-cleaning rainwater runoff and drainage [deg]."""

MAX_PRACTICAL_TILT_DEG: Final[float] = 60.0
"""Practical maximum tilt angle to prevent pot tipping and maintain internal equilibrium [deg]."""

SIMULATION_START_HOUR: Final[int] = 9
"""Diurnal simulation starting hour (09:00 local solar time)."""

SIMULATION_END_HOUR: Final[int] = 17
"""Diurnal simulation ending hour (17:00 local solar time)."""


# ==============================================================================
# 7. Validated Dish Profiles
# ==============================================================================


@dataclass(frozen=True)
class DishPreset:
    """Standardized food preparation profile validated in Silva et al. (2025)."""

    id: str
    name: str
    duration_min: int
    default_mass_kg: float
    specific_heat_j_kgk: float
    min_chamber_temp_c: float
    description: str


DISH_PRESETS: Final[Dict[str, DishPreset]] = {
    "vegetables": DishPreset(
        id="vegetables",
        name="Mixed Vegetables",
        duration_min=60,
        default_mass_kg=1.0,
        specific_heat_j_kgk=3900.0,
        min_chamber_temp_c=100.0,
        description="Fresh seasonal diced vegetables cooked in a shallow darkened covered casserole.",
    ),
    "rice": DishPreset(
        id="rice",
        name="Steamed Rice",
        duration_min=90,
        default_mass_kg=1.2,
        specific_heat_j_kgk=3600.0,
        min_chamber_temp_c=100.0,
        description="Long-grain polished rice with 2:1 water-to-grain ratio in a sealed dark pot.",
    ),
    "bread": DishPreset(
        id="bread",
        name="Artisan Bread",
        duration_min=110,
        default_mass_kg=0.8,
        specific_heat_j_kgk=2800.0,
        min_chamber_temp_c=100.0,
        description="Traditional sourdough loaf requiring sustained baking temperatures above 100 deg C.",
    ),
    "cake": DishPreset(
        id="cake",
        name="Sponge Cake",
        duration_min=120,
        default_mass_kg=1.0,
        specific_heat_j_kgk=2700.0,
        min_chamber_temp_c=100.0,
        description="Delicate sponge cake needing uniform thermal diffusion without rapid temperature drops.",
    ),
}


# ==============================================================================
# 8. Preset Geographical Locations
# ==============================================================================


@dataclass(frozen=True)
class CityPreset:
    """Geographical and climatic reference location for solar cooking simulation."""

    id: str
    name: str
    latitude: float
    longitude: float
    timezone: str
    region: str


PRESET_CITIES: Final[Dict[str, CityPreset]] = {
    "bengaluru": CityPreset(
        id="bengaluru",
        name="Bengaluru, India",
        latitude=12.9716,
        longitude=77.5946,
        timezone="Asia/Kolkata",
        region="Tropical Deccan Plateau",
    ),
    "delhi": CityPreset(
        id="delhi",
        name="New Delhi, India",
        latitude=28.6139,
        longitude=77.2090,
        timezone="Asia/Kolkata",
        region="Indo-Gangetic Plain",
    ),
    "viseu": CityPreset(
        id="viseu",
        name="Viseu, Portugal",
        latitude=40.6566,
        longitude=-7.9125,
        timezone="Europe/Lisbon",
        region="Silva et al. (2025) Experimental Site",
    ),
}


# ==============================================================================
# 9. Biomass, Carbon & Indoor Air Quality (Phase 4 Continuity)
# ==============================================================================

TRADITIONAL_STOVE_EFFICIENCY: Final[float] = 0.15
"""Typical thermal efficiency of traditional three-stone biomass open fire (15%)."""

FIREWOOD_LOWER_HEATING_VALUE_J_KG: Final[float] = 16_000_000.0
"""Lower heating value (LHV) of air-dry fuelwood [J/kg]. (16.0 MJ/kg)"""

CO2_KG_PER_KG_FIREWOOD: Final[float] = 1.65
"""Lifecycle carbon dioxide emissions factor per kilogram of dry fuelwood combusted [kg CO2/kg wood]."""

PM25_GRAMS_PER_KG_FIREWOOD: Final[float] = 8.5
"""Hazardous indoor fine particulate matter (PM2.5) emission factor [g PM2.5/kg wood]."""


# ==============================================================================
# 10. Serialized Dictionary Provider for Frontend & API
# ==============================================================================


def get_all_constants_dict() -> Dict[str, Any]:
    """Compile all experimental and physical constants into a structured dictionary.

    Returns:
        Structured dictionary grouping geometric, thermal, optical, benchmark,
        meteorological, dish, city, and environmental constants.
    """
    return {
        "metadata": {
            "source": "Silva et al. (2025)",
            "title": "Thermal Performance Optimization and Field Validation of an Advanced Solar Box Cooker",
            "version": "1.0.0",
        },
        "geometry": {
            "collector_length_m": COLLECTOR_LENGTH_M,
            "collector_width_m": COLLECTOR_WIDTH_M,
            "collector_height_m": COLLECTOR_HEIGHT_M,
            "aperture_area_m2": APERTURE_AREA_M2,
            "chamber_volume_m3": CHAMBER_VOLUME_M3,
        },
        "insulation": {
            "material": INSULATION_MATERIAL,
            "thermal_conductivity_w_mk": ROCK_WOOL_CONDUCTIVITY_W_MK,
            "default_thickness_m": DEFAULT_INSULATION_THICKNESS_M,
            "min_thickness_m": MIN_INSULATION_THICKNESS_M,
            "max_thickness_m": MAX_INSULATION_THICKNESS_M,
            "conductive_loss_reduction_pct": CONDUCTIVE_LOSS_REDUCTION_PCT,
            "conventional_u_value_w_m2k": CONVENTIONAL_OVERALL_HEAT_LOSS_U_W_M2K,
            "optimized_u_value_w_m2k": OPTIMIZED_OVERALL_HEAT_LOSS_U_W_M2K,
        },
        "thermal_mass": {
            "material": THERMAL_MASS_MATERIAL,
            "default_steel_mass_kg": DEFAULT_STEEL_MASS_KG,
            "min_steel_mass_kg": MIN_STEEL_MASS_KG,
            "max_steel_mass_kg": MAX_STEEL_MASS_KG,
            "steel_specific_heat_j_kgk": STEEL_SPECIFIC_HEAT_J_KGK,
            "fluctuation_dampening_pct": FLUCTUATION_DAMPENING_PCT,
        },
        "optics": {
            "glazing_cover_type": GLAZING_COVER_TYPE,
            "interior_absorptivity": INTERIOR_ABSORPTIVITY,
            "double_glazing_transmittance": DOUBLE_GLAZING_TRANSMITTANCE,
            "conventional_glazing_transmittance": CONVENTIONAL_GLAZING_TRANSMITTANCE,
            "optical_efficiency_optimized": OPTICAL_EFFICIENCY_OPTIMIZED,
            "optical_efficiency_conventional": OPTICAL_EFFICIENCY_CONVENTIONAL,
        },
        "benchmarks": {
            "standard_test_duration_min": STANDARD_TEST_DURATION_MIN,
            "standard_test_duration_sec": STANDARD_TEST_DURATION_SEC,
            "optimized_benchmark_efficiency": OPTIMIZED_BENCHMARK_EFFICIENCY,
            "conventional_benchmark_efficiency": CONVENTIONAL_BENCHMARK_EFFICIENCY,
            "safe_cooking_threshold_c": SAFE_COOKING_THRESHOLD_C,
            "optimized_peak_temp_c": OPTIMIZED_PEAK_TEMP_C,
            "conventional_peak_temp_c": CONVENTIONAL_PEAK_TEMP_C,
            "optimized_temp_stability_band_c": OPTIMIZED_TEMP_STABILITY_BAND_C,
            "conventional_temp_stability_band_c": CONVENTIONAL_TEMP_STABILITY_BAND_C,
            "optimized_retention_above_100c_hours": OPTIMIZED_RETENTION_ABOVE_100C_HOURS,
            "conventional_retention_above_100c_hours": CONVENTIONAL_RETENTION_ABOVE_100C_HOURS,
        },
        "meteorology_envelope": {
            "irradiance_min_wm2": IRRADIANCE_MIN_WM2,
            "irradiance_max_wm2": IRRADIANCE_MAX_WM2,
            "irradiance_marginal_min_wm2": IRRADIANCE_MARGINAL_MIN_WM2,
            "wind_speed_go_max_ms": WIND_SPEED_GO_MAX_MS,
            "wind_speed_caution_max_ms": WIND_SPEED_CAUTION_MAX_MS,
            "cloud_cover_go_max_pct": CLOUD_COVER_GO_MAX_PCT,
            "paper_reference_latitude_deg": PAPER_REFERENCE_LATITUDE_DEG,
            "paper_optimal_tilt_deg": PAPER_OPTIMAL_TILT_DEG,
            "min_practical_tilt_deg": MIN_PRACTICAL_TILT_DEG,
            "max_practical_tilt_deg": MAX_PRACTICAL_TILT_DEG,
            "simulation_start_hour": SIMULATION_START_HOUR,
            "simulation_end_hour": SIMULATION_END_HOUR,
        },
        "dish_presets": {key: asdict(dish) for key, dish in DISH_PRESETS.items()},
        "preset_cities": {key: asdict(city) for key, city in PRESET_CITIES.items()},
        "biomass_impact": {
            "traditional_stove_efficiency": TRADITIONAL_STOVE_EFFICIENCY,
            "firewood_lower_heating_value_j_kg": FIREWOOD_LOWER_HEATING_VALUE_J_KG,
            "co2_kg_per_kg_firewood": CO2_KG_PER_KG_FIREWOOD,
            "pm25_grams_per_kg_firewood": PM25_GRAMS_PER_KG_FIREWOOD,
        },
    }
