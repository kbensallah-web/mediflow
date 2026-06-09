"""ORM models package. Importing this registers all tables on Base.metadata."""
from .bed import Bed
from .doctor import Doctor
from .enums import BedStatus, PatientStatus
from .patient import Patient
from .triage_log import TriageLog

__all__ = ["Bed", "Doctor", "Patient", "TriageLog", "BedStatus", "PatientStatus"]
