{
// ───────── 손맛 수치(시안에서 가져옴) ─────────
const T = { powerPeriod: 1.2, waitMin: 3, waitMax: 10, up: .55, down: .6, red: .85, slack: .08, failSec: 1.5, baseReel: .13 };
const PERS = { 순둥이: { g: [.30, .72] }, 도망꾼: { g: [.30, .70] }, 멈칫이: { g: [.30, .70] }, 점프꾼: { g: [.30, .70] }, 힘센: { g: [.45, .65], slow: .55 } };
const PERS_ICON = { 순둥이: '😊', 도망꾼: '💨', 멈칫이: '✋', 점프꾼: '🐬', 힘센: '💪' };
const SAVE_KEY = 'moonfish_v1';
const $ = id => document.getElementById(id);
const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return w + (c >= 0 && c <= 11171 && c % 28 ? a : b); }; // 받침에 맞는 조사
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BY_ID = Object.fromEntries(FISH.map(f => [f.id, f]));
const NORMAL = FISH.length;

// ───────── 저장 ─────────
const fresh = () => ({ v: 1, dex: {}, shell: 0, bait: { mochi: 0, candy: 0, cheese: 0 }, sel: 'worm', place: 0, clock: 0, open: 1, reqDate: '', req: [], reqBonus: false, stamps: [], seenIntro: false, ending: false, set: { sfx: true, mus: true, vib: true, vid: true }, practice: 10, tips: [] });
let S = fresh();
try { const j = JSON.parse(localStorage.getItem(SAVE_KEY)); if (j && j.v === 1) S = Object.assign(fresh(), j, { set: Object.assign(fresh().set, j.set), bait: Object.assign(fresh().bait, j.bait) }); } catch (e) { }
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }
const dexN = () => Object.keys(S.dex).length;

// ───────── 그림 ─────────
const IMG = {};
function img(name) { if (!IMG[name]) { const i = new Image(); i.src = 'img/' + name + '.webp'; IMG[name] = i; } return IMG[name]; }
const ok = i => i && i.complete && i.naturalWidth > 0;
['mochi_idle', 'mochi_cast', 'mochi_reel', 'mochi_catch', 'mochi_miss', 'mochi_fever', 'mochi_sleepy', 'mochi_surprise'].forEach(img);

// ───────── 소리 ─────────
let ac = null;
function audioInit() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } if (ac && ac.state === 'suspended') ac.resume(); }
function beep(f, d, type = 'sine', v = .15, delay = 0) {
  if (!ac || !S.set.sfx) return; const t0 = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0); g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + d); o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + d);
}
function sweep(f1, f2, d, type = 'sine', v = .12) { if (!ac || !S.set.sfx) return; const t0 = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f1, t0); o.frequency.exponentialRampToValueAtTime(f2, t0 + d); g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + d); o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + d); }
const SFX = {
  cast: () => sweep(500, 200, .25, 'triangle', .08), plop: () => beep(700, .06), nibble: () => beep(900, .04, 'sine', .08),
  bite: () => { sweep(400, 120, .2, 'square', .08); }, reel: () => beep(180, .03, 'square', .03), creak: () => beep(1400 + Math.random() * 300, .05, 'sawtooth', .03),
  snap: () => sweep(900, 80, .25, 'sawtooth', .1), splash: () => sweep(300, 60, .35, 'triangle', .1), catch: () => [660, 880, 1100].forEach((f, i) => beep(f, .15, 'sine', .15, i * .09)),
  record: () => [523, 659, 784, 1047].forEach((f, i) => beep(f, .2, 'triangle', .12, i * .1)), gold: () => [1200, 1500, 1800, 2400].forEach((f, i) => beep(f, .25, 'sine', .08, i * .06)),
  shell: () => [1300, 1700].forEach((f, i) => beep(f, .08, 'sine', .08, i * .07)), fever: () => [523, 659, 784, 1047, 1319].forEach((f, i) => beep(f, .15, 'square', .06, i * .07)),
  open: () => [392, 523, 659, 784].forEach((f, i) => beep(f, .3, 'triangle', .1, i * .15)), tap: () => beep(600, .03, 'sine', .05),
};
// 배경음악(제미나이 Lyria로 만든 곡). 파일이 없으면 조용히 넘어감
const MUS = {}; let musNow = null;
['day', 'night', 'fever', 'legend'].forEach(k => { const a = new Audio('music/' + k + '.mp3'); a.loop = true; a.preload = 'none'; a.volume = 0; MUS[k] = a; });
function music(k) {
  if (!S.set.mus) k = null;
  if (k === musNow) return; const old = musNow ? MUS[musNow] : null; musNow = k;
  if (old) fade(old, 0, () => old.pause());
  if (k) { const a = MUS[k]; a.preload = 'auto'; a.play().then(() => fade(a, .45)).catch(() => { }); }
}
function fade(a, to, done) { const st = a.volume, t0 = performance.now(); (function f() { const k = Math.min(1, (performance.now() - t0) / 800); a.volume = st + (to - st) * k; if (k < 1) requestAnimationFrame(f); else if (done) done(); })(); }

// ───────── 진동 ─────────
const canVib = 'vibrate' in navigator;
function vib(p) { if (S.set.vib && canVib) try { navigator.vibrate(p); } catch (e) { } }
function shake() { const c = $('stage'); c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); }
function feel(p) { (S.set.vib && canVib) ? vib(p) : shake(); } // 아이폰·아이패드는 화면 흔들림으로

