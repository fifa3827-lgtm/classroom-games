// 빵집 극장 계산 — 화면과 상관없이 고정 간격(1/60초)으로만 돌린다. 같은 입력이면 어느 기기에서나 같은 결과.
(function (root) {
  'use strict';
  var C = {
    HZ: 60, TAKE: 360,            // 한 배우 촬영 6초 = 360틱
    W: 900, H: 560,
    FLOOR: 478, L: 84, R: 820,    // 무대 바닥 높이, 왼쪽·오른쪽 끝(커튼 안쪽)
    SHELF: 246,                   // 선반 윗면
    TRAY_TOP: 454,                // 쟁반 윗면(토핑이 얹히는 높이)
    BREAD_HW: 38, TRAY_HW: 66, BAGEL_HW: 44, BAGU_HW: 24, BAGU_SPD: 3,
    BREAD_SPD: 3.2, CRO_SPD: 3, BAGEL_ACC: 0.42, BAGEL_MAX: 6, BAGEL_FR: 0.93,
    TRAY_FR: 0.94, CATCH: 10, DROP_COOL: 24, GRAV: 0.4, SPOON_Y: 232
  };
  var IN_L = 1, IN_R = 2, IN_D = 4;

  function init(st) {
    return {
      t: 0,
      bread: { x: st.bread.x, d: 0, push: false, face: 1 },
      tray: { x: st.tray.x, v: 0, fr: st.tray.fr || C.TRAY_FR, fallen: false, fallX: 0, fallT: 0, items: [] },
      bagel: st.bagel ? { x: st.bagel.x, v: 0, push: false, rot: 0 } : null,
      cro: st.cro ? { x: st.cro.x, d: 0, drops: st.cro.drops.slice(), cool: 0 } : null,
      baguette: st.baguette ? { x: st.baguette.x, d: 0, lie: false, bridge: false } : null,
      falling: [], splats: [], ev: [],
      moved: false, stopped: false, okSince: -1, everOk: false
    };
  }

  function count(items, kind) { var n = 0; for (var i = 0; i < items.length; i++) if (items[i].kind === kind) n++; return n; }

  function isOk(s, st) {
    var tr = s.tray;
    if (tr.fallen) return false;
    if (tr.x < st.goal[0] || tr.x > st.goal[1]) return false;
    for (var k in st.need) if (count(tr.items, k) < st.need[k]) return false;
    return true;
  }

  // inp: {bread, cro, bagel} 각각 비트(왼1·오른2·아래4)
  function step(s, st, inp) {
    var b = s.bread, tr = s.tray, g = s.bagel, c = s.cro;
    s.ev.length = 0;
    // 식빵
    var bi = inp.bread | 0;
    b.d = ((bi & IN_R) ? 1 : 0) - ((bi & IN_L) ? 1 : 0);
    if (b.d) b.face = b.d;
    b.x += b.d * C.BREAD_SPD;
    // 크루아상
    if (c) {
      var ci = inp.cro | 0;
      c.d = st.cro.min !== undefined ? ((ci & IN_R) ? 1 : 0) - ((ci & IN_L) ? 1 : 0) : 0;
      c.x = Math.max(st.cro.min !== undefined ? st.cro.min : c.x, Math.min(st.cro.max !== undefined ? st.cro.max : c.x, c.x + c.d * C.CRO_SPD));
      if (c.cool > 0) c.cool--;
      if ((ci & IN_D) && c.cool === 0 && c.drops.length) {
        s.falling.push({ kind: c.drops.shift(), x: c.x, y: C.SPOON_Y, vy: 0 });
        c.cool = C.DROP_COOL; s.ev.push('drop');
      }
    }
    // 베이글
    if (g) {
      var gi = inp.bagel | 0;
      var gd = ((gi & IN_R) ? 1 : 0) - ((gi & IN_L) ? 1 : 0);
      if (gd) g.v = Math.max(-C.BAGEL_MAX, Math.min(C.BAGEL_MAX, g.v + gd * C.BAGEL_ACC));
      else { g.v *= C.BAGEL_FR; if (Math.abs(g.v) < 0.05) g.v = 0; }
      g.x += g.v;
    }
    // 바게트: 걷다가 ▼로 눕는다(한 번 누우면 그대로). 구멍 끝에서 누우면 구멍 위 다리가 된다
    var u = s.baguette, H = st.hole;
    if (u && !u.lie) {
      var ui = inp.baguette | 0, hw = C.BAGU_HW;
      u.d = ((ui & IN_R) ? 1 : 0) - ((ui & IN_L) ? 1 : 0);
      var nx = Math.max(C.L + hw, Math.min(C.R - hw, u.x + u.d * C.BAGU_SPD));
      if (H && nx + hw > H[0] && nx - hw < H[1]) nx = u.x < (H[0] + H[1]) / 2 ? H[0] - hw : H[1] + hw; // 구멍에는 못 들어감
      u.x = nx;
      if (ui & IN_D) {
        u.lie = true; u.d = 0; s.ev.push('lie');
        if (H && (Math.abs(u.x - (H[1] + hw)) < 8 || Math.abs(u.x - (H[0] - hw)) < 8)) { u.bridge = true; u.x = (H[0] + H[1]) / 2; }
      }
    }
    var bridged = !H || (u && u.bridge);
    // 쟁반
    var wasMoving = tr.v !== 0;
    if (!tr.fallen) {
      tr.x += tr.v;
      tr.v *= tr.fr;
      if (Math.abs(tr.v) < 0.05) tr.v = 0;
    }
    // 부딪힘
    b.push = false; if (g) g.push = false;
    var bw = C.BREAD_HW, tw = C.TRAY_HW, gw = C.BAGEL_HW;
    for (var it = 0; it < 3; it++) {
      if (!tr.fallen) {
        var gap = tr.x - tw - (b.x + bw);
        if (gap < 0 || (b.d > 0 && gap < 1)) { // 밀던 중이면 딱 붙어 있어도 계속 미는 것으로
          tr.x = b.x + bw + tw;
          if (b.d > 0) { tr.v = Math.max(tr.v, C.BREAD_SPD); b.push = true; }
          else if (tr.v < 0) tr.v = 0;
        }
        if (g && tr.x + tw > g.x - gw) {
          if (tr.v > g.v) { var m = (tr.v + g.v) / 2; if (g.v < -0.3) g.push = true; tr.v = m; g.v = m; }
          var ov = tr.x + tw - (g.x - gw);
          tr.x -= ov / 2; g.x += ov / 2;
        }
      } else if (g && b.x + bw > g.x - gw) {
        g.x = b.x + bw + gw; if (g.v < 0) g.v = 0;
      }
    }
    // 벽·낭떠러지
    if (g && g.x > C.R - gw) { g.x = C.R - gw; if (g.v > 0) g.v = 0; }
    if (!tr.fallen) {
      if (g) tr.x = Math.min(tr.x, g.x - gw - tw);
      if (st.cliffR && tr.x > C.R) { tr.fallen = true; tr.fallX = tr.x; tr.fallT = s.t; s.ev.push('fall'); }
      else if (tr.x > C.R - tw && !st.cliffR) { tr.x = C.R - tw; if (tr.v > 0) tr.v = 0; }
    }
    if (!tr.fallen && !bridged && tr.x > H[0] && tr.x < H[1]) { tr.fallen = true; tr.hole = true; tr.fallX = tr.x; tr.fallT = s.t; s.ev.push('fall'); }
    if (!bridged) b.x = Math.min(b.x, H[0] - bw);
    if (!tr.fallen) b.x = Math.min(b.x, tr.x - tw - bw);
    else if (g) b.x = Math.min(b.x, g.x - gw - bw);
    else b.x = Math.min(b.x, C.R - bw);
    if (b.x < C.L + bw) b.x = C.L + bw;
    if (g && g.x < b.x + bw + gw && tr.fallen) g.x = b.x + bw + gw;
    if (g) g.rot += g.v / 40;
    if (b.push && !s.wasPush) s.ev.push('push');
    s.wasPush = b.push;
    // 떨어지는 토핑
    for (var i = s.falling.length - 1; i >= 0; i--) {
      var f = s.falling[i], py = f.y;
      f.vy += C.GRAV; f.y += f.vy;
      if (py < C.TRAY_TOP && f.y >= C.TRAY_TOP && !tr.fallen && Math.abs(f.x - tr.x) <= tw - C.CATCH) {
        tr.items.push({ kind: f.kind, off: f.x - tr.x });
        s.falling.splice(i, 1); s.ev.push('land');
      } else if (f.y >= C.FLOOR) {
        s.splats.push({ kind: f.kind, x: f.x });
        s.falling.splice(i, 1); s.ev.push('splat');
      }
    }
    // 기록(도전 과제)
    if (tr.v !== 0) s.moved = true;
    var ok = isOk(s, st);
    if (ok && !s.everOk) s.everOk = true;
    if (s.moved && !s.everOk && tr.v === 0 && !tr.fallen && wasMoving) s.stopped = true;
    if (ok) { if (s.okSince < 0) s.okSince = s.t; } else s.okSince = -1;
    s.t++;
  }

  // 결과: {ok, why, star2}
  function judge(s, st) {
    var tr = s.tray, r = { ok: false, why: '', star2: false };
    if (tr.fallen) { r.why = tr.hole ? '쟁반이 구멍에 빠졌어요' : '쟁반이 무대 밖으로 떨어졌어요'; return r; }
    for (var k in st.need) if (count(tr.items, k) < st.need[k]) { r.why = (k === 'jam' ? '잼이' : '딸기가') + ' 모자라요'; return r; }
    if (tr.x < st.goal[0] || tr.x > st.goal[1]) { r.why = '쟁반이 조명 자리에 없어요'; return r; }
    r.ok = true; r.time = s.okSince;
    var ch = st.challenge;
    if (ch.type === 'fast') r.star2 = s.okSince >= 0 && s.okSince <= ch.t;
    else if (ch.type === 'nostop') r.star2 = !s.stopped;
    else if (ch.type === 'extra') r.star2 = count(tr.items, ch.kind) >= ch.n;
    return r;
  }

  // 녹화들(배우 이름 → Uint8Array)로 처음부터 n틱 돌린 상태
  function run(st, recs, n, live) {
    var s = init(st);
    for (var t = 0; t < n; t++) step(s, st, inputsAt(recs, t, live));
    return s;
  }
  function inputsAt(recs, t, live) {
    var o = { bread: 0, cro: 0, bagel: 0, baguette: 0 };
    for (var k in recs) if (recs[k]) o[k] = recs[k][t] | 0;
    if (live) o[live.who] = live.bits;
    return o;
  }

  function clone(s) { return JSON.parse(JSON.stringify(s)); }

  // 크루아상이 지금 떨어뜨리면 쟁반에 얹히는지 미리 계산(앞 배우들은 녹화대로, 지금 배우는 가만히)
  function predictCatch(s, st, recs, who) {
    var c = s.cro;
    if (!c || c.cool > 0 || !c.drops.length) return false;
    var p = clone(s), first = true;
    var n0 = p.splats.length, m0 = p.tray.items.length;
    for (var k = 0; k < 70 && p.t < C.TAKE; k++) {
      var o = inputsAt(recs, p.t, null);
      o[who] = first ? IN_D : 0; first = false;
      step(p, st, o);
      if (p.tray.items.length > m0) return true;
      if (p.splats.length > n0) return false;
    }
    return false;
  }

  var api = { C: C, IN_L: IN_L, IN_R: IN_R, IN_D: IN_D, init: init, step: step, judge: judge, run: run, inputsAt: inputsAt, isOk: isOk, predictCatch: predictCatch, clone: clone };
  if (typeof module !== 'undefined') module.exports = api; else root.Sim = api;
})(this);
