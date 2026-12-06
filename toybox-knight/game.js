'use strict';
// 게임 본체: 저장, 주인공, 적, 장치, 카메라, 그리기, 판 흐름
const PH = { G: 1000, V0: 360, VAIR: 300, WALK: 90, RUN: 140, RAMP: 0.6, MAXFALL: 420, GLIDE: 50, CUT: 140, MINJ: 0.12,
  COYOTE: 0.1, BUFFER: 0.1, SLASH: 0.15, SLASH_CD: 0.3, STAB_HOLD: 0.25, WIND_HOLD: 0.5, STAB_V: 300,
  DASH_T: 0.4, DASH_V: 220, DASH_CD: 1, INVULN: 1, HW: 14, HH: 42 };

// ---------- 저장 ----------
const SAVE_KEY = 'toyboxknight_v1';
const DEFAULT_SAVE = () => ({ cleared: {}, best: {}, stickers: {}, deaths: {}, lv: 1, xp: 0, screws: 0,
  owned: { sword0: true, shield0: true, helm0: true }, eq: { sword: 'sword0', shield: 'shield0', helm: 'helm0' },
  friends: {}, easy: false });
let SV = DEFAULT_SAVE();
let saveBlocked = false;
function loadSave() {
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s) SV = Object.assign(DEFAULT_SAVE(), s); if (!SWORDS[SV.eq.sword] || !SV.eq.shield || !SV.eq.helm) SV.eq = DEFAULT_SAVE().eq; } catch (e) { saveBlocked = true; }
}
function writeSave() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(SV)); } catch (e) { saveBlocked = true; }
}

// ---------- 능력(레벨·장비·친구) ----------
const XP_NEED = lv => 30 + 20 * (lv - 1);
const FRIEND_SKILL = { duck: 'stab', top: 'dash', plane: 'glide', doll: 'heart', bear: 'heart' };
const hasSkill = s => Object.keys(SV.friends).some(f => SV.friends[f] && FRIEND_SKILL[f] === s);
function maxHearts() {
  const lvH = [3, 6, 9, 12, 15].filter(l => SV.lv >= l).length;
  const fr = (SV.friends.doll ? 1 : 0) + (SV.friends.bear ? 1 : 0);
  return (3 + lvH + fr) * (SV.easy ? 2 : 1);
}
const power = () => [4, 8, 12].filter(l => SV.lv >= l).length;
const dashScale = () => 1 + 0.2 * [5, 10, 15].filter(l => SV.lv >= l).length;
const SWORDS = { sword0: { atk: 1, reach: 1 }, sword1: { atk: 1, reach: 1.5 }, sword2: { atk: 2, reach: 1 }, sword3: { atk: 2, reach: 1, spin: true } };
const damage = () => SWORDS[SV.eq.sword].atk + power();

// ---------- 적 표 ----------
const FOES = {
  m: { art: 'mouse', w: 24, h: 16, hp: 1, xp: 2 },
  b: { art: 'ball', w: 22, h: 22, hp: 3, xp: 3 },
  s: { art: 'soldier', w: 20, h: 40, hp: 4, xp: 5 },
  h: { art: 'heli', w: 28, h: 20, hp: 3, xp: 4 },
  f: { art: 'frog', w: 24, h: 24, hp: 3, xp: 4 },
  d: { art: 'dust', w: 26, h: 26, hp: 6, xp: 6 },
  ds: { art: 'dustS', w: 16, h: 16, hp: 2, xp: 1 },
};

// ---------- 판 상태 ----------
let W = null;       // 지금 판(세계)
let hero = null;
let state = 'title';   // title, select, shop, play, pause, result, dead, boss
let time = 0;

function tileAt(tx, ty) {
  if ((tx < 0 || tx >= W.w) && W.bossRoom) return '#';
  if (tx < 0 || tx >= W.w) return W.vertical ? '#' : (ty >= 0 && ty < W.h && tx < 0 ? '#' : ' ');
  if (ty < 0) return ' ';
  if (ty >= W.h) return W.vertical ? '#' : ' ';
  return W.map[ty][tx];
}
function isSolid(tx, ty) {
  const c = tileAt(tx, ty);
  if (c === '#' || c === 'i' || c === 'k') return true;
  if (c === 'e') { const s = W.erasers[tx + ',' + ty]; return !s || s.gone <= 0; }
  return false;
}
function isPlat(tx, ty) {
  const c = tileAt(tx, ty);
  if (c === '=' || c === 'u') return true;
  if (c === 'p') return bookOpen(tx);
  return false;
}
function bookOpen(tx) { const ph = (time + (tx % 2) * 2) % 4; return ph < 2.6; }
function bookWarn(tx) { const ph = (time + (tx % 2) * 2) % 4; return ph > 2.1 && ph < 2.6; }

function startStage(id) {
  const L = LEVELS[id];
  W = { id, world: L.world, vertical: L.vertical, boss: L.boss, dark: L.dark,
    map: L.rows.map(r => r.split('')), h: L.rows.length, w: L.rows.length ? L.rows[0].length : 34,
    foes: [], items: [], balloons: [], movers: [], drips: [], shots: [], fx: [], erasers: {},
    flag: null, start: { x: 32, y: 100 }, respawn: null, flagHit: false, t: 0, deaths: 0, stickers: [false, false, false], stickerN: 0,
    cam: { x: 0, y: 0, base: null }, lampT: 0, bossRoom: null, cleared: false, shake: 0 };
  let sticker = 0;
  for (let y = 0; y < W.h; y++) for (let x = 0; x < W.w; x++) {
    const c = W.map[y][x], px = x * TILE, py = y * TILE;
    let keep = false;
    if (c === 'S') W.start = { x: px + 1, y: py + TILE - PH.HH };
    else if (c === 'o') W.items.push({ kind: 'screw', x: px + 3, y: py + 3, w: 10, h: 10, by: py + 3 });
    else if (c === '*') W.items.push({ kind: 'star', x: px + 2, y: py + 2, w: 12, h: 12, n: sticker++, by: py + 2 });
    else if (c === 'B') W.balloons.push({ x: px - 4, y: py - 8, w: 24, h: 26, bx: px - 4, by: py - 8, gone: 0 });
    else if (c === 'F') W.flag = { x: px, y: py - 18, w: 16, h: 34 };
    else if (c === 'G' || c === 'D') W.goal = { x: px - 8, y: py - 16, w: 32, h: 32, door: c === 'D' };
    else if (c === 'M') { W.movers.push({ x0: px, x: px, y: py + TILE, w: 48, h: 8, vx: 0 }); }
    else if (c === 'r') W.drips.push({ x: px + 5, t: Math.random() * 1.8 });
    else if (FOES[c]) spawnFoe(c, px + TILE / 2, py + TILE);
    else keep = true;
    if (c === 'e') W.erasers[x + ',' + y] = { stand: 0, gone: 0 };
    if (!keep || c === 'S') W.map[y][x] = ' ';
  }
  if (W.boss === 'king') { W.w = 34; W.h = 14; W.map = []; startBossRoom(); }
  W.respawn = { ...W.start };
  hero = newHero(W.respawn.x, W.respawn.y);
  hero.hearts = maxHearts();
  W.cam.x = hero.x - view.w * 0.3; W.cam.y = hero.y + PH.HH - view.h * 0.62;
  state = 'play';
  Audio2.music(W.boss === 'king' ? 'boss' : 'w' + W.world);
  showHud(true);
}

function spawnFoe(c, cx, footY, opts) {
  const F = FOES[c];
  const scale = c === 'd' || c === 'ds' ? 1 : Math.pow(1.3, W.world - 1);
  const e = { type: c, art: F.art, w: F.w, h: F.h, x: cx - F.w / 2, y: footY - F.h, vx: 0, vy: 0,
    hp: Math.round(F.hp * (opts && opts.hpScale || scale)), xp: F.xp, face: -1, st: 'idle', t: Math.random(), active: false,
    flash: 0, ground: false, home: cx, hy: footY - F.h };
  if (opts) Object.assign(e, opts);
  W.foes.push(e);
  return e;
}

