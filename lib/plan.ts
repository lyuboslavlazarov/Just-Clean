// Годишен план за почистване — чисти функции (пренесени от прототипа, build()).

export type Room = 'kitchen' | 'bath' | 'wc' | 'bed' | 'living' | 'kids' | 'hall' | 'balcony';
export type Freq = 'daily' | 'tw' | 'w' | 'bw' | 'm' | 'q' | 'h' | 'y';

export const ROOMS: [Room, string, number][] = [
  ['kitchen', 'Кухня', 1], ['bath', 'Баня', 1], ['wc', 'Тоалетна', 1], ['bed', 'Спалня', 1],
  ['living', 'Хол', 1], ['kids', 'Детска стая', 0], ['hall', 'Коридор', 1], ['balcony', 'Балкон / тераса', 0],
];
export const ROOM_LABEL = Object.fromEntries(ROOMS.map((r) => [r[0], r[1]])) as Record<Room, string>;

/** [надпис, дължина на прозореца в дни, пъти в прозореца] */
export const FREQ: Record<Freq, [string, number, number]> = {
  daily: ['Всеки ден за чистене', 1, 0],
  tw: ['2 пъти седмично', 7, 2],
  w: ['Седмично', 7, 1],
  bw: ['На 2 седмици', 14, 1],
  m: ['Месечно', 30, 1],
  q: ['На 3 месеца', 91, 1],
  h: ['На 6 месеца', 182, 1],
  y: ['Веднъж годишно', 365, 1],
};
export const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];

export type Survey = {
  rooms: Partial<Record<Room, number>>;
  wd: number[]; // 0 = понеделник
  maxMin: number;
  start: string; // YYYY-MM-DD
  remind: string; // HH:MM
  name: string;
  people: number;
  kids: boolean;
  pets: boolean;
};

export type PlanTask = { id: number | string; name: string; room: Room; freq: Freq; minutes: number; productId: number | string | null; floor: boolean };
export type PlanProduct = { id: number | string; name: string; shopProductId?: number | null };

/** Една инстанция = задача × конкретно помещение (напр. „Спалня 2“). */
export type Inst = { n: string; room: string; f: Freq; min: number; p: string; pid: number | string | null };
export type Schedule = { days: Record<string, string[]>; inst: Record<string, Inst> };

export const ymd = (d: Date) =>
  d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const parseYmd = (s: string) => {
  const [a, b, c] = s.split('-').map(Number);
  return new Date(a, b - 1, c);
};

const hash = (s: string) => {
  let h = 7;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 1000003;
  return h;
};

export function defaultSurvey(today = new Date()): Survey {
  return {
    rooms: Object.fromEntries(ROOMS.map((r) => [r[0], r[2]])),
    wd: [0, 2, 4, 5], maxMin: 90, start: ymd(today), remind: '09:00', name: '', people: 2, kids: false, pets: false,
  };
}

export function instances(survey: Survey, tasks: PlanTask[], products: PlanProduct[]) {
  const pname = new Map(products.map((p) => [String(p.id), p.name]));
  const out: { key: string; inst: Inst }[] = [];
  for (const t of tasks) {
    const n = Math.max(0, Math.min(6, survey.rooms[t.room] || 0));
    for (let k = 0; k < n; k++) {
      let f = t.freq;
      if (t.floor && (survey.kids || survey.pets) && f === 'w') f = 'tw';
      out.push({
        key: t.id + '_' + k,
        inst: {
          n: t.name, room: ROOM_LABEL[t.room] + (n > 1 ? ' ' + (k + 1) : ''), f, min: t.minutes,
          p: t.productId != null ? pname.get(String(t.productId)) ?? '—' : '—', pid: t.productId,
        },
      });
    }
  }
  return out;
}

/** Генерира графика за 365 дни от началната дата (точно като build() в прототипа). */
export function buildSchedule(survey: Survey, tasks: PlanTask[], products: PlanProduct[]): Schedule {
  const s = parseYmd(survey.start);
  const days: { k: string; o: number }[] = [];
  for (let i = 0; i < 365; i++) {
    const d = new Date(s);
    d.setDate(s.getDate() + i);
    const w = (d.getDay() + 6) % 7;
    if (survey.wd.includes(w)) days.push({ k: ymd(d), o: i });
  }
  const load: Record<string, number> = {};
  const map: Record<string, string[]> = {};
  days.forEach((d) => { load[d.k] = 0; map[d.k] = []; });
  const inst = instances(survey, tasks, products).sort((a, b) => FREQ[b.inst.f][1] - FREQ[a.inst.f][1]);
  const add = (d: { k: string }, x: { key: string; inst: Inst }) => { map[d.k].push(x.key); load[d.k] += x.inst.min; };
  for (const x of inst) {
    const [, len, n] = FREQ[x.inst.f];
    if (x.inst.f === 'daily') { days.forEach((d) => add(d, x)); continue; }
    for (let w = 0; w * len < 365; w++) {
      const target = w * len + (len >= 30 ? ((hash(x.key) * 0.618) % 1) * len : len / 2);
      const pull = len >= 30 ? 2 : 0.1;
      days
        .filter((d) => d.o >= w * len && d.o < (w + 1) * len)
        .sort((a, b) => load[a.k] + Math.abs(a.o - target) * pull - (load[b.k] + Math.abs(b.o - target) * pull))
        .slice(0, n)
        .forEach((d) => add(d, x));
    }
  }
  return { days: map, inst: Object.fromEntries(inst.map((x) => [x.key, x.inst])) };
}

