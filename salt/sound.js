// 소리. 녹음 없이 잡음과 떨림으로 만든다. t는 소리 낼 시각(초)이라 도구/소리시험.py가 화면 밖에서도 그대로 재 볼 수 있다.
function Sound(ctx) {
  const rate = ctx.sampleRate, noise = ctx.createBuffer(1, rate * 2, rate), nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const master = ctx.createGain(), lim = ctx.createDynamicsCompressor(); master.gain.value = .8; lim.threshold.value = -12; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .15; master.connect(lim).connect(ctx.destination);
  const gain = (v, to = master) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
  const filt = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const loop = to => { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.connect(to); s.start(); return s; };
  const pan = p => { const n = ctx.createStereoPanner(); n.pan.value = Math.max(-.8, Math.min(.8, p)); n.connect(master); return n; };
  // 늘 켜 둔 줄기: 고운 소금 스스스, 바람
  const hiss = gain(0), hf = filt('bandpass', 6200, .7, hiss), l1 = loop(hf);
  const wind = gain(0), wf = filt('bandpass', 420, .8, wind), l2 = loop(wf);
  // 알갱이 줄기: 굵기마다 다른 울림통
  const bus = [null, filt('bandpass', 5200, .8, gain(.5)), filt('bandpass', 3000, 1.1, gain(1)), filt('bandpass', 1700, 1.6, gain(2.1))];
  const music = gain(.5);

  function puff(t, to, vol, dur, rateK = 1) {                                   // 짧은 잡음 한 톨
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = noise; s.playbackRate.value = rateK;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(g).connect(to); s.start(t, Math.random() * 1.8, dur * rateK + .02); s.stop(t + dur + .02);
  }
  function tone(t, f, vol, dur, type = 'sine', to = master, f2 = f) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(to); o.start(t); o.stop(t + dur + .02);
  }
  let creak = 0, pluck = 1.5, rattle = 0;
  return {
    // 매 장면: v 초속(m), load 0~1, cut[1..3] 이번에 긁은 칸 수
    scrape(t, v, load, cut) {
      const k = Math.min(1, v / 6), fine = Math.min(1, (cut[1] + cut[2] * .5) / 6);
      hiss.gain.setTargetAtTime(k * (.10 * fine + .035 * Math.min(1, load * 2)), t, .03); hf.frequency.setTargetAtTime(6600 - 2600 * load, t, .05);
      bus[3].frequency.setTargetAtTime(1900 - 1000 * load, t, .05); bus[2].frequency.setTargetAtTime(3300 - 1300 * load, t, .05);
      for (const s of [2, 3]) { let n = Math.min(3, cut[s] * (s === 3 ? .12 : .16)); for (; n > 0; n--) if (Math.random() < n) puff(t + Math.random() * .016, bus[s], (s === 3 ? .55 : .3) * (.5 + Math.random() * .5), s === 3 ? .02 + Math.random() * .03 : .01 + Math.random() * .012, .7 + Math.random() * .6); }
      if (load > .6 && v > .5 && t > creak) { creak = t + .5 + Math.random() * .5; const f = 190 + Math.random() * 60; tone(t, f, .05, .16, 'sawtooth', bus[2], f * 1.35); }
    },
    end() { master.disconnect(); lim.disconnect(); l1.stop(); l2.stop(); },            // 예약해 둔 비·천둥까지 끊는다
    still(t) { hiss.gain.setTargetAtTime(0, t, .03); },
    down(t) { puff(t, bus[3], .5, .03); tone(t, 330, .22, .09, 'triangle', master, 190); },
    spill(t) { for (let i = 0; i < 26; i++) puff(t + i * .009 * (1 + Math.random()), bus[i % 3 + 1], .5 * (1 - i / 30), .03 + Math.random() * .03, .8 + Math.random() * .5); },
    pour(t, kg) { const n = Math.min(4, kg * 1.4); for (let i = 0; i < n; i++) puff(t + Math.random() * .016, bus[2 + (i & 1)], .32, .02 + Math.random() * .03, .7 + Math.random() * .7); if (t > rattle + 1.2) { tone(t + .05, 523, .09, .5, 'sine'); tone(t + .05, 1411, .045, .3, 'sine'); tone(t + .05, 196, .16, .22, 'triangle', master, 150); } rattle = t; },
    bell(t) { for (const [f, v, d] of [[1318, .16, .9], [2637, .05, .6], [3560, .03, .35]]) tone(t, f, v, d); },
    // 휴대폰 스피커는 아주 낮은 소리를 못 내므로 천둥에 200~500Hz를 섞는다
    thunder(t, p) { const out = pan(p), g = ctx.createGain(), f = filt('lowpass', 480, .4, g), s = ctx.createBufferSource(); s.buffer = noise; s.playbackRate.value = .5; g.connect(out); g.gain.setValueAtTime(.0001, t); for (const [dt, v] of [[.08, .75], [.35, .3], [.6, .55], [1.1, .2], [2.2, .0001]]) g.gain.exponentialRampToValueAtTime(v, t + dt); f.frequency.setTargetAtTime(170, t + .2, .7); s.connect(f); s.start(t); s.stop(t + 2.3); },
    rain(t, p, dur) { const out = pan(p), g = ctx.createGain(), f = filt('highpass', 1800, .5, g), s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; g.connect(out); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.13, t + .8); g.gain.setValueAtTime(.13, t + dur - 1); g.gain.linearRampToValueAtTime(0, t + dur + .4); s.connect(f); s.start(t); s.stop(t + dur + .5); },
    gate(t) { puff(t, bus[3], .7, .06); tone(t, 150, .4, .22, 'triangle', master, 80); for (let i = 0; i < 40; i++) puff(t + .1 + i * .05, bus[1 + i % 2], .3 * (1 - i / 44), .09, .4 + Math.random() * .5); },   // 나무판이 들리고 물이 빠진다
    stamp(t) { tone(t, 210, .5, .18, 'triangle', master, 90); puff(t, bus[2], .5, .05); },
    // 바람과 드문 현 소리. 구름이 멈춰 있으면 현 소리가 빠진다
    ambient(t, danger, windy) {
      wind.gain.setTargetAtTime((windy ? .10 : 0) + .05 + .025 * Math.sin(t * .5) + .015 * Math.sin(t * 1.3), t, .4); music.gain.setTargetAtTime(danger ? 0 : .5, t, .25);
      if (t > pluck) { pluck = t + [.6, 1.2, 1.8, 2.4][Math.floor(Math.random() * 4)]; const f = [196, 220, 261.6, 293.7, 329.6, 392][Math.floor(Math.random() * 6)]; tone(t + .02, f, .16, 1.5, 'triangle', music); tone(t + .02, f * 2.003, .05, .8, 'sine', music); }
    },
  };
}
