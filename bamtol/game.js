'use strict';
// 데굴데굴 밤톨이 — 기획서.md 가 규격. 외부 라이브러리 없음.
const Q = new URLSearchParams(location.search);
const MUTE = Q.get('mute') === '1', SKIP = Q.get('skip') === '1', GOD = Q.get('god') === '1';
const V = '2612200852';
const HAS_VIDEO = false; // video/intro.mp4·ending.mp4 를 넣으면 true
const W = 540, H = 960, TOP = 80;
const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const rint = n => Math.floor(Math.random() * n);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- 그림: 파일이 있으면 onload 뒤 그림, 없으면 색 동그라미+글자 ----------
const IMG = {};
['bam_stand', 'bam_ball', 'bam_ouch', 'bam_cheer', 'hat_1', 'hat_2', 'hat_3', 'hat_4',
  'en1_walk', 'en1_shoot', 'en2_walk', 'en2_shoot', 'en3_walk', 'en3_shoot', 'en4_walk', 'en4_shoot', 'en5_walk', 'en5_shoot',
  'boss_mole', 'boss_jelly', 'boss_puffer_big', 'boss_puffer_small', 'boss_owl', 'boss_mungge', 'boss_mungge_small',
  'fr_rabbit', 'fr_squirrel', 'fr_duck', 'fr_owl', 'bg1', 'bg2', 'bg3', 'bg4', 'bg5', 'title', 'map',
  'cut_intro', 'cut_1', 'cut_2', 'cut_3', 'cut_4', 'cut_final', 'cut_ending',
  'orb', 'candy', 'heart', 'ob_mushroom', 'ob_sticky', 'ob_pinwheel'].forEach(n => {
  const im = new Image();
  im.onload = () => { IMG[n] = im; };
  im.onerror = () => {};
  im.src = 'img/' + n + '.webp?v=' + V;
});

// ---------- 소리: 파일이 없으면 조용히 넘어감 ----------
const SND = {};
let curBgm = null, bgmEl = null;
if (!MUTE) ['bgm_title', 'bgm_field', 'bgm_boss', 'bgm_ending', 'sfx_pull', 'sfx_launch', 'sfx_pop', 'sfx_wall', 'sfx_ouch', 'sfx_candy', 'sfx_star', 'sfx_clear'].forEach(n => {
  const a = new Audio();
  a.preload = 'auto';
  a.addEventListener('canplaythrough', () => { if (SND[n]) return; SND[n] = a; if (n === curBgm) music(n, true); }, { once: true });
  a.addEventListener('error', () => {});
  a.src = 'sound/' + n + '.mp3?v=' + V;
});
function sfx(n, rate) {
  if (MUTE || !S.sfx || !SND[n]) return;
  const a = SND[n].cloneNode();
  a.preservesPitch = false;
  a.playbackRate = rate || 1;
  a.volume = 0.8;
  a.play().catch(() => {});
}
function music(n, force) {
  if (n === curBgm && !force) return;
  curBgm = n;
  if (bgmEl) { bgmEl.pause(); bgmEl = null; }
  if (MUTE || !S.music || !n || !SND[n]) return;
  bgmEl = SND[n];
  bgmEl.loop = true;
  bgmEl.volume = 0.5;
  bgmEl.currentTime = 0;
  bgmEl.play().catch(() => {});
}

// ---------- 저장 ----------
const KEY = 'bamtori_save_v1';
const DEF = () => ({ name: '밤톨이', color: 0, stars: Array(15).fill(0), loss: Array(15).fill(0), candy: 0, up: { pow: 0, heart: 0, mag: 0 }, hats: [], hat: -1, seen: {}, cheer: 0, time: 0, music: true, sfx: true, started: false });
function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) return Object.assign(DEF(), d); } catch (e) { /* 저장 못 읽으면 새로 */ }
  return DEF();
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장 못 해도 계속 놀기 */ } }
let S = load();

const SPINE = ['#8b5a2b', '#ff7aa8', '#ffb02e', '#6cc644', '#3fb6f0', '#9b7bf2', '#ff5a5a', '#fffdf5'];
const HATS = [{ n: '도토리 모자', c: '#a86b32', p: 40 }, { n: '꽃 화관', c: '#ff8fb8', p: 70 }, { n: '별 모자', c: '#ffd23f', p: 100 }, { n: '달 왕관', c: '#c9b6ff', p: 150 }];
const UPS = [{ k: 'pow', n: '힘', d: '더 세게 날아가요', p: [40, 80, 140] }, { k: 'heart', n: '하트', d: '하트 +1', p: [120] }, { k: 'mag', n: '자석', d: '별사탕을 멀리서 끌어와요', p: [30, 60, 100] }];
const maxHearts = () => 3 + S.up.heart;
const maxSpd = () => 1150 * (1 + 0.08 * S.up.pow);
const magR = () => 110 + 60 * S.up.mag;

// ---------- 화면 크기 ----------
const stageEl = $('stage'), cv = $('cv'), ctx = cv.getContext('2d');
const FS_OK = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen); // 아이폰은 없음
let scale = 1, ck = 1;
function resize() {
  scale = Math.min(innerWidth / W, innerHeight / H);
  stageEl.style.transform = `translate(${(innerWidth - W * scale) / 2}px,${(innerHeight - H * scale) / 2}px) scale(${scale})`;
  ck = Math.min(2, scale * (devicePixelRatio || 1));
  cv.width = Math.round(W * ck); cv.height = Math.round(H * ck);
  // 판 바깥에 자리가 있으면 늘 보이는 전체 화면 단추(자리가 없으면 제목·멈춤 화면의 단추를 씀)
  const sx = (innerWidth - W * scale) / 2, sy = (innerHeight - H * scale) / 2, fs = $('fs');
  fs.style.display = FS_OK && (sx >= 60 || sy >= 60) ? '' : 'none';
  fs.style.top = (sx >= 60 ? 10 : (sy - 48) / 2) + 'px';
}
addEventListener('resize', resize);
resize();

// ---------- 화면 바꾸기 ----------
let screen = 'title';
function show(name) {
  screen = name;
  document.querySelectorAll('.scr').forEach(e => e.classList.toggle('on', e.id === 's-' + name));
  if (name !== 'play') document.body.style.setProperty('--bgc', '#2b2756');
  // 판 바깥 빈 곳: 지금 화면 그림을 흐리게 크게 깔아 화면을 채움
  const bd = { title: 'title', map: 'map', ending: 'cut_ending' }[name] || (name === 'cut' && cut ? cut.img : G ? 'bg' + G.st.ch : 'title');
  $('bd').style.backgroundImage = `url(img/${bd}.webp?v=${V})`;
  if (name === 'title' || name === 'map') music('bgm_title');
  if (name === 'ending') music('bgm_ending');
}
function syncSoundBtns() {
  document.querySelectorAll('.b-music').forEach(b => { b.textContent = '음악 ' + (S.music ? '켬' : '끔'); });
  document.querySelectorAll('.b-sfx').forEach(b => { b.textContent = '효과음 ' + (S.sfx ? '켬' : '끔'); });
}
function toggleMusic() { S.music = !S.music; save(); syncSoundBtns(); if (S.music) music(curBgm, true); else if (bgmEl) { bgmEl.pause(); bgmEl = null; } }
function toggleSfx() { S.sfx = !S.sfx; save(); syncSoundBtns(); }
function toggleFull() {
  const d = document, e = d.documentElement;
  const r = (d.fullscreenElement || d.webkitFullscreenElement) ? (d.exitFullscreen || d.webkitExitFullscreen).call(d) : (e.requestFullscreen || e.webkitRequestFullscreen).call(e);
  if (r && r.catch) r.catch(() => {});
}
function syncFull() {
  const on = !!(document.fullscreenElement || document.webkitFullscreenElement);
  document.querySelectorAll('.b-full').forEach(b => { b.textContent = on ? '전체 화면 끄기' : '전체 화면'; b.classList.toggle('hide', !FS_OK); });
  $('fs').setAttribute('aria-label', on ? '전체 화면 끄기' : '전체 화면');
}
document.addEventListener('fullscreenchange', syncFull); document.addEventListener('webkitfullscreenchange', syncFull);
document.querySelectorAll('.b-music').forEach(b => b.onclick = toggleMusic);
document.querySelectorAll('.b-sfx').forEach(b => b.onclick = toggleSfx);
document.querySelectorAll('.b-full').forEach(b => b.onclick = toggleFull);
$('fs').onclick = toggleFull; syncFull();
syncSoundBtns();

