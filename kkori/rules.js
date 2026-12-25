// 촬영 계산과 판정. 화면(DOM)을 모르므로 node에서 그대로 시험한다.
export const W = 1200, H = 600, Q = 2, N = W * Q, BENCH = 130, LIMIT = 24, MAX_SPEED = 800;

export const leftOf = (a, t) => a.x0 + a.v * t;

// 카메라: 선 위치 X(세계 칸)와 시각 t만 가진다. T[c] = 세로줄 c를 찍은 시각(안 찍혔으면 NaN)
export const newShot = () => ({ X: 0, t: 0, T: new Float32Array(N).fill(NaN), done: false, timeout: false });

// 선을 target 쪽으로 dt초 동안 움직인다. 뒤로는 가지 않는다. 새로 찍힌 세로줄 [from, to)를 돌려준다.
export function advance(s, target, dt) {
  const left = Math.min(dt, LIMIT - s.t);
  const x1 = Math.min(W, Math.max(s.X, Math.min(target, s.X + MAX_SPEED * left)));
  const from = Math.ceil(s.X * Q), to = Math.min(N, Math.ceil(x1 * Q));
  for (let c = from; c < to; c++) s.T[c] = s.t + left * (c / Q - s.X) / (x1 - s.X);
  s.X = x1; s.t += left;
  if (s.X >= W) s.done = true;
  else if (s.t >= LIMIT - 1e-6) s.done = s.timeout = true;
  return [from, to];
}

// 한 물체가 이어서 찍힌 덩어리들. u: 물체의 왼쪽 0 ~ 오른쪽 1
// 손이 잠깐 느려져 살짝 되짚는 것은 같은 덩어리로 보고, 몸의 1/4 넘게 되짚으면 거기서 새로 찍힌 것으로 센다.
const BACK = .25;
export function runs(T, a) {
  const out = []; let r = null;
  const open = (x, u) => out.push(r = { from: x, to: x, min: u, max: u, first: u, peak: u, peakX: x, dir: 0 });
  for (let c = 0; c < N; c++) {
    const x = c / Q, u = (x - leftOf(a, T[c])) / a.L; // NaN이면 아래 비교가 모두 거짓
    if (!(u >= 0 && u <= 1)) { r = null; continue; }
    if (!r) open(x, u);
    if (!r.dir && Math.abs(u - r.first) > BACK) r.dir = Math.sign(u - r.first);
    if (r.dir && (r.peak - u) * r.dir > BACK) { const p = r; p.to = p.peakX; open(p.peakX, p.peak); r.dir = -p.dir; }
    if ((u - r.peak) * (r.dir || 1) >= 0) { r.peak = u; r.peakX = x; }
    r.to = x + 1 / Q; r.min = Math.min(r.min, u); r.max = Math.max(r.max, u);
  }
  return out.map(r => ({ from: r.from, w: r.to - r.from, min: r.min, max: r.max, cover: r.max - r.min, mirror: r.dir < 0 }));
}

// 때에 따라 바뀌는 모습. 모두 시각 t만으로 정해진다 (P: 한 바퀴 몇 초, p: 어긋난 박자)
const beat = (a, t) => (((t / a.P + a.p) % 1) + 1) % 1;
export const HOP = 72, SQUAT = 105, LEVEL = .35;
export const hop = (a, t) => { const p = beat(a, t) / a.air; return p < 1 ? 4 * p * (1 - p) : 0; };       // 뛴 높이 0~1
export const awake = (a, t) => beat(a, t) < a.open;                                                        // 눈 떴는가
export const rise = (a, t) => .5 - .5 * Math.cos(beat(a, t) * Math.PI * 2);                                 // 일어선 정도 0~1
export const lift = (a, t) => a.A * Math.sin(beat(a, t) * Math.PI * 2);                                     // 떠오른 칸 수

