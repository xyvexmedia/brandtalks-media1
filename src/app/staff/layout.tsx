import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';

export default async function StaffGuardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (!session) {
    redirect('/login');
  }

  if (session.effectiveUser.role === 'Admin') {
    redirect('/dashboard');
  }

  return <>{children}</>;
}
