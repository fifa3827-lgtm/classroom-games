'use strict';
// 우두머리 방과 우두머리 6마리 (수치는 기획서 「우두머리」, rules_check.py의 boss_check와 같아야 함)
const ROOM_W = 34, ROOM_H = 14, GY = 13 * TILE, RW = ROOM_W * TILE;   // 땅 높이 208, 방 너비 544
const WARN = 1.5, OPEN = 2;
const PLATS_X = [[32, 96], [240, 304], [448, 512]];
// 크기는 부딪힘 상자(그림 너비보다 크지 않게 맞춤: 기차 그림 50점 → 48)
const BOSS = {
  train: { art: 'train', w: 48, h: 32, hp: 30, atk: ['charge', 'smoke'], friend: 'duck' },
  turtle: { art: 'turtle', w: 56, h: 32, hp: 40, atk: ['shoot', 'shell'], friend: 'top' },
  worm: { art: 'worm', w: 64, h: 24, hp: 50, atk: ['crawl', 'paper'], friend: 'plane' },
  crab: { art: 'crab', w: 64, h: 32, hp: 60, atk: ['jet', 'charge'], friend: 'doll' },
  spider: { art: 'spider', w: 64, h: 48, hp: 70, atk: ['drop', 'web'], friend: 'bear' },
  king: { art: 'king', w: 64, h: 32, hp: 100, atk: ['roll', 'punch', 'toys'] },
};

function roomRows() {
  const rows = [];
  for (let y = 0; y < ROOM_H; y++) {
    let r = (y === 0 || y === ROOM_H - 1) ? '#'.repeat(ROOM_W) : ' '.repeat(ROOM_W);
    if (y === 10) { r = r.split(''); for (const [a, b] of PLATS_X) for (let x = a / TILE; x < b / TILE; x++) r[x] = '='; r = r.join(''); }
    rows.push(r);
  }
  return rows.map(r => r.split(''));
}

function startBossRoom() {
  Object.assign(W, { map: roomRows(), w: ROOM_W, h: ROOM_H, vertical: false, dark: false, foes: [], items: [], balloons: [], movers: [], drips: [],
    shots: [], erasers: {}, goal: null, flag: { x: 24, y: GY - 34, w: 16, h: 34 }, flagHit: true, start: { x: 44, y: GY - PH.HH } });
  W.bossRoom = { drops: [], dieT: 0, type: W.boss };
  W.respawn = { ...W.start };
  spawnBoss();
}
function enterBossRoom() {
  startBossRoom();
  placeHero(W.respawn); hero.inv = 0.5;
  W.cam.y = GY - view.h * 0.62;
  Audio2.music('boss');
  toast('우두머리 방!');
}
function spawnBoss() {
  const B = BOSS[W.bossRoom.type];
  const e = { boss: W.bossRoom.type, art: B.art, w: B.w, h: B.h, x: RW - B.w - 24, y: GY - B.h, vx: 0, vy: 0, hp: B.hp, maxHp: B.hp,
    face: -1, st: 'rest', t: 0, ai: 0, active: true, flash: 0, xp: 0, hidden: false, glove: 0 };
  if (e.boss === 'worm') { e.side = 1; e.x = RW - 24; e.hidden = true; }
  if (e.boss === 'spider') { e.x = RW - 64 - 96; e.y = TILE; e.hidden = true; }
  W.foes = W.foes.filter(f => !f.boss);
  W.foes.push(e);
  W.bossRoom.boss = e;
}
function resetBoss() {
  W.shots = []; W.bossRoom.drops = []; W.foes = []; W.fx = [];
  spawnBoss();
}

