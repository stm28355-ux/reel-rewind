// 釣りの場面の進行：投げる → 動かす（時が進む）→ 巻く（時が戻る）→ 上げる → 竿に付ける。
import { W, H, cast, step, why, at, inside, DIRS, bites, eats, far } from '../core/sim.js';
import { FISH } from '../core/fish.js';
import { POWER } from '../core/rod.js';
import { BOSS, GIFT } from '../core/seas.js';
import { rulesOf, land, fit, isOver, refresh, drop, digits, stuck } from '../core/game.js';
import { search, toBoss } from '../core/bot.js';
import { HOURS, TIMES, hourOf, phaseOf } from '../core/hours.js';
import { cx, cy } from './layout.js';
import { splash, hookAt, tipLen } from './view.js';
import { LEN } from './sprites.js';
import { kg, mul } from './format.js';
import { play as sound } from './audio.js';
import { note } from './playlog.js';

export const V = { mode: 'idle', fx: [], k: 1, a: null, b: null, show: null, boatX: 4, aimX: 4, L: null, shake: 0, dir: 1 };
export const G = { d: null, P: null, st: [], moves: '', prev: null, pending: null, master: null, msg: null, first: false };
// 倍率が足された わけ
const WHY = { top: '水面', bottom: '底', rock: '岩', straight: 'まっすぐ', wait: '待ち', big: '大物', combo: '続けて', jump: '3つ上', blood: 'におい', deep: '深い', same: '同じ大きさ' };
let hooks = { change() {}, over() {}, record() {}, save() {}, first: () => false };
export const onPlay = (h) => { hooks = { ...hooks, ...h }; };

const CALM = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
let segs = []; let seg = null; let queue = []; let target = null; let holding = false; let timers = []; let speed = 1;
const later = (ms, fn) => timers.push({ ms, fn });
export const busy = () => !!seg || !!V.back || segs.length > 0 || timers.length > 0;
export const waiting = () => busy() || queue.length > 0 || !!target;
export const setPace = (x) => { speed = x; };
export const cur = () => G.st.at(-1);

const showOf = (s) => ({ tip: s.tip, size: s.size, w: s.w, gone: new Set() });
function idle(s) { V.a = V.b = s; V.k = 1; V.show = showOf(s); V.lunge = null; V.squash = 0; V.plan = null; }
function clear() { segs = []; seg = null; queue = []; target = null; timers = []; V.fx = []; V.ghost = null; V.lunge = null; V.pull = 0; }

export function openDay(d, { first = false } = {}) { clear(); G.d = d; G.first = first; G.prev = null; G.master = null; G.pending = null; G.msg = null; G.tip = null; G.at = null; G.told = new Set(); V.P = G.P = rulesOf(d); V.aimX = V.boatX = d.world.holes ? d.world.holes[1] : 4; aim(); }
export function aim() {
  G.st = []; G.moves = ''; G.lifting = false; G.sure = false; V.mode = 'aim'; V.info = null; V.pick = null; V.P = G.P = rulesOf(G.d); V.ghost = null; idle(cast(G.d.world, V.aimX, G.P));
  if (G.first && G.d.n === 0) guide(true);
  hooks.change();
}
export const validX = (x) => { const h = G.d.world.holes; const q = Math.max(0, Math.min(W - 1, x)); return h ? h.reduce((a, b) => (Math.abs(b - q) < Math.abs(a - q) ? b : a)) : q; };
export function setAim(x) { const q = validX(x); if (q === V.aimX) return; G.sure = false; V.aimX = q; sound('tick'); idle(cast(G.d.world, q, G.P)); }

// ---- 動かす ----
export function throwIn() {
  if (V.mode !== 'aim' || busy()) return false; G.sure = false; if (why(cast(G.d.world, V.aimX, G.P), 'D', G.P) === '魚がどかない') { say('すぐ下に 大きい魚がいる。別の列から投げよう', 'bad'); sound('no'); return false; } G.msg = null;
  G.st = [cast(G.d.world, V.aimX, G.P)]; G.moves = ''; V.mode = 'fish'; idle(G.st[0]); sound('throw'); splash(V, cx(V.L, V.aimX), V.L.sky, 8, ['#fffdf4', '#8fdcff']); note('盤', `投げる:${V.aimX}`); hooks.change(); return true;
}
export function push(m) { if (V.mode === 'aim') { if (m === 'L' || m === 'R') setAim(nextCol(m === 'L' ? -1 : 1)); else if (m === 'D' && throwIn()) queue.push('D'); return; } if (V.mode === 'fish' && queue.length < 2) { target = null; queue.push(m); } }
const nextCol = (d) => { const h = G.d.world.holes; if (!h) return V.aimX + d; const i = h.indexOf(V.aimX) + d; return h[Math.max(0, Math.min(h.length - 1, i))]; };

