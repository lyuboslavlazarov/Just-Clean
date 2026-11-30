import { redirect } from 'next/navigation';
import { AdminNav } from '@/components/AdminNav';
import { getSession } from '@/lib/supabase/server';

export const metadata = { title: { default: 'Админ', template: '%s · Админ · Just Clean' }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, isAdmin } = await getSession();
  if (!user) redirect('/vhod?next=/admin');
  if (!isAdmin) redirect('/');
  return (
    <div className="admin">
      <aside className="aside"><AdminNav /></aside>
      <div className="amain">{children}</div>
    </div>
  );
}