function newHero(x, y) {
  return { x, y, w: PH.HW, h: PH.HH, vx: 0, vy: 0, face: 1, ground: false, coyote: 0, airJumps: 0, jumpWait: -1, runT: 0,
    slashT: 0, slashCd: 0, jumpT: 9, cutReq: false, holdT: 0, holding: false, stab: false, wind: false, windT: 0, dashT: 0, dashCd: 0, glide: false,
    inv: 0, hurtT: 0, hearts: 3, anim: 'idle', animT: 0, onMover: null, dead: false, lastGroundFeet: y + PH.HH, stepT: 0, hitList: null };
}

// ---------- 충돌 이동 ----------
function moveX(o, dx) {
  o.x += dx;
  const y0 = Math.floor(o.y / TILE), y1 = Math.floor((o.y + o.h - 1) / TILE);
  if (dx > 0) {
    const tx = Math.floor((o.x + o.w) / TILE);
    for (let ty = y0; ty <= y1; ty++) if (isSolid(tx, ty)) { o.x = tx * TILE - o.w; o.wall = 1; return true; }
  } else if (dx < 0) {
    const tx = Math.floor(o.x / TILE);
    for (let ty = y0; ty <= y1; ty++) if (isSolid(tx, ty)) { o.x = (tx + 1) * TILE; o.wall = -1; return true; }
  }
  return false;
}
function moveY(o, dy) {
  const prevBottom = o.y + o.h;
  o.y += dy;
  const x0 = Math.floor(o.x / TILE), x1 = Math.floor((o.x + o.w - 1) / TILE);
  o.ground = false; o.onMover = null;
  if (dy > 0) {
    const ty = Math.floor((o.y + o.h) / TILE);
    for (let tx = x0; tx <= x1; tx++) {
      if (isSolid(tx, ty) || (isPlat(tx, ty) && prevBottom <= ty * TILE + 0.01 && !o.dropThrough)) {
        o.y = ty * TILE - o.h; o.vy = 0; o.ground = true; o.groundTile = tileAt(tx, ty); o.gtx = tx; o.gty = ty; return true;
      }
    }
    for (const m of W.movers) {
      if (o.x + o.w > m.x && o.x < m.x + m.w && prevBottom <= m.y + 0.01 && o.y + o.h >= m.y) {
        o.y = m.y - o.h; o.vy = 0; o.ground = true; o.onMover = m; o.groundTile = '='; return true;
      }
    }
  } else if (dy < 0) {
    const ty = Math.floor(o.y / TILE);
    for (let tx = x0; tx <= x1; tx++) if (isSolid(tx, ty)) { o.y = (ty + 1) * TILE; o.vy = 0; return true; }
  }
  return false;
}
// 서 있는지(움직이지 않을 때도) 확인
function probeGround(o) {
  const ty = Math.floor((o.y + o.h + 1) / TILE);
  const x0 = Math.floor(o.x / TILE), x1 = Math.floor((o.x + o.w - 1) / TILE);
  for (let tx = x0; tx <= x1; tx++) if (isSolid(tx, ty) || (isPlat(tx, ty) && Math.abs(o.y + o.h - ty * TILE) < 1)) return tileAt(tx, ty) || '#';
  for (const m of W.movers) if (o.x + o.w > m.x && o.x < m.x + m.w && Math.abs(o.y + o.h - m.y) < 1.5) return 'M';
  return null;
}

// ---------- 주인공 ----------
function heroBox(h) { return { x: h.x, y: h.y, w: h.w, h: h.h }; }
function inWeb(h) {
  const x0 = Math.floor(h.x / TILE), x1 = Math.floor((h.x + h.w - 1) / TILE), y0 = Math.floor(h.y / TILE), y1 = Math.floor((h.y + h.h - 1) / TILE);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (tileAt(x, y) === 'w') return true;
  return false;
}
function inSteam(h) {
  const cx = Math.floor((h.x + h.w / 2) / TILE);
  for (let k = 0; k < 9; k++) { const ty = Math.floor((h.y + h.h) / TILE) + k; if (tileAt(cx, ty) === 'v') return true; if (isSolid(cx, ty)) return false; }
  return false;
}

