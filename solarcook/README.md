# SolarCook

**Weather-aware solar cooking planner and thermal twin**, built on the empirical findings of **Silva et al. (2025)** (*"Thermal Performance Optimization and Field Validation of an Advanced Solar Box Cooker with Sensible Heat Storage"*).

SolarCook combines live Open-Meteo meteorological forecasts, Cooper solar declination tilt geometry, a lumped-capacitance transient thermal solver, an automated sliding-window meal scheduler, an interactive efficiency sandbox, a 3D WebGL solar oven model, and a persistent SQLite biomass and carbon savings ledger.

---

## Features

- **Overview (`/`)**: Editorial landing view with an interactive 3D solar box cooker and a 3-step scroll-linked engineering breakdown (latitude-adjusted glazing, 5 kg carbon steel thermal mass, 5 cm rock wool insulation).
- **Observatory (`/observatory`)**: Live weather feasibility gate (`Go` / `Caution` / `No-go`), optimal cooking window scheduling, midday cloud-drop simulation, interactive glazing tilt slider (`10°–60°` with Cooper-optimal `Auto` reset), hourly irradiance strip controlling sun position, expandable 7-day forecast, and 3-city latitude comparison matrix (Bengaluru, New Delhi, Viseu).
- **Thermal Lab (`/thermal`)**: High-DPI dual-oven transient temperature curve comparing the optimized prototype against a conventional baseline, Silva et al. (2025) benchmark mode, and a live slide-over First-Law efficiency sandbox drawer.
- **Impact Ledger (`/impact`)**: SQLite-backed meal log (`meals.db`), cumulative firewood / CO₂ / PM₂.₅ displacement metrics, community scaling projection (`1–1,000` households), and downloadable PDF engineering dossiers and CSV ledgers.
- **Viva Presenter Mode (`Alt + V`)**: Guided 5-step presentation bar synced to each route for demos and reviews.

---

## Scientific Parameters (Silva et al., 2025)

All constants live in `solarcook/backend/constants.py` as the single source of truth:

| Parameter | Value | Notes |
| --- | --- | --- |
| Collector geometry | `1.20 m × 0.60 m × 0.45 m` | Aperture area `A₀ = 0.72 m²`, chamber volume `V₀ = 0.324 m³` |
| Insulation | `5.0 cm` rock wool (`k = 0.04 W/m·K`) | Reduces conductive loss by 30% vs conventional baseline |
| Sensible heat mass | `5.0 kg` carbon steel (`Cₚ = 490 J/kg·K`) | Dampens cloud-induced swings by 40%; `3.2 h` above `100°C` |
| Glazing & absorber | Double-glazed (`τ = 0.82`), matte black (`α = 0.96`) | Optical efficiency product `τα = 0.787` |
| Stagnation & efficiency | `180°C` peak, `38% η` | vs `150°C` and `25% η` conventional baseline |
| Biomass displacement | `LHV = 16.0 MJ/kg`, `15%` stove efficiency | `1.65 kg CO₂/kg wood`, `8.5 g PM₂.₅/kg wood` |

---

## Tech Stack

- **Backend**: Python 3.11+, FastAPI, Pydantic v2, NumPy, HTTPX, ReportLab, SQLite (WAL mode), Pytest
- **Frontend**: React 18, Vite 5, Tailwind CSS 3, Three.js / React Three Fiber, Framer Motion, GSAP, Lenis, Axios, Recharts, Lucide Icons
- **Typography**: Newsreader (display), IBM Plex Sans (UI & body), IBM Plex Mono (telemetry & figures)

---

## Project Structure

