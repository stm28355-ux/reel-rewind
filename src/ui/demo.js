// 遊び方のお手本。本物の決まり（sim.js）と本物の絵（view.js）で、短い1投をくり返す。
import { cast, step, W } from '../core/sim.js';
import { rules } from '../core/rod.js';
import { FISH } from '../core/fish.js';
import { drawSea, fxDraw } from './view.js';
import { mul } from './format.js';
import { cx, cy } from './layout.js';

const f = (id, sp, x, y, dx = -1, dy = 1) => ({ id, sp, x, y, dx, dy, w: FISH[sp].w });
// moves の 'Z' は「巻く」。cols × rows … 見せる広さ
export const DEMOS = {
  bite: { x: 1, cols: 6, rows: 4, moves: 'DRRWWWW', fish: [f(1, 'kurage', 3, 0, -1, 1), f(2, 'tai', 5, 2)] },
  eat: { x: 1, cols: 6, rows: 4, moves: 'DDRRRW', rod: { start: 40 }, tip: 'tai', fish: [f(1, 'iwashi', 3, 1), f(2, 'aji', 4, 1)] },
  back: { x: 1, cols: 6, rows: 4, moves: 'DDRRWZZZZZDDDRR', fish: [f(1, 'saba', 5, 1), f(2, 'kurage', 4, 2, 1, -1)] },
};
export function makeDemo(canvas, name) {
  const D = DEMOS[name]; const P = rules([], D.rod ?? {}); const dpr = Math.min(2, window.devicePixelRatio || 1); const vw = canvas.clientWidth || 260; const cell = Math.floor(vw / D.cols); const sky = Math.round(cell * 0.9); const vh = sky + cell * D.rows; canvas.style.height = `${vh}px`; canvas.width = vw * dpr; canvas.height = vh * dpr;
  const x0 = (vw - cell * D.cols) / 2; const L = { vw, vh, stack: true, sky, cell, x0, y0: sky, sea: { x: 0, w: vw, bottom: vh }, wall: { x: 0, y: vh, w: vw, h: 0 } };
  const env = { rocks: [], boss: [], fish: D.fish }; const g = canvas.getContext('2d'); const V = { L, P, mode: 'watch', fx: [], boatX: D.x, aimX: D.x, dir: 1 }; let st; let i; let seg; let hold;
  const show = (s) => { V.show = { tip: s.tip, size: s.size, w: s.w, gone: new Set() }; };
  const reset = () => { const s = cast(env, D.x, P); if (D.tip) { s.tip = D.tip; s.size = FISH[D.tip].size; } st = [s]; i = 0; seg = null; hold = 500; V.a = V.b = s; V.k = 1; show(s); }; reset();
  return (dt, t) => {
    if (hold > 0) hold -= dt; else if (!seg) {
      if (i >= D.moves.length) { reset(); hold = 900; } else {
        const m = D.moves[i++]; const s = st.at(-1);
        if (m === 'Z') { const b = st.pop(); if (st.length) { V.a = st.at(-1); V.b = b; show(V.a); seg = { t: 0, d: 130, back: true }; } else st.push(b); } else { const n = step(s, m, P); if (n) { st.push(n); V.a = s; V.b = n; show(s); seg = { t: 0, d: 380 }; } }
      }
    }
    if (seg) { seg.t += dt; const k = Math.min(1, seg.t / seg.d); V.k = seg.back ? 1 - k : k; if (k >= 1) { if (seg.back) { const s = st.at(-1); V.a = V.b = s; V.k = 1; hold = 60; } else { for (const e of V.b.ev) if (e.k === 'bite' || e.k === 'eat') { V.fx.push({ k: 'burst', x: cx(L, V.b.x), y: cy(L, V.b.y), r: cell * 0.9, a: 0, c: e.k === 'bite' ? '#ff7a2a' : '#7ed06a', t: 0, d: 420 }, { k: 'text', x: cx(L, V.b.x), y: cy(L, V.b.y) - cell * 0.7, text: mul(e.m), size: cell * 0.5, c: e.k === 'bite' ? '#e8372c' : '#1f9d63', t: 0, d: 1100 }); hold = 700; } V.a = V.b; show(V.b); hold = Math.max(hold, 120); } seg = null; } }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); const q = g.createLinearGradient(0, 0, 0, vh); q.addColorStop(0, '#ffd23f'); q.addColorStop(sky / vh - 0.001, '#ffd23f'); q.addColorStop(sky / vh, '#46b4e6'); q.addColorStop(1, '#1a57a8'); g.fillStyle = q; g.fillRect(0, 0, vw, vh); drawSea(g, V, t); fxDraw(g, V, dt);
  };
}
export { W };
