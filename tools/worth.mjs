// 力の値打ち：でたらめな竿で投げ、力1つで一番重い1投が何けた変わるかを、足し引きの式に当てはめて出す。
// node tools/worth.mjs [--n 800] [--sea iso] [--from 0]
import { makeSea, after } from '../src/core/sea.js';
import { search } from '../src/core/bot.js';
import { rules, POWER } from '../src/core/rod.js';
import { SEAS } from '../src/core/seas.js';
import { rngFrom, shuffle } from '../src/core/rng.js';
const args = process.argv.slice(2); const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const N = +arg('--n', 800); const from = +arg('--from', 0); const ids = Object.keys(POWER); const lv = +arg('--lv', 1); const size = +arg('--size', 3);
const rows = [];
for (let i = from; i < from + N; i++) {
  const r = rngFrom(i * 7919 + 13); const def = SEAS[i % SEAS.length]; const sea = makeSea(i, { ...def, boss: def.boss.map((b) => ({ ...b, need: Infinity })) });
  const rod = shuffle(r, ids).slice(0, size).map((id) => ({ id, lv })); const P = rules(rod); P.line += 2;
  const v = Math.log10(search(sea, P, { width: 14, xs: sea.holes ?? [1, 4, 7] }).best?.s.w ?? 1);
  rows.push([rod.map((q) => ids.indexOf(q.id)), v, def.id]);
}
if (args.includes('--raw')) { console.log(JSON.stringify(rows)); } else console.log(report(rows));
export function report(rows) {
  // 最小二乗（力24＋切片）。くり返しで解く
  const n = ids.length; const b = new Float64Array(n); let c = rows.reduce((a, x) => a + x[1], 0) / rows.length;
  for (let it = 0; it < 200; it++) {
    for (let k = 0; k < n; k++) { let s = 0; let m = 0; for (const [x, y] of rows) if (x.includes(k)) { s += y - c - x.reduce((a, j) => a + (j === k ? 0 : b[j]), 0); m++; } b[k] = m ? s / m : 0; }
    c = rows.reduce((a, [x, y]) => a + y - x.reduce((q, j) => q + b[j], 0), 0) / rows.length;
  }
  const mean = b.reduce((a, x) => a + x, 0) / n;
  return `土台 ${c.toFixed(2)}けた　力の平均 +${mean.toFixed(2)}けた\n` + ids.map((id, k) => [POWER[id].name, b[k]]).sort((a, z) => z[1] - a[1]).map(([a, v]) => `${a} ${v >= 0 ? '+' : ''}${v.toFixed(2)}`).join('　');
}
