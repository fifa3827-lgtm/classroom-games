// 규칙만 있는 파일. 화면을 모른다. 숫자의 근거는 ../계획서.md 5장
(function (g) {
  const FULL = 8, GATE = 0.6, SAIL = 1.4, SHOW = 3, LIMIT = 6, JAM = 10, PAIR = 5, TIDE = 90, SLOW = 1.8, LINK = 0.6;
  const KIND = {
    ferry: { name: '유람선', size: 1, pt: 10 }, raft: { name: '나무통 뗏목', size: 1, pt: 10 }, sail: { name: '돛단배', size: 1, pt: 10 },
    coal: { name: '석탄선', size: 2, pt: 20 }, glass: { name: '유리병 배', size: 2, pt: 30, bad: 10 }, mail: { name: '우편선', size: 1, pt: 30, bad: 10, quick: 20 }, fest: { name: '축제 짝배', size: 2, pt: 30 },
  };
  const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  function arrivals(st) {
    const r = rng(st.seed), mix = Object.entries(st.mix), sum = mix.reduce((a, m) => a + m[1], 0), out = [], end = st.endless ? 1200 : st.len - 12;
    let t = st.first ?? 1, id = 0, run = 0, last = null;
    while (t < end) {
      let k = r() * sum, kind = mix[0][0]; for (const [n, v] of mix) { if (k < v) { kind = n; break; } k -= v; }
      let up = r() < 0.5; if (up === last && ++run >= 3) up = !up; if (up !== last) run = 0; last = up;   // 한쪽만 넷 이상 이어지지 않게
      out.push({ id: id++, t, up, kind, size: KIND[kind].size });
      const gap = st.endless ? st.gap * Math.pow(0.94, Math.floor(t / 30)) : st.gap * (t > st.len - 42 && st.len > 130 ? 0.8 : 1);
      t += gap * (0.6 + 0.8 * r());
    }
    return out;
  }
  function make(st) {
    const w = { st, t: 0, T: st.T, water: st.water, cap: st.water, spring: st.spring, sea: 0, spill: 0, used: 0, sprung: 0, ch: [], pond: [], pipe: [], q: { up: [], down: [] }, list: arrivals(st), i: 0,
      score: 0, done: 0, combo: 0, best: 0, broken: 0, jam: 0, over: null, ev: [], flag: 0 };
    for (let i = 0; i < st.n; i++) w.ch.push({ i, lv: 0, ph: 'open', side: 'low', tm: 0, load: [], want: null, dir: 0, gentle: false, link: null, after: null, free: -99 });
    (st.ponds || []).forEach(c => w.pond.push({ c, lv: 0, isPond: true }));
    for (let i = 0; i < st.n - 1; i++) if (st.share) w.pipe.push({ a: i, b: i + 1, want: false });
    if (st.aboard) w.ch[0].load.push({ id: -1, t: 0, up: true, kind: st.aboard, size: 1, in: 0 });
    return w;
  }
  const say = (w, k, o) => w.ev.push({ k, ...o });
  const seaAt = (w, t) => w.st.tide ? 1.5 - 1.5 * Math.cos(t / TIDE * Math.PI * 2) : 0;
  const room = c => 2 - c.load.reduce((a, b) => a + b.size, 0);
  const inside = c => c.load.every(b => b.in <= 0);
  const ready = c => c.ph === 'still' || c.ph === 'open' && inside(c);
  const fragile = c => c.load.some(b => b.kind === 'glass' && !b.broken);
  const free = (w, me) => w.water - w.ch.reduce((a, c) => a + (c !== me && (c.ph === 'flow' || c.ph === 'close' && !c.link) && c.dir > 0 ? FULL - c.lv : 0), 0);
  const cancelPipes = (w, i) => w.pipe.forEach(p => { if (p.a === i || p.b === i) p.want = false; });
  function go(w, c, dir, gentle) {                       // 물 흐름 시작(문이 열려 있으면 먼저 닫는다)
    if (dir > 0 && free(w, c) < FULL - c.lv - 1e-6) { say(w, 'dry', { i: c.i }); c.want = c.after = null; if (c.ph !== 'open') { c.ph = 'still'; c.dir = 0; } return false; }
    if (!c.load.length && c.ph === 'open') w.combo = 0;
    c.dir = dir; c.gentle = gentle; c.want = c.after = null; c.link = null;
    if (c.ph === 'open') { c.ph = 'close'; c.tm = GATE; say(w, 'close', { i: c.i }); } else { c.ph = 'flow'; say(w, 'flow', { i: c.i }); }
    return true;
  }
  // 레버: dir 1 채우기, -1 빼기, 0 멈춤
  function valve(w, i, dir, gentle) {
    const c = w.ch[i]; if (w.over || !c) return false;
    cancelPipes(w, i);
    if (c.ph === 'link' || c.ph === 'close' && c.link) { c.after = dir ? { dir, gentle } : null; return true; }
    if (c.ph === 'flow' || c.ph === 'close') {
      if (!dir) { c.ph = 'still'; c.dir = 0; return true; }
      if (dir !== c.dir && dir > 0 && free(w, c) < FULL - c.lv - 1e-6) { say(w, 'dry', { i }); return false; }
      c.dir = dir; c.gentle = gentle; return true;
    }
    if (!dir) { c.want = null; return true; }
    if (c.ph === 'still') return go(w, c, dir, gentle);
    if (c.side === (dir > 0 ? 'high' : 'low')) { c.want = null; return false; }
    if (c.ph === 'open' && inside(c)) return go(w, c, dir, gentle);
    c.want = { dir, gentle }; return true;
  }
  function link(w, c, o) {
    if (Math.abs(c.lv - o.lv) < 0.5) { say(w, 'same', { i: c.i }); return false; }
    const L = { a: c, b: o };
    for (const x of o.isPond ? [c] : [c, o]) { const y = x === c ? o : c; if (!x.load.length && x.ph === 'open') w.combo = 0; x.ph = 'close'; x.tm = GATE; x.link = L; x.want = null; x.dir = 0; x.after = { dir: x.lv > y.lv ? -1 : 1, gentle: fragile(x) }; say(w, 'close', { i: x.i }); }
    return true;
  }
  // 붉은 바퀴
  function share(w, k) {
    const p = w.pipe[k]; if (w.over || !p) return false; const a = w.ch[p.a], b = w.ch[p.b];
    if (p.want) { p.want = false; return true; }
    if (![a, b].every(c => c.ph === 'open' || c.ph === 'still')) { say(w, 'busy', { i: a.ph === 'open' || a.ph === 'still' ? b.i : a.i }); return false; }
    if (Math.abs(a.lv - b.lv) < 0.5) { say(w, 'same', { i: a.i }); return false; }
    if (ready(a) && ready(b)) return link(w, a, b);
    p.want = true; return true;
  }
  // 녹색 바퀴
  function pond(w, k) {
    const p = w.pond[k]; if (w.over || !p) return false; const c = w.ch[p.c];
    if (!ready(c)) { say(w, 'busy', { i: c.i }); return false; }
    return link(w, c, p);
  }
  function board(w, b, c) {
    const Q = w.q[b.up ? 'up' : 'down']; Q.splice(Q.indexOf(b), 1); b.in = SAIL; b.flag = 0; b.ch = c.i; c.load.push(b);
    if (w.t - c.free <= PAIR) { w.combo++; w.best = Math.max(w.best, w.combo); const pt = Math.min(10, 4 + w.combo); w.score += pt; say(w, 'pair', { i: c.i, n: w.combo, pt }); }
    c.free = -99; say(w, 'board', { i: c.i, id: b.id });
  }
  const takes = (c, b) => c.ph === 'open' && !c.want && c.side === (b.up ? 'low' : 'high') && room(c) >= b.size;
  // 배 누르기: 열린 물칸이 있으면 들어가고, 없으면 예약 깃발
  function call(w, b) {
    if (w.over) return false; const Q = w.q[b.up ? 'up' : 'down'], at = Q.indexOf(b); if (at < 0 || at >= SHOW) return false;
    if (b.flag) { b.flag = 0; return true; }
    const c = w.ch.filter(c => takes(c, b)).sort((x, y) => room(x) - room(y) || Math.abs(x.i - at) - Math.abs(y.i - at))[0];
    if (c) board(w, b, c); else { b.flag = ++w.flag; say(w, 'flag', { id: b.id }); }
    return true;
  }
  // 물칸 누르기: 맨 앞에서 탈 수 있는 배
  function callTo(w, i) {
    const c = w.ch[i]; if (w.over || !c || c.ph !== 'open') return false;
    const b = w.q[c.side === 'low' ? 'up' : 'down'].slice(0, SHOW).find(b => takes(c, b)); if (!b) return false; board(w, b, c); return true;
  }
  function arrive(w, c, side) { c.side = side; c.ph = 'opening'; c.tm = GATE; c.dir = 0; say(w, 'level', { i: c.i, side }); }
  function deliver(w, c) {
    const out = c.load.filter(b => b.up === (c.side === 'high'));
    for (const b of out) { const K = KIND[b.kind], late = K.quick && w.t - b.t > K.quick, pt = b.broken || late ? K.bad : K.pt; w.score += pt; w.done++; say(w, 'done', { i: c.i, id: b.id, kind: b.kind, pt, late, broken: b.broken }); }
    c.load = c.load.filter(b => !out.includes(b)); if (out.length) c.free = w.t;
  }
  function tick(w, dt) {
    w.t += dt; w.sea = seaAt(w, w.t);
    const s = Math.min(w.spring * dt, w.cap - w.water); w.water += s; w.sprung += s;
    while (w.i < w.list.length && w.list[w.i].t <= w.t) { const b = w.list[w.i++]; w.q[b.up ? 'up' : 'down'].push(b); say(w, 'come', { id: b.id, kind: b.kind }); }
    for (const c of w.ch) {
      if (c.side === 'low' && (c.ph === 'open' || c.ph === 'opening' || c.ph === 'out')) { w.spill -= w.sea - c.lv; c.lv = w.sea; }
      if (c.ph === 'open') {
        for (const b of c.load) b.in -= dt;
        if (!c.want) for (const b of w.q[c.side === 'low' ? 'up' : 'down'].slice(0, SHOW).filter(b => b.flag).sort((x, y) => x.flag - y.flag)) if (takes(c, b)) board(w, b, c);
        if (c.want && inside(c)) go(w, c, c.want.dir, c.want.gentle);
      } else if (c.ph === 'close') { if ((c.tm -= dt) <= 0) { c.ph = c.link ? 'link' : 'flow'; say(w, 'flow', { i: c.i }); } }
      else if (c.ph === 'opening') { if ((c.tm -= dt) <= 0) { const out = c.load.some(b => b.up === (c.side === 'high')); c.ph = out ? 'out' : 'open'; c.tm = SAIL; say(w, 'gate', { i: c.i, out }); } }
      else if (c.ph === 'out') { if ((c.tm -= dt) <= 0) { deliver(w, c); c.ph = 'open'; } }
      else if (c.ph === 'flow') {
        const goal = c.dir > 0 ? FULL : w.sea, d = goal - c.lv, r = Math.sqrt(Math.abs(d) / FULL) - dt / (w.T * (c.gentle ? SLOW : 1)), left = r < (w.st.tide && c.dir < 0 ? 0.05 : 0.001) ? 0 : r, nd = Math.sign(d) * left * left * FULL, mv = d - nd;
        c.lv += mv; if (c.dir > 0) { w.water -= mv; w.used += mv; } else w.spill -= mv;
        if (!c.gentle) for (const b of c.load) if (b.kind === 'glass' && !b.broken && (b.rough = (b.rough || 0) + dt) > 0.35) { b.broken = true; w.broken++; say(w, 'break', { i: c.i, id: b.id }); }
        if (left <= 0) arrive(w, c, c.dir > 0 ? 'high' : 'low');
      }
    }
    // 나누기: 두 쪽 높이가 평균이 될 때까지
    for (const c of w.ch) if (c.ph === 'link' && c.link.a === c) {
      const o = c.link.b, d = c.lv - o.lv, left = Math.max(0, Math.sqrt(Math.abs(d) / FULL) - dt / (w.T * LINK)), mv = (d - Math.sign(d) * left * left * FULL) / 2; c.lv -= mv; o.lv += mv;
      if (left <= 0) { say(w, 'even', { i: c.i }); for (const x of o.isPond ? [c] : [c, o]) { const f = x.after; x.ph = 'still'; x.link = null; x.dir = 0; if (f) go(w, x, f.dir, f.gentle); } }
    }
    for (const p of w.pipe) if (p.want) { const a = w.ch[p.a], b = w.ch[p.b]; if (ready(a) && ready(b)) { p.want = false; link(w, a, b); } }
    const full = Math.max(w.q.up.length, w.q.down.length) > LIMIT;
    if (full && w.jam === 0) say(w, 'jam'); w.jam = full ? w.jam + dt : Math.max(0, w.jam - dt);
    if (w.jam >= JAM) finish(w, 'jam');
    else if (!w.st.endless && w.t >= w.st.len && (w.t > w.st.len + 8 || w.ch.every(c => !c.load.length || c.ph === 'open'))) finish(w, 'sunset');
  }
  function finish(w, why) { w.over = why; if (why === 'sunset') w.score += w.bonus = Math.floor(w.water) * 2; say(w, 'over', { why }); }
  function step(w, dt) { while (dt > 1e-9 && !w.over) { const d = Math.min(dt, 0.025); tick(w, d); dt -= d; } }
  const medal = (w) => w.over !== 'sunset' ? 0 : w.st.medal.filter(m => w.score >= m).length;
  const SIM = { FULL, SHOW, LIMIT, JAM, KIND, make, step, valve, share, pond, call, callTo, room, ready, inside, seaAt, medal };
  if (typeof module !== 'undefined') module.exports = SIM; else g.SIM = SIM;
})(this);
