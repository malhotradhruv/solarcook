import React, { useState, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { MotionConfig, AnimatePresence, motion } from 'framer-motion';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useSolarCookData } from './hooks/useSolarCookData';

gsap.registerPlugin(ScrollTrigger);
import { TopBar } from './components/TopBar';
import { ContextSheet } from './components/ContextSheet';
import { VivaPresenterBar } from './components/VivaPresenterBar';
import { Preloader } from './components/Preloader';
import { OverviewView } from './views/OverviewView';
import { ObservatoryView } from './views/ObservatoryView';
import { ThermalLabView } from './views/ThermalLabView';
import { ImpactView } from './views/ImpactView';
import soundEngine from './utils/soundEngine';

function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();
  const lenisRef = useRef(null);

  const {
    selectedCity,
    setSelectedCity,
    customCoords,
    setCustomCoords,
    selectedDate,
    setSelectedDate,
    selectedDish,
    setSelectedDish,
    foodMassKg,
    setFoodMassKg,
    simulateCloudDrop,
    setSimulateCloudDrop,
    useReferenceBenchmark,
    setUseReferenceBenchmark,
    insulationThicknessCm,
    setInsulationThicknessCm,
    steelMassKg,
    setSteelMassKg,
    sandboxIrradiance,
    setSandboxIrradiance,
    communityHouseholds,
    setCommunityHouseholds,
    weather,
    simulation,
    benchmarkComparison,
    impactSummary,
    sandboxTelemetry,
    weeklyPlanner,
    loading,
    simLoading,
    weeklyLoading,
    error,
    logSuccessMessage,
    handleLogMeal,
    handleDeleteMeal,
  } = useSolarCookData();

  const [isContextOpen, setIsContextOpen] = useState(false);
  const [isVivaActive, setIsVivaActive] = useState(false);
  const [vivaStep, setVivaStep] = useState(1);

  // Initialize Lenis smooth scroll and connect to GSAP ScrollTrigger
  useEffect(() => {
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    if (isTouch) return;

    const lenis = new Lenis({
      duration: 1.0,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    // Connect Lenis to ScrollTrigger via GSAP ticker (avoids leaked RAF loops)
    lenis.on('scroll', ScrollTrigger.update);

    const updateTicker = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(updateTicker);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(updateTicker);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Reset scroll to top and refresh ScrollTrigger on route navigation
  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo(0, 0);
    }

    // Refresh ScrollTrigger calculations after new view mounts
    const timer = setTimeout(() => {
      ScrollTrigger.refresh();
    }, 120);

    return () => clearTimeout(timer);
  }, [location.pathname]);

  // Global Keyboard shortcuts: Alt+V toggles Viva Mode
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.altKey && (e.key === 'v' || e.key === 'V')) {
        e.preventDefault();
        soundEngine.playClick();
        setIsVivaActive((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const tiltDeg = weather?.tilt_advisory?.recommended_tilt_deg ?? 15.0;
  const peakTemp = simulation?.summary_metrics?.optimized_peak_temp_c ?? 180.0;

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen flex flex-col font-sans">
        {/* Preloader veil on initial mount */}
        <Preloader />

        {/* Persistent 60px Minimalist TopBar */}
        <TopBar
          selectedCity={selectedCity}
          customCoords={customCoords}
          selectedDish={selectedDish}
          onOpenContext={() => setIsContextOpen(true)}
          isVivaActive={isVivaActive}
          onToggleViva={() => setIsVivaActive(!isVivaActive)}
        />

        {/* Route Container with Clean View Transitions */}
        <main className="flex-1 w-full">
          <AnimatePresence mode="wait">
            <Routes location={location} key={location.pathname}>
              <Route
                path="/"
                element={
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <OverviewView tiltDeg={tiltDeg} peakTempC={peakTemp} />
                  </motion.div>
                }
              />
              <Route
                path="/observatory"
                element={
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <ObservatoryView
                      weather={weather}
                      simulation={simulation}
                      weeklyPlanner={weeklyPlanner}
                      selectedCity={selectedCity}
                      setSelectedCity={setSelectedCity}
                      selectedDish={selectedDish}
                      setSelectedDish={setSelectedDish}
                      setFoodMassKg={setFoodMassKg}
                      simulateCloudDrop={simulateCloudDrop}
                      setSimulateCloudDrop={setSimulateCloudDrop}
                      selectedDate={selectedDate}
                      onSelectDate={setSelectedDate}
                      customCoords={customCoords}
                      setCustomCoords={setCustomCoords}
                      simLoading={simLoading}
                    />
                  </motion.div>
                }
              />
              <Route
                path="/thermal"
                element={
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <ThermalLabView
                      simulation={simulation}
                      benchmarkComparison={benchmarkComparison}
                      useReferenceBenchmark={useReferenceBenchmark}
                      setUseReferenceBenchmark={setUseReferenceBenchmark}
                      foodMassKg={foodMassKg}
                      setFoodMassKg={setFoodMassKg}
                      insulationThicknessCm={insulationThicknessCm}
                      setInsulationThicknessCm={setInsulationThicknessCm}
                      steelMassKg={steelMassKg}
                      setSteelMassKg={setSteelMassKg}
                      sandboxIrradiance={sandboxIrradiance}
                      setSandboxIrradiance={setSandboxIrradiance}
                      sandboxTelemetry={sandboxTelemetry}
                    />
                  </motion.div>
                }
              />
              <Route
                path="/impact"
                element={
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <ImpactView
                      impactSummary={impactSummary}
                      communityHouseholds={communityHouseholds}
                      setCommunityHouseholds={setCommunityHouseholds}
                      onLogMeal={handleLogMeal}
                      onDeleteMeal={handleDeleteMeal}
                      logSuccessMessage={logSuccessMessage}
                      selectedCity={selectedCity}
                      selectedDish={selectedDish}
                    />
                  </motion.div>
                }
              />
              {/* Fallback route */}
              <Route path="*" element={<OverviewView tiltDeg={tiltDeg} peakTempC={peakTemp} />} />
            </Routes>
          </AnimatePresence>
        </main>

        {/* Location & Dish Selector Context Dialog */}
        <ContextSheet
          isOpen={isContextOpen}
          onClose={() => setIsContextOpen(false)}
          selectedCity={selectedCity}
          setSelectedCity={setSelectedCity}
          customCoords={customCoords}
          setCustomCoords={setCustomCoords}
          selectedDish={selectedDish}
          setSelectedDish={setSelectedDish}
          foodMassKg={foodMassKg}
          setFoodMassKg={setFoodMassKg}
          simulateCloudDrop={simulateCloudDrop}
          setSimulateCloudDrop={setSimulateCloudDrop}
          useReferenceBenchmark={useReferenceBenchmark}
          setUseReferenceBenchmark={setUseReferenceBenchmark}
        />

        {/* Minimal Unobtrusive Viva Choreography Presenter Bar */}
        <VivaPresenterBar
          isActive={isVivaActive}
          onToggle={() => setIsVivaActive((prev) => !prev)}
          activeStep={vivaStep}
          setActiveStep={setVivaStep}
          onNavigateRoute={(route) => navigate(route)}
        />
      </div>
    </MotionConfig>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
