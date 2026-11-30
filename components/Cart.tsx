'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export type CartItem = { id: number; qty: number };
type Ctx = { items: CartItem[]; count: number; ready: boolean; add: (id: number, qty?: number) => void; set: (id: number, qty: number) => void; clear: () => void };

const CartCtx = createContext<Ctx | null>(null);
const KEY = 'jc_cart';

const clean = (x: unknown): CartItem[] =>
  Array.isArray(x)
    ? x.map((i) => ({ id: Number(i?.id), qty: Math.max(1, Math.min(99, Math.floor(Number(i?.qty)) || 1)) })).filter((i) => Number.isInteger(i.id) && i.id > 0)
    : [];

function merge(a: CartItem[], b: CartItem[]) {
  const m = new Map<number, number>();
  for (const i of [...a, ...b]) m.set(i.id, Math.max(m.get(i.id) ?? 0, i.qty));
  return [...m].map(([id, qty]) => ({ id, qty }));
}

export function CartProvider({ userId, children }: { userId: string | null; children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const synced = useRef<string | null>(null);

  useEffect(() => {
    let local: CartItem[] = [];
    try { local = clean(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch {}
    setItems(local);
    setReady(true);
  }, []);

  // При вход: сливане на количката от браузъра с тази в профила
  useEffect(() => {
    if (!ready || !userId || synced.current === userId) return;
    synced.current = userId;
    const sb = createClient();
    sb.from('carts').select('items').eq('user_id', userId).maybeSingle().then(({ data }) => {
      setItems((cur) => merge(cur, clean(data?.items)));
    });
  }, [ready, userId]);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch {}
    if (userId && synced.current === userId) {
      createClient().from('carts').upsert({ user_id: userId, items, updated_at: new Date().toISOString() }).then(() => {});
    }
  }, [items, ready, userId]);

  const add = useCallback((id: number, qty = 1) => setItems((cur) => {
    const f = cur.find((i) => i.id === id);
    return f ? cur.map((i) => (i.id === id ? { ...i, qty: Math.min(99, i.qty + qty) } : i)) : [...cur, { id, qty }];
  }), []);
  const set = useCallback((id: number, qty: number) => setItems((cur) =>
    qty <= 0 ? cur.filter((i) => i.id !== id) : cur.map((i) => (i.id === id ? { ...i, qty: Math.min(99, qty) } : i))), []);
  const clear = useCallback(() => setItems([]), []);

  return <CartCtx.Provider value={{ items, count: items.reduce((a, i) => a + i.qty, 0), ready, add, set, clear }}>{children}</CartCtx.Provider>;
}

export function useCart() {
  const c = useContext(CartCtx);
  if (!c) throw new Error('CartProvider липсва');
  return c;
}

export function AddToCart({ id, name, label = 'Добави', className = 'btn b s' }: { id: number; name: string; label?: string; className?: string }) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);
  return (
    <button type="button" className={className} aria-label={`${label}: ${name}`}
      onClick={() => { add(id); setAdded(true); setTimeout(() => setAdded(false), 1600); }}>
      {added ? 'Добавено' : label}
      <span className="sr-only" aria-live="polite">{added ? `${name} е в количката` : ''}</span>
    </button>
  );
}

export function CartCount() {
  const { count } = useCart();
  return <>Количка ({count})</>;
}
