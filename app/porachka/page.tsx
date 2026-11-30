import { OrderForm } from '@/components/OrderForm';
import { getSession } from '@/lib/supabase/server';

export const metadata = { title: 'Поръчка' };

export default async function Porachka() {
  const { sb, profile } = await getSession();
  const { data: ful } = await sb.rpc('get_fulfillment');
  return (
    <div className="page">
      <div className="page-head"><p className="cap">Онлайн магазин</p><h1 className="h2">Поръчка</h1></div>
      <OrderForm ful={ful ?? { fulfillment: 'delivery' }} profile={profile} />
    </div>
  );
}
