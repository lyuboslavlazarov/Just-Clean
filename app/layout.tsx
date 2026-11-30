import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { Manrope, Unbounded } from 'next/font/google';
import { CartProvider } from '@/components/Cart';
import { Nav } from '@/components/Nav';
import { SiteMotion } from '@/components/motion/SiteMotion';
import { getProducts } from '@/lib/data';
import { getContent } from '@/lib/content';
import { todaySofia } from '@/lib/format';
import { getSession } from '@/lib/supabase/server';
import './globals.css';

const manrope = Manrope({ subsets: ['latin', 'cyrillic'], weight: ['400', '600', '700'], variable: '--font-manrope', display: 'swap' });
const unbounded = Unbounded({ subsets: ['latin', 'cyrillic'], weight: ['600'], variable: '--font-unbounded', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'Just Clean — Осмели се да почистиш', template: '%s · Just Clean' },
  description: 'Еко почистване: обучения, уъркшопи, онлайн събития и консултации, подбрани еко продукти и годишен план за почистване.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#ffffff' };

async function TodayBar() {
  const { sb, user } = await getSession();
  if (!user) return null;
  const { data } = await sb.rpc('my_today', { p_day: todaySofia() });
  const t = data as { count: number; minutes: number; done: number } | null;
  if (!t || !t.count) return null;
  const left = t.count - t.done;
  return (
    <div className="today" role="status">
      <div className="wrap">
        <span><b>Днес:</b> {left > 0 ? `${left} ${left === 1 ? 'задача' : 'задачи'} · ${t.minutes} мин` : 'всички задачи са готови'}</span>
        <Link href="/plan" className="btn s">Към плана →</Link>
      </div>
    </div>
  );
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [{ user, isAdmin }, c, products] = await Promise.all([getSession(), getContent(), getProducts()]);
  const photos = products.map((p) => p.image_url).filter((u): u is string => !!u);
  return (
    <html lang="bg" className={`${manrope.variable} ${unbounded.variable}`}>
      <body>
        <a href="#main" className="skip">Към съдържанието</a>
        <CartProvider userId={user?.id ?? null}>
          <header>
            <TodayBar />
            <Nav loggedIn={!!user} isAdmin={isAdmin} />
          </header>
          <main id="main"><SiteMotion photos={photos} />{children}</main>
          <footer className="foot">
            <div className="in">
              <b>JUST CLEAN</b>
              <span>{c.family_text} {c.family_name}</span>
              <span>{c.footer_links}</span>
            </div>
          </footer>
        </CartProvider>
      </body>
    </html>
  );
}
