import Link from 'next/link';
import { cancelSignup, saveProfile, signOut } from '@/app/actions';
import { ActionForm, Submit } from '@/components/Forms';
import { CONSULT_STATUS, dateBg, dateTimeBg, euro, EVENT_KIND, FULFILLMENT, ORDER_STATUS } from '@/lib/format';
import { getSession } from '@/lib/supabase/server';

export const metadata = { title: 'Профил' };

export default async function Profil() {
  const { sb, user, profile, isAdmin } = await getSession();
  const [{ data: orders }, { data: signups }, { data: consults }, { data: plan }] = await Promise.all([
    sb.from('orders').select('id, status, fulfillment, total, created_at').eq('user_id', user!.id).order('created_at', { ascending: false }),
    sb.from('event_signups').select('id, events(title, kind, starts_at)').eq('user_id', user!.id).order('created_at', { ascending: false }),
    sb.from('consultation_requests').select('id, preferred_at, status').eq('user_id', user!.id).order('created_at', { ascending: false }),
    sb.from('plans').select('updated_at').eq('user_id', user!.id).maybeSingle(),
  ]);
  return (
    <div className="page">
      <div className="page-head">
        <p className="cap">Профил</p>
        <h1 className="h2">{profile?.full_name ? `Здравей, ${profile.full_name.split(' ')[0]}.` : 'Моят профил'}</h1>
        <p>{user!.email}</p>
      </div>
      <div className="narrow" style={{ display: 'grid', gap: 48 }}>
        <section className="box" aria-labelledby="plan-h">
          <h2 id="plan-h" style={{ fontSize: 28 }}>Годишен план</h2>
          <p style={{ margin: '10px 0 20px' }}>{plan ? `Последна промяна: ${dateBg(plan.updated_at)}.` : 'Още нямаш план. Отнема 2 минути.'}</p>
          <Link href="/plan" className="btn b">{plan ? 'Отвори плана' : 'Създай план'}</Link>
        </section>

        <section aria-labelledby="ord-h">
          <h2 id="ord-h" style={{ fontSize: 28, marginBottom: 16 }}>Моите поръчки</h2>
          {orders?.length ? (
            <div className="list">{orders.map((o) => (
              <Link key={o.id} href={`/porachka/${o.id}`} className="item" style={{ textDecoration: 'none' }}>
                <span><b>№{o.id}</b> · {dateBg(o.created_at)} · {FULFILLMENT[o.fulfillment]}</span>
                <span><span className={'tag' + (o.status === 'new' ? ' b' : '')}>{ORDER_STATUS[o.status]}</span> &nbsp;<b>{euro(o.total)}</b></span>
              </Link>
            ))}</div>
          ) : <p className="empty">Още нямаш поръчки. <Link href="/magazin">Към магазина</Link></p>}
        </section>

        <section aria-labelledby="ev-h">
          <h2 id="ev-h" style={{ fontSize: 28, marginBottom: 16 }}>Записвания</h2>
          {signups?.length || consults?.length ? (
            <div className="list">
              {(signups ?? []).map((s) => {
                const e = s.events as unknown as { title: string; kind: string; starts_at: string } | null;
                return (
                  <div className="item" key={'s' + s.id}>
                    <span><b>{e?.title}</b><br /><span className="muted">{EVENT_KIND[e?.kind ?? ''] } · {e && dateTimeBg(e.starts_at)}</span></span>
                    {e && new Date(e.starts_at) > new Date() && (
                      <form action={cancelSignup}><input type="hidden" name="id" value={s.id} /><Submit className="btn s">Откажи</Submit></form>
                    )}
                  </div>
                );
              })}
              {(consults ?? []).map((c) => (
                <div className="item" key={'c' + c.id}>
                  <span><b>Онлайн консултация</b><br /><span className="muted">желан час: {c.preferred_at ? dateTimeBg(c.preferred_at) : '—'}</span></span>
                  <span className={'tag' + (c.status === 'confirmed' ? ' b' : '')}>{CONSULT_STATUS[c.status]}</span>
                </div>
              ))}
            </div>
          ) : <p className="empty">Още нямаш записвания. <Link href="/#uslugi">Виж услугите</Link></p>}
        </section>

        <section aria-labelledby="data-h">
          <h2 id="data-h" style={{ fontSize: 28, marginBottom: 16 }}>Моите данни</h2>
          <ActionForm action={saveProfile} className="form box">
            <div className="grid2">
              <label>Име<input name="full_name" maxLength={100} autoComplete="name" defaultValue={profile?.full_name ?? ''} /></label>
              <label>Телефон<input name="phone" type="tel" maxLength={40} autoComplete="tel" defaultValue={profile?.phone ?? ''} /></label>
            </div>
            <label>Адрес<textarea name="address" maxLength={300} autoComplete="street-address" defaultValue={profile?.address ?? ''} style={{ minHeight: 80 }} /></label>
            <Submit>Запази</Submit>
          </ActionForm>
        </section>

        <div className="btns">
          {isAdmin && <Link href="/admin" className="btn">Админ панел</Link>}
          <Link href="/nova-parola" className="btn">Смени паролата</Link>
          <form action={signOut}><Submit className="btn">Изход</Submit></form>
        </div>
      </div>
    </div>
  );
}
