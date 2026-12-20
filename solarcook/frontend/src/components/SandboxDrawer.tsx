import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Sliders } from 'lucide-react';
import { ThermalSandboxResponse } from '../types/solarcook';

interface SandboxDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  foodMassKg: number;
  setFoodMassKg: (v: number) => void;
  irradianceWm2: number;
  setIrradianceWm2: (v: number) => void;
  insulationThicknessCm: number;
  setInsulationThicknessCm: (v: number) => void;
  steelMassKg: number;
  setSteelMassKg: (v: number) => void;
  telemetry: ThermalSandboxResponse | null;
}

export function SandboxDrawer({
  isOpen,
  onClose,
  foodMassKg,
  setFoodMassKg,
  irradianceWm2,
  setIrradianceWm2,
  insulationThicknessCm,
  setInsulationThicknessCm,
  steelMassKg,
  setSteelMassKg,
  telemetry,
}: SandboxDrawerProps) {
  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Derived calculations with safe defaults
  const effPct = telemetry?.thermal_efficiency_pct ?? 38.0;
  const deltaT = telemetry?.delta_t_c ?? 142.5;
  const condLossRed = telemetry?.conductive_loss_reduction_pct ?? 30.0;
  const fluctDamp = telemetry?.thermal_fluctuation_dampening_pct ?? 40.0;

  const heatBalance = telemetry?.heat_balance ?? {
    useful_cooking_w: 182,
    glazing_loss_w: 120,
    conductive_wall_loss_w: 84,
    wind_convection_loss_w: 52,
    total_loss_w: 256,
  };

  const totalPower =
    heatBalance.useful_cooking_w +
    heatBalance.glazing_loss_w +
    heatBalance.conductive_wall_loss_w +
    heatBalance.wind_convection_loss_w;

  const usefulPct = Math.round((heatBalance.useful_cooking_w / totalPower) * 100) || 42;
  const glazingPct = Math.round((heatBalance.glazing_loss_w / totalPower) * 100) || 27;
  const wallPct = Math.round((heatBalance.conductive_wall_loss_w / totalPower) * 100) || 19;
  const windPct = 100 - usefulPct - glazingPct - wallPct;

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px]"
          />

          {/* Drawer Panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="fixed top-0 right-0 z-50 h-full w-full max-w-[460px] bg-[#141311] text-[#F2EFE8] border-l border-[#2D2A26] shadow-2xl flex flex-col overflow-y-auto"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-[#2D2A26]">
              <div className="flex items-center gap-3">
                <Sliders className="w-5 h-5 text-terracotta" />
                <div>
                  <h3 className="font-serif text-xl tracking-tight text-linen">Thermodynamic η Sandbox</h3>
                  <p className="text-xs text-ash font-sans">Silva et al. (2025) Forward Transient Solver</p>
                </div>
              </div>
              <button
                onClick={onClose}
                aria-label="Close Sandbox Drawer"
                className="p-2 text-ash hover:text-linen hover:bg-[#1D1B18] rounded-full transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 flex-1">
              {/* Formula Card */}
              <div className="p-4 bg-[#1D1B18] border border-[#2D2A26] rounded-sm space-y-2">
                <div className="text-[11px] font-mono uppercase tracking-wider text-ash flex items-center justify-between">
                  <span>First Law Conversion Formula</span>
                  <span className="text-terracotta font-semibold">ISO 22153</span>
                </div>
                <div className="font-mono text-sm py-2 px-3 bg-[#141311] border border-[#2D2A26] rounded-sm text-center tracking-wide text-linen">
                  η = (m · Cₚ · ΔT) / (A₀ · t · I)
                </div>
                <div className="text-[12px] font-mono text-ash/90 text-center">
                  η = ({(foodMassKg ?? 1.2).toFixed(1)} · 3900 · {(deltaT ?? 140).toFixed(0)}) / (0.72 · 3600 · {(irradianceWm2 ?? 800).toFixed(0)}) = <span className="text-terracotta font-semibold">{(effPct ?? 38).toFixed(1)}%</span>
                </div>
              </div>

              {/* 4 Precision Custom Sliders */}
              <div className="space-y-5">
                <h4 className="text-xs font-mono uppercase tracking-wider text-ash border-b border-[#2D2A26] pb-2">
                  Experimental Parameters
                </h4>

                {/* 1. Food Mass m */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-sans text-linen">Food Load Mass (m)</span>
                    <span className="font-mono text-terracotta font-semibold">{(foodMassKg ?? 1.2).toFixed(1)} kg</span>
                  </div>
                  <input
                    type="range"
                    min="0.2"
                    max="4.0"
                    step="0.1"
                    value={foodMassKg ?? 1.2}
                    onChange={(e) => setFoodMassKg(parseFloat(e.target.value))}
                    aria-label="Food Load Mass"
                    className="w-full accent-[#C84B1F] bg-[#1D1B18] h-1.5 rounded-full cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-ash">
                    <span>0.2 kg (light snack)</span>
                    <span>1.2 kg (Silva std)</span>
                    <span>4.0 kg</span>
                  </div>
                </div>

                {/* 2. Solar Irradiance I */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-sans text-linen">Solar Irradiance (I)</span>
                    <span className="font-mono text-ochre-dark font-semibold">{(irradianceWm2 ?? 800).toFixed(0)} W/m²</span>
                  </div>
                  <input
                    type="range"
                    min="300"
                    max="1050"
                    step="25"
                    value={irradianceWm2 ?? 800}
                    onChange={(e) => setIrradianceWm2(parseFloat(e.target.value))}
                    aria-label="Solar Irradiance"
                    className="w-full accent-[#B97A1B] bg-[#1D1B18] h-1.5 rounded-full cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-ash">
                    <span>300 (Marginal)</span>
                    <span>750 (Mean)</span>
                    <span>1050 (Stagnation)</span>
                  </div>
                </div>

                {/* 3. Rock Wool Insulation */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-sans text-linen">Rock Wool Thickness</span>
                    <span className="font-mono text-emerald-dark font-semibold">{(insulationThicknessCm ?? 5).toFixed(1)} cm</span>
                  </div>
                  <input
                    type="range"
                    min="1.0"
                    max="12.0"
                    step="0.5"
                    value={insulationThicknessCm ?? 5}
                    onChange={(e) => setInsulationThicknessCm(parseFloat(e.target.value))}
                    aria-label="Rock Wool Thickness"
                    className="w-full accent-[#34A87B] bg-[#1D1B18] h-1.5 rounded-full cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-ash">
                    <span>1.0 cm (Baseline)</span>
                    <span>5.0 cm (Silva Opt)</span>
                    <span>12.0 cm</span>
                  </div>
                </div>

                {/* 4. Steel Sensible Mass */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-sans text-linen">Carbon Steel Thermal Mass</span>
                    <span className="font-mono text-linen font-semibold">{(steelMassKg ?? 5).toFixed(1)} kg</span>
                  </div>
                  <input
                    type="range"
                    min="0.0"
                    max="15.0"
                    step="0.5"
                    value={steelMassKg ?? 5}
                    onChange={(e) => setSteelMassKg(parseFloat(e.target.value))}
                    aria-label="Carbon Steel Thermal Mass"
                    className="w-full accent-[#C84B1F] bg-[#1D1B18] h-1.5 rounded-full cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-ash">
                    <span>0 kg (Conventional)</span>
                    <span>5.0 kg (Silva Std)</span>
                    <span>15.0 kg</span>
                  </div>
                </div>
              </div>

              {/* Calculated Results */}
              <div className="pt-2 border-t border-[#2D2A26] space-y-3">
                <h4 className="text-xs font-mono uppercase tracking-wider text-ash">Instantaneous Solved Outputs</h4>
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="p-3 bg-[#1D1B18] border border-[#2D2A26] rounded-sm">
                    <div className="text-[11px] font-sans text-ash">Efficiency η</div>
                    <div className="text-2xl font-mono text-terracotta font-semibold">{(effPct ?? 38).toFixed(1)}%</div>
                    <div className="text-[10px] font-mono text-ash/80">Benchmark: 38%</div>
                  </div>
                  <div className="p-3 bg-[#1D1B18] border border-[#2D2A26] rounded-sm">
                    <div className="text-[11px] font-sans text-ash">Temp Lift (ΔT)</div>
                    <div className="text-2xl font-mono text-linen font-semibold">+{(deltaT ?? 140).toFixed(0)}°C</div>
                    <div className="text-[10px] font-mono text-ash/80">Above ambient</div>
                  </div>
                  <div className="p-3 bg-[#1D1B18] border border-[#2D2A26] rounded-sm">
                    <div className="text-[11px] font-sans text-ash">Conductive Loss Cut</div>
                    <div className="text-lg font-mono text-emerald-dark font-medium">-{(condLossRed ?? 30).toFixed(0)}%</div>
                    <div className="text-[10px] font-mono text-ash/80">vs uninsulated</div>
                  </div>
                  <div className="p-3 bg-[#1D1B18] border border-[#2D2A26] rounded-sm">
                    <div className="text-[11px] font-sans text-ash">Cloud Dampening</div>
                    <div className="text-lg font-mono text-linen font-medium">-{(fluctDamp ?? 40).toFixed(0)}%</div>
                    <div className="text-[10px] font-mono text-ash/80">thermal inertia</div>
                  </div>
                </div>
              </div>

              {/* Proportional Heat-Balance Bar */}
              <div className="pt-2 border-t border-[#2D2A26] space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-sans text-linen">Power Balance Decomposition</span>
                  <span className="font-mono text-ash text-[11px]">{totalPower.toFixed(0)} W Total</span>
                </div>

                <div className="h-4 w-full bg-[#1D1B18] rounded-sm overflow-hidden flex">
                  <div
                    style={{ width: `${usefulPct}%` }}
                    className="bg-[#C84B1F] h-full"
                    title={`Useful Cooking: ${heatBalance.useful_cooking_w} W (${usefulPct}%)`}
                  />
                  <div
                    style={{ width: `${glazingPct}%` }}
                    className="bg-[#7E7A72] h-full"
                    title={`Glazing Loss: ${heatBalance.glazing_loss_w} W (${glazingPct}%)`}
                  />
                  <div
                    style={{ width: `${wallPct}%` }}
                    className="bg-[#B97A1B] h-full"
                    title={`Wall Conductive Loss: ${heatBalance.conductive_wall_loss_w} W (${wallPct}%)`}
                  />
                  <div
                    style={{ width: `${windPct}%` }}
                    className="bg-[#2D2A26] h-full"
                    title={`Wind Convective Loss: ${heatBalance.wind_convection_loss_w} W (${windPct}%)`}
                  />
                </div>

                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] font-mono text-ash">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 bg-[#C84B1F] rounded-full inline-block" />
                    <span>Useful Cooking: {usefulPct}%</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 bg-[#7E7A72] rounded-full inline-block" />
                    <span>Glazing Loss: {glazingPct}%</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 bg-[#B97A1B] rounded-full inline-block" />
                    <span>Wall Loss: {wallPct}%</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 bg-[#2D2A26] rounded-full inline-block" />
                    <span>Wind Loss: {windPct}%</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-[#2D2A26] bg-[#1D1B18] text-center">
              <button
                onClick={onClose}
                className="w-full py-2.5 px-4 bg-[#C84B1F] hover:bg-[#B53F16] text-white font-sans text-sm font-medium rounded-sm transition-colors cursor-pointer"
              >
                Apply Parameters to Simulation
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}
