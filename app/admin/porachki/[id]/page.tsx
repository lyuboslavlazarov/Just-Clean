import Link from 'next/link';
import { notFound } from 'next/navigation';
import { setOrderStatus } from '@/app/admin/actions';
import { Submit } from '@/components/Forms';
import { dateTimeBg, euro, FULFILLMENT, ORDER_STATUS } from '@/lib/format';
import { getSession } from '@/lib/supabase/server';

export default async function Order({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const { sb } = await getSession();
  const { data: o } = await sb.from('orders').select('*, order_items(*)').eq('id', id).maybeSingle();
  if (!o) notFound();
  const flow = o.fulfillment === 'delivery' ? ['new', 'confirmed', 'sent', 'done'] : ['new', 'confirmed', 'ready', 'done'];
  return (
    <>
      <p style={{ marginBottom: 16 }}><Link href="/admin/porachki">← Поръчки</Link></p>
      <h1>Поръчка №{o.id}</h1>
      <div className="box" style={{ marginBottom: 24 }}>
        <p><b>Статус:</b> <span className={'tag' + (o.status === 'new' ? ' b' : '')}>{ORDER_STATUS[o.status]}</span></p>
        <p><b>Дата:</b> {dateTimeBg(o.created_at)}</p>
        <p><b>Начин:</b> {FULFILLMENT[o.fulfillment]} · плащане при получаване</p>
        <p><b>Клиент:</b> {o.name} · <a href={`tel:${o.phone}`}>{o.phone}</a></p>
        {o.address && <p><b>Адрес:</b> {o.address}</p>}
        {o.note && <p className="pre"><b>Бележка:</b> {o.note}</p>}
      </div>
      <div className="list">
        {o.order_items.map((i: { id: number; name: string; qty: number; price: number }) => (
          <div className="item" key={i.id}><span>{i.name} × {i.qty} · {euro(i.price)}</span><b>{euro(Number(i.price) * i.qty)}</b></div>
        ))}
      </div>
      <div className="total"><span>Общо</span><span>{euro(o.total)}</span></div>
      <h2>Смени статуса</h2>
      <div className="btns" style={{ justifyContent: 'flex-start' }}>
        {[...flow, 'cancelled'].filter((s) => s !== o.status).map((s) => (
          <form key={s} action={setOrderStatus}>
            <input type="hidden" name="id" value={o.id} /><input type="hidden" name="status" value={s} />
            <Submit className={'btn s' + (s === flow[flow.indexOf(o.status) + 1] ? ' b' : '')}>{ORDER_STATUS[s]}</Submit>
          </form>
        ))}
      </div>
    </>
  );
}
