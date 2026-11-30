import { setConsultStatus } from '@/app/admin/actions';
import { Submit } from '@/components/Forms';
import { CONSULT_STATUS, dateTimeBg } from '@/lib/format';
import { getSession } from '@/lib/supabase/server';

export const metadata = { title: 'Консултации' };

export default async function Konsultacii() {
  const { sb } = await getSession();
  const [{ data }, { data: users }] = await Promise.all([
    sb.from('consultation_requests').select('*').order('created_at', { ascending: false }),
    sb.rpc('admin_users'),
  ]);
  const who = new Map(((users ?? []) as { id: string; email: string; full_name: string | null; phone: string | null }[]).map((u) => [u.id, u]));
  return (
    <>
      <h1>Консултации</h1>
      {!data?.length && <p className="empty">Още няма заявки.</p>}
      <div className="list">
        {(data ?? []).map((c) => {
          const u = who.get(c.user_id);
          return (
            <div className="item" key={c.id}>
              <div style={{ flex: '1 1 320px' }}>
                <b>{u?.full_name || u?.email}</b> <span className={'tag' + (c.status === 'new' ? ' b' : '')}>{CONSULT_STATUS[c.status]}</span>
                <p className="muted">Желан час: {c.preferred_at ? dateTimeBg(c.preferred_at) : '—'} · {u?.email}{u?.phone ? ` · ${u.phone}` : ''}</p>
                {c.note && <p className="pre" style={{ marginTop: 6 }}>{c.note}</p>}
              </div>
              <div className="btns">
                {c.status !== 'confirmed' && <form action={setConsultStatus}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="status" value="confirmed" /><Submit className="btn b s">Потвърди</Submit></form>}
                {c.status !== 'declined' && <form action={setConsultStatus}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="status" value="declined" /><Submit className="btn s">Откажи</Submit></form>}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
