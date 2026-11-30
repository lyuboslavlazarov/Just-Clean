import { saveService, setHighlighted } from '@/app/admin/actions';
import { ActionForm, Submit } from '@/components/Forms';
import { getServices } from '@/lib/data';

export const metadata = { title: 'Услуги' };

export default async function Uslugi() {
  const services = await getServices();
  return (
    <>
      <h1>Услуги</h1>
      <div className="rows">
        {services.map((s) => (
          <div key={s.id} className="edit-row">
            <ActionForm action={saveService} className="form">
              <input type="hidden" name="id" value={s.id} />
              <div className="grid2">
                <label>Заглавие<input name="title" defaultValue={s.title} required /></label>
                <label>Текст за цена<input name="price_label" defaultValue={s.price_label ?? ''} /></label>
                <label>Текст на бутона<input name="cta_label" defaultValue={s.cta_label ?? ''} /></label>
                <label>Ред<input name="sort" type="number" defaultValue={s.sort} /></label>
              </div>
              <label>Описание<textarea name="description" defaultValue={s.description ?? ''} rows={2} /></label>
              <p className="hint">Страница: /{s.slug}. По-дългото описание на страницата е в „Съдържание“.</p>
              <Submit className="btn s">Запази</Submit>
            </ActionForm>
            {s.highlighted ? <span className="tag b" style={{ justifySelf: 'start' }}>Акцентирана (черна карта)</span> : (
              <form action={setHighlighted}><input type="hidden" name="id" value={s.id} /><Submit className="btn s">Направи акцентирана</Submit></form>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
