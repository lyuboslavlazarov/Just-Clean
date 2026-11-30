'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { bgError } from '@/lib/format';
import { buildSchedule, parseSurvey, type PlanProduct, type PlanTask } from '@/lib/plan';
import { createClient } from '@/lib/supabase/server';

export type State = { error?: string; ok?: string } | null;

async function requireUser(next: string) {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/vhod?next=' + encodeURIComponent(next));
  return { sb, user };
}

// ── събития и консултации ───────────────────────────────────
export async function signUpForEvent(_: State, form: FormData): Promise<State> {
  const eventId = Number(form.get('event_id'));
  const back = String(form.get('back') || '/');
  const { sb, user } = await requireUser(back);
  const { error } = await sb.from('event_signups').insert({ event_id: eventId, user_id: user.id });
  if (error) return { error: error.message.includes('duplicate') ? 'Вече си записан за това събитие.' : 'Записването не стана. Може би местата са свършили.' };
  revalidatePath(back);
  return { ok: 'Записан си. Ще намериш събитието в профила си.' };
}

export async function cancelSignup(form: FormData) {
  const { sb, user } = await requireUser('/profil');
  await sb.from('event_signups').delete().eq('id', Number(form.get('id'))).eq('user_id', user.id);
  revalidatePath('/profil');
}

export async function requestConsultation(_: State, form: FormData): Promise<State> {
  const { sb, user } = await requireUser('/konsultacii');
  const date = String(form.get('date') || ''), time = String(form.get('time') || '');
  const note = String(form.get('note') || '').trim().slice(0, 1000);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return { error: 'Избери дата и час.' };
  // Часът е по българско време
  const local = new Date(`${date}T${time}:00`);
  const offset = new Date(local.toLocaleString('en-US', { timeZone: 'Europe/Sofia' })).getTime() - new Date(local.toLocaleString('en-US', { timeZone: 'UTC' })).getTime();
  const at = new Date(Date.parse(`${date}T${time}:00Z`) - offset);
  if (at.getTime() < Date.now()) return { error: 'Избери дата в бъдещето.' };
  const { error } = await sb.from('consultation_requests').insert({ user_id: user.id, preferred_at: at.toISOString(), note: note || null });
  if (error) return { error: bgError(error.message) };
  revalidatePath('/profil');
  return { ok: 'Заявката е изпратена. Ще получиш потвърждение — следи профила си.' };
}

// ── профил ──────────────────────────────────────────────────
export async function saveProfile(_: State, form: FormData): Promise<State> {
  const { sb, user } = await requireUser('/profil');
  const v = (k: string, max = 200) => String(form.get(k) || '').trim().slice(0, max) || null;
  const phone = v('phone', 40);
  if (phone && !/^[+0-9 ()-]{6,}$/.test(phone)) return { error: 'Невалиден телефон.' };
  const { error } = await sb.from('profiles').update({ full_name: v('full_name', 100), phone, address: v('address', 300) }).eq('id', user.id);
  if (error) return { error: bgError(error.message) };
  revalidatePath('/profil');
  return { ok: 'Запазено.' };
}

// ── поръчка ─────────────────────────────────────────────────
export async function placeOrder(_: State, form: FormData): Promise<State> {
  const { sb, user } = await requireUser('/porachka');
  let items: { product_id: number; qty: number }[] = [];
  try {
    items = (JSON.parse(String(form.get('items') || '[]')) as { id: number; qty: number }[])
      .map((i) => ({ product_id: Number(i.id), qty: Math.floor(Number(i.qty)) }))
      .filter((i) => Number.isInteger(i.product_id) && i.qty >= 1 && i.qty <= 99);
  } catch { return { error: 'Количката е празна.' }; }
  if (!items.length) return { error: 'Количката е празна.' };
  const name = String(form.get('name') || '').trim(), phone = String(form.get('phone') || '').trim();
  if (name.length < 2) return { error: 'Попълни име.' };
  if (!/^[+0-9 ()-]{6,}$/.test(phone)) return { error: 'Попълни валиден телефон.' };
  const { data, error } = await sb.rpc('place_order', {
    items, p_name: name.slice(0, 100), p_phone: phone.slice(0, 40),
    p_address: String(form.get('address') || '').slice(0, 300), p_note: String(form.get('note') || '').slice(0, 1000),
  });
  if (error) return { error: bgError(error.message) };
  await sb.from('carts').delete().eq('user_id', user.id);
  // Попълва празните данни в профила, за да са готови при следващата поръчка
  const { data: prof } = await sb.from('profiles').select('full_name, phone, address').eq('id', user.id).maybeSingle();
  const address = String(form.get('address') || '').trim().slice(0, 300);
  const patch: Record<string, string> = {};
  if (!prof?.full_name) patch.full_name = name.slice(0, 100);
  if (!prof?.phone) patch.phone = phone.slice(0, 40);
  if (!prof?.address && address) patch.address = address;
  if (Object.keys(patch).length) await sb.from('profiles').update(patch).eq('id', user.id);
  revalidatePath('/profil');
  redirect(`/porachka/${data}?nova=1`);
}

// ── годишен план ────────────────────────────────────────────
export async function savePlan(surveyIn: unknown): Promise<{ error?: string }> {
  const { sb, user } = await requireUser('/plan');
  const survey = parseSurvey(surveyIn);
  if (typeof survey === 'string') return { error: survey };
  const [{ data: tasks }, { data: prods }] = await Promise.all([
    sb.from('plan_tasks').select('id, name, room, freq, minutes, plan_product_id, floor').order('sort'),
    sb.from('plan_products').select('id, name, shop_product_id'),
  ]);
  const T: PlanTask[] = (tasks ?? []).map((t) => ({ id: t.id, name: t.name, room: t.room, freq: t.freq, minutes: t.minutes, productId: t.plan_product_id, floor: t.floor }));
  const P: PlanProduct[] = (prods ?? []).map((p) => ({ id: p.id, name: p.name, shopProductId: p.shop_product_id }));
  const schedule = buildSchedule(survey, T, P);
  const { data: existing } = await sb.from('plans').select('overrides').eq('user_id', user.id).maybeSingle();
  // Минутите, въведени от клиента, остават за задачите, които все още са в плана
  const overrides = Object.fromEntries(Object.entries((existing?.overrides ?? {}) as Record<string, number>).filter(([k]) => k in schedule.inst));
  const { error } = await sb.from('plans').upsert({
    user_id: user.id, survey, schedule, overrides, done: {}, updated_at: new Date().toISOString(),
  });
  if (error) return { error: bgError(error.message) };
  revalidatePath('/plan');
  revalidatePath('/', 'layout');
  return {};
}

export async function signOut() {
  const sb = await createClient();
  await sb.auth.signOut();
  redirect('/');
}
