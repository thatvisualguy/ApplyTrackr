import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/server';
import { db } from '@/db';
import { applications, companies } from '@/db/schema';
import { eq, and, ilike } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

// 1. PUT: Update an application
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { data: session } = await auth.getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;
    const { id } = await params;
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

    // Update application
    const [updatedApp] = await db
      .update(applications)
      .set({
        companyId: verifiedCompanyId,
        companyName,
        role,
        status,
        appliedDate,
        jobUrl,
        source,
        notes,
        updatedAt: new Date(),
      })
      .where(and(eq(applications.id, id), eq(applications.userId, userId)))
      .returning();

    if (!updatedApp) {
      return NextResponse.json(
        { message: 'Application not found or unauthorized' },
        { status: 404 }
      );
    }

    return NextResponse.json(updatedApp);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json(
      { message },
      { status: 500 }
    );
  }
}

// 2. DELETE: Delete an application
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { data: session } = await auth.getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;
    const { id } = await params;

    // Delete application
    const [deletedApp] = await db
      .delete(applications)
      .where(and(eq(applications.id, id), eq(applications.userId, userId)))
      .returning();

    if (!deletedApp) {
      return NextResponse.json(
        { message: 'Application not found or unauthorized' },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: 'Application deleted successfully' });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json(
      { message },
      { status: 500 }
    );
  }
}
