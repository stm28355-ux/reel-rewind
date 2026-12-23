// 通しのボット（1日ぶん）。釣り合いを測る道具とテストが使う。
//   wise … 工夫する人：次の1投が一番重くなる力を選ぶ
//   plain … ふつうの人：投げる列を少しだけ試し、浅く先を読む
//   heavy … いつも一番重い1投を上げ、付いた力はそのまま
import { newDay, rulesOf, land, isOver, fit, refresh } from './game.js';
import { search } from './bot.js';
import { after } from './sea.js';
import { rngFrom, seedOf, shuffle } from './rng.js';

const STYLE = { wise: { width: 50, look: 8, cols: 10, cand: 24 }, plain: { width: 5, look: 3, cols: 4, cand: 5 }, heavy: { width: 12, look: 0, cols: 10, cand: 0 } };

export function playDay(seaId, seed, style = 'wise', { stop = true, avoid = null, only = null, wave = 0 } = {}) {
  const o = STYLE[style]; const r = rngFrom(seedOf('bot', seaId, seed, style)); let d = newDay(seaId, seed, wave); const log = [];
  while (!isOver(d)) {
    const P = rulesOf(d); const left = d.world.boss.filter((b) => !b.done);
    if (!left.length && stop) break;
    const cols = d.world.holes ?? shuffle(r, Array.from({ length: 10 }, (_, i) => i)).slice(0, o.cols);
    const goal = left.find((b) => b.need < Math.max(d.best * 30, 1000))?.id ?? null;
    const a = search(d.world, P, { width: o.width, xs: cols });
    const g = goal ? search(d.world, P, { width: o.width, xs: cols, goal }) : null;
    const caught = Object.values({ ...a.boss, ...(g?.boss ?? {}) }).sort((p, q) => q.s.w - p.s.w)[0];
    if (caught) { log.push({ sp: caught.s.caught, w: caught.s.w, n: caught, boss: true }); d = land(d, caught.s, { x: caught.x, moves: caught.p }); continue; }
    if (!a.best?.s.bites && !Object.keys(a.bySp).length) { log.push({ sp: null, w: 0, renew: true }); d = refresh(d); continue; }
    if (!a.best?.s.bites) a.best = Object.values(a.bySp).sort((p, q) => q.s.w - p.s.w)[0];
    let pick = null;
    if (style === 'heavy') { const f = fit(d, a.best.s.tip); pick = { n: a.best, slot: f === 'full' ? Math.floor(r() * d.slots) : null, take: true }; } else {
      let bv = -1; let list = Object.entries(a.bySp).filter(([sp]) => sp !== avoid && (!only || only(sp)));
      if (o.cand < list.length) list = shuffle(r, list).slice(0, o.cand);
      if (!list.length) list = [[a.best.s.tip, a.best]];
      for (const [sp, n] of list) {
        const f = fit(d, sp); const ways = f === 'full' ? [null, ...d.rod.map((_, i) => i)] : [null];
        for (const slot of ways) {
          const take = !(f === 'full' && slot == null) && f !== 'max';
          const e = land(d, n.s, { take, slot }); if (isOver(e)) { const v = Math.log10(n.s.w); if (v > bv) { bv = v; pick = { n, slot, take }; } continue; }
          const v = Math.log10(search(e.world, rulesOf(e), { width: o.look, xs: d.world.holes ?? undefined }).best?.s.w ?? 1);
          if (v > bv) { bv = v; pick = { n, slot, take }; }
        }
      }
    }
    log.push({ sp: pick.n.s.tip, w: pick.n.s.w, top: a.best.s.w, n: pick.n, take: pick.take });
    d = land(d, pick.n.s, { take: pick.take, slot: pick.slot, x: pick.n.x, moves: pick.n.p });
  }
  return { d, log };
}
export { after };
