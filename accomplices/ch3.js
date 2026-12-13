'use strict';
/* 3장 「3초의 어둠」 — 오성철, 청운아파트 경비실 겸 방재실, 21:05 폭우 (21:17:04 정전) */
(function(){

const CLUES = {
  c3_car:      { t:'지하주차장의 702호 차', d:'출장 중이라던 702호. 그런데 차(47무 2058)는 18:41에 들어와 지하주차장 B2-31에 그대로 서 있다.' },
  c3_loop:     { t:'되풀이되는 목소리', d:'짧게 물으면 바로 답하는데, 질문이 길어지면 0.5초씩 끊기고 처음 한 말을 토씨 하나 안 틀리고 되풀이했다. 녹음이나 기계 음성 같다.' },
  c3_umbrella: { t:'노란 우산의 「세현」', d:'주민 뒤를 따라 1층 현관으로 들어온 검은 모자 남자. 접은 노란 우산 손잡이에 반쯤 지워진 글자 「세현」.' },
  c3_dark:     { t:'21:17:04, 3초', d:'번개와 함께 단지 전체가 3초간 정전. CCTV 시각은 21:17:04에서 21:17:07로 건너뛰었고, 경비실 벽시계는 21:17:04에서 멈췄다.' },
  c3_hazard:   { t:'두 번 깜빡인 비상등', d:'정전 직후, 아무도 없는 지하주차장에서 702호 차의 비상등이 두 번 깜빡였다. 누군가 그 차의 열쇠를 눌러 봤다.' },
  c3_log:      { t:'21:18 「내부에서 외출」', d:'702호 도어락 기록: 07:48 외출, 그리고 21:18 「세대 내부에서 외출」. 그 사이에 들어간 기록은 없다.' },
};

/* ───────── 이 장의 소리 ───────── */
const S3 = {
  // 방재 인터폰 호출음
  ring(n=2){ if (!A.ctx) return; const t = A.ctx.currentTime;
    for (let i = 0; i < n; i++) [[988,0],[784,.16]].forEach(([f,d]) => { const o = A.ctx.createOscillator(); o.type = 'square'; o.frequency.value = f;
      const lp = filt('lowpass', 2600), e = g(0); o.connect(lp).connect(e); e.connect(A.master); const s = t + i + d; SND.env(e, s, .005, .07, .15); o.start(s); o.stop(s + .25); }); },
  // 인터폰 잡음
  stat(d=.35){ if (!A.ctx) return; const t = A.ctx.currentTime, s = src(), bp = filt('bandpass', 1800, 1.2), e = g(0); s.connect(bp).connect(e).connect(A.master);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(.18, t + .02); e.gain.linearRampToValueAtTime(0, t + d); s.start(t, Math.random()); s.stop(t + d + .05); },
  cut(){ if (!A.ctx) return; SND.tick(A.ctx.currentTime, 900, .35); S3.stat(.12); },
  thunder(){ if (!A.ctx) return; const t = A.ctx.currentTime;
    const s = src(), lp = filt('lowpass', 180), e = g(0); s.connect(lp).connect(e); e.connect(A.master); e.connect(A.rev);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(1.3, t + .04); e.gain.exponentialRampToValueAtTime(.35, t + .9); e.gain.exponentialRampToValueAtTime(.0001, t + 4.2); s.start(t); s.stop(t + 4.4);
    const c = src(), hp = filt('highpass', 1500), e2 = g(0); c.connect(hp).connect(e2).connect(A.master); SND.env(e2, t, .003, .55, .3); c.start(t, Math.random()); c.stop(t + .45); },
  // 전기가 돌아올 때 계전기 딸깍
  relay(){ if (!A.ctx) return; const t = A.ctx.currentTime; SND.tick(t, 1200, .45); SND.tick(t + .12, 1600, .3); },
  beep(){ if (!A.ctx) return; const t = A.ctx.currentTime, o = A.ctx.createOscillator(), e = g(0); o.frequency.value = 2200; o.connect(e).connect(A.master); SND.env(e, t, .005, .08, .18); o.start(t); o.stop(t + .25); },
  // 낡은 라디오의 첼로 독주 (한 소절을 되풀이)
  radio(out){
    const o = A.ctx.createOscillator(); o.type = 'sawtooth';
    const vib = A.ctx.createOscillator(); vib.frequency.value = 5; const vg = g(2.5); vib.connect(vg).connect(o.frequency);
    const lp = filt('lowpass', 1600), bp = filt('bandpass', 650, .7), amp = g(0);
    o.connect(lp).connect(bp).connect(amp).connect(out);
    const notes = [146.83, 164.81, 174.61, 220.00, 196.00, 174.61, 164.81, 130.81], t0 = A.ctx.currentTime + .1;
    for (let i = 0; i < 400; i++){ const t = t0 + i*1.7; o.frequency.setValueAtTime(notes[i % 8], t);
      amp.gain.setValueAtTime(.0001, t); amp.gain.linearRampToValueAtTime(.16, t + .3); amp.gain.linearRampToValueAtTime(.08, t + 1.4); amp.gain.linearRampToValueAtTime(.0001, t + 1.68); }
    const s = src(), hp = filt('highpass', 3200); s.connect(hp).connect(g(.025)).connect(out);
    [o, vib, s].forEach(n => n.start()); return [o, vib, s];
  },
  // 방재실 기계 웅웅
  room(out){
    const o = A.ctx.createOscillator(); o.frequency.value = 60; const s = src(), lp = filt('lowpass', 120);
    o.connect(g(.05)).connect(out); s.connect(lp).connect(g(.12)).connect(out); o.start(); s.start(); return [o, s];
  },
};

/* ───────── 경비실 그림 (1600×900) ───────── */
const p2 = n => String(n).padStart(2, '0');
function apts(){
  // 창밖 마당 건너 104동: 복도식이라 층마다 복도 불이 한 줄
  let s = '<rect x="96" y="214" width="196" height="330" fill="#111820"/><text x="194" y="240" fill="#6d7a86" font-size="20" font-family="sans-serif" text-anchor="middle" opacity=".7">104</text>';
  for (let f = 0; f < 10; f++){ const y = 530 - f*28;
    s += '<rect x="100" y="'+(y-4)+'" width="188" height="3" fill="#3a4550"/>';
    for (let k = 0; k < 5; k++){ const lit = (f === 6 && k === 1) ? false : ((f*7 + k*13) % 5 < 2);
      s += '<rect x="'+(108+k*37)+'" y="'+(y-18)+'" width="20" height="11" fill="'+(lit ? '#ffd890' : '#1b232c')+'" opacity="'+(lit ? .75 : 1)+'"/>'
        + '<circle cx="'+(126+k*37)+'" cy="'+(y-6)+'" r="1.8" fill="#ffe8b8" opacity=".85"/>'; }
  }
  s += '<rect x="318" y="270" width="138" height="274" fill="#0d131a"/>';
  for (let f = 0; f < 8; f++) for (let k = 0; k < 3; k++){ const lit = (f*5 + k*11) % 4 === 0;
    s += '<rect x="'+(330+k*42)+'" y="'+(286+f*31)+'" width="24" height="13" fill="'+(lit ? '#ffcf8a' : '#161d25')+'" opacity=".8"/>'; }
  return s;
}
function room(){
  const f = G.state.flags;
  const rows = [['104-701','12가 3456','B1-08','#c33'],['104-702','47무 2058','B2-31','#c33'],['104-703','—','',''],['104-704','33다 7781','B1-15','#2a5bb8'],['104-705','58러 1204','B2-02','#c33'],['104-706','—','','']];
  const board = rows.map(([a,b,c,m], i) => { const y = 238 + i*28;
    return '<text x="526" y="'+y+'" font-size="16">'+a+'</text><text x="616" y="'+y+'" font-size="16">'+b+'</text><text x="724" y="'+y+'" font-size="16">'+c+'</text>'
      + (m ? '<circle cx="806" cy="'+(y-5)+'" r="8" fill="'+m+'" stroke="#0003"/>' : '')
      + '<line x1="520" y1="'+(y+8)+'" x2="820" y2="'+(y+8)+'" stroke="#9aa09a" stroke-width="1"/>'; }).join('');
  const keys = [0,1,2,3,4,5].map(i => { const x = 884 + (i%3)*24, y = 270 + Math.floor(i/3)*48;
    return '<circle cx="'+x+'" cy="'+y+'" r="2.5" fill="#222"/><path d="M'+x+' '+y+' l0 12" stroke="#b8a060" stroke-width="2"/><rect x="'+(x-6)+'" y="'+(y+12)+'" width="12" height="16" rx="2" fill="'+['#d33','#e8e0c8','#3a7','#e8e0c8','#d9b92a','#e8e0c8'][i]+'"/>'; }).join('');
  const pad = [0,1,2,3,4,5,6,7,8,9,10,11].map(i => '<rect x="'+(1486+(i%3)*24)+'" y="'+(300+Math.floor(i/3)*30)+'" width="18" height="20" rx="3" fill="#e9ebe5" stroke="#8a8e88"/>').join('');
  const wall = f.c3_stopped ? '21:17:04' : (f.c3_wall || '21:05');
  return '<svg id="guardroom" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">'
  + '<defs>'
  + '<linearGradient id="gw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2422"/><stop offset="1" stop-color="#2b3633"/></linearGradient>'
  + '<linearGradient id="gd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a4e40"/><stop offset=".06" stop-color="#3d342b"/><stop offset="1" stop-color="#161310"/></linearGradient>'
  + '<linearGradient id="gsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#04070b"/><stop offset=".7" stop-color="#0d1622"/><stop offset="1" stop-color="#1a2330"/></linearGradient>'
  + '<radialGradient id="glamp" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd9a0" stop-opacity=".6"/><stop offset="1" stop-color="#ffd9a0" stop-opacity="0"/></radialGradient>'
  + '<radialGradient id="gpool" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#9fc8d8" stop-opacity=".22"/><stop offset="1" stop-color="#9fc8d8" stop-opacity="0"/></radialGradient>'
  + '<radialGradient id="gtube" cx=".5" cy="0" r=".9"><stop offset="0" stop-color="#e8f4ff" stop-opacity=".18"/><stop offset="1" stop-color="#e8f4ff" stop-opacity="0"/></radialGradient>'
  + '<pattern id="gscan" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="2" fill="#000" opacity=".22"/></pattern>'
  + '<filter id="b8"><feGaussianBlur stdDeviation="8"/></filter><filter id="b3"><feGaussianBlur stdDeviation="3"/></filter>'
  + '<filter id="led" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
  + '</defs>'
  + '<style>.tube{animation:tf 8s infinite}@keyframes tf{0%,88%,100%{opacity:1}89%{opacity:.3}90%{opacity:1}93%{opacity:.5}94%{opacity:1}}'
  + '.blk{animation:bk 1s steps(2) infinite}@keyframes bk{50%{opacity:0}}.dial{animation:dl 3s ease-in-out infinite}@keyframes dl{50%{opacity:.7}}'
  + '.mon{animation:mn 5s infinite}@keyframes mn{0%,96%,100%{opacity:1}97%{opacity:.82}}</style>'
  // 벽, 징두리, 천장 형광등
  + '<rect width="1600" height="900" fill="url(#gw)"/><rect y="470" width="1600" height="80" fill="#18201e"/><rect y="466" width="1600" height="5" fill="#3b4744"/>'
  + '<rect width="1600" height="34" fill="#141a19"/><rect x="0" y="34" width="1600" height="420" fill="url(#gtube)"/>'
  + '<g class="tube"><rect x="560" y="38" width="380" height="14" rx="7" fill="#eef7ff"/><rect x="560" y="38" width="380" height="14" rx="7" fill="#cfe6ff" filter="url(#b8)"/></g>'
  // 창문: 비 오는 단지 마당
  + '<rect x="60" y="140" width="410" height="380" fill="#3d4441"/><rect x="74" y="154" width="382" height="352" fill="url(#gsky)"/>' + apts()
  + '<circle cx="410" cy="520" r="70" fill="url(#glamp)"/><rect x="74" y="490" width="382" height="16" fill="#0a0e12"/>'
  + '<rect x="60" y="140" width="410" height="380" fill="none" stroke="#4d5551" stroke-width="12"/><rect x="261" y="146" width="8" height="368" fill="#4d5551"/>'
  + '<rect x="50" y="518" width="430" height="14" fill="#565d59"/>'
  + '<rect id="bolt" x="74" y="154" width="382" height="352" fill="#dfe9ff" opacity="0"/>'
  // 입주민 차량 현황판
  + '<g><rect x="506" y="148" width="328" height="266" rx="4" fill="#9aa09c"/><rect x="514" y="156" width="312" height="250" fill="#dfe2da"/>'
  + '<text x="670" y="184" font-size="18" font-weight="700" text-anchor="middle" fill="#1d2633" font-family="sans-serif">입주민 차량 현황 · 지하주차장</text>'
  + '<line x1="520" y1="194" x2="820" y2="194" stroke="#1d2633" stroke-width="2"/>'
  + '<g fill="#2a3440" font-family="sans-serif">' + '<text x="526" y="212" font-size="12" fill="#6a7178">동호</text><text x="616" y="212" font-size="12" fill="#6a7178">차량번호</text><text x="724" y="212" font-size="12" fill="#6a7178">자리</text><text x="790" y="212" font-size="12" fill="#6a7178">입차</text>' + board + '</g>'
  + '<rect x="740" y="374" width="80" height="26" fill="#f4e27a" transform="rotate(-4 780 387)"/><text x="780" y="392" font-size="13" text-anchor="middle" fill="#a33" transform="rotate(-4 780 387)" font-family="sans-serif">● 입차</text></g>'
  // 벽시계(빨간 숫자)
  + '<g><rect x="872" y="146" width="140" height="58" rx="6" fill="#070707" stroke="#333" stroke-width="3"/>'
  + '<text id="wallclk" x="942" y="187" fill="#ff4a3a" font-size="'+(f.c3_stopped ? 24 : 32)+'" font-family="monospace" font-weight="700" text-anchor="middle" filter="url(#led)"'+(f.c3_stopped ? ' class="blk"' : '')+'>'+wall+'</text></g>'
  // 비상 열쇠함
  + '<g><rect x="872" y="236" width="88" height="150" rx="4" fill="#5d625e" stroke="#2e3230" stroke-width="3"/><rect x="878" y="252" width="76" height="126" fill="#2a2e2c"/>' + keys
  + '<text x="916" y="249" font-size="11" fill="#e9e3cf" text-anchor="middle" font-family="sans-serif">비상 열쇠</text></g>'
  // CCTV 모니터 (4분할)
  + '<g><rect x="988" y="212" width="414" height="310" rx="10" fill="#141719" stroke="#050606" stroke-width="3"/>'
  + '<g class="mon"><rect x="1006" y="230" width="378" height="252" fill="#0c1112"/>'
  // 1 현관
  + '<rect x="1006" y="230" width="188" height="125" fill="#2d3436"/><path d="M1006 355 L1194 355 L1160 300 L1040 300z" fill="#3c4447"/><rect x="1072" y="246" width="56" height="52" fill="#0c1013" stroke="#5c6468" stroke-width="2"/><line x1="1100" y1="246" x2="1100" y2="298" stroke="#5c6468" stroke-width="2"/>'
  // 2 엘리베이터
  + '<rect x="1196" y="230" width="188" height="125" fill="#4a4f50"/><path d="M1240 236 L1340 236 L1328 310 L1252 310z" fill="#6d7375"/><path d="M1252 310 L1328 310 L1384 355 L1196 355z" fill="#2f3436"/>'
  // 3 복도
  + '<rect x="1006" y="357" width="188" height="125" fill="#0c1116"/><path d="M1194 357 L1194 482 L1095 405 L1095 400z" fill="#5a605a"/><path d="M1026 482 L1194 482 L1100 408 L1086 408z" fill="#454a46"/><path d="M1026 482 L1026 440 L1086 404 L1086 408z" fill="#50554f"/>'
  // 4 주차장
  + '<rect x="1196" y="357" width="188" height="125" fill="#23282a"/><path d="M1196 420 L1384 420 L1384 482 L1196 482z" fill="#2e3436"/><path d="M1262 406 Q1290 394 1318 406 L1322 448 L1258 448z" fill="#111417"/><rect x="1282" y="436" width="16" height="6" fill="#d8d8d0"/><rect x="1210" y="370" width="14" height="112" fill="#4d5355"/>'
  + '<line x1="1006" y1="356" x2="1384" y2="356" stroke="#000" stroke-width="2"/><line x1="1195" y1="230" x2="1195" y2="482" stroke="#000" stroke-width="2"/>'
  + '<g font-family="monospace" font-size="9" fill="#e8e8e8"><text x="1012" y="350">CAM1</text><text x="1202" y="350">CAM2</text><text x="1012" y="477">CAM3</text><text x="1202" y="477">CAM4</text></g>'
  + '<rect x="1006" y="230" width="378" height="252" fill="url(#gscan)"/><rect x="1006" y="230" width="378" height="252" fill="#9fd" opacity=".05"/></g>'
  + '<circle cx="1380" cy="506" r="4" fill="#3f6"/><text x="1195" y="510" font-size="12" fill="#6c7378" text-anchor="middle" font-family="sans-serif">DVR · 7일 자동 덮어쓰기</text>'
  + '<rect x="1170" y="522" width="50" height="26" fill="#0d0f10"/><rect x="1120" y="546" width="150" height="10" rx="3" fill="#0d0f10"/></g>'
  // 방재 인터폰
  + '<g><rect x="1424" y="198" width="152" height="262" rx="12" fill="#c8cbc3" stroke="#7d817a" stroke-width="3"/>'
  + '<rect x="1434" y="212" width="40" height="232" rx="16" fill="#2b2e30"/><rect x="1440" y="222" width="28" height="40" rx="8" fill="#3a3e41"/><rect x="1440" y="394" width="28" height="40" rx="8" fill="#3a3e41"/>'
  + '<rect x="1482" y="214" width="84" height="44" rx="4" fill="#90b58a" stroke="#4d5a4a" stroke-width="2"/><text id="icLcd" x="1524" y="243" font-size="17" text-anchor="middle" fill="#1d2a1b" font-family="monospace">104-702</text>'
  + '<circle id="icLed" cx="1556" cy="276" r="6" fill="#4a1010"/><text x="1508" y="281" font-size="11" fill="#444" text-anchor="middle" font-family="sans-serif">세대 호출</text>' + pad + '</g>'
  // 책상
  + '<rect y="548" width="1600" height="352" fill="url(#gd)"/><rect y="548" width="1600" height="3" fill="#7a6b58"/>'
  + '<ellipse cx="1190" cy="600" rx="380" ry="70" fill="url(#gpool)"/>'
  // 라디오
  + '<g><line x1="690" y1="466" x2="772" y2="330" stroke="#aab" stroke-width="3"/><rect x="520" y="462" width="184" height="88" rx="12" fill="#5a3e2a" stroke="#2a1d14" stroke-width="3"/>'
  + '<rect x="532" y="474" width="78" height="64" rx="8" fill="#2b1f17"/>'
  + [0,1,2,3,4].map(r => [0,1,2,3,4,5].map(c => '<circle cx="'+(540+c*12)+'" cy="'+(482+r*12)+'" r="3" fill="#120c08"/>').join('')).join('')
  + '<rect x="620" y="476" width="72" height="26" rx="4" fill="#1a120c"/><rect class="dial" x="624" y="480" width="64" height="18" rx="3" fill="#ffb54a" opacity=".85"/><line x1="652" y1="478" x2="652" y2="500" stroke="#a11" stroke-width="2"/>'
  + '<circle cx="640" cy="526" r="11" fill="#2a1d14" stroke="#8a6a48" stroke-width="2"/><circle cx="674" cy="526" r="11" fill="#2a1d14" stroke="#8a6a48" stroke-width="2"/></g>'
  // 펼친 입주민 명부
  + '<g><path d="M736 676 L752 584 L862 576 L862 668z" fill="#e8e1cf"/><path d="M862 576 L976 584 L994 676 L862 668z" fill="#ded6c2"/>'
  + '<path d="M862 576 L862 668" stroke="#7a6a50" stroke-width="3"/>' + [0,1,2,3,4,5].map(i => '<line x1="'+(758-i*2)+'" y1="'+(604+i*11)+'" x2="852" y2="'+(600+i*11)+'" stroke="#9a9078" stroke-width="1.4"/><line x1="872" y1="'+(600+i*11)+'" x2="'+(970+i*2.4)+'" y2="'+(604+i*11)+'" stroke="#9a9078" stroke-width="1.4"/>').join('')
  + '<text x="806" y="596" font-size="11" fill="#3a3226" text-anchor="middle" font-family="sans-serif" font-weight="700">입주민 명부</text>'
  + '<rect x="866" y="618" width="100" height="12" fill="#f2df6a" opacity=".5"/></g>'
  // 보온병과 컵, 경비 모자, 손전등
  + '<g><rect x="1432" y="470" width="46" height="80" rx="10" fill="#6f8285"/><rect x="1436" y="462" width="38" height="14" rx="4" fill="#3d4a4c"/><path d="M1496 512 L1532 512 L1528 550 L1500 550z" fill="#d9d4c6"/><path d="M1532 520 q14 4 0 18" fill="none" stroke="#d9d4c6" stroke-width="4"/></g>'
  + '<g><ellipse cx="1196" cy="640" rx="74" ry="16" fill="#0b1224"/><path d="M1138 634 Q1146 592 1196 588 Q1246 592 1254 634z" fill="#18233f"/><rect x="1150" y="616" width="92" height="10" fill="#0d1428"/><path d="M1186 598 l10 -6 l10 6 l-4 12 h-12z" fill="#d6b44a"/></g>'
  + '<g><rect x="296" y="612" width="118" height="30" rx="8" fill="#141618"/><path d="M414 606 L446 600 L446 654 L414 648z" fill="#25282b"/><ellipse cx="446" cy="627" rx="5" ry="27" fill="#cfd8de" opacity=".6"/><rect x="330" y="608" width="18" height="6" rx="2" fill="#555"/></g>'
  + '</svg>';
}
function ringing(on){ const l = document.getElementById('icLed'); if (!l) return; l.setAttribute('fill', on ? '#ff3b30' : '#4a1010'); l.classList.toggle('blk', on); }
// 시각 표시: 오른쪽 위와 벽시계를 함께 바꾼다
function tm(s){
  setClock(s + ' · 폭우');
  const f = G.state.flags, w = document.getElementById('wallclk');
  if (!f.c3_stopped) f.c3_wall = s.slice(0, 5);
  if (w){ w.textContent = f.c3_stopped ? '21:17:04' : s.slice(0, 5); w.setAttribute('font-size', f.c3_stopped ? 24 : 32); w.classList.toggle('blk', !!f.c3_stopped); }
}
async function enterRoom(){
  setScene(room()); FX.rainRect = [74, 154, 382, 336]; hud(true);
  tm(G.state.flags.c3_stopped ? '21:18' : (G.state.flags.c3_wall || '21:05'));
  loopStart('rain', SND.rain, .55); loopStart('room', S3.room, .7); loopStart('buzz', SND.buzz, .35);
  if (!G.state.flags.c3_stopped) loopStart('radio', S3.radio, .3, 2);
  bgm('ch3');
}
async function inRoom(){ if (!document.getElementById('guardroom')){ await enterRoom(); await black(false, 900); } }

/* ───────── 입주민 명부 ───────── */
function rosterPanel(){
  return new Promise(res => {
    const box = document.createElement('div'); box.className = 'tab';
    const rows = [['701','김정숙 외 3','4','12가 3456',''],['702','서윤재','1','47무 2058','34세 · 1인 가구'],['703','이상곤 외 1','2','—',''],['704','박미영 외 2','3','33다 7781',''],['705','최동훈 외 1','2','58러 1204','반려견(소형)'],['706','(빈 집)','—','—','']];
    box.innerHTML = '<div style="background:#ebe5d3;color:#2a2620;border-radius:8px;padding:clamp(10px,1.6cqw,20px);font-size:clamp(13px,1.45cqw,18px);max-height:calc(100dvh - 150px);overflow:auto;'
      + 'background-image:repeating-linear-gradient(180deg,transparent 0 1.9em,rgba(90,110,140,.15) 1.9em calc(1.9em + 1px))">'
      + '<div style="display:flex;justify-content:space-between;gap:1em;font-family:var(--serif);font-weight:700;font-size:1.12em;border-bottom:2px solid #2a2620;padding-bottom:.3em"><span>청운아파트 입주민 명부</span><span>104동 7층</span></div>'
      + '<table style="width:100%;border-collapse:collapse;margin-top:.4em"><thead><tr style="color:#6b604c;font-size:.85em;text-align:left"><th>호</th><th>세대주</th><th>인원</th><th>차량</th><th>비고</th></tr></thead><tbody></tbody></table>'
      + '<div style="margin-top:.5em;color:#6b604c;font-size:.82em">※ 장기 부재 시 관리실에 미리 알릴 것. 세대 열쇠는 관리실에서 보관하지 않음.</div></div>'
      + '<div style="display:flex;justify-content:flex-end"><button type="button" class="choice act" style="flex:0 0 auto">명부를 덮는다</button></div>';
    const tb = box.querySelector('tbody');
    rows.forEach(r => { const tr = document.createElement('tr'); if (r[0] === '702') tr.style.background = 'rgba(242,223,106,.45)';
      r.forEach(v => { const td = document.createElement('td'); td.textContent = v; td.style.cssText = 'padding:.3em .35em;border-bottom:1px solid #b8ae96;white-space:nowrap'; tr.appendChild(td); }); tb.appendChild(tr); });
    const close = panel(box), b = box.querySelector('button');
    b.onclick = () => { close(); res(); }; b.focus({preventScroll:true});
  });
}

/* ───────── CCTV 4분할 (canvas 640×360, 한 칸 320×180) ───────── */
const CAMS = ['CAM1 104동 1층 현관', 'CAM2 104동 엘리베이터', 'CAM3 104동 7층 복도', 'CAM4 지하주차장 B2'];
const HAZ = 17*60 + 8.4; // 비상등이 깜빡이는 시각 (21시 기준 초)
const fmt = t => { const s = Math.floor(t); return '21:' + p2(Math.floor(s/60)) + ':' + p2(s % 60); };
const clamp01 = v => Math.max(0, Math.min(1, v));
const seg = (t, a, b) => clamp01((t - a)/(b - a));
const ease = k => k < .5 ? 2*k*k : 1 - Math.pow(-2*k + 2, 2)/2;
function poly(x, pts){ x.beginPath(); pts.forEach(([a,b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); }
function newCS(t){ return { t, zoom:null, stage:0, p:0, ns:new Set(), hint:null, wet:false, floorT:0, dark:false, gone:false, rt:null }; }
// 사람 실루엣 (발이 원점). o.umb: 'open' | 'fold' | 숫자(접히는 중 0~1)
function fig(x, X, Y, k, o={}){
  x.save(); x.translate(X, Y); x.scale(k, k); x.globalAlpha = o.alpha == null ? 1 : o.alpha;
  x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(0, 0, 14, 4, 0, 0, 7); x.fill();
  const sw = o.step ? Math.sin(o.step)*4 : 0;
  x.fillStyle = '#14171a'; x.fillRect(-7 + sw*.4, -26, 6, 26); x.fillRect(1 - sw*.4, -26, 6, 26);
  x.fillStyle = o.coat || '#5f656b'; x.beginPath(); x.moveTo(-13, -18); x.lineTo(-11, -56); x.quadraticCurveTo(0, -62, 11, -56); x.lineTo(13, -18); x.closePath(); x.fill();
  x.fillStyle = '#1c1a18'; x.beginPath(); x.arc(0, -66, 8, 0, 7); x.fill();
  if (o.cap){ x.fillStyle = '#08090a'; x.beginPath(); x.arc(0, -68, 8.6, Math.PI, 0); x.fill(); x.fillRect(-10, -69, 20, 4); }
  const side = o.side || 1;
  if (o.umb === 'fold'){ x.strokeStyle = '#d9b92a'; x.lineWidth = 4; x.beginPath(); x.moveTo(10*side, -40); x.lineTo(13*side, -3); x.stroke();
    x.strokeStyle = '#2a2a28'; x.lineWidth = 2.5; x.beginPath(); x.arc(7*side, -40, 3, Math.PI, 0); x.stroke(); }
  else if (o.umb != null){ const f = o.umb === 'open' ? 1 : 1 - o.umb*.85;
    x.strokeStyle = '#2a2a28'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -78); x.lineTo(5, -42); x.stroke();
    x.fillStyle = '#e8c62a'; x.beginPath(); x.ellipse(0, -78, 26*f, 13 + (1-f)*6, 0, Math.PI, 0); x.closePath(); x.fill();
    x.strokeStyle = '#a88a14'; x.lineWidth = 1; for (let i = -2; i <= 2; i++){ x.beginPath(); x.moveTo(0, -91 - (1-f)*6); x.lineTo(i*11*f, -78); x.stroke(); } }
  x.restore();
}
function cam1(x, cs){ // 1층 현관: 로비 천장에서 유리문 쪽
  x.fillStyle = '#2b3134'; x.fillRect(0, 0, 320, 180);
  x.fillStyle = '#343b3f'; x.fillRect(58, 12, 206, 92);
  x.fillStyle = '#41484b'; poly(x, [[0,180],[320,180],[264,102],[58,102]]);
  x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 1; for (let i = 1; i < 6; i++){ const y = 102 + i*i*2.6; x.beginPath(); x.moveTo(58 - (y-102)*.74, y); x.lineTo(264 + (y-102)*.74, y); x.stroke(); }
  x.fillStyle = '#3a4144'; poly(x, [[0,0],[58,12],[58,102],[0,150]]);
  x.strokeStyle = '#262c2f'; for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) x.strokeRect(5 + c*13, 24 + r*14 + c*2, 11, 11);
  x.fillStyle = '#1b2023'; poly(x, [[264,12],[320,0],[320,150],[264,102]]);
  x.fillStyle = '#8fa0a8'; x.font = '9px sans-serif'; x.fillText('▲▼ E/V', 272, 44);
  const gr = x.createLinearGradient(0, 22, 0, 102); gr.addColorStop(0, '#05080b'); gr.addColorStop(1, '#151c21'); x.fillStyle = gr; x.fillRect(112, 22, 96, 80);
  const lg = x.createRadialGradient(132, 32, 1, 132, 32, 44); lg.addColorStop(0, 'rgba(255,228,180,.5)'); lg.addColorStop(1, 'rgba(255,228,180,0)'); x.fillStyle = lg; x.fillRect(112, 22, 96, 80);
  x.strokeStyle = 'rgba(200,215,230,.35)'; x.beginPath(); for (let i = 0; i < 18; i++){ const rx = 112 + Math.random()*96, ry = 22 + Math.random()*72; x.moveTo(rx, ry); x.lineTo(rx - 2, ry + 8); } x.stroke();
  // 사람: 0단계에서만
  let man = null, res = null, open = 0;
  if (cs.stage === 0){
    if (cs.zoom === 0){ const p = cs.p;
      open = seg(p, .2, .28) * (1 - seg(p, .56, .66));
      if (p < .42){ const k = seg(p, 0, .3), q = seg(p, .3, .42); res = { X: 236 + (172-236)*k + (148-172)*q, Y: 168 + (104-168)*k + (94-104)*q, a: 1 - q, step: p*60 }; }
      if (p < .36) man = { X:146, Y:98, umb:'open', out:true };
      else if (p < .5){ const k = ease(seg(p, .36, .5)); man = { X:146 + 22*k, Y:98 + 20*k, umb:'open', step:p*60 }; }
      else if (p < .6) man = { X:168, Y:118, umb: seg(p, .5, .6) };
      else { const k = ease(seg(p, .6, 1)); man = { X:168 + 124*k, Y:118 - 8*k, umb:'fold', step:p*80, alpha: 1 - seg(p, .92, 1) }; }
    } else man = { X:146, Y:98, umb:'open', out:true };
  }
  const K = y => .5 + (y - 98)/80*.55;
  if (man && man.out) fig(x, man.X, man.Y, K(man.Y), { cap:true, umb:man.umb, coat:'#5b6066' });
  if (res && res.Y < 104) fig(x, res.X, res.Y, K(res.Y), { coat:'#7a6a58', alpha:res.a, step:res.step });
  x.fillStyle = 'rgba(170,195,210,.08)'; x.fillRect(112, 22, 96, 80);
  x.strokeStyle = '#6a7378'; x.lineWidth = 3; x.strokeRect(112, 22, 96, 80);
  x.lineWidth = 2; x.beginPath(); x.moveTo(160, 22); x.lineTo(160, 102); x.stroke();
  if (open > 0){ x.fillStyle = 'rgba(140,160,170,.25)'; x.fillRect(160, 22, 48*(1 - open*.72), 80); x.strokeRect(160, 22, 48*(1 - open*.72), 80); }
  x.fillStyle = '#23282a'; x.fillRect(120, 104, 80, 10);
  if (cs.wet || cs.stage > 0){ x.fillStyle = 'rgba(12,16,18,.6)'; for (let i = 0; i < 8; i++){ const k = i/7; x.beginPath(); x.ellipse(166 + 120*k + (i%2 ? 3 : -3), 118 - 8*k, 3.2 - k, 1.6, 0, 0, 7); x.fill(); } }
  if (res && res.Y >= 104) fig(x, res.X, res.Y, K(res.Y), { coat:'#7a6a58', alpha:res.a, step:res.step });
  if (man && !man.out) fig(x, man.X, man.Y, K(man.Y), { cap:true, umb:man.umb, coat:'#5b6066', step:man.step, alpha:man.alpha });
}
function cam2(x, cs){ // 엘리베이터 안: 문 위 구석에서
  x.fillStyle = '#4a4f50'; x.fillRect(0, 0, 320, 180);
  x.fillStyle = '#6d7375'; poly(x, [[70,10],[250,10],[232,120],[88,120]]);
  x.fillStyle = '#5a6062'; poly(x, [[0,0],[70,10],[88,120],[0,180]]);
  x.fillStyle = '#545a5c'; poly(x, [[320,0],[250,10],[232,120],[320,180]]);
  x.fillStyle = '#2f3436'; poly(x, [[88,120],[232,120],[320,180],[0,180]]);
  x.strokeStyle = 'rgba(255,255,255,.08)'; x.lineWidth = 1; for (let i = 1; i < 9; i++){ const a = 70 + i*20; x.beginPath(); x.moveTo(a, 10); x.lineTo(88 + i*16, 120); x.stroke(); }
  x.strokeStyle = '#a2abae'; x.lineWidth = 2; x.beginPath(); x.moveTo(92, 96); x.lineTo(228, 96); x.stroke();
  x.fillStyle = 'rgba(255,255,240,.12)'; x.fillRect(110, 10, 100, 4);
  const floor = cs.stage < 1 ? 1 : cs.stage > 1 ? 7 : Math.min(7, 1 + Math.floor(cs.floorT/1.6));
  x.fillStyle = '#050505'; x.fillRect(12, 14, 30, 24); x.fillStyle = '#ff4a3a'; x.font = 'bold 18px monospace'; x.fillText(String(floor), 21, 33);
  if (floor < 7 && cs.stage === 1){ x.font = '9px monospace'; x.fillText('▲', 44, 26); }
  if (cs.stage === 1){
    // 문 쪽(카메라 쪽)을 보고 섰다. 모자챙이 얼굴을 가린다. 오른손에 접은 우산
    fig(x, 168, 168, 1.35, { cap:true, umb:'fold', side:-1, coat:'#5b6066' });
    x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(168, 74, 9, 5, 0, 0, 7); x.fill();
    if (cs.zoom === 1 && cs.p > .4){
      x.fillStyle = '#000'; x.fillRect(190, 8, 122, 72); x.save(); x.beginPath(); x.rect(191, 9, 120, 70); x.clip();
      x.fillStyle = '#3a3f41'; x.fillRect(191, 9, 120, 70);
      x.strokeStyle = '#d8b72a'; x.lineWidth = 14; x.lineCap = 'round'; x.beginPath(); x.moveTo(196, 82); x.lineTo(236, 56); x.stroke();
      x.strokeStyle = '#26241f'; x.lineWidth = 17; x.beginPath(); x.moveTo(236, 56); x.lineTo(286, 26); x.stroke();
      x.lineWidth = 15; x.beginPath(); x.arc(296, 40, 17, -2.2, -.2); x.stroke();
      x.save(); x.translate(255, 47); x.rotate(-.54); x.fillStyle = '#e8e2c8'; x.font = 'bold 15px sans-serif'; x.fillText('세현', -16, 5);
      x.fillStyle = '#26241f'; [[-14,-4,5,3],[-6,1,6,3],[3,-6,4,4],[9,0,5,3],[13,-3,3,5]].forEach(([a,b,c,d]) => x.fillRect(a, b, c, d)); x.restore();
      x.restore();
      x.strokeStyle = '#d9c27a'; x.lineWidth = 1.5; x.strokeRect(190, 8, 122, 72);
    }
  }
}
// 7층 복도: 소실점 (140,66)
const VX = 140, VY = 66;
const P = (xn, yn, u) => [xn + (VX - xn)*u, yn + (VY - yn)*u];
function cam3(x, cs){
  x.fillStyle = '#0b1015'; x.fillRect(0, 0, 320, 180);
  x.fillStyle = '#111a24'; x.fillRect(0, 20, 120, 70);
  for (let i = 0; i < 12; i++){ x.fillStyle = (i*7) % 3 ? 'rgba(255,214,150,.5)' : 'rgba(255,214,150,.15)'; x.fillRect(6 + (i%4)*26, 30 + Math.floor(i/4)*16, 8, 5); }
  x.strokeStyle = 'rgba(200,215,230,.35)'; x.lineWidth = 1; x.beginPath(); for (let i = 0; i < 26; i++){ const rx = Math.random()*150, ry = Math.random()*170; x.moveTo(rx, ry); x.lineTo(rx - 3, ry + 10); } x.stroke();
  const Q = pts => poly(x, pts.map(([a,b,u]) => P(a, b, u)));
  x.fillStyle = '#383d3b'; Q([[30,0,0],[320,0,0],[320,0,.9],[30,0,.9]]);
  x.fillStyle = '#5a605a'; Q([[320,0,0],[320,180,0],[320,180,.9],[320,0,.9]]);
  x.fillStyle = '#454a46'; Q([[30,180,0],[320,180,0],[320,180,.9],[30,180,.9]]);
  x.fillStyle = '#2e3330'; Q([[30,0,.9],[320,0,.9],[320,180,.9],[30,180,.9]]);
  x.fillStyle = '#50554f'; Q([[30,180,0],[30,122,0],[30,122,.9],[30,180,.9]]);
  x.strokeStyle = '#7b817a'; x.lineWidth = 2; x.beginPath(); x.moveTo(...P(30,104,0)); x.lineTo(...P(30,104,.9)); x.stroke();
  for (let u = 0; u < .9; u += .12){ x.beginPath(); x.moveTo(...P(30,104,u)); x.lineTo(...P(30,122,u)); x.stroke(); }
  [[.05,.13,'701'],[.27,.33,'702'],[.45,.49,'703'],[.58,.61,'704'],[.67,.69,'705']].forEach(([a,b,n]) => {
    x.fillStyle = '#3b433e'; Q([[320,176,a],[320,40,a],[320,40,b],[320,176,b]]);
    x.strokeStyle = '#232825'; x.lineWidth = 1; x.beginPath(); [[320,176,a],[320,40,a],[320,40,b],[320,176,b]].forEach(([c,d,u], i) => i ? x.lineTo(...P(c,d,u)) : x.moveTo(...P(c,d,u))); x.closePath(); x.stroke();
    const [tx, ty] = P(320, 32, (a+b)/2); x.fillStyle = '#d8dcd6'; x.font = Math.max(5, 10*(1 - a)) + 'px sans-serif'; x.textAlign = 'center'; x.fillText(n, tx, ty); x.textAlign = 'left'; });
  [.14, .42, .66].forEach(u => { const [lx, ly] = P(200, 2, u), r = 12*(1 - u); const lg = x.createRadialGradient(lx, ly, 0, lx, ly, r*3); lg.addColorStop(0, 'rgba(255,246,216,.5)'); lg.addColorStop(1, 'rgba(255,246,216,0)');
    x.fillStyle = lg; x.fillRect(lx - r*3, ly - r*3, r*6, r*6); x.fillStyle = '#fff6d8'; x.fillRect(lx - r, ly, r*2, 2.5); });
  let u = null;
  if (cs.stage === 2) u = cs.zoom === 2 ? .03 + .27*ease(cs.p) : .03;
  else if (cs.stage >= 3 && !cs.gone) u = .30;
  if (u != null){ const [mx, my] = P(cs.stage === 2 && cs.zoom !== 2 ? 262 : 262 + 36*clamp01((u - .03)/.27), 178, u);
    fig(x, mx, my, 1.2*(1 - u), { cap:true, umb:'fold', coat:'#5b6066', step: cs.stage === 2 && cs.zoom === 2 && cs.p < 1 ? cs.p*70 : 0 }); }
}
function cam4(x, cs){ // 지하주차장 B2
  const tc = cs.zoom === 3 && cs.rt != null ? cs.rt : cs.t;
  x.fillStyle = '#23282a'; x.fillRect(0, 0, 320, 180);
  x.fillStyle = '#1a1e20'; x.fillRect(0, 0, 320, 40);
  x.strokeStyle = '#3a4042'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 18); x.lineTo(320, 12); x.moveTo(0, 30); x.lineTo(320, 26); x.stroke();
  [60, 160, 260].forEach(lx => { x.fillStyle = '#e8f2f0'; x.fillRect(lx - 22, 34, 44, 3); const lg = x.createRadialGradient(lx, 40, 0, lx, 40, 50); lg.addColorStop(0, 'rgba(220,240,235,.25)'); lg.addColorStop(1, 'rgba(220,240,235,0)'); x.fillStyle = lg; x.fillRect(lx - 50, 36, 100, 60); });
  x.fillStyle = '#2f3537'; poly(x, [[0,92],[320,92],[320,180],[0,180]]);
  x.strokeStyle = 'rgba(230,230,220,.4)'; x.lineWidth = 2; x.beginPath(); [40, 118, 202, 282].forEach(a => { x.moveTo(a, 96); x.lineTo(a - 30, 180); }); x.stroke();
  x.fillStyle = '#4d5355'; x.fillRect(12, 22, 30, 158); x.fillStyle = '#d9b92a'; for (let i = 0; i < 4; i++) x.fillRect(12, 150 + i*8, 30, 4);
  x.fillStyle = '#e8e8e0'; x.font = 'bold 9px sans-serif'; x.fillText('B2-31', 14, 70);
  x.fillStyle = '#5a6064'; poly(x, [[256,100],[300,96],[316,150],[252,154]]);
  // 702호 검정 세단 뒷모습
  x.fillStyle = '#0f1214'; x.beginPath(); x.moveTo(126, 150); x.lineTo(130, 108); x.quadraticCurveTo(150, 82, 190, 80); x.quadraticCurveTo(230, 82, 250, 108); x.lineTo(254, 150); x.closePath(); x.fill();
  x.fillStyle = '#252b30'; x.beginPath(); x.moveTo(142, 104); x.quadraticCurveTo(160, 88, 190, 87); x.quadraticCurveTo(220, 88, 238, 104); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 1; x.beginPath(); x.moveTo(132, 112); x.lineTo(248, 112); x.stroke();
  x.fillStyle = '#000'; x.fillRect(132, 148, 22, 12); x.fillRect(226, 148, 22, 12);
  const d = tc - HAZ, on = (d >= 0 && d < .35) || (d >= .7 && d < 1.05);
  [[134,116],[224,116]].forEach(([a,b]) => { x.fillStyle = on ? '#ffb030' : '#3a1212'; x.fillRect(a, b, 22, 9);
    if (on){ const lg = x.createRadialGradient(a + 11, b + 4, 0, a + 11, b + 4, 40); lg.addColorStop(0, 'rgba(255,176,48,.7)'); lg.addColorStop(1, 'rgba(255,176,48,0)'); x.fillStyle = lg; x.fillRect(a - 30, b - 36, 82, 80); } });
  x.fillStyle = '#e6e6de'; x.fillRect(170, 128, 40, 11); x.fillStyle = '#111'; x.font = 'bold 7.5px sans-serif'; x.textAlign = 'center'; x.fillText('47무 2058', 190, 136.5); x.textAlign = 'left';
}
// 감시카메라 질감: 색을 반쯤 빼고 잡음·줄무늬
function tex(x){
  const img = x.getImageData(0, 0, 640, 360), d = img.data;
  for (let i = 0; i < d.length; i += 4){ const l = d[i]*.3 + d[i+1]*.59 + d[i+2]*.11, n = (Math.random() - .5)*24;
    d[i] = l*.5 + d[i]*.5 + n; d[i+1] = l*.5 + d[i+1]*.5 + n + 3; d[i+2] = l*.5 + d[i+2]*.5 + n; }
  x.putImageData(img, 0, 0);
  x.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < 360; y += 3) x.fillRect(0, y, 640, 1);
  if (Math.random() < .05){ x.fillStyle = 'rgba(255,255,255,.07)'; x.fillRect(0, Math.random()*360, 640, 2 + Math.random()*5); }
}
function render(x, cs){
  x.fillStyle = '#000'; x.fillRect(0, 0, 640, 360);
  if (cs.dark) return;
  const cams = [cam1, cam2, cam3, cam4];
  const list = cs.zoom != null ? [[cs.zoom, 0, 0, 2]] : [[0,0,0,1],[1,320,0,1],[2,0,180,1],[3,320,180,1]];
  list.forEach(([i, ox, oy, s]) => { x.save(); x.translate(ox, oy); x.scale(s, s); x.beginPath(); x.rect(0, 0, 320, 180); x.clip();
    if (cs.ns.has(i)){ x.fillStyle = '#15181a'; x.fillRect(0, 0, 320, 180); } else cams[i](x, cs); x.restore(); });
  tex(x);
  x.font = 'bold ' + (cs.zoom != null ? 15 : 11) + 'px monospace'; x.shadowColor = '#000'; x.shadowBlur = 4;
  list.forEach(([i, ox, oy, s]) => { const w = 320*s, h = 180*s, tc = i === 3 && cs.zoom === 3 && cs.rt != null ? cs.rt : cs.t;
    x.fillStyle = '#f2f2f2'; x.fillText(CAMS[i], ox + 8, oy + h - 8);
    if (cs.ns.has(i)){ x.fillStyle = '#9aa7b1'; x.textAlign = 'center'; x.fillText('NO SIGNAL · 재연결 중', ox + w/2, oy + h/2); x.textAlign = 'left'; }
    else { x.fillText(fmt(tc), ox + w - (cs.zoom != null ? 90 : 66), oy + 16); if (i === 3 && cs.zoom === 3 && cs.rt != null){ x.fillStyle = '#d9c27a'; x.fillText('◀◀ 다시 보기', ox + 8, oy + 18); } } });
  x.shadowBlur = 0;
  if (cs.zoom == null){ x.fillStyle = '#000'; x.fillRect(319, 0, 2, 360); x.fillRect(0, 179, 640, 2);
    if (cs.hint != null && Math.floor(performance.now()/450) % 2){ x.strokeStyle = '#d9c27a'; x.lineWidth = 4; x.strokeRect((cs.hint % 2)*320 + 3, Math.floor(cs.hint/2)*180 + 3, 314, 174); } }
}
// 누른 곳이 몇 번 화면인지 (object-fit:contain 여백을 뺀다)
function quadOf(cv, e){
  const r = cv.getBoundingClientRect(), s = Math.min(r.width/640, r.height/360), w = 640*s, h = 360*s;
  const px = (e.clientX - r.left - (r.width - w)/2)/w, py = (e.clientY - r.top - (r.height - h)/2)/h;
  if (px < 0 || px > 1 || py < 0 || py > 1) return -1;
  return (py < .5 ? 0 : 2) + (px < .5 ? 0 : 1);
}
function camPanel(){
  const box = document.createElement('div'); box.className = 'tab';
  box.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;color:#9aa7b1;font-size:clamp(12px,1.3cqw,16px)"><span>청운아파트 방재실 · CCTV 실시간</span><span style="color:#ff5a5a">● REC</span></div>'
    + '<canvas id="c3cv" width="640" height="360" class="cvv" tabindex="0" style="cursor:pointer" aria-label="CCTV 4분할 화면. 화면을 누르거나 숫자 1~4를 누르면 그 카메라를 크게 봅니다."></canvas>'
    + '<div id="c3log" hidden></div>'
    + '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div id="c3msg" style="flex:1 1 16em;color:#cfd8de;font-size:clamp(13px,1.4cqw,18px);min-height:1.5em"></div>'
    + '<button type="button" id="c3back" class="choice" style="flex:0 0 auto;min-height:40px" hidden>4분할로 돌아간다</button>'
    + '<button type="button" id="c3go" class="choice act" style="flex:0 0 auto;min-height:40px" hidden></button></div>';
  const close = panel(box);
  const cv = box.querySelector('#c3cv'), x = cv.getContext('2d', { willReadFrequently:true });
  const msgEl = box.querySelector('#c3msg'), back = box.querySelector('#c3back'), go = box.querySelector('#c3go'), log = box.querySelector('#c3log');
  const V = { box, cs:null, onFrame:null, onPick:null, onBack:null };
  V.msg = t => { msgEl.textContent = t; };
  V.back = on => { back.hidden = !on; if (on) back.focus({preventScroll:true}); };
  V.go = (label, fn) => { go.textContent = label; go.hidden = false; go.onclick = fn; go.focus({preventScroll:true}); };
  V.log = html => { log.innerHTML = html; log.hidden = false; cv.style.maxHeight = 'calc(100dvh - 300px)'; };
  back.onclick = () => { if (V.onBack) V.onBack(); };
  cv.addEventListener('click', e => { const q = quadOf(cv, e); if (q >= 0 && V.onPick) V.onPick(q); });
  cv.addEventListener('keydown', e => { if (/^[1-4]$/.test(e.key) && V.onPick){ e.preventDefault(); V.onPick(+e.key - 1); } });
  let raf, last = performance.now();
  (function loop(now){ raf = requestAnimationFrame(loop); const dt = Math.min(.1, Math.max(0, now - last)/1000); last = now;
    if (V.onFrame) V.onFrame(dt, now); if (V.cs) render(x, V.cs); })(last);
  cv.focus({preventScroll:true});
  V.close = () => { cancelAnimationFrame(raf); close(); };
  return V;
}

