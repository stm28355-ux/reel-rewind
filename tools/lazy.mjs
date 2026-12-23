// 楽な手で足りてしまわないかの測り。node tools/lazy.mjs [--n 10] [--sea iso]
//   gold … 毎回「見立て」の金の道だけ（届く主がいれば主へ）をたどり、伸びなくなったら上げる人（自分では何も考えない）
import { newDay, rulesOf, land, fit, isOver, won } from '../src/core/game.js';
import { search, toBoss } from '../src/core/bot.js';
import { cast, step } from '../src/core/sim.js';
import { SEAS } from '../src/core/seas.js';

const args = process.argv.slice(2); const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; }; const n = +arg('--n', 10);
export function gold(seaId, seed) {
  let d = newDay(seaId, seed);
  while (!isOver(d)) {
    const p = rulesOf(d); const a = search(d.world, p, { width: 5, maxT: 20 }).best; let s = cast(d.world, a.x, p); let ms = ''; let b = a;
    for (let k = 0; k < 30 && b && b.s.w > s.w && !s.caught; k++) { const hit = s.bites ? toBoss(s, p) : null; if (hit) { for (const m of hit.p) { s = step(s, m, p); ms += m; } break; } const n0 = s.bites; for (const m of b.p) { s = step(s, m, p); ms += m; if (s.bites > n0 || s.caught) break; } if (s.bites === n0) break; b = search(s.env, p, { width: 10, from: s, maxT: 22 }).best; }
    if (s.bites && !s.caught) { const hit = toBoss(s, p); if (hit) for (const m of hit.p) { s = step(s, m, p); ms += m; } }
    if (!s.bites) break; d = land(d, s, { x: a.x, moves: ms, slot: fit(d, s.tip) === 'full' ? d.n % d.slots : null });
  }
  return d;
}
for (const s of SEAS.filter((x) => !arg('--sea') || arg('--sea').split(',').includes(x.id))) { const l = Array.from({ length: n }, (_, i) => gold(s.id, i + 1)); console.log(`${s.name} 金の道だけ：主0〜3匹 ${[0, 1, 2, 3].map((k) => l.filter((d) => d.caught.length === k).length).join('/')}　最高の真ん中 ${Math.round(l.map((d) => d.best).sort((a, b) => a - b)[Math.floor(n / 2)]).toLocaleString('en')}`); }
