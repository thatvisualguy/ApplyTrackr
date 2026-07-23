import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/server';
import { db } from '@/db';
import { users } from '@/db/schema';
import { cookies } from 'next/headers';

export async function GET(request: NextRequest) {
  try {
    const { data: session } = await auth.getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const user = session.user;

    // Sync/upsert user record to local users mirror table
    await db.insert(users)
      .values({
        id: user.id,
        email: user.email,
        fullName: user.name || 'User',
        avatarUrl: user.image || null,
      })
      .onConflictDoUpdate({
        target: users.id,
        set: {
          email: user.email,
          fullName: user.name || 'User',
          avatarUrl: user.image || null,
        }
      });

    // Set user_synced cookie to bypass this check on subsequent page loads
    const cookieStore = await cookies();
    cookieStore.set('user_synced', 'true', {
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/',
      secure: process.env.NODE_ENV === 'production',
      httpOnly: false, // Set to false so client JS can read it
      sameSite: 'lax',
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json({ message }, { status: 500 });
  }
}
