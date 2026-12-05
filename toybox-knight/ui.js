'use strict';
// 화면(제목·판 고르기·가게·멈춤·결과), 시작, 시험용 주소 꼬리
const $ = id => document.getElementById(id);
const PANELS = ['title', 'select', 'shop', 'pause', 'result', 'dead'];
function hidePanels() { for (const p of PANELS) $(p).hidden = true; }
function showPanel(name) {
  hidePanels(); $(name).hidden = false;
  if (name === 'dead') state = 'dead';
  if (['title', 'select', 'shop'].includes(name)) { state = name; showHud(false); }
}
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
function showHud(on) { $('touch').hidden = !(on && isTouch); $('bPause').hidden = !on; }
function tap(id, fn) { $(id).addEventListener('click', e => { Audio2.wake(); Audio2.sfx('button'); fn(e); }); }

// ---------- 제목 ----------
function refreshTitle() {
  $('tEasy').textContent = '쉬움: ' + (SV.easy ? '켬' : '끔');
  for (const id of ['tMusic', 'pMusic']) $(id).textContent = '음악: ' + (Audio2.musicOn ? '켬' : '끔');
  for (const id of ['tSfx', 'pSfx']) $(id).textContent = '효과음: ' + (Audio2.sfxOn ? '켬' : '끔');
}
tap('tStart', () => { if (isTouch) goFull(); openSelect(); });
tap('tEasy', () => { SV.easy = !SV.easy; writeSave(); refreshTitle(); toast(SV.easy ? '쉬움: 하트가 두 배예요' : '보통 하트로 돌아왔어요'); });
for (const id of ['tMusic', 'pMusic']) tap(id, () => { Audio2.setMusic(!Audio2.musicOn); refreshTitle(); });
for (const id of ['tSfx', 'pSfx']) tap(id, () => { Audio2.setSfx(!Audio2.sfxOn); refreshTitle(); });
function goFull() {   // 휴대폰·태블릿에서만(컴퓨터는 버튼으로). 아이폰은 막혀 있어 아무 일 없음
  const el = document.documentElement;
  const req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (req && !(document.fullscreenElement || document.webkitFullscreenElement)) Promise.resolve(req.call(el)).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {});
}
tap('tFull', goFull);
tap('pFull', goFull);
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (isIOS && !navigator.standalone) { $('tIos').hidden = false; $('tFull').hidden = true; $('pFull').hidden = true; }

// ---------- 판 고르기 ----------
const isOpen = i => i === 0 || SV.cleared[ORDER[i]] || SV.cleared[ORDER[i - 1]] || Q.get('all') === '1';
function openSelect() {
  showPanel('select'); Audio2.music('title');
  $('sInfo').textContent = `레벨 ${SV.lv} · 하트 ${maxHearts()} · 나사 ${SV.screws}개`;
  const g = $('sGrid'); g.innerHTML = '';
  ORDER.forEach((id, i) => {
    const b = document.createElement('button');
    const st = (SV.stickers[id] || []).filter(Boolean).length;
    const boss = LEVELS[id].boss;
    b.innerHTML = `${id === '6' ? '대왕' : id}<span class="st">${SV.cleared[id] ? (boss && id !== '6' ? '✔' : '') + (id === '6' ? '✔' : '★'.repeat(st) + '☆'.repeat(3 - st)) : ''}</span>`;
    if (boss) b.classList.add('boss');
    b.disabled = !isOpen(i);
    b.setAttribute('aria-label', `판 ${id}`);
    b.addEventListener('click', () => { Audio2.wake(); Audio2.sfx('button'); hidePanels(); startStage(id); });
    g.appendChild(b);
  });
}
tap('sBack', () => { showPanel('title'); Audio2.music('title'); });
tap('sShop', () => openShop());

