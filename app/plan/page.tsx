import { PlanApp, type PlanRow } from '@/components/PlanApp';
import { getSession } from '@/lib/supabase/server';

export const metadata = { title: 'Годишен план' };

export default async function PlanPage() {
  const { sb, user } = await getSession();
  const [{ data: plan }, { data: prods }] = await Promise.all([
    sb.from('plans').select('survey, schedule, overrides, done, email_reminders, ics_token, updated_at').eq('user_id', user!.id).maybeSingle(),
    sb.from('plan_products').select('id, shop_product_id'),
  ]);
  const shopLinks = Object.fromEntries((prods ?? []).filter((p) => p.shop_product_id).map((p) => [String(p.id), p.shop_product_id as number]));
  const name = (plan?.survey as { name?: string } | undefined)?.name;
  return (
    <div className="page">
      <div className="page-head">
        <p className="cap">Годишен план за почистване</p>
        <h1 className="h2">{plan ? (name ? `Планът на ${name}` : 'Твоят годишен план') : 'Твоят годишен план за почистване'}</h1>
        {!plan && <p>Попълни няколко неща за дома си и ще получиш план за цяла година — ден по ден, с препаратите за всяка задача и времето, което ще ти отнеме.</p>}
      </div>
      <PlanApp userId={user!.id} plan={plan as PlanRow | null} shopLinks={shopLinks} />
    </div>
  );
}
