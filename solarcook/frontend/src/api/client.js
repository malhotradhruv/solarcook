import axios from 'axios';

// Base API configuration with environment variable support or local fallback
const baseURL = import.meta.env.VITE_API_BASE_URL || '';

export const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Phase 1: Physical Constants
export async function getConstants() {
  const res = await api.get('/api/constants');
  return res.data;
}

// Phase 2: Weather & Latitude Tilt API
export async function getPresetCities() {
  const res = await api.get('/api/weather/cities');
  return res.data;
}

export async function getWeatherFeasibility({
  city,
  lat,
  lon,
  location_name,
  target_date,
  simulate_cloud_drop,
}) {
  const params = {};
  if (lat != null && lon != null) {
    params.lat = lat;
    params.lon = lon;
    if (location_name) params.location_name = location_name;
  } else if (city) {
    params.city = city;
  }
  if (target_date) params.target_date = target_date;
  if (simulate_cloud_drop) params.simulate_cloud_drop = true;

  const res = await api.get('/api/weather/feasibility', { params });
  return res.data;
}

// Phase 3: Thermal Simulation & Sandbox
export async function getThermalSimulation({
  city,
  lat,
  lon,
  location_name,
  target_date,
  dish_id = 'rice',
  food_mass_kg,
  insulation_thickness_cm = 5.0,
  steel_mass_kg = 5.0,
  simulate_cloud_drop = false,
  use_reference_benchmark_profile = false,
}) {
  const params = {
    dish_id,
    insulation_thickness_cm,
    steel_mass_kg,
    simulate_cloud_drop,
    use_reference_benchmark_profile,
  };
  if (food_mass_kg != null) params.food_mass_kg = food_mass_kg;
  if (target_date) params.target_date = target_date;

  if (lat != null && lon != null) {
    params.lat = lat;
    params.lon = lon;
    if (location_name) params.location_name = location_name;
  } else if (city) {
    params.city = city;
  }

  const res = await api.get('/api/thermal/simulate', { params });
  return res.data;
}

export async function postThermalSandbox(payload) {
  const res = await api.post('/api/thermal/sandbox', payload);
  return res.data;
}

export async function getBenchmarkComparison() {
  const res = await api.get('/api/thermal/benchmark-comparison');
  return res.data;
}

// Phase 4: Biomass Impact & Meal Logging
export async function logMealRecord(payload) {
  const res = await api.post('/api/meals/log', payload);
  return res.data;
}

export async function getLoggedMeals(limit = 25) {
  const res = await api.get('/api/meals', { params: { limit } });
  return res.data;
}

export async function deleteMealRecord(mealId) {
  const res = await api.delete(`/api/meals/${mealId}`);
  return res.data;
}

export async function getImpactSummary(households = 100) {
  const res = await api.get('/api/impact/summary', { params: { households } });
  return res.data;
}

// Phase 10: 7-Day Weekly Outlook & Multi-City Comparison Matrix
export async function getWeeklyPlanner({ city, lat, lon, location_name } = {}) {
  const params = {};
  if (lat != null && lon != null) {
    params.lat = lat;
    params.lon = lon;
    if (location_name) params.location_name = location_name;
  } else if (city) {
    params.city = city;
  }

  const res = await api.get('/api/planner/weekly', { params });
  return res.data;
}

export async function getCityComparison({
  dish_id = 'rice',
  simulate_cloud_drop = false,
} = {}) {
  const params = {
    dish_id,
    simulate_cloud_drop,
  };
  const res = await api.get('/api/planner/compare-cities', { params });
  return res.data;
}
export async function downloadVivaReportPdf(params = {}) {
  const res = await api.get('/api/export/viva-report.pdf', {
    params,
    responseType: 'blob',
  });
  const blob = new Blob([res.data], { type: 'application/pdf' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute(
    'download',
    `SolarCook_Engineering_Dossier_${params.dish_id || 'rice'}.pdf`
  );
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export async function downloadLedgerCsv() {
  const res = await api.get('/api/export/ledger.csv', {
    responseType: 'blob',
  });
  const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'solarcook_meals_ledger.csv');
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
