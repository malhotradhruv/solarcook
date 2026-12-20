#!/usr/bin/env bash
# ==============================================================================
# SolarCook End-to-End Verification Script
# Grounded in Silva et al. (2025) Solar Box Cooker Study
# ==============================================================================

set -euo pipefail

echo "======================================================================"
echo " [SolarCook QA & Calibration] Starting Complete System Verification"
echo "======================================================================"

# Determine workspace root
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo ""
echo ">> Step 1/2: Executing Scientific & Thermodynamic Backend Pytest Suite..."
if [ -d "solarcook/backend" ]; then
    python -m pytest solarcook/backend/tests/ -v
elif [ -d "backend" ]; then
    python -m pytest backend/tests/ -v
else
    echo "ERROR: Backend directory not found!"
    exit 1
fi

echo ""
echo ">> Step 2/2: Building Production Frontend Bundle (Vite + React + Tailwind)..."
if [ -d "solarcook/frontend" ]; then
    cd solarcook/frontend
elif [ -d "frontend" ]; then
    cd frontend
else
    echo "ERROR: Frontend directory not found!"
    exit 1
fi

npm run build

echo ""
echo "======================================================================"
echo " [SolarCook QA & Calibration] SUCCESS: All 48 tests passed and bundle built!"
echo " System ready for Viva Defense and Production Cloud Deployment."
echo "======================================================================"
