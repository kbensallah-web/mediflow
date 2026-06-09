"""Standalone queue endpoints (alias of /api/patients/queue with extras)."""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..schemas.common import ok
from ..services import LEVEL_TO_LABEL, get_queue, patient_to_dict

router = APIRouter(prefix="/api/queue", tags=["queue"])


@router.get("")
async def list_queue(
    level: str | None = Query(None),
    sort: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
):
    patients = await get_queue(db, level=level, sort=sort)
    by_level: dict[str, int] = {label: 0 for label in LEVEL_TO_LABEL.values()}
    for p in patients:
        label = LEVEL_TO_LABEL.get(p.triage_level or 5, "Routine")
        by_level[label] += 1

    return ok(
        {
            "queue": [patient_to_dict(p) for p in patients],
            "count": len(patients),
            "by_level": by_level,
        },
        f"{len(patients)} patients in queue",
    )