const benches = w => Math.round(w / BENCH * 10) / 10; // 화면에 보이는 숫자와 판정하는 숫자를 같게
const PEOPLE = ['man', 'kid', 'chief', 'porter', 'band'], STILL = ['bench', 'fence', 'cat', 'pigeon', 'gull'];
const widest = (m, x) => (!m || x.cover > m.cover + .02 || (Math.abs(x.cover - m.cover) <= .02 && x.w > m.w)) ? x : m;
// 세로줄 묶음에서 물체의 [u0,u1] 부분만 골라 f(시각)의 평균
function mean(T, a, u0, u1, f) { let n = 0, sum = 0; for (let c = 0; c < N; c++) { const u = (c / Q - leftOf(a, T[c])) / a.L; if (u >= u0 && u <= u1) { n++; sum += f(T[c]); } } return n ? sum / n : NaN; }
// 기운 각도. 양 끝 1/8은 멈칫하다 살짝 걸친 것일 수 있어 빼고 잰다
function slope(T, a, r) { let c0 = -1, c1 = -1; for (let c = Math.ceil(r.from * Q); c < (r.from + r.w) * Q - 1e-6; c++) { const u = (c / Q - leftOf(a, T[c])) / a.L; if (u >= .125 && u <= .875) { if (c0 < 0) c0 = c; c1 = c; } } return Math.round(Math.atan((lift(a, T[c1]) - lift(a, T[c0])) / ((c1 - c0) / Q)) * 180 / Math.PI); }
// 오르내리는 연이 사진에 남긴 물결 수. 멈췄다 가면 끊긴 곳에서 다시 센다
function waves(T, a) {
  let best = 0, turns = 0, ext = NaN, dir = 0, last = NaN;
  for (let c = 0; c < N; c++) {
    const u = (c / Q - leftOf(a, T[c])) / a.L; if (!(u >= 0 && u <= 1)) { last = NaN; continue; }
    const y = lift(a, T[c]); if (!(Math.abs(y - last) < 14)) { turns = dir = 0; ext = y; } last = y;
    if ((y - ext) * dir >= 0 && dir) ext = y; else if (Math.abs(y - ext) > a.A * 1.2) { dir = Math.sign(y - ext); ext = y; turns++; best = Math.max(best, turns); }
  }
  return Math.floor(best / 2);
}
// 용춤: 끊기지 않고 이어진 몸에서 머리(.8~.95)를 앞으로 지나간 횟수
function heads(T, a) {
  let n = 0, armed = false, best = { n: 0, w: 0 }, from = null, tail = false, last = 0;
  for (let c = 0; c <= N; c++) {
    const u = c < N ? (c / Q - leftOf(a, T[c])) / a.L : NaN;
    if (u > 1 && from !== null && c - last < 45 * Q) continue; // 코끝을 살짝 지나친 틈은 이어진 것으로 본다
    if (!(u >= 0 && u <= 1)) { if (from !== null && n >= best.n) best = { n, from, w: (last + 1) / Q - from, tail }; from = null; n = 0; armed = tail = false; continue; }
    if (from === null) from = c / Q; last = c;
    if (u < .06) tail = true; if (u < .8) armed = true; if (u > .95 && armed) { n++; armed = false; }
  }
  return best;
}
// 사진 한 장을 숫자로 요약한다. 의뢰·이름·귀띔이 모두 이것만 본다.
export function measure(scene, shot) {
  const T = shot.T, R = scene.actors.map(a => ({ a, all: runs(T, a) }));
  const of = kind => R.find(r => r.a.kind === kind) ?? { a: { L: 1 }, all: [] }, one = kind => { const r = of(kind), b = r.all.reduce(widest, null); return b && { ...b, ratio: b.w / r.a.L, whole: b.cover > .9 }; };
  const copies = kind => R.filter(r => r.a.kind === kind).flatMap(r => r.all.filter(x => x.cover > .6).map(x => ({ ...x, ratio: x.w / r.a.L }))).sort((a, b) => a.from - b.from);
  const flipped = kind => copies(kind).find(r => r.mirror && r.cover > .9) && { ...copies(kind).find(r => r.mirror && r.cover > .9), whole: true };
  const D = one('dog'), B = one('bus'), men = copies('man'), dance = R.find(r => r.a.kind === 'dance'), kite = R.find(r => r.a.kind === 'kite');
  return {
    dog: D && { ...D, bench: benches(D.w), tail: D.min < .06, nose: D.max > .97, copies: of('dog').all.filter(r => r.cover > .6).length },
    bus: B && { ...B, bench: benches(B.w), whole: B.cover > .95 },
    kid: one('kid'), cart: one('cart'), float: flipped('float') ?? one('float'), men: men.length, man: men, chief: copies('chief'), porter: copies('porter'), band: copies('band'), gull: copies('gull').length,
    walkers: R.filter(r => PEOPLE.includes(r.a.kind)).flatMap(r => r.all.filter(x => x.cover > .04)), pigeon: R.some(r => r.a.kind === 'pigeon' && r.all.some(x => x.cover > .04)),
    any: R.some(r => !STILL.includes(r.a.kind) && r.all.some(x => x.cover > .04)),
    gyms: R.filter(r => r.a.kind === 'gym').map(({ a, all }) => { const r = all.reduce(widest, null); if (!r || r.cover < .8) return { from: a.x0, w: a.L, seen: false };
      return { from: r.from, w: r.w, seen: true, air: a.air ? mean(T, a, .3, .7, t => hop(a, t) > 0 ? 1 : 0) : 0, high: a.air ? mean(T, a, .35, .65, t => hop(a, t)) : 0, eyes: a.open ? mean(T, a, .38, .62, t => awake(a, t) ? 1 : 0) : 1, top: a.squat ? Math.round((a.tall - SQUAT * (1 - mean(T, a, .4, .6, t => rise(a, t)))) / 10) : 0, up: a.squat ? mean(T, a, .4, .6, t => rise(a, t)) : 0 }; }),
    balloons: R.filter(r => r.a.kind === 'balloon').map(({ a, all }) => { const r = all.reduce(widest, null); if (!r || r.cover < .9) return { from: a.x0, w: a.L, seen: false };
      return { from: r.from, w: r.w, seen: true, tilt: slope(T, a, r) }; }),
    kite: kite && one('kite') && { ...one('kite'), waves: waves(T, kite.a) }, dance: dance && heads(T, dance.a),
    signs: R.filter(r => r.a.kind === 'truck').map(({ a, all }) => { const r = all.find(r => r.cover > .9 && r.mirror === !!a.rev) ?? all.reduce(widest, null); return r && { ...r, ratio: r.w / a.L, whole: r.cover > .9, rev: !!a.rev, right: r.mirror === !!a.rev }; }),
    time: shot.t, timeout: shot.timeout,
  };
}

