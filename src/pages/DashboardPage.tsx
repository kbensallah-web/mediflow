import { useNavigate } from 'react-router-dom';
import { Users, Clock, AlertTriangle, Bed, ArrowRight } from 'lucide-react';
import { MetricCard, SummaryMetric } from '@/components/MetricCard';
import { AlertPanel } from '@/components/AlertPanel';
import { useMedFlow } from '@/context/MedFlowContext';
import { formatWaitTime } from '@/lib/utils';
import { Button } from '@/components/ui/button';

export function DashboardPage() {
  const { state, filteredQueue, criticalCount } = useMedFlow();
  const navigate = useNavigate();
  const topCritical = filteredQueue.filter((p) => p.severity <= 2).slice(0, 3);

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 md:px-8">
      <div className="mb-6">
        <h2 className="text-2xl font-semibold">
          Welcome{state.session ? `, ${state.session.fullName.split(' ').pop()}` : ''}
        </h2>
        <p className="text-sm text-on-surface-variant">
          {state.session?.department ?? 'ER'} • Real-time clinical overview
        </p>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricCard
          label="Queue Size"
          value={filteredQueue.length}
          icon={Users}
        />
        <MetricCard
          label="Avg Wait"
          value={formatWaitTime(state.metrics.avgWaitTime)}
          icon={Clock}
        />
        <MetricCard
          label="Critical"
          value={criticalCount}
          icon={AlertTriangle}
          variant={criticalCount > 0 ? 'critical' : 'default'}
        />
        <MetricCard
          label="Beds Free"
          value={state.metrics.bedsAvailable}
          icon={Bed}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold">Priority Patients</h3>
            <Button variant="ghost" size="sm" onClick={() => navigate('/queue')}>
              View Queue <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
          {topCritical.length === 0 ? (
            <p className="rounded-lg border border-outline-variant p-6 text-center text-sm text-on-surface-variant">
              No critical patients in queue
            </p>
          ) : (
            <div className="space-y-3">
              {topCritical.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-lg border border-outline-variant bg-white p-4 transition-colors hover:bg-surface-container-low"
                >
                  <div>
                    <p className="font-semibold">{p.name}</p>
                    <p className="font-mono text-xs text-on-surface-variant">
                      {p.displayId ?? p.id} • Level {p.severity}
                    </p>
                  </div>
                  <span className="font-mono text-sm text-error">
                    {formatWaitTime(p.waitingMinutes)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <h3 className="mb-4 text-lg font-semibold">Active Alerts</h3>
          <AlertPanel alerts={state.alerts.slice(0, 3)} />
        </div>
      </div>

      <section className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <SummaryMetric label="Total Patients" value={state.metrics.totalPatients} />
        <SummaryMetric label="Bed Occupancy" value={`${state.metrics.bedOccupancy}%`} />
        <SummaryMetric label="On-Shift MDs" value={state.metrics.onShiftMDs} />
        <SummaryMetric
          label="Critical Alerts"
          value={state.alerts.filter((a) => a.severity === 'critical').length}
          highlight
        />
      </section>
    </main>
  );
}
