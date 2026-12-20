# SolarCook: Weather-Aware Solar Cooking & Biomass Impact Planner

**SolarCook** is a full-stack scientific decision-support system and thermodynamic twin built upon the empirical and mathematical modeling findings of **Silva et al. (2025)** (*"Thermal Performance Optimization and Field Validation of an Advanced Solar Box Cooker with Sensible Heat Storage"*).

The platform combines real-time meteorological forecasting (Open-Meteo API), Cooper's solar declination tilt optimization, a lumped-capacitance transient thermal solver with 5-minute sub-stepping, an automated sliding-window meal scheduler with cloud-interruption resilience diagnostics, an interactive First-Law efficiency and heat-loss sandbox, a WebGL 3D interactive chamber twin, and a persistent SQLite biomass displacement and carbon ledger.

---

## 🔬 Scientific Foundation (Silva et al., 2025)

Every mathematical equation, geometric dimension, and thermodynamic parameter directly encodes empirical benchmarks validated in Viseu, Portugal ($40.66^\circ\text{ N}$):
- **Geometry & Aperture:** $1.20\text{ m} \times 0.60\text{ m} \times 0.45\text{ m}$ collector box with aperture area $A_0 = 0.72\text{ m}^2$ and chamber volume $V_0 = 0.324\text{ m}^3$.
- **Thermal Insulation:** $5.0\text{ cm}$ rock wool ($k = 0.04\text{ W/m}\cdot\text{K}$) achieving a $30\%$ reduction in conductive heat loss ($U_{\text{cond}} = 1.26\text{ W/m}^2\cdot\text{K}$ optimized vs $1.80\text{ W/m}^2\cdot\text{K}$ uninsulated conventional baseline).
- **Sensible Heat Storage Battery:** $5.0\text{ kg}$ carbon steel absorber plate ($C_p = 490\text{ J/kg}\cdot\text{K}$) delivering $40\%$ damping of transient temperature oscillations under intermittent clouds and extending thermal retention above $100^\circ\text{C}$ pasteurization threshold to $3.2\text{ hours}$ (vs $1.5\text{ hours}$ in conventional uninsulated cookers).
- **Optical Enclosure:** Double-glazed tempered glass ($\tau = 0.82$) with matte-black selective absorber coating ($\alpha = 0.96$) yielding optical efficiency product $\tau\alpha = 0.787$.
- **Empirical Benchmarks:** $180^\circ\text{C}$ peak stagnation temperature and $38\%$ First-Law thermal efficiency $\eta$ (vs $150^\circ\text{C}$ and $25\%$ conventional baseline).
- **Biomass Displacement:** Useful solar thermal heat $Q_{\text{useful}}$ displaces firewood combustion at $\text{LHV} = 16.0\text{ MJ/kg}$ with $15\%$ cookstove thermal efficiency ($m_{\text{firewood}} = Q_{\text{useful}} / 2.4\text{ MJ}$). Displaced firewood spares $1.833\text{ kg CO}_2/\text{kg wood}$ and $6.1\text{ g PM}_{2.5}/\text{kg wood}$.

---

## 🏗️ Repository Architecture

