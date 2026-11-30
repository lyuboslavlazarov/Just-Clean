-- Just Clean: схема на базата (Supabase / Postgres)

create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

create table public.products (
  id text primary key,
  name text not null,
  size text not null default '',
  sort int not null default 0
);

create table public.tasks (
  id text primary key,
  name text not null,
  room text not null check (room in ('kitchen','bath','wc','bed','living','kids','hall','balcony')),
  freq text not null check (freq in ('daily','tw','w','bw','m','q','h','y')),
  minutes int not null check (minutes > 0),
  product_id text references public.products(id) on delete set null,
  floor boolean not null default false,
  sort int not null default 0
);

create table public.plans (
  user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  survey jsonb not null,
  overrides jsonb not null default '{}',
  done jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

alter table public.admins enable row level security;
alter table public.products enable row level security;
alter table public.tasks enable row level security;
alter table public.plans enable row level security;

create policy "admins read self" on public.admins for select to authenticated
  using (user_id = (select auth.uid()));

create policy "products read" on public.products for select to anon, authenticated using (true);
create policy "products admin insert" on public.products for insert to authenticated with check ((select public.is_admin()));
create policy "products admin update" on public.products for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "products admin delete" on public.products for delete to authenticated using ((select public.is_admin()));

create policy "tasks read" on public.tasks for select to anon, authenticated using (true);
create policy "tasks admin insert" on public.tasks for insert to authenticated with check ((select public.is_admin()));
create policy "tasks admin update" on public.tasks for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "tasks admin delete" on public.tasks for delete to authenticated using ((select public.is_admin()));

create policy "plans own select" on public.plans for select to authenticated using (user_id = (select auth.uid()));
create policy "plans own insert" on public.plans for insert to authenticated with check (user_id = (select auth.uid()));
create policy "plans own update" on public.plans for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "plans own delete" on public.plans for delete to authenticated using (user_id = (select auth.uid()));

create index tasks_product_id_idx on public.tasks(product_id);

-- Стандартни препарати и задачи
insert into public.products (id, name, size, sort) values
('p1','Универсален почистващ препарат','1 л',1),
('p2','Гел против варовик с лимоново масло','750 мл',2),
('p3','Бял оцет 10%','750 мл',3),
('p4','Гел за съдове с лимон','1 л',4),
('p5','Гел за пране на вълна','1 л',5),
('p6','Сапун за петна','140 г',6),
('p7','Сапунени орехчета за пране','500 г',7),
('p8','Бамбукова кърпа','1 бр.',8);

insert into public.tasks (id, name, room, freq, minutes, product_id, floor, sort) values
('t1','Почистване на плотове','kitchen','daily',10,'p1',false,1),
('t2','Котлон и аспиратор отвън','kitchen','w',15,'p1',false,2),
('t3','Мивка без варовик','kitchen','w',10,'p2',false,3),
('t4','Хладилник отвътре','kitchen','m',30,'p3',false,4),
('t5','Фурна','kitchen','m',40,'p1',false,5),
('t6','Шкафове отвътре','kitchen','h',60,'p1',false,6),
('t7','Филтър на аспиратора','kitchen','q',25,'p3',false,7),
('t8','Под в кухнята','kitchen','w',15,'p1',true,8),
('t9','Мивка и огледало','bath','w',10,'p1',false,9),
('t10','Вана или душ без варовик','bath','w',20,'p2',false,10),
('t11','Фуги','bath','q',45,'p3',false,11),
('t12','Пералня – профилактика','bath','m',20,'p3',false,12),
('t13','Тоалетна чиния','wc','w',10,'p2',false,13),
('t14','Прах','bed','w',15,'p8',false,14),
('t15','Смяна на спалното бельо','bed','bw',20,'p7',false,15),
('t16','Проветряване на матрака','bed','h',30,'p8',false,16),
('t17','Подреждане на гардероба','bed','y',90,'p8',false,17),
('t18','Под в спалнята','bed','w',15,'p1',true,18),
('t19','Под в хола','living','w',25,'p1',true,19),
('t20','Прах в хола','living','w',15,'p8',false,20),
('t21','Прозорци','living','q',40,'p3',false,21),
('t22','Пердета','living','h',60,'p7',false,22),
('t23','Под в детската','kids','w',20,'p1',true,23),
('t24','Играчки','kids','m',30,'p1',false,24),
('t25','Под в коридора','hall','w',10,'p1',true,25),
('t26','Балкон','balcony','m',30,'p1',false,26);

-- Проверката за админ работи с правата на потребителя (вижда само своя ред в admins)
alter function public.is_admin() security invoker;
revoke execute on function public.is_admin() from public, anon;
