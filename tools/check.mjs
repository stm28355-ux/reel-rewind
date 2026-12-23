// 押して通す確かめ（手順13）。本物のブラウザ（画面なし）で、本物のマウスとキーで遊ぶ。
//  A：はじめて → 1日を最後まで（手はボットに聞くが、入れるのは押す・キーだけ）→ 結果 → 港 → つづき
//  B：巻く・糸をまたぐ・待つ・上げられない時・見立て・師匠・入れかえ・外す・替える・海に返す・閉じる・保存・送られた海・消す
// node tools/check.mjs（合わない所があれば終わりの番号が 1）。A と B は別の入口で同時に走る
import { launch, attach, sleep } from './cdp.mjs';
import { serve } from './serve.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ports = [5392, 5393]; const servers = await Promise.all(ports.map((x) => serve(x)));
const conn = await launch({ headless: true, port: 9392, userDataDir: join(tmpdir(), `rr-${Date.now()}`), args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
const errors = []; const bad = [];
const ok = (name, v, more = '') => { console.log(`${v ? '○' : '×'} ${name}${more !== '' ? `（${more}）` : ''}`); if (!v) bad.push(name); };
conn.on((m) => { if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value).join(' ')); });
const tab = async (port) => {
  const { targetId } = await conn.send('Target.createTarget', { url: 'about:blank' }); const p = await attach(conn, targetId);
  await p.send('Page.enable'); await p.send('Runtime.enable'); await p.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 657, deviceScaleFactor: 1, mobile: false });
  p.open = async (q, pace = 30) => { await p.send('Page.navigate', { url: 'about:blank' }); await p.send('Page.navigate', { url: `http://localhost:${port}/${q}` }); for (let i = 0; i < 80 && !(await p.evaluate('window.__ready === true').catch(() => false)); i++) await sleep(100); await p.evaluate(`window.__game.P.setPace(${pace})`); };
  p.mouse = (type, [x, y], b = 1) => p.send('Input.dispatchMouseEvent', { type, x, y, button: b ? 'left' : 'none', buttons: b, clickCount: 1 });
  p.click = async (xy) => { await p.mouse('mousePressed', xy); await p.mouse('mouseReleased', xy, 1); };
  p.at = (sel) => p.evaluate(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('押す物がない：' + ${JSON.stringify(sel)}); const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; const h = document.elementFromPoint(x, y); if (!h || !(e === h || e.contains(h))) throw new Error('ほかの物に隠れている：' + ${JSON.stringify(sel)}); return [x, y]; })()`);
  p.tap = async (sel) => { await p.click(await p.at(sel)); await sleep(30); };
  p.cell = (x, y) => p.evaluate(`(() => { const L = __game.V.L; return [L.x0 + (${x} + 0.5) * L.cell, L.y0 + (${y} + 0.5) * L.cell]; })()`);
  p.key = async (k, code = k) => { const n = { Escape: 27, Enter: 13, Backspace: 8, ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39, ' ': 32 }[k] ?? k.charCodeAt(0); await p.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: n }); await p.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: n }); };
  p.idle = async (ms = 9000) => { for (let i = 0; i < ms / 15; i++) { if (!(await p.evaluate('__busy() || __game.lifting'))) return; await sleep(15); } throw new Error('動きが終わらない'); };
  p.st = () => p.evaluate('(() => { const { G, V } = __game; const s = G.st.at(-1); return { screen: __game.screen, mode: V.mode, x: s?.x, y: s?.y, w: s?.w, bites: s?.bites, line: s?.line, n: G.d?.n, casts: G.d?.casts, rod: G.d?.rod, len: G.st.length, ghost: V.ghost?.length ?? 0, msg: document.querySelector("#ban").textContent, caught: G.d?.caught.length }; })()');
  return p;
};

async function runA() {
  const p = await tab(ports[0]); await p.open('?test'); const t0 = Date.now(); await p.click([700, 400]); await sleep(1000); await p.idle();
  let s = await p.st(); ok('A 旗を押すと、すぐ 1投目が始まる（金の道つき）', s.screen === 'play' && s.mode === 'aim' && s.ghost > 0, s.msg);
  // 金の道を、マウスでたどる
  let g = await p.evaluate('__game.V.ghost.at(-1)'); await p.click(await p.cell(g.x, g.y)); for (let i = 0; i < 12; i++) { await sleep(60); await p.idle(); const gh = await p.evaluate('__game.V.ghost'); if (!gh) break; g = gh[1]; await p.click(await p.cell(g.x, g.y)); }
  s = await p.st(); ok('A 金の道をマウスでたどると 5連・1,000kg', s.bites >= 5 && s.w > 1000, `${Math.round(s.w)}kg`);
  await p.tap('[data-act=land]'); await sleep(60); await p.idle(); s = await p.st(); ok('A 上げると 竿に付き、のこりが減る', s.rod.length === 1 && s.casts === 11, s.msg);
  // 残りはボットの手を、キーで入れる（2投は本物のキー、あとはページの中で流す）
  await p.evaluate(`import('/src/core/bot.js').then((m) => { window.__bot = m; })`); await p.evaluate(`import('/src/core/game.js').then((m) => { window.__core = m; })`);
  let full = 0; const K = { U: 'ArrowUp', D: 'ArrowDown', L: 'ArrowLeft', R: 'ArrowRight', W: ' ' };
  for (let i = 0; i < 16; i++) {
    s = await p.st(); if (s.screen !== 'play') break;
    const b = await p.evaluate('(() => { const { G } = __game; const left = G.d.world.boss.filter((q) => !q.done).sort((a, c) => a.need - c.need)[0]; const a = __bot.search(G.d.world, G.P, { width: 24 }); const h = left ? __bot.search(G.d.world, G.P, { width: 24, goal: left.id }) : a; const hit = Object.values({ ...a.boss, ...h.boss })[0]; const n = hit ?? (a.best.s.bites ? a.best : Object.values(a.bySp)[0]); return { x: n.x, p: n.p, w: n.s.w }; })()');
    for (let k = 0; k < 12 && (await p.evaluate('__game.V.aimX')) !== b.x; k++) await p.key((await p.evaluate('__game.V.aimX')) < b.x ? 'ArrowRight' : 'ArrowLeft');
    if (i < 2) for (const m of b.p) { await p.key(K[m]); await p.idle(); } else await p.evaluate(`(() => { const K = ${JSON.stringify(K)}; for (const m of '${b.p}') { document.dispatchEvent(new KeyboardEvent('keydown', { key: K[m] })); for (let k = 0; k < 2000 && __busy(); k++) __game.P.update(3); } })()`);
    s = await p.st(); if (s.mode === 'fish') { if (Math.abs(s.w - b.w) > 1e-6 * b.w) { ok('A キーの動きが 心臓部と同じ', false, `${s.w} と ${b.w}`); return; } await p.key('Enter'); }
    await sleep(40); await p.idle(); s = await p.st(); if (s.mode === 'choose') { full += 1; await p.tap('#rod .charm.ask'); await sleep(40); await p.idle(); }
  }
  await sleep(1500); s = await p.st(); const end = await p.evaluate('({ t: document.querySelector("#page h1")?.textContent, bars: document.querySelectorAll(".bars div").length, best: document.querySelector(".big b")?.textContent, days: __game.R.seas.iso?.days, saved: localStorage.getItem("reel-rewind-test") })');
  ok('A 1日を最後まで通すと 終わりの旗が出る', s.screen === 'result' && end.bars >= 12 && end.days === 1 && !end.saved, `${end.t}・${end.best}kg・替えた回数 ${full}・${((Date.now() - t0) / 1000).toFixed(0)}秒`);
  await p.tap('[data-act=again]'); await sleep(200); s = await p.st(); ok('A もう1日', s.screen === 'play' && s.n === 0 && s.casts === 12);
}
async function runB() {
  const p = await tab(ports[1]); const go = async (q) => { await p.open('?test'); await p.evaluate('localStorage.clear()'); await p.open(q); };
  await go(`?test=${encodeURIComponent('投げた')}`); let s = await p.st(); const n0 = s.len;
  await p.key('z'); await sleep(40); await p.idle(); s = await p.st(); ok('B Z で1つ巻く', s.len === n0 - 1);
  const c0 = await p.evaluate('(() => { const c = __game.G.st.at(-1).path[0]; return [c % 10, Math.floor(c / 10)]; })()'); await p.click(await p.cell(...c0)); await sleep(80); await p.idle(); s = await p.st(); ok('B 自分の糸の上を押すと そこまで時が戻る', s.x === c0[0] && s.y === c0[1], `${s.len}`);
  await p.click(await p.cell(s.x, s.y)); await sleep(80); await p.idle(); const s2 = await p.st(); ok('B えさを押すと その場で待つ', s2.x === s.x && s2.y === s.y && s2.len === s.len + 1);
  await p.tap('[data-act=rewind]'); await sleep(60); await p.idle(); ok('B 巻くボタン', (await p.st()).len === s.len);
  for (let i = 0; i < 20 && (await p.st()).mode === 'fish'; i++) { await p.key('Backspace'); await sleep(20); await p.idle(); } s = await p.st(); ok('B 始めまで巻くと 投げる前に戻る（投げは減らない）', s.mode === 'aim' && s.casts === 12);
  await go(`?test=${encodeURIComponent('海1')}`); for (let i = 0; i < 30 && (await p.st()).mode === 'fish'; i++) { await p.key('z'); await sleep(10); await p.idle(); }
  const free = await p.evaluate('(() => { const s = __game.V.b; for (let x = 0; x < 10; x++) { if (!s.rock[x] && !s.fish.some((f) => Math.abs(f.x - x) + f.y <= 4)) return x; } return 0; })()'); await p.click(await p.cell(free, 0)); await sleep(60); await p.idle(); s = await p.st();
  if (!s.bites) { await p.key('Enter'); await sleep(30); const q = await p.st(); ok('B 何も食いついていない時は 上げられない', q.mode === 'fish' && q.casts === s.casts, q.msg); }
  await p.key('ArrowUp'); await sleep(40); ok('B 動けない時は 理由が出る', (await p.st()).msg.length > 3, (await p.st()).msg);
  for (let i = 0; i < 30 && (await p.st()).mode === 'fish'; i++) { await p.key('z'); await sleep(10); await p.idle(); }
  await p.tap('[data-act=hint]'); ok('B 見立てで 金の道が出る', (await p.st()).ghost > 1, (await p.st()).msg);
  s = await p.st(); await p.tap('[data-act=renew]'); await sleep(40); ok('B 入れかえは 2回押し', (await p.st()).casts === s.casts, (await p.st()).msg); await p.tap('[data-act=renew]'); await sleep(60); const s3 = await p.st(); ok('B 入れかえは 投げを1つ使う', s3.casts === s.casts - 1 && s3.mode === 'aim');
  await p.tap('#rod .charm'); await p.tap('[data-act=drop]'); const mid = (await p.st()).rod.length; await p.tap('[data-act=drop]'); ok('B 外すは 2回押し', mid === s3.rod.length && (await p.st()).rod.length === mid - 1);
  await p.evaluate('__game.V.fx.length = 0'); const day1 = await p.evaluate('JSON.stringify(__game.G.d.log)'); await p.open('?test'); await p.click([700, 400]); await sleep(1100); ok('B 読み込み直すと 港に「つづき」がある', await p.evaluate('!!document.querySelector("[data-act=cont]")')); await p.tap('[data-act=cont]'); await sleep(100); ok('B つづきは 同じ日', day1 === await p.evaluate('JSON.stringify(__game.G.d.log)'));
  await go(`?test=${encodeURIComponent('えらぶ')}`); await p.tap('[data-act=throwback]'); await sleep(60); await p.idle(); s = await p.st(); ok('B いっぱいの時、海に返せる', s.mode === 'aim' && s.rod.every((r) => r.lv === 2 || r.lv === 1), s.msg);
  await p.open(`?test=${encodeURIComponent('えらぶ')}`); const was = (await p.st()).rod[1].id; await p.tap('#rod .charm.ask:nth-child(2)'); await sleep(60); await p.idle(); s = await p.st(); ok('B いっぱいの時、押した木札と替わる', s.rod[1].id !== was && s.rod[1].lv === 1, s.msg);
  await go(`?test=${encodeURIComponent('はじめて')}`); const x0 = await p.evaluate('__game.V.aimX'); await p.key('ArrowDown'); await sleep(40); await p.idle(); await p.key('ArrowDown'); await sleep(40); await p.idle(); await p.key('Enter'); await sleep(60); await p.idle(); for (let i = 0; i < 60 && !(await p.evaluate('!!__game.G.master')); i++) await sleep(50); await p.tap('[data-act=master]'); await sleep(300); ok('B 師匠の一投が 見られる', (await p.st()).mode === 'watch', `${(await p.st()).msg}・始めの列 ${x0}`); await p.tap('[data-act=stopwatch]'); ok('B 師匠を とめられる', (await p.st()).mode === 'aim');
  for (const [k, name] of [['book', '帖'], ['how', '遊び方'], ['menu', '設定']]) { await p.tap(`#pen [data-act=${k}]`); const o = await p.evaluate('document.body.dataset.dialog'); await p.key('Escape'); const c = await p.evaluate('document.body.dataset.dialog ?? ""'); await p.tap(`#pen [data-act=${k}]`); await p.tap('[data-act=close]'); ok(`B ${name}は Esc でも × でも閉じる`, o === k && c === '' && await p.evaluate('!document.body.dataset.dialog && document.querySelector("#page").hidden')); }
  await p.tap('#pen [data-act=menu]'); await p.tap('[data-act=mute]'); ok('B 音を消すと 残る', await p.evaluate('JSON.parse(localStorage.getItem("reel-rewind-settings")).mute === true')); await p.tap('[data-act=wipe]'); const keep = await p.evaluate('__game.R.counts.cast'); await p.tap('[data-act=wipe]'); ok('B 記録を消すは 2回押し', keep >= 1 && await p.evaluate('__game.screen === "title" && !__game.R.counts.cast'));
  await p.open('?test#uzu-77-1-5000'); await p.click([700, 400]); await sleep(1100); ok('B 送られた海が 港に立つ', await p.evaluate('!!document.querySelector(".nobori[data-id=gift].sel")')); await p.tap('[data-act=go]'); await sleep(100); if (await p.evaluate('__game.screen') === 'harbour') { ok('B つづきがある時の「出る」は 2回押し', await p.evaluate('!!document.querySelector(".go .lk")')); await p.tap('[data-act=go]'); await sleep(100); } ok('B 送られた海は 同じ海・同じ波', await p.evaluate('__game.G.d.sea === "uzu" && __game.G.d.seed === 77 && __game.G.d.wave === 1'));
  // 指で引く：下へ2マス、横へ引くと、そのとおりに歩き、1つもどすと巻く
  await go('?test'); await p.evaluate(`import('/src/core/game.js').then((m) => { const d = m.newDay('iso', 5); d.world = { ...d.world, fish: [], rocks: [] }; __game.begin(d); })`); await sleep(60); await p.mouse('mousePressed', await p.cell(4, 0)); await sleep(60); for (const c of [[4, 1], [4, 2], [5, 2], [6, 2]]) { await p.mouse('mouseMoved', await p.cell(...c)); await sleep(40); await p.idle(); } let q = await p.st(); const a1 = [q.x, q.y, q.len]; await p.mouse('mouseMoved', await p.cell(5, 2)); await sleep(80); await p.idle(); q = await p.st(); await p.mouse('mouseReleased', await p.cell(5, 2)); ok('B 引くと歩き、引きもどすと時が戻る', a1.join() === '6,2,6' && q.x === 5 && q.len === 5, `${a1}→${q.x},${q.y},${q.len}`);
  // 下請けが見つけた所（1.0.2 で直した。もどっていないか）
  await go('?test'); await p.evaluate("import('/src/core/game.js').then((m) => { window.__c = m; __game.begin(m.newDay('sango', 52)); })"); await sleep(60); await p.click(await p.cell(0, -0.6)); await sleep(60); await p.idle(); const f0 = await p.st(); await p.click(await p.cell(0, 1)); await sleep(80); await p.idle(); s = await p.st(); ok('B 海流のマスを1回押しても、糸は1つしか使わない', f0.line - s.line === 1, `${f0.line}→${s.line}`);
  await p.evaluate("(() => { const d = __c.newDay('iso', 5); d.world = { ...d.world, fish: [], rocks: [] }; __game.begin(d); })()"); await sleep(60); await p.click(await p.cell(4, -0.6)); await sleep(60); await p.idle(); await p.tap('[data-act=rewind]'); await sleep(60); await p.idle(); await p.click(await p.cell(8, 2)); await sleep(80); await p.idle(); s = await p.st(); ok('B 水面まで巻くと、別の列に投げ直せる', s.x === 8 && s.y === 2, `${s.x},${s.y}`);
  await p.evaluate("(() => { const d = __c.newDay('iso', 5); const big = d.world.fish.filter((q) => ['kujira', 'shachi', 'same', 'maguro', 'buri', 'tako', 'tai'].includes(q.sp)); __game.begin({ ...d, casts: 1, world: { ...d.world, fish: big } }); })()"); await sleep(60); await p.tap('[data-act=renew]'); await sleep(60); s = await p.st(); ok('B 食いつく魚がいない海は、最後の1投でも ただで入れかわる', s.casts === 1 && s.mode === 'aim', s.msg);
  await p.evaluate("(() => { const d = __c.newDay('iso', 5); __game.begin({ ...d, world: { ...d.world, rocks: [], boss: [{ id: 'umigame', x: 6, y: 3, need: 1, done: false }], fish: [{ id: 1, sp: 'kurage', x: 4, y: 1, dx: 1, dy: 1, w: 2 }] } }); })()"); await sleep(60); await p.click(await p.cell(4, 0)); await sleep(60); await p.idle(); await p.key('ArrowDown'); await sleep(60); await p.idle(); s = await p.st(); if (s.bites) { await p.key('h'); await sleep(40); const v = await p.st(); const e = await p.evaluate('__game.V.ghost?.at(-1)'); ok('B 主に届くなら、見立ては主への道を出す', !!e && Math.abs(e.x - 6) + Math.abs(e.y - 3) === 1, v.msg); } else ok('B 主に届くなら、見立ては主への道を出す', false, '食いつかなかった');
  await p.open(`?test=${encodeURIComponent('投げた')}`, 1); const l0 = await p.st(); await p.tap('[data-act=land]'); await sleep(250); await p.key('z'); await sleep(1200); s = await p.st(); ok('B 上げるを押し間違えても、釣り上がるまでは巻ける', s.casts === l0.casts && s.len === l0.len && s.mode === 'fish', s.msg);
  // 描く重さ
  await p.open(`?test=${encodeURIComponent('海3')}`); const ms = await p.evaluate('__game.frame(60)'); ok('B 1こまを描く時間が 16ms より短い', ms < 16, `${ms.toFixed(1)}ms（画面なしのブラウザ）`);
}
try { const r = await Promise.allSettled([runA(), runB()]); for (const x of r) if (x.status === 'rejected') ok('途中で止まった', false, String(x.reason?.message ?? x.reason).split('\n')[0]); ok('エラーが出ていない', !errors.length, errors.slice(0, 3).join(' / ')); } finally { await conn.close(); for (const v of servers) v.close(); }
console.log(bad.length ? `\n合わない所 ${bad.length} 件` : '\n全部通った'); process.exit(bad.length ? 1 : 0);
