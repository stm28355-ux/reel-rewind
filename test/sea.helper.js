// 海1つぶんの通し：工夫する人は3匹目の主まで行け、ふつうの人は行けたり行けなかったり
import test from 'node:test';
import assert from 'node:assert/strict';
import { playDay } from '../src/core/player.js';
import { won, replay } from '../src/core/game.js';
import { seaOf } from '../src/core/seas.js';

const WISE = { iso: 0.8, sango: 0.8, uzu: 0.8, fukai: 0.8, koori: 0.7 };
export function audit(id) {
  const run = (style, n) => Array.from({ length: n }, (_, i) => playDay(id, i + 1, style).d);
  test(`${seaOf(id).name}：工夫する人のボットが 3匹目の主まで行ける`, () => { const l = run('wise', 10); const n = l.filter(won).length; assert.ok(n >= WISE[id] * 10, `${n}/10`); for (const d of l.slice(0, 3)) assert.deepEqual(replay(id, d.seed, d.log).rod, d.rod); });
  test(`${seaOf(id).name}：ふつうの人のボットは 2匹までは釣れ、3匹目は 1〜9割`, () => { const l = run('plain', 10); const n = l.filter(won).length; assert.ok(n >= 1 && n <= 9, `3匹目 ${n}/10`); assert.ok(l.filter((d) => d.caught.length >= 1).length >= 9, '1匹目'); });
}