// ───────── 화면 바꾸기 ─────────
function show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id)); }
let toastT = 0;
function toast(t) { const el = $('toast'); el.textContent = t; el.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => el.style.display = 'none', 2600); }
const overlayOpen = () => ['card', 'panel', 'movie'].some(id => $(id).classList.contains('on'));

// ───────── 영상 ─────────
const MOVIES = {
  intro: { cap: '달밤 낚시터', alt: () => 'img/title.webp' },
  place: { cap: '', alt: () => 'img/bg_' + L.PLACE_KEY[S.place] + '_night.webp' },
  legend: { cap: '전설의 물고기가 걸렸다!', alt: () => cur && cur.f ? 'img/fish_' + cur.f.id + '.webp' : 'img/title.webp' },
  ending: { cap: '도감을 모두 채웠어요! 고마워요, 모찌!', alt: () => 'img/ending.webp' },
};
let movieDone = null, movieT = 0, movieSeen = {};
function playMovie(key, cap, done) {
  const m = MOVIES[key], v = $('vid'), alt = $('vidAlt'); movieDone = done;
  $('movie').classList.add('on'); $('vidCap').textContent = cap || m.cap;
  const second = movieSeen[key]; movieSeen[key] = true;
  $('vidSkip').style.display = (key === 'place' || key === 'legend') && !second ? 'none' : 'block';
  setTimeout(() => $('vidSkip').style.display = 'block', 2000);
  const fallback = () => { v.style.display = 'none'; v.pause(); alt.src = m.alt(); alt.style.display = 'block'; clearTimeout(movieT); movieT = setTimeout(endMovie, 2600); };
  if (!S.set.vid) return fallback();
  alt.style.display = 'none'; v.style.display = 'block'; v.onerror = fallback; v.onended = endMovie;
  v.src = 'video/' + key + '.mp4'; v.muted = true; v.currentTime = 0;
  v.play().catch(fallback);
  clearTimeout(movieT); movieT = setTimeout(() => { if (v.readyState < 2) fallback(); }, 3000);
}
function endMovie() { const v = $('vid'); v.pause(); v.removeAttribute('src'); clearTimeout(movieT); $('movie').classList.remove('on'); const d = movieDone; movieDone = null; if (d) d(); }
$('vidSkip').onclick = endMovie;

// ───────── 낚시 상태 ─────────
let s = 'idle', t = 0, held = false, power = 0, castDist = .6;
let fakeLeft = 0, fakeShown = false, nextBite = 0, biteT = 0, bobDip = 0;
let ten = .4, dist = 1, redT = 0, slackT = 0, ev = null, evT = 0, evNext = 2, persI = 0, persT = 0, stage3 = 0, flash = 0;
let cur = null;          // 걸린 물고기 {f, cm, gold}
let streak = 0, feverT = 0, mochiPose = 'idle', poseT = 0;
const fever = () => feverT > 0;
const period = () => L.PERIOD(S.clock);
const curPers = () => cur.f.r === 'l' ? cur.f.p[stage3] : cur.f.p[persI % cur.f.p.length];
function green() { const g = PERS[curPers()].g.slice(); const w = S.practice > 0 ? .08 : 0; return [g[0] - w, g[1] + w]; }
function pose(p, d = 0) { mochiPose = p; poseT = d; }
const say = m => $('msg').textContent = m;

function startCast() { s = 'charge'; t = 0; say('떼면 던져요!'); }
function startWait() {
  s = 'wait'; t = 0; fakeShown = false;
  const easy = S.practice > 0;
  fakeLeft = easy || fever() ? 0 : Math.floor(Math.random() * 4);
  const w = easy ? 3 : fever() ? 1 + Math.random() : T.waitMin + Math.random() * (T.waitMax - T.waitMin);
  nextBite = fakeLeft ? w * .4 + Math.random() * w * .3 : w;
  say(''); pose('idle');
  // 무엇이 걸릴지 미리 정함(그림자 크기에 씀)
  const list = L.candidates(FISH, { place: S.place, period: period(), bait: S.sel, far: castDist > .6, fever: fever(), fullMoon: L.isFullMoon(Date.now()) });
  const f = L.pick(list, Math.random);
  cur = { f, cm: L.sizeOf(f, Math.random), gold: Math.random() < L.GOLD };
}
function hook() { // 진짜 입질을 맞힘
  s = 'reel'; ten = .4; dist = 1; redT = slackT = 0; ev = null; evT = 0; evNext = 2 + Math.random(); persI = 0; persT = 0; stage3 = 0;
  if (S.sel !== 'worm') { S.bait[S.sel]--; if (S.bait[S.sel] <= 0) { S.bait[S.sel] = 0; const n = L.BAITS[S.sel].name; S.sel = 'worm'; toast(jo(n, '이', '가') + ' 떨어졌어요. 지렁이로 바꿨어요'); } hud(); save(); }
  vib(20); SFX.reel(); pose('reel'); say('눌렀다 뗐다! 초록 칸에');
  if (cur.f.r === 'l') { held = false; $('press').classList.remove('down'); music('legend'); playMovie('legend', '', () => { }); }
}
function fail(text, lose) {
  streak = 0; s = 'result'; pose('miss', 1.6); feel(80); SFX.splash();
  say(text + (lose ? ' (미끼 1개를 잃었어요)' : '')); t = 0; cur = null; afterBigMusic();
}
function afterBigMusic() { if (musNow === 'legend') music(fever() ? 'fever' : period() === 'night' ? 'night' : 'day'); }

