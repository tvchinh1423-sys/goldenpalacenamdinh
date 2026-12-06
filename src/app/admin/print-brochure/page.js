import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth-options';
import { getBrochureLiveData } from '@/lib/brochure-data';
import PrintBrochureClient from './PrintBrochureClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function AdminPrintBrochurePage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/admin/login');
  if (session.user?.role !== 'ADMIN' && session.user?.role !== 'STAFF') {
    redirect('/admin/personalize');
  }

  const data = await getBrochureLiveData();

  const todayDate = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date());

  return (
    <PrintBrochureClient
      {...data}
      todayDate={todayDate}
      userRole={session.user?.role || 'STAFF'}
    />
  );
}
