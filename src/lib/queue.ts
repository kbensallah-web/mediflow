import type { Patient, SeverityLevel, SortOption, SeverityFilter } from '@/types';

const SEVERITY_ORDER: Record<SeverityLevel, number> = {
  1: 0,
  2: 1,
  3: 2,
  4: 3,
};

export function sortPatients(
  patients: Patient[],
  sortBy: SortOption = 'longest'
): Patient[] {
  const sorted = [...patients].sort((a, b) => {
    const severityDiff = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
    if (severityDiff !== 0) return severityDiff;
    return b.waitingMinutes - a.waitingMinutes;
  });

  if (sortBy === 'shortest') {
    return [...sorted].sort((a, b) => {
      const severityDiff = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
      if (severityDiff !== 0) return severityDiff;
      return a.waitingMinutes - b.waitingMinutes;
    });
  }

  if (sortBy === 'recent') {
    return [...sorted].sort((a, b) => {
      const severityDiff = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
      if (severityDiff !== 0) return severityDiff;
      return b.arrivedAt - a.arrivedAt;
    });
  }

  return sorted;
}

export function filterPatients(
  patients: Patient[],
  search: string,
  severityFilter: SeverityFilter
): Patient[] {
  return patients.filter((p) => {
    const matchesSearch =
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.id.toLowerCase().includes(search.toLowerCase());
    const matchesSeverity =
      severityFilter === 'all' || p.severity === severityFilter;
    return matchesSearch && matchesSeverity;
  });
}

export function getSeverityLabel(level: SeverityLevel): string {
  return `LEVEL ${level}`;
}

export function getNextSeverity(level: SeverityLevel): SeverityLevel {
  return level === 1 ? 1 : ((level - 1) as SeverityLevel);
}

export function computeAvgWaitTime(patients: Patient[]): number {
  if (patients.length === 0) return 0;
  const total = patients.reduce((sum, p) => sum + p.waitingMinutes, 0);
  return Math.round(total / patients.length);
}

export function countCritical(patients: Patient[]): number {
  return patients.filter((p) => p.severity === 1).length;
}
