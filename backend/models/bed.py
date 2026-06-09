"""Bed ORM model."""
import uuid

from sqlalchemy import Enum, ForeignKey, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..database import Base
from .enums import BedStatus


class Bed(Base):
    __tablename__ = "beds"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    bed_number: Mapped[str] = mapped_column(String(16), unique=True, nullable=False)
    ward: Mapped[str] = mapped_column(String(64), nullable=False)
    status: Mapped[BedStatus] = mapped_column(
        Enum(BedStatus, name="bed_status"), default=BedStatus.free, nullable=False
    )

    # FK -> patients.id. use_alter avoids a circular CREATE-table dependency
    # with patients.bed_id (each table references the other).
    current_patient_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("patients.id", ondelete="SET NULL", use_alter=True,
                   name="fk_beds_current_patient"),
        nullable=True,
    )

    # Relationship back to the patient occupying this bed
    patient = relationship(
        "Patient", back_populates="bed",
        foreign_keys="Patient.bed_id", uselist=False,
    )
