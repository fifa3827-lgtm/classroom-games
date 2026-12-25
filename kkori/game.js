import { W, H, Q, N, LIMIT, newShot, advance, measure, nameOf, NAMES, leftOf, pack, unpack } from './rules.js?v=2612252146';
import { PLACES, QUESTS, FREE, sceneOf } from './scenes.js?v=2612252146';
import { GUIDE } from './hints.js?v=2612252146';
import * as P from './puppets.js?v=2612252146';
import * as snd from './sound.js?v=2612252146';

const $ = id => document.getElementById(id), args = new URLSearchParams(location.search);
const cam = $('cam'), live = $('live'), lc = live.getContext('2d'), mc = $('miniC').getContext('2d');
const photo = P.canvas(W * Q, H * Q), pc = photo.getContext('2d'), ghost = P.canvas(1, 1), gc = ghost.getContext('2d');
const SPEEDS = [70, 110, 165, 260, 480], KEY = 'kkori-jjalkak-1', BOOK = 'kkori-album-1', FILM = 12, NEED = 3, MOST = 100;
const TIP = '손잡이를 오른쪽으로 밀어요. 멈추면 선도 멈춰요';

let save = { film: FILM, q: 0, done: {}, names: [], miss: {}, best: {}, sound: true, vibe: true, music: true, calm: false }, book = []; // book: 사진첩 [{q: 의뢰, n: 이름, t: 찍은 시각}]
try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY)) }; } catch {}
try { book = JSON.parse(localStorage.getItem(BOOK)) || []; } catch {}
{ const fine = e => { try { return !!sceneOf(e.q) && unpack(e.t).length === N; } catch { return false; } }; book = Array.isArray(book) ? book.filter(fine) : []; } // 망가진 사진은 건너뛴다
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
const keepBook = () => { try { localStorage.setItem(BOOK, JSON.stringify(book)); return true; } catch { return false; } };
Object.assign(snd.set, { sound: save.sound && !args.has('mute'), vibe: save.vibe, music: save.music });
const cleared = p => p.quests.filter(q => save.done[q.id]?.[0]).length, stampsOf = p => p.quests.reduce((n, q) => n + (save.done[q.id] || []).filter(Boolean).length, 0);
const open = p => p.no === 0 || args.has('all') || cleared(PLACES[p.no - 1]) >= NEED;

let job = 0, bg, bgOf, grain, quest, shot, m, guide, spot = 0, mode = 'boot'; // boot → ready(세상 멈춤) → shoot → develop → result
let paused = false, held = false, finger = null, offset = 0, target = 0, keyDown = false, level = 2;
let readyAt = 0, seen = {}, tickAt = 0, moving = false, frames = 0, timer = 0;
const g = {}; // 화면 치수

function layout() {
  const w = innerWidth, h = innerHeight, land = w > h, short = land && h < 480;
  cam.className = (land ? 'land' : 'port') + (short ? ' short' : '') + (!land && (w < 360 || h < 640) ? ' low' : '') + (mode === 'ready' ? ' wait' : '');
  const box = (el, x, y, bw, bh) => Object.assign(el.style, { left: x + 'px', top: y + 'px', width: bw + 'px', height: bh + 'px' });
  let vx, vy, vw, vh, rail, knobW, knobH, deckY;
  $('mini').hidden = land;
  if (land) {
    const u = short ? 1 : Math.max(1, Math.min(2, w / 1130, h / 640)), side = short ? 186 : 212 * u, gap = short ? 8 : 18, deck = short ? 88 : 150 * u; cam.parentNode.style.setProperty('--u', u);
    g.z = Math.min((w - side - gap * 3 - 8) / W, (h - deck - gap * 2 - 8) / H);
    vw = W * g.z; vh = H * g.z; vx = side + gap * 2 + Math.max(0, (w - side - gap * 3 - 8 - vw) / 2); vy = gap + Math.max(0, (h - deck - gap * 2 - 8 - vh) / 2);
    const dial = short ? 84 : 104 * u;
    box($('env'), vx - gap - side, vy, side, vh + 8 - dial - gap); box($('dials'), vx - gap - side, vy + vh + 8 - dial, side, dial);
    deckY = h - deck; rail = short ? 40 : 54 * u; knobW = 88 * u; knobH = rail + (short ? 22 : 32 * u);
    g.r0 = vx + 4; g.r1 = vx + 4 + vw; g.rail = deckY + (short ? 12 : 26 * u); $('tip').style.top = (short ? 60 : 26 * u + rail + 24 * u) + 'px'; g.vx = vx + 4;
    box($('rail'), g.r0, g.rail - deckY - 3, vw, rail);
  } else {
    const top = 8, env = 132, row = Math.min(98, w * .27), low = h < 640, deck = low ? 128 : 178;
    box($('env'), 8, top, w - 16, env);
    const y2 = top + env + 8, mw = Math.min(row * 2 - 8, w * (w < 360 ? .42 : .47)); box($('mini'), 8, y2, mw, mw / 2 + 4); box($('dials'), mw + 16, y2, w - mw - 24, mw / 2 + 4);
    vy = y2 + mw / 2 + 12; vh = h - deck - vy - 8; g.z = Math.min(vh / H, w / 540); vh = H * g.z; vw = w; vx = 0;
    vy += Math.max(0, (h - deck - vy - 8 - vh) / 2);
    deckY = h - deck; rail = 58; knobW = 66; cam.parentNode.style.setProperty('--u', 1); knobH = 92; g.r0 = 34; g.r1 = w - 34; g.rail = deckY + (low ? 24 : 42); g.vx = 0;
    $('tip').style.top = g.rail - deckY + rail + (low ? 14 : 30) + 'px'; box($('rail'), 0, g.rail - deckY - 3, w, rail);
  }
  g.u = +cam.parentNode.style.getPropertyValue('--u') || 1; g.land = land; g.knob = knobW / 2; g.vw = vw; g.railX = land ? g.r0 : 0; g.railW = land ? vw : w; dom.line = null;
  box($('view'), land ? vx : -4, vy, vw + 8, vh + 8); box($('deck'), 0, deckY, w, h - deckY);
  box($('knob'), -knobW / 2, g.rail + rail / 2 - knobH / 2 - 3, knobW, knobH); box($('needle'), -2, vy + 4, 4, g.rail - vy);
  const dpr = Math.min(2, devicePixelRatio || 1); g.s = g.z * dpr;
  live.width = Math.round(vw * dpr); live.height = Math.round(vh * dpr); live.style.width = vw + 'px'; live.style.height = vh + 'px';
  ghost.width = live.width; ghost.height = live.height;
}
const railX = X => g.r0 + X / W * (g.r1 - g.r0), railInv = x => (x - g.r0) / (g.r1 - g.r0) * W;

