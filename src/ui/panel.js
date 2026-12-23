// 石垣の上の物（重さ・ボタン・上げると付く力・竿の木札・くわしく）を、今の state から書き直す。
import { FISH } from '../core/fish.js';
import { POWER } from '../core/rod.js';
import { BOSS, GIFT } from '../core/seas.js';
import { fit, digits, MAXLV, isOver, stuck } from '../core/game.js';
import { bites, eats, far } from '../core/sim.js';
import { HOURS, TIMES, hourOf, phaseOf } from '../core/hours.js';
import { V, G, cur, canLand, busy, allBoss } from './play.js';
import { icon } from './sprites.js';
import { kg, mul } from './format.js';

const $ = (q) => document.querySelector(q);
export const KIND = { line: ['糸', '糸をのばす'], mult: ['倍', '食われた時の倍率'], eat: ['食', '食う'], size: ['大', '大きさの決まりを変える'], sea: ['海', '海の魚をあやつる'] };
const MOVE = { h: '横に泳ぐ', v: '上下に泳ぐ', s: '動かない', d: 'ななめに泳ぐ' };
export const dan = (lv) => `<span class="dan" aria-label="${lv}だん">${[1, 2, 3].map((i) => `<i class="${i <= lv ? 'on' : ''}"></i>`).join('')}</span>`;
// 効き目の文。2つ目の効き目は丸ごと次の行へ送り、「倍率 +3」の数字は離さない
const stay = (s) => s.replace(/ (?=[+×\d])/g, '&nbsp;');
const gain = (p, lv) => p.short(lv).split('　').map((s) => `<bdi>${stay(s)}</bdi>`).join('　');
export const charm = (id, lv, o = {}) => { const p = POWER[id]; return `<button class="charm k-${p.kind} ${o.cls ?? ''}" data-act="${o.act ?? 'charm'}" data-i="${o.i ?? ''}">${icon(id)}<em>${KIND[p.kind][0]}</em><span><b>${p.name}</b>${dan(lv)}<small>${gain(p, lv)}</small></span></button>`; };
const last = new WeakMap(); const put = (el, html) => { if (last.get(el) !== html) { last.set(el, html); el.innerHTML = html; } };

let shown = 1; let picked = null; let sure = false;
export const pickCharm = (i) => { picked = picked === i ? null : i; sure = false; V.info = null; panel(); };
export const askDrop = () => { if (sure) { const i = picked; picked = null; sure = false; return i; } sure = true; panel(); return null; };
export const clearPick = () => { picked = null; sure = false; };

export function rollWeight(dt) { // 重さの数字を、今の重さまで ころがす
  const to = V.show?.w ?? 1; if (V.mode === 'aim' || V.mode === 'choose' || V.mode === 'land') { shown = V.mode === 'aim' ? 1 : to; } else { const k = 1 - Math.exp(-dt * 0.016); shown = Math.exp(Math.log(shown) + (Math.log(to) - Math.log(shown)) * k); if (Math.abs(shown / to - 1) < 0.004) shown = to; }
  const el = $('#w'); if (el) { const s = V.mode === 'aim' ? kg(G.d.best) : kg(shown); if (el.textContent !== s) { el.textContent = s; el.classList.toggle('long', s.length > 5); } }
}

