import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type Dispatch,
  type ReactNode,
} from 'react';
import type {
  Patient,
  Alert,
  StaffSession,
  DashboardMetrics,
  SortOption,
  SeverityFilter,
  AuthFormData,
} from '@/types';
import {
  INITIAL_PATIENTS,
  INITIAL_ALERTS,
  INITIAL_METRICS,
  AVAILABLE_DOCTORS,
} from '@/data/mockData';
import { sortPatients, filterPatients, getNextSeverity, computeAvgWaitTime, countCritical } from '@/lib/queue';
import { generatePatientId } from '@/lib/utils';
import { api, WS_URL, type IntakePayload } from '@/lib/api';
import { mapApiPatient, mapApiMetrics, mapApiAlert } from '@/lib/mapApi';

interface MedFlowState {
  patients: Patient[];
  alerts: Alert[];
  metrics: DashboardMetrics;
  session: StaffSession | null;
  search: string;
  severityFilter: SeverityFilter;
  sortOption: SortOption;
  loadingActions: Record<string, boolean>;
  isRefreshing: boolean;
  live: boolean;            // true once connected to the FastAPI backend
}

type Action =
  | { type: 'SET_SEARCH'; payload: string }
  | { type: 'SET_SEVERITY_FILTER'; payload: SeverityFilter }
  | { type: 'SET_SORT'; payload: SortOption }
  | { type: 'TICK_WAITING' }
  | { type: 'ADD_PATIENT'; payload: Patient }
  | { type: 'REMOVE_PATIENT'; payload: string }
  | { type: 'ASSIGN_DOCTOR'; payload: { patientId: string; doctor: string } }
  | { type: 'OVERRIDE_PRIORITY'; payload: string }
  | { type: 'SET_LOADING'; payload: { id: string; loading: boolean } }
  | { type: 'ADD_ALERT'; payload: Alert }
  | { type: 'DISMISS_ALERT'; payload: string }
  | { type: 'UPDATE_ALERT_ETA' }
  | { type: 'UPDATE_METRICS' }
  | { type: 'SET_REFRESHING'; payload: boolean }
  | { type: 'SET_PATIENTS'; payload: Patient[] }
  | { type: 'SET_METRICS'; payload: DashboardMetrics }
  | { type: 'SET_ALERTS'; payload: Alert[] }
  | { type: 'SET_LIVE'; payload: boolean }
  | { type: 'LOGIN'; payload: StaffSession }
  | { type: 'LOGOUT' };

const initialState: MedFlowState = {
  patients: INITIAL_PATIENTS,
  alerts: INITIAL_ALERTS,
  metrics: INITIAL_METRICS,
  session: null,
  search: '',
  severityFilter: 'all',
  sortOption: 'longest',
  loadingActions: {},
  isRefreshing: false,
  live: false,
};

