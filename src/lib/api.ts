/* ─────────────────────────────────────────────────────────────────────────
 * Typed client for the MediFlow FastAPI backend.
 * Base URL comes from VITE_API_BASE (defaults to http://localhost:8000).
 * ───────────────────────────────────────────────────────────────────────── */

export const API_BASE =
  (import.meta.env.VITE_API_BASE as string | undefined)?.replace(/\/$/, '') ||
  'http://localhost:8000';

export const WS_URL =
  (import.meta.env.VITE_WS_URL as string | undefined) ||
  API_BASE.replace(/^http/, 'ws') + '/ws/queue';

/* Backend response envelope: { success, data, message } */
interface Envelope<T> {
  success: boolean;
  data: T;
  message: string;
}

export interface ApiPatient {
  id: string;
  name: string;
  age: number;
  gender: string;
  arrival_mode: string;
  chief_complaint: string | null;
  hr: number | null;
  sbp: number | null;
  dbp: number | null;
  spo2: number | null;
  rr: number | null;
  temperature: number | null;
  cc_flags: Record<string, number>;
  triage_level: number | null;
  triage_label: string | null;
  confidence: number | null;
  high_acuity: boolean;
  high_acuity_confidence: number | null;
  los_hours: number | null;
  status: 'waiting' | 'in_treatment' | 'discharged';
  assigned_doctor_id: string | null;
  bed_id: string | null;
  arrived_at: string;
  updated_at: string;
  waiting_minutes: number | null;
}

export interface ApiDoctor {
  id: string;
  name: string;
  specialty: string;
  on_shift: boolean;
  patients_assigned: number;
}

export interface ApiBed {
  id: string;
  bed_number: string;
  ward: string;
  status: 'free' | 'occupied' | 'cleaning';
  current_patient_id: string | null;
  current_patient_name: string | null;
}

export interface ApiDashboard {
  queue_size: number;
  critical_count: number;
  avg_wait_minutes: number;
  beds_free: number;
  bed_occupancy_pct: number;
  total_patients_today: number;
  on_shift_doctors: number;
  critical_alerts: number;
  patients_by_level: Record<string, number>;
}

export interface ApiAlert {
  id: string;
  title: string;
  message: string;
  severity: 'critical' | 'urgent' | 'info';
  timestamp: number;
  actionLabel?: string;
  unit?: string;
}

export interface ApiInflow {
  values: number[];
  labels: string[];
  total: number;
}

export interface ApiRecommendation {
  type: string;
  title: string;
  message: string;
}

export interface IntakePayload {
  name: string;
  age: number;
  gender: string;          // "Male" | "Female"
  arrival_mode: string;    // "Walk-In" | "Ambulance" | "Transfer"
  chief_complaint?: string;
  hr?: number | null;
  sbp?: number | null;
  dbp?: number | null;
  spo2?: number | null;
  rr?: number | null;
  temperature?: number | null;
  cc_flags?: Record<string, number>;
}

/* Module-level cache: doctor id → display name (populated by getDoctors). */
export const DOCTOR_NAMES: Record<string, string> = {};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  const body = (await res.json()) as Envelope<T>;
  if (!res.ok || !body.success) {
    throw new Error(body.message || `Request failed: ${res.status}`);
  }
  return body.data;
}

export const api = {
  health: () => request<{ status: string }>(`/api/health`),

  getQueue: (level?: string, sort?: string) => {
    const qs = new URLSearchParams();
    if (level && level !== 'all') qs.set('level', level);
    if (sort) qs.set('sort', sort);
    const suffix = qs.toString() ? `?${qs}` : '';
    return request<ApiPatient[]>(`/api/patients/queue${suffix}`);
  },

  intake: (payload: IntakePayload) =>
    request<ApiPatient>(`/api/patients/intake`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  assign: (patientId: string, doctorId: string, bedId: string) =>
    request<ApiPatient>(`/api/patients/${patientId}/assign`, {
      method: 'PATCH',
      body: JSON.stringify({ doctor_id: doctorId, bed_id: bedId }),
    }),

  discharge: (patientId: string) =>
    request<ApiPatient>(`/api/patients/${patientId}/discharge`, {
      method: 'PATCH',
    }),

  dashboard: () => request<ApiDashboard>(`/api/dashboard/stats`),

  getAlerts: () => request<ApiAlert[]>(`/api/dashboard/alerts`),

  getInflow: () => request<ApiInflow>(`/api/dashboard/inflow`),

  getRecommendations: () => request<ApiRecommendation[]>(`/api/dashboard/recommendations`),

  getBeds: () => request<ApiBed[]>(`/api/beds`),

  getDoctors: async () => {
    const docs = await request<ApiDoctor[]>(`/api/doctors/shifts`);
    for (const d of docs) DOCTOR_NAMES[d.id] = d.name;
    return docs;
  },
};