// 장소의 그림과 배경을 준비한다. 한 번에 한 장소만 들고 있는다
// lane: 배경은 하나뿐이라 차례로 바꾼다. alive: 그사이 다른 화면으로 갔으면 그만둔다
let lane = Promise.resolve();
async function stage(p, scenes, progress, alive = () => true) {
  await P.load(scenes, p.id, progress);
  const run = lane.then(async () => { if (!alive()) throw GONE; await ground(p); }); lane = run.catch(() => {}); await run; if (!alive()) throw GONE;
}
const GONE = new Error('다른 화면으로 감');
async function ground(p) {
  if (bgOf !== p.id) { const c = P.ground(p.id), old = bg; bg = self.createImageBitmap ? await createImageBitmap(c) : c; bgOf = p.id; old?.close?.(); }
}
async function openQuest(q, note) {
  const p = q.place, tell = x => { $('wait').textContent = `${p.name} 가는 중… ${Math.round(x * 100)}%`; };
  if (mode === 'moving') return; mode = 'moving'; ++job; clearTimeout(timer); tell(0); const late = setTimeout(() => { $('wait').hidden = false; }, 150);
  try { await stage(p, [...p.quests, FREE[p.no]], tell); } catch (e) { console.error(e); clearTimeout(late); $('wait').hidden = false; $('wait').textContent = '그림을 못 받았어요. 인터넷을 확인하고 다시 눌러 주세요'; setTimeout(() => { $('wait').hidden = true; mode = 'map'; showMap(p.no); }, 2200); return; }
  clearTimeout(late); $('wait').hidden = true; quest = q; if (!q.free) save.q = QUESTS.indexOf(q); P.prepare(q); snd.music(p.no); $('map').hidden = true;
  label(); $('title').textContent = q.title; $('say').textContent = q.say;
  $('goals').replaceChildren(...q.goals.slice(0, 2).map((goal, k) => { const li = document.createElement('li'); li.textContent = (k ? '솜씨: ' : '') + (goal[2] || goal[0]); return li; }));
  const [a, b, c, d] = $('card').children; d.textContent = q.free ? '' : '덤: ' + q.goals[2][0]; a.textContent = q.free ? p.name : `${p.name} · 의뢰 ${q.no + 1}`; b.textContent = q.title; c.textContent = q.say;
  ready(note);
}
const label = () => { $('place').textContent = quest.free ? quest.place.name : `${g.land ? quest.place.name + ' · ' : ''}의뢰 ${quest.no + 1}/${quest.place.quests.length}`; };
function ready(note) {
  clearTimeout(timer);
  if (save.film <= 0) { save.film = FILM; note = '새 필름 12장을 넣었어요. 받은 도장은 그대로예요'; }
  if (!note && (save.miss[quest.id] ?? 0) >= 3 && GUIDE[quest.id]) { guide = GUIDE[quest.id]; note = '할머니의 귀띔: 빨간 실을 따라 밀어요'; } else if ((save.miss[quest.id] ?? 0) < 3) guide = null;
  shot = newShot(); m = null; target = 0; seen = { bench: 0, again: 1, sec: 99 }; tickAt = 0; moving = false; held = false; finger = null; keyDown = false; paused = false; mode = 'ready'; readyAt = performance.now();
  pc.globalCompositeOperation = 'source-over'; pc.fillStyle = '#F4EAD0'; pc.fillRect(0, 0, W * Q, H * Q);
  $('result').hidden = $('menu').hidden = $('map').hidden = $('album').hidden = true; $('card').hidden = false; $('tape').hidden = true; $('film').textContent = save.film;
  $('tip').textContent = note || quest.tip || TIP; snd.duck(false); cam.classList.add('wait'); cam.classList.remove('held'); keep(); checks();
}
function begin() {
  if (mode !== 'ready') return;
  snd.start(); mode = 'shoot'; save.film--; keep(); $('film').textContent = save.film; cam.classList.remove('wait'); snd.duck(true); if (!guide) $('tip').textContent = quest.tip || TIP;
}
function checks() { [...$('goals').children].forEach((li, k) => li.classList.toggle('on', !!m && quest.goals[k][1](m))); }

