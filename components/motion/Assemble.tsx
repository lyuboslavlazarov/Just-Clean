'use client';

/** Продуктът, нарязан на хоризонтални ленти от една и съща снимка — анимира се от ProductMotion. */
export const SLICES = 6;

export function Assemble({ src, name }: { src: string; name: string }) {
  return (
    <div className="as" role="img" aria-label={name}>
      {Array.from({ length: SLICES }, (_, i) => (
        <img key={i} src={src} alt="" className="as-slice" draggable={false}
          style={{ clipPath: `inset(${(i * 100) / SLICES}% 0 ${100 - ((i + 1) * 100) / SLICES - 0.4}% 0)` }} />
      ))}
    </div>
  );
}
