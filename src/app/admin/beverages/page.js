import { redirect } from 'next/navigation';

export default function AdminBeveragesRedirect() {
  redirect('/admin/menus?tab=DO_UONG');
}
