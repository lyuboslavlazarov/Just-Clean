-- Just Clean: имейл напомняния (Resend) — приложено в проекта след schema.sql
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

alter table public.plans
  add column email_reminders boolean not null default true,
  add column schedule jsonb not null default '{}',
  add column unsub_token uuid not null default gen_random_uuid() unique;

-- Дневник на изпратените имейли (по един на клиент на ден). Без политики: само сървърът пише тук.
create table public.reminder_log (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  sent_at timestamptz not null default now(),
  status text not null,
  error text,
  primary key (user_id, day)
);
alter table public.reminder_log enable row level security;

create or replace function public.due_reminders()
returns table (user_id uuid, email text, name text, day date, tasks jsonb, unsub_token uuid)
language sql stable security definer set search_path = '' as $$
  with now_bg as (select (now() at time zone 'Europe/Sofia') as ts)
  select p.user_id, u.email::text, coalesce(p.survey->>'name',''), (n.ts)::date,
         p.schedule -> to_char(n.ts, 'YYYY-MM-DD'), p.unsub_token
  from public.plans p
  join auth.users u on u.id = p.user_id
  cross join now_bg n
  where p.email_reminders
    and u.email is not null
    and p.schedule ? to_char(n.ts, 'YYYY-MM-DD')
    and coalesce(nullif(p.survey->>'remind',''),'09:00')::time <= n.ts::time
    and not exists (select 1 from public.reminder_log l where l.user_id = p.user_id and l.day = n.ts::date);
$$;
revoke execute on function public.due_reminders() from public, anon, authenticated;
grant execute on function public.due_reminders() to service_role;

create or replace function public.unsubscribe_reminders(token uuid)
returns boolean language sql volatile security definer set search_path = '' as $$
  with u as (update public.plans set email_reminders = false where unsub_token = token returning 1)
  select exists (select 1 from u);
$$;
revoke execute on function public.unsubscribe_reminders(uuid) from public, anon, authenticated;
grant execute on function public.unsubscribe_reminders(uuid) to service_role;

select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'jc_cron_secret', 'Just Clean: ключ за планировчика на напомняния');

create or replace function public.check_cron_secret(s text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from vault.decrypted_secrets where name = 'jc_cron_secret' and decrypted_secret = s);
$$;
revoke execute on function public.check_cron_secret(text) from public, anon, authenticated;
grant execute on function public.check_cron_secret(text) to service_role;

-- На всеки 15 минути
select cron.schedule('jc-send-reminders', '*/15 * * * *', $$
  select net.http_post(
    url := 'https://ztteslzlgdqrchknxhjj.supabase.co/functions/v1/send-reminders',
    headers := jsonb_build_object('Content-Type','application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'jc_cron_secret')),
    body := '{}'::jsonb, timeout_milliseconds := 30000);
$$);
