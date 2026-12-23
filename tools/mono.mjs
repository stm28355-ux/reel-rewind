// 単調さの測り（手順17）。1日を3投ずつ4つに分け、「することの種類」が続くか・新しい物が出るかを見る。
// node tools/mono.mjs [--n 6]　種類＝食わせ方（水面・底・まっすぐ・待つ・連なり・糸で止める…）× 目当て（力を取る・重さ・主）
import { playDay } from '../src/core/player.js';
import { SEAS } from '../src/core/seas.js';
import { replay, rulesOf } from '../src/core/game.js';
import { play } from '../src/core/sim.js';

const n = +(process.argv[process.argv.indexOf('--n') + 1] || 6) || 6; const tot = [0, 0, 0]; let c = 0; const top = {};
for (const sea of SEAS) {
  let long = 0; let same = 0; let fresh = 0;
  for (let seed = 1; seed <= n; seed++) {
    const { d, log } = playDay(sea.id, seed, 'wise', { stop: false }); const segs = [{}, {}, {}, {}]; const add = (i, k) => { const g = segs[Math.min(3, Math.floor(i / 3))]; g[k] = (g[k] ?? 0) + 1; };
    d.log.forEach(([x, moves], i) => {
      if (x < 0) { add(i, '入れかえ'); return; } const e = replay(sea.id, seed, d.log.slice(0, i)); const st = play(e.world, x, moves, rulesOf(e)); const s = st.at(-1); const rod = e.rod.map((r) => r.id).join();
      for (const q of st) for (const v of q.ev) { if (v.k === 'bite') { for (const w of v.why.length ? v.why : [`大きさ${v.combo > 1 ? '続けて' : ''}`]) add(i, `食わせる:${w}`); } else if (v.k === 'eat') add(i, '食う'); else if (v.k === 'flow') add(i, '流れに乗る'); }
      if (moves.includes('W')) add(i, '待つ'); add(i, s.caught ? `主:${s.caught}` : `取る:${s.tip}`); if (log[i]?.take === false) add(i, '重さだけ'); if (rod) add(i, `竿:${rod}`);
    });
    if (process.argv.includes('--top')) segs.forEach((g) => { for (const [k, v] of Object.entries(g)) top[k.replace(/:.*/, (m) => (m.startsWith(':大') || k.startsWith('食わせる') ? m : ''))] = (top[k.replace(/:.*/, (m) => (m.startsWith(':大') || k.startsWith('食わせる') ? m : ''))] ?? 0) + v; });
    const keys = segs.map((g) => new Set(Object.keys(g))); const count = (f) => segs.reduce((a, g, i) => a + Object.entries(g).reduce((b, [k, v]) => b + (f(k, i) ? v : 0), 0), 0); const all = count(() => true);
    long += count((k) => keys.every((s) => s.has(k))) / all; const later = segs.slice(1).reduce((a, g) => a + Object.values(g).reduce((x, y) => x + y, 0), 0); same += count((k, i) => i > 0 && keys[i - 1].has(k)) / later; const back = [2, 3]; fresh += back.reduce((a, i) => a + [...keys[i]].filter((k) => !keys.slice(0, i).some((s) => s.has(k))).length / keys[i].size, 0) / 2;
  }
  tot[0] += long / n; tot[1] += same / n; tot[2] += fresh / n; c += 1; console.log(`${sea.name}：ずっと続く ${Math.round((long / n) * 100)}%　前と同じ ${Math.round((same / n) * 100)}%　後ろ半分の新しさ ${Math.round((fresh / n) * 100)}%`);
}
console.log(`ならし：ずっと続く ${Math.round((tot[0] / c) * 100)}%（目当て 50% より下）　前と同じ ${Math.round((tot[1] / c) * 100)}%　新しさ ${Math.round((tot[2] / c) * 100)}%`);
if (process.argv.includes('--top')) console.log(Object.entries(top).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join('　'));
