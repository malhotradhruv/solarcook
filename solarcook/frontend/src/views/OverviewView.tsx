import React, { useRef, useEffect, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { StudioOvenCanvas } from '../components/StudioOvenCanvas';
import { Button, ButtonLink } from '../components/Button';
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

  useEffect(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add('(min-width: 768px)', () => {
        if (!scrollSectionRef.current) return;

        ScrollTrigger.create({
          trigger: scrollSectionRef.current,
          start: 'top top',
          end: 'bottom bottom',
          onUpdate: (self) => {
            const p = self.progress;
            const nextStep = p < 0.33 ? 1 : p < 0.66 ? 2 : 3;
            setActiveStep((prev) => (prev === nextStep ? prev : nextStep));
          },
        });
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={containerRef} className="w-full bg-[#F5F2EB] text-[#171614] overflow-x-clip">
      {/* 1. Hero Stage (100dvh, 12-Col Editorial Composition) */}
      <section className="min-h-[100dvh] pt-[72px] pb-8 flex flex-col justify-between max-w-[1380px] mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center flex-1 my-auto">
          {/* Left 5 Columns */}
          <div className="lg:col-span-5 space-y-5 pt-4 lg:pt-0">
            <h1 className="font-serif text-[clamp(2.4rem,4.2vw,3.9rem)] leading-[1.06] tracking-[-0.025em] text-[#171614] font-normal max-w-[14ch]">
              Predictable 180°C cooking, powered solely by daylight.
            </h1>

            <p className="font-sans text-base text-[#5B574F] max-w-md leading-relaxed">
              Real-time meteorology and sensible steel heat storage turned into smoke-free cooking windows.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <ButtonLink
                to="/observatory"
                variant="primary"
                size="md"
                onClick={() => soundEngine.playClick()}
              >
                Open Observatory
              </ButtonLink>
              <ButtonLink
                to="/thermal"
                variant="secondary"
                size="md"
                onClick={() => soundEngine.playClick()}
              >
                Explore Thermal Lab
              </ButtonLink>
            </div>
          </div>

          {/* Right 7 Columns (Frameless Studio 3D Stage) */}
          <div className="lg:col-span-7 h-[340px] sm:h-[420px] lg:h-[480px] w-full">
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
        <div className="border-t border-[#D8D2C5] pt-5 grid grid-cols-3 max-w-3xl">
          <div className="pr-6">
            <div className="text-xs font-sans text-[#5B574F]">Peak stagnation</div>
            <div className="font-serif text-2xl sm:text-3xl text-[#171614] mt-1 tabular-nums">180.0°C</div>
            <div className="text-xs font-sans text-[#5B574F]/85 mt-0.5">vs 150°C baseline</div>
          </div>
          <div className="px-6 border-l border-[#D8D2C5]">
            <div className="text-xs font-sans text-[#5B574F]">Thermal efficiency</div>
            <div className="font-serif text-2xl sm:text-3xl text-terracotta mt-1 tabular-nums">38.0% η</div>
            <div className="text-xs font-sans text-[#5B574F]/85 mt-0.5">+52% relative gain</div>
          </div>
          <div className="pl-6 border-l border-[#D8D2C5]">
            <div className="text-xs font-sans text-[#5B574F]">Thermal retention</div>
            <div className="font-serif text-2xl sm:text-3xl text-emerald mt-1 tabular-nums">3.2 hours</div>
            <div className="text-xs font-sans text-[#5B574F]/85 mt-0.5">Sustained above 100°C</div>
          </div>
        </div>
      </section>

      {/* 2. Scroll-Choreographed 3-Part Engineering Dissection */}
      <section
        ref={scrollSectionRef}
        className="relative bg-[#EAE5DA] border-y border-[#D8D2C5] md:h-[260vh] select-none"
      >
        <div className="py-20 md:sticky md:top-0 md:h-screen md:pt-[80px] md:pb-12 flex items-center">
          <div className="max-w-[1380px] mx-auto px-4 sm:px-8 w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Explanatory Margin */}
          <div className="lg:col-span-5 space-y-6">
            <div className="flex items-center gap-3">
              <span className="font-sans text-xs font-medium text-terracotta tabular-nums">
                Step {activeStep} of 3
              </span>
              <span className="w-10 h-[1px] bg-[#D8D2C5]" />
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
                <Button
                  key={step}
                  variant="step"
                  selected={activeStep === step}
                  aria-pressed={activeStep === step}
                  onClick={() => setActiveStep(step)}
                >
                  Step 0{step}
                </Button>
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
        </div>
      </section>
    </div>
  );
}
