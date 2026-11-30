import Link from 'next/link';
import { PriceList } from '@/components/PriceList';
import { ProductCard } from '@/components/ProductCard';
import { ServiceCards } from '@/components/ServiceCards';
import { getContent } from '@/lib/content';
import { getPriceItems, getProducts, getServices } from '@/lib/data';

export default async function Home() {
  const [c, services, prices, products] = await Promise.all([getContent(), getServices(), getPriceItems(), getProducts()]);
  const featured = (products.some((p) => p.featured) ? products.filter((p) => p.featured) : products).slice(0, 4);
  const values = c.values.split(',').map((v) => v.trim()).filter(Boolean);
  return (
    <>
      <section className="hero">
        <p className="cap">{c.hero_kicker}</p>
        <h1 className="pre">{c.hero_title}</h1>
        <p className="lead">{c.hero_lead}</p>
        <div className="btns">
          <Link href="/konsultacii" className="btn b">{c.hero_btn_primary}</Link>
          <Link href="/magazin" className="btn">{c.hero_btn_secondary}</Link>
        </div>
        <p className="kl">{c.family_text} <b>{c.family_name}</b></p>
      </section>

      <section className="sec" aria-labelledby="za-men">
        <div className="about">
          <div className="ph">{c.about_photo ? <img src={c.about_photo} alt="Любослав" /> : <span>ТВОЯТА СНИМКА</span>}</div>
          <div>
            <p className="cap">{c.about_kicker}</p>
            <h2 id="za-men">{c.about_title}</h2>
            <p>{c.about_p1}</p>
            <p>{c.about_p2}</p>
            <div className="stats">
              {([[c.stat1_value, c.stat1_label], [c.stat2_value, c.stat2_label], [c.stat3_value, c.stat3_label]] as const)
                .filter(([v]) => v).map(([v, l]) => <div key={l}><b>{v}</b><span>{l}</span></div>)}
            </div>
          </div>
        </div>
      </section>

      <section className="sec" id="uslugi" aria-labelledby="uslugi-h">
        <div className="sec-inner">
          <p className="cap">{c.services_kicker}</p>
          <h2 id="uslugi-h">{c.services_title}</h2>
          <p className="sub">{c.services_sub}</p>
          <ServiceCards services={services} />
        </div>
      </section>

      <section className="sec" aria-labelledby="ceni-h">
        <p className="cap">{c.prices_kicker}</p>
        <h2 id="ceni-h">{c.prices_title}</h2>
        <p className="sub">{c.prices_sub}</p>
        <PriceList items={prices} />
      </section>

      <section className="sec" aria-labelledby="mvv-h">
        <div className="sec-inner">
          <p className="cap">{c.mvv_kicker}</p>
          <h2 id="mvv-h">{c.mvv_title}</h2>
          <p className="sub">{c.mvv_sub}</p>
          <div className="mvv">
            <div><h3>Мисия</h3><p>{c.mission}</p></div>
            <div><h3>Визия</h3><p>{c.vision}</p></div>
            <div><h3>Ценности</h3><div className="chips">{values.map((v) => <span key={v}>{v}</span>)}</div></div>
          </div>
        </div>
      </section>

      <section className="sec" aria-labelledby="shop-h">
        <div className="sec-inner">
          <p className="cap">{c.shop_kicker}</p>
          <h2 id="shop-h">{c.shop_title}</h2>
          <p className="sub">{c.shop_sub}</p>
          <div className="prods">{featured.map((p) => <ProductCard key={p.id} p={p} />)}</div>
          <div className="cod"><span><b>{c.cod_bold}</b> {c.cod_text}</span><Link href="/magazin" className="btn b s">Целият магазин →</Link></div>
        </div>
      </section>

      <section className="cta" aria-labelledby="cta-h">
        <h2 id="cta-h">{c.cta_title}</h2>
        <p className="lead">{c.cta_lead}</p>
        <Link href="/konsultacii" className="btn b">{c.cta_btn}</Link>
      </section>
    </>
  );
}
