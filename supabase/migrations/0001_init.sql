-- Just Clean: схема на базата (по ZADANIE.md §8, с подобрения в сигурността)

-- ── профили и роли ─────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text, phone text, address text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select is_admin from public.profiles where id = (select auth.uid())), false)
$$;

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name) values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ── настройки (един ред) ───────────────────────────────────────
create table public.settings (
  id int primary key default 1 check (id = 1),
  fulfillment text not null default 'delivery' check (fulfillment in ('delivery','pickup')),
  pickup_address text, pickup_hours text
);
insert into public.settings (id) values (1);

-- Клиентът вижда САМО активния начин на получаване
create function public.get_fulfillment() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when fulfillment = 'pickup'
    then jsonb_build_object('fulfillment','pickup','pickup_address',coalesce(pickup_address,''),'pickup_hours',coalesce(pickup_hours,''))
    else jsonb_build_object('fulfillment','delivery') end
  from public.settings where id = 1
$$;

-- ── текстове, услуги, цени, събития ───────────────────────────
create table public.content (key text primary key, value text not null);

create table public.services (
  id bigint generated always as identity primary key,
  slug text unique not null, title text not null, description text,
  price_label text, cta_label text, highlighted boolean not null default false, sort int not null default 0
);

create table public.price_items (
  id bigint generated always as identity primary key,
  title text not null, details text, price_label text not null,
  needs_review boolean not null default false, sort int not null default 0
);

create table public.events (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('training','workshop','online')),
  title text not null, description text, starts_at timestamptz not null,
  seats int check (seats is null or seats >= 0), price_label text, published boolean not null default true
);

create table public.event_signups (
  id bigint generated always as identity primary key,
  event_id bigint not null references public.events on delete cascade,
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  unique (event_id, user_id)
);
create index event_signups_user_idx on public.event_signups(user_id);

-- Заети места по събитие (без да показва кой е записан)
create function public.event_taken(p_event bigint) returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.event_signups where event_id = p_event
$$;

create table public.consultation_requests (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  preferred_at timestamptz, note text,
  status text not null default 'new' check (status in ('new','confirmed','declined')),
  created_at timestamptz not null default now()
);
create index consultation_requests_user_idx on public.consultation_requests(user_id);

-- ── магазин ───────────────────────────────────────────────────
create table public.products (
  id bigint generated always as identity primary key,
  name text not null, brand text default 'Tierra Verde', size text, category text, description text,
  price numeric(10,2) not null check (price >= 0), image_url text,
  active boolean not null default true, sort int not null default 0
);

create table public.orders (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete restrict,
  status text not null default 'new' check (status in ('new','confirmed','sent','ready','done','cancelled')),
  fulfillment text not null check (fulfillment in ('delivery','pickup')),
  name text not null, phone text not null, address text, note text,
  total numeric(10,2) not null, created_at timestamptz not null default now()
);
create index orders_user_idx on public.orders(user_id);

create table public.order_items (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders on delete cascade,
  product_id bigint references public.products on delete set null,
  name text not null, price numeric(10,2) not null, qty int not null check (qty between 1 and 99)
);
create index order_items_order_idx on public.order_items(order_id);
create index order_items_product_idx on public.order_items(product_id);

-- Поръчка: САМО чрез тази функция. Цените и начинът на получаване идват от базата.
create function public.place_order(items jsonb, p_name text, p_phone text, p_address text, p_note text)
returns bigint language plpgsql security definer set search_path = '' as $$
declare v_order bigint; v_ful text; v_total numeric := 0; it jsonb; pr record; v_qty int;
begin
  if (select auth.uid()) is null then raise exception 'not authenticated'; end if;
  if items is null or jsonb_typeof(items) <> 'array' or jsonb_array_length(items) = 0 then raise exception 'empty cart'; end if;
  if jsonb_array_length(items) > 50 then raise exception 'too many items'; end if;
  if coalesce(trim(p_name),'') = '' or coalesce(trim(p_phone),'') = '' then raise exception 'name and phone required'; end if;
  select fulfillment into v_ful from public.settings where id = 1;
  if v_ful = 'delivery' and coalesce(trim(p_address),'') = '' then raise exception 'address required'; end if;
  insert into public.orders (user_id, fulfillment, name, phone, address, note, total)
    values ((select auth.uid()), v_ful, trim(p_name), trim(p_phone),
            case when v_ful = 'delivery' then trim(p_address) end, nullif(trim(coalesce(p_note,'')),''), 0)
    returning id into v_order;
  for it in select * from jsonb_array_elements(items) loop
    v_qty := (it->>'qty')::int;
    if v_qty is null or v_qty < 1 or v_qty > 99 then raise exception 'bad quantity'; end if;
    select id, name, price into pr from public.products where id = (it->>'product_id')::bigint and active;
    if not found then raise exception 'product unavailable'; end if;
    insert into public.order_items (order_id, product_id, name, price, qty) values (v_order, pr.id, pr.name, pr.price, v_qty);
    v_total := v_total + pr.price * v_qty;
  end loop;
  update public.orders set total = v_total where id = v_order;
  return v_order;
