import type { PriceItem } from '@/lib/data';

export function PriceList({ items }: { items: PriceItem[] }) {
  return (
    <div className="price">
      {items.map((r) => (
        <div className="row" key={r.id}>
          <div><b>{r.title}</b>{r.details && <small>{r.details}</small>}</div>
          <span className="p">{r.price_label}</span>
        </div>
      ))}
    </div>
  );
}
