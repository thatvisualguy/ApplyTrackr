import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/server';
import { db } from '@/db';
import { applications, companies } from '@/db/schema';
import { eq, and, desc, count, or, ilike } from 'drizzle-orm';
import { computeStats, computeDeltas, getMonthPeriods } from '@/lib/metrics';

export const dynamic = 'force-dynamic';

function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

// 1. GET: Fetch paginated applications and summary counts
export async function GET(request: NextRequest) {
  try {
    const { data: session } = await auth.getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;

    // Parse query params
    const searchParams = request.nextUrl.searchParams;
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.max(1, parseInt(searchParams.get('limit') || '10'));
    const offset = (page - 1) * limit;

    // Fetch paginated applications with company logos
    const appsList = await db
      .select({
        id: applications.id,
        userId: applications.userId,
        companyId: applications.companyId,
        companyName: applications.companyName,
        role: applications.role,
        status: applications.status,
        appliedDate: applications.appliedDate,
        jobUrl: applications.jobUrl,
        source: applications.source,
        notes: applications.notes,
        boardOrder: applications.boardOrder,
        createdAt: applications.createdAt,
        updatedAt: applications.updatedAt,
        logoUrl: companies.logoUrl,
      })
      .from(applications)
      .leftJoin(
        companies,
        and(
          eq(companies.userId, userId),
          or(
            eq(applications.companyId, companies.id),
            ilike(companies.name, applications.companyName)
          )
        )
      )
      .where(eq(applications.userId, userId))
      .orderBy(desc(applications.appliedDate), desc(applications.createdAt))
      .limit(limit)
      .offset(offset);

    // Fetch total count for pagination
    const [totalRes] = await db
      .select({ count: count() })
      .from(applications)
      .where(eq(applications.userId, userId));

    const totalApps = totalRes?.count || 0;

    // Fetch summary counts for cards
    const [interviewRes] = await db
      .select({ count: count() })
      .from(applications)
      .where(and(eq(applications.userId, userId), eq(applications.status, 'interview')));

    const [offerRes] = await db
      .select({ count: count() })
      .from(applications)
      .where(and(eq(applications.userId, userId), eq(applications.status, 'offer')));

    const [rejectedRes] = await db
      .select({ count: count() })
      .from(applications)
      .where(and(eq(applications.userId, userId), eq(applications.status, 'rejected')));

    // Period-scoped stats (This Month vs Last Month) for dashboard deltas
    const { current, previous } = getMonthPeriods();
    const periodApps = await db
      .select({ status: applications.status, appliedDate: applications.appliedDate })
      .from(applications)
      .where(eq(applications.userId, userId));

    const currentPeriodApps = periodApps.filter(
      (a) => a.appliedDate >= toDateKey(current.start) && a.appliedDate < toDateKey(current.end)
    );
    const previousPeriodApps = periodApps.filter(
      (a) => a.appliedDate >= toDateKey(previous.start) && a.appliedDate < toDateKey(previous.end)
    );

    const currentStats = computeStats(currentPeriodApps);
    const previousStats = computeStats(previousPeriodApps);
    const deltas = computeDeltas(currentStats, previousStats);

    return NextResponse.json({
      applications: appsList,
      pagination: {
        total: totalApps,
        page,
        limit,
        pages: Math.ceil(totalApps / limit),
      },
      stats: {
        total: totalApps,
        interviews: interviewRes?.count || 0,
        offers: offerRes?.count || 0,
        rejections: rejectedRes?.count || 0,
      },
      period: {
        current: currentStats,
        previous: previousStats,
        deltas,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json(
      { message },
      { status: 500 }
    );
  }
}

// 2. POST: Create a new application
export async function POST(request: NextRequest) {
  try {
    const { data: session } = await auth.getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;
    const body = await request.json();

    const { companyId, companyName, role, status, appliedDate, jobUrl, source, notes } = body;

    // Server-side validation
    if (!companyName || !role || !status || !appliedDate) {
      return NextResponse.json(
        { message: 'Missing required fields' },
        { status: 400 }
      );
    }

    // If a companyId was passed, verify it belongs to this user before linking.
    // If not, try to find an existing company with the same name to link to.
    let verifiedCompanyId: string | null = null;
    if (companyId) {
      const [company] = await db
        .select({ id: companies.id })
        .from(companies)
        .where(and(eq(companies.id, companyId), eq(companies.userId, userId)));
      verifiedCompanyId = company?.id ?? null;
    } else if (companyName) {
      const [company] = await db
        .select({ id: companies.id })
        .from(companies)
        .where(and(ilike(companies.name, companyName.trim()), eq(companies.userId, userId)));
      verifiedCompanyId = company?.id ?? null;
    }

    // Insert application
    const [newApp] = await db
      .insert(applications)
      .values({
        userId,
        companyId: verifiedCompanyId,
        companyName,
        role,
        status,
        appliedDate,
        jobUrl,
        source,
        notes,
        boardOrder: 0,
      })
      .returning();

    return NextResponse.json(newApp, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json(
      { message },
      { status: 500 }
    );
  }
}
