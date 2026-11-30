# Just Clean

**Сайт:** https://just-clean-ten.vercel.app · всяко качване в `main` го обновява автоматично (Vercel).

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

## Имейл напомняния (Resend)

- Сървърната функция `supabase/functions/send-reminders` праща имейл със задачите за деня
  в избрания от клиента час (българско време). Базата я вика на всеки 15 минути.
- Всеки клиент получава най-много един имейл на ден; всеки имейл има линк за отписване.
- Тайни на функцията (Supabase → Edge Functions → Secrets):
  - `RESEND_API_KEY` — задължително.
  - `RESEND_FROM` — подател, напр. `Just Clean <napomniane@твоят-домейн.bg>`. Домейнът трябва да е
    потвърден в Resend. Без него се ползва `onboarding@resend.dev`, който праща само до твоя имейл в Resend.
  - `SITE_URL` — адресът на сайта, за бутона „Отвори плана“.
- Проверка какво е изпратено: `select * from public.reminder_log order by sent_at desc;`
