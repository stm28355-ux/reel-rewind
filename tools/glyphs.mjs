// 同梱の書体（woff2）に入っている字を調べる（追加の道具なし。Node の brotli で cmap だけ読む）。
// node tools/glyphs.mjs … 画面のコードにあって、書体に無い字を出す。出たら tools/font.py で作り直すか、言いかえる
import { brotliDecompressSync } from 'node:zlib';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
export function charsOf(file) {
  const b = readFileSync(new URL(file, root)); if (b.toString('latin1', 0, 4) !== 'wOF2') throw new Error('woff2 でない');
  const n = b.readUInt16BE(12); const size = b.readUInt32BE(20); let p = 48; const num = () => { let v = 0; for (;;) { const c = b[p++]; v = v * 128 + (c & 127); if (!(c & 128)) return v; } };
  let off = 0; let cmap = null;
  for (let i = 0; i < n; i++) {
    const f = b[p++]; let tag = f & 63; if (tag === 63) { tag = b.toString('latin1', p, p + 4); p += 4; }
    let len = num(); const ver = f >> 6; const glyf = tag === 10 || tag === 11; // glyf・loca は、形を変えて入っている（変えた後の長さで数える）
    if (glyf ? ver !== 3 : ver !== 0) len = num();
    if (tag === 0 || tag === 'cmap') cmap = [off, len]; off += len;
  }
  const d = brotliDecompressSync(b.subarray(p, p + size)); const t = d.subarray(cmap[0], cmap[0] + cmap[1]); const set = new Set();
  for (let i = 0; i < t.readUInt16BE(2); i++) {
    const o = t.readUInt32BE(4 + i * 8 + 4); const fmt = t.readUInt16BE(o);
    if (fmt === 12) for (let k = 0; k < t.readUInt32BE(o + 12); k++) { const q = o + 16 + k * 12; for (let c = t.readUInt32BE(q); c <= t.readUInt32BE(q + 4); c++) set.add(c); }
    if (fmt === 4) { const s = t.readUInt16BE(o + 6) / 2; for (let k = 0; k < s; k++) { const e = t.readUInt16BE(o + 14 + k * 2); const a = t.readUInt16BE(o + 16 + s * 2 + k * 2); const dl = t.readUInt16BE(o + 16 + s * 4 + k * 2); const ra = o + 16 + s * 6 + k * 2; const r = t.readUInt16BE(ra); for (let c = a; c <= e && c < 0xffff; c++) { const g = r ? t.readUInt16BE(ra + r + (c - a) * 2) : (c + dl) & 0xffff; if (g) set.add(c); } } }
  }
  return set;
}
// 画面に出うる字：src と index.html の、注釈をのぞいた所
export function used() {
  const files = ['index.html', ...['src/core/', 'src/ui/'].flatMap((d) => readdirSync(new URL(d, root)).filter((f) => !['test.js', 'playlog.js'].includes(f)).map((f) => d + f))]; const at = new Map();
  for (const f of files) { let t = readFileSync(new URL(f, root), 'utf8').split(/\r?\n/).map((l) => l.replace(/(^|\s)\/\/.*$/, '')).join('\n').replace(/\/\*[\s\S]*?\*\//g, ''); if (f === 'index.html') t = t.replace(/<meta[^>]*>/g, ''); if (f.endsWith('main.js')) t = t.replace(/^scene\(.*$/gm, ''); for (const c of t) if (c > '\u007f' && !at.has(c)) at.set(c, f); }
  return at;
}
export const missing = () => ['assets/potta.woff2', 'assets/mplus.woff2'].map((w) => { const has = charsOf(w); return [w, [...used()].filter(([c]) => !has.has(c.codePointAt(0)))]; });
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const [w, m] of missing()) console.log(`${w}　${charsOf(w).size}字　無い字 ${m.length}：${m.map(([c, f]) => `${c}（${f}）`).join(' ')}`);
