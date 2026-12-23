// 心臓部：決まりどおりに動くか、state を書きかえないか、同じ動きなら同じ結果か
import test from 'node:test';
import assert from 'node:assert/strict';
import { W, H, at, cast, step, why, play, bites, eats, far } from '../src/core/sim.js';
import { FISH, WEIGHT } from '../src/core/fish.js';
import { POWER, rules, BASE } from '../src/core/rod.js';
import { SEAS, BOSS, GIFT } from '../src/core/seas.js';
import { makeSea, COUNT } from '../src/core/sea.js';
import { newDay, rulesOf, land, fit, attach, digits, refresh, stuck, drop, replay, isOver, SLOTS, MAXLV, needOf, WAVE } from '../src/core/game.js';
import { search, toBoss } from '../src/core/bot.js';
import { rngFrom, pick } from '../src/core/rng.js';

const f = (id, sp, x, y, o = {}) => ({ id, sp, x, y, dx: 1, dy: 1, w: FISH[sp].w, ...o });
const sea = (fish, o = {}) => ({ rocks: [], boss: [], fish, ...o });
const P = (rod = [], x = {}) => rules(rod, x);
const last = (s, x, m, p = P()) => play(s, x, m, p)?.at(-1);

test('1つか2つ大きい魚が食いつき、重さは（今＋魚）×2', () => {
  const s = last(sea([f(1, 'kurage', 3, 1)]), 3, 'D');
  assert.equal(s.tip, 'kurage'); assert.equal(s.size, 1); assert.equal(s.w, (WEIGHT[0] + FISH.kurage.w) * 2);
  assert.ok(bites(3, 1, P()) && !bites(4, 1, P()) && !bites(1, 1, P()) && eats(3, 2));
});
test('3つ大きい魚は、どいてくれず、食いつきもしない', () => {
  const s = cast(sea([f(1, 'fugu', 3, 0)]), 3, P());
  assert.equal(why(s, 'D', P()), '魚がどかない'); assert.equal(step(s, 'D', P()), null);
});
test('小さい魚に当てると食べて ×1.2。大きさは変わらない', () => {
  const c = { ...cast(sea([f(1, 'fugu', 3, 0)]), 3, P()), tip: 'buri', size: 5, w: 100 };
  const s = step(c, 'D', P()); assert.equal(s.size, 5); assert.equal(s.eaten, 1); assert.equal(s.w, (100 + FISH.fugu.w) * 1.2);
});
test('同じこまで、小さい順に次々と食いつく', () => {
  const s = last(sea([f(1, 'kurage', 3, 1), f(2, 'ika', 2, 0), f(3, 'buri', 4, 0)]), 3, 'D');
  assert.deepEqual(s.chain, ['kurage', 'ika', 'buri']); assert.equal(s.ev.filter((e) => e.k === 'bite').at(-1).combo, 3);
});
test('自分の糸はまたげず、魚も糸を通れない', () => {
  const p = P([], { line: 30 }); const s = last(sea([]), 3, 'DDRU', p); assert.equal(why(s, 'L', p), '自分の糸');
  let q = last(sea([f(1, 'same', 0, 2, { dx: 1 })]), 3, 'DDDD', p); for (let i = 0; i < 12; i++) { q = step(q, 'W', p); assert.ok(q.fish[0].x < 3, '糸の向こうへ行かない'); }
});
test('岩・海の外・氷・糸の残りで止まる', () => {
  assert.equal(why(cast(sea([], { rocks: [at(3, 0)] }), 3, P()), 'D', P()), '岩');
  assert.equal(why(cast(sea([], { holes: [1] }), 3, P()), 'D', P()), '氷');
  const s = last(sea([]), 0, 'D'); assert.equal(why(s, 'L', P()), '海の外'); assert.equal(why({ ...s, line: 0 }, 'D', P()), '糸が足りない');
});
test('海流は、糸を使わずに先まで運ぶ。うずの海は、はしがつながる', () => {
  const s = last(sea([], { flow: { [at(3, 1)]: 'R', [at(4, 1)]: 'R', [at(5, 1)]: 'R' } }), 3, 'DD'); assert.deepEqual([s.x, s.y, s.line], [6, 1, BASE.line - 2]);
  const q = last(sea([], { wrap: true }), 0, 'DL'); assert.equal(q.x, W - 1); assert.equal(far({ wrap: true }, 0, 0, W - 1, 0), 1); assert.equal(far({}, 0, 0, W - 1, 0), W - 1);
});
test('主は、となりまで運んだ重さが足りる時だけ食いつく', () => {
  const b = [{ id: 'umigame', x: 3, y: 2, need: 5, done: false }]; const s = last(sea([f(1, 'kurage', 3, 1)], { boss: b }), 3, 'DDW'.slice(0, 2));
  assert.equal(s.caught, 'umigame'); assert.equal(why(s, 'U', P()), '主がかかった');
  const q = last(sea([], { boss: b }), 3, 'DD'); assert.equal(q.caught, null); assert.equal(q.ev.at(-1).k, 'small');
});
test('step は、渡した state も海も書きかえない。同じ動きなら同じ結果', () => {
  for (const def of SEAS) for (let seed = 1; seed <= 4; seed++) {
    const d = newDay(def.id, seed); const p = rulesOf(d); const r = rngFrom(seed * 7); const before = JSON.stringify(d.world); let s = cast(d.world, def.holes ? d.world.holes[0] : 4, p); let ms = '';
    for (let i = 0; i < 14; i++) { const l = ['U', 'D', 'L', 'R', 'W'].filter((m) => !why(s, m, p)); if (!l.length) break; const m = pick(r, l); const snap = JSON.stringify(s); const n = step(s, m, p); assert.equal(JSON.stringify(s), snap); assert.equal(JSON.stringify(step(s, m, p)), JSON.stringify(n)); s = n; ms += m; }
    assert.equal(JSON.stringify(d.world), before); assert.ok(ms.length);
    const spots = s.fish.map((q) => at(q.x, q.y)); assert.equal(new Set(spots).size, spots.length, '魚が重ならない'); assert.ok(s.fish.every((q) => q.x >= 0 && q.x < W && q.y >= 0 && q.y < H && !d.world.rocks.includes(at(q.x, q.y))));
  }
});
test('海：どの海も、魚が足りて、重ならず、主の入口がふさがっていない', () => {
  for (const def of SEAS) for (let seed = 1; seed <= 60; seed++) {
    const s = makeSea(seed, def); const cs = [...s.rocks, ...s.boss.map((b) => at(b.x, b.y)), ...s.fish.map((q) => at(q.x, q.y))]; assert.equal(new Set(cs).size, cs.length, `${def.id}${seed}`); assert.ok(s.fish.length >= COUNT); assert.equal(s.rocks.length, def.rocks);
    // 投げられる列から、岩だけをよけて主のとなりまで行ける
    const seen = new Set(); const q = (s.holes ?? Array.from({ length: W }, (_, i) => i)).map((x) => [x, 0]).filter(([x, y]) => !s.rocks.includes(at(x, y))); q.forEach(([x, y]) => seen.add(at(x, y))); const wall = new Set([...s.rocks, ...s.boss.map((b) => at(b.x, b.y))]);
    while (q.length) { const [x, y] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = s.wrap ? (x + a + W) % W : x + a; const Y = y + b; if (X < 0 || X >= W || Y < 0 || Y >= H || seen.has(at(X, Y)) || wall.has(at(X, Y))) continue; seen.add(at(X, Y)); q.push([X, Y]); } }
    for (const b of s.boss) assert.ok([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => b.x + a >= 0 && b.x + a < W && b.y + c >= 0 && b.y + c < H && seen.has(at(b.x + a, b.y + c))), `${def.id}${seed} ${b.id} へ行けない`);
  }
});
test('力：24の魚に1つずつあり、3だんとも決まりを変える。だんが上がるほど強い', () => {
  assert.deepEqual(Object.keys(POWER).sort(), Object.keys(FISH).sort()); const base = JSON.stringify(rules([]));
  for (const [id, p] of Object.entries(POWER)) { const l = [1, 2, 3].map((lv) => JSON.stringify(rules([{ id, lv }]))); assert.equal(new Set([base, ...l]).size, 4, id); assert.ok(p.vals[0] < p.vals[1] && p.vals[1] < p.vals[2], id); for (const lv of [1, 2, 3]) { assert.ok(p.short(lv).includes(String(p.vals[lv - 1])) || id === 'ankou' || id === 'kurage', `${id} の文に数がない`); assert.ok([...p.short(lv)].length <= 34, `${id}：${p.short(lv)}`); } }
  assert.equal(new Set(Object.values(POWER).map((p) => p.name)).size, 24);
});
test('竿：同じ魚は だんが上がり、3で止まる。いっぱいなら替える', () => {
  let d = newDay('iso', 1); for (const id of ['aji', 'saba', 'tai', 'buri']) { assert.equal(fit(d, id), 'new'); d = { ...d, rod: attach(d, id) }; } assert.equal(d.rod.length, SLOTS); assert.equal(fit(d, 'ika'), 'full'); assert.equal(attach(d, 'ika', 2)[2].id, 'ika'); assert.deepEqual(attach(d, 'ika'), d.rod);
  for (let i = 1; i < MAXLV; i++) { assert.equal(fit(d, 'aji'), 'lv'); d = { ...d, rod: attach(d, 'aji') }; } assert.equal(fit(d, 'aji'), 'max'); assert.equal(d.rod[0].lv, MAXLV);
});
test('宝・けた・波：約束どおりに効く', () => {
  assert.deepEqual([999, 1000, 9999, 10000, 1e8].map(digits), [0, 1, 1, 2, 6]); const d = newDay('iso', 1); const p0 = rulesOf(d);
  for (const [g, k, v] of [['line', 'line', p0.line + 4], ['mult', 'mult', p0.mult + 1], ['start', 'start', 50]]) assert.equal(rulesOf({ ...d, gifts: [g] })[k], v);
  const w = newDay('iso', 1, 2); assert.equal(rulesOf(w).line, p0.line + 2); assert.equal(w.world.boss[0].need, needOf(SEAS[0].boss[0].need, 2)); assert.equal(needOf(100, 1), 100 * WAVE);
  const c = { ...cast(d.world, 4, p0), caught: 'utsubo', tip: 'tai', bites: 3, w: 20000 }; const e = land(d, c); assert.equal(e.slots, SLOTS + 1); assert.ok(e.world.boss.find((b) => b.id === 'utsubo').done); assert.equal(e.rod.length, 0);
  for (const b of Object.values(BOSS)) assert.ok(GIFT[b.gift]); for (const s of SEAS) assert.ok(s.boss[0].need < s.boss[1].need && s.boss[1].need < s.boss[2].need);
});
test('記録から、同じ1日をもう一度作れる（入れかえ・外す を含む）', () => {
  let d = newDay('sango', 9, 1); const go = () => { const n = search(d.world, rulesOf(d), { width: 8 }); const b = n.best; const s = b.s.bites ? b : Object.values(n.bySp)[0]; const full = fit(d, s.s.tip) === 'full'; d = land(d, s.s, { moves: s.p, x: s.x, slot: full ? 1 : null }); };
  go(); go(); d = refresh(d); go(); d = drop(d, 0); while (!isOver(d)) go();
  const e = replay('sango', 9, d.log, 1); assert.deepEqual(JSON.parse(JSON.stringify(e)), JSON.parse(JSON.stringify(d)));
});
test('はじめての1日：金の道だけで 5連・1,000kg をこえる（main.js の FIRST）', async () => {
  const { readFileSync } = await import('node:fs'); const seed = +/FIRST = (\d+)/.exec(readFileSync(new URL('../src/ui/main.js', import.meta.url), 'utf8'))[1]; const d = newDay('iso', seed); const p = rulesOf(d); let s = null;
  for (let k = 0; k < 5; k++) { const b = s ? search(s.env, p, { width: 10, from: s, maxT: 22 }).best : search(d.world, p, { width: 5, maxT: 20 }).best; let q = s ?? cast(d.world, b.x, p); const n = q.bites; for (const m of b.p) { assert.notEqual(m, 'W', '待つ所はない'); q = step(q, m, p); if (q.bites > n) break; } s = q; if (s.bites >= 5) break; }
  assert.ok(s.bites >= 5 && s.w >= 1000);
});
test('糸にさえぎられた魚・近づけない魚に、印が付く（来る魚と見分ける）', () => {
  const p = P([], { line: 30 }); const tip = (s) => ({ ...s, tip: 'saba', size: 2 }); // たいは4マス先まで気づく
  const s = step(tip(last(sea([f(1, 'tai', 0, 2)]), 3, 'DDDDRU', p)), 'W', p); // 糸の縦の線が、たいと えさの間にある
  assert.equal(s.fish[0].wall, 1); assert.equal(s.fish[0].on, 3);
  const open = step(tip(last(sea([f(1, 'tai', 8, 2)]), 4, 'DDD', p)), 'W', p); assert.equal(open.fish[0].wall, 0); assert.equal(open.fish[0].on, 1);
});
test('食いつく魚が1匹もいない海だけ、ただで入れかわる。記録からも同じ日になる', () => {
  const d = newDay('iso', 77); assert.equal(stuck(d), false); assert.equal(refresh(d).casts, d.casts - 1);
  const big = { ...d, casts: 1, world: { ...d.world, fish: d.world.fish.filter((q) => FISH[q.sp].size > 2) } }; assert.equal(stuck(big), true);
  const e = refresh(big); assert.equal(e.casts, 1); assert.equal(e.n, big.n); assert.equal(stuck(e), false); assert.deepEqual(e.log.at(-1), [-1, '', 1]);
  const paid = replay('iso', 77, [[-1, '', 0]]); const free = replay('iso', 77, [[-1, '', 1]]); assert.equal(paid.casts, free.casts - 1); assert.deepEqual(paid.world, free.world);
});
test('見立ては、重さが足りて糸で届く主への道を返す', () => {
  const b = [{ id: 'umigame', x: 6, y: 2, need: 5, done: false }]; const p = P(); const s = last(sea([f(1, 'kurage', 3, 1)], { boss: b }), 3, 'D');
  const n = toBoss(s, p); let q = s; for (const m of n.p) q = step(q, m, p); assert.equal(q.caught, 'umigame');
  assert.equal(toBoss({ ...s, w: 4 }, p), null); assert.equal(toBoss({ ...s, line: 1 }, p), null);
});
