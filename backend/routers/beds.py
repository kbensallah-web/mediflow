"""Bed listing + status management."""
import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..models import Bed, Patient
from ..models.enums import BedStatus
from ..schemas.bed import BedStatusUpdate
from ..schemas.common import ok
from ..websocket import manager

router = APIRouter(prefix="/api/beds", tags=["beds"])


def _bed_to_dict(bed: Bed, patient_name: str | None) -> dict:
    return {
        "id": str(bed.id),
        "bed_number": bed.bed_number,
        "ward": bed.ward,
        "status": bed.status.value if isinstance(bed.status, BedStatus) else bed.status,
        "current_patient_id": str(bed.current_patient_id) if bed.current_patient_id else None,
        "current_patient_name": patient_name,
    }


@router.get("")
async def list_beds(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Bed).order_by(Bed.bed_number))
    beds = list(result.scalars().all())

    out = []
    for bed in beds:
        name = None
        if bed.current_patient_id:
            patient = await db.get(Patient, bed.current_patient_id)
            name = patient.name if patient else None
        out.append(_bed_to_dict(bed, name))
    return ok(out, f"{len(out)} beds")


@router.patch("/{bed_id}/status")
async def update_status(bed_id: uuid.UUID, body: BedStatusUpdate,
                        db: AsyncSession = Depends(get_db)):
    bed = await db.get(Bed, bed_id)
    if not bed:
        raise HTTPException(status_code=404, detail="Bed not found")

    bed.status = body.status
    if body.status == BedStatus.free:
        bed.current_patient_id = None

    await db.flush()
    await db.refresh(bed)
    await manager.broadcast("bed_update", _bed_to_dict(bed, None))
    return ok(_bed_to_dict(bed, None), f"Bed {bed.bed_number} set to {body.status.value}")
