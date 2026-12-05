'use strict';
// 소리: 코드로 합성하는 옛 게임기 소리(파일 없음). 배경음 8곡 + 짧은 곡 3 + 효과음 22
const Audio2 = (() => {
  const muteAll = new URLSearchParams(location.search).get('mute') === '1';
  let ac = null, master, musicBus, sfxBus, noiseBuf;
  let musicOn = true, sfxOn = true, hidden = false;
  try { const s = JSON.parse(localStorage.getItem('tk_sound') || '{}'); if (s.m === false) musicOn = false; if (s.s === false) sfxOn = false; } catch (e) { /* 저장 막힘 */ }

  function wake() {
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      ac = new C();
      master = ac.createGain(); master.gain.value = muteAll ? 0 : 0.8; master.connect(ac.destination);
      musicBus = ac.createGain(); musicBus.gain.value = musicOn ? 0.32 : 0; musicBus.connect(master);
      sfxBus = ac.createGain(); sfxBus.gain.value = sfxOn ? 0.55 : 0; sfxBus.connect(master);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended' && !hidden) ac.resume();
    if (want && !cur) startMusic(want);
  }
  for (const ev of ['pointerdown', 'pointerup', 'click', 'keydown', 'touchend']) addEventListener(ev, wake, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => {
    hidden = document.hidden; if (!ac) return;
    if (hidden) ac.suspend(); else ac.resume();
  });

  // ---------- 악기 ----------
  function tone(bus, type, freq, t, dur, vol, slide, duty) {
    const o = ac.createOscillator(), g = ac.createGain();
    if (type === 'pulse' && duty) {
      // 펄스파(듀티): 사인 배음으로 근사
      const n = 24, re = new Float32Array(n), im = new Float32Array(n);
      for (let k = 1; k < n; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
      o.setPeriodicWave(ac.createPeriodicWave(re, im));
    } else o.type = type === 'pulse' ? 'square' : type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.005);
    g.gain.setValueAtTime(vol, t + Math.max(0.006, dur * 0.6)); g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(bus, t, dur, vol, hp, lp) {
    const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    s.buffer = noiseBuf; f.type = hp ? 'highpass' : 'lowpass'; f.frequency.value = hp || lp || 2000;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  // ---------- 곡 만들기(코드 진행 + 정해진 씨앗으로 만든 가락) ----------
  function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], mixo: [0, 2, 4, 5, 7, 9, 10] };
  // 곡: 근음(MIDI), 음계, 빠르기, 코드 진행(음계 도수), 씨앗, 리듬 모양, 북 모양
  const SONGS = {
    title: { root: 60, scale: 'major', bpm: 112, prog: [0, 5, 3, 4, 0, 5, 1, 4], seed: 11, lead: 'x.x.xx.x', drum: 'march', duty: 0.25 },
    shop: { root: 65, scale: 'major', bpm: 96, prog: [0, 3, 4, 0, 5, 1, 4, 0], seed: 23, lead: 'x..xx.x.', drum: 'soft', duty: 0.5 },
    w1: { root: 62, scale: 'major', bpm: 138, prog: [0, 4, 5, 3, 0, 4, 3, 4], seed: 31, lead: 'x.xxx.x.', drum: 'run', duty: 0.25 },
    w2: { root: 64, scale: 'mixo', bpm: 132, prog: [0, 6, 3, 0, 0, 6, 4, 4], seed: 47, lead: 'xx.x.xx.', drum: 'run', duty: 0.125 },
    w3: { root: 57, scale: 'dorian', bpm: 126, prog: [0, 3, 0, 4, 5, 3, 6, 4], seed: 53, lead: 'x.x.x.xx', drum: 'run', duty: 0.25 },
    w4: { root: 67, scale: 'major', bpm: 120, prog: [0, 2, 3, 4, 0, 2, 1, 4], seed: 61, lead: 'x..x.xx.', drum: 'swing', duty: 0.5 },
    w5: { root: 55, scale: 'minor', bpm: 124, prog: [0, 5, 6, 4, 0, 5, 3, 4], seed: 79, lead: 'x.xx.x.x', drum: 'run', duty: 0.25 },
    boss: { root: 52, scale: 'minor', bpm: 152, prog: [0, 0, 5, 4, 0, 0, 6, 4], seed: 97, lead: 'xxx.xxx.', drum: 'boss', duty: 0.125 },
  };
  const DRUMS = {
    march: ['K..sK.s.', 'h.h.h.h.'], soft: ['K...s...', '..h...h.'], run: ['K.sKK.s.', 'hhhhhhhh'],
    swing: ['K..sK.s.', 'h.hh.hh.'], boss: ['KKsKKKsK', 'hhhhhhhh'],
  };
  function build(name) {
    const S = SONGS[name], sc = SCALES[S.scale], R = rng(S.seed);
    const deg = (d, oct) => S.root + sc[((d % 7) + 7) % 7] + 12 * (Math.floor(d / 7) + (oct || 0));
    // 가락: 2마디짜리 동기 둘(A, B)을 AABA로
    const motif = () => { const m = []; let d = Math.floor(R() * 5); for (let i = 0; i < 16; i++) { if (S.lead[i % 8] === 'x') { d += [-2, -1, -1, 1, 1, 2, 0, 3][Math.floor(R() * 8)]; d = clamp(d, -2, 9); m.push(d); } else m.push(null); } return m; };
    const A = motif(), B = motif(), form = [A, A, B, A];
    const notes = []; // [16분음표 위치, 소리 종류, MIDI, 길이(16분)]
    const bars = S.prog.length * 2;
    for (let bar = 0; bar < bars; bar++) {
      const ch = S.prog[bar % S.prog.length];
      const m = form[Math.floor(bar / 2) % 4], off = (bar % 2) * 8;
      for (let i = 0; i < 16; i++) {
        const p = bar * 16 + i;
        // 베이스: 박마다 근음, 마지막 박은 5도
        if (i % 4 === 0) notes.push([p, 'bass', deg(ch, -2) + (i === 12 ? 7 : 0), 3]);
        // 아르페지오(작게)
        if (i % 2 === 0) notes.push([p, 'arp', deg(ch + [0, 2, 4, 2][(i / 2) % 4], 0), 1]);
        // 가락: 코드 음으로 살짝 끌어당김
        const v = m[off + Math.floor(i / 2)];
        if (i % 2 === 0 && v !== null && v !== undefined) {
          let d = v; if (i % 8 === 0) d = ch + [0, 2, 4][Math.abs(v) % 3];
          notes.push([p, 'lead', deg(d, 1), 2]);
        }
        const dr = DRUMS[S.drum]; const j = i % 8;
        if (dr[0][j] === 'K') notes.push([p, 'kick']); if (dr[0][j] === 's') notes.push([p, 'snare']);
        if (dr[1][j] === 'h') notes.push([p, 'hat']);
      }
    }
    return { notes, steps: bars * 16, step: 60 / S.bpm / 4, duty: S.duty };
  }
  const BUILT = {};
  function song(name) { return BUILT[name] || (BUILT[name] = build(name)); }
  function playNote(n, t, st, duty) {
    const [, kind, midi, len] = n;
    if (kind === 'bass') tone(musicBus, 'triangle', hz(midi), t, st * len, 0.5);
    else if (kind === 'arp') tone(musicBus, 'pulse', hz(midi), t, st * 0.9, 0.06, 0, 0.5);
    else if (kind === 'lead') tone(musicBus, 'pulse', hz(midi), t, st * len * 0.95, 0.16, 0, duty);
    else if (kind === 'kick') tone(musicBus, 'sine', 150, t, 0.12, 0.6, 40);
    else if (kind === 'snare') noise(musicBus, t, 0.12, 0.3, 1200);
    else if (kind === 'hat') noise(musicBus, t, 0.03, 0.12, 6000);
  }

  let cur = null, want = null, timer = 0;
  function startMusic(name) {
    stopMusic(); if (!ac) return;
    const S = song(name); const t0 = ac.currentTime + 0.05;
    cur = { name, S, t0, next: 0 };
    const byStep = new Map(); for (const n of S.notes) { if (!byStep.has(n[0])) byStep.set(n[0], []); byStep.get(n[0]).push(n); }
    cur.byStep = byStep;
    timer = setInterval(() => {
      if (!cur || hidden) return;
      const until = ac.currentTime + 0.15;
      while (true) {
        const t = cur.t0 + cur.next * S.step; if (t > until) break;
        if (t >= ac.currentTime - 0.02) for (const n of cur.byStep.get(cur.next % S.steps) || []) playNote(n, t, S.step, S.duty);
        cur.next++;
      }
    }, 30);
  }
  function stopMusic() { clearInterval(timer); cur = null; }
  function music(name) { if (want === name && cur) return; want = name; if (ac) startMusic(name); }

  // 짧은 곡(판 깸·쓰러짐·레벨업): 배경음을 잠시 멈추고 연주
  const JINGLES = {
    clear: [[72, 2], [76, 2], [79, 2], [84, 6], [83, 2], [84, 8]],
    dead: [[67, 3], [66, 3], [65, 3], [64, 9]],
    levelup: [[72, 1], [76, 1], [79, 1], [84, 1], [79, 1], [84, 4]],
  };
  function jingle(name, after) {
    if (!ac) return; const back = want; stopMusic();
    let t = ac.currentTime + 0.05; const st = 0.09;
    for (const [m, l] of JINGLES[name]) { tone(musicBus, 'pulse', hz(m), t, st * l, 0.2, 0, 0.25); tone(musicBus, 'triangle', hz(m - 24), t, st * l, 0.4); t += st * l; }
    setTimeout(() => { if (after !== false && back) { want = null; music(back); } }, (t - ac.currentTime) * 1000 + 150);
  }

  // ---------- 효과음 22 ----------
  const SFX = {
    step: t => noise(sfxBus, t, 0.03, 0.12, 0, 900),
    jump: t => tone(sfxBus, 'pulse', 300, t, 0.14, 0.25, 700, 0.25),
    air: t => tone(sfxBus, 'pulse', 500, t, 0.14, 0.25, 1100, 0.125),
    land: t => noise(sfxBus, t, 0.06, 0.25, 0, 500),
    slash: t => { noise(sfxBus, t, 0.08, 0.3, 2500); tone(sfxBus, 'sawtooth', 900, t, 0.06, 0.08, 300); },
    hit: t => { tone(sfxBus, 'square', 220, t, 0.07, 0.3, 110); noise(sfxBus, t, 0.05, 0.3, 1500); },
    break: t => { noise(sfxBus, t, 0.25, 0.4, 0, 1800); tone(sfxBus, 'square', 330, t, 0.18, 0.2, 60); },
    airget: t => { tone(sfxBus, 'pulse', 880, t, 0.06, 0.2, 0, 0.25); tone(sfxBus, 'pulse', 1320, t + 0.06, 0.08, 0.2, 0, 0.25); },
    stab: t => tone(sfxBus, 'square', 600, t, 0.15, 0.25, 150),
    glide: t => tone(sfxBus, 'triangle', 600, t, 0.25, 0.2, 400),
    wind: t => { for (let i = 0; i < 4; i++) tone(sfxBus, 'pulse', 300 + i * 80, t + i * 0.08, 0.05, 0.15, 0, 0.5); },
    dash: t => { noise(sfxBus, t, 0.3, 0.35, 800); tone(sfxBus, 'sawtooth', 200, t, 0.3, 0.15, 900); },
    fall: t => tone(sfxBus, 'pulse', 700, t, 0.5, 0.25, 90, 0.5),
    hurt: t => { tone(sfxBus, 'square', 400, t, 0.2, 0.3, 120); noise(sfxBus, t, 0.15, 0.2, 0, 1200); },
    heal: t => { tone(sfxBus, 'pulse', 660, t, 0.08, 0.2, 0, 0.5); tone(sfxBus, 'pulse', 990, t + 0.08, 0.12, 0.2, 0, 0.5); },
    screw: t => { tone(sfxBus, 'pulse', 1320, t, 0.04, 0.15, 0, 0.25); tone(sfxBus, 'pulse', 1760, t + 0.04, 0.06, 0.15, 0, 0.25); },
    sticker: t => { [1047, 1319, 1568, 2093].forEach((f, i) => tone(sfxBus, 'pulse', f, t + i * 0.06, 0.08, 0.18, 0, 0.25)); },
    buy: t => { [784, 988, 1175].forEach((f, i) => tone(sfxBus, 'pulse', f, t + i * 0.07, 0.1, 0.2, 0, 0.5)); noise(sfxBus, t, 0.2, 0.1, 5000); },
    friend: t => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(sfxBus, 'triangle', f, t + i * 0.09, 0.2, 0.3)); },
    button: t => tone(sfxBus, 'pulse', 880, t, 0.04, 0.15, 0, 0.5),
    warn: t => { tone(sfxBus, 'square', 980, t, 0.1, 0.18); tone(sfxBus, 'square', 980, t + 0.18, 0.1, 0.18); },
    roll: t => { for (let i = 0; i < 6; i++) noise(sfxBus, t + i * 0.07, 0.06, 0.25, 0, 300); },
    clink: t => { tone(sfxBus, 'square', 1800, t, 0.05, 0.15); tone(sfxBus, 'square', 2400, t + 0.03, 0.05, 0.1); },
  };
  const lastAt = {};
  function sfx(name) {
    if (!ac || !sfxOn || hidden || !SFX[name]) return;
    const now = ac.currentTime; if (lastAt[name] && now - lastAt[name] < 0.03) return; lastAt[name] = now;
    SFX[name](now + 0.005);
  }
  function save() { try { localStorage.setItem('tk_sound', JSON.stringify({ m: musicOn, s: sfxOn })); } catch (e) { /* 저장 막힘 */ } }
  return {
    wake, music, jingle, sfx, stop: () => { want = null; stopMusic(); },
    get musicOn() { return musicOn; }, get sfxOn() { return sfxOn; },
    setMusic(on) { musicOn = on; if (musicBus) musicBus.gain.value = on ? 0.32 : 0; save(); },
    setSfx(on) { sfxOn = on; if (sfxBus) sfxBus.gain.value = on ? 0.55 : 0; save(); },
    get master() { return master; },
  };
})();
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
