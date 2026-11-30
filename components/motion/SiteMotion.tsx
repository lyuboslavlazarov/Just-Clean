'use client';
import { usePathname } from 'next/navigation';
import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, useGSAP);

// Позиции на плаващите продукти по страницата: [top %, страна, отстъп vw, размер vw, ъгъл, скорост]
const FLOATS: [number, 'l' | 'r', number, number, number, number][] = [
  [8, 'r', 3, 12, 12, 1.1], [22, 'l', 2, 11, -16, 0.8], [38, 'r', 4, 13, -8, 1.2], [52, 'l', 3, 12, 18, 1.0],
  [66, 'r', 2, 11, 20, 0.9], [80, 'l', 4, 13, -12, 1.2], [92, 'r', 3, 11, 8, 0.8],
];

/**
 * Движения за всички страници (без началната, която има свои, и без админа):
 * бледа голяма дума зад заглавието, плаващи продукти отстрани, плавно появяване при скролване.
 */
export function SiteMotion({ photos }: { photos: string[] }) {
  const path = usePathname();
  const layer = useRef<HTMLDivElement>(null);
  const off = path === '/' || path.startsWith('/admin');

  useGSAP(() => {
    if (off) return;
    const main = document.getElementById('main');
    if (!main) return;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // 1) Бледа дума зад заглавието (първата дума от h1), рисува се от CSS (::before)
      const head = main.querySelector<HTMLElement>('.page-head');
      if (head) {
        const word = (head.querySelector('h1')?.textContent || '').trim().split(/\s+/)[0];
        if (word) head.dataset.bg = word;
        gsap.from(Array.from(head.children), { y: 34, autoAlpha: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08 });
        ScrollTrigger.create({ trigger: head, start: 'top top', end: 'bottom top', scrub: true, onUpdate: (st) => head.style.setProperty('--bgx', `${-st.progress * 18}%`) });
      }

      // 2) Плавно появяване на картите, редовете, кутиите и продуктите
      const sel = ['.card', '.row', '.item', '.box', '.pr', '.empty', '.counter', '.pstats', '.pd-facts > div', '.product > *', '.about > *', '.steps > fieldset', '.kpis > *']
        .map((s) => `#main ${s}`).join(',');
      const els = gsap.utils.toArray<HTMLElement>(sel).filter((el) => !el.closest('.motion') && !el.parentElement?.closest('.box, .item, .card'));
      gsap.set(els, { y: 46, autoAlpha: 0 });
      ScrollTrigger.batch(els, {
        start: 'top 92%', once: true,
        onEnter: (b) => gsap.to(b, { y: 0, autoAlpha: 1, duration: 0.85, ease: 'power3.out', stagger: 0.07, overwrite: true }),
      });

      // 3) Снимките на продуктите леко се въртят при скролване
      gsap.utils.toArray<HTMLElement>('#main .pr .im img, #main .product .im img').forEach((img, i) =>
        gsap.fromTo(img, { rotate: i % 2 ? -7 : 7, scale: 0.94 }, { rotate: i % 2 ? 5 : -5, scale: 1, ease: 'none', scrollTrigger: { trigger: img, start: 'top bottom', end: 'bottom top', scrub: true } }));

      // 4) Плаващите продукти отстрани
      gsap.utils.toArray<HTMLElement>('.sm-float').forEach((el) => {
        const speed = Number(el.dataset.s) || 1, r = Number(el.dataset.r) || 0;
        gsap.fromTo(el, { y: 140 * speed, rotate: r }, { y: -140 * speed, rotate: r + (r > 0 ? -1 : 1) * 36 * speed, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.8 } });
      });

      const t = setTimeout(() => ScrollTrigger.refresh(), 400);
      return () => clearTimeout(t);
    });
    return () => mm.revert();
  }, { dependencies: [path, off], revertOnUpdate: true });

  if (off || !photos.length) return null;
  return (
    <div className="sm-floats" ref={layer} aria-hidden="true">
      {FLOATS.map(([top, side, o, size, rot, speed], i) => (
        <img key={`${path}-${i}`} src={photos[i % photos.length]} alt="" className="sm-float" data-s={speed} data-r={rot} draggable={false}
          style={{ top: `${top}%`, [side === 'l' ? 'left' : 'right']: `${o}vw`, width: `${size}vw`, transform: `rotate(${rot}deg)` }} />
      ))}
    </div>
  );
}
