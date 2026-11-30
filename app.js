import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm';

const { SUPABASE_URL, SUPABASE_KEY } = window.JC_CONFIG;
const sb = createClient(SUPABASE_URL, SUPABASE_KEY);

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const load = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d } catch (e) { return d } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } };
let toastT;
const toast = t => { const e = $('toast'); e.textContent = t; e.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), 2600) };

const ROOMS = [['kitchen', 'Кухня', 1], ['bath', 'Баня', 1], ['wc', 'Тоалетна', 1], ['bed', 'Спалня', 1], ['living', 'Хол', 1], ['kids', 'Детска стая', 0], ['hall', 'Коридор', 1], ['balcony', 'Балкон / тераса', 0]];
const RL = Object.fromEntries(ROOMS.map(r => [r[0], r[1]]));
const FREQ = { daily: ['Всеки ден за чистене', 1, 0], tw: ['2 пъти седмично', 7, 2], w: ['Седмично', 7, 1], bw: ['На 2 седмици', 14, 1], m: ['Месечно', 30, 1], q: ['На 3 месеца', 91, 1], h: ['На 6 месеца', 182, 1], y: ['Веднъж годишно', 365, 1] };
const WD = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];

/* state */
let P = [], T = [];
let C = load('jc_c', null), over = load('jc_over', {}), done = load('jc_done', {});
let user = null, isAdmin = false;
let plan = null, cur = null, selDay = null;

const pName = id => (P.find(p => p.id === id) || { n: '—' }).n;
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const parse = s => { const [a, b, c] = s.split('-').map(Number); return new Date(a, b - 1, c) };

/* data: catalog */
async function loadCatalog() {
  const [pr, tr] = await Promise.all([
    sb.from('products').select('*').order('sort'),
    sb.from('tasks').select('*').order('sort')
  ]);
  if (pr.error || tr.error) { toast('Няма връзка с базата. Опитай пак.'); return false }
  P = pr.data.map(p => ({ id: p.id, n: p.name, s: p.size, sort: p.sort }));
  T = tr.data.map(t => ({ id: t.id, n: t.name, room: t.room, f: t.freq, min: t.minutes, p: t.product_id, floor: t.floor, sort: t.sort }));
  return true;
}

/* data: personal plan (cloud when logged in, browser otherwise) */
let saveT;
function persist() {
  save('jc_c', C); save('jc_over', over); save('jc_done', done);
  if (!user || !C) return;
  clearTimeout(saveT);
  saveT = setTimeout(async () => {
    const { error } = await sb.from('plans').upsert({ user_id: user.id, survey: C, overrides: over, done, email_reminders: C.emailRem !== false, schedule: schedule(), updated_at: new Date().toISOString() });
    if (error) toast('Планът не се записа. Провери връзката.');
  }, 400);
}
async function pullPlan() {
  const { data, error } = await sb.from('plans').select('*').eq('user_id', user.id).maybeSingle();
  if (error) { toast('Планът не се зареди.'); return }
  if (data) { C = { ...data.survey, emailRem: data.email_reminders }; over = data.overrides || {}; done = data.done || {}; save('jc_c', C); save('jc_over', over); save('jc_done', done) }
  else if (C) persist(); // first login: upload the plan made before logging in
}
// Графикът от днес нататък, за имейл напомнянията: { 'YYYY-MM-DD': [{ n, room, p, min }] }
function schedule() {
  if (!plan) build();
  const today = ymd(new Date()), out = {};
  for (const k in plan.map) {
    if (k < today || !plan.map[k].length) continue;
    out[k] = plan.map[k].map(key => { const x = plan.inst[key]; return { n: x.t.n, room: x.room, p: pName(x.t.p), min: mins(key) } });
  }
  return out;
}
function syncNote() {
  $('syncNote').textContent = user
    ? 'Планът се пази в профила ти.' + (C?.emailRem !== false ? ` Напомнянията идват на ${user.email} в ${C?.remind || '09:00'} ч.` : '')
    : 'Планът се пази само в този браузър. Влез, за да го имаш навсякъде и да получаваш напомняния по имейл.';
}

