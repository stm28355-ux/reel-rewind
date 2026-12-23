// 魚の表。数・動き・力はここに1回だけ書く（画面・図鑑・テスト・ボットは、ここから作る）。
// size … 大きさ1〜7。1つか2つ大きい魚が、えさに食いつく。小さい魚は、えさの魚が食う。
// w    … 重さ（kg）
// move … h 横に泳ぐ／v 縦に泳ぐ／s じっと待つ／d ななめに泳ぐ
// speed … 1こまに進むマス　see … えさに気づく広さ（マス）
// flee … 食われそうになると逃げる　school … 何匹の群れで来るか
// power … 釣ると竿に付く力（rod.js）
export const WEIGHT = [1, 2, 5, 12, 30, 70, 160, 400];

const F = (id, name, size, move, o = {}) => ({ id, name, size, w: WEIGHT[size], move, speed: 1, see: 3, flee: false, school: 1, ...o });

export const FISH = Object.fromEntries([
  // 大きさ1
  F('iwashi', 'いわし', 1, 'h', { school: 3, note: '3匹の群れで横に泳ぐ' }),
  F('aji', 'あじ', 1, 'h', { flee: true, note: '大きい魚が近いと逃げる' }),
  F('kurage', 'くらげ', 1, 'v', { note: 'ふわふわ上下する' }),
  F('tatsu', 'たつのおとしご', 1, 's', { note: 'じっと立っている' }),
  // 大きさ2
  F('saba', 'さば', 2, 'h', { speed: 2, note: '速い。横に2マスずつ泳ぐ' }),
  F('kisu', 'かわはぎ', 2, 'v', { note: '上下に泳ぐ' }),
  F('tobi', 'とびうお', 2, 'h', { speed: 2, see: 4, note: '水面の近くを速く泳ぐ' }),
  F('ebi', 'いせえび', 2, 's', { flee: true, note: '岩のそばで待つ。逃げる' }),
  // 大きさ3
  F('tai', 'たい', 3, 'h', { see: 4, note: '目がよくて、遠くのえさに気づく' }),
  F('ika', 'いか', 3, 'v', { note: '上下に泳ぐ' }),
  F('fugu', 'ふぐ', 3, 's', { note: 'じっとしている' }),
  F('anago', 'あなご', 3, 's', { see: 2, note: '穴から出てこない。すぐ近くだけ' }),
  // 大きさ4
  F('katsuo', 'かつお', 4, 'h', { speed: 2, note: '速い。横に2マスずつ泳ぐ' }),
  F('tako', 'たこ', 4, 's', { see: 4, note: '岩かげで待ち、遠くのえさにも手をのばす' }),
  F('hirame', 'ひらめ', 4, 's', { see: 2, note: '海の底で待ちぶせる' }),
  // 大きさ5
  F('buri', 'ぶり', 5, 'h', { note: '横に泳ぐ' }),
  F('ankou', 'あんこう', 5, 's', { note: '底で口をあけて待つ' }),
  F('ei', 'えい', 5, 'd', { note: 'ななめに泳ぐ' }),
  // 大きさ6
  F('maguro', 'まぐろ', 6, 'h', { speed: 2, see: 4, note: '速くて、目がいい' }),
  F('same', 'さめ', 6, 'h', { see: 6, note: 'とても遠くから、えさをねらう' }),
  F('manbou', 'まんぼう', 6, 'v', { see: 1, note: 'ぼんやり。となりに来たえさだけ食べる' }),
  // 大きさ7
  F('shachi', 'しゃち', 7, 'h', { speed: 2, note: '海のかしこい王さま' }),
  F('kujira', 'くじら', 7, 'v', { see: 4, note: 'ゆっくり上下に泳ぐ' }),
  F('daiou', 'だいおういか', 7, 's', { see: 4, note: '深い所で待つ' }),
].map((f) => [f.id, f]));

export const SIZES = [1, 2, 3, 4, 5, 6, 7];
export const bySize = (n) => Object.values(FISH).filter((f) => f.size === n);
export const BAIT = { id: 'bait', name: 'えび', size: 0, w: WEIGHT[0] };
