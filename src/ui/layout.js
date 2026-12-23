// 画面の割り方（計算だけ。テストで確かめる）。横長は「左が石垣・右が海」、縦長は「上が海・下が石垣」。
import { W, H } from '../core/sim.js';

export function layout(vw, vh) {
  const stack = vw < vh * 1.05;
  if (stack) {
    const sky = Math.round(Math.max(88, Math.min(150, vh * 0.12)));
    const cell = Math.floor(Math.min((vw - 4) / W, Math.max(30, (vh - sky - 346) / (H + 0.35)), (vh * 0.62) / H));
    const x0 = Math.round((vw - cell * W) / 2); const bottom = sky + cell * H + Math.round(cell * 0.35);
    return { vw, vh, stack, sky, cell, x0, y0: sky, sea: { x: 0, w: vw, bottom }, wall: { x: 0, y: bottom, w: vw, h: vh - bottom }, small: true, tight: vh - bottom < 330 };
  }
  const sky = Math.round(Math.max(48, Math.min(150, vh * 0.145)));
  const least = vh < 460 ? 330 : 344;
  const cell = Math.floor(Math.min((vh - sky - Math.max(8, vh * 0.02)) / H, (vw - least - 34) / W));
  const wallW = Math.round(Math.max(least, Math.min(vw * 0.44, vw - cell * W - Math.max(16, cell * 0.7))));
  const x0 = Math.round(wallW + (vw - wallW - cell * W) / 2);
  return { vw, vh, stack, sky, cell, x0, y0: sky, sea: { x: wallW, w: vw - wallW, bottom: vh }, wall: { x: 0, y: sky, w: wallW, h: vh - sky }, small: vh < 460 };
}
export const cx = (L, x) => L.x0 + (x + 0.5) * L.cell;
export const cy = (L, y) => L.y0 + (y + 0.5) * L.cell;
export const cellAt = (L, px, py) => ({ x: Math.floor((px - L.x0) / L.cell), y: Math.floor((py - L.y0) / L.cell) });
