import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/server';
import { db } from '@/db';
import { companies } from '@/db/schema';
import { eq, and, desc, count, ilike } from 'drizzle-orm';
import { getFaviconUrl } from '@/lib/utils';

export const dynamic = 'force-dynamic';

// 1. GET: Fetch paginated companies, or search by name via ?q=
export async function GET(request: NextRequest) {
  try {
    const { data: session } = await auth.getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;

    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get('q')?.trim();

    // Lightweight search mode for autocomplete — no pagination metadata needed.
    if (query) {
      const results = await db
        .select()
        .from(companies)
        .where(and(eq(companies.userId, userId), ilike(companies.name, `%${query}%`)))
        .orderBy(desc(companies.createdAt))
        .limit(8);

      return NextResponse.json({ companies: results });
    }

    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.max(1, parseInt(searchParams.get('limit') || '10'));
    const offset = (page - 1) * limit;

    const companiesList = await db
      .select()
      .from(companies)
      .where(eq(companies.userId, userId))
      .orderBy(desc(companies.createdAt))
      .limit(limit)
      .offset(offset);

    const [totalRes] = await db
      .select({ count: count() })
      .from(companies)
      .where(eq(companies.userId, userId));

    const totalCompanies = totalRes?.count || 0;

    return NextResponse.json({
      companies: companiesList,
      pagination: {
        total: totalCompanies,
        page,
        limit,
        pages: Math.ceil(totalCompanies / limit),
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ message }, { status: 500 });
  }
}

// 2. POST: Create a new company
export async function POST(request: NextRequest) {
  try {
    const { data: session } = await auth.getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;
    const body = await request.json();

    const { name, website, location, notes } = body;

    if (!name) {
      return NextResponse.json({ message: 'Company name is required' }, { status: 400 });
    }

    const logoUrl = await getFaviconUrl(website);

    const [newCompany] = await db
      .insert(companies)
      .values({
        userId,
        name,
        website: website || null,
        logoUrl,
        location: location || null,
        notes: notes || null,
      })
      .returning();

    return NextResponse.json(newCompany, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ message }, { status: 500 });
  }
}