// 새로 찍힌 세로줄을 사진에 굳힌다
function expose(from, to) {
  if (to <= from) return;
  for (let c = from; c < to; c++) P.column(pc, bg, quest, c, shot.T[c]);
  pc.globalCompositeOperation = 'multiply'; pc.fillStyle = '#EFDDB6'; pc.fillRect(from, 0, to - from, H * Q);
  pc.globalCompositeOperation = 'source-over'; pc.drawImage(grain, from, 0, to - from, H * Q, from, 0, to - from, H * Q);
}
function step(dt) {
  const x0 = shot.X; let want;
  if (keyDown) want = target = x0 + SPEEDS[level] * dt;
  else want = target - x0 < .3 ? target : x0 + (target - x0) * (1 - Math.exp(-dt / .045)); // 손떨림 다듬기
  expose(...advance(shot, want, dt));
  const v = (shot.X - x0) / dt;
  if (shot.X - tickAt > 12) { tickAt = shot.X; snd.tick(v); }
  if (v > 40) moving = true; else if (moving && v < 4) { moving = false; snd.stop(); }
  if (++frames % 5 === 0 || shot.done) judge();
  const sec = Math.ceil(LIMIT - shot.t); if (sec <= 5 && sec < seen.sec && !shot.done) snd.clock(); seen.sec = sec;
  if (shot.done) develop();
}
function judge() {
  m = measure(quest, shot); checks();
  const marks = quest.tape(m), o = marks.reduce((a, b) => !a || b.from >= a.from ? b : a, null);
  $('tape').hidden = !o;
  if (o) {
    if (o.short && m.dog) { const n = Math.floor(m.dog.bench); if (n > seen.bench) { seen.bench = n; snd.bench(n); } }
    let x = railX(o.from), end = railX(shot.X) - g.knob - 3, w = Math.min(railX(o.from + o.w), end) - x;
    const min = 46 * g.u; if (w < min) { x = Math.min(railX(o.from + o.w / 2) - min / 2, end - min); w = min; } // 좁아도 숫자는 보이게
    $('tape').hidden = x < g.r0; Object.assign($('tape').style, { left: x - g.railX + 'px', width: w + 'px' }); $('tape').textContent = o.text; if ($('tape').scrollWidth > $('tape').clientWidth) $('tape').textContent = o.short ?? o.text.match(/\d+/)?.[0] ?? o.text; // 다 안 들어가면 숫자만
    $('tape').classList.toggle('good', !!quest.goals[0]?.[1](m));
  }
  const n = Math.max(m.men, m.chief.length, m.band.length, m.dance?.n ?? 0, m.kite?.waves ?? 0, m.gyms.filter(x => x.air >= .8).length); if (n > seen.again) { seen.again = n; snd.again(n); }
}