export function panel() {
  const d = G.d; if (!d) return; const s = cur(); const aim = V.mode === 'aim'; const fishing = V.mode === 'fish'; const watching = V.mode === 'watch'; const st = V.b;
  document.body.dataset.mode = V.mode;
  // 重さと、のこりの投げ
  const chain = (fishing || watching || V.mode === 'land' || V.mode === 'choose') && V.a ? st.chain : []; const total = Math.max(12, d.n + d.casts);
  put($('#num'), `<div class="w"><small>${aim ? '最高' : watching ? '師匠の重さ' : '重さ'}</small><b id="w"></b><i>kg</i></div>${chain.length ? `<div class="ch"><span>${chain.slice(-6).map((id) => icon(id)).join('')}</span><b>${chain.length}連</b></div>` : '<div class="ch"></div>'}<div class="fl${total > 12 ? ' many' : ''}" style="--n:${total};--h:${Math.ceil(total / 2)}" aria-label="のこり${d.casts}投">${Array.from({ length: total }, (_, i) => `<i class="p${phaseOf(i)} ${i < d.n ? 'off' : ''}"></i>`).join('')}<b>のこり<strong>${d.casts}</strong>投</b></div>`);
  // ボタン（場所は動かさない。使えない物は薄くする）
  const on = { land: canLand(), rewind: fishing || !!G.lifting || V.mode === 'choose', wait: fishing && !busy() && (st.line > 0 || st.free > 0) && st.y >= 0, hint: aim || (fishing && !busy()), master: aim && !!G.master, renew: aim && (d.casts > 1 || stuck(d)) };
  for (const [k, ok] of Object.entries(on)) { const b = $(`#act [data-act=${k}]`); b.classList.toggle('dim', !ok); b.setAttribute('aria-disabled', String(!ok)); }
  $('#act [data-act=renew]').classList.toggle('glow', G.sure === 'renew' || (aim && stuck(d))); $('#act [data-act=master]').classList.toggle('glow', aim && !!G.master && !G.master.you);
  // 上げると、どうなるか
  let get = '';
  if (V.mode === 'choose') { const id = G.pending.s.tip; const p = POWER[id]; get = `<div class="now">${icon(id)}<p><b>「${p.name}」を付ける</b><small>${gain(p, 1)}</small></p><button data-act="throwback">海に返す</button></div>`; } else if (watching) get = `<div class="now"><p><b>さっきの海の、師匠の一投</b><small>まねできる所を探そう</small></p><button data-act="stopwatch">とめる</button></div>`; else if (st.caught) { const b = BOSS[st.caught]; get = `<div class="now">${icon(b.id)}<p><b>主「${b.name}」</b><small>宝：${GIFT[b.gift].name}（えさの魚は、主のおなかへ）</small></p><em class="t-lv">釣った！</em></div>`; } else if ((fishing || V.mode === 'land') && FISH[V.show.tip]) {
    const id = V.show.tip; const p = POWER[id]; const f = fit(d, id); const o = d.rod.find((r) => r.id === id); const lv = f === 'lv' ? o.lv + 1 : f === 'max' ? 3 : 1;
    const eatBy = fishing && st.boss.find((b) => !b.done && st.w >= b.need && far(st.env, b.x, b.y, st.x, st.y) <= 2); // 7 主に食わせると、この魚の力は付かない
    get = `<div class="now">${icon(id)}<p><b>上げると「${p.name}」${dan(lv)}</b><small>${eatBy ? '主に食わせると、宝だけ（この力は付かない）' : f === 'max' ? 'もう一番上（重さだけ残る）' : gain(p, lv)}</small></p><em class="t-${f}">${{ lv: 'だん上がり', new: '竿に付く', full: 'どれかと替える', max: '満ちた' }[f]}</em></div>`;
  } else if (fishing) get = '<div class="now"><p><b>まだ、えびのまま</b><small>赤い星の魚に 近づけると、食いつく</small></p></div>'; else if (allBoss()) get = `<div class="now"><p><b>おまけの投げ　糸 ${G.P.line}　倍率 ×${Math.round(G.P.mult * 100) / 100}</b><small>一番重い一投を、どこまで のばせる？</small></p><button data-act="finish" class="${G.sure === 'end' ? 'sure' : ''}">${G.sure === 'end' ? '本当に終える' : 'ここで終える'}</button></div>`; else { const nx = Math.max(1000, 10 ** (digits(d.best) + 3)); get = `<div class="now"><p><b>いまの糸 ${G.P.line}　倍率 ×${Math.round(G.P.mult * 100) / 100}</b><small>一投で ${kg(nx)}kg をこえると、糸が +1 のびる</small></p>${G.master ? `<em class="${G.master.you ? 't-lv' : 't-new'}">${G.master.you ? '師匠より上！' : `師匠 ${kg(G.master.w)}kg`}</em>` : ''}</div>`; }
  put($('#get'), get);
  // 竿の木札
  const slots = Array.from({ length: d.slots }, (_, i) => { const r = d.rod[i]; return r ? charm(r.id, r.lv, { i, act: V.mode === 'choose' ? 'swap' : 'charm', cls: `${V.newest === r.id && aim ? 'fresh' : ''} ${picked === i ? 'sel' : ''} ${V.mode === 'choose' ? 'ask' : ''}` }) : `<div class="charm none"><small>${i === d.rod.length ? '釣った魚が、ここに付く' : ''}</small></div>`; });
  put($('#rod'), slots.join('') + hourCard(d)); $('#rod').dataset.n = d.slots;
  put($('#info'), info(d, st, aim)); const w = $('#wall'); w.classList.remove('noboss'); if ($('#info').getBoundingClientRect().bottom > w.getBoundingClientRect().bottom + 1) w.classList.add('noboss');
}
function hourCard(d) { const i = phaseOf(d.n); const h = HOURS[hourOf(d)]; const left = 3 - (d.n % 3); const nx = HOURS[d.hours[i]]; const next = i < 3 ? `<small class="nx">つぎは ${TIMES[i + 1]}（あと${left}投）：${stay(nx.short)}</small>` : ''; return `<button class="hour h${i} ${V.info === 'h' ? 'sel' : ''}" data-act="hour"><em>${TIMES[i]}</em><span><b>${h ? h.name : '朝の海'}</b><small>${h ? stay(h.short) : 'まだ、潮は動かない'}</small>${next}</span></button>`; }
function info(d, st, aim) {
  if (picked != null && d.rod[picked]) { const r = d.rod[picked]; const p = POWER[r.id]; return `<div class="card">${icon(r.id)}<div><b>${p.name}<small>${FISH[r.id].name}を もう一度釣ると、だんが上がる</small></b><ol>${[1, 2, 3].map((l) => `<li class="${l === r.lv ? 'on' : ''}">${gain(p, l)}</li>`).join('')}</ol></div>${aim ? `<button data-act="drop" class="${sure ? 'sure' : ''}">${sure ? '本当に外す' : '外す'}</button>` : ''}</div>`; }
  if (V.info === 'h') return `<div class="card hs">${[1, 2, 3].map((i) => { const h = HOURS[d.hours[i - 1]]; return `<p class="${phaseOf(d.n) === i ? 'on' : ''}"><em class="h${i}">${TIMES[i]}</em><b>${h.name}</b><small>${stay(h.short)}</small></p>`; }).join('')}</div>`;
  const q = V.info?.split(':');
  if (q?.[0] === 'f') { const F = FISH[q[1]]; const p = POWER[q[1]]; const own = d.rod.find((r) => r.id === q[1]); const lv = Math.min(MAXLV, (own?.lv ?? 0) + 1); const size = V.show.size; const k = bites(F.size, size, V.P) ? '<em class="t-bite">食いつく</em>' : eats(size, F.size) ? '<em class="t-eat">食える</em>' : ''; return `<div class="card">${icon(q[1])}<div><b>${F.name}<small>大きさ${F.size}　${kg(+q[2])}kg</small>${k}</b><p>${F.note}${F.speed > 1 ? '' : `（${MOVE[F.move]}）`.replace(`（${F.note}）`, '').replace(/（.*）/, '')}</p><p class="pw"><u class="k-${p.kind}">${KIND[p.kind][0]}</u>「${p.name}」${dan(lv)} ${gain(p, lv)}</p></div></div>`; }
  if (q?.[0] === 'b') { const b = d.world.boss.find((z) => z.id === q[1]); if (b && !b.done) return `<div class="card">${icon(b.id)}<div><b>${BOSS[b.id].name}<small>主</small></b><p>となりまで ${kg(b.need)}kg より重い えさを運ぶと、食いつく</p><p class="pw"><u class="k-sea">宝</u>${GIFT[BOSS[b.id].gift].name}（えさの魚の力は 付かない）</p></div></div>`; }
  return `<div class="boss">${d.world.boss.map((b) => `<div class="${b.done ? 'done' : ''}">${icon(b.id)}<p><b>${b.done ? '釣った！' : `${kg(b.need)}kg`}</b><small>${GIFT[BOSS[b.id].gift].name}</small></p></div>`).join('')}</div>`;
}
export function banner() {
  const d = G.d; const el = $('#ban'); if (!d) return; let t = G.msg?.text; const k = G.msg?.kind ?? ''; const s = V.b;
  if (!t && G.first && d.n === 0 && V.mode === 'fish' && s.bites && G.at !== cur()) return; // 手が止まるまで、文を変えない
  if (!t) {
    if (V.mode === 'aim') t = G.first && d.n === 0 ? '海を押して、えびを入れよう。金の道をたどってみて' : stuck(d) ? 'えさに食いつく魚がいない。「入れかえ」は、今だけ ただ' : allBoss() ? '主は全部釣った！ 一番重い一投をねらおう' : `のこり${d.casts}投。赤い星の魚の近くへ、えびを落とそう`;
    else if (V.mode === 'fish') t = s.line < 1 && !s.free ? (s.bites ? '糸がない。「上げる」か、「巻く」で時を戻す' : '糸がない。「巻く」で時を戻そう') : !s.bites ? '赤い星の魚が、えさに食いつく。海を押すと えさが動く' : G.tip && G.at === cur() ? G.tip : s.size >= 7 && !V.P.loop ? 'もう食いつく魚がいない。主へ運ぶか、上げよう' : G.first && d.n === 0 && s.bites < 5 ? 'もう少し。大きいほど、欲ばりな魚が来る' : G.first && d.n === 0 ? 'いい重さ！「上げる」で 釣り上げよう' : `次は、大きさ${[...new Set([s.size + (V.P.same ? 0 : 1), Math.min(7, s.size + V.P.max)])].join('〜')}の魚が食いつく`;
    else if (V.mode === 'land') t = '上げろ、上げろ！'; else t = '';
  }
  if (el.textContent !== t) { el.textContent = t; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } el.dataset.k = k;
}
export { mul, isOver };