function win() {
  const f = cur.f, d = S.dex[f.id], isNew = !d, rec = d && cur.cm > d.best;
  const e = d || { n: 0, best: 0, gold: false, first: L.kstDate(Date.now()) };
  e.n++; if (cur.cm > e.best) e.best = cur.cm; if (cur.gold) e.gold = true; S.dex[f.id] = e;
  if (S.practice > 0) S.practice--;
  const shells = L.R[f.r].shell * (cur.gold ? 2 : 1); S.shell += shells;
  // 의뢰
  const c = { f, cm: cur.cm, period: period(), bait: lastBait, place: S.place };
  const done = [];
  S.req.forEach(q => { if (!q.done && L.reqMatch(q, c)) { q.prog++; if (q.prog >= q.n) { q.done = true; S.shell += q.reward; done.push(q); } } });
  if (!S.reqBonus && S.req.length && S.req.every(q => q.done)) { S.reqBonus = true; S.shell += 50; S.stamps.push(S.reqDate); done.push({ text: '오늘의 의뢰 모두 완료! 보너스', reward: 50 }); }
  if (!fever()) streak++;
  s = 'card'; pose('catch'); afterBigMusic();
  vib(cur.gold || f.r === 'l' ? [200, 100, 200] : [30, 40, 30, 40, 120]);
  cur.gold ? SFX.gold() : rec ? SFX.record() : SFX.catch();
  showCard(f, cur.cm, { isNew, rec, gold: cur.gold, shells, done });
  save(); hud();
}
let lastBait = 'worm';

// ───────── 카드 ─────────
function showCard(f, cm, o) {
  const tags = [];
  if (o.isNew) tags.push('<span class="new">NEW</span>');
  if (o.rec) tags.push('<span class="rec">신기록!</span>');
  if (o.gold) tags.push('<span class="gold">✨ 금빛</span>');
  tags.push('<span>' + L.R[f.r].name + '</span>', '<span>' + f.p.map(p => PERS_ICON[p] + ' ' + p).join(' · ') + '</span>');
  $('cardTags').innerHTML = tags.join('');
  const im = $('cardImg'); im.src = 'img/fish_' + f.id + '.webp'; im.alt = f.name; im.classList.toggle('goldImg', !!o.gold);
  $('cardName').textContent = f.name; $('cardCm').textContent = cm + 'cm';
  $('cardDesc').textContent = f.desc;
  $('cardShell').textContent = '🐚 +' + o.shells + (o.done.length ? ' · ' + o.done.map(q => '📋 ' + q.text + ' +' + q.reward).join(' · ') : '');
  $('card').querySelector('.cardIn').classList.toggle('shine', !!(o.isNew || o.rec || o.gold));
  $('card').classList.add('on');
  say('');
}
$('cardOk').onclick = closeCard;
function closeCard() {
  $('card').classList.remove('on'); SFX.shell(); s = 'idle'; cur = null; say('누르기 칸을 꾹 눌러 던져요');
  if (streak >= 5 && !fever()) { streak = 0; feverT = 30; SFX.fever(); music('fever'); toast('🌕 달빛 피버! 30초 동안 드문 물고기가 잘 나와요'); pose('fever', 2); }
  checkUnlock();
}
function checkUnlock() {
  const n = dexN(), open = L.openCount(n);
  if (open > S.open) { S.open = open; const p = open - 1; save(); playMovie('place', jo(L.PLACES[p], '이', '가') + ' 열렸어요!', () => { S.place = p; save(); hud(); SFX.open(); toast('새 낚시터: ' + L.PLACES[p]); }); }
  else if ([10, 25, 40].includes(n) && !S.tips.includes(n)) { S.tips.push(n); save(); toast('기록 옮기기 코드를 메모해 두세요 (⚙️ 설정)'); }
  if (n >= NORMAL && !S.ending) { S.ending = true; save(); playMovie('ending', '', () => toast('엔딩 뒤에도 계속 낚을 수 있어요. 금빛과 신기록을 모아 보세요!')); }
}