/* 노란 우산 추적: 현관 → 엘리베이터 → 7층 복도 */
function trackPanel(){
  return new Promise(res => {
    const V = camPanel(), cs = V.cs = newCS(13*60 + 10);
    const want = [0, 1, 2];
    const msgs = ['1번 화면, 1층 현관 유리문 밖에 노란 우산이 서 있다. 그 화면을 누르면 크게 볼 수 있다.',
      '현관 화면에서 남자가 사라졌다. 지금은 어느 화면에 있을까?',
      '엘리베이터가 7층에 섰다. 남자는 어디로 갔을까?'];
    let anim = null, hintT;
    const armHint = () => { clearTimeout(hintT); hintT = setTimeout(() => { if (cs.zoom == null){ cs.hint = want[cs.stage]; V.msg('도움말: 노란 테두리가 깜빡이는 화면을 눌러 보세요.'); } }, 25000); };
    V.msg(msgs[0]); armHint();
    V.onFrame = (dt, now) => { cs.t += dt; if (cs.stage === 1) cs.floorT += dt;
      if (anim){ cs.p = clamp01((now - anim.t0)/anim.dur); if (cs.p >= 1 && !anim.fin){ anim.fin = true; anim.after(); } }
      tm(fmt(cs.t).slice(0, 5)); };
    V.onPick = q => {
      if (cs.zoom != null) return;
      if (q === want[cs.stage]){ cs.hint = null; clearTimeout(hintT); cs.zoom = q; cs.p = 0; V.msg('……');
        anim = { t0:performance.now(), dur:[7500, 6000, 6000][q], fin:false, after:() => after(q) }; if (A.ctx) SND.tick(A.ctx.currentTime, 1800, .2); return; }
      V.msg(q === 3 ? '지하주차장. 702호 차가 B2-31 자리에 그대로 서 있다.' : q < want[cs.stage] ? (q === 0 ? '현관엔 젖은 발자국만 남았다.' : '엘리베이터는 비었다. 7층에 멈춰 있다.') : '아직 아무도 없다.');
    };
    function after(q){
      if (q === 0){ V.msg('나가던 주민 뒤로 닫히는 문을 붙잡고 들어왔다. 우산을 접고 엘리베이터 쪽으로.'); V.back(true); }
      if (q === 1){ V.msg('검은 야구모자. 고개를 숙이고 있다. 접은 우산 손잡이에 글자가… 반쯤 지워진 「세현」.'); clue('c3_umbrella'); V.back(true); }
      if (q === 2){ V.msg('702호 앞에 섰다. 초인종도 누르지 않는다. 그냥 서 있다.'); V.go('계속 지켜본다', () => { clearTimeout(hintT); V.close(); res(); }); }
    }
    V.onBack = () => { cs.zoom = null; anim = null; cs.stage++; cs.p = 0; V.back(false); V.msg(msgs[cs.stage]); armHint(); cv().focus({preventScroll:true}); };
    const cv = () => V.box.querySelector('#c3cv');
  });
}

