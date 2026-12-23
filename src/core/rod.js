// 竿に付ける「力」。釣った魚がそのまま力になる。同じ魚をもう一度釣ると、だんが上がる（3まで）。
// p(P, lv) … 決まりの数 P を書きかえる（心臓部の sim.js が読む）。short(lv) … 札に出す短い文。
export const BASE = {
  line: 12,        // 糸の長さ（こまの数）
  start: 1,        // はじめのえさの重さ
  mult: 2,         // 食われたときの倍率
  max: 2,          // いくつ大きい魚まで食いつくか
  same: 0,         // 同じ大きさの魚も食いつく（値は、そのときの倍率）
  light: 0,        // えさに気づく広さ
  lineBite: 0,     // 食われるたびに のびる糸
  lineEat: 0,      // 食うたびに のびる糸
  freeWait: 0,     // 糸を使わずに待てる回数
  eatMul: 1.2,     // 魚を食ったときの倍率
  eatAll: false,   // 同じ魚を全部食う
  eatNear: false,  // まわり8マスも食う
  loop: 0,         // 大きさ7に食われると大きさ1にもどる（値は、のびる糸）
  rock: false,     // 岩を通れる
  cross: false,    // 自分の糸をまたげる
  blood: 0,        // 食うと海じゅうが気づく
  rise: 0,         // 食われるたびに 上がる倍率
  on: {},          // 場合で足す倍率：top bottom rock straight wait big combo jump blood
};
const add = (P, k, v) => { P.on[k] = (P.on[k] ?? 0) + v; };
const at = (list) => (lv) => list[lv - 1];

const D = (name, kind, vals, p, short) => ({ name, kind, vals, p: (P, lv) => p(P, vals[lv - 1]), short: (lv) => short(vals[lv - 1]) });
// kind … 糸（line）・倍（mult）・食う（eat）・大きさ（size）・海（sea）。札の色分け
export const POWER = {
  aji: D('長い糸', 'line', [5, 10, 18], (P, v) => { P.line += v; }, (v) => `糸 +${v}`),
  tai: D('めでたい', 'line', [2, 4, 6], (P, v) => { P.lineBite += v; }, (v) => `食われるたび 糸 +${v}`),
  kisu: D('えさ取り', 'line', [2, 3, 4], (P, v) => { P.lineEat += v; }, (v) => `魚を食うたび 糸 +${v}`),
  kurage: D('ただよい', 'line', [8, 16, 30], (P, v) => { P.freeWait += v; P.mult += v >= 30 ? 1 : v / 20; }, (v) => `${v}回まで 待っても糸がへらない　倍率 +${v >= 30 ? 1 : v / 20}`),
  ei: D('糸くぐり', 'line', [4, 8, 14], (P, v) => { P.cross = true; P.line += v; }, (v) => `自分の糸をまたげる　糸 +${v}`),

  tobi: D('水しぶき', 'mult', [2, 4, 6], (P, v) => add(P, 'top', v), (v) => `水面の2だんで食われると 倍率 +${v}`),
  hirame: D('底ねらい', 'mult', [3, 8, 15], (P, v) => add(P, 'bottom', v), (v) => `底の3だんで食われると 倍率 +${v}`),
  katsuo: D('一本づり', 'mult', [2, 4.5, 8], (P, v) => add(P, 'straight', v), (v) => `まっすぐ3マス進んで食われると 倍率 +${v}`),
  tako: D('待ちぶせ', 'mult', [2, 4, 6], (P, v) => add(P, 'wait', v), (v) => `待って食われると 倍率 +${v}`),
  shachi: D('群れのかり', 'mult', [2.5, 5, 8], (P, v) => add(P, 'combo', v), (v) => `一気食いの 2匹目から 倍率 +${v}`),
  maguro: D('大物ぐい', 'mult', [2.5, 5, 8], (P, v) => add(P, 'big', v), (v) => `大きさ5からに食われると 倍率 +${v}`),
  buri: D('出世', 'mult', [0.4, 0.8, 1.2], (P, v) => { P.rise += v; }, (v) => `食われるたび 倍率が ${v} ずつ上がる`),

  iwashi: D('むれ食い', 'eat', [0.1, 0.2, 0.4], (P, v) => { P.eatAll = true; P.eatMul += v; }, (v) => `食うと 海の同じ魚も全部食う　食う倍率 +${v}`),
  saba: D('丸のみ', 'eat', [0.3, 0.5, 0.8], (P, v) => { P.eatMul += v; }, (v) => `食う倍率 +${v}`),
  kujira: D('大口', 'eat', [0.15, 0.3, 0.5], (P, v) => { P.eatNear = true; P.eatMul += v; }, (v) => `食うと まわり8マスも食う　食う倍率 +${v}`),
  ebi: D('ごちそう', 'eat', [15, 35, 80], (P, v) => { P.start = Math.max(P.start, v); }, (v) => `はじめのえさが ${v} kg`),

  tatsu: D('生まれかわり', 'size', [4, 7, 12], (P, v) => { P.loop = v; }, (v) => `大きさ7に食われると 大きさ1にもどり 糸 +${v}`),
  fugu: D('ふくらみ', 'size', [1.4, 1.7, 2], (P, v) => { P.same = v; }, (v) => `同じ大きさの魚も食いつく（そのときの倍率は ${v}）`),
  ika: D('かくれみの', 'size', [0.5, 1, 1.5], (P, v) => { P.max = 1; P.mult += v; }, (v) => `1つ大きい魚だけ食いつく　倍率 +${v}`),
  manbou: D('のんびり屋', 'size', [7, 18, 36], (P, v) => { P.max = Math.max(P.max, 3); add(P, 'jump', v); }, (v) => `3つ大きい魚も食いつく　そのとき倍率 +${v}`),

  ankou: D('灯り', 'sea', [2, 3, 4], (P, v) => { P.light += v; P.mult += (v - 1) / 2; }, (v) => `魚が気づく広さ +${v}　倍率 +${(v - 1) / 2}`),
  same: D('血のにおい', 'sea', [1.5, 3.5, 6], (P, v) => { P.blood = 1; add(P, 'blood', v); }, (v) => `食うと 海じゅうの魚が気づく　次の倍率 +${v}`),
  daiou: D('長いうで', 'sea', [2, 3, 4], (P, v) => { P.reach = Math.max(P.reach ?? 1, v); P.line += v; }, (v) => `${v}マス先の魚も、岩ごしに食いつく　糸 +${v}`),
  anago: D('岩ぬけ', 'sea', [1, 2.5, 4.5], (P, v) => { P.rock = true; add(P, 'rock', v); }, (v) => `岩を通れる　岩のとなりで食われると 倍率 +${v}`),
};

// 竿（[{id, lv}]）から決まりの数を作る
export function rules(rod, extra = {}) {
  const P = { ...BASE, ...extra, on: {} };
  const late = [];
  for (const r of rod) { if (r.id === 'manbou') late.push(r); else POWER[r.id].p(P, r.lv); }
  for (const r of late) POWER[r.id].p(P, r.lv);
  return P;
}
