// Экраны и переходы: главная → калибровка → разминка → «Парусник» → итог. Панель взрослого за вопросом.
import { calibrate, strengthOf } from './breath-core.js';
import { createScene, ITEM_COUNT } from './scene.js';
import { createMicSource, createTouchSource } from './mic.js';
import { createRhythm, sleep, ms } from './rhythm.js';
import { createSail } from './sail.js';
import { createSound } from './sound.js';
import { load, save, clearSessions, sessionsToday, bestByDay, dayKey } from './store.js';
import { setLang, t, getLang } from './i18n.js';

const $ = (id) => document.getElementById(id);
const db = load();
setLang(db.settings.lang);

const scene = createScene($('stage'));
const sound = createSound(); sound.setOn(db.settings.sound);
const rhythm = createRhythm(scene);
const SENS = { low: 0.4, mid: 0.3, high: 0.2 };

let cal = { floorDb: -60, refDb: -40 };
let feedHook = () => {};
let source = null;
let busy = false;

const caption = (txt) => { const c = $('caption'); c.textContent = txt || ''; c.hidden = !txt; };
function dots(done, total, ok) {
  const d = $('dots'); d.hidden = false;
  if (d.children.length !== total) { d.replaceChildren(); for (let i = 0; i < total; i++) d.appendChild(document.createElement('i')); }
  [...d.children].forEach((el, i) => { el.className = i < done ? 'done' : (i === done ? 'now' : ''); });
}
const sail = createSail({ scene, sound, rhythm, getCal: () => cal, caption, dots, t });

function setScreen(name) { document.body.dataset.screen = name; }

/* ---------- главная ---------- */
function home() {
  setScreen('home'); busy = false;
  scene.setGauge(false); scene.setIslandItems(db.items); scene.setIslandNear(0.78); scene.setStrength(0);
  $('dots').hidden = true;
  const limited = sessionsToday(db) >= db.settings.perDay;
  caption(limited ? t('limit') : '');
  $('play').setAttribute('aria-label', t('play'));
  $('adults').textContent = t('adults');
  $('rotateText').textContent = t('rotate');
  $('exit').setAttribute('aria-label', t('exit'));
}

/* ---------- сессия ---------- */
async function collect(ms_, onFrame) {
  const frames = [];
  const hook = (r) => { frames.push(r); onFrame?.(r); };
  feedHook = hook;
  await sleep(ms_);
  feedHook = () => {};
  return frames;
}

async function calibrateMic() {
  for (let attempt = 0; attempt < 2; attempt++) {
    caption(t('cal_silence'));
    const sil = await collect(2000, () => {});
    if (!busy) return null;
    const floor = { floorDb: sil.map(f => f.db).sort((a, b) => a - b)[Math.floor(sil.length * 0.9)] ?? -60 };
    caption(t('cal_blow'));
    scene.setGauge(true);
    const prov = { floorDb: floor.floorDb, refDb: floor.floorDb + 20 };
    const blow = await collect(2600, (r) => scene.setStrength(strengthOf(r.db, prov)));
    scene.setStrength(0);
    if (!busy) return null;
    const res = calibrate(sil, blow);
    if (res.ok) return res;
    caption(t('cal_fail')); await sleep(2500);
  }
  return false;
}

async function startSession() {
  if (busy) return;
  busy = true; setScreen('play');
  scene.setGauge(true); scene.resetProgress(); scene.setIslandNear(0); scene.setIslandItems(db.items);
  // источник
  let mode = db.settings.input;
  if (mode === 'mic') {
    try { source = createMicSource(); await source.start((r) => { feedHook(r); sail.feed(r); }); }
    catch { source = null; mode = 'touch'; }
  }
  if (mode === 'touch' || !source) {
    source = createTouchSource($('stage'));
    await source.start((r) => { feedHook(r); sail.feed(r); });
    cal = source.fakeCal;
    caption(t('mic_off')); await sleep(3500);
  } else {
    const res = await calibrateMic();
    if (res === null) return;                       // вышли посреди калибровки
    if (res === false) {                            // микрофон не слышит дыхание — играем рукой
      source.stop();
      source = createTouchSource($('stage'));
      await source.start((r) => { feedHook(r); sail.feed(r); });
      cal = source.fakeCal; caption(t('mic_off')); await sleep(3500);
    } else cal = { floorDb: res.floorDb, refDb: res.refDb };
  }
  if (!busy) return;
  sail.configure({ lo: SENS[db.settings.sens], hi: 1.3 });
  // разминка: 2 круга
  caption(t('warm')); await sleep(1800);
  for (let i = 0; i < 2 && busy; i++) if (!await rhythm.cycle({}, (p) => caption(t(p)))) return;
  rhythm.stop();
  if (!busy) return;
  const level = db.settings.level;
  const seconds = await sail.run({ level });
  if (!seconds) return;
  finish(seconds, level);
}