end $$;

-- ── годишен план ──────────────────────────────────────────────
create table public.plan_products (
  id bigint generated always as identity primary key,
  name text not null, size text,
  shop_product_id bigint references public.products on delete set null, sort int not null default 0
);
create index plan_products_shop_idx on public.plan_products(shop_product_id);

create table public.plan_tasks (
  id bigint generated always as identity primary key,
  name text not null,
  room text not null check (room in ('kitchen','bath','wc','bed','living','kids','hall','balcony')),
  freq text not null check (freq in ('daily','tw','w','bw','m','q','h','y')),
  minutes int not null check (minutes > 0),
  plan_product_id bigint references public.plan_products on delete set null,
  floor boolean not null default false, sort int not null default 0
);
create index plan_tasks_product_idx on public.plan_tasks(plan_product_id);

create table public.plans (
  user_id uuid primary key references auth.users on delete cascade default auth.uid(),
  survey jsonb not null, schedule jsonb not null,
  overrides jsonb not null default '{}', done jsonb not null default '{}',
  email_reminders boolean not null default false,
  ics_token uuid not null default gen_random_uuid() unique,
  updated_at timestamptz not null default now()
);

-- Абонаменти за известия в браузъра
create table public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  p256dh text not null, auth text not null,
  created_at timestamptz not null default now()
);
create index push_subscriptions_user_idx on public.push_subscriptions(user_id);

-- Дневник на изпратените напомняния (по едно на клиент на ден)
create table public.reminder_log (
  user_id uuid not null references auth.users on delete cascade,
  day date not null, sent_at timestamptz not null default now(),
  primary key (user_id, day)
);

