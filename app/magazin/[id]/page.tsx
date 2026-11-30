import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AddToCart } from '@/components/Cart';
import { getContent } from '@/lib/content';
import { productName, type Product } from '@/lib/data';
import { euro } from '@/lib/format';
import { createAnonClient } from '@/lib/supabase/server';

async function load(id: string) {
  if (!/^\d+$/.test(id)) return null;
  const { data } = await createAnonClient().from('products').select('*').eq('id', id).eq('active', true).maybeSingle();
  return data ? ({ ...data, price: Number(data.price) } as Product) : null;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const p = await load((await params).id);
  return { title: p ? productName(p) : 'Продукт' };
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const [p, c] = await Promise.all([load((await params).id), getContent()]);
  if (!p) notFound();
  const name = productName(p);
  return (
    <div className="page">
      <p style={{ marginBottom: 32 }}><Link href="/magazin">← Магазин</Link></p>
      <div className="product">
        <div className="im">{p.image_url ? <img src={p.image_url} alt={name} /> : 'СНИМКА'}</div>
        <div style={{ textAlign: 'left' }}>
          <p className="cap" style={{ marginBottom: 16 }}>{p.brand || 'Tierra Verde'}{p.category ? ` · ${p.category}` : ''}</p>
          <h1 className="h2">{p.name}</h1>
          {p.size && <p style={{ marginTop: 12, fontSize: 18 }}>{p.size}</p>}
          <p style={{ fontSize: 36, fontWeight: 600, letterSpacing: '-.03em', margin: '28px 0' }}>{euro(p.price)}</p>
          {p.description && <p className="pre" style={{ fontSize: 17, lineHeight: 1.7, marginBottom: 28 }}>{p.description}</p>}
          <div className="btns" style={{ justifyContent: 'flex-start' }}>
            <AddToCart id={p.id} name={name} label="Добави в количката" className="btn b" />
            <Link href="/kolichka" className="btn">Към количката</Link>
          </div>
          <p className="muted" style={{ marginTop: 28 }}><b>{c.cod_bold}</b> {c.cod_text}</p>
        </div>
      </div>
    </div>
  );
}
