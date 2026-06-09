"""MediFlow FastAPI entry point."""
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, WebSocket, WebSocketDisconnect
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .config import settings
from .database import get_db, init_db
from .ml_loader import model_path, warmup
from .routers import beds, dashboard, doctors, patients, queue
from .services import get_queue, patient_to_dict
from .websocket import manager

logging.basicConfig(level=logging.INFO)
log = logging.getLogger("mediflow")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure the schema exists (fresh managed DBs start empty)
    try:
        await init_db()
        log.info("✅ Database schema ready.")
    except Exception as exc:
        log.warning("⚠️  Schema init failed: %s", exc)
    # Load the ML bundle ONCE at startup (not per-request)
    log.info("Loading triage model from %s ...", model_path())
    try:
        warmup()
        log.info("✅ Triage model loaded.")
    except Exception as exc:
        log.warning("⚠️  Triage model failed to load: %s", exc)
    yield
    log.info("MediFlow shutting down.")


app = FastAPI(
    title="MediFlow API",
    description="AI-driven ER triage, queue, and resource management.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    # Match every Vercel deployment (production + preview) without listing each
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Consistent error envelopes ──────────────────────────────────────────────
@app.exception_handler(RequestValidationError)
async def validation_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(
        status_code=422,
        content={"success": False, "data": exc.errors(), "message": "Validation error"},
    )


@app.exception_handler(Exception)
async def unhandled_handler(request: Request, exc: Exception):
    log.exception("Unhandled error on %s", request.url.path)
    return JSONResponse(
        status_code=500,
        content={"success": False, "data": None, "message": f"Internal error: {exc}"},
    )


# ── Routers ─────────────────────────────────────────────────────────────────
app.include_router(patients.router)
app.include_router(queue.router)
app.include_router(beds.router)
app.include_router(doctors.router)
app.include_router(dashboard.router)


@app.get("/", tags=["meta"])
async def root():
    return {"success": True, "data": {"service": "MediFlow API", "version": "1.0.0"},
            "message": "OK"}


@app.get("/api/health", tags=["meta"])
async def health():
    return {"success": True, "data": {"status": "healthy", "ws_clients": manager.count},
            "message": "OK"}


# ── WebSocket: live queue stream ────────────────────────────────────────────
@app.websocket("/ws/queue")
async def ws_queue(websocket: WebSocket):
    await manager.connect(websocket)
    # Push current snapshot on connect
    try:
        async for db in get_db():
            patients_now = await get_queue(db)
            await websocket.send_json({
                "event": "queue_snapshot",
                "data": {"queue": [patient_to_dict(p) for p in patients_now]},
            })
            break
    except Exception as exc:
        log.warning("WS snapshot failed: %s", exc)

    try:
        while True:
            # Keep the socket alive; ignore inbound payloads (server pushes only)
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception:
        manager.disconnect(websocket)