function draw() {
  const X = shot.X, line = railX(X), camX = X - (line - g.vx) / g.z, t = shot.t;
  const world = c => c.setTransform(g.s, 0, 0, g.s, -camX * g.s, 0);
  lc.setTransform(1, 0, 0, 1, 0, 0); lc.fillStyle = '#0e1312'; lc.fillRect(0, 0, live.width, live.height);
  world(lc); lc.save(); lc.beginPath(); lc.rect(X, 0, W - X, H); lc.clip(); lc.drawImage(bg, 0, 0, W, H); P.actors(lc, quest, t); lc.restore();
  if (X > .5) {
    lc.drawImage(photo, 0, 0, X * Q, H * Q, 0, 0, X, H);
    // 이미 찍힌 쪽에 숨어 따라오는 물체를 옅은 그림자로
    gc.setTransform(1, 0, 0, 1, 0, 0); gc.globalCompositeOperation = 'source-over'; gc.clearRect(0, 0, ghost.width, ghost.height);
    world(gc); P.actors(gc, quest, t, a => a.v > 0 && a.kind !== 'gull' && a.x0 + a.v * t + a.L < X);
    gc.setTransform(1, 0, 0, 1, 0, 0); gc.globalCompositeOperation = 'source-in'; gc.fillStyle = '#F8F0DA'; gc.fillRect(0, 0, ghost.width, ghost.height);
    lc.save(); lc.beginPath(); lc.rect(0, 0, X, H); lc.clip(); lc.setTransform(1, 0, 0, 1, 0, 0); lc.globalAlpha = .45; lc.drawImage(ghost, 0, 0); lc.restore();
  }
  world(lc); if (guide) thread(lc);
  // 뒤에서 오는 것: 아직 화면에 안 들어왔으면 왼쪽 끝에 알려 준다
  const behind = quest.actors.find(a => a.x0 + a.L < 0 && a.v > 0 && leftOf(a, t) + a.L < camX + 4); if (behind) { const x = Math.max(camX, X) + 12, y = behind.y - 74; lc.fillStyle = '#E3A32D'; lc.strokeStyle = '#252B29'; lc.lineWidth = 3; lc.beginPath(); lc.moveTo(x, y - 19); lc.lineTo(x + 138, y - 19); lc.lineTo(x + 156, y); lc.lineTo(x + 138, y + 19); lc.lineTo(x, y + 19); lc.closePath(); lc.fill(); lc.stroke(); lc.fillStyle = '#252B29'; lc.font = '25px Do'; lc.textBaseline = 'middle'; lc.fillText('뒤에서 와요', x + 14, y + 2); }
  if (!g.land) {
    const z = 356 / W; mc.setTransform(z, 0, 0, z, 0, 0); mc.drawImage(bg, 0, 0, W, H); P.actors(mc, quest, t); if (X > .5) mc.drawImage(photo, 0, 0, X * Q, H * Q, 0, 0, X, H); if (guide) thread(mc);
    const a = Math.max(0, camX), b = Math.min(W, camX + g.vw / g.z); $('miniV').style.left = a / 12 + '%'; $('miniV').style.width = (b - a) / 12 + '%';
  }
  move($('knob'), line); move($('needle'), line);
  const seen100 = Math.round(X / W * 100), left = Math.max(0, LIMIT - t), pie = Math.ceil(left * 4) / 4, sec = Math.ceil(left);
  if (dom.line !== line) { dom.line = line; $('exposed').style.transform = `translateX(${line - g.railX - g.railW}px)`; }
  if (dom.p !== seen100) $('knob').setAttribute('aria-valuenow', dom.p = seen100);
  if (dom.pie !== pie) { dom.pie = pie; const a = Math.min(.9999, pie / LIMIT) * Math.PI * 2; $('pie').setAttribute('d', `M40 40V7A33 33 0 ${a > Math.PI ? 1 : 0} 1 ${40 + 33 * Math.sin(a)} ${40 - 33 * Math.cos(a)}Z`); }
  if (dom.sec !== sec) $('sec').textContent = dom.sec = sec;
}
// 할머니의 빨간 실: 지금 선이 있으면 좋은 자리
const thread = c => { const i = Math.min(guide.length - 1, shot.t * 10), k = Math.floor(i), x = guide[k] + ((guide[k + 1] ?? guide[k]) - guide[k]) * (i - k); c.fillStyle = '#C8452D'; c.strokeStyle = '#fff8e6'; c.lineWidth = 3; c.setLineDash([14, 8]); c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); c.strokeStyle = '#C8452D'; c.lineDashOffset = 11; c.stroke(); c.setLineDash([]); c.lineDashOffset = 0; c.beginPath(); c.arc(x, 20, 15, 0, 7); c.fill(); };
const dom = {}; // 바뀐 것만 화면에 다시 쓴다
const move = (el, x) => { el.style.transform = `translateX(${x}px)`; };
// 휴대폰은 단추를 「누른」 뒤에야 소리를 허락한다
$('start').onclick = () => { snd.start(); $('boot').hidden = true; readyAt = performance.now(); showMap(QUESTS[save.q]?.place.no ?? 0); };
let last = 0;
function loop(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (mode === 'shoot' && !paused && dt > 0) step(dt);
  if (mode === 'ready' || mode === 'shoot') draw();
  requestAnimationFrame(loop);
}

