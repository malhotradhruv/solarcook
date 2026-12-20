import { useState, useEffect, useCallback, useRef } from 'react';
import {
  getConstants,
  getPresetCities,
  getWeatherFeasibility,
  getThermalSimulation,
  postThermalSandbox,
  getBenchmarkComparison,
  logMealRecord,
  deleteMealRecord,
  getImpactSummary,
  getWeeklyPlanner,
} from '../api/client';

export function useSolarCookData() {
  // Navigation & Control States
  const [selectedCity, setSelectedCity] = useState('bengaluru');
  const [customCoords, setCustomCoords] = useState(null); // { lat, lon, name }
  const [selectedDate, setSelectedDate] = useState(null); // specific date selection (YYYY-MM-DD)
  const [selectedDish, setSelectedDish] = useState('rice');
  const [foodMassKg, setFoodMassKg] = useState(null);
  const [simulateCloudDrop, setSimulateCloudDrop] = useState(false);
  const [useReferenceBenchmark, setUseReferenceBenchmark] = useState(false);

  // Sandbox parameter states
  const [insulationThicknessCm, setInsulationThicknessCm] = useState(5.0);
  const [steelMassKg, setSteelMassKg] = useState(5.0);
  const [sandboxIrradiance, setSandboxIrradiance] = useState(750.0);
  const [sandboxAmbientTemp, setSandboxAmbientTemp] = useState(28.0);
  const [sandboxWindSpeed, setSandboxWindSpeed] = useState(2.0);

  // Community scaling slider
  const [communityHouseholds, setCommunityHouseholds] = useState(100);

  // Telemetry Payloads
  const [constants, setConstants] = useState(null);
  const [cities, setCities] = useState([]);
  const [weather, setWeather] = useState(null);
  const [simulation, setSimulation] = useState(null);
  const [benchmarkComparison, setBenchmarkComparison] = useState(null);
  const [impactSummary, setImpactSummary] = useState(null);
  const [sandboxTelemetry, setSandboxTelemetry] = useState(null);
  const [weeklyPlanner, setWeeklyPlanner] = useState(null);

  // Status flags
  const [loading, setLoading] = useState(true);
  const [simLoading, setSimLoading] = useState(false);
  const [weeklyLoading, setWeeklyLoading] = useState(false);
  const [error, setError] = useState(null);
  const [logSuccessMessage, setLogSuccessMessage] = useState(null);

  // 1. Initial Load: Constants, Preset Cities, Benchmark Comparison, Impact Summary
  useEffect(() => {
    let mounted = true;

    async function loadInitialData() {
      try {
        setLoading(true);
        setError(null);
        const [cData, citiesData, bData, impData] = await Promise.all([
          getConstants(),
          getPresetCities(),
          getBenchmarkComparison(),
          getImpactSummary(communityHouseholds),
        ]);

        if (mounted) {
          setConstants(cData);
          setCities(citiesData);
          setBenchmarkComparison(bData);
          setImpactSummary(impData);
        }
      } catch (err) {
        if (mounted) {
          console.error('Failed to initialize SolarCook platform:', err);
          setError(err.message || 'Error connecting to SolarCook backend services');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadInitialData();
    return () => {
      mounted = false;
    };
  }, []);

  // 2. Weather & Transient Thermal Simulation Loader
  const fetchSimulationData = useCallback(async () => {
    setSimLoading(true);
    try {
      const weatherParams = {
        simulate_cloud_drop: simulateCloudDrop,
      };
      if (selectedDate) weatherParams.target_date = selectedDate;

      const simParams = {
        dish_id: selectedDish,
        food_mass_kg: foodMassKg,
        insulation_thickness_cm: insulationThicknessCm,
        steel_mass_kg: steelMassKg,
        simulate_cloud_drop: simulateCloudDrop,
        use_reference_benchmark_profile: useReferenceBenchmark,
      };
      if (selectedDate) simParams.target_date = selectedDate;

      if (customCoords && customCoords.lat != null && customCoords.lon != null) {
        weatherParams.lat = customCoords.lat;
        weatherParams.lon = customCoords.lon;
        weatherParams.location_name = customCoords.name;

        simParams.lat = customCoords.lat;
        simParams.lon = customCoords.lon;
        simParams.location_name = customCoords.name;
      } else {
        weatherParams.city = selectedCity;
        simParams.city = selectedCity;
      }

      const [wData, sData] = await Promise.all([
        getWeatherFeasibility(weatherParams),
        getThermalSimulation(simParams),
      ]);

      setWeather(wData);
      setSimulation(sData);

      // Initialize sandbox parameters from live weather if available
      if (wData?.cooking_window_hourly?.length) {
        const peakPoint = wData.cooking_window_hourly.reduce(
          (max, p) => (p.irradiance_wm2 > max.irradiance_wm2 ? p : max),
          wData.cooking_window_hourly[0]
        );
        setSandboxIrradiance(peakPoint.irradiance_wm2);
        setSandboxAmbientTemp(peakPoint.ambient_temp_c);
        setSandboxWindSpeed(peakPoint.wind_speed_ms);
      }
    } catch (err) {
      console.error('Simulation calculation error:', err);
      setError(err.message || 'Error fetching thermal telemetry');
    } finally {
      setSimLoading(false);
    }
  }, [
    selectedCity,
    customCoords,
    selectedDate,
    selectedDish,
    foodMassKg,
    insulationThicknessCm,
    steelMassKg,
    simulateCloudDrop,
    useReferenceBenchmark,
  ]);

  useEffect(() => {
    fetchSimulationData();
  }, [fetchSimulationData]);

  // 2b. 7-Day Weekly Outlook Loader
  const fetchWeeklyData = useCallback(async () => {
    setWeeklyLoading(true);
    try {
      const params = {};
      if (customCoords && customCoords.lat != null && customCoords.lon != null) {
        params.lat = customCoords.lat;
        params.lon = customCoords.lon;
        params.location_name = customCoords.name;
      } else {
        params.city = selectedCity;
      }
      const data = await getWeeklyPlanner(params);
      setWeeklyPlanner(data);
    } catch (err) {
      console.warn('Failed to load 7-day weekly outlook:', err);
    } finally {
      setWeeklyLoading(false);
    }
  }, [selectedCity, customCoords]);

  useEffect(() => {
    fetchWeeklyData();
  }, [fetchWeeklyData]);

  // 3. Debounced Sandbox Telemetry Calculator
  const sandboxDebounceTimer = useRef(null);
  const evaluateSandbox = useCallback(async () => {
    try {
      const payload = {
        food_mass_kg: foodMassKg != null ? foodMassKg : 1.0,
        specific_heat_j_kgk: 3900.0,
        irradiance_wm2: sandboxIrradiance,
        ambient_temp_c: sandboxAmbientTemp,
        wind_speed_ms: sandboxWindSpeed,
        insulation_thickness_cm: insulationThicknessCm,
        steel_mass_kg: steelMassKg,
      };
      const res = await postThermalSandbox(payload);
      setSandboxTelemetry(res);
    } catch (err) {
      console.error('Sandbox telemetry error:', err);
    }
  }, [
    foodMassKg,
    sandboxIrradiance,
    sandboxAmbientTemp,
    sandboxWindSpeed,
    insulationThicknessCm,
    steelMassKg,
  ]);

  useEffect(() => {
    clearTimeout(sandboxDebounceTimer.current);
    sandboxDebounceTimer.current = setTimeout(() => {
      evaluateSandbox();
    }, 150);

    return () => clearTimeout(sandboxDebounceTimer.current);
  }, [evaluateSandbox]);

  // 4. Update Community Scaling Summary when households slider changes
  useEffect(() => {
    let active = true;
    async function updateCommunity() {
      try {
        const data = await getImpactSummary(communityHouseholds);
        if (active) setImpactSummary(data);
      } catch (err) {
        console.error('Failed to update community projection:', err);
      }
    }
    updateCommunity();
    return () => {
      active = false;
    };
  }, [communityHouseholds]);

  // 5. Actions: Log Meal & Delete Meal
  const handleLogMeal = async (notes = '') => {
    try {
      if (!simulation) return;

      const payload = {
        dish_id: selectedDish,
        location_name: simulation.location_name,
        food_mass_kg: simulation.dish.default_mass_kg,
        duration_min: simulation.dish.duration_min,
        peak_temp_c: simulation.summary_metrics.optimized_peak_temp_c,
        thermal_efficiency_pct: simulation.summary_metrics.optimized_efficiency_pct,
        useful_thermal_energy_kj: simulation.summary_metrics.useful_thermal_energy_kj,
        notes: notes || `Cooked ${simulation.dish.name} via solar box cooker (${simulation.summary_metrics.optimized_peak_temp_c}°C peak)`,
      };

      const result = await logMealRecord(payload);

      // Refresh impact summary immediately
      const updatedSummary = await getImpactSummary(communityHouseholds);
      setImpactSummary(updatedSummary);

      setLogSuccessMessage(
        `Logged ${result.meal.dish_name}! Saved ${result.meal.firewood_saved_kg} kg firewood & avoided ${result.meal.co2_avoided_kg} kg CO₂.`
      );
      setTimeout(() => setLogSuccessMessage(null), 5000);
      return result;
    } catch (err) {
      console.error('Error logging meal:', err);
      setError('Failed to record meal to database');
    }
  };

  const handleDeleteMeal = async (mealId) => {
    try {
      await deleteMealRecord(mealId);
      const updatedSummary = await getImpactSummary(communityHouseholds);
      setImpactSummary(updatedSummary);
    } catch (err) {
      console.error('Error deleting meal record:', err);
      setError('Failed to delete meal record');
    }
  };

  return {
    // State controls
    selectedCity,
    setSelectedCity,
    customCoords,
    setCustomCoords,
    selectedDate,
    setSelectedDate,
    selectedDish,
    setSelectedDish,
    foodMassKg,
    setFoodMassKg,
    simulateCloudDrop,
    setSimulateCloudDrop,
    useReferenceBenchmark,
    setUseReferenceBenchmark,
    insulationThicknessCm,
    setInsulationThicknessCm,
    steelMassKg,
    setSteelMassKg,
    sandboxIrradiance,
    setSandboxIrradiance,
    sandboxAmbientTemp,
    setSandboxAmbientTemp,
    sandboxWindSpeed,
    setSandboxWindSpeed,
    communityHouseholds,
    setCommunityHouseholds,

    // Telemetry Data
    constants,
    cities,
    weather,
    simulation,
    benchmarkComparison,
    impactSummary,
    sandboxTelemetry,
    weeklyPlanner,

    // Status
    loading,
    simLoading,
    weeklyLoading,
    error,
    logSuccessMessage,

    // Actions
    handleLogMeal,
    handleDeleteMeal,
    refetch: fetchSimulationData,
    refetchWeekly: fetchWeeklyData,
  };
}
