// Just Clean: изпраща дневните напомняния по имейл през Resend.
// POST (от планировчика, с x-cron-secret) — праща дължимите напомняния.
// GET ?unsub=<token> — изключва напомнянията на клиента.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY") ?? "";
const FROM = Deno.env.get("RESEND_FROM") || "Just Clean <onboarding@resend.dev>";
const SITE_URL = Deno.env.get("SITE_URL") || "";
const FN_URL = `${Deno.env.get("SUPABASE_URL")}/functions/v1/send-reminders`;

type Task = { n: string; room: string; p: string; min: number };

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

function emailHtml(name: string, day: string, tasks: Task[], unsub: string) {
  const total = tasks.reduce((a, t) => a + (t.min || 0), 0);
  const date = new Date(day + "T12:00:00Z").toLocaleDateString("bg-BG", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  const rows = tasks.map((t) => `
    <tr><td style="padding:12px 0;border-top:1px solid #000">
      <div style="font-weight:700;font-size:16px">${esc(t.n)}</div>
      <div style="font-size:13px;color:#555">${esc(t.room)} · ${esc(t.p)}</div>
    </td><td style="padding:12px 0;border-top:1px solid #000;text-align:right;white-space:nowrap;font-size:14px">${t.min} мин</td></tr>`).join("");
  const site = SITE_URL ? `<p style="margin:24px 0 0"><a href="${esc(SITE_URL)}" style="display:inline-block;background:#000;color:#fff;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:700">Отвори плана и отбележи</a></p>` : "";
  return `<!doctype html><html lang="bg"><body style="margin:0;background:#fff;color:#000;font-family:Helvetica,Arial,sans-serif">
  <div style="max-width:560px;margin:0 auto;padding:32px 20px">
    <div style="font-weight:700;letter-spacing:.08em;font-size:14px;border-bottom:1.5px solid #000;padding-bottom:12px">JUST CLEAN</div>
    <h1 style="font-size:28px;line-height:1.1;margin:28px 0 6px">${name ? esc(name) + ", днес" : "Днес"} е ден за почистване</h1>
    <p style="margin:0 0 20px;color:#555;text-transform:capitalize">${esc(date)} · ${tasks.length} задачи · ${total} мин</p>
    <table role="presentation" style="width:100%;border-collapse:collapse">${rows}</table>
    ${site}
    <p style="margin:32px 0 0;font-size:12px;color:#555">Получаваш това, защото си включил напомнянията в Just Clean.
    <a href="${FN_URL}?unsub=${unsub}" style="color:#555">Спри напомнянията</a></p>
  </div></body></html>`;
}

function emailText(name: string, day: string, tasks: Task[], unsub: string) {
  return `${name ? name + ", днес" : "Днес"} е ден за почистване (${day}):\n\n` +
    tasks.map((t) => `• ${t.n} (${t.room}) – ${t.p}, ${t.min} мин`).join("\n") +
    (SITE_URL ? `\n\nПланът ти: ${SITE_URL}` : "") +
    `\n\nСпри напомнянията: ${FN_URL}?unsub=${unsub}`;
}

const page = (title: string, body: string, status = 200) =>
  new Response(`<!doctype html><html lang="bg"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
  <body style="font-family:Helvetica,Arial,sans-serif;max-width:520px;margin:60px auto;padding:0 20px"><div style="font-weight:700;letter-spacing:.08em">JUST CLEAN</div><h1>${title}</h1><p>${body}</p></body></html>`,
    { status, headers: { "content-type": "text/html; charset=utf-8" } });

async function sendDue() {
  if (!RESEND_API_KEY) return { error: "RESEND_API_KEY липсва" };
  const { data, error } = await sb.rpc("due_reminders");
  if (error) return { error: error.message };
  let sent = 0, failed = 0;
  for (const r of data ?? []) {
    const tasks: Task[] = Array.isArray(r.tasks) ? r.tasks : [];
    if (!tasks.length) continue;
    // Запис преди изпращане: при паралелно извикване първичният ключ спира двойни имейли.
    const claim = await sb.from("reminder_log").insert({ user_id: r.user_id, day: r.day, status: "sending" });
    if (claim.error) continue;
    const total = tasks.reduce((a, t) => a + (t.min || 0), 0);
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `jc-${r.user_id}-${r.day}`,
      },
      body: JSON.stringify({
        from: FROM,
        to: [r.email],
        subject: `Just Clean: днес ${tasks.length} задачи · ${total} мин`,
        html: emailHtml(r.name, r.day, tasks, r.unsub_token),
        text: emailText(r.name, r.day, tasks, r.unsub_token),
        headers: { "List-Unsubscribe": `<${FN_URL}?unsub=${r.unsub_token}>` },
      }),
    });
    if (res.ok) { sent++; await sb.from("reminder_log").update({ status: "sent" }).eq("user_id", r.user_id).eq("day", r.day) }
    else { failed++; await sb.from("reminder_log").update({ status: "failed", error: (await res.text()).slice(0, 500) }).eq("user_id", r.user_id).eq("day", r.day) }
  }
  return { due: data?.length ?? 0, sent, failed };
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const unsub = url.searchParams.get("unsub");
  if (unsub) {
    if (!/^[0-9a-f-]{36}$/i.test(unsub)) return page("Невалиден линк", "Линкът за отписване не е валиден.", 400);
    const { data, error } = await sb.rpc("unsubscribe_reminders", { token: unsub });
    if (error) return page("Нещо се обърка", "Опитай пак след малко.", 500);
    return data ? page("Напомнянията са спрени", "Няма да получаваш повече имейли. Можеш да ги включиш отново от анкетата в сайта.")
      : page("Вече са спрени", "За този линк няма активни напомняния.");
  }
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const secret = req.headers.get("x-cron-secret") ?? "";
  const { data: okSecret } = await sb.rpc("check_cron_secret", { s: secret });
  if (!okSecret) return new Response("Unauthorized", { status: 401 });
  const result = await sendDue();
  return Response.json(result, { status: "error" in result ? 500 : 200 });
});
