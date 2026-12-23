// 起動・画面の切りかえ・入力・保存・場面（?test=名前）。
import { OWN } from './format.js';
import { newDay, isOver, rulesOf, won, refresh } from '../core/game.js';
import { SEAS, seaOf, BOSS } from '../core/seas.js';
import { FISH } from '../core/fish.js';
import { playDay } from '../core/player.js';
import { search } from '../core/bot.js';
import { cast, step, play as playSea } from '../core/sim.js';
import { seedOf } from '../core/rng.js';
import { layout } from './layout.js';
import { phaseOf } from '../core/hours.js';
import { paintBack, SKY, rays, seigaiha } from './paint.js';
import { loadSprites, fitSprites, drawFish } from './sprites.js';
import { drawSea, fxDraw } from './view.js';
import { makeFlag, drawFlag } from './flag.js';
import { makeDemo } from './demo.js';
import * as P from './play.js';
import { panel, banner, rollWeight, pickCharm, askDrop, clearPick } from './panel.js';
import * as pages from './pages.js';
import { load, save, wipe, loadSettings, saveSettings, loadRecords, saveRecords, addCount, setMax } from './store.js';
import { setAudio, wake, play as sound } from './audio.js';
import { startPlaylog, exportPlaylog } from './playlog.js';
import { TEST, SCENE, SCENES, scene, loop } from './test.js';

const { V, G } = P; const $ = (q) => document.querySelector(q); const cv = $('#cv'); const g = cv.getContext('2d'); const page = $('#page');
let S = loadSettings(); let R = { fish: {}, boss: {}, seas: {}, daily: {}, ...loadRecords() };
let screen = 'load'; let L; let dpr = 1; let back = null; let backKey = ''; let flag = null; let lift = 0; let lifting = false; let T = 0; let demos = []; let layer = ''; // layer … 開いている1枚（book/how/menu/set）
let title = null; let sel = 'iso'; let wave = 0; let bookSel = 'iwashi'; let gift = null; let sureWipe = false; let sureGo = false; let ended = null; let from = 0; let mode = 'normal';
const FIRST = 443; // はじめての1日の海。あじ→さば→ふぐ→たこ→えい と、1つずつ大きくなる
const day = () => { const t = new Date(); return `${t.getFullYear()}-${t.getMonth() + 1}-${t.getDate()}`; };
const daily = () => { const k = day(); return { key: k, sea: SEAS[seedOf('day', k) % SEAS.length].id, seed: seedOf('seed', k) % 100000, best: R.daily[k] ?? 0 }; };
const keepRec = () => saveRecords(R);

// ---- 大きさ ----
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1); const vw = innerWidth; const vh = innerHeight; L = layout(vw, vh); V.L = L; cv.width = vw * dpr; cv.height = vh * dpr; cv.style.width = `${vw}px`; cv.style.height = `${vh}px`;
  const b = document.body; const r = document.documentElement.style; b.classList.toggle('stack', L.stack); b.classList.toggle('tight', !!L.tight); b.classList.toggle('small', L.small && !L.stack); b.classList.toggle('narrow', !L.stack && L.wall.w < 400);
  r.setProperty('--wx', `${L.wall.x}px`); r.setProperty('--wy', `${L.wall.y}px`); r.setProperty('--ww', `${L.wall.w}px`); r.setProperty('--wh', `${L.wall.h}px`); r.setProperty('--sky', `${L.sky}px`); r.setProperty('--cell', `${L.cell}px`);
  fitSprites(L.cell, dpr); backKey = ''; if (flag) { setFlag(flag.kind, flag.o); if (flag.kind === 'title') title = flag; } if (demos.length) startDemos();
}
function setFlag(kind, o = {}) { const c = makeFlag(L.vw, L.vh, dpr, kind, o); flag = { c, kind, o }; return flag; }
function backdrop() { const d = G.d; const w = V.b?.env ?? d.world; const ph = phaseOf(d.n); const key = `${d.sea}|${w.rocks.join()}|${ph}|${L.vw}x${L.vh}`; if (key !== backKey) { backKey = key; back = paintBack(L, dpr, w, d.sea, ph, w.boss); } return back; }