const be = s => s + ((s.charCodeAt(s.length - 1) - 0xAC00) % 28 ? '이에요' : '예요');
// 인화: 1초 동안은 사진만 보여 준다
function develop() {
  mode = 'develop'; draw(); snd.shutter(); setTimeout(snd.paper, 120);
  const r = $('photo').getContext('2d'); r.drawImage(photo, 0, 0, W, H);
  const nm = nameOf(m), fresh = !save.names.includes(nm[0]), p = quest.place, got = quest.goals.map(q => q[1](m)); if (fresh) save.names.push(nm[0]);
  const first = got[0] && !save.done[quest.id]?.[0]; if (!quest.free) { const old = save.done[quest.id] || []; save.done[quest.id] = got.map((v, i) => v || !!old[i]); save.miss[quest.id] = got[0] ? 0 : (save.miss[quest.id] ?? 0) + 1; }
  const was = cleared(p) - (first ? 1 : 0), mine = p.best[1](m) || 0, record = !m.timeout && mine > (save.best[p.id] ?? 0); if (record) save.best[p.id] = mine; keep(); snd.duck(false);
  $('name').textContent = nm[1]; $('no').textContent = `${fresh ? '새 이름!' : '모은 이름'} ${save.names.length}/${NAMES.length}`;
  $('verdict').textContent = quest.free ? '마음대로 찍은 사진' : got[0] ? '의뢰 완수' : '이번 사진은 아쉬워요';
  $('head').textContent = quest.free ? (mine ? p.best[2](mine) : nm[1]) : quest.head(m);
  $('word').textContent = m.timeout && !got[0] ? '태엽이 다 풀렸어요. 24초 안에 끝까지 밀어요.' : quest.free ? (record ? `${p.best[0]} 새 기록이에요!` : save.best[p.id] ? `${p.best[0]} 최고 기록은 ${be(p.best[2](save.best[p.id]))}.` : `아직 기록이 없어요. 「${p.best[0]}」에 도전해 보세요.`) : got[0] ? `의뢰인: “${quest.thanks}”` : quest.hint(m) + (save.miss[quest.id] === 3 ? ' 다음 판에는 할머니가 도와줄게요.' : '');
  $('stamps').replaceChildren(...quest.goals.map((goal, i) => { const d = document.createElement('div'), label = ['의뢰 완수', '솜씨 좋음', '덤!'][i]; d.className = got[i] ? 'on' : ''; d.textContent = got[i] && i < 2 ? label : got[i] ? '덤! ' + goal[0] : goal[3] || goal[2] || goal[0]; d.dataset.s = ['완수', '솜씨', '덤'][i]; d.setAttribute('aria-label', `${label}: ${goal[0]}, ${got[i] ? '받음' : '아직'}`); return d; }));
  const more = PLACES[p.no + 1], opened = more && first && open(more) && was < NEED && cleared(p) >= NEED; after = quest.free ? null : quest.no < p.quests.length - 1 ? p.quests[quest.no + 1] : more && open(more) ? more.quests[0] : null;
  if (opened) $('word').textContent += ` 새 장소가 열렸어요: ${more.name}`;
  $('next').firstChild.textContent = after ? after.place === p ? '다음 의뢰 봉투 열기' : `${after.place.name} 가기` : '지도 펼치기';
  $('pin').textContent = '사진첩에 꽂기'; $('pin').disabled = m.timeout && !got[0];
  $('result').className = 'solo'; $('result').hidden = false; $('result').scrollTop = 0;
  timer = setTimeout(() => {
    mode = 'result'; $('result').className = ''; ruler(r, quest.tape(m)); got.filter(Boolean).forEach((_, i) => snd.stamp(i * .2 + .1)); $(got[0] ? 'next' : 'again').focus({ preventScroll: true });
  }, 1500);
}
let after = null;
// 사진 위 치수선과 이름표. 짧은 것은 이름표를 선 위로 올린다
function ruler(r, marks) {
  const size = marks.length > 2 ? 30 : 36; r.textAlign = 'center'; r.textBaseline = 'middle'; r.font = size + 'px Do';
  for (const o of marks) {
    const y = o.y, a = o.from, b = o.from + o.w, half = r.measureText(o.text).width / 2 + 16, h = size * .64, mid = Math.max(half + 3, Math.min(W - half - 3, (a + b) / 2)), ly = b - a < half * 3 ? Math.max(h + 3, y - h - 21) : y;
    for (const [c, w] of [['#252B29', 11], ['#E3A32D', 6]]) { r.strokeStyle = c; r.lineWidth = w; r.beginPath(); r.moveTo(a, y - 13); r.lineTo(a, y + 13); r.moveTo(a, y); r.lineTo(b, y); r.moveTo(b, y - 13); r.lineTo(b, y + 13); r.stroke(); }
    r.fillStyle = '#E3A32D'; r.strokeStyle = '#252B29'; r.lineWidth = 3; r.beginPath(); r.rect(mid - half, ly - h, half * 2, h * 2); r.fill(); r.stroke(); r.fillStyle = '#252B29'; r.fillText(o.text, mid, ly + 2);
  }
}
async function savePhoto(title) {
  const c = P.canvas(W * Q + 120, H * Q + 210), r = c.getContext('2d'); r.fillStyle = '#f8f1dd'; r.fillRect(0, 0, c.width, c.height); r.drawImage(photo, 60, 60);
  r.fillStyle = '#252B29'; r.font = '64px Do'; r.textBaseline = 'middle'; r.fillText(title, 64, H * Q + 134); r.textAlign = 'right'; r.fillStyle = '#8F2D1C'; r.fillText('꼬리부터 찰칵!', c.width - 64, H * Q + 134);
  const blob = await new Promise(ok => c.toBlob(ok, 'image/png')), file = new File([blob], '꼬리부터찰칵.png', { type: 'image/png' });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  const url = URL.createObjectURL(blob);
  if (self === top && !matchMedia('(pointer:coarse)').matches) { const a = document.createElement('a'); a.href = url; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000); return; }
  const img = $('saved').querySelector('img'); if (img.src) URL.revokeObjectURL(img.src); img.src = url; $('saved').hidden = false;
}

