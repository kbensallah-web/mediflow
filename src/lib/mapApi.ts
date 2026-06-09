/* Map backend API shapes → the frontend's existing domain types. */
import type { ApiPatient, ApiDashboard, ApiAlert } from '@/lib/api';
import { DOCTOR_NAMES } from '@/lib/api';
import type { Patient, DashboardMetrics, Alert, SeverityLevel } from '@/types';

/* Backend ESI 1..5 → frontend severity 1..4 (Routine 5 folds into 4). */
function toSeverity(level: number | null): SeverityLevel {
  const l = level ?? 3;
  return (l >= 4 ? 4 : l) as SeverityLevel;
}

function toGender(g: string): Patient['gender'] {
  const s = (g || '').toLowerCase();
  if (s.startsWith('m')) return 'M';
  if (s.startsWith('f')) return 'F';
  return 'NB';
}

export function mapApiPatient(p: ApiPatient): Patient {
  const sbp = p.sbp ?? 120;
  const dbp = p.dbp ?? 80;
  // Short, human-friendly id from the UUID (e.g. #ER-9F3A)
  const shortId = `#ER-${p.id.replace(/[^a-z0-9]/gi, '').slice(0, 4).toUpperCase()}`;
  return {
    id: p.id,
    displayId: shortId,
    name: p.name,
    age: p.age,
    gender: toGender(p.gender),
    severity: toSeverity(p.triage_level),
    waitingMinutes: p.waiting_minutes ?? 0,
    vitals: {
      heartRate: Math.round(p.hr ?? 75),
      spo2: Math.round(p.spo2 ?? 98),
      bloodPressure: `${Math.round(sbp)}/${Math.round(dbp)}`,
    },
    assignedDoctor: p.assigned_doctor_id
      ? DOCTOR_NAMES[p.assigned_doctor_id] ?? 'Assigned'
      : undefined,
    arrivedAt: Date.parse(p.arrived_at) || Date.now(),
    chiefComplaint: p.chief_complaint ?? undefined,
  };
}

export function mapApiAlert(a: ApiAlert): Alert {
  return {
    id: a.id,
    title: a.title,
    message: a.message,
    severity: a.severity,
    timestamp: a.timestamp,
    actionLabel: a.actionLabel,
    unit: a.unit,
  };
}

export function mapApiMetrics(d: ApiDashboard): DashboardMetrics {
  return {
    totalPatients: d.total_patients_today,
    bedOccupancy: Math.round(d.bed_occupancy_pct),
    availableDoctors: d.on_shift_doctors,
    criticalAlerts: d.critical_alerts,
    avgWaitTime: Math.round(d.avg_wait_minutes),
    bedsAvailable: d.beds_free,
    onShiftMDs: d.on_shift_doctors,
    patientTrend: 0,
  };
}
