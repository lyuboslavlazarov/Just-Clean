import Link from 'next/link';
import { dateBg } from '@/lib/format';
import { getSession } from '@/lib/supabase/server';

export const metadata = { title: 'Потребители' };

type U = { id: string; email: string; full_name: string | null; phone: string | null; created_at: string; orders_count: number; has_plan: boolean; is_admin: boolean };

export default async function Potrebiteli() {
  const { sb } = await getSession();
  const { data } = await sb.rpc('admin_users');
  const users = (data ?? []) as U[];
  return (
    <>
      <h1>Потребители</h1>
      <div className="scroll">
        <table className="tbl stack">
          <thead><tr><th>Име</th><th>Имейл</th><th>Регистрация</th><th className="n">Поръчки</th><th>План</th></tr></thead>
          <tbody>{users.map((u) => (
            <tr key={u.id}>
              <td data-l="Име">{u.full_name || '—'} {u.is_admin && <span className="tag b">админ</span>}</td>
              <td data-l="Имейл">{u.email}{u.phone ? ` · ${u.phone}` : ''}</td>
              <td data-l="Регистрация">{dateBg(u.created_at)}</td>
              <td data-l="Поръчки" className="n">{u.orders_count}</td>
              <td data-l="План">{u.has_plan ? <Link href={`/admin/plan/${u.id}`}>Виж плана</Link> : '—'}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </>
  );
}
