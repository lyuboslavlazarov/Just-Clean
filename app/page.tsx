import { HomeMotion } from '@/components/motion/HomeMotion';
import { PriceList } from '@/components/PriceList';
import { ServiceCards } from '@/components/ServiceCards';
import { getContent } from '@/lib/content';
import { getPriceItems, getProducts, getServices, productName } from '@/lib/data';

export default async function Home() {
  const [c, services, prices, products] = await Promise.all([getContent(), getServices(), getPriceItems(), getProducts()]);
  // Първо продуктите със снимка и „на началната“, после останалите
  const sorted = [...products].sort((a, b) => Number(!!b.image_url) - Number(!!a.image_url) || Number(b.featured) - Number(a.featured) || a.sort - b.sort);
  return (
    <HomeMotion
      c={c}
      products={sorted.map((p) => ({ id: p.id, name: productName(p), brand: p.brand, price: p.price, image_url: p.image_url }))}
      services={<ServiceCards services={services} />}
      prices={<PriceList items={prices} />}
    />
  );
}
