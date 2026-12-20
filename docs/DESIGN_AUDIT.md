# Forensic Design Audit & Architecture Reset: SolarCook "Solstice Atelier"

**Date:** November 25, 2026  
**Auditor:** Creative Director, Lead Product Designer & Principal Frontend Architect  
**Project:** SolarCook — Weather-Aware Solar Cooking & Biomass Impact Planner (Silva et al., 2025)

---

## 1. Executive Summary & Forensic Audit of Existing UI

The baseline implementation ("Heliotherm // Edition 025") was captured across Desktop (`1440×900`) and Mobile (`390×844`) in `docs/audit-before/`. A forensic review reveals fundamental design flaws that must be systematically eliminated:

### 1.1 Critical Visual & Structural Failures Identified in Baseline
1. **Cluttered Single-Page "Mega-Dashboard" Syndrome:**
   - Over 15 disparate widgets (weather forecast, 3D CAD canvas, solar geometry incidence, meal window, dual-oven temperature curves, 4 slider controls, power balance bars, 7-day outlook grid, 3-city comparative matrix, community biomass monograph, and SQLite ledger) are crammed into a single vertical scroll stream with zero breathing room.
2. **Aggressive Gimmick Overlays & Sci-Fi Aesthetic Clichés:**
   - Floating black HUD badges (`@ STRATUM 01 // DOUBLE GLAZING...`, `5KG STEEL BATTERY...`) overlap directly on top of the 3D model, clipping off the edges of the screen on both desktop and mobile.
   - Redundant floating sliders: both `CAD EXPLODE` and `SOLAR TIME` appear inside floating dark cards, followed immediately below by a third floating `DRAG CELESTIAL SUN` scrubber and a floating `DISSECT CAD TWIN` button.
   - Floating ticker bars (`CHAMBER: 132.4°C | η: 37.6% | STATUS: GO`) pinned at the screen edges, competing with header navigation pills (`OPTICAL`, `CLOUD DROP`, `VIVA [ALT+V]`, sound, and PDF export).
3. **Primitive 3D CAD Geometry & Flat Void Lighting:**
   - The solar oven consists of raw, low-poly primitive Three.js box meshes and raw cylinders with harsh drop shadows in an undefined void. The double-glazing is rendered as simple wireframe outline geometry.
   - No sense of physical scale, architectural materials (brushed aluminum, timber, rock wool insulation, tempered optical glass), or authentic product lighting.
4. **Severe Typographic Collisions & Illegibility:**
   - Giant display typography (`THERMAL`) is positioned directly behind and collided with the 3D viewport and headline text, creating visual noise and unreadable text fragments.
   - Monospaced fonts are overused indiscriminately for labels, titles, and headers rather than being reserved exclusively for scientific telemetry numbers.
5. **Mobile Viewport Degradation:**
   - On `390×844`, labels overflow horizontally off-screen, multiple sliders stack awkwardly, and touch targets are obstructed by floating buttons and HUDs.

---

## 2. Definitive Deletion & Removal List

The following components and visual artifacts are **DELETED OUTRIGHT**:

