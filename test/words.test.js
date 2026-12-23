// 画面に出る物の抜け：絵・名前・力の文・遊び方の長さ・開発の言葉
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { FISH } from '../src/core/fish.js';
import { BOSS } from '../src/core/seas.js';
import { HOURS } from '../src/core/hours.js';
import { art } from '../src/ui/art.js';
import '../src/ui/boss-art.js';
import { missing } from '../tools/glyphs.mjs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

test('魚と主の全部に、ちがう絵がある', () => {
  const ids = [...Object.keys(FISH), ...Object.keys(BOSS)];
  const pics = ids.map((id) => art(id));
  pics.forEach((p, i) => assert.ok(typeof p === 'string' && p.length > 200, `${ids[i]} の絵が無い`));
  assert.equal(new Set(pics).size, ids.length);
});

test('遊び方は4つ、1つ45字まで', () => {
  const src = read('src/ui/pages.js');
  const at = src.indexOf('export const how');
  const ps = [...src.slice(at, src.indexOf('export const settings')).matchAll(/<h2>.*?<p>(.*?)<\/p>/gs)].map((m) => m[1].replace(/<[^>]+>/g, ''));
  assert.equal(ps.length, 4);
  for (const p of ps) assert.ok(p.length <= 45, `長い：${p}`);
});

test('潮どきの文は28字まで', () => {
  for (const h of Object.values(HOURS)) assert.ok(h.short.length <= 28, h.short);
});

test('画面に開発の言葉が出ない', () => {
  const bad = /ボット|乱数|シード|デバッグ|座標|フラグ|ターン|パラメータ|TODO|FIXME/;
  for (const f of readdirSync(new URL('src/ui/', root))) {
    if (['test.js', 'playlog.js'].includes(f)) continue;
    const src = read(`src/ui/${f}`).split(/\r?\n/).map((l) => l.replace(/(^|\s)\/\/.*$/, '')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.doesNotMatch(src, bad, f);
  }
});

test('画面の字が、同梱の書体に全部ある（足りなければ tools/font.py で作り直すか、言いかえる）', () => {
  for (const [w, m] of missing()) assert.deepEqual(m.map(([c, f]) => `${c}（${f}）`), [], w);
});

test('書体が3つと、その使用許諾がある', () => {
  const css = read('style.css');
  for (const f of ['potta', 'num', 'mplus']) assert.match(css, new RegExp(`assets/${f}\\.woff2`));
  assert.match(read('assets/OFL.txt'), /SIL Open Font License/);
});