export type Overrides = Record<string, number>;
export type Done = Record<string, boolean>;

export const minutesOf = (s: Schedule, o: Overrides, key: string) => o[key] ?? s.inst[key]?.min ?? 0;
export const dayMinutes = (s: Schedule, o: Overrides, day: string) =>
  (s.days[day] || []).reduce((a, k) => a + minutesOf(s, o, k), 0);

export function stats(s: Schedule, o: Overrides, done: Done, maxMin: number) {
  const ks = Object.keys(s.days).filter((k) => s.days[k].length);
  const total = ks.reduce((a, k) => a + dayMinutes(s, o, k), 0);
  return {
    hours: Math.round(total / 60),
    avg: ks.length ? Math.round(total / ks.length) : 0,
    days: ks.length,
    done: Object.values(done).filter(Boolean).length,
    all: ks.reduce((a, k) => a + s.days[k].length, 0),
    over: ks.filter((k) => dayMinutes(s, o, k) > maxMin).length,
  };
}

/** Колко пъти през годината се ползва всеки препарат: [pid, name, count] */
export function productUsage(s: Schedule) {
  const c = new Map<string, { pid: number | string | null; name: string; n: number }>();
  for (const k in s.days) for (const key of s.days[k]) {
    const i = s.inst[key];
    const id = String(i.pid);
    const e = c.get(id) ?? { pid: i.pid, name: i.p, n: 0 };
    e.n++;
    c.set(id, e);
  }
  return [...c.values()].sort((a, b) => b.n - a.n);
}

export function tasksForDay(s: Schedule, o: Overrides, day: string) {
  return (s.days[day] || []).map((key) => ({ key, ...s.inst[key], min: minutesOf(s, o, key) }));
}

const icsEsc = (v: string) => v.replace(/\\/g, '\\\\').replace(/[,;]/g, (m) => '\\' + m).replace(/\n/g, '\\n');

/** .ics календар: по едно събитие за всеки ден за чистене, с напомняне (VALARM). */
export function ics(s: Schedule, o: Overrides, remind: string, now = new Date()) {
  const [hh = '09', mm = '00'] = remind.split(':');
  const stamp = now.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Just Clean//Plan//BG', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Just Clean'];
  for (const k of Object.keys(s.days).sort()) {
    const ts = s.days[k];
    if (!ts.length) continue;
    const tm = dayMinutes(s, o, k);
    const d = k.replace(/-/g, '');
    L.push(
      'BEGIN:VEVENT', `UID:${d}-plan@justclean`, `DTSTAMP:${stamp}`, `DTSTART:${d}T${hh}${mm}00`, `DURATION:PT${tm}M`,
      'SUMMARY:' + icsEsc(`Just Clean: ${ts.length} задачи · ${tm} мин`),
      'DESCRIPTION:' + icsEsc(ts.map((key) => { const x = s.inst[key]; return `• ${x.n} (${x.room}) – ${x.p}, ${minutesOf(s, o, key)} мин`; }).join('\n')),
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc('Време е за почистване'), 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT',
    );
  }
  L.push('END:VCALENDAR');
  return L.join('\r\n');
}

/** Проверка на анкета, дошла от клиента. Връща нормализирана анкета или грешка. */
export function parseSurvey(x: unknown): Survey | string {
  if (!x || typeof x !== 'object') return 'Невалидна анкета.';
  const v = x as Record<string, unknown>;
  const rooms: Survey['rooms'] = {};
  const r = (v.rooms ?? {}) as Record<string, unknown>;
  for (const [id] of ROOMS) rooms[id] = Math.max(0, Math.min(6, Math.floor(Number(r[id]) || 0)));
  const wd = Array.isArray(v.wd) ? [...new Set(v.wd.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 6))] : [];
  if (!wd.length) return 'Избери поне един ден.';
  const start = String(v.start ?? '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || isNaN(parseYmd(start).getTime())) return 'Невалидна начална дата.';
  const remind = String(v.remind ?? '09:00');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(remind)) return 'Невалиден час за напомняне.';
  return {
    rooms, wd, start, remind,
    maxMin: Math.max(10, Math.min(600, Math.floor(Number(v.maxMin) || 60))),
    name: String(v.name ?? '').trim().slice(0, 60),
    people: Math.max(1, Math.min(20, Math.floor(Number(v.people) || 1))),
    kids: !!v.kids, pets: !!v.pets,
  };
}
