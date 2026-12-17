// Игра «Парусник»: 6 попыток, после каждой 3 — принудительный отдых (F8).
// Игра не знает источник: ей скармливают сырые кадры feed({t, db, periodicity}).
import { ExhaleTracker, strengthOf, isBreath, DEFAULTS } from './breath-core.js';
import { sleep } from './rhythm.js';

export const TOLERANCE = 0.25;     // секунд: измерение даёт чуть меньше, чем реальный выдох
export const MIN_EXHALE = 0.5;     // короче — шум или хлопок, попыткой не считается

export function createSail({ scene, sound, rhythm, getCal, caption, dots, t }) {
  let phase = 'off';               // off | ready | resting
  let tracker = new ExhaleTracker();
  let smooth = 0, target = 3, waiter = null, aborted = false;

  function configure({ lo, hi }) {
    tracker = new ExhaleTracker({ lo: lo ?? DEFAULTS.lo, hi: hi ?? DEFAULTS.hi });
    scene.setZoneBounds(lo ?? DEFAULTS.lo, hi ?? DEFAULTS.hi);
  }

  function feed(raw) {
    if (phase !== 'ready') { scene.setStrength(0); scene.setGust(false); return; }
    const cal = getCal();
    const f = { db: raw.db, periodicity: raw.periodicity };
    smooth += (strengthOf(f.db, cal) - smooth) * 0.4;
    const st = tracker.update(raw.t, smooth, isBreath(f, cal));
    scene.setStrength(smooth);
    scene.setGust(st.gust);
    scene.setProgress(Math.min(1, (st.counted + (st.counted > 0 ? TOLERANCE : 0)) / target));
    if (st.result && st.result.totalMs >= MIN_EXHALE * 1000 && waiter) { const w = waiter; waiter = null; w(st.result); }
  }

  function waitExhale() { return new Promise((res, rej) => { waiter = (s) => (aborted ? rej(new Error('abort')) : res(s)); abortHook = () => rej(new Error('abort')); }); }
  let abortHook = null;
  function abort() { aborted = true; phase = 'off'; waiter = null; if (abortHook) abortHook(); rhythm.stop(); }

  /** Одна сессия. Возвращает секунды ровного выдоха по попыткам или null, если прервали. */
  async function run({ level, attempts = 6, pauseAfter = 3 }) {
    aborted = false; target = level; smooth = 0; tracker.reset();
    const seconds = [];
    const chk = () => { if (aborted) throw new Error('abort'); };
    let i = 0, exhales = 0;
    try {
      while (i < attempts) {
        chk();
        dots(i, attempts, seconds.length);
        caption(t('attempt', { n: i + 1, m: attempts }) + '. ' + t('ready'));
        scene.setProgress(0); tracker.reset(); smooth = 0;
        phase = 'ready';
        const ev = await waitExhale();
        phase = 'resting'; scene.setStrength(0); scene.setGust(false);
        exhales++;
        if (ev.seconds >= MIN_EXHALE) {          // ровный выдох — попытка
          seconds.push(ev.seconds); i++;
          if (ev.seconds >= target - TOLERANCE) { scene.setProgress(1); sound.arrive(); await sleep(1500); }
          else { sound.soft(); scene.setProgress(0); await sleep(900); }
          chk();
          dots(i, attempts, seconds.length);
        } else {                                  // сплошной порыв или слишком слабо: попытка не тратится, но выдох в счёте отдыха
          sound.soft(); scene.setProgress(0); await sleep(900); chk();
        }
        if (i >= attempts) break;
        if (exhales % pauseAfter === 0) {         // F8: не больше 3 выдохов подряд
          caption(t('rest'));
          for (let k = 0; k < 2; k++) if (!await rhythm.cycle({ inhale: 3000, hold: 0, exhale: 4000 })) throw new Error('abort');
          rhythm.stop();
        } else {
          caption(t('inhale'));
          if (!await rhythm.cycle({ inhale: 2000, hold: 0, exhale: 3000 }, (p) => caption(t(p)))) throw new Error('abort');
          rhythm.stop();
        }
      }
    } catch (e) {
      if (e.message === 'abort') { phase = 'off'; return null; }
      throw e;
    }
    phase = 'off';
    return seconds;
  }

  return { feed, run, abort, configure, get phase() { return phase; } };
}
