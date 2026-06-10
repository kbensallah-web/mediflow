---
title: MediFlow Backend
emoji: 🏥
colorFrom: red
colorTo: indigo
sdk: docker
app_port: 7860
pinned: false
---

# MediFlow Backend (Hugging Face Space)

FastAPI + XGBoost/LightGBM ER-triage API for the MediFlow project.

- Source is pulled at build time from
  [github.com/khadidjabensallah/mediFlow](https://github.com/khadidjabensallah/mediFlow).
- Set these **Space secrets** (Settings → Variables and secrets):
  - `DATABASE_URL` — Neon Postgres connection string
  - `SECRET_KEY` — any random string
  - `CORS_ORIGINS` — your Vercel URL(s), comma-separated (optional; `*.vercel.app` is already allowed by regex)
- Interactive API docs: `/docs`
- WebSocket queue stream: `/ws/queue`

> Free CPU Spaces sleep after inactivity and cold-start in ~30–60s while the
> model loads. Hit any endpoint to wake it.
