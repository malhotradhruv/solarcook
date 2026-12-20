import React, { useState } from 'react';
import { ThermalCurveCanvas } from '../components/ThermalCurveCanvas';
import { SandboxDrawer } from '../components/SandboxDrawer';
import { Button } from '../components/Button';
import {
  ThermalSimulationResponse,
  BenchmarkComparisonResponse,
  ThermalSandboxResponse,
} from '../types/solarcook';
import soundEngine from '../utils/soundEngine';
import { Sliders, CheckCircle2, ShieldCheck, Flame, Compass } from 'lucide-react';

interface ThermalLabViewProps {
  simulation: ThermalSimulationResponse | null;
  benchmarkComparison: BenchmarkComparisonResponse | null;
  useReferenceBenchmark: boolean;
  setUseReferenceBenchmark: (val: boolean) => void;
  foodMassKg: number | null;
  setFoodMassKg: (v: number) => void;
  insulationThicknessCm: number;
  setInsulationThicknessCm: (v: number) => void;
  steelMassKg: number;
  setSteelMassKg: (v: number) => void;
  sandboxIrradiance: number;
  setSandboxIrradiance: (v: number) => void;
  sandboxTelemetry: ThermalSandboxResponse | null;
}

export function ThermalLabView({
  simulation,
  benchmarkComparison,
  useReferenceBenchmark,
  setUseReferenceBenchmark,
  foodMassKg,
  setFoodMassKg,
  insulationThicknessCm,
  setInsulationThicknessCm,
  steelMassKg,
  setSteelMassKg,
  sandboxIrradiance,
  setSandboxIrradiance,
  sandboxTelemetry,
}: ThermalLabViewProps) {
  const [isSandboxOpen, setIsSandboxOpen] = useState(false);

  const series = simulation?.high_res_series || simulation?.hourly_series || [];
  const mealSchedule = simulation?.meal_schedule;
  const metrics = simulation?.summary_metrics;

  const optPeak = metrics?.optimized_peak_temp_c ?? 180.0;
  const convPeak = metrics?.conventional_peak_temp_c ?? 150.0;
  const optRetention = metrics?.optimized_retention_above_100c_hours ?? 3.2;
  const convRetention = metrics?.conventional_retention_above_100c_hours ?? 1.5;
  const optEff = metrics?.optimized_efficiency_pct ?? 38.0;
  const convEff = metrics?.conventional_efficiency_pct ?? 25.0;

  return (
    <div className="w-full bg-[#141311] text-[#F2EFE8] pt-[72px] pb-24 overflow-x-hidden min-h-screen">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-8 space-y-8">
        {/* 1. Header Strip */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2D2A26] pb-6">
          <div>
            <h1 className="font-serif text-[clamp(2.0rem,3.4vw,3.0rem)] text-[#F2EFE8] tracking-[-0.02em] font-normal">
              Thermal performance and efficiency
            </h1>
            <p className="text-sm font-sans text-[#9C968B] max-w-xl mt-1">
              Dual-oven comparison validating sensible heat storage and double-glazing against the Silva et al. (2025)
              benchmark dataset.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3" data-surface="dark">
            {/* Silva Benchmark Toggle */}
            <Button
              variant="secondary"
              size="sm"
              surface="dark"
              selected={useReferenceBenchmark}
              aria-pressed={useReferenceBenchmark}
              onClick={() => {
                soundEngine.playClick();
                setUseReferenceBenchmark(!useReferenceBenchmark);
              }}
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>Silva benchmark (Viseu 40°N)</span>
            </Button>

            {/* Adjust Parameters (η Sandbox) Drawer Trigger */}
            <Button
              variant="primary"
              size="sm"
              surface="dark"
              onClick={() => {
                soundEngine.playClick();
                setIsSandboxOpen(true);
              }}
            >
              <Sliders className="w-3.5 h-3.5 shrink-0" />
              <span>Adjust parameters</span>
            </Button>
          </div>
        </div>

        {/* 2. Primary Focal Point: High-DPI Dual-Oven Canvas Plotter */}
        <div className="p-6 bg-[#1D1B18] border border-[#2D2A26] rounded-sm space-y-2">
          <ThermalCurveCanvas
            series={series}
            windowStart={mealSchedule?.best_window?.start_time || ''}
            windowEnd={mealSchedule?.best_window?.end_time || ''}
            height={460}
          />
        </div>

        {/* 3. Calm 4-Column Figure 7 Benchmark Strip (Below Chart, Hairline-Divided) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-4 border-t border-[#2D2A26]">
          {/* Metric 1: Peak Stagnation Temp */}
          <div className="space-y-2 pr-4 border-r-0 lg:border-r border-[#2D2A26]">
            <div className="text-xs font-sans text-[#9C968B]">Peak temperature</div>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-3xl font-medium text-[#F2EFE8] tabular-nums">{optPeak.toFixed(0)}°C</span>
              <span className="font-sans text-sm text-[#9C968B] tabular-nums">vs {convPeak.toFixed(0)}°C</span>
            </div>
            {/* Visual Indicator Bar */}
            <div className="h-1.5 w-full bg-[#1D1B18] rounded-full overflow-hidden flex">
              <div style={{ width: `${(optPeak / 200) * 100}%` }} className="bg-terracotta h-full" />
            </div>
            <div className="text-xs font-sans text-[#9C968B]">+30°C thermal margin over conventional</div>
          </div>

          {/* Metric 2: Thermal Stability Band */}
          <div className="space-y-2 pr-4 border-r-0 lg:border-r border-[#2D2A26]">
            <div className="text-xs font-sans text-[#9C968B]">Thermal stability</div>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-3xl font-medium text-terracotta tabular-nums">±3.0°C</span>
              <span className="font-sans text-sm text-[#9C968B] tabular-nums">vs ±8.0°C</span>
            </div>
            <div className="h-1.5 w-full bg-[#1D1B18] rounded-full overflow-hidden flex">
              <div style={{ width: '60%' }} className="bg-[#34A87B] h-full" />
            </div>
            <div className="text-xs font-sans text-[#9C968B]">40% lower swing during cloud transits</div>
          </div>

          {/* Metric 3: Retention Above 100°C */}
          <div className="space-y-2 pr-4 border-r-0 lg:border-r border-[#2D2A26]">
            <div className="text-xs font-sans text-[#9C968B]">Retention above 100°C</div>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-3xl font-medium text-[#34A87B] tabular-nums">{optRetention.toFixed(1)} h</span>
              <span className="font-sans text-sm text-[#9C968B] tabular-nums">vs {convRetention.toFixed(1)} h</span>
            </div>
            <div className="h-1.5 w-full bg-[#1D1B18] rounded-full overflow-hidden flex">
              <div style={{ width: `${(optRetention / 4) * 100}%` }} className="bg-[#34A87B] h-full" />
            </div>
            <div className="text-xs font-sans text-[#9C968B]">+1.7 hours extended sensible heat storage</div>
          </div>

          {/* Metric 4: Thermal Conversion Efficiency */}
          <div className="space-y-2">
            <div className="text-xs font-sans text-[#9C968B]">Efficiency η</div>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-3xl font-medium text-terracotta tabular-nums">{optEff.toFixed(0)}%</span>
              <span className="font-sans text-sm text-[#9C968B] tabular-nums">vs {convEff.toFixed(0)}%</span>
            </div>
            <div className="h-1.5 w-full bg-[#1D1B18] rounded-full overflow-hidden flex">
              <div style={{ width: `${(optEff / 50) * 100}%` }} className="bg-terracotta h-full" />
            </div>
            <div className="text-xs font-sans text-[#9C968B]">30% lower conductive loss via 5 cm rock wool</div>
          </div>
        </div>
      </div>

      {/* 4. Slide-Over Braun-Inspired η Sandbox Drawer */}
      <SandboxDrawer
        isOpen={isSandboxOpen}
        onClose={() => setIsSandboxOpen(false)}
        foodMassKg={foodMassKg != null ? foodMassKg : 1.2}
        setFoodMassKg={setFoodMassKg}
        irradianceWm2={sandboxIrradiance}
        setIrradianceWm2={setSandboxIrradiance}
        insulationThicknessCm={insulationThicknessCm}
        setInsulationThicknessCm={setInsulationThicknessCm}
        steelMassKg={steelMassKg}
        setSteelMassKg={setSteelMassKg}
        telemetry={sandboxTelemetry}
      />
    </div>
  );
}