function finish(seconds, level) {
  const okCount = seconds.filter(s => s >= level - 0.25).length;
  const best = Math.max(...seconds, 0);
  db.sessions.push({ ts: Date.now(), level, attempts: seconds.map(s => +s.toFixed(2)), best: +best.toFixed(2),
    mean: +(seconds.reduce((a, b) => a + b, 0) / seconds.length).toFixed(2), ok: okCount });
  if (okCount >= 4 && db.settings.level < 8) db.settings.level += 1;
  db.items = Math.min(ITEM_COUNT, db.items + 1);
  save(db);
  source?.stop(); source = null;
  scene.setGauge(false); scene.setIslandItems(db.items); scene.setIslandNear(0.78);
  sound.reward();
  setScreen('end');
  caption(t('done') + ' ' + t('best', { s: best.toFixed(1) }));
  busy = false;
}

function leave() {
  sail.abort(); rhythm.stop(); feedHook = () => {};
  source?.stop(); source = null; busy = false;
  home();
}

/* ---------- вход взрослого ---------- */
let afterGate = null;
function openGate(cb) {
  afterGate = cb;
  const a = 11 + Math.floor(Math.random() * 8), b = 6 + Math.floor(Math.random() * 4);
  $('gateQ').textContent = t('gate_q', { a, b });
  $('gateA').value = ''; $('gateErr').textContent = '';
  $('gate').hidden = false; $('gateA').focus();
  $('gate').dataset.answer = String(a + b);
}
$('gateForm').addEventListener('submit', (e) => {
  e.preventDefault();
  if ($('gateA').value.trim() === $('gate').dataset.answer) { $('gate').hidden = true; const cb = afterGate; afterGate = null; cb?.(); }
  else { $('gateErr').textContent = t('gate_wrong'); $('gateA').select(); }
});
$('gateCancel').addEventListener('click', () => { $('gate').hidden = true; });

