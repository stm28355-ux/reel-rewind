// 大漁旗。1枚の絵を作り、縦に細く切って、波の形にずらして はためかせる。
import { rays, seigaiha } from './paint.js';
import { dyed } from './view.js';
import { image, boxOf } from './sprites.js';

const INK = '#1a1f3d'; const NORI = '#fffdf4';
const put = (g, id, x, y, len, rot = 0, flip = 1) => { const im = image(id); if (!im) return; const s = (len * boxOf(id)) / 100; g.save(); g.translate(x, y); g.rotate(rot); g.scale(flip, 1); g.drawImage(im, -s / 2, -s / 2, s, s); g.restore(); };
const swell = (g, w, y, a, l, ph, h, c) => { const p = () => { g.beginPath(); g.moveTo(-20, h + 20); for (let x = -20; x <= w + 20; x += 6) { const k = (x / l + ph) % 1; g.lineTo(x, y - Math.abs(Math.sin((x / l + ph) * Math.PI)) * a + (k > 0.5 ? 0 : 0)); } g.lineTo(w + 20, h + 20); g.closePath(); }; g.lineJoin = 'round'; p(); g.strokeStyle = INK; g.lineWidth = 12; g.stroke(); g.strokeStyle = NORI; g.lineWidth = 7; g.stroke(); g.fillStyle = c; g.fill(); };

// kind … 'title'（題名）／'result'（1日の終わり。win で色が変わる）
export function makeFlag(w, h, dpr, kind, { win = false } = {}) {
  const c = document.createElement('canvas'); c.width = w * dpr; c.height = h * dpr; const g = c.getContext('2d'); g.scale(dpr, dpr); const tall = h > w * 1.05; const u = Math.min(w, h * (tall ? 0.62 : 1.5));
  if (kind === 'title') {
    const sx = tall ? w * 0.5 : w * 0.66; const sy = tall ? h * 0.56 : h * 0.6;
    g.fillStyle = '#ffc81f'; g.fillRect(0, 0, w, h); rays(g, sx, sy, Math.hypot(w, h), '#ffc81f', '#e8372c', 20, 0.08);
    const r = Math.min(w, h) * (tall ? 0.4 : 0.36); g.fillStyle = INK; g.beginPath(); g.arc(sx, sy, r + 12, 0, 7); g.fill(); g.fillStyle = NORI; g.beginPath(); g.arc(sx, sy, r + 8, 0, 7); g.fill(); const sg = g.createRadialGradient(sx, sy, r * 0.2, sx, sy, r); sg.addColorStop(0, '#ff7a2a'); sg.addColorStop(1, '#e8372c'); g.fillStyle = sg; g.beginPath(); g.arc(sx, sy, r, 0, 7); g.fill();
    swell(g, w, h * 0.83, h * 0.07, w * (tall ? 0.24 : 0.12), 0.1, h, '#58b7e8'); swell(g, w, h * 0.9, h * 0.07, w * (tall ? 0.28 : 0.14), 0.55, h, '#1c4fb0'); seigaiha(g, 0, h * 0.86, w, h * 0.14, u * 0.05, '#fff', 0.2);
    // だんだん大きくなる食いつき：えび → あじ → たい → ぶり → くじら
    if (tall) { put(g, 'kujira', w * 0.6, h * 0.67, w * 0.74, -0.16, -1); put(g, 'buri', w * 0.36, h * 0.56, w * 0.44, -0.35, -1); put(g, 'tai', w * 0.66, h * 0.485, w * 0.27, 0.35, 1); put(g, 'aji', w * 0.42, h * 0.44, w * 0.17, -0.2, -1); put(g, 'bait', w * 0.24, h * 0.415, w * 0.1); } else { put(g, 'kujira', w * 0.79, h * 0.63, w * 0.34, -0.12, -1); put(g, 'buri', w * 0.56, h * 0.7, w * 0.19, 0.1, -1); put(g, 'tai', w * 0.42, h * 0.68, w * 0.12, 0.06, -1); put(g, 'aji', w * 0.32, h * 0.7, w * 0.078, 0.04, -1); put(g, 'bait', w * 0.255, h * 0.69, w * 0.045); }
    const s = tall ? w * 0.2 : Math.min(w * 0.115, h * 0.21);
    if (tall) { dyed(g, 'Reel', w * 0.36, h * 0.135, s, '#1c4fb0', { w: 0.3 }); dyed(g, 'Rewind', w * 0.55, h * 0.135 + s * 1.06, s, '#e8372c', { w: 0.3 }); dyed(g, 'えびで主を釣る', w * 0.5, h * 0.135 + s * 2.1, s * 0.48, INK, { w: 0.3 }); } else { dyed(g, 'Reel', w * 0.2, h * 0.19, s, '#1c4fb0', { w: 0.3 }); dyed(g, 'Rewind', w * 0.3, h * 0.19 + s * 1.05, s, '#e8372c', { w: 0.3 }); dyed(g, 'えびで主を釣る', w * 0.255, h * 0.19 + s * 2, s * 0.42, INK, { w: 0.3 }); }
  } else {
    const a = win ? '#ffc81f' : '#58b7e8'; const b = win ? '#e8372c' : '#1c4fb0'; g.fillStyle = a; g.fillRect(0, 0, w, h); rays(g, w * 0.5, h * 1.05, Math.hypot(w, h) * 1.1, a, b, 26, 0.05);
    swell(g, w, h * 0.93, h * 0.05, w * (tall ? 0.24 : 0.1), 0.2, h, win ? '#1c4fb0' : '#e8372c'); seigaiha(g, 0, h * 0.93, w, h * 0.08, u * 0.05, '#fff', 0.25);
  }
  // ぬいしろ
  g.strokeStyle = INK; g.lineWidth = 16; g.strokeRect(0, 0, w, h); g.strokeStyle = NORI; g.lineWidth = 10; g.strokeRect(2, 2, w - 4, h - 4);
  return c;
}
// lift … 0 で広がり、1 で上へ引き上げられて見えなくなる
export function drawFlag(g, c, w, h, t, lift = 0) {
  const n = Math.round(w / 5); const r = c.width / w; const y0 = -(h * 1.15) * lift * lift; const amp = Math.min(16, h * 0.022) * (1 + lift * 3);
  for (let i = 0; i < n; i++) { const k = i / n; const xa = Math.floor(k * w); const dw = Math.floor(((i + 1) / n) * w) - xa; const ph = k * 7.5 - t * 0.0022; const y = y0 + Math.sin(ph) * amp * (0.25 + k * 0.9); g.drawImage(c, xa * r, 0, dw * r, c.height, xa, y - 8, dw, h + 16); const s = Math.cos(ph) * (0.25 + k * 0.9); g.fillStyle = s > 0 ? `rgba(255,255,255,${0.13 * s})` : `rgba(20,20,60,${-0.2 * s})`; g.fillRect(xa, y - 8, dw, h + 16); }
}
