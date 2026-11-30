import Link from 'next/link';
import { dateTimeBg, euro, FULFILLMENT, ORDER_STATUS } from '@/lib/format';
import { getSession } from '@/lib/supabase/server';

export const metadata = { title: 'Поръчки' };

export default async function Porachki({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const { s } = await searchParams;
  const { sb } = await getSession();
  let q = sb.from('orders').select('id, status, fulfillment, name, phone, total, created_at').order('created_at', { ascending: false }).limit(200);
  if (s && s in ORDER_STATUS) q = q.eq('status', s);
  const { data } = await q;
  return (
    <>
      <h1>Поръчки</h1>
      <nav className="chips" aria-label="Филтър по статус" style={{ justifyContent: 'flex-start', marginBottom: 24 }}>
        <Link href="/admin/porachki" className={'chip' + (!s ? ' on' : '')} style={{ padding: '12px 18px', textDecoration: 'none' }}>Всички</Link>
        {Object.entries(ORDER_STATUS).map(([k, v]) => (
          <Link key={k} href={`/admin/porachki?s=${k}`} className={'chip' + (s === k ? ' on' : '')} style={{ padding: '12px 18px', textDecoration: 'none' }}>{v}</Link>
        ))}
      </nav>
      {!data?.length ? <p className="empty">Няма поръчки.</p> : (
        <div className="scroll">
          <table className="tbl stack">
            <thead><tr><th>№</th><th>Дата</th><th>Клиент</th><th>Начин</th><th>Статус</th><th className="n">Сума</th></tr></thead>
            <tbody>{data.map((o) => (
              <tr key={o.id}>
                <td data-l="№"><Link href={`/admin/porachki/${o.id}`}><b>№{o.id}</b></Link></td>
                <td data-l="Дата">{dateTimeBg(o.created_at)}</td>
                <td data-l="Клиент">{o.name} · {o.phone}</td>
                <td data-l="Начин">{FULFILLMENT[o.fulfillment]}</td>
                <td data-l="Статус"><span className={'tag' + (o.status === 'new' ? ' b' : '')}>{ORDER_STATUS[o.status]}</span></td>
                <td data-l="Сума" className="n">{euro(o.total)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </>
  );
}
