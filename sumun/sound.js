// 소리는 모두 코드로 만든다. 주소 끝에 ?mute=1이면 소리 없음
(function () {
  let A, out, noise, water = [], on = localStorage.getItem('sumun.sound') !== '0'; const silent = /[?&]mute=1/.test(location.search);
  function start() {
    if (silent) return; if (A) { if (A.state !== 'running') A.resume(); return; }
    const X = window.AudioContext || window.webkitAudioContext; if (!X) return; A = new X(); out = A.createGain(); out.gain.value = on ? .7 : 0; const c = A.createDynamicsCompressor(); out.connect(c); c.connect(A.destination);
    noise = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    for (let i = 0; i < 4; i++) { const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = noise; s.loop = true; s.playbackRate.value = .8 + i * .07; f.type = 'bandpass'; f.Q.value = .7; g.gain.value = 0; s.connect(f); f.connect(g); if (A.createStereoPanner && i < 3) { const p = A.createStereoPanner(); g.connect(p); p.connect(out); water.push({ f, g, p }); } else { g.connect(out); water.push({ f, g }); } s.start(0, i * .4); }
    water[3].f.frequency.value = 340; water[3].g.gain.value = .025;   // 먼 물결
  }
  const env = (g, t, a, v, d) => { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  function tone(f, d, v, type = 'sine', at = 0, f2) { if (!A) return; const t = A.currentTime + at, o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); env(g, t, .006, v, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .05); }
  function hit(f, d, v, at = 0, q = 1) { if (!A) return; const t = A.currentTime + at, s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; env(g, t, .003, v, d); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + d + .05); }
  function horn(f, d, at = 0) { if (!A) return; const t = A.currentTime + at, l = A.createBiquadFilter(), g = A.createGain(); l.type = 'lowpass'; l.frequency.value = f * 4; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.11, t + .07); g.gain.setValueAtTime(.11, t + d); g.gain.linearRampToValueAtTime(.0001, t + d + .18); for (const k of [1, 1.5, 2.01]) { const o = A.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * k * .94, t); o.frequency.linearRampToValueAtTime(f * k, t + .08); o.connect(l); o.start(t); o.stop(t + d + .25); } l.connect(g); g.connect(out); }
  const HORN = { ferry: [294, .4], raft: [392, .18], sail: [523, .16], coal: [165, .6], glass: [349, .3], mail: [440, .14], fest: [494, .22] };
  // 배경: 가끔 갈매기와 나지막한 아코디언
  let air = 6; const TUNE = [[262, 330, 392], [220, 262, 330], [175, 220, 262], [196, 247, 294]]; let bar = 0;
  function reed(f, d, at) { const t = A.currentTime + at, g = A.createGain(), l = A.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 900; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.022, t + .5); g.gain.linearRampToValueAtTime(.0001, t + d); for (const k of [1, 1.006]) { const o = A.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f * k; o.connect(l); o.start(t); o.stop(t + d + .05); } l.connect(g); g.connect(out); }
  window.SOUND = {
    ambient(dt) { if (!A || (air -= dt) > 0) return; air = 7 + Math.random() * 6; if (Math.random() < .3) for (let i = 0; i < 3; i++) tone(1500, .22, .02, 'triangle', i * .3, 950); else { const c = TUNE[bar++ % 4]; c.forEach((f, i) => reed(f, 3.2, i * .35)); } },
    start, get on() { return on; }, set on(v) { on = v; localStorage.setItem('sumun.sound', v ? 1 : 0); if (A) out.gain.setTargetAtTime(v ? .7 : 0, A.currentTime, .03); },
    // 물살: i번 물칸, 세기 0~1, 얼마나 찼는지 0~1, 좌우 -1~1
    flow(i, p, fill, pan) { if (!A) return; const w = water[i], t = A.currentTime; w.g.gain.setTargetAtTime(p * .32, t, .06); w.f.frequency.setTargetAtTime(380 + fill * 900, t, .08); if (w.p) w.p.pan.value = pan * .6; },
    notch() { hit(2600, .025, .22, 0, 3); tone(190, .03, .08, 'square'); }, clank() { hit(1500, .09, .4, 0, 4); tone(880, .16, .1, 'triangle'); tone(1320, .1, .05, 'triangle', .03); },
    thud() { tone(95, .32, .3, 'sine', 0, 52); hit(260, .16, .16); }, wheel() { for (let i = 0; i < 5; i++) hit(1900 - i * 150, .03, .15, i * .055, 4); }, tap() { hit(900, .04, .18, 0, 2); }, no() { tone(150, .13, .16, 'square'); tone(118, .16, .14, 'square', .1); },
    horn(k, up = 0) { const [f, d] = HORN[k]; horn(f * Math.pow(2, Math.min(up, 8) / 12), d); if (k === 'mail') horn(f * 1.335, .3, .18); },
    glass() { for (let i = 0; i < 9; i++) tone(2100 + Math.random() * 3200, .1 + Math.random() * .22, .07, 'triangle', Math.random() * .22); hit(5200, .2, .25); }, bell() { for (const [m, v] of [[1, .2], [2.01, .1], [2.76, .08], [5.4, .03]]) tone(523 * m, 1.1 / m + .25, v); },
    stamp(at = 0) { if (!A) return; tone(120, .2, .5, 'sine', at, 55); hit(500, .08, .5, at); }, win() { [392, 494, 587, 784].forEach((f, i) => tone(f, .5, .12, 'triangle', i * .13)); },
  };
})();
