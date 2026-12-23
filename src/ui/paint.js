// 動かない背景（空・海・岩・石垣）を、大漁旗の染め方で1枚に描く。大きさや時こくが変わった時だけ描き直す。
import { W, H } from '../core/sim.js';
import { cx, cy } from './layout.js';
import { rngFrom, seedOf } from '../core/rng.js';

const INK = '#1a1f3d'; const NORI = '#fffdf4';
// 海ごとの色。band … 上から下への水、rock … 岩、sand … 底、deco … 飾り
export const THEME = {
  iso: { band: ['#46b4e6', '#2c93d8', '#1f74c4', '#1a57a8', '#173f86'], rock: ['#6d7fb8', '#4a5a96'], sand: ['#ffd98a', '#e8a94c'], weed: ['#1f9d63', '#7ed06a'], pat: '#ffffff' },
  sango: { band: ['#5fe0d8', '#36c3cf', '#219fc4', '#1c7bb4', '#1a5a98'], rock: ['#ff9d8a', '#e0607a'], sand: ['#fff0c9', '#ffc98a'], weed: ['#ff5f8f', '#ffb347'], pat: '#ffffff' },
  uzu: { band: ['#45cfa8', '#22a99a', '#16858c', '#146a80', '#1a4a72'], rock: ['#5d8a78', '#3b6560'], sand: ['#e8d38a', '#b99a50'], weed: ['#0f7f62', '#b9e66a'], pat: '#d8ffe9' },
  fukai: { band: ['#4a58c8', '#3a3fae', '#2e2c8e', '#241f6e', '#181450'], rock: ['#6a4fa8', '#46307e'], sand: ['#8f7ad0', '#5c4a9c'], weed: ['#ff7ad0', '#7ff0ff'], pat: '#b9a8ff' },
  koori: { band: ['#b8ecff', '#86d3f5', '#5ab2e6', '#3d8cd0', '#2b66b0'], rock: ['#e6f6ff', '#a6cdea'], sand: ['#f4fbff', '#c3e0f2'], weed: ['#4f9df0', '#c3b0ff'], pat: '#ffffff' },
};
// 時こくの空（朝・昼・夕・夜）
export const SKY = [
  { a: '#ffd23f', b: '#ff7a2a', sun: '#e8372c', wall: '#2a3a78' },
  { a: '#8fdcff', b: '#58b7e8', sun: '#ffc81f', wall: '#2c4288' },
  { a: '#ff9f5a', b: '#e8372c', sun: '#ffe14f', wall: '#3a2f74' },
  { a: '#3a3f8f', b: '#232a66', sun: '#ffe9a8', wall: '#1d2654' },
];
export const phaseOf = (n, total) => Math.min(3, Math.floor((n / Math.max(1, total)) * 4));

const wave = (g, x0, x1, y, a, l, ph = 0) => { g.moveTo(x0, y + Math.sin(ph) * a); for (let x = x0; x <= x1 + 8; x += 8) g.lineTo(x, y + Math.sin(ph + (x - x0) / l) * a); };
export function rays(g, x, y, r, c1, c2, n = 18, rot = 0) {
  g.fillStyle = c1; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = c2;
  for (let i = 0; i < n; i++) { const a = rot + (i / n) * Math.PI * 2; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, a, a + Math.PI / n); g.closePath(); g.fill(); }
}
// 青海波
export function seigaiha(g, x, y, w, h, r, color, alpha) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = color; g.globalAlpha = alpha; g.lineWidth = Math.max(1, r * 0.07);
  for (let j = 0, yy = y; yy < y + h + r; yy += r * 0.5, j++) for (let xx = x - r + (j % 2 ? r : 0); xx < x + w + r; xx += r * 2) for (const k of [1, 0.68, 0.36]) { g.beginPath(); g.arc(xx, yy + r, r * k, Math.PI, 0); g.stroke(); }
  g.restore();
}