function reducer(state: MedFlowState, action: Action): MedFlowState {
  switch (action.type) {
    case 'SET_SEARCH':
      return { ...state, search: action.payload };
    case 'SET_SEVERITY_FILTER':
      return { ...state, severityFilter: action.payload };
    case 'SET_SORT':
      return { ...state, sortOption: action.payload };
    case 'TICK_WAITING':
      return {
        ...state,
        patients: state.patients.map((p) => ({
          ...p,
          waitingMinutes: p.waitingMinutes + 1,
        })),
        metrics: {
          ...state.metrics,
          avgWaitTime: computeAvgWaitTime(
            state.patients.map((p) => ({ ...p, waitingMinutes: p.waitingMinutes + 1 }))
          ),
        },
      };
    case 'ADD_PATIENT':
      return {
        ...state,
        patients: [...state.patients, action.payload],
        metrics: {
          ...state.metrics,
          totalPatients: state.metrics.totalPatients + 1,
        },
      };
    case 'REMOVE_PATIENT':
      return {
        ...state,
        patients: state.patients.filter((p) => p.id !== action.payload),
        metrics: {
          ...state.metrics,
          totalPatients: Math.max(0, state.metrics.totalPatients - 1),
        },
      };
    case 'ASSIGN_DOCTOR':
      return {
        ...state,
        patients: state.patients.map((p) =>
          p.id === action.payload.patientId
            ? { ...p, assignedDoctor: action.payload.doctor }
            : p
        ),
      };
    case 'OVERRIDE_PRIORITY':
      return {
        ...state,
        patients: state.patients.map((p) =>
          p.id === action.payload
            ? { ...p, severity: getNextSeverity(p.severity) }
            : p
        ),
      };
    case 'SET_LOADING':
      return {
        ...state,
        loadingActions: {
          ...state.loadingActions,
          [action.payload.id]: action.payload.loading,
        },
      };
    case 'ADD_ALERT':
      return {
        ...state,
        alerts: [action.payload, ...state.alerts].slice(0, 8),
        metrics: {
          ...state.metrics,
          criticalAlerts: state.metrics.criticalAlerts + (action.payload.severity === 'critical' ? 1 : 0),
        },
      };
    case 'DISMISS_ALERT':
      return {
        ...state,
        alerts: state.alerts.filter((a) => a.id !== action.payload),
      };
    case 'UPDATE_ALERT_ETA':
      return {
        ...state,
        alerts: state.alerts.map((a) => {
          if (a.etaMinutes !== undefined && a.etaMinutes > 0) {
            const newEta = a.etaMinutes - 1;
            return {
              ...a,
              etaMinutes: newEta,
              message:
                newEta > 0
                  ? `ETA: ${newEta} minutes. Resuscitation Bay 1 prep initiated.`
                  : 'ARRIVED - Bay 1 ACTIVE',
            };
          }
          return a;
        }),
      };
    case 'UPDATE_METRICS':
      return {
        ...state,
        metrics: {
          ...state.metrics,
          bedOccupancy: Math.min(99, state.metrics.bedOccupancy + (Math.random() > 0.5 ? 1 : -1)),
          bedsAvailable: Math.max(1, state.metrics.bedsAvailable + (Math.random() > 0.5 ? -1 : 1)),
        },
      };
    case 'SET_REFRESHING':
      return { ...state, isRefreshing: action.payload };
    case 'SET_PATIENTS':
      return { ...state, patients: action.payload };
    case 'SET_METRICS':
      return { ...state, metrics: action.payload };
    case 'SET_ALERTS':
      return {
        ...state,
        alerts: action.payload,
        metrics: {
          ...state.metrics,
          criticalAlerts: action.payload.filter((a) => a.severity === 'critical').length,
        },
      };
    case 'SET_LIVE':
      return { ...state, live: action.payload };
    case 'LOGIN':
      return { ...state, session: action.payload };
    case 'LOGOUT':
      return { ...state, session: null };
    default:
      return state;
  }
}

interface MedFlowContextValue {
  state: MedFlowState;
  dispatch: Dispatch<Action>;
  filteredQueue: Patient[];
  criticalCount: number;
  setSearch: (search: string) => void;
  setSeverityFilter: (filter: SeverityFilter) => void;
  setSortOption: (sort: SortOption) => void;
  assignDoctor: (patientId: string) => Promise<void>;
  overridePriority: (patientId: string) => Promise<void>;
  removePatient: (patientId: string) => Promise<void>;
  submitIntake: (payload: IntakePayload) => Promise<void>;
  login: (data: AuthFormData) => Promise<boolean>;
  logout: () => void;
  refreshDashboard: () => Promise<void>;
  dismissAlert: (alertId: string) => void;
}

const MedFlowContext = createContext<MedFlowContextValue | null>(null);

