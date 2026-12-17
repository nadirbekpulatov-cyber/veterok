// SVG-сцена: море из слоёв «бумаги», лодка, ленты ветра, остров, ветромер, дыхательный круг.
// Сцена ничего не знает про микрофон: ей говорят setStrength / setProgress / setCircle.

const NS = 'http://www.w3.org/2000/svg';
const W = 1600, H = 900;
export const BOAT_X = 560;

function wave(y0, amp, period, bottom = H + 40) {
  const n = Math.ceil((W + period) / period) + 1;
  let d = `M0,${y0}`;
  for (let k = 0; k < n * 2; k++) {
    const x0 = (k * period) / 2;
    d += ` Q${x0 + period / 4},${y0 + (k % 2 === 0 ? -amp : amp)} ${x0 + period / 2},${y0}`;
  }
  return d + ` L${n * period},${bottom} L0,${bottom} Z`;
}

function waveLine(y0, amp, period) {
  const n = Math.ceil((W + period) / period) + 1;
  let d = `M0,${y0}`;
  for (let k = 0; k < n * 2; k++) {
    const x0 = (k * period) / 2;
    d += ` Q${x0 + period / 4},${y0 + (k % 2 === 0 ? -amp : amp)} ${x0 + period / 2},${y0}`;
  }
  return d;
}

// предметы на острове: локальные координаты острова, остров ~ 360 px шириной
const ITEMS = [
  (c) => `<g><rect x="-3" y="-120" width="6" height="120" fill="#0C3A4E"/><path d="M3,-120 L70,-100 L3,-80 Z" fill="#FFC83D"/></g>`,
  (c) => `<g transform="translate(-90,0)"><path d="M-6,0 Q4,-60 -2,-130 L8,-130 Q14,-60 6,0 Z" fill="#B58B4C"/><path d="M3,-130 Q-50,-170 -80,-120 Q-40,-135 3,-130 Z M3,-130 Q50,-175 85,-125 Q45,-138 3,-130 Z M3,-130 Q-10,-185 -30,-200 Q10,-180 3,-130 Z" fill="#3E8758"/></g>`,
  (c) => `<g transform="translate(95,0)"><rect x="-40" y="-60" width="80" height="60" fill="#E8CB8E"/><path d="M-52,-60 L0,-100 L52,-60 Z" fill="#0C3A4E"/><rect x="-10" y="-38" width="20" height="38" fill="#B58B4C"/></g>`,
  (c) => `<g transform="translate(-150,0)"><path d="M-26,0 L-18,-150 L18,-150 L26,0 Z" fill="#FFFFFF"/><path d="M-23,-40 L-21,-70 L21,-70 L23,-40 Z M-19,-110 L-18,-135 L18,-135 L19,-110 Z" fill="#0C3A4E"/><rect x="-24" y="-176" width="48" height="26" fill="#FFC83D"/><path d="M-30,-176 L0,-205 L30,-176 Z" fill="#0C3A4E"/></g>`,
  (c) => `<g transform="translate(150,0)"><path d="M-6,0 Q2,-50 -2,-100 L8,-100 Q12,-50 6,0 Z" fill="#B58B4C"/><path d="M3,-100 Q-40,-135 -65,-95 Q-30,-108 3,-100 Z M3,-100 Q40,-140 70,-100 Q35,-112 3,-100 Z" fill="#3E8758"/></g>`,
];
export const ITEM_COUNT = ITEMS.length;

