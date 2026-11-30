import { cache } from 'react';
import { createAnonClient } from './supabase/server';

export type Service = { id: number; slug: string; title: string; description: string | null; price_label: string | null; cta_label: string | null; highlighted: boolean; sort: number };
export type PriceItem = { id: number; title: string; details: string | null; price_label: string; needs_review: boolean; sort: number };
export type Product = { id: number; name: string; brand: string | null; size: string | null; category: string | null; description: string | null; price: number; image_url: string | null; active: boolean; featured: boolean; sort: number };
export type EventRow = { id: number; kind: 'training' | 'workshop' | 'online'; title: string; description: string | null; starts_at: string; seats: number | null; price_label: string | null; published: boolean };

export const SERVICE_KIND: Record<string, EventRow['kind'] | null> = { obucheniya: 'training', uorkshopi: 'workshop', sabitiya: 'online', konsultacii: null };

export const getServices = cache(async () => {
  const { data } = await createAnonClient().from('services').select('*').order('sort');
  return (data ?? []) as Service[];
});
export const getPriceItems = cache(async () => {
  const { data } = await createAnonClient().from('price_items').select('*').order('sort');
  return (data ?? []) as PriceItem[];
});
export const getProducts = cache(async () => {
  const { data } = await createAnonClient().from('products').select('*').eq('active', true).order('sort');
  return (data ?? []).map((p) => ({ ...p, price: Number(p.price) })) as Product[];
});
export const getUpcomingEvents = cache(async (kind?: EventRow['kind']) => {
  let q = createAnonClient().from('events').select('*').eq('published', true).gt('starts_at', new Date().toISOString()).order('starts_at');
  if (kind) q = q.eq('kind', kind);
  const { data } = await q;
  return (data ?? []) as EventRow[];
});

/** Продуктът е с качена снимка → показва я; иначе рамка „СНИМКА“ */
export const productName = (p: Pick<Product, 'name' | 'size'>) => (p.size && !/комплект/i.test(p.size) ? `${p.name}, ${p.size}` : p.name);

/** Снимки на продукти, които още не са в магазина — показват се само като украса на началната страница. */
export const HOME_DECOR: { src: string; name: string }[] = [
  { src: '/products/tierra-verde-banya.webp', name: 'Препарат за почистване на баня с БИО мента' },
];
