import { saveFulfillment } from '@/app/admin/actions';
import { ActionForm, Submit } from '@/components/Forms';
import { getSession } from '@/lib/supabase/server';

export const metadata = { title: 'Доставка' };

export default async function Dostavka() {
  const { sb } = await getSession();
  const { data: s } = await sb.from('settings').select('*').eq('id', 1).single();
  return (
    <>
      <h1>Доставка</h1>
      <p className="ok" style={{ marginBottom: 24 }}>Клиентът вижда само активната опция.</p>
      <ActionForm action={saveFulfillment} className="form box">
        <fieldset>
          <legend>Активен начин на получаване</legend>
          <label className="check"><input type="radio" name="fulfillment" value="delivery" defaultChecked={s?.fulfillment === 'delivery'} /> Доставка до адрес</label>
          <label className="check"><input type="radio" name="fulfillment" value="pickup" defaultChecked={s?.fulfillment === 'pickup'} /> Вземане от място</label>
        </fieldset>
        <div className="grid2">
          <label>Адрес за вземане<input name="pickup_address" defaultValue={s?.pickup_address ?? ''} /></label>
          <label>Работно време за вземане<input name="pickup_hours" defaultValue={s?.pickup_hours ?? ''} placeholder="напр. Пн–Пт 10:00–18:00" /></label>
        </div>
        <p className="hint">Адресът и работното време се показват само когато е избрано „Вземане от място“.</p>
        <Submit>Запази</Submit>
      </ActionForm>
    </>
  );
}
