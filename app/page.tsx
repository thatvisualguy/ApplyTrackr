import { auth } from '@/lib/auth/server';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function IndexPage() {
  const { data } = await auth.getSession();
  if (data) {
    redirect('/dashboard');
  } else {
    redirect('/auth/signin');
  }
}
