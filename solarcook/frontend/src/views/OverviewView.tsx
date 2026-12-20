import React, { useRef, useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { StudioOvenCanvas } from '../components/StudioOvenCanvas';
import soundEngine from '../utils/soundEngine';

gsap.registerPlugin(ScrollTrigger);

interface OverviewViewProps {
  tiltDeg?: number;
  peakTempC?: number;
}

export function OverviewView({ tiltDeg = 15.0, peakTempC = 180.0 }: OverviewViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const scrollSectionRef = useRef<HTMLDivElement | null>(null);
  const [activeStep, setActiveStep] = useState(1);
  const [scrollDissectionProgress, setScrollDissectionProgress] = useState(0);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const isMobile = window.innerWidth < 768;
      if (isMobile || !scrollSectionRef.current) return;

      ScrollTrigger.create({
        trigger: scrollSectionRef.current,
        start: 'top top',
        end: '+=180%',
        pin: true,
        scrub: 0.8,
        onUpdate: (self) => {
          const p = self.progress;
          setScrollDissectionProgress(p);
          if (p < 0.33) {
            setActiveStep(1);
          } else if (p < 0.66) {
            setActiveStep(2);
          } else {
            setActiveStep(3);
          }
        },
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={containerRef} className="w-full bg-[#F5F2EB] text-[#171614] overflow-x-hidden">
      {/* 1. Hero Stage (100vh, 12-Col Editorial Composition) */}
      <section className="min-h-screen pt-[80px] pb-12 flex flex-col justify-between max-w-[1380px] mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center flex-1 my-auto">
          {/* Left 5 Columns */}
          <div className="lg:col-span-5 space-y-6 pt-4 lg:pt-0">
            <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#5B574F] font-semibold">
              Solar Thermal Engineering · Silva et al. (2025)
            </div>

            <h1 className="font-serif text-[clamp(2.75rem,5.5vw,5.5rem)] leading-[1.02] tracking-[-0.02em] text-[#171614]">
              Predictable <span className="italic text-terracotta">180°C</span> cooking, powered solely by daylight.
            </h1>

            <p className="font-sans text-base sm:text-lg text-[#5B574F] max-w-md leading-relaxed">
              Turning real-time meteorology and sensible steel heat storage into smoke-free cooking windows for
              biomass-dependent households.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <NavLink
                to="/observatory"
                onClick={() => soundEngine.playClick()}
                className="px-6 py-3 bg-[#C84B1F] hover:bg-[#B53F16] text-white rounded-full font-sans text-sm font-medium transition-all shadow-sm hover:shadow"
              >
                Open Observatory →
              </NavLink>
              <NavLink
                to="/thermal"
                onClick={() => soundEngine.playClick()}
                className="px-5 py-3 text-sm font-sans font-medium text-[#5B574F] hover:text-[#171614] transition-colors"
              >
                Explore Thermal Lab
              </NavLink>
            </div>
          </div>

          {/* Right 7 Columns (Frameless Studio 3D Stage) */}
          <div className="lg:col-span-7 h-[380px] sm:h-[480px] lg:h-[580px] w-full">
            <StudioOvenCanvas
              tiltDeg={tiltDeg}
              temperatureC={peakTempC}
              irradianceWm2={850}
              cloudDrop={false}
              dissectionStep={0}
              cameraPosition={[1.7, 1.3, 1.9]}
            />
          </div>
        </div>

        {/* Subtle Baseline Fact Strip (Zero card borders) */}
        <div className="border-t border-[#D8D2C5] pt-6 grid grid-cols-3 max-w-3xl">
          <div className="pr-6">
            <div className="text-[11px] font-mono text-[#5B574F] uppercase tracking-wider">Peak Stagnation</div>
            <div className="font-serif text-2xl sm:text-3xl text-[#171614] mt-0.5">180.0°C</div>
            <div className="text-[11px] font-mono text-[#5B574F]/80 mt-0.5">vs 150°C baseline</div>
          </div>
          <div className="px-6 border-l border-[#D8D2C5]">
            <div className="text-[11px] font-mono text-[#5B574F] uppercase tracking-wider">Thermal Efficiency</div>
            <div className="font-serif text-2xl sm:text-3xl text-terracotta mt-0.5">38.0% η</div>
            <div className="text-[11px] font-mono text-[#5B574F]/80 mt-0.5">+52% relative gain</div>
          </div>
          <div className="pl-6 border-l border-[#D8D2C5]">
            <div className="text-[11px] font-mono text-[#5B574F] uppercase tracking-wider">Thermal Retention</div>
            <div className="font-serif text-2xl sm:text-3xl text-emerald mt-0.5">3.2 Hours</div>
            <div className="text-[11px] font-mono text-[#5B574F]/80 mt-0.5">Sustained &gt;100°C</div>
          </div>
        </div>
      </section>

      {/* 2. Scroll-Choreographed 3-Part Engineering Dissection */}
      <section
        ref={scrollSectionRef}
        className="relative bg-[#EAE5DA] border-y border-[#D8D2C5] py-20 min-h-[90vh] flex items-center select-none"
      >
        <div className="max-w-[1380px] mx-auto px-4 sm:px-8 w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Explanatory Margin */}
          <div className="lg:col-span-5 space-y-6">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold text-terracotta">
                PHASE 0{activeStep} OF 03
              </span>
              <span className="w-12 h-[1px] bg-[#D8D2C5]" />
            </div>

            {activeStep === 1 && (
              <div className="space-y-3">
                <h2 className="font-serif text-3xl sm:text-4xl text-[#171614]">
                  Latitude-Adjusted Glazing
                </h2>
                <p className="font-sans text-sm sm:text-base text-[#5B574F] leading-relaxed">
                  The double-glazed low-iron aperture (τ = 0.82) is articulated to match the local solar altitude.
                  At 40°N (Viseu), an optimal 15° tilt maximizes normal incidence, eliminating cosine reflection loss.
                </p>
                <div className="font-mono text-xs text-[#171614] pt-2">
                  <span className="text-terracotta font-semibold">15.0° Tilt Angle</span> · A₀ = 0.72 m² capture area
                </div>
              </div>
            )}

            {activeStep === 2 && (
              <div className="space-y-3">
                <h2 className="font-serif text-3xl sm:text-4xl text-[#171614]">
                  5 kg Carbon Steel Sensible Mass
                </h2>
                <p className="font-sans text-sm sm:text-base text-[#5B574F] leading-relaxed">
                  Seated at the base of the chamber, the 5 kg steel plate absorbs and stores sensible heat
                  (Cₚ = 490 J/kg·K). During passing clouds, it acts as a thermal flywheel, dampening internal swings by
                  40% (±3°C vs ±8°C).
                </p>
                <div className="font-mono text-xs text-[#171614] pt-2">
                  <span className="text-emerald font-semibold">-40% Thermal Fluctuation</span> · Stays &gt;100°C for 3.2 hours
                </div>
              </div>
            )}

            {activeStep === 3 && (
              <div className="space-y-3">
                <h2 className="font-serif text-3xl sm:text-4xl text-[#171614]">
                  5 cm Fibrous Rock Wool Insulation
                </h2>
                <p className="font-sans text-sm sm:text-base text-[#5B574F] leading-relaxed">
                  Lining the perimeter walls and base floor, high-density mineral wool (k = 0.04 W/m·K) cuts conductive
                  heat loss by 30%, dropping the overall heat loss coefficient U_L from 4.20 to 2.94 W/m²·K.
                </p>
                <div className="font-mono text-xs text-[#171614] pt-2">
                  <span className="text-terracotta font-semibold">-30% Conductive Loss</span> · k = 0.04 W/m·K
                </div>
              </div>
            )}

            {/* Interactive Step Switcher for Touch/Manual Selection */}
            <div className="flex items-center gap-2 pt-4">
              {[1, 2, 3].map((step) => (
                <button
                  key={step}
                  onClick={() => setActiveStep(step)}
                  className={`px-3 py-1 text-xs font-mono rounded-full border transition-all ${
                    activeStep === step
                      ? 'border-terracotta bg-terracotta text-white font-medium'
                      : 'border-[#D8D2C5] text-[#5B574F] bg-[#FAF8F4] hover:border-[#171614]'
                  }`}
                >
                  Step 0{step}
                </button>
              ))}
            </div>
          </div>

          {/* Right 3D Stage with Step-Responsive Articulation */}
          <div className="lg:col-span-7 h-[420px] sm:h-[500px] w-full">
            <StudioOvenCanvas
              tiltDeg={activeStep === 1 ? tiltDeg : 25.0}
              temperatureC={activeStep === 2 ? 165.0 : 120.0}
              dissectionStep={activeStep}
              cameraPosition={
                activeStep === 1
                  ? [2.2, 0.9, 1.2] // Side profile tilt view
                  : activeStep === 2
                  ? [1.4, 1.8, 1.8] // Top down into chamber
                  : [2.0, 1.3, 1.6] // Cutaway perspective
              }
            />
          </div>
        </div>
      </section>

      {/* 3. Editorial Closing Band */}
      <section className="py-24 border-b border-[#D8D2C5] max-w-[1380px] mx-auto px-4 sm:px-8 text-center space-y-6">
        <h2 className="font-serif text-[clamp(2.0rem,3.8vw,3.6rem)] text-[#171614] max-w-3xl mx-auto leading-tight">
          Over 2.6 billion people rely on polluting biomass fires. Solar thermal storage makes clean cooking reliable.
        </h2>
        <p className="font-sans text-base text-[#5B574F] max-w-xl mx-auto">
          Validated in Viseu, Portugal, and calibrated for tropical latitudes in Bengaluru and New Delhi.
        </p>
        <div className="pt-2">
          <NavLink
            to="/observatory"
            onClick={() => soundEngine.playClick()}
            className="inline-block px-8 py-3.5 bg-[#171614] hover:bg-[#2A2825] text-white rounded-full font-sans text-sm font-medium transition-colors"
          >
            Launch Live Observatory →
          </NavLink>
        </div>
      </section>
    </div>
  );
}
