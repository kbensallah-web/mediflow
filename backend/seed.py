"""
Seed the MediFlow database with beds, doctors, and AI-triaged patients.

Run from the mediflow-app/ directory:
    python -m backend.seed
"""
import asyncio
from datetime import datetime, timedelta, timezone

from sqlalchemy import delete, select

from .database import AsyncSessionLocal, Base, engine
from .ml_loader import predict_triage
from .models import Bed, Doctor, Patient, TriageLog
from .models.enums import BedStatus, PatientStatus

# ── Static fixtures ─────────────────────────────────────────────────────────
BEDS = [
    ("ER-01", "Trauma Bay"), ("ER-02", "Trauma Bay"), ("ER-03", "Trauma Bay"),
    ("ER-04", "General ER"), ("ER-05", "General ER"), ("ER-06", "General ER"),
    ("ER-07", "General ER"), ("ER-08", "Observation"), ("ER-09", "Observation"),
    ("ER-10", "Observation"),
]

DOCTORS = [
    ("Dr. Aris Chen", "Emergency Medicine"),
    ("Dr. Maria Santos", "Cardiology"),
    ("Dr. James Wilson", "Trauma Surgery"),
    ("Dr. Elena Park", "Internal Medicine"),
    ("Dr. Robert Kim", "Pulmonology"),
]

# (name, age, gender, arrival_mode, chief_complaint, hr, sbp, dbp, spo2, rr, temp, cc_flags)
PATIENTS = [
    ("CHEN, MICHAEL", 62, "Male", "Ambulance", "Chest pain + dyspnea",
     124, 88, 55, 89, 26, 38.4, {"cc_chestpain": 1, "cc_shortnessofbreath": 1}),
    ("VALENTINE, SAM", 8, "Male", "Ambulance", "Unresponsive, low sats",
     138, 90, 60, 91, 30, 37.0, {"cc_unresponsive": 1}),
    ("RODRIGUEZ, ANA", 28, "Female", "Walk-In", "Severe abdominal pain",
     102, 118, 76, 98, 18, 37.6, {"cc_abdominalpain": 1}),
    ("OKONKWO, ADAEZE", 34, "Female", "Walk-In", "Migraine + vomiting",
     95, 130, 85, 96, 17, 37.2, {"cc_headache": 1}),
    ("PATEL, RAJ", 71, "Male", "Ambulance", "Altered mental status",
     88, 140, 88, 97, 16, 36.8, {"cc_alteredmentalstatus": 1, "cc_weakness": 1}),
    ("SMYTHE, JORDAN", 45, "Female", "Walk-In", "Ankle injury",
     74, 122, 80, 99, 14, 36.6, {"cc_anklepain": 1}),
    ("THOMPSON, LISA", 52, "Female", "Walk-In", "Back pain",
     78, 128, 82, 98, 15, 36.9, {"cc_backpain": 1}),
    ("GARCIA, CARLOS", 19, "Male", "Walk-In", "Sore throat",
     70, 118, 74, 99, 14, 37.1, {"cc_sorethroat": 1}),
]


async def ensure_schema() -> None:
    """Create tables if they don't exist (no-op when Alembic already ran)."""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)


async def seed() -> None:
    async with AsyncSessionLocal() as db:
        # Idempotent: clear existing rows
        await db.execute(delete(TriageLog))
        await db.execute(delete(Patient))
        await db.execute(delete(Bed))
        await db.execute(delete(Doctor))
        await db.commit()

        # Beds
        beds = [Bed(bed_number=n, ward=w, status=BedStatus.free) for n, w in BEDS]
        db.add_all(beds)

        # Doctors (on shift now, ending in 8h)
        now = datetime.now(timezone.utc)
        doctors = [
            Doctor(name=n, specialty=s, on_shift=True,
                   shift_start=now - timedelta(hours=2),
                   shift_end=now + timedelta(hours=6), patients_assigned=0)
            for n, s in DOCTORS
        ]
        db.add_all(doctors)
        await db.flush()

        # Patients — triaged by the real ML model
        for i, (name, age, gender, mode, cc, hr, sbp, dbp, spo2, rr, temp, flags) in enumerate(PATIENTS):
            payload = {
                "age": age, "gender": 1 if gender == "Female" else 0,
                "arrival_mode": mode, "hr": hr, "sbp": sbp, "dbp": dbp,
                "spo2": spo2, "rr": rr, "temp": temp, **flags,
            }
            try:
                r = predict_triage(payload)
            except Exception as exc:
                print(f"  ⚠️  triage failed for {name}: {exc}")
                r = {"triage_level": 3, "triage_label": "Moderate", "confidence": 0.0,
                     "los_hours": 3.0, "high_acuity": False, "high_acuity_confidence": 0.0}

            patient = Patient(
                name=name, age=age, gender=gender, arrival_mode=mode,
                chief_complaint=cc, hr=hr, sbp=sbp, dbp=dbp, spo2=spo2, rr=rr,
                temperature=temp, cc_flags=flags,
                triage_level=r["triage_level"], triage_label=r["triage_label"],
                confidence=r["confidence"], high_acuity=r.get("high_acuity", False),
                high_acuity_confidence=r.get("high_acuity_confidence"),
                los_hours=r.get("los_hours"),
                status=PatientStatus.waiting,
                arrived_at=now - timedelta(minutes=(len(PATIENTS) - i) * 7),
            )
            db.add(patient)
            await db.flush()
            db.add(TriageLog(patient_id=patient.id, triage_level=r["triage_level"],
                             confidence=r["confidence"], high_acuity=r.get("high_acuity", False)))
            print(f"  ✓ {name:<22} → L{r['triage_level']} {r['triage_label']:<12}"
                  f" (conf {r['confidence']:.2f}, high_acuity={r.get('high_acuity')})")

        await db.commit()

        # Summary
        n_p = (await db.execute(select(Patient))).scalars().all()
        n_b = (await db.execute(select(Bed))).scalars().all()
        n_d = (await db.execute(select(Doctor))).scalars().all()
        print(f"\n✅ Seeded {len(n_b)} beds, {len(n_d)} doctors, {len(n_p)} patients.")


async def main() -> None:
    print("🌱 Seeding MediFlow database...")
    await ensure_schema()
    await seed()
    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
