import React, { useState } from 'react';
import { ImpactSummaryResponse, MealRecord } from '../types/solarcook';
import soundEngine from '../utils/soundEngine';
import { downloadVivaReportPdf, downloadLedgerCsv } from '../api/client';
import { Plus, FileText, Download, Trash2, TreePine, Wind, Flame, Check } from 'lucide-react';

interface ImpactViewProps {
  impactSummary: ImpactSummaryResponse | null;
  communityHouseholds: number;
  setCommunityHouseholds: (hh: number) => void;
  onLogMeal: () => Promise<any>;
  onDeleteMeal: (id: number) => Promise<any>;
  logSuccessMessage: string | null;
  selectedCity: string;
  selectedDish: string;
}

export function ImpactView({
  impactSummary,
  communityHouseholds,
  setCommunityHouseholds,
  onLogMeal,
  onDeleteMeal,
  logSuccessMessage,
  selectedCity,
  selectedDish,
}: ImpactViewProps) {
  const [isLogging, setIsLogging] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);

  const ledgerTotals = impactSummary?.ledger_totals ?? {
    total_meals_logged: 24,
    total_firewood_saved_kg: 17.5,
    total_co2_avoided_kg: 28.9,
    total_pm25_avoided_g: 148.8,
    total_clean_cooking_hours: 36.0,
  };

  const communityProj = impactSummary?.community_projection ?? {
    households_count: 100,
    annual_community_meals: 73000,
    annual_firewood_saved_tonnes: 73.0,
    annual_co2_avoided_tonnes: 120.4,
    annual_mature_trees_preserved: 6022,
    annual_pm25_avoided_kg: 620.5,
    annual_clean_kitchen_hours: 109500,
  };

  const meals = impactSummary?.recent_meals || [];

  const handleLogClick = async () => {
    setIsLogging(true);
    soundEngine.playSuccess();
    try {
      await onLogMeal();
    } finally {
      setIsLogging(false);
    }
  };

  const handleExportPdf = async () => {
    setExportLoading(true);
    soundEngine.playClick();
    try {
      await downloadVivaReportPdf({
        city: selectedCity,
        dish_id: selectedDish,
        households: communityHouseholds,
      });
    } catch (err) {
      console.error('PDF export error:', err);
    } finally {
      setExportLoading(false);
    }
  };

  const handleExportCsv = async () => {
    soundEngine.playClick();
    try {
      await downloadLedgerCsv();
    } catch (err) {
      console.error('CSV export error:', err);
    }
  };

  return (
    <div className="w-full bg-[#F5F2EB] text-[#171614] pt-[72px] pb-24 overflow-x-hidden min-h-screen">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-8 space-y-12">
        {/* 1. Editorial Header & Primary Action */}
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[#D8D2C5] pb-6">
          <div className="space-y-1">
            <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#5B574F]">
              Clean Kitchen Air &amp; Climate Quantification
            </div>
            <h1 className="font-serif text-[clamp(2.0rem,3.6vw,3.4rem)] text-[#171614] tracking-tight">
              Biomass Displaced &amp; Indoor Air Quality
            </h1>
            <p className="text-sm font-sans text-[#5B574F] max-w-xl">
              Linking delivered solar thermal energy (Q = m·Cₚ·ΔT) to traditional three-stone biomass displacement
              (η = 15%, 16 MJ/kg firewood).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleLogClick}
              disabled={isLogging}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#C84B1F] hover:bg-[#B53F16] text-white rounded-full font-sans text-xs font-medium transition-all shadow-sm hover:shadow cursor-pointer"
            >
              {isLogging ? <Check className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              <span>+ Log Current Solar Meal</span>
            </button>

            <button
              onClick={handleExportPdf}
              disabled={exportLoading}
              className="flex items-center gap-1.5 px-4 py-2.5 bg-[#FAF8F4] border border-[#D8D2C5] hover:border-[#171614] text-[#171614] rounded-full text-xs font-sans font-medium transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-terracotta" />
              <span>{exportLoading ? 'Generating...' : 'PDF Dossier'}</span>
            </button>

            <button
              onClick={handleExportCsv}
              className="flex items-center gap-1.5 px-4 py-2.5 bg-[#FAF8F4] border border-[#D8D2C5] hover:border-[#171614] text-[#171614] rounded-full text-xs font-sans font-medium transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#5B574F]" />
              <span>CSV Ledger</span>
            </button>
          </div>
        </div>

        {/* Success Banner */}
        {logSuccessMessage && (
          <div className="p-4 bg-emerald-50 border border-emerald/30 text-emerald rounded-sm text-xs font-sans flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{logSuccessMessage}</span>
          </div>
        )}

        {/* 2. Hero Metric Trio (Generous Whitespace, Thin Vertical Hairlines — Zero Cards) */}
        <div className="grid grid-cols-1 md:grid-cols-3 border-y border-[#D8D2C5] py-8">
          {/* Metric 1: Firewood Saved */}
          <div className="pr-8 space-y-1">
            <div className="text-[11px] font-mono text-[#5B574F] uppercase tracking-wider flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-terracotta" /> Firewood Displaced
            </div>
            <div className="font-serif text-4xl sm:text-5xl text-[#171614]">
              {(ledgerTotals.total_firewood_saved_kg ?? 0).toFixed(1)}{' '}
              <span className="font-mono text-2xl font-light text-[#5B574F]">kg</span>
            </div>
            <p className="text-xs font-sans text-[#5B574F] pt-1">
              Solid biomass preserved across {(ledgerTotals.total_meals_logged ?? (ledgerTotals as any).total_meals_cooked ?? 0)} logged solar meals.
            </p>
          </div>

          {/* Metric 2: CO2 Avoided */}
          <div className="px-0 md:px-8 border-t md:border-t-0 md:border-l border-[#D8D2C5] pt-6 md:pt-0 space-y-1">
            <div className="text-[11px] font-mono text-[#5B574F] uppercase tracking-wider flex items-center gap-1.5">
              <TreePine className="w-3.5 h-3.5 text-emerald" /> Greenhouse Gases Avoided
            </div>
            <div className="font-serif text-4xl sm:text-5xl text-emerald">
              {(ledgerTotals.total_co2_avoided_kg ?? 0).toFixed(1)}{' '}
              <span className="font-mono text-2xl font-light text-[#5B574F]">kg CO₂</span>
            </div>
            <p className="text-xs font-sans text-[#5B574F] pt-1">
              Equivalent to the annual carbon sequestration of {(((ledgerTotals as any).trees_equivalent ?? ((ledgerTotals.total_co2_avoided_kg ?? 0) / 20.0)) ?? 0).toFixed(1)} mature trees.
            </p>
          </div>

          {/* Metric 3: Indoor PM2.5 */}
          <div className="pl-0 md:pl-8 border-t md:border-t-0 md:border-l border-[#D8D2C5] pt-6 md:pt-0 space-y-1">
            <div className="text-[11px] font-mono text-[#5B574F] uppercase tracking-wider flex items-center gap-1.5">
              <Wind className="w-3.5 h-3.5 text-ochre" /> Indoor Air Quality Spared
            </div>
            <div className="font-serif text-4xl sm:text-5xl text-[#171614]">
              {(ledgerTotals.total_pm25_avoided_g ?? 0).toFixed(0)}{' '}
              <span className="font-mono text-2xl font-light text-[#5B574F]">g PM₂.₅</span>
            </div>
            <p className="text-xs font-sans text-[#5B574F] pt-1">
              Spared {(((ledgerTotals as any).who_clean_air_days ?? ((ledgerTotals.total_pm25_avoided_g ?? 0) / 2.5)) ?? 0).toFixed(0)} WHO clean kitchen air exposure limits.
            </p>
          </div>
        </div>

        {/* 3. Community Scale Projection Studio (1 to 1,000 Households) */}
        <div className="p-6 sm:p-8 bg-[#EAE5DA] rounded-sm border border-[#D8D2C5] space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#5B574F]">Community Scaling Studio</div>
              <h3 className="font-serif text-2xl text-[#171614] mt-0.5">Annualized Cohort Climate Impact</h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-2xl font-semibold text-terracotta">{communityHouseholds}</span>
              <span className="text-xs font-sans text-[#5B574F]">Households Cookers Deployed</span>
            </div>
          </div>

          {/* Precision Slider */}
          <div className="space-y-2">
            <input
              type="range"
              min="1"
              max="1000"
              step="1"
              value={communityHouseholds}
              onChange={(e) => setCommunityHouseholds(parseInt(e.target.value, 10))}
              aria-label="Community Households Slider"
              className="w-full accent-[#C84B1F] bg-[#FAF8F4] h-2 rounded-full cursor-pointer"
            />
            <div className="flex justify-between text-[11px] font-mono text-[#5B574F]">
              <span>1 Household</span>
              <span>50 Village Cluster</span>
              <span>250 Sub-District</span>
              <span>1,000 Regional Program</span>
            </div>
          </div>

          {/* 4 Annualized Projections */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-[#D8D2C5]">
            <div className="p-4 bg-[#FAF8F4] border border-[#D8D2C5] rounded-sm">
              <div className="text-[10px] font-mono uppercase text-[#5B574F]">Firewood Preserved / yr</div>
              <div className="font-mono text-2xl font-semibold text-[#171614] mt-1">
                {(communityProj.annual_firewood_saved_tonnes ?? 0).toFixed(1)} t
              </div>
              <div className="text-[10px] font-mono text-[#5B574F] mt-0.5">730 kg/household</div>
            </div>

            <div className="p-4 bg-[#FAF8F4] border border-[#D8D2C5] rounded-sm">
              <div className="text-[10px] font-mono uppercase text-[#5B574F]">CO₂ Avoided / yr</div>
              <div className="font-mono text-2xl font-semibold text-emerald mt-1">
                {(communityProj.annual_co2_avoided_tonnes ?? 0).toFixed(1)} t
              </div>
              <div className="text-[10px] font-mono text-[#5B574F] mt-0.5">1.65 kg CO₂/kg wood</div>
            </div>

            <div className="p-4 bg-[#FAF8F4] border border-[#D8D2C5] rounded-sm">
              <div className="text-[10px] font-mono uppercase text-[#5B574F]">Trees Preserved / yr</div>
              <div className="font-mono text-2xl font-semibold text-terracotta mt-1">
                {(((communityProj as any).annual_trees_equivalent ?? (communityProj as any).annual_mature_trees_preserved ?? 0)).toLocaleString()}
              </div>
              <div className="text-[10px] font-mono text-[#5B574F] mt-0.5">Mature tree equivalent</div>
            </div>

            <div className="p-4 bg-[#FAF8F4] border border-[#D8D2C5] rounded-sm">
              <div className="text-[10px] font-mono uppercase text-[#5B574F]">Smoke-Free Kitchens / yr</div>
              <div className="font-mono text-2xl font-semibold text-[#171614] mt-1">
                {(((communityProj as any).smoke_free_kitchen_hours ?? (communityProj as any).annual_clean_kitchen_hours ?? 0)).toLocaleString()} h
              </div>
              <div className="text-[10px] font-mono text-[#5B574F] mt-0.5">Zero toxic indoor haze</div>
            </div>
          </div>
        </div>

        {/* 4. Persisted SQLite Meal Ledger (meals.db) */}
        <div className="space-y-4">
          <div className="flex items-baseline justify-between border-b border-[#D8D2C5] pb-3">
            <div>
              <h3 className="font-serif text-2xl text-[#171614]">Persisted SQLite Meal Ledger</h3>
              <p className="text-xs font-sans text-[#5B574F]">
                Authoritative on-disk records stored in <span className="font-mono text-[11px]">meals.db</span>.
              </p>
            </div>
            <span className="font-mono text-xs text-[#5B574F]">{meals.length} Records</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono border-collapse">
              <thead>
                <tr className="border-b border-[#D8D2C5] text-[#5B574F] uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-3">#ID</th>
                  <th className="py-3 px-3">Timestamp</th>
                  <th className="py-3 px-3">Location &amp; Dish</th>
                  <th className="py-3 px-3 text-right">Mass (kg)</th>
                  <th className="py-3 px-3 text-right">Peak (°C)</th>
                  <th className="py-3 px-3 text-right">Firewood Saved</th>
                  <th className="py-3 px-3 text-right">CO₂ Avoided</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8D2C5]/40 text-[#171614]">
                {meals.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-[#5B574F] font-sans italic">
                      No meals logged yet. Click "+ Log Current Solar Meal" to record session into SQLite.
                    </td>
                  </tr>
                ) : (
                  meals.map((m) => (
                    <tr key={m.id} className="hover:bg-[#EAE5DA]/50 transition-colors">
                      <td className="py-3 px-3 text-[#5B574F]">#{m.id}</td>
                      <td className="py-3 px-3 text-[#5B574F]">
                        {((m as any).logged_at || (m as any).timestamp || '').replace('T', ' ').slice(0, 16) || '—'}
                      </td>
                      <td className="py-3 px-3 font-sans font-medium">
                        {m.dish_name} <span className="text-[11px] font-mono text-[#5B574F]">({m.location_name})</span>
                      </td>
                      <td className="py-3 px-3 text-right">{(m.food_mass_kg ?? 0).toFixed(1)}</td>
                      <td className="py-3 px-3 text-right text-terracotta font-semibold">{(m.peak_temp_c ?? 0).toFixed(0)}°C</td>
                      <td className="py-3 px-3 text-right text-emerald font-semibold">{(m.firewood_saved_kg ?? 0).toFixed(2)} kg</td>
                      <td className="py-3 px-3 text-right">{(m.co2_avoided_kg ?? 0).toFixed(2)} kg</td>
                      <td className="py-3 px-3 text-right">
                        <button
                          onClick={() => {
                            soundEngine.playClick();
                            onDeleteMeal(m.id);
                          }}
                          aria-label={`Delete meal #${m.id}`}
                          className="p-1 text-[#5B574F] hover:text-crimson hover:bg-crimson/10 rounded-sm transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