function doMove(m) {
  const s = cur(); const n = step(s, m, G.P);
  if (!n) { const r = why(s, m, G.P); target = null; queue = []; say(r === '糸が足りない' ? '糸がない。「上げる」か「巻く」' : r === '岩' ? '岩は通れない' : r === '自分の糸' ? '自分の糸は、またげない' : r === '主' ? '主のとなりまで行けばいい' : r === '魚がどかない' ? '大きすぎる魚は、どかせない' : r === '氷' ? '氷の穴から投げる' : r === '海の外' ? 'そこから先は、海の外' : r, 'bad'); sound('no'); V.squash = -0.12; return false; }
  G.st.push(n); G.moves += m; G.msg = null; V.ghost = V.ghost?.length > 2 && V.ghost[1].x === n.x && V.ghost[1].y === n.y ? V.ghost.slice(1) : null; run(s, n); return true;
}
function run(a, b) {
  V.a = a; V.b = b; V.k = 0; V.show = showOf(a); if (b.x !== a.x && Math.abs(b.x - a.x) === 1) V.dir = Math.sign(b.x - a.x);
  const fl = b.ev.filter((e) => e.k === 'flow').length; const hard = b.ev.some((e) => e.k === 'bite');
  segs = [{ k: 'move', d: (hard ? 130 : 112) + fl * 70 }]; if (fl) sound('flow'); else sound(b.path.length > a.path.length ? 'tick' : 'wait');
  let n = 0; for (const e of b.ev) { if (e.k === 'bite') segs.push({ k: 'bite', e, d: Math.max(190, 330 - n++ * 34), n }); else if (e.k === 'eat') segs.push({ k: 'eat', e, d: 120 }); else if (e.k === 'boss') segs.push({ k: 'boss', e, d: 900 }); else if (e.k === 'small') segs.push({ k: 'small', e, d: 60 }); }
  next();
}
function next() {
  if (seg) end(seg);
  seg = segs.shift() ?? null; if (seg) { seg.t = 0; return; }
  if (V.mode === 'fish') { const s = cur(); idle(s); if (s.caught) { bossLand(s); return; } for (const f of s.fish) if (f.wall) wallHit(s, f); if (s.ev.some((e) => e.k === 'eat')) G.ate = true; hooks.change(); } else if (V.mode === 'watch') idle(V.b);
}
// 糸が、来ようとした魚をさえぎった所
function wallHit(s, f) { const { L } = V; G.walled = true; const ax = Math.sign(s.x - f.x); const ay = Math.sign(s.y - f.y); const side = Math.abs(s.x - f.x) >= Math.abs(s.y - f.y); const x = cx(L, f.x) + (side ? ax * L.cell * 0.6 : 0); const y = cy(L, f.y) + (side ? 0 : ay * L.cell * 0.6); V.fx.push({ k: 'ring', x, y, r: L.cell * 0.5, c: '#fffdf4', t: 0, d: 320 }); if ((G.walls = (G.walls ?? 0) + 1) <= 4) V.fx.push({ k: 'text', x, y: y - L.cell * 0.5, text: '糸の壁！', size: Math.max(13, L.cell * 0.3), c: '#1c4fb0', t: 0, d: 900, up: 14 }); }
// 手が止まった時に、1行だけ教える（同じ文は1回）
const TIPS = { bite: '食いついた！ 重さが×2。次は もっと大きい魚へ', back: '巻けば、何度でも時が戻る。気軽にためそう', wall: '魚は糸を通れない。糸は壁にもなる' };
function settle(s) {
  G.at = s; G.tip = null; const { walled, ate } = G; G.walled = G.ate = false; const t = G.told; const heavy = G.first && G.d.n === 0 && s.bites >= 5;
  if (heavy) return hooks.change('msg');
  if (walled && !t.has('wall') && (hooks.first('wall') || G.first)) { t.add('wall'); G.tip = TIPS.wall; } else if (!s.bites) return hooks.change('msg'); else if (G.first && ['bite', 'back', 'wall'].some((k) => !t.has(k))) { const k = ['bite', 'back', 'wall'].find((q) => !t.has(q)); t.add(k); G.tip = TIPS[k]; } else if (ate && hooks.first('eat')) G.tip = `緑の丸は、食える魚。食うたび 重さ ${mul(G.P.eatMul)}`;
  hooks.change('msg');
}
const spot = () => { const p = hookAt(V); return { x: cx(V.L, p.x), y: cy(V.L, p.y) }; };
function end(g) { if (g.k === 'move') { V.k = 1; for (const e of V.b.ev) if (e.k === 'wild') { V.show.gone.add(e.id); V.fx.push({ k: 'text', x: cx(V.L, e.x), y: cy(V.L, e.y) - 14, text: '太った', size: Math.max(12, V.L.cell * 0.24), c: '#ff7a2a', t: 0, d: 700 }); } } }
function tick(dt) {
  if (!seg) return; const g = seg; g.t += dt; const k = Math.min(1, g.t / g.d); const { cell } = V.L;
  if (g.k === 'move') V.k = k;
  if (g.k === 'bite') {
    const e = g.e; const cut = 0.34;
    if (k < cut) V.lunge = { id: e.id, x: e.x, y: e.y, k: k / cut };
    else {
      if (!g.hit) { g.hit = true; V.lunge = null; V.show.gone.add(e.id); V.show.tip = e.sp; V.show.size = e.loop ? 1 : FISH[e.sp].size; V.show.w = e.w; const p = spot(); const z = Math.min(1.7, 0.8 + V.b.bites * 0.09); V.fx.push({ k: 'burst', x: p.x, y: p.y, r: cell * (1 + FISH[e.sp].size * 0.13), a: Math.random(), c: ['#ffc81f', '#ff7a2a', '#e8372c'][Math.min(2, g.n - 1)], t: 0, d: 380 }, { k: 'text', x: p.x + cell * 0.1, y: p.y - cell * 0.75, text: mul(e.m), size: Math.max(20, cell * (0.46 + Math.min(0.5, e.m * 0.03)) * z), c: '#e8372c', t: 0, d: 850, a: -0.08, up: 34 }); const wy = e.why.filter((q) => WHY[q]).map((q) => WHY[q]).join('・'); if (wy) V.fx.push({ k: 'text', x: p.x, y: p.y + cell * 0.72, text: wy, size: Math.max(13, cell * 0.28), c: '#1c4fb0', t: -40, d: 900, up: -10 }); if (e.loop) V.fx.push({ k: 'text', x: p.x, y: p.y + cell * 0.8, text: '生まれかわり', size: cell * 0.36, c: '#7a4bc4', t: -120, d: 1000 }); splash(V, p.x, p.y, 10 + g.n * 3, ['#fffdf4', '#ffc81f', '#8fdcff'], 1 + g.n * 0.12); V.shake = Math.min(14, 4 + g.n * 2.4 + FISH[e.sp].size); sound('bite', V.b.bites - (V.b.ev.filter((q) => q.k === 'bite').length - g.n)); hooks.change(); }
      const q = (k - cut) / (1 - cut); V.squash = Math.sin(q * 9) * 0.3 * (1 - q);
    }
  }
  if (g.k === 'eat') { const e = g.e; if (k < 0.55) V.lunge = { id: e.id, x: V.b.x, y: V.b.y, k: k / 0.55 }; else if (!g.hit) { g.hit = true; V.lunge = null; V.show.gone.add(e.id); V.show.w = e.w; const p = spot(); V.fx.push({ k: 'ring', x: p.x, y: p.y, r: cell * 0.7, c: '#7ed06a', t: 0, d: 260 }, { k: 'text', x: p.x + cell * 0.5, y: p.y - cell * 0.4, text: `＋${kg(e.add)}`, size: Math.max(15, cell * 0.32), c: '#1f9d63', t: 0, d: 700 }); V.squash = 0.18; sound('eat', V.b.eaten); hooks.change(); } }
  if (g.k === 'boss') { const p = spot(); if (!g.hit) { g.hit = true; for (let i = 0; i < 3; i++) V.fx.push({ k: 'burst', x: p.x, y: p.y, r: cell * (2 + i * 1.5), a: i, c: ['#ffc81f', '#e8372c', '#ff7a2a'][i], t: -i * 130, d: 900 }); splash(V, p.x, p.y, 40, ['#fffdf4', '#ffc81f', '#e8372c'], 2); V.shake = 20; sound('boss'); } V.shake = Math.max(V.shake, 8 * (1 - k)); }
  if (g.k === 'small' && !g.hit) { g.hit = true; const b = g.e; say(`${BOSS[b.id].name}は、${kg(b.need)}kg より重い えさが好き`, 'info'); sound('no'); }
  if (k >= 1) next();
}

