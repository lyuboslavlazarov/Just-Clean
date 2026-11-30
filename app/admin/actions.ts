'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { State } from '@/app/actions';
import { CONTENT_DEFAULTS, type ContentKey } from '@/lib/content';
import { bgError } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';

async function admin() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/vhod?next=/admin');
  const { data } = await sb.from('profiles').select('is_admin').eq('id', user.id).maybeSingle();
  if (!data?.is_admin) redirect('/');
  return sb;
}
const str = (f: FormData, k: string, max = 2000) => String(f.get(k) ?? '').trim().slice(0, max);
const num = (f: FormData, k: string) => { const v = str(f, k); return v === '' ? null : Number(v); };
const bool = (f: FormData, k: string) => f.get(k) === 'on' || f.get(k) === 'true';
const done = (error: { message: string } | null, paths: string[], ok = 'Запазено.'): State => {
  if (error) return { error: bgError(error.message) };
  paths.forEach((p) => revalidatePath(p, p === '/' ? 'layout' : 'page'));
  return { ok };
};

// ── съдържание ──────────────────────────────────────────────
export async function saveContent(_: State, f: FormData): Promise<State> {
  const sb = await admin();
  const key = str(f, 'key') as ContentKey;
  if (!(key in CONTENT_DEFAULTS)) return { error: 'Непознат текст.' };
  const value = str(f, 'value', 10000);
  const { error } = value === CONTENT_DEFAULTS[key].value
    ? await sb.from('content').delete().eq('key', key)
    : await sb.from('content').upsert({ key, value });
  return done(error, ['/']);
}

