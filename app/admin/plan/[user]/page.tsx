import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PlanApp, type PlanRow } from '@/components/PlanApp';
import { getSession } from '@/lib/supabase/server';

export default async function ClientPlan({ params }: { params: Promise<{ user: string }> }) {
  const { user } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(user)) notFound();
  const { sb } = await getSession();
  const [{ data: plan }, { data: users }] = await Promise.all([
    sb.from('plans').select('survey, schedule, overrides, done, email_reminders, ics_token, updated_at').eq('user_id', user).maybeSingle(),
    sb.rpc('admin_users'),
  ]);
  if (!plan) notFound();
  const u = ((users ?? []) as { id: string; email: string; full_name: string | null }[]).find((x) => x.id === user);
  return (
    <>
      <p style={{ marginBottom: 16 }}><Link href="/admin/plan">← Годишен план</Link></p>
      <h1>План на {u?.full_name || u?.email}</h1>
      <p className="hint" style={{ marginBottom: 20 }}>Само за четене.</p>
      <PlanApp userId={user} plan={plan as PlanRow} shopLinks={{}} readOnly />
    </>
  );
}
