// 海の1こま（純粋な関数。渡した state は書きかえない）。画面・ボット・テストが同じ物を使う。
// えさを1マス動かす（または待つ）と、海の魚も1こま動く。巻きもどしは、前の state を出すだけ。
import { FISH, BAIT, WEIGHT } from './fish.js';

export const W = 10;
export const H = 9;
export const at = (x, y) => y * W + x;
export const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
export const DIRS = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0], W: [0, 0] };
// 渦の海では、左の端と右の端がつながる
const wrapX = (e, x) => (e.wrap ? (x + W) % W : x);
const gapX = (e, a, b) => { let d = b - a; if (e.wrap) { if (d > W / 2) d -= W; else if (d < -W / 2) d += W; } return d; };
export const far = (e, ax, ay, bx, by) => Math.abs(gapX(e, ax, bx)) + Math.abs(ay - by);
export const fishOf = (id) => (id === 'bait' ? BAIT : FISH[id]);

// 食いつくか（魚の大きさ f と、えさの大きさ t）
export function bites(f, t, P) {
  const d = f - t;
  return (d >= 1 && d <= P.max) || (d === 0 && P.same > 0 && t > 0);
}
export const eats = (t, f) => f < t;

// えさを入れる前の海 sea = { rocks: [マス], flow: {マス: 向き}, wrap, deep, holes, fish: [{id, sp, x, y, dx, dy, w}], boss: [{id, x, y, need, done}] }
// deep … 深いほど倍率が上がる（3だんごと）　holes … 投げられる列（なければ全部）
export function cast(sea, x, P) {
  const rock = new Uint8Array(W * H);
  for (const c of sea.rocks) rock[c] = 1;
  return {
    env: sea, rock, boss: sea.boss, fish: sea.fish, x, y: -1, path: [], line: P.line, free: P.freeWait,
    tip: 'bait', size: 0, w: P.start, chain: [], bites: 0, eaten: 0, dir: '', run: 0, blood: 0, t: 0, ev: [], caught: null,
  };
}

function grid(s, list) {
  const g = new Int16Array(W * H); // 0 空き　-1 岩　-2 糸　1〜 魚の番号+1
  for (let i = 0; i < g.length; i++) if (s.rock[i]) g[i] = -1;
  for (const c of s.path) if (!s.rock[c]) g[c] = -2;
  for (const b of s.boss) if (!b.done) g[at(b.x, b.y)] = -3;
  list.forEach((f, i) => { if (f) g[at(f.x, f.y)] = i + 1; });
  return g;
}

// 動かせるか。動かせない理由を返す（'' なら動かせる）
export function why(s, mv, P) {
  if (s.caught) return '主がかかった';
  const [dx, dy] = DIRS[mv];
  const x = wrapX(s.env, s.x + dx); const y = s.y + dy;
  if (mv === 'W') { if (s.y < 0) return 'まだ水の上'; if (s.line < 1 && !s.free) return '糸が足りない'; return ''; }
  if (s.y < 0 && mv !== 'D') return 'まだ水の上';
  if (s.y < 0 && s.env.holes && !s.env.holes.includes(s.x)) return '氷';
  if (!inside(x, y)) return '海の外';
  if (s.line < 1) return '糸が足りない';
  return blocked(s, x, y, P);
}
function blocked(s, x, y, P) {
  const c = at(x, y);
  if (s.rock[c] && !P.rock) return '岩';
  if (s.path.includes(c) && !P.cross) return '自分の糸';
  if (s.boss.some((b) => !b.done && at(b.x, b.y) === c)) return '主';
  const f = s.fish.find((q) => q.x === x && q.y === y);
  if (f) { const z = FISH[f.sp].size; if (!bites(z, s.size, P) && !eats(s.size, z)) return '魚がどかない'; }
  return '';
}

