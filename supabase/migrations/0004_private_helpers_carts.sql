-- Помощните функции за правилата не са достъпни през API: схема private
create schema if not exists private;
grant usage on schema private to anon, authenticated;
alter function public.is_admin() set schema private;
alter function public.event_taken(bigint) set schema private;
revoke execute on function private.is_admin() from public;
revoke execute on function private.event_taken(bigint) from public;
grant execute on function private.is_admin() to anon, authenticated;
grant execute on function private.event_taken(bigint) to anon, authenticated;

create or replace function public.admin_users()
returns table (id uuid, email text, full_name text, phone text, created_at timestamptz, orders_count int, has_plan boolean, is_admin boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'forbidden'; end if;
  return query
    select u.id, u.email::text, p.full_name, p.phone, u.created_at,
           (select count(*)::int from public.orders o where o.user_id = u.id),
           exists (select 1 from public.plans pl where pl.user_id = u.id), coalesce(p.is_admin, false)
    from auth.users u left join public.profiles p on p.id = u.id
    order by u.created_at desc;
end $$;

-- Брой заети места (без да се вижда кой е записан)
create function public.events_taken(p_ids bigint[]) returns table (event_id bigint, taken int)
language sql stable security definer set search_path = '' as $$
  select e.id, (select count(*)::int from public.event_signups s where s.event_id = e.id)
  from public.events e where e.id = any(p_ids) and e.published
$$;
revoke execute on function public.events_taken(bigint[]) from public;
grant execute on function public.events_taken(bigint[]) to anon, authenticated;

-- Количка, синхронизирана при вход
create table public.carts (
  user_id uuid primary key references auth.users on delete cascade default auth.uid(),
  items jsonb not null default '[]',
  updated_at timestamptz not null default now()
);
alter table public.carts enable row level security;
create policy "carts select" on public.carts for select to authenticated using (user_id = (select auth.uid()));
create policy "carts insert" on public.carts for insert to authenticated with check (user_id = (select auth.uid()));
create policy "carts update" on public.carts for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "carts delete" on public.carts for delete to authenticated using (user_id = (select auth.uid()));

-- Днешните задачи на влезлия клиент (за лентата „Днес“ в сайта). Работи с правата на клиента (RLS).
create function public.my_today(p_day text) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'count', jsonb_array_length(p.schedule->'days'->p_day),
    'minutes', (select coalesce(sum(coalesce((p.overrides->>k)::int, (p.schedule->'inst'->k->>'min')::int)), 0)
                from jsonb_array_elements_text(p.schedule->'days'->p_day) k),
    'done', (select count(*) from jsonb_array_elements_text(p.schedule->'days'->p_day) k where (p.done->>(p_day || '|' || k))::boolean))
  from public.plans p
  where p.user_id = (select auth.uid()) and p.schedule->'days' ? p_day
$$;
revoke execute on function public.my_today(text) from public, anon;
grant execute on function public.my_today(text) to authenticated;
