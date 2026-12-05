'use strict';
// 엔진: 화면 배율, 그림 불러오기, 입력, 타일 그림, 작은 글자
const TILE = 16, H_MAX = 222, W_MIN = 240, W_MAX = 520;
const Q = new URLSearchParams(location.search);

// ---------- 화면 ----------
const view = { k: 1, w: 320, h: 180, ox: 0, oy: 0, dw: 0, dh: 0, sl: 0, sr: 0 };
const safeProbe = document.createElement('div');   // 노치 여백(safe-area)을 재는 보이지 않는 칸
safeProbe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding-left:env(safe-area-inset-left);padding-right:env(safe-area-inset-right)';
document.body.appendChild(safeProbe);
const cv = document.getElementById('screen');
const ctx0 = cv.getContext('2d');
const buf = document.createElement('canvas');   // 게임 해상도로 그린 뒤 k배로 옮긴다
const ctx = buf.getContext('2d');

// 기획서 「화면」: k = ceil(기기 높이/222), 너비 240 미만이면 k를 줄임, 너비 520·높이 222 상한
function pickK(dw, dh) {
  let k = Math.max(1, Math.ceil(dh / H_MAX));
  while (k > 1 && Math.floor(dw / k) < W_MIN) k--;
  return [k, Math.min(Math.floor(dw / k), W_MAX), Math.min(Math.floor(dh / k), H_MAX)];
}

function resize() {
  const dpr = window.devicePixelRatio || 1;
  const cw = window.innerWidth, ch = window.innerHeight;
  const dw = Math.floor(cw * dpr), dh = Math.floor(ch * dpr);
  cv.width = dw; cv.height = dh;
  cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
  const [k, w, h] = pickK(dw, dh);
  Object.assign(view, { k, w, h, dw, dh, ox: Math.floor((dw - w * k) / 2), oy: Math.floor((dh - h * k) / 2) });
  const ps = getComputedStyle(safeProbe);   // 노치 여백을 게임 점으로(가운데 놓아 남은 띠만큼은 빼 줌)
  view.sl = Math.max(0, Math.ceil((parseFloat(ps.paddingLeft) * dpr - view.ox) / k));
  view.sr = Math.max(0, Math.ceil((parseFloat(ps.paddingRight) * dpr - (dw - view.ox - w * k)) / k));
  buf.width = w; buf.height = h;
  ctx.imageSmoothingEnabled = false;
  ctx0.imageSmoothingEnabled = false;
  document.getElementById('turn').hidden = !(ch > cw);
}

function present() {
  ctx0.fillStyle = '#0b0a12';
  ctx0.fillRect(0, 0, view.dw, view.dh);
  ctx0.drawImage(buf, 0, 0, view.w, view.h, view.ox, view.oy, view.w * view.k, view.h * view.k);
}

// ---------- 그림 ----------
const ART = {};   // 이름 → { img, cell:[w,h], frames:{이름:{i,h}} }
const IMG = {};   // 배경 등 통짜 그림
function loadImage(src) {
  return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(src); i.src = src; });
}
async function loadSheet(name) {
  const [img, meta] = await Promise.all([loadImage(`art/${name}.png`), fetch(`art/${name}.json`).then(r => r.json())]);
  ART[name] = { img, cell: meta.cell, frames: meta.frames, hand: meta.hand || {} };
}
async function loadAll(sheets, images) {
  await Promise.all([...sheets.map(loadSheet), ...images.map(async n => { IMG[n] = await loadImage(`art/${n}.png`); })]);
}

// 칸 그림 그리기: (x, 발 y) 기준, 가운데 정렬. flip=true면 좌우 뒤집기
function drawFrame(name, frame, x, footY, flip, alpha) {
  const s = ART[name]; if (!s) return;
  const f = s.frames[frame] || s.frames[Object.keys(s.frames)[0]];
  const [cw, ch] = s.cell;
  const dx = Math.round(x - cw / 2), dy = Math.round(footY - ch + 1);
  if (alpha !== undefined) ctx.globalAlpha = alpha;
  if (flip) {
    ctx.save(); ctx.translate(dx + cw, dy); ctx.scale(-1, 1);
    ctx.drawImage(s.img, f.i * cw, 0, cw, ch, 0, 0, cw, ch); ctx.restore();
  } else ctx.drawImage(s.img, f.i * cw, 0, cw, ch, dx, dy, cw, ch);
  if (alpha !== undefined) ctx.globalAlpha = 1;
}
// 칸 그림을 흰색 번쩍임으로(맞았을 때): 미리 만든 흰 그림을 씀
const WHITE = {};
function whiteSheet(name) {
  if (WHITE[name]) return WHITE[name];
  const s = ART[name]; const c = document.createElement('canvas');
  c.width = s.img.width; c.height = s.img.height;
  const g = c.getContext('2d'); g.drawImage(s.img, 0, 0);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  return (WHITE[name] = c);
}
function drawFlash(name, frame, x, footY, flip) {
  const s = ART[name]; if (!s) return;
  const f = s.frames[frame] || s.frames[Object.keys(s.frames)[0]];
  const [cw, ch] = s.cell; const img = whiteSheet(name);
  const dx = Math.round(x - cw / 2), dy = Math.round(footY - ch + 1);
  ctx.save(); if (flip) { ctx.translate(dx + cw, dy); ctx.scale(-1, 1); } else ctx.translate(dx, dy);
  ctx.drawImage(img, f.i * cw, 0, cw, ch, 0, 0, cw, ch); ctx.restore();
}

