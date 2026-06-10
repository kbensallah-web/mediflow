# Hugging Face Space (Docker SDK) — MediFlow backend
# Builds the FastAPI + ML triage service by pulling the application source
# (backend/ + ml/, including the 20 MB model) from the public GitHub repo.
# This keeps the Space repo tiny and avoids Git LFS entirely.
FROM python:3.10-slim

# libgomp1  -> required by LightGBM at runtime on slim images
# git/ca-certificates -> to clone the application source
RUN apt-get update \
    && apt-get install -y --no-install-recommends libgomp1 git ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Bump SOURCE_REF (or use the Space "Factory rebuild") to pull a fresh commit.
ARG SOURCE_REF=main
RUN git clone --depth 1 --branch ${SOURCE_REF} \
        https://github.com/khadidjabensallah/mediFlow.git /tmp/src \
    && cp -r /tmp/src/backend ./backend \
    && cp -r /tmp/src/ml ./ml \
    && rm -rf /tmp/src

RUN pip install --no-cache-dir -r backend/requirements.txt

# Hugging Face routes external traffic to port 7860.
EXPOSE 7860
CMD ["sh", "-c", "uvicorn backend.main:app --host 0.0.0.0 --port ${PORT:-7860}"]