// ---- 巻く ----
export function rewind() {
  if (G.lifting || V.mode === 'choose') { clear(); V.shake = 0; G.lifting = false; G.pending = null; V.mode = 'fish'; idle(cur()); note('盤', '上げるのをやめる'); sound('rewind', G.st.length); say('まだ海の中。上げるのを やめた', 'info'); hooks.change(); return true; }
  if (V.mode !== 'fish') return false; target = null; queue = [];
  if (seg || segs.length) { segs = []; seg = null; idle(cur()); }
  if (G.st.length <= 1) { aim(); return true; }
  const b = G.st.pop(); G.moves = G.moves.slice(0, -1); const a = cur(); V.a = a; V.b = b; V.k = 1; V.show = showOf(a); V.back = { t: 0 }; V.ghost = null; G.msg = null; sound('rewind', G.st.length); return true;
}
let backTo = -1;
export function rewindTo(i) { if (V.mode !== 'fish' || i < 0 || i >= G.st.length - 1) return; note('盤', `巻く:${G.st.length - 1 - i}`); backTo = i; rewind(); }

// ---- 押した所へ歩く ----
export function pointer(kind, px, py) {
  const { L } = V; const c = { x: Math.floor((px - L.x0) / L.cell), y: Math.floor((py - L.y0) / L.cell) }; const on = inside(c.x, c.y) || (py < L.y0 && py > L.y0 - L.sky && c.x >= 0 && c.x < W);
  if (kind === 'up') { if (holding && V.tapTip && V.mode === 'fish' && !busy()) { queue.push('W'); note('盤', '待つ'); } holding = false; V.tapTip = false; return; }
  if (kind === 'move') {
    if (V.mode === 'aim' && !holding) { if (on && !busy()) { setAim(c.x); look(c); } return; }
    if (V.mode !== 'fish') return;
    if (!holding) { look(inside(c.x, c.y) ? c : null); V.plan = !busy() && inside(c.x, c.y) ? route(cur(), c)?.flatMap((q) => q.cells) ?? null : null; return; }
    if (!inside(c.x, c.y)) return; const s = cur(); const code = at(c.x, c.y); if (V.last === code) return; V.last = code; V.tapTip = false;
    const i = s.path.lastIndexOf(code); if (i >= 0 && i >= s.path.length - 2 && i < s.path.length - 1) { rewindTo(stateAt(i)); return; }
    if (i < 0) { target = c; look(c); } return;
  }
  // down
  holding = true; V.last = inside(c.x, c.y) ? at(c.x, c.y) : -1; V.tapTip = false; if (!on) return;
  if (V.mode === 'aim' && !busy()) { setAim(c.x); if (!throwIn()) { holding = false; return; } if (inside(c.x, c.y)) { target = c; look(c); } else queue.push('D'); return; }
  if (V.mode !== 'fish') return; const s = cur();
  if (!inside(c.x, c.y)) { rewindTo(0); return; }
  if (c.x === s.x && c.y === s.y) { V.tapTip = true; return; }
  const i = s.path.lastIndexOf(at(c.x, c.y)); if (i >= 0 && !G.P.cross) { rewindTo(stateAt(i)); return; }
  target = c; queue = []; look(c); note('盤', `動かす:${c.x},${c.y}`);
}
// 糸の i 番目のマスにいた、最後の時
const stateAt = (i) => { let k = G.st.length - 1; while (k > 0 && G.st[k].path.length > i + 1) k--; return k; };
export function look(c) {
  const s = V.b; if (!c) { V.pick = null; if (V.info) { V.info = null; hooks.change('info'); } return; }
  const b = s.boss.find((q) => !q.done && Math.abs(q.x - c.x) + Math.abs(q.y - c.y) === 0); const f = s.fish.find((q) => q.x === c.x && q.y === c.y); const nx = b ? `b:${b.id}` : f ? `f:${f.sp}:${Math.round(f.w)}` : '';
  V.pick = b || f ? { x: c.x, y: c.y } : null; if ((nx || null) !== (V.info ?? null)) { V.info = nx || null; hooks.change('info'); }
}
export function leave() { if (holding) return; V.plan = null; look(null); }
// 通れるマスをたどる一番短い道（着けない時は、一番近い所まで）。海流に入ると、流れの先まで運ばれる。cells … その1歩で通るマス
export function route(s, to) {
  if (!s || s.caught) return null; const free = (x, y) => { const c = at(x, y); if (s.rock[c] && !G.P.rock) return false; if (s.path.includes(c) && !G.P.cross) return false; if (s.boss.some((b) => !b.done && b.x === x && b.y === y)) return false; const f = s.fish.find((q) => q.x === x && q.y === y); return !f || (x === to.x && y === to.y) || bites(FISH[f.sp].size, s.size, G.P) || eats(s.size, FISH[f.sp].size); };
  const from = { x: s.x, y: s.y }; const ride = (x, y) => { const cells = [{ x, y }]; for (let k = 0; s.env.flow && k < W; k++) { const f = s.env.flow[at(x, y)]; if (!f) break; const nx = s.env.wrap ? (x + DIRS[f][0] + W) % W : x + DIRS[f][0]; const ny = y + DIRS[f][1]; if (!inside(nx, ny) || !free(nx, ny)) break; x = nx; y = ny; cells.push({ x, y }); } return cells; }; const prev = new Map(); const key = (x, y) => y * 100 + x; const q = [from]; prev.set(key(from.x, from.y), null); let best = null; let bd = far(s.env, from.x, from.y, to.x, to.y);
  while (q.length) {
    const c = q.shift(); const d = c.hit ? 0 : far(s.env, c.x, c.y, to.x, to.y); if (d < bd) { bd = d; best = c; } if (!d) break;
    const hx = Math.abs(to.x - c.x) >= Math.abs(to.y - c.y); const ms = c.y < 0 ? ['D'] : hx ? ['L', 'R', 'U', 'D'] : ['U', 'D', 'L', 'R'];
    for (const m of ms) { let x = c.x + DIRS[m][0]; const y = c.y + DIRS[m][1]; if (s.env.wrap) x = (x + W) % W; if (!inside(x, y) || !free(x, y)) continue; const cells = ride(x, y); const z = cells.at(-1); if (prev.has(key(z.x, z.y))) continue; prev.set(key(z.x, z.y), { ...c, m, cells }); q.push({ x: z.x, y: z.y, hit: cells.some((v) => v.x === to.x && v.y === to.y) }); }
  }
  if (!best) return null; const out = []; let c = best; while (c && (c.x !== from.x || c.y !== from.y)) { const p = prev.get(key(c.x, c.y)); out.unshift({ x: c.x, y: c.y, m: p.m, cells: p.cells }); c = p; } return out.slice(0, Math.max(1, s.line));
}

