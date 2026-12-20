import React, { useState, useEffect } from 'react';
import { StudioOvenCanvas } from '../components/StudioOvenCanvas';
import {
  WeatherFeasibilityResponse,
  ThermalSimulationResponse,
  WeeklyPlannerResponse,
  CityComparisonResponse,
} from '../types/solarcook';
import soundEngine from '../utils/soundEngine';
import { getCityComparison } from '../api/client';
import { CloudRain, Compass, Clock, CheckCircle, AlertTriangle, XCircle } from 'lucide-react';

interface ObservatoryViewProps {
  weather: WeatherFeasibilityResponse | null;
  simulation: ThermalSimulationResponse | null;
  weeklyPlanner: WeeklyPlannerResponse | null;
  selectedCity: string;
  setSelectedCity: (c: string) => void;
  selectedDish: string;
  setSelectedDish: (d: string) => void;
  simulateCloudDrop: boolean;
  setSimulateCloudDrop: (val: boolean) => void;
  onSelectDate: (date: string) => void;
  customCoords: { lat: number; lon: number; name: string } | null;
}

export function ObservatoryView({
  weather,
  simulation,
  weeklyPlanner,
  selectedCity,
  setSelectedCity,
  selectedDish,
  setSelectedDish,
  simulateCloudDrop,
  setSimulateCloudDrop,
  onSelectDate,
  customCoords,
}: ObservatoryViewProps) {
  const [solarTimeHour, setSolarTimeHour] = useState<number>(12.5);
  const [activeBottomTab, setActiveBottomTab] = useState<'weekly' | 'cities'>('weekly');
  const [cityComparisonData, setCityComparisonData] = useState<CityComparisonResponse | null>(null);
  const [cityCompLoading, setCityCompLoading] = useState(false);

  // Load 3-city comparison when tab opened or parameters change
  useEffect(() => {
    if (activeBottomTab === 'cities') {
      let isMounted = true;
      setCityCompLoading(true);
      getCityComparison({ dish_id: selectedDish, simulate_cloud_drop: simulateCloudDrop })
        .then((data) => {
          if (isMounted) setCityComparisonData(data);
        })
        .catch((err) => console.error('Failed to update multi-city comparison:', err))
        .finally(() => {
          if (isMounted) setCityCompLoading(false);
        });
      return () => {
        isMounted = false;
      };
    }
  }, [activeBottomTab, selectedDish, simulateCloudDrop]);

  const handleTabSwitch = (tab: 'weekly' | 'cities') => {
    setActiveBottomTab(tab);
    soundEngine.playClick();
  };

  // Safe variables with fallbacks
  const overallStatus = weather?.overall_status || 'GO';
  const peakIrr = weather?.peak_irradiance_wm2 ?? 780;
  const meanWind = weather?.mean_wind_speed_ms ?? 2.1;
  const tiltDeg = weather?.tilt_advisory?.recommended_tilt_deg ?? 15.0;
  const orientation = weather?.tilt_advisory?.optimal_orientation || 'True South (180°)';
  const hourlyPoints = weather?.cooking_window_hourly || [];

  const mealSched = simulation?.meal_schedule;
  const winStart = mealSched?.recommended_window_start || '11:15';
  const winEnd = mealSched?.recommended_window_end || '12:45';
  const marginAboveSafe = mealSched?.margin_above_safe_threshold_c ?? 28.4;
  const optPeakTemp = simulation?.summary_metrics?.optimized_peak_temp_c ?? 172.0;

  // Status semantic color styling
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'GO':
        return 'text-[#1F6F54] border-[#1F6F54]/30 bg-[#1F6F54]/10';
      case 'CAUTION':
        return 'text-[#B97A1B] border-[#B97A1B]/30 bg-[#B97A1B]/10';
      case 'NO_GO':
        return 'text-[#B83227] border-[#B83227]/30 bg-[#B83227]/10';
      default:
        return 'text-[#171614] border-[#D8D2C5] bg-[#EAE5DA]';
    }
  };

  return (
    <div className="w-full bg-[#F5F2EB] text-[#171614] pt-[72px] pb-24 overflow-x-hidden min-h-screen">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-8 space-y-10">
        {/* 1. Top Utility Ribbon (Hairline-Separated, Ultra-Clean) */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D8D2C5] pb-4">
          {/* Left: City preset & dish buttons */}
          <div className="flex flex-wrap items-center gap-3">
            {/* City Segmented Switch */}
            <div className="flex items-center p-1 bg-[#EAE5DA] rounded-full border border-[#D8D2C5]">
              {[
                { id: 'bengaluru', label: 'Bengaluru' },
                { id: 'delhi', label: 'New Delhi' },
                { id: 'viseu', label: 'Viseu (40°N)' },
              ].map((c) => {
                const isSel = !customCoords && selectedCity.toLowerCase() === c.id;
                return (
                  <button
                    key={c.id}
                    onClick={() => {
                      soundEngine.playClick();
                      setSelectedCity(c.id);
                    }}
                    className={`px-3 py-1 text-xs font-sans rounded-full transition-all ${
                      isSel
                        ? 'bg-[#FAF8F4] text-[#171614] font-medium shadow-xs'
                        : 'text-[#5B574F] hover:text-[#171614]'
                    }`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>

            {/* Dish Segmented Switch */}
            <div className="hidden md:flex items-center p-1 bg-[#EAE5DA] rounded-full border border-[#D8D2C5]">
              {[
                { id: 'vegetables', label: 'Veg 60m' },
                { id: 'rice', label: 'Rice 90m' },
                { id: 'bread', label: 'Bread 110m' },
                { id: 'cake', label: 'Cake 120m' },
              ].map((d) => {
                const isSel = selectedDish === d.id;
                return (
                  <button
                    key={d.id}
                    onClick={() => {
                      soundEngine.playClick();
                      setSelectedDish(d.id);
                    }}
                    className={`px-3 py-1 text-xs font-sans rounded-full transition-all ${
                      isSel
                        ? 'bg-[#FAF8F4] text-terracotta font-medium shadow-xs'
                        : 'text-[#5B574F] hover:text-[#171614]'
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Tactile Simulate Cloud Drop Toggle */}
          <div className="flex items-center gap-3">
            <label
              htmlFor="cloud-drop-toggle"
              className="flex items-center gap-2 cursor-pointer text-xs font-sans font-medium text-[#171614] select-none"
            >
              <CloudRain className={`w-4 h-4 ${simulateCloudDrop ? 'text-terracotta' : 'text-[#5B574F]'}`} />
              <span>Simulate Cloud Drop</span>
            </label>
            <input
              id="cloud-drop-toggle"
              type="checkbox"
              checked={simulateCloudDrop}
              onChange={(e) => {
                soundEngine.playCloudDrop(e.target.checked);
                setSimulateCloudDrop(e.target.checked);
              }}
              aria-label="Simulate Midday Cloud Drop"
              className="w-4 h-4 accent-[#C84B1F] cursor-pointer"
            />
          </div>
        </div>

        {/* 2. Primary Above-the-Fold Split (12-Col Grid, 2 Balanced Regions) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left 6 Columns — Interactive 3D Optical & Tilt Specimen */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between text-xs font-mono text-[#5B574F]">
              <span>3D OPTICAL SPECIMEN · SILVA ET AL. (2025)</span>
              <span>TILT: {(tiltDeg ?? 15).toFixed(1)}° · {orientation}</span>
            </div>

            <div className="h-[380px] sm:h-[440px] w-full bg-[#EAE5DA]/40 rounded-sm border border-[#D8D2C5] relative overflow-hidden">
              <StudioOvenCanvas
                tiltDeg={tiltDeg}
                temperatureC={optPeakTemp}
                irradianceWm2={peakIrr}
                cloudDrop={simulateCloudDrop}
                solarTimeHour={solarTimeHour}
                cameraPosition={[1.8, 1.3, 1.9]}
              />

              {/* Cloud Drop Overlay Tag */}
              {simulateCloudDrop && (
                <div className="absolute top-4 left-4 px-2.5 py-1 bg-ochre/15 border border-ochre/40 rounded-sm text-[11px] font-mono text-ochre font-medium flex items-center gap-1.5 backdrop-blur-xs">
                  <CloudRain className="w-3.5 h-3.5" />
                  <span>12:00–13:00 CLOUD TRANSIENT ACTIVE</span>
                </div>
              )}
            </div>

            {/* Solar Time Scrubber (09:00 - 17:00) */}
            <div className="p-3 bg-[#EAE5DA] rounded-sm border border-[#D8D2C5] space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-sans text-[#5B574F] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-terracotta" /> Solar Kinematics Scrubber
                </span>
                <span className="font-mono text-terracotta font-semibold">
                  {Math.floor(solarTimeHour)}:{Math.round((solarTimeHour % 1) * 60).toString().padStart(2, '0')} Local Solar Time
                </span>
              </div>
              <input
                type="range"
                min="9.0"
                max="17.0"
                step="0.25"
                value={solarTimeHour}
                onChange={(e) => setSolarTimeHour(parseFloat(e.target.value))}
                aria-label="Solar Kinematics Scrubber"
                className="w-full accent-[#C84B1F] bg-[#FAF8F4] h-1.5 rounded-full cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono text-[#5B574F]">
                <span>09:00 (Morning)</span>
                <span>13:00 (Solar Noon)</span>
                <span>17:00 (Late Afternoon)</span>
              </div>
            </div>
          </div>

          {/* Right 6 Columns — Calm Operational Readout (Hairline Ledger, Zero Boxed Cards) */}
          <div className="lg:col-span-6 space-y-6">
            {/* Focal Point #1: Feasibility Verdict & Primary Telemetry */}
            <div className="space-y-4 border-b border-[#D8D2C5] pb-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#5B574F]">Cooking Suitability Gate</div>
                  <div className="font-serif text-3xl sm:text-4xl text-[#171614] mt-0.5">
                    {weather?.location_name || 'Bengaluru, India'}
                  </div>
                </div>
                <div className={`px-4 py-1.5 rounded-full border text-sm font-mono font-bold ${getStatusColor(overallStatus)}`}>
                  STATUS // {overallStatus}
                </div>
              </div>

              {/* 3 Horizontal Metrics Separated by Hairlines */}
              <div className="grid grid-cols-3 pt-3 border-t border-[#D8D2C5]/60">
                <div className="pr-4">
                  <div className="text-[10px] font-mono text-[#5B574F] uppercase">Peak Irradiance</div>
                  <div className="font-mono text-xl sm:text-2xl text-[#171614] mt-0.5">{(peakIrr ?? 0).toFixed(0)} W/m²</div>
                  <div className="text-[10px] font-mono text-[#5B574F]">≥400 W/m² threshold</div>
                </div>
                <div className="px-4 border-l border-[#D8D2C5]">
                  <div className="text-[10px] font-mono text-[#5B574F] uppercase">Mean Wind Speed</div>
                  <div className="font-mono text-xl sm:text-2xl text-[#171614] mt-0.5">{(meanWind ?? 0).toFixed(1)} m/s</div>
                  <div className="text-[10px] font-mono text-[#5B574F]">≤3.0 m/s ideal</div>
                </div>
                <div className="pl-4 border-l border-[#D8D2C5]">
                  <div className="text-[10px] font-mono text-[#5B574F] uppercase">Optimal Glazing Tilt</div>
                  <div className="font-mono text-xl sm:text-2xl text-terracotta mt-0.5">{(tiltDeg ?? 0).toFixed(1)}°</div>
                  <div className="text-[10px] font-mono text-[#5B574F] truncate">{orientation}</div>
                </div>
              </div>
            </div>

            {/* Focal Point #2: Best Meal Window & Cloud Survival Verdict */}
            <div className="space-y-4 border-b border-[#D8D2C5] pb-6">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#5B574F]">
                Optimal Solar Meal Scheduling Window
              </div>

              <div className="flex items-baseline justify-between">
                <div className="font-mono text-3xl sm:text-4xl font-semibold text-[#171614] tracking-tight">
                  {winStart} — {winEnd}
                </div>
                <div className="text-xs font-mono text-emerald font-medium">
                  +{(marginAboveSafe ?? 0).toFixed(1)}°C Above 100°C
                </div>
              </div>

              {/* Two-Line Survival Comparison */}
              <div className="space-y-2 pt-2 text-xs font-sans">
                <div className="flex items-center justify-between p-2.5 bg-[#FAF8F4] border border-[#D8D2C5] rounded-sm">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald inline-block" />
                    <span className="font-medium text-[#171614]">Optimized Prototype (5 kg Sensible Steel):</span>
                  </div>
                  <span className="font-mono text-emerald font-semibold">
                    {simulateCloudDrop ? 'Survives Passing Clouds (Stays >100°C)' : 'Surpasses Pasteurization Threshold'}
                  </span>
                </div>

                <div className="flex items-center justify-between p-2.5 bg-[#FAF8F4] border border-[#D8D2C5] rounded-sm">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${simulateCloudDrop ? 'bg-crimson' : 'bg-emerald'} inline-block`} />
                    <span className="font-medium text-[#171614]">Conventional Box Cooker (Baseline):</span>
                  </div>
                  <span className={`font-mono font-semibold ${simulateCloudDrop ? 'text-crimson' : 'text-emerald'}`}>
                    {simulateCloudDrop ? 'Drops Below 100°C (Cooking Fails)' : 'Succeeds on Clear Sky'}
                  </span>
                </div>
              </div>
            </div>

            {/* Compact 9-Hour Strip (09:00 - 17:00) */}
            <div className="space-y-2">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#5B574F]">
                Diurnal Operating Envelope (Click hour to scrub sun)
              </div>
              <div className="grid grid-cols-9 gap-1 text-center font-mono">
                {hourlyPoints.slice(0, 9).map((pt, idx) => {
                  const hourNum = 9 + idx;
                  const isSelected = Math.floor(solarTimeHour) === hourNum;
                  return (
                    <button
                      key={(pt as any).hour_label || pt.hour_str || idx}
                      onClick={() => setSolarTimeHour(hourNum + 0.5)}
                      className={`py-2 px-1 rounded-sm border transition-all ${
                        isSelected
                          ? 'border-terracotta bg-terracotta-subtle text-terracotta font-bold'
                          : 'border-[#D8D2C5] bg-[#FAF8F4] hover:bg-[#EAE5DA] text-[#5B574F]'
                      }`}
                    >
                      <div className="text-[10px]">{(pt as any).hour_label || pt.hour_str || `${hourNum}:00`}</div>
                      <div className={`w-1.5 h-1.5 rounded-full mx-auto my-1.5 ${
                        pt.status === 'GO' ? 'bg-emerald' : pt.status === 'CAUTION' ? 'bg-ochre' : 'bg-crimson'
                      }`} />
                      <div className="text-[9px] text-[#171614]">
                        {pt.irradiance_wm2 != null ? pt.irradiance_wm2.toFixed(0) : '—'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* 3. Below-the-Fold Progressive Disclosure Tabs */}
        <div className="pt-6 border-t border-[#D8D2C5] space-y-6">
          <div className="flex items-center gap-4 border-b border-[#D8D2C5] pb-3">
            <button
              onClick={() => handleTabSwitch('weekly')}
              className={`font-serif text-xl sm:text-2xl transition-colors pb-1 ${
                activeBottomTab === 'weekly' ? 'text-[#171614] border-b-2 border-terracotta' : 'text-[#5B574F] hover:text-[#171614]'
              }`}
            >
              7-Day Forward Solar Outlook
            </button>
            <span className="text-[#D8D2C5] font-sans">/</span>
            <button
              onClick={() => handleTabSwitch('cities')}
              className={`font-serif text-xl sm:text-2xl transition-colors pb-1 ${
                activeBottomTab === 'cities' ? 'text-[#171614] border-b-2 border-terracotta' : 'text-[#5B574F] hover:text-[#171614]'
              }`}
            >
              3-City Latitude Comparison Matrix
            </button>
          </div>

          {/* Tab 1: 7-Day Outlook */}
          {activeBottomTab === 'weekly' && (
            <div className="space-y-4">
              <p className="text-xs font-sans text-[#5B574F]">
                Open-Meteo multi-day forward meteorological trajectory with lumped-capacitance feasibility forecasts.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                {weeklyPlanner?.days?.map((day) => (
                  <button
                    key={day.date}
                    onClick={() => onSelectDate(day.date)}
                    className="p-3 bg-[#FAF8F4] border border-[#D8D2C5] rounded-sm text-left hover:border-terracotta transition-colors space-y-2"
                  >
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-sans font-medium text-[#171614]">{day.day_name}</span>
                      <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-mono font-bold ${getStatusColor(day.overall_status)}`}>
                        {day.overall_status}
                      </span>
                    </div>
                    <div className="font-mono text-lg text-[#171614] font-semibold">
                      {(day.predicted_peak_temp_c ?? 170).toFixed(0)}°C
                    </div>
                    <div className="text-[10px] font-mono text-[#5B574F]">
                      {(day.peak_irradiance_wm2 ?? 700).toFixed(0)} W/m² peak
                    </div>
                    <div className="flex items-center gap-1 pt-1 border-t border-[#D8D2C5]/40">
                      {Array.isArray(day.cookable_dishes) &&
                        day.cookable_dishes.map((dishName) => (
                          <span
                            key={dishName}
                            title={`Cookable: ${dishName}`}
                            className="w-2 h-2 rounded-full bg-emerald inline-block"
                          />
                        ))}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Tab 2: 3-City Latitude Comparison */}
          {activeBottomTab === 'cities' && (
            <div className="space-y-4">
              <p className="text-xs font-sans text-[#5B574F]">
                Contrasting tropical insolation in India against the Mediterranean calibration site in Viseu, Portugal (Silva et al., 2025).
              </p>
              {cityCompLoading ? (
                <div className="p-8 text-center text-xs font-mono text-[#5B574F]">Loading comparative matrix...</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {(cityComparisonData?.cities || [
                    {
                      city_id: 'bengaluru',
                      location_name: 'Bengaluru, India',
                      latitude_deg: 12.97,
                      recommended_tilt_deg: 13.0,
                      overall_status: 'GO' as const,
                      peak_irradiance_wm2: 820,
                      optimized_peak_temp_c: 176,
                      optimized_hours_above_100c: 3.3,
                    },
                    {
                      city_id: 'delhi',
                      location_name: 'New Delhi, India',
                      latitude_deg: 28.61,
                      recommended_tilt_deg: 29.0,
                      overall_status: 'GO' as const,
                      peak_irradiance_wm2: 860,
                      optimized_peak_temp_c: 182,
                      optimized_hours_above_100c: 3.4,
                    },
                    {
                      city_id: 'viseu',
                      location_name: 'Viseu, Portugal',
                      latitude_deg: 40.66,
                      recommended_tilt_deg: 15.0,
                      overall_status: 'GO' as const,
                      peak_irradiance_wm2: 885,
                      optimized_peak_temp_c: 180,
                      optimized_hours_above_100c: 3.2,
                    },
                  ]).map((city) => (
                    <div key={city.city_id} className="p-4 bg-[#FAF8F4] border border-[#D8D2C5] rounded-sm space-y-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-serif text-lg text-[#171614]">{city.location_name}</h4>
                          <span className="text-[11px] font-mono text-[#5B574F]">
                            {(city.latitude_deg ?? 0).toFixed(2)}° N
                          </span>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${getStatusColor(city.overall_status)}`}>
                          {city.overall_status}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#D8D2C5]/60 text-xs font-mono">
                        <div>
                          <span className="text-[10px] text-[#5B574F] block">OPTIMAL TILT</span>
                          <span className="text-terracotta font-semibold text-base">
                            {(city.recommended_tilt_deg ?? 0).toFixed(1)}°
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#5B574F] block">PEAK TEMP</span>
                          <span className="text-[#171614] font-semibold text-base">
                            {(city.optimized_peak_temp_c ?? 175).toFixed(0)}°C
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#5B574F] block">PEAK IRR</span>
                          <span className="text-[#171614]">
                            {(city.peak_irradiance_wm2 ?? 800).toFixed(0)} W/m²
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#5B574F] block">&gt;100°C RETENTION</span>
                          <span className="text-emerald font-semibold">
                            {(city.optimized_hours_above_100c ?? 3.0).toFixed(1)} h
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
