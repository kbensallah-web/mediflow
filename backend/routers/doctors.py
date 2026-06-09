"""Doctor shift endpoints."""
from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..models import Doctor
from ..schemas.common import ok
from ..schemas.doctor import DoctorOut

router = APIRouter(prefix="/api/doctors", tags=["doctors"])


@router.get("/shifts")
async def on_shift(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Doctor).where(Doctor.on_shift.is_(True)).order_by(Doctor.name)
    )
    doctors = list(result.scalars().all())
    data = [DoctorOut.model_validate(d).model_dump(mode="json") for d in doctors]
    return ok(data, f"{len(data)} doctors on shift")


@router.get("")
async def all_doctors(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Doctor).order_by(Doctor.name))
    doctors = list(result.scalars().all())
    data = [DoctorOut.model_validate(d).model_dump(mode="json") for d in doctors]
    return ok(data, f"{len(data)} doctors")
