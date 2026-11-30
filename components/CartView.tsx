'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useCart } from './Cart';
import { euro } from '@/lib/format';
import { createClient } from '@/lib/supabase/client';

export type CartProduct = { id: number; name: string; size: string | null; price: number; image_url: string | null };

/** Зарежда текущите цени на продуктите в количката (цените в поръчката пак се взимат от базата). */
export function useCartProducts() {
  const { items, ready } = useCart();
  const [prods, setProds] = useState<Map<number, CartProduct> | null>(null);
  const ids = items.map((i) => i.id).sort().join(',');
  useEffect(() => {
    if (!ready) return;
    if (!ids) { setProds(new Map()); return; }
    createClient().from('products').select('id, name, size, price, image_url').eq('active', true).in('id', ids.split(',').map(Number))
      .then(({ data }) => setProds(new Map((data ?? []).map((p) => [p.id, { ...p, price: Number(p.price) }]))));
  }, [ids, ready]);
  const lines = prods ? items.filter((i) => prods.has(i.id)).map((i) => ({ ...i, p: prods.get(i.id)! })) : [];
  const total = lines.reduce((a, l) => a + l.p.price * l.qty, 0);
  const missing = prods ? items.filter((i) => !prods.has(i.id)) : [];
  return { loading: !prods, lines, total, missing };
}

export function CartView() {
  const { set } = useCart();
  const { loading, lines, total, missing } = useCartProducts();
  useEffect(() => { missing.forEach((m) => set(m.id, 0)); }, [missing, set]);
  if (loading) return <p className="empty">Зареждам количката…</p>;
  if (!lines.length) return <div className="empty"><p>Количката е празна.</p><div className="btns" style={{ marginTop: 20 }}><Link href="/magazin" className="btn b">Към магазина</Link></div></div>;
  return (
    <div className="narrow">
      <div className="list">
        {lines.map((l) => (
          <div className="item" key={l.id}>
            <div style={{ flex: '1 1 260px' }}><b>{l.p.name}</b><p className="muted">{l.p.size} · {euro(l.p.price)}</p></div>
            <div className="qty" role="group" aria-label={`Количество: ${l.p.name}`}>
              <button type="button" onClick={() => set(l.id, l.qty - 1)} aria-label="По-малко">−</button>
              <span aria-live="polite">{l.qty}</span>
              <button type="button" onClick={() => set(l.id, l.qty + 1)} aria-label="Повече">+</button>
            </div>
            <b style={{ minWidth: 90, textAlign: 'right' }}>{euro(l.p.price * l.qty)}</b>
            <button type="button" className="link" onClick={() => set(l.id, 0)} aria-label={`Премахни ${l.p.name}`}>Премахни</button>
          </div>
        ))}
      </div>
      <div className="total"><span>Общо</span><span>{euro(total)}</span></div>
      <p className="muted" style={{ marginBottom: 24 }}><b>Без онлайн плащане</b> — плащаш при получаване.</p>
      <div className="btns" style={{ justifyContent: 'flex-end' }}>
        <Link href="/magazin" className="btn">Още продукти</Link>
        <Link href="/porachka" className="btn b">Към поръчката →</Link>
      </div>
    </div>
  );
}
