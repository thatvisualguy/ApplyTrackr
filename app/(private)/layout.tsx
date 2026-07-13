import { auth } from '@/lib/auth/server';
import { redirect } from 'next/navigation';
import AppLayout from '@/components/layout/app-layout';
import { db } from '@/db';
import { users } from '@/db/schema';

export const dynamic = 'force-dynamic';

export default async function PrivateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // 1. Secure Server-Side Auth Check
  const { data } = await auth.getSession();
  
  if (!data) {
    redirect('/auth/signin');
  }

  const user = data.user;

  // 2. Sync/upsert user record to local users mirror table
  try {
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
  } catch (error) {
    console.error('Failed to sync user to db mirror:', error);
  }

  // 3. Pass authenticated user context into Client App Layout
  return (
    <AppLayout user={{ name: user.name || 'User', email: user.email }}>
      {children}
    </AppLayout>
  );
}
