import webpush from 'web-push';
import { createAnonClient } from '@/lib/supabase/server';

// Вика се от базата (pg_cron) на всеки 15 минути с Authorization: Bearer <CRON_SECRET>.
// Праща известие в браузъра (и имейл, ако е включен и има RESEND_API_KEY) на клиентите с задачи днес.
type Due = { user_id: string; email: string; name: string; day: string; tasks: { n: string; room: string; p: string; min: number }[] | null; email_on: boolean; subs: { endpoint: string; p256dh: string; auth: string }[] };

export async function POST(req: Request) { return run(req); }
export async function GET(req: Request) { return run(req); }

async function run(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return new Response('Unauthorized', { status: 401 });
  const sb = createAnonClient();
  const { data, error } = await sb.rpc('cron_claim_reminders', { p_secret: secret });
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  if (pub && priv) webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'https://just-clean-ten.vercel.app', pub, priv);
  const site = process.env.SITE_URL || 'https://just-clean-ten.vercel.app';
  let pushed = 0, mailed = 0, failed = 0;

  for (const r of (data ?? []) as Due[]) {
    const tasks = r.tasks ?? [];
    if (!tasks.length) continue;
    const total = tasks.reduce((a, t) => a + (t.min || 0), 0);
    const title = `${r.name ? r.name + ', днес' : 'Днес'}: ${tasks.length} задачи · ${total} мин`;
    const body = tasks.slice(0, 4).map((t) => `${t.n} (${t.room})`).join(', ') + (tasks.length > 4 ? '…' : '');

    if (pub && priv) for (const s of r.subs ?? []) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ title, body, url: '/plan' }), { TTL: 6 * 3600 });
        pushed++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await sb.rpc('cron_drop_subscription', { p_secret: secret, p_endpoint: s.endpoint });
        else failed++;
      }
    }

    if (r.email_on && process.env.RESEND_API_KEY && r.email) {
      const esc = (v: string) => v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
      const rows = tasks.map((t) => `<tr><td style="padding:10px 0;border-top:1px solid #000"><b>${esc(t.n)}</b><br><span style="font-size:13px">${esc(t.room)} · ${esc(t.p)}</span></td><td style="padding:10px 0;border-top:1px solid #000;text-align:right">${t.min} мин</td></tr>`).join('');
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': `jc-${r.user_id}-${r.day}` },
        body: JSON.stringify({
          from: process.env.RESEND_FROM || 'Just Clean <onboarding@resend.dev>', to: [r.email], subject: `Just Clean: ${title}`,
          html: `<div style="font-family:Helvetica,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#000"><div style="font-weight:700;letter-spacing:.1em;border-bottom:1.5px solid #000;padding-bottom:12px">JUST CLEAN</div><h1 style="font-size:26px;margin:24px 0 16px">${esc(title)}</h1><table role="presentation" style="width:100%;border-collapse:collapse">${rows}</table><p style="margin:24px 0"><a href="${site}/plan" style="background:#000;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:700">Отвори плана</a></p><p style="font-size:12px">Можеш да изключиш имейлите от плана си в сайта.</p></div>`,
          text: `${title}\n\n${tasks.map((t) => `• ${t.n} (${t.room}) – ${t.p}, ${t.min} мин`).join('\n')}\n\n${site}/plan`,
        }),
      });
      if (res.ok) mailed++; else failed++;
    }
  }
  return Response.json({ due: data?.length ?? 0, pushed, mailed, failed });
}