/* survey */
const counts = {};
function drawSurvey() {
  const c = C || { rooms: Object.fromEntries(ROOMS.map(r => [r[0], r[2]])), wd: [0, 2, 4, 5], maxMin: 90, start: ymd(new Date()), remind: '09:00', name: '', people: 2, kids: false, pets: false };
  Object.assign(counts, c.rooms);
  $('rooms').innerHTML = ROOMS.map(([id, l]) => `<div class="cnt"><b>${l}</b><span><button data-r="${id}" data-d="-1" aria-label="по-малко ${l}">−</button><b id="c_${id}">${counts[id] || 0}</b><button data-r="${id}" data-d="1" aria-label="повече ${l}">+</button></span></div>`).join('');
  $('wdays').innerHTML = WD.map((w, i) => `<button data-w="${i}" class="${c.wd.includes(i) ? 'on' : ''}" aria-pressed="${c.wd.includes(i)}">${w}</button>`).join('');
  $('name').value = c.name; $('people').value = c.people; $('kids').checked = c.kids; $('pets').checked = c.pets; $('maxMin').value = c.maxMin; $('start').value = c.start; $('remind').value = c.remind; $('emailRem').checked = c.emailRem !== false;
}
$('rooms').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const r = b.dataset.r; counts[r] = Math.max(0, Math.min(6, (counts[r] || 0) + Number(b.dataset.d))); $('c_' + r).textContent = counts[r] });
$('wdays').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; b.classList.toggle('on'); b.setAttribute('aria-pressed', b.classList.contains('on')) });
$('gen').addEventListener('click', () => {
  const wd = [...document.querySelectorAll('#wdays button.on')].map(b => Number(b.dataset.w));
  if (!wd.length) { toast('Избери поне един ден'); return }
  C = { rooms: { ...counts }, wd, maxMin: Number($('maxMin').value) || 60, start: $('start').value || ymd(new Date()), remind: $('remind').value || '09:00', name: $('name').value.trim(), people: Number($('people').value) || 1, kids: $('kids').checked, pets: $('pets').checked, emailRem: $('emailRem').checked };
  build(); persist(); show(); scrollTo(0, 0);
});

/* generator */
const hs = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 1000003; return h };
function instances() {
  const out = [];
  for (const t of T) { const n = C.rooms[t.room] || 0; for (let k = 0; k < n; k++) { let f = t.f; if (t.floor && (C.kids || C.pets) && f === 'w') f = 'tw'; out.push({ key: t.id + '_' + k, t, f, room: RL[t.room] + (n > 1 ? ' ' + (k + 1) : '') }) } }
  return out;
}
function build() {
  const s = parse(C.start), days = [];
  for (let i = 0; i < 365; i++) { const d = new Date(s); d.setDate(s.getDate() + i); const w = (d.getDay() + 6) % 7; if (C.wd.includes(w)) days.push({ k: ymd(d), o: i }) }
  const ld = {}, map = {}; days.forEach(d => { ld[d.k] = 0; map[d.k] = [] });
  const inst = instances().sort((a, b) => FREQ[b.f][1] - FREQ[a.f][1]);
  const add = (d, x) => { map[d.k].push(x.key); ld[d.k] += x.t.min };
  for (const x of inst) {
    const [, len, n] = FREQ[x.f];
    if (x.f === 'daily') { days.forEach(d => add(d, x)); continue }
    for (let w = 0; w * len < 365; w++) {
      const tg = w * len + (len >= 30 ? (hs(x.key) * .618 % 1) * len : len / 2);
      const c = days.filter(d => d.o >= w * len && d.o < (w + 1) * len).sort((a, b) => (ld[a.k] + Math.abs(a.o - tg) * (len >= 30 ? 2 : .1)) - (ld[b.k] + Math.abs(b.o - tg) * (len >= 30 ? 2 : .1))).slice(0, n);
      c.forEach(d => add(d, x));
    }
  }
  plan = { map, inst: Object.fromEntries(inst.map(x => [x.key, x])) };
  const today = ymd(new Date());
  selDay = days.find(d => d.k >= today)?.k || days[0]?.k || null;
  cur = parse(selDay || C.start); cur.setDate(1);
}
const mins = key => over[key] ?? plan.inst[key].t.min;
const dayMin = k => (plan.map[k] || []).reduce((a, key) => a + mins(key), 0);

