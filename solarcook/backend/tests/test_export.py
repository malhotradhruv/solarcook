"""Unit and Integration Tests for PDF Dossier & CSV Ledger Export API.

Verifies:
1. GET /api/export/viva-report.pdf produces valid vector PDF binary (%PDF-1.4 header).
2. GET /api/export/ledger.csv streams valid CSV with standardized SI column headers.
"""

import os
import tempfile
import pytest
from fastapi.testclient import TestClient

from database import init_db, set_db_path
from main import app


@pytest.fixture(autouse=True)
def isolated_test_db():
    """Create isolated SQLite database with initial seeding for test execution."""
    fd, path = tempfile.mkstemp(suffix="_export_test.db")
    os.close(fd)
    set_db_path(path)
    init_db(path)
    yield path
    try:
        if os.path.exists(path):
            os.remove(path)
    except Exception:
        pass


@pytest.fixture
def client():
    """FastAPI TestClient instance."""
    with TestClient(app) as test_client:
        yield test_client


def test_export_viva_report_pdf_default(client):
    """Verify default PDF engineering dossier generation returns valid PDF binary stream."""
    resp = client.get("/api/export/viva-report.pdf?city=bengaluru&dish_id=rice&households=100")
    assert resp.status_code == 200
    assert resp.headers["content-type"] == "application/pdf"
    assert "attachment" in resp.headers["content-disposition"]
    assert "SolarCook_Engineering_Dossier_rice.pdf" in resp.headers["content-disposition"]

    pdf_bytes = resp.content
    assert len(pdf_bytes) > 2000, f"PDF too small: {len(pdf_bytes)} bytes"
    # PDF magic bytes specification
    assert pdf_bytes.startswith(b"%PDF"), "PDF stream missing standard %PDF header"


def test_export_viva_report_pdf_reference_benchmark(client):
    """Verify PDF generation under exact Silva et al. (2025) Viseu benchmark conditions."""
    resp = client.get(
        "/api/export/viva-report.pdf?city=viseu&use_reference_benchmark_profile=true&dish_id=vegetables&households=250"
    )
    assert resp.status_code == 200
    assert resp.headers["content-type"] == "application/pdf"
    assert resp.content.startswith(b"%PDF")
    assert len(resp.content) > 2000


def test_export_viva_report_pdf_cloud_drop(client):
    """Verify PDF generation with midday cloud drop stress testing activated."""
    resp = client.get(
        "/api/export/viva-report.pdf?city=bengaluru&dish_id=rice&simulate_cloud_drop=true"
    )
    assert resp.status_code == 200
    assert resp.content.startswith(b"%PDF")


def test_export_viva_report_pdf_invalid_dish(client):
    """Verify 400 error when requested dish profile is unknown."""
    resp = client.get("/api/export/viva-report.pdf?dish_id=pizza")
    assert resp.status_code == 422  # Pydantic v2 Literal validation error


def test_export_ledger_csv_structure(client):
    """Verify CSV ledger export returns proper SI column headers and seeded rows."""
    resp = client.get("/api/export/ledger.csv")
    assert resp.status_code == 200
    assert "text/csv" in resp.headers["content-type"]
    assert "attachment" in resp.headers["content-disposition"]
    assert "solarcook_meals_ledger.csv" in resp.headers["content-disposition"]

    csv_text = resp.text
    lines = csv_text.strip().split("\n")
    assert len(lines) >= 4, f"Expected header + at least 3 seeded meals, got {len(lines)} lines"

    # Verify column headers
    header = lines[0].split(",")
    expected_headers = [
        "id",
        "logged_at",
        "location_name",
        "dish_id",
        "dish_name",
        "food_mass_kg",
        "duration_min",
        "peak_temp_c",
        "thermal_efficiency_pct",
        "useful_thermal_energy_kj",
        "firewood_saved_kg",
        "co2_avoided_kg",
        "pm25_avoided_g",
        "clean_kitchen_hours",
        "notes",
    ]
    assert header == expected_headers

    # Verify seeded row contains numeric values
    import csv
    reader = list(csv.reader(lines))
    first_row = reader[1]
    assert int(first_row[0]) == 1  # ID
    assert first_row[4] == "Steamed Rice"  # dish_name
    assert float(first_row[5]) > 0.0  # food_mass_kg
    assert float(first_row[7]) > 100.0  # peak_temp_c >= 100°C
    assert float(first_row[10]) > 0.0  # firewood_saved_kg
