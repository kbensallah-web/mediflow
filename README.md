# MediFlow — AI ER Triage System

Full-stack emergency-department platform: a React control surface backed by a
FastAPI service that runs a **LightGBM** triage model (5-class ESI + a binary
high-acuity head) on live patient intake, with a real-time WebSocket queue.

## Live URLs

| Surface | URL |
|---------|-----|
| 🖥️ Frontend (Vercel) | https://mediflow.vercel.app |
| ⚙️ API (Render) | https://mediflow-backend.onrender.com |
| 📖 API docs (Swagger) | https://mediflow-backend.onrender.com/docs |

> These are the target URLs the deploy configs point at. They go live once the
> Render Blueprint and Vercel project below are created.

## Tech Stack

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![LightGBM](https://img.shields.io/badge/LightGBM-ML-9ACD32)
![Docker](https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=white)

- **Frontend:** React 19 · Vite 6 · Tailwind 4 · React Router 7 · WebSocket live queue
- **Backend:** FastAPI · async SQLAlchemy 2 · asyncpg · Pydantic v2 · Uvicorn
- **ML:** LightGBM (5-class ESI + binary high-acuity), SMOTE-balanced, joblib bundle
- **Data:** PostgreSQL 16
- **Deploy:** Docker · Render (API + DB) · Vercel (frontend)

## Architecture

```
React (Vercel)  ──HTTP──▶  FastAPI (Render, Docker)  ──▶  PostgreSQL (Render)
       └────────WS /ws/queue ───────┘                       ▲
                                     └── ml/ : LightGBM triage bundle
```

On every intake the backend calls `predict_triage()`, persists the patient with
its ESI level / confidence / high-acuity flag / estimated LOS, and broadcasts a
`queue_update` to all connected WebSocket clients.

## Local Development

```bash
# 1. Database (Docker Postgres on 5433)
docker run -d --name mediflow-db -p 5433:5432 \
  -e POSTGRES_USER=mediflow -e POSTGRES_PASSWORD=mediflow -e POSTGRES_DB=mediflow postgres:16

# 2. Backend (http://localhost:8000)
pip install -r backend/requirements.txt
python -m backend.seed            # optional: demo beds/doctors/patients
uvicorn backend.main:app --reload

# 3. Frontend (http://localhost:5173)
npm install
npm run dev
```

## Deployment

The repo root is deploy-ready: `Dockerfile`, `render.yaml`, and `vercel.json`
are all present.

### Backend → Render (Blueprint)
1. Push this repo to GitHub.
2. Render → **New → Blueprint** → select the repo. Render reads `render.yaml`
   and provisions the free Postgres DB + Docker web service.
3. `DATABASE_URL` is injected from the DB; the app normalizes it to the asyncpg
   driver and creates the schema on first startup.
4. (Optional) open the service **Shell** and run `python -m backend.seed`.

### Frontend → Vercel
1. Vercel → **Add New Project** → import the repo.
2. Framework: **Vite**, Root Directory: repo root, Build: `npm run build`,
   Output: `dist`.
3. Env vars:
   - `VITE_API_BASE = https://mediflow-backend.onrender.com`
   - `VITE_WS_URL   = wss://mediflow-backend.onrender.com/ws/queue`

CORS already allows `https://*.vercel.app` (production + previews).

## API Surface

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/health` | Liveness + WS client count |
| POST | `/api/patients/intake` | Run triage, enqueue patient |
| GET | `/api/patients/queue` | Waiting patients (filter/sort) |
| PATCH | `/api/patients/{id}/assign` | Assign doctor + bed |
| PATCH | `/api/patients/{id}/discharge` | Discharge, free bed |
| GET | `/api/dashboard/stats` | Live KPIs |
| GET | `/api/dashboard/alerts` | Derived operational alerts |
| GET | `/api/dashboard/inflow` | 24h arrival buckets |
| GET | `/api/dashboard/recommendations` | AI flow recommendations |
| WS | `/ws/queue` | Real-time queue stream |

## Project Structure

```
mediflow-app/
├── Dockerfile · render.yaml · vercel.json   # deploy configs (repo root)
├── ml/                # LightGBM triage module (predict.py, saved/triage_model.pkl)
├── backend/           # FastAPI app (main, routers/, models/, services, websocket)
└── src/               # React app (pages/, components/, context/, lib/)
```
