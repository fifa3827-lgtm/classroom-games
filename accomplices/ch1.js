'use strict';
/* 1장 「지워진 두 번째 단추」 — 최미란, 무인 빨래방 하얀밤, 20:10 장대비 */
(function(){
const MOTIF = [293.66, 349.23, 440.00, 392.00, 349.23, 329.63, 293.66]; // 주제 선율 일곱 음 (1장은 첫 음만)
const NAVY = '#22397e', BLACK = '#121214';

const CLUES = {
  airport: { t:'공항 메모', d:'코트 주머니의 쪽지. 「오늘 밤 11시. 공항에서.」 대포폰처럼 보이는 낡은 폴더폰도 함께.' },
  steps:   { t:'두 줄의 발자국', d:'입구→의자→화장실 한 줄, 입구→의자→입구 한 줄. 두 사람이 다녀갔다.' },
  swap:    { t:'바꿔치기', d:'20:08, 똑같은 회색 코트를 입은 남자가 의자의 코트와 자기 코트를 바꿔 입고 나갔다.' },
  watch:   { t:'4시 방향 실금 시계', d:'원래 손님은 오른손목에 시계. 유리 4시 방향에 실금. 바꿔 간 남자는 왼손목, 실금 없음.' },
  thread:  { t:'두 번째 단추의 남색 실', d:'원래 손님 코트의 두 번째 단추만 남색 실로 꿰매져 있다. 바꿔 간 코트는 검은 실.' },
  lefty:   { t:'왼손잡이 손님', d:'원래 손님은 화장실 문을 왼손으로 열었다.' },
  clack:   { t:'딸깍', d:'은색 차 쪽에서 들린 작은 금속 소리. 무언가를 여닫는 소리.' },
  rain:    { t:'20:12, 장대비', d:'하얀밤 빨래방의 벽시계 8시 12분. 그 밤 비가 가장 세차게 내리던 때.' },
};

/* ───────── 빨래방 그림 (1600×900) ───────── */
function machine(x, y, kind, n, opts={}){
  const w = 160, h = kind === 'dryer' ? 170 : 160, cx = x + w/2, cy = y + h/2 + 8;
  const led = opts.err ? '<text x="'+(x+18)+'" y="'+(y+26)+'" fill="#ff5050" font-size="15" font-family="monospace" class="blinkled">E-03</text>'
                       : '<text x="'+(x+18)+'" y="'+(y+26)+'" fill="#6dffb0" font-size="15" font-family="monospace" opacity=".8">'+(opts.led||'--:--')+'</text>';
  let door;
  if (opts.open){
    door = '<circle cx="'+cx+'" cy="'+cy+'" r="52" fill="#07090b"/>'
      + '<ellipse cx="'+cx+'" cy="'+(cy+30)+'" rx="40" ry="10" fill="#2b3540"/>'
      + '<path d="M'+(cx-20)+' '+(cy+22)+' q14 -10 26 2 q-6 8 -22 6z" fill="#b14d5a" opacity=".85"/>' // 양말 한 짝
      + '<g transform="translate('+(cx-52)+' '+cy+') scale(.42 1)"><circle r="56" fill="url(#glass)" stroke="#c9d3da" stroke-width="10"/></g>';
  } else {
    door = '<circle cx="'+cx+'" cy="'+cy+'" r="56" fill="#c9d3da"/><circle cx="'+cx+'" cy="'+cy+'" r="47" fill="url(#glass)"/>'
      + (opts.spin ? '<g clip-path="url(#cp'+n+')"><g class="spin" style="transform-origin:'+cx+'px '+cy+'px"><circle cx="'+(cx-14)+'" cy="'+(cy+16)+'" r="20" fill="'+opts.spin[0]+'"/><circle cx="'+(cx+18)+'" cy="'+(cy+8)+'" r="16" fill="'+opts.spin[1]+'"/><circle cx="'+(cx+2)+'" cy="'+(cy+28)+'" r="15" fill="'+opts.spin[2]+'"/></g></g><clipPath id="cp'+n+'"><circle cx="'+cx+'" cy="'+cy+'" r="44"/></clipPath>' : '')
      + '<ellipse cx="'+(cx-16)+'" cy="'+(cy-20)+'" rx="22" ry="12" fill="#fff" opacity=".12" transform="rotate(-30 '+(cx-16)+' '+(cy-20)+')"/>';
  }
  return '<g><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="10" fill="url(#metal)" stroke="#0c1014" stroke-width="3"/>'
    + '<rect x="'+(x+10)+'" y="'+(y+10)+'" width="'+(w-20)+'" height="24" rx="4" fill="#0b0f12"/>' + led
    + '<text x="'+(x+w-22)+'" y="'+(y+28)+'" fill="#8b98a3" font-size="16" font-family="sans-serif" text-anchor="middle">'+n+'</text>' + door + '</g>';
}
function steps(path, size, op){
  // 젖은 발자국: 점 사이를 일정 간격으로
  let s = '', k = 0;
  for (let i = 0; i < path.length - 1; i++){
    const [x1,y1] = path[i], [x2,y2] = path[i+1], len = Math.hypot(x2-x1, y2-y1), n = Math.floor(len / 46), ang = Math.atan2(y2-y1, x2-x1)*180/Math.PI;
    for (let j = 0; j < n; j++, k++){ const t = j/n, side = (k%2 ? 1 : -1)*9;
      const px = x1 + (x2-x1)*t - Math.sin(ang*Math.PI/180)*side, py = y1 + (y2-y1)*t + Math.cos(ang*Math.PI/180)*side;
      s += '<ellipse cx="'+px.toFixed(1)+'" cy="'+py.toFixed(1)+'" rx="'+(size*1.5)+'" ry="'+size+'" transform="rotate('+ang.toFixed(0)+' '+px.toFixed(1)+' '+py.toFixed(1)+')" fill="rgba(170,200,225,'+op+')"/>'; }
  }
  return s;
}
function person(id, coat){
  // 뒷모습 실루엣 (발 위치가 원점)
  return '<g id="'+id+'" style="display:none">'
    + '<ellipse cx="0" cy="0" rx="46" ry="9" fill="#000" opacity=".45"/>'
    + '<path d="M-24 0 L-20 -92 L20 -92 L24 0 L10 0 L4 -70 L-4 -70 L-10 0z" fill="#14181d"/>'
    + (coat
      ? '<path d="M-46 -60 Q-50 -150 -38 -186 Q0 -204 38 -186 Q50 -150 46 -60 L30 -52 L-30 -52z" fill="#5b6168" stroke="#2c3036" stroke-width="2"/><path d="M-40 -120 L40 -120" stroke="#3a3f45" stroke-width="6"/>'
      : '<path d="M-40 -100 Q-44 -160 -34 -186 Q0 -202 34 -186 Q44 -160 40 -100z" fill="#a9b1ba"/><path d="M-40 -110 L40 -110 L36 -96 L-36 -96z" fill="#23282e"/>')
    + '<circle cx="0" cy="-212" r="24" fill="#0f1215"/><path d="M-22 -222 Q0 -244 22 -222 Q14 -232 0 -234 Q-14 -232 -22 -222z" fill="#050608"/>'
    + '<path d="M-38 -180 Q-50 -130 -44 -96" stroke="'+(coat?'#5b6168':'#99a1aa')+'" stroke-width="16" fill="none" stroke-linecap="round"/>'
    + '<path d="M38 -180 Q50 -130 44 -96" stroke="'+(coat?'#5b6168':'#99a1aa')+'" stroke-width="16" fill="none" stroke-linecap="round"/>'
    + '</g>';
}
function laundry(){
  const bokeh = [[90,330,18,'#ffb46a'],[150,300,10,'#ff7a6a'],[210,350,24,'#ffd38a'],[330,310,14,'#7ab8ff'],[420,340,20,'#ffcf7a'],[480,290,9,'#ff9a6a'],[120,400,12,'#9ad0ff'],[380,395,16,'#ffd9a0']]
    .map(([x,y,r,c]) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" opacity=".55" filter="url(#blur6)"/>').join('');
  const tiles = (() => { let s = ''; for (let i = 0; i <= 16; i++){ const x = i*100; s += '<line x1="'+(800+(x-800)*.55)+'" y1="600" x2="'+(800+(x-800)*1.9)+'" y2="900" stroke="#0c1418" stroke-width="2"/>'; }
    [640,700,780,880].forEach(y => s += '<line x1="0" y1="'+y+'" x2="1600" y2="'+y+'" stroke="#0c1418" stroke-width="2"/>'); return s; })();
  return '<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">'
  + '<defs>'
  + '<linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#18252c"/><stop offset="1" stop-color="#22343c"/></linearGradient>'
  + '<linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3d44"/><stop offset="1" stop-color="#121b20"/></linearGradient>'
  + '<linearGradient id="metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e5ebef"/><stop offset=".5" stop-color="#b9c4cc"/><stop offset="1" stop-color="#8f9ba4"/></linearGradient>'
  + '<radialGradient id="glass" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#3b4b58"/><stop offset=".7" stop-color="#10171d"/><stop offset="1" stop-color="#05080a"/></radialGradient>'
  + '<linearGradient id="street" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05080d"/><stop offset=".6" stop-color="#101a26"/><stop offset="1" stop-color="#1a2532"/></linearGradient>'
  + '<linearGradient id="ceil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe9ff" stop-opacity=".22"/><stop offset="1" stop-color="#cfe9ff" stop-opacity="0"/></linearGradient>'
  + '<linearGradient id="spill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd890" stop-opacity=".55"/><stop offset="1" stop-color="#ffd890" stop-opacity="0"/></linearGradient>'
  + '<filter id="blur6"><feGaussianBlur stdDeviation="6"/></filter><filter id="blur2"><feGaussianBlur stdDeviation="2"/></filter>'
  + '<filter id="neon" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
  + '<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10"/></filter>'
  + '</defs>'
  + '<style>.spin{animation:spin 2.6s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.blinkled{animation:bl 1s steps(2) infinite}@keyframes bl{50%{opacity:0}}'
  + '.rec{animation:bl 1.6s steps(2) infinite}.tube2{animation:flick 7s infinite}@keyframes flick{0%,91%,100%{opacity:1}92%{opacity:.2}93%{opacity:1}95%{opacity:.4}96%{opacity:1}}'
  + '.neon{animation:nf 9s infinite}@keyframes nf{0%,70%,100%{opacity:1}71%{opacity:.55}72%{opacity:1}}</style>'
  // 벽과 바닥
  + '<rect width="1600" height="600" fill="url(#wall)"/><rect y="600" width="1600" height="300" fill="url(#floor)"/>' + tiles
  + '<rect y="596" width="1600" height="8" fill="#0d1519"/>'
  // 천장 형광등
  + '<rect x="0" y="0" width="1600" height="300" fill="url(#ceil)"/>'
  + '<g><rect x="300" y="26" width="260" height="14" rx="7" fill="#eaf6ff"/><rect x="300" y="26" width="260" height="14" rx="7" fill="#bfe3ff" filter="url(#glow)"/></g>'
  + '<g class="tube2"><rect x="760" y="26" width="260" height="14" rx="7" fill="#eaf6ff"/><rect x="760" y="26" width="260" height="14" rx="7" fill="#bfe3ff" filter="url(#glow)"/></g>'
  + '<g><rect x="1180" y="26" width="260" height="14" rx="7" fill="#eaf6ff"/><rect x="1180" y="26" width="260" height="14" rx="7" fill="#bfe3ff" filter="url(#glow)"/></g>'
  // 창문과 바깥 거리
  + '<rect x="30" y="100" width="500" height="470" fill="#0a0e12"/>'
  + '<rect x="44" y="114" width="472" height="442" fill="url(#street)"/>' + bokeh
  + '<rect x="44" y="470" width="472" height="86" fill="#0b1118"/><rect x="44" y="468" width="472" height="3" fill="#2a3644"/>'
  + '<g id="car"><path d="M250 520 Q262 478 310 470 L360 448 Q400 438 448 446 L496 470 Q514 476 516 500 L516 524 L250 524z" fill="#6f7b86"/>'
  + '<path d="M318 470 L362 452 Q398 444 440 451 L470 470z" fill="#1a232c"/><path d="M252 520 L516 520" stroke="#9aa6b0" stroke-width="3"/>'
  + '<circle cx="300" cy="526" r="18" fill="#090b0d"/><circle cx="470" cy="526" r="18" fill="#090b0d"/>'
  + '<g id="lights"><ellipse cx="258" cy="500" rx="10" ry="7" fill="#fff6dd"/><ellipse cx="200" cy="505" rx="90" ry="22" fill="#fff2c8" opacity=".25" filter="url(#glow)"/></g>'
  + '<path d="M400 452 l8 -2" stroke="#cfd8df" stroke-width="2"/></g>'
  + '<path d="M44 556 L516 556" stroke="#5a6a78" stroke-width="2" opacity=".5"/>'
  + '<rect x="30" y="100" width="500" height="470" fill="none" stroke="#3b4650" stroke-width="10"/><rect x="276" y="100" width="8" height="470" fill="#3b4650"/>'
  // 출입문
  + '<g id="door"><rect x="548" y="150" width="122" height="452" fill="#0b1118" stroke="#46525c" stroke-width="8"/><rect x="556" y="160" width="106" height="434" fill="url(#street)" opacity=".85"/>'
  + '<rect x="560" y="360" width="100" height="8" rx="4" fill="#aab4bb"/><text x="609" y="300" fill="#e6eef2" opacity=".3" font-size="18" text-anchor="middle" font-family="sans-serif">PUSH</text></g>'
  // 간판(네온)
  + '<g class="neon" filter="url(#neon)"><text x="1110" y="140" fill="none" stroke="#9df0ff" stroke-width="3" font-size="86" font-family="Noto Serif KR,serif" font-weight="700" text-anchor="middle">하얀밤</text>'
  + '<text x="1110" y="190" fill="#ffcf8a" font-size="24" letter-spacing="8" text-anchor="middle" font-family="sans-serif">24H 셀프 빨래방</text></g>'
  // 벽시계 20:12
  + '<g><circle cx="740" cy="170" r="44" fill="#e8ecee" stroke="#1d2328" stroke-width="6"/><circle cx="740" cy="170" r="3" fill="#111"/>'
  + '<line x1="740" y1="170" x2="752" y2="182" stroke="#111" stroke-width="5" stroke-linecap="round" transform="rotate(111 740 170)"/>'
  + '<line x1="740" y1="170" x2="740" y2="134" stroke="#111" stroke-width="3" stroke-linecap="round" transform="rotate(72 740 170)"/>'
  + [0,30,60,90,120,150,180,210,240,270,300,330].map(a => '<line x1="740" y1="132" x2="740" y2="138" stroke="#333" stroke-width="3" transform="rotate('+a+' 740 170)"/>').join('') + '</g>'
  // 세탁기·건조기
  + machine(960, 250, 'dryer', 4, { led:'00:00' }) + machine(1130, 250, 'dryer', 5, { led:'00:00' }) + machine(1300, 250, 'dryer', 3, { err:true, open:true })
  + machine(960, 432, 'washer', 1, { led:'12:40', spin:['#7a8fb3','#c9b28a','#e6e1d8'] }) + machine(1130, 432, 'washer', 2, { led:'--:--' }) + machine(1300, 432, 'washer', 6, { led:'31:05', spin:['#5a4a6a','#d9d9d9','#8aa88a'] })
  // 화장실 문
  + '<g id="wc"><rect x="1482" y="330" width="104" height="270" fill="#2c3a40" stroke="#0d1418" stroke-width="5"/><rect x="1500" y="360" width="68" height="34" rx="4" fill="#d5dde2"/>'
  + '<text x="1534" y="384" fill="#223" font-size="17" text-anchor="middle" font-family="sans-serif" font-weight="700">화장실</text><circle cx="1500" cy="470" r="6" fill="#aab4bb"/>'
  + '<g id="wcopen" style="display:none"><rect x="1482" y="330" width="104" height="270" fill="#ffe3a8"/><rect x="1586" y="330" width="14" height="270" fill="#2c3a40"/></g></g>'
  + '<rect x="1482" y="598" width="104" height="5" fill="#ffd890" opacity=".85"/><polygon id="wcspill" points="1482,603 1586,603 1600,680 1460,680" fill="url(#spill)" opacity=".5"/>'
  // 천장 CCTV
  + '<g><rect x="185" y="40" width="30" height="10" fill="#1c2226"/><path d="M175 50 h50 a25 25 0 0 1 -50 0z" fill="#2a3237"/><circle cx="200" cy="62" r="9" fill="#0b0e10"/><circle class="rec" cx="218" cy="56" r="4" fill="#ff3030"/></g>'
  // 발자국 두 줄
  + steps([[610,620],[760,690],[830,700],[1100,690],[1520,625]], 9, .16)
  + steps([[630,640],[790,720],[835,712],[700,676],[640,640]], 11, .13)
  // 의자와 코트, 종이가방
  + '<g><rect x="690" y="560" width="80" height="12" rx="4" fill="#3d6f8a"/><rect x="692" y="480" width="76" height="80" rx="8" fill="#3d6f8a"/><path d="M700 572 L694 650 M762 572 L768 650" stroke="#1d2a30" stroke-width="5"/></g>'
  + '<g><rect x="790" y="560" width="80" height="12" rx="4" fill="#3d6f8a"/><rect x="792" y="480" width="76" height="80" rx="8" fill="#3d6f8a"/><path d="M800 572 L794 650 M862 572 L868 650" stroke="#1d2a30" stroke-width="5"/></g>'
  + '<g id="coat"><path d="M786 488 Q830 468 874 488 L880 566 Q884 610 872 650 L858 652 Q846 600 834 576 Q818 600 806 652 L790 650 Q778 610 782 566z" fill="#686f77" stroke="#3a3f45" stroke-width="3"/>'
  + '<path d="M806 492 L830 540 L854 492" fill="none" stroke="#4a5056" stroke-width="4"/><circle cx="818" cy="552" r="4" fill="#2a2d31"/><circle cx="818" cy="580" r="4" fill="#2a2d31"/><path d="M786 600 L878 600" stroke="#50565c" stroke-width="7"/></g>'
  + '<g><path d="M886 600 L940 600 L946 680 L882 680z" fill="#a0815a"/><path d="M886 600 L940 600 L946 680 L882 680z" fill="#000" opacity=".25"/><path d="M898 600 q14 -26 28 0" fill="none" stroke="#7a6040" stroke-width="4"/><path d="M884 650 L944 646" stroke="#6d5435" stroke-width="2" opacity=".6"/></g>'
  // 사람 (돌아올 때 쓰임)
  + person('manA', false) + person('manA2', true)
  + '</svg>';
}

/* ───────── CCTV 태블릿 (20:00~20:12, 720초) ───────── */
const CC = { W:640, H:360, door:[150,100], chair:[336,214], wc:[64,262], out:[150,88] };
function lerp(a, b, t){ return [a[0] + (b[0]-a[0])*t, a[1] + (b[1]-a[1])*t]; }
function seg(t, t0, t1){ return Math.max(0, Math.min(1, (t - t0)/(t1 - t0))); }
function cctvState(t){
  // 손님 A: 20:05:00 입장 → 의자 → 코트 벗음 → 화장실(왼손으로 문)
  let A = null, B = null;
  if (t >= 300 && t < 352){
    let p, coat = true, arm = 0;
    if (t < 318) p = lerp(CC.door, CC.chair, seg(t, 300, 318));
    else if (t < 330){ p = CC.chair; coat = t < 324; }
    else { p = lerp(CC.chair, [CC.wc[0]+26, CC.wc[1]], seg(t, 330, 344)); coat = false; if (t > 342) arm = 1; }
    A = { p, coat, cap:false, arm };
  }
  if (t >= 480 && t < 550){
    let p, coat = true, look = false;
    if (t < 495) p = lerp(CC.door, CC.chair, seg(t, 480, 495));
    else if (t < 530){ p = CC.chair; look = t < 501; coat = !(t > 510 && t < 518); }
    else p = lerp(CC.chair, CC.out, seg(t, 530, 548));
    B = { p, coat, cap:true, look };
  }
  // 의자 위 코트: A가 벗은 뒤 놓이고, B가 바꿔 입으면서 잠깐 비었다가 다시 놓인다
  const chairCoat = (t >= 324 && t < 512) || t >= 516;
  const car = t >= 470; // 은색 차는 그 뒤로 계속 서 있다
  const wcOpen = t >= 342 && t < 352;
  return { A, B, chairCoat, car, wcOpen };
}
function drawCCTV(x, t){
  const { W, H } = CC, s = cctvState(t);
  x.fillStyle = '#1a1f22'; x.fillRect(0, 0, W, H);
  // 먼 벽과 창(바깥)
  x.fillStyle = '#262d31'; x.fillRect(0, 0, W, 100);
  x.fillStyle = '#0d1216'; x.fillRect(200, 14, 300, 74);
  if (s.car){ const g = x.createRadialGradient(230, 66, 2, 230, 66, 60); g.addColorStop(0, 'rgba(255,250,220,.9)'); g.addColorStop(1, 'rgba(255,250,220,0)');
    x.fillStyle = '#5d666d'; x.fillRect(240, 52, 150, 26); x.fillStyle = g; x.fillRect(170, 20, 130, 80); }
  // 출입문
  x.fillStyle = (s.A && s.A.p[1] < 120) || (s.B && s.B.p[1] < 120) ? '#4b565d' : '#141a1e'; x.fillRect(120, 22, 60, 78);
  x.strokeStyle = '#59646b'; x.lineWidth = 3; x.strokeRect(120, 22, 60, 78);
  // 바닥 원근
  x.fillStyle = '#30393d'; x.beginPath(); x.moveTo(0, H); x.lineTo(W, H); x.lineTo(560, 100); x.lineTo(40, 100); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 1; for (let i = 1; i < 8; i++){ const y = 100 + i*i*4.4; x.beginPath(); x.moveTo(40 - (y-100)*.15, y); x.lineTo(560 + (y-100)*.3, y); x.stroke(); }
  // 오른쪽 기계들
  for (let i = 0; i < 4; i++){ const y = 96 + i*64, w = 60 + i*16; x.fillStyle = '#8d979d'; x.fillRect(W - w - 10 - i*6, y, w, 58); x.fillStyle = '#20272b';
    x.beginPath(); x.arc(W - w/2 - 10 - i*6, y + 30, 16 + i*3, 0, 7); x.fill(); }
  // 화장실 문 (왼쪽 벽)
  x.fillStyle = s.wcOpen ? '#cbbf9a' : '#3c474c'; x.beginPath(); x.moveTo(20, 210); x.lineTo(56, 220); x.lineTo(56, 300); x.lineTo(20, 316); x.closePath(); x.fill();
  // 의자 둘
  [[256,214],[300,214]].forEach(([cx, cy]) => { x.fillStyle = '#4f6b78'; x.fillRect(cx - 18, cy - 34, 36, 30); x.fillRect(cx - 20, cy - 6, 40, 8); });
  if (s.chairCoat){ x.fillStyle = '#62696f'; x.beginPath(); x.moveTo(284, 178); x.quadraticCurveTo(300, 170, 316, 178); x.lineTo(320, 232); x.lineTo(280, 232); x.closePath(); x.fill(); }
  // 사람
  const fig = (P, shirt) => {
    const [px, py] = P.p, k = .6 + (py - 100)/260*.7;
    x.save(); x.translate(px, py); x.scale(k, k);
    x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(0, 0, 22, 6, 0, 0, 7); x.fill();
    x.fillStyle = '#1b1f23'; x.fillRect(-11, -36, 9, 36); x.fillRect(2, -36, 9, 36);
    x.fillStyle = P.coat ? '#62696f' : shirt; x.beginPath(); x.moveTo(-20, P.coat ? -22 : -34); x.lineTo(-16, -84); x.quadraticCurveTo(0, -92, 16, -84); x.lineTo(20, P.coat ? -22 : -34); x.closePath(); x.fill();
    if (P.arm){ x.strokeStyle = shirt; x.lineWidth = 6; x.beginPath(); x.moveTo(-14, -78); x.lineTo(-34, -62); x.stroke(); } // 왼손으로 문을 민다
    x.fillStyle = P.cap ? '#0a0b0c' : '#2b2622'; x.beginPath(); x.arc(0, -100, 12, 0, 7); x.fill();
    if (P.cap){ x.fillRect(-14, -108, 28, 6); if (P.look){ x.fillStyle = '#5b5550'; x.fillRect(-7, -98, 14, 6); } }
    x.restore();
  };
  if (s.A) fig(s.A, '#9aa3ab');
  if (s.B) fig(s.B, '#3a3f45');
  // 감시카메라 질감: 색 빼기, 줄무늬, 잡음, 글자
  const img = x.getImageData(0, 0, W, H), d = img.data;
  for (let i = 0; i < d.length; i += 4){ const l = d[i]*.3 + d[i+1]*.59 + d[i+2]*.11, n = (Math.random() - .5)*26;
    d[i] = l*.75 + d[i]*.25 + n; d[i+1] = l*.8 + d[i+1]*.2 + n; d[i+2] = l*.75 + d[i+2]*.25 + n; }
  x.putImageData(img, 0, 0);
  x.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < H; y += 3) x.fillRect(0, y, W, 1);
  if (Math.random() < .04){ x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(0, Math.random()*H, W, 2 + Math.random()*6); }
  const hh = 20 + Math.floor(t/3600), mm = Math.floor(t/60) % 60, ss = Math.floor(t) % 60, p2 = n => String(n).padStart(2, '0');
  x.font = 'bold 15px monospace'; x.fillStyle = '#f2f2f2'; x.shadowColor = '#000'; x.shadowBlur = 4;
  x.fillText('CAM 02  하얀밤 매장', 14, H - 14); x.fillText(p2(hh) + ':' + p2(mm) + ':' + p2(ss), W - 92, 26);
  x.fillStyle = '#ff3b3b'; x.fillText('● REC', W - 160, 26); x.shadowBlur = 0;
}
function cctvPanel(){
  return new Promise(res => {
    const box = document.createElement('div');
    box.className = 'tab';
    box.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;color:#9aa7b1;font-size:clamp(12px,1.3cqw,16px)"><span>하얀밤 관리 · CCTV 다시 보기</span><span id="cvHint"></span></div>'
      + '<canvas id="cv" width="640" height="360" class="cvv"></canvas>'
      + '<div style="display:flex;gap:10px;align-items:center"><button type="button" id="cvPlay" class="hbtn" style="min-width:64px">▶ 재생</button>'
      + '<div style="position:relative;flex:1;height:44px;display:flex;align-items:center"><div id="cvMarks" style="position:absolute;left:0;right:0;top:4px;height:6px"></div>'
      + '<input id="cvBar" type="range" min="0" max="720" step="1" value="240" aria-label="CCTV 재생 위치" style="width:100%;accent-color:#d9c27a;height:30px"></div>'
      + '<span id="cvTime" style="font-family:monospace;color:#d9c27a;min-width:5.5em;text-align:right">20:04:00</span></div>'
      + '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div id="cvMsg" style="flex:1 1 16em;color:#cfd8de;font-size:clamp(13px,1.4cqw,18px);min-height:1.5em">재생 막대를 끌거나 ▶를 누르세요. 막대 위 노란 표시는 움직임이 잡힌 구간입니다.</div>'
      + '<button type="button" id="cvDone" class="choice act" style="flex:0 0 auto" hidden>두 사람을 캡처해서 비교한다</button></div>';
    const close = panel(box);
    const cv = box.querySelector('#cv'), x = cv.getContext('2d', { willReadFrequently:true }), bar = box.querySelector('#cvBar'), play = box.querySelector('#cvPlay');
    const marks = box.querySelector('#cvMarks');
    [[300,352],[470,565]].forEach(([a,b]) => { const m = document.createElement('div'); m.style.cssText = 'position:absolute;top:0;height:6px;border-radius:3px;background:#d9c27a;opacity:.7;left:'+(a/720*100)+'%;width:'+((b-a)/720*100)+'%'; marks.appendChild(m); });
    let t = 240, playing = false, lastNow = 0, sawA = false, sawB = false, raf;
    const fmt = v => { const p = n => String(n).padStart(2, '0'); return '20:' + p(Math.floor(v/60)) + ':' + p(Math.floor(v%60)); };
    const msg = box.querySelector('#cvMsg');
    function loop(now){
      raf = requestAnimationFrame(loop);
      if (playing){ t += Math.min(.1, (now - lastNow)/1000) * 12; if (t >= 720){ t = 720; playing = false; play.textContent = '▶ 재생'; } bar.value = t; }
      lastNow = now;
      drawCCTV(x, t); box.querySelector('#cvTime').textContent = fmt(t); check();
    }
    let prevT = t;
    function check(){
      const lo = Math.min(prevT, t), hi = Math.max(prevT, t); prevT = t;
      if (lo <= 346 && hi >= 336) sawA = true;
      if (lo <= 548 && hi >= 532) sawB = true;
      if (sawA && sawB && box.querySelector('#cvDone').hidden){ box.querySelector('#cvDone').hidden = false; msg.textContent = '한 사람은 화장실로, 한 사람은 밖으로. 의자 위 코트는…?'; }
    }
    raf = requestAnimationFrame(loop);
    bar.oninput = () => { t = +bar.value; playing = false; play.textContent = '▶ 재생'; check(); };
    play.onclick = () => { playing = !playing; if (t >= 720) t = 240; play.textContent = playing ? 'Ⅱ 멈춤' : '▶ 재생'; };
    // 오래 못 찾으면 도움말
    setTimeout(() => { if (!sawA || !sawB) msg.textContent = '도움말: 20:05쯤과 20:08쯤을 천천히 보세요. ▶를 누르면 빠르게 재생됩니다.'; }, 25000);
    box.querySelector('#cvDone').onclick = () => { cancelAnimationFrame(raf); close(); res(); };
    play.focus({preventScroll:true});
  });
}

/* ───────── 캡처 비교: 다른 곳 2곳 찾기 ───────── */
function torso(watchSide, crack, thread, mins){
  // 정면 상반신. watchSide: 'L'=화면 왼쪽 팔(그 사람의 오른손목)
  const wx = watchSide === 'L' ? 150 : 450;
  const stitch = (cx, cy, c) => '<path d="M'+(cx-6)+' '+(cy-6)+' L'+(cx+6)+' '+(cy+6)+' M'+(cx+6)+' '+(cy-6)+' L'+(cx-6)+' '+(cy+6)+'" stroke="'+c+'" stroke-width="3.2" stroke-linecap="round"/>';
  const btn = (cx, cy, c) => '<circle cx="'+cx+'" cy="'+cy+'" r="15" fill="#2c2f33" stroke="#16181b" stroke-width="2"/><circle cx="'+cx+'" cy="'+cy+'" r="11" fill="#3a3e43"/>' + stitch(cx, cy, c);
  return '<svg viewBox="0 0 600 420" xmlns="http://www.w3.org/2000/svg" style="width:100%;display:block;border-radius:8px">'
    + '<defs><linearGradient id="cbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3236"/><stop offset="1" stop-color="#14191c"/></linearGradient>'
    + '<linearGradient id="ctc" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7b8289"/><stop offset=".5" stop-color="#8e959c"/><stop offset="1" stop-color="#6d747b"/></linearGradient></defs>'
    + '<rect width="600" height="420" fill="url(#cbg)"/>'
    + '<path d="M120 420 L150 150 Q200 92 300 86 Q400 92 450 150 L480 420z" fill="url(#ctc)" stroke="#3b4045" stroke-width="3"/>'
    + '<path d="M250 90 L300 230 L350 90" fill="#2a3442"/><path d="M228 96 L300 250 L270 120z M372 96 L300 250 L330 120z" fill="#6d747b" stroke="#454b51" stroke-width="2"/>'
    + '<path d="M135 330 L465 330" stroke="#5c6268" stroke-width="16"/><rect x="284" y="318" width="32" height="24" rx="3" fill="none" stroke="#2c2f33" stroke-width="5"/>'
    + btn(250, 268, BLACK) + btn(350, 268, BLACK) + btn(250, 306, thread) + btn(350, 306, BLACK) // 왼쪽 줄 두 번째 단추
    + btn(250, 380, BLACK) + btn(350, 380, BLACK)
    // 팔과 손
    + '<path d="M150 150 Q100 250 140 350" stroke="#7b8289" stroke-width="54" fill="none" stroke-linecap="round"/><path d="M450 150 Q500 250 460 350" stroke="#7b8289" stroke-width="54" fill="none" stroke-linecap="round"/>'
    + '<ellipse cx="140" cy="384" rx="24" ry="20" fill="#c9a58a"/><ellipse cx="460" cy="384" rx="24" ry="20" fill="#c9a58a"/>'
    + '<g transform="translate('+(wx === 150 ? 140 : 460)+' 362) scale(1.35)"><rect x="-30" y="-8" width="60" height="16" rx="5" fill="#3a2a20"/><circle r="17" fill="#d8dde0" stroke="#888" stroke-width="3"/><circle r="13" fill="#f4f4f0"/>'
    + '<line x1="0" y1="0" x2="0" y2="-10" stroke="#222" stroke-width="1.6" transform="rotate('+(mins*6)+')"/><line x1="0" y1="0" x2="0" y2="-6.5" stroke="#222" stroke-width="2.4" transform="rotate('+(240+mins/2)+')"/>'
    + (crack ? '<path d="M5 6 L10 9 L8 11 L13 13" stroke="#fff" stroke-width="1.6" fill="none"/><path d="M5 6 L10 9 L8 11 L13 13" stroke="#556" stroke-width=".6" fill="none"/>' : '') + '</g>'
    + '</svg>';
}
function comparePanel(){
  return new Promise(res => {
    const box = document.createElement('div');
    box.className = 'tab wide';
    box.innerHTML = '<div style="color:#cfd8de;font-size:clamp(14px,1.5cqw,19px)" id="cmpMsg">두 장면을 확대했다. 서로 <b style="color:#d9c27a">다른 곳 2곳</b>을 찾아 누르세요. <span id="cmpN" style="color:#d9c27a">(0/2)</span></div>'
      + '<div id="cmpRow" style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
      + '<figure style="margin:0;position:relative"><div class="cap1" style="position:relative"></div><figcaption style="color:#9aa7b1;font-size:13px;margin-top:4px">캡처 ① 20:05:19 — 의자 앞, 코트를 벗기 직전의 손님</figcaption></figure>'
      + '<figure style="margin:0;position:relative"><div class="cap2" style="position:relative"></div><figcaption style="color:#9aa7b1;font-size:13px;margin-top:4px">캡처 ② 20:08:22 — 바꿔치기 직전의 모자 쓴 남자</figcaption></figure></div>'
      + '<div style="display:flex;justify-content:flex-end"><button type="button" id="cmpDone" class="choice act" hidden>태블릿을 내려놓는다</button></div>';
    box.querySelector('.cap1').innerHTML = torso('L', true, NAVY, 5);
    box.querySelector('.cap2').innerHTML = torso('R', false, BLACK, 8);
    if (matchMedia('(max-aspect-ratio: 1/1)').matches) box.querySelector('#cmpRow').style.gridTemplateColumns = '1fr';
    const close = panel(box);
    const found = new Set();
    const zones = [ // 0~1 비율 좌표: 두 손목 모두, 두 번째 단추
      { id:'watch', r:[[.233,.862,.16,.14],[.767,.862,.16,.14]] },
      { id:'thread', r:[[.417,.729,.1,.1]] },
    ];
    const msg = box.querySelector('#cmpMsg');
    const lines = { watch:'시계가… 반대쪽 손목에 있다. 그리고 첫 번째 사람 시계는 유리에 금이 갔다. 4시 방향.', thread:'두 번째 단추. 첫 번째 사람 것만 실이 남색이다. 급하게 꿰맨 것처럼.' };
    function mark(fig, z){ z.r.forEach(([x,y,w,h]) => { const m = document.createElement('div');
      m.style.cssText = 'position:absolute;pointer-events:none;border:3px solid #d9c27a;border-radius:50%;box-shadow:0 0 14px #d9c27a;left:'+(x*100)+'%;top:'+(y*100)+'%;width:'+(w*100)+'%;height:'+(h*100)+'%;translate:-50% -50%'; fig.appendChild(m); }); }
    box.querySelectorAll('figure').forEach(fig => {
      fig.style.cursor = 'pointer';
      fig.addEventListener('click', e => {
        const svg = fig.querySelector('svg').getBoundingClientRect(), px = (e.clientX - svg.left)/svg.width, py = (e.clientY - svg.top)/svg.height;
        const z = zones.find(z => z.r.some(([x,y,w,h]) => Math.abs(px - x) < w/2 + .03 && Math.abs(py - y) < h/2 + .03));
        if (!z){ msg.textContent = '거기는 둘 다 똑같아 보인다. 다른 곳을 찾아보자. (' + found.size + '/2)'; return; }
        if (found.has(z.id)) return;
        found.add(z.id); box.querySelectorAll('.cap1,.cap2').forEach(f => mark(f, z)); if (A.ctx) SND.tick(A.ctx.currentTime, 2600, .3);
        clue(z.id); msg.innerHTML = ''; msg.textContent = lines[z.id] + ' (' + found.size + '/2)';
        if (found.size === 2){ const b = box.querySelector('#cmpDone'); b.hidden = false; b.focus(); }
      });
    });
    setTimeout(() => { if (found.size < 2) msg.textContent = '도움말: 손목과 단추를 잘 보세요. 그림을 누르면 됩니다. (' + found.size + '/2)'; }, 45000);
    box.querySelector('#cmpDone').onclick = () => { close(); res(); };
  });
}

/* ───────── 장면 속 사람 움직이기 ───────── */
function walk(id, from, to, ms, scale){
  const el = document.getElementById(id); if (!el) return Promise.resolve();
  el.style.display = '';
  return new Promise(res => { const t0 = performance.now();
    (function step(now){ const k = Math.min(1, (now - t0)/ms), e = k < .5 ? 2*k*k : 1 - Math.pow(-2*k + 2, 2)/2;
      const x = from[0] + (to[0]-from[0])*e, y = from[1] + (to[1]-from[1])*e, bob = Math.sin(k*ms/90)*2.5*(k<1);
      el.setAttribute('transform', 'translate('+x.toFixed(1)+' '+(y+bob).toFixed(1)+') scale('+scale+')');
      if (k < 1) requestAnimationFrame(step); else res(); })(t0); });
}
const hide = id => { const e = document.getElementById(id); if (e) e.style.display = 'none'; };
const show = id => { const e = document.getElementById(id); if (e) e.style.display = ''; };

/* ───────── 대본 ───────── */
async function enterLaundry(){
  setScene(laundry()); FX.rainRect = [44, 114, 472, 442]; setClock('20:12 · 장대비'); hud(true);
  loopStart('rain', SND.rain, .5); loopStart('hum', SND.hum, .9); loopStart('buzz', SND.buzz, .6);
  bgm('ch1');
  if (G.state.flags.dryerFixed) fixDryer();
}
function fixDryer(){ const led = document.querySelector('.blinkled'); if (led){ led.textContent = '--:--'; led.setAttribute('fill', '#6dffb0'); led.classList.remove('blinkled'); } }
const secs = {
  async intro(){
    stopAllLoops(.5); setScene(''); FX.rainRect = null; setClock(''); hud(false);
    await black(true, 10);
    await movie('intro');
    await card('', '어떤 밤은, 아무 일도 없었던 것처럼 지나간다.', '');
    await card('제 1 장', '지워진 두 번째 단추', '20:10 · 장대비');
    loopStart('rain', SND.rain, .8, 3); SND.rainOpen(true);
    await wait(1600);
    await notif('하얀밤 관리', '3번 건조기 — 문 열림 오류 (E-03)', '하');
    await notif('하얀밤 관리', '오류가 계속됩니다. 매장 확인이 필요합니다.', '하');
    await say('', '빗소리가 창문을 두드린다. 휴대폰이 또 떤다.');
    await say('미란', '또 3번이야. 이 비에.', 'inner');
    await say('', '최미란, 쉰둘. 무인 빨래방 「하얀밤」의 주인. 가게까지는 걸어서 2분.');
    await say('', '우산을 펴고 나선다.');
    return 'arrive';
  },
  async arrive(){
    await enterLaundry(); loopVol('rain', .5, 2); SND.rainOpen(true); SND.chime(); setTimeout(() => SND.rainOpen(false), 1400);
    await black(false, 1600);
    caption('[출입문 종소리]');
    await say('미란', '…아무도 없네.');
    await say('', '세탁기 하나가 혼자 돈다. 형광등 하나가 가끔 깜빡인다.');
    await say('', '천장의 CCTV에서 빨간 불이 깜빡인다.');
    await say('미란', '의자에 코트가 걸려 있다. 손님이 있었나.', 'inner');
    return 'look';
  },
  async look(){
    if (!document.getElementById('coat')){ await enterLaundry(); await black(false, 800); }
    const f = G.state.flags;
    await explore({
      prompt: '살펴볼 곳을 누르세요. (빛나는 동그라미)',
      need: ['dryer', 'coat', 'floor'],
      action: '카운터의 관리 태블릿으로 CCTV를 돌려 본다',
      spots: [
        { id:'dryer', label:'3번 건조기', x:1300, y:250, w:130, h:180, look: async () => {
          await say('', '3번 건조기 문이 반쯤 열려 있다. 안에는 양말 한 짝.');
          await say('미란', '누가 억지로 연 건 아니네. 덜 닫혔던 거야.', 'inner');
          await say('', '문 센서를 꾹 눌러 오류를 지운다. 빨간 표시가 꺼진다. 문은 눅눅한 냄새가 빠지게 조금 열어 둔다.');
          f.dryerFixed = true; fixDryer();
        }},
        { id:'coat', label:'의자 위 코트', x:780, y:470, w:170, h:220, look: async () => {
          await say('', '회색 트렌치코트. 아직 축축하다. 의자 옆에는 젖은 종이가방.');
          const c = await choose(['주머니에 연락처가 있는지 본다', '남의 옷이다. 그냥 둔다'], '', '분실물이라면 주인을 찾아 줘야 한다.');
          if (c === 1){
            await say('', '흘러내린 코트를 의자에 바로 걸쳐 주는데, 주머니에서 무언가 툭 떨어진다.');
            await say('', '전원이 꺼진 낡은 폴더폰 하나. 그리고 펼쳐진 쪽지.');
          } else {
            await say('', '주머니에서 나온 것은 지갑이 아니었다.');
            await say('', '전원이 꺼진 낡은 폴더폰 하나. 그리고 접힌 쪽지.');
          }
          await say('', '「오늘 밤 11시. 공항에서.」');
          clue('airport');
          await say('미란', '요즘 누가 이런 휴대폰을 써.', 'inner');
          await say('', '단추는 단단히 달려 있다. 새 옷처럼 실이 까맣고 반듯하다.');
          await say('', '미란은 물건을 제자리에 넣었다.');
        }},
        { id:'floor', label:'바닥의 물자국', x:960, y:606, w:360, h:76, look: async () => {
          await say('', '젖은 발자국. 입구에서 의자로, 의자에서 화장실로 한 줄.');
          await say('', '그리고 한 줄 더. 입구에서 의자까지 왔다가, 그대로 입구로 돌아 나갔다. 신발이 조금 더 크다.');
          await say('미란', '두 사람이 왔다 갔네. 한 사람은 아직 화장실에 있고.', 'inner');
          clue('steps');
        }},
        { id:'wc', label:'화장실 문', x:1482, y:330, w:104, h:270, look: async () => {
          await say('', '문 아래로 불빛이 샌다. 안에서 물 트는 소리.');
          await say('미란', '손님이 안에 있구나. 노크하기도 뭣하고.', 'inner');
        }},
        { id:'car', label:'창밖의 은색 차', x:240, y:430, w:290, h:120, look: async () => {
          await say('', '길 건너에 은색 승용차가 서 있다. 시동이 켜져 있다. 와이퍼만 움직인다.');
          await say('', '안이 보이지 않는다.');
          f.carSeen = true;
        }},
        { id:'cam', label:'천장 CCTV', x:155, y:30, w:90, h:60, look: async () => {
          await say('', '매장 CCTV. 영상은 관리 태블릿으로 돌려 볼 수 있다. 하루가 지나면 저절로 지워진다.');
        }},
        { id:'clock', label:'벽시계', x:690, y:120, w:100, h:100, look: async () => {
          await say('', '8시 12분. 빗소리 때문인지 초침 소리가 들리지 않는다.');
          clue('rain');
        }},
      ],
    });
    return 'cctv';
  },
  async cctv(){
    if (!document.getElementById('coat')){ await enterLaundry(); await black(false, 800); }
    await say('미란', '10분쯤 전부터 돌려 보자.', 'inner');
    showDlg(false);
    await cctvPanel();
    await say('미란', '똑같은 코트…?');
    await say('', '먼저 온 사람은 코트를 의자에 걸고 화장실로 갔다.');
    await say('', '뒤에 온 사람도 똑같은 회색 코트를 입고 있었다. 그 사람은 자기 코트를 벗어 놓고, 의자에 있던 코트를 입고 나갔다.');
    await say('미란', '잘못 입고 간 건가. 저렇게 똑같은 코트를?', 'inner');
    clue('swap');
    return 'compare';
  },
  async compare(){
    if (!document.getElementById('coat')){ await enterLaundry(); await black(false, 800); }
    await say('미란', '두 장면을 캡처해서 나란히 놓아 보자.', 'inner');
    showDlg(false);
    await comparePanel();
    await say('미란', '같은 코트가 아니야. 실수로 바뀐 것도 아니고.', 'inner');
    await say('미란', '모자 쓴 사람은 카메라를 한 번 쳐다봤어. 여기 카메라가 있는 걸 알고 있었던 거야.', 'inner');
    await say('', '다시 돌려 보니, 먼저 온 손님은 화장실 문도 왼손으로 밀었다.');
    clue('lefty');
    await say('미란', '그럼 지금 의자에 있는 건… 모자 쓴 남자의 코트.', 'inner');
    return 'returns';
  },
  async returns(){
    if (!document.getElementById('coat')){ await enterLaundry(); await black(false, 800); }
    SND.door(); show('wcopen');
    caption('[화장실 문 열리는 소리]');
    await walk('manA', [1534, 604], [1534, 604], 300, .92);
    await say('', '화장실 문이 열린다.');
    await say('', '서른 중반쯤의 남자. 넥타이를 느슨하게 풀었고, 눈 밑이 검다. 며칠 잠을 못 잔 얼굴.');
    hide('wcopen');
    await walk('manA', [1534, 604], [1120, 640], 2200, .95);
    await say('미란', '말해야 해. 당신 코트가 바뀌었다고.', 'inner');
    const c = await choose(['「저기요, 손님—」', '(조금 더 지켜본다)']);
    G.state.flags.spoke = c === 0;
    if (c === 0) await say('미란', '저기요, 손님—');
    // 경적과 딸깍
    SND.horn(); caption('[바깥에서 길게 울리는 경적]');
    const L = document.getElementById('lights'); if (L){ L.style.transition = 'opacity .2s'; L.style.opacity = '0'; setTimeout(() => L.style.opacity = '1', 260); setTimeout(() => L.style.opacity = '0', 520); setTimeout(() => L.style.opacity = '1', 780); }
    await wait(1200);
    SND.clack(); caption('[딸깍 — 작은 금속 뚜껑을 여닫는 소리]', 3600);
    await say('', '빵— 하는 경적에 말이 묻힌다. 길 건너 은색 차의 헤드라이트가 두 번 깜빡인다.');
    await say('', '그리고 아주 작게, 딸깍. 차 문 열리는 소리는 아니었다.');
    clue('clack');
    await say('', '남자는 휴대폰을 보더니 서두른다.');
    hide('coat');
    await walk('manA', [1120, 640], [830, 650], 1500, .95);
    hide('manA');
    document.getElementById('manA2').setAttribute('transform', 'translate(830 650) scale(.95)'); show('manA2');
    await say('손님', c === 0 ? '아, 네? …죄송해요, 제가 좀 급해서요.' : '…아, 비 진짜 많이 오네.');
    await say('', '남자는 의자 위의 코트를 아무 의심 없이 걸쳐 입는다.');
    if (c === 0) await say('미란', '그 코트, 손님 거 아니에요.', 'inner');
    if (c === 0) await say('', '그 말은 끝내 입 밖으로 나오지 않았다.');
    SND.rainOpen(true); SND.chime();
    await walk('manA2', [830, 650], [610, 612], 1800, .9);
    hide('manA2'); setTimeout(() => SND.rainOpen(false), 900);
    caption('[출입문 종소리]');
    await say('', '남자는 우산도 없이 빗속으로 나갔다. 은색 차 반대쪽으로 걸어서.');
    await say('', '잠시 뒤, 은색 차도 천천히 출발했다. 남자가 간 쪽으로.');
    const car = document.getElementById('car'); if (car){ car.style.transition = 'transform 4s ease-in, opacity 4s'; car.style.transform = 'translateX(-320px)'; car.style.opacity = '0'; }
    return 'evidence';
  },
  async evidence(){
    if (!document.getElementById('coat')){ await enterLaundry(); hide('coat'); const car = document.getElementById('car'); if (car) car.style.opacity = '0'; await black(false, 800); }
    await say('', '카운터에는 아직 CCTV 화면이 켜져 있다.');
    await say('미란', '이 영상, 내일 이맘때면 저절로 지워진다.', 'inner');
    const c = await choose(['휴대폰으로 화면을 찍어 둔다', '괜히 얽히지 말자. 태블릿을 끈다'], '', '어떻게 할까.');
    G.state.flags.ev1 = c === 0;
    if (c === 0){
      flash(); SND.shutter(); caption('[찰칵]');
      await say('', '찰칵. 화면 속 두 남자가 휴대폰 사진첩에 들어갔다.');
      await say('미란', '별일 아니면 지우면 되지.', 'inner');
    } else {
      await say('', '화면이 꺼진다. 빗소리만 남는다.');
      await say('미란', '남의 일이야. 경찰도 아니고.', 'inner');
    }
    return 'ending';
  },
  async ending(){
    await black(true, 1400);
    stopAllLoops(2.5); bgm(null); FX.rainRect = null; setClock('');
    // 바닥 가까이: 의자 다리, 젖은 타일, 네온이 비친 물웅덩이, 실을 집는 손
    const TP = 'M560 610 C640 560 690 650 770 600 S880 540 940 610 S1020 650 1000 570';
    const thread = '<svg viewBox="0 0 1600 900" xmlns="http://www.w3.org/2000/svg"><defs>'
      + '<linearGradient id="fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1418"/><stop offset="1" stop-color="#1f2d33"/></linearGradient>'
      + '<radialGradient id="sp" cx=".5" cy=".66" r=".5"><stop offset="0" stop-color="#cfe9ff" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>'
      + '<filter id="b14"><feGaussianBlur stdDeviation="14"/></filter><filter id="b4"><feGaussianBlur stdDeviation="4"/></filter>'
      + '<filter id="tg"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
      + '<linearGradient id="hand" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b98f74"/><stop offset="1" stop-color="#6e4e3c"/></linearGradient></defs>'
      + '<style>.hd{animation:hd 3.2s cubic-bezier(.3,.7,.2,1) .6s both}@keyframes hd{from{transform:translate(120px,-260px)}to{transform:none}}</style>'
      + '<rect width="1600" height="900" fill="url(#fl)"/>'
      + [0,1,2,3,4,5,6,7,8,9,10,11,12].map(i => '<line x1="'+(i*140-100)+'" y1="0" x2="'+(800+(i*140-900)*1.8)+'" y2="900" stroke="#081013" stroke-width="3"/>').join('')
      + [180,330,520,760].map(y => '<line x1="0" y1="'+y+'" x2="1600" y2="'+y+'" stroke="#081013" stroke-width="3"/>').join('')
      + '<ellipse cx="1180" cy="720" rx="300" ry="70" fill="#9df0ff" opacity=".10" filter="url(#b14)"/><ellipse cx="1240" cy="735" rx="120" ry="22" fill="#9df0ff" opacity=".22" filter="url(#b4)"/>'
      + '<ellipse cx="380" cy="780" rx="200" ry="40" fill="#ffcf8a" opacity=".08" filter="url(#b14)"/>'
      + '<path d="M150 0 L170 640 M330 0 L310 600" stroke="#1d2a30" stroke-width="22" stroke-linecap="round"/><ellipse cx="170" cy="645" rx="26" ry="8" fill="#000" opacity=".5"/>'
      + '<rect width="1600" height="900" fill="url(#sp)"/>'
      + '<path d="'+TP+'" fill="none" stroke="#000" stroke-width="7" opacity=".45" transform="translate(6 10)" filter="url(#b4)"/>'
      + '<path d="'+TP+'" fill="none" stroke="'+NAVY+'" stroke-width="5" stroke-linecap="round" filter="url(#tg)"/>'
      + '<path d="'+TP+'" fill="none" stroke="#4a63a8" stroke-width="1" opacity=".5"/>'
      + '<g class="hd"><path d="M1600 120 Q1300 210 1130 380 Q1090 420 1040 470 Q1018 492 1002 548 Q998 566 1014 566 Q1030 560 1046 520 L1070 480 Q1090 500 1080 560 Q1078 580 1094 578 Q1112 570 1116 520 Q1120 470 1160 440 Q1300 340 1600 300z" fill="url(#hand)"/>'
      + '<path d="M1600 120 Q1420 160 1300 230 L1600 260z" fill="#e8e1cf" opacity=".85"/></g>'
      + '</svg>';
    setScene(thread);
    await black(false, 1800);
    await say('', '의자 옆, 코트가 바뀌던 자리에 실 한 가닥이 떨어져 있다.');
    await say('', '남색이다.');
    await say('미란', '원래 그 손님 코트의 두 번째 단추 실이다. 지금은 모자 쓴 남자가 입고 간.', 'inner');
    await say('미란', '별일 아닐 거야.', 'inner');
    await say('', '최미란은 실을 앞치마 주머니에 넣었다. 그리고 그날 밤의 일을 오래 잊고 지냈다.');
    showDlg(false);
    await black(true, 2200);
    SND.note(MOTIF[0], .4);
    await wait(2600);
    await card('제 1 장 끝', '최미란의 밤', '하얀밤 빨래방');
    return 'end';
  },
  async end(){
    showDlg(false); setScene(''); await black(true, 10);
    await chapterEnd(1, G.state.flags.ev1 ? 'CCTV 화면을 찍어 두었다' : '남기지 않았다');
    return null;
  },
};

window.CH1 = { no:1, title:'지워진 두 번째 단추', first:'intro', secs, CLUES };
G.ch = window.CH1;
})();
