'use client';
import Link from 'next/link';
import { useActionState } from 'react';
import { placeOrder } from '@/app/actions';
import { useCartProducts } from './CartView';
import { Msg, Submit } from './Forms';
import { euro } from '@/lib/format';

type Ful = { fulfillment: 'delivery' } | { fulfillment: 'pickup'; pickup_address: string; pickup_hours: string };

export function OrderForm({ ful, profile }: { ful: Ful; profile: { full_name: string | null; phone: string | null; address: string | null } | null }) {
  const [state, run] = useActionState(placeOrder, null);
  const { loading, lines, total } = useCartProducts();
  if (loading) return <p className="empty">Зареждам количката…</p>;
  if (!lines.length) return <div className="empty"><p>Количката е празна.</p><div className="btns" style={{ marginTop: 20 }}><Link href="/magazin" className="btn b">Към магазина</Link></div></div>;
  return (
    <form action={run} className="form narrow">
      <input type="hidden" name="items" value={JSON.stringify(lines.map((l) => ({ id: l.id, qty: l.qty })))} />
      <div className="box">
        <h2 style={{ fontSize: 24, marginBottom: 12 }}>Поръчката ти</h2>
        <div className="list">
          {lines.map((l) => <div className="item" key={l.id} style={{ padding: '12px 0' }}><span>{l.p.name} × {l.qty}</span><b>{euro(l.p.price * l.qty)}</b></div>)}
        </div>
        <div className="total"><span>Общо</span><span>{euro(total)}</span></div>
        <p className="muted"><b>Плащане при получаване.</b> Никакво онлайн плащане.</p>
      </div>
      <fieldset className="box">
        <legend>{ful.fulfillment === 'delivery' ? 'Доставка до адрес' : 'Вземане от място'}</legend>
        {ful.fulfillment === 'pickup' && (
          <div className="box" style={{ padding: 18, borderRadius: 18 }}>
            <p><b>Адрес за вземане:</b> {ful.pickup_address || 'ще бъде потвърден'}</p>
            {ful.pickup_hours && <p><b>Работно време:</b> {ful.pickup_hours}</p>}
          </div>
        )}
        <div className="grid2">
          <label>Име<input name="name" required minLength={2} maxLength={100} autoComplete="name" defaultValue={profile?.full_name ?? ''} /></label>
          <label>Телефон<input name="phone" type="tel" required maxLength={40} autoComplete="tel" defaultValue={profile?.phone ?? ''} /></label>
        </div>
        {ful.fulfillment === 'delivery' && (
          <label>Адрес за доставка<textarea name="address" required maxLength={300} autoComplete="street-address" defaultValue={profile?.address ?? ''} style={{ minHeight: 80 }} /></label>
        )}
        <label>Бележка (по желание)<textarea name="note" maxLength={1000} style={{ minHeight: 80 }} /></label>
      </fieldset>
      <Msg state={state} />
      <Submit className="btn b w" pending="Изпращам…">Поръчай — плащане при получаване</Submit>
    </form>
  );
}
