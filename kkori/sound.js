// 모든 소리는 코드로 만든다. 첫 손길에서 start()
let ac, out, sea, noise, band; export const set = { sound: true, vibe: true, music: true };
export function start() {
  if (ac) { ac.resume?.(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); out = ac.createGain(); out.gain.value = set.sound ? .7 : 0; out.connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const n = ac.createBufferSource(), f = ac.createBiquadFilter(), l = ac.createOscillator(), lg = ac.createGain(); sea = ac.createGain();
  n.buffer = noise; n.loop = true; f.type = 'lowpass'; f.frequency.value = 480; sea.gain.value = .035; l.frequency.value = .13; lg.gain.value = .02;
  n.connect(f).connect(sea).connect(out); l.connect(lg).connect(sea.gain); n.start(); l.start();
  band = ac.createGain(); band.gain.value = level(); band.connect(out); setInterval(play, 200);
}
export function volume() { if (out) out.gain.setTargetAtTime(set.sound ? .7 : 0, ac.currentTime, .02); }
export const suspend = () => ac?.suspend?.();
export const resume = () => ac?.resume?.();
function hit(freq, dur, vol, q = 3, when = 0) { if (!ac || !set.sound) return; const t = ac.currentTime + when, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + dur); }
function tone(freq, dur, vol, type = 'sine', when = 0, to) { if (!ac || !set.sound) return; const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur); }
const buzz = p => { if (set.vibe) try { navigator.vibrate?.(p); } catch {} };
let lastTick = 0;
export const tick = speed => { const n = performance.now(); if (n - lastTick < 28) return; lastTick = n; hit(1300 + Math.min(speed, 800) * 2.2, .03, .22, 5); if (speed < 260) buzz(4); };
export const stop = () => { hit(700, .06, .35, 2); buzz(8); };
export const bench = n => { tone(392 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19][Math.min(n, 9) - 1] / 12), .35, .3, 'triangle'); hit(2400, .04, .3); buzz(14); };
export const again = n => { for (let i = 0; i < n; i++) tone([523, 659, 784, 1046][i % 4], .3, .22, 'triangle', i * .09); buzz(Array(n).fill([14, 60]).flat()); };
export const clock = () => tone(1900, .04, .12, 'square');
export const shutter = () => { hit(420, .12, .9, 1); hit(2600, .05, .5, 1, .07); tone(110, .18, .5, 'sine', 0, 55); buzz(45); };
export const stamp = when => { tone(120, .16, .8, 'sine', when, 45); hit(260, .1, .7, 1, when); setTimeout(() => buzz(28), when * 1000); };
export const paper = () => { for (let i = 0; i < 9; i++) hit(3200 + i * 90, .07, .07, 1, i * .07); };

// 배경음: 장소마다 우쿨렐레 반주에 비브라폰 가락. 화음 16마디를 두 번, 두 번째는 가락을 바꿔 약 1분에 한 바퀴
const M = [0, 4, 7], m = [0, 3, 7], c = (root, kind = M) => kind.map(n => root + n);
const C = c(60), Dm = c(62, m), Em = c(64, m), F = c(65), G = c(55), Am = c(57, m), D = c(62), A = c(57), Bm = c(59, m), Bb = c(58), Gm = c(55, m), E7 = [56, 62, 64];
const SONGS = [
  { bpm: 112, beats: 4, chords: [C, Am, F, G, C, Am, Dm, G, F, G, Em, Am, Dm, G, C, C], tunes: ['0.12.1..', '2.1.0...', '3..21.0.', '1.2.3...'] },
  { bpm: 92, beats: 4, chords: [F, Dm, Gm, C, F, Dm, Bb, C, Bb, C, Am, Dm, Gm, C, F, F], tunes: ['0...2.1.', '..3.2.0.', '1..2..3.', '2.....0.'] },
  { bpm: 128, beats: 4, chords: [G, G, C, D, G, Em, Am, D, C, D, Bm, Em, Am, D, G, G], tunes: ['0.0.1.2.', '3.2.1.0.', '0.12.0..', '3.3.2...'] },
  { bpm: 96, beats: 3, chords: [D, A, Bm, G, D, A, G, A, G, D, Em, Bm, G, A, D, D], tunes: ['0..1.2', '3...2.', '1.2.3.', '2....0'] },
  { bpm: 104, beats: 4, chords: [Am, Am, Dm, E7, Am, F, Dm, E7, F, G, C, Am, Dm, E7, Am, Am], tunes: ['0..01.2.', '3..2..0.', '2.1.0.1.', '3...2.1.'] },
];
let song = null, bar = 0, next = 0, quiet = false;
const level = () => set.music ? quiet ? .6 : 1.5 : 0, hz = n => 440 * 2 ** ((n - 69) / 12);
export const music = i => { const s = SONGS[i] ?? null; if (s === song) return; song = s; bar = 0; next = 0; };
export function duck(on = quiet) { quiet = on; if (band) band.gain.setTargetAtTime(level(), ac.currentTime, .25); }
function pluck(f, t, dur, vol, type) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(band); o.start(t); o.stop(t + dur + .02); }
function play() {
  if (!song || !set.sound || !set.music || ac.state !== 'running') { next = 0; return; }
  if (next < ac.currentTime) next = ac.currentTime + .08; // 화면을 껐다 켜면 지금부터 다시
  while (next < ac.currentTime + .5) {
    const beat = 60 / song.bpm, n = song.beats, ch = song.chords[bar % 16], again = bar >= 16;
    pluck(hz(ch[0] - 12), next, beat * 1.5, .3, 'sine'); if (n === 4) pluck(hz(ch[2] - 12), next + beat * 2, beat * 1.3, .22, 'sine');
    for (let i = 0; i < n * 2; i++) if (i % 2 || (i && n === 3 && i % 2 === 0)) ch.forEach((k, j) => pluck(hz(k + (k < 60 ? 12 : 0)), next + i * beat / 2 + j * .012, .22, .07, 'triangle')); // 엇박 우쿨렐레
    const tune = song.tunes[again ? [2, 0, 3, 1][bar % 4] : bar % 4]; if (bar % 16 < 15) [...tune].forEach((x, i) => { if (x === '.') return; const k = ch[x % 3] + 12 * (x / 3 | 0) + (ch[0] < 60 ? 24 : 12), t = next + i * beat / 2; pluck(hz(k), t, 1.1, .13, 'sine'); pluck(hz(k) * 4, t, .25, .025, 'sine'); });
    next += beat * n; bar = (bar + 1) % 32;
  }
}
