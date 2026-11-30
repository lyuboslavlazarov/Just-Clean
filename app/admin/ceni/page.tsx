import { deletePriceItem, savePriceItem } from '@/app/admin/actions';
import { ActionForm, Submit } from '@/components/Forms';
import { getPriceItems, type PriceItem } from '@/lib/data';

export const metadata = { title: 'Ценова листа' };

function Row({ r }: { r?: PriceItem }) {
  return (
    <ActionForm action={savePriceItem} className="edit-row">
      {r && <input type="hidden" name="id" value={r.id} />}
      <div className="grid2">
        <label>Име<input name="title" defaultValue={r?.title} required /></label>
        <label>Подробности<input name="details" defaultValue={r?.details ?? ''} /></label>
        <label>Цена (напр. €45)<input name="price_label" defaultValue={r?.price_label} required /></label>
        <label>Ред<input name="sort" type="number" defaultValue={r?.sort ?? 0} /></label>
      </div>
      <label className="check"><input type="checkbox" name="needs_review" defaultChecked={r?.needs_review ?? false} /> Примерна цена — за проверка</label>
      <Submit className="btn s">{r ? 'Запази' : 'Добави ред'}</Submit>
    </ActionForm>
  );
}

export default async function Ceni() {
  const items = await getPriceItems();
  return (
    <>
      <h1>Ценова листа</h1>
      {items.some((i) => i.needs_review) && <p className="err" style={{ marginBottom: 20 }}>Някои цени са примерни. Провери ги и махни отметката „за проверка“.</p>}
      <div className="rows">
        {items.map((r) => (
          <div key={r.id} style={{ display: 'grid', gap: 8 }}>
            {r.needs_review && <span className="tag b" style={{ justifySelf: 'start' }}>за проверка</span>}
            <Row r={r} />
            <form action={deletePriceItem}><input type="hidden" name="id" value={r.id} /><Submit className="link">Изтрий „{r.title}“</Submit></form>
          </div>
        ))}
      </div>
      <h2>Нов ред</h2>
      <Row />
    </>
  );
}