// ---------- 1 제목 ----------
let pickColor = 0;
SPINE.forEach((c, i) => {
  const b = document.createElement('button');
  b.style.background = c;
  b.title = '가시 색 ' + (i + 1);
  b.onclick = () => { pickColor = i; document.querySelectorAll('#colors button').forEach((x, j) => x.classList.toggle('on', j === i)); };
  $('colors').appendChild(b);
});
function showTitle() {
  show('title');
  $('b-cont').classList.toggle('hide', !S.started);
  $('setup').classList.add('hide');
}
$('b-start').onclick = () => {
  $('setup').classList.remove('hide');
  $('setup-warn').classList.toggle('hide', !S.started);
  $('in-name').value = S.started ? S.name : '밤톨이';
  pickColor = S.started ? S.color : 0;
  document.querySelectorAll('#colors button').forEach((x, j) => x.classList.toggle('on', j === pickColor));
};
$('b-setup-x').onclick = () => $('setup').classList.add('hide');
$('b-go').onclick = () => {
  const keep = { music: S.music, sfx: S.sfx };
  S = Object.assign(DEF(), keep, { name: ($('in-name').value.trim() || '밤톨이').slice(0, 6), color: pickColor, started: true });
  save();
  $('in-name').blur();
  playVideo('intro', () => playCut('intro', 'cut_intro', showMap));
};
$('b-cont').onclick = showMap;

// ---------- 2 지도 + 가게 ----------
// 지도 그림(map.webp)의 점선 길 위 자리
const NODE_XY = [[210, 915], [330, 850], [390, 775], [210, 745], [300, 695], [365, 645], [240, 575], [330, 505], [150, 470], [240, 420], [265, 350], [320, 290], [240, 230], [300, 160], [190, 170]];
const CH_LABEL_Y = [840, 735, 590, 375, 200];
const nodePos = i => ({ x: NODE_XY[i][0], y: NODE_XY[i][1] });
const unlocked = i => i === 0 || S.stars[i - 1] > 0;
function showMap() {
  show('map');
  $('shop').classList.add('hide');
  const box = $('nodes');
  box.innerHTML = '';
  CHAPTERS.forEach((ch, c) => {
    const l = document.createElement('div');
    l.className = 'chname';
    l.style.top = CH_LABEL_Y[c] + 'px';
    l.textContent = (c + 1) + '장 ' + ch.name;
    box.appendChild(l);
  });
  STAGES.forEach((st, i) => {
    const b = document.createElement('button'), p = nodePos(i), open = unlocked(i);
    b.className = 'node' + (st.boss ? ' boss' : '');
    b.style.left = p.x + 'px'; b.style.top = p.y + 'px';
    b.innerHTML = (open ? st.id + (st.boss ? '<br>두목' : '') : '🔒') + '<span class="st">' + (open ? '★'.repeat(S.stars[i]) + '☆'.repeat(3 - S.stars[i]) : '') + '</span>';
    b.disabled = !open;
    b.onclick = () => startFlow(i);
    box.appendChild(b);
  });
  $('map-candy').textContent = '별사탕 ' + S.candy + '   ★ ' + totalStars() + '/45';
  const done = S.stars[14] > 0;
  $('todo').classList.toggle('hide', !done);
  if (done) $('todo').textContent = '다음 할 거리: 별 45개(' + totalStars() + ') · 모자 4개(' + S.hats.length + ') · 판 다시 하기';
}
const totalStars = () => S.stars.reduce((a, b) => a + b, 0);
$('b-title').onclick = showTitle;
$('b-shop').onclick = () => { $('shop').classList.remove('hide'); renderShop(); };
$('b-shop-x').onclick = () => { $('shop').classList.add('hide'); showMap(); };
function renderShop() {
  $('shop-candy').textContent = '(별사탕 ' + S.candy + ')';
  const list = $('shop-list');
  list.innerHTML = '';
  const row = (label, btn, price, ok, act) => {
    const d = document.createElement('div'), b = document.createElement('button');
    d.className = 'item';
    d.innerHTML = '<span>' + label + '</span>';
    b.textContent = btn;
    b.disabled = !ok;
    b.onclick = () => { if (price) { if (S.candy < price) return; S.candy -= price; } act(); save(); sfx('sfx_candy'); renderShop(); };
    d.appendChild(b);
    list.appendChild(d);
  };
  UPS.forEach(u => {
    const lv = S.up[u.k], max = u.p.length, price = u.p[lv];
    row(u.n + ' ' + '●'.repeat(lv) + '○'.repeat(max - lv) + '<br><small>' + u.d + '</small>', lv >= max ? '다 올림' : price + ' 사탕', price, lv < max && S.candy >= price, () => { S.up[u.k]++; });
  });
  HATS.forEach((h, i) => {
    const own = S.hats.includes(i);
    if (own) row(h.n, S.hat === i ? '벗기' : '쓰기', 0, true, () => { S.hat = S.hat === i ? -1 : i; });
    else row(h.n, h.p + ' 사탕', h.p, S.candy >= h.p, () => { S.hats.push(i); S.hat = i; });
  });
}

// ---------- 5 컷신 + 영상 ----------
let cut = null;
const CUTCAP = { cut_intro: '달님과 꿈 구슬', cut_1: '민들레 언덕의 콩이', cut_2: '사탕 숲의 도토', cut_3: '푸딩 호수의 퐁이', cut_4: '구름 다락방의 부엉이 박사', cut_final: '달빛 탑의 뭉게', cut_ending: '달 위에서 쿨쿨' };
function playCut(key, img, done, force) {
  if (SKIP || (S.seen[key] && !force)) { done(); return; }
  S.seen[key] = 1; save();
  cut = { key, lines: SCRIPT[key], i: -1, img, done, timer: 0, voice: null };
  show('cut');
  music(key === 'ending' ? 'bgm_ending' : 'bgm_title');
  nextLine();
}
function stopVoice() { if (cut) { clearTimeout(cut.timer); if (cut.voice) { cut.voice.onended = cut.voice.onerror = null; cut.voice.pause(); cut.voice = null; } } }
function nextLine() {
  if (!cut) return;
  stopVoice();
  cut.i++;
  if (cut.i >= cut.lines.length) { const d = cut.done; cut = null; d(); return; }
  const ln = cut.lines[cut.i], c = cut, text = ln.text.replace(/\{name\}/g, S.name);
  $('sub').textContent = text;
  const later = ms => { clearTimeout(c.timer); c.timer = setTimeout(() => { if (cut === c) nextLine(); }, ms); };
  const byLen = () => later(1500 + text.length * 110); // 소리 없으면 글자 수 비례
  if (MUTE || !S.sfx) { byLen(); return; }
  const a = new Audio('voice/' + ln.id + '.mp3?v=' + V);
  c.voice = a;
  a.onended = () => later(600);
  a.onerror = byLen;
  a.play().catch(byLen);
}
$('s-cut').addEventListener('click', e => { if (e.target.id !== 'b-cut-skip') nextLine(); });
$('b-cut-skip').onclick = () => { if (!cut) return; stopVoice(); const d = cut.done; cut = null; d(); };

function playVideo(name, done) {
  if (SKIP || !HAS_VIDEO) { done(); return; } // 영상 파일을 만들지 않기로 함: 그림 컷신으로 대신(404 오류 방지)
  const box = $('vbox'), v = $('vid');
  let over = false;
  const fin = () => { if (over) return; over = true; v.onended = v.onerror = null; v.pause(); v.removeAttribute('src'); v.load(); box.classList.add('hide'); if (bgmEl) bgmEl.play().catch(() => {}); done(); };
  box.classList.remove('hide');
  v.muted = MUTE || !S.music;
  v.onended = fin; v.onerror = fin;
  $('b-vskip').onclick = fin;
  if (bgmEl) bgmEl.pause();
  v.src = 'video/' + name + '.mp4?v=' + V;
  v.play().catch(fin);
}

// ---------- 6 엔딩 ----------
function endingFlow() {
  playVideo('ending', () => playCut('ending', 'cut_ending', showEnding, true));
}
function showEnding() {
  show('ending');
  const t = Math.round(S.time), m = Math.floor(t / 60);
  $('e-title').textContent = S.name + '의 모험 기록';
  $('e-rec').innerHTML = '걸린 시간: ' + m + '분 ' + (t % 60) + '초<br>모은 별: ' + totalStars() + ' / 45<br>친구들이 응원한 횟수: ' + S.cheer + '번';
}
$('b-emap').onclick = showMap;

