// 本物の大きさの画面写真と、はみ出しの測り（手順34）。?test=場面 を全部、4つの大きさで撮る。
// node tools/shots.mjs <出力フォルダ（scratchpad に）> [--browser chrome|edge] [--only 場面,場面]
// 幅 375 は、ブラウザの画面の大きさの差し替え（スマホ扱い）で撮る。写真は PNG、測りは画面に出す。
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { launch, attach, sleep } from './cdp.mjs';
import { serve } from './serve.mjs';

const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const out = args[0] && !args[0].startsWith('--') ? args[0] : join(tmpdir(), `shots-${Date.now()}`);
const browser = arg('--browser', 'chrome');
const only = arg('--only', null)?.split(',');
const size = arg('--size', null); // 例 1920x1080（1つの大きさだけ）
// 1366×657 は、1366×768 のノートPCでブラウザの枠を引いた中身（Rucksack Relay で、768 では収まり 657 で切れた）
const SIZES = [[1920, 1080, false], [1366, 657, false], [1024, 768, false], [375, 812, true], [812, 375, true]].filter(([w, h]) => !size || size === `${w}x${h}`);
const PORT = 5394;
const base = (k = 0) => `http://localhost:${PORT + k}`; // 大きさごとに別の入口（保存が混ざらないように）
mkdirSync(out, { recursive: true });

// はみ出し・切れた文字・小さすぎる文字
const CHECK = `(() => {
  const out = [];
  const W = innerWidth;
  const H = innerHeight;
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    // 絵の中の部品（SVG の中・背景の貼り絵）は、画面の端で切れてよい。文字の札とボタンだけを見る
    if (el.ownerSVGElement || el.tagName === 'svg' || el.tagName === 'CANVAS') continue;
    if (document.body.dataset.dialog && !el.closest('#page')) continue; // 1枚ものの後ろに隠れている海は見ない
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const cls = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\\s+/).join('.') : '';
    const name = el.tagName.toLowerCase() + cls + (el.dataset.act ? '[' + el.dataset.act + ']' : '');
    const fixed = el.closest('#wall, #top, .deck, .rs, .one');
    // 流す欄の中で、流した先にある物（欄の外に隠れている物）は数えない（Glimmer Glade の用語集で、隠れた項目を「窓から出る」と数えた）
    let clip = el.parentElement;
    while (clip && clip !== document.body && !/(auto|scroll|hidden)/.test(getComputedStyle(clip).overflowY + getComputedStyle(clip).overflowX)) clip = clip.parentElement;
    if (clip && clip !== document.body) { const cr = clip.getBoundingClientRect(); if (r.top >= cr.bottom - 1 || r.bottom <= cr.top + 1 || r.left >= cr.right - 1 || r.right <= cr.left + 1) continue; }
    if (r.right > W + 1 || r.left < -1) out.push(name + ' 画面の横から出る');
    if (fixed && (r.bottom > H + 1 || r.top < -1)) out.push(name + ' 窓が画面の縦から出る');
    if (['hidden', 'clip'].includes(cs.overflowX) && el.scrollWidth > el.clientWidth + 1 && el.textContent.trim() && !el.querySelector('.fi')) out.push(name + ' 文字が切れる');
    // ボタンの文字が、ふち（枠の線の内側）から出ていないか（幅1024の「入れかえ」が、切れずにふちへ重なっていた）
    const btn = el.closest('button');
    if (btn && !el.querySelector('canvas, img, .fi')) for (const n of el.childNodes) { if (n.nodeType !== 3 || !n.textContent.trim()) continue; const q = document.createRange(); q.selectNodeContents(n); const t = q.getBoundingClientRect(); const b = btn.getBoundingClientRect(); const c = getComputedStyle(btn); const over = Math.max(b.left + parseFloat(c.borderLeftWidth) - t.left, t.right - (b.right - parseFloat(c.borderRightWidth))); if (over > 0.5) out.push(name + ' 「' + n.textContent.trim() + '」がボタンのふちから出る ' + over.toFixed(1) + 'px'); }
    const fs = parseFloat(cs.fontSize);
    if (fs < 11 && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) out.push(name + ' 文字が小さい ' + fs + 'px');
  }
  // 重さ・連・のこりが、長い数でも重ならないか（幅1024の1投目で「1,055 kg」と「5連」が重なっていた）
  const num = document.querySelector('#num'); const w = document.querySelector('#w');
  if (w && num.offsetWidth && !document.body.dataset.dialog) {
    const was = [w.textContent, num.querySelector('.ch').innerHTML]; const box = (e) => { const q = document.createRange(); q.selectNodeContents(e); return q.getBoundingClientRect(); };
    if (!num.querySelector('.ch b')) num.querySelector('.ch').innerHTML = '<span></span><b></b>';
    for (const [a, b] of [['1,055', '5連'], ['9,999', '12連'], ['99.9万', '12連'], ['8,888億', '12連']]) {
      w.textContent = a; w.classList.toggle('long', a.length > 5); num.querySelector('.ch b').textContent = b;
      const bs = [['見出し', box(num.querySelector('.w small'))], ['重さ', box(w)], ['kg', box(num.querySelector('.w i'))], ['連', box(num.querySelector('.ch b'))], ['のこり', num.querySelector('.fl').getBoundingClientRect()]];
      for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const [p, q] = [bs[i][1], bs[j][1]]; const x = Math.min(p.right, q.right) - Math.max(p.left, q.left); const y = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (x > 1 && y > 6 && !(i === 0 && j === 1)) out.push('#num ' + a + 'kg・' + b + '：「' + bs[i][0] + '」と「' + bs[j][0] + '」が重なる ' + x.toFixed(0) + '×' + y.toFixed(0) + 'px'); }
    }
    w.textContent = was[0]; w.classList.toggle('long', was[0].length > 5); num.querySelector('.ch').innerHTML = was[1];
  }
  // 主の札：いちばん長い重さでも、自分の札と石垣から出ないか（幅1024で「1,500万kg」が海へ出ていた）
  for (const b of document.querySelectorAll('.boss b')) { const d = b.closest('.boss > div'); if (!d.offsetWidth) continue; const t0 = b.textContent; for (const t of [t0, '4,096億kg']) { b.textContent = t; const q = document.createRange(); q.selectNodeContents(b); const r = q.getBoundingClientRect(); const c = d.getBoundingClientRect(); const p = document.querySelector('#wall').getBoundingClientRect(); if (r.right > c.right - 1 || c.right > p.right) out.push('主の札「' + t + '」が出る ' + Math.max(r.right - c.right + 1, c.right - p.right).toFixed(0) + 'px'); } b.textContent = t0; }
  return [...new Set(out)].slice(0, 15);
})()`;