export function step(s0, mv, P) {
  if (why(s0, mv, P)) return null;
  const [dx, dy] = DIRS[mv];
  const s = { ...s0, x: wrapX(s0.env, s0.x + dx), y: s0.y + dy, path: s0.path, chain: s0.chain, ev: [], t: s0.t + 1 };
  if (mv === 'W') { if (s.free > 0) s.free -= 1; else s.line -= 1; s.run = 0; } else { s.line -= 1; s.run = s0.dir === mv ? s0.run + 1 : 1; s.path = [...s0.path, at(s.x, s.y)]; }
  s.dir = mv;
  const env = s0.env;
  const dist = (a, b, c, d) => far(env, a, b, c, d);
  const fish = s0.fish.map((f) => ({ ...f, on: 0, wall: 0 })); // on … 0 泳ぐ／1 えさへ来る／2 逃げる／3 気づいたが近づけない　wall … 糸にさえぎられた
  const g = grid(s, fish);
  const smell = s.blood > 0;
  if (s.blood > 0) s.blood -= 1;
  let combo = 0;

  const eat = (i) => {
    const f = fish[i]; if (!f) return;
    const from = s.w;
    s.w = (s.w + f.w) * P.eatMul; s.eaten += 1; s.line += P.lineEat; fish[i] = null; g[at(f.x, f.y)] = 0;
    s.ev.push({ k: 'eat', id: f.id, sp: f.sp, x: f.x, y: f.y, from, add: f.w, m: P.eatMul, w: s.w });
    if (P.blood) s.blood = 2;
  };
  const eatFrom = (i) => {
    const f = fish[i]; const sp = f.sp; eat(i);
    if (P.eatAll) fish.forEach((q, j) => { if (q && q.sp === sp) eat(j); });
    if (P.eatNear) fish.forEach((q, j) => { if (q && Math.abs(q.x - s.x) <= 1 && Math.abs(q.y - s.y) <= 1 && eats(s.size, FISH[q.sp].size)) eat(j); });
  };
  const bite = (i) => {
    const f = fish[i]; const F = FISH[f.sp]; const jump = F.size - s.size;
    combo += 1;
    const o = P.on; let m = P.mult + P.rise * s.bites; const why = [];
    const plus = (k, ok) => { if (o[k] && ok) { m += o[k]; why.push(k); } };
    plus('top', s.y <= 1); plus('bottom', s.y >= H - 3); plus('straight', s.run >= 3); plus('wait', mv === 'W'); plus('big', F.size >= 5);
    if (env.deep && s.y >= 3) { m += s.y >= 6 ? 1 : 0.5; why.push('deep'); }
    plus('combo', combo >= 2); plus('jump', jump === 3); plus('blood', smell);
    if (o.rock && nearRock(s)) { m += o.rock; why.push('rock'); }
    if (jump === 0) { m = P.same; why.length = 0; why.push('same'); }
    const from = s.w;
    s.w = (s.w + f.w) * m;
    s.tip = f.sp; s.size = F.size; s.bites += 1; s.line += P.lineBite; fish[i] = null;
    if (g[at(f.x, f.y)] > 0) g[at(f.x, f.y)] = 0;
    let loop = false;
    if (P.loop && F.size === 7) { s.size = 1; s.line += P.loop; loop = true; }
    s.chain = [...s.chain, f.sp];
    s.ev.push({ k: 'bite', id: f.id, sp: f.sp, fx: f.x, fy: f.y, x: s.x, y: s.y, from, add: f.w, m, why, w: s.w, loop, combo });
  };

  // えさが魚のいるマスに入ったとき
  const enter = () => {
    const here = at(s.x, s.y); const i = g[here] > 0 ? g[here] - 1 : -1;
    if (i >= 0) { if (bites(FISH[fish[i].sp].size, s.size, P)) bite(i); else eatFrom(i); }
    g[here] = -2;
  };
  enter();
  // 海流：入ると、糸を使わずに流れの先まで運ばれる
  if (env.flow && mv !== 'W') {
    for (let k = 0; k < W; k++) {
      const d = env.flow[at(s.x, s.y)]; if (!d) break;
      const nx = wrapX(env, s.x + DIRS[d][0]); const ny = s.y + DIRS[d][1];
      if (!inside(nx, ny) || g[at(nx, ny)] === -3) break;
      const i = g[at(nx, ny)] - 1; const q = i >= 0 ? fish[i] : null;
      if (blocked({ ...s, fish: [] }, nx, ny, P)) break;
      if (q && !bites(FISH[q.sp].size, s.size, P) && !eats(s.size, FISH[q.sp].size)) break;
      s.x = nx; s.y = ny; s.path = [...s.path, at(nx, ny)]; s.ev.push({ k: 'flow', x: nx, y: ny }); enter();
    }
  }

  // 小さい魚から順に動く（小さい魚が食われると、次に大きい魚がすぐ気づく）
  const order = fish.map((f, i) => i).filter((i) => fish[i]).sort((a, b) => FISH[fish[a].sp].size - FISH[fish[b].sp].size || a - b);
  for (const i of order) {
    const f = fish[i]; if (!f) continue;
    const F = FISH[f.sp];
    const want = bites(F.size, s.size, P);
    const d0 = dist(f.x, f.y, s.x, s.y);
    const sees = d0 <= F.see + P.light || smell;
    if (want && sees) {
      f.on = 1;
      for (let k = 0; k < F.speed && fish[i]; k++) {
        if (dist(f.x, f.y, s.x, s.y) <= (P.reach ?? 1)) { bite(i); break; }
        if (F.move === 's' && F.see <= 2) break; // 穴・底の魚は動かない
        if (!k) f.wall = roped(f); chase(f, i);
      }
      if (fish[i] && dist(f.x, f.y, s.x, s.y) <= (P.reach ?? 1) && F.speed > 1) bite(i);
      if (fish[i] && dist(f.x, f.y, s.x, s.y) >= d0) f.on = 3; // 岩・糸・ほかの魚にじゃまされて、近づけなかった
      continue;
    }
    if (F.flee && s.size > 0 && eats(s.size, F.size) && d0 <= 3 && flee(f, i)) { f.on = 2; continue; }
    for (let k = 0; k < F.speed; k++) if (!patrol(f, i, F)) break;
  }

  function go(f, i, x0, y, eatOk) {
    const x = wrapX(env, x0);
    if (!inside(x, y)) return false;
    const c = at(x, y); const v = g[c];
    if (v < 0) return false;
    if (v > 0) {
      const q = fish[v - 1];
      if (!eatOk || !eats(FISH[f.sp].size, FISH[q.sp].size)) return false;
      f.w += q.w * 2; fish[v - 1] = null; // 夢中で追う魚は、小さい魚を食って太る
      s.ev.push({ k: 'wild', id: q.id, by: f.id, sp: q.sp, x, y, w: f.w });
    }
    g[at(f.x, f.y)] = 0; f.x = x; f.y = y; g[c] = i + 1;
    return true;
  }
  // えさへまっすぐ行く次のマスに、糸があるか
  function roped(f) { const ax = gapX(env, f.x, s.x); const ay = s.y - f.y; const [mx, my] = Math.abs(ax) >= Math.abs(ay) ? [Math.sign(ax), 0] : [0, Math.sign(ay)]; const x = wrapX(env, f.x + mx); return inside(x, f.y + my) && g[at(x, f.y + my)] === -2 ? 1 : 0; }
  function chase(f, i) {
    const ax = gapX(env, f.x, s.x); const ay = s.y - f.y;
    const hx = Math.sign(ax); const hy = Math.sign(ay);
    const opts = Math.abs(ax) >= Math.abs(ay) ? [[hx, 0], [0, hy || 1], [0, -(hy || 1)]] : [[0, hy], [hx || 1, 0], [-(hx || 1), 0]];
    for (const [mx, my] of opts) { if ((mx || my) && go(f, i, f.x + mx, f.y + my, true)) { if (mx) f.dx = mx; return true; } }
    return false;
  }
  function flee(f, i) {
    let best = null; let bd = dist(f.x, f.y, s.x, s.y);
    for (const k of ['L', 'R', 'U', 'D']) { const [mx, my] = DIRS[k]; const x = wrapX(env, f.x + mx); const y = f.y + my; if (!inside(x, y) || g[at(x, y)] !== 0) continue; const d = dist(x, y, s.x, s.y); if (d > bd) { bd = d; best = [mx, my]; } }
    if (!best) return false;
    if (best[0]) f.dx = best[0];
    return go(f, i, f.x + best[0], f.y + best[1], false);
  }
  function patrol(f, i, F) {
    if (F.move === 's') return false;
    const mx = F.move === 'v' ? 0 : f.dx; const my = F.move === 'h' ? 0 : f.dy;
    if (go(f, i, f.x + mx, f.y + my, false)) return true;
    if (F.move === 'd') { // ななめは、ぶつかった向きだけ返す
      const ox = wrapX(env, f.x + f.dx); const okx = inside(ox, f.y) && g[at(ox, f.y)] === 0; const oky = inside(f.x, f.y + f.dy) && g[at(f.x, f.y + f.dy)] === 0;
      if (!okx) f.dx = -f.dx; if (!oky) f.dy = -f.dy; if (okx && oky) { f.dx = -f.dx; f.dy = -f.dy; }
      go(f, i, f.x + f.dx, f.y + f.dy, false); return false;
    }
    if (F.move === 'h') f.dx = -f.dx; else f.dy = -f.dy;
    go(f, i, f.x - mx, f.y - my, false);
    return false;
  }

  // 魚も海流に1マス流される（夢中の魚は流されない）
  if (env.flow) for (const i of order) { const f = fish[i]; if (!f || f.on === 1 || f.on === 3) continue; const d = env.flow[at(f.x, f.y)]; if (d && !(f.x === s.x && f.y === s.y)) go(f, i, f.x + DIRS[d][0], f.y + DIRS[d][1], false); }
  s.fish = fish.filter(Boolean);
  // 主：となりまで持っていくと、重さが足りていれば食いつく
  const b = s.boss.find((q) => !q.done && dist(q.x, q.y, s.x, s.y) === 1);
  if (b) {
    if (s.w >= b.need) { s.caught = b.id; s.ev.push({ k: 'boss', id: b.id, x: b.x, y: b.y, w: s.w }); } else s.ev.push({ k: 'small', id: b.id, need: b.need });
  }
  return s;
}
export const nearRock = (s) => !!s.rock[at(s.x, s.y)] || [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([a, b]) => { const x = wrapX(s.env, s.x + a); return inside(x, s.y + b) && s.rock[at(x, s.y + b)]; });

export function play(sea, x, moves, P) {
  let s = cast(sea, x, P); const all = [s];
  for (const m of moves) { s = step(s, m, P); if (!s) return null; all.push(s); }
  return all;
}
