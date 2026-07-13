export type ApplicationStatus = 'applied' | 'interview' | 'offer' | 'rejected' | 'accepted';

export interface MetricApplication {
  status: ApplicationStatus;
  appliedDate: string; // 'YYYY-MM-DD'
}

export interface DashboardCounts {
  total: number;
  interviews: number;
  offers: number;
  rejections: number;
}

export interface DashboardStats extends DashboardCounts {
  interviewRate: number;
  responseRate: number;
}

export interface DashboardStatDelta {
  total: number;
  interviewRate: number;
  offers: number;
  rejections: number;
  responseRate: number;
}

/** Interview Rate = interviews / total. Response Rate = (any status beyond 'applied') / total. */
export function computeStats(apps: MetricApplication[]): DashboardStats {
  const total = apps.length;
  const interviews = apps.filter((a) => a.status === 'interview').length;
  const offers = apps.filter((a) => a.status === 'offer').length;
  const rejections = apps.filter((a) => a.status === 'rejected').length;
  const responded = apps.filter((a) => a.status !== 'applied').length;

  return {
    total,
    interviews,
    offers,
    rejections,
    interviewRate: total > 0 ? (interviews / total) * 100 : 0,
    responseRate: total > 0 ? (responded / total) * 100 : 0,
  };
}

/** Percentage-point/unit change from previous period to current period. */
export function computeDeltas(current: DashboardStats, previous: DashboardStats): DashboardStatDelta {
  return {
    total: current.total - previous.total,
    interviewRate: current.interviewRate - previous.interviewRate,
    offers: current.offers - previous.offers,
    rejections: current.rejections - previous.rejections,
    responseRate: current.responseRate - previous.responseRate,
  };
}

export interface PeriodRange {
  start: Date;
  end: Date;
}

/** Current calendar-month range and the equivalent previous calendar month, in local time. */
export function getMonthPeriods(reference: Date = new Date()): { current: PeriodRange; previous: PeriodRange } {
  const currentStart = new Date(reference.getFullYear(), reference.getMonth(), 1);
  const currentEnd = new Date(reference.getFullYear(), reference.getMonth() + 1, 1);
  const previousStart = new Date(reference.getFullYear(), reference.getMonth() - 1, 1);
  const previousEnd = currentStart;

  return {
    current: { start: currentStart, end: currentEnd },
    previous: { start: previousStart, end: previousEnd },
  };
}

export function isWithinRange(dateStr: string, range: PeriodRange): boolean {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date >= range.start && date < range.end;
}
