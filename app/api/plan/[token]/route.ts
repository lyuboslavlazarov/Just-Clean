import { ics, type Overrides, type Schedule, type Survey } from '@/lib/plan';
import { createAnonClient } from '@/lib/supabase/server';

// Абонамент за календар: /api/plan/<таен токен>.ics — обновява се сам при промяна на плана
export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const token = (await params).token.replace(/\.ics$/, '');
  if (!/^[0-9a-f-]{36}$/i.test(token)) return new Response('Not found', { status: 404 });
  const { data } = await createAnonClient().rpc('plan_by_ics_token', { p_token: token });
  if (!data) return new Response('Not found', { status: 404 });
  const { survey, schedule, overrides } = data as { survey: Survey; schedule: Schedule; overrides: Overrides };
  return new Response(ics(schedule, overrides, survey.remind), {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'inline; filename="just-clean.ics"', 'Cache-Control': 'private, max-age=900' },
  });
}
