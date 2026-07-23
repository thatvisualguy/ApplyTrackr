import { auth } from '@/lib/auth/server';
import { redirect } from 'next/navigation';
import AppLayout from '@/components/layout/app-layout';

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

  // 2. Pass authenticated user context into Client App Layout
  return (
    <AppLayout user={{ name: user.name || 'User', email: user.email }}>
      {children}
    </AppLayout>
  );
}
