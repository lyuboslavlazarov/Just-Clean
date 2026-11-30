-- Напомняния: на всеки 15 минути базата вика /api/cron/reminders на сайта.
-- Сайтът взима дължимите напомняния с cron_claim_reminders (защитена с таен ключ от Vault)
-- и праща известие в браузъра (и имейл, ако е настроен).

create function public.cron_claim_reminders(p_secret text)
returns table (user_id uuid, email text, name text, day date, tasks jsonb, email_on boolean, subs jsonb)
language plpgsql volatile security definer set search_path = '' as $$
declare v_now timestamp := now() at time zone 'Europe/Sofia'; v_day text := to_char(now() at time zone 'Europe/Sofia', 'YYYY-MM-DD');
begin
  if p_secret is null or not exists (select 1 from vault.decrypted_secrets where name = 'jc_cron_secret' and decrypted_secret = p_secret) then
    raise exception 'unauthorized';
  end if;
  return query
  with due as (
    select p.user_id, p.schedule, p.overrides, p.survey, p.email_reminders
    from public.plans p
    where p.schedule->'days' ? v_day
      and jsonb_array_length(p.schedule->'days'->v_day) > 0
      and coalesce(nullif(p.survey->>'remind',''),'09:00')::time <= v_now::time
      and (p.email_reminders or exists (select 1 from public.push_subscriptions s where s.user_id = p.user_id))
  ), claimed as (
    insert into public.reminder_log (user_id, day)
    select d.user_id, v_day::date from due d
    on conflict do nothing
    returning reminder_log.user_id
  )
  select d.user_id, u.email::text, coalesce(d.survey->>'name',''), v_day::date,
    (select jsonb_agg(jsonb_build_object(
        'n', d.schedule->'inst'->k->>'n', 'room', d.schedule->'inst'->k->>'room', 'p', d.schedule->'inst'->k->>'p',
        'min', coalesce((d.overrides->>k)::int, (d.schedule->'inst'->k->>'min')::int)))
     from jsonb_array_elements_text(d.schedule->'days'->v_day) k),
    d.email_reminders,
    coalesce((select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth))
              from public.push_subscriptions s where s.user_id = d.user_id), '[]'::jsonb)
  from due d join claimed c on c.user_id = d.user_id join auth.users u on u.id = d.user_id;
end $$;

-- Изтриване на изтекли абонаменти за известия (сайтът ги маха, когато браузърът ги откаже)
create function public.cron_drop_subscription(p_secret text, p_endpoint text) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  if p_secret is null or not exists (select 1 from vault.decrypted_secrets where name = 'jc_cron_secret' and decrypted_secret = p_secret) then
    raise exception 'unauthorized';
  end if;
  delete from public.push_subscriptions where endpoint = p_endpoint;
end $$;

revoke execute on function public.cron_claim_reminders(text) from public;
revoke execute on function public.cron_drop_subscription(text, text) from public;
grant execute on function public.cron_claim_reminders(text) to anon, authenticated;
grant execute on function public.cron_drop_subscription(text, text) to anon, authenticated;

-- Планировчикът (ключът jc_cron_secret е във Vault; същата стойност е CRON_SECRET във Vercel)
select cron.schedule('jc-reminders', '*/15 * * * *', $$
  select net.http_post(
    url := 'https://just-clean-ten.vercel.app/api/cron/reminders',
    headers := jsonb_build_object('Content-Type','application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'jc_cron_secret')),
    body := '{}'::jsonb, timeout_milliseconds := 30000);
$$);
