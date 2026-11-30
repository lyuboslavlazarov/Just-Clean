'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { savePlan } from '@/app/actions';
import { createClient } from '@/lib/supabase/client';
import {
  dayMinutes, defaultSurvey, FREQ, ics, minutesOf, parseYmd, productUsage, ROOMS, stats, tasksForDay, WEEKDAYS, ymd,
  type Done, type Overrides, type Schedule, type Survey,
} from '@/lib/plan';

export type PlanRow = { survey: Survey; schedule: Schedule; overrides: Overrides; done: Done; email_reminders: boolean; ics_token: string; updated_at: string };

export function PlanApp({ userId, plan, shopLinks, readOnly = false }: {
  userId: string; plan: PlanRow | null; shopLinks: Record<string, number>; readOnly?: boolean;
}) {
  const [editing, setEditing] = useState(!plan);
  if (!plan || (editing && !readOnly)) return <SurveyForm initial={plan?.survey} onDone={() => setEditing(false)} canCancel={!!plan} onCancel={() => setEditing(false)} />;
  return <PlanView key={plan.updated_at} userId={userId} plan={plan} shopLinks={shopLinks} readOnly={readOnly} onEdit={() => setEditing(true)} />;
}

function SurveyForm({ initial, onDone, canCancel, onCancel }: { initial?: Survey; onDone: () => void; canCancel: boolean; onCancel: () => void }) {
  const router = useRouter();
  const [s, setS] = useState<Survey>(() => initial ?? defaultSurvey());
  const [error, setError] = useState('');
  const [pending, start] = useTransition();
  const set = <K extends keyof Survey>(k: K, v: Survey[K]) => setS((x) => ({ ...x, [k]: v }));
  return (
    <form className="steps" onSubmit={(e) => {
      e.preventDefault();
      if (!s.wd.length) return setError('Избери поне един ден.');
      setError('');
      start(async () => {
        const r = await savePlan(s);
        if (r.error) return setError(r.error);
        onDone();
        router.refresh();
      });
    }}>
      <fieldset className="box">
        <legend>1. Домът ти</legend>
        <p className="hint">Колко от всяко помещение имаш?</p>
        <div className="grid2">
          {ROOMS.map(([id, label]) => {
            const n = s.rooms[id] ?? 0;
            return (
              <div className="counter" key={id} role="group" aria-label={label}>
                {label}
                <span>
                  <button type="button" aria-label={`По-малко: ${label}`} onClick={() => set('rooms', { ...s.rooms, [id]: Math.max(0, n - 1) })}>−</button>
                  <output aria-live="polite">{n}</output>
                  <button type="button" aria-label={`Повече: ${label}`} onClick={() => set('rooms', { ...s.rooms, [id]: Math.min(6, n + 1) })}>+</button>
                </span>
              </div>
            );
          })}
        </div>
      </fieldset>
      <fieldset className="box">
        <legend>2. Домакинството</legend>
        <div className="grid2">
          <label>Твоето име<input value={s.name} maxLength={60} onChange={(e) => set('name', e.target.value)} placeholder="напр. Мария" /></label>
          <label>Хора в дома<input type="number" min={1} max={20} value={s.people} onChange={(e) => set('people', Number(e.target.value))} /></label>
        </div>
        <label className="check"><input type="checkbox" checked={s.kids} onChange={(e) => set('kids', e.target.checked)} /> Има малки деца</label>
        <label className="check"><input type="checkbox" checked={s.pets} onChange={(e) => set('pets', e.target.checked)} /> Има домашни любимци</label>
        <p className="hint">С деца или любимци подовете се чистят 2 пъти седмично.</p>
      </fieldset>
      <fieldset className="box">
        <legend>3. Кога чистиш</legend>
        <p className="hint" id="wd-h">В кои дни можеш да почистваш?</p>
        <div className="wdays" role="group" aria-labelledby="wd-h">
          {WEEKDAYS.map((w, i) => (
            <button type="button" key={w} className={'chip' + (s.wd.includes(i) ? ' on' : '')} aria-pressed={s.wd.includes(i)}
              onClick={() => set('wd', s.wd.includes(i) ? s.wd.filter((x) => x !== i) : [...s.wd, i].sort())}>{w}</button>
          ))}
        </div>
        <div className="grid2">
          <label>До колко минути на ден<input type="number" min={10} max={600} step={5} value={s.maxMin} onChange={(e) => set('maxMin', Number(e.target.value))} /></label>
          <label>Начало на плана<input type="date" value={s.start} onChange={(e) => set('start', e.target.value)} required /></label>
          <label>Час за напомняне<input type="time" value={s.remind} onChange={(e) => set('remind', e.target.value)} required /></label>
        </div>
      </fieldset>
      {error && <p className="err" role="alert">{error}</p>}
      <div className="btns">
        {canCancel && <button type="button" className="btn" onClick={onCancel}>Отказ</button>}
        <button className="btn b" disabled={pending}>{pending ? 'Създавам…' : canCancel ? 'Генерирай наново' : 'Създай годишния план'}</button>
      </div>
      {canCancel && <p className="hint" style={{ textAlign: 'center' }}>Отметките „готово“ се изчистват. Минутите, които си въвел, се запазват.</p>}
    </form>
  );
}

