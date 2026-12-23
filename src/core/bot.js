// 1投を探す（幅をしぼった先読み）。ボット・見立て（ヒント）・師匠の一投が使う。
import { cast, step, far, W } from './sim.js';
import { FISH } from './fish.js';

const MOVES = ['D', 'L', 'R', 'U', 'W'];
// 途中の形の良さ：重さ＋これから食いつきそうな魚
function worth(s, P) {
  let v = Math.log2(s.w + 1) * 3 + s.line * 0.25;
  let near = 0;
  for (const f of s.fish) {
    const z = FISH[f.sp].size; const d = far(s.env, f.x, f.y, s.x, s.y);
    const k = z - s.size;
    if (k === 1 || (k === 0 && P.same && s.size)) near += 2.2 / (d + 1); else if (k >= 2 && k <= P.max) near += 1.2 / (d + 1); else if (k > 2 && k < 5) near += 0.35 / (d + 2); else if (k < 0) near += (0.5 + P.lineEat * 0.4) / (d + 1);
  }
  v += near;
  if (s.size >= 7 && !P.loop) v -= 1; // もう食いつく魚がいない
  return v;
}
// 今の重さで食いつく主のうち、のこりの糸で届く一番重い主への道（なければ null）
export function toBoss(s, P) {
  const list = s.boss.filter((b) => !b.done && s.w >= b.need && far(s.env, b.x, b.y, s.x, s.y) - 1 <= s.line + W).sort((a, b) => b.need - a.need);
  for (const b of list) { const n = search(s.env, P, { width: 40, from: s, goal: b.id, maxT: 24 }).boss[b.id]; if (n) return n; }
  return null;
}
const key = (s) => `${s.x},${s.y},${s.size},${s.line},${s.fish.length},${Math.round(s.w)}`;

// 一番重い1投と、魚ごとに一番重い終わり方、主を釣れる終わり方を返す
export function search(sea, P, { width = 120, xs = null, goal = null, maxT = 60, from = null } = {}) {
  const best = { w: 0, s: null }; const bySp = {}; const boss = {};
  // from … 投げている途中の state から先を読む（見立て）
  let beam = from ? [{ s: from, x: from.x, p: '' }] : (xs ?? Array.from({ length: W }, (_, i) => i)).map((x) => ({ s: cast(sea, x, P), x, p: '' }));
  const note = (n) => {
    const s = n.s;
    if (s.caught) { const b = boss[s.caught]; if (!b || s.w > b.s.w) boss[s.caught] = n; return; }
    if (s.w > best.w) { best.w = s.w; best.s = s; best.n = n; }
    if (s.bites && !(bySp[s.tip]?.s.w >= s.w)) bySp[s.tip] = n;
  };
  for (let t = 0; t < maxT && beam.length; t++) {
    const next = new Map();
    for (const n of beam) {
      for (const m of MOVES) {
        const s = step(n.s, m, P); if (!s) continue;
        const q = { s, x: n.x, p: n.p + m }; note(q);
        if (s.caught) continue;
        let v = worth(s, P);
        if (goal) { const b = sea.boss.find((z) => z.id === goal); const d = far(sea, b.x, b.y, s.x, s.y); const lack = Math.max(0, Math.log2(b.need / s.w)); v += (lack ? 0 : 6) - d * (lack < 3 ? 0.9 : 0.25) - lack * 0.5; }
        q.v = v; const k = key(s); const o = next.get(k); if (!o || o.v < v) next.set(k, q);
      }
    }
    beam = [...next.values()].sort((a, b) => b.v - a.v).slice(0, width);
  }
  return { best: best.n ?? null, bySp, boss };
}