// ---------- 판 흐름 ----------
let G = null;
const LOG = [];
function startFlow(i) {
  if (i === 14 && !S.seen.final) playCut('final', 'cut_final', () => startStage(14));
  else startStage(i);
}
const BORDER = [[0, TOP, W, TOP], [W, TOP, W, H], [W, H, 0, H], [0, H, 0, TOP]];
function startStage(i, bonus) {
  const st = STAGES[i], ch = CHAPTERS[st.ch - 1];
  G = {
    i, st, ch, t: 0, walls: BORDER.concat(st.walls),
    p: { x: 270, y: 880, vx: 0, vy: 0, r: 22, roll: false, inv: 1, rot: 0, ouch: 0, sq: 0, home: null },
    hearts: maxHearts() + (bonus || 0), energy: 3, en: [], bul: [], fx: [], candies: [], shadows: [],
    wave: 0, group: 0, waveShots: [0, 0, 0], shots: 0, lost: 0, combo: 0, got: 0, hitstop: 0, shake: 0,
    pend: null, paused: false, end: 0, win: false, cause: '', minT: 4, homing: i === 0, aimT: 0,
  };
  document.body.style.setProperty('--bgc', ch.color);
  $('pause').classList.add('hide');
  show('play');
  music(st.boss ? 'bgm_boss' : 'bgm_field');
  if (st.boss) { G.en.push(makeBoss(st.boss)); spawnMinions(st.minions.n); }
  else queueGroup(st.waves[0][0], 0.6);
}
function queueGroup(list, delay) {
  G.pend = { t: delay == null ? 1 : delay, list };
}
function mkEnemy(t, x, y) {
  const c = G.st.ch, a = rand(0, 6.28), sp = 32 + 6 * c;
  return { k: t, x, y, vx: t === 'w' ? Math.cos(a) * sp : 0, vy: t === 'w' ? Math.sin(a) * sp : 0, r: 20, hp: 1, t: rand(0, 2), fire: rand(1.2, 2.5), born: 0.25, die: 0 };
}
function freeSpot() {
  for (let n = 0; n < 60; n++) {
    const x = rand(60, 480), y = rand(140, 700);
    if (Math.hypot(x - G.p.x, y - G.p.y) < 160) continue;
    if (G.st.obs.some(o => Math.hypot(o.x - x, o.y - y) < o.r + 40)) continue;
    if (G.en.some(e => Math.hypot(e.x - x, e.y - y) < e.r + 50)) continue;
    return { x, y };
  }
  return { x: 270, y: 200 };
}
function spawnMinions(n) {
  for (let k = 0; k < n; k++) { const s = freeSpot(); G.en.push(mkEnemy(G.st.minions.t, s.x, s.y)); }
}

// ---------- 두목 = 상태 기계 (약점 상태일 때만 맞음) ----------
function makeBoss(d) {
  const b = { k: 'boss', type: d.type, x: d.x, y: d.y, vx: 40, vy: 30, r: 40, hp: 6, st: 1, state: '', weak: false, solid: true, hurt: 0, talk: 0, say: '', sayT: 0, face: Math.PI / 2, pa: 0, pins: [], holes: d.holes, lines: d.talk, phase: 0, size: 3, born: 0.3, die: 0 };
  if (d.type === 'mole' || d.type === 'mungge') { b.state = 'hide'; b.st = 1.2; }
  if (d.type === 'mungge') b.hp = 4;
  if (d.type === 'puffer') { b.state = 'big'; b.st = 4; }
  if (d.type === 'jelly') { b.hp = 1; b.r = 52; }
  say(b, d.talk[0]);
  return b;
}
function say(b, txt) { b.say = txt; b.sayT = 2.2; }
function wander(b, dt, sp) {
  const v = Math.hypot(b.vx, b.vy) || 1;
  b.vx = b.vx / v * sp; b.vy = b.vy / v * sp;
  b.x += b.vx * dt; b.y += b.vy * dt;
  if (b.x < b.r || b.x > W - b.r) { b.vx *= -1; b.x = clamp(b.x, b.r, W - b.r); }
  if (b.y < TOP + b.r || b.y > 760 - b.r) { b.vy *= -1; b.y = clamp(b.y, TOP + b.r, 760 - b.r); }
}
const turnTo = (a, t, m) => { let d = Math.atan2(Math.sin(t - a), Math.cos(t - a)); return a + clamp(d, -m, m); };
const behind = b => { const a = Math.atan2(G.p.y - b.y, G.p.x - b.x); return Math.abs(Math.atan2(Math.sin(a - b.face), Math.cos(a - b.face))) > Math.PI * 2 / 3; };
const BOSS = {
  mole(b, dt) { // 구멍에서 1.5초 튀어나옴 = 약점
    b.r = 34; b.st -= dt;
    if (b.state === 'up') { if (b.st <= 0) { b.state = 'hide'; b.st = 1.2; } }
    else if (b.st <= 0) {
      const hs = b.holes.filter(h => Math.hypot(h[0] - G.p.x, h[1] - G.p.y) > 90 && (h[0] !== b.x || h[1] !== b.y));
      const h = hs.length ? hs[rint(hs.length)] : b.holes[0];
      b.x = h[0]; b.y = h[1]; b.state = 'up'; b.st = 1.5;
    }
    b.weak = b.solid = b.state === 'up';
  },
  moleHit(b) { b.state = 'hide'; b.st = 1.0; b.weak = b.solid = false; },
  puffer(b, dt) { // 부풀었다(밀쳐냄) ↔ 바람 빠짐(3초, 약점)
    b.st -= dt;
    if (b.st <= 0) { b.state = b.state === 'big' ? 'small' : 'big'; b.st = b.state === 'big' ? 4 : 3; }
    b.weak = b.state === 'small'; b.solid = true; b.r = b.weak ? 34 : 58;
    wander(b, dt, b.weak ? 30 : 45);
  },
  pufferHit(b) { if (b.hp > 0) { b.state = 'big'; b.st = 4; } },
  owl(b, dt) { // 등 뒤(얼굴 반대쪽 120°)로 맞혀야 약점, 바람개비 2개가 둘레를 돎
    b.r = 40; b.solid = true;
    b.face = turnTo(b.face, Math.atan2(G.p.y - b.y, G.p.x - b.x), (G.p.roll ? 0.4 : 1.6) * dt);
    b.pa += 1.3 * dt;
    b.pins = [0, Math.PI].map(o => ({ t: 'pin', x: b.x + Math.cos(b.pa + o) * 120, y: b.y + Math.sin(b.pa + o) * 120, r: 26 }));
    b.weak = behind(b);
  },
  owlHit() {},
  jelly(b, dt) { b.weak = b.solid = true; wander(b, dt, [0, 95, 70, 50][b.size]); },
};
const bossFn = b => b.type === 'mungge' ? ['mole', 'puffer', 'owl'][b.phase] : b.type;
function updBoss(b, dt) {
  b.hurt -= dt; b.sayT -= dt;
  if (b.talk > 0) { b.talk -= dt; b.weak = false; b.pins = []; return; }
  BOSS[bossFn(b)](b, dt);
}
function hitBoss(b) {
  const p = G.p;
  if (bossFn(b) === 'owl' && !(b.talk > 0)) b.weak = behind(b); // 부딪힌 그 순간 위치로 판정
  if (b.talk > 0 || b.hurt > 0 || !b.weak) {
    bounceOff(p, b, b.type !== 'jelly' && bossFn(b) === 'puffer' && !b.weak ? 1.5 : 1);
    if (b.hurt <= 0) { fxText(b.x, b.y - b.r - 10, '띵', '#fff'); sfx('sfx_wall'); }
    return;
  }
  bounceOff(p, b, 1);
  b.hurt = 0.35; b.hp--;
  scoreHit(b.x, b.y);
  if (b.type === 'jelly') {
    flower(b.x, b.y, b.r);
    if (b.size > 1) {
      b.dead = true;
      for (const s of [-1, 1]) {
        const n = { ...b, dead: false, size: b.size - 1, r: [0, 26, 38][b.size - 1], hp: 1, x: b.x + s * 20, y: b.y, vx: s * 80, vy: -60, hurt: 0.4, sayT: 0, born: 0.2 };
        G.en.push(n);
      }
    } else if (!G.en.some(e => e !== b && e.type === 'jelly' && !e.dead && !e.die)) { b.die = 1.8; say(b, b.lines[1]); } // 마지막 말을 보이고 사라짐
    else b.dead = true;
    return;
  }
  BOSS[bossFn(b) + 'Hit'](b);
  if (b.hp <= 0) {
    if (b.type === 'mungge' && b.phase < 2) {
      b.phase++; b.hp = 4; b.talk = 2.2; b.x = 270; b.y = 380; b.state = b.phase === 1 ? 'big' : ''; b.st = 4; b.solid = true;
      say(b, b.lines[b.phase]);
    } else { b.die = 1.8; flower(b.x, b.y, b.r * 1.6); say(b, b.lines[b.lines.length - 1]); for (let k = 0; k < 8; k++) dropCandy(b.x, b.y, 1); } // 마지막 말을 보이고 사라짐
  }
}
function bossHP() {
  const bs = G.en.filter(e => e.k === 'boss' && !e.dead);
  if (!bs.length) return [0, 1];
  if (bs[0].type === 'jelly') return [bs.reduce((a, e) => a + [0, 1, 3, 7][e.size], 0), 7];
  if (bs[0].type === 'mungge') return [(2 - bs[0].phase) * 4 + bs[0].hp, 12];
  return [bs[0].hp, 6];
}

