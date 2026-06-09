import {
  Timer,
  UserPlus,
  ArrowUp,
  LogOut,
  Loader2,
  CheckCircle2,
  Heart,
  Wind,
  Activity,
  User,
} from 'lucide-react';
import { cn, formatWaitTime } from '@/lib/utils';
import type { Patient } from '@/types';

/* ── Severity config ─────────────────────────────────────────────────── */
const SEVERITY_CONFIG = {
  1: {
    label: 'CRITICAL',
    labelShort: 'L1',
    borderColor: 'border-l-red-500',
    bgHeader: 'bg-red-50',
    badge: 'bg-red-100 text-red-700 ring-1 ring-red-300',
    timerColor: 'text-red-600',
    glow: 'shadow-[0_0_0_2px_rgba(239,68,68,0.15)]',
    dot: 'bg-red-500',
  },
  2: {
    label: 'URGENT',
    labelShort: 'L2',
    borderColor: 'border-l-amber-500',
    bgHeader: 'bg-amber-50',
    badge: 'bg-amber-100 text-amber-700 ring-1 ring-amber-300',
    timerColor: 'text-amber-600',
    glow: 'shadow-[0_0_0_2px_rgba(245,158,11,0.12)]',
    dot: 'bg-amber-400',
  },
  3: {
    label: 'STABLE',
    labelShort: 'L3',
    borderColor: 'border-l-emerald-500',
    bgHeader: 'bg-emerald-50',
    badge: 'bg-emerald-100 text-emerald-700 ring-1 ring-emerald-300',
    timerColor: 'text-emerald-600',
    glow: '',
    dot: 'bg-emerald-500',
  },
  4: {
    label: 'ROUTINE',
    labelShort: 'L4',
    borderColor: 'border-l-sky-400',
    bgHeader: 'bg-sky-50',
    badge: 'bg-sky-100 text-sky-700 ring-1 ring-sky-300',
    timerColor: 'text-sky-600',
    glow: '',
    dot: 'bg-sky-400',
  },
} as const;

interface PatientCardProps {
  patient: Patient;
  onAssign: (id: string) => void;
  onOverride: (id: string) => void;
  onRemove: (id: string) => void;
  isAssigning?: boolean;
  isOverriding?: boolean;
  isRemoving?: boolean;
}