```text
solarcook/
├── .gitignore
├── README.md
├── render.yaml                     # Render.com cloud deployment blueprint with 1GB disk
├── backend/
│   ├── Dockerfile                  # Multi-stage Python 3.11-slim production container
│   ├── requirements.txt            # Pinned dependencies (FastAPI, Pydantic v2, NumPy, HTTPX, Pytest)
│   ├── database.py                 # SQLite WAL connection manager & auto-seeding
│   ├── constants.py                # Single source of truth for physical & experimental constants
│   ├── main.py                     # FastAPI application lifespan & router registry
│   ├── meals.db                    # Persistent SQLite ledger
│   ├── api/
│   │   ├── weather.py              # GET /api/weather/cities, GET /api/weather/feasibility
│   │   ├── thermal.py              # GET /api/thermal/simulate, POST /api/thermal/sandbox, GET /api/thermal/benchmark-comparison
│   │   └── impact.py               # POST /api/meals/log, GET /api/meals, DELETE /api/meals/{id}, GET /api/impact/summary
│   ├── schemas/
│   │   ├── weather.py              # Pydantic v2 weather & tilt models
│   │   ├── thermal.py              # Pydantic v2 transient & sandbox models
│   │   └── impact.py               # Pydantic v2 biomass, carbon & community models
│   ├── services/
│   │   ├── weather_service.py      # Open-Meteo async client, TTL cache, Cooper tilt & hourly classifier
│   │   ├── thermal_engine.py       # Lumped-capacitance solver, sliding-window scheduler, sandbox engine
│   │   └── impact_service.py       # Biomass physics, SQLite CRUD & community projection math
│   └── tests/
│       ├── test_constants.py       # 11 tests
│       ├── test_weather_service.py # 13 tests
│       ├── test_thermal_engine.py  # 9 tests
│       ├── test_impact_service.py  # 8 tests
│       └── test_viva_calibration.py# 7 integration & E2E calibration tests (Total: 48 passed)
├── frontend/
│   ├── package.json                # React 18, Vite 5, Tailwind CSS 3, Three.js, R3F, Recharts, Lucide
│   ├── index.html                  # HTML root loading Space Grotesk, Plus Jakarta Sans, JetBrains Mono
│   ├── vite.config.js              # Vite server & backend API proxy configuration
│   ├── tailwind.config.js          # Solar-thermal theme (obsidian, solar gold, precision emerald)
│   ├── vercel.json                 # Production SPA routing rewrite & security headers
│   ├── .env.example                # VITE_API_BASE_URL production environment variable template
│   └── src/
│       ├── App.jsx                 # Master application shell with scrollytelling & navigation rail
│       ├── api/client.js           # Typed Axios client for all backend endpoints
│       ├── shaders/
│       │   └── thermalPlateShader.js # Custom GLSL blackbody & convective shimmer ShaderMaterial
│       ├── hooks/useSolarCookData.js # Central reactive hook managing weather, thermal, sandbox & SQLite state
│       └── components/
│           ├── LandingExperience.jsx   # 220vh Framer Motion scrollytelling editorial hero
│           ├── ObservatoryLoader.jsx   # Concentric solar-altitude reticle SVG calibration loader
│           ├── TelemetryToast.jsx      # Glassmorphic bottom-right real-time telemetry toast stack
│           ├── HeroHeader.jsx          # Header, Silva et al. badge, Viva Brief modal trigger
│           ├── ControlDock.jsx         # City presets, custom coordinates, food recipes, cloud drop toggle
│           ├── SolarOven3DTwin.jsx     # Exploded CAD 3D twin (0-100%), GLSL thermal plate & solar raytracer
│           ├── WeatherTiltCard.jsx     # 9-hour feasibility strip, SVG tilt protractor dial
│           ├── MealWindowCard.jsx      # Sliding-window scheduler & cloud drop survival diagnostic
│           ├── DualOvenChart.jsx       # Recharts transient curves & Silva et al. benchmark comparison table
│           ├── EfficiencySandbox.jsx   # Live parameter sliders, First-Law formula & heat balance waterfall
│           ├── ImpactLedgerPanel.jsx   # Cumulative ledger, community scaling (1-1000 households), SQLite history
│           └── VivaBriefDrawer.jsx     # Slide-over scientific defense drawer with equations & citations
├── scripts/
│   ├── verify_all.sh               # One-command Linux/macOS verification script
│   └── verify_all.ps1              # One-command Windows PowerShell verification script
└── docs/
    └── VIVA_DEFENSE_AND_DEMO_SCRIPT.md # 5-Slide walkthrough, Review-0 matrix, 3-min demo & 10 Q&A defenses
```

---

## 📡 REST API Specification

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Health status and operational verification |
| `GET` | `/api/constants` | Experimental constants and food preset profiles |
| `GET` | `/api/weather/cities` | Preset cities with coordinates and default tilts |
| `GET` | `/api/weather/feasibility` | Hourly weather ingestion, Cooper tilt, GO/CAUTION/NO-GO |
| `GET` | `/api/thermal/simulate` | Diurnal transient solver, sliding-window scheduler, cloud diagnosis |
| `POST` | `/api/thermal/sandbox` | Stateless live thermodynamic slider calculator |
| `GET` | `/api/thermal/benchmark-comparison` | Silva et al. (2025) prototype vs conventional baseline table |
| `POST` | `/api/meals/log` | Record completed cooking session to SQLite ledger |
| `GET` | `/api/meals` | Paginated logged meals history |
| `DELETE` | `/api/meals/{meal_id}` | Delete meal record from SQLite database |
| `GET` | `/api/impact/summary?households=100` | Cumulative ledger, community scaling, and projection curve |

---

## 🚀 Execution & Verification

### 1. One-Command Complete Verification
```bash
# Windows PowerShell
.\scripts\verify_all.ps1

# Linux / macOS
chmod +x scripts/verify_all.sh
./scripts/verify_all.sh
```
*Runs all 48 Pytest unit and integration tests and compiles the production Vite frontend bundle with 0 errors.*

### 2. Local Development

```bash
# Terminal 1: Backend
cd solarcook/backend
python -m uvicorn main:app --reload --port 8000

# Terminal 2: Frontend
cd solarcook/frontend
npm run dev
```
- Interactive Dashboard: `http://localhost:5173`
- FastAPI Interactive Swagger Docs: `http://localhost:8000/docs`

### 3. Production Cloud Deployment
- **Backend on Render / Railway:**
  - Uses `backend/Dockerfile` and `render.yaml`.
  - Mounts a 1 GB persistent disk at `/var/data` with `SQLITE_DB_PATH=/var/data/meals.db`.
  - Configured health check: `/api/health`.
- **Frontend on Vercel:**
  - Uses `frontend/vercel.json` for SPA routing.
  - Set `VITE_API_BASE_URL=https://solarcook-api.onrender.com` in Vercel project environment variables.