// ---------- 작은 글자(숫자·영문 대문자 3x5) ----------
const FONT = {
  0: '7 5 5 5 7', 1: '2 6 2 2 7', 2: '7 1 7 4 7', 3: '7 1 7 1 7', 4: '5 5 7 1 1', 5: '7 4 7 1 7', 6: '7 4 7 5 7', 7: '7 1 2 2 2', 8: '7 5 7 5 7', 9: '7 5 7 1 7',
  '/': '1 1 2 4 4', 'x': '0 5 2 5 0', '+': '0 2 7 2 0', '-': '0 0 7 0 0', ':': '0 2 0 2 0', '.': '0 0 0 0 2', ' ': '0 0 0 0 0',
  L: '4 4 4 4 7', V: '5 5 5 5 2', E: '7 4 6 4 7', X: '5 5 2 5 5', P: '7 5 7 4 4', '!': '2 2 2 0 2', '?': '7 1 2 0 2',
};
function text(str, x, y, color, scale) {
  const s = scale || 1; ctx.fillStyle = color || '#fff4e0';
  let cx = x;
  for (const ch of String(str)) {
    const rows = (FONT[ch] || FONT[' ']).split(' ');
    for (let r = 0; r < 5; r++) { const v = +rows[r]; for (let c = 0; c < 3; c++) if (v & (4 >> c)) ctx.fillRect(cx + c * s, y + r * s, s, s); }
    cx += 4 * s;
  }
  return cx - x;
}
function textShadow(str, x, y, color, scale) {
  text(str, x + 1, y + 1, '#14121f', scale); return text(str, x, y, color, scale);
}

// ---------- 입력 ----------
const keys = { left: false, right: false, jump: false, slash: false, down: false };
const pressed = { jump: false, slash: false, pause: false };  // 이번 틱에 새로 누름
const released = { jump: false, slash: false };
function setKey(name, on) {
  if (on && !keys[name]) { if (name in pressed) pressed[name] = true; }
  if (!on && keys[name]) { if (name in released) released[name] = true; }
  keys[name] = on;
}
const KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'jump', ArrowUp: 'jump', KeyW: 'jump', KeyK: 'jump',
  KeyZ: 'slash', KeyJ: 'slash', ArrowDown: 'down', KeyS: 'down' };
addEventListener('keydown', e => {
  if (e.code === 'Escape' || e.code === 'KeyP') { pressed.pause = true; return; }
  const k = KEYMAP[e.code]; if (!k) return;
  e.preventDefault(); if (!e.repeat) setKey(k, true);
});
addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) { e.preventDefault(); setKey(k, false); } });
addEventListener('blur', () => { for (const k in keys) setKey(k, false); });

// 터치 이동: 떠다니는 조이스틱. 왼쪽 절반에 엄지를 댄 자리가 가운데, 좌우로 DEAD 넘게 밀면 그쪽으로 걸음
const touchEl = document.getElementById('touch');
const stick = document.getElementById('stick'), stickBase = document.getElementById('stickBase'), stickKnob = document.getElementById('stickKnob');
const STICK = { DEAD: 10, R: 36 };   // 멈춤 범위·손잡이 최대 거리(CSS 점)
let stickId = null, stickX = 0;
function stickHome() {   // 손을 뗐을 때: 왼쪽 아래 기본 자리에 흐리게
  stickBase.style.left = 'calc(64px + env(safe-area-inset-left))'; stickBase.style.top = 'calc(100% - 64px - env(safe-area-inset-bottom))';
  stickKnob.style.transform = ''; stickBase.classList.remove('on');
}
function stickMove(cx) {
  let dx = cx - stickX;
  if (Math.abs(dx) > STICK.R) { stickX = cx - Math.sign(dx) * STICK.R; dx = Math.sign(dx) * STICK.R; stickBase.style.left = stickX + 'px'; }   // 가운데가 손가락을 따라와 반대로 빨리 꺾임
  stickKnob.style.transform = `translateX(${dx}px)`;
  setKey('left', dx < -STICK.DEAD); setKey('right', dx > STICK.DEAD);
}
stick.addEventListener('pointerdown', e => {
  e.preventDefault(); Audio2.wake(); if (stickId !== null) return;
  stickId = e.pointerId; stick.setPointerCapture(e.pointerId); stickX = e.clientX;
  stickBase.style.left = e.clientX + 'px'; stickBase.style.top = e.clientY + 'px'; stickBase.classList.add('on'); stickMove(e.clientX);
});
stick.addEventListener('pointermove', e => { if (e.pointerId === stickId) stickMove(e.clientX); });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) stick.addEventListener(ev, e => {
  if (e.pointerId !== stickId) return; stickId = null; setKey('left', false); setKey('right', false); stickHome();
});
stickHome();
function holdButton(id, key) {
  const el = document.getElementById(id); const ids = new Set();
  el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); ids.add(e.pointerId); setKey(key, true); el.classList.add('on'); Audio2.wake(); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, e => {
    if (!ids.delete(e.pointerId)) return; if (ids.size === 0) { setKey(key, false); el.classList.remove('on'); }
  });
}
holdButton('bJ', 'jump'); holdButton('bA', 'slash');
document.addEventListener('contextmenu', e => e.preventDefault());

