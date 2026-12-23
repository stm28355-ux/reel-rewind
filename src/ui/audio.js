// 音（WebAudio でその場で作る）：和太鼓・しの笛・糸巻きのチリチリ・波。笛の高さは 5つの音だけなので、何を重ねても濁らない。
let ctx = null; let master = null; let noise = null; let settings = { volume: 0.5, mute: false }; let sea = null;
export function setAudio(o) { settings = { ...settings, ...o }; if (master) master.gain.value = settings.mute ? 0 : settings.volume * 0.55; }
export function wake() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); const lim = ctx.createDynamicsCompressor(); master.connect(lim); lim.connect(ctx.destination); setAudio(settings);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; surf();
  }
  if (ctx.state === 'suspended') ctx.resume();
}
const on = () => ctx && !settings.mute && !document.hidden;
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });
const env = (g, t, vol, att, dur) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); };
function tone(f, t, dur, { type = 'sine', vol = 0.3, to = 1, att = 0.008, vib = 0 } = {}) { const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== 1) o.frequency.exponentialRampToValueAtTime(f * to, t + dur); if (vib) { const l = ctx.createOscillator(); const q = ctx.createGain(); l.frequency.value = 6; q.gain.value = f * vib; l.connect(q); q.connect(o.frequency); l.start(t); l.stop(t + dur); } env(g, t, vol, att, dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02); }
function hiss(t, dur, freq, vol, { q = 1, type = 'bandpass', to = 1, att = 0.004 } = {}) { const n = ctx.createBufferSource(); n.buffer = noise; n.loop = true; const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); if (to !== 1) f.frequency.exponentialRampToValueAtTime(freq * to, t + dur); const g = ctx.createGain(); env(g, t, vol, att, dur); n.connect(f); f.connect(g); g.connect(master); n.start(t, Math.random() * 0.5); n.stop(t + dur + 0.02); }
// 和太鼓：低い胴と、皮をたたく音
const taiko = (t, vol = 0.8, f = 92) => { tone(f * 1.7, t, 0.09, { vol: vol * 0.5, to: 0.5 }); tone(f, t, 0.5, { vol, to: 0.62 }); hiss(t, 0.05, 900, vol * 0.4); };
const rim = (t, vol = 0.2) => { hiss(t, 0.035, 2600, vol, { q: 5 }); tone(860, t, 0.04, { type: 'triangle', vol: vol * 0.5 }); };
const SCALE = [587.33, 659.25, 783.99, 880, 1046.5]; const pitch = (n) => SCALE[((n % 5) + 5) % 5] * 2 ** Math.floor(n / 5);
const flute = (n, t, dur = 0.2, vol = 0.2) => { const f = pitch(n); tone(f, t, dur, { type: 'triangle', vol, vib: 0.008, att: 0.018 }); tone(f * 2, t, dur * 0.8, { vol: vol * 0.24 }); hiss(t, dur * 0.7, f * 2, vol * 0.35, { q: 3 }); };
function surf() { const n = ctx.createBufferSource(); n.buffer = noise; n.loop = true; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; sea = ctx.createGain(); sea.gain.value = 0.05; const l = ctx.createOscillator(); const q = ctx.createGain(); l.frequency.value = 0.11; q.gain.value = 0.03; l.connect(q); q.connect(sea.gain); n.connect(f); f.connect(sea); sea.connect(master); n.start(); l.start(); }

const S = {
  press: (t) => rim(t, 0.16), tick: (t) => { hiss(t, 0.018, 3400, 0.16, { q: 6 }); }, wait: (t) => tone(300, t, 0.09, { vol: 0.12, to: 1.4 }),
  rewind: (t, n) => { hiss(t, 0.022, 4200, 0.2, { q: 7 }); tone(420 + (n % 24) * 18, t, 0.03, { type: 'square', vol: 0.022 }); },
  throw: (t) => { hiss(t, 0.16, 900, 0.16, { to: 3 }); tone(240, t + 0.1, 0.16, { vol: 0.2, to: 2.2 }); }, flow: (t) => hiss(t, 0.42, 500, 0.26, { to: 2.6, att: 0.08 }),
  bite: (t, n) => { taiko(t, Math.min(1, 0.6 + n * 0.05), 86 + n * 3); flute(Math.min(13, n - 1), t + 0.02, 0.26, 0.2); if (n > 3) flute(Math.min(15, n + 1), t + 0.03, 0.24, 0.1); if (n > 6) hiss(t, 0.3, 6000, 0.1); },
  eat: (t, n) => { tone(380 + Math.min(n, 12) * 30, t, 0.08, { type: 'triangle', vol: 0.24, to: 1.6 }); hiss(t, 0.05, 1500, 0.16); },
  boss: (t) => { for (let i = 0; i < 6; i++) taiko(t + i * (0.13 - i * 0.012), 0.5 + i * 0.1); taiko(t + 0.78, 1, 70); [0, 2, 4, 5, 7].forEach((n, i) => flute(n, t + 0.78 + i * 0.09, 0.4, 0.2)); },
  reel: (t) => { for (let i = 0; i < 16; i++) hiss(t + i * 0.024, 0.016, 2600 + i * 160, 0.2, { q: 6 }); }, splash: (t) => { hiss(t, 0.42, 1600, 0.42, { to: 0.4, q: 0.6 }); hiss(t, 0.2, 5200, 0.16); },
  don: (t, n) => { taiko(t, 1, 74); taiko(t + 0.02, 0.6, 110); hiss(t, 0.16, 300, 0.4, { q: 0.7 }); const k = Math.min(6, Math.max(1, Math.floor(n))); for (let i = 0; i < k; i++) flute(i + 2, t + 0.12 + i * 0.07, 0.3, 0.14); },
  charm: (t) => { rim(t, 0.3); rim(t + 0.1, 0.2); flute(5, t + 0.12, 0.3, 0.16); }, no: (t) => { tone(196, t, 0.12, { type: 'triangle', vol: 0.24 }); tone(165, t + 0.09, 0.16, { type: 'triangle', vol: 0.24 }); }, hint: (t) => { flute(4, t, 0.2, 0.14); flute(6, t + 0.12, 0.3, 0.14); },
  page: (t) => { hiss(t, 0.14, 700, 0.3, { to: 2.4, q: 0.7 }); rim(t + 0.06, 0.12); }, flag: (t) => { hiss(t, 0.7, 260, 0.6, { to: 3, q: 0.6, att: 0.2 }); taiko(t, 0.8); taiko(t + 0.26, 0.5, 110); taiko(t + 0.39, 0.5, 110); taiko(t + 0.52, 1); },
  hour: (t) => { taiko(t, 0.7); [4, 2, 5].forEach((n, i) => flute(n, t + 0.1 + i * 0.16, 0.34, 0.16)); },
  end: (t) => { [0, 0.3, 0.6, 0.75, 0.9].forEach((q) => taiko(t + q, 0.8)); [0, 2, 3, 5, 7, 5, 7].forEach((n, i) => flute(n, t + 0.9 + i * 0.13, i === 6 ? 0.9 : 0.24, 0.2)); },
};
export function play(kind, n = 0) { if (on() && S[kind]) S[kind](ctx.currentTime + 0.001, n); }
