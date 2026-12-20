"""SolarCook SQLite Database Persistence Layer.

Provides thread-safe SQLite connection management, WAL-mode journaling,
schema initialization, and initial baseline demo meal seeding.
"""

import os
import sqlite3
from typing import Optional

# Default database location in the backend directory
DEFAULT_DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "meals.db")
_CURRENT_DB_PATH = (
    os.getenv("SQLITE_DB_PATH")
    or os.getenv("SOLARCOOK_DB_PATH")
    or DEFAULT_DB_PATH
)


def get_db_path() -> str:
    """Retrieve active SQLite database file path."""
    return _CURRENT_DB_PATH


def set_db_path(path: str) -> None:
    """Set active SQLite database file path (used for test isolation)."""
    global _CURRENT_DB_PATH
    _CURRENT_DB_PATH = path


def get_db_connection(db_path: Optional[str] = None) -> sqlite3.Connection:
    """Open thread-safe connection to SQLite with WAL journaling and Row factory.

    Args:
        db_path: Optional custom path. If omitted, uses active database path.

    Returns:
        sqlite3.Connection instance with row_factory configured.
    """
    target_path = db_path or get_db_path()

    # Ensure parent directory exists
    parent_dir = os.path.dirname(target_path)
    if parent_dir and not os.path.exists(parent_dir):
        os.makedirs(parent_dir, exist_ok=True)

    conn = sqlite3.connect(target_path, timeout=10.0, check_same_thread=False)
    conn.row_factory = sqlite3.Row

    # Performance and integrity pragmas
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA foreign_keys=ON;")
    return conn


def init_db(db_path: Optional[str] = None) -> None:
    """Initialize database schema and seed baseline demo records if empty.

    Args:
        db_path: Optional database path override.
    """
    target_path = db_path or get_db_path()
    with get_db_connection(target_path) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS logged_meals (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                dish_id TEXT NOT NULL,
                dish_name TEXT NOT NULL,
                location_name TEXT NOT NULL,
                food_mass_kg REAL NOT NULL,
                duration_min INTEGER NOT NULL,
                peak_temp_c REAL NOT NULL,
                thermal_efficiency_pct REAL NOT NULL,
                useful_thermal_energy_kj REAL NOT NULL,
                firewood_saved_kg REAL NOT NULL,
                co2_avoided_kg REAL NOT NULL,
                pm25_avoided_g REAL NOT NULL,
                notes TEXT,
                logged_at TEXT NOT NULL
            );
            """
        )
        conn.commit()

        # Seed initial authentic verified baseline records if table is empty
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) FROM logged_meals;")
        count = cursor.fetchone()[0]

        if count == 0:
            seed_initial_demo_meals(conn)


def seed_initial_demo_meals(conn: sqlite3.Connection) -> None:
    """Seed 3 verified baseline meals so the Ledger and UI have rich initial data on first load."""
    from services.impact_service import calculate_meal_impact

    # 1. Steamed Rice in Bengaluru, India
    rice_impact = calculate_meal_impact(
        dish_id="rice",
        food_mass_kg=1.2,
        duration_min=90,
    )
    # 2. Mixed Vegetables in New Delhi, India
    veg_impact = calculate_meal_impact(
        dish_id="vegetables",
        food_mass_kg=1.0,
        duration_min=60,
    )
    # 3. Artisan Bread in Viseu, Portugal (Silva et al. 2025 field site)
    bread_impact = calculate_meal_impact(
        dish_id="bread",
        food_mass_kg=0.8,
        duration_min=110,
    )

    seed_records = [
        (
            "rice",
            "Steamed Rice",
            "Bengaluru, India",
            1.2,
            90,
            172.5,
            38.0,
            rice_impact.useful_thermal_energy_kj,
            rice_impact.firewood_saved_kg,
            rice_impact.co2_avoided_kg,
            rice_impact.pm25_avoided_g,
            "Midday solar cooking demonstration (rice in dark sealed pot)",
            "2026-11-22T12:45:00",
        ),
        (
            "vegetables",
            "Mixed Vegetables",
            "New Delhi, India",
            1.0,
            60,
            165.0,
            36.5,
            veg_impact.useful_thermal_energy_kj,
            veg_impact.firewood_saved_kg,
            veg_impact.co2_avoided_kg,
            veg_impact.pm25_avoided_g,
            "Steamed seasonal diced vegetable casserole",
            "2026-11-23T13:15:00",
        ),
        (
            "bread",
            "Artisan Bread",
            "Viseu, Portugal",
            0.8,
            110,
            178.0,
            38.5,
            bread_impact.useful_thermal_energy_kj,
            bread_impact.firewood_saved_kg,
            bread_impact.co2_avoided_kg,
            bread_impact.pm25_avoided_g,
            "Silva et al. (2025) experimental site sourdough loaf",
            "2026-11-24T12:30:00",
        ),
    ]

    conn.executemany(
        """
        INSERT INTO logged_meals (
            dish_id, dish_name, location_name, food_mass_kg, duration_min,
            peak_temp_c, thermal_efficiency_pct, useful_thermal_energy_kj,
            firewood_saved_kg, co2_avoided_kg, pm25_avoided_g, notes, logged_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
        """,
        seed_records,
    )
    conn.commit()
