"""Aggregated dashboard statistics, alerts, inflow, and AI recommendations."""
import time
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..models import Bed, Doctor, Patient
from ..models.enums import BedStatus, PatientStatus
from ..schemas.common import ok
from ..services import LEVEL_TO_LABEL, waiting_minutes

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


async def _waiting(db: AsyncSession) -> list[Patient]:
    return list((await db.execute(
        select(Patient).where(Patient.status == PatientStatus.waiting)
    )).scalars().all())


@router.get("/stats")
async def stats(db: AsyncSession = Depends(get_db)):
    # Waiting patients
    waiting = list((await db.execute(
        select(Patient).where(Patient.status == PatientStatus.waiting)
    )).scalars().all())

    queue_size = len(waiting)
    critical_count = sum(1 for p in waiting if p.triage_level == 1)
    high_acuity_alerts = sum(1 for p in waiting if p.high_acuity)
    avg_wait = round(sum(waiting_minutes(p) for p in waiting) / queue_size, 1) if queue_size else 0.0

    patients_by_level = {label: 0 for label in LEVEL_TO_LABEL.values()}
    for p in waiting:
        patients_by_level[LEVEL_TO_LABEL.get(p.triage_level or 5, "Routine")] += 1

    # Beds
    beds = list((await db.execute(select(Bed))).scalars().all())
    total_beds = len(beds)
    beds_free = sum(1 for b in beds if b.status == BedStatus.free)
    occupied = sum(1 for b in beds if b.status == BedStatus.occupied)
    occupancy = round(100 * occupied / total_beds, 1) if total_beds else 0.0

    # Doctors on shift
    on_shift = (await db.execute(
        select(func.count()).select_from(Doctor).where(Doctor.on_shift.is_(True))
    )).scalar_one()

    # Patients that arrived today (UTC)
    start_of_day = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    total_today = (await db.execute(
        select(func.count()).select_from(Patient).where(Patient.arrived_at >= start_of_day)
    )).scalar_one()

    return ok({
        "queue_size": queue_size,
        "critical_count": critical_count,
        "avg_wait_minutes": avg_wait,
        "beds_free": beds_free,
        "bed_occupancy_pct": occupancy,
        "total_patients_today": int(total_today),
        "on_shift_doctors": int(on_shift),
        "critical_alerts": high_acuity_alerts,
        "patients_by_level": patients_by_level,
    })


@router.get("/alerts")
async def alerts(db: AsyncSession = Depends(get_db)):
    """Generate live resource alerts from the current ER state."""
    waiting = await _waiting(db)
    beds = list((await db.execute(select(Bed))).scalars().all())
    on_shift = (await db.execute(
        select(func.count()).select_from(Doctor).where(Doctor.on_shift.is_(True))
    )).scalar_one()

    now_ms = int(time.time() * 1000)
    total_beds = len(beds)
    beds_free = sum(1 for b in beds if b.status == BedStatus.free)
    out: list[dict] = []

    def add(aid, title, message, severity, **extra):
        out.append({"id": aid, "title": title, "message": message,
                    "severity": severity, "timestamp": now_ms, **extra})

    # 1. Bed capacity
    if beds_free == 0:
        add("bed-cap", "ER beds at full capacity",
            f"0 of {total_beds} beds available. Divert non-critical arrivals.",
            "critical", actionLabel="View Capacity")
    elif beds_free <= 2:
        add("bed-cap", "Bed capacity critical",
            f"Only {beds_free} of {total_beds} beds available. Surge protocol recommended.",
            "urgent", actionLabel="View Capacity")

    # 2. High-acuity patients still waiting for a bed
    high = [p for p in waiting if p.high_acuity]
    if high:
        has_l1 = any(p.triage_level == 1 for p in high)
        longest = max(high, key=waiting_minutes)
        add("high-acuity", f"{len(high)} high-acuity patient(s) awaiting bed",
            f"Longest wait: {waiting_minutes(longest)} min ({longest.name}).",
            "critical" if has_l1 else "urgent", unit=longest.name)

    # 3. Staffing pressure
    if on_shift == 0:
        add("staffing", "No doctors on shift",
            "No on-shift physicians available for the current queue.", "critical")
    elif len(waiting) and len(waiting) / on_shift > 4:
        add("staffing", "Staffing below target",
            f"{len(waiting)} waiting vs {on_shift} on-shift MDs "
            f"({len(waiting) / on_shift:.1f} patients/MD).", "urgent")

    # 4. Long waits
    long_waits = [p for p in waiting if waiting_minutes(p) > 60]
    if long_waits:
        add("long-wait", f"{len(long_waits)} patient(s) waiting over 60 min",
            "Consider re-triage or fast-track for low-acuity cases.", "info")

    if not out:
        add("all-clear", "All systems nominal",
            "No active resource alerts. ER operating within capacity.", "info")

    return ok(out)


@router.get("/inflow")
async def inflow(db: AsyncSession = Depends(get_db)):
    """Patient arrivals over the last 24h in 8 three-hour buckets."""
    now = datetime.now(timezone.utc)
    window_start = now - timedelta(hours=24)
    patients = list((await db.execute(
        select(Patient).where(Patient.arrived_at >= window_start)
    )).scalars().all())

    buckets = [0] * 8  # oldest -> newest
    for p in patients:
        arrived = p.arrived_at
        if arrived.tzinfo is None:
            arrived = arrived.replace(tzinfo=timezone.utc)
        hrs_ago = (now - arrived).total_seconds() / 3600
        if 0 <= hrs_ago < 24:
            idx = 7 - int(hrs_ago // 3)
            buckets[min(7, max(0, idx))] += 1

    labels = [(now - timedelta(hours=(7 - i) * 3)).strftime("%H:%M") for i in range(8)]
    return ok({"values": buckets, "labels": labels, "total": len(patients)})


@router.get("/recommendations")
async def recommendations(db: AsyncSession = Depends(get_db)):
    """AI flow recommendations derived from the live ER state."""
    waiting = await _waiting(db)
    beds = list((await db.execute(select(Bed))).scalars().all())
    on_shift = (await db.execute(
        select(func.count()).select_from(Doctor).where(Doctor.on_shift.is_(True))
    )).scalar_one()

    beds_free = sum(1 for b in beds if b.status == BedStatus.free)
    high = [p for p in waiting if p.high_acuity]
    low = [p for p in waiting if (p.triage_level or 5) >= 4]
    recs: list[dict] = []

    if high:
        recs.append({
            "type": "priority", "title": "Prioritize bed assignment",
            "message": f"Assign beds to {len(high)} high-acuity patient(s) before low-acuity cases.",
        })
    if beds_free <= 3 and low:
        recs.append({
            "type": "redirect", "title": "Redirect flow",
            "message": f"Move {len(low)} low-acuity patient(s) to Observation to free trauma/ER beds.",
        })
    if on_shift and len(waiting) / max(1, on_shift) > 3:
        recs.append({
            "type": "shift", "title": "Shift adjustment",
            "message": f"Queue load {len(waiting) / on_shift:.1f}/MD — consider calling in an extra physician.",
        })
    if not recs:
        recs.append({
            "type": "ok", "title": "Flow optimal",
            "message": "Current allocation is balanced. No reallocation needed.",
        })
    return ok(recs)
