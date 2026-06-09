"""Pydantic v2 schemas for doctors."""
import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class DoctorOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    specialty: str
    on_shift: bool
    shift_start: datetime | None
    shift_end: datetime | None
    patients_assigned: int