// ---- 上げる ----
export const canLand = () => V.mode === 'fish' && !busy() && cur()?.bites > 0;
export function landNow() {
  if (V.mode === 'fish' && !busy() && !cur()?.bites) { say('まだ、何も食いついていない', 'bad'); sound('no'); return; }
  if (!canLand()) return; const s = cur(); G.lifting = true; toPier(s, s.tip, () => { G.lifting = false; const f = fit(G.d, s.tip); if (f === 'full') { V.mode = 'choose'; G.pending = { s, moves: G.moves, x: G.st[0].x }; say('竿がいっぱい。替える木札を押す', 'info'); hooks.change(); } else commit({ s, moves: G.moves, x: G.st[0].x }, f !== 'max', null); });
}
export const pierSpot = (L) => (L.stack ? { x: L.vw * 0.27, y: L.wall.y + 8 } : { x: L.wall.w * 0.5, y: L.sky - 14 });
function toPier(s, id, fn) {
  const { L } = V; const p = spot(); const mid = { x: L.sea.x + L.sea.w / 2, y: L.sky + L.cell * 3 }; const up = { x: cx(L, V.boatX), y: L.sky - 20 }; const to = pierSpot(L); const len = BOSS[id] ? L.cell * 2.1 : Math.max(tipLen(id, L.cell), L.cell * 0.9);
  V.mode = 'land'; V.pull = -0.16; queue = []; target = null; sound('reel'); V.pick = null; hooks.change();
  V.fx.push({ k: 'fish', id, len, dir: 1, t: 0, d: 380, path: (k) => ({ x: p.x + (up.x - p.x) * k, y: p.y + (up.y - p.y) * k * k, r: -0.5 * k }) });
  later(380, () => { splash(V, up.x, L.sky, 26, ['#fffdf4', '#8fdcff', '#58b7e8'], 1.6); sound('splash'); const h = Math.min(L.sky * 0.9, 150); V.fx.push({ k: 'fish', id, len: len * 1.15, dir: 1, t: 0, d: 440, path: (k) => ({ x: up.x + (to.x - up.x) * k, y: up.y + (to.y - up.y) * k - Math.sin(k * Math.PI) * h, r: -0.5 - k * 5.8, s: 1 + Math.sin(k * 3.14) * 0.4 }) }); });
  later(820, () => { V.shake = 16; V.pull = 0; sound('don', Math.log10(s.w)); V.fx.push({ k: 'burst', x: to.x, y: to.y, r: L.cell * 2, a: 0, c: '#ffc81f', t: 0, d: 600 }, { k: 'fish', id, len: len * 1.15, dir: 1, t: 0, d: 900, path: (k) => ({ x: to.x, y: to.y - Math.abs(Math.sin(k * 9)) * 16 * (1 - k), r: Math.sin(k * 14) * 0.14 * (1 - k), sq: k < 0.12 ? 0.4 : 0 }) }, { k: 'burst', x: mid.x, y: mid.y, r: L.sea.w * 0.5, a: 0.3, c: '#ffc81f', t: 0, d: 1000 }, { k: 'text', x: mid.x, y: mid.y, text: `${kg(s.w)}kg`, size: Math.min(L.sea.w * 0.19, L.cell * 2.1), c: '#e8372c', t: 0, d: 1500, a: -0.06, up: 8 }); if (s.caught) V.fx.push({ k: 'text', x: mid.x, y: mid.y + L.cell * 1.7, text: `主「${BOSS[s.caught].name}」！`, size: Math.min((L.sea.w * 0.82) / (BOSS[s.caught].name.length + 4), L.cell * 0.75), c: '#1c4fb0', t: -200, d: 1300, a: -0.06, up: 6 }); else if (s.w > G.d.best && G.d.n) V.fx.push({ k: 'text', x: mid.x, y: mid.y + L.cell * 1.7, text: 'きょうの最高！', size: Math.min(L.sea.w * 0.08, L.cell * 0.8), c: '#1c4fb0', t: -260, d: 1200, a: -0.06, up: 6 }); splash(V, to.x, to.y, 18, ['#ffc81f', '#fffdf4', '#e8372c'], 1.3); });
  later(1750, fn);
}
function bossLand(s) { const id = s.caught; later(200, () => toPier(s, id, () => commit({ s, moves: G.moves, x: G.st[0].x }, true, null))); }
export function choose(slot) { if (V.mode !== 'choose') return; const p = G.pending; G.pending = null; commit(p, slot != null, slot); }

