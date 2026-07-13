import { EventItem } from '@/components/calendar/types';

export interface ApplicationItem {
  id: string;
  userId: string;
  companyId: string | null;
  companyName: string;
  role: string;
  status: 'applied' | 'interview' | 'offer' | 'rejected' | 'accepted';
  appliedDate: string; // YYYY-MM-DD
  jobUrl: string | null;
  source: 'linkedin' | 'company_website' | 'indeed' | 'referral' | 'other' | null;
  notes: string | null;
  boardOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

// 1. Helper to generate date range days
export function getDatesInRange(startDate: Date, endDate: Date): Date[] {
  const dates = [];
  const curr = new Date(startDate);
  // Ensure we don't loop infinitely
  let safety = 0;
  while (curr <= endDate && safety < 1000) {
    dates.push(new Date(curr));
    curr.setDate(curr.getDate() + 1);
    safety++;
  }
  return dates;
}

// 2. Compute Over Time Series (Daily or Weekly)
export function computeOverTime(
  apps: ApplicationItem[],
  startStr: string,
  endStr: string,
  granularity: 'daily' | 'weekly'
): { label: string; count: number }[] {
  const start = new Date(startStr);
  const end = new Date(endStr);
  
  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    return [];
  }

  const appsMap: Record<string, number> = {};
  apps.forEach((app) => {
    appsMap[app.appliedDate] = (appsMap[app.appliedDate] || 0) + 1;
  });

  const dates = getDatesInRange(start, end);

  if (granularity === 'daily') {
    return dates.map((d) => {
      const key = d.toISOString().split('T')[0];
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      return {
        label,
        count: appsMap[key] || 0,
      };
    });
  } else {
    // Weekly grouping: group by the week's starting Sunday
    const weeklyMap: Record<string, number> = {};
    dates.forEach((d) => {
      const key = d.toISOString().split('T')[0];
      const count = appsMap[key] || 0;
      
      // Get the Sunday of the current date's week
      const sunday = new Date(d);
      const day = sunday.getDay();
      sunday.setDate(sunday.getDate() - day);
      
      const sundayKey = sunday.toISOString().split('T')[0];
      weeklyMap[sundayKey] = (weeklyMap[sundayKey] || 0) + count;
    });

    const sundayDates = Array.from(new Set(dates.map((d) => {
      const sunday = new Date(d);
      const day = sunday.getDay();
      sunday.setDate(sunday.getDate() - day);
      return sunday.toISOString().split('T')[0];
    }))).sort();

    return sundayDates.map((sKey) => {
      const d = new Date(sKey);
      const label = `Wk of ${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
      return {
        label,
        count: weeklyMap[sKey] || 0,
      };
    });
  }
}

// 3. Compute Funnel Metrics
export function computeFunnel(
  apps: ApplicationItem[],
  events: any[]
): { stage: string; count: number; percentage: number }[] {
  const total = apps.length;
  
  // Applications with an interview event OR status in interview/offer/accepted
  const appsWithInterviews = new Set<string>();
  events.forEach((ev) => {
    if (ev.applicationId && ev.type === 'interview') {
      appsWithInterviews.add(ev.applicationId);
    }
  });

  const interviewCount = apps.filter(
    (a) => a.status === 'interview' || a.status === 'offer' || a.status === 'accepted' || appsWithInterviews.has(a.id)
  ).length;

  const offerCount = apps.filter(
    (a) => a.status === 'offer' || a.status === 'accepted'
  ).length;

  const acceptedCount = apps.filter((a) => a.status === 'accepted').length;

  return [
    { stage: 'Applied', count: total, percentage: 100 },
    { stage: 'Interview', count: interviewCount, percentage: total > 0 ? Math.round((interviewCount / total) * 100) : 0 },
    { stage: 'Offer', count: offerCount, percentage: total > 0 ? Math.round((offerCount / total) * 100) : 0 },
    { stage: 'Accepted', count: acceptedCount, percentage: total > 0 ? Math.round((acceptedCount / total) * 100) : 0 },
  ];
}

// 4. Compute Status Breakdown
export function computeStatusBreakdown(apps: ApplicationItem[]): { name: string; value: number }[] {
  const counts = {
    applied: 0,
    interview: 0,
    offer: 0,
    rejected: 0,
    accepted: 0,
  };

  apps.forEach((a) => {
    if (counts[a.status] !== undefined) {
      counts[a.status]++;
    }
  });

  return [
    { name: 'Applied', value: counts.applied },
    { name: 'Interviewing', value: counts.interview },
    { name: 'Offer Received', value: counts.offer },
    { name: 'Rejected', value: counts.rejected },
    { name: 'Accepted', value: counts.accepted },
  ];
}

// 5. Compute Source Breakdown
export interface SourceStat {
  source: string;
  count: number;
  responded: number;
  responseRate: number;
}

export function computeSourceBreakdown(apps: ApplicationItem[]): SourceStat[] {
  const map: Record<string, { count: number; responded: number }> = {};
  
  apps.forEach((a) => {
    const src = a.source || 'other';
    if (!map[src]) {
      map[src] = { count: 0, responded: 0 };
    }
    map[src].count++;
    if (a.status !== 'applied') {
      map[src].responded++;
    }
  });

  // Map to list and calculate rates
  const list = Object.keys(map).map((src) => {
    const item = map[src];
    const sourceLabel = src.charAt(0).toUpperCase() + src.slice(1).replace('_', ' ');
    return {
      source: sourceLabel,
      count: item.count,
      responded: item.responded,
      responseRate: item.count > 0 ? Math.round((item.responded / item.count) * 100) : 0,
    };
  });

  // Sort by count desc
  return list.sort((a, b) => b.count - a.count);
}

// 6. Compute Average Response Days (from Applied to Interview)
export function computeAverageResponseDays(apps: ApplicationItem[], events: any[]): number {
  // Find first interview event for each application
  const appInterviews: Record<string, Date> = {};
  events.forEach((ev) => {
    if (ev.applicationId && ev.type === 'interview') {
      const evDate = new Date(ev.startAt);
      if (!appInterviews[ev.applicationId] || evDate < appInterviews[ev.applicationId]) {
        appInterviews[ev.applicationId] = evDate;
      }
    }
  });

  let totalDays = 0;
  let count = 0;

  apps.forEach((a) => {
    const interviewDate = appInterviews[a.id];
    if (interviewDate) {
      const appliedDate = new Date(a.appliedDate);
      const diffTime = interviewDate.getTime() - appliedDate.getTime();
      const diffDays = diffTime / (1000 * 60 * 60 * 24);
      if (diffDays >= 0) {
        totalDays += diffDays;
        count++;
      }
    }
  });

  return count > 0 ? parseFloat((totalDays / count).toFixed(1)) : 0;
}
