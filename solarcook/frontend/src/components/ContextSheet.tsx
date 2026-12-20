import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MapPin, Utensils, CloudRain, CheckCircle2 } from 'lucide-react';

interface ContextSheetProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCity: string;
  setSelectedCity: (city: string) => void;
  customCoords: { lat: number; lon: number; name: string } | null;
  setCustomCoords: (coords: { lat: number; lon: number; name: string } | null) => void;
  selectedDish: string;
  setSelectedDish: (dish: string) => void;
  foodMassKg: number | null;
  setFoodMassKg: (mass: number) => void;
  simulateCloudDrop: boolean;
  setSimulateCloudDrop: (val: boolean) => void;
  useReferenceBenchmark: boolean;
  setUseReferenceBenchmark: (val: boolean) => void;
}

const DISH_OPTIONS = [
  { id: 'vegetables', name: 'Mixed Vegetables', duration: 60, mass: 1.0, desc: 'Fresh seasonal vegetables' },
  { id: 'rice', name: 'Steamed Rice', duration: 90, mass: 1.2, desc: 'Long-grain rice with 2:1 water' },
  { id: 'bread', name: 'Artisan Bread', duration: 110, mass: 0.8, desc: 'Sourdough loaf (>100°C sustained)' },
  { id: 'cake', name: 'Sponge Cake', duration: 120, mass: 1.0, desc: 'Uniform thermal diffusion' },
];

