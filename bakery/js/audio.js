// 효과음: 파일 없이 Web Audio로 그 자리에서 만든다.
(function (root) {
  var ctx = null, muted = false, master = null;
  function ac() {
    if (!ctx) {
      var A = window.AudioContext || window.webkitAudioContext;
      if (!A) return null;
      ctx = new A(); master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(f, t0, dur, type, vol, f2) {
    var c = ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.3, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise(t0, dur, vol, hp) {
    var c = ctx, n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = c.createBufferSource(), g = c.createGain(), fl = c.createBiquadFilter();
    fl.type = 'bandpass'; fl.frequency.value = hp || 1500; fl.Q.value = 0.8;
    s.buffer = buf; g.gain.value = vol || 0.3; s.connect(fl); fl.connect(g); g.connect(master); s.start(t0);
  }
  var SFX = {
    click: function (t) { tone(880, t, 0.06, 'triangle', 0.15); },
    slate: function (t) { noise(t, 0.05, 0.6, 2500); tone(1200, t, 0.04, 'square', 0.08); },
    beep: function (t) { tone(660, t, 0.12, 'sine', 0.25); },
    go: function (t) { tone(990, t, 0.25, 'sine', 0.3); },
    push: function (t) { noise(t, 0.18, 0.12, 700); },
    drop: function (t) { tone(900, t, 0.3, 'sine', 0.18, 300); },
    land: function (t) { tone(220, t, 0.12, 'sine', 0.35, 120); noise(t, 0.08, 0.15, 400); tone(1320, t + 0.06, 0.15, 'triangle', 0.12); },
    splat: function (t) { noise(t, 0.25, 0.4, 500); tone(160, t, 0.2, 'sine', 0.25, 70); },
    fall: function (t) { tone(600, t, 0.4, 'triangle', 0.2, 150); noise(t + 0.4, 0.35, 0.5, 3000); noise(t + 0.45, 0.25, 0.3, 5000); },
    win: function (t) { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, t + i * 0.11, 0.35, 'triangle', 0.25); }); },
    fail: function (t) { [392, 330, 262].forEach(function (f, i) { tone(f, t + i * 0.16, 0.3, 'triangle', 0.2); }); },
    clap: function (t) { for (var i = 0; i < 26; i++) noise(t + i * 0.05 + Math.random() * 0.04, 0.05, 0.25, 1800 + Math.random() * 1500); },
    cheer: function (t) { for (var i = 0; i < 12; i++) noise(t + i * 0.04 + Math.random() * 0.03, 0.05, 0.16, 1600 + Math.random() * 1500); tone(330, t, 0.45, 'sine', 0.1, 440); },
    star: function (t) { tone(1319, t, 0.4, 'sine', 0.22); tone(1760, t + 0.08, 0.5, 'sine', 0.18); }
  };
  root.Sfx = {
    play: function (name) {
      if (muted || !SFX[name]) return;
      var c = ac(); if (!c) return;
      SFX[name](c.currentTime + 0.01);
    },
    unlock: function () { if (!muted) ac(); },
    setMuted: function (m) { muted = m; }
  };
})(this);