// ---- 画面 ----
function show(name) { screen = name; document.body.dataset.screen = name; for (const [q, on] of [['#wall', name === 'play'], ['#top', name === 'play'], ['#open', name === 'title']]) $(q).hidden = !on; if (name !== 'play') { page.hidden = name === 'title'; } }
function setLayer(k) { layer = k; if (k) document.body.dataset.dialog = k; else delete document.body.dataset.dialog; demos = []; sureWipe = false; drawPage(); }
function drawPage() {
  const inGame = screen === 'play';
  let html = ''; if (layer === 'book') html = pages.book(R, bookSel); else if (layer === 'how') html = pages.how(); else if (layer === 'menu' || layer === 'set') html = pages.settings(S, R, { sure: sureWipe, inGame }); else if (screen === 'harbour') html = pages.harbour(R, sel, { wave, daily: daily(), gift, cont: contDay(), sure: sureGo }); else if (screen === 'result') html = pages.result(ended.d, R, ended);
  page.hidden = !html; page.className = layer || screen; page.innerHTML = html; if (layer === 'how') startDemos();
  const nob = page.querySelector('.nobori.sel'); if (nob && nob.parentElement.scrollWidth > nob.parentElement.clientWidth + 4) nob.scrollIntoView({ inline: 'center', block: 'nearest' });
}
function startDemos() { demos = [...page.querySelectorAll('[data-demo]')].map((c) => makeDemo(c, c.dataset.demo)); }
const contDay = () => { const d = load(); return d && !isOver(d) && d.n > 0 ? d : null; };
function closeLayer() { if (!layer) return false; sound('page'); setLayer(''); if (screen === 'play') { page.hidden = true; panel(); } return true; }

function toHarbour() { sureGo = false; P.stopWatch(); ended = null; flag = null; setLayerQuiet(); show('harbour'); if (gift) sel = 'gift'; wave = Math.min(wave, pages.maxWave(R, sel)); drawPage(); }
const setLayerQuiet = () => { layer = ''; delete document.body.dataset.dialog; demos = []; };
function begin(d, { first = false, kind = 'normal' } = {}) { setLayerQuiet(); page.hidden = true; mode = kind; show('play'); P.openDay(d, { first }); if (!d.kind) d.kind = kind; save(d); draw_(); }
function draw_() { panel(); banner(); }
function start() {
  sound('flag'); lifting = true; lift = 0; const c = contDay();
  if (gift) { toHarbour(); keepFlag(); } else if (!Object.keys(R.seas).length && !c) { begin(newDay('iso', FIRST), { first: true }); keepFlag(); } else { if (c) sel = c.sea; toHarbour(); keepFlag(); }
}
const keepFlag = () => { flag = title; lifting = true; };

function go() {
  const dl = daily(); if (sel === 'gift') begin(newDay(gift.sea, gift.seed, gift.wave), { kind: 'gift' }); else if (sel === 'daily') begin(newDay(dl.sea, dl.seed), { kind: 'daily' }); else begin(newDay(sel, Math.floor(Math.random() * 100000), wave));
}
function record(s, d0) {
  addCount(R, 'cast'); setMax(R, 'w', s.w); setMax(R, 'chain', s.bites); if (s.caught) R.boss[s.caught] = (R.boss[s.caught] ?? 0) + 1; else { const f = R.fish[s.tip] ?? { n: 0, w: 0 }; R.fish[s.tip] = { n: f.n + 1, w: Math.max(f.w, s.w) }; }
  const r = R.seas[d0.sea] ?? { best: 0, clear: -1, days: 0 }; r.old = r.old ?? r.best; r.best = Math.max(r.best, s.w); if (s.caught === seaOf(d0.sea).boss[2].id) r.clear = Math.max(r.clear, d0.wave ?? 0); R.seas[d0.sea] = r; if (d0.kind === 'daily') { const k = day(); R.daily[k] = Math.max(R.daily[k] ?? 0, s.w); } keepRec();
}
function over(d) {
  const r = R.seas[d.sea] ?? { best: 0, clear: -1, days: 0 }; const best = d.best > (r.old ?? 0); delete r.old; r.days += 1; R.seas[d.sea] = r; addCount(R, 'day'); R.laps.push([d.sea, Math.round(from)]); R.laps = R.laps.slice(-300); from = 0; keepRec(); wipe();
  const i = SEAS.findIndex((x) => x.id === d.sea); const nx = SEAS[i + 1]; const was = nx && SEAS[i].boss.filter((b) => R.boss[b.id] && !d.caught.includes(b.id)).length >= 2; const opened = won(d) && pages.maxWave(R, d.sea) === (d.wave ?? 0) + 1 ? `「${seaOf(d.sea).name}」の 波の高さ ${(d.wave ?? 0) + 1} に出られる！` : nx && !was && pages.openSea(R, i + 1) ? `「${nx.name}」に出られるようになった！` : null;
  ended = { d, best, goal: d.kind === 'gift' ? gift?.score : 0, opened }; setFlag('result', { win: won(d) }); lift = 1; lifting = false; sound('flag'); show('result'); drawPage(); setTimeout(() => sound('end'), 500);
}
P.onPlay({ change(k) { if (screen !== 'play') return; if (k !== 'msg') panel(); banner(); }, record, save, over, first(k) { if (R.tips?.[k]) return false; R.tips = { ...R.tips, [k]: 1 }; keepRec(); return true; } });