const bossFast = e => e.hp <= e.maxHp / 2;
function bossHurtBox(e) {
  if (e.st === 'open' || e.st === 'die' || e.hidden) return null;
  if (e.boss === 'worm' && e.st === 'warn') return null;   // 책 더미에서 머리를 내미는 예고 동안은 안 아픔
  return e;
}
// 때리는 곳(그때만 베기가 들어감)
function weakBox(e) {
  if (e.st !== 'open') return null;
  switch (e.boss) {
    case 'turtle': return { x: e.face > 0 ? e.x + e.w - 18 : e.x - 2, y: GY - 34, w: 20, h: 34 };
    case 'worm': return { x: e.face > 0 ? e.x + e.w - 26 : e.x - 2, y: GY - 58, w: 28, h: 40 };
    case 'king': return { x: e.x + e.w / 2 - 22, y: GY - 88, w: 44, h: 40 };
    default: return { x: e.x, y: e.y, w: e.w, h: e.h };   // 기차 지붕, 게 배, 거미 등
  }
}
function bossHit(e, dmg, how, box) {
  if (e.st === 'die' || e.hidden) return false;
  const wb = weakBox(e);
  if (wb && overlap(box, wb)) {
    e.hp -= dmg; e.flash = 0.15; Audio2.sfx('hit'); fxBurst(wb.x + wb.w / 2, wb.y + wb.h / 2, '#fff4e0', 6);
    if (e.hp <= 0) bossDie(e);
    return true;
  }
  if (overlap(box, e)) { Audio2.sfx('clink'); fxBurst(e.x + e.w / 2, e.y + 4, '#ffffff', 3); return true; }
  return false;
}
function bossDie(e) {
  e.hp = 0; e.st = 'die'; e.t = 0; e.vx = 0; W.shots = []; W.bossRoom.drops = [];
  for (const f of W.foes) if (!f.boss) f.dead = true;
  Audio2.stop(); Audio2.sfx('break'); W.shake = 0.6;
}

function beginWarn(e) {
  const B = BOSS[e.boss];
  e.atk = B.atk[e.ai++ % B.atk.length]; e.t = 0;
  if (e.atk === 'shell') { e.st = 'act'; return; }        // 숨기는 공격이 아니라 예고 없음
  e.st = 'warn'; Audio2.sfx(e.atk === 'roll' ? 'roll' : 'warn');
  const hx = hero.x + hero.w / 2;
  if (e.atk === 'smoke' || e.atk === 'paper') {
    for (const d of [0, -56, 56]) dropAt(clamp(hx + d, 16, RW - 16), 24, e.atk);
  }
  if (e.atk === 'drop') {   // 거미: 발판이 없는 곳의 땅, 주인공에 가장 가까운 자리
    const spans = [[96, 240 - 64], [304, 448 - 64]];
    let best = null;
    for (const [a, b] of spans) { const x = clamp(hx - 32, a, b); if (best === null || Math.abs(x + 32 - hx) < Math.abs(best + 32 - hx)) best = x; }
    e.tx = best;
  }
  if (e.atk === 'shoot' || e.atk === 'web' || e.atk === 'jet' || e.atk === 'punch') e.face = Math.sign(hx - (e.x + e.w / 2)) || -1;
  if (e.atk === 'charge' || e.atk === 'roll') e.face = e.x + e.w / 2 < RW / 2 ? 1 : -1;
  if (e.atk === 'crawl') { e.face = -e.side; e.hidden = false; e.x = e.side > 0 ? RW - 32 - 24 : 32 + 24 - e.w; }
}
function dropAt(cx, w, kind) {
  let land = GY;
  for (const [a, b] of PLATS_X) if (cx >= a && cx <= b && hero.y + hero.h <= GY - 47) land = GY - 48;   // 주인공이 발판 위에 있을 때만 발판에 떨어짐
  W.bossRoom.drops.push({ x: cx - w / 2, w, land, t: 0, kind, y: TILE });
}