export function createScene(root) {
  root.innerHTML = `
<svg id="scene" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Парусная лодка на море">
  <defs>
    <filter id="paper" x="-5%" y="-5%" width="110%" height="115%"><feDropShadow dx="0" dy="4" stdDeviation="0" flood-color="#0C3A4E" flood-opacity=".26"/></filter>
  </defs>
  <rect width="${W}" height="${H}" fill="#D6EEF2"/>
  <rect y="360" width="${W}" height="240" fill="#B4DCE6"/>
  <g id="sun" filter="url(#paper)"><circle cx="1280" cy="170" r="92" fill="#FFC83D"/></g>
  <g id="clouds" fill="#FFFFFF" filter="url(#paper)">
    <g id="cloud1"><path d="M0,60 a40,40 0 0 1 70,-22 a52,52 0 0 1 100,10 a34,34 0 0 1 20,52 H20 a30,30 0 0 1 -20,-40 Z"/></g>
    <g id="cloud2"><path d="M0,50 a34,34 0 0 1 58,-18 a44,44 0 0 1 84,8 a28,28 0 0 1 16,44 H16 a26,26 0 0 1 -16,-34 Z"/></g>
  </g>
  <g id="w1" filter="url(#paper)"><path fill="#6BB4C7" d="${wave(540, 12, 400)}"/><path fill="none" stroke="#9CD0DE" stroke-width="4" d="${waveLine(540, 12, 400)}"/></g>
  <g id="islandG"></g>
  <g id="w2" filter="url(#paper)"><path fill="#3A8FAB" d="${wave(600, 16, 500)}"/><path fill="none" stroke="#6DB5CB" stroke-width="4" d="${waveLine(600, 16, 500)}"/></g>
  <g id="ribbons" fill="none" stroke="#FFFFFF" stroke-linecap="round" stroke-width="12" filter="url(#paper)"></g>
  <g id="boat"></g>
  <g id="w3" filter="url(#paper)"><path fill="#1B6584" d="${wave(668, 20, 600)}"/><path fill="none" stroke="#4A9DB8" stroke-width="4" d="${waveLine(668, 20, 600)}"/></g>
  <g id="w4" filter="url(#paper)"><path fill="#124E6A" d="${wave(770, 24, 700)}"/><path fill="none" stroke="#2F7C99" stroke-width="4" d="${waveLine(770, 24, 700)}"/></g>
  <g id="gauge" transform="translate(70,190)">
    <rect x="-16" y="0" width="32" height="520" rx="16" fill="#FFFFFF" fill-opacity=".55"/>
    <rect id="zone" x="-16" width="32" rx="16" fill="#FFC83D"/>
    <circle id="ball" cx="0" r="19" fill="#0C3A4E"/>
  </g>
  <g id="circle" opacity="0"><circle id="circleDisc" cx="800" cy="330" r="60" fill="#FFFFFF" stroke="#FFC83D" stroke-width="12" filter="url(#paper)"/></g>
</svg>`;
  const $ = (id) => root.querySelector('#' + id);
  const svg = $('scene');

  const boatG = $('boat');
  boatG.innerHTML = `
    <g id="boatInner">
      <path d="M-160,0 L160,0 L116,64 L-116,64 Z" fill="#0C3A4E" filter="url(#paper)"/>
      <path d="M-146,14 L146,14 L142,22 L-142,22 Z" fill="#FFFFFF" fill-opacity=".85"/>
      <rect x="-4" y="-260" width="8" height="262" fill="#0C3A4E"/>
      <path d="M4,-260 L58,-248 L4,-236 Z" fill="#FFC83D"/>
      <path id="jib" d="M-6,-215 L-120,-34 L-6,-34 Z" fill="#FFFFFF" filter="url(#paper)"/>
      <path id="sail" d="" fill="#F0502F" filter="url(#paper)"/>
    </g>`;
  const sail = $('sail');
  const boatInner = $('boatInner');

  const rib = $('ribbons');
  const ribbons = [];
  for (let i = 0; i < 5; i++) {
    const p = document.createElementNS(NS, 'path');
    const y = 360 + i * 52;
    p.setAttribute('d', `M0,0 C60,-18 120,18 190,0`);
    p.dataset.y = y; p.dataset.off = String(i * 311 % 700);
    rib.appendChild(p); ribbons.push(p);
  }

  // ветромер: шкала 0..1.6 сверху вниз = сильно..слабо
  const GMAX = 1.6, GH = 520;
  const yOf = (s) => GH - (Math.min(GMAX, s) / GMAX) * GH;
  function setZone(lo, hi) {
    const zone = $('zone');
    zone.setAttribute('y', yOf(hi));
    zone.setAttribute('height', yOf(lo) - yOf(hi));
  }
  setZone(0.3, 1.3);

  const s = { strength: 0, shown: 0, progressTarget: 0, progress: 0, gust: false, t: 0, islandItems: 0,
    islandFrom: 1560, islandTo: BOAT_X + 330, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    arrived: false, gaugeVisible: true };

  function drawIsland() {
    const items = [];
    for (let i = 0; i < Math.min(s.islandItems, ITEMS.length); i++) items.push(ITEMS[i]());
    $('islandG').innerHTML = `<g id="island" filter="url(#paper)">
      <ellipse cx="0" cy="8" rx="250" ry="26" fill="#E8CB8E"/>
      <path d="M-210,2 Q-120,-70 0,-76 Q120,-70 210,2 Z" fill="#4C9A6A"/>
      ${items.join('')}</g>`;
  }
  drawIsland();

  function setProgress(p) { s.progressTarget = Math.max(0, Math.min(1, p)); }
  function setStrength(v) { s.strength = v; }
  function setGust(b) { s.gust = b; }
  function setIslandItems(n) { s.islandItems = n; drawIsland(); }
  function setZoneBounds(lo, hi) { setZone(lo, hi); }
  function setGauge(on) { $('gauge').style.display = on ? '' : 'none'; }
  function setCircle(r, alpha) {
    $('circle').setAttribute('opacity', String(alpha));
    $('circleDisc').setAttribute('r', String(r));
  }
  function resetProgress() { s.progress = 0; s.progressTarget = 0; }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!s.reduced) s.t += dt;
    const t = s.t;
    // ровное сглаживание показа
    s.shown += (s.strength - s.shown) * Math.min(1, dt * 8);
    const rate = s.progressTarget > s.progress ? 3 : 0.7;
    s.progress += (s.progressTarget - s.progress) * Math.min(1, dt * rate);

    const flow = 1 + s.shown * 5;
    const wv = (id, period, speed) => $(id).setAttribute('transform', `translate(${-((t * speed * flow) % period)},0)`);
    wv('w1', 400, 8); wv('w2', 500, 14); wv('w3', 600, 22); wv('w4', 700, 30);
    $('cloud1').setAttribute('transform', `translate(${(220 + t * 5) % 1900 - 200},90)`);
    $('cloud2').setAttribute('transform', `translate(${(900 + t * 3) % 1900 - 200},210) scale(.8)`);

    // лодка: качка, порыв качает сильнее
    const bob = s.reduced ? 0 : Math.sin(t * 1.6) * 4;
    const roll = s.reduced ? 0 : Math.sin(t * 1.1) * 1.2 + (s.gust ? Math.sin(t * 9) * 3.2 : 0);
    boatG.setAttribute('transform', `translate(${BOAT_X},${610 + bob}) rotate(${roll})`);
    const bulge = 12 + Math.min(1.3, s.shown) * 78;
    sail.setAttribute('d', `M6,-250 Q${40 + bulge},-130 ${142 - s.shown * 14},-34 L6,-34 Z`);

    // остров подходит по мере выдоха
    const ix = s.islandFrom + (s.islandTo - s.islandFrom) * s.progress;
    const isl = root.querySelector('#island');
    if (isl) isl.setAttribute('transform', `translate(${ix},566)`);

    // ленты ветра
    const sp = 220 + s.shown * 1100;
    const alpha = Math.min(0.95, s.shown * 1.2);
    for (const p of ribbons) {
      const off = +p.dataset.off, y = +p.dataset.y;
      const x = ((off + t * sp) % 1100) - 260;
      p.setAttribute('transform', `translate(${x},${y + Math.sin(t * 2 + off) * 6})`);
      p.setAttribute('opacity', s.reduced ? Math.min(0.8, alpha) : alpha);
    }
    // ветромер
    $('ball').setAttribute('cy', yOf(s.shown));
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  return { setStrength, setProgress, setGust, setIslandItems, setZoneBounds, setGauge, setCircle, resetProgress,
    setIslandNear(p) { s.progress = p; s.progressTarget = p; },
    get progress() { return s.progress; }, svg };
}
