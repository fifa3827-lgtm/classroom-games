// 빵집 극장 화면·조작. 계산은 sim.js(고정 1/60초), 여기는 그리기와 단추.
(function () {
  'use strict';
  var C = Sim.C, TAKE = C.TAKE, DT = 1000 / C.HZ;
  var ICON = { bread: 'bread_idle', cro: 'cro_idle', bagel: 'bagel_idle' };
  var SAVE_KEY = 'bakeryTheater.v1';
  var VIDEO = { first: 'video/first.mp4', finale: 'video/finale.mp4' };

  // ---------- 저장 ----------
  var save = { stars: {}, mute: false, last: 0, seen: {} };
  try { var sv = JSON.parse(localStorage.getItem(SAVE_KEY)); if (sv && sv.stars) save = Object.assign(save, sv); } catch (e) {}
  function store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }
  function unlocked(i) { return i === 0 || !!(save.stars[i - 1] && save.stars[i - 1].c); }

  // ---------- 그림 ----------
  var IMG = {}, NAMES = ['bg_stage', 'shelf', 'tray', 'jam', 'jam_splat', 'strawberry',
    'bread_idle', 'bread_walk', 'bread_push', 'bread_bow', 'bread_oops',
    'cro_idle', 'cro_walk', 'cro_drop', 'cro_happy', 'cro_lick',
    'bagel_idle', 'bagel_roll', 'bagel_push', 'bagel_happy', 'bagel_oops'];
  NAMES.forEach(function (n) { var im = new Image(); im.src = 'img/' + n + '.webp'; IMG[n] = im; });
  function ok(im) { return im && im.complete && im.naturalWidth > 0; }

  // ---------- 요소 ----------
  var $ = function (id) { return document.getElementById(id); };
  var cv = $('cv'), cx = cv.getContext('2d');
  var el = { stageName: $('stageName'), stars: $('stars'), big: $('big'), cast: $('cast'), fill: $('fill'), sec: $('sec'),
    msg: $('msg'), acts: $('acts'), kL: $('kL'), kD: $('kD'), kR: $('kR'), wrap: $('stageWrap') };

  // ---------- 게임 상태 ----------
  var G = { si: 0, st: null, recs: {}, cur: 0, phase: 'ready', s: null, res: null, t0: 0, hold: 0, glow: false };
  var held = { L: false, R: false }, pendD = false;

  function who() { return G.st.order[G.cur]; }
  function allow(k) { return G.st.ctrl[who()].indexOf(k) >= 0; }

  function loadStage(i) {
    if (!unlocked(i)) return;
    G.si = i; G.st = STAGES[i]; save.last = i; store(); hideLayer('result');
    resetAll();
  }
  function resetAll() { G.recs = {}; G.cur = 0; toReady(); }
  function toReady() {
    G.phase = 'ready'; G.s = Sim.init(G.st); G.res = null; G.hold = 0;
    held.L = held.R = false; pendD = false;
    ui();
  }
  function startCount() {
    G.phase = 'count'; G.s = Sim.init(G.st); G.t0 = performance.now(); G.lastN = 4; ui();
  }
  function startRec() {
    G.phase = 'rec'; G.s = Sim.init(G.st); G.recs[who()] = new Uint8Array(TAKE); G.acc = 0;
    Sfx.play('slate'); ui();
  }
  function retakeLast() {
    // 마지막으로 찍은 배우만 다시
    var last = G.cur >= G.st.order.length ? G.st.order.length - 1 : G.cur - 1;
    if (G.phase === 'result' || G.phase === 'end') last = G.st.order.length - 1;
    if (last < 0) return resetAll();
    delete G.recs[G.st.order[last]];
    G.cur = last; hideLayer('result'); toReady();
  }
  function endTake() {
    if (G.cur === G.st.order.length - 1) {
      G.res = Sim.judge(G.s, G.st);
      G.phase = 'end'; G.t0 = performance.now();
      Sfx.play(G.res.ok ? 'win' : 'fail');
      ui();
    } else {
      G.cur++; toReady();
    }
  }
  function startShow() {
    G.phase = 'show'; G.s = Sim.init(G.st); G.acc = 0; G.hold = 0; ui();
  }
  function finishShow() {
    G.phase = 'scene';
    var i = G.si, firstClear = !(save.stars[i] && save.stars[i].c);
    var prev = save.stars[i] || { c: 0, x: 0 };
    save.stars[i] = { c: 1, x: prev.x || (G.res.star2 ? 1 : 0) };
    store();
    var sc = null;
    if (i === 0 && !save.seen.first) { sc = 'first'; save.seen.first = 1; }
    if (i === STAGES.length - 1 && firstClear) { sc = 'finale'; }
    store();
    if (sc) showScene(sc, showResult); else showResult();
  }

  // ---------- 한 틱 ----------
  function liveBits() {
    var b = 0;
    if (held.L && allow('L')) b |= Sim.IN_L;
    if (held.R && allow('R')) b |= Sim.IN_R;
    if (pendD && allow('D')) b |= Sim.IN_D;
    pendD = false;
    return b;
  }
  function tick() {
    var s = G.s, t = s.t;
    if (G.phase === 'rec') {
      G.recs[who()][t] = liveBits();
      Sim.step(s, G.st, Sim.inputsAt(G.recs, t, null));
      sounds(s.ev);
      if (s.t >= TAKE) endTake();
    } else if (G.phase === 'ready' && G.cur > 0 || G.phase === 'show') {
      // 찍어 둔 배우들 미리 보기(되풀이) / 공연
      if (s.t < TAKE) { Sim.step(s, G.st, Sim.inputsAt(G.recs, t, null)); if (G.phase === 'show') sounds(s.ev); }
      else {
        G.hold++;
        if (G.phase === 'show') { if (G.hold === 1) Sfx.play('clap'); if (G.hold > 110) finishShow(); }
        else if (G.hold > 40) { G.s = Sim.init(G.st); G.hold = 0; }
      }
    }
  }
  function sounds(ev) { for (var i = 0; i < ev.length; i++) Sfx.play(ev[i]); }

  // ---------- 그리기 ----------
  var scale = 1, dpr = 1, VX = 60, VW = 780; // 무대 양옆 남는 배경은 잘라 보여 줌
  function fit() {
    var r = el.wrap.getBoundingClientRect();
    var w = r.width, h = r.height;
    if (w / h > VW / C.H) w = h * VW / C.H; else h = w * C.H / VW;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.style.width = Math.floor(w) + 'px'; cv.style.height = Math.floor(h) + 'px';
    cv.width = Math.floor(w * dpr); cv.height = Math.floor(h * dpr);
    scale = cv.width / VW;
  }

  function drawImg(name, x, yBottom, h, flip, rot) {
    var im = IMG[name];
    if (!ok(im)) {
      var ph = { bread: '#f3d9a4', cro: '#e0a048', bagel: '#c98a3c', tray: '#c9ccd2', jam: '#c0222e', strawberry: '#e23a46' };
      cx.fillStyle = ph[name.split('_')[0]] || '#aaa';
      var w0 = h * 0.8; cx.fillRect(x - w0 / 2, yBottom - h, w0, h);
      return;
    }
    var w = h * im.naturalWidth / im.naturalHeight;
    cx.save(); cx.translate(x, yBottom - h / 2);
    if (rot) cx.rotate(rot);
    if (flip) cx.scale(-1, 1);
    cx.drawImage(im, -w / 2, -h / 2, w, h);
    cx.restore();
  }
  function imgW(name, h) { var im = IMG[name]; return ok(im) ? h * im.naturalWidth / im.naturalHeight : h; }

  function drawBg() {
    var im = IMG.bg_stage;
    if (ok(im)) {
      var r = Math.max(C.W / im.naturalWidth, C.H / im.naturalHeight), w = im.naturalWidth * r, h = im.naturalHeight * r;
      cx.drawImage(im, (C.W - w) / 2, C.H - h, w, h);
    } else { cx.fillStyle = '#5a3d2b'; cx.fillRect(0, 0, C.W, C.H); cx.fillStyle = '#c99a63'; cx.fillRect(0, C.FLOOR, C.W, C.H - C.FLOOR); }
    // 무대 바닥 위를 살짝 어둡게 해서 배우가 잘 보이게
    cx.fillStyle = 'rgba(20,16,40,0.18)'; cx.fillRect(0, 0, C.W, C.H);
  }

  function ellipse(x, y, rx, ry, col) { cx.fillStyle = col; cx.beginPath(); cx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); cx.fill(); }

  function drawGoal(s) {
    var a = G.st.goal[0], b = G.st.goal[1], mid = (a + b) / 2, half = (b - a) / 2 + C.TRAY_HW * 0.6;
    var inside = !s.tray.fallen && s.tray.x >= a && s.tray.x <= b;
    var gr = cx.createLinearGradient(0, 0, 0, C.FLOOR + 10);
    gr.addColorStop(0, 'rgba(255,236,170,0)'); gr.addColorStop(1, inside ? 'rgba(255,230,140,0.42)' : 'rgba(255,236,170,0.22)');
    cx.fillStyle = gr; cx.beginPath();
    cx.moveTo(mid - half * 0.35, 40); cx.lineTo(mid + half * 0.35, 40); cx.lineTo(mid + half, C.FLOOR + 8); cx.lineTo(mid - half, C.FLOOR + 8); cx.fill();
    ellipse(mid, C.FLOOR + 6, half, 16, inside ? 'rgba(255,225,120,0.75)' : 'rgba(255,236,170,0.45)');
    cx.strokeStyle = inside ? '#fff2b0' : 'rgba(255,240,190,0.8)'; cx.lineWidth = 3; cx.setLineDash([10, 8]);
    cx.beginPath(); cx.ellipse(mid, C.FLOOR + 6, half, 16, 0, 0, Math.PI * 2); cx.stroke(); cx.setLineDash([]);
  }

  function badge(x, y, text, col) {
    cx.font = 'bold 22px sans-serif'; var w = cx.measureText(text).width + 18;
    cx.fillStyle = col; roundRect(x - w / 2, y - 16, w, 30, 15); cx.fill();
    cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(text, x, y);
  }
  function roundRect(x, y, w, h, r) { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); }

  function pose(actor, s) {
    var end = G.phase === 'end' || G.phase === 'result' || (G.phase === 'show' && s.t >= TAKE);
    if (end && G.res) {
      if (actor === 'bread') return G.res.ok ? 'bread_bow' : 'bread_oops';
      if (actor === 'cro') return G.res.ok ? 'cro_happy' : 'cro_lick';
      return G.res.ok ? 'bagel_happy' : 'bagel_oops';
    }
    if (actor === 'bread') return s.bread.push ? 'bread_push' : s.bread.d ? 'bread_walk' : 'bread_idle';
    if (actor === 'cro') return s.cro.cool > 10 ? 'cro_drop' : s.cro.d ? 'cro_walk' : 'cro_idle';
    return s.bagel.push ? 'bagel_push' : Math.abs(s.bagel.v) > 0.4 ? 'bagel_roll' : 'bagel_idle';
  }

  function render(now) {
    var s = G.s, st = G.st;
    cx.setTransform(scale, 0, 0, scale, -VX * scale, 0);
    drawBg();
    drawGoal(s);
    var rec = G.phase === 'rec' || G.phase === 'count' || G.phase === 'ready';
    var cur = (G.phase === 'rec' || G.phase === 'count' || G.phase === 'ready') ? who() : null;
    var blink = Math.floor(now / 400) % 2 === 0;

    // 선반 + 크루아상
    if (s.cro) {
      var c0 = st.cro.min !== undefined ? st.cro.min : s.cro.x, c1 = st.cro.max !== undefined ? st.cro.max : s.cro.x;
      var sw = c1 - c0 + 150, sx = (c0 + c1) / 2;
      if (ok(IMG.shelf)) { var sh = sw * IMG.shelf.naturalHeight / IMG.shelf.naturalWidth; cx.drawImage(IMG.shelf, sx - sw / 2, C.SHELF - 8, sw, Math.min(sh, 60)); }
      else { cx.fillStyle = '#8a5a35'; cx.fillRect(sx - sw / 2, C.SHELF, sw, 16); }
      if (cur === 'cro') {
        ellipse(s.cro.x, C.SHELF + 2, 60, 12, 'rgba(255,240,170,0.7)');
        if (G.phase === 'rec' && s.cro.drops.length) {
          cx.strokeStyle = 'rgba(255,255,255,0.55)'; cx.lineWidth = 3; cx.setLineDash([6, 10]);
          cx.beginPath(); cx.moveTo(s.cro.x, C.SPOON_Y + 20); cx.lineTo(s.cro.x, C.TRAY_TOP); cx.stroke(); cx.setLineDash([]);
        }
      }
      var cp = pose('cro', s);
      drawImg(cp, s.cro.x, C.SHELF + 6, 118, cp === 'cro_walk' && s.cro.d < 0);
      // 남은 토핑
      for (var i = 0; i < s.cro.drops.length; i++) drawImg(s.cro.drops[i] === 'jam' ? 'jam' : 'strawberry', s.cro.x - 50 + i * 30 - (s.cro.drops.length - 1) * 0, C.SHELF - 120, 26);
      if (playing('cro')) badge(s.cro.x + 50, C.SHELF - 128, '▶', 'rgba(40,120,90,0.85)');
    }

    // 바닥에 떨어진 잼
    s.splats.forEach(function (p) {
      if (p.kind === 'jam') drawImg('jam_splat', p.x, C.FLOOR + 10, 22);
      else { cx.save(); cx.translate(p.x, C.FLOOR); cx.scale(1, 0.55); drawImg('strawberry', 0, 6, 34); cx.restore(); }
    });

    // 지금 배우 발밑 조명
    if (cur === 'bread') ellipse(s.bread.x, C.FLOOR + 4, 62, 13, 'rgba(255,240,170,0.75)');
    if (cur === 'bagel' && s.bagel) ellipse(s.bagel.x, C.FLOOR + 4, 66, 13, 'rgba(255,240,170,0.75)');

    // 쟁반
    var tr = s.tray, trayW = 168, trayH = ok(IMG.tray) ? Math.min(60, trayW * IMG.tray.naturalHeight / IMG.tray.naturalWidth) : 26;
    var tx = tr.x, ty = C.FLOOR, trot = 0;
    if (tr.fallen) { var k = s.t - tr.fallT; tx = tr.fallX + k * 3; ty = C.FLOOR + k * k * 0.35; trot = k * 0.08; }
    if (ty < C.H + 80) {
      if (G.glow && !tr.fallen) {
        cx.save(); cx.shadowColor = '#ffe36e'; cx.shadowBlur = 28; cx.strokeStyle = '#ffe36e'; cx.lineWidth = 6;
        roundRect(tx - trayW / 2 - 4, ty - trayH - 4, trayW + 8, trayH + 8, 12); cx.stroke(); cx.restore();
      }
      cx.save(); cx.translate(tx, ty - trayH / 2); cx.rotate(trot);
      if (ok(IMG.tray)) cx.drawImage(IMG.tray, -trayW / 2, -trayH / 2, trayW, trayH);
      else { cx.fillStyle = '#c9ccd2'; cx.fillRect(-trayW / 2, -trayH / 2, trayW, trayH); }
      tr.items.forEach(function (it, n) {
        drawImg(it.kind === 'jam' ? 'jam' : 'strawberry', it.off, -trayH * 0.05 - n * 4, it.kind === 'jam' ? 40 : 42);
      });
      cx.restore();
    }

    // 식빵
    var bp = pose('bread', s), bob = s.bread.d && !s.bread.push ? Math.abs(Math.sin(s.bread.x / 12)) * 5 : 0;
    drawImg(bp, s.bread.x + (bp === 'bread_push' ? 8 : 0), C.FLOOR + 4 - bob, 150, bp === 'bread_walk' && s.bread.d < 0);
    if (playing('bread')) badge(s.bread.x, C.FLOOR - 170, '▶', 'rgba(40,120,90,0.85)');

    // 베이글
    if (s.bagel) {
      var gp = pose('bagel', s);
      drawImg(gp, s.bagel.x, C.FLOOR + 4, gp === 'bagel_roll' ? 104 : 124, false, gp === 'bagel_roll' ? s.bagel.rot : 0);
      if (playing('bagel')) badge(s.bagel.x, C.FLOOR - 145, '▶', 'rgba(40,120,90,0.85)');
    }

    // 떨어지는 토핑
    s.falling.forEach(function (f) { drawImg(f.kind === 'jam' ? 'jam' : 'strawberry', f.x, f.y + 10, 38); });

    // 첫 배우 안내 화살표
    if (G.phase === 'ready' && G.cur === 0 && blink) {
      var a = who(), ax = a === 'bread' ? s.bread.x : a === 'bagel' ? s.bagel.x : s.cro.x, ay = a === 'cro' ? C.SHELF - 150 : C.FLOOR - 185;
      var dir = G.st.ctrl[a].indexOf('R') >= 0 && a !== 'bagel' ? '▶' : G.st.ctrl[a].indexOf('L') >= 0 ? '◀' : '▼';
      badge(ax, ay, dir + ' 눌러요', 'rgba(214,72,60,0.92)');
    }
    // 녹화 표시
    if (G.phase === 'rec' && blink) badge(VX + 62, 30, '● 촬영', 'rgba(200,40,40,0.9)');
    if (G.phase === 'show') badge(VX + VW / 2, 30, '공연 중', 'rgba(150,40,60,0.9)');
    drawNeed(s);
  }
  function playing(actor) {
    if (!G.recs[actor]) return false;
    if (G.phase === 'rec' || G.phase === 'ready' || G.phase === 'count') return who() !== actor;
    return false;
  }
  function drawNeed(s) {
    var x = VX + VW - 14, y = 30;
    cx.textAlign = 'right'; cx.textBaseline = 'middle'; cx.font = 'bold 24px sans-serif';
    for (var k in G.st.need) {
      var have = 0; s.tray.items.forEach(function (it) { if (it.kind === k) have++; });
      var txt = Math.min(have, G.st.need[k]) + '/' + G.st.need[k];
      var done = have >= G.st.need[k];
      cx.fillStyle = 'rgba(30,24,50,0.7)'; roundRect(x - 96, y - 20, 96, 40, 20); cx.fill();
      cx.fillStyle = done ? '#9dffb0' : '#fff'; cx.fillText(txt, x - 14, y);
      drawImg(k === 'jam' ? 'jam' : 'strawberry', x - 72, y + 15, 30);
      x -= 106;
    }
  }

  // ---------- 화면 글자·단추 ----------
  function ui() {
    var st = G.st, a = who && G.cur < st.order.length ? who() : null;
    el.stageName.textContent = (G.si + 1) + '. ' + st.name;
    var sv = save.stars[G.si] || {};
    el.stars.textContent = (sv.c ? '⭐' : '☆') + (sv.x ? '⭐' : '☆');
    // 출연진
    el.cast.innerHTML = '';
    st.order.forEach(function (n, i) {
      var d = document.createElement('span');
      d.className = 'castChip ' + (G.recs[n] && !(i === G.cur && G.phase === 'rec') ? 'done' : i === G.cur && G.phase !== 'end' && G.phase !== 'result' && G.phase !== 'show' ? 'now' : '');
      d.innerHTML = '<img src="img/' + ICON[n] + '.webp" alt=""><span>' + ACTOR[n] + '</span>';
      el.cast.appendChild(d);
    });
    // 조작 단추
    var showKeys = a && (G.phase === 'ready' || G.phase === 'count' || G.phase === 'rec');
    el.kL.hidden = !(showKeys && allow('L'));
    el.kR.hidden = !(showKeys && allow('R'));
    el.kD.hidden = !(showKeys && allow('D'));
    var pulse = G.phase === 'ready' && G.cur === 0;
    [el.kL, el.kR, el.kD].forEach(function (k) { k.classList.toggle('pulse', pulse); });
    // 안내
    var m = '';
    if (G.phase === 'ready' && G.cur === 0) m = '<b>' + ACTOR[a] + ' 차례</b> ' + st.hint[a];
    else if (G.phase === 'ready') m = '<b>' + ACTOR[a] + ' 차례</b> ' + st.hint[a];
    else if (G.phase === 'count' || G.phase === 'rec') m = '<b>● ' + ACTOR[a] + '</b> ' + st.hint[a];
    else if (G.phase === 'show') m = '모두 함께 공연해요! (화면을 누르면 건너뛰어요)';
    else if (G.phase === 'end') m = G.res.ok ? '성공!' : G.res.why;
    el.msg.innerHTML = m;
    // 행동 단추
    el.acts.innerHTML = '';
    if (G.phase === 'ready' && G.cur > 0) {
      act('🎬 ' + ACTOR[a] + ' 촬영', 'big', startCount);
      act('↺ ' + ACTOR[st.order[G.cur - 1]] + ' 다시 찍기', '', retakeLast);
      if (G.cur > 1) act('처음부터', 'ghost', resetAll);
    } else if (G.phase === 'ready' && G.cur === 0 && Object.keys(G.recs).length === 0) {
      // 첫 배우: 단추를 누르면 바로 촬영
    } else if (G.phase === 'rec') {
      act('■ 그만 찍기', 'ghost', stopRec);
    }
    el.big.textContent = '';
    timeBar();
  }
  function act(text, cls, fn) {
    var b = document.createElement('button'); b.textContent = text; b.className = cls;
    b.addEventListener('click', function () { Sfx.unlock(); Sfx.play('click'); fn(); });
    el.acts.appendChild(b);
  }
  function stopRec() { // 남은 시간은 가만히 있는 것으로 채움
    while (G.s.t < TAKE) { held.L = held.R = false; tick(); if (G.phase !== 'rec') break; }
  }
  function timeBar() {
    var t = G.s ? Math.min(G.s.t, TAKE) : 0;
    el.fill.style.width = (t / TAKE * 100) + '%';
    el.fill.className = G.phase === 'rec' ? 'rec' : '';
    el.sec.textContent = ((TAKE - t) / C.HZ).toFixed(1) + '초';
  }

  // ---------- 겹창 ----------
  var BACK = ['top', 'stageWrap', 'timeline', 'msg', 'pad'];
  function syncLayers() {
    var open = ['result', 'select', 'scene'].some(function (id) { return !$(id).hidden; });
    BACK.forEach(function (id) { $(id).inert = open; });
    $('result').inert = !$('select').hidden; // 무대 고르기가 결과창 위에 열렸을 때
  }
  var layerAt = 0;
  function justSwitched() { return performance.now() - layerAt < 350; }
  // 창이 막 바뀐 뒤 0.35초는 창 안 누르기를 받지 않음(휴대폰 두 번 탭이 새 창 단추를 누르지 않게)
  document.addEventListener('click', function (e) {
    if (justSwitched()) { e.stopPropagation(); e.preventDefault(); }
  }, true);
  function showLayer(id) {
    layerAt = performance.now();
    $(id).hidden = false; syncLayers();
    var b = $(id).querySelector('button:not([disabled])'); if (b) b.focus();
  }
  function hideLayer(id) {
    $(id).hidden = true; syncLayers();
    layerAt = performance.now();
    var top = topLayer(); if (top) { var b = top.querySelector('button:not([disabled])'); if (b) b.focus(); } else if (id === 'select') $('stageBtn').focus();
  }
  function topLayer() { return ['select', 'scene', 'result'].map($).filter(function (l) { return !l.hidden; })[0] || null; }
  function showResult() {
    G.phase = 'result'; ui();
    var r = G.res, ch = G.st.challenge, sv = save.stars[G.si] || {};
    $('resTitle').textContent = r.ok ? '공연 성공!' : '앗, 아쉬워요';
    $('resWhy').textContent = r.ok ? '' : r.why;
    $('resStars').innerHTML = r.ok ? '<span>⭐</span><span class="' + (r.star2 ? '' : 'off') + '">⭐</span>' : '';
    $('resCh').innerHTML = '도전 과제: ' + ch.text + (r.ok && r.star2 ? ' <b>성공!</b>' : sv.x ? ' (이미 받음)' : '');
    var box = $('resBtns'); box.innerHTML = '';
    var lastName = ACTOR[G.st.order[G.st.order.length - 1]];
    function btn(t, cls, fn) { var b = document.createElement('button'); b.textContent = t; b.className = cls; b.onclick = function () { Sfx.play('click'); fn(); }; box.appendChild(b); }
    if (r.ok) {
      if (G.si < STAGES.length - 1) btn('다음 무대 ▶', 'big', function () { hideLayer('result'); loadStage(G.si + 1); });
      else btn('무대 고르기', 'big', openSelect);
      btn('↺ ' + lastName + ' 다시 찍기', '', retakeLast);
      btn('처음부터 다시', 'ghost', function () { hideLayer('result'); resetAll(); });
    } else {
      btn('↺ ' + lastName + ' 다시 찍기', 'big', retakeLast);
      btn('처음부터 다시', '', function () { hideLayer('result'); resetAll(); });
    }
    showLayer('result');
    if (r.ok) setTimeout(function () { Sfx.play('star'); }, 250);
  }
  function openSelect() {
    var grid = $('grid'); grid.innerHTML = '';
    STAGES.forEach(function (st, i) {
      var b = document.createElement('button'), sv = save.stars[i] || {}, open = unlocked(i);
      b.className = 'stg' + (i === G.si ? ' cur' : '') + (open ? '' : ' lock');
      b.disabled = !open;
      b.innerHTML = '<b>' + (i + 1) + '</b><span>' + (open ? st.name : '🔒') + '</span><i>' + (sv.c ? '⭐' : '☆') + (sv.x ? '⭐' : '☆') + '</i>';
      b.onclick = function () { Sfx.play('click'); hideLayer('select'); loadStage(i); if (document.activeElement) document.activeElement.blur(); };
      grid.appendChild(b);
    });
    showLayer('select');
  }
  function showScene(which, done) {
    var box = $('scene'), img = $('sceneImg'), vid = $('sceneVid');
    img.src = 'img/scene_' + which + '.webp'; img.hidden = false;
    img.alt = which === 'first' ? '진열장 조명이 켜지고 식빵이 커튼 틈에서 인사하는 그림' : '식빵, 크루아상, 베이글이 앞치마를 두르고 함께 인사하는 그림';
    $('sceneTxt').textContent = which === 'first' ? '첫 공연 성공! 진열장 극장에 불이 켜졌어요.' : '모든 무대 완성! 빵 배우들이 함께 인사해요.';
    vid.hidden = true;
    vid.oncanplay = function () { img.hidden = true; vid.hidden = false; vid.play().catch(function () {}); };
    vid.onerror = function () { vid.hidden = true; img.hidden = false; };
    vid.onended = close;
    vid.src = VIDEO[which];
    function close() { vid.pause(); vid.removeAttribute('src'); vid.load(); hideLayer('scene'); done(); }
    $('sceneSkip').onclick = function () { Sfx.play('click'); close(); };
    showLayer('scene');
    Sfx.play('clap');
  }

  // ---------- 입력 ----------
  function press(k) {
    Sfx.unlock();
    if (k === 'D') pendD = true; else held[k] = true;
    if (G.phase === 'ready' && allow(k)) {
      if (G.cur === 0) startRec();
      else { if (k !== 'D') held[k] = false; pendD = false; startCount(); }
    }
  }
  function release(k) { if (k !== 'D') held[k] = false; }
  [['kL', 'L'], ['kR', 'R'], ['kD', 'D']].forEach(function (p) {
    var b = el[p[0]], k = p[1];
    b.addEventListener('pointerdown', function (e) { e.preventDefault(); if (justSwitched()) return; try { b.setPointerCapture(e.pointerId); } catch (x) {} b.classList.add('on'); press(k); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { b.addEventListener(n, function () { b.classList.remove('on'); release(k); Sfx.unlock(); }); });
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  });
  var KEYS = { ArrowLeft: 'L', ArrowRight: 'R', ArrowDown: 'D', ' ': 'D', Spacebar: 'D' };
  document.addEventListener('keydown', function (e) {
    if (e.repeat && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); return; } // 꾹 누른 키의 반복이 다음 단추를 누르지 않게
    if (!$('result').hidden || !$('select').hidden || !$('scene').hidden) {
      if (e.key === 'Escape' && !$('select').hidden) hideLayer('select');
      if (e.key === 'Enter' && !e.repeat && !(document.activeElement && document.activeElement.tagName === 'BUTTON')) { var t = topLayer(), tb = t && t.querySelector('button:not([disabled])'); if (tb) { e.preventDefault(); tb.click(); } }
      return;
    }
    var k = KEYS[e.key];
    if (k) { e.preventDefault(); if (!e.repeat) press(k); return; }
    if (e.key === 'Enter' && !(document.activeElement && document.activeElement.tagName === 'BUTTON')) { var b = el.acts.querySelector('button'); if (b) { e.preventDefault(); b.click(); } }
  });
  document.addEventListener('keyup', function (e) { var k = KEYS[e.key]; if (k) release(k); });
  window.addEventListener('blur', function () { held.L = held.R = false; });
  cv.addEventListener('click', function () { if (G.phase === 'show') { G.s = Sim.run(G.st, G.recs, TAKE); G.hold = 109; } });

  $('stageBtn').onclick = function () { Sfx.unlock(); Sfx.play('click'); if (G.phase !== 'ready' && G.phase !== 'result') return; openSelect(); };
  document.querySelectorAll('[data-close]').forEach(function (b) { b.onclick = function () { Sfx.play('click'); hideLayer(b.closest('.layer').id); }; });
  var soundBtn = $('soundBtn');
  function soundUi() { soundBtn.textContent = save.mute ? '🔇' : '🔊'; soundBtn.setAttribute('aria-label', save.mute ? '소리 켜기' : '소리 끄기'); Sfx.setMuted(save.mute); }
  soundBtn.onclick = function () { save.mute = !save.mute; store(); soundUi(); Sfx.unlock(); Sfx.play('click'); };

  // ---------- 돌리기 ----------
  var last = performance.now(), acc = 0;
  function frame(now) {
    var dt = Math.min(now - last, 100); last = now;
    if (G.phase === 'count') {
      var n = 3 - Math.floor((now - G.t0) / 500);
      if (n !== G.lastN) { G.lastN = n; if (n > 0) Sfx.play('beep'); }
      el.big.textContent = n > 0 ? n : '';
      if (n <= 0) { el.big.textContent = ''; startRec(); }
    }
    if (G.phase === 'rec' || G.phase === 'show' || (G.phase === 'ready' && G.cur > 0)) {
      acc += dt;
      var guard = 0;
      while (acc >= DT && guard++ < 8) { acc -= DT; tick(); }
      if (guard >= 8) acc = 0;
      timeBar();
    } else acc = 0;
    if (G.phase === 'end' && now - G.t0 > 1300) { if (G.res.ok) startShow(); else showResult(); }
    G.glow = G.phase === 'rec' && who() === 'cro' && Sim.predictCatch(G.s, G.st, others(), 'cro');
    render(now);
    requestAnimationFrame(frame);
  }
  function others() { var o = {}; for (var k in G.recs) if (k !== who()) o[k] = G.recs[k]; return o; }

  if (window.ResizeObserver) new ResizeObserver(fit).observe(el.wrap); else window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', function () { setTimeout(fit, 200); });
  soundUi();
  loadStage(Math.min(save.last || 0, STAGES.length - 1));
  fit();
  requestAnimationFrame(frame);
  window.__G = G; // 시험용으로 들여다보기
})();
