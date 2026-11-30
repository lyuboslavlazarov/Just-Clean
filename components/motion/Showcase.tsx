'use client';
import Link from 'next/link';
import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { AddToCart } from '@/components/Cart';
import { euro } from '@/lib/format';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const BG = 0.07; // бледата дума отзад

export type ShowP = { id: number; name: string; brand: string | null; size: string | null; price: number; image_url: string };

/** Витрина: екранът застава, а продуктите се сменят при скролване на слоеве (фон, продукт, текст). */
export function Showcase({ items }: { items: ShowP[] }) {
  const root = useRef<HTMLElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const slides = gsap.utils.toArray<HTMLElement>('.sc-slide');
      if (slides.length < 2) return;
      gsap.set(slides.slice(1), { autoAlpha: 0 });
      const tl = gsap.timeline({
        scrollTrigger: { trigger: root.current, start: 'top top', end: () => '+=' + window.innerHeight * (slides.length - 0.4), pin: true, scrub: 0.7, invalidateOnRefresh: true },
      });
      // „дишане“ на първия продукт докато навлизаш
      tl.fromTo(slides[0].querySelector('.sc-img'), { rotate: -6, yPercent: 6 }, { rotate: 4, yPercent: -4, duration: 0.6, ease: 'none' });
      slides.forEach((s, i) => {
        const next = slides[i + 1];
        if (!next) return;
        const at = i + 0.6;
        tl.to(s.querySelector('.sc-img'), { xPercent: -70, yPercent: -30, rotate: -38, scale: 0.7, autoAlpha: 0, duration: 1, ease: 'power2.in' }, at)
          .to(s.querySelector('.sc-bg'), { xPercent: -30, autoAlpha: 0, duration: 1, ease: 'none' }, at)
          .to(s.querySelectorAll('.sc-info > *'), { y: -40, autoAlpha: 0, stagger: 0.05, duration: 0.5 }, at)
          .set(s, { autoAlpha: 0 }, at + 1)
          .set(next, { autoAlpha: 1 }, at + 0.35)
          .fromTo(next.querySelector('.sc-bg'), { xPercent: 30, autoAlpha: 0 }, { xPercent: 0, autoAlpha: BG, duration: 1, ease: 'none' }, at + 0.35)
          .fromTo(next.querySelector('.sc-img'), { xPercent: 80, yPercent: 40, rotate: 40, scale: 0.7, autoAlpha: 0 }, { xPercent: 0, yPercent: 0, rotate: -4, scale: 1, autoAlpha: 1, duration: 1, ease: 'power2.out' }, at + 0.35)
          .fromTo(next.querySelectorAll('.sc-info > *'), { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.05, duration: 0.5 }, at + 0.8);
      });
    });
  }, { scope: root });

  if (!items.length) return null;
  return (
    <section ref={root} className="sc" aria-label="Продукти">
      {items.map((p, i) => (
        <article className="sc-slide" key={p.id} aria-label={p.name}>
          <div className="sc-bg" aria-hidden="true">{p.name.split(' ')[0]}</div>
          <div className="sc-stage">
            <Link href={`/magazin/${p.id}`} tabIndex={-1} aria-hidden="true"><img className="sc-img" src={p.image_url} alt="" draggable={false} /></Link>
          </div>
          <div className="sc-info">
            <p className="cap">{String(i + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')} · {p.brand || 'Tierra Verde'}</p>
            <h2><Link href={`/magazin/${p.id}`}>{p.name}</Link></h2>
            {p.size && <p className="sc-size">{p.size}</p>}
            <p className="sc-price">{euro(p.price)}</p>
            <div className="btns" style={{ justifyContent: 'flex-start' }}>
              <AddToCart id={p.id} name={p.name} className="btn b" />
              <Link href={`/magazin/${p.id}`} className="btn">Виж продукта →</Link>
            </div>
          </div>
        </article>
      ))}
    </section>
  );
}
