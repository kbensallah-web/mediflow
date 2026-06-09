"""Shared enums for ORM models and schemas."""
import enum


class PatientStatus(str, enum.Enum):
    waiting = "waiting"
    in_treatment = "in_treatment"
    discharged = "discharged"


class BedStatus(str, enum.Enum):
    free = "free"
    occupied = "occupied"
    cleaning = "cleaning"
