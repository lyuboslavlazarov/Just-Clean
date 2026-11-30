/** Снимката на продукта (най-добре без фон) или рамка „СНИМКА“, докато няма качена. */
export function ProductVisual({ src, name, className = '' }: { src: string | null; name: string; className?: string }) {
  if (src) return <img src={src} alt={name} className={'pv pv-img ' + className} draggable={false} />;
  return (
    <div className={'pv pv-ph ' + className} role="img" aria-label={name}>
      <span>СНИМКА</span>
      <b>{name}</b>
    </div>
  );
}
