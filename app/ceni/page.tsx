import Link from 'next/link';
import { PriceList } from '@/components/PriceList';
import { getContent } from '@/lib/content';
import { getPriceItems } from '@/lib/data';

export const metadata = { title: 'Цени' };

export default async function Ceni() {
  const [c, items] = await Promise.all([getContent(), getPriceItems()]);
  return (
    <div className="page">
      <div className="page-head"><p className="cap">{c.prices_kicker}</p><h1 className="h2">{c.prices_title}</h1><p>{c.prices_sub}</p></div>
      <PriceList items={items} />
      <div className="btns" style={{ marginTop: 56 }}><Link href="/konsultacii" className="btn b">{c.hero_btn_primary}</Link></div>
    </div>
  );
}
