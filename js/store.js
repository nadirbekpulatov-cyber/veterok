// Журнал занятий и настройки на устройстве. Только числа: ни имён, ни звука, ни видео.
const KEY = 'veterok.v1';
const DEFAULT = { settings: { lang: 'ru', level: 3, perDay: 1, sens: 'mid', sound: true, input: 'mic' }, sessions: [], items: 0 };

export function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!raw) return structuredClone(DEFAULT);
    return { ...structuredClone(DEFAULT), ...raw, settings: { ...DEFAULT.settings, ...(raw.settings || {}) } };
  } catch { return structuredClone(DEFAULT); }
}
export function save(db) { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* память полна — игра идёт дальше */ } }
export function clearSessions(db) { db.sessions = []; db.items = 0; save(db); }

export const dayKey = (ts) => { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const sessionsToday = (db, now = Date.now()) => db.sessions.filter(s => dayKey(s.ts) === dayKey(now)).length;

/** Лучший ровный выдох по дням за последние `days` дней (null — занятий не было). */
export function bestByDay(db, days = 28, now = Date.now()) {
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const ts = now - i * 86400000, key = dayKey(ts);
    const todays = db.sessions.filter(s => dayKey(s.ts) === key);
    out.push({ key, best: todays.length ? Math.max(...todays.map(s => s.best)) : null });
  }
  return out;
}
