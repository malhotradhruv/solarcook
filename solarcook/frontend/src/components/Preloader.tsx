import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface PreloaderProps {
  onComplete?: () => void;
  minDurationMs?: number;
}

export function Preloader({ onComplete, minDurationMs = 300 }: PreloaderProps) {
  const [progress, setProgress] = useState(0);
  const [isDone, setIsDone] = useState(false);

  useEffect(() => {
    let completed = false;
    const finish = () => {
      if (completed) return;
      completed = true;
      setIsDone(true);
      if (onComplete) onComplete();
    };

    // Hard fail-safe timeout: unconditionally dismiss preloader after max 700ms
    const hardTimeout = setTimeout(finish, 700);

    const startTime = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const pct = Math.min(100, Math.round((elapsed / minDurationMs) * 100));
      setProgress(pct);

      if (pct >= 100) {
        clearInterval(interval);
        setTimeout(finish, 40);
      }
    }, 20);

    return () => {
      clearInterval(interval);
      clearTimeout(hardTimeout);
    };
  }, [minDurationMs, onComplete]);

  return (
    <AnimatePresence mode="wait">
      {!isDone && (
        <motion.div
          key="preloader-curtain"
          data-testid="preloader"
          initial={{ opacity: 1 }}
          exit={{
            clipPath: 'inset(0 0 100% 0)',
            opacity: 0,
            transition: { duration: 0.2, ease: [0.76, 0, 0.24, 1] },
          }}
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#F5F2EB] text-[#171614] select-none ${
            progress >= 100 ? 'pointer-events-none' : ''
          }`}
        >
          <div className="w-full max-w-md px-8 flex flex-col items-center space-y-6">
            {/* Wordmark */}
            <div className="font-serif text-3xl tracking-tight">SolarCook</div>

            {/* Expanding Hairline */}
            <div className="w-full h-[1px] bg-[#D8D2C5] relative overflow-hidden">
              <motion.div
                className="absolute top-0 left-0 bottom-0 bg-[#C84B1F]"
                style={{ width: `${progress}%` }}
                transition={{ ease: 'easeOut', duration: 0.05 }}
              />
            </div>

            {/* Quiet scientific mono telemetry readout */}
            <div className="flex justify-between w-full text-[11px] font-mono text-[#5B574F]">
              <span>0.72 m² · 180°C · 38% η</span>
              <span>{progress}%</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