// ───────── 입력 ─────────
function down() {
  audioInit(); if (overlayOpen()) return;
  if (held) return; held = true; $('press').classList.add('down');
  if (s === 'idle') startCast();
  else if (s === 'wait') { fail(fakeShown ? '가짜 입질이었어요! 도망갔어요' : '너무 빨라요! 도망갔어요', false); }
  else if (s === 'bite') { lastBait = S.sel; hook(); }
}
function up() {
  if (!held) return; held = false; $('press').classList.remove('down');
  if (s === 'charge') { castDist = power; s = 'fly'; t = 0; say(''); SFX.cast(); pose('cast', .6); }
}
$('press').addEventListener('pointerdown', e => { e.preventDefault(); down(); });
addEventListener('pointerup', up); addEventListener('pointercancel', up);
addEventListener('keydown', e => { if (e.code === 'Space' && $('game').classList.contains('on')) { e.preventDefault(); if (!e.repeat) { if ($('card').classList.contains('on')) closeCard(); else down(); } } });
addEventListener('keyup', e => { if (e.code === 'Space') { e.preventDefault(); up(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { held = false; $('press').classList.remove('down'); Object.values(MUS).forEach(a => a.pause()); } else if (musNow) MUS[musNow].play().catch(() => { }); });

// ───────── 한 프레임 계산 ─────────
function step(dt) {
  t += dt; bobDip = Math.max(0, bobDip - dt * 3); flash = Math.max(0, flash - dt * 2);
  if (poseT > 0 && (poseT -= dt) <= 0) pose(s === 'reel' ? 'reel' : 'idle');
  const fishing = $('game').classList.contains('on') && !overlayOpen();
  if (fishing) { // 게임 시계는 낚시터에서만 흐름
    const before = period(); S.clock = (S.clock + dt) % L.DAY; const now = period();
    if (before !== now) { hud(); if (!fever() && musNow !== 'legend') music(now === 'night' ? 'night' : 'day'); }
    if (feverT > 0 && (feverT -= dt) <= 0) { feverT = 0; if (musNow !== 'legend') music(period() === 'night' ? 'night' : 'day'); toast('달빛 피버가 끝났어요'); }
  }
  if (s === 'charge') { const ph = (t / T.powerPeriod) % 1; power = ph < .5 ? ph * 2 : 2 - ph * 2; }
  else if (s === 'fly') { if (t > .5) { SFX.plop(); startWait(); } }
  else if (s === 'wait' && fishing) {
    if (t >= nextBite) {
      if (fakeLeft > 0) { fakeLeft--; fakeShown = true; bobDip = .35; vib(30); SFX.nibble(); nextBite = t + .8 + Math.random() * 1.5; if (!fakeLeft) nextBite = t + 1 + Math.random() * 1.5; }
      else { s = 'bite'; biteT = 0; bobDip = 1; say('지금!'); vib([40, 30, 40]); SFX.bite(); pose('surprise'); }
    }
  }
  else if (s === 'bite' && fishing) {
    biteT += dt; bobDip = 1;
    const win = L.R[cur.f.r].win + (fever() ? .2 : 0) + (S.practice > 0 ? .4 : 0);
    if (biteT > win) fail('놓쳤어요! 쑥 들어갈 때 눌러요', false);
  }
  else if (s === 'reel' && fishing) reel(dt);
  else if (s === 'result' && t > 1.6) { s = 'idle'; say('누르기 칸을 꾹 눌러 던져요'); }
  if ($('streak')) $('streak').textContent = fever() ? '🌕 달빛 피버 ' + Math.ceil(feverT) + '초' : streak ? '연속 ' + streak + '마리' + (streak >= 3 ? ' — 5마리면 피버!' : '') : '';
}
function reel(dt) {
  const f = cur.f, P = curPers(), g = green();
  ten += (held ? T.up : -T.down) * dt;
  evT += dt; let push = 0;
  if (P === '순둥이') push = Math.sin(t * 2.2) * .12;
  if (P === '힘센') push = .18 + Math.sin(t * 3) * .08;
  if (P === '도망꾼' || P === '멈칫이' || P === '점프꾼') {
    if (!ev && evT > evNext) { ev = P === '점프꾼' ? 'warn' : 'go'; evT = 0; }
    if (ev === 'warn' && evT > .6) { ev = 'go'; evT = 0; }
    if (ev === 'go') {
      push = P === '도망꾼' ? .95 : P === '멈칫이' ? -.95 : 1.25;
      if (evT < dt * 1.5) { P === '도망꾼' ? feel(80) : vib(30); if (P === '점프꾼') SFX.splash(); }
      if (evT > .8) { ev = null; evT = 0; evNext = 2 + Math.random() * 1.2; }
    }
  }
  ten = Math.min(1, Math.max(0, ten + push * dt));
  const speed = T.baseReel * L.R[f.r].reel * (PERS[P].slow || 1) * (fever() ? 2 : 1);
  if (ten >= g[0] && ten <= g[1]) { dist -= speed * dt; if (Math.random() < dt * 8) SFX.reel(); }
  // 성격이 둘이면 몇 초마다 바꿈, 전설은 거리 1/3마다 단계
  if (f.r === 'r' && (persT += dt) > 4) { persT = 0; persI++; ev = null; evT = 0; }
  if (f.r === 'l') { const st = dist > 2 / 3 ? 0 : dist > 1 / 3 ? 1 : 2; if (st !== stage3) { stage3 = st; flash = 1; ev = null; evT = 0; feel([200, 100, 200]); SFX.splash(); toast('전설이 몸부림쳐요! (' + PERS_ICON[f.p[st]] + ' ' + f.p[st] + ')'); } }
  if (ten > T.red) { redT += dt; if (Math.floor(t * 12) % 2 === 0) { vib(20); SFX.creak(); } if (S.practice > 0 && redT > .3) say('살살!'); }
  else { redT = Math.max(0, redT - dt); if ($('msg').textContent === '살살!') say('눌렀다 뗐다! 초록 칸에'); }
  if (ten < T.slack) slackT += dt; else slackT = Math.max(0, slackT - dt);
  if (redT > T.failSec) { SFX.snap(); fail('줄이 끊어졌어요!', lastBait !== 'worm'); }
  else if (slackT > T.failSec) fail('물고기가 빠졌어요!', lastBait !== 'worm');
  else if (dist <= 0) win();
}

// ───────── 그리기 ─────────
const cv = $('cv'), cx = cv.getContext('2d');
function drawImg(i, x, y, w, h) { if (!ok(i)) return false; const r = Math.min(w / i.naturalWidth, h / i.naturalHeight), dw = i.naturalWidth * r, dh = i.naturalHeight * r; cx.drawImage(i, x + (w - dw) / 2, y + h - dh, dw, dh); return true; } // 비율 지키고 아래·가운데 맞춤
let dock = null; // 배경 속 선착장 위치(모찌를 세울 곳)
// 배경 그림마다 잰 선착장 바닥 가운데(그림 폭·높이에 대한 비율)
const HAND = { idle: [.6, .63], cast: [.82, .32], reel: [.77, .43], catch: [.83, .32], miss: [.82, .32], fever: [.83, .35], sleepy: [.77, .47], surprise: [.7, .55] }; // 자세별 앞발 자리(그림 칸 비율)
const DOCK = { bridge_day: [.05, .82], bridge_eve: [.12, .83], bridge_night: [.12, .91], deep_day: [.12, .9], deep_eve: [.17, .9], deep_night: [.13, .9], reed_day: [.15, .88], reed_eve: [.13, .87], reed_night: [.1, .84], stars_day: [.07, .89], stars_eve: [.14, .9], stars_night: [.1, .89] };
function cover(i, W, H, key) { const r = Math.max(W / i.naturalWidth, H / i.naturalHeight), w = i.naturalWidth * r, h = i.naturalHeight * r; cx.drawImage(i, 0, H - h, w, h); const d = DOCK[key] || [.1, .86]; dock = { x: w * d[0], y: H - h + h * d[1], s: h }; } // 왼쪽 아래 기준: 선착장이 늘 보이게
function draw() {
  const dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
  if (!W || !H) return;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const per = period(), bg = img('bg_' + L.PLACE_KEY[S.place] + '_' + per), wy = H * .58;
  dock = null; if (ok(bg)) cover(bg, W, H, L.PLACE_KEY[S.place] + '_' + per);
  else { // 그림이 없을 때 도형으로
    const sky = { day: ['#7cc4f0', '#cfeaf7'], eve: ['#f08a5d', '#f9c98b'], night: ['#141238', '#2b2a6b'] }[per];
    let g = cx.createLinearGradient(0, 0, 0, wy); g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]); cx.fillStyle = g; cx.fillRect(0, 0, W, wy);
    g = cx.createLinearGradient(0, wy, 0, H); g.addColorStop(0, per === 'night' ? '#1d2f5e' : '#3d7fb0'); g.addColorStop(1, '#0e1736'); cx.fillStyle = g; cx.fillRect(0, wy, W, H - wy);
    cx.fillStyle = '#6b4a2e'; cx.fillRect(0, wy + H * .08, W * .26, 14);
  }
  if (per === 'night') { // 달(보름 무렵엔 크게)
    const full = L.isFullMoon(Date.now()), r = Math.min(W, H) * (full ? .1 : .055);
    cx.save(); cx.shadowColor = '#fff6d6'; cx.shadowBlur = full ? 40 : 18; cx.fillStyle = '#fff6d6'; cx.beginPath(); cx.arc(W * .8, H * .14, r, 0, 7); cx.fill(); cx.restore();
    if (!full) { cx.fillStyle = 'rgba(20,18,56,.9)'; cx.beginPath(); cx.arc(W * .8 + r * .45, H * .14 - r * .1, r * .9, 0, 7); cx.fill(); }
    cx.fillStyle = 'rgba(255,246,214,.16)'; for (let i = 0; i < 6; i++) cx.fillRect(W * .8 - 30 + Math.sin(t * 1.5 + i) * 8, wy + 10 + i * 16, 60 - i * 6, 3);
  }
  if (fever()) { cx.fillStyle = 'rgba(255,240,180,' + (.12 + Math.sin(t * 4) * .05) + ')'; cx.fillRect(0, 0, W, H); for (let i = 0; i < 14; i++) { const x = (i * 97 + t * 40) % W, y = (i * 53 + t * 70) % H; cx.fillStyle = '#fff6d6'; cx.fillRect(x, y, 2, 6); } }
  // 반딧불(밤)
  if (per !== 'day') for (let i = 0; i < 8; i++) { const x = (Math.sin(t * .3 + i * 2.1) * .5 + .5) * W, y = wy - 20 - (Math.sin(t * .5 + i) * .5 + .5) * H * .3; cx.fillStyle = 'rgba(220,255,140,' + (.4 + Math.sin(t * 3 + i) * .3) + ')'; cx.beginPath(); cx.arc(x, y, 2.2, 0, 7); cx.fill(); }
  // 모찌
  const mh = dock ? Math.min(dock.s * .3, H * .36, 230) : Math.min(H * .34, 200), mw = mh, mx = dock ? Math.max(0, dock.x - mw * .5) : W * .03, my = (dock ? dock.y + mh * .03 : wy + H * .1) - mh;
  const pm = per === 'night' && mochiPose === 'idle' && s === 'idle' ? 'sleepy' : fever() && mochiPose === 'idle' ? 'fever' : mochiPose;
  const hd = HAND[pm] || HAND.idle, hx = mx + mw * hd[0], hy = my + mh * hd[1], rodX = hx + mw * .35 + (s === 'reel' ? -10 : 0), rodY = hy - mh * .45; // 그림에 낚싯대가 없어 앞발에서 모자 바깥까지 그린다
  if (!drawImg(img('mochi_' + pm), mx, my, mw, mh)) { cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(mx + mw / 2, my + mh * .6, mh * .25, 0, 7); cx.fill(); cx.fillStyle = '#d9b45a'; cx.fillRect(mx + mw * .2, my + mh * .3, mw * .6, 8); }
  cx.strokeStyle = '#c9a26a'; cx.lineWidth = 4; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(hx, hy); cx.lineTo(rodX, rodY); cx.stroke();
  // 찌·줄
  const bx = W * (.38 + castDist * .45), by = wy + H * (.08 + castDist * .1);
  if (s !== 'idle' && s !== 'charge' && s !== 'result' && s !== 'card') {
    let px = bx, py = by;
    if (s === 'fly') { const k = Math.min(1, t / .5); px = rodX + (bx - rodX) * k; py = rodY + (by - rodY) * k - Math.sin(k * Math.PI) * H * .18; }
    if (s === 'reel') px = rodX + 20 + (bx - rodX - 20) * Math.max(0, dist);
    const dip = s === 'fly' ? 0 : bobDip * 12 + Math.sin(t * 3) * 2;
    cx.strokeStyle = 'rgba(255,255,255,.7)'; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(rodX, rodY); cx.quadraticCurveTo((rodX + px) / 2, s === 'reel' ? (rodY + py) / 2 - (ten - .5) * 40 : Math.max(rodY, py) + 20, px, py + dip); cx.stroke();
    if ((s === 'wait' || s === 'bite') && cur) { const big = { c: 1, u: 1.3, r: 1.6, l: 2.6 }[cur.f.r]; cx.fillStyle = 'rgba(0,0,0,.35)'; const sh = Math.min(1, t / 3); cx.beginPath(); cx.ellipse(px + 60 - sh * 55, py + 26, 24 * big, 8 * big, 0, 0, 7); cx.fill(); }
    if (s === 'reel' && curPers() === '점프꾼' && ev === 'go') { const fi = img('fish_' + cur.f.id), jy = py - 30 - Math.sin(evT / .8 * Math.PI) * 60; if (!drawImg(fi, px - 40, jy - 30, 80, 60)) { cx.fillStyle = '#8fe3c8'; cx.beginPath(); cx.ellipse(px, jy, 20, 10, 0, 0, 7); cx.fill(); } }
    cx.fillStyle = '#ff6b6b'; cx.beginPath(); cx.arc(px, py + dip - 4, 7, Math.PI, 0); cx.fill();
    cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(px, py + dip - 4, 7, 0, Math.PI); cx.fill();
    if (s === 'bite') { cx.strokeStyle = 'rgba(255,255,255,.85)'; cx.lineWidth = 2; cx.beginPath(); cx.arc(px, py + 8, 12 + biteT * 40, 0, 7); cx.stroke(); }
    if (s === 'reel' && curPers() === '점프꾼' && ev === 'warn') { cx.fillStyle = '#f4c46a'; cx.font = 'bold 28px sans-serif'; cx.fillText('!', px - 5, py - 24); }
  }
  // 힘 막대
  if (s === 'charge') { const bw = W * .5, x = W * .25, y = H * .86; cx.fillStyle = '#2a2550'; cx.fillRect(x, y, bw, 16); cx.fillStyle = '#f4c46a'; cx.fillRect(x, y, bw * power, 16); cx.strokeStyle = '#fff'; cx.strokeRect(x, y, bw, 16); }
  // 장력·거리 막대
  if (s === 'reel') {
    const g = green(), bh = H * .66, bw = 30, x = W - bw - 14, y = H * .16, Y = v => y + bh * (1 - v);
    cx.fillStyle = '#2a2550'; cx.fillRect(x, y, bw, bh);
    cx.fillStyle = '#e05a5a'; cx.fillRect(x, Y(1), bw, Y(T.red) - Y(1));
    cx.strokeStyle = '#fff'; cx.lineWidth = 2; for (let yy = Y(1) + 6; yy < Y(T.red); yy += 10) { cx.beginPath(); cx.moveTo(x + 4, yy); cx.lineTo(x + bw - 4, yy + 5); cx.stroke(); } // 빨강: 빗금
    cx.fillStyle = '#3d5a8a'; cx.fillRect(x, Y(T.slack), bw, Y(0) - Y(T.slack));
    cx.strokeStyle = '#9fc3ff'; for (let xx = x + 2; xx < x + bw; xx += 8) { cx.beginPath(); cx.arc(xx + 2, Y(T.slack / 2), 3, 0, Math.PI); cx.stroke(); } // 바닥: 물결
    cx.fillStyle = '#5fd39a'; cx.fillRect(x, Y(g[1]), bw, Y(g[0]) - Y(g[1]));
    cx.fillStyle = '#fff'; cx.fillRect(x - 7, Y(ten) - 3, bw + 14, 6);
    cx.font = 'bold 13px sans-serif'; cx.lineWidth = 4; cx.strokeStyle = '#17153a'; cx.strokeText('장력', x - 1, y - 6); cx.fillStyle = '#fff'; cx.fillText('장력', x - 1, y - 6); // 밝은 하늘에서도 읽히게 테두리
    cx.fillStyle = '#2a2550'; cx.fillRect(W * .25, H * .06, W * .45, 12); cx.fillStyle = '#f4c46a'; cx.fillRect(W * .25, H * .06, W * .45 * (1 - Math.max(0, dist)), 12);
    { const t = '끌어온 거리  ' + PERS_ICON[curPers()] + ' ' + curPers(); cx.lineWidth = 4; cx.strokeStyle = '#17153a'; cx.strokeText(t, W * .25, H * .06 - 4); cx.fillStyle = '#fff'; cx.fillText(t, W * .25, H * .06 - 4); }
  }
  if (flash) { cx.fillStyle = 'rgba(255,255,255,' + flash * .6 + ')'; cx.fillRect(0, 0, W, H); }
}
let last = performance.now();
function loop(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; if (!document.hidden) { step(dt); if ($('game').classList.contains('on')) draw(); } requestAnimationFrame(loop); }

