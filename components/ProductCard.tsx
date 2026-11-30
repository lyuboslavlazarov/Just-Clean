import Link from 'next/link';
import { AddToCart } from './Cart';
import { euro } from '@/lib/format';
import { productName, type Product } from '@/lib/data';

export function ProductCard({ p }: { p: Product }) {
  const name = productName(p);
  return (
    <article className="pr">
      <Link href={`/magazin/${p.id}`} className="im" tabIndex={-1} aria-hidden="true">
        {p.image_url ? <img src={p.image_url} alt="" loading="lazy" /> : 'СНИМКА'}
      </Link>
      <small>{p.brand || 'Tierra Verde'}</small>
      <h3><Link href={`/magazin/${p.id}`}>{name}</Link></h3>
      <div className="f"><b>{euro(p.price)}</b><AddToCart id={p.id} name={name} /></div>
    </article>
  );
}