function updateHero(dt) {
  const h = hero;
  if (h.dead) return;
  const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  h.inv = Math.max(0, h.inv - dt); h.slashT = Math.max(0, h.slashT - dt); h.slashCd = Math.max(0, h.slashCd - dt);
  h.dashCd = Math.max(0, h.dashCd - dt); h.hurtT = Math.max(0, h.hurtT - dt);
  const slippery = h.ground && h.groundTile === 'i';
  const web = inWeb(h);

  // --- 돌진 중 ---
  if (h.dashT > 0) {
    h.dashT -= dt;
    const v = PH.DASH_V * dashScale();
    h.vx = h.face * v; h.vy = 0;
    if (moveX(h, h.vx * dt)) { breakWall(h); h.dashT = 0; }
    breakWall(h);
    if (h.dashT <= 0) { h.vx = h.face * PH.WALK; h.dashCd = PH.DASH_CD; }
    hitFoes(dashBox(h), damage() * 2, 'dash', h.hitList);   // 한 번 돌진에 적마다 한 번
    fxDust(h, 1);
    afterMove(h, dt); return;
  }
  // --- 맞아서 튕기는 중 ---
  const stunned = h.hurtT > 0.7 * (h.hurtMax || 1);

  // --- 가로 이동 ---
  if (!stunned && !h.wind) {
    if (h.ground) {
      if (dir !== 0 && dir === h.face) h.runT += dt; else h.runT = 0;
      if (dir !== 0) h.face = dir;
      const top = dir === 0 ? 0 : dir * (PH.WALK + (PH.RUN - PH.WALK) * Math.min(1, h.runT / PH.RAMP));
      const rate = slippery ? (PH.RUN / 0.6) : (PH.WALK / 0.05);
      if (dir !== 0 && Math.sign(h.vx) === dir && Math.abs(h.vx) >= PH.WALK && !slippery) h.vx = top;   // 오르막 가속은 고르게
      else h.vx += clamp(top - h.vx, -rate * dt, rate * dt);
      if (h.wall && dir === h.wall) h.runT = 0;
    } else {
      if (dir !== 0 && dir !== Math.sign(h.vx)) { h.vx += clamp(dir * PH.WALK - h.vx, -PH.WALK / 0.05 * dt, PH.WALK / 0.05 * dt); h.runT = 0; }
      else if (dir !== 0 && Math.abs(h.vx) < PH.WALK) h.vx = dir * PH.WALK;
      if (dir !== 0) h.face = dir;
    }
  } else if (h.wind && h.ground) h.vx = 0;
  if (web) h.vx = clamp(h.vx, -PH.WALK * 0.45, PH.WALK * 0.45);

  // --- 점프 ---
  if (h.ground) { h.coyote = PH.COYOTE; h.airJumps = 0; if (h.glide) h.glide = false; } else h.coyote -= dt;
  if (pressed.jump && !stunned) {
    if (h.ground || h.coyote > 0) doJump(h, PH.V0);
    else if (h.airJumps > 0) { h.airJumps--; h.glide = false; doJump(h, PH.VAIR, true); }
    else h.jumpWait = PH.BUFFER;
  }
  if (h.jumpWait >= 0) {
    if (h.ground) { h.jumpWait = -1; doJump(h, PH.V0); }
    else { h.jumpWait -= dt; if (h.jumpWait < 0 && hasSkill('glide')) { h.glide = !h.glide; if (h.glide) Audio2.sfx('glide'); } }
  }
  // 톡 눌러도 최소 0.12초는 올라감(아주 낮은 점프로 구덩이에 빠지지 않게), 그 뒤 손을 뗐으면 점프를 자름
  if (released.jump) h.cutReq = true;
  h.jumpT += dt;
  if (h.cutReq && h.jumpT >= PH.MINJ) { h.cutReq = false; if (h.vy < -PH.CUT) h.vy = -PH.CUT; }

  // --- 베기 ---
  if (pressed.slash && !stunned) {
    h.holding = true; h.holdT = 0;
    if (h.slashCd <= 0) { h.slashT = PH.SLASH; h.slashCd = PH.SLASH_CD; h.hitList = new Set(); Audio2.sfx('slash'); cutWebs(h); }
  }
  if (h.holding) {
    if (!keys.slash) {
      h.holding = false;
      if (h.wind) { h.wind = false; if (h.windT >= 0) { h.dashT = PH.DASH_T; h.hitList = new Set(); h.inv = Math.max(h.inv, PH.DASH_T); Audio2.sfx('dash'); } }
    } else {
      h.holdT += dt;
      if (!h.ground && !h.stab && hasSkill('stab') && h.holdT >= PH.STAB_HOLD) { h.stab = true; h.glide = false; h.hitList = new Set(); Audio2.sfx('stab'); }
      if (h.ground && !h.wind && hasSkill('dash') && h.dashCd <= 0 && h.holdT >= PH.WIND_HOLD && dir === 0 && Math.abs(h.vx) < 5) { h.wind = true; h.windT = 0; Audio2.sfx('wind'); }
      if (h.wind) { h.windT += dt; if (dir !== 0 || !h.ground) { h.wind = false; } }
    }
  }
  if (h.slashT > 0 && h.hitList) {
    hitFoes(slashBox(h), damage(), 'slash', h.hitList);
    hitBalloons(slashBox(h));
  }

  // --- 세로 ---
  if (h.stab) { h.vy = PH.STAB_V; hitFoes(stabBox(h), damage(), 'stab', h.hitList); hitBalloons(stabBox(h)); }
  else {
    h.vy += PH.G * dt;
    let maxFall = PH.MAXFALL;
    if (h.glide) { maxFall = PH.GLIDE; if (inSteam(h)) h.vy = Math.max(h.vy - 1400 * dt, -90); }
    if (web) maxFall = Math.min(maxFall, 120);
    if (h.vy > maxFall) h.vy = maxFall;
  }
  moveX(h, h.vx * dt);
  if (h.onMover) h.x += h.onMover.vx * dt;
  const wasGround = h.ground;
  h.wall = 0;
  moveY(h, h.vy * dt);
  if (!h.ground && wasGround && h.vy >= 0) {   // 걸어서 끝을 넘었는지(발판에 딱 붙은 채로 있는지)
    const g = probeGround(h); if (g) { h.ground = true; h.groundTile = g; }
  }
  if (h.ground && !wasGround) {
    Audio2.sfx('land');
    if (h.stab) { h.stab = false; h.holding = false; W.shake = 0.1; }
    h.lastGroundFeet = h.y + h.h;
  }
  if (h.ground) h.lastGroundFeet = h.y + h.h;
  afterMove(h, dt);
}
function doJump(h, v, air) {
  h.vy = -v; h.ground = false; h.coyote = 0; h.jumpWait = -1; h.stab = false; h.jumpT = 0; h.cutReq = false;
  Audio2.sfx(air ? 'air' : 'jump');
  if (air) for (let i = 0; i < 5; i++) W.fx.push({ k: 'spark', x: h.x + h.w / 2, y: h.y + h.h, vx: (Math.random() - 0.5) * 80, vy: 40 + Math.random() * 40, t: 0.3 });
}
function afterMove(h, dt) {
  // 지우개: 밟고 있으면 줄어듦
  if (h.ground && h.groundTile === 'e') { const s = W.erasers[h.gtx + ',' + h.gty]; if (s) s.stand += dt; }
  // 가시
  const fx0 = Math.floor((h.x + 2) / TILE), fx1 = Math.floor((h.x + h.w - 3) / TILE), fy = Math.floor((h.y + h.h - 2) / TILE);
  for (let x = fx0; x <= fx1; x++) if (tileAt(x, fy) === '^' && (h.y + h.h) % TILE > 7) { hurtHero(0, true); break; }
  // 낭떠러지
  if (!W.vertical && h.y > W.h * TILE + 40) fellDown();
  // 걸음 소리·먼지
  if (h.ground && Math.abs(h.vx) > 20) { h.stepT -= dt; if (h.stepT <= 0) { h.stepT = Math.abs(h.vx) >= PH.RUN - 1 ? 0.18 : 0.26; Audio2.sfx('step'); if (Math.abs(h.vx) >= PH.RUN - 1) fxDust(h, 2); } }
  pickup(h);
  touchFoes(h);
  if (W.flag && !W.flagHit && overlap(heroBox(h), W.flag)) {
    W.flagHit = true; W.respawn = { x: W.flag.x, y: W.flag.y + W.flag.h - PH.HH };
    h.hearts = Math.min(maxHearts(), h.hearts + (SV.easy ? 2 : 1)); Audio2.sfx('heal'); toast('깃발! 여기서 다시 시작해요');
    progressSave();
  }
  if (W.goal && !W.cleared && overlap(heroBox(h), W.goal)) {
    if (W.goal.door) enterBossRoom(); else stageClear();
  }
}
function slashBox(h) {
  const sw = SWORDS[SV.eq.sword];
  if (sw.spin && !h.ground) return { x: h.x - 24, y: h.y - 8, w: h.w + 48, h: h.h + 14 };
  const r = 36 * sw.reach;
  return { x: h.face > 0 ? h.x + h.w / 2 : h.x + h.w / 2 - r, y: h.y + h.h - 38, w: r, h: 28 };
}
function stabBox(h) { return { x: h.x - 2, y: h.y + h.h - 6, w: h.w + 4, h: 16 }; }
function dashBox(h) { return { x: h.x - 6, y: h.y, w: h.w + 12, h: h.h }; }

function cutWebs(h) {
  const b = slashBox(h);
  for (let y = Math.floor(b.y / TILE); y <= Math.floor((b.y + b.h) / TILE); y++)
    for (let x = Math.floor(b.x / TILE); x <= Math.floor((b.x + b.w) / TILE); x++)
      if (tileAt(x, y) === 'w') { W.map[y][x] = ' '; fxBurst(x * TILE + 8, y * TILE + 8, '#e8e8f0', 6); }
}
function breakWall(h) {
  const b = dashBox(h);
  for (let y = Math.floor(b.y / TILE); y <= Math.floor((b.y + b.h - 1) / TILE); y++)
    for (let x = Math.floor((b.x - 2) / TILE); x <= Math.floor((b.x + b.w + 2) / TILE); x++)
      if (tileAt(x, y) === 'k') { W.map[y][x] = ' '; fxBurst(x * TILE + 8, y * TILE + 8, PAL[W.world].deco[0], 10); Audio2.sfx('break'); W.shake = 0.15; }
}

function hurtHero(fromX, spike) {
  const h = hero;
  if (h.inv > 0 || h.dashT > 0 || h.dead || W.cleared) return;
  if (Q.get('god') === '1') return;
  h.hearts--;
  Audio2.sfx('hurt'); W.shake = 0.2;
  const coin = SV.eq.shield === 'shield2';
  h.inv = coin ? 1.5 : PH.INVULN; h.hurtT = 0.45; h.hurtMax = 0.45;
  h.wind = false; h.stab = false; h.glide = false; h.slashT = 0;
  const away = spike ? -h.face : (h.x + h.w / 2 < fromX ? -1 : 1);
  h.vx = away * 120; h.vy = spike ? -330 : -220; h.ground = false;
  if (h.hearts <= 0) heroDown();
}
function fellDown() {
  const h = hero; if (h.dead) return;
  Audio2.sfx('fall');
  if (Q.get('god') !== '1') h.hearts--;
  if (h.hearts <= 0) { heroDown(); return; }
  placeHero(W.respawn); h.inv = 1.2;
}
function placeHero(p) {
  const h = hero; h.x = p.x; h.y = p.y; h.vx = 0; h.vy = 0; h.glide = false; h.stab = false; h.wind = false; h.dashT = 0;
  W.cam.x = h.x - view.w * 0.3; W.cam.base = null;
}
function heroDown() {
  hero.dead = true; hero.deadT = 0; W.deaths++;
  Audio2.jingle('dead', false);
}
function retry() {
  const h = hero; h.dead = false; h.hearts = maxHearts(); placeHero(W.respawn); h.inv = 1.5;
  if (W.bossRoom) resetBoss();
  state = 'play'; hidePanels(); showHud(true);
  Audio2.music(W.bossRoom ? 'boss' : 'w' + W.world);
}