export function ContextSheet({
  isOpen,
  onClose,
  selectedCity,
  setSelectedCity,
  customCoords,
  setCustomCoords,
  selectedDish,
  setSelectedDish,
  foodMassKg,
  setFoodMassKg,
  simulateCloudDrop,
  setSimulateCloudDrop,
  useReferenceBenchmark,
  setUseReferenceBenchmark,
}: ContextSheetProps) {
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [customLat, setCustomLat] = useState(customCoords ? String(customCoords.lat) : '12.97');
  const [customLon, setCustomLon] = useState(customCoords ? String(customCoords.lon) : '77.59');
  const [customName, setCustomName] = useState(customCoords ? customCoords.name : 'Custom Station');

  // Close on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = parseFloat(customLat);
    const lon = parseFloat(customLon);
    if (!isNaN(lat) && !isNaN(lon)) {
      setCustomCoords({ lat, lon, name: customName || `Station (${lat.toFixed(2)}°, ${lon.toFixed(2)}°)` });
      onClose();
    }
  };

  const handleSelectPreset = (cityId: string) => {
    setIsCustomMode(false);
    setCustomCoords(null);
    setSelectedCity(cityId);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]"
          />

          {/* Dialog Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -16 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed top-16 right-4 sm:right-8 z-50 w-full max-w-[480px] bg-[#FAF8F4] text-[#171614] border border-[#D8D2C5] shadow-2xl rounded-sm p-6 space-y-6"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#D8D2C5] pb-4">
              <div>
                <h3 className="font-serif text-xl text-[#171614]">Location & Culinary Context</h3>
                <p className="text-xs font-sans text-[#5B574F]">Configure geographical coordinates & thermal target load</p>
              </div>
              <button
                onClick={onClose}
                aria-label="Close Context Dialog"
                className="p-1 text-[#5B574F] hover:text-[#171614] hover:bg-[#EAE5DA] rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Geographical City Preset Selector */}
            <div className="space-y-2">
              <label className="text-xs font-mono uppercase tracking-wider text-[#5B574F] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-terracotta" /> Reference Site
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'bengaluru', label: 'Bengaluru', sub: '12.97° N' },
                  { id: 'delhi', label: 'New Delhi', sub: '28.61° N' },
                  { id: 'viseu', label: 'Viseu', sub: '40.66° N (Study)' },
                ].map((c) => {
                  const isActive = !customCoords && selectedCity.toLowerCase() === c.id;
                  return (
                    <button
                      key={c.id}
                      onClick={() => handleSelectPreset(c.id)}
                      className={`py-2 px-3 text-left border rounded-sm transition-all ${
                        isActive
                          ? 'border-terracotta bg-terracotta-subtle text-terracotta font-medium shadow-sm'
                          : 'border-[#D8D2C5] bg-[#FAF8F4] hover:bg-[#EAE5DA] text-[#171614]'
                      }`}
                    >
                      <div className="text-xs font-sans">{c.label}</div>
                      <div className="text-[10px] font-mono opacity-70">{c.sub}</div>
                    </button>
                  );
                })}
              </div>

              {/* Custom Lat/Lon toggle */}
              <div className="pt-1">
                <button
                  onClick={() => setIsCustomMode(!isCustomMode)}
                  className="text-xs font-mono text-[#5B574F] hover:text-terracotta underline"
                >
                  {isCustomMode ? '← Back to standard reference cities' : '+ Custom Latitude / Longitude Coordinates'}
                </button>

                {isCustomMode && (
                  <form onSubmit={handleApplyCustom} className="mt-3 p-3 bg-[#EAE5DA] rounded-sm space-y-2 text-xs">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="font-mono text-[11px] text-[#5B574F]">Latitude (°N)</span>
                        <input
                          type="number"
                          step="0.01"
                          value={customLat}
                          onChange={(e) => setCustomLat(e.target.value)}
                          className="w-full mt-1 p-1.5 bg-[#FAF8F4] border border-[#D8D2C5] rounded-sm font-mono text-xs"
                          placeholder="e.g. 12.97"
                          required
                        />
                      </div>
                      <div>
                        <span className="font-mono text-[11px] text-[#5B574F]">Longitude (°E)</span>
                        <input
                          type="number"
                          step="0.01"
                          value={customLon}
                          onChange={(e) => setCustomLon(e.target.value)}
                          className="w-full mt-1 p-1.5 bg-[#FAF8F4] border border-[#D8D2C5] rounded-sm font-mono text-xs"
                          placeholder="e.g. 77.59"
                          required
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="w-full py-1.5 bg-terracotta text-white rounded-sm font-sans font-medium hover:bg-terracotta-hover transition-colors"
                    >
                      Apply Coordinates
                    </button>
                  </form>
                )}
              </div>
            </div>

            {/* Food Preparation Dish Target */}
            <div className="space-y-2">
              <label className="text-xs font-mono uppercase tracking-wider text-[#5B574F] flex items-center gap-1.5">
                <Utensils className="w-3.5 h-3.5 text-terracotta" /> Target Dish Profile
              </label>
              <div className="grid grid-cols-2 gap-2">
                {DISH_OPTIONS.map((d) => {
                  const isSel = selectedDish === d.id;
                  return (
                    <button
                      key={d.id}
                      onClick={() => {
                        setSelectedDish(d.id);
                        setFoodMassKg(d.mass);
                      }}
                      className={`p-2.5 text-left border rounded-sm transition-all ${
                        isSel
                          ? 'border-terracotta bg-terracotta-subtle text-terracotta font-medium shadow-sm'
                          : 'border-[#D8D2C5] bg-[#FAF8F4] hover:bg-[#EAE5DA] text-[#171614]'
                      }`}
                    >
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-sans font-medium">{d.name}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 bg-black/5 rounded-full">{d.duration}m</span>
                      </div>
                      <div className="text-[10px] font-mono text-[#5B574F] mt-1">{d.mass} kg standard mass</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Meteorological Stress Switches */}
            <div className="space-y-3 pt-2 border-t border-[#D8D2C5]">
              {/* Simulate Cloud Drop */}
              <div className="flex items-center justify-between p-2.5 bg-[#EAE5DA] rounded-sm">
                <div>
                  <div className="text-xs font-sans font-medium text-[#171614] flex items-center gap-1.5">
                    <CloudRain className="w-3.5 h-3.5 text-ochre" /> Simulate Midday Cloud Drop
                  </div>
                  <div className="text-[10px] font-sans text-[#5B574F]">Induces 12:00–13:00 solar interruption to test steel inertia</div>
                </div>
                <input
                  type="checkbox"
                  checked={simulateCloudDrop}
                  onChange={(e) => setSimulateCloudDrop(e.target.checked)}
                  aria-label="Simulate Midday Cloud Drop"
                  className="w-4 h-4 accent-[#C84B1F] cursor-pointer"
                />
              </div>

              {/* Silva Benchmark Clear-Sky Calibration */}
              <div className="flex items-center justify-between p-2.5 bg-[#EAE5DA] rounded-sm">
                <div>
                  <div className="text-xs font-sans font-medium text-[#171614] flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald" /> Silva et al. Benchmark Profile
                  </div>
                  <div className="text-[10px] font-sans text-[#5B574F]">Overrides live weather with exact Viseu summer clear-sky dataset</div>
                </div>
                <input
                  type="checkbox"
                  checked={useReferenceBenchmark}
                  onChange={(e) => setUseReferenceBenchmark(e.target.checked)}
                  aria-label="Silva et al. Benchmark Profile"
                  className="w-4 h-4 accent-[#C84B1F] cursor-pointer"
                />
              </div>
            </div>

            {/* Done button */}
            <button
              onClick={onClose}
              className="w-full py-2.5 bg-terracotta hover:bg-terracotta-hover text-white text-xs font-sans font-medium rounded-sm transition-colors"
            >
              Update Telemetry
            </button>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