// ---- 押す ----
const HOME = 'https://stm28355-ux.github.io/reel-rewind/'; // ほかの所に置いた時も、送るリンクは公開のページを指す
const share = () => { const d = ended.d; const here = OWN ? location.href.split('#')[0].split('?')[0] : HOME; const url = `${here}#${d.sea}-${d.seed}-${d.wave ?? 0}-${Math.floor(d.best)}`; const ok = () => { ended.copied = true; drawPage(); }; navigator.clipboard?.writeText(url).then(ok, () => fallback(url, ok)) ?? fallback(url, ok); };
const fallback = (t, ok) => { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); try { document.execCommand('copy'); } catch { /* 写せない */ } a.remove(); ok(); };
const readGift = () => { const m = /^#([a-z]+)-(\d+)-(\d)-(\d+)$/.exec(location.hash); if (m && seaOf(m[1])) { gift = { sea: m[1], seed: +m[2], wave: Math.min(4, +m[3]), score: +m[4] }; } };
const ACT = {
  open: () => { if (!lifting) start(); }, book: () => { sound('page'); setLayer(layer === 'book' ? '' : 'book'); }, how: () => { sound('page'); setLayer('how'); }, menu: () => { sound('page'); setLayer('menu'); }, set: () => { sound('page'); setLayer('set'); }, close: closeLayer,
  finish: () => P.finish(), land: () => P.landNow(), rewind: () => { if (!P.rewind()) sound('no'); }, wait: () => P.push('W'), hint: () => P.guide(), master: () => (G.master ? P.watch() : sound('no')), renew: () => P.renewSea(), throwback: () => { sound('splash'); P.choose(null); }, stopwatch: () => P.stopWatch(),
  hour: () => { sound('press'); clearPick(); V.info = V.info === 'h' ? null : 'h'; panel(); }, charm: (b) => { sound('press'); pickCharm(+b.dataset.i); }, swap: (b) => P.choose(+b.dataset.i), drop: () => { const i = askDrop(); if (i != null) P.dropCharm(i); }, x: () => {},
  sea: (b) => { sound('page'); sel = b.dataset.id; wave = 0; sureGo = false; drawPage(); }, wave: (b) => { sound('press'); wave = Math.max(0, Math.min(pages.maxWave(R, sel), wave + +b.dataset.d)); drawPage(); }, go: () => { if (contDay() && !sureGo) { sureGo = true; sound('no'); drawPage(); return; } sureGo = false; sound('flag'); go(); }, cont: () => { sound('flag'); const d = load(); begin(d, { kind: d.kind }); },
  fish: (b) => { sound('press'); bookSel = b.dataset.id; const st = page.querySelector('.depth').scrollTop; drawPage(); page.querySelector('.depth').scrollTop = st; },
  tohome: () => { sound('page'); if (screen === 'result') flag = null; toHarbour(); }, again: () => { const d = ended.d; flag = null; sel = d.sea; wave = d.wave ?? 0; sound('flag'); begin(newDay(d.sea, Math.floor(Math.random() * 100000), d.wave ?? 0)); }, share,
  mute: () => { S.mute = !S.mute; setAudio(S); saveSettings(S); drawPage(); }, pace: () => { const l = [1, 1.6, 2.4]; S.pace = l[(l.indexOf(S.pace ?? 1) + 1) % 3]; P.setPace(S.pace); saveSettings(S); sound('press'); drawPage(); }, log: () => exportPlaylog(),
  wipe: () => { if (!sureWipe) { sureWipe = true; sound('no'); drawPage(); return; } wipe(); R = { fish: {}, boss: {}, seas: {}, daily: {}, counts: {}, max: {}, playSec: 0, laps: [] }; keepRec(); sureWipe = false; setLayer(''); toTitle(); },
};
document.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (!b) { if (e.target === page && layer) closeLayer(); return; } ACT[b.dataset.act]?.(b); if (e.detail) b.blur?.(); });
page.addEventListener('input', (e) => { if (e.target.id === 'vol') { S.volume = e.target.value / 100; setAudio(S); saveSettings(S); } });
page.addEventListener('change', (e) => { if (e.target.id === 'vol') sound('bite', 2); });
document.addEventListener('pointerdown', wake, true); document.addEventListener('keydown', wake, true);
const hold = { t: 0, act: null }; $('#act').addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-act=rewind],[data-act=wait]'); if (b) { hold.act = b.dataset.act; hold.t = 380; } }); for (const k of ['pointerup', 'pointercancel']) document.addEventListener(k, () => { hold.act = null; });
cv.addEventListener('pointerdown', (e) => { if (screen !== 'play' || layer || lifting) return; clearPick(); cv.setPointerCapture?.(e.pointerId); if (V.mode === 'watch') { P.stopWatch(); return; } P.pointer('down', e.clientX, e.clientY); });
cv.addEventListener('pointermove', (e) => { if (screen === 'play' && !layer) P.pointer('move', e.clientX, e.clientY); }); for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, (e) => { if (screen === 'play') P.pointer('up', e.clientX, e.clientY); });
cv.addEventListener('pointerleave', (e) => { if (screen === 'play' && !layer && e.pointerType === 'mouse') P.leave(); });
const KEYS = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R', w: 'U', s: 'D', a: 'L', d: 'R' };
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; const onBtn = document.activeElement?.closest?.('button,input');
  if (k === 'Escape') { if (closeLayer()) return; if (V.mode === 'watch') P.stopWatch(); return; } if (layer) return; if (screen === 'title' && (k === 'Enter' || k === ' ') && !onBtn) { ACT.open(); return; }
  if (screen !== 'play') return; if (onBtn && (k === 'Enter' || k === ' ')) return;
  if (KEYS[k]) { e.preventDefault(); P.push(KEYS[k]); } else if (k === ' ') { e.preventDefault(); P.push(V.mode === 'aim' ? 'D' : 'W'); } else if (k === 'z' || k === 'Backspace' || k === 'x') { e.preventDefault(); P.rewind(); } else if (k === 'Enter') { if (!e.repeat) P.landNow(); } else if (k === 'h') P.guide();
});
addEventListener('resize', () => { resize(); if (screen === 'play') draw_(); }); addEventListener('hashchange', () => { readGift(); if (gift && screen === 'harbour') toHarbour(); });