// ---------- 맞히기 ----------
const SCALE = [0, 2, 4, 5, 7, 9, 11, 12];
function scoreHit(x, y) {
  G.combo++;
  G.energy = Math.min(3, G.energy + 1);
  G.hitstop = 0.06; G.shake = 7;
  sfx('sfx_pop', Math.pow(2, SCALE[Math.min(G.combo - 1, 7)] / 12));
  if (G.combo >= 2) fxText(x, y - 30, G.combo + '연속!', '#ff5fa2');
  dropCandy(x, y, G.combo);
  if (G.p.home) G.p.home = null;
}
function dropCandy(x, y, n) {
  for (let k = 0; k < Math.min(n, 8); k++) G.candies.push({ x, y, vx: rand(-160, 160), vy: rand(-200, -60), v: k === 7 ? n - 7 : 1, t: 0 });
}
function flower(x, y, r) { G.fx.push({ k: 'flower', x, y, r: r || 20, t: 0 }); }
function fxText(x, y, txt, col) { G.fx.push({ k: 'txt', x, y, txt, col, t: 0 }); }

// ---------- 물리 ----------
function segHit(o, s) { // 원-선분: 밀어내고 법선 돌려줌
  const [ax, ay, bx, by] = s, dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
  const t = clamp(((o.x - ax) * dx + (o.y - ay) * dy) / l, 0, 1);
  const cx = ax + t * dx, cy = ay + t * dy, ex = o.x - cx, ey = o.y - cy, d = Math.hypot(ex, ey);
  if (d >= o.r || d === 0) return null;
  const nx = ex / d, ny = ey / d;
  o.x = cx + nx * o.r; o.y = cy + ny * o.r;
  return [nx, ny];
}
function reflect(o, n, e) {
  const vn = o.vx * n[0] + o.vy * n[1];
  if (vn < 0) { o.vx -= (1 + e) * vn * n[0]; o.vy -= (1 + e) * vn * n[1]; return -vn; }
  return 0;
}
function bounceOff(p, c, e) {
  const dx = p.x - c.x, dy = p.y - c.y, d = Math.hypot(dx, dy) || 1, n = [dx / d, dy / d];
  p.x = c.x + n[0] * (p.r + c.r + 1); p.y = c.y + n[1] * (p.r + c.r + 1);
  reflect(p, n, e);
  if (e > 1) { const sp = Math.hypot(p.vx, p.vy), m = clamp(sp, 600, maxSpd()) / (sp || 1); p.vx *= m; p.vy *= m; }
}
function zoneAt(x, y) {
  let f = G.ch.fric, ax = 0, ay = 0;
  for (const z of G.st.zones) {
    const inside = z.t === 'sticky' ? Math.hypot(x - z.x, y - z.y) < z.r : (x > z.x && x < z.x + z.w && y > z.y && y < z.y + z.h);
    if (!inside) continue;
    if (z.f != null) f = z.f;
    if (z.t === 'wind') { ax += z.ax; ay += z.ay; }
  }
  return { f, ax, ay };
}
const obstacles = () => { const b = G.en.find(e => e.pins && e.pins.length); return b ? G.st.obs.concat(b.pins) : G.st.obs; };

function stepPlayer(h) {
  const p = G.p;
  if (!p.roll) return;
  const z = zoneAt(p.x, p.y);
  p.vx += z.ax * h; p.vy += z.ay * h;
  const k = Math.max(0, 1 - z.f * h);
  p.vx *= k; p.vy *= k;
  if (p.home) { // 첫 발 조준 보정: 표적 쪽으로 휘어 감
    const t = p.home;
    if (t.dead || t.die || !G.en.includes(t)) p.home = null;
    else {
      const dx = t.x - p.x, dy = t.y - p.y, d = Math.hypot(dx, dy) || 1, sp = Math.max(500, Math.hypot(p.vx, p.vy)), a = Math.min(1, 12 * h);
      p.vx += (dx / d * sp - p.vx) * a; p.vy += (dy / d * sp - p.vy) * a;
    }
  }
  p.x += p.vx * h; p.y += p.vy * h;
  const sp = Math.hypot(p.vx, p.vy);
  p.rot += sp * h / p.r * (p.vx >= 0 ? 1 : -1);
  for (const s of G.walls) { const n = segHit(p, s); if (n && reflect(p, n, G.ch.rest) > 120) { sfx('sfx_wall'); p.sq = 1; } }
  for (const o of obstacles()) {
    if (Math.hypot(p.x - o.x, p.y - o.y) < p.r + o.r) { bounceOff(p, o, 1.3); o.hit = 0.2; sfx('sfx_wall'); p.sq = 1; }
  }
  if (Math.hypot(p.vx, p.vy) < 20 && !p.home) { p.roll = false; p.vx = p.vy = 0; p.inv = 1; G.combo = 0; }
}
function stepThings(h) {
  for (const e of G.en) {
    if (e.k !== 'w' || e.die) continue;
    e.x += e.vx * h; e.y += e.vy * h;
    for (const s of G.walls) { const n = segHit(e, s); if (n) reflect(e, n, 1); }
    for (const o of G.st.obs) if (Math.hypot(e.x - o.x, e.y - o.y) < e.r + o.r) bounceOff(e, o, 1);
    if (e.y > 780) { e.y = 780; e.vy = -Math.abs(e.vy); }
  }
  for (const b of G.bul) { b.x += b.vx * h; b.y += b.vy * h; }
}
function collide() {
  const p = G.p;
  for (const e of G.en) {
    if (e.die || e.dead || e.born > 0) continue;
    if (e.k === 'boss' && !e.solid) continue;
    if (Math.hypot(p.x - e.x, p.y - e.y) >= p.r + e.r) continue;
    if (p.roll) {
      if (e.k === 'boss') hitBoss(e);
      else { e.die = 0.12; scoreHit(e.x, e.y); p.vx *= 0.93; p.vy *= 0.93; }
    } else hurt(e.k === 'boss' ? '두목에 닿음' : '먼지뭉치에 닿음');
  }
  for (const b of G.bul) {
    if (Math.hypot(p.x - b.x, p.y - b.y) >= p.r + b.r) continue;
    if (p.roll) { b.dead = true; flower(b.x, b.y, 10); }
    else { b.dead = true; hurt('먼지 방울'); }
  }
}
function hurt(cause) {
  const p = G.p;
  if (p.inv > 0 || G.end) return;
  p.inv = 1; p.ouch = 0.8; G.shake = 10;
  sfx('sfx_ouch');
  if (GOD) return;
  G.hearts--; G.lost++;
  if (G.hearts <= 0) { G.end = 1.1; G.win = false; G.cause = cause; }
}
function launch(dx, dy, pow) {
  if (!G || G.end || G.paused || G.energy < 1) return false;
  const d = Math.hypot(dx, dy);
  if (!d) return false;
  const p = G.p, sp = maxSpd() * Math.max(0.3, Math.min(1, pow));
  G.energy -= 1; G.shots++; G.waveShots[Math.min(G.wave, 2)]++;
  p.vx = dx / d * sp; p.vy = dy / d * sp; p.roll = true; p.sq = 1; G.combo = 0;
  if (G.homing) { const t = G.en.find(e => !e.die); if (t) { G.homing = false; p.home = t; } }
  sfx('sfx_launch');
  return true;
}

