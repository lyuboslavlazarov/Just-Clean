import Link from 'next/link';
import { getContent } from '@/lib/content';

export const metadata = { title: 'За мен' };

export default async function ZaMen() {
  const c = await getContent();
  const paras = (c.about_full.trim() ? c.about_full : `${c.about_p1}\n\n${c.about_p2}`).split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  return (
    <div className="page">
      <div className="about">
        <div className="ph">{c.about_photo ? <img src={c.about_photo} alt="Любослав" /> : <span>ТВОЯТА СНИМКА</span>}</div>
        <div>
          <p className="cap">{c.about_kicker}</p>
          <h1 className="h2">{c.about_title}</h1>
          {paras.map((p, i) => <p key={i} className="pre">{p}</p>)}
          <div className="stats">
            {([[c.stat1_value, c.stat1_label], [c.stat2_value, c.stat2_label], [c.stat3_value, c.stat3_label]] as const)
              .filter(([v]) => v).map(([v, l]) => <div key={l}><b>{v}</b><span>{l}</span></div>)}
          </div>
          <div className="btns" style={{ justifyContent: 'flex-start', marginTop: 40 }}>
            <Link href="/konsultacii" className="btn b">{c.hero_btn_primary}</Link>
            <Link href="/#uslugi" className="btn">Услугите</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
