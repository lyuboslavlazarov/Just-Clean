'use client';
import Link from 'next/link';
import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { AddToCart } from '@/components/Cart';
import { euro } from '@/lib/format';
import { ProductVisual } from './ProductVisual';

gsap.registerPlugin(ScrollTrigger, useGSAP);

type P = { id: number; name: string; brand: string | null; price: number; image_url: string | null };
type C = Record<string, string>;

export function HomeMotion({ c, products, services, prices }: { c: C; products: P[]; services: React.ReactNode; prices: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const hero = products[0];
  const values = c.values.split(',').map((v) => v.trim()).filter(Boolean);
  const statement = c.statement.split(' ');
  const word = 'JUST CLEAN';

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add({ motion: '(prefers-reduced-motion: no-preference)', wide: '(min-width: 801px)' }, (ctx) => {
      const { motion, wide } = ctx.conditions as { motion: boolean; wide: boolean };
      if (!motion) return;

      // 1) Логото се изписва буква по буква, продуктът „пада“ върху него
      gsap.from('.m-word span', { yPercent: 110, rotate: 6, duration: 1.1, ease: 'expo.out', stagger: 0.045, delay: 0.1 });
      gsap.from('.m-hero .cap, .m-hero .m-title, .m-hero .lead, .m-hero .btns, .m-hero .kl', { y: 24, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, delay: 0.55 });
      gsap.from('.m-stage', { yPercent: -140, rotate: -28, duration: 1.4, ease: 'bounce.out', delay: 0.35 });

      // 2) При скролване продуктът се върти, а логото се отдалечава
      gsap.timeline({ scrollTrigger: { trigger: '.m-hero', start: 'top top', end: 'bottom top', scrub: 0.6 } })
        .to('.m-stage', { rotate: wide ? 32 : 18, xPercent: wide ? 60 : 10, yPercent: 55, scale: 0.86, ease: 'none' }, 0)
        .to('.m-word', { yPercent: -35, scale: 0.92, opacity: 0.15, ease: 'none' }, 0);

      // 3) Изречението се „осветява“ дума по дума
      gsap.fromTo('.m-statement span', { opacity: 0.12 }, {
        opacity: 1, stagger: 0.08, ease: 'none',
        scrollTrigger: { trigger: '.m-statement', start: 'top 80%', end: 'bottom 45%', scrub: true },
      });

      // 4) Общи появявания отдолу
      gsap.utils.toArray<HTMLElement>('.m-rise').forEach((el) =>
        gsap.from(el, { y: 60, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } }));

      // 5) Снимката „За мен“ — паралакс; числата броят нагоре
      gsap.fromTo('.m-about .ph', { yPercent: 8 }, { yPercent: -8, ease: 'none', scrollTrigger: { trigger: '.m-about', start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.utils.toArray<HTMLElement>('.m-count').forEach((el) => {
        const raw = el.dataset.v || '';
        const n = parseInt(raw, 10);
        if (isNaN(n)) return;
        const suffix = raw.replace(String(n), '');
        const o = { v: 0 };
        gsap.to(o, { v: n, duration: 1.6, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 90%' }, onUpdate: () => { el.textContent = Math.round(o.v) + suffix; } });
      });

      // 6) Лентата с ценностите се движи с скрола (в двете посоки)
      gsap.to('.m-marquee .m-track', { xPercent: -50, ease: 'none', scrollTrigger: { trigger: '.m-marquee', start: 'top bottom', end: 'bottom top', scrub: 0.5 } });

      // 7) Услугите идват една след друга и леко се изправят
      gsap.from('.m-services .card', { y: 120, rotate: (i) => (i % 2 ? 4 : -4), opacity: 0, duration: 1.1, ease: 'power3.out', stagger: 0.12, scrollTrigger: { trigger: '.m-services .svc', start: 'top 85%' } });

      // 8) Ценностите — наклонени ленти, които влизат отляво и отдясно
      gsap.utils.toArray<HTMLElement>('.m-pill').forEach((el, i) =>
        gsap.fromTo(el, { xPercent: i % 2 ? 60 : -60, rotate: i % 2 ? 9 : -9 }, {
          xPercent: 0, rotate: i % 2 ? -3 : 3, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 45%', scrub: true },
        }));

      // 9) Цените — линиите се „изтеглят“, редовете изплуват
      gsap.from('.m-prices .row', { y: 30, opacity: 0, stagger: 0.08, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.m-prices .price', start: 'top 85%' } });

      // 10) Магазинът — хоризонтален скрол (на десктоп), продуктите леко се въртят
      if (wide) {
        const track = document.querySelector<HTMLElement>('.m-shop .m-htrack');
        if (track) {
          const dist = () => Math.max(0, track.scrollWidth - window.innerWidth + 80);
          gsap.to(track, {
            x: () => -dist(), ease: 'none',
            scrollTrigger: { trigger: '.m-shop', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 0.6, invalidateOnRefresh: true },
          });
          gsap.utils.toArray<HTMLElement>('.m-shop .pv').forEach((el, i) =>
            gsap.fromTo(el, { rotate: i % 2 ? -10 : 10 }, { rotate: i % 2 ? 8 : -8, ease: 'none', scrollTrigger: { trigger: '.m-shop', start: 'top top', end: () => '+=' + dist(), scrub: true } }));
        }
      } else {
        gsap.utils.toArray<HTMLElement>('.m-shop .pr').forEach((el) =>
          gsap.from(el, { y: 50, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%' } }));
      }

      // 11) „Дъжд“ от продукти — разпиляват се от центъра
      gsap.utils.toArray<HTMLElement>('.m-burst .pv').forEach((el, i, all) => {
        const a = (i / all.length) * Math.PI * 2;
        gsap.fromTo(el, { x: 0, y: 0, rotate: 0, scale: 0.3, opacity: 0 }, {
          x: Math.cos(a) * (wide ? 520 : 150), y: Math.sin(a) * (wide ? 260 : 220), rotate: (i % 2 ? 1 : -1) * (40 + i * 13), scale: 1, opacity: 1, ease: 'power2.out',
          scrollTrigger: { trigger: '.m-burst', start: 'top 75%', end: 'center 40%', scrub: 0.8 },
        });
      });

      // 12) Финалът — огромният надпис се приближава
      gsap.fromTo('.m-cta h2', { scale: 0.7, opacity: 0.2 }, { scale: 1, opacity: 1, ease: 'none', scrollTrigger: { trigger: '.m-cta', start: 'top bottom', end: 'center center', scrub: true } });
    });
  }, { scope: root });

  return (
    <div ref={root} className="motion">
      <section className="m-hero" aria-labelledby="hero-h">
        <p className="cap">{c.hero_kicker}</p>
        <div className="m-word" aria-hidden="true">{[...word].map((ch, i) => <span key={i}>{ch === ' ' ? ' ' : ch}</span>)}</div>
        {hero && <Link href={`/magazin/${hero.id}`} className="m-stage" aria-label={hero.name}><ProductVisual src={hero.image_url} name={hero.name} /></Link>}
        <h1 id="hero-h" className="h2 m-title pre">{c.hero_title}</h1>
        <p className="lead">{c.hero_lead}</p>
        <div className="btns">
          <Link href="/konsultacii" className="btn b">{c.hero_btn_primary}</Link>
          <Link href="/magazin" className="btn">{c.hero_btn_secondary}</Link>
        </div>
        <p className="kl">{c.family_text} <b>{c.family_name}</b></p>
      </section>

      <section className="m-statement" aria-label={c.statement}>
        <p aria-hidden="true">{statement.map((w, i) => <span key={i}>{w} </span>)}</p>
      </section>

      <section className="sec m-about" aria-labelledby="za-men">
        <div className="about">
          <div className="ph">{c.about_photo ? <img src={c.about_photo} alt="Любослав" /> : <span>ТВОЯТА СНИМКА</span>}</div>
          <div className="m-rise">
            <p className="cap">{c.about_kicker}</p>
            <h2 id="za-men">{c.about_title}</h2>
            <p>{c.about_p1}</p>
            <p>{c.about_p2}</p>
            <div className="stats">
              {[[c.stat1_value, c.stat1_label], [c.stat2_value, c.stat2_label], [c.stat3_value, c.stat3_label]].filter(([v]) => v).map(([v, l]) => (
                <div key={l}><b className="m-count" data-v={v}>{v}</b><span>{l}</span></div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="m-marquee" aria-hidden="true">
        <div className="m-track">{Array.from({ length: 4 }, (_, k) => <span key={k}>{c.hero_kicker} · {values.join(' · ')} · </span>)}</div>
      </div>

      <section className="sec m-services" id="uslugi" aria-labelledby="uslugi-h">
        <div className="sec-inner">
          <p className="cap m-rise">{c.services_kicker}</p>
          <h2 id="uslugi-h" className="m-rise">{c.services_title}</h2>
          <p className="sub m-rise">{c.services_sub}</p>
          {services}
        </div>
      </section>

      <section className="sec m-values" aria-labelledby="mvv-h">
        <p className="cap m-rise">{c.mvv_kicker}</p>
        <h2 id="mvv-h" className="m-rise">{c.mvv_title}</h2>
        <p className="sub m-rise">{c.mvv_sub}</p>
        <div className="m-pills">
          <div className="m-pill"><b>Мисия</b> {c.mission}</div>
          <div className="m-pill k"><b>Визия</b> {c.vision}</div>
          {values.map((v, i) => <div key={v} className={'m-pill' + (i === 2 ? ' k' : '')}>{v}</div>)}
        </div>
      </section>

      <section className="sec m-prices" aria-labelledby="ceni-h">
        <p className="cap m-rise">{c.prices_kicker}</p>
        <h2 id="ceni-h" className="m-rise">{c.prices_title}</h2>
        <p className="sub m-rise">{c.prices_sub}</p>
        {prices}
      </section>

      <section className="m-shop" aria-labelledby="shop-h">
        <div className="m-shop-head">
          <p className="cap">{c.shop_kicker}</p>
          <h2 id="shop-h">{c.shop_title}</h2>
          <p>{c.shop_sub}</p>
        </div>
        <div className="m-htrack">
          {products.map((p) => (
            <article className="pr m-card" key={p.id}>
              <Link href={`/magazin/${p.id}`} className="m-vis" tabIndex={-1} aria-hidden="true"><ProductVisual src={p.image_url} name={p.name} /></Link>
              <small>{p.brand || 'Tierra Verde'}</small>
              <h3><Link href={`/magazin/${p.id}`}>{p.name}</Link></h3>
              <div className="f"><b>{euro(p.price)}</b><AddToCart id={p.id} name={p.name} /></div>
            </article>
          ))}
          <div className="m-card m-more"><Link href="/magazin" className="btn b">Целият магазин →</Link></div>
        </div>
      </section>

      <section className="m-burst" aria-label={`${c.cod_bold} ${c.cod_text}`}>
        <div className="m-burst-items" aria-hidden="true">
          {products.slice(0, 8).map((p) => <ProductVisual key={p.id} src={p.image_url} name={p.name} />)}
        </div>
        <div className="cod"><span><b>{c.cod_bold}</b> {c.cod_text}</span><Link href="/magazin" className="btn b s">Целият магазин →</Link></div>
      </section>

      <section className="cta m-cta" aria-labelledby="cta-h">
        <h2 id="cta-h">{c.cta_title}</h2>
        <p className="lead">{c.cta_lead}</p>
        <Link href="/konsultacii" className="btn b">{c.cta_btn}</Link>
      </section>
    </div>
  );
}