function pause(on) {
  if (on && !['shoot', 'ready', 'map'].includes(mode)) return;
  const map = mode === 'map'; $('go').textContent = map ? '닫기' : '이어 찍기'; $('redo').hidden = $('leave').hidden = map; $('menu').querySelector('h2').textContent = map ? '설정' : '잠깐';
  paused = on; release(); keyDown = false; $('menu').hidden = !on; on && !map ? snd.suspend() : snd.resume();
  if (on) { labels(); $('go').focus(); }
}
function labels() { for (const [id, k, n] of [['snd', 'sound', '소리'], ['mus', 'music', '배경음'], ['vib', 'vibe', '진동']]) { $(id).textContent = `${n}: ${snd.set[k] ? '켜짐' : '꺼짐'}`; $(id).setAttribute('aria-pressed', snd.set[k]); } }
function release() { held = false; finger = null; if (shot && target < W - 1) target = shot.X; /* 끝까지 끌었으면 마저 찍는다 */ cam.classList.remove('held'); }

for (const id of ['deck', 'view', 'knob']) $(id).addEventListener('pointerdown', e => {
  const now = performance.now(); if (now - readyAt < 500) { readyAt = now; return; } // 단추를 연달아 누른 손길이 새 필름을 쓰지 않게
  if (finger !== null || e.button > 0 || paused || (mode !== 'ready' && mode !== 'shoot')) return;
  e.preventDefault(); begin(); finger = e.pointerId; held = true; offset = shot.X - railInv(e.clientX); target = shot.X; cam.classList.add('held');
  try { cam.setPointerCapture(finger); } catch {}
});
cam.addEventListener('pointermove', e => { if (e.pointerId === finger) { const x = railInv(e.clientX) + offset; target = Math.max(shot.X, x > W - 16 || e.clientX > innerWidth - 4 ? W : x); } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerId === finger) { release(); snd.start(); } });
addEventListener('contextmenu', e => { if (e.target.tagName !== 'IMG') e.preventDefault(); });
addEventListener('keydown', e => {
  for (const id of ['saved', 'look']) if (!$(id).hidden) { if (e.key === 'Escape') $(id).hidden = true; return; }
  if (mode === 'album') { if (e.key === 'Escape') showMap(spot); return; }
  if (e.key === 'Escape') return $('boot').hidden && pause(!paused);
  if (e.key === 'r' || e.key === 'R' || e.key === 'ㄱ') { if (!paused && !e.repeat && (mode === 'result' || mode === 'shoot')) ready(); return; }
  if (paused || !$('boot').hidden || (mode !== 'ready' && mode !== 'shoot')) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); if (mode === 'ready' && e.repeat) return; begin(); keyDown = true; cam.classList.add('held'); }
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); level = Math.max(0, Math.min(4, level + (e.key === 'ArrowUp' ? 1 : -1))); $('tip').textContent = `키로 미는 빠르기 ${level + 1}/5`; }
});
addEventListener('keyup', e => { if (e.key === 'ArrowRight') { keyDown = false; release(); } });
addEventListener('blur', () => { keyDown = false; release(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'shoot') pause(true); else snd.suspend(); } else if (!paused) snd.resume(); });
addEventListener('resize', () => { if (mode === 'boot') return; release(); layout(); if (quest) label(); if (m && mode === 'shoot') judge(); });
$('pause').onclick = () => pause(true); $('go').onclick = () => pause(false); $('redo').onclick = () => { snd.resume(); ready(); };
$('snd').onclick = () => { save.sound = snd.set.sound = !snd.set.sound; snd.volume(); keep(); labels(); };
$('vib').onclick = () => { save.vibe = snd.set.vibe = !snd.set.vibe; keep(); labels(); };
const calm = () => { document.body.classList.toggle('calm', save.calm); $('mov').textContent = `움직임 줄이기: ${save.calm ? '켜짐' : '꺼짐'}`; $('mov').setAttribute('aria-pressed', save.calm); }; calm(); $('mov').onclick = () => { save.calm = !save.calm; keep(); calm(); };
$('mus').onclick = () => { save.music = snd.set.music = !snd.set.music; snd.duck(); keep(); labels(); };
$('leave').onclick = $('home').onclick = () => { snd.resume(); showMap(quest.place.no); };
$('again').onclick = () => ready(); $('next').onclick = () => after ? openQuest(after) : showMap(quest.place.no); $('save').onclick = () => savePhoto($('name').textContent);
$('saved').querySelector('button').onclick = () => { $('saved').hidden = true; };

