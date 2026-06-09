import { Inbox, RefreshCw } from 'lucide-react';
import { PatientCard } from '@/components/PatientCard';
import { useMedFlow } from '@/context/MedFlowContext';
import type { Patient } from '@/types';

interface QueueListProps {
  patients: Patient[];
}

export function QueueList({ patients }: QueueListProps) {
  const { state, assignDoctor, overridePriority, removePatient } = useMedFlow();

  if (patients.length === 0) {
    return (
      <section className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-white py-20 text-center">
        <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-gray-50">
          <Inbox className="h-10 w-10 text-gray-300" />
        </div>
        <h3 className="text-lg font-semibold text-gray-700">Queue is clear</h3>
        <p className="mt-1.5 max-w-xs text-sm text-gray-400">
          No patients matching your filters. New arrivals will appear here automatically.
        </p>
        <div className="mt-5 flex items-center gap-1.5 rounded-full bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-600">
          <RefreshCw className="h-3.5 w-3.5 animate-spin" style={{ animationDuration: '3s' }} />
          Monitoring active
        </div>
      </section>
    );
  }

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {patients.map((patient) => (
        <PatientCard
          key={patient.id}
          patient={patient}
          onAssign={assignDoctor}
          onOverride={overridePriority}
          onRemove={removePatient}
          isAssigning={state.loadingActions[`assign-${patient.id}`]}
          isOverriding={state.loadingActions[`priority-${patient.id}`]}
          isRemoving={state.loadingActions[`remove-${patient.id}`]}
        />
      ))}
    </section>
  );
}

export function QueueHeader({ count }: { count: number }) {
  return (
    <div className="flex items-center justify-between border-b border-gray-100 pb-2">
      <h2 className="flex items-center gap-2 text-2xl font-semibold text-gray-900">
        Waiting Queue
        <span className="rounded-full bg-[#006591]/10 px-2.5 py-0.5 font-mono text-xs text-[#006591]">
          {count}
        </span>
      </h2>
      <div className="flex items-center gap-1.5 text-gray-400">
        <RefreshCw className="h-3.5 w-3.5 animate-spin" style={{ animationDuration: '3s' }} />
        <span className="font-mono text-xs">Live</span>
      </div>
    </div>
  );
}