| Component / Artifact | Path | Reason for Outright Deletion |
| :--- | :--- | :--- |
| **`AperturePreloader.jsx`** | `src/components/AperturePreloader.jsx` | Overloaded sci-fi camera iris animation replaced with calm editorial mineral curtain. |
| **`HeroStudio.jsx`** | `src/components/HeroStudio.jsx` | Bloated single-container hero replaced with 12-col Swiss editorial composition. |
| **`DissectionCorridor.jsx`** | `src/components/DissectionCorridor.jsx` | Convoluted corridor scrolling replaced with clean GSAP-pinned 3-step architectural dissection. |
| **`ObservatoryRail.jsx`** | `src/components/ObservatoryRail.jsx` | Monolithic 21KB dashboard component decomposed into route-based Observatory view. |
| **`ThermodynamicsWorkbench.jsx`** | `src/components/ThermodynamicsWorkbench.jsx` | Cramped workbench replaced with dedicated Kiln Charcoal Thermal Lab (`/thermal`). |
| **`WeeklyOutlookGrid.jsx`** | `src/components/WeeklyOutlookGrid.jsx` | Integrated into clean progressive disclosure tabs under `/observatory`. |
| **`CityComparisonMatrix.jsx`** | `src/components/CityComparisonMatrix.jsx` | Integrated into clean progressive disclosure tabs under `/observatory`. |
| **`BiomassMonograph.jsx`** | `src/components/BiomassMonograph.jsx` | Decomposed into dedicated Impact Ledger (`/impact`). |
| **`PerimeterHUD.jsx`** | `src/components/PerimeterHUD.jsx` | Noisy edge tickers and corner brackets deleted entirely. |
| **`CommandOverlay.jsx`** | `src/components/CommandOverlay.jsx` | Sci-fi command palette replaced with clean location/dish sheet. |
| **`OpticalCursor.jsx`** | `src/components/OpticalCursor.jsx` | Custom pointer that blocked input focus and created lag deleted outright. |
| **`ThermalOscilloscope.jsx`** | `src/components/ThermalOscilloscope.jsx` | Replaced by publication-grade high-DPI HTML5 `<canvas>` (`ThermalCurveCanvas.tsx`). |
| **`HeatFluxCanvas.jsx`** | `src/components/HeatFluxCanvas.jsx` | Unnecessary visual decoration deleted. |
| **`CleanAirCanvas.jsx`** | `src/components/CleanAirCanvas.jsx` | Replaced by clean vector/canvas community scaling curve. |
| **`VernierFader.jsx`** | `src/components/VernierFader.jsx` | Replaced by tactile, accessible custom range controls. |
| **`EfficiencySandbox.jsx`** | `src/components/EfficiencySandbox.jsx` | Re-architected as slide-over Braun-inspired `SandboxDrawer.tsx`. |
| **`ControlDock.jsx`** | `src/components/ControlDock.jsx` | Floating bottom dock deleted; controls placed in persistent header and utility ribbons. |
| **`DualOvenChart.jsx`** | `src/components/DualOvenChart.jsx` | Generic Recharts curve replaced with custom high-DPI canvas renderer. |
| **`WeatherTiltCard.jsx`** | `src/components/WeatherTiltCard.jsx` | Card borders eliminated in favor of Swiss hairline ledger typography. |
| **`MealWindowCard.jsx`** | `src/components/MealWindowCard.jsx` | Merged into Observatory operational readout without card framing. |
| **`HeroHeader.jsx`** | `src/components/HeroHeader.jsx` | Replaced by persistent minimalist `TopBar.tsx`. |
| **`ImpactLedgerPanel.jsx`** | `src/components/ImpactLedgerPanel.jsx` | Merged into dedicated `/impact` view. |
| **`SolarSunPathDome.jsx`** | `src/components/SolarSunPathDome.jsx` | Wireframe dome replaced with clean minimal 3D celestial arc and live sun lighting. |

---

## 3. Preserved Scientific Core & Backend Contracts

The rebuild preserves 100% of the scientific engine and API contracts validated in Silva et al. (2025):

### 3.1 Backend REST API Contracts (12 Endpoints)
1. `GET /api/constants` — Thermodynamic parameters ($A_0 = 0.72\text{ m}^2$, $k = 0.04\text{ W/m}\cdot\text{K}$, $m_{\text{steel}} = 5\text{ kg}$, $\eta = 38\% \text{ vs } 25\%$).
2. `GET /api/weather/cities` — Bengaluru, New Delhi, Viseu.
3. `GET /api/weather/feasibility?city=...&simulate_cloud_drop=...` — Real Open-Meteo weather, hourly GO/CAUTION/NO-GO, Cooper solar declination & optimal tilt angle.
4. `GET /api/thermal/simulate?city=...&dish_id=...&food_mass_kg=...` — Transient numerical simulation with 33 high-resolution time steps.
5. `POST /api/thermal/sandbox` — Stateless thermodynamic sandbox calculating $\eta$, $\Delta T$, and power balance.
6. `GET /api/thermal/benchmark-comparison` — Canonical Table 2 & Figure 7 metrics.
7. `POST /api/meals/log` — SQLite meal ledger logging with firewood/CO2/PM2.5 calculation.
8. `GET /api/meals` — SQLite historical records list.
9. `DELETE /api/meals/{meal_id}` — Deletion from SQLite database.
10. `GET /api/impact/summary?households=...` — Annualized community scaling projections.
11. `GET /api/planner/weekly?city=...` — 7-day forward outlook.
12. `GET /api/planner/compare-cities?dish_id=...` — 3-city comparative matrix.
13. `GET /api/export/viva-report.pdf` — Publication-grade ReportLab vector PDF.
14. `GET /api/export/ledger.csv` — CSV meal ledger.
15. `GET /api/health` — Service health check.

### 3.2 Preserved Frontend Utilities
- `src/api/client.js` — Axios client with strict typing and query parameter serializers.
- `src/utils/solarGeometry.js` — Solar kinematics: declination $\delta$, hour angle $\omega$, altitude $\alpha_s$, azimuth $\gamma_s$, incidence $\theta_i$, and optical cosine efficiency $\cos\theta_i$.
- `src/utils/soundEngine.js` — Zero-dependency Web Audio telemetry synthesizer.
- `src/utils/offlineFieldSync.js` — Offline PWA cache, network event listeners, and IndexedDB sync queue.
- `public/sw.js`, `public/manifest.json`, `public/offline.html` — Progressive Web App offline resilience.

---

## 4. Technology Stack & Architectural Decisions

