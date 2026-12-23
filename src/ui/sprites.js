// SVG の絵を画像にして、波打つように泳がせて描く。
import { art, svg } from './art.js';
import './boss-art.js';
import { FISH } from '../core/fish.js';
import { BOSS } from '../core/seas.js';

const SP = {}; const PX = 400;
export const LEN = [0.62, 0.74, 0.88, 1.02, 1.18, 1.36, 1.6, 1.9]; // 大きさごとの、マスの何倍の長さか
const FLOAT = new Set(['kurage', 'tatsu', 'tako', 'kappa', 'kraken', 'kani', 'fugu', 'umigame']); // 波打たせない（ふわふわ動く）
export const boxOf = (id) => (BOSS[id] ? 190 : 140);

function load(id, box) {
  return new Promise((res) => {
    const im = new Image();
    im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = PX; c.getContext('2d').drawImage(im, 0, 0, PX, PX); SP[id] = c; res(); };
    im.onerror = () => { SP[id] = document.createElement('canvas'); res(); };
    im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${PX}" height="${PX}" viewBox="${-box / 2} ${-box / 2} ${box} ${box}">${art(id)}</svg>`)}`;
  });
}
export const loadSprites = () => Promise.all(['bait', ...Object.keys(FISH), ...Object.keys(BOSS)].map((id) => load(id, boxOf(id))));
export const sprite = (id) => SP[id];

// 絵を描く。len … 長さ（画面の点）、dir … 向き、t … 時計、o.sq … のびちぢみ、o.rot … かたむき
export function drawFish(g, id, x, y, len, dir, t, o = {}) {
  const im = SP[id]; if (!im) return;
  const size = (len * boxOf(id)) / 100; const h = size / 2;
  g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot);
  g.scale(dir < 0 ? -1 : 1, 1); if (o.sq) g.scale(1 + o.sq, 1 - o.sq * 0.8);
  if (o.alpha != null) g.globalAlpha *= o.alpha;
  const ph = t * (o.fast ? 0.016 : 0.007) + (o.seed ?? 0) * 1.7;
  if (FLOAT.has(id) || len < 26) { const b = Math.sin(ph) * 0.03; g.scale(1 + b, 1 - b); g.drawImage(im, -h, -h, size, size); } else {
    const n = Math.max(10, Math.min(22, Math.round(size / 9))); const sw = PX / n; const dw = size / n; const amp = len * 0.055 * (o.fast ? 1.5 : 1);
    for (let i = 0; i < n; i++) { const k = 1 - i / n; const dy = Math.sin(ph + i * (7 / n)) * amp * k * k; g.drawImage(im, i * sw, 0, sw, PX, -h + i * dw, -h + dy, dw + 0.7, size); }
  }
  g.restore();
}
export const icon = (id, cls = '') => svg(id, { box: boxOf(id), cls });
