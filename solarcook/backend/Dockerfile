# ==============================================================================
# SolarCook Backend Production Dockerfile
# Grounded in Silva et al. (2025) Solar Box Cooker Thermodynamic Decision Platform
# ==============================================================================

FROM python:3.11-slim AS builder

WORKDIR /app

# Install build dependencies if needed
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir --user -r requirements.txt

# Final Runtime Image
FROM python:3.11-slim AS runner

WORKDIR /app

# Create non-root system user and storage directory for persistent SQLite disk mount
RUN groupadd -g 1001 solarcook && \
    useradd -u 1001 -g solarcook -s /bin/bash -m solarcook && \
    mkdir -p /var/data /app && \
    chown -R solarcook:solarcook /var/data /app

# Copy installed python wheels from builder
COPY --from=builder /root/.local /home/solarcook/.local
ENV PATH=/home/solarcook/.local/bin:$PATH
ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1
ENV SQLITE_DB_PATH=/var/data/meals.db

# Copy application source code
COPY --chown=solarcook:solarcook . /app

USER solarcook

EXPOSE 8000

# Healthcheck configuration
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/api/health')" || exit 1

# Launch production server with dynamic port support
CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}"]
