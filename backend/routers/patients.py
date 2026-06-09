"""Patient CRUD, AI triage intake, queue, assign, discharge."""
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..ml_loader import predict_triage
from ..models import Bed, Doctor, Patient, TriageLog
from ..models.enums import BedStatus, PatientStatus
from ..schemas.common import ok
from ..schemas.patient import PatientAssign, PatientIntake
from ..services import build_triage_input, get_queue, patient_to_dict
from ..websocket import manager

router = APIRouter(prefix="/api/patients", tags=["patients"])


async def _broadcast_queue(db: AsyncSession, event: str) -> None:
    patients = await get_queue(db)
    await manager.broadcast(event, {"queue": [patient_to_dict(p) for p in patients]})


@router.post("/intake")
async def intake(payload: PatientIntake, db: AsyncSession = Depends(get_db)):
    """Register an arrival, run AI triage, persist, broadcast the new queue."""
    triage_input = build_triage_input(payload)
    try:
        result = predict_triage(triage_input)
    except Exception as exc:  # model failure must not 500 silently
        raise HTTPException(status_code=503, detail=f"Triage model error: {exc}")

    patient = Patient(
        name=payload.name,
        age=payload.age,
        gender=payload.gender,
        arrival_mode=payload.arrival_mode,
        chief_complaint=payload.chief_complaint,
        hr=payload.hr, sbp=payload.sbp, dbp=payload.dbp,
        spo2=payload.spo2, rr=payload.rr, temperature=payload.temperature,
        cc_flags=payload.cc_flags or {},
        triage_level=result["triage_level"],
        triage_label=result["triage_label"],
        confidence=result["confidence"],
        high_acuity=result.get("high_acuity", False),
        high_acuity_confidence=result.get("high_acuity_confidence"),
        los_hours=result.get("los_hours"),
        status=PatientStatus.waiting,
    )
    db.add(patient)
    await db.flush()  # assign PK

    db.add(TriageLog(
        patient_id=patient.id,
        triage_level=result["triage_level"],
        confidence=result["confidence"],
        high_acuity=result.get("high_acuity", False),
    ))
    await db.flush()
    await db.refresh(patient)

    await _broadcast_queue(db, "queue_update")
    return ok(patient_to_dict(patient), "Patient triaged and added to queue")


@router.get("/queue")
async def queue(
    level: str | None = Query(None, description="Critical/Urgent/... or 1-5"),
    sort: str | None = Query(None, description="longest_wait|shortest_wait|recent"),
    db: AsyncSession = Depends(get_db),
):
    patients = await get_queue(db, level=level, sort=sort)
    return ok([patient_to_dict(p) for p in patients], f"{len(patients)} waiting patients")


@router.get("/{patient_id}")
async def get_patient(patient_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    patient = await db.get(Patient, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return ok(patient_to_dict(patient))


@router.patch("/{patient_id}/assign")
async def assign(patient_id: uuid.UUID, body: PatientAssign,
                 db: AsyncSession = Depends(get_db)):
    """Assign a doctor + bed, move patient to in_treatment, occupy the bed."""
    patient = await db.get(Patient, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    doctor = await db.get(Doctor, body.doctor_id)
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")

    bed = await db.get(Bed, body.bed_id)
    if not bed:
        raise HTTPException(status_code=404, detail="Bed not found")
    if bed.status == BedStatus.occupied and bed.current_patient_id != patient.id:
        raise HTTPException(status_code=409, detail="Bed is already occupied")

    patient.assigned_doctor_id = doctor.id
    patient.bed_id = bed.id
    patient.status = PatientStatus.in_treatment

    bed.status = BedStatus.occupied
    bed.current_patient_id = patient.id
    doctor.patients_assigned = (doctor.patients_assigned or 0) + 1

    await db.flush()
    await db.refresh(patient)
    await _broadcast_queue(db, "queue_update")
    return ok(patient_to_dict(patient), "Patient assigned to doctor and bed")


@router.patch("/{patient_id}/discharge")
async def discharge(patient_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    """Discharge a patient and free their bed."""
    patient = await db.get(Patient, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    if patient.bed_id:
        bed = await db.get(Bed, patient.bed_id)
        if bed:
            bed.status = BedStatus.free
            bed.current_patient_id = None

    if patient.assigned_doctor_id:
        doctor = await db.get(Doctor, patient.assigned_doctor_id)
        if doctor and doctor.patients_assigned:
            doctor.patients_assigned = max(0, doctor.patients_assigned - 1)

    patient.status = PatientStatus.discharged
    patient.bed_id = None

    await db.flush()
    await db.refresh(patient)
    await _broadcast_queue(db, "queue_update")
    return ok(patient_to_dict(patient), "Patient discharged, bed freed")
