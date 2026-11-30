import Link from 'next/link';
import { ProductCard } from '@/components/ProductCard';
import { getContent } from '@/lib/content';
import { getProducts } from '@/lib/data';

export const metadata = { title: 'Магазин' };

export default async function Magazin({ searchParams }: { searchParams: Promise<{ k?: string }> }) {
  const [{ k }, c, all] = await Promise.all([searchParams, getContent(), getProducts()]);
  const cats = [...new Set(all.map((p) => p.category).filter(Boolean))] as string[];
  const list = k ? all.filter((p) => p.category === k) : all;
  return (
    <div className="page">
      <div className="page-head"><p className="cap">{c.shop_kicker}</p><h1 className="h2">{c.shop_title}</h1><p>{c.shop_sub}</p></div>
      {cats.length > 1 && (
        <nav className="chips" aria-label="Категории" style={{ marginBottom: 40 }}>
          <Link href="/magazin" className={'chip' + (!k ? ' on' : '')} aria-current={!k ? 'page' : undefined} style={{ padding: '12px 18px' }}>Всички</Link>
          {cats.map((cat) => (
            <Link key={cat} href={`/magazin?k=${encodeURIComponent(cat)}`} className={'chip' + (k === cat ? ' on' : '')} aria-current={k === cat ? 'page' : undefined} style={{ padding: '12px 18px', textDecoration: 'none' }}>{cat}</Link>
          ))}
        </nav>
      )}
      {list.length ? <div className="prods">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div> : <div className="empty">Няма продукти в тази категория.</div>}
      <div style={{ textAlign: 'center' }}><div className="cod"><span><b>{c.cod_bold}</b> {c.cod_text}</span><Link href="/kolichka" className="btn b s">Към количката →</Link></div></div>
    </div>
  );
}
