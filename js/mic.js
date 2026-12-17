// Источники силы выдоха. Контракт: { id, start(onFrame) → Promise, stop() }.
// onFrame({ t, db, periodicity }) — сырые признаки кадра; игра сама превращает их в силу по калибровке.
import { frameFeatures } from './breath-core.js';

/** Микрофон. Шумодав, эхоподавление и АРУ выключены: иначе дыхание вырезается как шум. */
export function createMicSource() {
  let ctx, stream, an, raf, buf;
  return {
    id: 'mic',
    async start(onFrame) {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 },
      });
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      await ctx.resume();
      const src = ctx.createMediaStreamSource(stream);
      an = ctx.createAnalyser();
      an.fftSize = 2048; an.smoothingTimeConstant = 0;
      src.connect(an);
      buf = new Float32Array(an.fftSize);
      const loop = () => {
        an.getFloatTimeDomainData(buf);
        const f = frameFeatures(buf, ctx.sampleRate);
        onFrame({ t: performance.now(), db: f.db, periodicity: f.periodicity });
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    },
    stop() {
      cancelAnimationFrame(raf);
      if (stream) stream.getTracks().forEach(tr => tr.stop());
      if (ctx) ctx.close();
      ctx = stream = an = null;
    },
  };
}

/** Запасной ввод: палец/мышь на сцене или Пробел = ровный выдох. Для устройств без микрофона и для тестов. */
export function createTouchSource(el) {
  let raf, down = false, level = 0;
  const dn = (e) => { if (e.type === 'keydown' && e.code !== 'Space') return; down = true; e.preventDefault?.(); };
  const up = () => { down = false; };
  return {
    id: 'touch',
    fakeCal: { floorDb: -60, refDb: -40 },
    async start(onFrame) {
      el.addEventListener('pointerdown', dn); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
      window.addEventListener('keydown', dn); window.addEventListener('keyup', up);
      const loop = () => {
        level += ((down ? 1 : 0) - level) * 0.25;
        onFrame({ t: performance.now(), db: -60 + 20 * level * 0.95, periodicity: 0 });
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    },
    stop() {
      cancelAnimationFrame(raf);
      el.removeEventListener('pointerdown', dn); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', dn); window.removeEventListener('keyup', up);
    },
  };
}
