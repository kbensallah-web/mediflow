import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  RefreshCw,
  Users,
  Bed,
  Stethoscope,
  AlertTriangle,
  BarChart3,
  PieChart,
  Brain,
  ArrowRight,
  CalendarClock,
  Plus,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MetricCard } from '@/components/MetricCard';
import { AlertPanel } from '@/components/AlertPanel';
import { useMedFlow } from '@/context/MedFlowContext';
import { api, type ApiInflow, type ApiRecommendation, type ApiBed } from '@/lib/api';
import { cn } from '@/lib/utils';

function relativeTime(ts: number | null): string {
  if (!ts) return '—';
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 10) return 'Just now';
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  return m === 1 ? '1 minute ago' : `${m} minutes ago`;
}

export function AdminPage() {
  const { state, refreshDashboard, dismissAlert } = useMedFlow();
  const { metrics, alerts, isRefreshing, live } = state;
  const navigate = useNavigate();

  const [inflow, setInflow] = useState<ApiInflow | null>(null);
  const [recs, setRecs] = useState<ApiRecommendation[]>([]);
  const [beds, setBeds] = useState<ApiBed[]>([]);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [, forceTick] = useState(0);

  const loadPanels = useCallback(async () => {
    try {
      const [inf, rc, bd] = await Promise.all([
        api.getInflow(), api.getRecommendations(), api.getBeds(),
      ]);
      setInflow(inf);
      setRecs(rc);
      setBeds(bd);
      setUpdatedAt(Date.now());
    } catch {
      /* backend offline — panels stay on last known data */
    }
  }, []);

  // Initial load + refresh the "x minutes ago" label every 30s
  useEffect(() => {
    loadPanels();
    const t = setInterval(() => forceTick((n) => n + 1), 30_000);
    return () => clearInterval(t);
  }, [loadPanels]);

  async function handleRefresh() {
    await refreshDashboard();
    await loadPanels();
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-4 md:px-8">
      <div className="mb-6 flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h2 className="text-2xl font-semibold">System Overview</h2>
          <p className="flex items-center gap-1.5 text-sm text-on-surface-variant">
            <span className={cn('h-1.5 w-1.5 rounded-full', live ? 'bg-emerald-500' : 'bg-amber-400')} />
            {live ? 'Live' : 'Offline'} · Last update: {relativeTime(updatedAt)}
          </p>
        </div>
        <Button onClick={handleRefresh} disabled={isRefreshing} className="rounded-xl">
          {isRefreshing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          Refresh Data
        </Button>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricCard
          label="Total Patients"
          value={metrics.totalPatients}
          icon={Users}
          trend={`+${metrics.patientTrend}% vs last hour`}
        />
        <MetricCard
          label="Bed Occupancy"
          value={`${metrics.bedOccupancy}%`}
          icon={Bed}
          progress={metrics.bedOccupancy}
        />
        <MetricCard
          label="Available Doctors"
          value={metrics.availableDoctors}
          icon={Stethoscope}
          subtitle={`${metrics.onShiftMDs} on shift`}
        />
        <MetricCard
          label="Critical Alerts"
          value={alerts.filter((a) => a.severity === 'critical').length}
          icon={AlertTriangle}
          variant="critical"
          subtitle={alerts.some((a) => a.severity === 'critical') ? 'Immediate Action Required' : 'None active'}
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-4">
          <h3 className="text-xl font-semibold">Resource Alerts</h3>
          <AlertPanel alerts={alerts} onDismiss={dismissAlert} />
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:col-span-8">
          <InflowChart inflow={inflow} />
          <BedAllocationChart occupancy={metrics.bedOccupancy} beds={beds} />
          <AIRecommendations recs={recs} />
        </div>
      </div>

      <button
        onClick={() => navigate('/intake')}
        title="New patient intake"
        className="fixed bottom-24 right-6 flex h-14 w-14 items-center justify-center rounded-full bg-secondary text-on-secondary shadow-lg transition-transform hover:scale-105 active:scale-95 md:bottom-32"
      >
        <Plus className="h-6 w-6" />
      </button>
    </main>
  );
}

function InflowChart({ inflow }: { inflow: ApiInflow | null }) {
  const values = inflow?.values ?? [];
  const labels = inflow?.labels ?? [];
  const max = Math.max(1, ...values);
  // Tick labels: show every other bucket
  const ticks = labels.filter((_, i) => i % 2 === 0);

  return (
    <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
      <div className="mb-4 flex items-center justify-between">
        <h4 className="font-mono text-sm uppercase text-on-surface-variant">Patient Inflow (24h)</h4>
        <BarChart3 className="h-5 w-5 text-on-surface-variant" />
      </div>
      <div className="flex h-48 w-full items-end justify-between gap-1 pb-4">
        {values.length === 0 ? (
          <div className="flex h-full w-full items-center justify-center text-xs text-on-surface-variant">
            No arrivals recorded
          </div>
        ) : (
          values.map((count, i) => {
            const pct = Math.round((count / max) * 100);
            return (
              <div key={i} className="flex h-full w-full flex-col items-center justify-end" title={`${count} arrivals`}>
                {count > 0 && <span className="mb-1 font-mono text-[10px] text-on-surface-variant">{count}</span>}
                <div
                  className={cn(
                    'w-full rounded-t-sm transition-all duration-700',
                    pct >= 80 ? 'bg-secondary' : pct >= 40 ? 'bg-secondary-container' : 'bg-surface-container-high'
                  )}
                  style={{ height: `${Math.max(4, pct)}%` }}
                />
              </div>
            );
          })
        )}
      </div>
      <div className="flex justify-between border-t border-outline-variant pt-2 font-mono text-xs text-on-surface-variant">
        {ticks.map((t, i) => <span key={i}>{t}</span>)}
      </div>
    </div>
  );
}

function BedAllocationChart({ occupancy, beds }: { occupancy: number; beds: ApiBed[] }) {
  // Group occupancy by ward from live bed data
  const wards = new Map<string, { total: number; occupied: number }>();
  for (const b of beds) {
    const w = wards.get(b.ward) ?? { total: 0, occupied: 0 };
    w.total += 1;
    if (b.status === 'occupied') w.occupied += 1;
    wards.set(b.ward, w);
  }
  const wardList = [...wards.entries()].map(([ward, s]) => ({
    ward,
    pct: s.total ? Math.round((s.occupied / s.total) * 100) : 0,
  }));

  return (
    <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
      <div className="mb-4 flex items-center justify-between">
        <h4 className="font-mono text-sm uppercase text-on-surface-variant">Bed Allocation</h4>
        <PieChart className="h-5 w-5 text-on-surface-variant" />
      </div>
      <div className="relative flex h-48 w-full items-center justify-center">
        <div
          className="relative flex h-32 w-32 items-center justify-center rounded-full transition-all duration-700"
          style={{ background: `conic-gradient(#006591 ${occupancy * 3.6}deg, #E2E8F3 ${occupancy * 3.6}deg)` }}
        >
          <div className="flex h-24 w-24 flex-col items-center justify-center rounded-full bg-surface-container-lowest">
            <span className="block text-2xl font-semibold">{occupancy}%</span>
            <span className="font-mono text-xs text-on-surface-variant">Full</span>
          </div>
        </div>
      </div>
      <div className="mt-2 space-y-1">
        {wardList.length === 0 ? (
          <p className="text-center font-mono text-xs text-on-surface-variant">No bed data</p>
        ) : (
          wardList.map((w) => (
            <div key={w.ward} className="flex justify-between font-mono text-xs">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-secondary" /> {w.ward}
              </span>
              <span className={w.pct >= 90 ? 'font-bold text-error' : 'text-on-surface-variant'}>{w.pct}%</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

const REC_ICON: Record<string, typeof ArrowRight> = {
  redirect: ArrowRight,
  shift: CalendarClock,
  priority: AlertTriangle,
  ok: Brain,
};

function AIRecommendations({ recs }: { recs: ApiRecommendation[] }) {
  return (
    <div className="col-span-full rounded-xl border border-outline bg-primary-container p-4 text-on-primary-fixed md:col-span-2">
      <div className="mb-4 flex items-center gap-2">
        <Brain className="h-5 w-5 text-secondary-fixed-dim" />
        <h4 className="text-lg font-semibold text-white">AI Flow Recommendations</h4>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {recs.map((r, i) => {
          const Icon = REC_ICON[r.type] ?? ArrowRight;
          return (
            <div key={i} className="flex gap-4 rounded-lg border border-on-primary-fixed-variant/30 bg-on-primary-fixed-variant/20 p-3">
              <Icon className="h-5 w-5 shrink-0 text-secondary-fixed-dim" />
              <div>
                <p className="font-mono text-sm text-white">{r.title}</p>
                <p className="text-sm text-white/80">{r.message}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