-- Календарът по таен линк (.ics абонамент)
create function public.plan_by_ics_token(p_token uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('survey', survey, 'schedule', schedule, 'overrides', overrides)
  from public.plans where ics_token = p_token
$$;

-- ── админ: потребители (имейлите са в auth.users) ─────────────
create function public.admin_users()
returns table (id uuid, email text, full_name text, phone text, created_at timestamptz, orders_count int, has_plan boolean, is_admin boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return query
    select u.id, u.email::text, p.full_name, p.phone, u.created_at,
           (select count(*)::int from public.orders o where o.user_id = u.id),
           exists (select 1 from public.plans pl where pl.user_id = u.id), coalesce(p.is_admin, false)
    from auth.users u left join public.profiles p on p.id = u.id
    order by u.created_at desc;
end $$;

-- ── RLS ───────────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.settings enable row level security;
alter table public.content enable row level security;
alter table public.services enable row level security;
alter table public.price_items enable row level security;
alter table public.events enable row level security;
alter table public.event_signups enable row level security;
alter table public.consultation_requests enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.plan_products enable row level security;
alter table public.plan_tasks enable row level security;
alter table public.plans enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.reminder_log enable row level security;

-- profiles: свой ред; админ чете всички; is_admin не се променя от клиента
create policy "profiles select" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy "profiles update own" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
revoke update on public.profiles from authenticated, anon;
grant update (full_name, phone, address) on public.profiles to authenticated;

-- settings: само админ (клиентите ползват get_fulfillment)
create policy "settings admin select" on public.settings for select to authenticated using ((select public.is_admin()));
create policy "settings admin update" on public.settings for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- публично четене + админ пише
create policy "content read" on public.content for select to anon, authenticated using (true);
create policy "content admin insert" on public.content for insert to authenticated with check ((select public.is_admin()));
create policy "content admin update" on public.content for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "content admin delete" on public.content for delete to authenticated using ((select public.is_admin()));

create policy "services read" on public.services for select to anon, authenticated using (true);
create policy "services admin insert" on public.services for insert to authenticated with check ((select public.is_admin()));
create policy "services admin update" on public.services for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "services admin delete" on public.services for delete to authenticated using ((select public.is_admin()));

create policy "price_items read" on public.price_items for select to anon, authenticated using (true);
create policy "price_items admin insert" on public.price_items for insert to authenticated with check ((select public.is_admin()));
create policy "price_items admin update" on public.price_items for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "price_items admin delete" on public.price_items for delete to authenticated using ((select public.is_admin()));

create policy "events read" on public.events for select to anon, authenticated using (published or (select public.is_admin()));
create policy "events admin insert" on public.events for insert to authenticated with check ((select public.is_admin()));
create policy "events admin update" on public.events for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "events admin delete" on public.events for delete to authenticated using ((select public.is_admin()));

create policy "products read" on public.products for select to anon, authenticated using (active or (select public.is_admin()));
create policy "products admin insert" on public.products for insert to authenticated with check ((select public.is_admin()));
create policy "products admin update" on public.products for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "products admin delete" on public.products for delete to authenticated using ((select public.is_admin()));

create policy "plan_products read" on public.plan_products for select to anon, authenticated using (true);
create policy "plan_products admin insert" on public.plan_products for insert to authenticated with check ((select public.is_admin()));
create policy "plan_products admin update" on public.plan_products for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "plan_products admin delete" on public.plan_products for delete to authenticated using ((select public.is_admin()));

create policy "plan_tasks read" on public.plan_tasks for select to anon, authenticated using (true);
create policy "plan_tasks admin insert" on public.plan_tasks for insert to authenticated with check ((select public.is_admin()));
create policy "plan_tasks admin update" on public.plan_tasks for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "plan_tasks admin delete" on public.plan_tasks for delete to authenticated using ((select public.is_admin()));

-- поръчки: свои или админ; създаване само през place_order; промяна само админ
create policy "orders select" on public.orders for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "orders admin update" on public.orders for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "order_items select" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = (select auth.uid()) or (select public.is_admin()))));

-- планове, записвания, консултации, известия: свои редове + админ чете
create policy "plans select" on public.plans for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "plans insert" on public.plans for insert to authenticated with check (user_id = (select auth.uid()));
create policy "plans update" on public.plans for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "plans delete" on public.plans for delete to authenticated using (user_id = (select auth.uid()));

create policy "signups select" on public.event_signups for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "signups insert" on public.event_signups for insert to authenticated with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.events e where e.id = event_id and e.published and e.starts_at > now()
              and (e.seats is null or public.event_taken(e.id) < e.seats)));
create policy "signups delete" on public.event_signups for delete to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

create policy "consult select" on public.consultation_requests for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "consult insert" on public.consultation_requests for insert to authenticated with check (user_id = (select auth.uid()) and status = 'new');
create policy "consult admin update" on public.consultation_requests for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "push select" on public.push_subscriptions for select to authenticated using (user_id = (select auth.uid()));
create policy "push insert" on public.push_subscriptions for insert to authenticated with check (user_id = (select auth.uid()));
create policy "push update" on public.push_subscriptions for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "push delete" on public.push_subscriptions for delete to authenticated using (user_id = (select auth.uid()));
-- reminder_log: без политики, пише само сървърната функция

-- ── функции: кой може да ги вика ──────────────────────────────
revoke execute on function public.place_order(jsonb, text, text, text, text) from public, anon;
grant execute on function public.place_order(jsonb, text, text, text, text) to authenticated;
revoke execute on function public.admin_users() from public, anon;
grant execute on function public.admin_users() to authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
grant execute on function public.get_fulfillment() to anon, authenticated;
grant execute on function public.event_taken(bigint) to anon, authenticated;
grant execute on function public.plan_by_ics_token(uuid) to anon, authenticated;

-- ── снимки: bucket media (публично четене, качва само админ) ─
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
create policy "media admin insert" on storage.objects for insert to authenticated with check (bucket_id = 'media' and (select public.is_admin()));
create policy "media admin update" on storage.objects for update to authenticated using (bucket_id = 'media' and (select public.is_admin()));
create policy "media admin delete" on storage.objects for delete to authenticated using (bucket_id = 'media' and (select public.is_admin()));
