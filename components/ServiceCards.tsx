import Link from 'next/link';
import { dateBg } from '@/lib/format';
import { getUpcomingEvents, SERVICE_KIND, type Service } from '@/lib/data';

export async function ServiceCards({ services }: { services: Service[] }) {
  const events = await getUpcomingEvents();
  return (
    <div className="svc">
      {services.map((s) => {
        const kind = SERVICE_KIND[s.slug];
        const next = kind ? events.find((e) => e.kind === kind) : undefined;
        return (
          <article key={s.id} className={'card' + (s.highlighted ? ' k' : '')}>
            <h3>{s.title}</h3>
            <p>{s.description}</p>
            <div className="f">
              <span>{s.highlighted && next ? `Следващ: ${dateBg(next.starts_at, { day: 'numeric', month: 'long' })}` : s.price_label}</span>
              <Link href={`/${s.slug}`} className="btn s">{s.cta_label || 'Научи повече →'}</Link>
            </div>
          </article>
        );
      })}
    </div>
  );
}
