// 규칙만 있는 파일(화면 없음). 단위 m, 위가 +y. 팀 1 = 나(노랑), 2 = 상대(보라)
(function (root) {
  const HX = 18, HZ = 24, WALLH = 5, CELL = 0.4, R = 0.42, STEP = 0.36, PAV = 5.4, G = 21, JUMP = 8, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---- 경기장: 반쪽을 적고 180도 돌려 맞은편을 만든다 ----
  function buildArena() {
    const S = [], F = [];
    const box = (x0, z0, x1, z1, h, o = {}) => S.push({ x0, z0, x1, z1, h0: h, h1: h, ...o });
    const ramp = (x0, z0, x1, z1, h0, h1) => S.push({ x0, z0, x1, z1, h0, h1, ramp: true }); // h0 = z0쪽 높이
    box(-HX - 1, -HZ - 1, HX + 1, -HZ, WALLH, { wall: 'z1' }); box(-HX - 1, HZ, HX + 1, HZ + 1, WALLH, { wall: 'z0' });
    box(-HX - 1, -HZ, -HX, HZ, WALLH, { wall: 'x1' }); box(HX, -HZ, HX + 1, HZ, WALLH, { wall: 'x0' });
    box(-4, -3, 4, 3, 2); for (const [x, z] of [[3.5, 2.5], [-3.94, 2.5], [3.5, -2.94], [-3.94, -2.94]]) box(x, z, x + 0.44, z + 0.44, PAV, { post: true }); // 가운데 정자와 기둥
    const half = [[6.5, 3.5, 10, 5, 1.1], [-12, 6, -10, 11, 2.6], [-8.5, 12.5, -4, 14, 1.1], [6, 11, 11, 13, 1.1], [11, 11, 13, 13, 2.2], [13.5, 2, 15, 6, 1.1], [-3, 20.8, 3, 22, 1.1], [-16, 16, -13.5, 18.5, 1.1]];
    for (const [a, b, c, d, h] of half) { box(a, b, c, d, h); box(-c, -d, -a, -b, h); }
    ramp(-2, 3, 2, 8, 2, 0); ramp(-2, -8, 2, -3, 0, 2);
    // 칠할 수 있는 면: o + u*a + v*b
    const face = (o, u, v, w, h, solid, up, poly) => { const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; F.push({ o, u, v, n, w, h, solid, up, poly: poly || [[0, 0], [w, 0], [w, h], [0, h]] }); return F.length - 1; };
    const floor = face([-HX, 0, HZ], [1, 0, 0], [0, 0, -1], 2 * HX, 2 * HZ, -1, true);
    S.forEach((s, i) => {
      const { x0, z0, x1, z1, h0, h1 } = s, w = x1 - x0, d = z1 - z0, H = Math.max(h0, h1), L = Math.hypot(d, h0 - h1);
      s.top = face([x0, h1, z1], [1, 0, 0], [0, (h0 - h1) / L, -d / L], w, L, i, true);
      F[s.top].noScore = !!(s.wall || s.post);
      const on = (k) => !s.wall || s.wall === k;
      if (on('z1') && (!s.ramp || h1 > h0)) face([x0, 0, z1], [1, 0, 0], [0, 1, 0], w, H, i); if (on('z0') && (!s.ramp || h0 > h1)) face([x1, 0, z0], [-1, 0, 0], [0, 1, 0], w, H, i); // 비탈의 높은 쪽 뒷면은 기단이 지워질 때 보인다
      if (on('x1')) face([x1, 0, z1], [0, 0, -1], [0, 1, 0], d, H, i, false, s.ramp && [[0, 0], [d, 0], [d, h0], [0, h1]]);
      if (on('x0')) face([x0, 0, z0], [0, 0, 1], [0, 1, 0], d, H, i, false, s.ramp && [[0, 0], [d, 0], [d, h1], [0, h0]]);
    });
    F[face([-4, PAV, -3], [1, 0, 0], [0, 0, 1], 8, 6, -1)].roof = true; // 정자 천장
    // 점수 칸: 위를 보는 면만 센다. 물체에 깔린 바닥은 뺀다
    let total = 0;
    for (const f of F) if (f.up) {
      f.nx = Math.ceil(f.w / CELL - 1e-6); f.ny = Math.ceil(f.h / CELL - 1e-6); f.g = new Uint8Array(f.nx * f.ny); f.ok = new Uint8Array(f.nx * f.ny);
      for (let j = 0; j < f.ny; j++) for (let i = 0; i < f.nx; i++) { const x = f.o[0] + (i + 0.5) * CELL, z = f.o[2] + f.v[2] * (j + 0.5) * CELL; f.ok[j * f.nx + i] = !f.noScore && (f.solid >= 0 || !S.some((s) => x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1)) ? 1 : 0; total += f.ok[j * f.nx + i]; }
    }
    return { S, F, floor, total };
  }
  const topAt = (s, z) => s.h0 === s.h1 ? s.h0 : s.h0 + (s.h1 - s.h0) * clamp((z - s.z0) / (s.z1 - s.z0), 0, 1);
  const inside = (A, x, y, z, pad = 0) => { if (y < pad || (y > PAV - pad && y < PAV + 2 && Math.abs(x) < 5.6 + pad && Math.abs(z) < 4.6 + pad)) return true; for (const s of A.S) if (x > s.x0 - pad && x < s.x1 + pad && z > s.z0 - pad && z < s.z1 + pad && (s.wall || y < topAt(s, z) + pad)) return true; return Math.abs(x) > HX || Math.abs(z) > HZ; };
  // 앞으로 나아가다 처음 닿는 거리(없으면 max)
  function cast(A, o, d, max, pad = 0, st = 0.2) { for (let t = st; t < max; t += st) if (inside(A, o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t, pad)) { let a = t - st, b = t; for (let i = 0; i < 8; i++) { const m = (a + b) / 2; if (inside(A, o[0] + d[0] * m, o[1] + d[1] * m, o[2] + d[2] * m, pad)) b = m; else a = m; } return a; } return max; }
  function ground(A, x, z, feet) { let y = 0, f = A.floor; for (const s of A.S) if (x > s.x0 - 0.15 && x < s.x1 + 0.15 && z > s.z0 - 0.15 && z < s.z1 + 0.15) { const t = topAt(s, z); if (t <= feet + STEP && t > y) { y = t; f = s.top; } } return { y, f }; }
  function teamAt(A, fi, x, y, z) { const f = A.F[fi], a = x - f.o[0], b = (y - f.o[1]) * f.v[1] + (z - f.o[2]) * f.v[2], i = Math.floor(a / CELL), j = Math.floor(b / CELL); return i < 0 || j < 0 || i >= f.nx || j >= f.ny ? 0 : f.g[j * f.nx + i]; }

  // ---- 물감 한 방울이 닿은 자리 ----
  function splat(w, x, y, z, r, team, dry, by) { // dry: 보이기만 하고 넓이에는 안 넣는다
    const e = { t: 'splat', x, y, z, r, team, faces: [] };
    w.A.F.forEach((f, k) => {
      const px = x - f.o[0], py = y - f.o[1], pz = z - f.o[2], d = px * f.n[0] + py * f.n[1] + pz * f.n[2]; if (d < -0.2 || d > r * 0.75) return;
      const rr = Math.sqrt(r * r - d * d), a = px * f.u[0] + py * f.u[1] + pz * f.u[2], b = px * f.v[0] + py * f.v[1] + pz * f.v[2]; if (a < -rr || b < -rr || a > f.w + rr || b > f.h + rr) return;
      e.faces.push([k, a, b, rr]); if (!f.up || dry) return;
      const q = rr * 0.92; for (let j = Math.max(0, Math.floor((b - q) / CELL)); j <= Math.min(f.ny - 1, (b + q) / CELL); j++) for (let i = Math.max(0, Math.floor((a - q) / CELL)); i <= Math.min(f.nx - 1, (a + q) / CELL); i++) if (Math.hypot((i + 0.5) * CELL - a, (j + 0.5) * CELL - b) < q) { const c = j * f.nx + i, o = f.g[c]; if (o === team) continue; f.g[c] = team; if (f.ok[c]) { if (o) w.n[o]--; w.n[team]++; if (by) by.paint++; } }
    });
    if (e.faces.length) w.ev.push(e);
  }

  // ---- 몸 움직임(나와 연습 상대가 같이 쓴다) ----
  function body(w, c, vx, vz, jump, dt) {
    const A = w.A, own = c.on === c.team, foe = c.on && !own, sp = c.grounded ? (own ? 1.3 : foe ? 0.6 : 1) : 1, k = 1 - Math.exp(-(c.push > 0 ? 4 : c.grounded ? 18 : 6) * dt); c.push = Math.max(0, (c.push || 0) - dt);
    c.vx += (vx * sp - c.vx) * k; c.vz += (vz * sp - c.vz) * k; c.air = c.grounded ? 0 : c.air + dt; c.want = jump ? 0.12 : Math.max(0, c.want - dt);
    if (c.want > 0 && c.air < 0.1 && c.vy <= 0.01) { c.vy = JUMP; c.grounded = false; c.air = 1; c.want = 0; w.ev.push({ t: 'jump', c }); }
    c.x += c.vx * dt; c.z += c.vz * dt;
    for (let n = 0; n < 2; n++) for (const s of A.S) { const nx = clamp(c.x, s.x0, s.x1), nz = clamp(c.z, s.z0, s.z1), dx = c.x - nx, dz = c.z - nz, d = Math.hypot(dx, dz); if (d >= R || (!s.wall && c.y >= topAt(s, nz) - STEP)) continue; if (d > 1e-6) { c.x = nx + dx / d * R; c.z = nz + dz / d * R; } else { const m = [c.x - s.x0, s.x1 - c.x, c.z - s.z0, s.z1 - c.z], i = m.indexOf(Math.min(...m)); if (i < 2) c.x = i ? s.x1 + R : s.x0 - R; else c.z = i > 2 ? s.z1 + R : s.z0 - R; } }
    c.x = clamp(c.x, -HX + R, HX - R); c.z = clamp(c.z, -HZ + R, HZ - R);
    const was = c.y, gr = ground(A, c.x, c.z, c.y); c.vy -= G * dt; c.y += c.vy * dt;
    if (c.y <= gr.y || (c.grounded && c.vy <= 0 && was - gr.y < 0.3)) { if (!c.grounded && c.vy < -4) w.ev.push({ t: 'land', c, v: -c.vy }); c.y = gr.y; c.vy = 0; c.grounded = true; } else c.grounded = false;
    c.on = c.grounded ? teamAt(A, gr.f, c.x, c.y, c.z) : 0;
  }
  const mk = (team, x, z) => ({ team, x, y: 0, z, vx: 0, vy: 0, vz: 0, yaw: team === 1 ? Math.PI : 0, air: 0, want: 0, grounded: true, on: 0, cool: 0, max: 4, hp: 4, dead: 0, hurt: 0, safe: 0, calm: 9, paint: 0, pops: 0, outs: 0, speed: 6.4, rate: 0.17, size: 0.85, skill: 1 });

  // 총구에서 목표 점으로 포물선을 그려 던진다. 멀면 닿는 데까지만
  const SPEED = 46, FALL = 16, RANGE = 19;
  function shoot(w, c, from, to, spread = 0.35) {
    let dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2]; const D = Math.hypot(dx, dy, dz) || 1, k = Math.min(1, RANGE / D), t = D * k / SPEED, j = () => (w.rnd() - 0.5) * spread * D * k * 0.09;
    dx = dx * k + j(); dy = dy * k + j(); dz = dz * k + j();
    w.shots.push({ team: c.team, by: c, x: from[0], y: from[1], z: from[2], vx: dx / t, vy: dy / t + FALL * t / 2, vz: dz / t, r: c.size + w.rnd() * 0.4, drip: 1.5 + w.rnd() * 3, life: 0 });
  }
  const MUZZLE = (c) => { const s = Math.sin(c.yaw), k = Math.cos(c.yaw); return [c.x + s * 0.75 - k * 0.32, c.y + 1.02, c.z + k * 0.75 + s * 0.32]; };

  // ---- 길 찾기: 0.6m 칸마다 설 수 있는 높이를 적어 두고, 걸어 오르거나 뛰어내릴 수 있는 칸으로만 잇는다 ----
  const GC = 0.6, GX = Math.round(2 * HX / GC), GZ = Math.round(2 * HZ / GC), gi = (x, z) => clamp(Math.floor((z + HZ) / GC), 0, GZ - 1) * GX + clamp(Math.floor((x + HX) / GC), 0, GX - 1), gx = (i) => (i % GX + 0.5) * GC - HX, gz = (i) => (Math.floor(i / GX) + 0.5) * GC - HZ;
  function navGrid(A) { const h = new Float32Array(GX * GZ); for (let i = 0; i < h.length; i++) { const x = gx(i), z = gz(i); for (const s of A.S) { const nx = clamp(x, s.x0, s.x1), nz = clamp(z, s.z0, s.z1); if (Math.hypot(x - nx, z - nz) < R) h[i] = Math.max(h[i], s.wall || s.post ? 99 : topAt(s, nz)); } } return h; }
  function route(w, c, tx, tz) { // 목표에서 거꾸로 퍼져 나가 내 칸에 닿으면 그 길을 돌려준다
    const h = w.nav, a = gi(c.x, c.z), b = gi(tx, tz), from = new Int32Array(h.length).fill(-1), q = [b]; from[b] = b; if (h[b] > 90) return null;
    for (let k = 0; k < q.length && from[a] < 0; k++) { const i = q[k], X = i % GX, Z = (i / GX) | 0; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const x = X + dx, z = Z + dz, n = z * GX + x; if ((!dx && !dz) || x < 0 || z < 0 || x >= GX || z >= GZ || from[n] >= 0 || h[n] > 90 || h[i] > h[n] + STEP - 0.04) continue; if (dx && dz && (h[Z * GX + x] > h[n] + STEP || h[z * GX + X] > h[n] + STEP)) continue; from[n] = i; q.push(n); } }
    if (from[a] < 0) return null; const p = []; for (let i = a; i !== b && p.length < 300; i = from[i]) p.push(from[i]); return p;
  }
  // ---- 컴퓨터 도깨비의 머리: 덜 칠한 곳으로 가며 칠하고, 상대가 보이면 겨눠 쏜다 ----
  function brain(w, c, dt) {
    const o = { mx: 0, mz: 0, jump: false, fire: true, yaw: c.yaw, aim: [0, 0, 0] }, b = c.b || (c.b = { see: 0, foe: null, seen: 0, path: null, t: 0, side: 1, sweep: w.rnd() * 6, sx: 0, sz: 0, st: 0 });
    if ((b.see -= dt) < 0) { b.see = 0.15; const was = b.foe; b.foe = null; let best = 13.5; for (const f of w.units) { if (f.team === c.team || f.dead || f.safe > 0) continue; const dx = f.x - c.x, dy = f.y - c.y, dz = f.z - c.z, d = Math.hypot(dx, dz) + (f === was ? -2 : 0); if (d < best) { const D = Math.hypot(dx, dy, dz) || 1; if (cast(w.A, [c.x, c.y + 1.1, c.z], [dx / D, dy / D, dz / D], D, 0, 0.35) >= D - 0.5) { best = d; b.foe = f; } } } if (b.foe !== was) b.seen = 0; if (w.rnd() < 0.08) b.side = -b.side; }
    if ((b.t -= dt) < 0 || !b.path || !b.path.length) { // 여러 곳을 찍어 보고 우리 색이 적고 가까운 곳을 고른다
      let best = -1e9, g = null; for (let k = 0; k < 12; k++) { const x = (w.rnd() - 0.5) * 2 * (HX - 1.5), z = (w.rnd() - 0.5) * 2 * (HZ - 1.5), i = gi(x, z), hh = w.nav[i]; if (hh > 90 || (hh > 0.05 && hh < 1.95)) continue; let v = 0; for (let n = 0; n < 9; n++) { const px = x + (n % 3 - 1) * 1.6, pz = z + ((n / 3 | 0) - 1) * 1.6, gr = ground(w.A, clamp(px, -HX + 0.1, HX - 0.1), clamp(pz, -HZ + 0.1, HZ - 0.1), hh); const t = teamAt(w.A, gr.f, px, gr.y, pz); v += t === c.team ? 0 : t ? 1.3 : 1; } v = v * 2 - Math.hypot(x - c.x, z - c.z) * 0.45; for (const m of w.units) if (m !== c && m.team === c.team && Math.hypot(m.x - x, m.z - z) < 6) v -= 4; if (v > best) { best = v; g = [x, z]; } }
      b.path = g && route(w, c, g[0], g[1]); b.t = 2.5 + w.rnd() * 2; }
    let dx = 0, dz = 0; if (b.path && b.path.length) { while (b.path.length > 1 && Math.hypot(gx(b.path[0]) - c.x, gz(b.path[0]) - c.z) < 0.75) b.path.shift(); dx = gx(b.path[0]) - c.x; dz = gz(b.path[0]) - c.z; if (Math.hypot(dx, dz) < 0.6) b.path = null; }
    const f = b.foe; if (f) {
      b.seen += dt; const ex = f.x - c.x, ez = f.z - c.z, d = Math.hypot(ex, ez) || 1, er = (0.35 + d * 0.06) / c.skill * (1 + Math.max(0, 1 - b.seen)), T = d / SPEED; b.sweep += dt * 5; o.aim = [f.x + f.vx * T + Math.sin(b.sweep) * er, f.y + 0.9 + Math.sin(b.sweep * 1.7) * er * 0.4, f.z + f.vz * T + Math.cos(b.sweep * 1.3) * er]; o.fire = b.seen > 0.3 / c.skill;
      const go = d > 8.5 ? 1 : d < 5 ? -1 : 0, sx = -ez / d * b.side + ex / d * go, sz = ex / d * b.side + ez / d * go; if (go < 1 || !b.path) { const nx = c.x + sx * 0.9, nz = c.z + sz * 0.9; if (Math.abs(nx) < HX - 0.6 && Math.abs(nz) < HZ - 0.6 && Math.abs(w.nav[gi(nx, nz)] - c.y) < 0.5) { dx = sx; dz = sz; } else b.side = -b.side; }
    } else { b.sweep += dt * 3.2; const h = Math.hypot(dx, dz) > 0.1 ? Math.atan2(dx, dz) : c.yaw, a = h + Math.sin(b.sweep) * 0.95, q = 4.6 + Math.sin(b.sweep * 0.61) * 2.4; o.aim = [c.x + Math.sin(a) * q, c.y, c.z + Math.cos(a) * q]; }
    const l = Math.hypot(dx, dz); if (l > 0.05) { o.mx = dx / l; o.mz = dz / l; }
    b.st = l > 0.05 && Math.hypot(c.x - b.sx, c.z - b.sz) < 1.2 * dt ? b.st + dt : 0; b.sx = c.x; b.sz = c.z; if (b.st > 0.35) { b.st = 0; o.jump = true; b.path = null; b.side = -b.side; }
    o.yaw = Math.atan2(o.aim[0] - c.x, o.aim[2] - c.z); return o;
  }

  const LENGTH = 90, BASE = [[0, 15.5], [6.5, 19], [-6.5, 19]];
  function make(seed = 7) {
    let q = seed; const rnd = () => { q = (q * 1664525 + 1013904223) >>> 0; return q / 4294967296; }, A = buildArena(), units = [1, 2].flatMap((t) => BASE.map(([x, z], i) => Object.assign(mk(t, t === 1 ? x : -x, t === 1 ? z : -z), { base: i })));
    const w = { A, rnd, nav: navGrid(A), n: [0, 0, 0], ev: [], shots: [], t: 0, phase: 'count', wait: 3, left: LENGTH, units, me: units[0], foes: units.slice(3) };
    Object.assign(w.me, { max: 9, hp: 9, speed: 8, rate: 0.09, size: 1.1 }); for (const u of units.slice(1, 3)) Object.assign(u, { rate: 0.2, skill: 0.6 }); for (const f of w.foes) Object.assign(f, { rate: 0.14, skill: 0.5 }); // 난이도: test.js 자동 경기 표를 보고 맞춘 값
    for (const c of units) splat(w, c.x, 0.05, c.z, 2.4, c.team); return w;
  }
  function act(w, c, inp, dt) {
    body(w, c, inp.mx * c.speed, inp.mz * c.speed, inp.jump, dt); c.cool -= dt;
    const m = Math.hypot(inp.mx, inp.mz), face = inp.fire ? inp.yaw : m > 0.1 ? Math.atan2(inp.mx, inp.mz) : c.yaw, da = Math.atan2(Math.sin(face - c.yaw), Math.cos(face - c.yaw)); c.yaw += da * (1 - Math.exp(-(inp.fire ? (c === w.me ? 30 : 11) : 12) * dt));
    if (inp.fire && c.cool <= 0 && Math.abs(da) < 0.6) { c.cool = Math.max(c.cool + c.rate, 0.05); const o = MUZZLE(c); shoot(w, c, inside(w.A, ...o) ? [c.x, c.y + 1.1, c.z] : o, inp.aim); w.ev.push({ t: 'shot', c }); }
  }
  // in: mx, mz(카메라 기준으로 이미 돌린 방향, 길이 1 이하), jump, fire, yaw(조준 방향), aim[x,y,z]
  const IDLE = { mx: 0, mz: 0, jump: false, fire: false, yaw: 0, aim: [0, 0, 0] };
  function step(w, inp, dt) {
    const was = w.phase; w.t += dt; if (w.phase === 'count') { const a = Math.ceil(w.wait); w.wait -= dt; if (w.wait <= 0) { w.phase = 'play'; w.ev.push({ t: 'go' }); } else if (Math.ceil(w.wait) < a || !w.said) { w.said = 1; w.ev.push({ t: 'count', n: Math.ceil(w.wait) }); } }
    else if (w.phase === 'play') { const a = Math.ceil(w.left); w.left = Math.max(0, w.left - dt); if (Math.ceil(w.left) < a && w.left > 0 && w.left < 10) w.ev.push({ t: 'tick', n: Math.ceil(w.left) }); if (!w.left) { w.phase = 'over'; w.shots = []; w.ev.push({ t: 'over' }); } }
    const on = was === 'play' && w.phase === 'play';
    for (const c of w.units) {
      c.hurt = Math.max(0, c.hurt - dt); c.safe = Math.max(0, c.safe - dt); c.calm += dt; if (c.calm > 3 && c.hp < c.max && !c.dead) c.hp = Math.min(c.max, c.hp + 2 * dt);
      if (c.dead > 0) { c.dead -= dt; if (c.dead <= 0) { const [x, z] = BASE[c.base], k = c.team === 1 ? 1 : -1; Object.assign(c, { dead: 0, hp: c.max, x: x * k, z: z * k, y: 0, vx: 0, vy: 0, vz: 0, grounded: true, safe: 2, calm: 9, b: null, yaw: k > 0 ? Math.PI : 0 }); w.ev.push({ t: 'spawn', c }); } continue; }
      act(w, c, !on ? IDLE : c === w.me ? inp : brain(w, c, dt), dt);
    }
    const keep = []; for (const s of w.shots) {
      let hit = false; s.life += dt; for (let i = 0; i < 2 && !hit; i++) {
        const h = dt / 2, px = s.x, py = s.y, pz = s.z; s.vy -= FALL * h; s.x += s.vx * h; s.y += s.vy * h; s.z += s.vz * h;
        if (s.drip !== undefined && (s.drip -= Math.hypot(s.vx, s.vz) * h) < 0) { s.drip = 2.2 + w.rnd() * 3; keep.push({ team: s.team, by: s.by, x: px, y: py, z: pz, vx: s.vx * 0.12, vy: -1, vz: s.vz * 0.12, r: 0.42 + w.rnd() * 0.25, life: 0 }); }
        if (s.drip !== undefined) for (const f of w.units) if (f.team !== s.team && !f.dead && Math.hypot(s.x - f.x, s.z - f.z) < (f === w.me ? 0.6 : 0.72 + (1 - f.hp / f.max) * 0.35) && s.y > f.y && s.y < f.y + 1.9) {
          hit = true; if (f.safe > 0) { w.ev.push({ t: 'block', c: f, x: s.x, y: s.y, z: s.z, team: s.team }); break; } f.hp--; f.hurt = 0.15; f.calm = 0; { const v = Math.hypot(s.vx, s.vz) || 1, p = f === w.me ? 1.2 : 5; f.vx += s.vx / v * p; f.vz += s.vz / v * p; if (f !== w.me) { f.push = 0.25; if (f.grounded) f.vy = 2.6; f.grounded = false; } }
          w.ev.push({ t: 'hit', c: f, by: s.by, x: s.x, y: s.y, z: s.z }); if (f.hp <= 0.01) { f.dead = 3; f.outs++; s.by.pops++; w.ev.push({ t: 'pop', c: f, by: s.by, x: f.x, y: f.y + 0.9, z: f.z }); splat(w, f.x, f.y + 0.1, f.z, 3.6, s.team, false, s.by); } else splat(w, f.x, f.y + 0.05, f.z, 1, s.team, false, s.by); break; }
        if (!hit && inside(w.A, s.x, s.y, s.z)) { let a = 0, b = 1; for (let n = 0; n < 7; n++) { const m = (a + b) / 2; if (inside(w.A, px + (s.x - px) * m, py + (s.y - py) * m, pz + (s.z - pz) * m)) b = m; else a = m; } hit = true; splat(w, px + (s.x - px) * a, py + (s.y - py) * a, pz + (s.z - pz) * a, s.r, s.team, false, s.by); }
      }
      if (!hit && s.life < 4) keep.push(s);
    } if (on || w.phase === 'count') w.shots = keep;
  }
  const share = (w) => [0, w.n[1] / w.A.total, w.n[2] / w.A.total];
  const SIM = { HX, HZ, PAV, CELL, R, RANGE, SPEED, LENGTH, make, brain, route, step, share, cast, inside, topAt, teamAt, splat, MUZZLE }; root.SIM = SIM; if (typeof module !== 'undefined') module.exports = SIM;
})(typeof window !== 'undefined' ? window : globalThis);
