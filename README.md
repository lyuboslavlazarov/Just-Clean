# Just Clean

**Сайт:** https://just-clean-ten.vercel.app — всяко качване в `main` го публикува автоматично (Vercel).

Сайтът на Just Clean („Осмели се да почистиш“): начална страница, услуги, цени, онлайн магазин с поръчка
(плащане при получаване), профили, годишен план за почистване с напомняния и админ панел.

- **Next.js 15** (App Router, Server Components, Server Actions), обикновен CSS, шрифтове Manrope и Unbounded.
- **Supabase** (Франкфурт): вход с имейл и парола, Postgres с RLS, Storage (bucket `media`). Миграции: `supabase/migrations/`.
- **Vercel**: хостинг. Базата вика `/api/cron/reminders` на всеки 15 минути (pg_cron) за напомнянията.

## Важни правила
- Поръчка се създава само чрез `place_order` в базата: цените и начинът на получаване идват от базата.
- Клиентът вижда само активния начин на получаване (`get_fulfillment`), не цялата таблица с настройки.
- Всички права се проверяват в базата (RLS) и на сървъра.

## Напомняния за годишния план
1. **В сайта** — при вход горе има лента „Днес: N задачи“.
2. **Известия в браузъра** — включват се от страницата на плана. Идват в избрания час (българско време).
3. **Календар** — сваляне на `.ics` или абонаментен линк `/api/plan/<токен>.ics`, който се обновява сам.
4. **Имейл (по желание)** — нужни са `RESEND_API_KEY` и потвърден домейн в Resend (`RESEND_FROM`).

## Как някой става администратор
След като човекът се регистрира на сайта, в Supabase → SQL Editor:
```sql
update public.profiles set is_admin = true
where id = (select id from auth.users where email = 'ИМЕЙЛ');
```

## Локално
```
cp .env.example .env.local   # попълни стойностите
npm install
npm run dev
npm test                      # unit тестове за lib/plan.ts
E2E_PASSWORD=... npm run test:e2e   # нужни са тестовите профили e2e-client@ / e2e-admin@example.test
```