async function open(p, url) {
  await p.send('Page.navigate', { url });
  for (let i = 0; i < 100; i++) {
    await sleep(100);
    try { if (await p.evaluate('window.__ready === true && document.readyState === "complete"')) return; } catch { /* 読み込み中 */ }
  }
  throw new Error(`開けない：${url}`);
}

const servers = await Promise.all(SIZES.map((_, k) => serve(PORT + k)));
const prof = join(tmpdir(), `shots-prof-${Date.now()}`);
const conn = await launch({ browser, headless: true, port: 9394, userDataDir: prof });
try {
  const tab = async () => {
    const { targetId } = await conn.send('Target.createTarget', { url: 'about:blank' });
    const p = await attach(conn, targetId);
    await p.send('Page.enable');
    return p;
  };
  const first = await tab();
  await open(first, `${base()}/?test`);
  const scenes = (await first.evaluate('window.__scenes')).filter((s) => !only || only.includes(s.name));
  let bad = 0;
  // 大きさごとに1枚のタブで、同時に撮る（全部を順に撮ると2分を越えた）
  await Promise.all(SIZES.map(async ([w, h, mobile], k) => {
    const p = await tab();
    await p.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
    await open(p, `${base(k)}/?test`);
    for (const sc of scenes) {
      await p.evaluate('localStorage.clear()');
      await open(p, `${base(k)}/?test=${encodeURIComponent(sc.name)}`);
      await sleep(450);
      const { data } = await p.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(out, `${w}x${h}-${sc.name}.png`), Buffer.from(data, 'base64'));
      const issues = await p.evaluate(CHECK);
      bad += issues.length;
      if (issues.length || args.includes('--all')) console.log(`${issues.length ? '×' : '○'} ${w}x${h} ${sc.name}（${sc.note}）${issues.length ? '\n    ' + issues.join('\n    ') : ''}`);
    }
  }));
  console.log(`\n写真：${out}（${SIZES.length * scenes.length} 枚）。見つかったこと ${bad} 件`);
} finally {
  await conn.close();
  for (const v of servers) v.close();
  try { rmSync(prof, { recursive: true, force: true }); } catch { /* 使用中 */ }
}
