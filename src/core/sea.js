// 海を作る（種から決まる）。岩・主・魚の並びと、次に来る魚の列。
import { FISH } from './fish.js';
import { rngFrom, pick, shuffle, seedOf } from './rng.js';
import { W, H, at, inside, DIRS } from './sim.js';

export const COUNT = 16; // 海にいる魚の数
// どの深さに、どの大きさがいるか
export const BAND = { 1: [0, 4], 2: [0, 4], 3: [2, 6], 4: [3, 7], 5: [4, 8], 6: [4, 8], 7: [5, 8] };
// 来る順番（大きさ）。どこで切っても小さい魚が多めになる
const TIDE = [1, 2, 3, 1, 4, 2, 1, 5, 3, 2, 1, 6, 4, 2, 7, 3];

const rowOf = (r, sp) => {
  const F = FISH[sp]; let [a, b] = BAND[F.size];
  if (sp === 'tobi') [a, b] = [0, 1];
  if (sp === 'hirame' || sp === 'ankou') [a, b] = [H - 2, H - 1];
  return a + Math.floor(r() * (b - a + 1));
};

// 魚の顔ぶれ：大きさごとに選ぶ（この海で釣れる力が決まる）
export function cast12(r, pool) {
  const by = (n) => pool.filter((id) => FISH[id].size === n);
  const out = {};
  for (let n = 1; n <= 7; n++) out[n] = shuffle(r, by(n)).slice(0, n === 7 ? 1 : 2);
  return out;
}

// 水面から、岩と主をよけて、どの主のとなりにも行けるか
export function reach(rocks, boss, wrap) {
  const wall = new Set([...rocks, ...boss.map((b) => at(b.x, b.y))]); const seen = new Set([0]); const q = [[0, 0]];
  while (q.length) {
    const [x, y] = q.pop();
    for (const [dx, dy] of Object.values(DIRS)) { const X = wrap ? (x + dx + W) % W : x + dx; const Y = y + dy; const c = at(X, Y); if (!inside(X, Y) || seen.has(c) || wall.has(c)) continue; seen.add(c); q.push([X, Y]); }
  }
  return boss.every((b) => Object.values(DIRS).some(([dx, dy]) => inside(b.x + dx, b.y + dy) && seen.has(at(b.x + dx, b.y + dy))));
}

export function makeSea(seed, def) {
  const r = rngFrom(seedOf('sea', def.id, seed));
  const cast = cast12(r, def.pool);
  const used = new Set();
  // 主の住みか：底に2つ、横の壁に1つ
  const spots = [[1 + Math.floor(r() * 2), H - 1], [W - 2 - Math.floor(r() * 2), H - 1], [pick(r, [0, W - 1]), 4 + Math.floor(r() * 2)]];
  const order = shuffle(r, spots);
  const boss = def.boss.map((b, i) => ({ id: b.id, need: b.need, x: order[i][0], y: order[i][1], done: false }));
  for (const b of boss) used.add(at(b.x, b.y));
  const rocks = [];
  let guard = 0;
  while (rocks.length < def.rocks && guard++ < 400) {
    const x = Math.floor(r() * W); const y = 2 + Math.floor(r() * (H - 2)); const c = at(x, y);
    if (used.has(c) || rocks.includes(c)) continue;
    // 主の入口（となりのマス）はふさがない。岩は底と横に寄せる
    if (boss.some((b) => Math.abs(b.x - x) + Math.abs(b.y - y) === 1)) continue;
    if (r() > (y >= 6 ? 0.9 : x < 2 || x > W - 3 ? 0.6 : 0.22)) continue;
    if (!reach([...rocks, c], boss, !!def.wrap)) continue; // 主への道をふさぐ岩は置かない
    rocks.push(c);
  }
  for (const c of rocks) used.add(c);
  const sea = { rocks, boss, fish: [], nid: 1, tide: 0, cast };
  if (def.wrap) sea.wrap = true;
  if (def.deep) sea.deep = true;
  if (def.holes) sea.holes = shuffle(r, [[0, 1, 2], [3, 4, 5, 6], [7, 8, 9]].map((g) => pick(r, g))).sort((a, b) => a - b);
  if (def.flows) sea.flow = makeFlow(r, def.flows, used);
  // 来る魚の列（十分長く）
  sea.queue = makeQueue(r, cast, 160);
  return fill(sea);
}

// 海流：まっすぐな帯（横か縦）。先に岩や主がない所だけ
function makeFlow(r, n, used) {
  const flow = {}; let made = 0; let guard = 0;
  while (made < n && guard++ < 300) {
    const d = pick(r, ['L', 'R', 'U', 'D']); const [dx, dy] = DIRS[d]; const len = 3 + Math.floor(r() * 3);
    let x = Math.floor(r() * W); let y = 1 + Math.floor(r() * (H - 2)); const cells = [];
    for (let k = 0; k < len; k++) { cells.push([x, y]); x += dx; y += dy; }
    // 帯の先（出口）まで空いていて、ほかの帯ととなり合わない
    if (cells.concat([[x, y]]).some(([a, b]) => !inside(a, b) || used.has(at(a, b)))) continue;
    if (cells.some(([a, b]) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([p, q]) => flow[at(a + p, b + q)] && inside(a + p, b + q)))) continue;
    for (const [a, b] of cells) flow[at(a, b)] = d;
    made += 1;
  }
  return flow;
}

function makeQueue(r, cast, n) {
  const count = {};
  return Array.from({ length: n }, (_, i) => {
    const size = TIDE[i % TIDE.length]; count[size] = (count[size] ?? -1) + 1;
    const sp = cast[size][count[size] % cast[size].length];
    return { sp, y: rowOf(r, sp), x: Math.floor(r() * W), dx: r() < 0.5 ? -1 : 1, dy: r() < 0.5 ? -1 : 1 };
  });
}

// 魚が減った分だけ、列の頭から海に入れる
export function fill(sea0) {
  const sea = { ...sea0, fish: [...sea0.fish] };
  const busy = new Set([...sea.rocks, ...sea.boss.filter((b) => !b.done).map((b) => at(b.x, b.y)), ...sea.fish.map((f) => at(f.x, f.y))]);
  const put = (sp, x0, y, dx, dy) => {
    for (let k = 0; k < W; k++) { // その段で一番近い空き
      for (const x of k ? [x0 - k, x0 + k] : [x0]) {
        if (x < 0 || x >= W) continue; const c = at(x, y); if (busy.has(c)) continue;
        busy.add(c); sea.fish.push({ id: sea.nid++, sp, x, y, dx, dy, w: FISH[sp].w, fresh: 1 }); return true;
      }
    }
    return false;
  };
  while (sea.fish.length < COUNT && sea.tide < sea.queue.length) {
    const q = sea.queue[sea.tide++]; const F = FISH[q.sp];
    for (let k = 0; k < F.school; k++) put(q.sp, Math.min(W - 1, Math.max(0, q.x + k)), q.y, q.dx, q.dy);
  }
  return sea;
}

// 1投のあとの海（残った魚の場所と太り方は、そのまま次の投げに続く）
export function after(sea, s) {
  return fill({ ...sea, fish: s.fish.map(({ on, fresh, ...f }) => f), boss: sea.boss.map((b) => (b.id === s.caught ? { ...b, done: true } : b)) });
}

// 魚を全部入れかえる
export const renew = (sea) => fill({ ...sea, fish: [] });
