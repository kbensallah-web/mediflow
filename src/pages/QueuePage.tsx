import { Search, RefreshCw, SlidersHorizontal, Users, AlertTriangle, Clock, Bed } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { QueueList } from '@/components/QueueList';
import { useMedFlow } from '@/context/MedFlowContext';
import { formatWaitTime } from '@/lib/utils';
import type { SeverityFilter, SortOption } from '@/types';

/* ─ Severity filter pills ─────────────────────────────────────── */
const SEVERITY_TABS: { value: SeverityFilter; label: string; color: string; active: string }[] = [
  { value: 'all', label: 'All', color: 'text-gray-500 border-gray-200 bg-white hover:bg-gray-50', active: 'bg-gray-800  text-white border-gray-800' },
  { value: 1, label: 'Critical', color: 'text-red-500  border-red-200  bg-white hover:bg-red-50', active: 'bg-red-500   text-white border-red-500' },
  { value: 2, label: 'Urgent', color: 'text-amber-600 border-amber-200 bg-white hover:bg-amber-50', active: 'bg-amber-500 text-white border-amber-500' },
  { value: 3, label: 'Stable', color: 'text-emerald-600 border-emerald-200 bg-white hover:bg-emerald-50', active: 'bg-emerald-500 text-white border-emerald-500' },
  { value: 4, label: 'Routine', color: 'text-sky-600   border-sky-200  bg-white hover:bg-sky-50', active: 'bg-sky-500   text-white border-sky-500' },
];

/* ─ Sort options ──────────────────────────────────────────────── */
const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'longest', label: 'Longest wait' },
  { value: 'shortest', label: 'Shortest wait' },
  { value: 'recent', label: 'Most recent' },
];

export function QueuePage() {
  const {
    state,
    filteredQueue,
    criticalCount,
    setSearch,
    setSeverityFilter,
    setSortOption,
  } = useMedFlow();

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 md:px-8">

      {/* ── Page header ───────────────────────────────────────────── */}
      <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Patient Queue</h2>
          <p className="text-sm text-gray-500">
            {state.live
              ? 'Emergency triage — real-time updates via WebSocket'
              : 'Emergency triage — offline demo mode'}
          </p>
        </div>

        {/* Live / offline badge */}
        <div
          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 self-start sm:self-auto ${
            state.live
              ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
              : 'bg-amber-50 text-amber-700 ring-amber-200'
          }`}
        >
          <RefreshCw
            className="h-3.5 w-3.5 animate-spin"
            style={{ animationDuration: '3s' }}
          />
          {state.live ? 'Live' : 'Offline'}
        </div>
      </div>

      {/* ── Quick stats strip ──────────────────────────────────────── */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatChip icon={<Users className="h-4 w-4 text-[#006591]" />} label="In Queue" value={filteredQueue.length} color="bg-sky-50   text-sky-900" />
        <StatChip icon={<AlertTriangle className="h-4 w-4 text-red-500" />} label="Critical" value={criticalCount} color="bg-red-50   text-red-900" />
        <StatChip icon={<Clock className="h-4 w-4 text-amber-500" />} label="Avg Wait" value={formatWaitTime(state.metrics.avgWaitTime)} color="bg-amber-50 text-amber-900" />
        <StatChip icon={<Bed className="h-4 w-4 text-emerald-600" />} label="Beds Free" value={state.metrics.bedsAvailable} color="bg-emerald-50 text-emerald-900" />
      </div>

      {/* ── Search + Sort row ─────────────────────────────────────── */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            className="h-10 bg-white pl-10 text-sm shadow-sm placeholder:text-gray-400"
            placeholder="Search by name or patient ID…"
            value={state.search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Sort select */}
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-gray-400" />
          <select
            value={state.sortOption}
            onChange={(e) => setSortOption(e.target.value as SortOption)}
            className="h-10 rounded-lg border border-gray-200 bg-white px-3 text-sm shadow-sm focus:border-[#006591] focus:outline-none focus:ring-1 focus:ring-[#006591]"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* ── Severity filter tabs ──────────────────────────────────── */}
      <div className="mb-6 flex flex-wrap gap-2">
        {SEVERITY_TABS.map((tab) => {
          const isActive = state.severityFilter === tab.value;
          return (
            <button
              key={String(tab.value)}
              onClick={() => setSeverityFilter(tab.value)}
              className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition-all ${isActive ? tab.active : tab.color
                }`}
            >
              {tab.label}
              {tab.value !== 'all' && (
                <span className="ml-1.5 font-mono">
                  ({filteredQueue.filter((p) => p.severity === tab.value).length})
                </span>
              )}
            </button>
          );
        })}

        <span className="ml-auto self-center font-mono text-xs text-gray-400">
          {filteredQueue.length} patient{filteredQueue.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* ── Queue cards ───────────────────────────────────────────── */}
      <QueueList patients={filteredQueue} />
    </main>
  );
}

/* ── StatChip ─────────────────────────────────────────────────── */
function StatChip({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: number | string;
  color: string;
}) {
  return (
    <div className={`flex items-center gap-3 rounded-xl px-4 py-3 ${color}`}>
      {icon}
      <div>
        <p className="font-mono text-xl font-bold leading-none">{value}</p>
        <p className="mt-0.5 text-xs opacity-70">{label}</p>
      </div>
    </div>
  );
}