// ───────── 위쪽 칸 ─────────
function hud() {
  $('placeName').textContent = L.PLACES[S.place];
  $('shellN').textContent = S.shell;
  $('baitName').textContent = L.BAITS[S.sel].name + (S.sel === 'worm' ? '' : ' ' + S.bait[S.sel]);
  $('baitImg').src = 'img/bait_' + S.sel + '.webp';
  $('reqN').textContent = S.req.filter(q => q.done).length + '/' + S.req.length;
  const per = period(); $('clock').textContent = { day: '☀️ 낮', eve: '🌇 저녁', night: '🌙 밤' }[per] + (per === 'night' && L.isFullMoon(Date.now()) ? ' · 보름달' : '');
  $('dexN').textContent = dexN() + '/' + NORMAL;
}
function dailyRequests() {
  const d = L.kstDate(Date.now());
  if (S.reqDate !== d || S.reqOpen !== S.open) {
    const keep = S.reqDate === d; // 같은 날 장소가 늘면 진행은 새로(열린 장소 기준으로 다시 만듦)
    S.reqDate = d; S.reqOpen = S.open; S.req = L.requests(FISH, d, S.open, Object.keys(S.dex)); if (!keep) S.reqBonus = false; save();
  }
}

// ───────── 창(판) ─────────
function panel(title, html) { $('panelTitle').textContent = title; $('panelBody').innerHTML = html; $('panel').classList.add('on'); }
$('panelClose').onclick = () => { $('panel').classList.remove('on'); SFX.tap(); };
const closePanel = () => $('panel').classList.remove('on');

