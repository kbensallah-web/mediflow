"""Patient ORM model."""
import uuid
from datetime import datetime

from sqlalchemy import (
    Boolean, DateTime, Enum, Float, ForeignKey, Integer, String, func,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..database import Base
from .enums import PatientStatus


class Patient(Base):
    __tablename__ = "patients"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )

    # Demographics
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    age: Mapped[int] = mapped_column(Integer, nullable=False)
    gender: Mapped[str] = mapped_column(String(16), nullable=False)
    arrival_mode: Mapped[str] = mapped_column(String(32), default="Walk-In")
    chief_complaint: Mapped[str | None] = mapped_column(String(255), nullable=True)

    # Vitals
    hr: Mapped[float | None] = mapped_column(Float, nullable=True)
    sbp: Mapped[float | None] = mapped_column(Float, nullable=True)
    dbp: Mapped[float | None] = mapped_column(Float, nullable=True)
    spo2: Mapped[float | None] = mapped_column(Float, nullable=True)
    rr: Mapped[float | None] = mapped_column(Float, nullable=True)
    temperature: Mapped[float | None] = mapped_column(Float, nullable=True)

    # All cc_* binary flags sent to the model, stored as JSON
    cc_flags: Mapped[dict] = mapped_column(JSONB, default=dict)

    # AI triage result
    triage_level: Mapped[int | None] = mapped_column(Integer, nullable=True)
    triage_label: Mapped[str | None] = mapped_column(String(32), nullable=True)
    confidence: Mapped[float | None] = mapped_column(Float, nullable=True)
    high_acuity: Mapped[bool] = mapped_column(Boolean, default=False)
    high_acuity_confidence: Mapped[float | None] = mapped_column(Float, nullable=True)
    los_hours: Mapped[float | None] = mapped_column(Float, nullable=True)

    # Workflow
    status: Mapped[PatientStatus] = mapped_column(
        Enum(PatientStatus, name="patient_status"),
        default=PatientStatus.waiting,
        nullable=False,
    )
    assigned_doctor_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("doctors.id", ondelete="SET NULL"), nullable=True
    )
    bed_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("beds.id", ondelete="SET NULL"), nullable=True
    )

    arrived_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    # Relationships
    doctor = relationship(
        "Doctor", back_populates="patients", foreign_keys=[assigned_doctor_id]
    )
    bed = relationship(
        "Bed", back_populates="patient",
        foreign_keys=[bed_id], uselist=False,
    )
    triage_logs = relationship(
        "TriageLog", back_populates="patient", cascade="all, delete-orphan"
    )
