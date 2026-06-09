"""Pydantic v2 schemas for patients."""
import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from ..models.enums import PatientStatus


class PatientIntake(BaseModel):
    """Payload from the triage intake form."""
    name: str = Field(..., min_length=1, max_length=120)
    age: int = Field(..., ge=0, le=130)
    gender: str = Field("Male", description="Male / Female / etc.")
    arrival_mode: str = Field("Walk-In", description="Walk-In / Ambulance / Transfer")
    chief_complaint: str | None = None

    # Vitals
    hr: float | None = Field(None, description="Heart rate (bpm)")
    sbp: float | None = Field(None, description="Systolic BP (mmHg)")
    dbp: float | None = Field(None, description="Diastolic BP (mmHg)")
    spo2: float | None = Field(None, description="Oxygen saturation (%)")
    rr: float | None = Field(None, description="Respiratory rate")
    temperature: float | None = Field(None, description="Temperature (°C)")

    # Optional chief-complaint flags, e.g. {"cc_chestpain": 1}
    cc_flags: dict[str, int] = Field(default_factory=dict)


class TriageResult(BaseModel):
    triage_level: int
    triage_label: str
    confidence: float
    los_hours: float
    high_acuity: bool
    high_acuity_confidence: float | None = None


class PatientAssign(BaseModel):
    doctor_id: uuid.UUID
    bed_id: uuid.UUID


class PatientOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    age: int
    gender: str
    arrival_mode: str
    chief_complaint: str | None

    hr: float | None
    sbp: float | None
    dbp: float | None
    spo2: float | None
    rr: float | None
    temperature: float | None
    cc_flags: dict

    triage_level: int | None
    triage_label: str | None
    confidence: float | None
    high_acuity: bool
    high_acuity_confidence: float | None
    los_hours: float | None

    status: PatientStatus
    assigned_doctor_id: uuid.UUID | None
    bed_id: uuid.UUID | None
    arrived_at: datetime
    updated_at: datetime
    waiting_minutes: int | None = None