export function paintBack(L, dpr, sea, id, phase, boss) {
  const c = document.createElement('canvas'); c.width = L.vw * dpr; c.height = L.vh * dpr; const g = c.getContext('2d'); g.scale(dpr, dpr);
  const T = THEME[id]; const S = SKY[phase]; const r = rngFrom(seedOf('paint', id, ...sea.rocks)); const { cell } = L;
  // 空：日の出の光
  g.fillStyle = S.a; g.fillRect(0, 0, L.vw, L.sky + 40);
  const sx = L.stack ? L.vw * 0.8 : L.sea.x * 0.62; const sy = L.sky + 6;
  g.save(); g.beginPath(); g.rect(0, 0, L.vw, L.sky + 20); g.clip(); rays(g, sx, sy, L.vw, S.a, S.b, 22, 0.07);
  const sr = Math.min(L.sky * 0.62, 86); g.fillStyle = NORI; g.beginPath(); g.arc(sx, sy, sr + 5, 0, 7); g.fill(); g.fillStyle = S.sun; g.beginPath(); g.arc(sx, sy, sr, 0, 7); g.fill();
  if (phase === 3) for (let i = 0; i < 40; i++) { g.fillStyle = '#fff'; g.globalAlpha = 0.4 + r() * 0.6; const q = 1 + r() * 1.8; g.fillRect(r() * L.vw, r() * L.sky * 0.8, q, q); }
  g.globalAlpha = 1;
  // 雲（染めの雲）
  for (let i = 0; i < (L.stack ? 3 : 6); i++) { const x = r() * L.vw; const y = L.sky * (0.16 + r() * 0.42); const w = 36 + r() * 60; g.fillStyle = NORI; g.globalAlpha = phase === 3 ? 0.25 : 0.85; for (const [a, b, q] of [[0, 0, 1], [0.7, 0.12, 0.7], [-0.7, 0.14, 0.62]]) { g.beginPath(); g.ellipse(x + a * w * 0.6, y + b * w * 0.4, w * 0.42 * q, w * 0.17 * q, 0, 0, 7); g.fill(); } }
  g.globalAlpha = 1; g.restore();
  // 水：段ぼかし
  const X0 = L.sea.x; const X1 = L.vw; const B = L.sea.bottom; const dep = B - L.sky;
  g.save(); g.beginPath(); g.rect(X0, 0, X1 - X0, B); g.clip();
  T.band.forEach((col, i) => {
    const y = L.sky + (dep * i) / T.band.length; const gr = g.createLinearGradient(0, y, 0, y + dep / T.band.length + 14); gr.addColorStop(0, col); gr.addColorStop(1, T.band[Math.min(T.band.length - 1, i + 1)]);
    if (i) { g.strokeStyle = 'rgba(255,253,244,.34)'; g.lineWidth = 2.4; }
    g.fillStyle = i ? col : gr; g.beginPath(); wave(g, X0, X1, y, i ? 7 : 0, 46 + i * 9, i * 1.9); g.lineTo(X1, B); g.lineTo(X0, B); g.closePath(); g.fill();
    if (i) { g.beginPath(); wave(g, X0, X1, y, 7, 46 + i * 9, i * 1.9); g.stroke(); }
  });
  seigaiha(g, X0, L.sky + dep * 0.42, X1 - X0, dep * 0.6, cell * 0.62, T.pat, 0.07);
  // ふちの陰
  const vg = g.createLinearGradient(X0, 0, X1, 0); vg.addColorStop(0, 'rgba(10,16,50,.34)'); vg.addColorStop(0.12, 'rgba(10,16,50,0)'); vg.addColorStop(0.88, 'rgba(10,16,50,0)'); vg.addColorStop(1, 'rgba(10,16,50,.34)'); g.fillStyle = vg; g.fillRect(X0, L.sky, X1 - X0, dep);
  // 底の砂
  const by = cy(L, H - 1) + cell * 0.34;
  const sg = g.createLinearGradient(0, by, 0, Math.max(by + 30, B)); sg.addColorStop(0, T.sand[0]); sg.addColorStop(1, T.sand[1]);
  g.fillStyle = sg; g.strokeStyle = NORI; g.lineWidth = 4; g.beginPath(); wave(g, X0 - 10, X1 + 10, by, cell * 0.07, cell * 0.7, 1); g.lineTo(X1 + 10, B + 10); g.lineTo(X0 - 10, B + 10); g.closePath(); g.fill(); g.stroke();
  for (let i = 0; i < 26; i++) { g.fillStyle = i % 3 ? 'rgba(255,255,255,.5)' : 'rgba(120,70,20,.28)'; g.beginPath(); g.ellipse(X0 + r() * (X1 - X0), by + cell * 0.16 + r() * Math.max(8, B - by - 8), 2 + r() * 3, 1.4, 0, 0, 7); g.fill(); }
  // 盤の外の岩がけ（左右）
  for (const side of [-1, 1]) {
    const edge = side < 0 ? L.x0 : L.x0 + W * cell; const out = side < 0 ? X0 : X1; if (Math.abs(out - edge) < 8) continue;
    const pts = []; for (let i = 0; i <= 9; i++) pts.push([edge - side * -1 * (4 + r() * Math.min(26, Math.abs(out - edge) * 0.5)) * 1, L.sky + 16 + (dep * i) / 9]);
    if (sea.wrap) continue;
    blob(g, [[out + side * 20, L.sky + 30], ...pts, [out + side * 20, B + 20]], T.rock, r, cell);
  }
  // 飾り（海草・さんご）。岩と底から生やす
  const plant = (x, y, s) => { const n = 3 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.3 + (r() - 0.5) * 0.2; const h = s * (0.6 + r() * 0.5); const col = T.weed[i % 2]; for (const [w, cc] of [[s * 0.2 + 5, NORI], [s * 0.2, col]]) { g.strokeStyle = cc; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + a * s * 0.3, y); g.quadraticCurveTo(x + a * s * 1.6, y - h * 0.5, x + a * s * 0.9, y - h); g.stroke(); } } };
  const free = (x) => !boss.some((b) => b.y >= H - 2 && Math.abs(b.x - x) <= 1);
  for (let x = 0; x < W; x++) if (free(x) && r() < 0.55) plant(cx(L, x) + (r() - 0.5) * cell * 0.5, by + 4, cell * (0.34 + r() * 0.22));
  if (X1 - (L.x0 + W * cell) > 30) plant(X1 - 18, by, cell * 0.9);
  // 岩
  rocks(g, L, sea, T, r);
  if (sea.holes) ice(g, L, sea);
  g.restore();
  // 石垣
  wall(g, L, S, r);
  return c;
}
function blob(g, pts, [c1, c2], r, cell) {
  const path = () => { g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) { const [x, y] = pts[i]; const [a, b] = pts[i + 1]; g.quadraticCurveTo(x, y, (x + a) / 2, (y + b) / 2); } g.lineTo(...pts.at(-1)); g.closePath(); };
  const gr = g.createLinearGradient(0, pts[0][1], 0, pts.at(-1)[1]); gr.addColorStop(0, c1); gr.addColorStop(1, c2);
  g.lineJoin = 'round'; path(); g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); g.strokeStyle = NORI; g.lineWidth = 5.5; g.stroke(); g.fillStyle = gr; g.fill();
}
// 岩のマスを、となり同士つながった1つの形で描く
function rocks(g, L, sea, T, r) {
  const { cell } = L; const set = new Set(sea.rocks); const has = (x, y) => x >= 0 && x < W && y >= 0 && y < H && set.has(y * W + x);
  const jit = new Map(sea.rocks.map((c) => [c, Array.from({ length: 9 }, () => 0.42 + r() * 0.12)]));
  const shape = () => {
    g.beginPath();
    for (const c of sea.rocks) {
      const x = c % W; const y = Math.floor(c / W); const X = cx(L, x); const Y = cy(L, y); const j = jit.get(c);
      for (let i = 0; i <= 9; i++) { const a = (i / 9) * Math.PI * 2; const q = cell * j[i % 9]; const px = X + Math.cos(a) * q; const py = Y + Math.sin(a) * q * 0.96; if (i) g.lineTo(px, py); else g.moveTo(px, py); }
      g.closePath();
      if (has(x + 1, y)) g.rect(X, Y - cell * 0.36, cell, cell * 0.72);
      if (has(x, y + 1)) g.rect(X - cell * 0.36, Y, cell * 0.72, cell);
      if (y === H - 1) g.rect(X - cell * 0.4, Y, cell * 0.8, cell * 0.7);
    }
  };
  g.lineJoin = 'round';
  shape(); g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); shape(); g.strokeStyle = NORI; g.lineWidth = 5.5; g.stroke();
  const gr = g.createLinearGradient(0, L.y0, 0, L.y0 + H * cell); gr.addColorStop(0, T.rock[0]); gr.addColorStop(1, T.rock[1]);
  shape(); g.fillStyle = gr; g.fill('nonzero');
  g.save(); shape(); g.clip('nonzero');
  for (const c of sea.rocks) {
    const x = c % W; const y = Math.floor(c / W); const X = cx(L, x); const Y = cy(L, y); const open = !has(x, y - 1);
    g.fillStyle = 'rgba(255,255,255,.26)'; g.beginPath(); g.ellipse(X - cell * 0.12, Y - cell * 0.22, cell * 0.2, cell * 0.09, -0.4, 0, 7); g.fill();
    g.strokeStyle = 'rgba(26,31,61,.34)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(X + cell * (0.1 + r() * 0.1), Y - cell * 0.1); g.lineTo(X + cell * 0.2, Y + cell * 0.1); g.lineTo(X + cell * 0.08, Y + cell * 0.26); g.stroke();
    if (open) { g.fillStyle = T.weed[0]; g.beginPath(); for (let i = -3; i <= 3; i++) g.ellipse(X + i * cell * 0.13, Y - cell * (0.42 - Math.abs(i) * 0.02), cell * 0.1, cell * (0.08 + r() * 0.07), 0, 0, 7); g.fill(); g.fillStyle = T.weed[1]; g.beginPath(); g.ellipse(X + cell * 0.1, Y - cell * 0.4, cell * 0.06, cell * 0.05, 0, 0, 7); g.fill(); }
  }
  g.restore();
}
// 氷：投げられる穴だけ開いている
function ice(g, L, sea) {
  const { cell } = L; const y = L.sky; const h = Math.max(10, cell * 0.24);
  const seg = []; let from = L.sea.x - 20; for (const x of sea.holes) { seg.push([from, L.x0 + x * cell + cell * 0.08]); from = L.x0 + (x + 1) * cell - cell * 0.08; } seg.push([from, L.vw + 20]);
  for (const [a, b] of seg) { const p = () => { g.beginPath(); g.moveTo(a, y - h * 0.9); g.lineTo(b, y - h * 0.9); g.lineTo(b - 5, y + h * 0.7); for (let x = b - 5; x > a + 5; x -= cell * 0.34) g.lineTo(Math.max(a + 5, x - cell * 0.17), y + h * (0.6 + 0.5 * Math.abs(Math.sin(x)))); g.closePath(); }; g.lineJoin = 'round'; p(); g.strokeStyle = INK; g.lineWidth = 7; g.stroke(); g.strokeStyle = NORI; g.lineWidth = 4; g.stroke(); const gr = g.createLinearGradient(0, y - h, 0, y + h); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#a9dcf7'); g.fillStyle = gr; g.fill(); }
}
// 石垣と桟橋
function wall(g, L, S, r) {
  const q = L.wall; g.save(); g.beginPath(); g.rect(q.x, q.y - (L.stack ? 0 : 14), q.w, q.h + 14); g.clip();
  g.fillStyle = S.wall; g.fillRect(q.x, q.y - 14, q.w, q.h + 14);
  const s = L.small ? 44 : 74; let row = 0;
  for (let y = q.y - 6; y < q.y + q.h + s; y += s * 0.62, row++) for (let x = q.x - s + (row % 2) * s * 0.5 - r() * 8; x < q.x + q.w + s;) { const w = s * (0.8 + r() * 0.6); const j = () => (r() - 0.5) * s * 0.14; g.beginPath(); g.moveTo(x + 4 + j(), y + 4 + j()); g.lineTo(x + w - 4 + j(), y + 4 + j()); g.lineTo(x + w - 3 + j(), y + s * 0.58 + j()); g.lineTo(x + 3 + j(), y + s * 0.58 + j()); g.closePath(); g.fillStyle = `rgba(255,255,255,${0.035 + r() * 0.06})`; g.fill(); g.strokeStyle = 'rgba(255,253,244,.13)'; g.lineWidth = 2; g.lineJoin = 'round'; g.stroke(); x += w; }
  const v = g.createLinearGradient(0, q.y, 0, q.y + q.h); v.addColorStop(0, 'rgba(12,16,48,.06)'); v.addColorStop(1, 'rgba(12,16,48,.5)'); g.fillStyle = v; g.fillRect(q.x, q.y, q.w, q.h);
  g.restore();
  if (L.stack) { g.fillStyle = NORI; g.fillRect(0, q.y - 2, q.w, 4); return; }
  // 桟橋の板
  const y = q.y - 12; const th = Math.max(12, L.sky * 0.17); g.fillStyle = INK; g.fillRect(0, y - 3, q.w + 15, th + 6); g.fillStyle = NORI; g.fillRect(0, y - 1, q.w + 13, th + 2);
  for (let x = 0; x < q.w + 8; x += 46) { g.fillStyle = r() < 0.5 ? '#c98247' : '#b8703a'; g.fillRect(x, y + 2, 44, th - 4); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x + 2, y + 3, 40, 2.4); g.fillStyle = INK; g.beginPath(); g.arc(x + 7, y + th / 2 + 1, 1.7, 0, 7); g.arc(x + 37, y + th / 2 + 1, 1.7, 0, 7); g.fill(); }
  g.fillStyle = INK; g.fillRect(q.w - 5, q.y, 5, q.h); g.fillStyle = NORI; g.fillRect(q.w - 2, q.y, 3.4, q.h);
}
