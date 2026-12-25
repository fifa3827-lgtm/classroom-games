// 그림: 배경 한 장과, 부품을 관절로 이은 인형을 미리 여러 장으로 구워 둔다.
import { W, H, Q, HOP, SQUAT, leftOf, hop, awake, rise, lift } from './rules.js?v=2612252146';
// 물체마다 필요한 그림. 장소에 들어갈 때 그 장소 것만 받는다
const NEED = { dog: ['tail', 'torso', 'hind', 'fore', 'head'], man: ['mhead', 'mbody', 'arm', 'leg'], chief: ['cbody', 'carm', 'cleg'], porter: ['pbody', 'parm', 'pleg'], band: ['bbody', 'barm', 'bleg'],
  gym: [0, 1, 2, 3, 4].flatMap(n => [0, 1, 2].map(f => `g${n}${f}`)), balloon: ['bal0', 'bal1', 'bal2'], kite: ['khead', 'kseg', 'ktail'], dance: ['dhead', 'dseg', 'dtail', 'dlegs'], gull: [], fence: [] };
const FAR = ['hind', 'fore', 'arm', 'leg', 'carm', 'cleg', 'parm', 'pleg', 'barm', 'bleg'], I = {}, got = {};
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
const fetchOne = k => got[k] ??= new Promise((ok, no) => { const i = new Image(), late = setTimeout(() => i.onerror(), 20000); /* 답이 없으면 20초 뒤 포기 */ i.onload = () => { clearTimeout(late); I[k] = i;
  if (FAR.includes(k)) { const f = canvas(i.width, i.height), g = f.getContext('2d'); g.drawImage(i, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(37,24,18,.36)'; g.fillRect(0, 0, f.width, f.height); I[k + 'Far'] = f; } ok(); };
  i.onerror = () => { clearTimeout(late); delete got[k]; no(new Error('그림을 못 받았어요: ' + k)); }; i.src = `art/${k}.webp?v=2612252146`; });
export async function load(scenes, ground, progress = () => {}) {
  const keys = [...new Set([ground, 'sand', ...scenes.flatMap(q => q.actors.flatMap(a => NEED[a.kind] ?? [a.kind]))])]; let n = 0;
  await Promise.all(keys.map(k => fetchOne(k).then(() => progress(++n / keys.length))));
}
const s = Math.sin, TAU = Math.PI * 2;
const shadow = (g, x, y, a, b = 6) => { g.fillStyle = 'rgba(37,43,41,.25)'; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
// 부품의 (px,py)를 몸의 (x,y)에 꽂고 a만큼 돌린다. 좌표는 원본 부품 픽셀(파일은 절반 크기라 2배로 그린다)
const put = (g, im, x, y, px, py, a = 0, k = 1) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(k * 2, k * 2); g.drawImage(im, -px / 2, -py / 2); g.restore(); };

// 두 발로 걷는 사람: 몸통 하나에 팔 둘, 다리 둘. hip·sh: 몸통에서 다리와 팔이 붙는 자리, lp·ap: 다리·팔 그림의 축
const walker = (b, o) => ({ frames: 40, rate: o.rate, pad: [22, 26, 214, 10], draw(g, p) {
  shadow(g, 44, 2, 34); g.translate(44, -Math.abs(s(p)) * 2.5); g.scale(o.k, o.k); g.translate(-o.hip[0], -o.foot);
  const leg = (im, q) => { g.save(); g.translate(...o.hip); g.rotate(-s(q) * .26); g.translate(-o.lp[0], -o.lp[1]); const w = im.width, h = im.height, c = Math.round(h * .47);
    g.save(); g.translate(o.lp[0], c * 2); g.rotate(Math.max(0, Math.cos(q)) * .3); g.translate(-o.lp[0], -c * 2); g.drawImage(im, 0, c - 12, w, h - c + 12, 0, c * 2 - 24, w * 2, (h - c + 12) * 2); g.restore();
    g.drawImage(im, 0, 0, w, c + 8, 0, 0, w * 2, c * 2 + 16); g.restore(); };
  if (!o.lead) put(g, I[b + 'armFar'], ...o.sh, ...o.ap, s(p) * .22, o.ak); leg(I[b + 'legFar'], p + Math.PI); leg(I[b + 'leg'], p); put(g, I[b + 'body'], 0, 0, 0, 0); put(g, I[b + 'arm'], ...o.sh, ...o.ap, o.lead ? s(p * 2) * .1 : -s(p) * .22, o.ak); } });
const still = (k, L, bob = 0, sh = L * .48) => ({ frames: bob ? 8 : 1, rate: bob ? 9 : 0, pad: [2, 2, 320, 10], draw(g, p) { const h = L * I[k].height / I[k].width; shadow(g, L / 2, 1, sh, 5); g.drawImage(I[k], 0, -h + s(p) * bob, L, h); } });

// 물체마다: 왼쪽 발밑이 (0,0). pad는 왼·오른·위·아래 여유
const DRAW = {
  dog: { frames: 40, rate: 10, pad: [10, 14, 132, 10], draw(g, p) {
    shadow(g, 106, 2, 84); g.translate(0, s(p * 2) * .9); g.scale(.15, .15); g.translate(190, -452);
    const hind = (im, q, dx) => put(g, im, 115 + dx, 170, 110, 50, s(q) * .34), fore = (im, q, dx) => put(g, im, 690 + dx, 215, 95, 40, s(q) * .36);
    fore(I.foreFar, p + 2.6, 60); hind(I.hindFar, p + 3.4, 70); put(g, I.tail, 78, 128, 215, 205, s(p) * .15, 1.18);
    fore(I.fore, p + 5.7, 0); put(g, I.head, 800, 95, 105, 360, s(p * 2 + 1) * .03); put(g, I.torso, 0, 0, 0, 0); hind(I.hind, p, 0); } },
  man: { frames: 40, rate: 5.2, pad: [16, 22, 216, 10], draw(g, p) {
    shadow(g, 48, 2, 40); g.translate(44, -Math.abs(s(p)) * 3); g.scale(.122, .122); g.translate(-270, -1225);
    const leg = (im, q) => { g.save(); g.translate(270, 640); g.rotate(-s(q) * .27); g.translate(-165, -30);
      g.save(); g.translate(150, 330); g.rotate(Math.max(0, Math.cos(q)) * .3); g.translate(-150, -330); g.drawImage(im, 0, 150, 174, 165, 0, 300, 348, 330); g.restore();
      g.drawImage(im, 0, 0, 174, 172, 0, 0, 348, 344); g.restore(); };
    put(g, I.armFar, 250, 190, 110, 60, s(p) * .22, .9); leg(I.legFar, p + Math.PI); leg(I.leg, p); put(g, I.mhead, 235, 85, 185, 480, s(p * 2) * .02); put(g, I.mbody, 0, 0, 0, 0); put(g, I.arm, 190, 215, 110, 60, -s(p) * .22, .95); } },
  kid: { frames: 16, rate: 8, pad: [4, 4, 162, 8], draw(g, p) { shadow(g, 38, 1, 20, 4); g.drawImage(I.kid, 0, -153 - Math.abs(s(p)) * 2.5, 72, 154); } },
  bus: still('bus', 300, .8), bench: still('bench', 130), cart: still('cart', 215, .6), float: still('float', 310, .8), cat: still('cat', 62), pigeon: still('pigeon', 46, 0, 14),
  chief: walker('c', { rate: 4.8, k: .118, hip: [160, 760], foot: 1600, lp: [130, 24], sh: [165, 420], ap: [110, 70], ak: .88 }),
  porter: walker('p', { rate: 6.2, k: .106, hip: [205, 930], foot: 1790, lp: [110, 30], sh: [190, 420], ap: [95, 60], ak: .92 }),
  band: walker('b', { rate: 5.6, k: .104, hip: [185, 950], foot: 1880, lp: [120, 40], sh: [120, 660], ap: [70, 560], ak: .8, lead: true }),
  gym: { frames: 3, rate: 0, pad: [10, 10, 170, 10], draw(g, p, a, n) { const im = I[`g${a.who}${n}`], k = a.tall / I[`g${a.who}0`].height, w = im.width * k, h = im.height * k; if (n < 2 && !a.squat) shadow(g, 60, 0, 30, 5); g.drawImage(im, 60 - w / 2, -h, w, h); } },
  fence: { frames: 1, rate: 0, pad: [0, 0, 60, 10], draw(g) { // 흰 나무 울타리. 앉은 사람을 가린다
    for (let x = 0; x < W; x += 30) { g.fillStyle = x % 60 ? '#F4EACF' : '#E9DBB9'; g.beginPath(); g.moveTo(x + 1, 4); g.lineTo(x + 1, -15); g.lineTo(x + 15, -23); g.lineTo(x + 29, -15); g.lineTo(x + 29, 4); g.fill(); }
    g.fillStyle = '#C8452D'; g.fillRect(0, -9, W, 6); } },
  balloon: { frames: 1, rate: 0, pad: [2, 2, 180, 4], draw(g, p, a) { const im = I['bal' + a.look]; g.drawImage(im, 0, -120 * im.height / im.width, 120, 120 * im.height / im.width); } },
  // 곧은 띠 모양 연. 위아래로만 움직이는데, 천천히 찍으면 물결이 된다. y는 띠의 가운데
  kite: { frames: 1, rate: 0, pad: [4, 4, 70, 70], draw(g) { const h = I.ktail.height * 118 / I.ktail.width; g.drawImage(I.ktail, 0, -h * .62, 118, h);
    for (let x = 112; x < 372; x += 52) g.drawImage(I.kseg, 0, 0, I.kseg.width, I.kseg.height * .78, x, -19, 53, 38); g.fillStyle = '#176B72'; for (let x = 118; x < 372; x += 13) g.fillRect(x, 19, 8, 13);
    g.drawImage(I.khead, 362, -46, 118, 118 * I.khead.height / I.khead.width); } },
  truck: { frames: 1, rate: 0, pad: [2, 2, 160, 10], draw(g, p, a) { const h = 262 * I.truck.height / I.truck.width; shadow(g, 131, 1, 124, 6); g.drawImage(I.truck, 0, -h, 262, h);
    g.save(); g.translate(80, -h * .64); if (a.rev) g.scale(-1, 1); g.fillStyle = a.rev ? '#A8321C' : '#176B72'; g.font = '31px Han'; g.textAlign = 'center'; g.textBaseline = 'middle'; a.text.forEach((t, i) => g.fillText(t, 0, (i - .5) * 36 + 3)); g.restore(); } },
  dance: { frames: 24, rate: 7, pad: [6, 6, 150, 10], draw(g, p) {
    shadow(g, 225, 2, 200, 7); const by = i => s(p + i * 1.1) * 4, seg = (x, i) => g.drawImage(I.dseg, x, -128 + by(i), 112, 112 * I.dseg.height / I.dseg.width);
    const legs = (x, q) => { const k = .62 + .38 * Math.abs(s(q)); g.save(); g.translate(x, 0); g.scale(s(q) < 0 ? -k : k, 1); g.drawImage(I.dlegs, -31, -67, 62, 67); g.restore(); };
    [120, 205, 290, 372].forEach((x, i) => legs(x, p + i * 1.7)); g.drawImage(I.dtail, 0, -122 + by(0), 118, 118 * I.dtail.height / I.dtail.width); seg(92, 1); seg(158, 2); seg(224, 3); g.drawImage(I.dhead, 290, -146 + by(4) * .6, 150, 150 * I.dhead.height / I.dhead.width); } },
  gull: { frames: 24, rate: 7, pad: [6, 6, 24, 24], draw(g, p) { const w = s(p) * 13; g.translate(28, 0); g.strokeStyle = '#252B29'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-26, -w); g.quadraticCurveTo(-10, -9, 0, 0); g.quadraticCurveTo(10, -9, 26, -w); g.stroke(); g.fillStyle = '#F4EACF'; g.beginPath(); g.ellipse(0, 2, 11, 5, 0, 0, 7); g.fill(); } },
};
const baked = {}, keyOf = a => a.kind + (a.look ?? '') + (a.tall ?? '');
function bake(a) {
  const key = keyOf(a); if (baked[key]) return baked[key];
  const d = DRAW[a.kind], [l, r, t, b] = d.pad, list = [];
  for (let i = 0; i < d.frames; i++) { const c = canvas((a.L + l + r) * Q, (t + b) * Q), g = c.getContext('2d'); g.scale(Q, Q); g.translate(l, t); d.draw(g, i / d.frames * TAU, a, i); list.push(c); }
  return baked[key] = { list, l, t, rate: d.rate, n: d.frames };
}
// 이 장면에 나오는 것만 구워 두고 나머지는 지운다 (휴대폰 메모리)
export function prepare(scene) { const keep = new Set(scene.actors.map(keyOf)); for (const k in baked) if (!keep.has(k)) { baked[k].list.forEach(c => c.width = 0); delete baked[k]; } scene.actors.forEach(bake); }
// 시각 t의 모습: 몇 번째 그림 f를 얼마나 아래로(dy) 내려 그리고, 몇 줄(h)까지만 보일지
const pose = { b: null, f: null, y: 0, h: 0 };
function look(a, t) {
  const b = bake(a); let n = b.rate ? ((Math.floor((t * b.rate + a.x0) / TAU * b.n) % b.n) + b.n) % b.n : 0, dy = 0;
  if (a.air) { const h = hop(a, t); if (h > 0) { n = 2; dy = -h * HOP; } } else if (a.open) n = awake(a, t) ? 0 : 1; else if (a.squat) dy = SQUAT * (1 - rise(a, t)); else if (a.A) dy = -lift(a, t);
  pose.b = b; pose.f = b.list[n]; pose.y = a.y - b.t + dy; pose.h = a.squat ? Math.min(pose.f.height, (b.t - dy + 4) * Q) : pose.f.height; return pose;
}

// 물체 전부를 세계 좌표로 그린다. only: 고를 물체
export function actors(g, scene, t, only) {
  for (const a of scene.actors) { if (only && !only(a)) continue; const { b, f, y, h } = look(a, t); g.drawImage(f, 0, 0, f.width, h, leftOf(a, t) - b.l, y, f.width / Q, h / Q); }
}
// 사진의 세로줄 c부터 n줄. 사진 캔버스는 1칸이 Q픽셀
export function column(g, bg, scene, c, t, n = 1) {
  g.drawImage(bg, c, 0, n, H * Q, c, 0, n, H * Q);
  for (const a of scene.actors) {
    const { b, f, y, h } = look(a, t), sx = c - (leftOf(a, t) - b.l) * Q;
    if (sx > -1 && sx < f.width) { const x = Math.min(f.width - 1, Math.max(0, sx)); g.drawImage(f, x, 0, 1, h, c, y * Q, n, h); }
  }
}
// 배경: 위쪽 풍경은 그림, 물체가 서는 땅은 높이에 맞춰 코드로 그린다
export function ground(id) {
  if (id === 'beach') return beach();
  const c = canvas(W * Q, H * Q), g = c.getContext('2d'); g.scale(Q, Q); const box = (f, x, y, w, h) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
  g.drawImage(I[id], 0, 0, W, 506); const sand = tint => { g.drawImage(I.sand, 0, 506, W, 94); box(tint, 0, 506, W, 94); };
  if (id === 'station') { sand('rgba(226,196,160,.72)'); box('#C8452D', 0, 582, W, 5); box('#F4EACF', 0, 587, W, 3); box('#B98B6B', 0, 590, W, 10); g.fillStyle = '#C79C7A'; for (let y = 528, k = 0; y < 580; y += 27, k++) { g.fillRect(0, y, W, 1.6); for (let x = k % 2 * 60; x < W; x += 120) g.fillRect(x, y - 25, 1.6, 25); } }
  if (id === 'park') { sand('rgba(143,143,66,.93)'); for (let x = 0; x < W; x += 160) { g.fillStyle = 'rgba(244,234,207,.09)'; g.beginPath(); g.moveTo(x, 506); g.lineTo(x + 80, 506); g.lineTo(x + 66, 600); g.lineTo(x - 14, 600); g.fill(); } box('#F4EACF', 0, 562, W, 4); }
  if (id === 'hill') { sand('rgba(139,140,68,.93)'); g.strokeStyle = 'rgba(37,60,41,.35)'; g.lineWidth = 2; for (let i = 0; i < 90; i++) { const x = (i * 137) % W, y = 516 + (i * 53) % 78; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y - 7); g.moveTo(x + 5, y); g.lineTo(x + 9, y - 6); g.stroke(); } }
  if (id === 'night') { sand('rgba(67,86,86,.95)'); box('#7F8F88', 0, 506, W, 6); box('rgba(18,40,46,.6)', 0, 512, W, 3); for (let x = 10; x < W; x += 110) box('#C9B98A', x, 548, 56, 4);
    g.fillStyle = 'rgba(227,163,45,.16)'; for (let x = 60; x < W; x += 170) { g.beginPath(); g.ellipse(x, 526, 60, 9, 0, 0, 7); g.fill(); } }
  return c;
}
// 배경: 하늘~난간은 그림, 길과 산책로는 물체가 서는 높이에 맞춰 그린다
function beach() {
  const c = canvas(W * Q, H * Q), g = c.getContext('2d'); g.scale(Q, Q);
  const box = (f, x, y, w, h) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
  g.drawImage(I.beach, 0, 0, W, 470);
  box('#8E8467', 0, 436, W, 66); box('#A3987A', 0, 436, W, 5);
  for (let x = 20; x < W; x += 90) box('#E9DBB9', x, 466, 44, 4);
  box('#F2E6C6', 0, 498, W, 8); g.drawImage(I.sand, 0, 506, W, 94); box('rgba(214,170,96,.55)', 0, 506, W, 94);
  g.strokeStyle = '#C9A767'; g.lineWidth = 2;
  for (let x = -200; x < W + 200; x += 75) { g.beginPath(); g.moveTo(x + (600 - x) * .1, 506); g.lineTo(x - (600 - x) * .1, 600); g.stroke(); }
  g.beginPath(); g.moveTo(0, 545); g.lineTo(W, 545); g.stroke();
  return c;
}
// 인쇄 질감: 종이에 붙어 있어 물체가 늘어나도 점은 늘어나지 않는다
export function grain() {
  const c = canvas(W * Q, H * Q), g = c.getContext('2d'), im = g.createImageData(c.width, c.height), d = new Uint32Array(im.data.buffer);
  for (let i = 0; i < d.length; i++) { const r = Math.random(); d[i] = ((r > .965 ? 115 : r * 26) << 24 | 0xB9DBE9) >>> 0; }
  g.putImageData(im, 0, 0); return c;
}