// ---------- 한 화면 갱신 ----------
function update(dt) {
  const g = G, p = g.p;
  g.t += dt;
  const aiming = (drag && drag.on) || kb.held;
  g.aimT = aiming ? g.aimT + dt : 0;
  const ts = aiming && g.aimT < 1.5 ? 0.3 : 1; // 당기는 동안 0.3배속(최대 1.5초)
  g.energy = Math.min(3, g.energy + dt);
  p.inv -= dt; p.ouch -= dt; p.sq = Math.max(0, p.sq - dt * 4);
  g.shake = Math.max(0, g.shake - dt * 40);
  if (kb.l) kb.ang -= 2.4 * dt; if (kb.r) kb.ang += 2.4 * dt;
  if (kb.u) kb.pow = Math.min(1, kb.pow + dt); if (kb.d) kb.pow = Math.max(0.3, kb.pow - dt);

  const mdt = dt * ts; // 시간 배율은 이동량에만
  for (let k = 0; k < 6; k++) { stepPlayer(mdt / 6); stepThings(mdt / 6); if (!g.end) collide(); }

  for (const e of g.en) {
    e.born -= dt;
    if (e.k === 'boss') {
      if (e.die) { e.die -= dt; if (e.die <= 0) e.dead = true; continue; } // 쓰러진 두목: 말풍선만 보이고 멈춤
      if (!g.end) updBoss(e, mdt); continue;
    }
    if (e.die) { e.die -= dt; if (e.die <= 0) { e.dead = true; flower(e.x, e.y); } continue; }
    if (e.k === 'w') { e.t -= dt; if (e.t <= 0) { e.t = rand(2, 4); const a = rand(0, 6.28), s = Math.hypot(e.vx, e.vy); e.vx = Math.cos(a) * s; e.vy = Math.sin(a) * s; } }
    if (e.k === 's' && !g.end && e.born <= 0) {
      e.fire -= dt;
      if (e.fire <= 0) {
        e.fire = 2.5;
        const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, sp = 110 + 15 * g.st.ch;
        g.bul.push({ x: e.x, y: e.y, vx: dx / d * sp, vy: dy / d * sp, r: 10, t: 0 });
      }
    }
  }
  g.en = g.en.filter(e => !e.dead);
  g.bul = g.bul.filter(b => { b.t += dt; return !b.dead && b.t < 8 && b.x > 0 && b.x < W && b.y > TOP && b.y < H && !g.walls.slice(4).some(s => segHit({ x: b.x, y: b.y, r: b.r }, s)); });

  // 별사탕: 자석 거리 안이면 빨려 옴
  for (const c of g.candies) {
    c.t += dt;
    const dx = p.x - c.x, dy = p.y - c.y, d = Math.hypot(dx, dy);
    if (d < magR() || (g.end && g.win)) { const s = 900 / (d || 1); c.vx += (dx * s - c.vx) * Math.min(1, 8 * dt); c.vy += (dy * s - c.vy) * Math.min(1, 8 * dt); }
    else { c.vx *= 0.9; c.vy *= 0.9; }
    c.x += c.vx * dt; c.y += c.vy * dt;
    if (d < p.r + 12) { c.dead = true; S.candy += c.v; g.got += c.v; sfx('sfx_candy', 1.2); }
  }
  g.candies = g.candies.filter(c => !c.dead && c.t < 9);
  for (const f of g.fx) f.t += dt;
  g.fx = g.fx.filter(f => f.t < 0.9);

  if (g.end) { g.end -= dt; if (g.end <= 0) finishStage(); return; }

  // 무리 진행
  if (g.pend) {
    g.pend.t -= dt;
    if (g.pend.t <= 0) { for (const s of g.pend.list) g.en.push(mkEnemy(s.t, s.x, s.y)); g.pend = null; }
  } else if (g.st.boss) {
    if (!g.en.some(e => e.k === 'boss')) clearStage();
    else { g.minT -= dt; if (g.minT <= 0 && g.en.filter(e => e.k !== 'boss').length < g.st.minions.n) { g.minT = 6; spawnMinions(1); } }
  } else if (!g.en.length) {
    const wv = g.st.waves[g.wave];
    if (g.group + 1 < wv.length) { g.group++; queueGroup(wv[g.group]); }
    else if (g.wave < 2) { g.wave++; g.group = 0; queueGroup(g.st.waves[g.wave][0]); fxText(270, 300, '다음 무리 뿅뿅!', '#fff'); }
    else clearStage();
  }
}
function clearStage() {
  const g = G;
  g.end = 1.4; g.win = true;
  for (const e of g.en) if (!e.die) { e.die = 0.12; }
  g.bul = [];
  sfx('sfx_clear');
}
function finishStage() {
  const g = G, win = g.win;
  LOG.push({ stage: g.st.id, time: Math.round(g.t * 10) / 10, shots: g.shots, heartsLost: g.lost, result: win ? 'clear' : 'lose', cause: win ? '' : g.cause });
  let stars = 0;
  if (win) {
    const third = g.st.boss ? g.shots <= 8 : g.waveShots.every(n => n <= 3);
    stars = 1 + (g.lost === 0 ? 1 : 0) + (third ? 1 : 0);
    S.stars[g.i] = Math.max(S.stars[g.i], stars);
    S.loss[g.i] = 0;
  } else S.loss[g.i]++;
  save();
  showResult(win, stars);
}

// ---------- 4 판 끝 ----------
function showResult(win, stars) {
  show('result');
  const i = G.i;
  $('r-title').textContent = win ? '판 깸! 뿅!' : '앗, 하트가 다 떨어졌어요';
  $('r-candy').textContent = '받은 별사탕 ' + G.got;
  const box = $('r-stars');
  box.innerHTML = '';
  if (win) for (let k = 0; k < 3; k++) {
    const s = document.createElement('span');
    s.textContent = '★';
    if (k < stars) s.classList.add('got');
    box.appendChild(s);
    setTimeout(() => { s.classList.add('pop'); if (k < stars) sfx('sfx_star', 1 + k * 0.12); }, 300 + k * 350);
  }
  $('b-next').classList.toggle('hide', !win);
  $('b-next').textContent = i === 14 ? '엔딩 보기' : STAGES[i].boss ? '다음 장으로' : '다음 판';
  $('r-cheer').classList.toggle('hide', win || S.loss[i] < 2);
  $('r-btns').classList.toggle('hide', !$('r-cheer').classList.contains('hide'));
}
function afterStage(go) {
  const st = G.st;
  if (st.id === '5-3' && S.stars[14] > 0 && !S.seen.ending) { endingFlow(); return; }
  if (st.boss && st.ch < 5 && S.stars[G.i] > 0) playCut('ch' + st.ch, 'cut_' + st.ch, go);
  else go();
}
$('b-next').onclick = () => {
  const i = G.i;
  if (i === 14) { endingFlow(); return; }
  afterStage(() => STAGES[i].boss ? showMap() : startFlow(i + 1));
};
$('b-again').onclick = () => startStage(G.i);
$('b-rmap').onclick = () => afterStage(showMap);
$('b-cheer-y').onclick = () => { S.cheer++; save(); startStage(G.i, 2); };
$('b-cheer-n').onclick = () => { $('r-cheer').classList.add('hide'); $('r-btns').classList.remove('hide'); };

// ---------- 멈춤 ----------
function setPause(on) {
  if (!G || screen !== 'play' || G.end) return;
  G.paused = on; drag = null; kb.held = false;
  $('pause').classList.toggle('hide', !on);
}
$('b-pause').onclick = e => { e.currentTarget.blur(); setPause(true); };
$('b-resume').onclick = () => setPause(false);
$('b-retry').onclick = () => startStage(G.i);
$('b-tomap').onclick = () => { G.paused = false; showMap(); };
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { setPause(true); if (bgmEl) bgmEl.pause(); }
  else if (bgmEl) bgmEl.play().catch(() => {});
});

