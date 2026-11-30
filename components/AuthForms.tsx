'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { bgError } from '@/lib/format';
import { createClient } from '@/lib/supabase/client';

const safeNext = (n: string | null) => (n && n.startsWith('/') && !n.startsWith('//') ? n : '/profil');

function useSubmit() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ error?: string; ok?: string } | null>(null);
  return { busy, msg, setMsg, run: async (fn: () => Promise<void>) => { setBusy(true); setMsg(null); try { await fn(); } finally { setBusy(false); } } };
}

function Status({ msg }: { msg: { error?: string; ok?: string } | null }) {
  if (!msg) return null;
  return <p role={msg.error ? 'alert' : 'status'} className={msg.error ? 'err' : 'ok'}>{msg.error ?? msg.ok}</p>;
}

export function LoginForm() {
  const next = safeNext(useSearchParams().get('next'));
  const { busy, msg, setMsg, run } = useSubmit();
  return (
    <form className="form box narrow" style={{ maxWidth: 520 }} onSubmit={(e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      run(async () => {
        const { error } = await createClient().auth.signInWithPassword({ email: String(f.get('email')).trim(), password: String(f.get('password')) });
        if (error) return setMsg({ error: bgError(error.message) });
        window.location.assign(next);
      });
    }}>
      <label>Имейл<input name="email" type="email" required autoComplete="email" /></label>
      <label>Парола<input name="password" type="password" required autoComplete="current-password" /></label>
      <Status msg={msg} />
      <button className="btn b w" disabled={busy}>{busy ? 'Влизам…' : 'Вход'}</button>
      <p className="muted" style={{ textAlign: 'center' }}>
        <Link href={`/registraciya?next=${encodeURIComponent(next)}`}>Нямаш профил? Регистрация</Link> · <Link href="/zabravena-parola">Забравена парола</Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const next = safeNext(useSearchParams().get('next'));
  const { busy, msg, setMsg, run } = useSubmit();
  return (
    <form className="form box narrow" style={{ maxWidth: 520 }} onSubmit={(e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const password = String(f.get('password'));
      if (password.length < 8) return setMsg({ error: 'Паролата трябва да е поне 8 знака.' });
      if (password !== String(f.get('password2'))) return setMsg({ error: 'Паролите не съвпадат.' });
      run(async () => {
        const { data, error } = await createClient().auth.signUp({
          email: String(f.get('email')).trim(), password,
          options: { data: { full_name: String(f.get('full_name')).trim() }, emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
        });
        if (error) return setMsg({ error: bgError(error.message) });
        if (!data.session) return setMsg({ ok: 'Готово! Провери имейла си и потвърди профила, после влез.' });
        window.location.assign(next);
      });
    }}>
      <label>Име<input name="full_name" required maxLength={100} autoComplete="name" /></label>
      <label>Имейл<input name="email" type="email" required autoComplete="email" /></label>
      <label>Парола (поне 8 знака)<input name="password" type="password" required minLength={8} autoComplete="new-password" /></label>
      <label>Повтори паролата<input name="password2" type="password" required minLength={8} autoComplete="new-password" /></label>
      <Status msg={msg} />
      <button className="btn b w" disabled={busy}>{busy ? 'Създавам…' : 'Създай профил'}</button>
      <p className="muted" style={{ textAlign: 'center' }}><Link href={`/vhod?next=${encodeURIComponent(next)}`}>Имаш профил? Вход</Link></p>
    </form>
  );
}

export function ForgotForm() {
  const { busy, msg, setMsg, run } = useSubmit();
  return (
    <form className="form box narrow" style={{ maxWidth: 520 }} onSubmit={(e) => {
      e.preventDefault();
      const email = String(new FormData(e.currentTarget).get('email')).trim();
      run(async () => {
        const { error } = await createClient().auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/auth/callback?next=/nova-parola` });
        setMsg(error ? { error: bgError(error.message) } : { ok: 'Ако има профил с този имейл, ще получиш линк за нова парола.' });
      });
    }}>
      <label>Имейл<input name="email" type="email" required autoComplete="email" /></label>
      <Status msg={msg} />
      <button className="btn b w" disabled={busy}>{busy ? 'Изпращам…' : 'Изпрати линк'}</button>
      <p className="muted" style={{ textAlign: 'center' }}><Link href="/vhod">Обратно към вход</Link></p>
    </form>
  );
}

export function NewPasswordForm() {
  const { busy, msg, setMsg, run } = useSubmit();
  return (
    <form className="form box narrow" style={{ maxWidth: 520 }} onSubmit={(e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const password = String(f.get('password'));
      if (password.length < 8) return setMsg({ error: 'Паролата трябва да е поне 8 знака.' });
      if (password !== String(f.get('password2'))) return setMsg({ error: 'Паролите не съвпадат.' });
      run(async () => {
        const { error } = await createClient().auth.updateUser({ password });
        if (error) return setMsg({ error: bgError(error.message) });
        setMsg({ ok: 'Паролата е сменена.' });
        window.location.assign('/profil');
      });
    }}>
      <label>Нова парола (поне 8 знака)<input name="password" type="password" required minLength={8} autoComplete="new-password" /></label>
      <label>Повтори паролата<input name="password2" type="password" required minLength={8} autoComplete="new-password" /></label>
      <Status msg={msg} />
      <button className="btn b w" disabled={busy}>{busy ? 'Запазвам…' : 'Запази паролата'}</button>
    </form>
  );
}
