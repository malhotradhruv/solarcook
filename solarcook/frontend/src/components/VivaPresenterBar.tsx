import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, X, GraduationCap, CheckCircle } from 'lucide-react';

interface VivaPresenterBarProps {
  isActive: boolean;
  onToggle: () => void;
  activeStep: number;
  setActiveStep: (step: number | ((prev: number) => number)) => void;
  onNavigateRoute: (route: string) => void;
}

const VIVA_STEPS = [
  {
    step: 1,
    title: 'Physical Solar Box Architecture',
    route: '/',
    badge: 'A₀ = 0.72 m² · 5 cm Rock Wool · 5 kg Steel',
    script:
      'Silva et al. (2025) upgraded the classic box cooker with double low-iron glazing (τ=0.82), 5 cm rock wool (k=0.04 W/m·K) cutting conductive loss by 30%, and a 5 kg carbon steel absorber plate acting as sensible heat storage.',
  },
  {
    step: 2,
    title: 'Meteorological Feasibility & Glazing Tilt',
    route: '/observatory',
    badge: 'Cooper Declination · Optimal 15° @ 40°N',
    script:
      'Live Open-Meteo irradiance, ambient temperature, and wind speed feed the GO/CAUTION/NO-GO gate. Glazing tilt is dynamically oriented to match Cooper latitude declination geometry for maximum optical capture.',
  },
  {
    step: 3,
    title: 'Transient Numerical Integration',
    route: '/thermal',
    badge: '180°C Stagnation · 3.2h Retention >100°C',
    script:
      'Dual-oven dynamic modeling demonstrates a 180°C peak vs 150°C baseline and 3.2 hours sustained above 100°C pasteurization vs 1.5 hours in conventional cookers.',
  },
  {
    step: 4,
    title: 'Midday Cloud Drop Interruption Stress Test',
    route: '/thermal',
    badge: 'Sensible Mass Buffering · -40% Fluctuation',
    script:
      'Simulating a 12:00–13:00 midday overcast perturbation shows the conventional oven dropping below 100°C, while the 5 kg steel plate dampens oscillations by 40% to maintain cooking continuity.',
  },
  {
    step: 5,
    title: 'Clean Energy Biomass Impact & Scaling',
    route: '/impact',
    badge: '15% Stove Displaced · 73 Tonnes Wood/100 HH',
    script:
      'Every solar meal replaces an inefficient 15% three-stone open fire. Over 100 households, this preserves ~73 tonnes of fuelwood and avoids 120 tonnes of CO₂ and 620 kg of hazardous indoor PM2.5 annually.',
  },
];

export function VivaPresenterBar({
  isActive,
  onToggle,
  activeStep,
  setActiveStep,
  onNavigateRoute,
}: VivaPresenterBarProps) {
  // Arrow key navigation and Escape key dismissal when active
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isActive) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onToggle();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (activeStep < VIVA_STEPS.length) {
          const next = activeStep + 1;
          setActiveStep(next);
          const target = VIVA_STEPS[next - 1];
          if (target) onNavigateRoute(target.route);
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (activeStep > 1) {
          const prev = activeStep - 1;
          setActiveStep(prev);
          const target = VIVA_STEPS[prev - 1];
          if (target) onNavigateRoute(target.route);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isActive, activeStep, onToggle, onNavigateRoute, setActiveStep]);

  // Sync route on step change
  const currentStepData = VIVA_STEPS[activeStep - 1] || VIVA_STEPS[0];

  const handleStepClick = (stepNum: number) => {
    setActiveStep(stepNum);
    const target = VIVA_STEPS[stepNum - 1];
    if (target) onNavigateRoute(target.route);
  };

  const handleNext = () => {
    if (activeStep < VIVA_STEPS.length) {
      const next = activeStep + 1;
      setActiveStep(next);
      onNavigateRoute(VIVA_STEPS[next - 1].route);
    }
  };

  const handlePrev = () => {
    if (activeStep > 1) {
      const prev = activeStep - 1;
      setActiveStep(prev);
      onNavigateRoute(VIVA_STEPS[prev - 1].route);
    }
  };

  return (
    <AnimatePresence>
      {isActive && (
        <motion.aside
          aria-label="Viva Examination Presenter Strip"
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1, transition: { type: 'spring', damping: 28, stiffness: 320 } }}
          exit={{ y: '100%', opacity: 0, transition: { duration: 0.18, ease: 'easeIn' } }}
          className="fixed bottom-0 left-0 right-0 z-50 bg-[#141311] text-[#F2EFE8] border-t border-[#2D2A26] shadow-2xl px-4 py-3 sm:px-8"
        >
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
            {/* Left: Step indicator & badge */}
            <div className="flex items-center gap-3 w-full md:w-auto">
              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-terracotta text-white rounded-sm text-xs font-mono font-medium">
                <GraduationCap className="w-3.5 h-3.5" />
                <span>VIVA CHOREOGRAPHY</span>
              </div>

              {/* 5 Step Pills */}
              <div className="flex items-center gap-1">
                {VIVA_STEPS.map((s) => (
                  <button
                    key={s.step}
                    onClick={() => handleStepClick(s.step)}
                    className={`px-2 py-0.5 text-[11px] font-mono rounded-sm transition-colors ${
                      activeStep === s.step
                        ? 'bg-[#FAF8F4] text-[#141311] font-semibold'
                        : activeStep > s.step
                        ? 'bg-[#1D1B18] text-emerald-dark'
                        : 'bg-[#1D1B18] text-ash hover:text-linen'
                    }`}
                  >
                    0{s.step}
                  </button>
                ))}
              </div>
            </div>

            {/* Center: Current step explanation */}
            <div className="flex-1 text-center md:text-left px-2">
              <div className="flex items-center justify-center md:justify-start gap-2">
                <h4 className="font-serif text-base text-linen">{currentStepData.title}</h4>
                <span className="text-[10px] font-mono text-ash border border-[#2D2A26] px-1.5 rounded-sm">
                  {currentStepData.badge}
                </span>
              </div>
              <p className="text-xs font-sans text-ash line-clamp-1 mt-0.5 max-w-2xl">
                {currentStepData.script}
              </p>
            </div>

            {/* Right: Controls & dismiss */}
            <div className="flex items-center gap-2">
              <button
                onClick={handlePrev}
                disabled={activeStep === 1}
                aria-label="Previous Viva Step"
                className="p-1.5 text-ash hover:text-linen disabled:opacity-30 disabled:pointer-events-none rounded-sm bg-[#1D1B18] border border-[#2D2A26]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={handleNext}
                disabled={activeStep === VIVA_STEPS.length}
                aria-label="Next Viva Step"
                className="p-1.5 text-ash hover:text-linen disabled:opacity-30 disabled:pointer-events-none rounded-sm bg-[#1D1B18] border border-[#2D2A26]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                onClick={onToggle}
                aria-label="Exit Viva Mode"
                className="ml-2 p-1.5 text-ash hover:text-linen rounded-sm hover:bg-[#1D1B18]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