function openPlaces() {
  panel('낚시터 고르기', L.PLACES.map((p, i) => {
    const open = i < S.open, n = FISH.filter(f => f.place === i && S.dex[f.id]).length, tot = FISH.filter(f => f.place === i).length;
    return `<div class="row"><div><b>${esc(p)}</b><div class="sm">${open ? `도감 ${n}/${tot}` : `도감 ${L.OPEN_AT[i]}종이면 열려요`}</div></div>${open ? `<button data-p="${i}" ${i === S.place ? 'disabled' : ''}>${i === S.place ? '여기 있어요' : '가기'}</button>` : '🔒'}</div>`;
  }).join(''));
  $('panelBody').querySelectorAll('[data-p]').forEach(b => b.onclick = () => { S.place = +b.dataset.p; save(); hud(); closePanel(); toast(L.PLACES[S.place] + (/[가-힣]/.test(L.PLACES[S.place].slice(-1)) && (L.PLACES[S.place].charCodeAt(L.PLACES[S.place].length - 1) - 0xAC00) % 28 && (L.PLACES[S.place].charCodeAt(L.PLACES[S.place].length - 1) - 0xAC00) % 28 !== 8 ? '으로' : '로') + ' 왔어요'); });
}
function openBait() {
  const rows = Object.entries(L.BAITS).map(([k, b]) => {
    const have = k === 'worm' ? '무한' : S.bait[k] + '개', likes = FISH.filter(f => f.b === k && S.dex[f.id]).map(f => f.name).slice(0, 4).join(', ');
    return `<div class="row"><img src="img/bait_${k}.webp" alt=""><div class="grow"><b>${b.name}</b> <span class="sm">${have}</span><div class="sm">${k === 'worm' ? '공짜, 언제나' : '좋아하는 물고기가 두 배 잘 나와요'}${likes ? ' · ' + esc(likes) : ''}</div></div>
      ${k !== 'worm' ? `<button data-buy="${k}" ${S.shell < b.price ? 'disabled' : ''}>10개 🐚${b.price}</button>` : ''}<button data-use="${k}" ${S.sel === k || (k !== 'worm' && !S.bait[k]) ? 'disabled' : ''}>${S.sel === k ? '쓰는 중' : '쓰기'}</button></div>`;
  }).join('');
  panel('너구리 아저씨 미끼 가게', `<div class="row"><img src="img/raccoon.webp" alt="너구리 아저씨" style="width:64px;height:64px"><div class="grow">「어서 와! 미끼마다 좋아하는 물고기가 있단다.」<div class="sm">🐚 ${S.shell}개 있어요</div></div></div>` + rows);
  $('panelBody').querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { const k = b.dataset.buy; if (S.shell >= L.BAITS[k].price) { S.shell -= L.BAITS[k].price; S.bait[k] += 10; SFX.shell(); save(); hud(); openBait(); } });
  $('panelBody').querySelectorAll('[data-use]').forEach(b => b.onclick = () => { S.sel = b.dataset.use; save(); hud(); openBait(); });
}
function openReq() {
  dailyRequests();
  panel('오늘의 의뢰', S.req.map(q => `<div class="row ${q.done ? 'done' : ''}"><div><b>${esc(q.text)}</b><div class="sm">${q.done ? '완료!' : q.prog + '/' + q.n} · 보상 🐚${q.reward}</div></div>${q.done ? '✅' : '📋'}</div>`).join('')
    + `<p class="sm">셋 다 하면 보너스 🐚50과 「오늘의 별」 도장. 의뢰는 한국 시간 자정에 바뀌어요.</p><div class="stamps">${S.stamps.slice(-30).map(d => '<span>⭐ ' + esc(d.slice(5)) + '</span>').join('') || '<span>아직 도장이 없어요</span>'}</div>`);
}
let dexTab = 0;
function openDex(sel) {
  const tabs = [...L.PLACES, '전설'].map((p, i) => `<button data-t="${i}" class="${i === dexTab ? 'on' : ''}">${esc(p)}</button>`).join('');
  const list = FISH.filter(f => dexTab === 4 ? f.r === 'l' : f.place === dexTab && f.r !== 'l');
  const cells = list.map(f => { const d = S.dex[f.id]; return `<button class="cell ${d ? '' : 'no'} ${d && d.gold ? 'goldC' : ''}" data-f="${f.id}"><img src="img/fish_${f.id}.webp" alt="" loading="lazy"><b>${d ? esc(f.name) : '?'}</b></button>`; }).join('');
  let det = '';
  if (sel) {
    const f = BY_ID[sel], d = S.dex[sel], T2 = { day: '낮', eve: '저녁', night: '밤', any: '언제나' };
    det = `<div class="detail"><img src="img/fish_${f.id}.webp" alt="" class="${d ? (d.gold ? 'goldImg' : '') : ''}" style="${d ? '' : 'filter:brightness(0) opacity(.35)'}"><h3>${d ? esc(f.name) : '???'}</h3>
      <p>${L.R[f.r].name} · ${f.p.map(p => PERS_ICON[p] + ' ' + p).join(' → ')}</p>
      <p>📍 ${esc(L.PLACES[f.place])} · ${f.r === 'l' ? '밤' : T2[f.t]}${f.id === 'dalgorae' ? ' · 보름달' : ''}${d || f.r === 'l' ? ' · 미끼: ' + L.BAITS[f.b].name : ''}</p>
      ${d ? `<p>${esc(f.desc)}</p><p>최고 기록 ${d.best}cm · ${d.n}번 잡음${d.gold ? ' · ✨ 금빛' : ''} · 처음 ${esc(d.first)}</p>` : '<p class="sm">아직 못 잡았어요. 위의 장소·시간에 가 보세요.</p>'}</div>`;
  }
  const n = dexN();
  panel('도감 ' + n + '/' + NORMAL + (n >= NORMAL ? ' ⭐' : ''), `<div class="tabs">${tabs}</div><div class="grid">${cells}</div>${det}`);
  $('panelBody').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { dexTab = +b.dataset.t; openDex(); });
  $('panelBody').querySelectorAll('[data-f]').forEach(b => b.onclick = () => openDex(b.dataset.f));
  if (sel) $('panelBody').querySelector('.detail').scrollIntoView({ block: 'nearest' });
}
function openSet() {
  const tg = (k, label) => `<div class="toggle"><span>${label}</span><button class="panelBtn" data-k="${k}">${S.set[k] ? '켜짐' : '꺼짐'}</button></div>`;
  panel('설정', tg('sfx', '효과음') + tg('mus', '배경음악') + tg('vib', canVib ? '진동' : '진동 (이 기기는 화면 흔들림으로 대신)') + tg('vid', '영상')
    + `<h3>기록 옮기기 코드</h3><p class="sm">다른 기기로 옮기거나, 기록이 지워질 때를 대비해 메모해 두세요.</p><button class="panelBtn" id="mkCode">코드 만들기·복사</button><textarea id="code" aria-label="기록 옮기기 코드"></textarea><button class="panelBtn" id="useCode">이 코드로 불러오기</button>
    <h3>처음부터</h3><button class="panelBtn" id="reset" style="background:#e05a5a;color:#fff">기록을 모두 지우고 처음부터</button>`);
  $('panelBody').querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; S.set[k] = !S.set[k]; save(); if (k === 'mus') music(S.set.mus ? (fever() ? 'fever' : period() === 'night' ? 'night' : 'day') : null); openSet(); });
  $('mkCode').onclick = () => { const c = btoa(unescape(encodeURIComponent(JSON.stringify(S)))); $('code').value = c; try { navigator.clipboard.writeText(c).then(() => toast('복사했어요. 메모장 등에 붙여 두세요'), () => toast('코드를 길게 눌러 복사하세요')); } catch (e) { toast('코드를 길게 눌러 복사하세요'); } };
  $('useCode').onclick = () => { try { const j = JSON.parse(decodeURIComponent(escape(atob($('code').value.trim())))); if (!j || j.v !== 1 || typeof j.dex !== 'object') throw 0; S = Object.assign(fresh(), j, { set: Object.assign(fresh().set, j.set), bait: Object.assign(fresh().bait, j.bait) }); save(); dailyRequests(); hud(); closePanel(); toast('기록을 불러왔어요! 도감 ' + dexN() + '종'); } catch (e) { toast('코드가 맞지 않아요. 다시 확인해 주세요'); } };
  $('reset').onclick = () => { const b = $('reset'); if (b.dataset.sure) { localStorage.removeItem(SAVE_KEY); S = fresh(); save(); dailyRequests(); hud(); closePanel(); toast('처음부터 시작해요'); } else { b.dataset.sure = 1; b.textContent = '정말 지울까요? 한 번 더 누르면 지워져요'; } };
}
$('placeBtn').onclick = () => { if (s === 'idle' || s === 'result') openPlaces(); else toast('낚시가 끝난 뒤에 옮길 수 있어요'); };
$('baitBtn').onclick = () => { if (s === 'idle' || s === 'result') openBait(); else toast('낚시가 끝난 뒤에 바꿀 수 있어요'); };
$('reqBtn').onclick = openReq; $('dexBtn').onclick = () => openDex(); $('setBtn').onclick = openSet;

// ───────── 시작 ─────────
function enterGame() { show('game'); hud(); say('누르기 칸을 꾹 눌러 던져요'); music(fever() ? 'fever' : period() === 'night' ? 'night' : 'day'); }
$('startBtn').onclick = () => { audioInit(); if (!S.seenIntro) { S.seenIntro = true; save(); music('night'); playMovie('intro', '', enterGame); } else enterGame(); };
$('introBtn').onclick = () => { audioInit(); music('night'); playMovie('intro', '', () => music(null)); };
dailyRequests(); hud();
requestAnimationFrame(loop);
// 시험용(자동 시험에서만 씀)
window.__mf = { get s() { return s; }, get S() { return S; }, step, down, up, closeCard, get cur() { return cur; }, get ten() { return ten; }, green, set feverT(v) { feverT = v; } };
}
