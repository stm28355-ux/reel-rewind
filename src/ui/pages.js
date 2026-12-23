// 港・魚の帖・遊び方・設定・1日の終わり。どれも画面いっぱいの1枚（窓は使わない）。
import { FISH, SIZES, bySize } from '../core/fish.js';
import { POWER } from '../core/rod.js';
import { SEAS, seaOf, GIFT, BOSS } from '../core/seas.js';
import { needOf, MAXWAVE, won } from '../core/game.js';
import { icon } from './sprites.js';
import { KIND, dan, charm } from './panel.js';
import { kg, clock, OWN } from './format.js';
import { VERSION } from '../version.js';

const close = (label = 'もどる') => `<button class="close" data-act="close" aria-label="${label}">×</button>`;
const rec = (R, id) => R.seas[id] ?? { best: 0, clear: -1, days: 0 };
export const openSea = (R, i) => i === 0 || SEAS[i - 1].boss.filter((b) => R.boss[b.id]).length >= 2;
export const maxWave = (R, id) => Math.min(MAXWAVE, rec(R, id).clear + 1);

export function harbour(R, sel, { wave = 0, daily, gift = null, cont = null, sure = false }) {
  const nob = (id, name, i, locked, extra = '', pic = '') => `<button class="nobori n${i} ${sel === id ? 'sel' : ''} ${locked ? 'lock' : ''}" data-act="sea" data-id="${id}"><i class="pole"></i><span class="cloth"><b>${name}</b>${pic ? icon(pic) : ''}${extra}</span></button>`;
  const flags = SEAS.map((s, i) => nob(s.id, s.name, i, !openSea(R, i), `<u>${s.boss.map((b) => `<i class="${R.boss[b.id] ? 'on' : ''}"></i>`).join('')}</u>`, s.boss[2].id)).join('') + nob('daily', 'きょうの海', 5, false, '<u class="d">日</u>', 'tai') + (gift ? nob('gift', 'とどいた海', 6, false, '<u class="d">文</u>', 'boat') : '');
  const dl = sel === 'daily'; const gf = sel === 'gift'; const def = seaOf(dl ? daily.sea : gf ? gift.sea : sel); const i = SEAS.indexOf(def); const locked = !dl && !gf && !openSea(R, i); const r = rec(R, def.id); const wv = dl ? 0 : gf ? gift.wave : wave; const mx = maxWave(R, def.id);
  return `<div class="hb"><header><h1>どの海へ出る？</h1><nav><button data-act="book">帖</button><button data-act="how">？</button><button data-act="set">音</button></nav></header>
  <div class="row">${flags}</div>
  <div class="deck"><div class="txt"><h2>${dl ? `きょうの海（${def.name}）` : gf ? `とどいた海（${def.name}）` : def.name}</h2><p>${def.rule}</p><p class="sub">${dl ? `みんな同じ海。きょうの最高 ${daily.best ? `${kg(daily.best)}kg` : 'まだ'}` : gf ? `相手の最高 ${kg(gift.score)}kg を こえよう` : `最高 ${r.best ? `${kg(r.best)}kg` : 'まだ'}　${r.days}日`}</p></div>
  <div class="bs">${def.boss.map((b) => `<div class="${R.boss[b.id] ? 'on' : ''}">${icon(b.id)}<b>${kg(needOf(b.need, wv))}kg</b><small>${GIFT[b.gift].name}</small></div>`).join('')}</div>
  <div class="go">${locked ? `<p class="lk">「${SEAS[i - 1].name}」で 主を2匹釣ると、出られる</p>` : `${!dl && !gf && mx > 0 ? `<div class="wv"><button data-act="wave" data-d="-1" class="${wave <= 0 ? 'dim' : ''}">－</button><p>波の高さ <b>${wave}</b><small>主が ${8 ** wave}倍 重い物を好む</small></p><button data-act="wave" data-d="1" class="${wave >= mx ? 'dim' : ''}">＋</button></div>` : ''}${sure ? '<p class="lk">つづきの日は、なくなる。もう一度押すと出る</p>' : ''}<button class="uki" data-act="go"><b>出る</b></button>`}${cont ? `<button class="ct" data-act="cont">つづき<small>${seaOf(cont.sea).name}　のこり${cont.casts}投</small></button>` : ''}</div></div></div>`;
}

export function book(R, sel) {
  const boss = BOSS[sel]; const F = FISH[sel];
  const row = (n) => `<div class="step s${n}"><i>${n}</i><div>${bySize(n).map((f) => `<button data-act="fish" data-id="${f.id}" class="${f.id === sel ? 'sel' : ''} ${R.fish[f.id] ? '' : 'yet'}">${icon(f.id)}<small>${f.name}</small></button>`).join('')}</div></div>`;
  const bosses = `<div class="step s8"><i>主</i><div>${SEAS.flatMap((s) => s.boss).map((b) => `<button data-act="fish" data-id="${b.id}" class="${b.id === sel ? 'sel' : ''} ${R.boss[b.id] ? '' : 'yet'}">${icon(b.id)}</button>`).join('')}</div></div>`;
  const one = boss ? `<div class="one">${icon(sel)}<div><h2>${boss.name}<small>${seaOf(boss.sea).name}の主</small></h2><p>${kg(boss.need)}kg より重い えさが好き　宝：${GIFT[boss.gift].name}</p><p class="sub">${R.boss[sel] ? `${R.boss[sel]}回 釣った` : 'まだ釣っていない'}</p></div></div>` : `<div class="one">${icon(sel)}<div><h2>${F.name}<small>大きさ${F.size}　${F.note}</small></h2><ol>${[1, 2, 3].map((l) => `<li><u class="k-${POWER[sel].kind}">${KIND[POWER[sel].kind][0]}</u>${l === 1 ? `<b>「${POWER[sel].name}」</b>` : ''}${dan(l)} ${POWER[sel].short(l)}</li>`).join('')}</ol><p class="sub">${R.fish[sel] ? `${R.fish[sel].n}匹 釣った　一番重い ${kg(R.fish[sel].w)}kg` : 'まだ釣っていない'}</p></div></div>`;
  return `<div class="bk"><h1>魚の帖<small>上ほど小さい。1つか2つ下の魚が、食いつく</small></h1>${close()}<div class="depth">${SIZES.map(row).join('')}${bosses}</div>${one}</div>`;
}