export function PatientCard({
  patient,
  onAssign,
  onOverride,
  onRemove,
  isAssigning,
  isOverriding,
  isRemoving,
}: PatientCardProps) {
  const cfg = SEVERITY_CONFIG[patient.severity];
  const isCritical = patient.severity === 1;
  const hrAbnormal = patient.vitals.heartRate > 100 || patient.vitals.heartRate < 50;
  const spo2Abnormal = patient.vitals.spo2 < 95;
  const anyAbnormal = hrAbnormal || spo2Abnormal;

  return (
    <div
      className={cn(
        'queue-enter group flex flex-col overflow-hidden rounded-xl border border-l-4 bg-white transition-all duration-200',
        'hover:-translate-y-0.5 hover:shadow-lg',
        cfg.borderColor,
        cfg.glow,
        isCritical && 'animate-critical-pulse'
      )}
    >
      {/* ── Header strip ─────────────────────────────────────────────── */}
      <div className={cn('flex items-center justify-between px-4 py-3', cfg.bgHeader)}>
        <div className="flex items-center gap-2.5">
          {/* Pulsing severity dot */}
          <span className="relative flex h-2.5 w-2.5">
            {isCritical && (
              <span
                className={cn(
                  'absolute inline-flex h-full w-full animate-ping rounded-full opacity-60',
                  cfg.dot
                )}
              />
            )}
            <span className={cn('relative inline-flex h-2.5 w-2.5 rounded-full', cfg.dot)} />
          </span>
          <span
            className={cn(
              'rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold tracking-widest uppercase',
              cfg.badge
            )}
          >
            {cfg.label}
          </span>
        </div>

        {/* Wait time */}
        <div className={cn('flex items-center gap-1 font-mono text-sm font-semibold', cfg.timerColor)}>
          <Timer className="h-3.5 w-3.5" />
          <span>{formatWaitTime(patient.waitingMinutes)}</span>
        </div>
      </div>

      {/* ── Patient info ─────────────────────────────────────────────── */}
      <div className="px-4 pt-3 pb-1">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h4 className="text-[15px] font-bold leading-tight text-gray-900">{patient.name}</h4>
            <div className="mt-0.5 flex items-center gap-2 text-xs text-gray-500">
              <User className="h-3 w-3" />
              <span className="font-mono">{patient.age}y · {patient.gender}</span>
              <span className="font-mono text-gray-300">|</span>
              <span className="font-mono tracking-wide text-gray-400">{patient.displayId ?? patient.id}</span>
            </div>
          </div>
          {anyAbnormal && (
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-600 ring-1 ring-red-200">
              <Activity className="h-2.5 w-2.5" /> ABNORMAL
            </span>
          )}
        </div>

        {/* Assigned doctor */}
        {patient.assignedDoctor && (
          <div className="mt-2 flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            <span className="text-xs font-medium text-emerald-700">{patient.assignedDoctor}</span>
          </div>
        )}
      </div>

      {/* ── Vitals grid ─────────────────────────────────────────────── */}
      <div className="mx-4 my-3 grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-gray-100 bg-gray-100">
        <VitalCell
          icon={<Heart className="h-3 w-3" />}
          label="Heart Rate"
          value={`${patient.vitals.heartRate}`}
          unit="bpm"
          abnormal={hrAbnormal}
        />
        <VitalCell
          icon={<Wind className="h-3 w-3" />}
          label="SpO₂"
          value={`${patient.vitals.spo2}`}
          unit="%"
          abnormal={spo2Abnormal}
        />
        <VitalCell
          icon={<Activity className="h-3 w-3" />}
          label="Blood Pressure"
          value={patient.vitals.bloodPressure}
          unit="mmHg"
          abnormal={false}
          compact
        />
      </div>

      {/* ── Actions ─────────────────────────────────────────────────── */}
      <div className="flex gap-2 border-t border-gray-100 px-4 py-3">
        {/* Assign MD */}
        <button
          onClick={() => onAssign(patient.id)}
          disabled={isAssigning || !!patient.assignedDoctor}
          className={cn(
            'flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all',
            patient.assignedDoctor
              ? 'cursor-not-allowed bg-gray-100 text-gray-400'
              : 'bg-[#006591] text-white hover:bg-[#005278] active:scale-95 disabled:opacity-60'
          )}
        >
          {isAssigning ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : patient.assignedDoctor ? (
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
          ) : (
            <UserPlus className="h-3.5 w-3.5" />
          )}
          {patient.assignedDoctor ? 'Assigned' : 'Assign MD'}
        </button>

        {/* Override priority */}
        <button
          onClick={() => onOverride(patient.id)}
          disabled={isOverriding || patient.severity === 1}
          className="flex items-center gap-1 rounded-lg border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-700 transition-all hover:bg-amber-50 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
          title="Escalate Priority"
        >
          {isOverriding ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <ArrowUp className="h-3.5 w-3.5" />
          )}
          <span className="hidden sm:inline">Escalate</span>
        </button>

        {/* Discharge */}
        <button
          onClick={() => onRemove(patient.id)}
          disabled={isRemoving}
          className="flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 transition-all hover:bg-red-50 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
          title="Discharge Patient"
        >
          {isRemoving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <LogOut className="h-3.5 w-3.5" />
          )}
          <span className="hidden sm:inline">Discharge</span>
        </button>
      </div>
    </div>
  );
}

/* ── VitalCell ───────────────────────────────────────────────────────── */
function VitalCell({
  icon,
  label,
  value,
  unit,
  abnormal,
  compact,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  unit: string;
  abnormal: boolean;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center bg-white px-2 py-2.5',
        abnormal && 'bg-red-50'
      )}
    >
      <div className={cn('mb-1 flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider', abnormal ? 'text-red-500' : 'text-gray-400')}>
        {icon}
        {label}
      </div>
      <p
        className={cn(
          'font-mono font-bold leading-none',
          compact ? 'text-sm' : 'text-xl',
          abnormal ? 'text-red-600' : 'text-gray-800'
        )}
      >
        {value}
      </p>
      <p className="mt-0.5 font-mono text-[10px] text-gray-400">{unit}</p>
    </div>
  );
}
