// 潮どき：1日を朝・昼・夕・夜（3投ずつ）に分け、昼・夕・夜に、その日の決まりが1つずつ付く。どれも得になるだけ。
import { rngFrom, seedOf, shuffle } from './rng.js';

const add = (k, v) => (P) => { P.on[k] = (P.on[k] ?? 0) + v; };
export const TIMES = ['朝', '昼', '夕', '夜'];
export const HOURS = {
  top: { name: 'はね潮', short: '水面の2だんで食われると 倍率 +2', p: add('top', 2) },
  bottom: { name: '底潮', short: '底の3だんで食われると 倍率 +2', p: add('bottom', 2) },
  combo: { name: 'さわぎ潮', short: '同じこまの2回目から 倍率 +3', p: add('combo', 3) },
  wait: { name: 'なぎ', short: '待って食われると 倍率 +2', p: add('wait', 2) },
  straight: { name: '走り潮', short: 'まっすぐ3マス進んで食われると 倍率 +2', p: add('straight', 2) },
  big: { name: '大物どき', short: '大きさ5からに食われると 倍率 +2', p: add('big', 2) },
  rock: { name: '岩がくれ', short: '岩のとなりで食われると 倍率 +2', p: add('rock', 2) },
  eat: { name: '食いしんぼう', short: '魚を食う倍率 +0.4', p: (P) => { P.eatMul += 0.4; } },
  line: { name: '追い潮', short: '糸 +6', p: (P) => { P.line += 6; } },
  light: { name: '月あかり', short: '魚が気づく広さ +2', p: (P) => { P.light += 2; } },
};
export const makeHours = (seaId, seed) => shuffle(rngFrom(seedOf('hours', seaId, seed)), Object.keys(HOURS)).slice(0, 3);
export const phaseOf = (n) => Math.min(3, Math.floor(n / 3));
export const hourOf = (d) => d.hours[phaseOf(d.n) - 1] ?? null;
