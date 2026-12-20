import React, { useState } from 'react';
import { ThermalCurveCanvas } from '../components/ThermalCurveCanvas';
import { SandboxDrawer } from '../components/SandboxDrawer';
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
            <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#9C968B]">
              Figure 7 Thermodynamic Proof &amp; Transient Solver
            </div>
            <h1 className="font-serif text-[clamp(2.0rem,3.4vw,3.2rem)] text-[#F2EFE8] tracking-tight mt-1">
              Thermal Performance &amp; Efficiency
            </h1>
            <p className="text-xs sm:text-sm font-sans text-[#9C968B] max-w-xl mt-1">
              Dual-oven comparison validating sensible heat storage and double-glazing against the Silva et al. (2025)
              benchmark dataset.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Silva Benchmark Toggle */}
            <button
              onClick={() => {
                soundEngine.playClick();
                setUseReferenceBenchmark(!useReferenceBenchmark);
              }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-sans border transition-all ${
                useReferenceBenchmark
                  ? 'bg-terracotta border-terracotta text-white font-medium shadow-sm'
                  : 'bg-[#1D1B18] border-[#2D2A26] text-[#9C968B] hover:text-[#F2EFE8]'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Silva Benchmark (Viseu 40°N)</span>
            </button>

            {/* Adjust Parameters (η Sandbox) Drawer Trigger */}
            <button
              onClick={() => {
                soundEngine.playClick();
                setIsSandboxOpen(true);
              }}
              className="flex items-center gap-2 px-4 py-2 bg-terracotta hover:bg-terracotta-hover text-white rounded-full text-xs font-sans font-medium transition-colors shadow-sm"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Adjust Parameters (η Sandbox)</span>
            </button>
          </div>
        </div>

        {/* 2. Primary Focal Point: High-DPI Dual-Oven Canvas Plotter */}
        <div className="p-6 bg-[#1D1B18] border border-[#2D2A26] rounded-sm space-y-2">
          <ThermalCurveCanvas
            series={series}
            windowStart={mealSchedule?.recommended_window_start || '11:15'}
            windowEnd={mealSchedule?.recommended_window_end || '12:45'}
            height={460}
          />
        </div>

        {/* 3. Calm 4-Column Figure 7 Benchmark Strip (Below Chart, Hairline-Divided) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-4 border-t border-[#2D2A26]">
          {/* Metric 1: Peak Stagnation Temp */}
          <div className="space-y-2 pr-4 border-r-0 lg:border-r border-[#2D2A26]">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#9C968B]">01 // Peak Temperature</div>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-3xl font-semibold text-[#F2EFE8]">{optPeak.toFixed(0)}°C</span>
              <span className="font-mono text-sm text-[#9C968B]">vs {convPeak.toFixed(0)}°C</span>
            </div>
            {/* Visual Indicator Bar */}
            <div className="h-1.5 w-full bg-[#1D1B18] rounded-full overflow-hidden flex">
              <div style={{ width: `${(optPeak / 200) * 100}%` }} className="bg-terracotta h-full" />
            </div>
            <div className="text-[10px] font-mono text-[#9C968B]">+30°C thermal margin over conventional</div>
          </div>

          {/* Metric 2: Thermal Stability Band */}
          <div className="space-y-2 pr-4 border-r-0 lg:border-r border-[#2D2A26]">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#9C968B]">02 // Thermal Stability</div>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-3xl font-semibold text-terracotta">±3.0°C</span>
              <span className="font-mono text-sm text-[#9C968B]">vs ±8.0°C</span>
            </div>
            <div className="h-1.5 w-full bg-[#1D1B18] rounded-full overflow-hidden flex">
              <div style={{ width: '60%' }} className="bg-[#34A87B] h-full" />
            </div>
            <div className="text-[10px] font-mono text-[#9C968B]">-40% fluctuation during cloud transits</div>
          </div>

          {/* Metric 3: Retention Above 100°C */}
          <div className="space-y-2 pr-4 border-r-0 lg:border-r border-[#2D2A26]">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#9C968B]">03 // Retention &gt;100°C</div>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-3xl font-semibold text-[#34A87B]">{optRetention.toFixed(1)} h</span>
              <span className="font-mono text-sm text-[#9C968B]">vs {convRetention.toFixed(1)} h</span>
            </div>
            <div className="h-1.5 w-full bg-[#1D1B18] rounded-full overflow-hidden flex">
              <div style={{ width: `${(optRetention / 4) * 100}%` }} className="bg-[#34A87B] h-full" />
            </div>
            <div className="text-[10px] font-mono text-[#9C968B]">+1.7 hours extended sensible heat storage</div>
          </div>

          {/* Metric 4: Thermal Conversion Efficiency */}
          <div className="space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#9C968B]">04 // Efficiency η</div>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-3xl font-semibold text-terracotta">{optEff.toFixed(0)}%</span>
              <span className="font-mono text-sm text-[#9C968B]">vs {convEff.toFixed(0)}%</span>
            </div>
            <div className="h-1.5 w-full bg-[#1D1B18] rounded-full overflow-hidden flex">
              <div style={{ width: `${(optEff / 50) * 100}%` }} className="bg-terracotta h-full" />
            </div>
            <div className="text-[10px] font-mono text-[#9C968B]">-30% conductive loss through 5 cm rock wool</div>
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