// ---------- 줍기 ----------
function pickup(h) {
  const magnet = SV.eq.helm === 'helm1' ? 36 : 12;
  const cx = h.x + h.w / 2, cy = h.y + h.h / 2;
  for (const it of W.items) {
    if (it.got) continue;
    const ix = it.x + it.w / 2, iy = it.y + it.h / 2;
    if (it.kind === 'screw' && Math.abs(ix - cx) < magnet + 10 && Math.abs(iy - cy) < magnet + 24) { it.x += (cx - ix) * 0.25; it.y += (cy - iy) * 0.25; it.pull = true; }
    if (overlap(heroBox(h), it)) {
      it.got = true;
      if (it.kind === 'screw') { SV.screws++; Audio2.sfx('screw'); }
      else if (it.kind === 'star') { W.stickers[it.n] = true; W.stickerN++; Audio2.sfx('sticker'); toast(`별 스티커 ${W.stickerN}/3`); }
    }
  }
}
function dropScrews(x, y, n) {
  for (let i = 0; i < n; i++) W.items.push({ kind: 'screw', x: x - 5, y: y - 10, w: 10, h: 10, vx: (Math.random() - 0.5) * 120, vy: -200 - Math.random() * 100, fly: true });
}

// ---------- 적 ----------
function hitFoes(box, dmg, how, list) {
  let hit = false;
  for (const e of W.foes) {
    if (e.dead || !e.active || (list && list.has(e))) continue;
    if (e.boss) { if (bossHit(e, dmg, how, box)) { hit = true; if (list) list.add(e); } continue; }
    if (!overlap(box, e)) continue;
    if (list) list.add(e);
    // 병정: 앞 방패가 베기를 막음(뒤·아래 찍기·돌진은 통함)
    if (e.type === 's' && how === 'slash' && Math.sign(hero.x + hero.w / 2 - (e.x + e.w / 2)) === e.face && e.st !== 'thrust') {
      Audio2.sfx('clink'); fxBurst(e.x + e.w / 2 + e.face * 10, e.y + 16, '#ffffff', 4); hit = true; continue;
    }
    if (e.shell) { Audio2.sfx('clink'); hit = true; continue; }
    e.hp -= dmg; e.flash = 0.12; hit = true;
    Audio2.sfx('hit');
    e.vx = Math.sign(e.x + e.w / 2 - (hero.x + hero.w / 2)) * 90; e.stun = 0.25;   // 베이면 잠깐 밀려나며 움찔
    if (e.hp <= 0) killFoe(e);
  }
  if (hit) {
    if (!hero.ground && how === 'slash') { if (hero.airJumps < 1) { hero.airJumps = 1; Audio2.sfx('airget'); } }
    if (how === 'stab') { hero.stab = false; hero.vy = -300; hero.holding = false; hero.airJumps = Math.max(hero.airJumps, 0); }
  }
  return hit;
}
function hitBalloons(box) {
  for (const b of W.balloons) {
    if (b.gone > 0 || !overlap(box, b)) continue;
    b.gone = 3; fxBurst(b.x + 12, b.y + 12, '#f2d25a', 10); Audio2.sfx('airget');
    if (!hero.ground) { hero.airJumps = 1; if (hero.stab) { hero.stab = false; hero.vy = -300; } }
  }
}
function killFoe(e) {
  e.dead = true; Audio2.sfx('break');
  fxBurst(e.x + e.w / 2, e.y + e.h / 2, '#fff4e0', 12);
  addXP(e.xp);
  dropScrews(e.x + e.w / 2, e.y + e.h / 2, Math.floor(Math.random() * 3));
  if (e.type === 'd') { for (const s of [-1, 1]) { const k = spawnFoe('ds', e.x + e.w / 2 + s * 8, e.y + e.h); k.active = true; k.vx = s * 60; k.vy = -200; } }
}
function addXP(n) {
  const gain = Math.round(n * (SV.eq.helm === 'helm2' ? 1.25 : 1));
  SV.xp += gain;
  while (SV.lv < 15 && SV.xp >= XP_NEED(SV.lv)) {
    SV.xp -= XP_NEED(SV.lv); SV.lv++;
    const got = [];
    if ([3, 6, 9, 12, 15].includes(SV.lv)) got.push('최대 하트 +1');
    if ([4, 8, 12].includes(SV.lv)) got.push('힘 +1');
    if ([5, 10, 15].includes(SV.lv)) got.push('태엽 돌진 거리 +20%');
    if (hero) hero.hearts = maxHearts();
    Audio2.jingle('levelup');
    toast(`레벨 ${SV.lv}!` + (got.length ? ' ' + got.join(', ') : ''), 2200);
    if (W) W.fx.push({ k: 'lvl', x: hero.x + hero.w / 2, y: hero.y - 6, t: 1.2 });
  }
  if (SV.lv >= 15) SV.xp = Math.min(SV.xp, XP_NEED(15));
}

function updateFoes(dt) {
  const hx = hero.x + hero.w / 2;
  for (const e of W.foes) {
    if (e.dead) continue;
    if (!e.active) {
      if (e.x < W.cam.x + view.w + 8 && e.x + e.w > W.cam.x - 8 && e.y < W.cam.y + view.h + 8 && e.y + e.h > W.cam.y - 40) e.active = true; else continue;
    }
    e.t += dt; e.flash = Math.max(0, e.flash - dt);
    if (e.boss) { updateBoss(e, dt); continue; }
    const toHero = Math.sign(hx - (e.x + e.w / 2)) || -1;
    const dist = Math.abs(hx - (e.x + e.w / 2));
    if (e.stun > 0 && e.type !== 'h') e.stun -= dt;
    else switch (e.type) {
      case 'm': {   // 쥐: 빨리 달리다 벽·끝에서 돌아섬
        if (e.ground) { if (edgeAhead(e) || e.wall === e.face) e.face *= -1; e.vx = e.face * 80; }
        break;
      }
      case 'b': {   // 고무공: 튀며 다가옴
        if (e.ground) { e.vy = -300; e.face = toHero; e.vx = toHero * 45; e.squash = 0.12; }
        e.squash = Math.max(0, (e.squash || 0) - dt);
        break;
      }
      case 's': {   // 병정: 걷다가 가까우면 창 찌르기(0.5초 예고)
        if (e.st === 'idle') {
          if (e.ground) { if (edgeAhead(e) || e.wall === e.face) e.face *= -1; e.vx = e.face * 22; }
          if (dist < 64 && Math.abs(hero.y - e.y) < 30 && e.t > 0.6) { e.face = toHero; e.st = 'wind'; e.t = 0; e.vx = 0; }
        } else if (e.st === 'wind') { e.vx = 0; if (e.t > 0.5) { e.st = 'thrust'; e.t = 0; } }
        else if (e.st === 'thrust') {
          const spear = { x: e.face > 0 ? e.x + e.w : e.x - 24, y: e.y + 14, w: 24, h: 8 };
          if (overlap(spear, heroBox(hero))) { if (!shieldBlocks(e.x + e.w / 2, false)) hurtHero(e.x + e.w / 2); else Audio2.sfx('clink'); }
          if (e.t > 0.35) { e.st = 'idle'; e.t = 0; }
        }
        break;
      }
      case 'h': {   // 헬리콥터: 떠서 따라오며 나사 탄 떨어뜨림
        e.vy = 0; e.y = e.hy + Math.sin(e.t * 3) * 3;
        e.vx = clamp((hx - (e.x + e.w / 2)) * 0.8, -40, 40); e.face = toHero;
        e.drop = (e.drop || 2) - dt;
        if (e.drop < 0.5 && !e.warn) e.warn = true;
        if (e.drop <= 0) { e.drop = 2.2; e.warn = false; W.shots.push({ k: 'bolt', x: e.x + e.w / 2 - 4, y: e.y + e.h, w: 8, h: 8, vx: 0, vy: 40, g: 600 }); }
        e.x += e.vx * dt;
        continue;
      }
      case 'f': {   // 개구리: 웅크렸다가(0.6초 예고) 크게 뜀
        if (e.ground) {
          e.vx = 0;
          if (e.st === 'idle' && dist < 130 && e.t > 1.2) { e.st = 'crouch'; e.t = 0; e.face = toHero; }
          else if (e.st === 'crouch' && e.t > 0.6) { e.st = 'leap'; e.t = 0; e.vy = -330; e.vx = e.face * Math.min(130, dist * 1.4 + 20); e.ground = false; }
          else if (e.st === 'leap' && e.t > 0.1) { e.st = 'idle'; e.t = 0; }
        }
        break;
      }
      case 'd': case 'ds': {
        if (e.ground) { if (edgeAhead(e) || e.wall === e.face) e.face *= -1; e.vx = e.face * (e.type === 'd' ? 28 : 45); }
        break;
      }
    }
    // 중력 이동
    e.vy = Math.min(PH.MAXFALL, e.vy + PH.G * dt);
    e.wall = 0;
    moveX(e, e.vx * dt);
    moveY(e, e.vy * dt);
    if (e.y > W.h * TILE + 60 && !W.vertical) e.dead = true;
  }
}
function edgeAhead(e) {
  const tx = Math.floor((e.face > 0 ? e.x + e.w + 1 : e.x - 1) / TILE), ty = Math.floor((e.y + e.h + 2) / TILE);
  return !isSolid(tx, ty) && !isPlat(tx, ty);
}
function shieldBlocks(fromX, fromAbove) {
  const h = hero; if (SV.eq.shield === 'shield0' || !h.ground || h.slashT > 0 || Math.abs(h.vx) > 5) return false;
  return fromAbove || Math.sign(fromX - (h.x + h.w / 2)) === h.face;
}
function touchFoes(h) {
  const hb = { x: h.x + 2, y: h.y + 4, w: h.w - 4, h: h.h - 4 };
  for (const e of W.foes) {
    if (e.dead || !e.active || e.harmless) continue;
    const b = e.boss ? bossHurtBox(e) : e;
    if (b && overlap(hb, b)) {
      if (h.stab && h.y + h.h < e.y + 10) continue;   // 찍기 중 위에서 닿음은 찍기 판정이 처리
      hurtHero(e.x + e.w / 2);
    }
  }
}

