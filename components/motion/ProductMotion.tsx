'use client';
import Link from 'next/link';
import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { AddToCart } from '@/components/Cart';
import { euro } from '@/lib/format';
import { Assemble } from './Assemble';
import { ProductVisual } from './ProductVisual';

gsap.registerPlugin(ScrollTrigger, useGSAP);

type P = { id: number; name: string; fullName: string; brand: string | null; size: string | null; category: string | null; description: string | null; price: number; image_url: string | null };

export function ProductMotion({ p, related, cod }: { p: P; related: P[]; cod: { bold: string; text: string } }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add({ motion: '(prefers-reduced-motion: no-preference)', wide: '(min-width: 801px)' }, (ctx) => {
      const { motion, wide } = ctx.conditions as { motion: boolean; wide: boolean };
      if (!motion) return;
      gsap.from('.pd-name', { xPercent: 20, opacity: 0, duration: 1.4, ease: 'expo.out' });
      gsap.from('.pd-meta > *', { y: 30, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, delay: 0.35 });
      const slices = gsap.utils.toArray<HTMLElement>('.as-slice');
      if (slices.length) {
        // Продуктът се сглобява от ленти, докато скролваш (екранът застава за момент)
        const spread = wide ? 1 : 0.55;
        slices.forEach((el, i) => gsap.set(el, {
          xPercent: (i % 2 ? 1 : -1) * (55 + i * 12) * spread, yPercent: (i - 2.5) * 14 * spread, rotate: (i % 2 ? 1 : -1) * (18 + i * 6), opacity: 0.25 + (i % 3) * 0.15,
        }));
        gsap.from('.as', { opacity: 0, scale: 0.9, duration: 1, ease: 'power3.out' });
        gsap.timeline({ scrollTrigger: { trigger: '.pd-hero', start: 'top top', end: '+=110%', pin: true, scrub: 0.7 } })
          .to(slices, { xPercent: 0, yPercent: 0, rotate: 0, opacity: 1, duration: 0.7, stagger: 0.04, ease: 'power3.inOut' }, 0)
          .to('.pd-hint', { autoAlpha: 0, duration: 0.15 }, 0)
          .to('.pd-name', { xPercent: -30, duration: 1, ease: 'none' }, 0)
          .to('.as', { rotate: -6, scale: 1.04, duration: 0.3, ease: 'power1.inOut' }, 0.75);
      } else {
        gsap.from('.pd-vis', { y: 120, rotate: -18, scale: 0.8, opacity: 0, duration: 1.3, ease: 'expo.out' });
        gsap.timeline({ scrollTrigger: { trigger: '.pd-hero', start: 'top top', end: 'bottom top', scrub: 0.6 } })
          .to('.pd-vis', { rotate: 24, yPercent: 30, scale: 0.85, ease: 'none' }, 0)
          .to('.pd-name', { xPercent: -30, ease: 'none' }, 0);
        gsap.to('.pd-vis .pv', { y: -12, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      }
      gsap.utils.toArray<HTMLElement>('.pd-rise').forEach((el) =>
        gsap.from(el, { y: 50, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } }));
      if (wide) gsap.to('.pd-related .m-htrack', { xPercent: -25, ease: 'none', scrollTrigger: { trigger: '.pd-related', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
    });
  }, { scope: root });

  return (
    <div ref={root} className="motion">
      <p className="wrap" style={{ paddingTop: 8 }}><Link href="/magazin">← Магазин</Link></p>
      <section className="pd-hero" aria-labelledby="pd-h">
        <div className="pd-name" aria-hidden="true">{p.name}</div>
        <div className="pd-vis">{p.image_url ? <Assemble src={p.image_url} name={p.fullName} /> : <ProductVisual src={p.image_url} name={p.fullName} />}</div>
        {p.image_url && <p className="cap pd-hint" aria-hidden="true">Скролни надолу ↓</p>}
        <div className="pd-meta">
          <p className="cap">{p.brand || 'Tierra Verde'}{p.category ? ` · ${p.category}` : ''}</p>
          <h1 id="pd-h">{p.fullName}</h1>
          <p className="pd-price">{euro(p.price)}</p>
          <div className="btns">
            <AddToCart id={p.id} name={p.fullName} label="Добави в количката" className="btn b" />
            <Link href="/kolichka" className="btn">Към количката</Link>
          </div>
        </div>
      </section>

      <section className="pd-body">
        <div className="pd-rise">
          <h2 style={{ fontSize: 'clamp(30px, 3.4vw, 48px)', marginBottom: 20 }}>За продукта</h2>
          {p.description ? <p className="pre">{p.description}</p> : <p>Описанието скоро ще бъде добавено.</p>}
        </div>
        <div className="pd-facts pd-rise">
          {p.size && <div><span>Разфасовка</span><b>{p.size}</b></div>}
          {p.category && <div><span>Категория</span><b>{p.category}</b></div>}
          <div><span>Марка</span><b>{p.brand || 'Tierra Verde'}</b></div>
          <div><span>Цена</span><b>{euro(p.price)}</b></div>
          <div><span>{cod.bold}</span><b style={{ textAlign: 'right' }}>{cod.text.replace(/^—\s*/, '')}</b></div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="m-shop pd-related" aria-labelledby="rel-h">
          <div className="m-shop-head"><h2 id="rel-h" style={{ fontSize: 'clamp(30px, 3.4vw, 48px)' }}>Още продукти</h2></div>
          <div className="m-htrack">
            {related.map((r) => (
              <article className="pr m-card" key={r.id}>
                <Link href={`/magazin/${r.id}`} className="m-vis" tabIndex={-1} aria-hidden="true"><ProductVisual src={r.image_url} name={r.fullName} /></Link>
                <small>{r.brand || 'Tierra Verde'}</small>
                <h3><Link href={`/magazin/${r.id}`}>{r.fullName}</Link></h3>
                <div className="f"><b>{euro(r.price)}</b><AddToCart id={r.id} name={r.fullName} /></div>
              </article>
            ))}
          </div>
        </section>
      )}

      <div className="pd-buy">
        <div className="wrap"><b>{euro(p.price)}</b><AddToCart id={p.id} name={p.fullName} label="Добави в количката" className="btn b s" /></div>
      </div>
    </div>
  );
}