// 별난 사진 이름. 위에서부터 처음 맞는 것
const every = (l, n, f) => l.length >= n && l.every(f);
export const NAMES = [
  ['blank', '태엽이 먼저 풀린 사진', m => m.timeout],
  ['empty', '아무 일도 없던 날', m => !m.any],
  ['heads', '머리 부자 용', m => m.dance?.n >= 3],
  ['facing', '거울 없는 거울', m => m.band.some((b, i) => b.mirror && i && !m.band[i - 1].mirror)],
  ['float', '집에 가기 싫은 꽃차', m => m.float?.whole && m.float.mirror],
  ['perm', '파마한 용', m => m.kite?.waves >= 5],
  ['air', '중력이 쉬는 날', m => every(m.gyms, 5, g => g.seen && g.air > .8)],
  ['nap', '다 같이 낮잠', m => m.gyms.filter(g => g.seen && g.eyes < .5).length >= 3],
  ['tilt', '지구가 기운 날', m => m.balloons.some(b => b.seen && Math.abs(b.tilt) >= 55)],
  ['stand', '공중 증명사진', m => every(m.balloons, 3, b => b.seen && Math.abs(b.tilt) <= 5)],
  ['crowd', '혼자서 단체 사진', m => m.men >= 5],
  ['chief', '일을 두 배로 하는 역장', m => m.chief.length >= 2],
  ['back', '뒤로 걷는 개', m => m.dog?.mirror && m.dog.cover > .5],
  ['two', '두 마리가 된 콩이', m => m.dog?.copies >= 2],
  ['noface', '얼굴이 도착하지 않은 개', m => m.dog && !m.dog.nose && m.dog.bench > 2],
  ['train', '기차만 한 개', m => m.dog?.nose && m.dog.tail && m.dog.bench >= 6],
  ['paper', '종잇장 버스', m => m.bus?.whole && m.bus.bench <= .6],
  ['triple', '혼자 온 세쌍둥이', m => m.men >= 3],
  ['accordion', '줄무늬 옷이 아코디언이 된 개', m => m.dog?.nose && m.dog.tail && m.dog.bench >= 3.5],
  ['twin', '우연히 만난 똑같은 신사', m => m.men === 2],
  ['toast', '식빵만 한 버스', m => m.bus?.whole && m.bus.bench <= 1],
  ['headonly', '얼굴만 급한 개', m => m.dog && !m.dog.tail && m.dog.nose],
  ['slim', '바람에 날아갈 아이', m => m.kid?.whole && m.kid.ratio <= .5],
  ['plain', '제목 짓다 포기한 사진', () => true],
];
export const nameOf = m => NAMES.find(n => n[2](m));

// 사진첩에는 그림 대신 「세로줄마다 찍은 시각」만 적는다. 한 칸에 하나씩 1,200개, 한 장에 약 3KB
export function pack(T) { const u = new Uint16Array(W); for (let i = 0; i < W; i++) { const t = T[i * Q]; u[i] = Number.isNaN(t) ? 65535 : Math.round(t / LIMIT * 65000); } return btoa(String.fromCharCode(...new Uint8Array(u.buffer))); }
export function unpack(s) {
  const b = Uint8Array.from(atob(s), c => c.charCodeAt(0)), u = new Uint16Array(b.buffer), T = new Float32Array(N).fill(NaN); if (u.length !== W) throw new Error('사진 길이가 달라요');
  for (let i = 0; i < W; i++) if (u[i] < 65001) { const t = T[i * Q] = u[i] / 65000 * LIMIT, n = i + 1 < W && u[i + 1] < 65001 ? u[i + 1] / 65000 * LIMIT : t; T[i * Q + 1] = n - t < .06 ? (t + n) / 2 : t; }
  return T;
}