// ---------- 타일 그림(장소마다 색) ----------
const PAL = {
  1: { top: '#d9a066', topHi: '#f2c48a', body: '#8f5a3c', bodyLo: '#6b3f2a', line: '#3b2418', plank: '#e06b5a', plankLo: '#9c3b35', sky: '#1d1b3a', deco: ['#e06b5a', '#5aa0e0', '#f2d25a', '#6cc070'] },
  2: { top: '#c9925a', topHi: '#e8b97c', body: '#7d5233', bodyLo: '#5c3a22', line: '#2e1d12', plank: '#f2d25a', plankLo: '#b58f2a', sky: '#1b2238', deco: ['#f2d25a', '#e06b5a', '#7fc0e8', '#f5f0e0'] },
  3: { top: '#a8703f', topHi: '#c98f58', body: '#6e4426', bodyLo: '#4f2f1a', line: '#26160b', plank: '#9a5ad0', plankLo: '#64348f', sky: '#22182a', deco: ['#c04a4a', '#4a7ac0', '#4ab07a', '#d0a040'] },
  4: { top: '#e8f2f5', topHi: '#ffffff', body: '#9cc8d8', bodyLo: '#78a8bc', line: '#2b4a5a', plank: '#f5e05a', plankLo: '#c0a82a', sky: '#152a33', deco: ['#ffffff', '#9cc8d8', '#f5e05a', '#f09cc0'] },
  5: { top: '#9a7a5a', topHi: '#b89878', body: '#5e4632', bodyLo: '#45331f', line: '#1f150c', plank: '#b8a080', plankLo: '#7a6448', sky: '#1e1820', deco: ['#c8b89a', '#8a7a68', '#d6cdb8', '#6a5a48'] },
  6: { top: '#7a3fa0', topHi: '#a868d0', body: '#4a2066', bodyLo: '#36164c', line: '#140a1e', plank: '#f2c84a', plankLo: '#b08a20', sky: '#1a0f24', deco: ['#f2c84a', '#e05a8a', '#5ad0e0', '#ffffff'] },
};
const TILECACHE = {};
function tileImg(world, kind) {
  const key = world + kind; if (TILECACHE[key]) return TILECACHE[key];
  const p = PAL[world]; const c = document.createElement('canvas'); c.width = c.height = TILE; const g = c.getContext('2d');
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  if (kind === 'top' || kind === 'fill') {
    R(0, 0, 16, 16, p.body);
    // 나뭇결·줄눈
    for (let y = 3; y < 16; y += 5) R(((y * 7) % 11), y, 6, 1, p.bodyLo);
    R(0, 15, 16, 1, p.bodyLo);
    if (kind === 'top') { R(0, 0, 16, 4, p.top); R(0, 0, 16, 1, p.topHi); R(0, 4, 16, 1, p.line); }
  } else if (kind === 'plank') {
    R(0, 0, 16, 7, p.plank); R(0, 0, 16, 1, '#ffffff55'); R(0, 6, 16, 1, p.plankLo); R(0, 7, 16, 1, p.line);
    R(7, 1, 1, 5, p.plankLo);
  } else if (kind === 'spike') {
    g.fillStyle = '#c8ced8';
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(i * 4, 16); g.lineTo(i * 4 + 2, 7); g.lineTo(i * 4 + 4, 16); g.fill(); }
    g.fillStyle = '#5a6270'; for (let i = 0; i < 4; i++) R(i * 4 + 2, 9, 1, 7, '#8a92a0');
  } else if (kind === 'ice') {
    R(0, 0, 16, 16, p.body); R(0, 0, 16, 4, '#f4fbff'); R(1, 1, 5, 1, '#ffffff'); R(10, 2, 3, 1, '#ffffff');
    R(0, 4, 16, 1, p.line); g.fillStyle = '#ffffff88'; g.beginPath(); g.arc(11, 9, 2, 0, 7); g.fill();
  } else if (kind === 'block') {  // 부서지는 책 벽·상자
    const col = p.deco[0];
    R(0, 0, 16, 16, p.line); R(1, 1, 14, 14, col); R(1, 1, 14, 2, '#ffffff55'); R(1, 13, 14, 2, '#00000044');
    R(3, 5, 10, 1, '#00000055'); R(3, 9, 10, 1, '#00000055');
  }
  return (TILECACHE[key] = c);
}

// ---------- 도우미 ----------
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
function toast(msg, ms) {
  const t = document.getElementById('toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.tm); toast.tm = setTimeout(() => { t.hidden = true; }, ms || 1600);
}
