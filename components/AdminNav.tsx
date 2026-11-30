'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ITEMS = [
  ['/admin', 'Табло'], ['/admin/porachki', 'Поръчки'], ['/admin/produkti', 'Продукти'], ['/admin/dostavka', 'Доставка'],
  ['/admin/sadarzhanie', 'Съдържание'], ['/admin/uslugi', 'Услуги'], ['/admin/ceni', 'Ценова листа'], ['/admin/sabitiya', 'Събития'],
  ['/admin/konsultacii', 'Консултации'], ['/admin/plan', 'Годишен план'], ['/admin/potrebiteli', 'Потребители'],
] as const;

export function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Админ меню">
      {ITEMS.map(([href, label]) => {
        const on = href === '/admin' ? path === '/admin' : path.startsWith(href);
        return <Link key={href} href={href} aria-current={on ? 'page' : undefined}>{label}</Link>;
      })}
    </nav>
  );
}
