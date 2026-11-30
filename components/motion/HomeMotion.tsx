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

const FLOATS: [number, 'l' | 'r', number, number, number, number][] = [
  [2, 'l', 4, 9, -14, 0.6], [5, 'r', 6, 11, 12, 1.1], [12, 'l', 1, 8, 20, 0.8], [17, 'r', 2, 10, -10, 1.3],
  [24, 'l', 6, 10, 8, 1.0], [30, 'r', 5, 8, -22, 0.7], [37, 'l', 2, 9, 16, 1.2], [43, 'r', 3, 11, 6, 0.9],
  [50, 'l', 5, 8, -18, 1.4], [56, 'r', 1, 9, 24, 0.8], [62, 'l', 3, 11, -6, 1.1], [68, 'r', 6, 8, 14, 1.0],
  [74, 'l', 1, 9, 22, 0.7], [80, 'r', 4, 10, -12, 1.2], [86, 'l', 5, 8, 10, 0.9], [92, 'r', 2, 9, -20, 1.1],
];

export function HomeMotion({ c, products, services, prices, showcase, decor = [] }: { c: C; products: P[]; services: React.ReactNode; prices: React.ReactNode; showcase?: React.ReactNode; decor?: { src: string; name: string }[] }) {
  const root = useRef<HTMLDivElement>(null);
  // Продукти със снимка + снимки на продукти, които още не са в продажба (само за украса, без връзка)
  const withPhoto = [
    ...products.filter((p) => p.image_url),
    ...decor.map((d, i) => ({ id: -1 - i, name: d.name, brand: 'Tierra Verde', price: 0, image_url: d.src })),
  ];
  // Група продукти на първия екран: главният по средата, останалите редуват ляво/дясно
  const group = withPhoto.slice(0, 5).map((p, i) => {
    if (i === 0) return { p, x: 0, r: -2, s: 1, z: 5 };
    const side = i % 2 ? -1 : 1, step = Math.ceil(i / 2);
    return { p, x: side * 24 * step, r: side * (8 + step * 5), s: 1 - step * 0.14, z: 5 - step };
  });
  // при два продукта стоят един до друг, симетрично около средата
  if (group.length === 2) { group[0] = { ...group[0], x: -16, r: -7 }; group[1] = { ...group[1], x: 16, r: 8, s: 1 }; }
  const values = c.values.split(',').map((v) => v.trim()).filter(Boolean);
  const statement = c.statement.split(' ');
  const word = 'JUST CLEAN';

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add({ motion: '(prefers-reduced-motion: no-preference)', wide: '(min-width: 801px)' }, (ctx) => {
      const { motion, wide } = ctx.conditions as { motion: boolean; wide: boolean };
      if (!motion) return;

      // 1) Логото се изписва буква по буква
      gsap.from('.m-word span', { yPercent: 110, rotate: 6, duration: 1.1, ease: 'expo.out', stagger: 0.045, delay: 0.1 });
      gsap.from('.m-hero .cap, .m-hero .m-title, .m-hero .lead, .m-hero .btns, .m-hero .kl', { y: 24, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, delay: 0.45 });

      // Продуктът на първия екран: появява се плавно (без падане), леко „диша“ и се върти при скролване
      const items = gsap.utils.toArray<HTMLElement>('.m-gi');
      items.forEach((el, i) => {
        const r = Number(el.dataset.r), x = Number(el.dataset.x);
        gsap.from(el, { opacity: 0, y: 50, scale: 0.8, duration: 1.2, ease: 'power3.out', delay: 0.25 + i * 0.12 });
        gsap.to(el.querySelector('.pv'), { y: -12 - i * 3, rotate: i % 2 ? -3 : 3, duration: 2.4 + i * 0.35, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: i * 0.3 });
        // при скролване групата се разтваря като ветрило
        gsap.to(el, { rotate: r * 1.8 + (i ? 0 : (wide ? 14 : 8)), xPercent: (x === 0 ? 0 : Math.sign(x)) * (wide ? 40 : 18) + (i ? 0 : 0), yPercent: 18 + i * 4, ease: 'none', scrollTrigger: { trigger: '.m-hero', start: 'top top', end: 'bottom top', scrub: 0.6 } });
      });

      // 2) При скролване логото се отдалечава
      gsap.to('.m-word', { yPercent: -35, scale: 0.92, opacity: 0.15, ease: 'none', scrollTrigger: { trigger: '.m-hero', start: 'top top', end: 'bottom top', scrub: 0.6 } });

      // Продуктите по цялата страница: всеки плува със своя скорост и се върти, докато скролваш
      gsap.utils.toArray<HTMLElement>('.m-float').forEach((el) => {
        const speed = Number(el.dataset.s) || 1, r = Number(el.dataset.r) || 0;
        gsap.fromTo(el, { y: 160 * speed, rotate: r }, {
          y: -160 * speed, rotate: r + (r > 0 ? -1 : 1) * 40 * speed, ease: 'none',
          scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.8 },
        });
        gsap.from(el, { opacity: 0, scale: 0.6, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 95%' } });
      });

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
      {withPhoto.length > 0 && (
        <div className="m-floats" aria-hidden="true">
          {FLOATS.map(([top, side, off, size, rot, speed], i) => {
            const p = withPhoto[i % withPhoto.length];
            return (
              <img key={i} src={p.image_url!} alt="" className={'m-float' + (top < 10 ? ' m-top' : '')} data-s={speed} data-r={rot} draggable={false}
                style={{ top: `${top}%`, [side === 'l' ? 'left' : 'right']: `${off}vw`, width: `${Math.round(size * 1.45)}vw`, transform: `rotate(${rot}deg)` }} />
            );
          })}
        </div>
      )}
      <section className="m-hero" aria-labelledby="hero-h">
        <p className="cap">{c.hero_kicker}</p>
        <div className="m-word" aria-hidden="true">{[...word].map((ch, i) => <span key={i}>{ch === ' ' ? ' ' : ch}</span>)}</div>
        {group.length > 0 && (
          <div className="m-group">
            {group.map(({ p, x, r, s: sc, z }) => (
              p.id > 0 ? (
                <Link key={p.id} href={`/magazin/${p.id}`} className="m-gi" aria-label={p.name} data-x={x} data-r={r}
                  style={{ left: `calc(50% + ${x}%)`, zIndex: z, rotate: `${r}deg`, scale: String(sc) }}>
                  <ProductVisual src={p.image_url} name={p.name} />
                </Link>
              ) : (
                <span key={p.id} className="m-gi" data-x={x} data-r={r} style={{ left: `calc(50% + ${x}%)`, zIndex: z, rotate: `${r}deg`, scale: String(sc) }}>
                  <ProductVisual src={p.image_url} name={p.name} />
                </span>
              )
            ))}
          </div>
        )}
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

      {showcase}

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
          {withPhoto.length > 0 && Array.from({ length: 8 }, (_, i) => withPhoto[i % withPhoto.length]).map((p, i) => <ProductVisual key={i} src={p.image_url} name={p.name} />)}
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
