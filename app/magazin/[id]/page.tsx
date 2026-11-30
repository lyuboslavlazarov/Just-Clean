import { notFound } from 'next/navigation';
import { ProductMotion } from '@/components/motion/ProductMotion';
import { getContent } from '@/lib/content';
import { getProducts, productName, type Product } from '@/lib/data';
import { createAnonClient } from '@/lib/supabase/server';

async function load(id: string) {
  if (!/^\d+$/.test(id)) return null;
  const { data } = await createAnonClient().from('products').select('*').eq('id', id).eq('active', true).maybeSingle();
  return data ? ({ ...data, price: Number(data.price) } as Product) : null;
}
const view = (p: Product) => ({ id: p.id, name: p.name, fullName: productName(p), brand: p.brand, size: p.size, category: p.category, description: p.description, price: p.price, image_url: p.image_url });

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const p = await load((await params).id);
  return { title: p ? productName(p) : 'Продукт', description: p?.description?.slice(0, 160) || undefined };
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const [p, c, all] = await Promise.all([load((await params).id), getContent(), getProducts()]);
  if (!p) notFound();
  const related = all.filter((x) => x.id !== p.id).sort((a, b) => Number(b.category === p.category) - Number(a.category === p.category)).slice(0, 6);
  return <ProductMotion p={view(p)} related={related.map(view)} cod={{ bold: c.cod_bold, text: c.cod_text }} />;
}