function commit({ s, moves, x }, take, slot) {
  const d0 = G.d; const f = fit(d0, s.tip); G.prev = { world: d0.world, P: G.P, w: s.w, x, moves }; const d = land(d0, s, { take, slot, moves, x }); G.d = d; G.master = null; const up = digits(d.best) - digits(d0.best); const P = s.caught ? null : POWER[s.tip]; const lv = d.rod.find((r) => r.id === s.tip)?.lv;
  V.newest = s.caught || !take ? null : s.tip; if (V.newest) sound('charm');
  const line = up > 0 ? `　けたが上がって 糸 +${up}！` : '';
  say(s.caught ? `主「${BOSS[s.caught].name}」を釣った！ 宝：${GIFT[BOSS[s.caught].gift].name}${line}` : !take ? (f === 'max' ? `「${P.name}」は、もう一番上${line}` : `海に返した${line}`) : f === 'lv' ? `「${P.name}」が ${lv}だんになった${line}` : `「${P.name}」が竿に付いた${line}`, 'good');
  hooks.record(s, d0); hooks.save(d);
  if (isOver(d)) { V.mode = 'land'; hooks.change(); later(1300, () => hooks.over(d)); } else { const keep = G.msg; aim(); G.msg = keep; for (const q of d.world.fish) if (q.fresh) V.fx.push({ k: 'ring', x: cx(V.L, q.x), y: cy(V.L, q.y), r: V.L.cell * 0.7, c: '#fffdf4', t: 0, d: 700 }); if (phaseOf(d.n) !== phaseOf(d0.n)) newHour(d); hooks.change(); }
  thinkMaster();
}
function newHour(d) { const { L } = V; const h = HOURS[hourOf(d)]; const x = L.sea.x + L.sea.w / 2; const y = L.sky + L.cell * 2.6; V.fx.push({ k: 'burst', x, y, r: L.sea.w * 0.46, a: 0, c: '#ffc81f', t: -200, d: 1500 }, { k: 'text', x, y, text: `${TIMES[phaseOf(d.n)]}　${h.name}`, size: Math.min((L.sea.w * 0.84) / (h.name.length + 2), L.cell * 1.2), c: '#1c4fb0', t: -200, d: 2600, up: 4 }, { k: 'text', x, y: y + L.cell * 1.25, text: h.short, size: Math.min((L.sea.w * 0.92) / h.short.length, L.cell * 0.46), c: '#e8372c', t: -350, d: 2500, up: 4 }); sound('hour'); }
export function renewSea() { if (V.mode !== 'aim' || busy()) return; const free = stuck(G.d); if (!free && G.d.casts <= 1) return; if (!free && G.sure !== 'renew') { say('海の魚を 全部入れかえる。投げを1回使う。よければ もう一度', 'info'); sound('no'); G.sure = 'renew'; hooks.change(); return; } const p0 = phaseOf(G.d.n); G.d = refresh(G.d, free); hooks.save(G.d); sound('flow'); aim(); say('潮が動いて、魚がすっかり入れかわった', 'info'); if (phaseOf(G.d.n) !== p0) newHour(G.d); for (const q of G.d.world.fish) V.fx.push({ k: 'ring', x: cx(V.L, q.x), y: cy(V.L, q.y), r: V.L.cell * 0.8, c: '#fffdf4', t: -q.x * 40, d: 600 }); hooks.change(); }
export function dropCharm(i) { if (V.mode !== 'aim' || busy()) return; const r = G.d.rod[i]; G.d = drop(G.d, i); hooks.save(G.d); say(`「${POWER[r.id].name}」を外した`, 'info'); sound('no'); aim(); hooks.change(); }
export const allBoss = () => G.d.world.boss.every((b) => b.done);
export function finish() { if (V.mode !== 'aim' || busy() || !allBoss()) return; if (G.sure !== 'end') { say('きょうは ここで終える？ よければ もう一度', 'info'); sound('no'); G.sure = 'end'; hooks.change(); return; } G.sure = false; hooks.over(G.d); }

