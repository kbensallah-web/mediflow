"""Shared response envelope + dashboard schema."""
from typing import Any

from pydantic import BaseModel


class Envelope(BaseModel):
    success: bool = True
    data: Any = None
    message: str = ""


def ok(data: Any = None, message: str = "") -> dict:
    return {"success": True, "data": data, "message": message}


def fail(message: str, data: Any = None) -> dict:
    return {"success": False, "data": data, "message": message}


class DashboardStats(BaseModel):
    queue_size: int
    critical_count: int
    avg_wait_minutes: float
    beds_free: int
    bed_occupancy_pct: float
    total_patients_today: int
    on_shift_doctors: int
    critical_alerts: int
    patients_by_level: dict[str, int]