```text
solarcook/
├── render.yaml                         # Render deployment blueprint
├── docs/                               # Design audit & demo/viva scripts
├── scripts/                            # Verification & helper scripts
└── solarcook/
    ├── backend/
    │   ├── main.py                     # FastAPI entrypoint & CORS config
    │   ├── constants.py                # Validated physical constants & presets
    │   ├── database.py                 # SQLite WAL manager & seeding
    │   ├── requirements.txt            # Python dependencies
    │   ├── Dockerfile                  # Production container
    │   ├── api/
    │   │   ├── weather.py              # Preset cities & hourly feasibility
    │   │   ├── thermal.py              # Transient simulation, sandbox & benchmarks
    │   │   ├── planner.py              # 7-day forecast & 3-city comparison
    │   │   ├── impact.py               # Meal CRUD & community projections
    │   │   └── export.py               # Vector PDF dossier & CSV export
    │   ├── schemas/                    # Pydantic v2 request/response models
    │   ├── services/                   # Weather, thermal, planner, impact & report logic
    │   └── tests/                      # 59 Pytest unit & integration tests
    └── frontend/
        ├── index.html                  # App shell & Google Fonts
        ├── vite.config.js              # Dev server & /api proxy (localhost:8000)
        ├── tailwind.config.js          # Palette & typography tokens
        ├── vercel.json                 # SPA routing & security headers
        ├── .env.example                # Environment variable template
        └── src/
            ├── App.jsx                 # Routing, Lenis scroll & global state
            ├── index.css               # Design tokens & base styles
            ├── api/client.js           # Axios API client
            ├── hooks/                  # useSolarCookData, useLenis
            ├── types/solarcook.ts      # TypeScript interfaces mirroring backend schemas
            ├── utils/                  # Solar geometry, audio telemetry, offline cache
            ├── shaders/                # GLSL shaders for thermal steel & atmosphere
            ├── components/
            │   ├── Button.tsx          # Architectural button & link primitives
            │   ├── button.css          # 8-state light/dark button styles
            │   ├── Button.preview.tsx  # Standalone 8-state button preview
            │   ├── TopBar.tsx          # Navigation bar with back control
            │   ├── ContextSheet.tsx    # Location, custom coordinates & dish dialog
            │   ├── SandboxDrawer.tsx   # Live First-Law parameter drawer
            │   ├── StudioOvenCanvas.tsx# Interactive 3D solar box cooker
            │   ├── ThermalCurveCanvas.tsx # High-DPI dual-oven canvas plotter
            │   ├── VivaPresenterBar.tsx# Alt+V guided presenter strip
            │   └── Preloader.tsx       # Initial boot transition
            └── views/
                ├── OverviewView.tsx    # Landing hero & 3-step dissection
                ├── ObservatoryView.tsx # Live weather, tilt & meal scheduler
                ├── ThermalLabView.tsx  # Transient curve & benchmark strip
                └── ImpactView.tsx      # Environmental ledger & scaling studio
```

---

## Local Development

### Prerequisites
- Python 3.11+
- Node.js 18+

### 1. Start the Backend
```bash
cd solarcook/backend
pip install -r requirements.txt
python3 -m uvicorn main:app --reload --port 8000
```
- Health check: `http://127.0.0.1:8000/api/health`
- Interactive API docs: `http://127.0.0.1:8000/docs`

### 2. Configure & Start the Frontend
For local development, keep `VITE_API_BASE_URL` empty in `solarcook/frontend/.env` so Vite proxies `/api` requests to `http://localhost:8000` (configured in `solarcook/frontend/vite.config.js`).

```bash
cd solarcook/frontend
cp .env.example .env   # leave VITE_API_BASE_URL= empty for local dev
npm install
npm run dev
```
- Dashboard: `http://localhost:5173`

> Note: Stop dev servers with `Ctrl+C` rather than `Ctrl+Z` so ports `8000` and `5173` are released cleanly.

---

## REST API Reference

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service health check |
| `GET` | `/api/constants` | Experimental constants, city and dish presets |
| `GET` | `/api/weather/cities` | Pre-calibrated reference cities |
| `GET` | `/api/weather/feasibility` | Hourly feasibility, Cooper tilt, and cloud-drop perturbation (`city` or `lat`/`lon`, `target_date`, `simulate_cloud_drop`) |
| `GET` | `/api/thermal/simulate` | Dual-oven transient simulation and meal window recommendation (`target_date`, `dish_id`, `food_mass_kg`, `insulation_thickness_cm`, `steel_mass_kg`, `simulate_cloud_drop`) |
| `POST` | `/api/thermal/sandbox` | Stateless live thermodynamic calculator |
| `GET` | `/api/thermal/benchmark-comparison` | Prototype vs conventional benchmark matrix |
| `GET` | `/api/planner/weekly` | 7-day solar cooking outlook (`city` or `lat`/`lon`) |
| `GET` | `/api/planner/compare-cities` | Side-by-side comparison for Bengaluru, New Delhi, and Viseu |
| `POST` | `/api/meals/log` | Record a solar cooking session in SQLite |
| `GET` | `/api/meals` | Paginated meal history |
| `DELETE` | `/api/meals/{meal_id}` | Delete a logged meal record |
| `GET` | `/api/impact/summary` | Cumulative savings and community scaling (`households`) |
| `GET` | `/api/export/viva-report.pdf` | Download vector PDF engineering dossier |
| `GET` | `/api/export/ledger.csv` | Download SQLite meal ledger as CSV |

---

## Verification

Run the automated backend test suite and frontend production build:

```bash
# Backend (59 tests)
cd solarcook/backend
python3 -m pytest -q

# Frontend production build
cd ../frontend
npm run build
```

Or run the repository verification script from the project root:

```bash
# Linux / macOS
./scripts/verify_all.sh

# Windows PowerShell
.\scripts\verify_all.ps1
```

---

## Deployment

- **Backend (Render / Railway)**: Uses `solarcook/backend/Dockerfile` and `render.yaml` with a persistent disk mounted at `/var/data` (`SQLITE_DB_PATH=/var/data/meals.db`). Health check endpoint: `/api/health`.
- **Frontend (Vercel)**: Uses `solarcook/frontend/vercel.json` for SPA rewrites and security headers. Set `VITE_API_BASE_URL` to your deployed FastAPI origin.
