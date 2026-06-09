FROM python:3.10-slim
WORKDIR /app

# System libs: libgomp1 is the OpenMP runtime LightGBM links against at import.
RUN apt-get update \
    && apt-get install -y --no-install-recommends libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# Backend deps first (better layer caching)
COPY backend/requirements.txt ./backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt

# App code + ML module (model bundle lives in ml/saved/)
COPY ml/ ./ml/
COPY backend/ ./backend/

EXPOSE 8000
# Render injects $PORT; default to 8000 for local `docker run`
CMD ["sh", "-c", "uvicorn backend.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
