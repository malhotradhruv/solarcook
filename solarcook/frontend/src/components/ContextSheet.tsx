import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MapPin, Utensils, CloudRain, CheckCircle2 } from 'lucide-react';
import { Button } from './Button';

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
  const [coordError, setCoordError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setCoordError(null);
      if (customCoords) {
        setCustomLat(String(customCoords.lat));
        setCustomLon(String(customCoords.lon));
        setCustomName(customCoords.name);
      }
    }
  }, [isOpen, customCoords]);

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
    if (isNaN(lat) || lat < -90 || lat > 90) {
      setCoordError('Latitude must be between -90° and 90°.');
      return;
    }
    if (isNaN(lon) || lon < -180 || lon > 180) {
      setCoordError('Longitude must be between -180° and 180°.');
      return;
    }
    setCoordError(null);
    setCustomCoords({
      lat,
      lon,
      name: customName.trim() || `Station (${lat.toFixed(2)}°, ${lon.toFixed(2)}°)`,
    });
    onClose();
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
              <Button
                variant="icon"
                className="sc-btn--quiet"
                onClick={onClose}
                aria-label="Close Context Dialog"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            {/* Geographical City Preset Selector */}
            <div className="space-y-2">
              <label className="text-xs font-sans font-medium text-[#5B574F] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-terracotta" /> Reference site
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'bengaluru', label: 'Bengaluru', sub: '12.97° N' },
                  { id: 'delhi', label: 'New Delhi', sub: '28.61° N' },
                  { id: 'viseu', label: 'Viseu', sub: '40.66° N (Study)' },
                ].map((c) => {
                  const isActive = !customCoords && selectedCity.toLowerCase() === c.id;
                  return (
                    <Button
                      key={c.id}
                      variant="tile"
                      selected={isActive}
                      aria-pressed={isActive}
                      onClick={() => handleSelectPreset(c.id)}
                      className="gap-0.5"
                    >
                      <div className="text-xs font-sans font-medium">{c.label}</div>
                      <div className="text-[10px] font-mono opacity-75">{c.sub}</div>
                    </Button>
                  );
                })}
              </div>

              {/* Custom Lat/Lon toggle */}
              <div className="pt-1">
                <Button
                  variant="link"
                  size="sm"
                  onClick={() => setIsCustomMode(!isCustomMode)}
                  className="text-xs"
                >
                  {isCustomMode ? 'Back to standard reference cities' : 'Custom latitude / longitude coordinates'}
                </Button>

                {isCustomMode && (
                  <form onSubmit={handleApplyCustom} className="mt-3 p-3 bg-[#EAE5DA] rounded-sm space-y-2.5 text-xs">
                    <div>
                      <label htmlFor="custom-station-name" className="font-sans text-xs text-[#5B574F]">
                        Station name
                      </label>
                      <input
                        id="custom-station-name"
                        type="text"
                        value={customName}
                        onChange={(e) => setCustomName(e.target.value)}
                        className="w-full mt-1 p-1.5 bg-[#FAF8F4] border border-[#D8D2C5] rounded-sm font-sans text-xs"
                        placeholder="e.g. Jaipur Rooftop"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label htmlFor="custom-lat" className="font-sans text-xs text-[#5B574F]">
                          Latitude (-90 to 90)
                        </label>
                        <input
                          id="custom-lat"
                          type="number"
                          step="0.01"
                          min="-90"
                          max="90"
                          value={customLat}
                          onChange={(e) => setCustomLat(e.target.value)}
                          className="w-full mt-1 p-1.5 bg-[#FAF8F4] border border-[#D8D2C5] rounded-sm font-mono text-xs"
                          placeholder="e.g. 12.97"
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor="custom-lon" className="font-sans text-xs text-[#5B574F]">
                          Longitude (-180 to 180)
                        </label>
                        <input
                          id="custom-lon"
                          type="number"
                          step="0.01"
                          min="-180"
                          max="180"
                          value={customLon}
                          onChange={(e) => setCustomLon(e.target.value)}
                          className="w-full mt-1 p-1.5 bg-[#FAF8F4] border border-[#D8D2C5] rounded-sm font-mono text-xs"
                          placeholder="e.g. 77.59"
                          required
                        />
                      </div>
                    </div>
                    {coordError && <p className="text-xs text-[#B83227]">{coordError}</p>}
                    <Button type="submit" variant="secondary" size="sm" fullWidth>
                      Apply coordinates
                    </Button>
                  </form>
                )}
              </div>
            </div>

            {/* Food Preparation Dish Target */}
            <div className="space-y-2">
              <label className="text-xs font-sans font-medium text-[#5B574F] flex items-center gap-1.5">
                <Utensils className="w-3.5 h-3.5 text-terracotta" /> Target dish profile
              </label>
              <div className="grid grid-cols-2 gap-2">
                {DISH_OPTIONS.map((d) => {
                  const isSel = selectedDish === d.id;
                  return (
                    <Button
                      key={d.id}
                      variant="tile"
                      selected={isSel}
                      aria-pressed={isSel}
                      onClick={() => {
                        setSelectedDish(d.id);
                        setFoodMassKg(d.mass);
                      }}
                      className="p-2.5 gap-1"
                    >
                      <div className="flex justify-between items-center w-full">
                        <span className="text-xs font-sans font-medium">{d.name}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 bg-black/5 rounded-sm">{d.duration}m</span>
                      </div>
                      <div className="text-[10px] font-mono text-[#5B574F]">{d.mass} kg standard mass</div>
                    </Button>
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
            <Button variant="primary" size="md" fullWidth onClick={onClose}>
              Update telemetry
            </Button>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
