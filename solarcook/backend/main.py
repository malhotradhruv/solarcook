"""SolarCook FastAPI Entrypoint.

Provides the REST API interface for thermodynamic modeling, meteorological feasibility,
and biomass environmental impact calculations based on the empirical solar box cooker
study by Silva et al. (2025).
"""

import os
from contextlib import asynccontextmanager
from typing import Any, Dict, List

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.export import router as export_router
from api.impact import router as impact_router
from api.planner import router as planner_router
from api.thermal import router as thermal_router
from api.weather import router as weather_router
from constants import get_all_constants_dict
from database import init_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifecycle manager to initialize database schema and seed demo records on startup."""
    init_db()
    yield


app = FastAPI(
    title="SolarCook API",
    version="1.0.0",
    description=(
        "SolarCook Decision-Support API based on the experimental solar box-cooker study "
        "by Silva et al. (2025) ('Thermal Performance Optimization and Field Validation of "
        "an Advanced Solar Box Cooker with Sensible Heat Storage'). Provides endpoints for "
        "geometry and thermodynamic constants, weather-aware cooking feasibility forecasting, "
        "transient thermal simulation, and clean-energy biomass impact assessment."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# Configure CORS for local development and deployed cloud environments
default_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
    "http://localhost:3000",
    "http://localhost:8000",
]

env_origins = os.getenv("ALLOWED_ORIGINS", "")
if env_origins:
    custom_origins = [orig.strip() for orig in env_origins.split(",") if orig.strip()]
    origins = list(set(default_origins + custom_origins))
else:
    origins = default_origins

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_origin_regex=r"^https?:\/\/.*\.vercel\.app$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API Routers
app.include_router(weather_router)
app.include_router(thermal_router)
app.include_router(planner_router)
app.include_router(impact_router)
app.include_router(export_router)


@app.get("/api/health", summary="Health check endpoint")
async def health_check() -> Dict[str, str]:
    """Verify backend API operational status."""
    return {
        "status": "ok",
        "service": "SolarCook Thermal & Feasibility Engine",
    }


@app.get("/api/constants", summary="Experimental & Physical Constants")
async def get_constants() -> Dict[str, Any]:
    """Retrieve all validated thermodynamic, geometric, meteorological, and food profile constants.

    Ensures the frontend client consumes authoritative parameters without duplicating physics values.
    """
    return get_all_constants_dict()


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