// ---------- 장치·탄 ----------
function updateWorld(dt) {
  time += dt; W.t += dt;
  for (const m of W.movers) { const ph = (W.t * 40 / 64) % 2; const nx = m.x0 + 64 * (ph < 1 ? ph : 2 - ph); m.vx = (nx - m.x) / dt; m.x = nx; }
  for (const k in W.erasers) {
    const s = W.erasers[k];
    if (s.gone > 0) { s.gone -= dt; if (s.gone <= 0) { s.stand = 0; } }
    else if (s.stand > 0.9) { s.gone = 3; const [x, y] = k.split(',').map(Number); fxBurst(x * TILE + 8, y * TILE + 8, '#f5a0b0', 8); }
    if (!(hero.ground && hero.groundTile === 'e' && k === hero.gtx + ',' + hero.gty) && s.gone <= 0 && s.stand > 0) s.stand = Math.max(0, s.stand - dt * 0.3);
  }
  for (const b of W.balloons) { if (b.gone > 0) b.gone -= dt; b.y = b.by + Math.sin(W.t * 2 + b.bx) * 3; }
  for (const d of W.drips) {
    d.t += dt;
    if (d.t > 1.8) { d.t = 0; W.shots.push({ k: 'drop', x: d.x, y: 4, w: 6, h: 8, vx: 0, vy: 0, g: 700 }); }
  }
  for (const s of W.shots) {
    s.vy += (s.g || 0) * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.t = (s.t || 0) + dt;
    if (s.life !== undefined) { s.life -= dt; if (s.life <= 0) s.dead = true; }
    if (!s.ghost && isSolid(Math.floor((s.x + s.w / 2) / TILE), Math.floor((s.y + s.h) / TILE))) { s.dead = true; fxBurst(s.x + s.w / 2, s.y + s.h, s.k === 'drop' ? '#9cd8f0' : '#c8ced8', 4); }
    if (s.y > (W.h + 4) * TILE || s.x < W.cam.x - 300 || s.x > W.cam.x + view.w + 300) s.dead = true;
    if (!s.dead && overlap(s, heroBox(hero))) {
      if (shieldBlocks(s.x + s.w / 2, s.vy > Math.abs(s.vx))) { s.dead = true; Audio2.sfx('clink'); }
      else { hurtHero(s.x + s.w / 2); if (!s.pierce) s.dead = true; }
    }
    if (!s.dead && s.slashable && hero.slashT > 0 && overlap(s, slashBox(hero))) { s.dead = true; fxBurst(s.x + s.w / 2, s.y + s.h / 2, '#ffffff', 6); }
  }
  W.shots = W.shots.filter(s => !s.dead);
  for (const it of W.items) {
    if (!it.fly) { if (!it.pull && it.by !== undefined) it.y = it.by + Math.sin(W.t * 3 + it.x * 0.1) * 1.5; continue; }
    it.vy += PH.G * dt; it.x += it.vx * dt;
    it.y += it.vy * dt;
    const ty = Math.floor((it.y + it.h) / TILE), tx = Math.floor((it.x + it.w / 2) / TILE);
    if (it.vy > 0 && (isSolid(tx, ty) || isPlat(tx, ty))) { it.y = ty * TILE - it.h; it.vy *= -0.3; it.vx *= 0.6; if (Math.abs(it.vy) < 30) { it.fly = false; it.by = it.y; } }
    if (it.y > (W.h + 4) * TILE) it.got = true;
  }
  if (W.dark) W.lampT = (W.lampT + dt) % 6.5;
  W.shake = Math.max(0, W.shake - dt);
  for (const f of W.fx) { f.t -= dt; if (f.vx !== undefined) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 300 * dt; } }
  W.fx = W.fx.filter(f => f.t > 0);
}
const lampOff = () => W.dark && W.lampT > 4;          // 4초 켜짐, 2.5초 꺼짐
const lampWarn = () => W.dark && W.lampT > 3.4 && W.lampT <= 4;

function fxBurst(x, y, col, n) { for (let i = 0; i < n; i++) W.fx.push({ k: 'p', x, y, vx: (Math.random() - 0.5) * 160, vy: -Math.random() * 160, t: 0.4 + Math.random() * 0.2, c: col }); }
function fxDust(h, n) { for (let i = 0; i < n; i++) W.fx.push({ k: 'p', x: h.x + h.w / 2 - h.face * 6, y: h.y + h.h - 1, vx: -h.face * (20 + Math.random() * 30), vy: -Math.random() * 40, t: 0.3, c: '#d8c8b0' }); }

// ---------- 카메라 ----------
function updateCamera(dt) {
  const h = hero, c = W.cam;
  const tx = h.x + h.w / 2 - view.w * (h.face > 0 ? 0.3 : 0.7);
  c.x += (tx - c.x) * Math.min(1, dt * 4);
  const feet = h.y + h.h, head = h.y - 12;
  if (c.base === null) c.base = feet - view.h * 0.62;
  const want = (h.ground ? feet : h.lastGroundFeet) - view.h * 0.62;
  c.base += (want - c.base) * Math.min(1, dt * 5);
  let y = c.base;
  if (feet - y > view.h * 0.62) y = feet - view.h * 0.62;          // 발은 62% 이하
  if (head - y < view.h * 0.15) y = head - view.h * 0.15;           // 머리가 위 15%에 들어가면 따라 올라감
  c.y = y;
  if (W.bossRoom) c.y = Math.min(c.y, (W.h * TILE) - view.h * 0.38 - 0);   // 방에서는 바닥 밑을 너무 보이지 않게(발 62% 규칙은 지킴)
}

