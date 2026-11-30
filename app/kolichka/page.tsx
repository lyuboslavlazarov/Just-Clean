import { CartView } from '@/components/CartView';

export const metadata = { title: 'Количка' };

export default function Kolichka() {
  return (
    <div className="page">
      <div className="page-head"><p className="cap">Онлайн магазин</p><h1 className="h2">Количка</h1></div>
      <CartView />
    </div>
  );
}
