import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/server';
import { db } from '@/db';
import { events, eventReminders, applications, companies } from '@/db/schema';
import { eq, inArray } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

interface EventWithMetadata {
  id: string;
  userId: string;
  applicationId: string | null;
  companyId: string | null;
  title: string;
  type: 'interview' | 'follow_up' | 'deadline' | 'networking' | 'personal';
  startAt: Date;
  endAt: Date | null;
  allDay: boolean;
  location: string | null;
  interviewType: string | null;
  followUpMethod: string | null;
  notes: string | null;
  createdAt: Date;
  companyName: string;
  role: string;
  companyLogoUrl: string | null;
  reminders: number[];
}

// 1. GET: Fetch all user events with metadata and reminders
export async function GET(_request: NextRequest) {
  try {
    const { data: session } = await auth.getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;

    // Fetch events with application/company names and logos
    const rawEvents = await db
      .select({
        id: events.id,
        userId: events.userId,
        applicationId: events.applicationId,
        companyId: events.companyId,
        title: events.title,
        type: events.type,
        startAt: events.startAt,
        endAt: events.endAt,
        allDay: events.allDay,
        location: events.location,
        interviewType: events.interviewType,
        followUpMethod: events.followUpMethod,
        notes: events.notes,
        createdAt: events.createdAt,
        applicationCompanyName: applications.companyName,
        applicationRole: applications.role,
        companyNameDirect: companies.name,
        companyLogoUrl: companies.logoUrl,
      })
      .from(events)
      .leftJoin(applications, eq(events.applicationId, applications.id))
      .leftJoin(companies, eq(events.companyId, companies.id))
      .where(eq(events.userId, userId))
      .orderBy(events.startAt);

    let eventsWithReminders: EventWithMetadata[] = [];

    if (rawEvents.length > 0) {
      const eventIds = rawEvents.map((e) => e.id);

      // Fetch all reminders for the retrieved events
      const reminders = await db
        .select()
        .from(eventReminders)
        .where(inArray(eventReminders.eventId, eventIds));

      // Group reminders by eventId
      const remindersMap = reminders.reduce((acc, r) => {
        if (!acc[r.eventId]) acc[r.eventId] = [];
        acc[r.eventId].push(r.offsetMinutes);
        return acc;
      }, {} as Record<string, number[]>);

      // Map everything together
      eventsWithReminders = rawEvents.map((e) => {
        const companyName = e.companyNameDirect || e.applicationCompanyName || '';
        return {
          id: e.id,
          userId: e.userId,
          applicationId: e.applicationId,
          companyId: e.companyId,
          title: e.title,
          type: e.type,
          startAt: e.startAt,
          endAt: e.endAt,
          allDay: e.allDay,
          location: e.location,
          interviewType: e.interviewType,
          followUpMethod: e.followUpMethod,
          notes: e.notes,
          createdAt: e.createdAt,
          companyName,
          role: e.applicationRole || '',
          companyLogoUrl: e.companyLogoUrl,
          reminders: remindersMap[e.id] || [],
        };
      });
    }

    return NextResponse.json({ events: eventsWithReminders });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ message }, { status: 500 });
  }
}

// 2. POST: Create a new event with optional reminders
export async function POST(request: NextRequest) {
  try {
    const { data: session } = await auth.getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;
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

    // Insert the event
    const [newEvent] = await db
      .insert(events)
      .values({
        userId,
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
      .returning();

    // Insert reminders if provided
    if (reminders && Array.isArray(reminders) && reminders.length > 0) {
      const reminderValues = reminders.map((offset: number) => ({
        eventId: newEvent.id,
        offsetMinutes: offset,
      }));
      await db.insert(eventReminders).values(reminderValues);
    }

    return NextResponse.json({ ...newEvent, reminders: reminders || [] }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ message }, { status: 500 });
  }
}