// ---- 毎フレーム ----
function harbourBack(t) {
  const { vw, vh } = L; const S0 = SKY[0]; const y = vh * (L.stack ? 0.5 : 0.56); g.fillStyle = '#8fdcff'; g.fillRect(0, 0, vw, vh); rays(g, vw * 0.7, y, Math.hypot(vw, vh), '#8fdcff', '#58b7e8', 24, t * 0.00001); const r = Math.min(vw, vh) * 0.2; g.fillStyle = '#fffdf4'; g.beginPath(); g.arc(vw * 0.7, y, r + 6, 0, 7); g.fill(); g.fillStyle = S0.sun; g.beginPath(); g.arc(vw * 0.7, y, r, 0, 7); g.fill();
  ['#2c93d8', '#1f74c4', '#1c4fb0'].forEach((c, i) => { const yy = y + i * vh * 0.06; g.beginPath(); for (let x = -10; x <= vw + 10; x += 8) g.lineTo(x, yy + Math.sin(x * 0.02 + i * 2 + t * 0.001 * (i % 2 ? 1 : -1)) * 6 - Math.abs(Math.sin(x * 0.03 + i + t * 0.0006)) * 5); g.lineTo(vw + 10, vh); g.lineTo(-10, vh); g.closePath(); g.lineJoin = 'round'; g.strokeStyle = '#1a1f3d'; g.lineWidth = 8; g.stroke(); g.strokeStyle = '#fffdf4'; g.lineWidth = 4.5; g.stroke(); g.fillStyle = c; g.fill(); });
  seigaiha(g, 0, y + vh * 0.14, vw, vh, 44, '#fff', 0.09); const k = ((t * 0.00002) % 1.3) - 0.15; drawFish(g, 'boat', vw * k, y - 6 + Math.sin(t * 0.002) * 3, Math.min(130, vh * 0.17), 1, 0); const q = (t % 9000) / 9000; if (q < 0.16) { const z = q / 0.16; drawFish(g, 'tai', vw * (0.3 + z * 0.12), y + 30 - Math.sin(z * Math.PI) * 90, 70, 1, t, { rot: -0.9 + z * 1.8 }); }
}
let tick = 0;
loop((dt) => {
  if (!L) return; T += dt; const t = T; g.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (screen === 'play' && !layer) { if (hold.act) { hold.t -= dt; if (hold.t <= 0) { hold.t = 90; if (hold.act === 'rewind') { if (V.mode === 'fish') P.rewind(); } else P.push('W'); } } if (!lifting) P.update(dt); }
  if (screen === 'play' && G.d && V.b) {
    g.save(); if (V.shake) g.translate((Math.random() - 0.5) * V.shake, (Math.random() - 0.5) * V.shake); g.drawImage(backdrop(), 0, 0, L.vw, L.vh); drawSea(g, V, t); fxDraw(g, V, layer ? 0 : dt); g.restore(); rollWeight(dt);
  } else if (screen === 'harbour' || (screen === 'load' && !flag)) harbourBack(t);
  if (flag) {
    if (lifting) { lift += dt / 800; if (lift >= 1) { lifting = false; flag = null; if (screen === 'title') show('harbour'); } } else if (screen === 'result' && lift > 0) lift = Math.max(0, lift - dt / 600);
    if (flag) { if (screen === 'result' && lift > 0) { g.drawImage(backdrop(), 0, 0, L.vw, L.vh); } drawFlag(g, flag.c, L.vw, L.vh, t, lift); }
  }
  page.style.opacity = screen === 'result' && lift > 0.3 && !layer ? 0 : 1;
  for (const d of demos) d(dt, t);
  tick += dt; if (tick > 1000) { if (!document.hidden && screen === 'play') { R.playSec += tick / 1000; from += tick / 1000; } tick = 0; }
}); setInterval(keepRec, 15000); addEventListener('pagehide', keepRec);
function toTitle() { setLayerQuiet(); setFlag('title'); title = flag; lift = 0; lifting = false; show('title'); }

