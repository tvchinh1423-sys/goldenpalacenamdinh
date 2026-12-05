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
  return <PrintBrochureClient {...data} />;
}
