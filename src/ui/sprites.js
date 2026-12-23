// SVG の絵を画像にして、波打つように泳がせて描く。大きさは、盤のマスに合わせて作り直す。
import { art } from './art.js';
import './boss-art.js';
import { PROP } from './props.js';
import { FISH } from '../core/fish.js';
import { BOSS } from '../core/seas.js';

const IM = {}; const SP = {}; const URL_ = {};
export const LEN = [0.62, 0.74, 0.9, 1.06, 1.24, 1.44, 1.68, 1.98]; // 大きさごとの、マスの何倍の長さか
export const BOSSLEN = 1.55;
const FLOAT = new Set(['kurage', 'tatsu', 'tako', 'fugu', 'bait']); // 波打たせない（ふわふわ動く）
export const boxOf = (id) => (id === 'boat' ? 210 : BOSS[id] ? 190 : id === 'daiou' ? 150 : 136);
const src = (id) => (PROP[id] ? PROP[id]() : art(id));
export function dataUrl(id, px = 200) {
  if (!URL_[id]) { const b = boxOf(id); URL_[id] = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="${-b / 2} ${-b / 2} ${b} ${b}">${src(id)}</svg>`)}`; }
  return URL_[id];
}
const ALL = ['bait', 'boat', ...Object.keys(FISH), ...Object.keys(BOSS)];
export const loadSprites = () => Promise.all(ALL.map((id) => new Promise((res) => { const im = new Image(); im.onload = im.onerror = () => { IM[id] = im; res(); }; im.src = dataUrl(id); })));
export function fitSprites(cell, dpr) {
  for (const id of ALL) {
    const len = id === 'boat' ? 2.4 : id === 'bait' ? 1 : BOSS[id] ? BOSSLEN : LEN[FISH[id].size] * 1.12;
    const px = Math.max(48, Math.min(700, Math.round((cell * len * boxOf(id) * dpr) / 100)));
    const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
    if (IM[id]?.width) g.drawImage(IM[id], 0, 0, px, px); SP[id] = c;
  }
}

// 絵を描く。len … 長さ（画面の点）、dir … 向き、t … 時計、o.sq … のびちぢみ、o.rot … かたむき、o.fast … 速く泳ぐ
export function drawFish(g, id, x, y, len, dir, t, o = {}) {
  const im = SP[id]; if (!im) return;
  const px = im.width; const size = (len * boxOf(id)) / 100; const h = size / 2;
  g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot);
  g.scale(dir < 0 ? -1 : 1, 1); if (o.sq) g.scale(1 + o.sq, 1 - o.sq * 0.8);
  if (o.alpha != null) g.globalAlpha *= o.alpha;
  const ph = t * (o.fast ? 0.016 : 0.006) + (o.seed ?? 0) * 1.7;
  if (FLOAT.has(id) || BOSS[id] || len < 24) { const b = Math.sin(ph) * 0.03; g.scale(1 + b, 1 - b); g.drawImage(im, -h, -h, size, size); } else {
    const n = Math.max(9, Math.min(18, Math.round(size / 10))); const sw = px / n; const dw = size / n; const amp = len * 0.05 * (o.fast ? 1.6 : 1);
    for (let i = 0; i < n; i++) { const k = 1 - i / n; const dy = -Math.sin(ph + i * (6 / n)) * amp * k * k; g.drawImage(im, i * sw, 0, sw, px, -h + i * dw, -h + dy, dw + 0.6, size); }
  }
  g.restore();
}
export const image = (id) => IM[id];
export const icon = (id, cls = '') => `<img class="fi ${cls}" src="${dataUrl(id)}" alt="" draggable="false">`;