// ---------- 그리기 ----------
function draw() {
  const c = W.cam;
  const sx = W.shake > 0 ? Math.round((Math.random() - 0.5) * 4) : 0;
  const cx = Math.round(c.x) + sx, cy = Math.round(c.y);
  // 배경(멀리, 0.3배로 움직임, 좌우 거울로 이어 붙임)
  const bg = IMG[W.bossRoom && W.world !== 6 ? 'bg' + W.world : 'bg' + W.world];
  ctx.fillStyle = PAL[W.world].sky; ctx.fillRect(0, 0, view.w, view.h);
  if (bg) {
    const bw = bg.width, off = Math.floor(cx * 0.3), oy = W.vertical ? -Math.floor(((cy * 0.3) % 224 + 224) % 224) : view.h - 224 + Math.round(clamp(-cy * 0.1, -20, 20));
    for (let ry = 0; ry < (W.vertical ? 3 : 1); ry++) {
      let k = Math.floor(off / bw);
      for (let x = -(((off % bw) + bw) % bw); x < view.w; x += bw, k++) {
        if (k % 2) { ctx.save(); ctx.translate(x + bw, 0); ctx.scale(-1, 1); ctx.drawImage(bg, 0, oy + ry * 224); ctx.restore(); }
        else ctx.drawImage(bg, x, oy + ry * 224);
      }
    }
    ctx.fillStyle = 'rgba(10,8,20,0.25)'; ctx.fillRect(0, 0, view.w, view.h);
  }
  // 타일
  const x0 = Math.floor(cx / TILE) - 1, x1 = Math.floor((cx + view.w) / TILE) + 1, y0 = Math.floor(cy / TILE) - 1, y1 = Math.floor((cy + view.h) / TILE) + 1;
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    let ch = tileAt(tx, ty);
    // 판 밖: 가로 판의 아래는 땅을 이어 그림, 세로 판·방 밖은 벽
    if (ty >= W.h && !W.vertical && tx >= 0 && tx < W.w && isSolid(tx, W.h - 1)) ch = '#';
    if (!W.vertical && (tx < 0 || tx >= W.w) && !W.bossRoom) { if (ty >= W.h - 3) ch = '#'; }
    if (W.bossRoom && (tx < 0 || tx >= W.w)) ch = '#';
    if (ch === ' ' || ch === undefined) continue;
    const px = tx * TILE - cx, py = ty * TILE - cy;
    if (ch === '#') ctx.drawImage(tileImg(W.world, (ty <= 0 || ty > W.h || tileAt(tx, ty - 1) === '#' || tileAt(tx, ty - 1) === 'i' || tileAt(tx, ty - 1) === 'k') ? 'fill' : 'top'), px, py);
    else if (ch === 'i') ctx.drawImage(tileImg(W.world, 'ice'), px, py);
    else if (ch === '=') ctx.drawImage(tileImg(W.world, 'plank'), px, py);
    else if (ch === '^') ctx.drawImage(tileImg(W.world, 'spike'), px, py);
    else if (ch === 'k') ctx.drawImage(tileImg(W.world, 'block'), px, py);
    else if (ch === 'e') drawEraser(tx, ty, px, py);
    else if (ch === 'p') drawBook(tx, px, py);
    else if (ch === 'u') drawDuck(tx, px, py);
    else if (ch === 'w') drawWeb(px, py);
    else if (ch === 'v') drawSteam(px, py);
  }
  // 움직이는 발판
  for (const m of W.movers) { const px = Math.round(m.x - cx), py = Math.round(m.y - cy); for (let i = 0; i < 3; i++) ctx.drawImage(tileImg(W.world, 'block'), px + i * 16, py); }
  // 물방울 맺힘(예고)
  for (const d of W.drips) { if (d.t > 1.2) { ctx.fillStyle = '#9cd8f0'; const r = Math.round((d.t - 1.2) * 5); ctx.fillRect(Math.round(d.x - cx), 4 - cy, 4, 2 + r); } }
  // 깃발·골
  if (W.flag) drawFrame('flag', 'flag', W.flag.x + 8 - cx, W.flag.y + W.flag.h - cy, false, W.flagHit ? 1 : 0.85);
  if (W.goal) drawGoal(W.goal, cx, cy);
  // 줍는 것
  for (const it of W.items) {
    if (it.got) continue;
    if (it.x + 16 < cx || it.x > cx + view.w) continue;
    drawFrame(it.kind === 'star' ? 'star' : 'screw', it.kind === 'star' ? 'star' : 'screw', it.x + it.w / 2 - cx, it.y + it.h - cy);
  }
  for (const b of W.balloons) if (b.gone <= 0) drawFrame('balloon', 'balloon', b.x + b.w / 2 - cx, b.y + b.h - cy);
  if (W.bossRoom) drawBossBar();
  // 적
  for (const e of W.foes) {
    if (e.dead || e.x + e.w < cx - 40 || e.x > cx + view.w + 40) continue;
    if (e.boss) { drawBoss(e, cx, cy); continue; }
    const fr = foeFrame(e);
    const fx = e.x + e.w / 2 - cx, fy = e.y + e.h - cy + (e.type === 'h' ? 0 : 1);
    const flip = e.face < 0;   // 적 그림은 오른쪽을 봄
    if (e.flash > 0) drawFlash(e.art, fr, fx, fy, flip); else drawFrame(e.art, fr, fx, fy, flip);
    if ((e.type === 's' && e.st === 'wind') || (e.type === 'f' && e.st === 'crouch') || (e.type === 'h' && e.warn)) { textShadow('!', Math.round(fx - 1), Math.round(e.y - cy - 10), '#ffd25a'); }
  }
  // 우두머리 방 발판은 우두머리 그림 앞에
  if (W.bossRoom) for (const [a, b] of PLATS_X) for (let x = a; x < b; x += TILE) ctx.drawImage(tileImg(W.world, 'plank'), x - cx, 10 * TILE - cy);
  // 탄
  for (const s of W.shots) drawShot(s, cx, cy);
  // 주인공
  drawHero(cx, cy);
  // 효과
  for (const f of W.fx) {
    if (f.k === 'p' || f.k === 'spark') { ctx.fillStyle = f.c || '#ffd25a'; ctx.fillRect(Math.round(f.x - cx), Math.round(f.y - cy), 2, 2); }
    else if (f.k === 'lvl') textShadow('LV ' + SV.lv, Math.round(f.x - cx - 14), Math.round(f.y - cy - (1.2 - f.t) * 20), '#ffd25a');
  }
  if (lampOff()) drawDark(cx, cy);
  else if (lampWarn() && Math.floor(W.t * 10) % 2) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, 0, view.w, view.h); }
  if (W.bossRoom) drawBossHud(cx, cy);
  drawHud();
}
function foeFrame(e) {
  const t = e.t;
  switch (e.type) {
    case 'm': return ['run0', 'run1', 'run2'][Math.floor(t * 10) % 3];
    case 'b': return e.flash > 0 ? 'hurt' : (e.squash > 0 ? 'squash' : 'round');
    case 's': return e.st === 'wind' ? 'wind' : e.st === 'thrust' ? 'thrust' : ['walk0', 'walk1'][Math.floor(t * 4) % 2];
    case 'h': return e.warn ? 'drop' : ['fly0', 'fly1'][Math.floor(t * 12) % 2];
    case 'f': return e.st === 'crouch' ? 'crouch' : (!e.ground ? 'leap' : 'sit');
    case 'd': case 'ds': return e.flash > 0 ? 'hurt' : ['walk0', 'walk1'][Math.floor(t * 4) % 2];
  }
  return null;
}
function drawShot(s, cx, cy) {
  const x = Math.round(s.x - cx), y = Math.round(s.y - cy);
  if (s.k === 'bolt') drawFrame('bolt', 'bolt', x + s.w / 2, y + s.h);
  else if (s.k === 'drop') { ctx.fillStyle = '#9cd8f0'; ctx.fillRect(x, y + 2, s.w, s.h - 2); ctx.fillRect(x + 2, y, 2, 2); }
  else if (s.k === 'paper') drawFrame('paper', 'paper', x + s.w / 2, y + s.h);
  else if (s.k === 'web') drawFrame('web', 'web', x + s.w / 2, y + s.h);
  else if (s.k === 'shave') { ctx.fillStyle = '#e8b97c'; ctx.fillRect(x, y, s.w, s.h); ctx.fillStyle = '#7d5233'; ctx.fillRect(x + 1, y + 1, 2, 2); }
  else if (s.k === 'water') { ctx.fillStyle = '#9cd8f0'; ctx.fillRect(x, y, s.w, s.h); ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 2, y + 2, s.w - 4, 2); }
  else if (s.k === 'smoke') { ctx.fillStyle = '#c8c0b8'; ctx.beginPath(); ctx.arc(x + s.w / 2, y + s.h / 2, s.w / 2, 0, 7); ctx.fill(); }
  else if (s.k === 'glove') { /* 대왕 주먹은 우두머리 그리기에서 */ }
}
function drawHero(cx, cy) {
  const h = hero;
  if (h.inv > 0 && !h.dead && h.dashT <= 0 && Math.floor(h.inv * 16) % 2) return;
  let fr = 'idle0';
  if (h.dead) fr = h.deadT > 0.4 ? 'down1' : 'down0';
  else if (W.cleared) fr = Math.floor(W.t * 4) % 2 ? 'cheer0' : 'cheer1';
  else if (h.hurtT > 0.2) fr = 'hurt';
  else if (h.dashT > 0 || h.wind) fr = 'wind';
  else if (h.stab) fr = 'stab';
  else if (h.slashT > 0) fr = h.ground ? ['slash0', 'slash1', 'slash2'][Math.min(2, Math.floor((1 - h.slashT / PH.SLASH) * 3))] : (h.slashT > PH.SLASH / 2 ? 'aslash0' : 'aslash1');
  else if (!h.ground) fr = h.glide ? (Math.floor(W.t * 6) % 2 ? 'glide0' : 'glide1') : (h.vy < 0 ? 'jump' : 'fall');
  else if (Math.abs(h.vx) > 10) { h.animT += Math.abs(h.vx) / 1000; fr = 'run' + (Math.floor(h.animT * 10) % 6); }
  else fr = Math.floor(W.t * 2) % 2 ? 'idle0' : 'idle1';
  const fx = Math.round(h.x + h.w / 2 - cx), fy = Math.round(h.y + h.h - cy);
  // 칼(손 위치 근처, 4방향 돌림만)
  const swordUp = h.slashT > 0 && h.slashT > PH.SLASH * 0.66;
  drawFrame('hero', fr, fx, fy + 1, h.face < 0);
  if (!h.dead && !W.cleared && fr !== 'hurt') drawSword(fx, fy, h, swordUp, fr);
  // 베기 효과(반달)
  if (h.slashT > 0 && !h.stab) {
    const b = slashBox(h); ctx.strokeStyle = h.slashT > PH.SLASH / 2 ? '#ffffff' : '#ffd25a'; ctx.lineWidth = 2;
    ctx.beginPath();
    if (SWORDS[SV.eq.sword].spin && !h.ground) ctx.arc(fx, fy - 21, 26, 0, 7);
    else ctx.arc(fx, fy - 22, Math.round(b.w * 0.85), h.face > 0 ? -1.1 : Math.PI - 0.5, h.face > 0 ? 0.5 : Math.PI + 1.1);
    ctx.stroke();
  }
  if (h.stab) { ctx.fillStyle = '#ffffff'; ctx.fillRect(fx - 1, fy, 2, 8); ctx.fillRect(fx - 3, fy + 2, 6, 2); }
  if (h.wind) { const a = W.t * 30; ctx.fillStyle = '#ffd25a'; ctx.fillRect(Math.round(fx - h.face * 12 + Math.cos(a) * 5), Math.round(fy - 28 + Math.sin(a) * 5), 2, 2); }
  if (h.dashT > 0) for (let i = 1; i <= 3; i++) drawFrame('hero', 'wind', fx - h.face * i * 9, fy + 1, h.face < 0, 0.35 / i);
  // 달릴 때 태엽 열쇠 반짝 돌기
  if (h.ground && Math.abs(h.vx) >= PH.RUN - 1) { const a = W.t * 40; ctx.fillStyle = '#ffe9a0'; ctx.fillRect(Math.round(fx - h.face * 14 + Math.cos(a) * 3), Math.round(fy - 30 + Math.sin(a) * 3), 1, 1); }
}
function drawSword(fx, fy, h, up, fr) {
  const s = ART.icons; if (!s) return;
  const f = s.frames[SV.eq.sword]; const [cw, ch] = s.cell;
  // 아이콘은 오른쪽 위를 향한 칼. 베는 동안: 위→앞, 평소: 앞 아래로 듦
  let ang = 0;
  if (h.slashT > 0) ang = up ? -Math.PI / 4 : Math.PI / 4;
  else if (fr.startsWith('glide')) ang = -Math.PI / 4;
  else ang = Math.PI / 4;   // 칼끝이 앞을 향함
  const hx = fx + h.face * 9, hy = fy - 19;
  ctx.save(); ctx.translate(hx, hy); if (h.face < 0) ctx.scale(-1, 1); ctx.rotate(Math.round(ang / (Math.PI / 4)) * (Math.PI / 4) * 0 + (ang > 0 ? Math.PI / 2 : 0));
  ctx.drawImage(s.img, f.i * cw, 0, cw, ch, -3, -ch + 3, cw, ch);
  ctx.restore();
}
function drawGoal(g, cx, cy) {
  const x = Math.round(g.x - cx), y = Math.round(g.y - cy);
  if (g.door) {   // 우두머리 방 문
    ctx.fillStyle = '#14121f'; ctx.fillRect(x, y - 16, 32, 48);
    ctx.fillStyle = '#7a3fa0'; ctx.fillRect(x + 2, y - 14, 28, 46);
    ctx.fillStyle = '#f2c84a'; ctx.fillRect(x + 2, y - 14, 28, 3); ctx.fillRect(x + 14, y - 10, 4, 40); ctx.fillRect(x + 22, y + 10, 3, 3);
    textShadow('!', x + 14, y - 26, Math.floor(W.t * 4) % 2 ? '#ffd25a' : '#ff6b5a');
  } else {        // 장난감 상자(골)
    ctx.fillStyle = '#14121f'; ctx.fillRect(x, y + 4, 32, 28);
    ctx.fillStyle = '#e06b5a'; ctx.fillRect(x + 2, y + 6, 28, 24);
    ctx.fillStyle = '#f2d25a'; ctx.fillRect(x + 14, y + 6, 4, 24); ctx.fillRect(x + 2, y + 15, 28, 4);
    const lid = Math.sin(W.t * 4) * 2;
    ctx.fillStyle = '#14121f'; ctx.fillRect(x - 2, y + lid, 36, 7); ctx.fillStyle = '#f2d25a'; ctx.fillRect(x, y + 1 + lid, 32, 4);
    drawFrame('star', 'star', x + 16, y - 4 + lid);
  }
}
function drawEraser(tx, ty, px, py) {
  const s = W.erasers[tx + ',' + ty]; if (!s || s.gone > 0) return;
  const k = Math.max(0, 1 - s.stand / 0.9); const hgt = Math.max(3, Math.round(16 * k));
  const shake = s.stand > 0.3 ? Math.round(Math.sin(W.t * 60)) : 0;
  ctx.fillStyle = '#14121f'; ctx.fillRect(px + shake, py + 16 - hgt, 16, hgt);
  ctx.fillStyle = '#f5a0b0'; ctx.fillRect(px + 1 + shake, py + 17 - hgt, 14, hgt - 2);
  ctx.fillStyle = '#5aa0e0'; ctx.fillRect(px + 1 + shake, py + 16 - Math.round(hgt / 2), 14, Math.max(1, Math.round(hgt / 3)));
}
function drawBook(tx, px, py) {
  const open = bookOpen(tx), warn = bookWarn(tx);
  const col = PAL[3].deco[tx % 4];
  if (open) { const s = warn ? Math.round(Math.sin(W.t * 50)) : 0; ctx.fillStyle = '#14121f'; ctx.fillRect(px, py + s, 16, 6); ctx.fillStyle = col; ctx.fillRect(px + 1, py + 1 + s, 14, 4); ctx.fillStyle = '#f5f0e0'; ctx.fillRect(px + 2, py + 1 + s, 12, 1); }
  else { ctx.fillStyle = col; ctx.fillRect(px + 6, py - 6, 4, 14); ctx.fillStyle = '#14121f'; ctx.fillRect(px + 6, py - 6, 4, 1); }
}
function drawDuck(tx, px, py) {
  const b = Math.round(Math.sin(W.t * 3 + tx) * 2);
  ctx.fillStyle = '#5aa0e0'; ctx.fillRect(px - 2, py + 10, 20, 6);
  ctx.fillStyle = '#14121f'; ctx.fillRect(px, py + b - 1, 16, 9); ctx.fillStyle = '#f2d25a'; ctx.fillRect(px + 1, py + b, 14, 7);
  ctx.fillRect(px + 10, py + b - 6, 6, 6); ctx.fillStyle = '#e07a2a'; ctx.fillRect(px + 15, py + b - 3, 3, 2); ctx.fillStyle = '#14121f'; ctx.fillRect(px + 13, py + b - 4, 1, 1);
}
function drawWeb(px, py) { ctx.strokeStyle = 'rgba(232,232,240,0.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 16, py + 16); ctx.moveTo(px + 16, py); ctx.lineTo(px, py + 16); ctx.moveTo(px + 8, py); ctx.lineTo(px + 8, py + 16); ctx.moveTo(px, py + 8); ctx.lineTo(px + 16, py + 8); ctx.stroke(); ctx.strokeRect(px + 4.5, py + 4.5, 7, 7); }
function drawSteam(px, py) {
  ctx.fillStyle = '#c8ced8'; ctx.fillRect(px + 2, py + 10, 12, 6); ctx.fillStyle = '#14121f'; ctx.fillRect(px + 2, py + 10, 12, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 5; i++) { const t = (W.t * 0.8 + i / 5) % 1; ctx.fillRect(px + 4 + Math.round(Math.sin(t * 9 + i) * 3), Math.round(py + 8 - t * 120), 6, 6); }
}
function drawDark(cx, cy) {
  ctx.fillStyle = 'rgba(6,5,12,0.9)'; ctx.fillRect(0, 0, view.w, view.h);
  // 발판 윗선만 보임
  ctx.fillStyle = '#ffe9a0';
  const x0 = Math.floor(cx / TILE), x1 = Math.floor((cx + view.w) / TILE) + 1, y0 = Math.floor(cy / TILE), y1 = Math.floor((cy + view.h) / TILE) + 1;
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const top = (isSolid(tx, ty) || isPlat(tx, ty)) && !isSolid(tx, ty - 1);
    if (top) ctx.fillRect(tx * TILE - cx, ty * TILE - cy, 16, 1);
  }
  for (const m of W.movers) ctx.fillRect(Math.round(m.x - cx), Math.round(m.y - cy), 48, 1);
  // 주인공 둘레 작은 빛
  const g = ctx.createRadialGradient(hero.x + 7 - cx, hero.y + 21 - cy, 4, hero.x + 7 - cx, hero.y + 21 - cy, 34);
  g.addColorStop(0, 'rgba(255,233,160,0.25)'); g.addColorStop(1, 'rgba(255,233,160,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, view.w, view.h);
  drawFrame('hero', 'idle0', Math.round(hero.x + 7 - cx), Math.round(hero.y + 42 - cy) + 1, hero.face < 0, 0.6);
}
function drawHud() {
  // 하트
  const mh = maxHearts(), hs = ART.heart;
  if (mh <= 10) { for (let i = 0; i < mh; i++) drawFrame('heart', 'heart', view.sl + 10 + i * 12, 16, false, i < hero.hearts ? 1 : 0.25); }
  else { drawFrame('heart', 'heart', view.sl + 10, 16); textShadow(`${Math.max(0, hero.hearts)}/${mh}`, view.sl + 20, 7, '#fff4e0'); }
  // 나사·레벨
  drawFrame('screw', 'screw', view.sl + 10, 30); textShadow(String(SV.screws), view.sl + 18, 22, '#fff4e0');
  const lx = view.sl + 60; textShadow('LV ' + SV.lv, lx, 22, '#ffd25a');
  ctx.fillStyle = '#14121f'; ctx.fillRect(lx + 30, 23, 42, 5); ctx.fillStyle = '#5ad08a';
  ctx.fillRect(lx + 31, 24, Math.round(40 * Math.min(1, SV.xp / XP_NEED(SV.lv))), 3);
  // 스티커 칸
  if (!W.bossRoom) for (let i = 0; i < 3; i++) drawFrame('star', 'star', view.w - view.sr - 70 + i * 13, 16, false, W.stickers[i] ? 1 : 0.25);
  if (hero.ground === false && hero.airJumps > 0) textShadow('+1', Math.round(hero.x + 2 - W.cam.x), Math.round(hero.y - 16 - W.cam.y), '#ffd25a');
}

// ---------- 판 끝 ----------
function progressSave() { writeSave(); }
function stageClear(fromBoss) {
  if (W.cleared) return;
  W.cleared = true; hero.vx = 0;
  const first = !SV.cleared[W.id];
  SV.cleared[W.id] = true;
  addXP(15 + (fromBoss ? (W.id === '6' ? 100 : 50) : 0));
  const prev = SV.stickers[W.id] || [false, false, false];
  SV.stickers[W.id] = prev.map((v, i) => v || W.stickers[i]);
  const sec = Math.round(W.t);
  if (!SV.best[W.id] || sec < SV.best[W.id]) SV.best[W.id] = sec;
  let friendMsg = '';
  if (fromBoss) {
    const fr = { train: 'duck', turtle: 'top', worm: 'plane', crab: 'doll', spider: 'bear' }[W.boss];
    if (fr && !SV.friends[fr]) {
      SV.friends[fr] = true; Audio2.sfx('friend');
      friendMsg = { duck: '고무 오리를 구했어요! 새 기술: 아래 찍기(공중에서 베기를 길게)',
        top: '팽이를 구했어요! 새 기술: 태엽 돌진(멈춰서 베기를 길게 눌렀다 떼기)',
        plane: '종이비행기를 구했어요! 새 기술: 활공(공중 점프를 다 쓴 뒤 점프를 톡)',
        doll: '오르골 인형을 구했어요! 최대 하트 +1', bear: '곰 인형을 구했어요! 최대 하트 +1' }[fr];
    }
  }
  writeSave();
  Audio2.jingle('clear', false);
  {   // 결과 창은 1.6초 뒤 주 반복이 띄움(멈춤·판 바꾸기에도 안전)
    const st = SV.stickers[W.id].filter(Boolean).length;
    const ending = W.id === '6';
    W.clearT = 0; W.pendingResult = ({ title: ending ? '깜짝 상자 대왕을 물리쳤어요!' : (W.bossRoom ? '우두머리를 이겼어요!' : '판 깸!'),
      lines: [ending ? '장난감 친구들이 모두 돌아왔어요. 고마워요, 틴!' : '', friendMsg, `시간 ${Math.floor(sec / 60)}분 ${sec % 60}초` + (SV.best[W.id] === sec ? ' (가장 빠름!)' : ''),
        ending ? '' : `별 스티커 ${'★'.repeat(st)}${'☆'.repeat(3 - st)}` + (W.bossRoom ? '' : ` (이번 판 ${W.stickerN}장)`), `쓰러진 횟수 ${W.deaths}`, `레벨 ${SV.lv} · 나사 ${SV.screws}개`].filter(Boolean),
      first, ending });
  }
}

// ---------- 주 반복 ----------
let last = 0, acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
  if (pressed.pause && (state === 'play')) { pause(); }
  else if (pressed.pause && state === 'pause') { resume(); }
  if (state === 'play' && W && !document.hidden && document.getElementById('turn').hidden) {
    acc += dt;
    const step = 1 / 120;
    while (acc >= step) {
      if (!hero.dead && !W.cleared) { updateHero(step); updateFoes(step); }
      else if (hero.dead) { hero.deadT += step; hero.vy += PH.G * step; if (hero.deadT < 0.3) hero.y -= 60 * step; if (hero.deadT > 1.3) { showPanel('dead'); break; } }
      if (W.pendingResult && (W.clearT += step) > 1.6) { const r = W.pendingResult; W.pendingResult = null; showResult(r); break; }
      updateWorld(step);
      if (W.bossRoom) updateBossRoom(step);
      updateCamera(step);
      pressed.jump = pressed.slash = false; released.jump = released.slash = false;
      acc -= step;
    }
  } else { acc = 0; }
  pressed.pause = false; pressed.jump = pressed.slash = false; released.jump = released.slash = false;
  if (W && (state === 'play' || state === 'pause' || state === 'result' || state === 'dead')) draw();
  else drawMenuBg(now / 1000);
  present();
  if (window.__perf) window.__perf(dt);
}
function drawMenuBg(t) {
  const bg = IMG[state === 'shop' ? 'bg_shop' : 'bg_title'];
  ctx.fillStyle = '#14121f'; ctx.fillRect(0, 0, view.w, view.h);
  if (bg) { const s = Math.max(view.w / bg.width, view.h / bg.height); const w = Math.ceil(bg.width * s), h = Math.ceil(bg.height * s); ctx.drawImage(bg, Math.floor((view.w - w) / 2), Math.floor((view.h - h) / 2), w, h); }
  if (state === 'shop' && ART.pig) drawFrame('pig', Math.floor(t * 1.5) % 4 === 0 ? 'wave' : 'idle', Math.round(view.w * 0.5), Math.round(view.h * 0.62));
}
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pause(); });