// ---------- 입력: 어디서나 누르고 당겼다 놓기 ----------
let drag = null;
const kb = { ang: -Math.PI / 2, pow: 0.7, held: false, l: false, r: false, u: false, d: false };
function toLogic(e) { const r = stageEl.getBoundingClientRect(), s = r.width / W; return { x: (e.clientX - r.left) / s, y: (e.clientY - r.top) / s }; }
cv.addEventListener('pointerdown', e => {
  if (bgmEl && bgmEl.paused && S.music) bgmEl.play().catch(() => {});
  if (screen !== 'play' || !G || G.paused || G.end) return;
  const q = toLogic(e);
  drag = { id: e.pointerId, sx: q.x, sy: q.y, x: q.x, y: q.y, on: false };
  try { cv.setPointerCapture(e.pointerId); } catch (er) { /* 없어도 됨 */ }
});
cv.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const q = toLogic(e);
  drag.x = q.x; drag.y = q.y;
  const was = drag.on;
  drag.on = Math.hypot(drag.x - drag.sx, drag.y - drag.sy) >= 24;
  if (drag.on && !was) sfx('sfx_pull');
});
const endDrag = e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = drag.sx - drag.x, dy = drag.sy - drag.y, d = Math.hypot(dx, dy);
  if (e.type === 'pointerup' && d >= 24) launch(dx, dy, Math.min(d, 160) / 160); // 24px 미만은 취소
  drag = null;
};
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', endDrag);
addEventListener('pointerdown', () => { if (bgmEl && bgmEl.paused && S.music && !document.hidden) bgmEl.play().catch(() => {}); });
const KEYMAP = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd' };
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (e.key === 'm' || e.key === 'M') { const on = !(S.music || S.sfx); if (S.music !== on) toggleMusic(); if (S.sfx !== on) toggleSfx(); return; }
  if (screen !== 'play' || !G) return;
  if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') { setPause(!G.paused); return; }
  if (KEYMAP[e.key]) { kb[KEYMAP[e.key]] = true; e.preventDefault(); }
  if (e.key === ' ') { e.preventDefault(); if (!G.paused && !G.end && !kb.held) { kb.held = true; sfx('sfx_pull'); } }
});
addEventListener('keyup', e => {
  if (KEYMAP[e.key]) kb[KEYMAP[e.key]] = false;
  if (e.key === ' ' && kb.held) { kb.held = false; launch(Math.cos(kb.ang), Math.sin(kb.ang), kb.pow); }
});

