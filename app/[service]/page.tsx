import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requestConsultation, signUpForEvent } from '@/app/actions';
import { ActionForm, Submit } from '@/components/Forms';
import { getContent, type ContentKey } from '@/lib/content';
import { getServices, getUpcomingEvents, SERVICE_KIND } from '@/lib/data';
import { dateTimeBg, todaySofia } from '@/lib/format';
import { createAnonClient, getSession } from '@/lib/supabase/server';

export async function generateMetadata({ params }: { params: Promise<{ service: string }> }) {
  const { service } = await params;
  const s = (await getServices()).find((x) => x.slug === service);
  return { title: s?.title ?? 'Услуга' };
}

export default async function ServicePage({ params }: { params: Promise<{ service: string }> }) {
  const { service } = await params;
  if (!(service in SERVICE_KIND)) notFound();
  const [services, c, { user, sb }] = await Promise.all([getServices(), getContent(), getSession()]);
  const s = services.find((x) => x.slug === service);
  if (!s) notFound();
  const kind = SERVICE_KIND[service];
  const long = c[`page_${service}` as ContentKey] || s.description || '';
  const back = `/${service}`;

  if (!kind) {
    return (
      <div className="page">
        <div className="page-head"><p className="cap">Услуги</p><h1 className="h2">{s.title}</h1><p className="pre">{long}</p><p><b>{s.price_label}</b></p></div>
        <div className="narrow">
          {user ? (
            <ActionForm action={requestConsultation} className="form box">
              <h2 style={{ fontSize: 28 }}>Запази час</h2>
              <p className="hint">Избери удобна дата и час. Ще потвърдя срещата и ще я видиш в профила си.</p>
              <div className="grid2">
                <label>Дата<input type="date" name="date" required min={todaySofia()} /></label>
                <label>Час<input type="time" name="time" required step={900} /></label>
              </div>
              <label>Бележка (по желание)<textarea name="note" maxLength={1000} placeholder="Какво искаш да обсъдим?" /></label>
              <Submit>Изпрати заявка</Submit>
            </ActionForm>
          ) : (
            <div className="empty"><p>За да запазиш час, влез в профила си.</p><div className="btns" style={{ marginTop: 20 }}><Link className="btn b" href={`/vhod?next=${back}`}>Вход</Link><Link className="btn" href={`/registraciya?next=${back}`}>Регистрация</Link></div></div>
          )}
        </div>
      </div>
    );
  }

  const events = await getUpcomingEvents(kind);
  const { data: taken } = events.length ? await createAnonClient().rpc('events_taken', { p_ids: events.map((e) => e.id) }) : { data: [] };
  const takenMap = new Map(((taken ?? []) as { event_id: number; taken: number }[]).map((t) => [t.event_id, t.taken]));
  const mine = new Set<number>();
  if (user && events.length) {
    const { data } = await sb.from('event_signups').select('event_id').in('event_id', events.map((e) => e.id));
    for (const r of data ?? []) mine.add(r.event_id);
  }
  return (
    <div className="page">
      <div className="page-head"><p className="cap">Услуги</p><h1 className="h2">{s.title}</h1><p className="pre">{long}</p>{s.price_label && <p><b>{s.price_label}</b></p>}</div>
      <div className="narrow">
        <h2 style={{ fontSize: 28, marginBottom: 20 }}>Предстоящи</h2>
        {events.length === 0 ? (
          <div className="empty"><p>Скоро ще обявя нови дати.</p><div className="btns" style={{ marginTop: 20 }}><Link href="/konsultacii" className="btn">Запази консултация</Link></div></div>
        ) : (
          <div className="list">
            {events.map((e) => {
              const left = e.seats == null ? null : Math.max(0, e.seats - (takenMap.get(e.id) ?? 0));
              return (
                <div className="item" key={e.id}>
                  <div style={{ flex: '1 1 320px' }}>
                    <b>{e.title}</b>
                    <p className="muted">{dateTimeBg(e.starts_at)}{e.price_label ? ` · ${e.price_label}` : ''}{left != null ? ` · ${left ? `свободни места: ${left}` : 'няма места'}` : ''}</p>
                    {e.description && <p className="pre" style={{ marginTop: 8 }}>{e.description}</p>}
                  </div>
                  {mine.has(e.id) ? <span className="tag b">Записан си</span>
                    : !user ? <Link className="btn b s" href={`/vhod?next=${back}`}>Запиши се</Link>
                    : left === 0 ? <span className="tag">Няма места</span>
                    : (
                      <ActionForm action={signUpForEvent} className="form">
                        <input type="hidden" name="event_id" value={e.id} />
                        <input type="hidden" name="back" value={back} />
                        <Submit className="btn b s">Запиши се</Submit>
                      </ActionForm>
                    )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