/* plan view */
function show() {
  $('survey').classList.add('hide'); $('plan').classList.remove('hide');
  $('ptitle').textContent = C.name ? `Планът на ${C.name}` : 'Твоят годишен план';
  syncNote(); drawStats(); drawCal(); drawDay(); drawTasks(); drawProducts();
}
function drawStats() {
  const ks = Object.keys(plan.map).filter(k => plan.map[k].length), tot = ks.reduce((a, k) => a + dayMin(k), 0);
  const overN = ks.filter(k => dayMin(k) > C.maxMin).length, doneN = Object.keys(done).filter(k => done[k]).length, all = ks.reduce((a, k) => a + plan.map[k].length, 0);
  $('stats').innerHTML = `<div><b>${Math.round(tot / 60)} ч</b>за година</div><div><b>${ks.length ? Math.round(tot / ks.length) : 0} мин</b>средно на ден</div><div><b>${ks.length}</b>дни за чистене</div><div><b>${doneN}/${all}</b>изпълнени задачи</div>` + (overN ? `<div><b>${overN}</b>дни над лимита</div>` : '');
}
function drawCal() {
  const y = cur.getFullYear(), m = cur.getMonth(), first = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate();
  $('mname').textContent = cur.toLocaleDateString('bg-BG', { month: 'long', year: 'numeric' });
  let h = WD.map(w => `<div class="wd">${w}</div>`).join('') + '<div class="d empty"></div>'.repeat(first);
  for (let d = 1; d <= n; d++) {
    const k = ymd(new Date(y, m, d)), inPlan = k in plan.map, tm = inPlan ? dayMin(k) : 0, tasks = plan.map[k] || [], ok = tasks.length && tasks.every(t => done[k + '|' + t]);
    if (!inPlan) { h += k < C.start ? `<div class="d empty" style="opacity:.3">${d}</div>` : `<div class="d off">${d}</div>`; continue }
    h += `<button class="d${k === selDay ? ' sel' : ''}${tm > C.maxMin ? ' over' : ''}" data-k="${k}">${d}<span class="m">${tm} мин</span>${ok ? '<span class="ok">✓ готово</span>' : ''}</button>`;
  }
  $('cal').innerHTML = h;
}
function drawDay() {
  if (!selDay || !plan.map[selDay]) { $('dname').textContent = 'Избери ден'; $('dtasks').innerHTML = ''; return }
  const d = parse(selDay), tasks = plan.map[selDay];
  $('dname').textContent = d.toLocaleDateString('bg-BG', { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + dayMin(selDay) + ' мин';
  $('dtasks').innerHTML = tasks.length ? tasks.map(key => { const x = plan.inst[key], dk = selDay + '|' + key; return `<div class="task${done[dk] ? ' done' : ''}"><input type="checkbox" data-dk="${esc(dk)}" ${done[dk] ? 'checked' : ''} aria-label="Готово: ${esc(x.t.n)}"><div><div class="t">${esc(x.t.n)}</div><div class="s">${esc(x.room)} · ${esc(pName(x.t.p))}</div></div><label class="mins"><input type="number" min="1" data-key="${esc(key)}" value="${mins(key)}" aria-label="Минути"> мин</label></div>` }).join('') : '<p class="note">Почивен ден.</p>';
}
function drawTasks() {
  const seen = Object.values(plan.inst).sort((a, b) => a.room.localeCompare(b.room, 'bg'));
  $('ttable').innerHTML = seen.map(x => `<tr><td data-l="Задача">${esc(x.t.n)}</td><td data-l="Помещение">${esc(x.room)}</td><td data-l="Колко често">${FREQ[x.f][0]}</td><td data-l="Препарат">${esc(pName(x.t.p))}</td><td class="n" data-l="Минути"><input type="number" min="1" style="width:80px;text-align:right" data-key="${esc(x.key)}" value="${mins(x.key)}" aria-label="Минути"></td></tr>`).join('');
}
function drawProducts() {
  const c = {}; for (const k in plan.map) for (const key of plan.map[k]) { const p = plan.inst[key].t.p; c[p] = (c[p] || 0) + 1 }
  $('ptable').innerHTML = Object.entries(c).sort((a, b) => b[1] - a[1]).map(([p, n]) => `<tr><td data-l="Препарат">${esc(pName(p))}</td><td class="n" data-l="Употреби">${n}</td></tr>`).join('');
}
$('cal').addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (!b) return; selDay = b.dataset.k; drawCal(); drawDay() });
$('dtasks').addEventListener('change', e => { const t = e.target; if (t.dataset.dk) { done[t.dataset.dk] = t.checked; persist(); drawDay(); drawCal(); drawStats() } });
$('plan').addEventListener('change', e => { const t = e.target; if (t.dataset.key && plan) { const v = Math.max(1, Number(t.value) || 1); over[t.dataset.key] = v; persist(); drawCal(); drawDay(); drawTasks(); drawStats() } });
$('prev').addEventListener('click', () => { cur.setMonth(cur.getMonth() - 1); drawCal() });
$('next').addEventListener('click', () => { cur.setMonth(cur.getMonth() + 1); drawCal() });
$('edit').addEventListener('click', () => { $('plan').classList.add('hide'); $('survey').classList.remove('hide'); drawSurvey(); scrollTo(0, 0) });