// ---- 場面（?test=名前。道具が全部を撮る） ----
const mid = (sea, seed, casts, style = 'plain') => { // ボットで途中まで進めた1日
  let d = newDay(sea, seed); const { log } = playDay(sea, seed, style, { stop: false }); return { d, log };
};
const runTo = (sea, seed, n) => { const { d } = playDay(sea, seed, 'wise', { stop: false }); return { full: d, d: d.log.slice(0, n) }; };
const { replay } = await import('../core/game.js');
const at = (sea, seed, n, wv = 0) => { const { d } = runTo(sea, seed, n); return replay(sea, seed, d, wv); };
const cast_ = (n = 99) => { const b = search(G.d.world, G.P, { width: 30 }).best; let s = cast(G.d.world, b.x, G.P); V.aimX = V.boatX = b.x; const st = [s]; for (const m of b.p.slice(0, n)) { s = step(s, m, G.P); st.push(s); } G.st = st; G.moves = b.p.slice(0, n); V.mode = 'fish'; V.a = V.b = s; V.k = 1; V.show = { tip: s.tip, size: s.size, w: s.w, gone: new Set() }; draw_(); };
scene('題名', '旗がはためく', () => toTitle());
scene('はじめて', '1投目。金の道が出ている', () => { begin(newDay('iso', FIRST), { first: true }); });
scene('投げた', '1匹食いついた所', () => { begin(newDay('iso', FIRST), { first: true }); cast_(6); });
for (const [i, s] of SEAS.entries()) scene(`海${i + 1}`, `${s.name}の中ほど。竿に札がある`, () => { begin(at(s.id, 3, 5)); cast_(9 + i); });
scene('えらぶ', '竿がいっぱいで、どれと替えるか', () => { begin(at('iso', 3, 7)); cast_(8); G.d = { ...G.d, rod: G.d.rod.slice(0, G.d.slots).filter((r) => r.id !== G.st.at(-1).tip) }; while (G.d.rod.length < G.d.slots) { const id = Object.keys(FISH).find((k) => k !== G.st.at(-1).tip && !G.d.rod.some((r) => r.id === k)); G.d.rod.push({ id, lv: 2 }); } V.mode = 'choose'; G.pending = { s: G.st.at(-1), moves: G.moves, x: G.st[0].x }; P.say('竿がいっぱい。替える木札を押す'); draw_(); });
scene('手詰まり', '食いつく魚が1匹もいない（ただで入れかえられる）', () => { const d = at('iso', 5, 4); begin({ ...d, casts: 1, world: { ...d.world, fish: d.world.fish.filter((f) => FISH[f.sp].size > 2) } }); });
scene('主まで', '見立てが、届く主への道を出している', () => { const { d } = playDay('iso', 1, 'wise', { stop: false }); const i = d.log.findIndex(([x, mv], k) => x >= 0 && k && playSea(replay('iso', 1, d.log.slice(0, k)).world, x, mv, rulesOf(replay('iso', 1, d.log.slice(0, k)))).at(-1).caught); const e = replay('iso', 1, d.log.slice(0, i)); begin(e); const all = playSea(e.world, d.log[i][0], d.log[i][1], G.P); G.st = all.slice(0, -2); G.moves = d.log[i][1].slice(0, G.st.length - 1); const s = G.st.at(-1); V.aimX = V.boatX = G.st[0].x; V.mode = 'fish'; V.a = V.b = s; V.k = 1; V.show = { tip: s.tip, size: s.size, w: s.w, gone: new Set() }; P.guide(); draw_(); });
scene('おまけ', '主を全部釣った後の投げ', () => { const d = at('sango', 2, 6); begin({ ...d, caught: d.world.boss.map((b) => b.id), world: { ...d.world, boss: d.world.boss.map((b) => ({ ...b, done: true })) } }); });
scene('終わりの空', '10投目の夕方・夜', () => begin(at('sango', 5, 10)));
scene('結果', '主をそろえた日の終わり', () => { const d = playDay('iso', 3, 'wise', { stop: false }).d; R.seas.iso = { best: 5, clear: 0, days: 1 }; begin(d); over(d); lift = 0; });
scene('結果まけ', '主がいない日の終わり', () => { const d = playDay('uzu', 4, 'heavy', { stop: false }).d; begin(d); over(d); lift = 0; });
scene('港', 'はじめて港に出た時', () => { R = { ...R, seas: { iso: { best: 12345, clear: -1, days: 2 } }, boss: { umigame: 1 } }; toHarbour(); });
scene('港ぜんぶ', '全部の海と波', () => { R.boss = Object.fromEntries(Object.keys(BOSS).map((k, i) => [k, i % 5 ? 2 : 1])); for (const s of SEAS) R.seas[s.id] = { best: 1.2e9, clear: 2, days: 9 }; gift = { sea: 'uzu', seed: 5, wave: 1, score: 123456 }; sel = 'fukai'; wave = 2; show('harbour'); drawPage(); gift = null; });
scene('帖', '魚の帖（全部釣った）', () => { for (const k of Object.keys(FISH)) R.fish[k] = { n: 12, w: 1.23e8 }; for (const k of Object.keys(BOSS)) R.boss[k] = 3; toHarbour(); bookSel = 'kurage'; setLayer('book'); });
scene('帖から', '魚の帖（まだ何も釣っていない。主を選んだ所）', () => { R.fish = {}; R.boss = {}; toHarbour(); bookSel = 'ikkaku'; setLayer('book'); });
scene('遊び方', '動くお手本', () => { toHarbour(); setLayer('how'); });
scene('設定', '遊んでいる途中の設定', () => { R.counts = { cast: 1234 }; R.max = { w: 9.8e15, chain: 14 }; R.playSec = 45296; begin(newDay('koori', 2)); setLayer('menu'); });

// ---- 起動 ----
await Promise.all([loadSprites(), ...['40px "Potta One"', '700 16px "MPLUS R"'].map((f) => document.fonts.load(f, 'えびで主を釣る123').catch(() => 0))]);
setAudio(S); P.setPace(S.pace ?? 1); startPlaylog(); resize(); readGift();
if (TEST) { window.__scenes = Object.entries(SCENES).map(([name, v]) => ({ name, note: v.note })); window.__busy = P.waiting; window.__game = { V, G, P, get lifting() { return lifting; }, frame(n) { const a = performance.now(); for (let i = 0; i < n; i++) { g.drawImage(backdrop(), 0, 0, L.vw, L.vh); drawSea(g, V, T + i * 16); } g.getImageData(0, 0, 1, 1); return (performance.now() - a) / n; }, get R() { return R; }, get screen() { return screen; }, begin, over, newDay, mid, rulesOf, refresh }; }
if (SCENE && SCENES[SCENE]) SCENES[SCENE].setup(); else toTitle();
window.__ready = true;