### 4.1 Build Tooling & Framework
- **React 18.3.1 + Vite 5.4.10:** Upgraded build configuration with `@vitejs/plugin-react`. Retained React 18 / Vite 5 to ensure 100% peer-dependency stability with `@react-three/fiber` (8.17.10) and `@react-three/drei` (9.114.3), eliminating any React 19 / Fiber version mismatches.
- **TypeScript Migration:** Core types defined in `src/types/solarcook.ts` matching FastAPI Pydantic schemas. UI components built with strict prop validation and type safety.
- **Routing:** Installed `react-router-dom` (v6.28) for 4 distinct route destinations:
  - `/` — Overview: Monograph & GSAP Scroll Dissection
  - `/observatory` — Observatory: Weather, Glazing Tilt & Meal Window
  - `/thermal` — Thermal Lab: Publication-Grade Canvas Plotter & η Sandbox
  - `/impact` — Impact Ledger: Community Scaler & SQLite History

### 4.2 3D CAD Pipeline Decision
- **Blender CLI Audit:** Checked `blender --version` on system path; binary is not installed in the current environment.
- **Node.js CAD Builder Script (`scripts/generate_oven_glb.mjs`):**
  - Uses Three.js + `GLTFExporter` in Node.js to programmatically generate an authentic, dimensionally accurate $1.20 \times 0.60 \times 0.45\text{ m}$ Solar Box Cooker (`frontend/public/models/solar_oven.glb`).
  - Contains exact named hierarchy required by the specification:
    - `Glazing_PivotGroup`: Hinged rear-upper aluminum extrusion frame with dual-pane tempered glass meshes (`Glass_Outer`, `Glass_Inner`), EPDM gasket, and tilt stays.
    - `ThermalMass_SteelPlate`: 5 kg chamfered carbon steel base plate with thermocouple probe.
    - `Insulation_RockWool`: 5 cm recessed rock wool insulation core visible via architectural cutaway.
    - `Outer_Housing`: Anodized aluminum frame with corner joinery, carry handles, and leveling feet.
    - `Cooking_Vessel`: Ceramic Dutch oven pot with lid.
  - File size optimized to < 1.5 MB with smooth normals and authentic PBR materials.

### 4.3 Motion & Animation Stack
- **GSAP 3.15 + ScrollTrigger:** Applied exclusively to the Overview (`/`) 260vh scroll-pinned 3D camera and layer dissection. Bound via `gsap.context()` for clean StrictMode mounting and unmounting.
- **Lenis 1.3:** Smooth scrolling applied with route-change position reset (`scrollTo(0, { immediate: true })`).
- **Framer Motion 11:** Route transitions with shared `layoutId` active tab underline, slide-over Sandbox drawer, and number transitions.
- **Rive Decision:** Evaluated `@rive-app/react-canvas`. Because local binary `.riv` creation tools are not bundled, we avoid external broken CDN URLs or heavy unused dependencies. Instead, a bespoke, vector-crisp animated SVG solar-state emblem driven by Motion springs is implemented.
- **Custom HTML5 `<canvas>` Thermal Curve (`ThermalCurveCanvas.tsx`):**
  - Replaces Recharts for the dual-oven temperature curve.
  - Pixel-perfect high-DPI Retina scaling (`devicePixelRatio`), cubic Hermite spline interpolation across 33 time points, vertical hairline scrubber with 60 FPS lerping, and pinned telemetry header.

---

## 5. Architectural Color & Surface System: "Solstice Atelier"

| Role | HEX | Semantic Function |
| :--- | :--- | :--- |
| **Primary Canvas** | `#F5F2EB` | Warm Limestone daylight architectural background. |
| **Secondary Surface** | `#EAE5DA` | Chalk Plaster recessed bands and subtle table headers. |
| **Elevated Paper** | `#FAF8F4` | Matte Alabaster active drawers and popovers. |
| **Dark Studio Canvas** | `#141311` | Kiln Charcoal reserved for Thermal Lab (`/thermal`). |
| **Dark Studio Surface**| `#1D1B18` | Smoked Basalt panels inside Thermal Lab. |
| **Primary Ink (Light)**| `#171614` | Obsidian Ink for high-contrast typography (`>14:1`). |
| **Secondary Ink (Light)**| `#5B574F`| Warm Graphite for secondary metadata (`>6.5:1`). |
| **Primary Ink (Dark)** | `#F2EFE8` | Bone Linen text inside Thermal Lab. |
| **Secondary Ink (Dark)** | `#9C968B`| Ash Taupe axis ticks inside Thermal Lab. |
| **Structural Hairline**| `#D8D2C5` / `#2D2A26` | 1px architectural dividers. |
| **Hero Thermal Accent**| `#C84B1F` | Kiln Terracotta primary CTA & Optimized oven curve. |
| **Safe / Go Semantic** | `#1F6F54` / `#34A87B` | Botanical Emerald for GO status and >100°C safe threshold. |
| **Caution / Solar**   | `#B97A1B` / `#E0A43B` | Solar Ochre for CAUTION status and solar vectors. |
| **No-Go / Warning**   | `#B83227` / `#E05246` | Oxide Crimson for NO-GO and conventional cloud failure. |
| **Baseline Reference**| `#7E7A72` | Cool Slate for conventional box oven comparison. |

**Audit Complete. Proceeding to Phase 2 & 3 execution.**
