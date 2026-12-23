// 1日（1試合）の進み。渡した state は書きかえない。
import { FISH } from './fish.js';
import { rules } from './rod.js';
import { makeSea, after, renew } from './sea.js';
import { seaOf, GIFT, BOSS } from './seas.js';
import { cast, step, bites } from './sim.js';
import { HOURS, hourOf, makeHours } from './hours.js';

export const SAVE_VERSION = 1;
export const SLOTS = 4;
export const MAXLV = 3;

// wave … 波の高さ（0〜）。1つ上がるごとに、主のいる重さが WAVE 倍・始めの糸が +1
export const WAVE = 8;
export const MAXWAVE = 4;
export const needOf = (need, wave) => need * WAVE ** wave;
export function newDay(seaId, seed, wave = 0) {
  const def0 = seaOf(seaId); const def = { ...def0, boss: def0.boss.map((b) => ({ ...b, need: needOf(b.need, wave) })) };
  return { v: SAVE_VERSION, sea: seaId, seed, wave, hours: makeHours(seaId, seed), world: makeSea(seed, def), rod: [], slots: SLOTS, casts: def.casts, n: 0, best: 0, total: 0, gifts: [], caught: [], log: [], hist: [] };
}
// 一投の重さのけたが上がるたびに、糸が1のびる（1,000 kg から）
export const digits = (w) => Math.max(0, Math.floor(Math.log10(Math.max(1, w)) + 1e-9) - 2);
export function rulesOf(d) {
  const P = rules(d.rod);
  for (const g of d.gifts) GIFT[g].p(P);
  const h = hourOf(d); if (h) HOURS[h].p(P);
  P.line += digits(d.best) + (d.wave ?? 0);
  return P;
}
export const isOver = (d) => d.casts <= 0;
export const won = (d) => { const b = seaOf(d.sea).boss; return d.caught.includes(b[b.length - 1].id); };

// 釣った魚を竿に付けると、どうなるか。lv … だんが上がる／new … 空いた所に付く／full … どれかと替える／max … もう上がらない
export function fit(d, sp) {
  const o = d.rod.find((r) => r.id === sp);
  if (o) return o.lv >= MAXLV ? 'max' : 'lv';
  return d.rod.length < d.slots ? 'new' : 'full';
}
export function attach(d, sp, slot = null) {
  const f = fit(d, sp);
  if (f === 'lv') return d.rod.map((r) => (r.id === sp ? { ...r, lv: r.lv + 1 } : r));
  if (f === 'new') return [...d.rod, { id: sp, lv: 1 }];
  if (f === 'full' && slot != null) return d.rod.map((r, i) => (i === slot ? { id: sp, lv: 1 } : r));
  return d.rod;
}

// 上げる：s は sim の今。take … 竿に付けるか、slot … 替える所
export function land(d, s, { take = true, slot = null, moves = '', x = 0 } = {}) {
  const e = { ...d, casts: d.casts - 1, n: d.n + 1, total: d.total + s.w, best: Math.max(d.best, s.w), world: after(d.world, s) };
  if (s.caught) {
    const b = BOSS[s.caught]; e.caught = [...d.caught, b.id]; e.gifts = [...d.gifts, b.gift];
    if (b.gift === 'slot') e.slots += 1;
    if (b.gift === 'casts') e.casts += 2;
  } else if (take && FISH[s.tip]) e.rod = attach(d, s.tip, slot);
  e.hist = [...d.hist, { sp: s.caught ?? s.tip, w: s.w, n: s.bites, boss: !!s.caught }];
  e.log = [...d.log, [x, moves, take ? (slot ?? -1) : -2]];
  return e;
}

// えびに食いつく大きさの魚が、海に1匹もいない（かくれみのなど。このままでは投げられない）
export const stuck = (d) => { const P = rulesOf(d); return !d.world.fish.some((f) => bites(FISH[f.sp].size, 0, P)); };
// 海の魚を全部入れかえる（投げ1回ぶん。手詰まりの時だけ、ただ）
export const refresh = (d, free = stuck(d)) => ({ ...d, casts: d.casts - (free ? 0 : 1), n: d.n + (free ? 0 : 1), world: renew(d.world), log: [...d.log, [-1, '', free ? 1 : 0]] });
// 竿から1つ外す（投げは使わない）
export const drop = (d, i) => ({ ...d, rod: d.rod.filter((_, j) => j !== i), log: [...d.log, [-2, '', i]] });

// 記録（列・動き・付け方）から、同じ1日をもう一度作る
export function replay(seaId, seed, log, wave = 0) {
  let d = newDay(seaId, seed, wave);
  for (const [x, moves, slot] of log) {
    if (isOver(d)) return null;
    if (x === -1) { d = refresh(d, slot === 1); continue; }
    if (x === -2) { d = drop(d, slot); continue; }
    const P = rulesOf(d); let s = cast(d.world, x, P);
    for (const m of moves) { s = step(s, m, P); if (!s) return null; }
    if (!s.bites) return null;
    d = land(d, s, { take: slot !== -2, slot: slot >= 0 ? slot : null, moves, x });
  }
  return d;
}