// ── 지도 ──
const el = (tag, cls, text, on) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (on) e.onclick = on; return e; };
const PINS = [[11.7, 62], [34.5, 66], [50.2, 44], [61.7, 22], [86.3, 13]];
function showMap(i) {
  if (mode === 'moving') return; ++job;
  clearTimeout(timer); mode = 'map'; paused = false; waiting = null; spot = i; release(); snd.duck(false); snd.music(i);
  for (const id of ['result', 'menu', 'album', 'look']) $(id).hidden = true; $('map').hidden = false;
  $('chart').querySelectorAll('button').forEach(b => b.remove());
  PLACES.forEach((p, k) => { const b = el('button', 'pin t' + (k === i ? ' now' : '') + (open(p) ? '' : ' shut'), open(p) ? k + 1 : '', () => showMap(k)); b.style.left = PINS[k][0] + '%'; b.style.top = PINS[k][1] + '%'; b.setAttribute('aria-label', `${p.name}${open(p) ? '' : ', 잠김'}`); b.append(el('span', 'd', open(p) ? `${stampsOf(p)}/15` : '잠김')); $('chart').append(b); });
  const p = PLACES[i], ok = open(p); $('where').textContent = p.name; $('trick').textContent = ok ? `요령: ${p.trick}` : '아직 잠겨 있어요';
  $('list').replaceChildren(...(ok ? [...p.quests.map((q, k) => { const b = el('button', 'row', null, () => openQuest(q)), d = save.done[q.id] || [], s = el('span', 'dots'); for (let j = 0; j < 3; j++) s.append(el('i', d[j] ? 'on' : '')); b.append(el('b', 'd', k + 1), el('span', 'd', q.title), s); b.setAttribute('aria-label', `의뢰 ${k + 1} ${q.title}, 도장 ${d.filter(Boolean).length}개`); return b; }),
    cleared(p) >= NEED ? el('button', 'row free d', '마음대로 찍기', () => openQuest(FREE[i])) : el('p', 'lock', `의뢰 ${NEED}개를 끝내면 ${PLACES[i + 1] ? '다음 장소와 ' : ''}「마음대로 찍기」가 열려요`)] : [el('p', 'lock', `「${PLACES[i - 1].name}」에서 의뢰 ${NEED}개를 끝내면 열려요. 지금 ${cleared(PLACES[i - 1])}개 끝냈어요.`)]));
  $('toAlbum').textContent = `사진첩 ${book.length}장`;
}
$('toAlbum').onclick = () => showAlbum(0); $('toMenu').onclick = () => pause(true); $('shut').onclick = () => showMap(spot);