function updateBoss(e, dt) {
  const sp = bossFast(e) ? 1.25 : 1;   // e.t는 updateFoes가 이미 늘림
  switch (e.st) {
    case 'rest': {
      if (e.boss === 'turtle') { e.face = Math.sign(hero.x - e.x) || -1; }
      if (e.boss === 'spider' && !e.hidden && e.atk === 'web') {   // 거미줄을 쏜 뒤에만 천장으로 올라감(땅에서 예고가 보이게)
        e.y -= 220 * dt; if (e.y <= TILE) { e.y = TILE; e.hidden = true; }
      }
      if (e.t >= (bossFast(e) ? 1.2 : 2)) beginWarn(e);
      break;
    }
    case 'warn': {
      if (e.atk === 'drop') e.x += clamp(e.tx - e.x, -300 * dt, 300 * dt);   // 천장에서 자리로 옮겨 감
      if (e.atk === 'punch') e.glove = 0;
      if (e.t >= WARN) { e.st = 'act'; e.t = 0; startAct(e, sp); }
      break;
    }
    case 'act': actBoss(e, dt, sp); break;
    case 'open': if (e.t >= OPEN) { e.st = 'rest'; e.t = 0; if (e.boss === 'worm') { e.hidden = true; e.side = e.face; e.x = e.side > 0 ? RW - 24 : 24 - e.w; } } break;
    case 'die':
      if (e.t > 0.15 * Math.floor(e.t / 0.15)) { if (Math.random() < 0.3) fxBurst(e.x + Math.random() * e.w, e.y + Math.random() * e.h, '#ffd25a', 6); }
      if (e.t > 1.6 && !W.cleared) { e.dead = true; stageClear(true); }
      break;
  }
}
function startAct(e, sp) {
  const fy = GY;
  switch (e.atk) {
    case 'charge': case 'roll': e.vx = e.face * 200 * sp; break;
    case 'crawl': e.vx = e.face * 120 * sp; break;
    case 'shoot':
      for (const hgt of [6, 16, 26]) W.shots.push({ k: 'shave', x: e.face > 0 ? e.x + e.w : e.x - 6, y: fy - hgt - 3, w: 6, h: 6, vx: e.face * 150 * sp, vy: 0, ghost: true, room: true });
      e.st = 'open'; e.t = 0; break;
    case 'jet':
      W.shots.push({ k: 'water', x: e.face > 0 ? e.x + e.w : e.x - 28, y: fy - 16, w: 28, h: 16, vx: e.face * 240 * sp, vy: 0, ghost: true, room: true });
      break;
    case 'web':
      W.shots.push({ k: 'web', x: e.face > 0 ? e.x + e.w : e.x - 16, y: fy - 32, w: 16, h: 16, vx: e.face * 150 * sp, vy: 0, ghost: true, room: true, slashable: true });
      break;
    case 'drop': e.vy = 0; e.hidden = false; break;
    case 'toys':
      for (let i = 0; i < 3; i++) { const m = spawnFoe('m', e.x + e.w / 2, GY - 1, { hpScale: Math.pow(1.3, 4) }); m.active = true; m.vy = -260; m.face = i === 1 ? e.face : (i ? 1 : -1); }
      break;
  }
}
function actBoss(e, dt, sp) {
  switch (e.atk) {
    case 'charge': case 'roll': case 'crawl': {
      e.x += e.vx * dt;
      const lo = 0, hi = RW - e.w;
      if (e.atk === 'crawl') {   // 앞머리가 건너편 책 더미에 닿으면 멈춤
        if ((e.face > 0 && e.x + e.w >= RW - 32) || (e.face < 0 && e.x <= 32)) { e.vx = 0; e.st = 'open'; e.t = 0; }
        break;
      }
      if (e.x <= lo || e.x >= hi) {
        e.x = clamp(e.x, lo, hi); e.vx = 0; W.shake = 0.3; Audio2.sfx('break');
        if (e.atk === 'roll') { e.st = 'rest'; e.t = 0; } else { e.st = 'open'; e.t = 0; }
      }
      break;
    }
    case 'smoke': case 'paper': case 'jet': case 'web': case 'toys':
      if (e.t > 0.6) { e.st = 'rest'; e.t = 0; }
      break;
    case 'shell': if (e.t > 2) { e.st = 'rest'; e.t = 0; } break;
    case 'drop':
      e.vy = Math.min(600, e.vy + 2000 * dt); e.y += e.vy * dt;
      if (e.y >= GY - e.h) { e.y = GY - e.h; W.shake = 0.3; Audio2.sfx('land'); e.st = 'open'; e.t = 0; fxBurst(e.x + 32, GY, '#c8b89a', 12); }
      break;
    case 'punch': {
      e.glove = Math.min(1, e.t / 0.3);
      if (e.t > 0.5) { e.st = 'open'; e.t = 0; e.glove = 0; }
      break;
    }
  }
}
function gloveBox(e) {
  if (!(e.st === 'act' && e.atk === 'punch')) return null;
  const reach = 96 * e.glove;
  return { x: e.face > 0 ? e.x + e.w : e.x - reach, y: GY - 80, w: reach, h: 20 };
}

