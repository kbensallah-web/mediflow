import { AlertTriangle, Ambulance, Home, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { Alert } from '@/types';

const SEVERITY_STYLES: Record<
  Alert['severity'],
  { container: string; border: string; icon: typeof AlertTriangle; iconColor: string }
> = {
  critical: {
    container: 'bg-error-container/20',
    border: 'border-error-container border-l-4 border-l-triage-critical',
    icon: Home,
    iconColor: 'text-error',
  },
  urgent: {
    container: 'bg-secondary-fixed/10',
    border: 'border-outline-variant border-l-4 border-l-secondary',
    icon: Ambulance,
    iconColor: 'text-secondary',
  },
  info: {
    container: 'bg-surface-container-low',
    border: 'border-outline-variant border-l-4 border-l-outline',
    icon: AlertTriangle,
    iconColor: 'text-on-surface-variant',
  },
};

interface AlertPanelProps {
  alerts: Alert[];
  onDismiss?: (id: string) => void;
}

export function AlertPanel({ alerts, onDismiss }: AlertPanelProps) {
  if (alerts.length === 0) {
    return (
      <div className="rounded-xl border border-outline-variant bg-surface-container-low p-6 text-center">
        <p className="text-sm text-on-surface-variant">No active resource alerts</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {alerts.map((alert) => (
        <AlertCard key={alert.id} alert={alert} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function AlertCard({
  alert,
  onDismiss,
}: {
  alert: Alert;
  onDismiss?: (id: string) => void;
}) {
  const style = SEVERITY_STYLES[alert.severity];
  const Icon = style.icon;
  const isArrived = alert.message.includes('ARRIVED');

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-xl border p-4 transition-all duration-300',
        style.container,
        style.border
      )}
    >
      {onDismiss && (
        <button
          onClick={() => onDismiss(alert.id)}
          className="absolute right-2 top-2 rounded p-1 text-on-surface-variant hover:bg-surface-container-high"
        >
          <X className="h-4 w-4" />
        </button>
      )}
      <div className="flex items-start gap-4">
        <Icon className={cn('h-6 w-6 shrink-0', style.iconColor)} />
        <div className="flex-1">
          <p
            className={cn(
              'mb-1 font-mono text-sm font-bold',
              alert.severity === 'critical' ? 'text-on-error-container' : 'text-on-surface'
            )}
          >
            {alert.title}
          </p>
          <p
            className={cn(
              'text-sm',
              isArrived ? 'font-bold text-error' : 'text-on-surface-variant'
            )}
          >
            {alert.message}
          </p>
          {alert.unit && (
            <p className="mt-2 font-mono text-xs text-on-surface-variant">Unit: {alert.unit}</p>
          )}
          {alert.actionLabel && (
            <Button
              variant="destructive"
              size="sm"
              className="mt-3"
            >
              {alert.actionLabel}
            </Button>
          )}
          {alert.severity === 'urgent' && !alert.actionLabel && (
            <div className="mt-3 flex justify-end">
              <span className="rounded bg-surface-container px-2 py-1 font-mono text-xs text-on-surface-variant">
                Urgent
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
