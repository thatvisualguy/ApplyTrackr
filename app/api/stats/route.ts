import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/server';
import { db } from '@/db';
import { applications, events, goals } from '@/db/schema';
import { eq, and, gte, lt, sql } from 'drizzle-orm';
import { 
  computeOverTime, 
  computeFunnel, 
  computeStatusBreakdown, 
  computeSourceBreakdown, 
  computeAverageResponseDays,
  ApplicationItem
} from '@/lib/analytics';
import { computeStats, computeDeltas } from '@/lib/metrics';

export const dynamic = 'force-dynamic';

function toDateString(d: Date): string {
  return d.toISOString().split('T')[0];
}

export async function GET(request: NextRequest) {
  try {
    const { data: session } = await auth.getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;
    const searchParams = request.nextUrl.searchParams;

    // 1. Parse date parameters
    const startStr = searchParams.get('startDate') || toDateString(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000));
    const endStr = searchParams.get('endDate') || toDateString(new Date());
    const granularity = (searchParams.get('granularity') as 'daily' | 'weekly') || 'daily';

    // 2. Parse other optional filters
    const filterStatus = searchParams.get('status') || '';
    const filterSource = searchParams.get('source') || '';
    const filterCompanyId = searchParams.get('companyId') || '';

    // Calculate durations to get the previous period
    const start = new Date(startStr);
    const end = new Date(endStr);
    
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return NextResponse.json({ message: 'Invalid date format' }, { status: 400 });
    }

    const durationMs = end.getTime() - start.getTime();
    const prevStart = new Date(start.getTime() - durationMs);
    const prevEnd = new Date(start.getTime());

    const prevStartStr = toDateString(prevStart);
    const prevEndStr = toDateString(prevEnd);

    // 3. Fetch applications for current and previous periods
    const appConditions = [
      eq(applications.userId, userId),
      gte(applications.appliedDate, startStr),
      lt(applications.appliedDate, toDateString(new Date(end.getTime() + 24 * 60 * 60 * 1000))),
    ];

    if (filterStatus) appConditions.push(eq(applications.status, filterStatus as any));
    if (filterSource) appConditions.push(eq(applications.source, filterSource as any));
    if (filterCompanyId) appConditions.push(eq(applications.companyId, filterCompanyId));

    const rawApps = await db
      .select()
      .from(applications)
      .where(and(...appConditions));

    // Previous period applications for deltas
    const prevAppConditions = [
      eq(applications.userId, userId),
      gte(applications.appliedDate, prevStartStr),
      lt(applications.appliedDate, startStr),
    ];
    if (filterStatus) prevAppConditions.push(eq(applications.status, filterStatus as any));
    if (filterSource) prevAppConditions.push(eq(applications.source, filterSource as any));
    if (filterCompanyId) prevAppConditions.push(eq(applications.companyId, filterCompanyId));

    const rawPrevApps = await db
      .select()
      .from(applications)
      .where(and(...prevAppConditions));

    // 4. Fetch events starting from the previous period's start date (to cover both periods and all future upcoming events)
    const eventConditions = [
      eq(events.userId, userId),
      gte(events.startAt, prevStart),
    ];
    const rawEvents = await db
      .select()
      .from(events)
      .where(and(...eventConditions));

    // Fetch goals
    const rawGoals = await db
      .select()
      .from(goals)
      .where(eq(goals.userId, userId));

    // Map DB applications to ApplicationItem interface
    const appsList: ApplicationItem[] = rawApps.map((a) => ({
      ...a,
      status: a.status as any,
      source: a.source as any,
    }));

    const prevAppsList: ApplicationItem[] = rawPrevApps.map((a) => ({
      ...a,
      status: a.status as any,
      source: a.source as any,
    }));

    // 5. Compute Metrics for current and previous periods
    const currentStats = computeStats(appsList.map((a) => ({ status: a.status, appliedDate: a.appliedDate })));
    const previousStats = computeStats(prevAppsList.map((a) => ({ status: a.status, appliedDate: a.appliedDate })));
    
    // Compute deltas
    const deltas = computeDeltas(currentStats, previousStats);

    // Headline metrics payload
    const tiles = {
      total: currentStats.total,
      interviewRate: currentStats.interviewRate,
      offers: currentStats.offers,
      rejections: currentStats.rejections,
      responseRate: currentStats.responseRate,
      deltas: {
        total: deltas.total,
        interviewRate: parseFloat(deltas.interviewRate.toFixed(1)),
        offers: deltas.offers,
        rejections: deltas.rejections,
        responseRate: parseFloat(deltas.responseRate.toFixed(1)),
      }
    };

    // Granular chart metrics
    const overTimeData = computeOverTime(appsList, startStr, endStr, granularity);
    const funnelData = computeFunnel(appsList, rawEvents);
    const statusDonutData = computeStatusBreakdown(appsList);
    const sourceBreakdownData = computeSourceBreakdown(appsList);
    const avgResponseDays = computeAverageResponseDays(appsList, rawEvents);

    // Fetch upcoming interview list (future items)
    const now = new Date();
    const upcomingInterviews = rawEvents
      .filter((e) => e.type === 'interview' && new Date(e.startAt) >= now)
      .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime())
      .slice(0, 5)
      .map((e) => {
        // Find company details
        const linkedApp = rawApps.find((app) => app.id === e.applicationId);
        return {
          id: e.id,
          title: e.title,
          startAt: e.startAt,
          location: e.location,
          interviewType: e.interviewType,
          companyName: linkedApp?.companyName || e.title,
        };
      });

    // Goals progress calculations (Phase 4 connection placeholder)
    const goalsProgress = rawGoals.map((g) => {
      // Find matching items inside goal window
      let progress = 0;
      const target = g.target;
      
      const deadlineDate = g.deadline ? new Date(g.deadline) : null;
      const goalStart = new Date(g.createdAt);
      
      if (g.type === 'applications') {
        progress = appsList.filter((a) => {
          const appDate = new Date(a.appliedDate);
          return appDate >= goalStart && (!deadlineDate || appDate <= deadlineDate);
        }).length;
      } else if (g.type === 'interviews') {
        progress = rawEvents.filter((e) => {
          const evDate = new Date(e.startAt);
          return e.type === 'interview' && evDate >= goalStart && (!deadlineDate || evDate <= deadlineDate);
        }).length;
      } else if (g.type === 'offers') {
        progress = appsList.filter((a) => {
          const appDate = new Date(a.appliedDate);
          return a.status === 'offer' && appDate >= goalStart && (!deadlineDate || appDate <= deadlineDate);
        }).length;
      }

      return {
        id: g.id,
        type: g.type,
        label: g.label || g.type.charAt(0).toUpperCase() + g.type.slice(1),
        target,
        progress: Math.min(target, progress),
        deadline: g.deadline,
        notes: g.notes,
      };
    });

    return NextResponse.json({
      tiles,
      overTime: overTimeData,
      funnel: funnelData,
      statusDonut: statusDonutData,
      sourceBreakdown: sourceBreakdownData,
      avgResponseDays,
      upcomingInterviews,
      goals: goalsProgress,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ message }, { status: 500 });
  }
}
