"""Shared helpers: patient serialization, queue fetch, triage input mapping."""
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from .models import Patient
from .models.enums import PatientStatus

# Map ESI level -> frontend label used in filters
LEVEL_TO_LABEL = {1: "Critical", 2: "Urgent", 3: "Moderate", 4: "Less Urgent", 5: "Routine"}
LABEL_TO_LEVEL = {v: k for k, v in LEVEL_TO_LABEL.items()}


def waiting_minutes(p: Patient) -> int:
    arrived = p.arrived_at
    if arrived is None:
        return 0
    if arrived.tzinfo is None:
        arrived = arrived.replace(tzinfo=timezone.utc)
    delta = datetime.now(timezone.utc) - arrived
    return max(0, int(delta.total_seconds() // 60))


def patient_to_dict(p: Patient) -> dict:
    """Serialize a Patient ORM row to a JSON-safe dict (for API + WS)."""
    return {
        "id": str(p.id),
        "name": p.name,
        "age": p.age,
        "gender": p.gender,
        "arrival_mode": p.arrival_mode,
        "chief_complaint": p.chief_complaint,
        "hr": p.hr, "sbp": p.sbp, "dbp": p.dbp,
        "spo2": p.spo2, "rr": p.rr, "temperature": p.temperature,
        "cc_flags": p.cc_flags or {},
        "triage_level": p.triage_level,
        "triage_label": p.triage_label,
        "confidence": p.confidence,
        "high_acuity": p.high_acuity,
        "high_acuity_confidence": p.high_acuity_confidence,
        "los_hours": p.los_hours,
        "status": p.status.value if isinstance(p.status, PatientStatus) else p.status,
        "assigned_doctor_id": str(p.assigned_doctor_id) if p.assigned_doctor_id else None,
        "bed_id": str(p.bed_id) if p.bed_id else None,
        "arrived_at": p.arrived_at.isoformat() if p.arrived_at else None,
        "updated_at": p.updated_at.isoformat() if p.updated_at else None,
        "waiting_minutes": waiting_minutes(p),
    }


def build_triage_input(intake) -> dict:
    """Translate a PatientIntake schema into the dict predict_triage expects."""
    payload = {
        "age": intake.age,
        "gender": 1 if str(intake.gender).lower().startswith("f") else 0,
        "arrival_mode": intake.arrival_mode,
        "hr": intake.hr,
        "sbp": intake.sbp,
        "dbp": intake.dbp,
        "spo2": intake.spo2,
        "rr": intake.rr,
        "temp": intake.temperature,
    }
    # Merge any cc_* flags
    for k, v in (intake.cc_flags or {}).items():
        key = k if k.startswith("cc_") else f"cc_{k}"
        payload[key] = int(v)
    return payload


async def get_queue(db: AsyncSession, level: str | None = None,
                    sort: str | None = None) -> list[Patient]:
    """Waiting patients, critical first. Optional level filter + sort override."""
    stmt = select(Patient).where(Patient.status == PatientStatus.waiting)

    if level:
        lvl = LABEL_TO_LEVEL.get(level) or (int(level) if str(level).isdigit() else None)
        if lvl is not None:
            stmt = stmt.where(Patient.triage_level == lvl)

    # Default clinical ordering: most-severe first, then longest wait
    stmt = stmt.order_by(Patient.triage_level.asc(), Patient.arrived_at.asc())
    result = await db.execute(stmt)
    patients = list(result.scalars().all())

    if sort == "shortest_wait":
        patients.sort(key=lambda p: (p.triage_level or 5, -waiting_minutes(p)))
    elif sort == "recent":
        patients.sort(key=lambda p: (p.triage_level or 5, -(p.arrived_at.timestamp() if p.arrived_at else 0)))
    # "longest_wait" is already the default order

    return patients
