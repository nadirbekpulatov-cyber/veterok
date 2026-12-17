// Дыхательный круг: солнце растёт на вдохе носом, держится, сжимается на выдохе ртом.
// Вдох микрофоном не меряется — ребёнок повторяет за кругом (см. PRD, F7).

// ?fast в адресе сжимает все паузы втрое — для автотестов
export const SPEED = typeof location !== 'undefined' && new URLSearchParams(location.search).has('fast') ? 0.3 : 1;
export const ms = (x) => Math.max(20, x * SPEED);
export const sleep = (x) => new Promise(r => setTimeout(r, ms(x)));

const R_MIN = 60, R_MAX = 170;

export function createRhythm(scene) {
  let token = 0;
  const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
  function animate(from, to, dur, tk) {
    return new Promise(res => {
      const t0 = performance.now(), d = ms(dur);
      const step = (now) => {
        if (tk !== token) return res(false);
        const k = Math.min(1, (now - t0) / d);
        scene.setCircle(from + (to - from) * ease(k), 0.9);
        if (k < 1) requestAnimationFrame(step); else res(true);
      };
      requestAnimationFrame(step);
    });
  }
  /** Один цикл: вдох → пауза → выдох. onPhase('inhale'|'hold'|'exhale') говорит подписи взрослому. */
  async function cycle({ inhale = 2000, hold = 1000, exhale = 4000 } = {}, onPhase = () => {}) {
    const tk = ++token;
    onPhase('inhale'); if (!await animate(R_MIN, R_MAX, inhale, tk)) return false;
    if (hold) { onPhase('hold'); if (!await animate(R_MAX, R_MAX, hold, tk)) return false; }
    onPhase('exhale'); if (!await animate(R_MAX, R_MIN, exhale, tk)) return false;
    return true;
  }
  function stop() { token++; scene.setCircle(R_MIN, 0); }
  return { cycle, stop };
}
