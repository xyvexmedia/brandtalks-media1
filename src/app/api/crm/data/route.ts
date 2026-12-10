import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getCrmData } from '@/app/actions/crm';

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const res = await getCrmData();
  if (!res.success) {
    return NextResponse.json({ success: false, error: res.error }, { status: 500 });
  }

  return NextResponse.json(res);
}