// ── 사진첩 ── 사진은 「찍은 시각」만 저장하고 볼 때 다시 그린다
let tab = 0, leaf = 0, waiting = null; const PER = 6, thumbs = new WeakMap();
$('pin').onclick = () => { const e = { q: quest.id, n: nameOf(m)[0], t: pack(shot.T) }; if (book.length >= MOST) { waiting = e; showAlbum(0); return; } put(e); };
function put(e) { book.push(e); const ok = keepBook(); if (!ok) book.pop(); $('pin').textContent = ok ? '꽂았어요!' : '자리가 없어요'; $('pin').disabled = true; snd.stop(); return ok; }
const titleOf = e => NAMES.find(n => n[0] === e.n)?.[1] ?? '이름 없는 사진';
async function develops(c, e, step, alive) { // 사진 e를 캔버스 c에 다시 뽑는다
  const q = sceneOf(e.q); if (!q) throw new Error('모르는 의뢰'); const T = unpack(e.t); await stage(q.place, [q], undefined, alive); P.prepare(q);
  const r = c.getContext('2d'), k = c.width / (W * Q); r.setTransform(k, 0, 0, k, 0, 0); r.fillStyle = '#F4EAD0'; r.fillRect(0, 0, W * Q, H * Q);
  for (let i = 0; i < N; i += step) if (!Number.isNaN(T[i])) P.column(r, bg, q, i, T[i], step);
  r.globalCompositeOperation = 'multiply'; r.fillStyle = '#EFDDB6'; r.fillRect(0, 0, W * Q, H * Q); r.globalCompositeOperation = 'source-over'; if (step === 1) r.drawImage(grain, 0, 0);
}
async function showAlbum(t, at) {
  if (mode === 'moving') return; const me = ++job, alive = () => me === job; clearTimeout(timer); mode = 'album'; tab = t; for (const id of ['result', 'map', 'menu', 'look']) $(id).hidden = true; $('album').hidden = false;
  document.querySelectorAll('#tabs [data-t]').forEach((b, i) => b.setAttribute('aria-selected', i === t));
  const last = Math.max(0, Math.ceil(book.length / PER) - 1); leaf = Math.max(0, Math.min(last, at ?? last));
  $('turn').hidden = t > 0 || !last; $('leaf').textContent = `${leaf + 1} / ${last + 1}`; $('prev').disabled = !leaf; $('fore').disabled = leaf === last; $('page').className = ['photos', 'names', 'bests'][t]; $('page').scrollTop = 0;
  $('note').textContent = waiting ? `사진첩 ${MOST}장이 가득 찼어요. 뺄 사진을 골라 주세요` : t === 0 ? (book.length ? `${book.length}장 꽂혀 있어요 (${MOST}장까지)` : '아직 꽂은 사진이 없어요. 사진을 찍고 「사진첩에 꽂기」를 눌러요') : t === 1 ? `${NAMES.length}개 중 ${save.names.length}개를 모았어요` : '장소마다 가장 잘 나온 한 장';
  if (t === 1) return $('page').replaceChildren(...NAMES.map(n => el('p', 'd' + (save.names.includes(n[0]) ? ' got' : ''), save.names.includes(n[0]) ? n[1] : '？？？')));
  if (t === 2) return $('page').replaceChildren(...PLACES.map(p => { const d = el('div'); d.append(el('span', 'd', p.name), el('b', 't', save.best[p.id] ? p.best[2](save.best[p.id]) : '기록 없음'), el('span', '', p.best[0])); return d; }));
  const list = book.slice(leaf * PER, leaf * PER + PER), cards = list.map(e => { const b = el('button', 'shot', null, () => enlarge(e)); b.append(thumbs.get(e) ?? el('i'), el('span', 'd', titleOf(e))); return b; });
  $('page').replaceChildren(...cards);
  for (const [i, e] of list.entries()) { if (thumbs.has(e)) continue; const c = P.canvas(600, 300); try { await develops(c, e, 4, alive); } catch (x) { if (!alive()) return; console.error(x); continue; } thumbs.set(e, c); if (me !== job) return; cards[i].firstChild.replaceWith(c); }
}
document.querySelectorAll('#tabs [data-t]').forEach(b => { b.onclick = () => showAlbum(+b.dataset.t); }); $('prev').onclick = () => showAlbum(0, leaf - 1); $('fore').onclick = () => showAlbum(0, leaf + 1);
let big = null, sure = false;
async function enlarge(e) {
  const me = ++job, alive = () => me === job; big = e; sure = false; $('bigOut').textContent = waiting ? '이 사진 빼기' : '사진첩에서 빼기';
  try { await develops(photo, e, 1, alive); } catch (x) { if (!alive()) return; console.error(x); $('note').textContent = '이 사진은 다시 뽑지 못했어요. 인터넷을 확인해 주세요'; return; }
  pc.setTransform(1, 0, 0, 1, 0, 0); $('bigC').getContext('2d').drawImage(photo, 0, 0, W, H); $('bigN').textContent = titleOf(e); $('look').hidden = false; $('bigShut').focus();
}
$('bigShut').onclick = () => { $('look').hidden = true; if (mode === 'album') showAlbum(0, leaf); }; $('bigSave').onclick = () => savePhoto(titleOf(big));
$('bigOut').onclick = () => { // 지우면 되돌릴 수 없으니 한 번 더 묻는다
  if (!sure) { sure = true; $('bigOut').textContent = '정말 뺄까요?'; return; }
  book.splice(book.indexOf(big), 1); keepBook(); if (waiting) { const e = waiting; waiting = null; put(e); showAlbum(0); } else showAlbum(0, leaf);
};

const boot = $('load');
try {
  const first = QUESTS[Math.max(0, Math.min(QUESTS.length - 1, args.has('q') ? args.get('q') - 1 : save.q | 0))] ?? QUESTS[0], home = open(first.place) ? first : QUESTS[0]; spot = home.place.no;
  await Promise.all([P.load([...home.place.quests], home.place.id, p => { boot.textContent = `카메라에 필름을 넣는 중… ${Math.round(p * 100)}%`; }), ...['Han', 'Do', 'Noto'].map(f => document.fonts.load(`20px ${f}`, '가').catch(() => {}))]);
  const paper = P.grain(); grain = self.createImageBitmap ? await createImageBitmap(paper) : paper; layout();
  // 진열창: 지금 장소에서 할머니가 찍은 본보기 한 장
  const show = home.place.quests[2], T = new Float32Array(N).fill(NaN), G = GUIDE[show.id]; for (let c = 0, k = 0; c < N; c++) { while (k < G.length - 1 && G[k + 1] <= c / Q) k++; T[c] = Math.min(LIMIT, (k + (c / Q - G[k]) / ((G[k + 1] ?? W) - G[k] || 1)) / 10); }
  await develops($('front'), { q: show.id, t: pack(T) }, 4); $('front').hidden = false;
  boot.hidden = true; $('start').hidden = false; $('boot').className = 'on'; $('start').focus();
  if (args.has('test')) { $('boot').hidden = true; await openQuest(args.has('free') ? FREE[args.get('free') - 1] : home); }
  requestAnimationFrame(t => { last = t; loop(t); });
  if (args.has('test')) window.game = { get shot() { return shot; }, get m() { return m; }, get mode() { return mode; }, get bg() { return bgOf; }, get quest() { return quest; }, set target(x) { begin(); target = x; }, ready, openQuest: i => openQuest(QUESTS[i]), showMap, showAlbum, develop, save, book, g };
} catch (e) { console.error(e); boot.textContent = '카메라를 준비하지 못했어요. 인터넷을 확인하고 새로 고쳐 주세요.'; }
