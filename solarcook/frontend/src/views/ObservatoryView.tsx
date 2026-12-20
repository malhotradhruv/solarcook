import React, { useState, useEffect } from 'react';
import { StudioOvenCanvas } from '../components/StudioOvenCanvas';
import { Button } from '../components/Button';
import {
  WeatherFeasibilityResponse,
  ThermalSimulationResponse,
  WeeklyPlannerResponse,
  CityComparisonResponse,
} from '../types/solarcook';
import soundEngine from '../utils/soundEngine';
import { getCityComparison } from '../api/client';
import { CloudRain, RotateCcw, SlidersHorizontal, ChevronDown } from 'lucide-react';

interface ObservatoryViewProps {
  weather: WeatherFeasibilityResponse | null;
  simulation: ThermalSimulationResponse | null;
  weeklyPlanner: WeeklyPlannerResponse | null;
  selectedCity: string;
  setSelectedCity: (c: string) => void;
  selectedDish: string;
  setSelectedDish: (d: string) => void;
  setFoodMassKg: (m: number | null) => void;
  simulateCloudDrop: boolean;
  setSimulateCloudDrop: (val: boolean) => void;
  selectedDate: string | null;
  onSelectDate: (date: string | null) => void;
  customCoords: { lat: number; lon: number; name: string } | null;
  setCustomCoords: (coords: { lat: number; lon: number; name: string } | null) => void;
  simLoading?: boolean;
}

const formatStatusLabel = (status: string) => {
  if (status === 'GO') return 'Go';
  if (status === 'CAUTION') return 'Caution';
  if (status === 'NO-GO' || status === 'NO_GO') return 'No-go';
  return status;
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'GO':
      return 'text-[#1F6F54] border-[#1F6F54]/30 bg-[#1F6F54]/10';
    case 'CAUTION':
      return 'text-[#B97A1B] border-[#B97A1B]/30 bg-[#B97A1B]/10';
    case 'NO-GO':
    case 'NO_GO':
      return 'text-[#B83227] border-[#B83227]/30 bg-[#B83227]/10';
    default:
      return 'text-[#171614] border-[#D8D2C5] bg-[#EAE5DA]';
  }
};