function PlanView({ userId, plan, shopLinks, readOnly, onEdit }: { userId: string; plan: PlanRow; shopLinks: Record<string, number>; readOnly: boolean; onEdit: () => void }) {
  const { survey, schedule } = plan;
  const [over, setOver] = useState<Overrides>(plan.overrides);
  const [done, setDone] = useState<Done>(plan.done);
  const [emailOn, setEmailOn] = useState(plan.email_reminders);
  const days = useMemo(() => Object.keys(schedule.days).sort(), [schedule]);
  const today = ymd(new Date());
  const [sel, setSel] = useState(() => days.find((d) => d >= today) ?? days[0] ?? today);
  const [cur, setCur] = useState(() => { const d = parseYmd(sel); d.setDate(1); return d; });
  const [note, setNote] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const persist = (patch: Partial<Pick<PlanRow, 'overrides' | 'done' | 'email_reminders'>>) => {
    if (readOnly) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const { error } = await createClient().from('plans').update({ ...patch, updated_at: new Date().toISOString() }).eq('user_id', userId);
      setNote(error ? 'Промяната не се записа. Провери връзката.' : '');
    }, 400);
  };
  const setMin = (key: string, v: number) => { const o = { ...over, [key]: Math.max(1, Math.min(600, Math.floor(v) || 1)) }; setOver(o); persist({ overrides: o, done }); };
  const toggle = (dk: string, v: boolean) => { const d = { ...done, [dk]: v }; setDone(d); persist({ overrides: over, done: d }); };

  const st = stats(schedule, over, done, survey.maxMin);
  const y = cur.getFullYear(), m = cur.getMonth();
  const first = (new Date(y, m, 1).getDay() + 6) % 7, nDays = new Date(y, m + 1, 0).getDate();
  const dayTasks = tasksForDay(schedule, over, sel);
  const usage = productUsage(schedule);
  const allInst = Object.entries(schedule.inst).sort((a, b) => a[1].room.localeCompare(b[1].room, 'bg'));
  const icsPath = `/api/plan/${plan.ics_token}.ics`;

  const download = () => {
    const url = URL.createObjectURL(new Blob([ics(schedule, over, survey.remind)], { type: 'text/calendar' }));
    const a = document.createElement('a'); a.href = url; a.download = 'just-clean-plan.ics'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNote('Отвори файла, за да добавиш напомнянията в календара.');
  };

  return (
    <div style={{ textAlign: 'left' }}>
      {!readOnly && (
        <div className="btns" style={{ justifyContent: 'flex-start', marginBottom: 24 }}>
          <button type="button" className="btn" onClick={onEdit}>← Промени анкетата</button>
          <button type="button" className="btn b" onClick={download}>Добави напомнянията в календара</button>
        </div>
      )}
      {note && <p className="ok" role="status" style={{ marginBottom: 16 }}>{note}</p>}
      <div className="pstats">
        <div><b>{st.hours} ч</b>за година</div>
        <div><b>{st.avg} мин</b>средно на ден</div>
        <div><b>{st.days}</b>дни за чистене</div>
        <div><b>{st.done}/{st.all}</b>изпълнени задачи</div>
        {st.over > 0 && <div><b>{st.over}</b>дни над лимита</div>}
      </div>

      <section className="box" style={{ marginBottom: 18 }} aria-label="Календар">
        <div className="mhead">
          <button type="button" className="btn s" aria-label="Предишен месец" onClick={() => setCur(new Date(y, m - 1, 1))}>←</button>
          <h2 aria-live="polite">{cur.toLocaleDateString('bg-BG', { month: 'long', year: 'numeric' })}</h2>
          <button type="button" className="btn s" aria-label="Следващ месец" onClick={() => setCur(new Date(y, m + 1, 1))}>→</button>
        </div>
        <div className="cal">
          {WEEKDAYS.map((w) => <div className="wd" key={w} aria-hidden="true">{w}</div>)}
          {Array.from({ length: first }, (_, i) => <div className="d void" key={'v' + i} />)}
          {Array.from({ length: nDays }, (_, i) => {
            const k = ymd(new Date(y, m, i + 1));
            if (!(k in schedule.days)) return <div key={k} className={'d ' + (k < survey.start ? 'void' : 'off')} aria-hidden="true">{i + 1}</div>;
            const tm = dayMinutes(schedule, over, k);
            const ks = schedule.days[k];
            const ok = ks.length > 0 && ks.every((t) => done[k + '|' + t]);
            return (
              <button type="button" key={k} className={'d' + (k === sel ? ' sel' : '') + (tm > survey.maxMin ? ' over' : '')} aria-pressed={k === sel}
                aria-label={`${i + 1}: ${tm} минути${tm > survey.maxMin ? ', над лимита' : ''}${ok ? ', готово' : ''}`} onClick={() => setSel(k)}>
                {i + 1}<span className="m">{tm} мин</span>{ok && <span className="ok2">✓ готово</span>}
              </button>
            );
          })}
        </div>
        <p className="hint" style={{ marginTop: 12 }}>Числото е минутите за деня. С плътна рамка са дните над лимита ти ({survey.maxMin} мин). Пунктираните са почивни.</p>
      </section>

      <section className="box" style={{ marginBottom: 18 }} aria-labelledby="day-h">
        <h2 id="day-h" style={{ fontSize: 24, marginBottom: 8 }}>{parseYmd(sel).toLocaleDateString('bg-BG', { weekday: 'long', day: 'numeric', month: 'long' })} · {dayMinutes(schedule, over, sel)} мин</h2>
        {dayTasks.length ? dayTasks.map((t) => {
          const dk = sel + '|' + t.key;
          return (
            <div className={'task' + (done[dk] ? ' done' : '')} key={t.key}>
              <input type="checkbox" checked={!!done[dk]} disabled={readOnly} onChange={(e) => toggle(dk, e.target.checked)} aria-label={`Готово: ${t.n}, ${t.room}`} />
              <div><div className="t">{t.n}</div><div className="s">{t.room} · {t.p}</div></div>
              <label className="mins"><input type="number" min={1} max={600} value={t.min} disabled={readOnly} aria-label={`Минути за ${t.n}, ${t.room}`} onChange={(e) => setMin(t.key, Number(e.target.value))} /> мин</label>
            </div>
          );
        }) : <p className="hint">Почивен ден.</p>}
      </section>

      <section className="box" style={{ marginBottom: 18 }} aria-labelledby="tasks-h">
        <h2 id="tasks-h" style={{ fontSize: 24 }}>Задачите ми и времето им</h2>
        <p className="hint" style={{ margin: '6px 0 12px' }}>Въведи колко минути ти отнема всяка задача. Промяната важи за всички повторения през годината.</p>
        <div className="scroll">
          <table className="tbl stack">
            <thead><tr><th>Задача</th><th>Помещение</th><th>Колко често</th><th>Препарат</th><th className="n">Минути</th></tr></thead>
            <tbody>{allInst.map(([key, i]) => (
              <tr key={key}>
                <td data-l="Задача">{i.n}</td><td data-l="Помещение">{i.room}</td><td data-l="Колко често">{FREQ[i.f][0]}</td><td data-l="Препарат">{i.p}</td>
                <td className="n" data-l="Минути"><input type="number" min={1} max={600} style={{ width: 90, textAlign: 'right' }} value={minutesOf(schedule, over, key)} disabled={readOnly} aria-label={`Минути за ${i.n}, ${i.room}`} onChange={(e) => setMin(key, Number(e.target.value))} /></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </section>

      <section className="box" style={{ marginBottom: 18 }} aria-labelledby="prod-h">
        <h2 id="prod-h" style={{ fontSize: 24, marginBottom: 12 }}>Препарати за годината</h2>
        <div className="list">
          {usage.map((u) => {
            const shop = u.pid != null ? shopLinks[String(u.pid)] : undefined;
            return (
              <div className="item" key={String(u.pid)} style={{ padding: '14px 0' }}>
                <span><b style={{ fontSize: 16 }}>{u.name}</b> · {u.n} употреби</span>
                {shop && <Link href={`/magazin/${shop}`} className="btn b s">Купи</Link>}
              </div>
            );
          })}
        </div>
      </section>

      {!readOnly && (
        <section className="box" style={{ marginBottom: 18 }} aria-labelledby="rem-h">
          <h2 id="rem-h" style={{ fontSize: 24, marginBottom: 8 }}>Напомняния</h2>
          <p className="hint" style={{ marginBottom: 16 }}>В дните за чистене, в {survey.remind} ч. Горе в сайта винаги виждаш задачите за днес.</p>
          <PushToggle />
          <label className="check" style={{ marginTop: 8 }}>
            <input type="checkbox" checked={emailOn} onChange={(e) => { setEmailOn(e.target.checked); persist({ overrides: over, done, email_reminders: e.target.checked }); }} />
            Напомняне и по имейл
          </label>
          <div style={{ marginTop: 16 }}>
            <p className="hint"><b>Календар, който се обновява сам:</b> добави този линк в календара на телефона („Абонирай се за календар“).</p>
            <CopyLink path={icsPath} />
          </div>
        </section>
      )}
    </div>
  );
}

function CopyLink({ path }: { path: string }) {
  const [msg, setMsg] = useState('');
  const [url, setUrl] = useState(path);
  useEffect(() => setUrl(location.origin + path), [path]);
  return (
    <div className="inline" style={{ marginTop: 8 }}>
      <input readOnly value={url} aria-label="Линк към календара" onFocus={(e) => e.target.select()} />
      <button type="button" className="btn s" onClick={async () => { try { await navigator.clipboard.writeText(url); setMsg('Копирано'); } catch { setMsg('Копирай го ръчно'); } }}>Копирай</button>
      <a className="btn s" href={url.replace(/^https?:/, 'webcal:')}>Отвори в календара</a>
      <span role="status" className="hint">{msg}</span>
    </div>
  );
}

const b64 = (s: string) => {
  const p = '='.repeat((4 - (s.length % 4)) % 4);
  const raw = atob((s + p).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

function PushToggle() {
  const [state, setState] = useState<'unsupported' | 'denied' | 'off' | 'on' | 'busy' | 'loading'>('loading');
  useEffect(() => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY) return setState('unsupported');
    if (Notification.permission === 'denied') return setState('denied');
    navigator.serviceWorker.register('/sw.js').then((r) => r.pushManager.getSubscription()).then((s) => setState(s ? 'on' : 'off')).catch(() => setState('unsupported'));
  }, []);
  const enable = async () => {
    setState('busy');
    try {
      const reg = await navigator.serviceWorker.register('/sw.js');
      if ((await Notification.requestPermission()) !== 'granted') return setState('denied');
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!) });
      const j = sub.toJSON();
      const { error } = await createClient().from('push_subscriptions').upsert({ endpoint: sub.endpoint, p256dh: j.keys!.p256dh, auth: j.keys!.auth });
      setState(error ? 'off' : 'on');
    } catch { setState('off'); }
  };
  const disable = async () => {
    setState('busy');
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (sub) { await createClient().from('push_subscriptions').delete().eq('endpoint', sub.endpoint); await sub.unsubscribe(); }
    setState('off');
  };
  if (state === 'loading') return null;
  if (state === 'unsupported') return <p className="hint">Този браузър не поддържа известия. На iPhone първо добави сайта към началния екран („Сподели“ → „Добави към началния екран“).</p>;
  if (state === 'denied') return <p className="hint">Известията са блокирани за този сайт. Разреши ги от настройките на браузъра.</p>;
  return (
    <div className="inline">
      <span className="check" style={{ flex: '1 1 auto' }}>Известия в браузъра: <b>{state === 'on' ? 'включени' : 'изключени'}</b></span>
      {state === 'on'
        ? <button type="button" className="btn s" onClick={disable}>Изключи</button>
        : <button type="button" className="btn b s" disabled={state === 'busy'} onClick={enable}>Включи известията</button>}
    </div>
  );
}
