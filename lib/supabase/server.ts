import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { cache } from 'react';

export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server Component: сесията се опреснява в middleware
        }
      },
    },
  });
}

/** Текущият потребител и профилът му (веднъж на заявка). */
export const getSession = cache(async () => {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return { sb, user: null, profile: null, isAdmin: false };
  const { data: profile } = await sb.from('profiles').select('full_name, phone, address, is_admin').eq('id', user.id).maybeSingle();
  return { sb, user, profile, isAdmin: !!profile?.is_admin };
});

/** Клиент без сесия (публични данни и защитени със секрет функции). */
export function createAnonClient() {
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: { getAll: () => [], setAll: () => {} },
  });
}