/* 21:17:04 정전 */
function darkPanel(){
  return new Promise(res => {
    const V = camPanel(), cs = V.cs = newCS(16*60 + 57); cs.stage = 3; cs.wet = true;
    const ov = document.createElement('div'); ov.style.cssText = 'position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;z-index:3';
    V.box.parentElement.appendChild(ov);
    let phase = 0, lastSec = -1, hintT;
    V.msg('702호 앞. 노란 우산의 남자는 꼼짝하지 않는다. 빗소리가 거세진다.');
    V.onFrame = dt => {
      if (phase === 0 || phase >= 2) cs.t += dt;
      if (cs.rt != null) cs.rt += dt;
      const s = Math.floor(cs.t); if (s !== lastSec && phase !== 1){ lastSec = s; tm(fmt(s)); }
      if (phase === 0 && cs.t >= 17*60 + 4){ cs.t = 17*60 + 4; tm('21:17:04'); blackout(); }
    };
    function blackout(){
      phase = 1; V.msg('');
      ov.style.background = '#fff'; ov.style.opacity = '1'; S3.thunder();
      setTimeout(() => { ov.style.background = '#000'; cs.dark = true; }, 90);
      ['radio', 'room', 'buzz'].forEach(n => loopStop(n, .04));
      G.state.flags.c3_stopped = true; save();
      setTimeout(() => {
        cs.dark = false; cs.t = 17*60 + 7; cs.ns = new Set([0, 1, 2]); cs.gone = true; phase = 2;
        ov.style.opacity = '0'; S3.relay(); loopStart('room', S3.room, .7, .3); loopStart('buzz', SND.buzz, .35, .3);
        tm('21:17:07');
        V.msg('불이 들어왔다. 지상 카메라 셋은 신호가 없다. 살아 있는 화면은 4번, 지하주차장 하나.');
        hintT = setTimeout(() => { if (phase === 2 && cs.zoom == null){ cs.hint = 3; V.msg('도움말: 살아 있는 4번 화면, 지하주차장을 눌러 보세요.'); } }, 25000);
      }, 3000);
    }
    V.onPick = q => {
      if (phase === 0){ V.msg('지켜본다. 남자는 그대로다.'); return; }
      if (phase === 1 || cs.zoom != null) return;
      if (phase === 2){
        if (q !== 3){ V.msg('신호 없음. 재연결 중이다.'); return; }
        cs.hint = null; clearTimeout(hintT); cs.zoom = 3; cs.rt = 17*60 + 7.4; V.msg('정전 직후를 몇 초 되돌려 본다…');
        setTimeout(() => { V.msg('702호 차의 비상등이 두 번 깜빡였다. 차 안에도, 주위에도 아무도 없는데.'); clue('c3_hazard'); V.back(true); }, 3200);
        return;
      }
      V.msg(q === 2 ? '7층 복도. 아무도 없다.' : q === 3 ? '702호 차. 이제 조용하다.' : '아무도 없다.');
    };
    V.onBack = () => {
      cs.zoom = null; cs.rt = null; V.back(false);
      if (phase === 2){ phase = 3; cs.t = 18*60 + 41; cs.ns.clear();
        V.msg('1분쯤 지나 지상 카메라가 돌아왔다. 현관에도, 엘리베이터에도, 7층 복도에도 아무도 없다.');
        setTimeout(showLog, 2200); }
    };
    function showLog(){
      S3.beep();
      V.log('<div style="background:#08160d;border:1px solid #2f5a3a;border-radius:8px;padding:.45em .8em;font-family:monospace;color:#9fe0b0;font-size:clamp(12px,1.3cqw,16px);line-height:1.6">'
        + '<div style="color:#d9c27a">[출입 관리] 104동 702호 · 세대 현관 기록</div>'
        + '<div>07:48:15&nbsp;&nbsp;세대 내부 → 외출</div>'
        + '<div style="color:#fff;background:rgba(255,80,80,.25)">21:18:02&nbsp;&nbsp;세대 내부 → 외출&nbsp;&nbsp;◀ 새 기록</div>'
        + '<div style="color:#8aa">귀가(외부 → 내부) 기록: 없음</div></div>');
      V.msg('삑. 출입 관리 화면에 새 기록이 떴다.');
      clue('c3_log');
      V.go('녹화기 메뉴를 연다', () => { V.close(); res(); });
    }
  });
}

