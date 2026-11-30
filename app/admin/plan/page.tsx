import Link from 'next/link';
import { deletePlanProduct, deletePlanTask, savePlanProduct, savePlanTask } from '@/app/admin/actions';
import { ActionForm, Submit } from '@/components/Forms';
import { dateBg } from '@/lib/format';
import { FREQ, ROOMS } from '@/lib/plan';
import { getSession } from '@/lib/supabase/server';

export const metadata = { title: 'Годишен план' };

type PP = { id: number; name: string; size: string | null; shop_product_id: number | null; sort: number };
type PT = { id: number; name: string; room: string; freq: string; minutes: number; plan_product_id: number | null; floor: boolean; sort: number };

export default async function AdminPlan() {
  const { sb } = await getSession();
  const [{ data: pp }, { data: pt }, { data: shop }, { data: plans }, { data: users }] = await Promise.all([
    sb.from('plan_products').select('*').order('sort'),
    sb.from('plan_tasks').select('*').order('sort'),
    sb.from('products').select('id, name, size').order('sort'),
    sb.from('plans').select('user_id, survey, updated_at').order('updated_at', { ascending: false }),
    sb.rpc('admin_users'),
  ]);
  const products = (pp ?? []) as PP[], tasks = (pt ?? []) as PT[];
  const who = new Map(((users ?? []) as { id: string; email: string; full_name: string | null }[]).map((u) => [u.id, u]));

  const ProductRow = ({ p }: { p?: PP }) => (
    <ActionForm action={savePlanProduct} className="edit-row">
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="grid2">
        <label>Препарат<input name="name" defaultValue={p?.name} required /></label>
        <label>Разфасовка<input name="size" defaultValue={p?.size ?? ''} /></label>
        <label>Продукт от магазина (бутон „Купи“)<select name="shop_product_id" defaultValue={p?.shop_product_id ?? ''}>
          <option value="">— няма —</option>{(shop ?? []).map((s) => <option key={s.id} value={s.id}>{s.name} {s.size}</option>)}
        </select></label>
        <label>Ред<input name="sort" type="number" defaultValue={p?.sort ?? 0} /></label>
      </div>
      <Submit className="btn s">{p ? 'Запази' : 'Добави препарат'}</Submit>
    </ActionForm>
  );
  const TaskRow = ({ t }: { t?: PT }) => (
    <ActionForm action={savePlanTask} className="edit-row">
      {t && <input type="hidden" name="id" value={t.id} />}
      <div className="grid2">
        <label>Задача<input name="name" defaultValue={t?.name} required /></label>
        <label>Помещение<select name="room" defaultValue={t?.room ?? 'kitchen'}>{ROOMS.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select></label>
        <label>Колко често<select name="freq" defaultValue={t?.freq ?? 'w'}>{Object.entries(FREQ).map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}</select></label>
        <label>Минути<input name="minutes" type="number" min={1} defaultValue={t?.minutes ?? 15} required /></label>
        <label>Препарат<select name="plan_product_id" defaultValue={t?.plan_product_id ?? ''}><option value="">—</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label>Ред<input name="sort" type="number" defaultValue={t?.sort ?? 0} /></label>
      </div>
      <label className="check"><input type="checkbox" name="floor" defaultChecked={t?.floor ?? false} /> „Под“ — 2 пъти седмично при деца или любимци</label>
      <Submit className="btn s">{t ? 'Запази' : 'Добави задача'}</Submit>
    </ActionForm>
  );

  return (
    <>
      <h1>Годишен план</h1>
      <p className="hint">Промените важат за новите планове и когато клиент натисне „Промени анкетата“. Съществуващите планове не се пренареждат сами.</p>

      <h2>Клиентски планове ({plans?.length ?? 0})</h2>
      {plans?.length ? (
        <div className="list">{plans.map((p) => {
          const u = who.get(p.user_id);
          return <Link key={p.user_id} href={`/admin/plan/${p.user_id}`} className="item" style={{ textDecoration: 'none' }}><span><b>{u?.full_name || (p.survey as { name?: string }).name || u?.email}</b> · {u?.email}</span><span className="muted">промяна: {dateBg(p.updated_at)}</span></Link>;
        })}</div>
      ) : <p className="empty">Още няма планове.</p>}

      <h2>Препарати ({products.length})</h2>
      <div className="rows">
        {products.map((p) => (
          <details key={p.id} className="edit-row">
            <summary style={{ cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center', gap: 10 }}><b>{p.name}</b> {p.size} {p.shop_product_id && <span className="tag">в магазина</span>}</summary>
            <ProductRow p={p} />
            <form action={deletePlanProduct}><input type="hidden" name="id" value={p.id} /><Submit className="link">Изтрий препарата</Submit></form>
          </details>
        ))}
        <ProductRow />
      </div>

      <h2>Задачи ({tasks.length})</h2>
      <div className="rows">
        {tasks.map((t) => (
          <details key={t.id} className="edit-row">
            <summary style={{ cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <b>{t.name}</b> · {ROOMS.find((r) => r[0] === t.room)?.[1]} · {FREQ[t.freq as keyof typeof FREQ]?.[0]} · {t.minutes} мин {t.floor && <span className="tag">под</span>}
            </summary>
            <TaskRow t={t} />
            <form action={deletePlanTask}><input type="hidden" name="id" value={t.id} /><Submit className="link">Изтрий задачата</Submit></form>
          </details>
        ))}
      </div>
      <h2>Нова задача</h2>
      <TaskRow />
    </>
  );
}
