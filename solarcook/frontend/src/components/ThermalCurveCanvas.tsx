import React, { useRef, useEffect, useState, useCallback } from 'react';
import { SimulationPoint } from '../types/solarcook';

interface ThermalCurveCanvasProps {
  series?: SimulationPoint[];
  windowStart?: string;
  windowEnd?: string;
  height?: number;
  onHoverTime?: (timeStr: string | null) => void;
}

export function ThermalCurveCanvas({
  series = [],
  windowStart = '11:15',
  windowEnd = '12:45',
  height = 440,
  onHoverTime,
}: ThermalCurveCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Active hover telemetry state
  const [activeTelemetry, setActiveTelemetry] = useState<{
    time: string;
    optTemp: number;
    convTemp: number;
    delta: number;
    irradiance: number;
  } | null>(null);

  // Mouse scrubber position lerping
  const hoverXRef = useRef<number | null>(null);
  const targetXRef = useRef<number | null>(null);
  const animFrameRef = useRef<number>(0);

  // Parse window start and end to numeric hours (e.g. "11:15" -> 11.25)
  const parseTimeToHours = (tStr: string): number => {
    if (!tStr) return 12;
    const [h, m] = tStr.split(':').map(Number);
    return (h || 0) + (m || 0) / 60;
  };

  const startHour = 9.0;
  const endHour = 17.0;
  const minTemp = 20.0;
  const maxTemp = 200.0;

  // Catmull-Rom or cubic bezier path generator
  const drawSpline = (
    ctx: CanvasRenderingContext2D,
    points: { x: number; y: number }[],
    closeToBottom = false,
    bottomY = 0
  ) => {
    if (points.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);

    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i === 0 ? 0 : i - 1];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[i + 2 < points.length ? i + 2 : i + 1];

      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;

      ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
    }

    if (closeToBottom) {
      ctx.lineTo(points[points.length - 1].x, bottomY);
      ctx.lineTo(points[0].x, bottomY);
      ctx.closePath();
    }
  };

  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const container = containerRef.current;
    const width = canvas.clientWidth || (container ? container.clientWidth : 800);
    const canvasHeight = canvas.clientHeight || height;

    if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(canvasHeight * dpr)) {
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(canvasHeight * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, canvasHeight);

    // Padding margins
    const padLeft = 52;
    const padRight = 36;
    const padTop = 32;
    const padBottom = 38;
    const plotW = width - padLeft - padRight;
    const plotH = canvasHeight - padTop - padBottom;

    if (plotW <= 10 || plotH <= 10) {
      ctx.restore();
      return;
    }

    // Mapping helpers
    const getX = (hour: number) => padLeft + ((hour - startHour) / (endHour - startHour)) * plotW;
    const getY = (temp: number) => padTop + plotH - ((temp - minTemp) / (maxTemp - minTemp)) * plotH;

    // 1. Shaded >100°C safe cooking region
    const y100 = getY(100.0);
    const yMax = getY(maxTemp);
    const safeZoneGrad = ctx.createLinearGradient(0, yMax, 0, y100);
    safeZoneGrad.addColorStop(0, 'rgba(52, 168, 123, 0.10)');
    safeZoneGrad.addColorStop(1, 'rgba(52, 168, 123, 0.02)');
    ctx.fillStyle = safeZoneGrad;
    ctx.fillRect(padLeft, yMax, plotW, y100 - yMax);

    // 2. Recommended meal window vertical translucent band
    const wStartH = parseTimeToHours(windowStart);
    const wEndH = parseTimeToHours(windowEnd);
    if (wStartH >= startHour && wEndH <= endHour) {
      const wx1 = getX(wStartH);
      const wx2 = getX(wEndH);
      const mealGrad = ctx.createLinearGradient(0, padTop, 0, padTop + plotH);
      mealGrad.addColorStop(0, 'rgba(52, 168, 123, 0.16)');
      mealGrad.addColorStop(1, 'rgba(52, 168, 123, 0.04)');
      ctx.fillStyle = mealGrad;
      ctx.fillRect(wx1, padTop, wx2 - wx1, plotH);

      // Meal window boundary hairlines
      ctx.strokeStyle = 'rgba(52, 168, 123, 0.45)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(wx1, padTop);
      ctx.lineTo(wx1, padTop + plotH);
      ctx.moveTo(wx2, padTop);
      ctx.lineTo(wx2, padTop + plotH);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 3. Gridlines & Axes
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(216, 210, 197, 0.14)'; // hairline rule
    ctx.fillStyle = '#9C968B'; // Ash Taupe
    ctx.font = '10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    // Horizontal temperature ticks: 50, 100, 150, 180
    const yTicks = [50, 100, 150, 180];
    yTicks.forEach((t) => {
      const y = getY(t);
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(padLeft + plotW, y);
      ctx.stroke();
      ctx.fillText(`${t}°C`, padLeft - 8, y);
    });

    // 100°C Safe line annotation
    ctx.strokeStyle = 'rgba(52, 168, 123, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(padLeft, y100);
    ctx.lineTo(padLeft + plotW, y100);
    ctx.stroke();

    ctx.fillStyle = '#34A87B';
    ctx.textAlign = 'right';
    ctx.font = '10px "IBM Plex Sans", sans-serif';
    ctx.fillText('100°C SAFE THRESHOLD', padLeft + plotW, y100 - 8);

    // Vertical time ticks: 09:00 to 17:00
    ctx.strokeStyle = 'rgba(216, 210, 197, 0.10)';
    ctx.fillStyle = '#9C968B';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let h = 9; h <= 17; h += 1) {
      const x = getX(h);
      ctx.beginPath();
      ctx.moveTo(x, padTop);
      ctx.lineTo(x, padTop + plotH);
      ctx.stroke();
      const label = `${String(h).padStart(2, '0')}:00`;
      ctx.fillText(label, x, padTop + plotH + 8);
    }

    // If series is empty, generate fallback default curve from Silva et al. 2025
    const effectiveSeries =
      series && series.length > 0
        ? series
        : [
            { time_str: '09:00', time_hour: 9.0, optimized_temp_c: 28.0, conventional_temp_c: 26.0, delta_temp_c: 2.0, irradiance_wm2: 450, useful_heat_flow_w: 30, glazing_loss_w: 20, conductive_loss_w: 15 },
            { time_str: '11:00', time_hour: 11.0, optimized_temp_c: 122.0, conventional_temp_c: 98.0, delta_temp_c: 24.0, irradiance_wm2: 780, useful_heat_flow_w: 120, glazing_loss_w: 50, conductive_loss_w: 35 },
            { time_str: '12:30', time_hour: 12.5, optimized_temp_c: 178.0, conventional_temp_c: 148.0, delta_temp_c: 30.0, irradiance_wm2: 885, useful_heat_flow_w: 180, glazing_loss_w: 80, conductive_loss_w: 48 },
            { time_str: '14:00', time_hour: 14.0, optimized_temp_c: 172.0, conventional_temp_c: 135.0, delta_temp_c: 37.0, irradiance_wm2: 820, useful_heat_flow_w: 160, glazing_loss_w: 75, conductive_loss_w: 45 },
            { time_str: '15:30', time_hour: 15.5, optimized_temp_c: 138.0, conventional_temp_c: 92.0, delta_temp_c: 46.0, irradiance_wm2: 560, useful_heat_flow_w: 110, glazing_loss_w: 60, conductive_loss_w: 38 },
            { time_str: '17:00', time_hour: 17.0, optimized_temp_c: 98.0, conventional_temp_c: 54.0, delta_temp_c: 44.0, irradiance_wm2: 280, useful_heat_flow_w: 40, glazing_loss_w: 35, conductive_loss_w: 25 },
          ];

    const getPointHour = (pt: any): number => {
      if (typeof pt.time_hour === 'number' && !isNaN(pt.time_hour)) return pt.time_hour;
      if (typeof pt.minute_offset === 'number') return 9.0 + pt.minute_offset / 60.0;
      if (pt.time_label) return parseTimeToHours(pt.time_label);
      if (pt.time_str) return parseTimeToHours(pt.time_str);
      return 9.0;
    };

    // Prepare point coordinates
    const optPoints = effectiveSeries.map((pt) => ({
      x: getX(getPointHour(pt)),
      y: getY(pt.optimized_temp_c),
      data: pt,
    }));

    const convPoints = effectiveSeries.map((pt) => ({
      x: getX(getPointHour(pt)),
      y: getY(pt.conventional_temp_c),
      data: pt,
    }));

    // 4. Subtle warm area fill under Optimized curve
    const bottomPlotY = padTop + plotH;
    const optFillGrad = ctx.createLinearGradient(0, getY(180), 0, bottomPlotY);
    optFillGrad.addColorStop(0, 'rgba(200, 75, 31, 0.28)');
    optFillGrad.addColorStop(0.65, 'rgba(200, 75, 31, 0.08)');
    optFillGrad.addColorStop(1, 'rgba(200, 75, 31, 0.0)');
    ctx.fillStyle = optFillGrad;
    drawSpline(ctx, optPoints, true, bottomPlotY);
    ctx.fill();

    // 5. Conventional Oven Curve (Refined 1.5px dashed Cool Slate)
    ctx.strokeStyle = '#7E7A72';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 4]);
    drawSpline(ctx, convPoints);
    ctx.stroke();
    ctx.setLineDash([]);

    // 6. Optimized Oven Curve (Crisp 2.5px Kiln Terracotta)
    ctx.strokeStyle = '#C84B1F';
    ctx.lineWidth = 2.6;
    drawSpline(ctx, optPoints);
    ctx.stroke();

    // 7. Interactive Scrubber Hairline & Spline Dot Lerp
    if (hoverXRef.current !== null && hoverXRef.current >= padLeft && hoverXRef.current <= padLeft + plotW) {
      const curX = hoverXRef.current;
      const curRatio = (curX - padLeft) / plotW;

      // Find nearest interpolated point
      const idx = Math.min(
        Math.max(0, Math.round(curRatio * (effectiveSeries.length - 1))),
        effectiveSeries.length - 1
      );
      const activePt = effectiveSeries[idx];

      if (activePt) {
        // Vertical hairline
        ctx.strokeStyle = 'rgba(242, 239, 232, 0.55)'; // Bone linen
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(curX, padTop);
        ctx.lineTo(curX, padTop + plotH);
        ctx.stroke();

        // Optimized dot
        const optY = getY(activePt.optimized_temp_c);
        ctx.fillStyle = '#C84B1F';
        ctx.beginPath();
        ctx.arc(curX, optY, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FAF8F4';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Conventional dot
        const convY = getY(activePt.conventional_temp_c);
        ctx.fillStyle = '#7E7A72';
        ctx.beginPath();
        ctx.arc(curX, convY, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FAF8F4';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    ctx.restore();
  }, [series, windowStart, windowEnd, height]);

  // Initial draw and continuous draw on resize
  useEffect(() => {
    renderCanvas();
  }, [renderCanvas, series, windowStart, windowEnd]);

  useEffect(() => {
    const el = containerRef.current || canvasRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      renderCanvas();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [renderCanvas]);

  // Animation frame loop for smooth scrubber lerping (factor 0.25)
  useEffect(() => {
    const loop = () => {
      if (targetXRef.current !== null) {
        if (hoverXRef.current === null) {
          hoverXRef.current = targetXRef.current;
        } else {
          hoverXRef.current += (targetXRef.current - hoverXRef.current) * 0.25;
        }
        renderCanvas();
      } else if (hoverXRef.current !== null) {
        hoverXRef.current = null;
        renderCanvas();
      }
      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [renderCanvas]);

  // Pointer event handlers
  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const padLeft = 52;
    const padRight = 36;
    const plotW = canvas.clientWidth - padLeft - padRight;

    const effectiveSeries = series.length > 0 ? series : [];

    if (x >= padLeft && x <= padLeft + plotW && effectiveSeries.length > 0) {
      targetXRef.current = x;
      const ratio = (x - padLeft) / plotW;
      const idx = Math.min(
        Math.max(0, Math.round(ratio * (effectiveSeries.length - 1))),
        effectiveSeries.length - 1
      );
      const pt = effectiveSeries[idx];
      if (pt) {
        const timeStr = (pt as any).time_label || pt.time_str || '12:00';
        const delta = (pt as any).delta_temp_c ?? ((pt.optimized_temp_c ?? 0) - (pt.conventional_temp_c ?? 0));
        setActiveTelemetry({
          time: timeStr,
          optTemp: pt.optimized_temp_c,
          convTemp: pt.conventional_temp_c,
          delta: delta,
          irradiance: pt.irradiance_wm2,
        });
        if (onHoverTime) onHoverTime(timeStr);
      }
    } else {
      targetXRef.current = null;
      setActiveTelemetry(null);
      if (onHoverTime) onHoverTime(null);
    }
  };

  const handlePointerLeave = () => {
    targetXRef.current = null;
    setActiveTelemetry(null);
    if (onHoverTime) onHoverTime(null);
  };

  return (
    <div ref={containerRef} className="relative w-full flex flex-col">
      {/* Pinned Telemetry Strip at Top (Never a jumpy mouse-blocking tooltip box!) */}
      <div className="flex flex-wrap items-center justify-between border-b border-mineralDark/60 pb-3 mb-2 text-xs font-mono">
        {/* Legend */}
        <div className="flex items-center gap-5 text-ash">
          <div className="flex items-center gap-2">
            <span className="w-3 h-1 bg-[#C84B1F] rounded-full inline-block" />
            <span className="text-linen font-sans font-medium text-[13px]">Optimized (5 kg Steel)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-0.5 border-t border-dashed border-[#7E7A72] inline-block" />
            <span className="text-ash font-sans text-[13px]">Conventional Box</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-emerald-dark/20 border border-emerald-dark/40 inline-block" />
            <span className="text-emerald-dark font-sans text-[12px]">Meal Window [{windowStart}–{windowEnd}]</span>
          </div>
        </div>

        {/* Live Hover Scrub Telemetry */}
        <div className="flex items-center gap-4 text-linen">
          {activeTelemetry ? (
            <>
              <div>
                <span className="text-ash mr-1.5">TIME:</span>
                <span className="text-linen font-semibold">{activeTelemetry.time}</span>
              </div>
              <div>
                <span className="text-ash mr-1.5">OPTIMIZED:</span>
                <span className="text-terracotta font-semibold">{(activeTelemetry.optTemp ?? 0).toFixed(1)}°C</span>
              </div>
              <div>
                <span className="text-ash mr-1.5">CONVENTIONAL:</span>
                <span className="text-slate font-semibold">{(activeTelemetry.convTemp ?? 0).toFixed(1)}°C</span>
              </div>
              <div>
                <span className="text-ash mr-1.5">Δ ADVANTAGE:</span>
                <span className="text-emerald-dark font-semibold">+{(activeTelemetry.delta ?? 0).toFixed(1)}°C</span>
              </div>
              <div>
                <span className="text-ash mr-1.5">IRR:</span>
                <span className="text-ochre-dark font-semibold">{(activeTelemetry.irradiance ?? 0).toFixed(0)} W/m²</span>
              </div>
            </>
          ) : (
            <div className="text-ash/70 italic text-[11px] font-sans">
              Scrub cursor along timeline to inspect transient temperatures
            </div>
          )}
        </div>
      </div>

      {/* High-DPI Canvas */}
      <canvas
        ref={canvasRef}
        style={{ width: '100%', height: `${height}px` }}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="cursor-crosshair select-none block"
      />
    </div>
  );
}