/* ---------- панель взрослого ---------- */
function seg(name, options, value, onPick) {
  const wrap = document.createElement('div'); wrap.className = 'seg'; wrap.setAttribute('role', 'radiogroup');
  for (const [val, label] of options) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label;
    b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(val === value));
    b.addEventListener('click', () => { onPick(val); renderPanel(); });
    wrap.appendChild(b);
  }
  return wrap;
}
function row(label, control) {
  const r = document.createElement('div'); r.className = 'row';
  const l = document.createElement('div'); l.className = 'lbl'; l.textContent = label;
  r.append(l, control); return r;
}
function chartSvg() {
  const days = bestByDay(db, 28);
  const maxV = Math.max(10, ...days.map(d => d.best ?? 0));
  const W = 640, H = 170, pad = 28, bw = (W - pad) / 28;
  const first = db.sessions[0]?.best;
  let g = `<line x1="${pad}" y1="${H - 20}" x2="${W}" y2="${H - 20}" stroke="#C7D3DA"/>`;
  days.forEach((d, i) => {
    const x = pad + i * bw + 3;
    if (d.best == null) { g += `<rect x="${x}" y="${H - 22}" width="${bw - 6}" height="2" fill="#C7D3DA"/>`; return; }
    const h = (Number(d.best) / maxV) * (H - 50);
    g += `<rect x="${x}" y="${H - 20 - h}" width="${bw - 6}" height="${h}" rx="3" fill="#0C3A4E"><title>${d.key}: ${Number(d.best)} s</title></rect>`;
  });
  if (first != null) {
    const y = H - 20 - (first / maxV) * (H - 50);
    g += `<line x1="${pad}" y1="${y}" x2="${W}" y2="${y}" stroke="#F0502F" stroke-width="2" stroke-dasharray="6 4"/><text x="${pad + 4}" y="${y - 6}" text-anchor="start" font-size="13" fill="#4A5E6B">${t('baseline')} ${Number(first)}</text>`;
  }
  g += `<text x="0" y="${H - 20}" font-size="13" fill="#4A5E6B">0</text><text x="0" y="26" font-size="13" fill="#4A5E6B">${maxV}</text>`;
  g += `<text x="${pad}" y="${H - 3}" font-size="13" fill="#4A5E6B">${days[0].key.slice(5)}</text><text x="${W}" y="${H - 3}" text-anchor="end" font-size="13" fill="#4A5E6B">${days[27].key.slice(5)}</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t('chart')}">${g}</svg>`;
}
function renderPanel() {
  const p = $('panelBody'); p.replaceChildren();
  const s = db.settings;
  const apply = () => { save(db); setLang(s.lang); sound.setOn(s.sound); home2(); };
  p.append(
    row(t('s_lang'), seg('lang', [['ru', 'Русский'], ['uz', 'Oʻzbekcha']], s.lang, v => { s.lang = v; apply(); })),
    row(t('s_level'), seg('level', [3, 4, 5, 6, 7, 8].map(n => [n, String(n)]), s.level, v => { s.level = v; apply(); })),
    row(t('s_perday'), seg('perday', [1, 2, 3].map(n => [n, String(n)]), s.perDay, v => { s.perDay = v; apply(); })),
    row(t('s_sens'), seg('sens', [['low', t('sens_low')], ['mid', t('sens_mid')], ['high', t('sens_high')]], s.sens, v => { s.sens = v; apply(); })),
    row(t('s_mic'), seg('input', [['mic', t('mic_mode')], ['touch', t('touch_mode')]], s.input, v => { s.input = v; apply(); })),
    row(t('s_sound'), seg('sound', [[true, t('on')], [false, t('off')]], s.sound, v => { s.sound = v; apply(); })),
  );
  const prog = document.createElement('section'); prog.className = 'prog';
  const h = document.createElement('h3'); h3text(h, t('chart')); prog.appendChild(h);
  if (!db.sessions.length) { const e = document.createElement('p'); e.className = 'muted'; e.textContent = t('empty'); prog.appendChild(e); }
  else {
    const c = document.createElement('div'); c.className = 'chart'; c.innerHTML = chartSvg(); prog.appendChild(c);
    const tb = document.createElement('table');
    const hd = document.createElement('tr');
    for (const k of ['col_date', 'col_best', 'col_ok']) { const th = document.createElement('th'); th.textContent = t(k); hd.appendChild(th); }
    tb.appendChild(hd);
    for (const ss of db.sessions.slice(-8).reverse()) {
      const tr = document.createElement('tr');
      for (const v of [dayKey(ss.ts), ss.best.toFixed(1), `${ss.ok} / ${ss.attempts.length}`]) { const td = document.createElement('td'); td.textContent = v; tr.appendChild(td); }
      tb.appendChild(tr);
    }
    prog.appendChild(tb);
  }
  p.appendChild(prog);
  const note = document.createElement('p'); note.className = 'note'; note.textContent = t('disclaimer'); p.appendChild(note);
  const acts = document.createElement('div'); acts.className = 'acts';
  const pr = document.createElement('button'); pr.type = 'button'; pr.textContent = t('print'); pr.addEventListener('click', () => window.print());
  const cl = document.createElement('button'); cl.type = 'button'; cl.className = 'quiet'; cl.textContent = t('clear');
  cl.addEventListener('click', () => { if (confirm(t('clear_ask'))) { clearSessions(db); renderPanel(); home2(); } });
  acts.append(pr, cl); p.appendChild(acts);
  $('panelTitle').textContent = t('panel'); $('panelClose').textContent = t('close');
}
function h3text(h, s) { h.textContent = s; }
function home2() { if (document.body.dataset.screen === 'home') home(); }
function openPanel() { renderPanel(); $('panel').hidden = false; $('panelClose').focus(); }
$('panelClose').addEventListener('click', () => { $('panel').hidden = true; home2(); });

/* ---------- кнопки ---------- */
$('play').addEventListener('click', () => {
  if (sessionsToday(db) >= db.settings.perDay) openGate(startSession); else startSession();
});
$('adults').addEventListener('click', () => openGate(openPanel));
$('again').addEventListener('click', () => leave());

// выход: удерживать 1 секунду
let holdTimer = null;
const ex = $('exit');
ex.addEventListener('pointerdown', () => { ex.classList.add('holding'); holdTimer = setTimeout(() => { ex.classList.remove('holding'); leave(); }, 1000); });
for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) ex.addEventListener(ev, () => { clearTimeout(holdTimer); ex.classList.remove('holding'); });
ex.addEventListener('keydown', (e) => { if (e.key === 'Enter') leave(); });

// для автотестов и отладки
window.__veterok = { db, get cal() { return cal; }, scene, sail, leave, startSession };

home();
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !new URLSearchParams(location.search).has('nosw')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
