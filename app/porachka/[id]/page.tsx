import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ClearCart } from '@/components/ClearCart';
import { euro, FULFILLMENT, ORDER_STATUS } from '@/lib/format';
import { getSession } from '@/lib/supabase/server';

export const metadata = { title: 'Благодарим!' };

export default async function OrderDone({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ nova?: string }> }) {
  const [{ id }, { nova }] = await Promise.all([params, searchParams]);
  if (!/^\d+$/.test(id)) notFound();
  const { sb } = await getSession();
  const { data: o } = await sb.from('orders').select('*, order_items(*)').eq('id', id).maybeSingle();
  if (!o) notFound();
  return (
    <div className="page">
      {nova && <ClearCart />}
      <div className="page-head">
        <p className="cap">{nova ? 'Поръчката е приета' : 'Поръчка'}</p>
        <h1 className="h2">{nova ? `Благодарим! Поръчка №${o.id}` : `Поръчка №${o.id}`}</h1>
        <p>Статус: <b>{ORDER_STATUS[o.status]}</b> · {FULFILLMENT[o.fulfillment]} · плащане при получаване</p>
      </div>
      <div className="narrow">
        <div className="list">
          {o.order_items.map((i: { id: number; name: string; qty: number; price: number }) => (
            <div className="item" key={i.id}><span>{i.name} × {i.qty}</span><b>{euro(Number(i.price) * i.qty)}</b></div>
          ))}
        </div>
        <div className="total"><span>Общо</span><span>{euro(o.total)}</span></div>
        {o.address && <p><b>Адрес:</b> {o.address}</p>}
        <div className="btns" style={{ marginTop: 32 }}><Link href="/profil" className="btn b">Моите поръчки</Link><Link href="/magazin" className="btn">Към магазина</Link></div>
      </div>
    </div>
  );
}
