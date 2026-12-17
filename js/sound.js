// Звуки синтезом. Играем только МЕЖДУ выдохами: пока ребёнок дует, звук с динамика
// попал бы в микрофон и обрезал выдох (гармоника = «голос»).
export function createSound() {
  let ctx = null, on = true;
  const ensure = () => { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } } return ctx; };
  function tone(freq, start, dur, gain = 0.08) {
    const c = ensure(); if (!c || !on) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    const t0 = c.currentTime + start;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  return {
    setOn(v) { on = v; },
    arrive() { [523.25, 659.25, 783.99].forEach((f, i) => tone(f, i * 0.12, 0.9)); },
    soft() { tone(392, 0, 0.7, 0.05); },
    reward() { [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.14, 1.1, 0.07)); },
  };
}