const formatDisplayDate = (dateStr?: string | null) => {
  if (!dateStr) return '';
  const parsed = new Date(`${dateStr}T12:00:00`);
  if (isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
};

export function ObservatoryView({
  weather,
  simulation,
  weeklyPlanner,
  selectedCity,
  setSelectedCity,
  selectedDish,
  setSelectedDish,
  setFoodMassKg,
  simulateCloudDrop,
  setSimulateCloudDrop,
  selectedDate,
  onSelectDate,
  customCoords,
  setCustomCoords,
  simLoading = false,
}: ObservatoryViewProps) {
  const [solarTimeHour, setSolarTimeHour] = useState<number>(12.5);
  const [manualTiltDeg, setManualTiltDeg] = useState<number | null>(null);
  const [activeBottomTab, setActiveBottomTab] = useState<'weekly' | 'cities'>('weekly');
  const [isWeeklyExpanded, setIsWeeklyExpanded] = useState(false);
  const [cityComparisonData, setCityComparisonData] = useState<CityComparisonResponse | null>(null);
  const [cityCompLoading, setCityCompLoading] = useState(false);

  // Reset manual tilt override when the recommended tilt changes due to location or date
  const recommendedTiltDeg = weather?.tilt_advisory?.recommended_tilt_deg ?? 15.0;
  useEffect(() => {
    setManualTiltDeg(null);
  }, [selectedCity, customCoords?.lat, customCoords?.lon, selectedDate]);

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

  // Authoritative telemetry from live API responses (no fake hardcoded schedule fallbacks)
  const overallStatus = weather?.overall_status || 'GO';
  const peakIrr = weather?.peak_irradiance_wm2 ?? 0;
  const meanWind = weather?.mean_wind_speed_ms ?? 0;
  const orientation =
    weather?.tilt_advisory?.azimuth_direction ||
    weather?.tilt_advisory?.optimal_orientation ||
    'South';
  const activeTiltDeg = manualTiltDeg ?? recommendedTiltDeg;
  const hourlyPoints = weather?.cooking_window_hourly || [];

  const mealSched = simulation?.meal_schedule;
  const bestWindow = mealSched?.best_window ?? null;
  const nearMissWindow = mealSched?.closest_near_miss_window ?? null;
  const isCookable = Boolean(mealSched?.is_cookable && bestWindow);
  const bufferMarginC = mealSched?.cloud_survival_verdict?.thermal_buffer_margin_c;
  const optPeakTemp = simulation?.summary_metrics?.optimized_peak_temp_c ?? 140.0;

  const activeDateStr = selectedDate || weather?.date || '';
  const weeklyDays = weeklyPlanner?.days || [];
  const defaultTodayDate = weeklyDays[0]?.date || weather?.date || null;

  // Match irradiance to the selected solar hour for realistic 3D lighting
  const selectedHourIndex = Math.max(0, Math.min(hourlyPoints.length - 1, Math.floor(solarTimeHour) - 9));
  const selectedHourPoint = hourlyPoints[selectedHourIndex];
  const liveIrradianceFor3D = selectedHourPoint?.irradiance_wm2 ?? peakIrr;

  return (
    <div className="w-full bg-[#F5F2EB] text-[#171614] pt-[72px] pb-24 overflow-x-clip min-h-screen">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-8 space-y-10">
        {/* 1. Top Utility Ribbon (Hairline-Separated) */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D8D2C5] pb-4">
          {/* Left: City preset & dish buttons */}
          <div className="flex flex-wrap items-center gap-3">
            {/* City Segmented Switch */}
            <div className="sc-seg-group" role="group" aria-label="Reference city">
              {[
                { id: 'bengaluru', label: 'Bengaluru' },
                { id: 'delhi', label: 'New Delhi' },
                { id: 'viseu', label: 'Viseu (40°N)' },
              ].map((c) => {
                const isSel = !customCoords && selectedCity.toLowerCase() === c.id;
                return (
                  <Button
                    key={c.id}
                    variant="seg"
                    selected={isSel}
                    aria-pressed={isSel}
                    onClick={() => {
                      soundEngine.playClick();
                      setCustomCoords(null);
                      setSelectedCity(c.id);
                    }}
                  >
                    {c.label}
                  </Button>
                );
              })}
            </div>

            {/* Dish Segmented Switch */}
            <div className="hidden md:inline-flex sc-seg-group" role="group" aria-label="Target dish">
              {[
                { id: 'vegetables', label: 'Veg 60m' },
                { id: 'rice', label: 'Rice 90m' },
                { id: 'bread', label: 'Bread 110m' },
                { id: 'cake', label: 'Cake 120m' },
              ].map((d) => {
                const isSel = selectedDish === d.id;
                return (
                  <Button
                    key={d.id}
                    variant="seg"
                    selected={isSel}
                    aria-pressed={isSel}
                    onClick={() => {
                      soundEngine.playClick();
                      setSelectedDish(d.id);
                      setFoodMassKg(null);
                    }}
                  >
                    {d.label}
                  </Button>
                );
              })}
            </div>
          </div>

          {/* Right: Simulate Cloud Drop Toggle */}
          <div className="flex items-center gap-3">
            <label
              htmlFor="cloud-drop-toggle"
              className="flex items-center gap-2 cursor-pointer text-xs font-sans font-medium text-[#171614] select-none"
            >
              <CloudRain className={`w-4 h-4 ${simulateCloudDrop ? 'text-terracotta' : 'text-[#5B574F]'}`} />
              <span>Simulate cloud drop</span>
            </label>
            <input
              id="cloud-drop-toggle"
              type="checkbox"
              checked={simulateCloudDrop}
              onChange={(e) => {
                soundEngine.playCloudDrop(e.target.checked);
                setSimulateCloudDrop(e.target.checked);
              }}
              aria-label="Simulate midday cloud drop"
              className="w-4 h-4 accent-[#C84B1F] cursor-pointer"
            />
          </div>
        </div>

        {/* 2. Primary Above-the-Fold Split (12-Col Grid, Uniform Height) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left 6 Columns — Interactive 3D Optical & Tilt Specimen */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between text-xs font-sans text-[#5B574F]">
              <span>3D optical specimen</span>
              <span className="tabular-nums">
                Tilt <span className="font-mono text-[#171614]">{activeTiltDeg.toFixed(1)}°</span>
                {manualTiltDeg != null ? ' (manual)' : `, ${orientation}`}
              </span>
            </div>

            <div className="h-[300px] sm:h-[340px] w-full bg-[#EAE5DA]/40 rounded-sm border border-[#D8D2C5] relative overflow-hidden">
              <StudioOvenCanvas
                tiltDeg={activeTiltDeg}
                temperatureC={optPeakTemp}
                irradianceWm2={liveIrradianceFor3D}
                cloudDrop={simulateCloudDrop}
                solarTimeHour={solarTimeHour}
                cameraPosition={[1.8, 1.3, 1.9]}
              />

              {/* Cloud Drop Overlay Tag */}
              {simulateCloudDrop && (
                <div className="absolute top-4 left-4 px-2.5 py-1 bg-ochre/15 border border-ochre/40 rounded-sm text-xs font-sans text-ochre font-medium flex items-center gap-1.5 backdrop-blur-xs">
                  <CloudRain className="w-3.5 h-3.5" />
                  <span>12:00 to 13:00 cloud transient active</span>
                </div>
              )}
            </div>

            {/* Glazing Tilt Slider (directly tilts the 3D oven aperture) */}
            <div className="p-3.5 bg-[#EAE5DA] rounded-sm border border-[#D8D2C5] space-y-2">
              <div className="flex justify-between items-center text-xs gap-2">
                <span className="font-sans text-[#5B574F] flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-terracotta" /> Oven glazing tilt
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-sans text-[#171614] font-medium tabular-nums">
                    <span className="font-mono text-terracotta">{activeTiltDeg.toFixed(1)}°</span>
                    {manualTiltDeg != null ? ` (optimal ${recommendedTiltDeg.toFixed(1)}°)` : ' optimal'}
                  </span>
                  {manualTiltDeg != null && (
                    <Button
                      variant="quiet"
                      size="sm"
                      onClick={() => {
                        soundEngine.playClick();
                        setManualTiltDeg(null);
                      }}
                      className="h-6 px-2 text-xs"
                      aria-label="Reset glazing tilt to optimal angle"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Auto</span>
                    </Button>
                  )}
                </div>
              </div>
              <input
                type="range"
                min="10.0"
                max="60.0"
                step="0.5"
                value={activeTiltDeg}
                onChange={(e) => setManualTiltDeg(parseFloat(e.target.value))}
                aria-label="Oven glazing tilt angle"
                className="w-full accent-[#C84B1F] bg-[#FAF8F4] h-1.5 rounded-full cursor-pointer"
              />
              <div className="flex justify-between text-xs font-sans text-[#5B574F] tabular-nums">
                <span>10° flat</span>
                <span>Optimal {recommendedTiltDeg.toFixed(1)}°</span>
                <span>60° steep</span>
              </div>
            </div>
          </div>

          {/* Right 6 Columns — Balanced Operational Readout (Hairline Ledger) */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-6">
            {/* Suitability Gate & Primary Telemetry */}
            <div className="space-y-5 border-b border-[#D8D2C5] pb-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h1 className="font-serif text-3xl sm:text-4xl text-[#171614] font-normal tracking-[-0.015em]">
                    {weather?.location_name || 'Bengaluru, India'}
                  </h1>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-sans text-[#5B574F] mt-1">
                    <span>
                      {activeDateStr ? formatDisplayDate(activeDateStr) : 'Today'}
                      {simLoading ? ' · Updating…' : ''}
                    </span>
                    {selectedDate && selectedDate !== defaultTodayDate && (
                      <Button
                        variant="link"
                        size="sm"
                        onClick={() => {
                          soundEngine.playClick();
                          onSelectDate(null);
                        }}
                        className="text-xs h-auto"
                      >
                        Reset to today
                      </Button>
                    )}
                  </div>
                </div>
                <div className={`px-3 py-1 rounded-sm border text-xs font-sans font-medium shrink-0 ${getStatusColor(overallStatus)}`}>
                  {formatStatusLabel(overallStatus)}
                </div>
              </div>

              {/* 3 Horizontal Metrics Separated by Hairlines */}
              <div className="grid grid-cols-3 pt-4 border-t border-[#D8D2C5]/60">
                <div className="pr-4">
                  <div className="text-xs font-sans text-[#5B574F]">Peak irradiance</div>
                  <div className="font-mono text-xl sm:text-2xl text-[#171614] mt-1 tabular-nums">{peakIrr.toFixed(0)} W/m²</div>
                  <div className="text-xs font-sans text-[#5B574F] mt-0.5">400 W/m² minimum</div>
                </div>
                <div className="px-4 border-l border-[#D8D2C5]">
                  <div className="text-xs font-sans text-[#5B574F]">Mean wind speed</div>
                  <div className="font-mono text-xl sm:text-2xl text-[#171614] mt-1 tabular-nums">{meanWind.toFixed(1)} m/s</div>
                  <div className="text-xs font-sans text-[#5B574F] mt-0.5">Under 3.0 m/s ideal</div>
                </div>
                <div className="pl-4 border-l border-[#D8D2C5]">
                  <div className="text-xs font-sans text-[#5B574F]">Optimal tilt</div>
                  <div className="font-mono text-xl sm:text-2xl text-terracotta mt-1 tabular-nums">{recommendedTiltDeg.toFixed(1)}°</div>
                  <div className="text-xs font-sans text-[#5B574F] mt-0.5 truncate">{orientation}</div>
                </div>
              </div>
            </div>

            {/* Best Meal Window (Driven by real meal_schedule.best_window) */}
            <div className="space-y-2 border-b border-[#D8D2C5] pb-6">
              <div className="flex items-center justify-between gap-2 text-xs font-sans text-[#5B574F]">
                <span>Optimal cooking window ({simulation?.dish?.name || selectedDish})</span>
                {bestWindow && (
                  <span className="tabular-nums">{bestWindow.duration_min} min</span>
                )}
              </div>

              {simLoading && !simulation ? (
                <div className="font-mono text-2xl text-[#5B574F]">Loading schedule…</div>
              ) : isCookable && bestWindow ? (
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="font-mono text-3xl sm:text-4xl font-medium text-[#171614] tracking-tight tabular-nums">
                    {bestWindow.start_time}–{bestWindow.end_time}
                  </div>
                  {bufferMarginC != null && (
                    <div
                      className={`text-xs font-sans font-medium tabular-nums ${
                        bufferMarginC >= 0 ? 'text-emerald' : 'text-crimson'
                      }`}
                    >
                      {bufferMarginC >= 0 ? '+' : ''}
                      {bufferMarginC.toFixed(1)}°C vs 100°C
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="font-serif text-2xl sm:text-3xl text-crimson font-normal">
                    No safe window above 100°C
                  </div>
                  {nearMissWindow && (
                    <div className="text-xs font-sans text-[#5B574F] tabular-nums">
                      Closest interval: {nearMissWindow.start_time}–{nearMissWindow.end_time} (peak {nearMissWindow.max_temp_c.toFixed(0)}°C, min {nearMissWindow.min_temp_c.toFixed(0)}°C)
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Compact 9-Hour Strip (09:00 - 17:00) — Scrubs sun position */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-sans text-[#5B574F]">
                <span>Hourly irradiance envelope (select an hour to move sun)</span>
                <span className="font-mono tabular-nums text-[#171614]">
                  {Math.floor(solarTimeHour)}:{Math.round((solarTimeHour % 1) * 60).toString().padStart(2, '0')}
                </span>
              </div>
              {hourlyPoints.length === 0 ? (
                <div className="py-5 px-4 border border-dashed border-[#D8D2C5] rounded-sm text-xs font-sans text-[#5B574F] text-center">
                  {simLoading ? 'Loading hourly forecast…' : 'No hourly solar data available for this date.'}
                </div>
              ) : (
                <div className="grid grid-cols-9 gap-1.5 text-center">
                  {hourlyPoints.slice(0, 9).map((pt, idx) => {
                    const hourLabel = pt.hour_label || pt.hour_str || `${String(9 + idx).padStart(2, '0')}:00`;
                    const hourNum = parseInt(hourLabel.split(':')[0], 10) || 9 + idx;
                    const isSelected = Math.floor(solarTimeHour) === hourNum;
                    return (
                      <Button
                        key={hourLabel}
                        variant="tile"
                        selected={isSelected}
                        aria-pressed={isSelected}
                        onClick={() => {
                          soundEngine.playClick();
                          setSolarTimeHour(hourNum + 0.5);
                        }}
                        className="items-center text-center px-1 py-3"
                      >
                        <div className="text-[11px] font-sans tabular-nums">{hourLabel}</div>
                        <div
                          className={`w-1.5 h-1.5 rounded-full mx-auto my-2 ${
                            pt.status === 'GO' ? 'bg-emerald' : pt.status === 'CAUTION' ? 'bg-ochre' : 'bg-crimson'
                          }`}
                        />
                        <div className="text-[11px] font-mono text-[#171614] tabular-nums">
                          {pt.irradiance_wm2 != null ? pt.irradiance_wm2.toFixed(0) : '—'}
                        </div>
                      </Button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 3. Below-the-Fold Progressive Disclosure Tabs */}
        <div className="pt-6 border-t border-[#D8D2C5] space-y-6">
          <div className="flex items-center gap-5 border-b border-[#D8D2C5]" role="tablist" aria-label="Forecast views">
            <Button
              variant="tab"
              role="tab"
              selected={activeBottomTab === 'weekly'}
              aria-selected={activeBottomTab === 'weekly'}
              onClick={() => handleTabSwitch('weekly')}
            >
              7-Day Forward Solar Outlook
            </Button>
            <Button
              variant="tab"
              role="tab"
              selected={activeBottomTab === 'cities'}
              aria-selected={activeBottomTab === 'cities'}
              onClick={() => handleTabSwitch('cities')}
            >
              3-City Latitude Comparison Matrix
            </Button>
          </div>

          {/* Tab 1: 7-Day Outlook (Collapsed Behind Expandable Button) */}
          {activeBottomTab === 'weekly' && (() => {
            const goCount = weeklyDays.filter((d) => d.overall_status === 'GO').length;
            return (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <Button
                      variant="secondary"
                      size="sm"
                      aria-expanded={isWeeklyExpanded}
                      aria-controls="weekly-outlook-grid"
                      onClick={() => {
                        soundEngine.playClick();
                        setIsWeeklyExpanded((prev) => !prev);
                      }}
                    >
                      <span>{isWeeklyExpanded ? 'Hide 7-day forecast' : 'Show 7-day forecast'}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${
                          isWeeklyExpanded ? 'rotate-180' : ''
                        }`}
                      />
                    </Button>
                    {weeklyDays.length > 0 && (
                      <span className="text-xs font-sans text-[#5B574F] tabular-nums">
                        {goCount} of {weeklyDays.length} Go days
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-sans text-[#5B574F]">
                    Select a day to load its weather, tilt angle, and cooking window above.
                  </p>
                </div>

                {isWeeklyExpanded && (
                  <div id="weekly-outlook-grid" className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                    {weeklyDays.map((day, idx) => {
                      const isDaySelected = selectedDate ? selectedDate === day.date : idx === 0;
                      return (
                        <Button
                          key={day.date}
                          variant="tile"
                          selected={isDaySelected}
                          aria-pressed={isDaySelected}
                          onClick={() => {
                            soundEngine.playClick();
                            onSelectDate(day.date);
                          }}
                          className="p-3 space-y-2"
                        >
                          <div className="flex justify-between items-center text-xs gap-1">
                            <span className="font-sans font-medium text-[#171614] truncate">{day.day_name}</span>
                            <span className={`px-1.5 py-0.5 rounded-sm text-[10px] font-sans font-medium border shrink-0 ${getStatusColor(day.overall_status)}`}>
                              {formatStatusLabel(day.overall_status)}
                            </span>
                          </div>
                          <div className="font-mono text-lg text-[#171614] font-medium tabular-nums">
                            {(day.predicted_peak_temp_c ?? 0).toFixed(0)}°C
                          </div>
                          <div className="text-[11px] font-sans text-[#5B574F] tabular-nums">
                            {(day.peak_irradiance_wm2 ?? 0).toFixed(0)} W/m² peak
                          </div>
                          <div className="flex items-center gap-1 pt-1 border-t border-[#D8D2C5]/40">
                            {Array.isArray(day.cookable_dishes) && day.cookable_dishes.length > 0 ? (
                              day.cookable_dishes.map((dishName) => (
                                <span
                                  key={dishName}
                                  title={`Cookable: ${dishName}`}
                                  className="w-2 h-2 rounded-full bg-emerald inline-block"
                                />
                              ))
                            ) : (
                              <span className="text-[10px] font-sans text-[#5B574F]">None viable</span>
                            )}
                          </div>
                        </Button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Tab 2: 3-City Latitude Comparison */}
          {activeBottomTab === 'cities' && (
            <div className="space-y-4">
              <p className="text-xs font-sans text-[#5B574F]">
                Select a city card to switch the Observatory to that latitude.
              </p>
              {cityCompLoading ? (
                <div className="p-8 text-center text-xs font-sans text-[#5B574F]">Loading comparative matrix…</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {(cityComparisonData?.cities || []).map((city) => {
                    const isCityActive = !customCoords && selectedCity.toLowerCase() === city.city_id;
                    return (
                      <Button
                        key={city.city_id}
                        variant="tile"
                        selected={isCityActive}
                        aria-pressed={isCityActive}
                        onClick={() => {
                          soundEngine.playClick();
                          setCustomCoords(null);
                          setSelectedCity(city.city_id);
                        }}
                        className="p-4 space-y-3"
                      >
                        <div className="flex justify-between items-start gap-2 w-full">
                          <div>
                            <h4 className="font-serif text-lg text-[#171614] font-normal">{city.location_name}</h4>
                            <span className="text-xs font-sans text-[#5B574F] tabular-nums">
                              {(city.latitude_deg ?? 0).toFixed(2)}° N
                            </span>
                          </div>
                          <span className={`px-2 py-0.5 rounded-sm border text-xs font-sans font-medium shrink-0 ${getStatusColor(city.overall_status)}`}>
                            {formatStatusLabel(city.overall_status)}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#D8D2C5]/60 text-xs w-full">
                          <div>
                            <span className="text-xs font-sans text-[#5B574F] block">Optimal tilt</span>
                            <span className="font-mono text-terracotta font-medium text-base tabular-nums">
                              {(city.recommended_tilt_deg ?? 0).toFixed(1)}°
                            </span>
                          </div>
                          <div>
                            <span className="text-xs font-sans text-[#5B574F] block">Peak temp</span>
                            <span className="font-mono text-[#171614] font-medium text-base tabular-nums">
                              {(city.optimized_peak_temp_c ?? 0).toFixed(0)}°C
                            </span>
                          </div>
                          <div>
                            <span className="text-xs font-sans text-[#5B574F] block">Peak irradiance</span>
                            <span className="font-mono text-[#171614] tabular-nums">
                              {(city.peak_irradiance_wm2 ?? 0).toFixed(0)} W/m²
                            </span>
                          </div>
                          <div>
                            <span className="text-xs font-sans text-[#5B574F] block">Best window</span>
                            <span className="font-mono text-[#171614] tabular-nums">
                              {city.best_window || 'None'}
                            </span>
                          </div>
                        </div>
                      </Button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