/* reminders: .ics with alarms */
const icsEsc = s => String(s).replace(/\\/g, '\\\\').replace(/[,;]/g, m => '\\' + m).replace(/\n/g, '\\n');
function ics() {
  const [hh, mm] = C.remind.split(':'), now = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Just Clean//Plan//BG', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Just Clean'];
  for (const k in plan.map) {
    const ts = plan.map[k]; if (!ts.length) continue; const tm = dayMin(k), d = k.replace(/-/g, '');
    L.push('BEGIN:VEVENT', 'UID:' + d + '-jc@justclean', 'DTSTAMP:' + now, `DTSTART:${d}T${hh}${mm}00`, 'DURATION:PT' + tm + 'M', 'SUMMARY:' + icsEsc(`Just Clean: ${ts.length} задачи · ${tm} мин`), 'DESCRIPTION:' + icsEsc(ts.map(key => { const x = plan.inst[key]; return `• ${x.t.n} (${x.room}) – ${pName(x.t.p)}, ${mins(key)} мин` }).join('\n')), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc('Време е за почистване'), 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT')
  }
  L.push('END:VCALENDAR'); return L.join('\r\n');
}
$('ics').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([ics()], { type: 'text/calendar' }));
  const a = document.createElement('a'); a.href = url; a.download = 'just-clean-plan.ics'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('Отвори файла, за да добавиш напомнянията');
});
$('copy').addEventListener('click', async () => {
  const y = cur.getFullYear(), m = cur.getMonth(); let t = $('mname').textContent + '\n';
  for (const k in plan.map) { const d = parse(k); if (d.getFullYear() !== y || d.getMonth() !== m || !plan.map[k].length) continue; t += `\n${d.toLocaleDateString('bg-BG', { weekday: 'short', day: 'numeric' })} – ${dayMin(k)} мин\n` + plan.map[k].map(key => `  • ${plan.inst[key].t.n} (${plan.inst[key].room}) – ${pName(plan.inst[key].t.p)}`).join('\n') }
  try { await navigator.clipboard.writeText(t); toast('Месецът е копиран') } catch (e) { toast('Копирането не е позволено тук') }
});

/* admin (writes go straight to the database; RLS allows them only for admins) */
function drawAdmin() {
  const po = P.map(p => `<option value="${esc(p.id)}">${esc(p.n)}</option>`).join('');
  $('aprod').innerHTML = P.map((p, i) => `<tr><td data-l="Име"><input data-pi="${i}" data-f="n" value="${esc(p.n)}"></td><td data-l="Разфасовка"><input data-pi="${i}" data-f="s" value="${esc(p.s)}"></td><td><button data-dp="${i}" aria-label="Изтрий ${esc(p.n)}">×</button></td></tr>`).join('');
  $('atask').innerHTML = T.map((t, i) => `<tr><td data-l="Задача"><input data-ti="${i}" data-f="n" value="${esc(t.n)}"></td><td data-l="Помещение"><select data-ti="${i}" data-f="room">${ROOMS.map(r => `<option value="${r[0]}"${r[0] === t.room ? ' selected' : ''}>${r[1]}</option>`).join('')}</select></td><td data-l="Колко често"><select data-ti="${i}" data-f="f">${Object.entries(FREQ).map(([k, v]) => `<option value="${k}"${k === t.f ? ' selected' : ''}>${v[0]}</option>`).join('')}</select></td><td data-l="Минути"><input type="number" min="1" style="width:76px" data-ti="${i}" data-f="min" value="${t.min}"></td><td data-l="Препарат"><select data-ti="${i}" data-f="p"><option value="">—</option>${po.replace(`value="${esc(t.p)}"`, `value="${esc(t.p)}" selected`)}</select></td><td data-l="Под"><input type="checkbox" data-ti="${i}" data-f="floor" ${t.floor ? 'checked' : ''} aria-label="Под"></td><td><button data-dt="${i}" aria-label="Изтрий ${esc(t.n)}">×</button></td></tr>`).join('');
}
const prodRow = p => ({ id: p.id, name: p.n, size: p.s, sort: p.sort ?? 0 });
const taskRow = t => ({ id: t.id, name: t.n, room: t.room, freq: t.f, minutes: t.min, product_id: t.p || null, floor: t.floor, sort: t.sort ?? 0 });
const ok = (r, msg = 'Запазено') => { if (r.error) { toast('Грешка: ' + r.error.message); return false } toast(msg); return true };

