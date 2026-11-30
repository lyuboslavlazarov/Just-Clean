# Just Clean

Годишен план за почистване: клиентът попълва анкета за дома си и получава план ден по ден,
с препаратите и времето за всяка задача. Админът управлява препаратите и задачите.

- Статичен сайт (`index.html`, `styles.css`, `app.js`), без build стъпка.
- База и вход: Supabase (проект `just-clean`, Франкфурт). Схема: `supabase/schema.sql`.
- Публичният ключ е в `config.js`; защитата е в правилата (RLS) на базата.

## Как да направиш някого админ

След като човекът си направи профил в сайта, в Supabase → SQL Editor:

```sql
insert into public.admins (user_id)
select id from auth.users where email = 'ИМЕЙЛ@ПРИМЕР.bg';
```

## Локално

```
python3 -m http.server 8080
```
