// 魚のほかの絵：釣り人のねこと船。竿の先は (TIP.x, TIP.y)。
import { C, parts } from './art.js';
const { bo, eye, line, fill, cheek, flag } = parts; const K = C.ink; const Wh = C.white;
export const TIP = { x: 88, y: -66 };
export const PROP = {
  boat: () => {
    const b = bo([[0, '#ffc81f'], [1, '#ff9a1f']]); const hull = 'M-86 14C-60 22 40 22 74 4C72 34 58 52 40 54L-56 54C-72 50 -84 34 -86 14Z';
    const body = 'M-34 20C-38 -8 -24 -24 -8 -24C8 -24 20 -8 16 20Z'; const head = 'M-42 -46L-40 -72L-24 -62Q-10 -67 6 -62L22 -72L24 -46C28 -22 10 -14 -9 -14C-28 -14 -46 -22 -42 -46Z'; const arm = 'M8 -8C18 -14 28 -16 36 -14L36 -4C28 -4 20 0 12 6Z'; const tail = 'M-32 14C-54 16 -62 -2 -54 -16C-46 -20 -44 -12 -47 -6C-49 2 -40 6 -30 4Z';
    return `<g>${line('M20 6L88 -66', 8, K)}${line('M20 6L88 -66', 4.4, '#d58a3a')}</g>`
      + flag([tail, body, arm, head], fill(tail, '#fff') + fill('M-54 -16C-46 -20 -44 -12 -47 -6L-56 -2Z', C.dai) + fill(body, C.ai) + line('M-26 6Q-8 14 12 6M-22 -6Q-8 0 10 -6', 2.4, Wh) + fill('M-9 -22L-16 -10L-9 18L-2 -10Z', C.shu) + fill(arm, C.ai) + `<circle cx="36" cy="-9" r="6.5" fill="#fff" stroke="${K}" stroke-width="2.4"/>`
        + fill(head, '#fff') + fill('M-42 -46L-40 -72L-24 -62Q-18 -64 -14 -64C-14 -50 -26 -42 -42 -46Z', C.dai) + fill('M22 -72L24 -46Q14 -46 8 -62Z', '#8a5a3a') + fill('M-43 -50Q-9 -62 25 -50L25 -58Q-9 -70 -42 -58Z', C.shu, `stroke="${K}" stroke-width="2"`) + `<circle cx="-9" cy="-60" r="4.6" fill="#fff"/>` + fill('M24 -54L38 -62L36 -52L40 -44Z', C.shu, `stroke="${K}" stroke-width="2" stroke-linejoin="round"`)
        + eye(-22, -38, 5.4) + eye(8, -38, 5.4) + cheek(-31, -28, 5) + cheek(17, -28, 5) + line('M-12 -30Q-9 -26 -6 -30M-9 -29V-26M-9 -26Q-14 -21 -18 -25M-9 -26Q-4 -21 0 -25', 2.2) + line('M-52 -34L-40 -32M-52 -26L-40 -27M36 -34L24 -32M36 -26L24 -27', 1.8))
      + flag([hull], fill(hull, b.u) + fill('M-85 22C-60 30 40 30 73 13L72 22C40 38 -60 38 -83 30Z', C.shu) + fill('M-83 32C-60 40 40 40 71 24L70 29C40 45 -60 45 -81 37Z', Wh) + [-52, -18, 16].map((x) => `<path d="M${x} 46q7 -10 14 0t14 0" fill="none" stroke="${C.ai}" stroke-width="3.4" stroke-linecap="round"/>`).join(''), { defs: b.d });
  },
};
