'use client';
import Link from 'next/link';
import { useMemo, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, useGSAP);

// Текстура „камък / мръсотия“ (SVG шум в сиви тонове), обща за всички парчета
const STONE = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='600' height='800'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.012 .02' numOctaves='5' seed='7'/><feColorMatrix type='saturate' values='0'/><feComponentTransfer><feFuncR type='linear' slope='1.5' intercept='-.38'/><feFuncG type='linear' slope='1.5' intercept='-.38'/><feFuncB type='linear' slope='1.5' intercept='-.38'/></feComponentTransfer></filter><rect width='100%' height='100%' fill='#2a2a2a'/><rect width='100%' height='100%' filter='url(#n)' opacity='.95'/><filter id='m'><feTurbulence type='turbulence' baseFrequency='.09' numOctaves='2' seed='3'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(#m)' opacity='.18'/></svg>`,
)}")`;

// Детерминирани парчета: решетка с изместени върхове, всяка клетка — два триъгълника
function shards(cols = 5, rows = 7) {
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pts: [number, number][][] = [];
  for (let r = 0; r <= rows; r++) {
    pts[r] = [];
    for (let c = 0; c <= cols; c++) {
      const edgeX = c === 0 || c === cols, edgeY = r === 0 || r === rows;
      const x = (c / cols) * 100 + (edgeX ? 0 : (rnd() - 0.5) * (70 / cols));
      const y = (r / rows) * 100 + (edgeY ? 0 : (rnd() - 0.5) * (70 / rows));
      pts[r][c] = [x, y];
    }
  }
  const out: { poly: string; cx: number; cy: number; r: number }[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const a = pts[r][c], b = pts[r][c + 1], d = pts[r + 1][c], e = pts[r + 1][c + 1];
    const flip = rnd() > 0.5;
    const tris = flip ? [[a, b, e], [a, e, d]] : [[a, b, d], [b, e, d]];
    for (const t of tris) out.push({
      poly: t.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`).join(','),
      cx: (t[0][0] + t[1][0] + t[2][0]) / 3, cy: (t[0][1] + t[1][1] + t[2][1]) / 3, r: rnd(),
    });
  }
  return out;
}

export function Shatter({ src, name, href, kicker, title, sub }: { src: string; name: string; href: string; kicker: string; title: string; sub: string }) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const parts = useMemo(() => shards(), []);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add({ motion: '(prefers-reduced-motion: no-preference)', wide: '(min-width: 801px)' }, (ctx) => {
      const { motion, wide } = ctx.conditions as { motion: boolean; wide: boolean };
      if (!motion) return;
      const el = root.current!;
      const els = gsap.utils.toArray<HTMLElement>('.sh-shard', el);
      const fly = wide ? 1 : 0.6;
      const mist = { level: 0 };

      gsap.set('.sh-prod', { scale: 0.86, autoAlpha: 0 });
      gsap.set('.sh-copy > *', { y: 40, autoAlpha: 0 });

      const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top top', end: '+=180%', pin: true, scrub: 0.8 } });
      // 1) пукнатини и треперене
      tl.to('.sh-cracks', { autoAlpha: 1, duration: 0.25 }, 0)
        .to('.sh-slab', { x: 3, yoyo: true, repeat: 5, duration: 0.04, ease: 'none' }, 0.1)
        // 2) плочата се пръска
        .to(els, {
          x: (i) => (parts[i].cx - 50) * 9 * fly * (0.7 + parts[i].r),
          y: (i) => (parts[i].cy - 50) * 7 * fly * (0.7 + parts[i].r) + 120 * parts[i].r,
          rotate: (i) => (parts[i].r - 0.5) * 540,
          rotateX: (i) => (parts[i].r - 0.5) * 160,
          scale: (i) => 0.6 + parts[i].r * 0.7,
          autoAlpha: 0, duration: 0.9, ease: 'power2.out', stagger: { each: 0.004, from: 'center' },
        }, 0.35)
        .to('.sh-cracks', { autoAlpha: 0, duration: 0.1 }, 0.4)
        // 3) продуктът се показва и „свети“
        .to('.sh-prod', { scale: 1, autoAlpha: 1, duration: 0.6, ease: 'power2.out' }, 0.45)
        .to(mist, { level: 1, duration: 0.6, ease: 'none' }, 0.8)
        .to('.sh-copy > *', { y: 0, autoAlpha: 1, stagger: 0.08, duration: 0.4 }, 0.95)
        .to('.sh-prod', { rotate: -5, y: -10, duration: 0.5, ease: 'sine.inOut' }, 1.1);

      // мъгла: частици от горната част на продукта, силата зависи от скрола
      const cv = canvas.current!, g = cv.getContext('2d')!;
      let raf = 0, visible = false;
      type Pt = { x: number; y: number; vx: number; vy: number; r: number; a: number };
      const ps: Pt[] = [];
      const resize = () => { cv.width = cv.clientWidth * devicePixelRatio; cv.height = cv.clientHeight * devicePixelRatio; };
      resize();
      const loop = () => {
        raf = requestAnimationFrame(loop);
        const W = cv.width, H = cv.height, d = devicePixelRatio;
        const prod = el.querySelector<HTMLElement>('.sh-prod')!.getBoundingClientRect(), box = cv.getBoundingClientRect();
        const ox = (prod.left + prod.width * 0.5 - box.left) * d, oy = (prod.top + prod.height * 0.06 - box.top) * d;
        for (let k = 0; k < Math.round(mist.level * 5); k++) ps.push({ x: ox + (Math.random() - 0.5) * 14 * d, y: oy, vx: (Math.random() * 1.6 + 0.4) * d, vy: -(Math.random() * 1.4 + 0.5) * d, r: (6 + Math.random() * 10) * d, a: 0.22 + Math.random() * 0.12 });
        g.clearRect(0, 0, W, H);
        for (let i = ps.length - 1; i >= 0; i--) {
          const p = ps[i];
          p.x += p.vx; p.y += p.vy; p.vx *= 0.992; p.vy *= 0.985; p.r *= 1.018; p.a *= 0.982;
          if (p.a < 0.01 || p.y < -50 || p.x > W + 50) { ps.splice(i, 1); continue; }
          const grd = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
          grd.addColorStop(0, `rgba(255,255,255,${p.a})`); grd.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = grd; g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill();
        }
      };
      const st = ScrollTrigger.create({
        trigger: el, start: 'top bottom', end: 'bottom top',
        onToggle: (s) => { visible = s.isActive; if (visible && !raf) loop(); if (!visible) { cancelAnimationFrame(raf); raf = 0; } },
      });
      window.addEventListener('resize', resize);
      return () => { cancelAnimationFrame(raf); st.kill(); window.removeEventListener('resize', resize); };
    });
  }, { scope: root });

  return (
    <section ref={root} className="sh" aria-labelledby="sh-h">
      <canvas ref={canvas} className="sh-mist" aria-hidden="true" />
      <div className="sh-stage">
        <Link href={href} className="sh-prod" aria-label={name}><img src={src} alt="" draggable={false} /></Link>
        <div className="sh-slab" aria-hidden="true">
          {parts.map((p, i) => <div key={i} className="sh-shard" style={{ clipPath: `polygon(${p.poly})`, backgroundImage: STONE }} />)}
          <svg className="sh-cracks" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d="M50 0 L46 22 L55 38 L48 55 L57 74 L50 100 M46 22 L20 30 L0 26 M55 38 L82 44 L100 40 M48 55 L24 66 L6 80 M57 74 L80 84 L100 92 M20 30 L14 48 M82 44 L88 62" />
          </svg>
        </div>
      </div>
      <div className="sh-copy">
        <p className="cap">{kicker}</p>
        <h2 id="sh-h">{title}</h2>
        <p>{sub}</p>
        <Link href="/magazin" className="btn sh-btn">Към магазина →</Link>
      </div>
    </section>
  );
}