/* ───────── 7층 복도 (1600×900, 소실점 700,400) ───────── */
function corridor(){
  const cx = 700, cy = 400, Pt = (xn, yn, u) => (xn + (cx - xn)*u).toFixed(1) + ' ' + (yn + (cy - yn)*u).toFixed(1);
  const quad = (pts, fill, extra='') => '<path d="M' + pts.map(([a,b,u]) => Pt(a, b, u)).join(' L') + 'z" fill="' + fill + '" ' + extra + '/>';
  const door = (a, b, n, big) => quad([[1600,900,a],[1600,150,a],[1600,150,b],[1600,900,b]], '#3a4741', 'stroke="#1e2622" stroke-width="'+(big ? 6 : 3)+'"')
    + quad([[1600,880,a],[1600,170,a],[1600,170,b],[1600,880,b]], 'none', 'stroke="#55655c" stroke-width="2" opacity=".6"')
    + '<text x="' + Pt(1600, 120, (a+b)/2).split(' ')[0] + '" y="' + Pt(1600, 120, (a+b)/2).split(' ')[1] + '" font-size="' + (34*(1 - a)).toFixed(0) + '" fill="#d8dcd6" text-anchor="middle" font-family="sans-serif" font-weight="700">' + n + '</text>';
  const win = (a, b) => quad([[1600,560,a],[1600,260,a],[1600,260,b],[1600,560,b]], '#0b0f12', 'stroke="#6a706a" stroke-width="4"')
    + [0,1,2,3,4,5].map(i => { const u = a + (b - a)*i/5; return '<path d="M' + Pt(1600,260,u) + ' L' + Pt(1600,560,u) + '" stroke="#8a908a" stroke-width="'+(4*(1-u)).toFixed(1)+'"/>'; }).join('');
  let rain = ''; for (let i = 0; i < 70; i++){ const x = (i*53) % 700, y = (i*97) % 700 - 100; rain += '<line x1="'+x+'" y1="'+y+'" x2="'+(x-26)+'" y2="'+(y+70)+'"/>'; }
  let far = ''; for (let f = 0; f < 9; f++) for (let k = 0; k < 6; k++){ const lit = (f*5 + k*3) % 4 === 0; far += '<rect x="'+(60+k*60)+'" y="'+(180+f*42)+'" width="30" height="16" fill="'+(lit ? '#ffcf8a' : '#141b23')+'" opacity=".7"/>'; }
  for (let f = 0; f < 9; f++) far += '<rect x="50" y="'+(200+f*42)+'" width="370" height="3" fill="#3a4550"/>';
  return '<svg id="corr7" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">'
  + '<defs><clipPath id="open"><path d="M0 0 L' + Pt(0,40,.92) + ' L' + Pt(0,600,.92) + ' L0 900z"/></clipPath>'
  + '<linearGradient id="csky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#03060a"/><stop offset="1" stop-color="#121c28"/></linearGradient>'
  + '<radialGradient id="clamp" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff2cf" stop-opacity=".55"/><stop offset="1" stop-color="#fff2cf" stop-opacity="0"/></radialGradient>'
  + '<linearGradient id="cfl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a403c"/><stop offset="1" stop-color="#4a514c"/></linearGradient></defs>'
  + '<style>.rn{animation:rn .45s linear infinite}.rn2{animation:rn 0.7s linear infinite}@keyframes rn{from{transform:translate(0,-140px)}to{transform:translate(52px,0)}}'
  + '.fl{animation:fl 6s infinite}@keyframes fl{0%,80%,100%{opacity:1}81%{opacity:.15}82%{opacity:1}86%{opacity:.3}87%{opacity:1}}</style>'
  + '<rect width="1600" height="900" fill="url(#csky)"/>'
  + '<g clip-path="url(#open)"><rect x="40" y="150" width="400" height="420" fill="#0d131a"/>' + far
  + '<g class="rn" stroke="#b8cde0" stroke-width="2" opacity=".35">' + rain + '</g><g class="rn2" stroke="#b8cde0" stroke-width="1.2" opacity=".25" transform="translate(30 40)">' + rain + '</g></g>'
  + quad([[0,0,0],[1600,0,0],[1600,0,.92],[0,0,.92]], '#2c302e')
  + quad([[0,0,0],[0,40,0],[0,40,.92],[0,0,.92]], '#1d2120')
  + quad([[1600,0,0],[1600,900,0],[1600,900,.92],[1600,0,.92]], '#59605a')
  + quad([[0,900,0],[1600,900,0],[1600,900,.92],[0,900,.92]], 'url(#cfl)')
  + quad([[0,900,0],[0,600,0],[0,600,.92],[0,900,.92]], '#4d534d')
  + quad([[0,900,0],[0,600,0],[0,600,.92],[0,900,.92]], 'none', 'stroke="#3a3f3a" stroke-width="2"')
  + '<path d="M' + Pt(0,520,0) + ' L' + Pt(0,520,.92) + '" stroke="#8b918a" stroke-width="8"/>'
  + [0,.08,.16,.24,.32,.42,.52,.62,.72,.82].map(u => '<path d="M' + Pt(0,520,u) + ' L' + Pt(0,600,u) + '" stroke="#7b817a" stroke-width="'+(6*(1-u)).toFixed(1)+'"/>').join('')
  + quad([[0,0,.92],[1600,0,.92],[1600,900,.92],[0,900,.92]], '#1b201e')
  + '<rect x="690" y="382" width="22" height="10" fill="#2fbf5a" opacity=".85"/>'
  // 젖은 난간 쪽 바닥
  + quad([[0,900,0],[420,900,0],[420,900,.92],[0,900,.92]], '#2a3a44', 'opacity=".55"')
  + door(-.02, .06, '701', false) + door(.12, .26, '702', true) + win(.34, .47) + door(.53, .58, '703', false) + win(.62, .67) + door(.70, .73, '704', false) + door(.79, .81, '705', false)
  // 702호 도어락, 손잡이, 초인종
  + '<path d="M' + Pt(1600,470,.235) + ' L' + Pt(1600,470,.215) + ' L' + Pt(1600,560,.215) + ' L' + Pt(1600,560,.235) + 'z" fill="#141618" stroke="#5a5f62" stroke-width="2"/>'
  + '<circle cx="' + Pt(1600,500,.225).split(' ')[0] + '" cy="' + Pt(1600,500,.225).split(' ')[1] + '" r="4" fill="#3f6" opacity=".5"/>'
  + '<path d="M' + Pt(1600,600,.23) + ' L' + Pt(1600,600,.205) + '" stroke="#c9cfd2" stroke-width="10" stroke-linecap="round"/>'
  + '<rect x="' + (Number(Pt(1600,470,.30).split(' ')[0]) - 14) + '" y="' + (Number(Pt(1600,470,.30).split(' ')[1]) - 20) + '" width="28" height="40" rx="4" fill="#d8d6cc" stroke="#6a6a62" stroke-width="2"/>'
  + '<circle cx="' + Pt(1600,470,.30).split(' ')[0] + '" cy="' + Pt(1600,470,.30).split(' ')[1] + '" r="7" fill="#9a9a90"/>'
  // 천장 등
  + [.08, .38, .62].map((u, i) => { const [lx, ly] = Pt(900, 10, u).split(' ').map(Number), r = 120*(1 - u);
      return '<g'+(i === 1 ? ' class="fl"' : '')+'><ellipse cx="'+lx+'" cy="'+(ly + r*.6)+'" rx="'+(r*2.4)+'" ry="'+(r*1.2)+'" fill="url(#clamp)"/><rect x="'+(lx - r*.5)+'" y="'+ly+'" width="'+r+'" height="'+(10*(1-u))+'" rx="4" fill="#fff6dc"/>'
        + '<ellipse cx="'+lx+'" cy="'+Pt(900, 900, u).split(' ')[1]+'" rx="'+(r*.9)+'" ry="'+(r*.12)+'" fill="#fff2cf" opacity=".12"/></g>'; }).join('')
  + '</svg>';
}
function drops(){
  return '<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs>'
  + '<linearGradient id="dd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#26302b"/><stop offset="1" stop-color="#3a4741"/></linearGradient>'
  + '<linearGradient id="dfl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b413d"/><stop offset="1" stop-color="#1c201e"/></linearGradient>'
  + '<radialGradient id="beam" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff4d8" stop-opacity=".42"/><stop offset=".6" stop-color="#fff4d8" stop-opacity=".12"/><stop offset="1" stop-color="#fff4d8" stop-opacity="0"/></radialGradient>'
  + '<radialGradient id="drop" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#cfe2ee" stop-opacity=".7"/><stop offset=".5" stop-color="#5b7080" stop-opacity=".35"/><stop offset="1" stop-color="#0d1418" stop-opacity=".55"/></radialGradient>'
  + '<filter id="db"><feGaussianBlur stdDeviation="2"/></filter></defs>'
  + '<style>.bm{animation:bm 2.4s ease-out both}@keyframes bm{from{opacity:0}to{opacity:1}}</style>'
  + '<rect width="1600" height="420" fill="url(#dd)"/>'
  + '<rect x="0" y="380" width="1600" height="6" fill="#1a201d"/><rect x="0" y="40" width="1600" height="4" fill="#55655c" opacity=".4"/>'
  + '<rect y="420" width="1600" height="34" fill="#8e9598"/><rect y="420" width="1600" height="4" fill="#d6dde0"/><rect y="452" width="1600" height="3" fill="#3a3f41"/>'
  + '<rect y="455" width="1600" height="445" fill="url(#dfl)"/>'
  + Array.from({ length:90 }, (_, i) => '<circle cx="'+((i*173) % 1600)+'" cy="'+(470 + (i*89) % 420)+'" r="'+(1 + i % 3)+'" fill="#'+(i % 2 ? '5a615c' : '262b28')+'"/>').join('')
  + '<g class="bm"><ellipse cx="800" cy="600" rx="560" ry="230" fill="url(#beam)"/>'
  + '<ellipse cx="740" cy="540" rx="30" ry="14" fill="#000" opacity=".25" filter="url(#db)"/><ellipse cx="736" cy="534" rx="28" ry="13" fill="url(#drop)" stroke="#a9bfcc" stroke-width="1.2" stroke-opacity=".5"/>'
  + '<ellipse cx="728" cy="529" rx="8" ry="3.5" fill="#fff" opacity=".8"/><path d="M716 540 q20 6 40 0" stroke="#fff" stroke-opacity=".25" stroke-width="2" fill="none"/>'
  + '<ellipse cx="872" cy="588" rx="22" ry="10" fill="#000" opacity=".25" filter="url(#db)"/><ellipse cx="868" cy="583" rx="20" ry="9.5" fill="url(#drop)" stroke="#a9bfcc" stroke-width="1.2" stroke-opacity=".5"/>'
  + '<ellipse cx="862" cy="579" rx="6" ry="2.6" fill="#fff" opacity=".8"/></g>'
  + '</svg>';
}

