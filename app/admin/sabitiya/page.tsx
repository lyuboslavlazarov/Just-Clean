import { deleteEvent, saveEvent } from '@/app/admin/actions';
import { ActionForm, Submit } from '@/components/Forms';
import type { EventRow } from '@/lib/data';
import { dateTimeBg, EVENT_KIND } from '@/lib/format';
import { getSession } from '@/lib/supabase/server';

export const metadata = { title: 'Събития' };

const toLocal = (iso: string) => new Date(iso).toLocaleString('sv-SE', { timeZone: 'Europe/Sofia' }).slice(0, 16).replace(' ', 'T');

function EventForm({ e }: { e?: EventRow }) {
  return (
    <ActionForm action={saveEvent} className="edit-row">
      {e && <input type="hidden" name="id" value={e.id} />}
      <div className="grid2">
        <label>Вид<select name="kind" defaultValue={e?.kind ?? 'workshop'}>{Object.entries(EVENT_KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label>Заглавие<input name="title" defaultValue={e?.title} required /></label>
        <label>Дата и час (българско време)<input name="starts_at" type="datetime-local" defaultValue={e ? toLocal(e.starts_at) : ''} required /></label>
        <label>Места (празно = без ограничение)<input name="seats" type="number" min={0} defaultValue={e?.seats ?? ''} /></label>
        <label>Цена (текст)<input name="price_label" defaultValue={e?.price_label ?? ''} placeholder="€35" /></label>
      </div>
      <label>Описание<textarea name="description" defaultValue={e?.description ?? ''} rows={3} /></label>
      <label className="check"><input type="checkbox" name="published" defaultChecked={e?.published ?? true} /> Публикувано</label>
      <Submit className="btn s">{e ? 'Запази' : 'Добави събитие'}</Submit>
    </ActionForm>
  );
}

export default async function Sabitiya() {
  const { sb } = await getSession();
  const { data } = await sb.from('events').select('*, event_signups(id, created_at, user_id)').order('starts_at', { ascending: false });
  const events = (data ?? []) as (EventRow & { event_signups: { id: number; user_id: string; created_at: string }[] })[];
  const { data: users } = await sb.rpc('admin_users');
  const who = new Map(((users ?? []) as { id: string; email: string; full_name: string | null; phone: string | null }[]).map((u) => [u.id, u]));
  return (
    <>
      <h1>Събития</h1>
      <h2 style={{ marginTop: 0 }}>Ново събитие</h2>
      <EventForm />
      <h2>Всички</h2>
      {events.length === 0 && <p className="empty">Още няма събития.</p>}
      <div className="rows">
        {events.map((e) => (
          <details key={e.id} className="edit-row">
            <summary style={{ cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <b>{e.title}</b> <span className="tag">{EVENT_KIND[e.kind]}</span> {dateTimeBg(e.starts_at)} · записани: {e.event_signups.length}{e.seats != null ? `/${e.seats}` : ''} {!e.published && <span className="tag">скрито</span>}
            </summary>
            <EventForm e={e} />
            <h3 style={{ fontSize: 18 }}>Записани</h3>
            {e.event_signups.length ? (
              <ul style={{ paddingLeft: 20 }}>{e.event_signups.map((s) => { const u = who.get(s.user_id); return <li key={s.id}>{u?.full_name || '—'} · {u?.email} {u?.phone ? `· ${u.phone}` : ''}</li>; })}</ul>
            ) : <p className="hint">Още никой.</p>}
            <form action={deleteEvent}><input type="hidden" name="id" value={e.id} /><Submit className="link">Изтрий събитието</Submit></form>
          </details>
        ))}
      </div>
    </>
  );
}