export const how = () => `<div class="hw"><h1>遊び方</h1>${close()}<div class="four">
  <article><canvas data-demo="bite"></canvas><h2>食わせる ×2</h2><p>1つか2つ大きい魚（<b class="r">赤い星</b>）が食いつき、次のえさになる。</p></article>
  <article><canvas data-demo="eat"></canvas><h2>食う ×1.2</h2><p>小さい魚（<b class="g">緑の丸</b>）に当てると、食べて太る。</p></article>
  <article><canvas data-demo="back"></canvas><h2>巻けば、時が戻る</h2><p>何度でも戻れる。魚は糸を通れないので、道をふさげる。</p></article>
  <article><div class="pic">${icon('tai')}<s></s>${charm('tai', 1, { act: 'x' })}</div><h2>上げると、力になる</h2><p>釣った魚が竿に付く。12投で、海の<b class="y">主</b>をねらおう。</p></article></div>
  <p class="keys">キー：矢印で動かす　スペースで待つ　Z で巻く　Enter で上げる</p></div>`;

export const settings = (S, R, { sure = false, inGame = false } = {}) => `<div class="st"><h1>${inGame ? '港と設定' : '設定'}</h1>${close()}
  ${inGame ? '<div class="ln"><p>いまの日は、とっておく</p><button data-act="tohome">港へもどる</button></div>' : ''}
  <label class="ln"><p>音の大きさ</p><input type="range" id="vol" min="0" max="100" value="${Math.round(S.volume * 100)}" aria-label="音の大きさ"></label>
  <div class="ln"><p>音</p><button data-act="mute">${S.mute ? '消えている' : '出ている'}</button></div>
  <div class="ln"><p>うごきの速さ</p><button data-act="pace">${{ 1: 'ふつう', 1.6: '速い', 2.4: 'とても速い' }[S.pace ?? 1]}</button></div>
  <div class="ln rc"><p>記録</p><ul><li>投げた <b>${(R.counts.cast ?? 0).toLocaleString('en')}</b>回</li><li>釣った主 <b>${Object.values(R.boss).reduce((a, b) => a + b, 0)}</b>匹</li><li>一番重い一投 <b>${kg(R.max.w ?? 0)}</b>kg</li><li>一番長い食いつき <b>${R.max.chain ?? 0}</b>連</li><li>遊んだ時間 <b>${clock(R.playSec)}</b></li></ul></div>
  ${OWN ? '<div class="ln"><p>操作の記録<small>作り手に渡すための、押した所の記録</small></p><button data-act="log">書き出す</button></div>' : ''}
  <div class="ln"><p>記録を全部消す</p><button data-act="wipe" class="${sure ? 'sure' : ''}">${sure ? 'もう一度押すと消える' : '消す'}</button></div>
  <p class="ver">版 ${VERSION}　書体：Potta One・M PLUS Rounded 1c（SIL Open Font License）</p></div>`;

export function result(d, R, { best, copied = false, goal = 0, opened = null } = {}) {
  const def = seaOf(d.sea); const win = won(d); const n = def.boss.filter((b) => d.caught.includes(b.id)).length; const mx = Math.max(...d.hist.map((h) => h.w), 1); const lg = (w) => Math.max(6, (Math.log10(w + 1) / Math.log10(mx + 1)) * 100);
  return `<div class="rs"><h1>${n >= 3 ? '大漁！ 主を3匹そろえた' : win ? '大漁！ 一番の主を釣った' : n ? `主を${n}匹 釣った` : 'きょうは、ここまで'}</h1>
  <p class="big"><b>${kg(d.best)}</b><i>kg</i>${best ? '<em>最高記録</em>' : ''}${goal ? `<em class="${d.best > goal ? '' : 'no'}">${d.best > goal ? '相手をこえた' : `相手は ${kg(goal)}kg`}</em>` : ''}</p>
  <div class="bars">${d.hist.map((h) => `<div class="${h.w === d.best ? 'top' : ''} ${h.boss ? 'bo' : ''}"><i style="--h:${lg(h.w)}"></i>${icon(h.sp)}</div>`).join('')}</div>
  <div class="bs">${def.boss.map((b) => `<div class="${d.caught.includes(b.id) ? 'on' : 'off'}">${icon(b.id)}<b>${kg(needOf(b.need, d.wave))}kg</b></div>`).join('')}</div>
  <div class="rd">${d.rod.map((r) => `<span class="k-${POWER[r.id].kind}">${icon(r.id)}${POWER[r.id].name}${dan(r.lv)}</span>`).join('')}</div>
  ${opened ? `<p class="new">${opened}</p>` : ''}
  <div class="bt"><button class="uki" data-act="again"><b>もう1日</b></button><button data-act="tohome">港へ</button><button data-act="share">${copied ? '写した！ はりつけて送ろう' : 'この海を送る'}</button></div></div>`;
}
