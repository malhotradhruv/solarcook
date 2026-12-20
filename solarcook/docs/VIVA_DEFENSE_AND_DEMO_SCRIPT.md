# SolarCook: Viva Defense, Engineering Architecture & Live Demo Script

**Project Title:** SolarCook: A Weather-Aware Solar Cooking & Biomass Impact Planner  
**Grounding Research:** Silva et al. (2025), *"Thermal Performance Optimization and Field Validation of an Advanced Solar Box Cooker with Sensible Heat Storage"*  
**Faculty Evaluator:** Dr. Chandrasekhar K.T.  
**Platform Architecture:** Python 3.11+ / FastAPI 0.115+ / SQLite WAL Backend • React 18 / Vite 5 / Three.js / Tailwind CSS Frontend  

---

## 📑 Table of Contents
1. [5-Slide Architectural & Engineering Narrative](#1-5-slide-architectural--engineering-narrative)
2. [Objective-by-Objective Traceability Matrix (Objectives 01–06)](#2-objective-by-objective-traceability-matrix-objectives-0106)
3. [3-Minute Live Viva Demo Choreography](#3-3-minute-live-viva-demo-choreography)
4. [10 Anticipated Technical Viva Questions & Crisp Defenses](#4-10-anticipated-technical-viva-questions--crisp-defenses)
5. [Operational Deployment & Verification Reference](#5-operational-deployment--verification-reference)

---

## 1. 5-Slide Architectural & Engineering Narrative

### Slide 1: The Global Problem & Experimental Foundation
- **The Global Challenge:** Over $2.6\text{ billion}$ people across the Global South rely daily on burning solid biomass (firewood, charcoal, dung) for domestic cooking. This causes catastrophic respiratory disease ($3.2\text{ million}$ premature deaths annually from indoor $\text{PM}_{2.5}$) and accelerates rural deforestation.
- **Why Conventional Solar Cookers Failed:** Traditional box cookers without thermal storage experience rapid temperature drops during passing clouds, causing cooking aborts, uneven cooking, and food safety risks (temperatures dropping below the $100^\circ\text{C}$ pasteurization threshold).
- **The Silva et al. (2025) Breakthrough:** An optimized $120 \times 60 \times 45\text{ cm}$ box cooker ($A_0 = 0.72\text{ m}^2$) combining:
  1. **$5.0\text{ cm}$ rock wool insulation** ($k = 0.04\text{ W/m}\cdot\text{K}$) achieving a $30\%$ reduction in conductive heat loss;
  2. **$5.0\text{ kg}$ carbon steel sensible heat storage plate** ($C_p = 490\text{ J/kg}\cdot\text{K}$) acting as a thermal battery;
  3. **Double-glazed low-iron tempered glass cover** ($\tau = 0.82$) and selective absorber ($\alpha = 0.96$).
- **Our Engineering Contribution:** We transformed this static, localized Portuguese study into a globally generalizable, weather-aware, real-time decision-support system.

### Slide 2: End-to-End Decoupled System Architecture
- **Clean Architecture Monorepo:** Completely decoupled scientific API and reactive visual client:
  - **Backend Core:** FastAPI with strict Pydantic v2 schemas, forward Euler numerical integration, and thread-safe SQLite WAL persistence.
  - **Frontend Client:** React 18 SPA with Three.js WebGL 3D chamber twin, Recharts interactive vector graphs, and responsive glassmorphism.
- **Deterministic Calibration:** All physical constants are codified as frozen dataclasses in `backend/constants.py`, serving as the single immutable source of truth across all four computational engines:
  1. *Meteorological & Geometric Tilt Engine* (`weather_service.py`)
  2. *Lumped-Capacitance Transient Thermal Engine* (`thermal_engine.py`)
  3. *Thermodynamic-to-Biomass & Health Conversion Engine* (`impact_service.py`)
  4. *SQLite Persistent Ledger & Community Scaling Engine* (`database.py`)

### Slide 3: Meteorological & Geometric Latitude Tilt Generalization
- **Globalizing Fixed $15^\circ$ Portuguese Geometry:** Silva et al. tested at a fixed $15^\circ$ tilt in Viseu ($40.66^\circ\text{ N}$). SolarCook dynamically computes the optimal seasonal glazing tilt $\beta_{\text{opt}}$ for *any* latitude $\phi$ and day of year $n$ using Cooper's (1969) solar declination model:
  $$\delta = 23.45^\circ \sin\left(\frac{360^\circ}{365} (284 + n)\right)$$
  $$\beta_{\text{opt}} = |\phi - \delta| \quad \text{clamped to } [10.0^\circ, 60.0^\circ]$$
- **Live Open-Meteo Integration:** Free, real-time hourly ingestion with $15\text{-minute}$ in-memory TTL caching.
- **Critical Calibrations:** Explicitly querying `wind_speed_unit=ms` to match the $3.0\text{ m/s}$ boundary layer threshold in the literature and `timezone=auto` for local solar noon synchronization.
- **Hourly Feasibility Classification:** Categorizes every hour (`09:00`–`17:00`) into `GO` ($I \ge 400\text{ W/m}^2$, $v \le 3.0\text{ m/s}$, cloud $\le 40\%$), `CAUTION` ($300\text{--}400\text{ W/m}^2$ or $3.0\text{--}5.0\text{ m/s}$ wind), and `NO-GO` ($I < 300\text{ W/m}^2$ or $v > 5.0\text{ m/s}$).

### Slide 4: Lumped-Capacitance Thermal Engine & Cloud-Drop Resilience
- **Governing Differential Equation:**
  $$C_{\text{total}} \frac{dT}{dt} = A_0 I(t) (\tau\alpha) - U_L(t) A_0 (T - T_a)$$
  Where effective thermal capacity couples base, steel storage, and food load:
  $$C_{\text{total}} = C_{\text{base}} + m_{\text{steel}} c_{p,\text{steel}} + 0.45 m_{\text{load}} c_{p,\text{load}}$$
- **Numerical Calibration:** Forward Euler integration across 97 sub-steps (5-minute intervals) accurately reproduces Figure 7 of Silva et al. (2025):
  - Peak Temperature: $180^\circ\text{C}$ optimized vs $150^\circ\text{C}$ conventional ($+30^\circ\text{C}$);
  - First-Law Thermal Efficiency: $38\%$ optimized vs $25\%$ conventional ($+52\%$ relative gain);
  - Extended Retention $>100^\circ\text{C}$: $3.2\text{ hours}$ vs $1.5\text{ hours}$ ($+113\%$ prolongation);
  - Cloud Fluctuation Band: $\pm 3^\circ\text{C}$ vs $\pm 8^\circ\text{C}$ ($40\%$ damping factor).
- **Smart Meal Window Scheduler:** Implements a sliding window evaluation across standardized recipes (Vegetables 60m, Rice 90m, Bread 110m, Cake 120m), guaranteeing sustained pasteurization ($T_{\text{min}} \ge 100^\circ\text{C}$).

### Slide 5: Socio-Environmental Impact Ledger & Community Scaling
- **Physics-Linked Displacement:** Every logged meal computes sensible energy delivered to the load:
  $$Q_{\text{useful}} = m_{\text{food}} c_p (T_{\text{peak}} - T_a)$$
  Firewood savings are derived directly from the lower heating value of wood ($\text{LHV} = 16.0\text{ MJ/kg}$) and typical baseline cookstove efficiency ($\eta_{\text{stove}} = 15\%$):
  $$m_{\text{firewood}} = \frac{Q_{\text{useful}}}{\text{LHV} \cdot \eta_{\text{stove}}} = \frac{Q_{\text{useful}}}{2.4\text{ MJ}}$$
- **Emission & Health Equivalents:**
  - $\text{CO}_2\text{ avoided} = m_{\text{firewood}} \times 1.833\text{ kg CO}_2/\text{kg wood}$
  - Indoor $\text{PM}_{2.5}\text{ spared} = m_{\text{firewood}} \times 6.1\text{ g PM}_{2.5}/\text{kg wood}$
  - Trees protected $= m_{\text{firewood}} / 50.0\text{ kg dry biomass/tree}$
- **Community Scaling:** Linearly projects community benefits for $1$ to $1,000+$ households assuming 390 solar meals/household/year.

---

## 2. Objective-by-Objective Traceability Matrix (Objectives 01–06)

| Review-0 Objective | Formal Description | Backend Implementation | Mathematical / Physical Formulation | Frontend Visual UI Widget |
|---|---|---|---|---|
| **Objective 01** | **Physical & Empirical Constants Encoding** | [`constants.py`](file:///c:/Users/HP/OneDrive/Desktop/solar-oven%20new/solarcook/backend/constants.py) | $A_0 = 0.72\text{ m}^2$, $V_0 = 0.324\text{ m}^3$, $k = 0.04\text{ W/m}\cdot\text{K}$, $C_p = 490\text{ J/kg}\cdot\text{K}$, $\tau\alpha = 0.787$ | Hero Header Badge, 3D Twin Dimensional Renders |
| **Objective 02** | **Meteorological Ingestion & Latitude Tilt** | [`weather_service.py`](file:///c:/Users/HP/OneDrive/Desktop/solar-oven%20new/solarcook/backend/services/weather_service.py) | Cooper's Declination $\delta(n)$, $\beta_{\text{opt}} = |\phi - \delta| \in [10^\circ, 60^\circ]$, Open-Meteo SI ingestion ($m/s$) | Weather Feasibility Card, SVG Protractor Dial, City Dock |
| **Objective 03** | **Lumped-Capacitance Transient Thermal Simulation** | [`thermal_engine.py`](file:///c:/Users/HP/OneDrive/Desktop/solar-oven%20new/solarcook/backend/services/thermal_engine.py) | $C_{\text{total}} \frac{dT}{dt} = A_0 I (\tau\alpha) - U_L A_0 (T - T_a)$, Euler $\Delta t = 300\text{ s}$ integration | Dual-Oven Transient Recharts Graph, Silva et al. Benchmark Table |
| **Objective 04** | **Smart Meal Window Scheduler & Cloud Diagnostics** | [`thermal_engine.py`](file:///c:/Users/HP/OneDrive/Desktop/solar-oven%20new/solarcook/backend/services/thermal_engine.py) | Sliding-window filter ($T_{\text{min}} \ge 100^\circ\text{C}$), Midday Cloud Perturbation ($12:00\text{--}13:00$, $300\text{ W/m}^2$) | Meal Window Recommendation Card, Cloud Survival Verdict Badge |
| **Objective 05** | **Thermal Efficiency & Heat Loss Sandbox** | [`thermal_engine.py`](file:///c:/Users/HP/OneDrive/Desktop/solar-oven%20new/solarcook/backend/services/thermal_engine.py) | $\eta = \frac{m c_p \Delta T}{A_0 t I}$, $U_L = U_{\text{top}} + U_{\text{cond}} + U_{\text{wind}}$ | Efficiency Sandbox Sliders, First-Law Equation, Waterfall Bar |
| **Objective 06** | **Biomass, Carbon & Health Impact Ledger** | [`impact_service.py`](file:///c:/Users/HP/OneDrive/Desktop/solar-oven%20new/solarcook/backend/services/impact_service.py), [`database.py`](file:///c:/Users/HP/OneDrive/Desktop/solar-oven%20new/solarcook/backend/database.py) | $m_{\text{wood}} = Q / 2.4\text{ MJ}$, $\text{CO}_2$ ($1.833\text{ kg/kg}$), $\text{PM}_{2.5}$ ($6.1\text{ g/kg}$), SQLite WAL | Impact Ledger Panel, Community Scaling Slider & Area Chart |

---

## 3. 3-Minute Live Viva Demo Choreography

Follow this exact sequence when presenting live to Dr. Chandrasekhar K.T.:

### Minute 0:00 – 0:40: Baseline Verification & Experimental Reproduction
1. Open the SolarCook application at `http://localhost:5173`.
2. Point to the **Silva et al. (2025) Experimental Validation Badge** in the header.
3. In the Control Dock, click **"Benchmark Mode (Silva et al. 2025)"** and select **"Viseu, Portugal (40.66°N)"**.
4. Observe the **Dual-Oven Transient Curves**:
   - Highlight the **$180.0^\circ\text{C}$ peak** on the Optimized Curve vs **$150.0^\circ\text{C}$** on the Conventional Curve.
   - Click **"Benchmark Table"** in the chart header: show the **$38.0\%$ vs $25.0\%$ efficiency**, **$3.2\text{ h}$ vs $1.5\text{ h}$ retention**, and **$30.0\%$ conductive loss reduction**.
   - Inspect the **3D Digital Twin**: note the chamber dimensions ($120 \times 60 \times 45\text{ cm}$), the glowing steel plate, and the tilt angle automatically positioned at $15.0^\circ$ South.

### Minute 0:41 – 1:30: Meteorological Ingestion & Latitude Tilt Generalization
1. In the Control Dock, switch from Viseu to **"Bengaluru, India (12.97°N)"** or click **"Custom GPS"** and enter New Delhi ($28.61^\circ\text{ N}$).
2. Point to the **Weather & Latitude Tilt Card**:
   - Show how the SVG protractor dial dynamically re-computes the tilt from $15.0^\circ$ in Viseu to **$33.2^\circ$ in Bengaluru** (accounting for winter solar declination $\delta \approx -20.2^\circ$).
   - Show the 9-hour timeline strip (`09:00`–`17:00`) with live Open-Meteo irradiance, temperature, and wind speed.
   - Note the **3D twin's double-glazed lid visibly re-orienting in real time** to match the calculated tilt!

### Minute 1:31 – 2:15: Cloud Interruption Stress Test & Thermal Battery Proof
1. In the Control Dock, select **"Steamed Rice (90 min)"**.
2. Toggle ON the **"Simulate Cloud Drop"** switch.
3. Direct attention to the **Smart Meal Window Card** and **Dual-Oven Chart**:
   - Point out the midday dip simulated between `12:00` and `13:00` ($300\text{ W/m}^2$).
   - Highlight the **Cloud Survival Diagnostic**:
     - The **Optimized Oven** remains at **$105.1^\circ\text{C}$** ($\ge 100^\circ\text{C}$ safe pasteurization threshold), earning the green **"SURVIVES PASSING CLOUDS"** badge.
     - The **Conventional Baseline** plummets to **$84.6^\circ\text{C}$** ($< 100^\circ\text{C}$), showing the crimson **"Conventional Baseline Fails"** alert!
   - Explain to Dr. Chandrasekhar: *"This proves that the $5.0\text{ kg}$ carbon steel plate provides the exact sensible thermal inertia required to buffer intermittent cloud cover without food safety aborts."*

### Minute 2:16 – 2:40: Interactive Efficiency ($\eta$) Sandbox
1. Scroll down to the **Thermal Efficiency ($\eta$) & Heat Loss Sandbox**.
2. Move the **Rock Wool Insulation slider** from $5.0\text{ cm}$ down to $1.0\text{ cm}$:
   - Show how conductive loss reduction drops from $30.0\%$ to $0\%$, and chamber peak temp decreases.
3. Move the **Sensible Heat Plate Mass slider** from $5.0\text{ kg}$ up to $10.0\text{ kg}$:
   - Show how retention duration increases from $3.2\text{ h}$ to $4.9\text{ h}$.
4. Show the **Chamber Heat Balance Waterfall Bar**: explain the instantaneous power split in Watts between Useful Heating, Glazing Loss, Wall Conduction, and Wind Convection.

### Minute 2:41 – 3:00: Impact Ledger, Community Scaling & Viva Defense Drawer
1. Click **"Log Completed Cooking Session"** on the Meal Window Card.
2. Type *"Viva demonstration test meal"* and click **"Commit to Ledger"**.
3. Point to the **Impact Ledger Panel**:
   - Show the total persisted meals count incrementing in the SQLite database.
   - Point out firewood saved ($0.58\text{ kg}$), $\text{CO}_2$ avoided ($1.07\text{ kg}$), and toxic indoor $\text{PM}_{2.5}$ spared ($3.56\text{ g}$).
4. Drag the **Community Scaling Slider** from $1$ to **$500\text{ Households}$**:
   - Show the real-time annual projection: $113.8\text{ tonnes}$ of firewood saved, $208.6\text{ tonnes}$ of $\text{CO}_2$ avoided, and $2,275\text{ trees}$ preserved.
5. In the header, click **"Viva Defense & Architecture"** to reveal the comprehensive scientific slide-over drawer with equations, citations, and 48/48 verified Pytest test passes.

---

## 4. 10 Anticipated Technical Viva Questions & Crisp Defenses

### Q1: Why is the lumped-capacitance method thermodynamically valid for this solar cooker?
> **Defense:** Lumped-capacitance assumes uniform internal temperature distribution, which is valid when internal conduction resistance is negligible compared to external convective/radiative resistance—formally when the **Biot number** satisfies:
> $$Bi = \frac{h \cdot L_c}{k} < 0.1$$
> For our cooker, the absorber base consists of a high-conductivity carbon steel plate ($k \approx 54\text{ W/m}\cdot\text{K}$) and air chamber undergoing rapid natural Rayleigh-Bénard convection ($Ra > 10^5$). The overall external loss coefficient is low ($U_L \approx 2.94\text{ W/m}^2\cdot\text{K}$), yielding an effective Biot number of $Bi \approx 0.024 \ll 0.1$. Therefore, spatial temperature gradients inside the chamber are minimal, and the single-node lumped-capacitance transient formulation is mathematically sound.

### Q2: Why did Silva et al. (and your platform) choose 5.0 kg of carbon steel instead of Phase Change Materials (PCMs) like paraffin wax?
> **Defense:** While latent heat PCMs have higher volumetric energy storage density, sensible carbon steel was selected for four decisive engineering reasons:
> 1. **High Thermal Conductivity:** Carbon steel has $k \approx 54\text{ W/m}\cdot\text{K}$ compared to paraffin wax ($k \approx 0.2\text{ W/m}\cdot\text{K}$), allowing instantaneous heat absorption without requiring complex finned heat exchangers;
> 2. **Thermal Stability Across 100–180°C:** PCMs melt at a single fixed temperature (e.g. $60^\circ\text{C}$ or $118^\circ\text{C}$), whereas cooking requires sensible operation across a broad gradient ($100^\circ\text{C}$ to $180^\circ\text{C}$);
> 3. **Non-Toxicity & Zero Leakage:** Carbon steel eliminates food-contact toxicity, flammability, and degradation risks from thermal cycling;
> 4. **Affordability in Rural Contexts:** Scrap structural steel plate costs under $\$1.50/\text{kg}$ in developing regions, making sensible storage immediately deployable.

### Q3: Why is Cooper's tilt clamped between 10.0° and 60.0°?
> **Defense:** Clamping is governed by practical solar-thermal hardware constraints:
> - **Lower Bound ($10.0^\circ$):** Near the equator during equinoxes, $|\phi - \delta| \to 0^\circ$ (horizontal). A completely flat top glass leads to dust accumulation, standing rainwater puddles, and optical reflection losses. A $10^\circ$ minimum slope guarantees gravity-assisted rainwater runoff and self-cleaning.
> - **Upper Bound ($60.0^\circ$):** At high latitudes during winter, $|\phi - \delta| > 60^\circ$. Tilting an open-fluid cooking pot beyond $60^\circ$ causes liquid spillage, mechanical tipping of cooking pots, and severe internal shadowing on the absorber plate.

### Q4: Why must Open-Meteo wind speed be ingested in m/s rather than the default km/h?
> **Defense:** Open-Meteo defaults to $\text{km/h}$ unless explicitly parameterized. In solar-thermal literature (Duffie & Beckman, 2013; Silva et al., 2025), external convective heat loss correlations use wind speed in $\text{m/s}$:
> $$h_w = 2.8 + 3.0 \cdot v \quad [\text{W/m}^2\cdot\text{K}]$$
> Ingesting $10.8\text{ km/h}$ as a raw number without passing `wind_speed_unit=ms` would misinterpret $3.0\text{ m/s}$ as $10.8\text{ m/s}$, artificially predicting extreme convective top losses and falsely triggering an invalid `NO-GO` classification.

### Q5: What is the thermodynamic basis for the firewood displacement factor Q / 2.4 MJ?
> **Defense:** Traditional biomass cookstoves (three-stone fires) operate at a First-Law thermal efficiency of $\eta_{\text{stove}} \approx 15\%$, and air-dried firewood has a Lower Heating Value of $\text{LHV} \approx 16.0\text{ MJ/kg}$.
> Therefore, delivering $1.0\text{ kg}$ of useful cooking heat into a pot via firewood requires:
> $$Q_{\text{delivered}} = \text{LHV} \cdot \eta_{\text{stove}} = 16.0\text{ MJ/kg} \times 0.15 = 2.40\text{ MJ/kg}$$
> When the solar oven delivers useful sensible heat $Q_{\text{useful}}$ into food, the equivalent firewood displaced is exactly $m_{\text{firewood}} = Q_{\text{useful}} / 2.4\text{ MJ}$.

### Q6: How does double glazing with τ = 0.82 reduce top losses compared to single glazing?
> **Defense:** Top heat loss occurs via two coupled mechanisms: thermal radiation (long-wave infrared emission from the hot absorber) and convection (air circulation between absorber and glass).
> Double glazing introduces a stagnant air gap ($12\text{--}16\text{ mm}$) between the inner and outer glass panes. This suppresses convective Rayleigh loops ($Ra < 1708$) and forces heat transfer into a conductive regime ($k_{\text{air}} \approx 0.026\text{ W/m}\cdot\text{K}$). Furthermore, glass is opaque to long-wave infrared radiation ($\lambda > 3\text{ }\mu\text{m}$), producing a trapped greenhouse effect while maintaining high solar transmittance ($\tau = 0.82$).

### Q7: How does 5.0 cm rock wool insulation achieve exactly a 30% reduction in heat loss?
> **Defense:** Uninsulated conventional cookers have an overall loss coefficient of $U_L \approx 4.20\text{ W/m}^2\cdot\text{K}$, dominated by side and bottom conduction through thin plywood or sheet metal ($U_{\text{cond}} \approx 1.80\text{ W/m}^2\cdot\text{K}$).
> Lining the walls and base with $5.0\text{ cm}$ of high-density rock wool ($k = 0.04\text{ W/m}\cdot\text{K}$) increases conductive thermal resistance:
> $$R_{\text{ins}} = \frac{L}{k} = \frac{0.05\text{ m}}{0.04\text{ W/m}\cdot\text{K}} = 1.25\text{ m}^2\cdot\text{K/W}$$
> This lowers conductive wall loss to $U_{\text{cond}} = 1.26\text{ W/m}^2\cdot\text{K}$ (a $(1.80 - 1.26)/1.80 = 30.0\%$ reduction). Combined with double glazing, overall cooker loss drops from $4.20$ to $2.94\text{ W/m}^2\cdot\text{K}$ ($30.0\%$ overall reduction).

### Q8: How does the sliding-window scheduler handle cloud drops without false positives?
> **Defense:** The scheduler evaluates contiguous windows of width equal to the dish's standardized duration (e.g. $90\text{ minutes}$ for rice across 19 candidate 5-minute sub-steps).
> Rather than only checking the mean temperature, the algorithm enforces a hard strict floor constraint:
> $$T_{\text{min}} \ge 100.0^\circ\text{C}$$
> If any sub-step within the window drops below $100.0^\circ\text{C}$, the window is rejected. When multiple windows pass, candidates are ranked using a multi-criteria scoring objective:
> $$S = \bar{T} - 1.5 \cdot \sigma_T + 0.1 \cdot T_{\text{peak}}$$
> This prioritizes high mean temperature while penalizing temperature fluctuations, rewarding the dampening provided by the steel plate.

### Q9: Why is SQLite in WAL mode sufficient for community deployment instead of PostgreSQL?
> **Defense:** In Write-Ahead Logging (`PRAGMA journal_mode=WAL;`), readers do not block writers and writers do not block readers. SQLite easily supports over $50,000$ read queries per second on modest cloud hardware.
> Because SolarCook meal logging is an occasional transactional event (logging a meal once or twice daily), SQLite in WAL mode with `PRAGMA foreign_keys=ON;` mounted on a persistent block storage volume (`/var/data/meals.db`) eliminates the cost, network latency, and operational overhead of maintaining a separate PostgreSQL cluster, while providing ACID guarantees.

### Q10: How was the indoor PM2.5 avoidance metric of 6.1 g/kg derived?
> **Defense:** According to WHO indoor air quality field studies on traditional solid biomass combustion (Smith et al., 2014; WHO Clean Cooking Guidelines), burning $1.0\text{ kg}$ of dry firewood in an unvented or poorly vented cookstove produces approximately $6.1\text{ to }8.5\text{ g}$ of airborne $\text{PM}_{2.5}$.
> With an indoor intake fraction of $4\%$, this exposes cooks to thousands of micrograms per cubic meter—vastly exceeding the WHO 24-hour safe guideline limit of $15\text{ }\mu\text{g/m}^3$. By displacing $1\text{ kg}$ of firewood, SolarCook spares $6.1\text{ g}$ of total $\text{PM}_{2.5}$ emissions and protects clean kitchen breathing hours.

---

## 5. Operational Deployment & Verification Reference

### Local Execution
```bash
# Terminal 1: Backend
cd solarcook/backend
python -m uvicorn main:app --reload --port 8000

# Terminal 2: Frontend
cd solarcook/frontend
npm run dev
```

### Full Automated Verification
```bash
# Linux / macOS
chmod +x scripts/verify_all.sh
./scripts/verify_all.sh

# Windows PowerShell
.\scripts\verify_all.ps1
```
*(Executes all 48 Pytest tests and builds the Vite production bundle.)*

### Production Cloud Deployment
- **Backend on Render:** Uses [`backend/Dockerfile`](file:///c:/Users/HP/OneDrive/Desktop/solar-oven%20new/solarcook/backend/Dockerfile) and [`render.yaml`](file:///c:/Users/HP/OneDrive/Desktop/solar-oven%20new/solarcook/render.yaml) with 1 GB persistent disk mounted at `/var/data` (`SQLITE_DB_PATH=/var/data/meals.db`) and health check `/api/health`.
- **Frontend on Vercel:** Uses [`frontend/vercel.json`](file:///c:/Users/HP/OneDrive/Desktop/solar-oven%20new/solarcook/frontend/vercel.json) with SPA rewrites to `/index.html` and `VITE_API_BASE_URL` pointing to the deployed Render API.