// ---------- 그리기 ----------
function blob(r, col, label) { // 그림 대신: 색 동그라미 + 눈 + 글자
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#6b4426'; ctx.stroke();
  ctx.fillStyle = '#3a2412';
  ctx.beginPath(); ctx.arc(-r * 0.32, -r * 0.18, Math.max(2.5, r * 0.11), 0, 7); ctx.arc(r * 0.32, -r * 0.18, Math.max(2.5, r * 0.11), 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,120,140,.55)';
  ctx.beginPath(); ctx.arc(-r * 0.55, r * 0.15, r * 0.14, 0, 7); ctx.arc(r * 0.55, r * 0.15, r * 0.14, 0, 7); ctx.fill();
  if (label) txt(label, 0, r * 0.45, Math.max(18, Math.min(26, r * 0.55)), '#3a2412', 'rgba(255,255,255,.8)');
}
function spr(name, x, y, size, col, label, o) {
  o = o || {};
  ctx.save(); ctx.translate(x, y);
  if (o.rot) ctx.rotate(o.rot);
  ctx.scale((o.sx || 1) * (o.flip ? -1 : 1), o.sy || 1);
  if (o.alpha != null) ctx.globalAlpha = o.alpha;
  if (IMG[name]) ctx.drawImage(IMG[name], -size / 2, -size / 2, size, size);
  else blob(size * 0.4, col, label);
  ctx.restore();
}
function txt(s, x, y, size, col, stroke) {
  ctx.font = 'bold ' + size + 'px Jua,"Malgun Gothic","Apple SD Gothic Neo",sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (stroke) { ctx.lineWidth = 4; ctx.strokeStyle = stroke; ctx.strokeText(s, x, y); }
  ctx.fillStyle = col; ctx.fillText(s, x, y);
}
function cover(name) { if (!IMG[name]) return false; ctx.drawImage(IMG[name], 0, 0, W, H); return true; }
function sky(c1, c2) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function drawTitleBg() {
  if (cover('title')) return;
  sky('#22204a', '#5b4b9e');
  ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(420, 170, 70, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff';
  for (let k = 0; k < 40; k++) { ctx.globalAlpha = 0.4 + 0.4 * Math.sin(k * 7 + now / 500); ctx.fillRect((k * 137) % W, (k * 89) % 600, 3, 3); }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#7fbf5f'; ctx.beginPath(); ctx.ellipse(270, 990, 420, 200, 0, 0, 7); ctx.fill();
  drawBam(270, 770, false, 1.6);
}
function drawMapBg() {
  if (!cover('map')) CHAPTERS.forEach((c, i) => { ctx.fillStyle = c.color; ctx.fillRect(0, 830 - i * 160 - 80, W, 160); });
  if (!IMG.map) { ctx.fillStyle = '#2b2756'; ctx.fillRect(0, 0, W, 70); ctx.fillRect(0, 910, W, 50); }
  if (IMG.map) return; // 그림에 길이 그려져 있음
  ctx.setLineDash([10, 10]); ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(107,68,38,.7)';
  ctx.beginPath();
  for (let i = 0; i < 15; i++) { const p = nodePos(i); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }
  ctx.stroke(); ctx.setLineDash([]);
}
function drawCutBg(name) {
  if (cover(name)) return;
  sky('#2b2756', '#8c74c9');
  ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(270, 330, 120, 0, 7); ctx.fill();
  drawBam(270, 560, false, 2);
  txt(CUTCAP[name] || '', 270, 140, 34, '#fff', '#4a2e1a');
}
function spineTint(n) {
  if (!S.color) return n; // 0번은 본래 갈색
  const key = n + '#' + S.color;
  if (IMG[key]) return key;
  const im = IMG[n], c = document.createElement('canvas');
  c.width = im.naturalWidth; c.height = im.naturalHeight;
  const x = c.getContext('2d');
  x.drawImage(im, 0, 0);
  let d;
  try { d = x.getImageData(0, 0, c.width, c.height); } catch (e) { IMG[key] = im; return key; } // file:// 처럼 픽셀을 못 읽으면 본래 그림
  const a = d.data;
  const h = SPINE[S.color], tr = parseInt(h.slice(1, 3), 16), tg = parseInt(h.slice(3, 5), 16), tb = parseInt(h.slice(5, 7), 16);
  // 테두리에서 떨어진 거리(가시는 몸 둘레, 얼굴·배는 안쪽): 두 번 훑는 거리 계산
  const W2 = c.width, H2 = c.height, dist = new Float32Array(W2 * H2), band = W2 * 0.15;
  for (let j = 0; j < W2 * H2; j++) dist[j] = a[j * 4 + 3] < 20 ? 0 : 1e9;
  for (let yy = 0; yy < H2; yy++) for (let xx = 0; xx < W2; xx++) { const j = yy * W2 + xx; if (xx) dist[j] = Math.min(dist[j], dist[j - 1] + 1); if (yy) dist[j] = Math.min(dist[j], dist[j - W2] + 1); }
  for (let yy = H2 - 1; yy >= 0; yy--) for (let xx = W2 - 1; xx >= 0; xx--) { const j = yy * W2 + xx; if (xx < W2 - 1) dist[j] = Math.min(dist[j], dist[j + 1] + 1); if (yy < H2 - 1) dist[j] = Math.min(dist[j], dist[j + W2] + 1); }
  for (let i = 0; i < a.length; i += 4) {
    const r = a[i], g = a[i + 1], b = a[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    // 가시: 몸 둘레의 갈색(빨강>초록>파랑), 너무 어둡지(눈·코) 않고 너무 밝지(얼굴·배) 않음
    if (dist[i / 4] > band || !a[i + 3] || mx < 70 || mx > 205 || (mx - mn) / mx < 0.25 || !(r >= g && g >= b)) continue;
    const l = mx / 205;
    a[i] = r * 0.4 + tr * l * 0.6; a[i + 1] = g * 0.4 + tg * l * 0.6; a[i + 2] = b * 0.4 + tb * l * 0.6;
  }
  x.putImageData(d, 0, 0);
  IMG[key] = c;
  return key;
}
function drawBam(x, y, ball, k, rot, pose) {
  const r = 22 * k, col = SPINE[S.color] || SPINE[0], name = ball ? 'bam_ball' : (pose || 'bam_stand');
  if (IMG[name]) { // 그림이 있으면 갈색 가시만 고른 색으로 물들임
    spr(spineTint(name), x, y, r * 2.7, '#c98a5a', '', ball ? { rot } : {});
    if (S.hat >= 0) spr('hat_' + (S.hat + 1), x, y - r * 1.05, r * 1.6, HATS[S.hat].c, '', IMG['hat_' + (S.hat + 1)] ? {} : { sy: 0.6 });
    return;
  }
  ctx.save(); ctx.translate(x, y); if (ball) ctx.rotate(rot || 0);
  ctx.fillStyle = col; ctx.strokeStyle = '#6b4426'; ctx.lineWidth = 2;
  for (let a = 0; a < 12; a++) { // 가시 끝 색은 코드로 칠함
    if (!ball && (a < 2 || a > 10)) continue;
    const t = a / 12 * Math.PI * 2 - Math.PI / 2, c = Math.cos(t), s = Math.sin(t);
    ctx.beginPath(); ctx.moveTo(c * r * 1.3, s * r * 1.3); ctx.lineTo(c * r * 0.8 - s * r * 0.25, s * r * 0.8 + c * r * 0.25); ctx.lineTo(c * r * 0.8 + s * r * 0.25, s * r * 0.8 - c * r * 0.25); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  spr(ball ? 'bam_ball' : (pose || 'bam_stand'), x, y, r * 2.7, '#c98a5a', '', ball ? { rot } : {});
  if (S.hat >= 0) spr('hat_' + (S.hat + 1), x, y - r * 1.05, r * 1.6, HATS[S.hat].c, '', IMG['hat_' + (S.hat + 1)] ? {} : { sy: 0.6 });
}
function drawPlay() {
  const g = G, p = g.p, ch = g.st.ch;
  ctx.save();
  if (g.shake) ctx.translate(rand(-g.shake, g.shake) * 0.5, rand(-g.shake, g.shake) * 0.5);
  if (!IMG['bg' + ch]) {
    ctx.fillStyle = g.ch.color; ctx.fillRect(0, TOP, W, H - TOP);
    ctx.fillStyle = 'rgba(255,255,255,.25)';
    for (let y = TOP + 20; y < H; y += 60) for (let x = (y / 60 % 2) * 30 + 15; x < W; x += 60) { ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); }
  } else ctx.drawImage(IMG['bg' + ch], 0, 0, W, H);
  for (const z of g.st.zones) {
    if (z.t === 'sticky') {
      if (IMG.ob_sticky) ctx.drawImage(IMG.ob_sticky, z.x - z.r, z.y - z.r, z.r * 2, z.r * 2);
      else { ctx.fillStyle = 'rgba(255,90,160,.45)'; ctx.beginPath(); ctx.ellipse(z.x, z.y, z.r, z.r * 0.85, 0, 0, 7); ctx.fill(); txt('끈적', z.x, z.y, 20, '#a0205a'); }
    } else if (z.t === 'ice') { ctx.fillStyle = 'rgba(200,240,255,.45)'; ctx.fillRect(z.x, z.y, z.w, z.h); txt('미끌', z.x + 40, z.y + 20, 18, '#2a7aa8'); }
    else if (z.t === 'wind') {
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(z.x, z.y, z.w, z.h);
      const dir = Math.sign(z.ax) || 1, off = (now / 8 * dir) % 80;
      for (let x = -80; x < W + 80; x += 80) txt(dir > 0 ? '»' : '«', x + off, z.y + z.h / 2, 34, 'rgba(90,120,170,.8)');
    }
  }
  const boss = g.en.find(e => e.k === 'boss');
  if (boss && boss.holes && bossFn(boss) === 'mole' && !boss.talk) for (const hl of boss.holes) { ctx.fillStyle = '#5a3a22'; ctx.beginPath(); ctx.ellipse(hl[0], hl[1] + 18, 38, 14, 0, 0, 7); ctx.fill(); }
  ctx.lineCap = 'round'; ctx.strokeStyle = '#6b4426'; ctx.lineWidth = 10;
  for (const s of g.st.walls) { ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(s[2], s[3]); ctx.stroke(); }
  for (const o of obstacles()) {
    const k = 1 + (o.hit > 0 ? (o.hit -= 1 / 60) * 1.2 : 0);
    if (o.t === 'mush') spr('ob_mushroom', o.x, o.y, o.r * 2.6, '#ff6b6b', '버섯', { sx: k, sy: k });
    else spr('ob_pinwheel', o.x, o.y, o.r * 2.6, '#ffd23f', '', { rot: now / 200 });
  }
  if (g.pend) for (const s of g.pend.list) { ctx.fillStyle = 'rgba(40,30,60,' + (0.25 + 0.2 * Math.sin(now / 80)) + ')'; ctx.beginPath(); ctx.ellipse(s.x, s.y + 10, 24, 10, 0, 0, 7); ctx.fill(); }
  for (const e of g.en) drawEnemy(e, ch);
  for (const b of g.bul) { ctx.fillStyle = '#8a8290'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill(); ctx.strokeStyle = '#4a4050'; ctx.lineWidth = 3; ctx.stroke(); }
  for (const c of g.candies) spr('candy', c.x, c.y, 26, '#ffd23f', '', { rot: c.t * 4, alpha: c.t > 7 ? 9 - c.t > 0 ? (9 - c.t) / 2 : 0 : 1 });
  // 조준: 점선 화살표 + 첫 번째 벽까지 점선
  const aim = drag && drag.on ? { dx: drag.sx - drag.x, dy: drag.sy - drag.y, pow: Math.min(Math.hypot(drag.sx - drag.x, drag.sy - drag.y), 160) / 160 } : kb.held ? { dx: Math.cos(kb.ang), dy: Math.sin(kb.ang), pow: kb.pow } : null;
  if (aim && !g.end) {
    const d = Math.hypot(aim.dx, aim.dy), ux = aim.dx / d, uy = aim.dy / d, hitT = rayWall(p.x, p.y, ux, uy);
    ctx.setLineDash([8, 10]); ctx.lineWidth = 4; ctx.strokeStyle = g.energy >= 1 ? 'rgba(255,255,255,.85)' : 'rgba(120,120,120,.6)';
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + ux * hitT, p.y + uy * hitT); ctx.stroke(); ctx.setLineDash([]);
    const L = 40 + Math.max(0.3, aim.pow) * 90, ex = p.x + ux * L, ey = p.y + uy * L;
    ctx.lineWidth = 8; ctx.strokeStyle = g.energy >= 1 ? '#ff8a3d' : '#999';
    ctx.beginPath(); ctx.moveTo(p.x + ux * 30, p.y + uy * 30); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.moveTo(ex + ux * 16, ey + uy * 16); ctx.lineTo(ex - uy * 12, ey + ux * 12); ctx.lineTo(ex + uy * 12, ey - ux * 12); ctx.fill();
  }
  if (!(p.inv > 0 && !p.roll && Math.floor(now / 80) % 2)) {
    const k = 1 + p.sq * 0.18;
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(k, 2 - k); ctx.translate(-p.x, -p.y);
    drawBam(p.x, p.y, p.roll, 1, p.rot, g.end && g.win ? 'bam_cheer' : p.ouch > 0 || (g.end && !g.win) ? 'bam_ouch' : 'bam_stand');
    ctx.restore();
  }
  if (!p.roll) txt(S.name, p.x, p.y + 42, 18, '#fff', '#4a2e1a');
  if (g.st.id === '1-1' && !g.shots && !g.end) { // 처음 하는 사람 안내(첫 발을 쏘면 사라짐)
    ctx.fillStyle = 'rgba(255,248,230,.93)'; ctx.strokeStyle = '#6b4426'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(40, 560, 460, 120, 22); ctx.fill(); ctx.stroke();
    txt('화면을 꾹 눌러 뒤로 당겼다 놓으면', 270, 595, 24, '#4a2e1a');
    txt('데굴데굴 날아가요!', 270, 628, 24, '#4a2e1a');
    txt('먼지뭉치에 부딪혀 꽃으로 바꿔 주세요', 270, 660, 20, '#8a5a2a');
  }
  for (const f of g.fx) {
    const a = 1 - f.t / 0.9;
    if (f.k === 'txt') { ctx.globalAlpha = a; txt(f.txt, f.x, f.y - f.t * 50, 30, f.col, '#4a2e1a'); ctx.globalAlpha = 1; }
    else { // 꽃 뿅
      const r = f.r * (0.6 + Math.min(1, f.t * 5) * 0.8);
      ctx.globalAlpha = a;
      ctx.fillStyle = ['#ff9cc7', '#ffd23f', '#b6e37a', '#a9d8ff', '#d6b8ff'][Math.floor(f.x + f.y) % 5];
      for (let q = 0; q < 5; q++) { const t = q / 5 * 6.28 + f.t * 2; ctx.beginPath(); ctx.arc(f.x + Math.cos(t) * r * 0.6, f.y + Math.sin(t) * r * 0.6, r * 0.45, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#fff6a8'; ctx.beginPath(); ctx.arc(f.x, f.y, r * 0.35, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  for (const e of g.en) if (e.k === 'boss' && e.sayT > 0 && e.say) bubble(e.x, e.y - e.r - 40, e.say);
  ctx.restore();
  drawHud();
}
function bubble(x, y, s) {
  ctx.font = 'bold 22px Jua,"Malgun Gothic",sans-serif';
  const w = ctx.measureText(s).width + 28, bx = clamp(x - w / 2, 6, W - w - 6), by = clamp(y - 22, TOP + 6, H - 50);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#6b4426'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(bx, by, w, 44, 16); ctx.fill(); ctx.stroke();
  txt(s, bx + w / 2, by + 23, 22, '#4a2e1a');
}
function drawEnemy(e, ch) {
  const bornK = e.born > 0 ? 1 - e.born / 0.3 : 1;
  if (e.k !== 'boss') {
    const sq = e.die ? { sx: 1.5, sy: 0.45 } : { sx: bornK * (1 + Math.sin(now / 150 + e.x) * 0.05), sy: bornK * (1 - Math.sin(now / 150 + e.x) * 0.05) };
    spr('en' + ch + (e.k === 's' ? '_shoot' : '_walk'), e.x, e.y, e.r * 2.8, e.k === 's' ? '#9a8fb0' : '#b8aec4', e.k === 's' ? '쏘기' : '먼지', Object.assign(sq, { flip: e.vx < 0 }));
    return;
  }
  const f = bossFn(e);
  if (f === 'mole' && e.state !== 'up' && !e.talk) return;
  if (e.weak && f !== 'owl') { ctx.strokeStyle = 'rgba(255,230,80,' + (0.6 + 0.4 * Math.sin(now / 90)) + ')'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 10, 0, 7); ctx.stroke(); }
  if (f === 'owl' && !e.talk) { // 등 뒤 약점 부채꼴
    const back = e.face + Math.PI;
    ctx.fillStyle = 'rgba(255,230,80,' + (0.35 + 0.25 * Math.sin(now / 120)) + ')';
    ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.arc(e.x, e.y, e.r + 34, back - Math.PI / 3, back + Math.PI / 3); ctx.closePath(); ctx.fill();
  }
  const NAMES = { mole: ['boss_mole', '#a0785a', '두더지'], jelly: ['boss_jelly', '#ff8fb8', '젤리곰'], puffer: [e.weak ? 'boss_puffer_small' : 'boss_puffer_big', '#ffd27a', '복어'], owl: ['boss_owl', '#c9b08a', '부엉이'], mungge: ['boss_mungge', '#8d86a8', '뭉게'] };
  const nm = NAMES[e.type];
  const k = (e.hurt > 0 ? 1.15 : 1) * bornK, rise = f === 'mole' && e.state === 'up' ? Math.min(1, (1.5 - e.st) * 6) : 1;
  spr(nm[0], e.x, e.y, e.r * 2.6, e.weak ? '#ffe680' : nm[1], e.weak ? nm[2] + '!' : nm[2], { sx: k, sy: k * rise, flip: f === 'owl' && Math.cos(e.face) < 0 });
  if (f === 'owl' && !IMG[nm[0]]) { ctx.fillStyle = '#3a2412'; ctx.beginPath(); ctx.arc(e.x + Math.cos(e.face) * e.r * 0.7, e.y + Math.sin(e.face) * e.r * 0.7, 7, 0, 7); ctx.fill(); }
}
function rayWall(x, y, ux, uy) {
  let best = 2000;
  for (const [ax, ay, bx, by] of G.walls) {
    const sx = bx - ax, sy = by - ay, den = ux * sy - uy * sx;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((ax - x) * sy - (ay - y) * sx) / den, u = ((ax - x) * uy - (ay - y) * ux) / den;
    if (t > 0 && u >= 0 && u <= 1 && t < best) best = t;
  }
  return best;
}
function drawHud() {
  const g = G;
  ctx.fillStyle = '#2b2756'; ctx.fillRect(0, 0, W, TOP);
  for (let k = 0; k < Math.max(g.hearts, maxHearts()); k++) {
    const x = 26 + k * 34, on = k < g.hearts;
    if (IMG.heart) { ctx.globalAlpha = on ? 1 : 0.25; ctx.drawImage(IMG.heart, x - 15, 12, 30, 30); ctx.globalAlpha = 1; }
    else txt('♥', x, 28, 32, on ? '#ff5a7a' : '#555070');
  }
  for (let k = 0; k < 3; k++) {
    const x = 14 + k * 46, f = clamp(g.energy - k, 0, 1);
    ctx.fillStyle = '#4a4580'; ctx.beginPath(); ctx.roundRect(x, 50, 40, 20, 8); ctx.fill();
    ctx.fillStyle = f >= 1 ? '#ffb02e' : '#a07a40'; ctx.beginPath(); ctx.roundRect(x, 50, 40 * f, 20, 8); ctx.fill();
  }
  ctx.textAlign = 'left';
  if (g.st.boss) {
    const [hp, mx] = bossHP();
    txt('두목', 220, 28, 22, '#fff');
    ctx.fillStyle = '#4a4580'; ctx.fillRect(250, 20, 130, 16); ctx.fillStyle = '#ff5a7a'; ctx.fillRect(250, 20, 130 * hp / mx, 16);
  } else txt('무리 ' + (g.wave + 1) + '/3', 290, 28, 24, '#fff');
  if (IMG.candy) ctx.drawImage(IMG.candy, 200, 46, 26, 26); else txt('✦', 213, 60, 24, '#ffd23f');
  txt(String(S.candy), 260, 60, 22, '#ffd23f');
  txt(g.st.id, 340, 60, 20, '#b8b0e8');
}

// ---------- 큰 고리 ----------
let now = 0, last = performance.now();
function frame(t) {
  now = t;
  const dt = Math.min(1 / 30, (t - last) / 1000);
  last = t;
  if (S.started && !document.hidden && screen !== 'title' && !(G && G.paused && screen === 'play')) S.time += dt;
  if (screen === 'play' && G && !G.paused) {
    if (G.hitstop > 0) G.hitstop -= dt; else update(dt);
  }
  ctx.setTransform(ck, 0, 0, ck, 0, 0);
  ctx.clearRect(0, 0, W, H);
  if (screen === 'title') drawTitleBg();
  else if (screen === 'map') drawMapBg();
  else if (screen === 'cut') drawCutBg(cut ? cut.img : 'cut_ending');
  else if (screen === 'ending') drawCutBg('cut_ending');
  else if (G) drawPlay();
  requestAnimationFrame(frame);
}

// ---------- 검수 장치 ----------
window.__game = {
  log: LOG,
  get screen() { return screen; },
  get stage() { return G ? G.st.id : null; },
  get wave() { return G ? G.wave + 1 : 0; },
  get enemiesLeft() { return G ? G.en.filter(e => !e.die).length + (G.pend ? G.pend.list.length : 0) : 0; },
  get hearts() { return G ? G.hearts : 0; },
  get energy() { return G ? Math.round(G.energy * 100) / 100 : 0; },
  get candy() { return S.candy; },
  get combo() { return G ? G.combo : 0; },
  get stageTime() { return G ? Math.round(G.t * 10) / 10 : 0; },
  get world() { return G; },
};

// ---------- 시작 ----------
const qs = parseInt(Q.get('stage'), 10);
if (qs >= 1 && qs <= 15) {
  if (!S.started) { S.started = true; save(); }
  startStage(qs - 1);
} else showTitle();
requestAnimationFrame(frame);
