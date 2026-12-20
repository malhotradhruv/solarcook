import React, { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Volume2, VolumeX, GraduationCap, WifiOff, ChevronDown, SlidersHorizontal } from 'lucide-react';
import soundEngine from '../utils/soundEngine';
import { isOnline } from '../utils/offlineFieldSync';

interface TopBarProps {
  selectedCity: string;
  customCoords: { lat: number; lon: number; name: string } | null;
  selectedDish: string;
  onOpenContext: () => void;
  isVivaActive: boolean;
  onToggleViva: () => void;
}

const NAV_ITEMS = [
  { label: 'Overview', path: '/' },
  { label: 'Observatory', path: '/observatory' },
  { label: 'Thermal Lab', path: '/thermal' },
  { label: 'Impact', path: '/impact' },
];

const DISH_DURATIONS: Record<string, string> = {
  vegetables: '60m',
  rice: '90m',
  bread: '110m',
  cake: '120m',
};

const CITY_LABELS: Record<string, string> = {
  bengaluru: 'Bengaluru',
  delhi: 'New Delhi',
  viseu: 'Viseu',
};

export function TopBar({
  selectedCity,
  customCoords,
  selectedDish,
  onOpenContext,
  isVivaActive,
  onToggleViva,
}: TopBarProps) {
  const location = useLocation();
  const isDarkView = location.pathname === '/thermal';

  const [muted, setMuted] = useState(soundEngine.isMuted());
  const [online, setOnline] = useState(isOnline());

  useEffect(() => {
    const unsub = soundEngine.subscribe((newMuted) => setMuted(newMuted));
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      unsub();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const cityName = customCoords ? customCoords.name : CITY_LABELS[selectedCity.toLowerCase()] || selectedCity;
  const dishLabel = selectedDish.charAt(0).toUpperCase() + selectedDish.slice(1);
  const dishDuration = DISH_DURATIONS[selectedDish] || '90m';

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-30 h-[60px] border-b transition-colors duration-300 backdrop-blur-md select-none ${
        isDarkView
          ? 'bg-[#141311]/95 border-[#2D2A26] text-[#F2EFE8]'
          : 'bg-[#F5F2EB]/95 border-[#D8D2C5] text-[#171614]'
      }`}
    >
      <div className="max-w-[1380px] h-full mx-auto px-3 sm:px-8 flex items-center justify-between">
        {/* Left: Brand Wordmark */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <NavLink to="/" className="flex items-center gap-2 group">
            <span
              className={`font-serif text-xl sm:text-2xl tracking-tight transition-colors ${
                isDarkView ? 'text-linen group-hover:text-terracotta' : 'text-obsidian group-hover:text-terracotta'
              }`}
            >
              SolarCook
            </span>
          </NavLink>
          <span
            className={`hidden md:inline-block font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-sm border ${
              isDarkView
                ? 'border-[#2D2A26] text-ash bg-[#1D1B18]'
                : 'border-[#D8D2C5] text-graphite bg-[#EAE5DA]'
            }`}
          >
            Silva et al. 2025
          </span>
        </div>

        {/* Center: 4 Calm Destinations */}
        <nav className="flex items-center gap-0.5 sm:gap-2">
          {NAV_ITEMS.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => soundEngine.playClick()}
                className={`relative px-2 sm:px-3 py-1.5 text-[11px] sm:text-sm font-sans font-medium transition-colors ${
                  isActive
                    ? isDarkView
                      ? 'text-linen'
                      : 'text-obsidian font-semibold'
                    : isDarkView
                    ? 'text-ash hover:text-linen'
                    : 'text-graphite hover:text-obsidian'
                }`}
              >
                <span>{item.label}</span>
                {isActive && (
                  <motion.div
                    layoutId="topBarNavUnderline"
                    className="absolute -bottom-[13px] left-1 sm:left-2 right-1 sm:right-2 h-[2px] bg-[#C84B1F]"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Right: Context Selector & Utility Controls */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {/* Offline Pill */}
          {!online && (
            <div className="hidden lg:flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-ochre/20 text-ochre border border-ochre/30">
              <WifiOff className="w-3 h-3" />
              <span>Offline Cache</span>
            </div>
          )}

          {/* Context Pill (City & Dish Target) */}
          <button
            onClick={() => {
              soundEngine.playClick();
              onOpenContext();
            }}
            aria-label="Open Location and Dish Selector"
            className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-sans border transition-all ${
              isDarkView
                ? 'bg-[#1D1B18] border-[#2D2A26] text-linen hover:border-terracotta'
                : 'bg-[#FAF8F4] border-[#D8D2C5] text-obsidian hover:border-terracotta shadow-xs'
            }`}
          >
            <span className="font-medium truncate max-w-[80px] sm:max-w-none">
              {cityName} · {dishLabel}
            </span>
            <ChevronDown className="w-3 h-3 opacity-60" />
          </button>

          {/* Web Audio Mute/Unmute */}
          <button
            onClick={() => soundEngine.toggleMute()}
            aria-label={muted ? 'Unmute Acoustic Telemetry' : 'Mute Acoustic Telemetry'}
            className={`p-1.5 rounded-full border transition-colors ${
              isDarkView
                ? 'border-[#2D2A26] text-ash hover:text-linen bg-[#1D1B18]'
                : 'border-[#D8D2C5] text-graphite hover:text-obsidian bg-[#FAF8F4]'
            }`}
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-[#C84B1F]" />}
          </button>

          {/* Viva Mode (Alt+V) Toggle Button */}
          <button
            onClick={() => {
              soundEngine.playClick();
              onToggleViva();
            }}
            aria-label="Toggle Viva Choreography Mode"
            title="Viva Mode (Alt+V)"
            className={`p-1.5 rounded-full border transition-colors ${
              isVivaActive
                ? 'bg-[#C84B1F] border-[#C84B1F] text-white'
                : isDarkView
                ? 'border-[#2D2A26] text-ash hover:text-linen bg-[#1D1B18]'
                : 'border-[#D8D2C5] text-graphite hover:text-obsidian bg-[#FAF8F4]'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
}
