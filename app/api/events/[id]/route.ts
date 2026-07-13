import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/server';
import { db } from '@/db';
import { events, eventReminders } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

// 1. PUT: Update an event and its reminders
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

    const {
      applicationId,
      companyId,
      title,
      type,
      startAt,
      endAt,
      allDay,
      location,
      interviewType,
      followUpMethod,
      notes,
      reminders,
    } = body;

    // Validation
    if (!title || !type || !startAt) {
      return NextResponse.json(
        { message: 'Title, type, and start date/time are required' },
        { status: 400 }
      );
    }

    // Update event details
    const [updatedEvent] = await db
      .update(events)
      .set({
        applicationId: applicationId || null,
        companyId: companyId || null,
        title: title.trim(),
        type,
        startAt: new Date(startAt),
        endAt: endAt ? new Date(endAt) : null,
        allDay: !!allDay,
        location: location ? location.trim() : null,
        interviewType: interviewType ? interviewType.trim() : null,
        followUpMethod: followUpMethod ? followUpMethod.trim() : null,
        notes: notes ? notes.trim() : null,
      })
      .where(and(eq(events.id, id), eq(events.userId, userId)))
      .returning();

    if (!updatedEvent) {
      return NextResponse.json(
        { message: 'Event not found or unauthorized' },
        { status: 404 }
      );
    }

    // Update reminders: Delete old and insert new
    await db.delete(eventReminders).where(eq(eventReminders.eventId, id));

    if (reminders && Array.isArray(reminders) && reminders.length > 0) {
      const reminderValues = reminders.map((offset: number) => ({
        eventId: id,
        offsetMinutes: offset,
      }));
      await db.insert(eventReminders).values(reminderValues);
    }

    return NextResponse.json({ ...updatedEvent, reminders: reminders || [] });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ message }, { status: 500 });
  }
}

// 2. DELETE: Delete an event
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

    // Delete event
    const [deletedEvent] = await db
      .delete(events)
      .where(and(eq(events.id, id), eq(events.userId, userId)))
      .returning();

    if (!deletedEvent) {
      return NextResponse.json(
        { message: 'Event not found or unauthorized' },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: 'Event deleted successfully' });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ message }, { status: 500 });
  }
}