$('admin').addEventListener('change', async e => {
  const t = e.target, f = t.dataset.f; if (!f) return;
  if (t.dataset.pi) { const p = P[t.dataset.pi]; p[f] = t.value; ok(await sb.from('products').update(prodRow(p)).eq('id', p.id)) }
  if (t.dataset.ti) { const o = T[t.dataset.ti]; o[f] = f === 'floor' ? t.checked : f === 'min' ? Math.max(1, Number(t.value) || 1) : t.value; ok(await sb.from('tasks').update(taskRow(o)).eq('id', o.id)) }
});
$('admin').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  const maxSort = a => a.reduce((m, x) => Math.max(m, x.sort || 0), 0) + 1;
  if (b.dataset.dp) { const p = P[b.dataset.dp]; if (!confirm(`Да изтрия ли „${p.n}“?`)) return; if (ok(await sb.from('products').delete().eq('id', p.id), 'Изтрито')) { P.splice(b.dataset.dp, 1); T.forEach(t => { if (t.p === p.id) t.p = null }) } }
  else if (b.dataset.dt) { const t = T[b.dataset.dt]; if (!confirm(`Да изтрия ли „${t.n}“?`)) return; if (ok(await sb.from('tasks').delete().eq('id', t.id), 'Изтрито')) T.splice(b.dataset.dt, 1) }
  else if (b.id === 'addP') { const p = { id: 'p' + Date.now(), n: 'Нов препарат', s: '', sort: maxSort(P) }; if (ok(await sb.from('products').insert(prodRow(p)), 'Добавено')) P.push(p) }
  else if (b.id === 'addT') { const t = { id: 't' + Date.now(), n: 'Нова задача', room: 'kitchen', f: 'w', min: 15, p: P[0]?.id || null, floor: false, sort: maxSort(T) }; if (ok(await sb.from('tasks').insert(taskRow(t)), 'Добавено')) T.push(t) }
  else return;
  drawAdmin();
});

/* auth */
let signUp = false;
function view(v) {
  $('auth').classList.toggle('hide', v !== 'auth'); $('client').classList.toggle('hide', v !== 'client'); $('admin').classList.toggle('hide', v !== 'admin');
  $('tabC').classList.toggle('on', v === 'client'); $('tabA').classList.toggle('on', v === 'admin');
  if (v === 'admin') drawAdmin();
  if (v === 'client' && C && plan) { build(); show() }
  scrollTo(0, 0);
}
function authMode(up) {
  signUp = up; $('authTitle').textContent = up ? 'Нов профил' : 'Вход'; $('authGo').textContent = up ? 'Създай профил' : 'Влез';
  $('authSwitch').textContent = up ? 'Имам профил' : 'Нямам профил'; $('pass').autocomplete = up ? 'new-password' : 'current-password'; $('authMsg').textContent = '';
}
$('authSwitch').addEventListener('click', () => authMode(!signUp));
$('authBack').addEventListener('click', () => view('client'));
$('authBtn').addEventListener('click', async () => {
  if (user) { await sb.auth.signOut(); toast('Излезе от профила'); return }
  authMode(false); view('auth');
});
$('authForm').addEventListener('submit', async e => {
  e.preventDefault();
  const email = $('email').value.trim(), password = $('pass').value;
  $('authGo').disabled = true; $('authMsg').textContent = '';
  const r = signUp ? await sb.auth.signUp({ email, password }) : await sb.auth.signInWithPassword({ email, password });
  $('authGo').disabled = false;
  if (r.error) { $('authMsg').textContent = r.error.message === 'Invalid login credentials' ? 'Грешен имейл или парола.' : r.error.message; return }
  if (signUp && !r.data.session) { $('authMsg').textContent = 'Провери имейла си и потвърди профила, после влез.'; authMode(false); return }
});

async function onUser(u) {
  user = u || null;
  $('authBtn').textContent = user ? 'Изход' : 'Вход';
  isAdmin = false;
  if (user) {
    const { data } = await sb.from('admins').select('user_id').eq('user_id', user.id).maybeSingle();
    isAdmin = !!data;
    await pullPlan();
  }
  $('tabA').classList.toggle('hide', !isAdmin);
  drawSurvey();
  if (C) { build(); show() } else { $('plan').classList.add('hide'); $('survey').classList.remove('hide') }
  view('client');
}
$('tabA').addEventListener('click', () => view('admin'));
$('tabC').addEventListener('click', () => view('client'));

/* start */
drawSurvey();
await loadCatalog();
const { data: { session } } = await sb.auth.getSession();
await onUser(session?.user);
let lastUid = session?.user?.id ?? null;
sb.auth.onAuthStateChange((_ev, s) => {
  const uid = s?.user?.id ?? null;
  if (uid === lastUid) return;
  lastUid = uid;
  if (!uid) { C = null; over = {}; done = {}; save('jc_c', null); save('jc_over', {}); save('jc_done', {}); plan = null }
  setTimeout(() => onUser(s?.user), 0);
});
