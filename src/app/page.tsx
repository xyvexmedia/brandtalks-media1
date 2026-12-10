import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';

export default async function Home() {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }
  if (session.effectiveUser.role === 'Admin') {
    redirect('/dashboard');
  }
  redirect('/staff/dashboard');
}
