// 海の場面を描く。V … 画面の今（main.js が持つ）。決まりは持たない：出すのは、心臓部の state をつないだ物だけ。
import { W, H, bites, eats, far, at, nearRock, DIRS } from '../core/sim.js';
import { FISH, WEIGHT } from '../core/fish.js';
import { GIFT, BOSS } from '../core/seas.js';
import { cx, cy } from './layout.js';
import { drawFish, LEN, BOSSLEN } from './sprites.js';
import { TIP } from './props.js';
import { kg } from './format.js';

const INK = '#1a1f3d'; const NORI = '#fffdf4'; const SHU = '#e8372c'; const KI = '#ffc81f'; const MID = '#1f9d63';
export const HEAD = '"Potta One", "Hiragino Maru Gothic ProN", "Yu Gothic UI", sans-serif';
const BODY = '"MPLUS R", "Hiragino Maru Gothic ProN", "Yu Gothic UI", sans-serif';
// 染め抜きの文字：墨 → 白 → 色
export function dyed(g, text, x, y, size, fill, { font = HEAD, align = 'center', w = 0.2, weight = '' } = {}) {
  g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.strokeStyle = INK; g.lineWidth = size * (w + 0.13); g.strokeText(text, x, y + size * 0.03); g.strokeStyle = NORI; for (const k of [0.3, 0.6, 1]) { g.lineWidth = size * w * k; g.strokeText(text, x, y); } g.fillStyle = fill; g.fillText(text, x, y);
}
const lerp = (a, b, k) => a + (b - a) * k; const ease = (k) => 1 - (1 - k) * (1 - k);
export const fat = (f) => 1 + Math.min(0.34, Math.log2(f.w / WEIGHT[FISH[f.sp].size]) * 0.1);
export const tipLen = (id, cell) => cell * (id === 'bait' ? 0.62 : LEN[FISH[id].size]);