/* ───────── 대본 ───────── */
async function longAnswer(){
  S3.stat();
  await say('인터폰', '제가 지금 출장 중인데, 집에 가스—');
  S3.cut(); caption('[목소리가 0.5초 뚝 끊긴다]', 2200); await wait(500);
  await say('인터폰', '…제가 지금 출장 중인데, 집에 가스불을 안 끄고 나온 것 같아서요.');
  await say('인터폰', '열쇠공 분이 곧 도착하실 거예요. 1층 현관만 좀 열어 주세요.');
}
const secs = {
  async intro(){
    stopAllLoops(.5); setScene(''); FX.rainRect = null; setClock(''); hud(false);
    G.state.flags.c3_stopped = false; G.state.flags.c3_wall = '21:05';
    await black(true, 10);
    await card('제 3 장', '3초의 어둠', '21:05 · 폭우');
    loopStart('rain', SND.rain, .9, 3); SND.rainOpen(true);
    loopStart('radio', S3.radio, .45, 2);
    caption('[라디오 — 낮은 첼로 독주]', 3400);
    await wait(1600);
    await say('', '빗줄기가 창틀을 흔든다. 라디오의 첼로 소리가 자꾸 빗소리에 묻힌다.');
    SND.rainOpen(false);
    await say('', '오성철, 예순하나. 청운아파트 야간 경비원.');
    await say('', '경비실 겸 방재실. 밤에는 여기서 혼자 단지를 지킨다.');
    S3.ring(3); caption('[방재 인터폰 호출음]', 3200);
    await say('', '그때, 인터폰이 울린다.');
    return 'call';
  },
  async call(){
    if (!document.getElementById('guardroom')) await enterRoom();
    tm('21:05'); ringing(true); S3.ring(2);
    await black(false, 1400);
    await say('', '방재 인터폰의 작은 창에 「104-702」가 떠 있다.');
    await say('성철', '이 비에, 7층에서 웬일이래.', 'inner');
    ringing(false); S3.stat(.2);
    await say('성철', '네, 경비실입니다.');
    caption('[인터폰 너머 — 잡음 섞인 남자 목소리]', 3200);
    await say('인터폰', '경비 아저씨, 702호인데요.');
    await say('인터폰', '제가 지금 출장 중인데, 집에 가스불을 안 끄고 나온 것 같아서요.');
    await say('인터폰', '열쇠공 분이 곧 도착하실 거예요. 1층 현관만 좀 열어 주세요.');
    await say('성철', '가스불이요? …잠깐만 기다려 보세요.');
    await say('성철', '702호라. 젊은 양반 혼자 사는 집이었지.', 'inner');
    const f = G.state.flags;
    await explore({
      prompt: '경비실을 살펴보세요. (빛나는 동그라미)',
      need: ['board', 'roster'],
      action: '수화기를 들고 다시 묻는다',
      spots: [
        { id:'board', label:'차량 현황판', x:510, y:150, w:320, h:260, look: async () => {
          await say('', '입주민 차량 현황판. 밤마다 지하주차장을 돌고 자석을 옮겨 붙인다.');
          await say('', '104-702. 47무 2058. 자리 B2-31. 빨간 자석, 들어와 있다는 뜻이다.');
          await say('', '9시 순찰 때도 봤다. 저녁 6시 41분에 들어와서 나간 적이 없다.');
          await say('성철', '출장 중이라면서. 차는 저 밑에 있네.', 'inner');
          clue('c3_car');
        }},
        { id:'roster', label:'입주민 명부', x:740, y:570, w:240, h:110, look: async () => {
          await say('', '책상 위 입주민 명부를 104동 7층으로 넘긴다.');
          showDlg(false); await rosterPanel();
          await say('', '702호. 서른넷, 1인 가구. 차량 47무 2058.');
          await say('성철', '혼자 사는 사람이 출장 중이면, 열쇠공은 누가 맞아 주나.', 'inner');
          f.c3_roster = true;
        }},
        { id:'monitor', label:'CCTV 모니터', x:990, y:220, w:400, h:270, look: async () => {
          await say('', '4분할 CCTV. 1층 현관, 엘리베이터, 7층 복도, 지하주차장.');
          await say('', '렌즈에 맺힌 빗물 때문에 화면이 번진다. 아직 아무도 없다.');
        }},
        { id:'window', label:'창밖 104동', x:74, y:160, w:380, h:330, look: async () => {
          await say('', '마당 건너 104동. 복도식이라 층마다 복도 불이 한 줄씩 켜져 있다.');
          await say('', '7층, 왼쪽에서 두 번째 집. 702호 창은 깜깜하다.');
        }},
        { id:'radio', label:'라디오', x:520, y:440, w:190, h:110, look: async () => {
          await say('', '첼로 독주가 이어진다. 사이사이 호우 특보가 끼어든다.');
          await say('', '성철은 소리를 조금 줄인다.');
          loopVol('radio', .15);
        }},
        { id:'clock', label:'벽시계', x:870, y:140, w:144, h:70, look: async () => {
          await say('', '빨간 숫자 21:05. 교대까지는 아직 아홉 시간.');
        }},
        { id:'keys', label:'비상 열쇠함', x:868, y:232, w:96, h:158, look: async () => {
          await say('', '비상 열쇠함. 옥상, 기계실, 물탱크실. 공용 열쇠뿐이다.');
          await say('', '세대 열쇠는 여기 없다. 관리실 규정이다.');
        }},
      ],
    });
    return 'verify';
  },
  async verify(){
    await inRoom(); tm('21:08');
    await say('', '성철은 수화기를 다시 든다.');
    const Q = [
      { id:'car', t:'「차가 지하주차장에 그대로 있던데요. 출장은 뭘 타고 가셨어요?」', ok:true },
      { id:'alone', t:'「혼자 사시잖아요. 빈집 문을 열쇠공 혼자 열고 들어가게 하라고요?」', ok:true },
      { id:'name', t:'「성함이 어떻게 되세요?」' },
      { id:'gas', t:'「가스 냄새 나는지 제가 먼저 올라가 볼까요?」' },
    ];
    const asked = new Set(); let right = 0;
    while (right < 2){
      const left = Q.filter(q => !asked.has(q.id));
      const opts = left.map(q => q.t).concat('(입주민 명부를 다시 본다)');
      const i = await choose(opts, '', '무엇을 물을까. 명부와 현황판에 맞지 않는 말을 짚어야 한다. (' + right + '/2)');
      if (i === left.length){ showDlg(false); await rosterPanel(); continue; }
      const q = left[i]; asked.add(q.id);
      await say('성철', q.t.slice(1, -1));
      if (q.ok){
        right++;
        await longAnswer();
        if (right === 1){
          caption('[처음 했던 말이 그대로 되풀이된다]', 3200);
          await say('성철', '처음 한 말 그대로다. 숨 쉬는 자리까지 똑같아.', 'inner');
          await say('성철', '내 말은 듣지도 않고.', 'inner');
          clue('c3_loop');
        } else {
          await say('성철', '또 똑같다. 토씨 하나 안 틀리고.', 'inner');
          await say('성철', '사람이 아니야. 녹음이든 기계든.', 'inner');
        }
      } else if (q.id === 'name'){
        S3.stat(.15);
        await say('인터폰', '네, 702호예요.');
        await say('성철', '이름은 안 대네. 그래도 짧게 물으면 대답은 바로 나온다.', 'inner');
        await say('성철', '그것만으론 모르겠다. 말이 안 맞는 데를 짚어야지.', 'inner');
      } else {
        S3.stat(.15);
        await say('인터폰', '아니요, 괜찮아요. 열쇠공 분이 금방 오세요.');
        await say('성철', '대답이 너무 빨리 나온다. 그래도 이걸로는 아무것도 못 짚는다.', 'inner');
        await say('', '도움말: 현황판의 차, 명부의 가족 수. 그 말과 맞지 않는 데를 물어보자.');
      }
    }
    await say('성철', '702호 선생님. 본인 확인이 안 되면 현관은 못 열어 드립니다. 규정이에요.');
    S3.stat(.2);
    await say('인터폰', '제가 지금 출장 중인데, 집에—');
    S3.cut(); caption('[뚝 — 인터폰이 끊긴다]', 3000);
    await say('', '뚝. 신호가 끊겼다. 다시 호출해도 702호는 받지 않는다.');
    tm('21:13');
    await say('', '그때, 모니터 1번 화면 귀퉁이에 노란 것이 비친다.');
    return 'cctv';
  },
  async cctv(){
    await inRoom(); tm('21:13');
    await say('성철', '우산이다. 현관 유리문 밖.', 'inner');
    showDlg(false);
    await trackPanel();
    await say('성철', '안 열어 줬더니, 남 나갈 때 따라 들어왔어.', 'inner');
    await say('', '검은 야구모자. 얼굴은 한 번도 카메라 쪽을 향하지 않았다.');
    await say('성철', '열쇠공이 공구 가방 하나 없이.', 'inner');
    await say('', '남자는 702호 문 앞에 서서 움직이지 않는다.');
    const c = await choose(['손전등을 챙겨 7층으로 올라간다', '화면에서 눈을 떼지 않는다'], '', '어떻게 할까.');
    G.state.flags.c3_up = c === 0;
    if (c === 0) await say('', '성철은 손전등을 집어 들고 모자를 쓴다. 일어서다 말고 한 번 더 화면을 본다.');
    else await say('', '성철은 의자를 모니터 앞으로 당긴다.');
    return 'dark';
  },
  async dark(){
    if (G.state.flags.c3_stopped){ G.state.flags.c3_stopped = false; setScene(''); }
    G.state.flags.c3_wall = '21:16';
    await inRoom(); tm('21:16');
    await say('', '21시 16분. 빗소리가 한층 거세진다.');
    showDlg(false);
    await darkPanel();
    tm('21:18');
    await say('', '3초였다.');
    await say('', '벽시계의 빨간 숫자는 21:17:04에서 멈춘 채 깜빡인다. CCTV 시각은 04초에서 07초로 건너뛰었다.');
    clue('c3_dark');
    await say('성철', '번개 한 번에 단지가 통째로 나갔다 들어왔어. 딱 3초.', 'inner');
    await say('', '라디오는 다시 켜지지 않았다.');
    await say('성철', '그 3초 사이에 남자는 사라졌고, 아무도 없는 지하에서 702호 차가 깜빡였다.', 'inner');
    await say('성철', '그리고 1분 뒤, 702호 안에서 누가 나갔다. 들어간 사람도 없는 집에서.', 'inner');
    return 'evidence';
  },
  async evidence(){
    G.state.flags.c3_stopped = true;
    await inRoom(); tm('21:20');
    await say('', '방재실 녹화기. 영상은 7일이 지나면 저절로 덮어쓴다.');
    await say('', '정전 직전, 21:17:03. 702호 문 앞에 노란 우산이 서 있는 마지막 장면.');
    await say('성철', '소장님한테 말하면, 번개에 기계가 놀란 거라 하겠지.', 'inner');
    const c = await choose(['그 장면을 「덮어쓰기 방지」로 잠가 둔다', '기계 오류겠지. 그냥 둔다'], '', '어떻게 할까.');
    G.state.flags.ev3 = c === 0;
    if (c === 0){
      S3.beep(); caption('[삑 — 잠금 설정음]');
      toast('녹화기', '21:17:03 장면 · 덮어쓰기 방지');
      await say('', '삑. 화면 구석에 작은 자물쇠가 뜬다. 「보존 기간: 무기한」.');
      await say('성철', '쓸데없는 짓일지도 모르지만.', 'inner');
    } else {
      await say('', '성철은 녹화기 메뉴를 닫는다. 7일 뒤면 저 장면도 덮인다.');
      await say('성철', '정전 났다고 일지에 한 줄 쓰면 되지.', 'inner');
    }
    await say('성철', '그래도 한 번은 올라가 봐야겠다.', 'inner');
    return 'ending';
  },
  async ending(){
    await black(true, 1200);
    ['radio', 'room', 'buzz'].forEach(n => loopStop(n, 1));
    loopStart('rain', SND.rain, .9); loopVol('rain', .9, 1); SND.rainOpen(true);
    setScene(corridor()); FX.rainRect = null; hud(true); tm('21:24');
    await black(false, 1600);
    caption('[난간 너머로 들이치는 빗소리]', 3200);
    await say('', '7층 복도. 난간 너머로 비가 옆으로 들이친다.');
    await say('', '복도 등 하나가 깜빡인다. 702호 앞에 선다.');
    await explore({
      prompt: '702호 앞을 살펴보세요.',
      need: ['bell', 'kwin'],
      action: '돌아서려다 발밑을 본다',
      spots: [
        { id:'bell', label:'702호 초인종', x:1275, y:400, w:120, h:100, look: async () => {
          SND.chime(); caption('[딩동—]');
          await say('', '초인종을 누른다. 딩동.');
          await say('', '다시 한 번. 대답이 없다. 안에서는 아무 소리도 나지 않는다.');
          await say('성철', '출장 중이라더니. 그 말 하나는 맞았나.', 'inner');
        }},
        { id:'kwin', label:'702호 부엌 창', x:1110, y:310, w:120, h:200, look: async () => {
          await say('', '702호 부엌 창. 불이 꺼져 있다. 창살 사이로 코를 대 본다.');
          await say('', '가스 냄새는 나지 않는다.');
        }},
        { id:'door', label:'702호 현관문', x:1450, y:380, w:100, h:220, look: async () => {
          await say('', '현관 도어락의 작은 불빛이 한 번 깜빡이고 꺼진다. 잠겨 있다.');
          await say('', '문고리는 차갑다.');
        }},
        { id:'rail', label:'복도 난간', x:60, y:240, w:360, h:300, look: async () => {
          await say('', '난간 너머로 단지 마당이 내려다보인다. 우산 쓴 사람은 아무도 없다.');
          await say('', '난간 쪽 바닥은 들이친 비에 젖었다. 안쪽 집 문 앞은 말라 있다.');
        }},
      ],
    });
    await black(true, 900);
    setScene(drops()); setClock('');
    await black(false, 1400);
    await say('', '현관문 바로 아래. 손전등 불빛에 무언가 반짝인다.');
    await say('', '물방울 두 방울.');
    await say('', '들이친 비는 문 앞까지 오지 않았다. 여기만 말라 있어야 한다.');
    await say('성철', '접은 우산 끝에서 떨어진 물이다. 이 문 앞에 누가 서 있었어.', 'inner');
    await say('', '오성철은 한참을 그 자리에 서 있었다. 702호는 끝내 열리지 않았다.');
    showDlg(false);
    await black(true, 2200);
    stopAllLoops(2.5); bgm(null); FX.rainRect = null; setClock('');
    await wait(1400);
    await motif(3);
    await card('제 3 장 끝', '오성철의 밤', '청운아파트 경비실');
    return 'end';
  },
  async end(){
    showDlg(false); setScene(''); await black(true, 10);
    await chapterEnd(3, G.state.flags.ev3 ? '정전 직전 CCTV 장면을 덮어쓰기 방지로 잠가 두었다' : '남기지 않았다');
    return null;
  },
};

window.CH3 = { no:3, title:'3초의 어둠', first:'intro', secs, CLUES };
})();