// ---------- 장난감 가게 ----------
const SHOP = [
  { id: 'sword0', slot: 'sword', name: '나무 칼', price: 0, fx: '공격력 1' },
  { id: 'sword1', slot: 'sword', name: '자 칼', price: 90, fx: '공격력 1, 베는 거리 1.5배', need: 0 },
  { id: 'sword2', slot: 'sword', name: '연필 칼', price: 220, fx: '공격력 2', need: 2 },
  { id: 'sword3', slot: 'sword', name: '태엽 회전 칼', price: 450, fx: '공격력 2, 공중 베기가 몸 둘레 한 바퀴', need: 3 },
  { id: 'shield0', slot: 'shield', name: '병뚜껑 방패', price: 0, fx: '효과 없음' },
  { id: 'shield1', slot: 'shield', name: '단추 방패', price: 120, fx: '서 있을 때 앞·위에서 오는 탄과 창을 막음', need: 1 },
  { id: 'shield2', slot: 'shield', name: '동전 방패', price: 300, fx: '단추 방패 효과 + 맞은 뒤 무적 1.5초', need: 3 },
  { id: 'helm0', slot: 'helm', name: '깃털 투구', price: 0, fx: '효과 없음' },
  { id: 'helm1', slot: 'helm', name: '자석 투구', price: 180, fx: '나사 끌어오는 거리 3배', need: 1 },
  { id: 'helm2', slot: 'helm', name: '왕관 투구', price: 380, fx: '경험치 +25%', need: 4 },
];
const eul = w => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return w + (c >= 0 && c % 28 ? '을' : '를'); };   // 받침 따라 을/를
const placeCleared = n => n === 0 || !!SV.cleared[n + '-3'];
function openShop(msg) {
  showPanel('shop'); Audio2.music('shop');
  $('shInfo').textContent = `나사 ${SV.screws}개`;
  $('shTalk').textContent = msg || '꿀꿀! 반짝 나사로 장난감 장비를 바꿔 가요.';
  const L = $('shList'); L.innerHTML = '';
  const cols = {}; for (const slot of ['sword', 'shield', 'helm']) { cols[slot] = document.createElement('div'); cols[slot].className = 'col'; L.appendChild(cols[slot]); }
  for (const it of SHOP) {
    const own = !!SV.owned[it.id], worn = SV.eq[it.slot] === it.id, open = placeCleared(it.need || 0) || Q.get('all') === '1';
    const d = document.createElement('div'); d.className = 'item';
    const c = document.createElement('canvas'); c.width = 19; c.height = 21;
    const s = ART.icons; if (s) { const f = s.frames[it.id]; c.getContext('2d').drawImage(s.img, f.i * 19, 0, 19, 21, 0, 0, 19, 21); }
    const tx = document.createElement('div'); tx.className = 'tx';
    tx.innerHTML = `<b>${it.name}</b><br>${it.fx}`;
    const b = document.createElement('button');
    if (worn) { b.textContent = '끼는 중'; b.disabled = true; }
    else if (own) { b.textContent = '끼기'; b.onclick = () => { SV.eq[it.slot] = it.id; writeSave(); Audio2.sfx('button'); openShop(`${eul(it.name)} 꼈어요.`); }; }
    else if (!open) { b.textContent = `장소 ${it.need} 뒤`; b.disabled = true; }
    else {
      b.textContent = `${it.price} 나사`;
      b.onclick = () => {
        if (SV.screws < it.price) { Audio2.sfx('clink'); openShop(`나사가 ${it.price - SV.screws}개 모자라요. 판을 다시 하면 또 모을 수 있어요.`); return; }
        SV.screws -= it.price; SV.owned[it.id] = true; SV.eq[it.slot] = it.id; writeSave(); Audio2.sfx('buy');
        openShop(`고마워요! ${eul(it.name)} 바로 꼈어요.`);
      };
    }
    d.append(c, tx, b); cols[it.slot].appendChild(d);
  }
}
tap('shBack', () => openSelect());

// ---------- 멈춤·결과·쓰러짐 ----------
function pause() { if (state !== 'play') return; state = 'pause'; showPanel('pause'); state = 'pause'; refreshTitle(); for (const k in keys) setKey(k, false); }
function resume() { hidePanels(); state = 'play'; showHud(true); }
$('bPause').addEventListener('click', () => { Audio2.wake(); pause(); });
tap('pGo', resume);
tap('pQuit', () => openSelect());
tap('dGo', () => retry());
tap('dQuit', () => openSelect());
let resultInfo = null;
function showResult(r) {
  resultInfo = r; state = 'result'; showHud(false);
  $('rTitle').textContent = r.title;
  $('rBody').innerHTML = r.lines.map(l => l.replace(/[<>&]/g, '')).join('<br>');
  $('rGo').textContent = r.ending ? '처음으로' : '판 고르기로';
  hidePanels(); $('result').hidden = false;
}
tap('rGo', () => { if (resultInfo && resultInfo.ending) { showPanel('title'); Audio2.music('title'); } else openSelect(); });

// ---------- 시작 ----------
loadSave();
if (Q.get('lv')) { SV.lv = clamp(+Q.get('lv') || 1, 1, 15); SV.xp = 0; }
if (Q.get('screws')) SV.screws = +Q.get('screws') || 0;
if (Q.get('all') === '1') { for (const f of ['duck', 'top', 'plane']) SV.friends[f] = true; for (const it of SHOP) SV.owned[it.id] = true; }
addEventListener('resize', resize);
resize();
refreshTitle();
loadAll(['hero', 'mouse', 'ball', 'soldier', 'heli', 'frog', 'dust', 'dustS', 'train', 'turtle', 'worm', 'crab', 'spider', 'king', 'friends', 'pig', 'icons',
  'screw', 'star', 'heart', 'flag', 'balloon', 'bolt', 'paper', 'web'], ['bg1', 'bg2', 'bg3', 'bg4', 'bg5', 'bg6', 'bg_shop', 'bg_title'])
  .then(() => {
    requestAnimationFrame(frame);
    const st = Q.get('stage');
    if (st && LEVELS[st]) { hidePanels(); startStage(st); } else { showPanel('title'); Audio2.music('title'); }
  })
  .catch(src => { document.body.insertAdjacentHTML('beforeend', `<p style="position:fixed;top:40%;width:100%;text-align:center">그림을 못 불러왔어요: ${String(src).replace(/[<>&]/g, '')}</p>`); });