// 방에서 매 틱: 떨어지는 것, 탄 정리, 주먹
function updateBossRoom(dt) {
  const R = W.bossRoom, e = R.boss;
  for (const d of R.drops) {
    d.t += dt;
    if (d.t >= WARN) {
      d.y += 520 * dt;
      const box = { x: d.x + d.w / 2 - 8, y: d.y, w: 16, h: 16 };
      if (!hero.dead && overlap(box, heroBox(hero))) { if (shieldBlocks(box.x + 8, true)) { d.done = true; Audio2.sfx('clink'); } else { hurtHero(box.x + 8); d.done = true; } }
      if (d.y + 16 >= d.land) { d.done = true; fxBurst(d.x + d.w / 2, d.land, d.kind === 'paper' ? '#f5f0e0' : '#c8c0b8', 8); }
    }
  }
  R.drops = R.drops.filter(d => !d.done);
  for (const s of W.shots) if (s.room && (s.x + s.w < 0 || s.x > RW)) s.dead = true;
  if (e && !hero.dead) { const g = gloveBox(e); if (g && overlap(g, heroBox(hero))) hurtHero(e.x + e.w / 2); }
}

// ---------- 그리기 ----------
function drawBoss(e, cx, cy) {
  const R = W.bossRoom;
  // 떨어질 자리 그림자(예고)
  for (const d of R.drops) {
    const blink = d.t < WARN && Math.floor(d.t * 8) % 2;
    ctx.fillStyle = blink ? 'rgba(255,90,70,0.65)' : 'rgba(10,8,20,0.6)';
    ctx.fillRect(Math.round(d.x - cx), Math.round(d.land - 3 - cy), d.w, 3);
    if (d.t >= WARN) {
      const x = Math.round(d.x + d.w / 2 - cx), y = Math.round(d.y - cy);
      if (d.kind === 'paper') drawFrame('paper', 'paper', x, y + 14);
      else { ctx.fillStyle = '#14121f'; ctx.beginPath(); ctx.arc(x, y + 8, 9, 0, 7); ctx.fill(); ctx.fillStyle = '#c8c0b8'; ctx.beginPath(); ctx.arc(x, y + 8, 8, 0, 7); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 4, y + 3, 3, 2); }
    }
  }
  if (e.atk === 'drop' && e.st === 'warn') {
    const blink = Math.floor(e.t * 8) % 2;
    ctx.fillStyle = blink ? 'rgba(255,90,70,0.65)' : 'rgba(10,8,20,0.6)';
    ctx.fillRect(Math.round(e.tx - cx), GY - 3 - cy, 64, 3);
  }
  // 책벌레의 책 더미(양 끝)
  if (e.boss === 'worm') for (const x0 of [0, RW - 32]) drawPile(x0 - cx, GY - cy);
  if (e.dead) return;
  const warnFlash = e.st === 'warn' && Math.floor(e.t * 7) % 2 === 0;
  const flip = ['train', 'crab', 'spider'].includes(e.boss) ? e.face < 0 : e.face > 0;   // 기차·게·거미 그림은 오른쪽, 나머지는 왼쪽을 봄
  const fx = Math.round(e.x + e.w / 2 - cx), fy = Math.round(e.y + e.h - cy);
  let fr = null;
  switch (e.boss) {
    case 'train': fr = e.st === 'warn' ? 'rev' : e.st === 'act' && e.atk === 'charge' ? 'charge' : e.st === 'open' ? 'hurt' : 'idle'; break;
    case 'turtle': fr = e.st === 'open' ? 'headout' : (e.atk === 'shell' && e.st === 'act') ? 'shell' : e.st === 'warn' ? 'shoot' : 'walk'; break;
    case 'worm': fr = e.st === 'act' ? 'crawl' : e.st === 'open' ? 'rear' : e.st === 'warn' && e.atk === 'crawl' ? 'rear' : e.st === 'warn' ? 'throw' : null; break;
    case 'crab': fr = e.st === 'warn' ? (e.atk === 'jet' ? 'squirt' : 'charge') : e.st === 'act' && e.atk === 'charge' ? 'charge' : 'idle'; break;
    case 'spider': fr = e.st === 'open' ? 'stand' : e.st === 'warn' && e.atk === 'web' ? 'rear' : e.st === 'act' && e.atk === 'web' ? 'shoot' : 'stand'; break;
    case 'king': fr = e.st === 'act' && e.atk === 'roll' ? 'roll' : e.st === 'warn' && e.atk === 'roll' ? 'roll' : 'closed'; break;
  }
  if (e.boss === 'worm' && e.hidden && e.st !== 'warn') fr = null;
  if (e.boss === 'worm' && e.st === 'warn' && e.atk === 'paper') fr = null;   // 종이 던질 때는 더미 속
  if (e.boss === 'spider' && (e.hidden || (e.st === 'warn' && e.atk === 'drop') || (e.st === 'act' && e.atk === 'drop') || e.y < GY - e.h - 1)) {
    // 실에 매달림
    ctx.fillStyle = '#e8e8f0'; ctx.fillRect(fx, TILE - cy, 1, Math.max(0, Math.round(e.y - TILE + 10)));
  }
  if (e.boss === 'king' && (e.st === 'open' || (e.st === 'warn' && e.atk === 'punch') || (e.st === 'act' && e.atk === 'punch'))) drawKingHead(e, cx, cy, warnFlash);
  if (fr) {
    const art = e.art, y = fy + (e.boss === 'worm' && fr === 'crawl' ? 0 : 0);
    if (e.flash > 0 || warnFlash) drawFlash(art, fr, fx, y, flip); else drawFrame(art, fr, fx, y, flip);
  }
  if (e.st === 'open') { // 어지러운 별 = 지금 때릴 때
    const wb = weakBox(e);
    if (wb) for (let i = 0; i < 3; i++) { const a = W.t * 5 + i * 2.1; ctx.fillStyle = '#ffd25a'; ctx.fillRect(Math.round(wb.x + wb.w / 2 + Math.cos(a) * 12 - cx), Math.round(wb.y - 6 + Math.sin(a) * 3 - cy), 2, 2); }
  }
  if (e.st === 'warn' && !e.hidden) textShadow('!', fx - 1, Math.round(e.y - cy) - 12 - (e.boss === 'king' && e.atk === 'punch' ? 60 : 0), Math.floor(e.t * 7) % 2 ? '#ff6b5a' : '#ffd25a');
  if (e.st === 'die') { const f = BOSS[e.boss].friend; if (f && ART.friends) drawFrame('friends', f, fx, fy - Math.min(40, e.t * 40)); }
}
function drawPile(x, gy) {
  const cols = PAL[3].deco;
  for (let i = 0; i < 6; i++) { ctx.fillStyle = '#14121f'; ctx.fillRect(Math.round(x), gy - (i + 1) * 9, 32, 9); ctx.fillStyle = cols[i % 4]; ctx.fillRect(Math.round(x) + 1 + (i % 2) * 2, gy - (i + 1) * 9 + 1, 29, 7); }
}
function drawKingHead(e, cx, cy, flash) {
  const mx = Math.round(e.x + e.w / 2 - cx), top = GY - 88 - cy, boxTop = GY - 32 - cy;
  // 용수철(코드로 그림)
  ctx.fillStyle = '#c8ced8';
  for (let y = boxTop - 2; y > top + 36; y -= 4) { ctx.fillRect(mx - 6, y, 12, 2); ctx.fillStyle = (ctx.fillStyle === '#c8ced8') ? '#8a92a0' : '#c8ced8'; }
  if (flash || e.flash > 0) drawFlash('king', 'punchhead', mx, top + 40 + 1, e.face < 0); else drawFrame('king', 'punchhead', mx, top + 40 + 1, e.face < 0);   // 대왕 머리 그림은 오른쪽을 봄
  // 주먹(장갑): 높이 60~80
  const g = gloveBox(e);
  if (g || (e.st === 'warn' && e.atk === 'punch')) {
    const reach = g ? g.w : 6, gx = e.face > 0 ? Math.round(e.x + e.w - cx) : Math.round(e.x - reach - cx), gy = GY - 80 - cy;
    ctx.fillStyle = '#8a92a0'; for (let x = 0; x < reach - 14; x += 4) ctx.fillRect(e.face > 0 ? gx + x : gx + reach - x - 2, gy + 8, 2, 4);
    const fx2 = e.face > 0 ? gx + Math.max(0, reach - 16) : gx;
    ctx.fillStyle = '#14121f'; ctx.fillRect(fx2 - 1, gy - 1, 18, 22); ctx.fillStyle = '#e0483a'; ctx.fillRect(fx2, gy, 16, 20); ctx.fillStyle = '#ff8a7a'; ctx.fillRect(fx2 + 2, gy + 2, 6, 4);
  }
}
// 체력 막대(위 가운데). 배경·발판 다음, 적·우두머리·주인공보다 먼저 그려서 막대가 아무것도 가리지 않게 함
function drawBossBar() {
  const e = W.bossRoom.boss; if (!e) return;
  const bw = Math.min(140, view.w - 40), x = Math.round((view.w - bw) / 2), y = 36;   // 하트·나사 줄 아래(하트가 많아도 안 겹침)
  ctx.fillStyle = '#14121f'; ctx.fillRect(x - 1, y - 1, bw + 2, 7);
  ctx.fillStyle = '#5a1f2a'; ctx.fillRect(x, y, bw, 5);
  ctx.fillStyle = bossFast(e) ? '#ff6b5a' : '#ffd25a'; ctx.fillRect(x, y, Math.round(bw * Math.max(0, e.hp) / e.maxHp), 5);
}
function drawBossHud(cx, cy) {
  const e = W.bossRoom.boss; if (!e) return;
  // 화면 밖 예고 화살표(16x16, 그쪽 가장자리 세로 가운데)
  if (e.st === 'warn') {
    const bx = (e.atk === 'drop' && e.st === 'warn' ? e.tx + 32 : e.x + e.w / 2) - cx;
    if ((bx < 0 || bx > view.w) && Math.floor(W.t * 6) % 2 === 0) {
      const left = bx < 0, ax = left ? view.sl + 2 : view.w - view.sr - 18, ay = Math.round(view.h / 2 - 8);
      ctx.fillStyle = '#14121f'; ctx.fillRect(ax, ay, 16, 16); ctx.fillStyle = '#ff6b5a'; ctx.fillRect(ax + 1, ay + 1, 14, 14);
      ctx.fillStyle = '#fff4e0'; for (let i = 0; i < 5; i++) ctx.fillRect(left ? ax + 3 + i : ax + 12 - i, ay + 8 - i, 1, i * 2 + 1);
      text('!', left ? ax + 9 : ax + 4, ay + 5, '#fff4e0');
    }
  }
}