export function MedFlowProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  // Mirror `live` in a ref so action callbacks read the current value
  const liveRef = useRef(false);
  liveRef.current = state.live;

  // Refresh metrics + alerts from the backend (best-effort)
  const pullMetrics = useCallback(async () => {
    try {
      const [d, alerts] = await Promise.all([api.dashboard(), api.getAlerts()]);
      dispatch({ type: 'SET_METRICS', payload: mapApiMetrics(d) });
      dispatch({ type: 'SET_ALERTS', payload: alerts.map(mapApiAlert) });
    } catch {
      /* ignore — keep last known metrics/alerts */
    }
  }, []);

  // ── Bootstrap: load live data + open the WebSocket. Falls back to mock. ──
  useEffect(() => {
    let cancelled = false;
    let ws: WebSocket | null = null;
    let retry: ReturnType<typeof setTimeout> | null = null;

    async function boot() {
      try {
        await api.getDoctors(); // populate doctor id→name cache for mapping
        const [queue, dash, alerts] = await Promise.all([
          api.getQueue(), api.dashboard(), api.getAlerts(),
        ]);
        if (cancelled) return;
        dispatch({ type: 'SET_PATIENTS', payload: queue.map(mapApiPatient) });
        dispatch({ type: 'SET_METRICS', payload: mapApiMetrics(dash) });
        dispatch({ type: 'SET_ALERTS', payload: alerts.map(mapApiAlert) });
        dispatch({ type: 'SET_LIVE', payload: true });
      } catch {
        // Backend unreachable → stay on mock data + simulation
        if (!cancelled) dispatch({ type: 'SET_LIVE', payload: false });
        return;
      }

      ws = new WebSocket(WS_URL);
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.event === 'queue_update' || msg.event === 'queue_snapshot') {
            const list = (msg.data?.queue ?? []).map(mapApiPatient);
            dispatch({ type: 'SET_PATIENTS', payload: list });
            pullMetrics();
          }
        } catch {
          /* ignore malformed frames */
        }
      };
      ws.onclose = () => {
        // Auto-reconnect after a short delay unless unmounting
        if (!cancelled) retry = setTimeout(boot, 3000);
      };
    }

    boot();
    return () => {
      cancelled = true;
      if (retry) clearTimeout(retry);
      ws?.close();
    };
  }, [pullMetrics]);

  const filteredQueue = useMemo(() => {
    const filtered = filterPatients(state.patients, state.search, state.severityFilter);
    return sortPatients(filtered, state.sortOption);
  }, [state.patients, state.search, state.severityFilter, state.sortOption]);

  const criticalCount = useMemo(() => countCritical(state.patients), [state.patients]);

  const setSearch = useCallback((search: string) => {
    dispatch({ type: 'SET_SEARCH', payload: search });
  }, []);

  const setSeverityFilter = useCallback((filter: SeverityFilter) => {
    dispatch({ type: 'SET_SEVERITY_FILTER', payload: filter });
  }, []);

  const setSortOption = useCallback((sort: SortOption) => {
    dispatch({ type: 'SET_SORT', payload: sort });
  }, []);

  const assignDoctor = useCallback(async (patientId: string) => {
    const actionId = `assign-${patientId}`;
    dispatch({ type: 'SET_LOADING', payload: { id: actionId, loading: true } });
    try {
      if (liveRef.current) {
        // Pick the first free bed + least-loaded on-shift doctor, then assign
        const [beds, doctors] = await Promise.all([api.getBeds(), api.getDoctors()]);
        const freeBed = beds.find((b) => b.status === 'free');
        const doctor = [...doctors].sort((a, b) => a.patients_assigned - b.patients_assigned)[0];
        if (!freeBed) throw new Error('No free bed available');
        if (!doctor) throw new Error('No doctor on shift');
        await api.assign(patientId, doctor.id, freeBed.id);
        await pullMetrics();
        // queue refresh arrives via WebSocket broadcast
      } else {
        await new Promise((r) => setTimeout(r, 800));
        const doctor = AVAILABLE_DOCTORS[Math.floor(Math.random() * AVAILABLE_DOCTORS.length)];
        dispatch({ type: 'ASSIGN_DOCTOR', payload: { patientId, doctor } });
      }
    } catch (err) {
      console.error('assignDoctor failed:', err);
    } finally {
      dispatch({ type: 'SET_LOADING', payload: { id: actionId, loading: false } });
    }
  }, [pullMetrics]);

  const overridePriority = useCallback(async (patientId: string) => {
    const actionId = `priority-${patientId}`;
    dispatch({ type: 'SET_LOADING', payload: { id: actionId, loading: true } });
    await new Promise((r) => setTimeout(r, 600));
    dispatch({ type: 'OVERRIDE_PRIORITY', payload: patientId });
    dispatch({ type: 'SET_LOADING', payload: { id: actionId, loading: false } });
  }, []);

  const removePatient = useCallback(async (patientId: string) => {
    const actionId = `remove-${patientId}`;
    dispatch({ type: 'SET_LOADING', payload: { id: actionId, loading: true } });
    try {
      if (liveRef.current) {
        await api.discharge(patientId);
        await pullMetrics();
        // queue refresh arrives via WebSocket broadcast
      } else {
        await new Promise((r) => setTimeout(r, 500));
        dispatch({ type: 'REMOVE_PATIENT', payload: patientId });
      }
    } catch (err) {
      console.error('discharge failed:', err);
    } finally {
      dispatch({ type: 'SET_LOADING', payload: { id: actionId, loading: false } });
    }
  }, [pullMetrics]);

  const submitIntake = useCallback(async (payload: IntakePayload) => {
    if (liveRef.current) {
      await api.intake(payload);
      await pullMetrics();
      // new patient appears via WebSocket broadcast
    } else {
      // Mock fallback: build a local patient from the payload
      const sbp = payload.sbp ?? 120;
      const dbp = payload.dbp ?? 80;
      dispatch({
        type: 'ADD_PATIENT',
        payload: {
          id: generatePatientId(),
          name: payload.name.toUpperCase(),
          age: payload.age,
          gender: payload.gender.toLowerCase().startsWith('f') ? 'F' : 'M',
          severity: 3,
          waitingMinutes: 0,
          vitals: {
            heartRate: payload.hr ?? 75,
            spo2: payload.spo2 ?? 98,
            bloodPressure: `${sbp}/${dbp}`,
          },
          arrivedAt: Date.now(),
          chiefComplaint: payload.chief_complaint,
        },
      });
    }
  }, [pullMetrics]);

  const login = useCallback(async (data: AuthFormData): Promise<boolean> => {
    await new Promise((r) => setTimeout(r, 1500));
    dispatch({
      type: 'LOGIN',
      payload: {
        fullName: data.fullName,
        staffId: data.staffId,
        department: data.department,
        email: data.email,
      },
    });
    return true;
  }, []);

  const logout = useCallback(() => {
    dispatch({ type: 'LOGOUT' });
  }, []);

  const refreshDashboard = useCallback(async () => {
    dispatch({ type: 'SET_REFRESHING', payload: true });
    try {
      if (liveRef.current) {
        const [queue, dash] = await Promise.all([api.getQueue(), api.dashboard()]);
        dispatch({ type: 'SET_PATIENTS', payload: queue.map(mapApiPatient) });
        dispatch({ type: 'SET_METRICS', payload: mapApiMetrics(dash) });
      } else {
        await new Promise((r) => setTimeout(r, 1200));
        dispatch({ type: 'UPDATE_METRICS' });
      }
    } catch (err) {
      console.error('refreshDashboard failed:', err);
    } finally {
      dispatch({ type: 'SET_REFRESHING', payload: false });
    }
  }, []);

  const dismissAlert = useCallback((alertId: string) => {
    dispatch({ type: 'DISMISS_ALERT', payload: alertId });
  }, []);

  const value = useMemo(
    () => ({
      state,
      dispatch,
      filteredQueue,
      criticalCount,
      setSearch,
      setSeverityFilter,
      setSortOption,
      assignDoctor,
      overridePriority,
      removePatient,
      submitIntake,
      login,
      logout,
      refreshDashboard,
      dismissAlert,
    }),
    [
      state,
      dispatch,
      filteredQueue,
      criticalCount,
      setSearch,
      setSeverityFilter,
      setSortOption,
      assignDoctor,
      overridePriority,
      removePatient,
      submitIntake,
      login,
      logout,
      refreshDashboard,
      dismissAlert,
    ]
  );

  return <MedFlowContext.Provider value={value}>{children}</MedFlowContext.Provider>;
}

export function useMedFlow() {
  const ctx = useContext(MedFlowContext);
  if (!ctx) throw new Error('useMedFlow must be used within MedFlowProvider');
  return ctx;
}

export { reducer, initialState };
export type { Action };
