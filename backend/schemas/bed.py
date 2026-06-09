"""Pydantic v2 schemas for beds."""
import uuid

from pydantic import BaseModel, ConfigDict

from ..models.enums import BedStatus


class BedStatusUpdate(BaseModel):
    status: BedStatus


class BedOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    bed_number: str
    ward: str
    status: BedStatus
    current_patient_id: uuid.UUID | None
    current_patient_name: str | None = None