export async function uploadImage(f: FormData): Promise<{ url?: string; error?: string }> {
  const sb = await admin();
  const file = f.get('file');
  if (!(file instanceof File) || !file.size) return { error: 'Избери снимка.' };
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return { error: 'Снимката трябва да е JPG, PNG или WEBP.' };
  if (file.size > 4 * 1024 * 1024) return { error: 'Снимката е над 4 MB.' };
  const ext = file.type.split('/')[1].replace('jpeg', 'jpg');
  const path = `${str(f, 'folder', 40) || 'misc'}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await sb.storage.from('media').upload(path, file, { contentType: file.type, upsert: false });
  if (error) return { error: 'Качването не стана.' };
  return { url: sb.storage.from('media').getPublicUrl(path).data.publicUrl };
}

export async function saveAboutPhoto(_: State, f: FormData): Promise<State> {
  const up = await uploadImage(f);
  if (up.error) return { error: up.error };
  const sb = await admin();
  const { error } = await sb.from('content').upsert({ key: 'about_photo', value: up.url! });
  return done(error, ['/'], 'Снимката е качена.');
}

// ── услуги ──────────────────────────────────────────────────
export async function saveService(_: State, f: FormData): Promise<State> {
  const sb = await admin();
  const id = num(f, 'id');
  const row = { title: str(f, 'title', 100), description: str(f, 'description'), price_label: str(f, 'price_label', 60), cta_label: str(f, 'cta_label', 40), sort: num(f, 'sort') ?? 0 };
  if (!row.title) return { error: 'Попълни заглавие.' };
  const { error } = await sb.from('services').update(row).eq('id', id);
  return done(error, ['/', '/admin/uslugi']);
}
export async function setHighlighted(f: FormData) {
  const sb = await admin();
  const id = num(f, 'id');
  await sb.from('services').update({ highlighted: false }).neq('id', id);
  await sb.from('services').update({ highlighted: true }).eq('id', id);
  revalidatePath('/', 'layout');
}

// ── ценова листа ────────────────────────────────────────────
export async function savePriceItem(_: State, f: FormData): Promise<State> {
  const sb = await admin();
  const id = num(f, 'id');
  const row = { title: str(f, 'title', 120), details: str(f, 'details', 200) || null, price_label: str(f, 'price_label', 40), sort: num(f, 'sort') ?? 0, needs_review: bool(f, 'needs_review') };
  if (!row.title || !row.price_label) return { error: 'Попълни име и цена.' };
  const { error } = id ? await sb.from('price_items').update(row).eq('id', id) : await sb.from('price_items').insert(row);
  return done(error, ['/', '/ceni', '/admin/ceni'], id ? 'Запазено.' : 'Добавено.');
}
export async function deletePriceItem(f: FormData) {
  const sb = await admin();
  await sb.from('price_items').delete().eq('id', num(f, 'id'));
  revalidatePath('/', 'layout');
}

// ── събития ─────────────────────────────────────────────────
export async function saveEvent(_: State, f: FormData): Promise<State> {
  const sb = await admin();
  const id = num(f, 'id');
  const kind = str(f, 'kind');
  if (!['training', 'workshop', 'online'].includes(kind)) return { error: 'Избери вид.' };
  const at = str(f, 'starts_at');
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(at)) return { error: 'Попълни дата и час.' };
  const seats = num(f, 'seats');
  const row = {
    kind, title: str(f, 'title', 150), description: str(f, 'description') || null, starts_at: sofiaToIso(at),
    seats: seats != null && seats >= 0 ? Math.floor(seats) : null, price_label: str(f, 'price_label', 40) || null, published: bool(f, 'published'),
  };
  if (!row.title) return { error: 'Попълни заглавие.' };
  const { error } = id ? await sb.from('events').update(row).eq('id', id) : await sb.from('events').insert(row);
  return done(error, ['/', '/admin/sabitiya'], id ? 'Запазено.' : 'Събитието е добавено.');
}
export async function deleteEvent(f: FormData) {
  const sb = await admin();
  await sb.from('events').delete().eq('id', num(f, 'id'));
  revalidatePath('/', 'layout');
}
function sofiaToIso(local: string) {
  const asUtc = Date.parse(local + ':00Z');
  const d = new Date(asUtc);
  const off = new Date(d.toLocaleString('en-US', { timeZone: 'Europe/Sofia' })).getTime() - new Date(d.toLocaleString('en-US', { timeZone: 'UTC' })).getTime();
  return new Date(asUtc - off).toISOString();
}

// ── консултации ─────────────────────────────────────────────
export async function setConsultStatus(f: FormData) {
  const sb = await admin();
  const status = str(f, 'status');
  if (!['new', 'confirmed', 'declined'].includes(status)) return;
  await sb.from('consultation_requests').update({ status }).eq('id', num(f, 'id'));
  revalidatePath('/admin', 'layout');
}

// ── продукти ────────────────────────────────────────────────
export async function saveProduct(_: State, f: FormData): Promise<State> {
  const sb = await admin();
  const id = num(f, 'id');
  const price = Number(str(f, 'price').replace(',', '.'));
  if (!(price >= 0)) return { error: 'Невалидна цена.' };
  const row: Record<string, unknown> = {
    name: str(f, 'name', 150), brand: str(f, 'brand', 60) || 'Tierra Verde', size: str(f, 'size', 40) || null, category: str(f, 'category', 60) || null,
    description: str(f, 'description', 4000) || null, price: Math.round(price * 100) / 100, active: bool(f, 'active'), featured: bool(f, 'featured'), sort: num(f, 'sort') ?? 0,
  };
  if (!row.name) return { error: 'Попълни име.' };
  if (row.active && !(price > 0)) return { error: 'Въведи цена, преди да активираш продукта.' };
  const file = f.get('file');
  if (file instanceof File && file.size) {
    const fd = new FormData(); fd.set('file', file); fd.set('folder', 'products');
    const up = await uploadImage(fd);
    if (up.error) return { error: up.error };
    row.image_url = up.url;
  }
  if (bool(f, 'remove_image')) row.image_url = null;
  const { error } = id ? await sb.from('products').update(row).eq('id', id) : await sb.from('products').insert(row);
  return done(error, ['/', '/magazin', '/admin/produkti'], id ? 'Запазено.' : 'Продуктът е добавен.');
}

// ── поръчки ─────────────────────────────────────────────────
export async function setOrderStatus(f: FormData) {
  const sb = await admin();
  const status = str(f, 'status');
  if (!['new', 'confirmed', 'sent', 'ready', 'done', 'cancelled'].includes(status)) return;
  await sb.from('orders').update({ status }).eq('id', num(f, 'id'));
  revalidatePath('/admin', 'layout');
  revalidatePath('/profil');
}

// ── доставка ────────────────────────────────────────────────
export async function saveFulfillment(_: State, f: FormData): Promise<State> {
  const sb = await admin();
  const fulfillment = str(f, 'fulfillment');
  if (!['delivery', 'pickup'].includes(fulfillment)) return { error: 'Избери начин.' };
  const row = { fulfillment, pickup_address: str(f, 'pickup_address', 300) || null, pickup_hours: str(f, 'pickup_hours', 200) || null };
  if (fulfillment === 'pickup' && !row.pickup_address) return { error: 'Попълни адрес за вземане.' };
  const { error } = await sb.from('settings').update(row).eq('id', 1);
  return done(error, ['/porachka', '/admin/dostavka']);
}

// ── годишен план: препарати и задачи ───────────────────────
export async function savePlanProduct(_: State, f: FormData): Promise<State> {
  const sb = await admin();
  const id = num(f, 'id');
  const row = { name: str(f, 'name', 120), size: str(f, 'size', 40) || null, shop_product_id: num(f, 'shop_product_id'), sort: num(f, 'sort') ?? 0 };
  if (!row.name) return { error: 'Попълни име.' };
  const { error } = id ? await sb.from('plan_products').update(row).eq('id', id) : await sb.from('plan_products').insert(row);
  return done(error, ['/admin/plan'], id ? 'Запазено.' : 'Добавено.');
}
export async function deletePlanProduct(f: FormData) {
  const sb = await admin();
  await sb.from('plan_products').delete().eq('id', num(f, 'id'));
  revalidatePath('/admin/plan');
}
export async function savePlanTask(_: State, f: FormData): Promise<State> {
  const sb = await admin();
  const id = num(f, 'id');
  const minutes = Math.floor(num(f, 'minutes') ?? 0);
  const row = { name: str(f, 'name', 120), room: str(f, 'room'), freq: str(f, 'freq'), minutes, plan_product_id: num(f, 'plan_product_id'), floor: bool(f, 'floor'), sort: num(f, 'sort') ?? 0 };
  if (!row.name || minutes < 1) return { error: 'Попълни име и минути.' };
  const { error } = id ? await sb.from('plan_tasks').update(row).eq('id', id) : await sb.from('plan_tasks').insert(row);
  return done(error, ['/admin/plan'], id ? 'Запазено.' : 'Добавено.');
}
export async function deletePlanTask(f: FormData) {
  const sb = await admin();
  await sb.from('plan_tasks').delete().eq('id', num(f, 'id'));
  revalidatePath('/admin/plan');
}