export function say(text, kind = 'info') { G.sure = false; G.msg = { text, kind }; hooks.change('msg'); }

// ---- 見立て（次に食いつくまでの道）と、師匠の一投 ----
export function guide(quiet = false) {
  const base = V.mode === 'aim' ? null : V.mode === 'fish' && !busy() ? cur() : undefined; if (base === undefined) return;
  const best = base ? search(base.env, G.P, { width: 10, from: base, maxT: 22 }).best : search(G.d.world, G.P, { width: 5, maxT: 20 }).best;
  const grow = best && !(base && best.s.w <= base.w); const again = V.ghost && G.ledBoss === base; const hit = base && !quiet && !(again && grow) ? toBoss(base, G.P) : null; G.ledBoss = null;
  if (hit) { let s = base; const pts = [{ x: s.x, y: s.y }]; let waits = 0; for (const m of hit.p) { s = step(s, m, G.P); if (m === 'W') waits += 1; pts.push({ x: s.x, y: s.y }); } V.ghost = pts; G.ledBoss = base; say(`主まで行ける！ 金の道をたどろう${waits ? `（途中で ${waits}回 待つ）` : ''}`, 'good'); sound('hint'); return; }
  if (!grow) { if (!quiet) say('ここから先は、伸びそうにない。上げるか、巻こう', 'info'); return; }
  let s = base ?? cast(G.d.world, best.x, G.P); const n0 = s.bites; const pts = [{ x: s.x, y: s.y }]; let waits = 0; if (!base) { V.aimX = best.x; idle(cast(G.d.world, best.x, G.P)); }
  for (const m of best.p) { s = step(s, m, G.P); if (m === 'W') waits += 1; pts.push({ x: s.x, y: s.y }); if (s.bites > n0) break; }
  V.ghost = pts; if (!quiet) { say(waits ? `金の道の先で食いつきそう（途中で ${waits}回 待つ）` : '金の道の先で食いつきそう', 'info'); sound('hint'); }
}
let job = 0;
function thinkMaster() { // 列ごとに少しずつ考える（画面を止めない）
  const p = G.prev; const id = ++job; const xs = p.world.holes ?? Array.from({ length: W }, (_, i) => i); let best = null; let i = 0;
  const go = () => { if (id !== job) return; if (i >= xs.length) { G.master = best && best.s.w > p.w ? { x: best.x, p: best.p, w: best.s.w, prev: p } : { x: p.x, p: p.moves, w: p.w, prev: p, you: true }; hooks.change('master'); return; } const b = search(p.world, p.P, { width: 26, xs: [xs[i++]] }).best; if (b && (!best || b.s.w > best.s.w)) best = b; setTimeout(go, 12); }; setTimeout(go, 400);
}
export function watch() {
  const m = G.master; if (!m || V.mode !== 'aim' || busy()) return; note('盤', '師匠'); const p = m.prev; clear(); V.mode = 'watch'; V.P = p.P; let s = cast(p.world, m.x, p.P); V.aimX0 = V.aimX; V.aimX = m.x; idle(s); let i = 0; say(m.you ? 'あなたの一投が、師匠より上！ もう一度見る' : `師匠の一投：さっきの海で ${kg(m.w)}kg`, 'info'); hooks.change();
  const go = () => { if (V.mode !== 'watch') return; if (seg || segs.length) { later(30, go); return; } if (i >= m.p.length) { later(1300, stopWatch); return; } const n = step(s, m.p[i++], p.P); run(s, n); s = n; later(60, go); }; later(500, go);
}
export function stopWatch() { if (V.mode !== 'watch') return; clear(); V.aimX = V.aimX0; aim(); say('自分の番に戻った。海は、今の海', 'info'); }

