// Математика выдоха. Без DOM и Web Audio: тестируется в Node.
// Вход — кадры float32 из микрофона. Выход — сила 0..1.5 и признак «это дыхание».
// Пороги подобраны на синтетике; на живых детях и разных микрофонах их надо перепроверять.

export const DEFAULTS = {
  lo: 0.3,          // ниже этой силы выдоха нет
  hi: 1.3,          // выше — порыв, в «ровное время» не идёт
  startMs: 150,     // выдох начинается, если держится дольше (хлопок короче)
  graceMs: 300,     // допуск на провал внутри выдоха
  periodicityMax: 0.5, // выше — голос, а не дыхание
  marginDb: 4,      // сколько дБ над полом шума считается звуком
};

const DECIM_RATE = 12000;

/** Признаки одного кадра: громкость в дБ и периодичность (голос звенит, дыхание шумит). */
export function frameFeatures(samples, sampleRate) {
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
  const rms = Math.sqrt(sum / samples.length);
  const db = 20 * Math.log10(rms + 1e-9);
  return { db, periodicity: rms > 1e-5 ? periodicity(samples, sampleRate) : 0 };
}

/** Нормированная автокорреляция: пик после первого спада = есть тон (голос). Шум пика не даёт. */
export function periodicity(samples, sampleRate) {
  const f = Math.max(1, Math.round(sampleRate / DECIM_RATE));
  const n = Math.floor(samples.length / f);
  const x = new Float32Array(n);
  let mean = 0;
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let k = 0; k < f; k++) s += samples[i * f + k];
    x[i] = s / f;
    mean += x[i];
  }
  mean /= n;
  for (let i = 0; i < n; i++) x[i] -= mean;
  const rate = sampleRate / f;
  const minLag = Math.floor(rate / 500);
  const maxLag = Math.min(Math.floor(rate / 70), n - 32);
  const r = new Float32Array(maxLag + 1);
  let e0 = 0;
  for (let i = 0; i < n; i++) e0 += x[i] * x[i];
  if (e0 < 1e-12) return 0;
  for (let lag = 1; lag <= maxLag; lag++) {
    let c = 0, e1 = 0;
    for (let i = 0; i + lag < n; i++) { c += x[i] * x[i + lag]; e1 += x[i + lag] * x[i + lag]; }
    r[lag] = c / Math.sqrt(e0 * e1 + 1e-12);
  }
  // пропустить главный лепесток: до первого перехода ниже 0
  let lag = 1;
  while (lag <= maxLag && r[lag] > 0) lag++;
  let best = 0;
  for (; lag <= maxLag; lag++) if (lag >= minLag && r[lag] > best) best = r[lag];
  return best;
}

export function percentile(arr, p) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.round((p / 100) * (s.length - 1))))];
}

/** Калибровка: кадры тишины и кадры «дую как на свечку» → пол шума и опорная громкость. */
export function calibrate(silence, blow, opts = {}) {
  const marginDb = opts.marginDb ?? DEFAULTS.marginDb;
  const periodicityMax = opts.periodicityMax ?? DEFAULTS.periodicityMax;
  const floorDb = percentile(silence.map(f => f.db), 90);
  const breath = blow.filter(f => f.periodicity < periodicityMax && f.db > floorDb + marginDb + 2);
  if (breath.length < 10) return { ok: false, floorDb, refDb: floorDb + 12, reason: 'no-breath' };
  const refDb = percentile(breath.map(f => f.db), 60);
  if (refDb - floorDb < 6) return { ok: false, floorDb, refDb, reason: 'too-quiet' };
  return { ok: true, floorDb, refDb };
}

/** Громкость в дБ → сила: пол шума = 0, опорная громкость = 1. */
export function strengthOf(db, cal) {
  const span = Math.max(3, cal.refDb - cal.floorDb);
  return Math.min(1.6, Math.max(0, (db - cal.floorDb) / span));
}

export function isBreath(f, cal, opts = {}) {
  const marginDb = opts.marginDb ?? DEFAULTS.marginDb;
  const periodicityMax = opts.periodicityMax ?? DEFAULTS.periodicityMax;
  return f.db > cal.floorDb + marginDb && f.periodicity < periodicityMax;
}

/**
 * Учёт одного выдоха. update(tMs, strength, breath) вызывается каждый кадр.
 * Считаем «ровное время»: сила в зоне [lo, hi]. Порыв (выше hi) время не копит.
 * Выдох кончается, когда зона потеряна дольше graceMs.
 */
export class ExhaleTracker {
  constructor(opts = {}) { this.o = { ...DEFAULTS, ...opts }; this.reset(); }
  reset() {
    this.phase = 'idle';       // idle | blowing
    this.counted = 0;          // секунды ровного выдоха (сила в зоне)
    this.gust = false;
    this.inZone = false;
    this._pendingSince = null; // начало возможного выдоха
    this._pendingGood = 0;
    this._startT = null;
    this._last = null;
    this._lastOk = null;
    this._gustMs = 0;
    this.result = null;        // {seconds, gustMs, totalMs} после завершения
  }
  update(tMs, strength, breath) {
    const dt = this._last == null ? 0 : Math.min(100, tMs - this._last);
    this._last = tMs;
    const ok = breath && strength >= this.o.lo;           // дыхание есть (в зоне или порыв)
    const inZone = ok && strength <= this.o.hi;
    this.inZone = inZone;
    this.gust = ok && strength > this.o.hi;
    this.result = null;

    if (this.phase === 'idle') {
      if (ok) {
        if (this._pendingSince == null) { this._pendingSince = tMs; this._pendingGood = 0; this._gustMs = 0; }
        if (inZone) this._pendingGood += dt; else this._gustMs += dt;
        if (tMs - this._pendingSince >= this.o.startMs) {   // дольше хлопка — это выдох
          this.phase = 'blowing';
          this.counted = this._pendingGood / 1000;
          this._startT = this._pendingSince;
          this._lastOk = tMs;
        }
      } else { this._pendingSince = null; this._pendingGood = 0; this._gustMs = 0; }
    } else {
      if (ok) {
        this._lastOk = tMs;
        if (inZone) this.counted += dt / 1000; else this._gustMs += dt;
      }
      // выдох кончается, когда дыхания нет дольше допуска; порыв выдох не обрывает, но время не копит
      if (tMs - this._lastOk > this.o.graceMs) {
        const keep = { seconds: this.counted, gustMs: this._gustMs, totalMs: this._lastOk - this._startT };
        this.reset();
        this.result = keep;
      }
    }
    return { phase: this.phase, counted: this.counted, inZone: this.inZone, gust: this.gust, result: this.result };
  }
}
