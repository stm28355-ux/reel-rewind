// 海5つ。pool … いる魚（大きさごとに2種ずつ選ばれる）、boss … 主3匹と、釣るともらえる宝。
export const GIFT = {
  slot: { name: '木札 +1枚', p: () => {} },
  line: { name: '糸 +4', p: (P) => { P.line += 4; } },
  mult: { name: '倍率 +1', p: (P) => { P.mult += 1; } },
  casts: { name: '投げ +2回', p: () => {} },
  start: { name: 'はじめのえさ 重さ ×50', p: (P) => { P.start *= 50; } },
};
const all = ['iwashi', 'aji', 'kurage', 'tatsu', 'saba', 'kisu', 'tobi', 'ebi', 'tai', 'ika', 'fugu', 'anago', 'katsuo', 'tako', 'hirame', 'buri', 'ankou', 'ei', 'maguro', 'same', 'manbou', 'shachi', 'kujira', 'daiou'];
const no = (...x) => all.filter((k) => !x.includes(k));
const B = (id, name, need, gift) => ({ id, name, need, gift });

export const SEAS = [
  { id: 'iso', name: 'いその海', rule: '岩かげに魚がひそむ', rocks: 10, casts: 12, pool: no('tatsu', 'daiou', 'manbou'),
    boss: [B('umigame', 'うらしまがめ', 400, 'line'), B('utsubo', 'ぬしうつぼ', 10000, 'slot'), B('ryugu', 'りゅうぐうのつかい', 1200000, 'mult')] },
  { id: 'sango', name: 'さんごの海', rule: '海流に乗ると、糸を使わずに運ばれる', rocks: 7, flows: 3, casts: 12, pool: no('anago', 'ankou', 'daiou', 'aji'),
    boss: [B('umiushi', 'おおうみうし', 600, 'casts'), B('napoleon', 'ナポレオンさかな', 20000, 'line'), B('manta', 'そらとぶマンタ', 8000000, 'mult')] },
  { id: 'uzu', name: 'うずの海', rule: '左のはしと右のはしが、つながっている', rocks: 9, wrap: true, casts: 12, pool: no('hirame', 'kujira', 'kisu'),
    boss: [B('kappa', 'うみがっぱ', 1000, 'slot'), B('kraken', 'おおだこ', 40000, 'casts'), B('orochi', 'うずのおろち', 15000000, 'mult')] },
  { id: 'fukai', name: 'ふかい海', rule: '深いほど、倍率が上がる', rocks: 12, deep: true, casts: 12, pool: no('tobi', 'saba', 'katsuo'),
    boss: [B('fukuro', 'ふくろうなぎ', 1500, 'start'), B('kani', 'たかあしがに', 100000, 'slot'), B('kodai', 'いきたかせき', 200000000, 'mult')] },
  { id: 'koori', name: 'こおりの海', rule: '氷の穴からしか、投げられない', rocks: 11, holes: 3, casts: 12, pool: no('hirame', 'tai', 'ebi'),
    boss: [B('todo', 'ねむりとど', 2500, 'line'), B('ikkaku', 'つきのいっかく', 100000, 'start'), B('ryu', 'りゅうじん', 25000000, 'mult')] },
];
export const seaOf = (id) => SEAS.find((s) => s.id === id);
export const BOSS = Object.fromEntries(SEAS.flatMap((s) => s.boss.map((b, i) => [b.id, { ...b, sea: s.id, rank: i }])));
