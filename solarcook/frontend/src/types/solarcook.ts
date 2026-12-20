/**
 * solarcook.ts
 * TypeScript type definitions mirroring FastAPI Pydantic schemas
 * Grounded in Silva et al. (2025)
 */

export type FeasibilityStatus = 'GO' | 'CAUTION' | 'NO-GO' | 'NO_GO';

export interface TiltAdvisory {
  recommended_tilt_deg: number;
  latitude_deg: number;
  solar_declination_deg: number;
  azimuth_direction: string;
  calibration_note: string;
  optimal_orientation?: string;
  notes?: string;
}

export interface HourlyWeatherPoint {
  timestamp?: string;
  hour_label?: string;
  hour_str?: string;
  irradiance_wm2: number;
  ambient_temp_c: number;
  wind_speed_ms: number;
  cloud_cover_pct: number;
  solar_zenith_deg?: number;
  status: FeasibilityStatus;
  advisory_reason?: string;
  status_reason?: string;
}

export interface WeatherFeasibilityResponse {
  location_name: string;
  latitude: number;
  longitude: number;
  date: string;
  overall_status: FeasibilityStatus;
  go_hours_count: number;
  peak_irradiance_wm2: number;
  mean_ambient_temp_c: number;
  mean_wind_speed_ms: number;
  mean_cloud_cover_pct: number;
  tilt_advisory: TiltAdvisory;
  cooking_window_hourly: HourlyWeatherPoint[];
  verdict_summary: string;
}

export interface SimulationPoint {
  time_str: string;
  time_hour: number;
  irradiance_wm2: number;
  ambient_temp_c: number;
  optimized_temp_c: number;
  conventional_temp_c: number;
  delta_temp_c: number;
  useful_heat_flow_w: number;
  glazing_loss_w: number;
  conductive_loss_w: number;
  is_cloud_transit?: boolean;
}

export interface ThermalMetrics {
  optimized_peak_temp_c: number;
  conventional_peak_temp_c: number;
  optimized_efficiency_pct: number;
  conventional_efficiency_pct: number;
  optimized_retention_above_100c_hours: number;
  conventional_retention_above_100c_hours: number;
  useful_thermal_energy_kj: number;
  conductive_loss_reduction_pct: number;
  cloud_transit_stability_advantage: string;
}

export interface CookWindow {
  start_time: string;
  end_time: string;
  duration_min: number;
  mean_temp_c: number;
  min_temp_c: number;
  max_temp_c: number;
  stability_band_c: number;
}

export interface CloudSurvivalVerdict {
  survives_cloud_drop: boolean;
  verdict_badge: 'SURVIVES_PASSING_CLOUDS' | 'MARGINAL_BUFFER' | 'INSUFFICIENT_SOLAR_CHARGE';
  min_temp_during_window_c: number;
  thermal_buffer_margin_c: number;
  explanation: string;
}

export interface MealSchedule {
  is_cookable: boolean;
  dish_name: string;
  dish_duration_min: number;
  best_window: CookWindow | null;
  earliest_valid_window: CookWindow | null;
  closest_near_miss_window: CookWindow | null;
  conventional_oven_succeeds: boolean;
  cloud_survival_verdict: CloudSurvivalVerdict;
}

export interface ThermalSimulationResponse {
  location_name: string;
  date: string;
  dish: {
    id: string;
    name: string;
    duration_min: number;
    default_mass_kg: number;
    specific_heat_j_kgk: number;
    min_chamber_temp_c: number;
    description: string;
  };
  weather_summary: {
    overall_status: FeasibilityStatus;
    go_hours_count?: number;
    peak_irradiance_wm2: number;
    mean_wind_speed_ms: number;
    tilt_advisory?: TiltAdvisory;
  };
  hourly_series: SimulationPoint[];
  high_res_series: SimulationPoint[];
  summary_metrics: ThermalMetrics;
  meal_schedule: MealSchedule;
}

export interface ThermalSandboxRequest {
  food_mass_kg: number;
  specific_heat_j_kgk: number;
  irradiance_wm2: number;
  ambient_temp_c: number;
  wind_speed_ms: number;
  insulation_thickness_cm: number;
  steel_mass_kg: number;
}

export interface ThermalSandboxResponse {
  thermal_efficiency_pct: number;
  delta_t_c: number;
  estimated_peak_temp_c: number;
  conductive_loss_reduction_pct: number;
  thermal_fluctuation_dampening_pct: number;
  heat_balance: {
    useful_cooking_w: number;
    glazing_loss_w: number;
    conductive_wall_loss_w: number;
    wind_convection_loss_w: number;
    total_loss_w: number;
  };
  formula_audit: {
    q_useful_j: number;
    q_solar_in_j: number;
    aperture_area_m2: number;
    test_duration_sec: number;
  };
}

export interface MealRecord {
  id: number;
  timestamp: string;
  dish_id: string;
  dish_name: string;
  location_name: string;
  food_mass_kg: number;
  duration_min: number;
  peak_temp_c: number;
  thermal_efficiency_pct: number;
  useful_thermal_energy_kj: number;
  firewood_saved_kg: number;
  co2_avoided_kg: number;
  pm25_avoided_g: number;
  notes?: string;
}

export interface ImpactSummaryResponse {
  ledger_totals: {
    total_meals_cooked: number;
    total_firewood_saved_kg: number;
    total_co2_avoided_kg: number;
    total_pm25_avoided_g: number;
    trees_equivalent: number;
    who_clean_air_days: number;
  };
  community_projection: {
    cohort_households: number;
    annual_meals_cooked: number;
    annual_firewood_saved_tonnes: number;
    annual_co2_avoided_tonnes: number;
    annual_trees_equivalent: number;
    annual_pm25_avoided_kg: number;
    smoke_free_kitchen_hours: number;
  };
  recent_meals: MealRecord[];
}

export interface BenchmarkComparisonItem {
  metric_name: string;
  unit: string;
  optimized_value: string;
  conventional_value: string;
  relative_improvement: string;
  silva_reference: string;
}

export interface BenchmarkComparisonResponse {
  description: string;
  metrics: BenchmarkComparisonItem[];
}

export interface DailyPlannerItem {
  date: string;
  day_name: string;
  day_of_week: string;
  overall_status: FeasibilityStatus;
  peak_irradiance_wm2: number;
  mean_wind_speed_ms: number;
  recommended_tilt_deg: number;
  predicted_peak_temp_c: number;
  hours_above_100c: number;
  cookable_dishes: string[];
  best_dish_recommendation: string;
}

export interface WeeklyPlannerResponse {
  location_name: string;
  latitude: number;
  longitude: number;
  total_cookable_days: number;
  optimal_go_days: number;
  days: DailyPlannerItem[];
}

export interface CityComparisonItem {
  city_id: string;
  location_name: string;
  latitude_deg: number;
  longitude_deg: number;
  recommended_tilt_deg: number;
  azimuth_direction: string;
  solar_declination_deg: number;
  peak_irradiance_wm2: number;
  mean_wind_speed_ms: number;
  overall_status: FeasibilityStatus;
  optimized_peak_temp_c: number;
  optimized_hours_above_100c: number;
  optimized_efficiency_pct: number;
  best_window?: string | null;
  survives_cloud_drop?: boolean;
  hourly_temps?: number[];
}

export interface CityComparisonResponse {
  selected_dish_id?: string;
  selected_dish_name?: string;
  simulate_cloud_drop?: boolean;
  target_date?: string;
  cities: CityComparisonItem[];
}
