// 규칙만 있는 파일(화면 없음). 단위 m, 위가 +y. 팀 1 = 나(노랑), 2 = 상대(보라)
(function (root) {
  const HX = 18, HZ = 24, WALLH = 5, CELL = 0.4, R = 0.42, STEP = 0.36, PAV = 5.4, ROOF = 40, LIM = 940, G = 21, JUMP = 8, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---- 맵: 반쪽을 적고 180도 돌려 맞은편을 만든다. half = [x0,z0,x1,z1,높이,종류], ramps = [x0,z0,x1,z1,z0쪽 높이,z1쪽 높이], pads = 아이템 자리(이것도 돌려서 두 배) ----
  const MAPS = [
    { id: 'yard', name: '달빛 마당', half: [[6.5, 3.5, 10, 5, 1.1], [-12, 6, -10, 11, 2.6], [-8.5, 12.5, -4, 14, 1.1], [6, 11, 11, 13, 1.1], [11, 11, 13, 13, 2.2], [13.5, 2, 15, 6, 1.1], [-3, 20.8, 3, 22, 1.1], [-16, 16, -13.5, 18.5, 1.1]], ramps: [[-2, 3, 2, 8, 2, 0]], pads: [[-15, 3], [9, 16]], mid: true },
    { id: 'market', name: '도깨비 시장', half: [[-1.5, 5.5, 5, 7.6, 2.6, 'stall'], [-11.5, 3, -9.4, 9.5, 2.6, 'stall'], [8.5, 10.5, 15, 12.6, 2.6, 'stall'], [-8.5, 13.4, -2, 15.5, 2.6, 'stall'], [-3.6, 8.4, -1.8, 10.2, 0.9, 'drum'], [15.2, 1.6, 17, 3.4, 0.9, 'drum'], [5.4, 14, 7.2, 15.8, 0.9, 'drum'], [-16, 14, -14.2, 16.2, 1.1], [7.5, 1, 9.2, 3.6, 1.1]], ramps: [], pads: [[-14.5, 6], [4, 11], [12, 7]] },
    { id: 'snow', name: '눈 내린 절터', half: [[10.5, -4.5, 18, 4.5, 2], [-7.5, 8.5, -5.5, 13.5, 2.6], [2.5, 10.5, 7, 12.2, 1.1], [-1.2, 15.8, 1.2, 17.2, 1.1], [-15.5, 15, -12, 16.8, 1.1], [9.5, 17.2, 12, 19.2, 1.1]], ramps: [[12, 4.5, 16.5, 9.5, 2, 0], [12, -9.5, 16.5, -4.5, 0, 2]], pads: [[14, 0], [-10, 12], [4, 14]], ice: [-6, -7, 6, 7], tower: 1.3 }];
  function buildArena(id = 0) {
    const S = [], F = [], M = MAPS[id], roofs = [];
    const box = (x0, z0, x1, z1, h, o = {}) => S.push({ x0, z0, x1, z1, h0: h, h1: h, ...o });
    const ramp = (x0, z0, x1, z1, h0, h1) => S.push({ x0, z0, x1, z1, h0, h1, ramp: true }); // h0 = z0쪽 높이
    box(-HX - 1, -HZ - 1, HX + 1, -HZ, WALLH, { wall: 'z1' }); box(-HX - 1, HZ, HX + 1, HZ + 1, WALLH, { wall: 'z0' });
    box(-HX - 1, -HZ, -HX, HZ, WALLH, { wall: 'x1' }); box(HX, -HZ, HX + 1, HZ, WALLH, { wall: 'x0' });
    if (M.mid) { box(-4, -3, 4, 3, 2); for (const [x, z] of [[3.5, 2.5], [-3.94, 2.5], [3.5, -2.94], [-3.94, -2.94]]) box(x, z, x + 0.44, z + 0.44, PAV, { post: true }); roofs.push({ x0: -5.6, z0: -4.6, x1: 5.6, z1: 4.6, y0: PAV, y1: PAV + 2, id: ROOF }); } // 가운데 정자와 기둥
    if (M.tower) box(-M.tower, -M.tower, M.tower, M.tower, 5, { post: true, tower: true });
    for (const [a, b, c, d, h, kind] of M.half) { box(a, b, c, d, h, { kind }); box(-c, -d, -a, -b, h, { kind }); }
    for (const [a, b, c, d, h0, h1] of M.ramps) { ramp(a, b, c, d, h0, h1); ramp(-c, -d, -a, -b, h1, h0); }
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
    if (M.mid) F[face([-4, PAV, -3], [1, 0, 0], [0, 0, 1], 8, 6, -1)].roof = true; // 정자 천장
    // 점수 칸: 위를 보는 면만 센다. 물체에 깔린 바닥은 뺀다
    let total = 0;
    for (const f of F) if (f.up) {
      f.nx = Math.ceil(f.w / CELL - 1e-6); f.ny = Math.ceil(f.h / CELL - 1e-6); f.g = new Uint8Array(f.nx * f.ny); f.ok = new Uint8Array(f.nx * f.ny);
      for (let j = 0; j < f.ny; j++) for (let i = 0; i < f.nx; i++) { const x = f.o[0] + (i + 0.5) * CELL, z = f.o[2] + f.v[2] * (j + 0.5) * CELL; f.ok[j * f.nx + i] = !f.noScore && (f.solid >= 0 || !S.some((s) => x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1)) ? 1 : 0; total += f.ok[j * f.nx + i]; }
    }
    // 상자마다 둘러싼 마당 칸: 이 칸이 모두 한 편 것이면 상자 위도 따라온다
    const f = F[floor], near = S.map((s) => { const c = []; if (s.wall || s.post) return c; for (let j = 0; j < f.ny; j++) for (let i = 0; i < f.nx; i++) { const x = f.o[0] + (i + 0.5) * CELL, z = f.o[2] - (j + 0.5) * CELL, k = j * f.nx + i; if (f.ok[k] && x > s.x0 - CELL && x < s.x1 + CELL && z > s.z0 - CELL && z < s.z1 + CELL) c.push(k); } return c; });
    return { S, F, floor, total, id, M, roofs, near };
  }
  const topAt = (s, z) => s.h0 === s.h1 ? s.h0 : s.h0 + (s.h1 - s.h0) * clamp((z - s.z0) / (s.z1 - s.z0), 0, 1);
  const inside = (A, x, y, z, pad = 0) => { if (y < pad) return true; for (const r of A.roofs) if (y > r.y0 - pad && y < r.y1 && x > r.x0 - pad && x < r.x1 + pad && z > r.z0 - pad && z < r.z1 + pad) return true; for (const s of A.S) if (x > s.x0 - pad && x < s.x1 + pad && z > s.z0 - pad && z < s.z1 + pad && (s.wall || y < topAt(s, z) + pad)) return true; return Math.abs(x) > HX || Math.abs(z) > HZ; };
  // 앞으로 나아가다 처음 닿는 거리(없으면 max)
  function cast(A, o, d, max, pad = 0, st = 0.2) { for (let t = st; t < max; t += st) if (inside(A, o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t, pad)) { let a = t - st, b = t; for (let i = 0; i < 8; i++) { const m = (a + b) / 2; if (inside(A, o[0] + d[0] * m, o[1] + d[1] * m, o[2] + d[2] * m, pad)) b = m; else a = m; } return a; } return max; }
  function ground(A, x, z, feet) { let y = 0, f = A.floor; for (const s of A.S) if (x > s.x0 - 0.15 && x < s.x1 + 0.15 && z > s.z0 - 0.15 && z < s.z1 + 0.15) { const t = topAt(s, z); if (t <= feet + STEP && t > y) { y = t; f = s.top; } } return { y, f }; }
  function teamAt(A, fi, x, y, z) { const f = A.F[fi], a = x - f.o[0], b = (y - f.o[1]) * f.v[1] + (z - f.o[2]) * f.v[2], i = Math.floor(a / CELL), j = Math.floor(b / CELL); return i < 0 || j < 0 || i >= f.nx || j >= f.ny ? 0 : f.g[j * f.nx + i]; }

  // ---- 물감 한 방울이 닿은 자리 ----
  function splat(w, x, y, z, r, team, dry, by) { // dry: 장식 방울. 점수와 헷갈리지 않게 벽에만 묻는다
    const e = { t: 'splat', x, y, z, r, team, faces: [] };
    w.A.F.forEach((f, k) => {
      const px = x - f.o[0], py = y - f.o[1], pz = z - f.o[2], d = px * f.n[0] + py * f.n[1] + pz * f.n[2]; if (d < -0.2 || d > r * 0.75) return;
      const rr = Math.sqrt(r * r - d * d), a = px * f.u[0] + py * f.u[1] + pz * f.u[2], b = px * f.v[0] + py * f.v[1] + pz * f.v[2]; if (a < -rr || b < -rr || a > f.w + rr || b > f.h + rr) return;
      if (dry && f.up) return; e.faces.push([k, a, b, rr * 1.27]); if (!f.up) return; // 1.27: 보이는 얼룩의 몸통이 셈하는 동그라미와 같아지는 값(색시험.py)
      const q = rr * 0.92; for (let j = Math.max(0, Math.floor((b - q) / CELL)); j <= Math.min(f.ny - 1, (b + q) / CELL); j++) for (let i = Math.max(0, Math.floor((a - q) / CELL)); i <= Math.min(f.nx - 1, (a + q) / CELL); i++) if (Math.hypot((i + 0.5) * CELL - a, (j + 0.5) * CELL - b) < q) { const c = j * f.nx + i, o = f.g[c]; if (o === team) continue; f.g[c] = team; if (f.ok[c]) { if (o) w.n[o]--; w.n[team]++; if (by) { by.paint++; by.power = Math.min(1, by.power + 0.0011); } if (k === w.A.floor) { w.dirty[team].push(c); w.own[c] = by ? w.units.indexOf(by) + 1 : 0; } } }
    });
    if (e.faces.length) w.ev.push(e);
  }

  // ---- 땅따먹기: 우리 물감(과 담·상자)으로 빙 둘러싸인 땅은 통째로 우리 것이 된다. 단, 너무 넓거나(LIM칸) 안에 상대가 서 있으면 안 된다 ----
  const cellOf = (f, c) => Math.floor((f.o[2] - c.z) / CELL) * f.nx + Math.floor((c.x - f.o[0]) / CELL);
  const next = (nx, N, c) => { const X = c % nx; return [X > 0 ? c - 1 : -1, X < nx - 1 ? c + 1 : -1, c - nx, c + nx < N ? c + nx : -1]; };
  function close(w) {
    const A = w.A, f = A.F[A.floor], g = f.g, ok = f.ok, nx = f.nx, N = g.length; for (const t of [1, 2]) {
      const D = w.dirty[t], H = w.hold[t]; if (!D.length && !H.length) continue; w.dirty[t] = []; w.hold[t] = []; // hold: 안에 상대가 있어 미뤄 둔 고리의 둘레
      const seen = new Uint8Array(N), wide = [], free = (c) => ok[c] && g[c] !== t, foes = new Set(), on = []; // seen: 살펴본 칸, wide: 한도를 넘는 땅
      for (const u of w.units) if (u.team !== t && !u.dead) { const c = cellOf(f, u); if (foes.has(c)) continue; if (ok[c] && g[c] === t) { on.push(c); let q = [c]; const S = new Set(q); for (let d = 0; d < 5; d++) { const p = []; for (const k of q) for (const e of next(nx, N, k)) if (e >= 0 && ok[e] && !S.has(e)) { S.add(e); if (g[e] === t) p.push(e); else foes.add(e); } q = p; } continue; } const K = [c], S = new Set(K); foes.add(c); if (!ok[c]) for (let k = 0; k < K.length; k++) for (const e of next(nx, N, K[k])) if (e >= 0 && !S.has(e)) { S.add(e); if (ok[e]) foes.add(e); else K.push(e); } } // 상대가 지키는 땅: 서 있는 땅, 상자·단·비탈 위면 그 덩어리에 맞닿은 땅, 우리 물감 위면 2m 안의 땅
      for (const s of [...D, ...H]) { if (g[s] !== t) continue; for (const n of next(nx, N, s)) {
        if (n < 0 || !free(n) || seen[n]) continue;
        const q = [n], by = w.units[w.own[s] - 1]; seen[n] = 1; for (let k = 0; k < q.length; k++) for (const e of next(nx, N, q[k])) if (e >= 0 && free(e) && !seen[e]) { seen[e] = 1; q.push(e); }
        if (q.length > LIM) { wide.push(q); continue; }
        const Q = new Set(q), hole = (c) => { const S = new Set([c]), p = [c]; for (let k = 0; k < p.length; k++) { const X = p[k] % nx; if (!X || X === nx - 1 || p[k] < nx || p[k] >= N - nx) return false; for (const e of next(nx, N, p[k])) if (!S.has(e) && !Q.has(e)) { S.add(e); p.push(e); } } return true; }; // 그 땅에 빙 둘러싸인 섬(우리 물감) 위의 상대도 안에 있는 것
        if (q.some((c) => foes.has(c)) || on.some(hole)) { for (const c of q) for (const e of next(nx, N, c)) if (e >= 0 && ok[e] && g[e] === t) w.hold[t].push(e); if (q.length > 38) w.ev.push({ t: 'guard', team: t, by }); continue; } // 안의 상대가 나가거나 터지면 그때 먹는다
        let area = 0; const put = (F2, c) => { const o = F2.g[c]; if (o === t || !F2.ok[c]) return; if (o) w.n[o]--; F2.g[c] = t; w.n[t]++; area++; }; for (const c of q) { put(f, c); w.own[c] = w.own[s]; }
        const tops = []; if (q.length > 38) A.near.forEach((c, i) => { const F2 = A.F[A.S[i].top]; if (c.length && c.every((k) => g[k] === t) && F2.g.some((v, k) => F2.ok[k] && v !== t)) { for (let k = 0; k < F2.g.length; k++) put(F2, k); tops.push(A.S[i].top); } });
        const x = f.o[0] + (s % nx + 0.5) * CELL, z = f.o[2] - (Math.floor(s / nx) + 0.5) * CELL; area *= CELL * CELL; if (by) { by.paint += q.length; if (q.length > 38) { by.caps++; by.land += area; by.power = Math.min(1, by.power + 0.12); } } w.ev.push({ t: 'cap', team: t, by, cells: q, tops, x, z, area, big: q.length > 38 });
      } }
      if (wide.length > 1) { // 방금 칠한 칸이 없었다면 이어져 있었을 넓은 땅 둘 = 너무 넓은 고리를 지금 막 닫았다
        const [a, b] = wide.sort((p, q) => p.length - q.length), was = new Set(D), S = new Uint8Array(N), q = [a[0]]; S[a[0]] = 1; for (let k = 0; k < q.length; k++) for (const e of next(nx, N, q[k])) if (e >= 0 && !S[e] && (free(e) || (ok[e] && was.has(e)))) { S[e] = 1; q.push(e); }
        if (S[b[0]]) w.ev.push({ t: 'wide', team: t, by: w.units[w.own[D[D.length - 1]] - 1] }); }
    } }

  // ---- 몸 움직임(나와 연습 상대가 같이 쓴다) ----
  function body(w, c, vx, vz, jump, dt) {
    const A = w.A, own = c.on === c.team, foe = c.on && !own, sp = c.grounded ? (own ? 1.3 : foe ? 0.6 : 1) : 1, I = A.M.ice, k = 1 - Math.exp(-(c.push > 0 ? 4 : !c.grounded ? 6 : I && !c.on && c.y < 0.1 && c.x > I[0] && c.x < I[2] && c.z > I[1] && c.z < I[3] ? 1.8 : 18) * dt); // 얼음은 물감이 없으면 미끄럽다
    if (c.dash > 0) { c.dash -= dt; c.vx = c.dx * 24; c.vz = c.dz * 24; } c.push = Math.max(0, (c.push || 0) - dt);
    c.vx += (vx * sp - c.vx) * k; c.vz += (vz * sp - c.vz) * k; c.air = c.grounded ? 0 : c.air + dt; c.want = jump ? 0.12 : Math.max(0, c.want - dt);
    if (c.want > 0 && c.air < 0.1 && c.vy <= 0.01) { c.vy = JUMP * CHARS[c.ch].jump; c.grounded = false; c.air = 1; c.want = 0; w.ev.push({ t: 'jump', c }); }
    c.x += c.vx * dt; c.z += c.vz * dt;
    for (let n = 0; n < 2; n++) for (const s of A.S) { const nx = clamp(c.x, s.x0, s.x1), nz = clamp(c.z, s.z0, s.z1), dx = c.x - nx, dz = c.z - nz, d = Math.hypot(dx, dz); if (d >= R || (!s.wall && c.y >= topAt(s, nz) - STEP)) continue; if (d > 1e-6) { c.x = nx + dx / d * R; c.z = nz + dz / d * R; } else { const m = [c.x - s.x0, s.x1 - c.x, c.z - s.z0, s.z1 - c.z], i = m.indexOf(Math.min(...m)); if (i < 2) c.x = i ? s.x1 + R : s.x0 - R; else c.z = i > 2 ? s.z1 + R : s.z0 - R; } }
    c.x = clamp(c.x, -HX + R, HX - R); c.z = clamp(c.z, -HZ + R, HZ - R);
    const was = c.y, gr = ground(A, c.x, c.z, c.y); c.vy -= G * dt; c.y += c.vy * dt; if (A.M.mid && c.vy > 0 && c.y > PAV - 1.9 && c.y < PAV && Math.abs(c.x) < 5.6 && Math.abs(c.z) < 4.6) { c.y = PAV - 1.9; c.vy = 0; } // 정자 천장
    if (c.y <= gr.y || (c.grounded && c.vy <= 0 && was - gr.y < 0.3)) { if (!c.grounded && c.vy < -4) w.ev.push({ t: 'land', c, v: -c.vy }); const drum = A.F[gr.f].solid >= 0 && A.S[A.F[gr.f].solid].kind === 'drum' && c.vy < -1; c.y = gr.y; c.vy = drum ? 13.5 : 0; c.grounded = !drum; if (drum) { c.air = 1; w.ev.push({ t: 'drum', c }); } if (c.slam) { c.slam = 0; boom(w, c.x, c.y + 0.1, c.z, 3.6, c, 4); } } else c.grounded = false;
    c.on = c.grounded ? teamAt(A, gr.f, c.x, c.y, c.z) : 0;
  }
  const mk = (team, x, z) => ({ team, x, y: 0, z, vx: 0, vy: 0, vz: 0, yaw: team === 1 ? Math.PI : 0, air: 0, want: 0, grounded: true, on: 0, cool: 0, max: 4, hp: 4, dead: 0, hurt: 0, safe: 0, calm: 9, paint: 0, pops: 0, outs: 0, caps: 0, land: 0, power: 0, ink: 1, dry: false, rest: 9, dash: 0, dx: 0, dz: 0, slam: 0, trail: 0, fx: { shoe: 0, hat: 0, club: 0 }, ch: 0, speed: 6.4, rate: 0.17, size: 0.6, skill: 1 });

  // ---- 도깨비 여섯: 곱하는 값(빠르기·맷집·쏘는 간격·물감 크기·닿는 거리·흩어짐·점프), pel = 한 번에 나가는 방울, act = 재주 ----
  const CHARS = [
    { id: 'goblin', name: '외뿔이', speed: 1, hp: 1, rate: 1, size: 1, range: 1, spread: 1, jump: 1, pel: 1, act: 'bang', skill: '뚝딱 폭탄', how: '겨눈 곳에 큰 물감 덩이를 던져요', like: '고루 잘해서 처음 하기 좋아요' },
    { id: 'fox', name: '구미호', speed: 1.13, hp: 0.78, rate: 1, size: 0.92, range: 0.95, spread: 1, jump: 1.05, pel: 1, act: 'dash', skill: '여우 달리기', how: '앞으로 휙 달리며 굵은 선을 그어요', like: '가장 빠르지만 맷집이 약해요' },
    { id: 'tiger', name: '백호', speed: 0.92, hp: 1.35, rate: 2.8, size: 0.95, range: 0.78, spread: 1, jump: 1, pel: 3, act: 'roar', skill: '으르렁', how: '여덟 갈래로 물감을 뿜고 상대를 밀어내요', like: '세 갈래로 쏘고 튼튼해요' },
    { id: 'rabbit', name: '달토끼', speed: 1.04, hp: 0.9, rate: 1.05, size: 1, range: 1, spread: 1, jump: 1.28, pel: 1, act: 'slam', skill: '달 방아', how: '높이 뛰어올라 쿵 내려찍어요', like: '아주 높이 뛰어요' },
    { id: 'haetae', name: '해태', speed: 0.95, hp: 1.2, rate: 1.12, size: 1.14, range: 0.92, spread: 1, jump: 1, pel: 1, act: 'ring', skill: '둥근 담', how: '둘레에 동그라미를 그려 땅을 먹어요', like: '물감이 굵고 듬직해요' },
    { id: 'reaper', name: '꼬마 저승사자', speed: 1, hp: 0.9, rate: 1.12, size: 0.94, range: 1.4, spread: 0.3, jump: 1, pel: 1, act: 'line', skill: '붉은 실', how: '앞으로 길고 곧은 선을 한 번에 그어요', like: '멀리, 똑바로 쏴요' }];
  // 재주와 아이템이 그리는 물감은 조금씩 늦춰 차례로 떨어뜨린다
  const later = (w, d, x, z, r, c, y = c.y) => { const g = ground(w.A, x, z, y + 0.3); if (Math.abs(x) < HX && Math.abs(z) < HZ && !inside(w.A, x, g.y + 0.3, z)) w.soon.push({ at: w.t + d, x, y: g.y + 0.05, z, r, c }); };
  function harm(w, f, by, n, vx, vz, p) { // 맞음: 밀려나고, 맷집이 다하면 터진다
    if (f.dead || f.safe > 0) return false; f.hp -= n; f.hurt = 0.15; f.calm = 0; const v = Math.hypot(vx, vz) || 1; f.vx += vx / v * p; f.vz += vz / v * p; if (f !== w.me || p > 5) { f.push = 0.25; if (f.grounded) f.vy = 2.6; f.grounded = false; }
    w.ev.push({ t: 'hit', c: f, by, x: f.x, y: f.y + 0.9, z: f.z }); if (f.hp > 0.01) return false; f.dead = 3; f.outs++; f.dash = f.slam = 0; by.pops++; w.ev.push({ t: 'pop', c: f, by, x: f.x, y: f.y + 0.9, z: f.z }); splat(w, f.x, f.y + 0.1, f.z, 2.6, by.team, false, by); return true; }
  const around = (w, x, y, z, r, c, n, p) => { for (const f of w.units) if (f.team !== c.team && Math.hypot(f.x - x, f.z - z) < r && Math.abs(f.y - y) < 2.5) harm(w, f, c, n, f.x - x, f.z - z, p); };
  function boom(w, x, y, z, r, c, n) { splat(w, x, y, z, r, c.team, false, c); w.ev.push({ t: 'boom', x, y, z, r, c }); if (n) around(w, x, y, z, r, c, n, 7); }
  function skill(w, c, aim) {
    const k = CHARS[c.ch].act, s = Math.sin(c.yaw), q = Math.cos(c.yaw); c.power = 0; w.ev.push({ t: 'skill', c, act: k }); // c.yaw는 act()가 겨눈 쪽으로 돌려 놓았다
    if (k === 'bang') { shoot(w, c, [c.x, c.y + 1.4, c.z], aim, 0, 1); Object.assign(w.shots[w.shots.length - 1], { boom: 3.3, r: 0.6, drip: 9 }); }
    else if (k === 'dash') Object.assign(c, { dash: 0.55, dx: s, dz: q, trail: 0 });
    else if (k === 'roar') { for (let a = 0; a < 8; a++) { const X = Math.sin(c.yaw + a * Math.PI / 4), Z = Math.cos(c.yaw + a * Math.PI / 4), D = cast(w.A, [c.x, c.y + 0.6, c.z], [X, 0, Z], 8, 0.1); for (let d = 0.8; d < D; d += 0.8) later(w, d * 0.04, c.x + X * d, c.z + Z * d, 0.8, c); } around(w, c.x, c.y, c.z, 6, c, 2, 14); }
    else if (k === 'slam') { c.slam = 1; c.vy = 13; c.grounded = false; c.air = 1; }
    else if (k === 'ring') for (let a = 0; a < 34; a++) later(w, a * 0.014, c.x + Math.sin(c.yaw + a / 34 * 2 * Math.PI) * 4.6, c.z + Math.cos(c.yaw + a / 34 * 2 * Math.PI) * 4.6, 0.8, c);
    else { const D = cast(w.A, [c.x, c.y + 0.6, c.z], [s, 0, q], 22, 0.1); for (let d = 0.5; d < D; d += 0.8) later(w, d * 0.022, c.x + s * d, c.z + q * d, 0.85, c); for (const f of w.units) if (f.team !== c.team) { const X = f.x - c.x, Z = f.z - c.z, a = X * s + Z * q; if (a > 0 && a < D && Math.abs(X * q - Z * s) < 1.1) harm(w, f, c, 3, s, q, 6); } }
  }
  // ---- 아이템: 정해진 자리에 떠 있고, 지나가면 바로 쓴다 ----
  const ITEMS = [{ id: 'gourd', name: '박', how: '펑! 둘레가 우리 색으로' }, { id: 'shoe', name: '짚신', how: '빨라지고 발자국이 선이 돼요', time: 8 }, { id: 'hat', name: '도깨비감투', how: '상대 눈에 안 보여요', time: 8 }, { id: 'club', name: '요술 방망이', how: '물감이 두 배로 커져요', time: 7 }];
  function items(w, dt) { for (const p of w.pads) { if (p.kind < 0) { if ((p.wait -= dt) <= 0) { p.kind = Math.floor(w.rnd() * ITEMS.length); w.ev.push({ t: 'item', p }); } continue; }
    for (const c of w.units) if (!c.dead && Math.hypot(c.x - p.x, c.z - p.z) < 1.1 && Math.abs(c.y - p.y) < 1.4) { const k = ITEMS[p.kind]; if (k.time) c.fx[k.id] = k.time; else boom(w, c.x, c.y + 0.1, c.z, 3.8, c, 0); w.ev.push({ t: 'pick', c, kind: p.kind, p }); p.kind = -1; p.wait = 11; break; } } }


  // 총구에서 목표 점으로 포물선을 그려 던진다. 멀면 닿는 데까지만
  const SPEED = 46, FALL = 16, RANGE = 19;
  function shoot(w, c, from, to, spread = 0.35, far = 0, turn = 0) {
    const H = CHARS[c.ch]; if (turn) { const X = to[0] - from[0], Z = to[2] - from[2], s = Math.sin(turn), q = Math.cos(turn); to = [from[0] + X * q + Z * s, to[1], from[2] + Z * q - X * s]; } spread *= H.spread;
    let dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2]; const D = Math.hypot(dx, dy, dz) || 1, k = Math.min(1, RANGE * (far || H.range) / D), t = D * k / SPEED, j = () => (w.rnd() - 0.5) * spread * D * k * 0.09;
    dx = dx * k + j(); dy = dy * k + j(); dz = dz * k + j();
    w.shots.push({ team: c.team, by: c, x: from[0], y: from[1], z: from[2], vx: dx / t, vy: dy / t + FALL * t / 2, vz: dz / t, r: (c.size + w.rnd() * 0.25) * (c.fx.club > 0 ? 1.7 : 1), n: c.fx.club > 0 ? 2 : 1, drip: 1.5 + w.rnd() * 3, life: 0 });
  }
  const MUZZLE = (c) => { const s = Math.sin(c.yaw), k = Math.cos(c.yaw); return [c.x + s * 0.75 - k * 0.32, c.y + 1.02, c.z + k * 0.75 + s * 0.32]; };

  // ---- 길 찾기: 0.6m 칸마다 설 수 있는 높이를 적어 두고, 걸어 오르거나 뛰어내릴 수 있는 칸으로만 잇는다 ----
  const GC = 0.6, GX = Math.round(2 * HX / GC), GZ = Math.round(2 * HZ / GC), gi = (x, z) => clamp(Math.floor((z + HZ) / GC), 0, GZ - 1) * GX + clamp(Math.floor((x + HX) / GC), 0, GX - 1), gx = (i) => (i % GX + 0.5) * GC - HX, gz = (i) => (Math.floor(i / GX) + 0.5) * GC - HZ;
  function navGrid(A) { const h = new Float32Array(GX * GZ); for (let i = 0; i < h.length; i++) { const x = gx(i), z = gz(i); for (const s of A.S) { const nx = clamp(x, s.x0, s.x1), nz = clamp(z, s.z0, s.z1); if (Math.hypot(x - nx, z - nz) < R) h[i] = Math.max(h[i], s.wall || s.post ? 99 : topAt(s, nz)); } } return h; }
  const AWAY = []; for (let z = -5; z <= 5; z++) for (let x = -5; x <= 5; x++) if (x || z) AWAY.push([Math.hypot(x, z), z * GX + x]); AWAY.sort((a, b) => a[0] - b[0]); AWAY.forEach((v, i) => { AWAY[i] = v[1]; }); // 가까운 칸부터
  function route(w, c, tx, tz) { // 목표에서 거꾸로 퍼져 나가 내 칸에 닿으면 그 길을 돌려준다
    const h = w.nav, a0 = gi(c.x, c.z), near = (d) => { const p = a0 + d; return h[p] < 90 && Math.abs(h[p] - c.y) < STEP && Math.abs(gx(p) - gx(a0)) < 4; }, a = h[a0] > 90 ? a0 + (AWAY.find(near) || 0) : a0, b = gi(tx, tz), from = new Int32Array(h.length).fill(-1), q = [b]; from[b] = b; if (h[b] > 90) return null;
    for (let k = 0; k < q.length && from[a] < 0; k++) { const i = q[k], X = i % GX, Z = (i / GX) | 0; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const x = X + dx, z = Z + dz, n = z * GX + x; if ((!dx && !dz) || x < 0 || z < 0 || x >= GX || z >= GZ || from[n] >= 0 || h[n] > 90 || h[i] > h[n] + STEP - 0.04) continue; if (dx && dz && (h[Z * GX + x] > h[n] + STEP || h[z * GX + X] > h[n] + STEP)) continue; from[n] = i; q.push(n); } }
    if (from[a] < 0) return null; const p = []; for (let i = a; i !== b && p.length < 300; i = from[i]) p.push(from[i]); if (a !== a0) p.unshift(a); // 담에 붙어 막힌 칸이면 옆 칸부터
    return p;
  }
  // ---- 컴퓨터 도깨비의 머리: 덜 칠한 곳으로 가며 칠하고, 상대가 보이면 겨눠 쏜다 ----
  function brain(w, c, dt) {
    const o = { mx: 0, mz: 0, jump: false, fire: true, yaw: c.yaw, aim: [0, 0, 0] }, b = c.b || (c.b = { see: 0, foe: null, seen: 0, path: null, t: 0, side: 1, sweep: w.rnd() * 6, sx: 0, sz: 0, st: 0 });
    if ((b.see -= dt) < 0) { b.see = 0.15; const was = b.foe; b.foe = null; let best = 13.5; for (const f of w.units) { if (f.team === c.team || f.dead || f.safe > 0 || f.fx.hat > 0) continue; const dx = f.x - c.x, dy = f.y - c.y, dz = f.z - c.z, d = Math.hypot(dx, dz) + (f === was ? -2 : 0); if (d < best) { const D = Math.hypot(dx, dy, dz) || 1; if (cast(w.A, [c.x, c.y + 1.1, c.z], [dx / D, dy / D, dz / D], D, 0, 0.35) >= D - 0.5) { best = d; b.foe = f; } } } if (b.foe !== was) b.seen = 0; if (w.rnd() < 0.08) b.side = -b.side; }
    if ((b.t -= dt) < 0 || !b.path || !b.path.length) { // 네모를 하나 골라 모서리를 차례로 돌며 선을 긋는다. 아이템이 가까우면 먼저 줍는다
      let g = null; const pad = w.pads.find((p) => p.kind >= 0 && Math.hypot(p.x - c.x, p.z - c.z) < 11); if (pad && b.want !== pad) { b.want = pad; g = [pad.x, pad.z]; } else if (b.t > -5 && b.loop && b.loop.length) g = b.loop.shift();
      else { let best = -1e9; b.want = null; for (let k = 0; k < 12; k++) { const x = (w.rnd() - 0.5) * 2 * (HX - 4), z = (w.rnd() - 0.5) * 2 * (HZ - 4), X = 2.6 + w.rnd() * 2.4, Z = 2.6 + w.rnd() * 2.4; let v = 0; for (let n = 0; n < 9; n++) { const px = clamp(x + (n % 3 - 1) * X * 0.7, -HX + 0.1, HX - 0.1), pz = clamp(z + ((n / 3 | 0) - 1) * Z * 0.7, -HZ + 0.1, HZ - 0.1), gr = ground(w.A, px, pz, 3), t = teamAt(w.A, gr.f, px, gr.y, pz); v += t === c.team ? 0 : t ? 1.3 : 1; }
          v = v * 2 - Math.hypot(x - c.x, z - c.z) * 0.45; for (const m of w.units) if (m !== c && m.team === c.team && Math.hypot(m.x - x, m.z - z) < 6) v -= 4; if (v <= best) continue; best = v; const q = [[x - X, z - Z], [x + X, z - Z], [x + X, z + Z], [x - X, z + Z]].map(([a, e]) => [clamp(a, -HX + 0.8, HX - 0.8), clamp(e, -HZ + 0.8, HZ - 0.8)]), n = q.reduce((m, p, i) => Math.hypot(p[0] - c.x, p[1] - c.z) < Math.hypot(q[m][0] - c.x, q[m][1] - c.z) ? i : m, 0); if (w.rnd() < 0.5) { b.loop = [0, 1, 2, 3, 4].map((i) => q[(n + i) % 4]); } else b.loop = [0, 3, 2, 1, 0].map((i) => q[(n + i) % 4]); }
        g = b.loop.shift(); }
      if (w.nav[gi(g[0], g[1])] > 90 || (w.nav[gi(g[0], g[1])] > 0.05 && w.nav[gi(g[0], g[1])] < 1.95)) g = null; b.path = g && route(w, c, g[0], g[1]); b.t = 3 + w.rnd() * 2; }
    let dx = 0, dz = 0; if (b.path && b.path.length) { while (b.path.length > 1 && Math.hypot(gx(b.path[0]) - c.x, gz(b.path[0]) - c.z) < 0.75) b.path.shift(); dx = gx(b.path[0]) - c.x; dz = gz(b.path[0]) - c.z; if (Math.hypot(dx, dz) < 0.6) b.path = null; }
    const f = b.foe; if (f) {
      b.seen += dt; const ex = f.x - c.x, ez = f.z - c.z, d = Math.hypot(ex, ez) || 1, er = (0.35 + d * 0.06) / c.skill * (1 + Math.max(0, 1 - b.seen)), T = d / SPEED; b.sweep += dt * 5; o.aim = [f.x + f.vx * T + Math.sin(b.sweep) * er, f.y + 0.9 + Math.sin(b.sweep * 1.7) * er * 0.4, f.z + f.vz * T + Math.cos(b.sweep * 1.3) * er]; o.fire = b.seen > 0.3 / c.skill;
      const go = d > 8.5 ? 1 : d < 5 ? -1 : 0, sx = -ez / d * b.side + ex / d * go, sz = ex / d * b.side + ez / d * go; if (go < 1 || !b.path) { const nx = c.x + sx * 0.9, nz = c.z + sz * 0.9; if (Math.abs(nx) < HX - 0.6 && Math.abs(nz) < HZ - 0.6 && Math.abs(w.nav[gi(nx, nz)] - c.y) < 0.5) { dx = sx; dz = sz; } else b.side = -b.side; }
    } else { b.sweep += dt * 3.2; const h = Math.hypot(dx, dz) > 0.1 ? Math.atan2(dx, dz) : c.yaw, a = h + Math.sin(b.sweep) * 0.12, q = 2.6 + Math.sin(b.sweep * 0.61) * 0.5; o.aim = [c.x + Math.sin(a) * q, c.y, c.z + Math.cos(a) * q]; }
    const l = Math.hypot(dx, dz); if (l > 0.05) { o.mx = dx / l; o.mz = dz / l; }
    b.st = l > 0.05 && Math.hypot(c.x - b.sx, c.z - b.sz) < 1.2 * dt ? b.st + dt : 0; b.sx = c.x; b.sz = c.z; if (b.st > 0.35) { b.st = 0; o.jump = true; b.path = null; b.side = -b.side; }
    o.act = c.power >= 1 && (f ? b.seen > 0.5 : w.rnd() < dt * 0.35); o.yaw = Math.atan2(o.aim[0] - c.x, o.aim[2] - c.z); return o;
  }

  const LENGTH = 90, BASE = [[0, 15.5], [6.5, 19], [-6.5, 19]];
  function make(seed = 7, map = 0, me = 0) {
    let q = seed; const rnd = () => { q = (q * 1664525 + 1013904223) >>> 0; return q / 4294967296; }, A = buildArena(map), units = [1, 2].flatMap((t) => BASE.map(([x, z], i) => Object.assign(mk(t, t === 1 ? x : -x, t === 1 ? z : -z), { base: i })));
    const w = { map, dirty: [[], [], []], hold: [[], [], []], soon: [], capT: 0, pads: [...A.M.pads.flatMap(([x, z]) => [[x, z], [-x, -z]])].map(([x, z], i) => ({ x, z, y: ground(A, x, z, 9).y, kind: -1, wait: 5 + i * 1.5 })), A, own: new Uint8Array(A.F[A.floor].g.length), rnd, nav: navGrid(A), n: [0, 0, 0], ev: [], shots: [], t: 0, phase: 'count', wait: 3, left: LENGTH, units, me: units[0], foes: units.slice(3) };
    Object.assign(w.me, { max: 9, speed: 8, rate: 0.09, size: 0.66 }); for (const u of units.slice(1, 3)) Object.assign(u, { rate: 0.2, skill: 0.6 }); for (const f of w.foes) Object.assign(f, { rate: 0.127, skill: 0.49 }, [0, 0, { rate: 0.148, speed: 5.6 }][map]); // 난이도: test.js 자동 경기 표를 보고 맞춘 값
    { const rest = [0, 1, 2, 3, 4, 5].filter((i) => i !== me); for (let i = rest.length; i-- > 1;) { const j = Math.floor(rnd() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; } units.forEach((c, i) => { c.ch = i ? rest[i - 1] : me; const h = CHARS[c.ch]; c.hp = c.max = Math.round(c.max * h.hp); c.speed *= h.speed; c.rate *= h.rate; c.size *= h.size; }); }
    for (const c of units) splat(w, c.x, 0.05, c.z, 2.4, c.team); return w;
  }
  // 물감 통: 가득 차면 shots번 쏜다. 쏘기를 rest초(간격이 더 길면 그 간격) 멈추면 차오르고(fill초면 가득), 바닥나면 가득 찰 때까지 못 쏜다
  const INK = { shots: 40, rest: 0.35, fill: 2 };
  function act(w, c, inp, dt) {
    c.rest += dt; if (c.dry || c.rest > Math.max(INK.rest, c.rate + 0.05)) { c.ink = Math.min(1, c.ink + dt / INK.fill); if (c.dry && c.ink >= 1) { c.dry = false; w.ev.push({ t: 'full', c }); } }
    const go = c.speed * (c.fx.shoe > 0 ? 1.35 : 1); body(w, c, inp.mx * go, inp.mz * go, inp.jump, dt); c.cool -= dt; if (inp.act && c.power >= 1) { c.yaw = inp.yaw; skill(w, c, inp.aim); }
    if ((c.dash > 0 || c.fx.shoe > 0) && (c.trail -= Math.hypot(c.vx, c.vz) * dt) < 0) { c.trail = 0.6; const g = ground(w.A, c.x, c.z, c.y + 0.1); if (c.y - g.y < 1) splat(w, c.x, g.y + 0.05, c.z, c.dash > 0 ? 1.25 : 0.72, c.team, false, c); if (c.dash > 0) around(w, c.x, c.y, c.z, 1.3, c, 1, 9); }
    const m = Math.hypot(inp.mx, inp.mz), face = inp.fire ? inp.yaw : m > 0.1 ? Math.atan2(inp.mx, inp.mz) : c.yaw, da = Math.atan2(Math.sin(face - c.yaw), Math.cos(face - c.yaw)); c.yaw += da * (1 - Math.exp(-(inp.fire ? (c === w.me ? 30 : 11) : 12) * dt));
    if (inp.fire && !c.dry && c.cool <= 0 && Math.abs(da) < 0.6) { c.cool = Math.max(c.cool + c.rate, 0.05); const o = MUZZLE(c); const from = inside(w.A, ...o) ? [c.x, c.y + 1.1, c.z] : o, P = CHARS[c.ch].pel; for (let i = 0; i < P; i++) shoot(w, c, from, inp.aim, 0.35, 0, (i - (P - 1) / 2) * 0.13); w.ev.push({ t: 'shot', c }); c.rest = 0; c.ink -= CHARS[c.ch].rate / INK.shots; if (c.ink < 1e-6) { c.ink = 0; c.dry = true; w.ev.push({ t: 'dry', c }); } }
  }
  // in: mx, mz(카메라 기준으로 이미 돌린 방향, 길이 1 이하), jump, fire, yaw(조준 방향), aim[x,y,z]
  const IDLE = { mx: 0, mz: 0, jump: false, fire: false, yaw: 0, aim: [0, 0, 0] };
  function step(w, inp, dt) {
    const was = w.phase; w.t += dt; if (w.phase === 'count') { const a = Math.ceil(w.wait); w.wait -= dt; if (w.wait <= 0) { w.phase = 'play'; w.ev.push({ t: 'go' }); } else if (Math.ceil(w.wait) < a || !w.said) { w.said = 1; w.ev.push({ t: 'count', n: Math.ceil(w.wait) }); } }
    else if (w.phase === 'play') { const a = Math.ceil(w.left); w.left = Math.max(0, w.left - dt); if (Math.ceil(w.left) < a && w.left > 0 && w.left < 10) w.ev.push({ t: 'tick', n: Math.ceil(w.left) }); if (!w.left) { w.phase = 'over'; w.shots = []; w.ev.push({ t: 'over' }); } }
    const on = was === 'play' && w.phase === 'play';
    if (on) { items(w, dt); if ((w.capT -= dt) <= 0) { w.capT = 0.1; close(w); } }
    if (w.phase !== 'over') { const q = w.soon; w.soon = []; for (const e of q) if (e.at <= w.t) splat(w, e.x, e.y, e.z, e.r, e.c.team, false, e.c); else w.soon.push(e); }
    for (const c of w.units) {
      if (on) c.power = Math.min(1, c.power + dt / 32); for (const k in c.fx) c.fx[k] = Math.max(0, c.fx[k] - dt); c.hurt = Math.max(0, c.hurt - dt); c.safe = Math.max(0, c.safe - dt); c.calm += dt; if (c.calm > 3 && c.hp < c.max && !c.dead) c.hp = Math.min(c.max, c.hp + 2 * dt);
      if (c.dead > 0) { c.dead -= dt; if (c.dead <= 0) { const [x, z] = BASE[c.base], k = c.team === 1 ? 1 : -1; Object.assign(c, { dead: 0, hp: c.max, x: x * k, z: z * k, y: 0, vx: 0, vy: 0, vz: 0, dash: 0, slam: 0, ink: 1, dry: false, fx: { shoe: 0, hat: 0, club: 0 }, grounded: true, safe: 2, calm: 9, b: null, yaw: k > 0 ? Math.PI : 0 }); w.ev.push({ t: 'spawn', c }); } continue; }
      act(w, c, !on ? IDLE : c === w.me ? inp : brain(w, c, dt), dt);
    }
    const keep = []; for (const s of w.shots) {
      let hit = false; s.life += dt; for (let i = 0; i < 2 && !hit; i++) {
        const h = dt / 2, px = s.x, py = s.y, pz = s.z; s.vy -= FALL * h; s.x += s.vx * h; s.y += s.vy * h; s.z += s.vz * h;
        if (s.drip !== undefined && (s.drip -= Math.hypot(s.vx, s.vz) * h) < 0) { s.drip = 2.2 + w.rnd() * 3; keep.push({ team: s.team, by: s.by, x: px, y: py, z: pz, vx: s.vx * 0.12, vy: -1, vz: s.vz * 0.12, r: 0.3 + w.rnd() * 0.15, life: 0 }); }
        if (s.drip !== undefined) for (const f of w.units) if (f.team !== s.team && !f.dead && Math.hypot(s.x - f.x, s.z - f.z) < (f === w.me ? 0.6 : 0.72 + (1 - f.hp / f.max) * 0.35) && s.y > f.y && s.y < f.y + 1.9) {
          hit = true; if (f.safe > 0) { w.ev.push({ t: 'block', c: f, x: s.x, y: s.y, z: s.z, team: s.team }); break; } if (s.boom) boom(w, f.x, f.y + 0.1, f.z, s.boom, s.by, 4); else if (!harm(w, f, s.by, s.n, s.vx, s.vz, f === w.me ? 1.2 : 5)) splat(w, f.x, f.y + 0.05, f.z, 0.7, s.team, false, s.by); break; }
        if (!hit && inside(w.A, s.x, s.y, s.z)) { let a = 0, b = 1; for (let n = 0; n < 7; n++) { const m = (a + b) / 2; if (inside(w.A, px + (s.x - px) * m, py + (s.y - py) * m, pz + (s.z - pz) * m)) b = m; else a = m; } hit = true; const X = px + (s.x - px) * a, Y = py + (s.y - py) * a, Z = pz + (s.z - pz) * a; if (s.boom) boom(w, X, Y, Z, s.boom, s.by, 4); else splat(w, X, Y, Z, s.r, s.team, false, s.by); }
      }
      if (!hit && s.life < 4) keep.push(s);
    } if (on || w.phase === 'count') w.shots = keep;
  }
  const share = (w) => [0, w.n[1] / w.A.total, w.n[2] / w.A.total];
  const SIM = { INK, MAPS, CHARS, ITEMS, ROOF, close, buildArena, HX, HZ, PAV, CELL, R, RANGE, SPEED, LENGTH, make, brain, route, step, share, cast, inside, topAt, teamAt, splat, MUZZLE }; root.SIM = SIM; if (typeof module !== 'undefined') module.exports = SIM;
})(typeof window !== 'undefined' ? window : globalThis);
