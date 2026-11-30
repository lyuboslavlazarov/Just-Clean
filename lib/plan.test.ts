import { describe, expect, it } from 'vitest';
import { buildSchedule, dayMinutes, defaultSurvey, ics, instances, parseSurvey, productUsage, stats, type PlanProduct, type PlanTask, type Survey } from './plan';

const P: PlanProduct[] = [{ id: 1, name: 'Универсален' }, { id: 2, name: 'Оцет' }];
const T: PlanTask[] = [
  { id: 't1', name: 'Плотове', room: 'kitchen', freq: 'daily', minutes: 10, productId: 1, floor: false },
  { id: 't2', name: 'Под', room: 'kitchen', freq: 'w', minutes: 15, productId: 1, floor: true },
  { id: 't3', name: 'Хладилник', room: 'kitchen', freq: 'm', minutes: 30, productId: 2, floor: false },
  { id: 't4', name: 'Прах', room: 'bed', freq: 'w', minutes: 15, productId: null, floor: false },
  { id: 't5', name: 'Гардероб', room: 'bed', freq: 'y', minutes: 90, productId: null, floor: false },
  { id: 't6', name: 'Фуги', room: 'bath', freq: 'q', minutes: 45, productId: 2, floor: false },
];
const base: Survey = { ...defaultSurvey(new Date(2027, 0, 4)), rooms: { kitchen: 1, bed: 2, bath: 1 }, wd: [0, 3] }; // 4.01.2027 е понеделник

const count = (s: ReturnType<typeof buildSchedule>, prefix: string) =>
  Object.values(s.days).flat().filter((k) => k.startsWith(prefix)).length;

describe('buildSchedule', () => {
  it('ползва само избраните дни от седмицата за 365 дни', () => {
    const s = buildSchedule(base, T, P);
    const days = Object.keys(s.days);
    expect(days.length).toBe(105); // 53 понеделника (вкл. 3.01.2028) + 52 четвъртъка
    for (const d of days) expect([1, 4]).toContain(new Date(d + 'T12:00:00').getDay());
    expect(days[0]).toBe('2027-01-04');
  });

  it('прави отделна инстанция за всяко помещение („Спалня 2“)', () => {
    const inst = instances(base, T, P);
    expect(inst.filter((i) => i.key.startsWith('t4_')).map((i) => i.inst.room)).toEqual(['Спалня 1', 'Спалня 2']);
    expect(inst.find((i) => i.key === 't3_0')!.inst.room).toBe('Кухня');
  });

  it('спазва честотите', () => {
    const s = buildSchedule(base, T, P);
    expect(count(s, 't1_0')).toBe(105); // всеки ден за чистене
    expect(count(s, 't2_0')).toBe(53); // седмично (53 прозореца по 7 дни)
    expect(count(s, 't3_0')).toBe(13); // месечно (30 дни)
    expect(count(s, 't6_0')).toBe(5); // на 3 месеца (91 дни)
    expect(count(s, 't5_0')).toBe(1); // веднъж годишно
    expect(count(s, 't5_1')).toBe(1);
  });

  it('с деца или любимци подовете стават 2 пъти седмично', () => {
    const withKids = buildSchedule({ ...base, kids: true }, T, P);
    const withPets = buildSchedule({ ...base, pets: true }, T, P);
    expect(count(withKids, 't2_0')).toBe(count(buildSchedule(base, T, P), 't2_0') * 2 - 1);
    expect(count(withPets, 't2_0')).toBe(count(withKids, 't2_0'));
    expect(count(withKids, 't4_0')).toBe(53); // прахът не е „под“
  });

  it('разпределя седмичните задачи по-равномерно, отколкото всички в един ден', () => {
    const s = buildSchedule({ ...base, rooms: { kitchen: 1, bed: 6, bath: 1 } }, T, P);
    const mins = Object.keys(s.days).map((d) => dayMinutes(s, {}, d));
    expect(Math.max(...mins) - Math.min(...mins)).toBeLessThan(200);
  });

  it('годишните задачи не се трупат в началото на годината', () => {
    const s = buildSchedule({ ...base, rooms: { bed: 6 } }, T, P);
    const yearly = Object.entries(s.days).filter(([, ks]) => ks.some((k) => k.startsWith('t5_'))).map(([d]) => d);
    expect(new Set(yearly.map((d) => d.slice(0, 7))).size).toBeGreaterThan(2);
  });

  it('при помещение 0 няма задачи за него', () => {
    const s = buildSchedule({ ...base, rooms: { kitchen: 1 } }, T, P);
    expect(Object.keys(s.inst).every((k) => /^t[123]_/.test(k))).toBe(true);
  });
});

describe('минути и лимит', () => {
  it('промяната на минутите важи за всички повторения', () => {
    const s = buildSchedule(base, T, P);
    const before = stats(s, {}, {}, 90);
    const after = stats(s, { t1_0: 20 }, {}, 90);
    expect(after.hours * 60).toBeGreaterThan(before.hours * 60 + 105 * 10 - 60);
  });

  it('маркира дните над лимита', () => {
    const s = buildSchedule(base, T, P);
    const low = stats(s, {}, {}, 10);
    const high = stats(s, {}, {}, 1000);
    expect(low.over).toBe(low.days);
    expect(high.over).toBe(0);
  });

  it('брои изпълнените задачи', () => {
    const s = buildSchedule(base, T, P);
    expect(stats(s, {}, { '2027-01-04|t1_0': true, '2027-01-07|t1_0': false }, 90).done).toBe(1);
  });

  it('брои употребите на препаратите', () => {
    const s = buildSchedule(base, T, P);
    const u = productUsage(s);
    expect(u.find((x) => x.pid === 1)!.n).toBe(count(s, 't1_') + count(s, 't2_'));
  });
});

describe('ics', () => {
  it('прави по едно събитие на ден за чистене с напомняне в избрания час', () => {
    const s = buildSchedule(base, T, P);
    const out = ics(s, { t1_0: 12 }, '07:30', new Date('2027-01-01T00:00:00Z'));
    expect(out.startsWith('BEGIN:VCALENDAR')).toBe(true);
    expect(out.match(/BEGIN:VEVENT/g)!.length).toBe(105);
    expect(out.match(/BEGIN:VALARM/g)!.length).toBe(105);
    expect(out).toContain('DTSTART:20270104T073000');
    expect(out).toContain('Плотове (Кухня) – Универсален\\, 12 мин');
    expect(out.includes('\r\n')).toBe(true);
  });
});

describe('parseSurvey', () => {
  it('отхвърля анкета без дни', () => {
    expect(parseSurvey({ ...base, wd: [] })).toBe('Избери поне един ден.');
  });
  it('ограничава стойностите', () => {
    const s = parseSurvey({ ...base, rooms: { kitchen: 99 }, maxMin: 5, people: 0, name: ' Мария ' }) as Survey;
    expect(s.rooms.kitchen).toBe(6);
    expect(s.maxMin).toBe(10);
    expect(s.people).toBe(1);
    expect(s.name).toBe('Мария');
  });
});
