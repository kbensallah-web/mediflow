import { useEffect, useRef } from 'react';
import { useMedFlow } from '@/context/MedFlowContext';
import { INCOMING_PATIENT_NAMES } from '@/data/mockData';
import { generatePatientId } from '@/lib/utils';
import type { Patient, Alert } from '@/types';

function randomVitals() {
  const hr = Math.floor(60 + Math.random() * 80);
  const spo2 = Math.floor(88 + Math.random() * 12);
  const sys = Math.floor(100 + Math.random() * 50);
  const dia = Math.floor(60 + Math.random() * 30);
  return { heartRate: hr, spo2, bloodPressure: `${sys}/${dia}` };
}

function createRandomPatient(): Patient {
  const name = INCOMING_PATIENT_NAMES[Math.floor(Math.random() * INCOMING_PATIENT_NAMES.length)];
  const severity = (Math.random() < 0.15 ? 1 : Math.random() < 0.35 ? 2 : Math.random() < 0.7 ? 3 : 4) as Patient['severity'];
  const genders: Patient['gender'][] = ['M', 'F', 'NB'];
  return {
    id: generatePatientId(),
    name,
    age: Math.floor(5 + Math.random() * 75),
    gender: genders[Math.floor(Math.random() * genders.length)],
    severity,
    waitingMinutes: 0,
    vitals: randomVitals(),
    arrivedAt: Date.now(),
  };
}

const ALERT_TEMPLATES: Omit<Alert, 'id' | 'timestamp'>[] = [
  {
    title: 'Bed shortage in Trauma Bay',
    message: 'Only 1 trauma bay available. Divert non-critical cases.',
    severity: 'urgent',
  },
  {
    title: 'Staffing alert: Night shift',
    message: '2 nurses below minimum staffing for Zone B.',
    severity: 'info',
  },
  {
    title: 'Code Blue - Ward 3',
    message: 'Rapid response team dispatched. ETA 3 minutes.',
    severity: 'critical',
    actionLabel: 'Acknowledge',
  },
];

export function useSimulation() {
  const { state, dispatch } = useMedFlow();
  const patientsRef = useRef(state.patients);
  patientsRef.current = state.patients;

  useEffect(() => {
    // When connected to the live backend, the WebSocket drives the data —
    // don't run the mock simulation timers.
    if (state.live) return;

    const waitTimer = setInterval(() => {
      dispatch({ type: 'TICK_WAITING' });
    }, 60_000);

    const fastTick = setInterval(() => {
      dispatch({ type: 'UPDATE_ALERT_ETA' });
    }, 30_000);

    const patientTimer = setInterval(() => {
      if (patientsRef.current.length < 20 && Math.random() < 0.6) {
        dispatch({ type: 'ADD_PATIENT', payload: createRandomPatient() });
      }
    }, 25_000);

    const priorityTimer = setInterval(() => {
      const patients = patientsRef.current;
      if (patients.length > 0 && Math.random() < 0.3) {
        const stable = patients.filter((p) => p.severity >= 3);
        if (stable.length > 0) {
          const patient = stable[Math.floor(Math.random() * stable.length)];
          dispatch({ type: 'OVERRIDE_PRIORITY', payload: patient.id });
        }
      }
    }, 45_000);

    const alertTimer = setInterval(() => {
      if (Math.random() < 0.4) {
        const template = ALERT_TEMPLATES[Math.floor(Math.random() * ALERT_TEMPLATES.length)];
        dispatch({
          type: 'ADD_ALERT',
          payload: {
            ...template,
            id: `alert-${Date.now()}`,
            timestamp: Date.now(),
          },
        });
      }
    }, 40_000);

    const metricsTimer = setInterval(() => {
      dispatch({ type: 'UPDATE_METRICS' });
    }, 90_000);

    return () => {
      clearInterval(waitTimer);
      clearInterval(fastTick);
      clearInterval(patientTimer);
      clearInterval(priorityTimer);
      clearInterval(alertTimer);
      clearInterval(metricsTimer);
    };
  }, [dispatch, state.live]);
}
