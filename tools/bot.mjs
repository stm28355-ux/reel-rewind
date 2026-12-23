// 通しのボット。node tools/bot.mjs [--sea iso] [--style wise,plain,heavy] [--n 12] [--from 1] [--list] [--mono 出力.json]
import { writeFileSync } from 'node:fs';
import { playDay } from '../src/core/player.js';
import { SEAS } from '../src/core/seas.js';
import { POWER } from '../src/core/rod.js';
import { FISH } from '../src/core/fish.js';

const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const f = (w) => (w >= 1e12 ? `${(w / 1e12).toFixed(1)}兆` : w >= 1e8 ? `${(w / 1e8).toFixed(1)}億` : w >= 1e4 ? `${(w / 1e4).toFixed(1)}万` : Math.round(w));
const wave = +arg('--wave', 0); const n = +arg('--n', 12); const from = +arg('--from', 1);
const med = (l) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];
for (const sea of SEAS.filter((s) => !arg('--sea') || arg('--sea').split(',').includes(s.id))) {
  for (const style of arg('--style', 'wise,plain,heavy').split(',')) {
    const t = Date.now(); const got = [0, 0, 0, 0]; const left = []; const best = []; const use = {}; const segs = [{}, {}, {}, {}];
    for (let seed = from; seed < from + n; seed++) {
      const { d, log } = playDay(sea.id, seed, style, { wave });
      const k = d.caught.length; got[k] += 1; best.push(d.best); if (d.caught.includes(sea.boss[2].id)) left.push(d.casts);
      for (const r of d.rod) use[r.id] = (use[r.id] ?? 0) + 1;
      log.forEach((l, i) => { const g = segs[Math.min(3, Math.floor(i / 3))]; const ev = l.renew ? '入れかえ' : l.boss ? `主:${l.sp}` : `釣る:${FISH[l.sp].name}`; g[ev] = (g[ev] ?? 0) + 1; });
      if (args.includes('--list')) console.log(`  ${seed} 主${k} 最大${f(d.best)} 残り${d.casts} ${d.rod.map((r) => POWER[r.id].name + r.lv).join('・')}\n     ${log.map((l) => `${f(l.w)}${l.boss ? '★' : ''}${(FISH[l.sp]?.name ?? '主')}`).join(' → ')}`);
    }
    console.log(`${sea.name} ${style}：主0〜3匹 ${got.join('/')}　3匹目まで ${left.length}/${n}（残り ${left.length ? (left.reduce((a, b) => a + b, 0) / left.length).toFixed(1) : '-'}）　最大の真ん中 ${f(med(best))}　${((Date.now() - t) / n / 1000).toFixed(1)}秒/日`);
    if (args.includes('--use')) console.log('   ', Object.entries(use).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${POWER[k].name}${v}`).join(' '));
    if (arg('--mono')) writeFileSync(arg('--mono'), JSON.stringify({ game: 'Reel Rewind', unit: '3投', segments: segs.map((a, i) => ({ name: `${i * 3 + 1}〜${i * 3 + 3}投`, actions: a })) }));
  }
}
