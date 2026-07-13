import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/server';
import { db } from '@/db';
import { companies } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { getFaviconUrl } from '@/lib/utils';

export const dynamic = 'force-dynamic';

// 1. PUT: Update a company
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

    const { name, website, location, notes } = body;

    if (!name) {
      return NextResponse.json({ message: 'Company name is required' }, { status: 400 });
    }

    const logoUrl = await getFaviconUrl(website);

    const [updatedCompany] = await db
      .update(companies)
      .set({
        name,
        website: website || null,
        logoUrl,
        location: location || null,
        notes: notes || null,
      })
      .where(and(eq(companies.id, id), eq(companies.userId, userId)))
      .returning();

    if (!updatedCompany) {
      return NextResponse.json({ message: 'Company not found or unauthorized' }, { status: 404 });
    }

    return NextResponse.json(updatedCompany);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ message }, { status: 500 });
  }
}

// 2. DELETE: Delete a company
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

    const [deletedCompany] = await db
      .delete(companies)
      .where(and(eq(companies.id, id), eq(companies.userId, userId)))
      .returning();

    if (!deletedCompany) {
      return NextResponse.json({ message: 'Company not found or unauthorized' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Company deleted successfully' });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ message }, { status: 500 });
  }
}
