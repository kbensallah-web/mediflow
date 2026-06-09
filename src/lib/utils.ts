import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatWaitTime(minutes: number): string {
  if (minutes < 60) return `${String(minutes).padStart(2, '0')}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

export function generatePatientId(): string {
  return `#ER-${Math.floor(9000 + Math.random() * 999)}`;
}