// 魚の印：食いつく＝赤い星形、食える＝緑の丸、ほか＝藍の丸
export function badge(g, x, y, r, n, kind) {
  g.save(); g.translate(x, y); g.beginPath();
  if (kind === 'bite') { for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2 - Math.PI / 2; const q = i % 2 ? r * 1.02 : r * 1.4; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); } else g.arc(0, 0, r * 1.05, 0, 7);
  g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = r * 0.62; g.stroke(); g.strokeStyle = NORI; g.lineWidth = r * 0.36; g.stroke(); g.fillStyle = kind === 'bite' ? SHU : kind === 'eat' ? MID : '#39508f'; g.fill();
  g.fillStyle = '#fff'; g.font = `${Math.round(r * 1.7)}px ${HEAD}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 0, r * 0.08); g.restore();
}
const chevron = (g, x, y, s, a, c) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(-s * 0.5, -s); g.lineTo(s * 0.6, 0); g.lineTo(-s * 0.5, s); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = s * 1.1; g.stroke(); g.strokeStyle = c; g.lineWidth = s * 0.62; g.stroke(); g.restore(); };

// 魚の今の場所（a → b の途中 k）。食われた魚は、その出来事の場所まで動いてから消える
function where(V) {
  const { a, b, k } = V; const out = []; const gone = V.show.gone;
  const nextPos = new Map(b.fish.map((f) => [f.id, f]));
  for (const f of a.fish) {
    const n = nextPos.get(f.id); const e = n ? null : b.ev.find((q) => q.id === f.id && (q.k === 'bite' || q.k === 'eat' || q.k === 'wild'));
    if (!n && (gone.has(f.id) || !e)) continue;
    let tx = n ? n.x : e.fx ?? e.x; const ty = n ? n.y : e.fy ?? e.y;
    if (a.env.wrap && Math.abs(tx - f.x) > W / 2) tx += tx > f.x ? -W : W;
    const x = lerp(f.x, tx, ease(k)); const y = lerp(f.y, ty, ease(k)); const q = { f: n && k > 0.5 ? n : f, x, y, on: n ? n.on : 1, moving: k > 0 && k < 1 };
    if (V.lunge && V.lunge.id === f.id) { const z = V.lunge.k * V.lunge.k; q.x = lerp(x, V.lunge.x, z); q.y = lerp(y, V.lunge.y, z); q.on = 1; q.moving = true; }
    out.push(q); if (a.env.wrap && (x < 0 || x > W - 1)) out.push({ ...q, x: x < 0 ? x + W : x - W });
  }
  return out;
}

export function drawSea(g, V, t) {
  const { L, P } = V; const { cell } = L; const s = V.b; const sea = s.env; const fishing = V.mode === 'fish' || V.mode === 'watch';
  g.save(); g.beginPath(); g.rect(L.sea.x, 0, L.sea.w, L.sea.bottom); g.clip();
  light(g, L, t);
  if (sea.flow) flows(g, L, sea.flow, t);
  if (sea.wrap) swirl(g, L, t);
  if (sea.deep) for (const [y, m] of [[3, '+0.5'], [6, '+1']]) { const yy = L.y0 + y * cell; g.strokeStyle = 'rgba(255,253,244,.6)'; g.setLineDash([3, 9]); g.lineWidth = 2.4; g.beginPath(); g.moveTo(L.x0, yy); g.lineTo(L.x0 + W * cell, yy); g.stroke(); g.setLineDash([]); dyed(g, `倍率 ${m}`, L.x0 + W * cell - 4, yy + cell * 0.2, Math.max(12, cell * 0.25), KI, { align: 'right' }); }
  // マスの目印。竿の力・潮どきで倍率が足される場所（水面・底・岩のとなり）は、金の点
  const gold = (x, y) => (P.on.top && y <= 1) || (P.on.bottom && y >= H - 3) || (P.on.rock && nearRock({ x, y, rock: s.rock, env: sea }));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!s.rock[at(x, y)]) { const on = gold(x, y); if (on) { g.fillStyle = 'rgba(26,31,61,.5)'; g.beginPath(); g.arc(cx(L, x), cy(L, y), cell * 0.085, 0, 7); g.fill(); } g.fillStyle = on ? KI : 'rgba(255,253,244,.3)'; g.beginPath(); g.arc(cx(L, x), cy(L, y), on ? cell * 0.058 : Math.max(1.3, cell * 0.035), 0, 7); g.fill(); }
  // 主
  const gone = V.mode === 'land' ? s.caught : null; for (const b of s.boss) if (!b.done && b.id !== gone) boss(g, V, b, t);
  // 見立ての道
  if (V.ghost?.length) { g.save(); g.strokeStyle = KI; g.lineWidth = Math.max(4, cell * 0.11); g.lineCap = 'round'; g.setLineDash([0.1, cell * 0.25]); g.lineDashOffset = -t * 0.02; g.beginPath(); V.ghost.forEach((p, i) => { const [x, y] = [cx(L, p.x), Math.max(L.y0 - 4, cy(L, p.y))]; if (i && Math.abs(p.x - V.ghost[i - 1].x) <= 1) g.lineTo(x, y); else g.moveTo(x, y); }); g.strokeStyle = INK; g.lineWidth += 5; g.stroke(); g.strokeStyle = KI; g.lineWidth -= 5; g.stroke(); g.restore(); const e = V.ghost.at(-1); ring(g, cx(L, e.x), cy(L, e.y), cell * (0.46 + Math.sin(t * 0.008) * 0.05), KI); }
  if (V.plan?.length && V.mode !== 'watch') { g.fillStyle = NORI; for (const p of V.plan) { g.beginPath(); g.arc(cx(L, p.x), cy(L, p.y), cell * 0.075, 0, 7); g.fill(); } }
  if (V.mode === 'aim' && V.aimX != null) { const x = cx(L, V.aimX); const q = g.createLinearGradient(0, L.y0, 0, L.y0 + cell * 5); q.addColorStop(0, 'rgba(255,253,244,.42)'); q.addColorStop(1, 'rgba(255,253,244,0)'); g.fillStyle = q; g.fillRect(x - cell * 0.46, L.y0, cell * 0.92, cell * 5); }
  if (V.mode === 'aim' && sea.holes) for (const h of sea.holes) chevron(g, cx(L, h), L.y0 + cell * (0.12 + Math.sin(t * 0.006) * 0.06), cell * 0.13, Math.PI / 2, KI);
  // 魚（大きい物から）
  const list = where(V).sort((p, q) => FISH[q.f.sp].size - FISH[p.f.sp].size); const size = V.show.size; const live = fishing || V.mode === 'aim';
  const kindOf = (z) => (!live ? '' : bites(z, size, P) ? 'bite' : eats(size, z) ? 'eat' : '');
  for (const q of list) if (kindOf(FISH[q.f.sp].size) === 'bite') { const F = FISH[q.f.sp]; const r = cell * (0.5 + LEN[F.size] * 0.14) * (1 + Math.sin(t * 0.007 + q.f.id) * 0.05); const x = cx(L, q.x); const y = cy(L, q.y); const gr = g.createRadialGradient(x, y, r * 0.2, x, y, r * 1.25); gr.addColorStop(0, 'rgba(255,90,60,.85)'); gr.addColorStop(0.62, 'rgba(232,55,44,.5)'); gr.addColorStop(1, 'rgba(232,55,44,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 1.25, 0, 7); g.fill(); }
  for (const q of list) { const F = FISH[q.f.sp]; const kd = kindOf(F.size); drawFish(g, F.id, cx(L, q.x), cy(L, q.y) + Math.sin(t * 0.003 + q.f.id) * cell * 0.03, cell * LEN[F.size] * fat(q.f), q.f.dx, t, { seed: q.f.id, fast: q.on === 1 || q.moving, alpha: live && !kd ? 0.88 : 1 }); }
  // 糸
  if (V.mode !== 'aim' && V.mode !== 'land') rope(g, V, t);
  for (const b of s.boss) if (!b.done && b.id !== gone) bossTag(g, V, b, t);
  // 印と、次に泳ぐ向き
  if (live) for (const q of list) {
    const F = FISH[q.f.sp]; const x = cx(L, q.x); const y = cy(L, q.y); const kd = kindOf(F.size); const r = Math.max(6.5, cell * 0.135);
    if (q.on !== 1 && F.move !== 's' && !q.moving) { const vx = F.move === 'v' ? 0 : q.f.dx; const vy = F.move === 'h' ? 0 : q.f.dy; const an = Math.atan2(vy, vx); const d = cell * (0.44 + (vx && !vy ? LEN[F.size] * 0.16 : 0.04)); for (let i = 0; i < F.speed; i++) chevron(g, x + Math.cos(an) * (d + i * cell * 0.13), y + Math.sin(an) * (d + i * cell * 0.13), Math.max(3.2, cell * 0.075), an, NORI); }
    badge(g, x + cell * 0.3, y + cell * 0.31, r, F.size, kd);
    if (q.on === 1 && fishing) dyed(g, '!', x - cell * 0.3, y - cell * 0.34 + Math.sin(t * 0.02) * 2, cell * 0.46, SHU); else if (q.on === 3 && fishing) dyed(g, '!', x - cell * 0.3, y - cell * 0.32, cell * 0.36, '#8a90a8'); // 灰色 … 気づいたが、来られない
  }
  if (V.mode !== 'aim' && V.mode !== 'land') hook(g, V, t);
  if (V.pick && live) { ring(g, cx(L, V.pick.x), cy(L, V.pick.y), cell * 0.52, NORI); }
  g.restore();
  boat(g, V, t);
}
const ring = (g, x, y, r, c) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = INK; g.lineWidth = 6; g.stroke(); g.strokeStyle = c; g.lineWidth = 3; g.stroke(); };

export const hookAt = (V) => { const { a, b, k } = V; const pts = [{ x: a.x, y: a.y }, ...b.path.slice(a.path.length).map((c) => ({ x: c % W, y: Math.floor(c / W) }))]; const q = ease(k) * (pts.length - 1); const i = Math.min(pts.length - 2, Math.floor(q)); if (pts.length < 2) return pts[0]; let dx = pts[i + 1].x - pts[i].x; if (Math.abs(dx) > W / 2) dx += dx > 0 ? -W : W; return { x: pts[i].x + dx * (q - i), y: lerp(pts[i].y, pts[i + 1].y, q - i), n: i }; };
export const tipScreen = (L, x) => ({ x: cx(L, x), y: L.sky - boatScale(L) * 100 });
const boatScale = (L) => Math.min(L.sky * (L.stack ? 0.005 : 0.0066), L.cell * 0.0145, 0.92);
function rope(g, V, t) {
  const { L } = V; const p = hookAt(V); const n0 = V.a.path.length + (p.n ?? 0); const pts = V.b.path.slice(0, n0).map((c) => ({ x: c % W, y: Math.floor(c / W) })); pts.push(p);
  const top = { x: cx(L, V.a.path.length ? V.b.path[0] % W : p.x), y: L.sky - boatScale(L) * 72 };
  const run = () => { g.beginPath(); g.moveTo(top.x, top.y); let last = null; for (const q of pts) { const x = cx(L, q.x); const y = q.y < 0 ? L.sky - 4 : cy(L, q.y); if (last && Math.abs(last.x - q.x) > 2) { const side = last.x > q.x ? 1 : -1; g.lineTo(cx(L, last.x) + side * L.cell * 0.6, y); g.moveTo(x - side * L.cell * 0.6, y); } g.lineTo(x, y); last = q; } };
  g.save(); g.lineJoin = g.lineCap = 'round'; const w = Math.max(3, L.cell * 0.075); run(); g.strokeStyle = INK; g.lineWidth = w + 5; g.stroke(); run(); g.strokeStyle = NORI; g.lineWidth = w; g.stroke(); run(); g.strokeStyle = SHU; g.setLineDash([w * 1.2, w * 2.6]); g.lineDashOffset = -t * 0.004; g.lineWidth = w * 0.72; g.stroke(); g.restore();
}
function hook(g, V, t) {
  const { L, show } = V; const p = hookAt(V); const x = cx(L, p.x); const y = (p.y < 0 ? lerp(L.sky - L.cell * 0.2, cy(L, 0), p.y + 1) : cy(L, p.y)); const len = tipLen(show.tip, L.cell);
  const r = L.cell * (0.42 + show.size * 0.05); const gr = g.createRadialGradient(x, y, r * 0.2, x, y, r * 1.4); gr.addColorStop(0, 'rgba(255,226,90,.95)'); gr.addColorStop(1, 'rgba(255,226,90,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 1.4, 0, 7); g.fill();
  drawFish(g, show.tip, x, y, len, V.dir ?? 1, t, { sq: V.squash ?? 0, fast: true });
  // 大きさと、残りの糸
  const r2 = Math.max(8, L.cell * 0.17); const ln = V.b.line + (V.b.free ?? 0); const low = V.b.line <= 2;
  if (show.size) badge(g, x + L.cell * 0.34, y + L.cell * 0.33, r2, show.size, 'eat2');
  dyed(g, `糸${ln}`, x, y - L.cell * (0.5 + show.size * 0.045), Math.max(13, L.cell * 0.3), low ? SHU : '#1c4fb0');
}
function boat(g, V, t) {
  const { L } = V; const k = boatScale(L); const x = cx(L, V.boatX); const bob = Math.sin(t * 0.0022) * 3 * k; const y = L.sky - 34 * k + bob; const f = V.boatX < 1.6 && L.stack ? -1 : 1;
  g.save(); g.translate(x - TIP.x * k * f, y); g.rotate(Math.sin(t * 0.0017) * 0.02 + (V.pull ?? 0)); drawFish(g, 'boat', 0, 0, 100 * k, f, 0); g.restore();
  if (V.mode === 'aim') { const p = { x, y: y + TIP.y * k }; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x, L.sky - 6 * k); g.stroke(); g.strokeStyle = NORI; g.lineWidth = 2; g.stroke(); drawFish(g, 'bait', p.x, L.sky - 6 * k, Math.max(24, L.cell * 0.55), 1, t); }
}
function light(g, L, t) {
  g.save(); g.globalAlpha = 0.1; g.fillStyle = '#fff';
  for (let i = 0; i < 6; i++) { const x = L.sea.x + ((i + 0.5) / 6) * L.sea.w + Math.sin(t * 0.0003 + i * 2) * 40; const w = 16 + (i % 3) * 16; g.beginPath(); g.moveTo(x - w * 0.4, L.sky); g.lineTo(x + w * 0.4, L.sky); g.lineTo(x + w * 1.6 - 60, L.sea.bottom); g.lineTo(x - w * 1.6 - 60, L.sea.bottom); g.fill(); }
  g.restore();
  // 水面
  for (const [a, c, w] of [[0, INK, 9], [0, NORI, 5]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let x = L.sea.x - 10; x <= L.vw + 10; x += 9) { const y = L.sky + Math.sin(x * 0.05 + t * 0.0016) * 3 + Math.sin(x * 0.021 - t * 0.001) * 2 + a; if (x < L.sea.x) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke(); }
  // あわ
  for (let i = 0; i < 16; i++) { const q = ((t * 0.00005 * (1 + (i % 4) * 0.4) + i * 0.137) % 1); const x = L.sea.x + ((i * 0.6180339) % 1) * L.sea.w + Math.sin(t * 0.002 + i) * 6; const y = L.sea.bottom - q * (L.sea.bottom - L.sky - 8); const r = 2 + (i % 4) * 1.5; g.strokeStyle = 'rgba(255,255,255,.62)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
}
function flows(g, L, flow, t) {
  const A = { R: 0, D: Math.PI / 2, L: Math.PI, U: -Math.PI / 2 };
  for (const [c, d] of Object.entries(flow)) { const x = cx(L, c % W); const y = cy(L, Math.floor(c / W)); const k = L.cell; g.save(); g.translate(x, y); g.rotate(A[d]); g.fillStyle = 'rgba(255,253,244,.3)'; g.fillRect(-k / 2 - 0.5, -k * 0.4, k + 1, k * 0.8); g.beginPath(); g.rect(-k / 2 - 0.5, -k * 0.4, k + 1, k * 0.8); g.clip(); for (let i = -1; i < 3; i++) { const q = ((t * 0.0011 + i / 2) % 1.5) * k - k * 0.75; g.beginPath(); g.moveTo(q - k * 0.12, -k * 0.24); g.lineTo(q + k * 0.12, 0); g.lineTo(q - k * 0.12, k * 0.24); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = 'rgba(255,253,244,.95)'; g.lineWidth = k * 0.1; g.stroke(); } g.restore(); }
}
function swirl(g, L, t) {
  for (const side of [0, 1]) { const x = side ? L.x0 + W * L.cell : L.x0; const o = side ? 1 : -1; for (let y = 0; y < H; y++) { const q = (t * 0.001 + y * 0.31) % 1; chevron(g, x + o * (3 + q * 8), cy(L, y), Math.max(4, L.cell * 0.1), side ? 0 : Math.PI, `rgba(255,253,244,${1 - q * 0.6})`); } }
}
function boss(g, V, b, t) {
  const { L, show } = V; const { cell } = L; const w = show.w; const ok = V.mode === 'fish' && w >= b.need; const near = V.mode === 'fish' && far(V.b.env, V.b.x, V.b.y, b.x, b.y) <= 3;
  const x = cx(L, b.x) + (ok ? Math.sin(t * 0.03) * 2 : 0); const y = cy(L, b.y) + Math.sin(t * 0.0014 + b.x) * 2; const dir = b.x < W / 2 ? 1 : -1;
  const r = cell * 0.95; const gr = g.createRadialGradient(x, y, cell * 0.1, x, y, r); gr.addColorStop(0, ok ? 'rgba(255,224,60,1)' : 'rgba(26,31,61,.72)'); gr.addColorStop(0.7, ok ? 'rgba(255,200,31,.6)' : 'rgba(26,31,61,.4)'); gr.addColorStop(1, 'rgba(26,31,61,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  drawFish(g, b.id, x, y, cell * BOSSLEN * (near ? 1.08 : 1), dir, t);
}
// 札：いる重さ（魚より手前に描く）
function bossTag(g, V, b, t) {
  const { L, show } = V; const { cell } = L; const ok = V.mode === 'fish' && show.w >= b.need; const x = cx(L, b.x); const y = cy(L, b.y) + Math.sin(t * 0.0014 + b.x) * 2;
  const size = Math.max(11.5, cell * 0.25); const text = `${kg(b.need)}kg`; g.font = `${size}px ${HEAD}`; const tw = g.measureText(text).width + size * 0.9; const ty = y - cell * 0.86; const tx = Math.max(L.sea.x + tw / 2 + 4, Math.min(L.vw - tw / 2 - 4, x));
  g.fillStyle = INK; g.fillRect(tx - tw / 2 - 3, ty - size * 0.78 - 3, tw + 6, size * 1.5 + 6); g.fillStyle = ok ? KI : NORI; g.fillRect(tx - tw / 2, ty - size * 0.78, tw, size * 1.5); g.fillStyle = ok ? SHU : INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, tx, ty);
}
export const giftText = (id) => GIFT[BOSS[id].gift].name;

// 飛びちる物と数字
export function fxDraw(g, V, dt) {
  const keep = [];
  for (const p of V.fx) {
    p.t += dt; if (p.t < 0) { keep.push(p); continue; } if (p.t > p.d) continue; keep.push(p); const k = p.t / p.d;
    if (p.k === 'ring') { g.beginPath(); g.arc(p.x, p.y, p.r * (0.3 + ease(k)), 0, 7); g.strokeStyle = p.c; g.globalAlpha = 1 - k; g.lineWidth = p.r * 0.22 * (1 - k) + 1; g.stroke(); g.globalAlpha = 1; } else if (p.k === 'burst') { // 日の出の光
      g.save(); g.translate(p.x, p.y); g.rotate(p.a + k * 0.3); g.globalAlpha = 1 - k * k; const R = p.r * (0.5 + ease(k)); for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? p.c : NORI; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, (i / 12) * 6.283, ((i + 0.55) / 12) * 6.283); g.fill(); } g.restore();
    } else if (p.k === 'drop') { const x = p.x + p.vx * p.t; const y = p.y + p.vy * p.t + 0.0006 * p.t * p.t * (p.g ?? 1); g.globalAlpha = 1 - k * k; g.fillStyle = INK; g.beginPath(); g.arc(x, y, p.r + 1.6, 0, 7); g.fill(); g.fillStyle = p.c; g.beginPath(); g.arc(x, y, p.r, 0, 7); g.fill(); g.globalAlpha = 1; } else if (p.k === 'text') { const z = k < 0.16 ? 1.7 - (k / 0.16) * 0.7 : 1; g.save(); g.globalAlpha = k > 0.75 ? (1 - k) * 4 : 1; g.translate(p.x, p.y - ease(k) * (p.up ?? 26)); g.scale(z, z); g.rotate(p.a ?? 0); dyed(g, p.text, 0, 0, p.size, p.c); g.restore(); } else if (p.k === 'fish') { const q = p.path(k); drawFish(g, p.id, q.x, q.y, p.len * (q.s ?? 1), p.dir ?? 1, p.t, { rot: q.r ?? 0, fast: true, sq: q.sq ?? 0 }); }
  }
  V.fx = keep;
}
export function splash(V, x, y, n, c, pow = 1) { for (let i = 0; i < n; i++) { const a = -Math.PI * (0.1 + 0.8 * Math.random()); const v = (0.1 + Math.random() * 0.24) * pow; V.fx.push({ k: 'drop', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 2 + Math.random() * 4 * pow, c: Array.isArray(c) ? c[i % c.length] : c, t: 0, d: 480 + Math.random() * 380 }); } }
export { DIRS };
