'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CartCount } from './Cart';

const LINKS = [['/za-men', 'За мен'], ['/#uslugi', 'Услуги'], ['/ceni', 'Цени'], ['/magazin', 'Магазин'], ['/plan', 'Годишен план']] as const;

export function Nav({ loggedIn, isAdmin }: { loggedIn: boolean; isAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  return (
    <nav className={'nav' + (open ? ' open' : '')} aria-label="Основна навигация">
      <Link href="/" className="logo">JUST CLEAN</Link>
      <ul className="nav-links" id="menu">
        {LINKS.map(([href, label]) => (
          <li key={href}><Link href={href} aria-current={path === href ? 'page' : undefined}>{label}</Link></li>
        ))}
        {isAdmin && <li><Link href="/admin" aria-current={path.startsWith('/admin') ? 'page' : undefined}>Админ</Link></li>}
      </ul>
      <div className="nav-right">
        <Link href={loggedIn ? '/profil' : '/vhod'} className="hide-m">{loggedIn ? 'Профил' : 'Вход'}</Link>
        <Link href="/kolichka"><CartCount /></Link>
        <button type="button" className="btn s menu-btn" aria-expanded={open} aria-controls="menu" onClick={() => setOpen((o) => !o)}>
          {open ? 'Затвори' : 'Меню'}
        </button>
      </div>
      {open && (
        <ul className="nav-links" style={{ order: 4, borderTop: 0, paddingTop: 0 }}>
          <li><Link href={loggedIn ? '/profil' : '/vhod'}>{loggedIn ? 'Профил' : 'Вход'}</Link></li>
        </ul>
      )}
    </nav>
  );
}
