import { saveProduct } from '@/app/admin/actions';
import { ActionForm, Submit } from '@/components/Forms';
import type { Product } from '@/lib/data';
import { euro } from '@/lib/format';
import { getSession } from '@/lib/supabase/server';

export const metadata = { title: 'Продукти' };

function ProductForm({ p }: { p?: Product }) {
  return (
    <ActionForm action={saveProduct} className="edit-row">
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="grid2">
        <label>Име<input name="name" defaultValue={p?.name} required /></label>
        <label>Марка<input name="brand" defaultValue={p?.brand ?? 'Tierra Verde'} /></label>
        <label>Разфасовка<input name="size" defaultValue={p?.size ?? ''} /></label>
        <label>Категория<input name="category" defaultValue={p?.category ?? ''} /></label>
        <label>Цена в €<input name="price" inputMode="decimal" defaultValue={p ? Number(p.price).toFixed(2) : ''} required /></label>
        <label>Ред<input name="sort" type="number" defaultValue={p?.sort ?? 0} /></label>
      </div>
      <label>Описание<textarea name="description" defaultValue={p?.description ?? ''} rows={3} /></label>
      <div className="inline">
        {p?.image_url && <img src={p.image_url} alt="" style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 14, border: '1.5px solid #000', flex: '0 0 80px' }} />}
        <label>Снимка (JPG, PNG или WEBP, до 4 MB)<input type="file" name="file" accept="image/jpeg,image/png,image/webp" /></label>
      </div>
      {p?.image_url && <label className="check"><input type="checkbox" name="remove_image" /> Махни снимката</label>}
      <label className="check"><input type="checkbox" name="active" defaultChecked={p?.active ?? true} /> Активен (вижда се в магазина)</label>
      <label className="check"><input type="checkbox" name="featured" defaultChecked={p?.featured ?? false} /> На началната страница</label>
      <Submit className="btn s">{p ? 'Запази' : 'Добави продукт'}</Submit>
    </ActionForm>
  );
}

export default async function Produkti() {
  const { sb } = await getSession();
  const { data } = await sb.from('products').select('*').order('sort');
  const products = (data ?? []) as Product[];
  return (
    <>
      <h1>Продукти</h1>
      <p className="hint" style={{ marginBottom: 20 }}>Цените са от tierraverde.bg — провери ги. На началната страница се показват до 4 продукта с отметка „На началната страница“.</p>
      <div className="rows">
        {products.map((p) => (
          <details key={p.id} className="edit-row">
            <summary style={{ cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <b>{p.name}</b> {p.size} · {euro(p.price)} {!p.active && <span className="tag">скрит</span>} {p.featured && <span className="tag b">на началната</span>} {!p.image_url && <span className="tag">без снимка</span>}
            </summary>
            <ProductForm p={p} />
          </details>
        ))}
      </div>
      <h2>Нов продукт</h2>
      <ProductForm />
    </>
  );
}
