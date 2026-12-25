// 소금 거울 규칙. 화면 없이도 돈다(test.js가 그대로 쓴다). 길이 m, 시간 초, 무게 kg.
// 좌표: x 오른쪽 0~10, y 아래쪽 0~15. 수레는 위쪽(y=0) 가운데.
(function (root) {
  const W = 80, H = 120, C = 0.125, A = C * C, FW = W * C, FH = H * C;
  const RIM = 0.45;                                   // 둘레 물길: 소금이 없고 늘 거울
  const STAGES = [[10, 1, 1], [28, 4, 2], [50, 12, 3]]; // 걸린 시간, 1㎡ 값, 1㎡ 무게 (고운·싸라기·굵은)
  const BW = 2.5, BINS = 20, CAP = 90, V0 = 9, HEAVY = 60, VMIN = 2;
  const MOUTH = [3.25, 6.75], CART = 270, SWAP = 2;
  const COME = [8, 11];                               // 들어와서 멈추기까지 걸리는 시간
  const GATE = [6, 20], WALL = { y: 7.5, h: .3, gap: 1.9 }, STORM = { r: 12, rim: 2.5 }, CLEAR = 4;   // 물꼬가 열린 시간·다시 열 때까지, 두 판 사이 둑, 태풍, 안개 속에서 맑은 시간
  const STAY = 3, RAIN = 5, MELT = 1.5, GONE = 1.5, DILUTE = 12, SAVE = 1.5, NEAR = 3;

  const DAYS = [
    { name: '맑은 날', T: 90, goal: [300, 600, 900], script: [   // [나오는 때, 들어오는 쪽(라디안), 멈출 x, y, 반지름, 속력]
      [9, 0, 2.9, 7.5, 2.0, 1.0], [27, Math.PI / 2, 7.6, 10, 2.3, 1.0], [45, Math.PI, 2.6, 11.4, 2.3, 1.0],
      [49, 0, 7.5, 4.6, 2.5, 1.0], [64, Math.PI / 2, 5, 7.5, 2.8, 1.15]] },
    // every 비구름 간격, r 반지름, v 속력, come 멈추기까지, max 한꺼번에, pair 둘씩, white 흰 구름 간격, grow 자라는 빠르기, order 주문 [단계, kg, 덤]
    { name: '엇갈린 비', T: 150, goal: [450, 750, 1050], every: 15, pair: true, white: 12, r: [2.8, 3.5] },
    { name: '뙤약볕', T: 150, goal: [750, 1250, 1700], every: 5, grow: 1.6, r: [3.2, 3.9] },
    { name: '바람', T: 150, goal: [350, 550, 750], every: 5, grow: .75, wind: true },
    { name: '물꼬', T: 180, goal: [550, 900, 1250], every: 7.5, gate: true },
    { name: '첫 주문', T: 180, goal: [650, 1100, 1500], every: 9, gate: true, order: [[1, 60, 120], [2, 120, 150]] },
    { name: '두 판', T: 180, goal: [350, 550, 800], every: 6.5, gate: true, wall: true, r: [3.7, 4.4] },
    { name: '소나기', T: 180, goal: [500, 850, 1150], every: 2.6, gate: true, max: 5, r: [1.9, 2.5], v: [1.2, 2.6], come: [4, 6] },
    { name: '밤 염전', T: 180, goal: [600, 950, 1300], every: 8.5, gate: true, night: true, white: 14 },
    { name: '안개', T: 180, goal: [450, 750, 1000], every: 6, gate: true, fog: 60, r: [3.4, 4.2] },
    { name: '큰 구름', T: 180, goal: [500, 850, 1150], every: 20, gate: true, max: 2, r: [5, 6], v: [.8, 1.6], come: [11, 14] },
    { name: '태풍 전날', T: 180, goal: [700, 1150, 1550], every: 9, gate: true, storm: 40, order: [[2, 150, 200], [1, 80, 200]] },
  ];
  // 오늘의 하늘: 45초마다 물때가 바뀌고, 그때마다 채울 소금값이 오른다
  const SKY = { T: Infinity, sky: true, tide: 45, need: 150, up: 1.15, from: [1, 2, 3, 7, 8, 9, 10] };

  const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const stage = a => a >= STAGES[2][0] ? 3 : a >= STAGES[1][0] ? 2 : a >= STAGES[0][0] ? 1 : 0;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const turn = d => Math.atan2(Math.sin(d), Math.cos(d));

  function make(day = 0, seed = 1) {                    // day 'sky'면 오늘의 하늘. 그때 seed는 날짜
    const sky = day === 'sky', o = sky ? SKY : DAYS[day], R = rng(seed * 7919 + (sky ? 99 : day)), n = W * H, F = () => new Float32Array(n), B = () => new Float32Array(BINS);
    const w = { day, o, R, Q: rng(seed * 104729 + (sky ? 99 : day)), t: 0,   // Q는 하늘만 쓴다: 어떻게 밀든 같은 하늘이 온다
      T: o.T, over: false, ev: [],
      age: F(), lm: [F(), F(), F(), F()], wet: F(), cut: F().fill(-99), field: new Uint8Array(n),   // lm: 흩어진 소금의 무게, 값, 주문 1·2에 드는 무게. b.m은 밀고 있는 더미의 같은 것
      b: { x: 5, y: 11.2, a: -Math.PI / 2, down: false, wait: 0, cool: 0, m: [B(), B(), B(), B()], v0: 0, cut: [0, 0, 0, 0] },
      clouds: [], next: o.script ? 0 : 5, nextWhite: 3, wind: null, windT: 0, fogT: 0, gate: { open: 0, cool: 0 }, orders: [], tide: null, cart: { w: 0, swap: 0, n: 0 }, score: 0, saved: 0, melted: 0, meltedW: 0, grownW: 0, cartW: 0, paths: [] };
    [w.lw, w.lv] = w.lm; [w.b.w, w.b.v] = w.b.m;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const x = (i + .5) * C, y = (j + .5) * C, k = j * W + i;
      w.field[k] = x > RIM && x < FW - RIM && y > RIM && y < FH - RIM && !(o.wall && Math.abs(y - WALL.y) < WALL.h && Math.abs(x - FW / 2) > WALL.gap) ? 1 : 0;
      if (!w.field[k]) continue;
      w.age[k] = 27 + 6 * Math.sin(x * .8 + 1) * Math.sin(y * .55) + R() * 5;
      if (Math.abs(x - 5) < BW / 2 && y > 11.1) w.age[k] = 0;      // 대파 뒤로 이미 긁힌 길
      w.grownW += wt(w.age[k]);
    }
    if (sky) { w.tide = { n: 0, end: SKY.tide, need: SKY.need, got: 0 }; weather(w); } else begin(w);
    return w;
  }
  function begin(w) {                                   // 날씨가 시작될 때
    const o = w.o; w.wind = o.wind ? gust(w) : null; w.windT = w.t + (o.T < 999 ? o.T / 2 : 999); w.fogT = o.fog ? w.t + (w.tide ? SKY.tide / 2 : o.fog) : 0;
    w.orders = (o.order || []).map(([s, kg, plus]) => ({ s, kg, plus, got: 0, done: false }));
  }
  const gust = (w, old) => { const lean = .6 + w.Q() * .5; return -Math.PI / 2 + ((old === undefined ? w.Q() < .5 : old < -Math.PI / 2) ? lean : -lean); };   // 비스듬히 분다. 바뀔 때는 반대로
  function weather(w) {                                 // 오늘의 하늘: 이어서 같은 날씨가 나오지 않게
    let d; do d = SKY.from[Math.floor(w.Q() * SKY.from.length)]; while (d === w.tide.day || w.tide.n === 0 && d > 3);
    w.tide.day = d; w.o = { ...DAYS[d], T: Infinity, goal: undefined, sky: true, gate: true }; w.next = w.t + 2; begin(w);
  }
  const foggy = w => w.t < w.fogT, light = w => w.tide ? .5 - .5 * Math.cos(w.t / 57.3) : w.t / w.T;   // 하루 가운데 어디쯤인가 0~1
  const wt = a => { const s = stage(a); return s ? STAGES[s - 1][2] * A : 0; };
  const val = a => { const s = stage(a); return s ? STAGES[s - 1][1] * A : 0; };
  const load = w => { let s = 0; for (const v of w.b.w) s += v; return s; };
  const fieldW = w => { let s = 0; for (let k = 0; k < w.age.length; k++) s += wt(w.age[k]) + w.lw[k]; return s; };

  function drop(w, x, y, q) {                           // 흩어진 소금. 물길과 둑에는 놓이지 않는다
    if (!(q[0] > 0)) return;
    for (let k = 0; k < 4; k++) {
      let px = clamp(x + (w.R() - .5) * .34, RIM + .07, FW - RIM - .07), py = clamp(y + (w.R() - .5) * .34, RIM + .07, FH - RIM - .07);
      if (w.o.wall && Math.abs(px - FW / 2) > WALL.gap - .13 && Math.abs(py - WALL.y) < WALL.h + .13) py = WALL.y + (py < WALL.y ? -1 : 1) * (WALL.h + .2);
      const c = Math.floor(py / C) * W + Math.floor(px / C); q.forEach((v, i) => w.lm[i][c] += v / 4);
    }
  }
  function release(w) {                                 // 밀던 더미를 판 앞에 남긴다
    const b = w.b, c = Math.cos(b.a), s = Math.sin(b.a);
    for (let i = 0; i < BINS; i++) {
      const q = ((i + .5) / BINS - .5) * BW, f = .3 + w.R() * .3;
      drop(w, b.x + c * f - s * q, b.y + s * f + c * q, b.m.map(a => a[i])); for (const a of b.m) a[i] = 0;
    }
  }
  function spill(w, side, part) {                       // 한쪽 끝으로 part만큼 샌다. side: -1 왼쪽 끝, +1 오른쪽 끝
    const b = w.b, c = Math.cos(b.a), s = Math.sin(b.a), q = side * (BW / 2 + .22);
    const out = b.m.map(a => { let n = 0; for (let i = 0; i < BINS; i++) { n += a[i] * part; a[i] *= 1 - part; } return n; });
    drop(w, b.x - s * q + c * .15, b.y + c * q + s * .15, out); return out[0];
  }
  function far(ang, tx, ty, r) {                        // 멈출 자리에서 밭 바깥까지
    const cx = Math.cos(ang), cy = Math.sin(ang); let d = 0;
    while (tx + cx * d > -r - .2 && tx + cx * d < FW + r + .2 && ty + cy * d > -r - .2 && ty + cy * d < FH + r + .2) d += .1;
    return d;
  }
  function spawn(w, ang, tx, ty, r, v, kind) {          // 밭 바깥에서 곧게 들어온다. kind: 'white' 비 없이 지나감, 'storm' 태풍
    const cx = Math.cos(ang), cy = Math.sin(ang), d = far(ang, tx, ty, r);
    const c = { cx, cy, tx, ty, r, v, d, x: tx + cx * d, y: ty + cy * d, st: 0, seed: w.Q() * 100, rained: false, white: kind === 'white', storm: kind === 'storm' };
    w.clouds.push(c); if (!c.white) w.paths.push({ x0: c.x, y0: c.y, x1: tx, y1: ty, r, rained: false, lost: 0, saved: 0, c });
  }
  function roll(w, first) {                             // 비구름 하나를 뽑는다. first가 있으면 그 반대쪽에서, 다른 자리로
    const o = w.o, R = w.Q, V = o.v || [.9, 1.3], Z = o.r || [3, 3.8], M = o.come || COME; let q, s;
    do { q = [first ? first[0] + Math.PI + (R() - .5) * 1.2 : R() * 6.283, (.15 + R() * .7) * FW, (.15 + R() * .7) * FH, Z[0] + R() * (Z[1] - Z[0])]; s = far(...q) / (V[0] + R() * (V[1] - V[0])); }
    while (s < M[0] || s > M[1] || first && Math.hypot(q[1] - first[1], q[2] - first[2]) < 4);
    spawn(w, ...q, far(...q) / s); return q;
  }
  const half = k => (Math.imul((k % W >> 1) + (k / W >> 1) * 57 + 11, 2654435761) >>> 16 & 1) === 0;   // 물꼬가 열렸을 때 살아남는 자리
  function melt(w, p, x, y, r) {
    around(x, y, r, k => {
      if (!w.field[k] || w.gate.open > 0 && half(k)) return;
      const v = val(w.age[k]) + w.lv[k]; w.melted += v; p.lost += v; w.meltedW += wt(w.age[k]) + w.lw[k]; w.age[k] = 0; for (const a of w.lm) a[k] = 0; w.wet[k] = DILUTE;
    });
  }

  function step(w, inp, dt) {                           // inp: {down, x, y} = 판의 가운데가 가고 싶은 자리
    if (w.over) return;
    w.t += dt; const { b, o } = w;
    // 비구름
    if (o.script) while (w.next < o.script.length && w.t >= o.script[w.next][0]) { const [, a, x, y, r, v] = o.script[w.next++]; spawn(w, a, x, y, r, v); }
    else if (w.t >= w.next && w.t < w.T - (o.storm || 8)) {
      if (w.clouds.filter(c => !c.white).length < (o.max || 3)) { const q = roll(w); if (o.pair) roll(w, q); }
      w.next += o.every * (.8 + w.Q() * .4);
    }
    if (o.white && w.t >= w.nextWhite) { const Q = w.Q; if (w.clouds.length < 5) spawn(w, Q() * 6.283, (.2 + Q() * .6) * FW, (.2 + Q() * .6) * FH, 1.8 + Q() * 1, .9 + Q() * .5, 'white'); w.nextWhite = w.t + o.white * (.8 + Q() * .4); }
    if (o.storm && !w.stormed && w.t >= w.T - o.storm) { w.stormed = true; spawn(w, Math.PI / 2, FW / 2, FH / 2, STORM.r, far(Math.PI / 2, FW / 2, FH / 2, STORM.r) / (o.storm - 4), 'storm'); }
    if (w.wind !== null && w.t >= w.windT) { w.wind = gust(w, w.wind); w.windT = Infinity; w.ev.push({ k: 'wind' }); }
    const g = w.gate; g.open -= dt; g.cool -= dt; if (inp.gate && o.gate && g.cool <= 0) { [g.open, g.cool] = GATE; w.ev.push({ k: 'gate' }); }
    for (const c of w.clouds) {
      if (c.d > 0 || c.white) {
        c.d -= c.v * dt; if (!c.white && c.d < 0) c.d = 0; c.x = c.tx + c.cx * c.d; c.y = c.ty + c.cy * c.d;
        if (c.storm) { const z = STORM.r - STORM.rim; if (c.y - z < FH) { const p = w.paths.find(q => q.c === c); if (!c.rained) { c.rained = p.rained = true; w.ev.push({ k: 'rain', c }); } melt(w, p, c.x, c.y, z); } }   // 태풍은 앞머리 2.5m 뒤부터 비를 뿌리며 온다
        else if (!c.d) w.ev.push({ k: 'stop', c });
        continue;
      }
      if (c.storm) { melt(w, w.paths.find(q => q.c === c), c.x, c.y, STORM.r - STORM.rim); continue; }
      c.st += dt;
      if (c.st >= STAY && c.st < STAY + RAIN) {
        const p = w.paths.find(q => q.c === c); if (!c.rained) { c.rained = p.rained = true; w.ev.push({ k: 'rain', c }); }
        melt(w, p, c.tx, c.ty, c.r * Math.min(1, (c.st - STAY) / MELT));
      }
    }
    w.clouds = w.clouds.filter(c => c.st < STAY + RAIN + GONE && !(c.white && (c.x < -c.r - 1 || c.x > FW + c.r + 1 || c.y < -c.r - 1 || c.y > FH + c.r + 1)));
    // 자람
    const gd = dt * (o.grow || 1); if (g.open <= 0) for (let k = 0; k < w.age.length; k++) {
      if (!w.field[k]) continue;
      if (w.wet[k] > 0) { w.wet[k] -= dt; continue; }
      const a = w.age[k]; if (a >= 50) continue;
      const n = a + gd; if (stage(n) !== stage(a)) w.grownW += wt(n) - wt(a); w.age[k] = n;
    }
    // 대파
    b.cool -= dt; b.v0 = 0; b.cut.fill(0);                // 소리와 튀는 알갱이가 읽는 값
    if (!inp.down) { if (b.down) { release(w); b.down = false; w.ev.push({ k: 'up' }); } }
    else if (!b.down) { b.down = true; b.wait = .12; b.x = clamp(inp.x, .3, FW - .3); b.y = clamp(inp.y, .1, FH - .3); if (o.wall && Math.abs(b.x - FW / 2) > PASS && Math.abs(b.y - WALL.y) < EDGE) b.y = WALL.y + (b.y < WALL.y ? -EDGE : EDGE); b.fresh = true; w.ev.push({ k: 'down' }); }
    else if (b.wait > 0) b.wait -= dt;
    else push(w, inp, dt);
    // 수레
    const ct = w.cart; if (ct.swap > 0) { ct.swap -= dt; if (ct.swap <= 0) { ct.w = 0; ct.n++; } }
    else {
      const got = [0, 0, 0, 0], take = (m, i, rate) => { const f = m[0][i] < 1e-3 ? 1 : Math.min(1, rate); m.forEach((a, q) => { got[q] += a[i] * f; a[i] *= 1 - f; }); };
      if (b.down && b.y < .75 && Math.sin(b.a) < -.3) for (let i = 0; i < BINS; i++) {
        const x = b.x - Math.sin(b.a) * ((i + .5) / BINS - .5) * BW; if (x >= MOUTH[0] && x <= MOUTH[1]) take(b.m, i, dt / .1);
      }
      for (let j = Math.floor(RIM / C); j < RIM / C + 3; j++) for (let i = Math.ceil(MOUTH[0] / C); i < MOUTH[1] / C; i++) if (w.lw[j * W + i] > 0) take(w.lm, j * W + i, dt * 3);   // 수레 앞에 떨어진 소금은 저절로 딸려 들어간다
      const [kg, v] = got;
      if (kg > 0) {
        ct.w += kg; w.cartW += kg; w.score += v; if (w.tide) w.tide.got += v; w.ev.push({ k: 'pour', kg, v }); if (ct.w >= CART) { ct.swap = SWAP; w.ev.push({ k: 'swap' }); }
        w.orders.forEach((q, i) => { q.got += got[2 + i]; if (!q.done && q.got >= q.kg) { q.done = true; w.score += q.plus; w.ev.push({ k: 'order', q }); } });
      }
    }
    if (w.tide && w.t >= w.tide.end) {
      const d = w.tide; if (d.got < d.need) w.T = w.t; else { d.n++; d.end += SKY.tide; d.need = Math.round(SKY.need * SKY.up ** d.n / 10) * 10; d.got = 0; weather(w); w.ev.push({ k: 'tide' }); }
    }
    if (w.t >= w.T) { if (b.down) { release(w); b.down = false; } w.over = true; w.ev.push({ k: 'over' }); }
  }

  function push(w, inp, dt) {
    const b = w.b, dx = clamp(inp.x, .3, FW - .3) - b.x, dy = clamp(inp.y, .1, FH - .3) - b.y, d = Math.hypot(dx, dy);
    if (d < .03) return;
    const L = load(w), head = Math.atan2(dy, dx), diff = turn(head - b.a);
    if (d > .12 || b.fresh) {
      if (b.fresh) { b.a = head; b.fresh = false; }
      else if (Math.abs(diff) > 2.1) { release(w); b.a = head; }                  // 되돌아가면 판이 더미를 넘어간다
      else {
        if (Math.abs(diff) > .87 && L > 15 && b.cool <= 0) { b.cool = .45; const side = diff > 0 ? -1 : 1; w.ev.push({ k: 'spill', side, kg: spill(w, side, .25) }); }  // 급하게 꺾으면 바깥쪽으로 쏟아진다
        const m = (6.28 - 3.84 * Math.min(1, L / CAP)) * dt; b.a = turn(b.a + clamp(diff, -m, m));
      }
    }
    const v = Math.max(VMIN, V0 / (1 + L / HEAVY)), go = Math.min(d, v * dt), n = Math.max(1, Math.ceil(go / (C * .7)));
    for (let k = 0; k < n; k++) {
      b.x += dx / d * go / n; const y0 = b.y; b.y += dy / d * go / n;
      if (w.o.wall && Math.abs(b.y - WALL.y) < EDGE && Math.abs(b.x - FW / 2) > PASS) { if (Math.abs(y0 - WALL.y) >= EDGE - 1e-6) b.y = WALL.y + Math.sign(y0 - WALL.y) * EDGE; else b.x = FW / 2 + Math.sign(b.x - FW / 2) * PASS; }   // 둑에 막히면 둑을 따라 미끄러진다
      if (Math.cos(head - b.a) > 0) scoop(w);
    }
    b.v0 = go / dt;
    // 더미는 가운데가 높으면 옆으로 흐른다
    for (let i = 0; i < BINS - 1; i++) { const f = (b.w[i] - b.w[i + 1]) * .12, s = f > 0 ? i : i + 1; if (b.w[s] > 0) { const q = Math.abs(f) / b.w[s], t = f > 0 ? i + 1 : i; for (const a of b.m) { const v = a[s] * q; a[s] -= v; a[t] += v; } } }
    const now = load(w); let part = (now > CAP * .6 ? .016 : .004) * go, blow = 0; if (now > CAP) part += 1 - CAP / now;
    if (w.wind !== null) blow = .024 * go * Math.abs(Math.sin(head - w.wind));          // 바람을 가로지르면 바람이 가는 쪽으로 날린다
    if (now > 0) { spill(w, -1, part / 2); spill(w, 1, part / 2); if (blow) spill(w, Math.sin(w.wind - b.a) > 0 ? 1 : -1, blow); }
  }
  const EDGE = WALL.h + .22, PASS = WALL.gap - .95;     // 판 가운데가 둑에 다가설 수 있는 데까지, 틈을 지날 때 벗어나도 되는 폭
  const inFront = (c, x, y) => { const d = Math.hypot(x - c.x, y - c.y); return d < STORM.r && d > STORM.r - STORM.rim; };
  function scoop(w) {
    const b = w.b, c = Math.cos(b.a), s = Math.sin(b.a), R = BW / 2 + .2;
    for (let j = Math.max(0, Math.floor((b.y - R) / C)); j < Math.min(H, (b.y + R) / C); j++) for (let i = Math.max(0, Math.floor((b.x - R) / C)); i < Math.min(W, (b.x + R) / C); i++) {
      const k = j * W + i;
      const x = (i + .5) * C - b.x, y = (j + .5) * C - b.y, f = x * c + y * s, q = -x * s + y * c;
      if (f < -.12 || f > .16 || Math.abs(q) > BW / 2) continue;
      w.cut[k] = w.t; if (!(w.age[k] > 0 || w.lw[k] > 0)) continue;
      const st = stage(w.age[k]), kg = wt(w.age[k]); let v = val(w.age[k]); b.cut[st]++;
      for (const cl of w.clouds) if (v && !cl.white && (cl.storm ? inFront(cl, x + b.x, y + b.y) : cl.d < NEAR && cl.st < STAY && (x + b.x - cl.tx) ** 2 + (y + b.y - cl.ty) ** 2 < cl.r * cl.r)) {
        w.saved += v * SAVE; w.paths.find(p => p.c === cl).saved += v * SAVE; v *= SAVE; w.ev.push({ k: 'save', v }); break;   // 새로 긁은 소금만. 이미 긁은 더미는 다시 쳐주지 않는다
      }
      const n = clamp(Math.floor((q / BW + .5) * BINS), 0, BINS - 1);
      b.w[n] += kg; b.v[n] += v; w.orders.forEach((q, i) => { if (q.s === st) b.m[2 + i][n] += kg; }); b.m.forEach((a, i) => { a[n] += w.lm[i][k]; w.lm[i][k] = 0; }); w.age[k] = 0;
    }
  }
  function around(x, y, r, f) {
    for (let j = Math.max(0, Math.floor((y - r) / C)); j < Math.min(H, (y + r) / C); j++) for (let i = Math.max(0, Math.floor((x - r) / C)); i < Math.min(W, (x + r) / C); i++)
      if (((i + .5) * C - x) ** 2 + ((j + .5) * C - y) ** 2 < r * r) f(j * W + i);
  }
  const clear = (w, k) => w.lw[k] > .4 * A || w.gate.open > 0 || foggy(w) && w.t - w.cut[k] > CLEAR ? 0 : [1, .6, .2, 0][stage(w.age[k])];   // 거울이 보이는 정도

  const S = { W, H, C, A, FW, FH, RIM, BW, BINS, CAP, CART, SWAP, MOUTH, STAGES, STAY, RAIN, GONE, DILUTE, NEAR, DAYS, SKY, GATE, WALL, STORM, CLEAR, foggy, light, make, step, stage, wt, val, load, fieldW, around, clear };
  if (typeof module !== 'undefined') module.exports = S; else root.Sim = S;
})(this);
