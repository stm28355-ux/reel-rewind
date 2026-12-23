// 数字の書き方。1万からは「万・億・兆・京」を付け、3けたほどで見せる。
export function kg(w) {
  if (!(w >= 0)) return '0';
  const U = [[1e20, '垓'], [1e16, '京'], [1e12, '兆'], [1e8, '億'], [1e4, '万']];
  for (const [n, u] of U) if (w >= n) { const v = w / n; return `${v >= 100 ? Math.floor(v).toLocaleString('en') : (Math.floor(v * 10) / 10).toFixed(1).replace(/\.0$/, '')}${u}`; }
  return w < 10 && w % 1 ? (Math.floor(w * 10) / 10).toString() : Math.floor(w).toLocaleString('en');
}
export const mul = (m) => `×${Math.round(m * 100) / 100}`;
export const clock = (sec) => (sec >= 3600 ? `${Math.floor(sec / 3600)}時間${Math.floor((sec % 3600) / 60)}分` : sec >= 60 ? `${Math.floor(sec / 60)}分` : `${Math.floor(sec)}秒`);
// 公開のページか、手元か。ほかの所に置いた時は、書き出しが使えず、送るリンクは公開のページを指す
export const OWN = /github\.io$|^localhost$/.test(globalThis.location?.hostname ?? '');
