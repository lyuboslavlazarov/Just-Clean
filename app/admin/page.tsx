import Link from 'next/link';
import { getSession } from '@/lib/supabase/server';

export default async function Dashboard() {
  const { sb } = await getSession();
  const c = (t: string) => sb.from(t).select('*', { count: 'exact', head: true });
  const [newO, toSend, users, signups, plans, consults] = await Promise.all([
    c('orders').eq('status', 'new'), c('orders').eq('status', 'confirmed'), sb.rpc('admin_users'),
    c('event_signups'), c('plans'), c('consultation_requests').eq('status', 'new'),
  ]);
  const k = [
    ['/admin/porachki?s=new', newO.count ?? 0, 'нови поръчки'],
    ['/admin/porachki?s=confirmed', toSend.count ?? 0, 'за изпращане / подготовка'],
    ['/admin/konsultacii', consults.count ?? 0, 'нови заявки за консултация'],
    ['/admin/potrebiteli', (users.data as unknown[] | null)?.length ?? 0, 'регистрирани'],
    ['/admin/sabitiya', signups.count ?? 0, 'записани за събития'],
    ['/admin/plan', plans.count ?? 0, 'годишни планове'],
  ] as const;
  return (
    <>
      <h1>Табло</h1>
      <div className="kpis">{k.map(([href, n, l]) => <Link key={l} href={href}><b>{n}</b>{l}</Link>)}</div>
    </>
  );
}
