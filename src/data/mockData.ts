import type { Patient, Alert, DashboardMetrics } from '@/types';

export const INITIAL_PATIENTS: Patient[] = [
  {
    id: '#ER-9923',
    name: 'CHEN, MICHAEL',
    age: 62,
    gender: 'M',
    severity: 1,
    waitingMinutes: 4,
    vitals: { heartRate: 112, spo2: 89, bloodPressure: '145/95' },
    arrivedAt: Date.now() - 4 * 60_000,
  },
  {
    id: '#ER-9941',
    name: 'RODRIGUEZ, ANA',
    age: 28,
    gender: 'F',
    severity: 2,
    waitingMinutes: 22,
    vitals: { heartRate: 82, spo2: 98, bloodPressure: '118/76' },
    arrivedAt: Date.now() - 22 * 60_000,
  },
  {
    id: '#ER-9910',
    name: 'SMYTHE, JORDAN',
    age: 45,
    gender: 'NB',
    severity: 3,
    waitingMinutes: 54,
    vitals: { heartRate: 74, spo2: 99, bloodPressure: '122/80' },
    arrivedAt: Date.now() - 54 * 60_000,
  },
  {
    id: '#ER-9988',
    name: 'VALENTINE, SAM',
    age: 8,
    gender: 'M',
    severity: 1,
    waitingMinutes: 2,
    vitals: { heartRate: 138, spo2: 91, bloodPressure: '90/60' },
    arrivedAt: Date.now() - 2 * 60_000,
  },
  {
    id: '#ER-9955',
    name: 'OKONKWO, ADAEZE',
    age: 34,
    gender: 'F',
    severity: 2,
    waitingMinutes: 15,
    vitals: { heartRate: 95, spo2: 96, bloodPressure: '130/85' },
    arrivedAt: Date.now() - 15 * 60_000,
  },
  {
    id: '#ER-9901',
    name: 'PATEL, RAJ',
    age: 71,
    gender: 'M',
    severity: 3,
    waitingMinutes: 38,
    vitals: { heartRate: 68, spo2: 97, bloodPressure: '140/88' },
    arrivedAt: Date.now() - 38 * 60_000,
  },
];

export const INITIAL_ALERTS: Alert[] = [
  {
    id: 'alert-1',
    title: 'ICU capacity shortage',
    message: 'Critical shortfall predicted in 2h. Surge protocol recommended.',
    severity: 'critical',
    timestamp: Date.now(),
    actionLabel: 'View Surge Plan',
  },
  {
    id: 'alert-2',
    title: 'Incoming: Cardiac Arrest',
    message: 'ETA: 4 minutes. Resuscitation Bay 1 prep initiated.',
    severity: 'urgent',
    timestamp: Date.now(),
    unit: 'ALS-402',
    etaMinutes: 4,
  },
];

export const INITIAL_METRICS: DashboardMetrics = {
  totalPatients: 32,
  bedOccupancy: 88,
  availableDoctors: 4,
  criticalAlerts: 2,
  avgWaitTime: 18,
  bedsAvailable: 8,
  onShiftMDs: 12,
  patientTrend: 12,
};

export const AVAILABLE_DOCTORS = [
  'Dr. Aris Chen',
  'Dr. Maria Santos',
  'Dr. James Wilson',
  'Dr. Elena Park',
  'Dr. Robert Kim',
];

export const INCOMING_PATIENT_NAMES = [
  'THOMPSON, LISA',
  'GARCIA, CARLOS',
  'NGUYEN, MINH',
  'WILLIAMS, TERRY',
  'BROWN, ALEX',
  'DAVIS, KIM',
  'MARTINEZ, SOFIA',
  'ANDERSON, JAKE',
];

export const INFLOW_CHART_DATA = [20, 35, 45, 80, 95, 70, 40, 30];
