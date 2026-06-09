export type SeverityLevel = 1 | 2 | 3 | 4;

export interface Vitals {
  heartRate: number;
  spo2: number;
  bloodPressure: string;
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: 'M' | 'F' | 'NB';
  severity: SeverityLevel;
  waitingMinutes: number;
  vitals: Vitals;
  assignedDoctor?: string;
  arrivedAt: number;
  chiefComplaint?: string;
  displayId?: string;       // short human-friendly id (e.g. #ER-9923)
}

export type AlertSeverity = 'critical' | 'urgent' | 'info';

export interface Alert {
  id: string;
  title: string;
  message: string;
  severity: AlertSeverity;
  timestamp: number;
  actionLabel?: string;
  unit?: string;
  etaMinutes?: number;
}

export interface StaffSession {
  fullName: string;
  staffId: string;
  department: string;
  email: string;
}

export interface DashboardMetrics {
  totalPatients: number;
  bedOccupancy: number;
  availableDoctors: number;
  criticalAlerts: number;
  avgWaitTime: number;
  bedsAvailable: number;
  onShiftMDs: number;
  patientTrend: number;
}

export type SortOption = 'longest' | 'shortest' | 'recent';
export type SeverityFilter = 'all' | SeverityLevel;

export interface AuthFormData {
  fullName: string;
  staffId: string;
  department: string;
  email: string;
  password: string;
}

export interface AuthFormErrors {
  fullName?: string;
  staffId?: string;
  department?: string;
  email?: string;
  password?: string;
}
