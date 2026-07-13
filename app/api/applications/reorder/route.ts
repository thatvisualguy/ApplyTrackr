import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/server';
import { db } from '@/db';
import { applications } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function PUT(request: NextRequest) {
  try {
    const { data: session } = await auth.getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;
    const body = await request.json();

    const { applicationId, newStatus, orderedIds, sourceOrderedIds } = body;

    if (!applicationId || !newStatus || !Array.isArray(orderedIds)) {
      return NextResponse.json(
        { message: 'Missing required fields or invalid payload' },
        { status: 400 }
      );
    }

    // Run updates concurrently (Promise.all) on db directly, since neon-http does not support transaction sessions
    const updates = [];

    // 1. Update the moved card's status and updatedAt
    updates.push(
      db
        .update(applications)
        .set({ 
          status: newStatus, 
          updatedAt: new Date() 
        })
        .where(and(eq(applications.id, applicationId), eq(applications.userId, userId)))
    );

    // 2. Update boardOrder for all items in the destination column
    for (let i = 0; i < orderedIds.length; i++) {
      updates.push(
        db
          .update(applications)
          .set({ boardOrder: i })
          .where(and(eq(applications.id, orderedIds[i]), eq(applications.userId, userId)))
      );
    }

    // 3. Update boardOrder for all items in the source column if it was a cross-column drag
    if (Array.isArray(sourceOrderedIds) && sourceOrderedIds.length > 0) {
      for (let i = 0; i < sourceOrderedIds.length; i++) {
        updates.push(
          db
            .update(applications)
            .set({ boardOrder: i })
            .where(and(eq(applications.id, sourceOrderedIds[i]), eq(applications.userId, userId)))
        );
      }
    }

    await Promise.all(updates);

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json(
      { message },
      { status: 500 }
    );
  }
}