// ---- 毎フレーム ----
export function update(dt0) {
  const dt = dt0 * speed; if (!V.L || !V.b) return;
  for (const q of [...timers]) { q.ms -= dt; if (q.ms <= 0 && timers.includes(q)) { timers.splice(timers.indexOf(q), 1); q.fn(); } }
  if (V.back && V.mode === 'fish') { V.back.t += dt; V.k = Math.max(0, 1 - V.back.t / (backTo >= 0 ? 26 : 60)); if (V.k <= 0) { V.back = null; idle(cur()); if (backTo >= 0 && G.st.length - 1 > backTo) rewind(); else { backTo = -1; if (G.st.length === 1) aim(); } hooks.change(); } } else { V.back = null; tick(dt); }
  if (V.mode === 'fish' && !seg && !segs.length && !V.back) {
    if (queue.length) doMove(queue.shift());
    else if (target) { const s = cur(); const r = route(s, target); if (!r?.length) target = null; else { const n0 = s.bites; const ok = doMove(r[0].m); if (!ok || cur().bites > n0 || cur().ev.some((e) => e.k === 'boss')) target = null; else if ((cur().x === target.x && cur().y === target.y) || r[0].cells.some((q) => q.x === target.x && q.y === target.y)) target = null; } }
  }
  if (V.mode === 'fish' && !busy() && !queue.length && !target && G.at !== cur()) settle(cur());
  if (G.first && G.d.n === 0 && V.mode === 'fish' && !busy() && !queue.length && !target && !V.ghost && G.led !== cur() && cur().bites < 5) { G.led = cur(); guide(true); }
  if (!seg && V.squash) V.squash *= Math.exp(-dt * 0.02);
  V.boatX += (V.aimX - V.boatX) * (1 - Math.exp(-dt * 0.012)); V.shake *= CALM ? 0 : Math.exp(-dt * 0.009); if (V.shake < 0.3) V.shake = 0;
}
export { H, LEN };
