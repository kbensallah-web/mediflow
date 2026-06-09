import type { LucideIcon } from 'lucide-react';
import { TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MetricCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  trend?: string;
  progress?: number;
  subtitle?: string;
  variant?: 'default' | 'critical';
  className?: string;
}

export function MetricCard({
  label,
  value,
  icon: Icon,
  trend,
  progress,
  subtitle,
  variant = 'default',
  className,
}: MetricCardProps) {
  return (
    <div
      className={cn(
        'flex flex-col justify-between rounded-xl border p-4',
        variant === 'critical'
          ? 'border-2 border-error-container bg-surface-container-lowest'
          : 'border-outline-variant bg-surface-container-lowest',
        className
      )}
    >
      <div className="mb-1 flex items-start justify-between">
        <span
          className={cn(
            'font-mono text-xs uppercase tracking-wider',
            variant === 'critical' ? 'text-error' : 'text-on-surface-variant'
          )}
        >
          {label}
        </span>
        <Icon
          className={cn(
            'h-5 w-5',
            variant === 'critical' ? 'text-error animate-pulse' : 'text-on-surface-variant'
          )}
        />
      </div>
      <div
        className={cn(
          'text-3xl font-bold tracking-tight',
          variant === 'critical' ? 'text-error' : 'text-on-surface'
        )}
      >
        {value}
      </div>
      {trend && (
        <div className="mt-1 flex items-center gap-1 text-sm text-secondary">
          <TrendingUp className="h-4 w-4" />
          {trend}
        </div>
      )}
      {progress !== undefined && (
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-container">
          <div
            className="h-full bg-secondary-container transition-all duration-700"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
      {subtitle && (
        <p
          className={cn(
            'mt-1 text-sm',
            variant === 'critical'
              ? 'font-bold uppercase text-error'
              : 'text-on-surface-variant'
          )}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}

export function SummaryMetric({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string | number;
  highlight?: boolean;
}) {
  return (
    <div className="rounded-lg border border-outline-variant bg-surface p-4">
      <p className="font-mono text-xs uppercase tracking-wider text-on-surface-variant">{label}</p>
      <p
        className={cn(
          'text-3xl font-bold',
          highlight ? 'text-error' : 'text-on-surface'
        )}
      >
        {value}
      </p>
    </div>
  );
}
