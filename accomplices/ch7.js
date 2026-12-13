'use strict';
/* 7장 「지워진 세 시간」 — 한지아, 24시 무인 스터디카페 새벽서재, 23:40 비 그침·안개 → 00:15 */
(function(){
const CLUES = {
  c7_2050:    { t:'지워진 20:50', d:'4번 1인실 입실 20:50. 누군가 원격으로 커서를 움직여 00:15로 덮어썼다. 아직 자정도 안 된 시각에.' },
  c7_hall:    { t:'복도의 검은 코트', d:'23:45쯤 검은 코트 남자가 비상구로 들어와 4번 방 문틈을 들여다보고 나갔다. 얼굴은 보이지 않았다.' },
  c7_threat:  { t:'3만 원을 아는 목소리', d:'카운터 전화. 어제 정산 때 빈 3만 원을 내 돈으로 메꾼 일을 알고 있었다. 나밖에 모르는 일이다.' },
  c7_vpn:     { t:'비서실 VPN', d:'원격 접속 기록. 23:44:51 접속, 접속지 「세현캐피탈 비서실 VPN」. 키오스크 결제는 20:50:12 그대로였다.' },
  c7_sleeper: { t:'잠든 손님', d:'오른손목 은색 시계, 유리 4시 방향에 실금. 왼손에 볼펜. 의자의 회색 코트는 두 번째 단추 실이 검다.' },
  c7_mint:    { t:'민트 캔디 한 알', d:'복도 끝에서 딸깍. 돌아와 보니 카운터 모서리 바닥에 하얀 민트 캔디 한 알.' },
  c7_photo:   { t:'잠금화면 속 시계', d:'어린 나를 목말 태운 아빠의 손목. 금색 테에 짙은 초록 문자판 시계. 얼굴은 사진에 없다.' },
  c7_receipt: { t:'영수증 뒷면', d:'「입실 20:50」 종이 영수증 뒷면에 손글씨를 써서 손님 코트 주머니에 넣었다. ㅇ을 크고 동그랗게 쓰는 내 글씨.' },
};

const SV = 'width:100%;height:auto;max-height:calc(100dvh - 170px);display:block;border-radius:8px';
const lerp = (a, b, t) => [a[0] + (b[0]-a[0])*t, a[1] + (b[1]-a[1])*t];
const seg = (t, t0, t1) => Math.max(0, Math.min(1, (t - t0)/(t1 - t0)));
const hide = id => { const e = document.getElementById(id); if (e) e.style.display = 'none'; };
const show = id => { const e = document.getElementById(id); if (e) e.style.display = ''; };
function setT(hm){ setClock(hm + ' · 안개'); const e = document.getElementById('c7wc'); if (e) e.textContent = hm; }

/* ───────── 이 장의 소리 ───────── */
const S7 = {
  // 탁상 전화 벨 (따르르릉)
  ring(){ if (!A.ctx) return; const t = A.ctx.currentTime, e = g(0), bp = filt('bandpass', 1300, 2); bp.connect(e); e.connect(A.master); e.connect(A.rev);
    [1100, 1340].forEach(f => { const o = A.ctx.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(bp); o.start(t); o.stop(t + 1.25); });
    const lfo = A.ctx.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 22; const lg = g(.03); lfo.connect(lg).connect(e.gain); lfo.start(t); lfo.stop(t + 1.25);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(.04, t + .02); e.gain.setValueAtTime(.04, t + 1.1); e.gain.linearRampToValueAtTime(0, t + 1.2); },
  busy(){ if (!A.ctx) return; const t = A.ctx.currentTime;
    for (let i = 0; i < 3; i++){ const o = A.ctx.createOscillator(); o.frequency.value = 480; const e = g(0); o.connect(e).connect(A.master); const t0 = t + i*.5;
      e.gain.setValueAtTime(0, t0); e.gain.linearRampToValueAtTime(.06, t0 + .01); e.gain.setValueAtTime(.06, t0 + .25); e.gain.linearRampToValueAtTime(0, t0 + .27); o.start(t0); o.stop(t0 + .3); } },
  printer(){ if (!A.ctx) return; const t = A.ctx.currentTime;
    for (let i = 0; i < 16; i++){ const s = src(), bp = filt('bandpass', 2600 + (i%3)*400, 3), e = g(0); s.connect(bp).connect(e).connect(A.master); const t0 = t + i*.045;
      SND.env(e, t0, .004, .18, .03); s.start(t0, Math.random()); s.stop(t0 + .06); } },
  pen(ms){ if (!A.ctx) return; const t = A.ctx.currentTime, s = src(), bp = filt('bandpass', 4200, 1.5), e = g(0); s.connect(bp).connect(e).connect(A.master);
    const n = Math.max(1, Math.round(ms/180)); e.gain.setValueAtTime(0, t);
    for (let i = 0; i < n; i++){ const t0 = t + i*.18; e.gain.linearRampToValueAtTime(.05 + Math.random()*.04, t0 + .06); e.gain.linearRampToValueAtTime(.005, t0 + .16); }
    s.start(t, Math.random()); s.stop(t + n*.18 + .1); },
  key(){ if (A.ctx) SND.tick(A.ctx.currentTime, 1700, .12); },
  click(){ if (A.ctx) SND.tick(A.ctx.currentTime, 2400, .22); },
  // 커서가 혼자 움직일 때 깔리는 뒤틀린 낮은 소리
  eerie(out){ const o1 = A.ctx.createOscillator(), o2 = A.ctx.createOscillator(); o1.frequency.value = 58; o2.type = 'triangle'; o2.frequency.value = 61.5;
    const s = src(), bp = filt('bandpass', 1800, 9); s.connect(bp).connect(g(.05)).connect(out);
    o1.connect(g(.14)).connect(out); o2.connect(g(.06)).connect(out); [o1, o2, s].forEach(n => n.start()); return [o1, o2, s]; },
};

/* ───────── 스터디카페 카운터 (1600×900) ───────── */
// 복도 벽 원근: 오른쪽 벽(x 1410→1580), 왼쪽 벽(x 1340→1170)
const rwT = x => 320 - (x-1410)*190/170, rwB = x => 400 + (x-1410)*200/170;
const lwT = x => 320 - (1340-x)*190/170, lwB = x => 400 + (1340-x)*200/170;
function hallDoor(T, B, x1, x2, n, lit){
  const y = (x, f) => (T(x) + (B(x)-T(x))*f).toFixed(1);
  const P = pts => pts.map(([x, f]) => x.toFixed(1) + ',' + y(x, f)).join(' ');
  const xa = x1 + (x2-x1)*.3, xb = x1 + (x2-x1)*.7, xm = (x1+x2)/2, hgt = B(xm) - T(xm);
  let s = '<polygon points="'+P([[x1,.2],[x2,.2],[x2,1],[x1,1]])+'" fill="#3d3229" stroke="#17120e" stroke-width="2"/>'
    + '<polygon points="'+P([[xa,.3],[xb,.3],[xb,.52],[xa,.52]])+'" fill="'+(lit ? '#ffcf8a' : '#121314')+'" opacity="'+(lit ? .8 : 1)+'"/>'
    + '<text x="'+xm.toFixed(1)+'" y="'+y(xm,.27)+'" fill="#d8c8a8" font-size="'+(hgt*.055).toFixed(1)+'" text-anchor="middle" font-family="sans-serif" font-weight="700">'+n+'</text>'
    + '<circle cx="'+(x1 + (x2-x1)*.85).toFixed(1)+'" cy="'+y(x1 + (x2-x1)*.85, .62)+'" r="'+(hgt*.012).toFixed(1)+'" fill="#b9a98c"/>';
  if (lit) s += '<line x1="'+x1+'" y1="'+y(x1,.995)+'" x2="'+x2+'" y2="'+y(x2,.995)+'" stroke="#ffd58f" stroke-width="3" opacity=".9" filter="url(#b2)"/>'
    + '<polygon points="'+x1+','+y(x1,1)+' '+x2+','+y(x2,1)+' '+(x2-60)+','+(+y(x2,1)+26)+' '+(x1-50)+','+(+y(x1,1)+14)+'" fill="#ffcf8a" opacity=".12" filter="url(#b6)"/>';
  return s;
}
function cafe(){
  const planks = [640,690,750,820,900].map(y => '<line x1="0" y1="'+y+'" x2="1600" y2="'+y+'" stroke="#0e0c0a" stroke-width="2" opacity=".6"/>').join('')
    + [...Array(17)].map((_, i) => { const x = i*100; return '<line x1="'+(800+(x-800)*.6)+'" y1="600" x2="'+(800+(x-800)*1.8)+'" y2="900" stroke="#0e0c0a" stroke-width="1.5" opacity=".45"/>'; }).join('');
  const slats = [...Array(26)].map((_, i) => '<line x1="'+(497+i*24)+'" y1="508" x2="'+(497+i*24)+'" y2="716" stroke="#2a1f15" stroke-width="2" opacity=".55"/>').join('');
  const lamp = x => '<line x1="'+x+'" y1="0" x2="'+x+'" y2="70" stroke="#0c0b0a" stroke-width="2"/><path d="M'+(x-30)+' 96 Q'+x+' 58 '+(x+30)+' 96z" fill="#1c1a17"/>'
    + '<ellipse cx="'+x+'" cy="98" rx="26" ry="5" fill="#ffe0a6"/><ellipse cx="'+x+'" cy="120" rx="90" ry="40" fill="#ffd38a" opacity=".16" filter="url(#b18)"/>';
  // 모니터 속 작은 좌석 배치도
  const mini = '<rect x="700" y="260" width="280" height="18" fill="#1b2733"/><text x="708" y="273" fill="#9fb3c4" font-size="11" font-family="sans-serif">새벽서재 좌석 관리</text>'
    + [...Array(12)].map((_, k) => '<rect x="'+(712 + (k%4)*44)+'" y="'+(292 + (k/4|0)*34)+'" width="36" height="26" rx="3" fill="#1c2833" stroke="#2e3d4a"/>').join('')
    + [...Array(6)].map((_, i) => '<rect x="910" y="'+(288 + i*24)+'" width="58" height="19" rx="3" fill="'+(i === 3 ? '#8a5f1f' : '#1c2833')+'" stroke="'+(i === 3 ? '#e0a440' : '#2e3d4a')+'"/>'
      + '<text x="939" y="'+(301 + i*24)+'" fill="'+(i === 3 ? '#ffe2a8' : '#5f7486')+'" font-size="10" text-anchor="middle" font-family="sans-serif">'+(i+1)+'번</text>').join('')
    + '<rect x="712" y="398" width="168" height="26" rx="3" fill="#15202a"/><text x="720" y="415" fill="#e0a440" font-size="11" font-family="sans-serif">4번 1인실 · 입실 20:50</text>';
  return '<svg id="c7cafe" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">'
  + '<defs>'
  + '<linearGradient id="wl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#17140f"/><stop offset="1" stop-color="#2b251d"/></linearGradient>'
  + '<linearGradient id="fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a241d"/><stop offset="1" stop-color="#0d0b09"/></linearGradient>'
  + '<linearGradient id="fog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8d979c"/><stop offset=".55" stop-color="#5b656b"/><stop offset="1" stop-color="#262d32"/></linearGradient>'
  + '<linearGradient id="wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6e5438"/><stop offset="1" stop-color="#3a2a1b"/></linearGradient>'
  + '<linearGradient id="top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a8263"/><stop offset="1" stop-color="#6f5a42"/></linearGradient>'
  + '<linearGradient id="cond" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#e8eef0" stop-opacity=".28"/></linearGradient>'
  + '<linearGradient id="hallf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d2822"/><stop offset="1" stop-color="#4a4036"/></linearGradient>'
  + '<radialGradient id="scr" cx=".5" cy=".5" r=".7"><stop offset="0" stop-color="#9fc7ff" stop-opacity=".35"/><stop offset="1" stop-color="#9fc7ff" stop-opacity="0"/></radialGradient>'
  + '<filter id="b2"><feGaussianBlur stdDeviation="2"/></filter><filter id="b6"><feGaussianBlur stdDeviation="6"/></filter>'
  + '<filter id="b18" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18"/></filter>'
  + '<filter id="b30" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="30"/></filter>'
  + '<clipPath id="win"><rect x="52" y="122" width="406" height="426"/></clipPath>'
  + '</defs>'
  + '<style>.drift{animation:drift 26s ease-in-out infinite alternate}@keyframes drift{to{transform:translateX(90px)}}'
  + '.drift2{animation:drift 34s ease-in-out infinite alternate-reverse}.ring{animation:ring .12s linear infinite;transform-box:fill-box;transform-origin:center}@keyframes ring{50%{transform:translate(2px,-1px) rotate(1.5deg)}}'
  + '.led{animation:led 2s steps(2) infinite}@keyframes led{50%{opacity:.3}}.glint{animation:glint 3s ease-in-out infinite}@keyframes glint{50%{opacity:.4}}</style>'
  // 벽, 징두리 판자, 바닥
  + '<rect width="1600" height="600" fill="url(#wl)"/><rect y="470" width="1600" height="130" fill="#1d1812"/><line x1="0" y1="470" x2="1600" y2="470" stroke="#3a3026" stroke-width="4"/>'
  + '<rect y="600" width="1600" height="300" fill="url(#fl)"/>' + planks
  + '<ellipse cx="800" cy="760" rx="420" ry="50" fill="#ffd38a" opacity=".07" filter="url(#b18)"/>'
  // 창문과 안개 낀 거리
  + '<rect x="40" y="110" width="430" height="450" fill="#0c0b0a"/>'
  + '<g clip-path="url(#win)"><rect x="52" y="122" width="406" height="426" fill="url(#fog)"/>'
  + '<rect x="70" y="250" width="90" height="200" fill="#3d464c" opacity=".35" filter="url(#b6)"/><rect x="330" y="230" width="120" height="230" fill="#3d464c" opacity=".3" filter="url(#b6)"/>'
  + '<path d="M150 470 L150 210 Q150 196 166 196 L196 196" stroke="#2b3237" stroke-width="5" fill="none" opacity=".55"/><path d="M386 470 L386 236 Q386 222 370 222 L346 222" stroke="#2b3237" stroke-width="4" fill="none" opacity=".45"/>'
  + '<circle cx="196" cy="204" r="80" fill="#ffe2a8" opacity=".32" filter="url(#b30)"/><circle cx="196" cy="204" r="9" fill="#fff4d8"/>'
  + '<circle cx="346" cy="228" r="60" fill="#ffe2a8" opacity=".26" filter="url(#b30)"/><circle cx="346" cy="228" r="6" fill="#fff4d8" opacity=".9"/>'
  + '<rect x="52" y="470" width="406" height="80" fill="#1d2428"/><line x1="52" y1="470" x2="458" y2="470" stroke="#4a545a" stroke-width="2"/>'
  + '<ellipse cx="196" cy="510" rx="22" ry="44" fill="#ffd890" opacity=".28" filter="url(#b6)"/><ellipse cx="346" cy="506" rx="16" ry="34" fill="#ffd890" opacity=".22" filter="url(#b6)"/>'
  + '<g class="drift"><ellipse cx="160" cy="330" rx="200" ry="50" fill="#d8dee0" opacity=".22" filter="url(#b30)"/><ellipse cx="380" cy="430" rx="180" ry="40" fill="#d8dee0" opacity=".2" filter="url(#b30)"/></g>'
  + '<g class="drift2"><ellipse cx="260" cy="250" rx="220" ry="40" fill="#e4e9eb" opacity=".16" filter="url(#b30)"/></g>'
  + '<rect x="52" y="380" width="406" height="170" fill="url(#cond)"/>'
  + '<text transform="translate(255 168) scale(-1 1)" text-anchor="middle" fill="#f3d9a0" opacity=".45" font-size="34" font-family="Noto Serif KR,serif" font-weight="700" letter-spacing="6">새벽서재</text>'
  + '<text transform="translate(255 196) scale(-1 1)" text-anchor="middle" fill="#f3d9a0" opacity=".35" font-size="14" font-family="sans-serif" letter-spacing="4">24H 무인 스터디카페</text></g>'
  + '<rect x="40" y="110" width="430" height="450" fill="none" stroke="#2e261e" stroke-width="12"/><rect x="250" y="110" width="9" height="450" fill="#2e261e"/>'
  // 화분
  + '<path d="M70 600 L84 680 L136 680 L150 600z" fill="#3a3530"/><path d="M110 600 Q60 540 70 480 M110 600 Q120 520 160 470 M110 600 Q150 560 190 540 M110 600 Q80 560 40 550" stroke="#2f4a33" stroke-width="10" fill="none" stroke-linecap="round"/>'
  // 벽시계(디지털)
  + '<rect x="520" y="170" width="140" height="56" rx="6" fill="#0a0908" stroke="#2c241c" stroke-width="3"/>'
  + '<text id="c7wc" x="590" y="210" fill="#ff5a3c" font-size="34" font-family="monospace" font-weight="700" text-anchor="middle">23:40</text>'
  // 이용 수칙
  + '<rect x="1010" y="150" width="120" height="150" fill="#d9d2c2" opacity=".85"/><text x="1070" y="176" fill="#3a3128" font-size="15" font-weight="700" text-anchor="middle" font-family="sans-serif">이용 수칙</text>'
  + [200,222,244,266].map((y, i) => '<rect x="1024" y="'+y+'" width="'+[86,70,92,60][i]+'" height="6" fill="#7d7264" opacity=".7"/>').join('')
  // 펜던트 조명
  + lamp(640) + lamp(840) + lamp(1040)
  // 복도 입구
  + '<rect x="1162" y="124" width="426" height="482" fill="#0d0b09"/>'
  + '<polygon points="1170,130 1580,130 1410,320 1340,320" fill="#24201b"/>'
  + [[.15,1],[.45,.7],[.7,.5]].map(([f, o]) => { const y = 130 + 190*f, hw = 140*(1-f) + 20; return '<rect x="'+(1375-hw/2).toFixed(0)+'" y="'+y.toFixed(0)+'" width="'+hw.toFixed(0)+'" height="'+(10*(1-f)+3).toFixed(0)+'" fill="#f3ead8" opacity="'+(o*.6)+'"/>'; }).join('')
  + '<polygon points="1170,130 1340,320 1340,400 1170,600" fill="#3a332b"/><polygon points="1580,130 1410,320 1410,400 1580,600" fill="#352e27"/>'
  + '<polygon points="1170,600 1580,600 1410,400 1340,400" fill="url(#hallf)"/>'
  + '<rect x="1340" y="320" width="70" height="80" fill="#2c2722"/><rect id="c7exit" x="1358" y="342" width="34" height="58" fill="#3a3f3a" stroke="#1a1c1a" stroke-width="2"/>'
  + '<rect x="1352" y="326" width="46" height="12" rx="2" fill="#26d067"/><rect x="1352" y="326" width="46" height="12" rx="2" fill="#26d067" filter="url(#b6)" opacity=".8"/>'
  + '<text x="1375" y="336" fill="#eafff0" font-size="9" text-anchor="middle" font-family="sans-serif" font-weight="700">비상구</text>'
  + hallDoor(lwT, lwB, 1300, 1325, 5, false) + hallDoor(lwT, lwB, 1195, 1265, 3, false)
  + hallDoor(rwT, rwB, 1425, 1450, 6, false) + hallDoor(rwT, rwB, 1470, 1545, 4, true)
  + '<rect x="1162" y="124" width="426" height="482" fill="none" stroke="#3b3027" stroke-width="10"/>'
  // 복도 CCTV
  + '<g><rect x="1222" y="150" width="20" height="8" fill="#1c1a18"/><path d="M1212 158 h40 a20 20 0 0 1 -40 0z" fill="#2b2926"/><circle cx="1232" cy="168" r="7" fill="#0a0a0a"/><circle class="led" cx="1246" cy="163" r="3" fill="#ff3030"/></g>'
  // 카운터
  + '<polygon points="500,480 1090,480 1110,506 480,506" fill="url(#top)"/>'
  + '<rect x="485" y="506" width="620" height="214" fill="url(#wd)"/>' + slats
  + '<rect x="485" y="506" width="620" height="8" fill="#2a1f15" opacity=".6"/><rect x="485" y="714" width="620" height="8" fill="#120d09"/>'
  + '<ellipse cx="840" cy="488" rx="190" ry="14" fill="#9fc7ff" opacity=".12" filter="url(#b6)"/>'
  // 모니터
  + '<rect x="832" y="444" width="16" height="40" fill="#1a1b1d"/><ellipse cx="840" cy="486" rx="44" ry="6" fill="#1a1b1d"/>'
  + '<rect x="690" y="250" width="300" height="196" rx="8" fill="#0b0c0e"/><rect x="700" y="260" width="280" height="176" fill="#0f1a22"/>' + mini
  + '<rect x="700" y="260" width="280" height="176" fill="url(#scr)"/>'
  // 키보드, 마우스
  + '<polygon points="752,488 930,488 940,502 742,502" fill="#1c1d20"/>' + [...Array(14)].map((_, i) => '<rect x="'+(758+i*12)+'" y="492" width="8" height="3" fill="#36383c"/>').join('')
  + '<path d="M960 494 Q962 484 976 486 Q988 490 984 498 Q976 504 964 500z" fill="#26282b"/><path d="M976 486 Q990 470 1000 476" stroke="#1a1b1d" stroke-width="2" fill="none"/>'
  // 탁상 전화
  + '<g id="c7tel"><polygon points="522,494 638,494 630,456 530,456" fill="#1f2023"/><path d="M526 452 Q530 434 548 436 L612 436 Q630 434 634 452 L626 458 L534 458z" fill="#2c2d31"/>'
  + '<rect x="560" y="466" width="40" height="10" fill="#5fa86a" opacity=".55"/>' + [...Array(6)].map((_, i) => '<rect x="'+(548+(i%3)*22)+'" y="'+(480+(i/3|0)*7)+'" width="14" height="4" fill="#45474c"/>').join('') + '</g>'
  // 엎어 둔 휴대폰
  + '<polygon points="656,490 708,488 712,498 652,500" fill="#202226"/>'
  // 포스기와 말려 나온 영수증
  + '<rect x="1010" y="440" width="92" height="48" rx="6" fill="#2a2c2f"/><rect x="1022" y="436" width="66" height="8" rx="2" fill="#111"/>'
  + '<path id="c7rp" d="M1030 438 L1080 438 L1082 410 Q1086 386 1066 382 L1040 384 Q1026 392 1030 410z" fill="#f1eee6"/>'
  + '<path d="M1040 416 L1074 416 M1040 424 L1068 424 M1040 408 L1072 408" stroke="#8b877d" stroke-width="2"/>'
  + '<circle class="glint" cx="1094" cy="476" r="3" fill="#6dffb0"/>'
  // 민트 캔디 (나중에 나타남)
  + '<g id="c7mint" style="display:none"><ellipse cx="1132" cy="662" rx="14" ry="5" fill="#000" opacity=".5"/><ellipse cx="1130" cy="655" rx="12" ry="7" fill="#f4f6f2"/>'
  + '<ellipse cx="1126" cy="652" rx="4" ry="2" fill="#fff"/><path d="M1121 657 Q1130 661 1139 656" stroke="#b9d8cf" stroke-width="1.5" fill="none"/><ellipse cx="1130" cy="656" rx="30" ry="14" fill="#fff" opacity=".05" filter="url(#b6)"/></g>'
  + '</svg>';
}

/* ───────── 4번 1인실 문 유리 너머 ───────── */
function room(){
  const books = [[392,'#5a3a2e',18],[412,'#2f4a5a',24],[438,'#6b5a35',14],[454,'#3d3d52',22],[480,'#7a4a3a',16],[498,'#2e4a3a',26],[530,'#59503f',18],[552,'#3a2e44',20]]
    .map(([x, c, w]) => '<rect x="'+x+'" y="'+(182 + (w%3)*4)+'" width="'+w+'" height="'+(48 - (w%3)*4)+'" fill="'+c+'"/>').join('');
  const btn = (cx, cy) => '<circle cx="'+cx+'" cy="'+cy+'" r="11" fill="#2b2e32" stroke="#15171a" stroke-width="2"/><path d="M'+(cx-4)+' '+(cy-4)+' L'+(cx+4)+' '+(cy+4)+' M'+(cx+4)+' '+(cy-4)+' L'+(cx-4)+' '+(cy+4)+'" stroke="#0a0a0b" stroke-width="2.4"/>';
  return '<svg id="c7room" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">'
  + '<defs>'
  + '<linearGradient id="dr" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a2019"/><stop offset=".5" stop-color="#3a2d22"/><stop offset="1" stop-color="#241b15"/></linearGradient>'
  + '<radialGradient id="lg" cx=".82" cy=".4" r=".7"><stop offset="0" stop-color="#7a6040"/><stop offset=".5" stop-color="#3a3024"/><stop offset="1" stop-color="#1a1611"/></radialGradient>'
  + '<linearGradient id="sh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8f969d"/><stop offset=".55" stop-color="#d6d9dc"/><stop offset="1" stop-color="#e8e3d8"/></linearGradient>'
  + '<linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe2a8" stop-opacity=".35"/><stop offset="1" stop-color="#ffe2a8" stop-opacity=".02"/></linearGradient>'
  + '<linearGradient id="refl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity=".06"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></linearGradient>'
  + '<filter id="b3"><feGaussianBlur stdDeviation="3"/></filter><filter id="b20" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="20"/></filter>'
  + '<clipPath id="gl"><rect x="340" y="100" width="920" height="580"/></clipPath>'
  + '</defs>'
  + '<style>.br{animation:br 4.2s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 100%}@keyframes br{50%{transform:scale(1.012,1.018)}}</style>'
  + '<rect width="1600" height="900" fill="url(#dr)"/>'
  + [...Array(9)].map((_, i) => '<line x1="'+(40+i*190)+'" y1="0" x2="'+(60+i*190)+'" y2="900" stroke="#1a130e" stroke-width="2" opacity=".5"/>').join('')
  + '<g clip-path="url(#gl)">'
  + '<rect x="340" y="100" width="920" height="580" fill="url(#lg)"/>'
  + '<rect x="380" y="232" width="520" height="10" fill="#4a3c2c"/>' + books
  + '<rect x="700" y="150" width="120" height="70" fill="#d8cfbf" opacity=".25"/>'
  // 책상
  + '<polygon points="340,430 1260,430 1260,482 340,482" fill="#5d4c3a"/><line x1="340" y1="431" x2="1260" y2="431" stroke="#8a7458" stroke-width="3"/>'
  // 스탠드 불빛
  + '<polygon points="1080,300 1140,300 1230,458 970,458" fill="url(#cone)"/>'
  + '<ellipse cx="1110" cy="440" rx="160" ry="22" fill="#ffd890" opacity=".25" filter="url(#b20)"/>'
  + '<ellipse cx="1150" cy="452" rx="34" ry="8" fill="#1b1a18"/><path d="M1150 450 L1176 336 L1116 296" stroke="#1b1a18" stroke-width="7" fill="none" stroke-linecap="round"/>'
  + '<path d="M1078 306 L1100 278 L1150 292 L1142 316z" fill="#222"/><ellipse cx="1110" cy="310" rx="34" ry="8" fill="#fff0c8"/>'
  // 책상 위: 서류, 메모지, 종이컵, 휴대폰
  + '<polygon points="430,440 548,436 556,456 424,460" fill="#e9e4d8"/><polygon points="434,436 544,432 550,446 428,450" fill="#f3efe5"/>'
  + '<polygon points="512,452 640,446 652,478 506,484" fill="#f6f0c8"/>'
  + '<path d="M522 462 q10 -3 22 0 t22 -1 M520 472 q14 -4 26 -1" stroke="#2a3a6a" stroke-width="2" fill="none" opacity=".7"/>'
  + '<path d="M1012 400 L1044 400 L1040 444 L1016 444z" fill="#e8e2d4"/><rect x="1012" y="410" width="32" height="10" fill="#7a5a3a"/>'
  + '<rect x="1100" y="446" width="72" height="16" rx="4" fill="#111316"/><circle cx="1166" cy="454" r="2" fill="#6dffb0"/><path d="M1172 456 Q1220 470 1262 468" stroke="#d8d8d8" stroke-width="3" fill="none"/>'
  // 엎드려 자는 남자(뒷모습)
  + '<g class="br">'
  + '<path d="M690 470 Q694 424 760 418 L840 418 Q906 424 910 470 L928 680 L672 680z" fill="url(#sh)"/>'
  + '<path d="M800 430 L800 660" stroke="#8a9097" stroke-width="3" opacity=".5"/><path d="M730 470 Q760 520 740 600 M870 470 Q840 520 860 600" stroke="#9aa0a6" stroke-width="3" fill="none" opacity=".5"/>'
  + '<path d="M778 428 Q800 440 822 428 L818 418 L782 418z" fill="#eef0f2"/>'
  + '<circle cx="800" cy="404" r="44" fill="#1b1612"/><path d="M760 392 Q800 356 840 392 Q824 372 800 370 Q776 372 760 392z" fill="#0d0a08"/>'
  + '<path d="M766 410 q34 -14 68 0" stroke="#2a221b" stroke-width="3" fill="none"/>'
  // 왼팔(화면 왼쪽): 펜을 쥔 손
  + '<path d="M712 452 Q650 468 616 478 Q596 470 590 458" stroke="#cfd3d7" stroke-width="34" fill="none" stroke-linecap="round"/>'
  + '<rect x="596" y="448" width="22" height="22" rx="5" fill="#eef0f2" transform="rotate(20 607 459)"/>'
  + '<ellipse cx="580" cy="456" rx="20" ry="14" fill="#c49a7e"/><path d="M548 474 L604 434" stroke="#1d3c7a" stroke-width="6" stroke-linecap="round"/><path d="M548 474 L554 470" stroke="#ddd" stroke-width="5"/>'
  + '<ellipse cx="570" cy="452" rx="10" ry="7" fill="#b88d72"/>'
  // 오른팔(화면 오른쪽): 시계 찬 손목
  + '<path d="M888 452 Q950 468 984 478 Q1004 470 1010 458" stroke="#cfd3d7" stroke-width="34" fill="none" stroke-linecap="round"/>'
  + '<ellipse cx="1022" cy="456" rx="21" ry="14" fill="#c49a7e"/>'
  + '<rect x="986" y="448" width="12" height="26" rx="3" fill="#9aa3a8" transform="rotate(-18 992 461)"/><circle cx="993" cy="460" r="10" fill="#dfe4e7" stroke="#8a9398" stroke-width="2.5"/><circle cx="993" cy="460" r="6.5" fill="#f4f2ea"/>'
  + '<path d="M997 463 L1000 465" stroke="#fff" stroke-width="1.2"/>'
  + '</g>'
  // 의자 등받이와 걸쳐 둔 회색 코트
  + '<path d="M640 540 Q800 500 960 540 L966 690 L634 690z" fill="#1d2024"/>'
  + '<path d="M632 536 Q800 500 968 536 L980 690 L620 690z" fill="#6a7077" stroke="#3a3f45" stroke-width="3"/>'
  + '<path d="M632 536 Q800 500 968 536 L962 556 Q800 524 638 556z" fill="#5a6066"/>'
  + '<path d="M760 534 L800 600 L840 534" fill="none" stroke="#4a5056" stroke-width="4"/><path d="M720 545 L800 640 L880 545" fill="none" stroke="#50565c" stroke-width="3" opacity=".7"/>'
  + btn(750, 590) + btn(850, 590) + btn(750, 640) + btn(850, 640)
  + '<path d="M626 668 L974 668" stroke="#555b61" stroke-width="10"/>'
  // 유리에 비친 복도빛과 지아의 옆모습
  + '<rect x="340" y="100" width="920" height="580" fill="url(#refl)"/>'
  + '<path d="M410 680 Q404 560 440 520 Q430 470 456 440 Q490 420 512 450 Q520 480 506 512 Q548 540 552 680z" fill="#cfd8de" opacity=".05"/>'
  + '</g>'
  + '<rect x="340" y="100" width="920" height="580" fill="none" stroke="#120d09" stroke-width="16"/><rect x="340" y="100" width="920" height="40" fill="#e9eef2" opacity=".07"/>'
  // 문 번호판과 손잡이
  + '<rect x="1290" y="350" width="70" height="56" rx="6" fill="#c9b994"/><text x="1325" y="389" fill="#2a2016" font-size="30" font-weight="700" text-anchor="middle" font-family="sans-serif">4</text>'
  + '<rect x="1300" y="470" width="58" height="16" rx="8" fill="#a89a80"/><circle cx="1306" cy="478" r="12" fill="#8c806a"/>'
  + '</svg>';
}

/* ───────── 주머니 가까이 ───────── */
function pocket(){
  return '<svg id="c7pocket" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs>'
  + '<pattern id="tw" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="14" height="14" fill="#6b7178"/><rect width="14" height="5" fill="#626870"/></pattern>'
  + '<linearGradient id="cs" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".3" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>'
  + '<linearGradient id="sk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2bfa4"/><stop offset="1" stop-color="#a87d63"/></linearGradient>'
  + '<filter id="b12" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="12"/></filter><filter id="b4"><feGaussianBlur stdDeviation="4"/></filter></defs>'
  + '<style>#c7hand{transition:transform 1.6s cubic-bezier(.4,.1,.2,1)}</style>'
  + '<rect width="1600" height="900" fill="#100d0a"/>'
  + [[160,160,60,'#ffd38a'],[360,90,40,'#ffcf8a'],[240,420,30,'#9fc7ff'],[120,640,50,'#ffd38a']].map(([x, y, r, c]) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" opacity=".35" filter="url(#b12)"/>').join('')
  // 코트 옆면
  + '<path d="M560 0 L1600 0 L1600 900 L520 900 Q600 600 560 0z" fill="url(#tw)"/>'
  + '<path d="M560 0 L1600 0 L1600 900 L520 900 Q600 600 560 0z" fill="url(#cs)"/>'
  + '<path d="M600 210 L1600 170" stroke="#4e545a" stroke-width="40"/><path d="M600 192 L1600 152 M600 228 L1600 188" stroke="#7c838a" stroke-width="2" stroke-dasharray="8 6"/>'
  // 주머니 덮개와 입구
  + '<path d="M860 440 L1170 388 L1180 400 L868 454z" fill="#1c1f23"/>'
  + '<path d="M846 420 L1162 366 L1178 392 L862 446z" fill="#747a81" stroke="#4a4f55" stroke-width="3"/>'
  + '<path d="M856 428 L1160 376" stroke="#9aa0a6" stroke-width="2" stroke-dasharray="7 6"/>'
  + '<g id="c7tip" style="display:none"><polygon points="1010,420 1052,412 1056,430 1014,438" fill="#f1eee6"/><path d="M1018 424 L1046 419" stroke="#8b877d" stroke-width="2"/></g>'
  // 지아의 손과 영수증
  + '<g id="c7hand"><path d="M0 900 L0 640 Q160 600 340 650 L420 700 L380 900z" fill="#3b2f3f"/>'
  + '<path d="M340 650 Q430 600 520 610 Q560 618 560 640 Q540 660 480 668 L520 690 Q530 712 500 716 L420 704z" fill="url(#sk)"/>'
  + '<g id="c7slip"><polygon points="470,572 600,550 610,612 480,634" fill="#f1eee6"/><path d="M490 588 L584 572 M492 602 L570 589 M494 616 L590 600" stroke="#8b877d" stroke-width="3"/>'
  + '<path d="M500 590 q10 -8 20 0 t20 -4" stroke="#24316e" stroke-width="2" fill="none" opacity=".4"/></g>'
  + '<path d="M470 612 Q520 598 560 618 Q548 640 500 640z" fill="url(#sk)"/></g>'
  + '<rect width="1600" height="900" fill="#000" opacity=".15"/>'
  + '</svg>';
}

/* ───────── 안개 낀 새벽 거리 (끝 장면) ───────── */
function street(){
  const lamps = [[-1,0],[1,0],[-1,1],[1,1],[-1,2],[1,2],[-1,3],[1,3]].map(([s, i]) => {
    const k = [1,.6,.38,.24][i], x = 800 + s*(560*k + 40), y = 470 - 300*k, h = 420*k;
    return '<path d="M'+x+' '+(y+h)+' L'+x+' '+y+' L'+(x - s*40*k)+' '+y+'" stroke="#2a3034" stroke-width="'+(8*k+1)+'" fill="none" opacity="'+(.75 - i*.15)+'"/>'
      + '<circle cx="'+(x - s*40*k)+'" cy="'+(y+6*k)+'" r="'+(120*k)+'" fill="#ffe2a8" opacity="'+(.3 - i*.05)+'" filter="url(#f30)"/><circle cx="'+(x - s*40*k)+'" cy="'+(y+6*k)+'" r="'+(10*k+2)+'" fill="#fff4d8" opacity="'+(.95 - i*.2)+'"/>'
      + '<ellipse cx="'+(x - s*40*k)+'" cy="'+(470 + 300*k*.9)+'" rx="'+(30*k+4)+'" ry="'+(110*k)+'" fill="#ffd890" opacity="'+(.2 - i*.04)+'" filter="url(#f8)"/>';
  }).join('');
  return '<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs>'
  + '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d878d"/><stop offset=".52" stop-color="#9ba4a8"/><stop offset=".53" stop-color="#3c4448"/><stop offset="1" stop-color="#14181b"/></linearGradient>'
  + '<linearGradient id="ct" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5f666d"/><stop offset="1" stop-color="#42484e"/></linearGradient>'
  + '<filter id="f30" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="30"/></filter><filter id="f8"><feGaussianBlur stdDeviation="8"/></filter>'
  + '<filter id="f40" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="40"/></filter></defs>'
  + '<style>.wk{animation:wk 18s cubic-bezier(.3,0,.6,1) .4s forwards}@keyframes wk{from{transform:translate(820px,800px) scale(1)}to{transform:translate(800px,540px) scale(.36);opacity:.25}}'
  + '.dr{animation:dr 22s ease-in-out infinite alternate}@keyframes dr{to{transform:translateX(-120px)}}</style>'
  + '<rect width="1600" height="900" fill="url(#sky)"/>'
  + '<polygon points="0,120 520,330 520,480 0,560" fill="#4b5359" opacity=".55"/><polygon points="1600,90 1080,320 1080,480 1600,580" fill="#485056" opacity=".5"/>'
  + '<polygon points="0,560 520,480 760,470 840,470 1080,480 1600,580 1600,900 0,900" fill="#20262a"/>'
  + '<path d="M800 476 L800 900" stroke="#c9c4b4" stroke-width="6" stroke-dasharray="30 40" opacity=".18"/>'
  + lamps
  + '<g class="dr"><ellipse cx="800" cy="460" rx="900" ry="90" fill="#cdd3d6" opacity=".35" filter="url(#f40)"/><ellipse cx="500" cy="600" rx="600" ry="60" fill="#cdd3d6" opacity=".18" filter="url(#f40)"/></g>'
  // 걸어가는 남자(뒷모습), 주머니에 하얀 종이 귀퉁이
  + '<g class="wk" style="transform:translate(820px,800px)">'
  + '<ellipse cx="0" cy="0" rx="60" ry="10" fill="#000" opacity=".35"/>'
  + '<path d="M-24 0 L-20 -120 L20 -120 L24 0 L10 0 L4 -96 L-4 -96 L-10 0z" fill="#16191c"/>'
  + '<path d="M-58 -80 Q-64 -230 -46 -286 Q0 -306 46 -286 Q64 -230 58 -80 L36 -70 L-36 -70z" fill="url(#ct)" stroke="#2e3338" stroke-width="2"/>'
  + '<path d="M-50 -180 L50 -180" stroke="#4a5056" stroke-width="8"/><path d="M0 -290 L0 -84" stroke="#3e444a" stroke-width="2"/>'
  + '<path d="M-46 -276 Q-64 -200 -56 -150" stroke="#5a6067" stroke-width="20" fill="none" stroke-linecap="round"/><path d="M46 -276 Q66 -200 60 -150" stroke="#5a6067" stroke-width="20" fill="none" stroke-linecap="round"/>'
  + '<path d="M20 -150 L50 -156" stroke="#383d42" stroke-width="4"/><polygon points="28,-158 42,-161 44,-150 30,-147" fill="#f1eee6"/>'
  + '<path d="M-20 -300 Q0 -312 20 -300 L18 -290 L-18 -290z" fill="#4f555b"/><circle cx="0" cy="-322" r="26" fill="#14110f"/>'
  + '</g>'
  + '<ellipse cx="800" cy="520" rx="700" ry="70" fill="#cdd3d6" opacity=".22" filter="url(#f40)"/>'
  // 앞쪽: 카페 창틀과 김 서림
  + '<rect x="0" y="0" width="70" height="900" fill="#0c0a08"/><rect x="0" y="860" width="1600" height="40" fill="#0c0a08"/>'
  + '<rect x="70" y="700" width="1530" height="160" fill="#e8eef0" opacity=".08"/>'
  + '</svg>';
}

/* ───────── 좌석 관리 화면: 커서가 혼자 움직인다 ───────── */
function seatSVG(){
  const rooms = [...Array(6)].map((_, i) => { const y = 70 + i*72, on = i === 3;
    return '<rect id="c7r'+(i+1)+'" x="470" y="'+y+'" width="120" height="62" rx="6" fill="'+(on ? '#5a3f16' : '#16212b')+'" stroke="'+(on ? '#e0a440' : '#2b3a47')+'" stroke-width="2"/>'
      + '<text x="482" y="'+(y+26)+'" fill="'+(on ? '#ffe2a8' : '#7d93a6')+'" font-size="17" font-weight="700" font-family="sans-serif">'+(i+1)+'번 1인실</text>'
      + '<text '+(on ? 'id="c7r4t" ' : '')+'x="482" y="'+(y+50)+'" fill="'+(on ? '#e0a440' : '#4d6274')+'" font-size="14" font-family="sans-serif">'+(on ? '입실 20:50' : '빈 방')+'</text>'; }).join('');
  const seats = [...Array(12)].map((_, k) => { const x = 50 + (k%4)*98, y = 80 + (k/4|0)*84;
    return '<rect x="'+x+'" y="'+y+'" width="80" height="62" rx="6" fill="#16212b" stroke="#2b3a47" stroke-width="2"/><text x="'+(x+40)+'" y="'+(y+38)+'" fill="#4d6274" font-size="15" text-anchor="middle" font-family="sans-serif">A'+String(k+1).padStart(2,'0')+'</text>'; }).join('');
  return '<svg viewBox="0 0 960 540" style="'+SV+'" xmlns="http://www.w3.org/2000/svg">'
  + '<style>.c7bl{animation:c7bl 1s steps(2) infinite}@keyframes c7bl{50%{opacity:.25}}</style>'
  + '<rect width="960" height="540" fill="#0e141a"/><rect width="960" height="40" fill="#1b2733"/>'
  + '<text x="18" y="26" fill="#cfe0ee" font-size="17" font-weight="700" font-family="sans-serif">새벽서재 좌석 관리</text><text x="200" y="26" fill="#6d8396" font-size="13" font-family="sans-serif">야간 관리 모드</text>'
  + '<g id="c7badge" style="display:none"><rect x="640" y="8" width="170" height="24" rx="12" fill="#5a1414"/><circle class="c7bl" cx="658" cy="20" r="5" fill="#ff4a4a"/><text id="c7badgeT" x="670" y="25" fill="#ffd0d0" font-size="13" font-family="sans-serif">원격 제어 중</text></g>'
  + '<text x="940" y="26" fill="#6d8396" font-size="16" text-anchor="end" font-family="sans-serif">— ▢ ✕</text>'
  + '<rect x="30" y="60" width="580" height="460" rx="8" fill="none" stroke="#22303c" stroke-width="2"/>' + seats + rooms
  + '<rect x="50" y="340" width="170" height="56" rx="6" fill="#121b23" stroke="#22303c"/><text x="135" y="374" fill="#4d6274" font-size="15" text-anchor="middle" font-family="sans-serif">키오스크</text>'
  + '<rect x="240" y="340" width="200" height="56" rx="6" fill="#121b23" stroke="#22303c"/><text x="340" y="374" fill="#4d6274" font-size="15" text-anchor="middle" font-family="sans-serif">카운터</text>'
  + '<rect x="50" y="412" width="390" height="90" rx="6" fill="#121b23" stroke="#22303c"/><text x="245" y="462" fill="#4d6274" font-size="15" text-anchor="middle" font-family="sans-serif">라운지</text>'
  // 오른쪽: 선택한 좌석
  + '<rect x="630" y="60" width="310" height="460" rx="8" fill="#131c24" stroke="#22303c" stroke-width="2"/>'
  + '<text x="650" y="96" fill="#7d93a6" font-size="14" font-family="sans-serif">선택한 좌석</text><text x="650" y="132" fill="#ffe2a8" font-size="28" font-weight="700" font-family="sans-serif">4번 1인실</text>'
  + '<text x="650" y="176" fill="#7d93a6" font-size="15" font-family="sans-serif">상태</text><text x="760" y="176" fill="#cfe0ee" font-size="15" font-family="sans-serif">이용 중</text>'
  + '<text x="650" y="225" fill="#7d93a6" font-size="15" font-family="sans-serif">입실</text>'
  + '<rect id="c7fld" x="752" y="200" width="160" height="38" rx="4" fill="#0b1116" stroke="#2b3a47" stroke-width="2"/><rect id="c7sel" x="760" y="207" width="62" height="24" fill="#2f6fd1" opacity=".75" style="display:none"/>'
  + '<text id="c7in" x="764" y="226" fill="#e9eef2" font-size="20" font-family="monospace">20:50</text>'
  + '<text x="650" y="272" fill="#7d93a6" font-size="15" font-family="sans-serif">이용권</text><text x="760" y="272" fill="#cfe0ee" font-size="15" font-family="sans-serif">3시간 정액</text>'
  + '<rect x="680" y="300" width="100" height="40" rx="6" fill="#22303c"/><text x="730" y="326" fill="#cfe0ee" font-size="16" text-anchor="middle" font-family="sans-serif">수정</text>'
  + '<rect id="c7save" x="800" y="300" width="100" height="40" rx="6" fill="#22303c"/><text x="850" y="326" fill="#cfe0ee" font-size="16" text-anchor="middle" font-family="sans-serif">저장</text>'
  + '<g id="c7ok" style="display:none"><rect x="650" y="456" width="270" height="44" rx="8" fill="#1d3a2a"/><text x="785" y="484" fill="#9be2b4" font-size="16" text-anchor="middle" font-family="sans-serif">✓ 저장되었습니다</text></g>'
  + '<g id="c7cur"><path d="M0 0 L0 26 L7 20 L12 32 L17 30 L12 18 L21 18z" fill="#fff" stroke="#000" stroke-width="1.6" stroke-linejoin="round"/></g>'
  + '</svg>';
}
function seatPanel(){
  return new Promise(res => {
    const box = document.createElement('div'); box.className = 'tab wide';
    box.innerHTML = '<div style="color:#9aa7b1;font-size:clamp(12px,1.3cqw,16px)">카운터 PC · 좌석 관리</div>' + seatSVG()
      + '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div id="c7sm" style="flex:1 1 14em;color:#cfd8de;font-size:clamp(13px,1.4cqw,18px);min-height:1.5em">마우스에 손을 뻗는다.</div>'
      + '<button type="button" id="c7grab" class="choice" style="flex:0 0 auto">마우스를 붙잡는다</button><button type="button" id="c7sd" class="choice act" style="flex:0 0 auto" hidden>복도 CCTV를 연다</button></div>';
    const close = panel(box), $q = s => box.querySelector(s), msg = $q('#c7sm');
    const cur = $q('#c7cur'); let p = [430, 300];
    const put = () => cur.setAttribute('transform', 'translate('+p[0].toFixed(1)+' '+p[1].toFixed(1)+')'); put();
    const mv = (to, ms) => new Promise(r => { const from = [...p], t0 = performance.now();
      (function step(now){ const k = Math.min(1, (now - t0)/ms), e = k < .5 ? 2*k*k : 1 - Math.pow(-2*k + 2, 2)/2, wob = Math.sin(k*Math.PI)*8;
        p = [from[0] + (to[0]-from[0])*e + wob*.4, from[1] + (to[1]-from[1])*e - wob*.3]; put();
        if (k < 1) requestAnimationFrame(step); else { p = [...to]; put(); r(); } })(t0); });
    const grabs = ['마우스를 움켜쥐어도 커서가 말을 듣지 않는다.', '손을 떼도, 흔들어도 그대로다. 커서는 제 갈 길을 간다.', '케이블을 뽑을까? …손이 굳어 움직이지 않는다.'];
    let gi = 0;
    $q('#c7grab').onclick = () => { S7.click(); msg.textContent = grabs[gi++ % grabs.length]; };
    $q('#c7grab').focus({preventScroll:true});
    const setIn = v => { $q('#c7in').textContent = v; };
    (async () => {
      await wait(1400);
      msg.textContent = '…손이 닿기도 전에 커서가 움직인다.'; show('c7badge'); loopStart('c7eerie', S7.eerie, .5, 1.2);
      await mv([470, 250], 500); await mv([440, 282], 350); await wait(300);
      await mv([528, 322], 900); S7.click(); $q('#c7r4').setAttribute('stroke', '#fff');
      msg.textContent = '커서가 4번 1인실을 누른다.';
      await wait(500); await mv([800, 224], 800); S7.click(); await wait(140); S7.click(); show('c7sel');
      msg.textContent = '입실 시각 칸. 20:50이 파랗게 선택된다.';
      await wait(500); hide('c7sel');
      for (const v of ['20:5', '20:', '20', '2', '']){ await wait(260); S7.key(); setIn(v); }
      msg.textContent = '지운다. 그리고 쓴다.';
      for (const v of ['0', '00', '00:', '00:1', '00:15']){ await wait(240); S7.key(); setIn(v); }
      await wait(500); await mv([848, 324], 700); S7.click(); $q('#c7save').setAttribute('fill', '#2f6fd1'); show('c7ok');
      $q('#c7r4t').textContent = '입실 00:15';
      msg.textContent = '저장. 4번 1인실 입실 00:15.';
      await wait(1400); await mv([930, 22], 900);
      $q('#c7badgeT').textContent = '원격 세션 종료'; $q('#c7badge rect').setAttribute('fill', '#2a2f35'); loopStop('c7eerie', 2);
      cur.style.display = 'none'; hide('c7ok');
      msg.textContent = '커서가 사라졌다. 화면은 아무 일 없었다는 듯 조용하다.';
      $q('#c7grab').hidden = true; const d = $q('#c7sd'); d.hidden = false; d.focus({preventScroll:true});
    })();
    $q('#c7sd').onclick = () => { loopStop('c7eerie', .5); close(); res(); };
  });
}

/* ───────── 복도 CCTV (23:43:00~23:47:00, 240초) ───────── */
const HW = 640, HH = 360;
const cRT = x => 120 - (x-360)*120/280, cRB = x => 190 + (x-360)*170/280;
const cLT = x => 120 - (280-x)*120/280, cLB = x => 190 + (280-x)*170/280;
function hallState(t){
  let M = null;
  if (t >= 90 && t < 164){
    const far = [322, 194], stop = [462, 292]; let pp, lean = 0;
    if (t < 118) pp = lerp(far, stop, seg(t, 90, 118));
    else if (t < 136){ pp = stop; lean = Math.min(1, (t - 118)/3, (136 - t)/3); }
    else pp = lerp(stop, far, seg(t, 136, 162));
    M = { p:pp, lean };
  }
  return { M, exitOpen: (t >= 87 && t < 93) || (t >= 159 && t < 166) };
}
function drawHall(x, t){
  const s = hallState(t);
  x.fillStyle = '#141618'; x.fillRect(0, 0, HW, HH);
  const poly = (pts, c) => { x.fillStyle = c; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); };
  poly([[0,0],[640,0],[360,120],[280,120]], '#2a2d30');
  poly([[0,0],[280,120],[280,190],[0,360]], '#3a3d40'); poly([[640,0],[360,120],[360,190],[640,360]], '#35383b');
  poly([[0,360],[640,360],[360,190],[280,190]], '#2e3133');
  // 천장 조명과 바닥 반사
  [[.2,1],[.5,.8],[.75,.6]].forEach(([f, o]) => { const y = 120*f, hw = 200*(1-f) + 20; x.fillStyle = 'rgba(240,236,220,'+(o*.8)+')'; x.fillRect(320 - hw/2, y, hw, 8*(1-f) + 2);
    x.fillStyle = 'rgba(240,236,220,'+(o*.08)+')'; x.beginPath(); x.ellipse(320, 360 - (360-190)*f*.9, hw*.7, 10*(1-f) + 3, 0, 0, 7); x.fill(); });
  // 끝 벽과 비상구
  x.fillStyle = '#45484a'; x.fillRect(280, 120, 80, 70);
  x.fillStyle = s.exitOpen ? '#8a8f8c' : '#2f3330'; x.fillRect(302, 138, 36, 52);
  x.fillStyle = '#5fe08f'; x.fillRect(304, 124, 32, 9);
  // 문들
  const door = (T, B, x1, x2, n, lit) => { const y = (xx, f) => T(xx) + (B(xx) - T(xx))*f;
    poly([[x1, y(x1,.2)],[x2, y(x2,.2)],[x2, y(x2,1)],[x1, y(x1,1)]], '#24272a');
    const xa = x1 + (x2-x1)*.3, xb = x1 + (x2-x1)*.7;
    poly([[xa, y(xa,.3)],[xb, y(xb,.3)],[xb, y(xb,.52)],[xa, y(xa,.52)]], lit ? '#d8c9a8' : '#101213');
    if (lit){ x.strokeStyle = '#e8dcc0'; x.lineWidth = 2; x.beginPath(); x.moveTo(x1, y(x1,.99)); x.lineTo(x2, y(x2,.99)); x.stroke(); }
    x.fillStyle = '#bfc4c6'; x.font = 'bold ' + Math.round((B((x1+x2)/2) - T((x1+x2)/2))*.06 + 6) + 'px sans-serif'; x.textAlign = 'center'; x.fillText(n, (x1+x2)/2, y((x1+x2)/2, .27)); x.textAlign = 'left'; };
  door(cLT, cLB, 222, 252, '5', false); door(cLT, cLB, 90, 170, '3', false); door(cRT, cRB, 388, 418, '6', false); door(cRT, cRB, 470, 548, '4', true);
  // 사람: 검은 긴 코트, 모자 없음, 고개 숙임
  if (s.M){
    const [px, py] = s.M.p, k = .35 + (py - 194)/(292 - 194)*.65, L = s.M.lean;
    x.save(); x.translate(px, py); x.scale(k, k);
    x.fillStyle = 'rgba(0,0,0,.4)'; x.beginPath(); x.ellipse(0, 0, 26, 7, 0, 0, 7); x.fill();
    x.fillStyle = '#0f1012'; x.fillRect(-12, -40, 10, 40); x.fillRect(3, -40, 10, 40);
    x.fillStyle = '#16181b'; x.beginPath(); x.moveTo(-22, -22); x.lineTo(-18, -66); x.lineTo(18, -66); x.lineTo(22, -22); x.closePath(); x.fill();
    x.translate(0, -64); x.rotate(L*.55);
    x.fillStyle = '#16181b'; x.beginPath(); x.moveTo(-19, 4); x.lineTo(-17, -44); x.quadraticCurveTo(0, -52, 17, -44); x.lineTo(19, 4); x.closePath(); x.fill();
    x.fillStyle = '#0c0c0d'; x.beginPath(); x.arc(L*4, -58 + L*4, 11, 0, 7); x.fill();
    x.restore();
  }
  // 감시카메라 질감
  const img = x.getImageData(0, 0, HW, HH), d = img.data;
  for (let i = 0; i < d.length; i += 4){ const l = d[i]*.3 + d[i+1]*.59 + d[i+2]*.11, n = (Math.random() - .5)*28;
    d[i] = l*.78 + d[i]*.22 + n; d[i+1] = l*.82 + d[i+1]*.18 + n; d[i+2] = l*.78 + d[i+2]*.22 + n; }
  x.putImageData(img, 0, 0);
  x.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < HH; y += 3) x.fillRect(0, y, HW, 1);
  if (Math.random() < .05){ x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(0, Math.random()*HH, HW, 2 + Math.random()*6); }
  const tot = 43*60 + Math.floor(t), p2 = n => String(n).padStart(2, '0');
  x.font = 'bold 15px monospace'; x.fillStyle = '#f2f2f2'; x.shadowColor = '#000'; x.shadowBlur = 4;
  x.fillText('CAM 03  복도 · 1인실', 14, HH - 14); x.fillText('23:' + p2(Math.floor(tot/60)) + ':' + p2(tot%60), HW - 92, 26);
  x.fillStyle = '#ff3b3b'; x.fillText('● REC', HW - 160, 26); x.shadowBlur = 0;
}
function hallPanel(){
  return new Promise(res => {
    const box = document.createElement('div'); box.className = 'tab';
    box.innerHTML = '<div style="color:#9aa7b1;font-size:clamp(12px,1.3cqw,16px)">새벽서재 관리 · 복도 CCTV 다시 보기</div>'
      + '<canvas id="c7cv" width="640" height="360" class="cvv"></canvas>'
      + '<div style="display:flex;gap:10px;align-items:center"><button type="button" id="c7pl" class="hbtn" style="min-width:64px;min-height:40px">▶ 재생</button>'
      + '<div style="position:relative;flex:1;height:44px;display:flex;align-items:center"><div id="c7mk" style="position:absolute;left:0;right:0;top:4px;height:6px"></div>'
      + '<input id="c7bar" type="range" min="0" max="240" step="1" value="40" aria-label="CCTV 재생 위치" style="width:100%;accent-color:#d9c27a;height:30px"></div>'
      + '<span id="c7tm" style="font-family:monospace;color:#d9c27a;min-width:5.5em;text-align:right">23:43:40</span></div>'
      + '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div id="c7cm" style="flex:1 1 16em;color:#cfd8de;font-size:clamp(13px,1.4cqw,18px);min-height:1.5em">재생 막대를 끌거나 ▶를 누르세요. 노란 표시는 움직임이 잡힌 구간입니다.</div>'
      + '<button type="button" id="c7cd" class="choice act" style="flex:0 0 auto" hidden>화면을 닫는다</button></div>';
    const close = panel(box), $q = s => box.querySelector(s);
    const x = $q('#c7cv').getContext('2d', { willReadFrequently:true }), bar = $q('#c7bar'), play = $q('#c7pl'), msg = $q('#c7cm');
    { const m = document.createElement('div'); m.style.cssText = 'position:absolute;top:0;height:6px;border-radius:3px;background:#d9c27a;opacity:.7;left:'+(87/240*100)+'%;width:'+(79/240*100)+'%'; $q('#c7mk').appendChild(m); }
    let t = 40, playing = false, last = 0, saw = false, raf, prevT = t;
    const fmt = v => { const tot = 43*60 + Math.floor(v), p2 = n => String(n).padStart(2, '0'); return '23:' + p2(Math.floor(tot/60)) + ':' + p2(tot%60); };
    function check(){
      const lo = Math.min(prevT, t), hi = Math.max(prevT, t); prevT = t;
      if (lo <= 132 && hi >= 121 && !saw){ saw = true; msg.textContent = '4번 방 앞에서 멈췄다. 허리를 굽혀… 문틈 아래를 들여다본다.'; const b = $q('#c7cd'); b.hidden = false; }
    }
    function loop(now){
      raf = requestAnimationFrame(loop);
      if (playing){ t += Math.min(.1, (now - last)/1000)*10; if (t >= 240){ t = 240; playing = false; play.textContent = '▶ 재생'; } bar.value = t; }
      last = now; drawHall(x, t); $q('#c7tm').textContent = fmt(t); check();
    }
    raf = requestAnimationFrame(loop);
    bar.oninput = () => { t = +bar.value; playing = false; play.textContent = '▶ 재생'; check(); };
    play.onclick = () => { playing = !playing; if (t >= 240) t = 0; play.textContent = playing ? 'Ⅱ 멈춤' : '▶ 재생'; };
    setTimeout(() => { if (!saw) msg.textContent = '도움말: 23:44 반쯤부터 천천히 보세요. ▶를 누르면 빠르게 재생됩니다.'; }, 25000);
    $q('#c7cd').onclick = () => { cancelAnimationFrame(raf); close(); res(); };
    play.focus({preventScroll:true});
  });
}

/* ───────── 카운터 PC: 기록 뒤지기 ───────── */
const PC = {
  seat: { name:'좌석 관리', head:['좌석','상태','기록'], rows:[
    { c:['1번 1인실','빈 방','—'], m:'빈 방.' },
    { c:['2번 1인실','빈 방','퇴실 21:30'], m:'저녁 손님. 9시 반에 나갔다.' },
    { c:['4번 1인실','이용 중','입실 00:15 ✎'], m:'연필 표시는 손으로 고친 값이라는 뜻이다. 원래 값은 다른 곳에 남아 있을지도.' },
    { c:['A03 자유석','빈 자리','퇴실 23:38'], m:'11시 38분에 나간 학생. 그 뒤로 남은 손님은 4번 방 하나.' },
  ]},
  pay: { name:'키오스크 결제', head:['시각','좌석','이용권','결제'], rows:[
    { c:['18:12:40','A07 자유석','4시간','카드'], m:'저녁에 왔다 간 손님. 10시 전에 나갔다.' },
    { c:['19:30:05','2번 1인실','2시간','카드'], m:'2번 방 손님. 9시 반에 나갔다.' },
    { c:['20:50:12','4번 1인실','3시간 정액','카드 · 회원 뒷자리 7402'], k:'pay', m:'20:50:12. 4번 1인실 결제 기록은 그대로다. 손님은 8시 50분에 들어왔다.' },
    { c:['22:40:51','A03 자유석','1시간','현금'], m:'현금 손님. 11시 38분에 나갔다.' },
  ]},
  log: { name:'원격 접속 기록', head:['시각','내용','접속지','주소'], rows:[
    { c:['22:00:00','정기 백업','본사 관리 서버','자동'], m:'매일 밤 10시 자동 백업. 늘 있는 줄이다.' },
    { c:['23:30:12','키오스크 점검','키오스크 #1','자동'], m:'키오스크 자동 점검.' },
    { c:['23:44:51','원격 세션 시작','세현캐피탈 비서실 VPN','203.0.113.47'], k:'vpn', m:'접속지: 세현캐피탈 비서실 VPN. 스터디카페 본사도, 점장님 집도 아니다.' },
    { c:['23:47:20','좌석 4 입실 시각 수정','20:50 → 00:15','원격'], m:'고친 기록. 누가 들어와서 고쳤는지는 바로 위 줄에 있다.' },
    { c:['23:47:31','원격 세션 종료','—','—'], m:'끝난 기록. 어디서 들어왔는지가 중요하다.' },
  ]},
};
function pcPanel(){
  return new Promise(res => {
    const box = document.createElement('div'); box.className = 'tab wide';
    box.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;color:#9aa7b1;font-size:clamp(12px,1.3cqw,16px)"><span>카운터 PC · 관리자 기록</span><span id="c7pn" style="color:#d9c27a">(0/2)</span></div>'
      + '<div id="c7tabs" style="display:flex;gap:6px;flex-wrap:wrap"></div>'
      + '<div id="c7list" style="background:#0a1016;border:1px solid #22303c;border-radius:8px;overflow:auto;max-height:calc(100dvh - 240px);font-size:clamp(12px,1.35cqw,17px)"></div>'
      + '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div id="c7pm" style="flex:1 1 16em;color:#cfd8de;font-size:clamp(13px,1.4cqw,18px);min-height:1.5em">고쳐지지 않은 진짜 입실 기록과, 누가 이 PC에 들어왔는지를 찾으세요. 줄을 누르면 됩니다.</div>'
      + '<button type="button" id="c7pd" class="choice act" style="flex:0 0 auto" hidden>창을 그대로 두고 일어선다</button></div>';
    const close = panel(box), $q = s => box.querySelector(s), msg = $q('#c7pm'), found = new Set(G.state.flags.c7_pc || []);
    const portrait = matchMedia('(max-aspect-ratio: 1/1)').matches;
    let cur = 'seat';
    const cols = portrait ? '4.6em 1fr 1fr' : '6.5em 1.2fr 1.3fr 1fr';
    function draw(){
      $q('#c7tabs').innerHTML = '';
      Object.keys(PC).forEach((k, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'hbtn'; b.style.minHeight = '40px'; b.textContent = PC[k].name;
        if (k === cur){ b.style.borderColor = '#d9c27a'; b.style.color = '#f3e6b8'; }
        b.onclick = () => { cur = k; draw(); }; $q('#c7tabs').appendChild(b); if (i === 0 && !box.dataset.f){ box.dataset.f = 1; b.focus({preventScroll:true}); } });
      const L = $q('#c7list'); L.innerHTML = '';
      const T = PC[cur], cell = arr => arr.filter((_, i) => !portrait || i < 3).map(v => '<span style="overflow-wrap:anywhere"></span>').join('');
      const fill = (el, arr) => { const sp = el.querySelectorAll('span'); arr.filter((_, i) => !portrait || i < 3).forEach((v, i) => sp[i].textContent = v); };
      const hd = document.createElement('div'); hd.style.cssText = 'display:grid;grid-template-columns:'+cols+';gap:8px;padding:8px 12px;color:#6d8396;border-bottom:1px solid #22303c'; hd.innerHTML = cell(T.head); fill(hd, T.head); L.appendChild(hd);
      T.rows.forEach(r => { const b = document.createElement('button'); b.type = 'button';
        const on = r.k && found.has(r.k);
        b.style.cssText = 'display:grid;grid-template-columns:'+cols+';gap:8px;width:100%;text-align:left;padding:8px 12px;min-height:40px;background:'+(on ? 'rgba(217,194,122,.16)' : 'none')+';border:0;border-bottom:1px solid #16212b;cursor:pointer;color:'+(on ? '#f3e6b8' : '#cfe0ee')+';font-family:monospace';
        b.innerHTML = cell(r.c); fill(b, r.c);
        if (portrait && r.c[3] && r.c[3] !== '—') b.title = r.c[3];
        b.onclick = () => {
          S7.click();
          if (r.k && !found.has(r.k)){ found.add(r.k); G.state.flags.c7_pc = [...found]; if (r.k === 'vpn') clue('c7_vpn'); draw(); }
          msg.textContent = r.m + ' (' + found.size + '/2)'; $q('#c7pn').textContent = '(' + found.size + '/2)';
          if (found.size === 2){ const d = $q('#c7pd'); d.hidden = false; }
        };
        L.appendChild(b); });
    }
    draw();
    if (found.size === 2) $q('#c7pd').hidden = false;
    $q('#c7pn').textContent = '(' + found.size + '/2)';
    setTimeout(() => { if (found.size < 2) msg.textContent = '도움말: 결제는 손님이 들어올 때 한 번 합니다. 원격 접속 기록에는 누가 어디서 들어왔는지가 남습니다. (' + found.size + '/2)'; }, 30000);
    $q('#c7pd').onclick = () => { close(); res(); };
  });
}

/* ───────── 가까이 보기 ───────── */
function lens(svg, cap){
  return new Promise(res => {
    const box = document.createElement('div'); box.className = 'tab';
    box.innerHTML = svg + '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div class="c7lc" style="flex:1 1 14em;color:#cfd8de;font-size:clamp(13px,1.4cqw,18px)"></div>'
      + '<button type="button" class="choice act" style="flex:0 0 auto">눈을 뗀다</button></div>';
    box.querySelector('.c7lc').textContent = cap;
    const close = panel(box), b = box.querySelector('button'); b.onclick = () => { close(); res(); }; b.focus({preventScroll:true});
  });
}
function watchZoom(){
  // 00:03을 가리키는 은색 시계, 4시 방향 실금
  const ticks = [...Array(12)].map((_, i) => '<rect x="297" y="'+(i%3 ? 136 : 132)+'" width="'+(i%3 ? 6 : 8)+'" height="'+(i%3 ? 10 : 16)+'" fill="#2a2d30" transform="rotate('+(i*30)+' 300 200)"/>').join('');
  return '<svg viewBox="0 0 600 380" style="'+SV+'" xmlns="http://www.w3.org/2000/svg"><defs>'
  + '<radialGradient id="c7wb" cx=".8" cy=".15" r=".95"><stop offset="0" stop-color="#7a5b3a"/><stop offset="1" stop-color="#1c140e"/></radialGradient>'
  + '<linearGradient id="c7ws" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f6f7"/><stop offset=".5" stop-color="#9aa3a8"/><stop offset="1" stop-color="#dde2e5"/></linearGradient>'
  + '<radialGradient id="c7wd" cx=".42" cy=".38" r=".75"><stop offset="0" stop-color="#fbfaf5"/><stop offset="1" stop-color="#d8d4c8"/></radialGradient>'
  + '<linearGradient id="c7wk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7ad8f"/><stop offset="1" stop-color="#9c7158"/></linearGradient></defs>'
  + '<rect width="600" height="380" fill="url(#c7wb)"/>'
  + '<path d="M180 140 Q300 124 430 146 Q520 136 600 166 L600 262 Q520 284 430 256 Q300 268 180 254z" fill="url(#c7wk)"/>'
  + '<path d="M0 128 L196 134 Q222 196 196 262 L0 272z" fill="#d6d9dc"/><path d="M178 134 Q204 196 178 262" stroke="#a9aeb3" stroke-width="10" fill="none"/>'
  + [...Array(5)].map((_, i) => '<rect x="262" y="'+(18 + i*22)+'" width="76" height="18" rx="4" fill="url(#c7ws)" stroke="#6d767b"/><rect x="262" y="'+(268 + i*22)+'" width="76" height="18" rx="4" fill="url(#c7ws)" stroke="#6d767b"/>').join('')
  + '<circle cx="300" cy="200" r="96" fill="url(#c7ws)" stroke="#5d666b" stroke-width="3"/><circle cx="300" cy="200" r="82" fill="#c9cfd3"/><circle cx="300" cy="200" r="74" fill="url(#c7wd)"/>'
  + ticks
  + '<line x1="300" y1="200" x2="300" y2="132" stroke="#1d1f22" stroke-width="4" stroke-linecap="round" transform="rotate(18 300 200)"/>'
  + '<line x1="300" y1="200" x2="300" y2="152" stroke="#1d1f22" stroke-width="7" stroke-linecap="round" transform="rotate(2 300 200)"/>'
  + '<circle cx="300" cy="200" r="5" fill="#1d1f22"/>'
  + '<path d="M368 240 L352 232 L346 224 L334 219 M352 232 L356 220" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"/>'
  + '<path d="M368 240 L352 232 L346 224 L334 219 M352 232 L356 220" stroke="#4a5258" stroke-width="1" fill="none" transform="translate(1.5 1.5)" opacity=".6"/>'
  + '<ellipse cx="266" cy="160" rx="40" ry="16" fill="#fff" opacity=".25" transform="rotate(-30 266 160)"/>'
  + '</svg>';
}
function buttonZoom(){
  const b = (cx, cy) => '<circle cx="'+cx+'" cy="'+cy+'" r="74" fill="#26292d" stroke="#121416" stroke-width="4"/><circle cx="'+cx+'" cy="'+cy+'" r="58" fill="#383c41"/>'
    + '<circle cx="'+cx+'" cy="'+cy+'" r="58" fill="none" stroke="#4a4f55" stroke-width="3"/>'
    + [[-16,-16],[16,-16],[-16,16],[16,16]].map(([a, c]) => '<circle cx="'+(cx+a)+'" cy="'+(cy+c)+'" r="6" fill="#151719"/>').join('')
    + '<path d="M'+(cx-16)+' '+(cy-16)+' L'+(cx+16)+' '+(cy+16)+' M'+(cx+16)+' '+(cy-16)+' L'+(cx-16)+' '+(cy+16)+'" stroke="#070708" stroke-width="7" stroke-linecap="round"/>'
    + '<path d="M'+(cx-14)+' '+(cy-17)+' L'+(cx+12)+' '+(cy+9)+'" stroke="#55585c" stroke-width="1.5" opacity=".6"/>';
  return '<svg viewBox="0 0 600 380" style="'+SV+'" xmlns="http://www.w3.org/2000/svg"><defs>'
  + '<pattern id="c7tw" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="12" height="12" fill="#6d737a"/><rect width="12" height="4" fill="#626870"/></pattern>'
  + '<radialGradient id="c7bv" cx=".5" cy=".5" r=".7"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient></defs>'
  + '<rect width="600" height="380" fill="url(#c7tw)"/><path d="M420 0 L440 380" stroke="#4e545a" stroke-width="6"/><path d="M432 0 L452 380" stroke="#8a9097" stroke-width="2" stroke-dasharray="9 7"/>'
  + b(250, -10) + b(250, 250)
  + '<text x="40" y="360" fill="#e9eef2" opacity=".55" font-size="18" font-family="sans-serif">두 번째 단추</text>'
  + '<rect width="600" height="380" fill="url(#c7bv)"/></svg>';
}

/* ───────── 지아의 휴대폰 잠금화면 ───────── */
function lockSVG(){
  return '<svg id="c7ls" viewBox="0 0 360 720" style="height:min(560px,calc(100dvh - 190px));width:auto;max-width:100%;display:block;margin:0 auto;cursor:pointer" xmlns="http://www.w3.org/2000/svg"><defs>'
  + '<linearGradient id="c7sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9a77a"/><stop offset=".45" stop-color="#f3c48f"/><stop offset=".56" stop-color="#f6d6a6"/><stop offset=".57" stop-color="#7f9db2"/><stop offset="1" stop-color="#4a6476"/></linearGradient>'
  + '<radialGradient id="c7vg" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#2a1608" stop-opacity=".55"/></radialGradient>'
  + '<radialGradient id="c7gd" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".6" stop-color="#d4a843"/><stop offset="1" stop-color="#8a6a20"/></radialGradient>'
  + '<radialGradient id="c7gn" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#1e5c44"/><stop offset="1" stop-color="#0a2a1e"/></radialGradient>'
  + '<filter id="c7b10" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10"/></filter>'
  + '<clipPath id="c7sc"><rect x="12" y="12" width="336" height="696" rx="34"/></clipPath><clipPath id="c7zc"><circle cx="246" cy="300" r="86"/></clipPath></defs>'
  + '<rect width="360" height="720" rx="44" fill="#0a0a0b"/>'
  + '<g clip-path="url(#c7sc)">'
  + '<rect x="12" y="12" width="336" height="696" fill="url(#c7sk)"/>'
  + '<circle cx="262" cy="392" r="34" fill="#fff3d0"/><circle cx="262" cy="392" r="80" fill="#ffd9a0" opacity=".45" filter="url(#c7b10)"/>'
  + [416,432,452,478].map((y, i) => '<path d="M12 '+y+' Q120 '+(y-4)+' 348 '+y+'" stroke="#d9e6ee" stroke-width="'+(1.5+i*.5)+'" opacity=".35" fill="none"/>').join('')
  // 아빠 뒷모습: 등, 뒷머리, 들어 올린 팔
  + '<path d="M40 720 L52 560 Q70 518 130 506 L230 506 Q290 518 308 560 L320 720z" fill="#9fb4c8"/>'
  + '<path d="M120 508 Q180 528 240 508" stroke="#8aa0b4" stroke-width="3" fill="none"/>'
  + '<path d="M70 548 Q30 500 70 470 Q96 456 114 470" stroke="#9fb4c8" stroke-width="34" fill="none" stroke-linecap="round"/>'
  + '<path d="M290 548 Q330 500 290 470 Q264 456 246 470" stroke="#9fb4c8" stroke-width="34" fill="none" stroke-linecap="round"/>'
  + '<path d="M82 476 Q100 462 124 466" stroke="#c99a78" stroke-width="22" fill="none" stroke-linecap="round"/><path d="M278 476 Q260 462 236 466" stroke="#c99a78" stroke-width="22" fill="none" stroke-linecap="round"/>'
  + '<ellipse cx="132" cy="462" rx="14" ry="11" fill="#c99a78"/><ellipse cx="228" cy="462" rx="14" ry="11" fill="#c99a78"/>'
  // 아빠 왼손목의 시계(작게)
  + '<g transform="rotate(-25 96 470)"><rect x="88" y="458" width="16" height="24" rx="3" fill="#3a2a18"/><circle cx="96" cy="470" r="8.5" fill="url(#c7gd)"/><circle cx="96" cy="470" r="5.5" fill="url(#c7gn)"/></g>'
  + '<rect x="168" y="476" width="24" height="32" fill="#c99a78"/><circle cx="180" cy="462" r="30" fill="#2a211b"/><path d="M152 456 Q180 432 208 456" stroke="#1a1410" stroke-width="5" fill="none"/>'
  // 목말 탄 어린 지아(뒷모습, 노란 비옷)
  + '<path d="M140 448 Q150 456 162 452 M220 448 Q210 456 198 452" stroke="#f2c84b" stroke-width="18" fill="none" stroke-linecap="round"/>'
  + '<path d="M150 446 Q148 392 166 368 L194 368 Q212 392 210 446z" fill="#f2c84b"/><path d="M180 372 L180 444" stroke="#d9ad32" stroke-width="2"/>'
  + '<path d="M160 380 Q138 354 128 320" stroke="#f2c84b" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M200 380 Q222 352 236 318" stroke="#f2c84b" stroke-width="13" fill="none" stroke-linecap="round"/>'
  + '<circle cx="127" cy="314" r="7" fill="#e7b896"/><circle cx="237" cy="312" r="7" fill="#e7b896"/>'
  + '<circle cx="180" cy="346" r="24" fill="#3a2a1e"/><circle cx="156" cy="338" r="9" fill="#3a2a1e"/><circle cx="204" cy="338" r="9" fill="#3a2a1e"/>'
  + '<circle cx="160" cy="335" r="3" fill="#e14b5a"/><circle cx="200" cy="335" r="3" fill="#e14b5a"/>'
  + '<rect x="12" y="12" width="336" height="696" fill="#ffcf9a" opacity=".12"/><rect x="12" y="12" width="336" height="696" fill="url(#c7vg)"/>'
  // 잠금화면 글자
  + '<rect x="160" y="22" width="40" height="6" rx="3" fill="#000" opacity=".5"/>'
  + '<path d="M172 64 v-6 a8 8 0 0 1 16 0 v6" stroke="#fff" stroke-width="2.5" fill="none"/><rect x="168" y="63" width="24" height="16" rx="3" fill="#fff"/>'
  + '<text x="180" y="160" fill="#fff" font-size="76" font-weight="300" text-anchor="middle" font-family="sans-serif" style="text-shadow:0 2px 12px rgba(0,0,0,.4)">00:08</text>'
  + '<rect x="34" y="186" width="292" height="50" rx="16" fill="#fff" opacity=".28"/>'
  + '<text x="52" y="208" fill="#2a1a10" font-size="12" font-weight="700" font-family="sans-serif">엄마</text><text x="52" y="226" fill="#2a1a10" font-size="13" font-family="sans-serif">많이 늦어? 문단속 잘 하고 와</text>'
  + '<circle cx="64" cy="654" r="22" fill="#000" opacity=".35"/><circle cx="296" cy="654" r="22" fill="#000" opacity=".35"/>'
  + '<rect x="58" y="642" width="12" height="22" rx="3" fill="#fff" opacity=".85"/><rect x="284" y="646" width="24" height="16" rx="4" fill="#fff" opacity=".85"/><circle cx="296" cy="654" r="5" fill="#333"/>'
  + '<rect x="130" y="690" width="100" height="5" rx="3" fill="#fff" opacity=".8"/>'
  // 누를 곳
  + '<circle data-k="watch" cx="96" cy="470" r="30" fill="#fff" opacity="0"/>'
  + '<circle data-k="kid" cx="180" cy="380" r="62" fill="#fff" opacity="0"/>'
  + '<circle data-k="head" cx="180" cy="466" r="34" fill="#fff" opacity="0"/>'
  + '<rect data-k="sea" x="12" y="240" width="90" height="190" fill="#fff" opacity="0"/><rect data-k="sea" x="250" y="240" width="98" height="190" fill="#fff" opacity="0"/>'
  // 확대 원(손목 시계)
  + '<g id="c7zm" style="display:none;pointer-events:none"><line x1="104" y1="462" x2="176" y2="350" stroke="#fff" stroke-width="2" opacity=".8"/>'
  + '<circle cx="246" cy="300" r="90" fill="#fff"/><g clip-path="url(#c7zc)"><rect x="150" y="200" width="200" height="200" fill="#e0b090"/>'
  + '<path d="M150 260 Q246 250 350 280 L350 350 Q246 330 150 340z" fill="#c99a78"/><rect x="226" y="210" width="40" height="180" rx="6" fill="#3a2a18"/>'
  + '<circle cx="246" cy="300" r="52" fill="url(#c7gd)" stroke="#7a5a18" stroke-width="2"/><circle cx="246" cy="300" r="40" fill="url(#c7gn)"/>'
  + [...Array(12)].map((_, i) => '<rect x="244.5" y="263" width="3" height="'+(i%3 ? 5 : 9)+'" fill="#e8c766" transform="rotate('+(i*30)+' 246 300)"/>').join('')
  + '<line x1="246" y1="300" x2="246" y2="270" stroke="#e8c766" stroke-width="3" stroke-linecap="round" transform="rotate(300 246 300)"/><line x1="246" y1="300" x2="246" y2="276" stroke="#e8c766" stroke-width="4" stroke-linecap="round" transform="rotate(130 246 300)"/>'
  + '<ellipse cx="230" cy="282" rx="20" ry="8" fill="#fff" opacity=".2" transform="rotate(-30 230 282)"/></g>'
  + '<circle cx="246" cy="300" r="88" fill="none" stroke="#fff" stroke-width="4"/></g>'
  + '</g></svg>';
}
function lockPanel(){
  return new Promise(res => {
    const box = document.createElement('div'); box.className = 'tab'; box.style.width = 'auto'; box.style.maxWidth = '96%';
    box.innerHTML = lockSVG()
      + '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;max-width:min(560px,90vw)"><div id="c7lm" style="flex:1 1 12em;color:#cfd8de;font-size:clamp(13px,1.4cqw,18px);min-height:1.5em">잠금화면 사진을 들여다본다. 눈길이 가는 곳을 누르세요.</div>'
      + '<button type="button" id="c7ld" class="choice act" style="flex:0 0 auto" hidden>휴대폰을 내려놓는다</button></div>';
    const close = panel(box), msg = box.querySelector('#c7lm'), svg = box.querySelector('#c7ls');
    const lines = { kid:'노란 비옷을 입은 나. 다섯 살쯤. 두 팔을 번쩍 들고 있다.', head:'아빠의 뒷머리. 얼굴은 이제 잘 기억이 안 난다.', sea:'어느 바다였는지는 기억이 안 난다. 해가 지고 있었다.' };
    let got = false;
    svg.addEventListener('click', e => {
      const k = e.target.dataset && e.target.dataset.k;
      if (k === 'watch'){ if (got) return; got = true; S7.click(); box.querySelector('#c7zm').style.display = '';
        msg.textContent = '내 발목을 잡은 아빠의 손. 손목에 금색 테, 짙은 초록 문자판 시계.'; clue('c7_photo');
        const d = box.querySelector('#c7ld'); d.hidden = false; d.focus({preventScroll:true}); return; }
      if (!got) msg.textContent = (lines[k] || '빛바랜 사진. 모서리가 조금 일어났다.');
    });
    setTimeout(() => { if (!got) msg.textContent = '도움말: 아빠의 손을 보세요. 왼쪽 손목.'; }, 25000);
    box.querySelector('#c7ld').onclick = () => { close(); res(); };
    // 첫 단추 자리: 사진에 초점이 가도록 상자에 초점
    box.tabIndex = -1; box.focus({preventScroll:true});
  });
}

/* ───────── 영수증 뒷면에 쓰기 ───────── */
const NOTES = [
  ['8시 50분부터', '여기 계셨어요.', '이거 꼭 갖고 계세요.'],
  ['저녁 8시 50분에', '들어오셨어요. 제가 봤어요.', '버리지 마세요.'],
];
function receiptFront(){
  const row = (y, a, b, bold) => '<text x="22" y="'+y+'" font-size="13" fill="#2a2824" font-family="monospace"'+(bold ? ' font-weight="700"' : '')+'>'+a+'</text><text x="228" y="'+y+'" font-size="13" fill="#2a2824" text-anchor="end" font-family="monospace"'+(bold ? ' font-weight="700"' : '')+'>'+b+'</text>';
  const zig = [...Array(13)].map((_, i) => (i*20)+','+(i%2 ? 400 : 392)).join(' ');
  return '<svg viewBox="0 0 250 400" style="width:100%;height:100%;display:block" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="c7pp" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e6e2d8"/><stop offset=".2" stop-color="#f6f4ee"/><stop offset=".85" stop-color="#f3f0e8"/><stop offset="1" stop-color="#dcd8cc"/></linearGradient></defs>'
  + '<polygon points="0,0 250,0 250,396 '+zig+' 0,396" fill="url(#c7pp)"/>'
  + '<text x="125" y="40" font-size="20" font-weight="700" text-anchor="middle" fill="#2a2824" font-family="serif">새벽서재</text>'
  + '<text x="125" y="60" font-size="11" text-anchor="middle" fill="#55514a" font-family="sans-serif">24시 무인 스터디카페</text>'
  + '<text x="125" y="76" font-size="11" text-anchor="middle" fill="#55514a" font-family="sans-serif">무인 키오스크 #1</text>'
  + '<line x1="16" y1="92" x2="234" y2="92" stroke="#77736a" stroke-dasharray="4 3"/>'
  + row(118, '[1인실]', '4번', true) + row(146, '입실', '20:50:12', true) + row(170, '이용권', '3시간 정액') + row(194, '금액', '7,000원') + row(218, '카드 승인', '********')
  + '<line x1="16" y1="236" x2="234" y2="236" stroke="#77736a" stroke-dasharray="4 3"/>'
  + '<text x="125" y="260" font-size="11" text-anchor="middle" fill="#55514a" font-family="sans-serif">퇴실 시 좌석 반납 필수</text>'
  + [...Array(34)].map((_, i) => '<rect x="'+(38 + i*5.2)+'" y="282" width="'+[2,1,3,1,2][i%5]+'" height="44" fill="#2a2824"/>').join('')
  + '<rect x="0" y="0" width="250" height="400" fill="#fff" opacity=".0"/></svg>';
}
function receiptBack(){
  const zig = [...Array(13)].map((_, i) => (i*20)+','+(i%2 ? 400 : 392)).join(' ');
  return '<svg viewBox="0 0 250 400" style="width:100%;height:100%;display:block" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="c7pb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#dcd8cc"/><stop offset=".15" stop-color="#f3f0e8"/><stop offset=".8" stop-color="#f6f4ee"/><stop offset="1" stop-color="#e6e2d8"/></linearGradient></defs>'
  + '<polygon points="0,0 250,0 250,396 '+zig+' 0,396" fill="url(#c7pb)"/>'
  + '<text x="125" y="30" font-size="10" text-anchor="middle" fill="#2a2824" opacity=".12" font-family="serif" transform="translate(250 0) scale(-1 1)">새벽서재</text>'
  + '<g id="c7hw" transform="rotate(-3 125 200)"></g></svg>';
}
function receiptPanel(){
  return new Promise(res => {
    const box = document.createElement('div'); box.className = 'tab'; box.style.alignItems = 'center';
    box.innerHTML = '<style>.c7card{position:relative;height:min(440px,calc(100dvh - 230px));aspect-ratio:5/8;perspective:1200px}'
      + '.c7in{position:absolute;inset:0;transition:transform 1.1s cubic-bezier(.3,.7,.2,1);transform-style:preserve-3d}.c7in.flip{transform:rotateY(180deg)}'
      + '.c7f{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;filter:drop-shadow(0 10px 18px rgba(0,0,0,.6))}.c7bk{transform:rotateY(180deg)}</style>'
      + '<div id="c7rm" style="align-self:stretch;color:#cfd8de;font-size:clamp(13px,1.4cqw,18px);min-height:1.5em">포스기에서 나온 영수증. 「입실 20:50:12」가 찍혀 있다.</div>'
      + '<div class="c7card"><div class="c7in"><div class="c7f">' + receiptFront() + '</div><div class="c7f c7bk">' + receiptBack() + '</div></div></div>'
      + '<div id="c7ro" style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;align-self:stretch"><button type="button" class="choice act" style="flex:0 1 auto">뒤집는다</button></div>';
    const close = panel(box), $q = s => box.querySelector(s), msg = $q('#c7rm'), opts = $q('#c7ro');
    const btn = (label, fn, act) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'choice' + (act ? ' act' : ''); b.style.flex = '1 1 14em'; b.textContent = label; b.onclick = fn; opts.appendChild(b); return b; };
    async function write(lines){
      const hw = $q('#c7hw'), NS = 'http://www.w3.org/2000/svg';
      for (let i = 0; i < lines.length; i++){
        const y = 96 + i*62, id = 'c7cl' + i;
        const cp = document.createElementNS(NS, 'clipPath'); cp.setAttribute('id', id);
        const r = document.createElementNS(NS, 'rect'); r.setAttribute('x', 10); r.setAttribute('y', y - 40); r.setAttribute('width', 0); r.setAttribute('height', 56); cp.appendChild(r); hw.appendChild(cp);
        const t = document.createElementNS(NS, 'text'); t.setAttribute('x', 20); t.setAttribute('y', y); t.setAttribute('fill', '#24316e');
        t.setAttribute('font-size', lines[i].length > 10 ? 22 : 27); t.setAttribute('clip-path', 'url(#' + id + ')');
        t.setAttribute('font-family', "'Nanum Pen Script','Gaegu','Segoe Print','Comic Sans MS',cursive"); t.textContent = lines[i]; hw.appendChild(t);
        const ms = 300 + lines[i].length*120; S7.pen(ms);
        await new Promise(done => { const t0 = performance.now(); (function step(now){ const k = Math.min(1, (now - t0)/ms); r.setAttribute('width', (k*230).toFixed(1)); if (k < 1) requestAnimationFrame(step); else done(); })(t0); });
        await wait(220);
      }
      // 마지막 줄 밑줄
      const u = document.createElementNS(NS, 'path'); u.setAttribute('d', 'M24 ' + (96 + (lines.length-1)*62 + 12) + ' q60 8 120 0 t80 2'); u.setAttribute('stroke', '#24316e'); u.setAttribute('stroke-width', 2.4); u.setAttribute('fill', 'none');
      u.style.strokeDasharray = 240; u.style.strokeDashoffset = 240; u.style.transition = 'stroke-dashoffset .6s'; hw.appendChild(u); S7.pen(500);
      requestAnimationFrame(() => requestAnimationFrame(() => u.style.strokeDashoffset = 0)); await wait(700);
    }
    const first = opts.querySelector('button');
    first.onclick = () => {
      S7.click(); $q('.c7in').classList.add('flip'); opts.innerHTML = ''; msg.textContent = '뒷면은 비어 있다. 볼펜을 집는다. 무엇이라고 쓸까.';
      NOTES.forEach((n, i) => btn('「' + n.join(' ') + '」', async () => {
        G.state.flags.c7_note = i; opts.innerHTML = ''; msg.textContent = '꾹꾹 눌러 쓴다. 손이 떨려 글씨가 조금 기운다.';
        await write(n);
        msg.textContent = '동그란 글씨. ㅇ을 유난히 크게 쓰는 버릇은 어릴 때부터다.';
        const d = btn('영수증을 접어 손에 쥔다', () => { close(); res(); }, true); d.focus({preventScroll:true});
      }));
      opts.querySelector('button').focus({preventScroll:true});
    };
    first.focus({preventScroll:true});
  });
}

/* ───────── 장면 들어가기 ───────── */
async function enterCafe(){
  setScene(cafe()); FX.rainRect = null; hud(true);
  loopStart('hum', SND.hum, .45); loopStart('buzz', SND.buzz, .25);
  if (!A.bgmEl) bgm('ch7');
}
function telRing(on){ const t = document.getElementById('c7tel'); if (t) t.classList.toggle('ring', on); }

const secs = {
  async intro(){
    stopAllLoops(.5); setScene(''); FX.rainRect = null; setClock(''); hud(false);
    await black(true, 10);
    await card('제 7 장', '지워진 세 시간', '23:40 · 비 그침, 안개');
    loopStart('hum', SND.hum, .45, 3);
    await wait(1400);
    await notif('새벽서재 관리', '4번 1인실 — 이용 종료 10분 전. 연장 결제가 없습니다.', '새');
    await say('', '비가 그쳤다. 창밖은 안개로 하얗다.');
    await say('', '한지아, 스물다섯. 24시간 무인 스터디카페 「새벽서재」의 야간 관리 알바.');
    await say('지아', '이 시간엔 거의 아무도 없는데.', 'inner');
    await say('', '남은 손님은 한 명. 4번 1인실.');
    return 'counter';
  },
  async counter(){
    await enterCafe(); setT('23:40');
    await black(false, 1600);
    caption('[형광등 웅웅대는 소리]');
    await say('', '공기청정기 도는 소리. 그 밖에는 조용하다.');
    await explore({
      prompt: '살펴볼 곳을 누르세요. (빛나는 동그라미)',
      need: ['c7s_mon', 'c7s_hall', 'c7s_pos'],
      action: '모니터 앞에 앉아 마감 정산을 한다',
      spots: [
        { id:'c7s_mon', label:'카운터 모니터', x:690, y:250, w:300, h:200, look: async () => {
          await say('', '좌석 배치도. 1인실 여섯 칸 중 불이 켜진 건 4번 하나.');
          await say('', '「4번 1인실 · 입실 20:50 · 이용 중」');
          await say('지아', '8시 50분이면… 세 시간째 안 나오셨네.', 'inner');
        }},
        { id:'c7s_hall', label:'복도 4번 방', x:1460, y:250, w:100, h:300, look: async () => {
          await say('', '복도 4번 방 문 유리로 스탠드 불빛이 샌다.');
          await say('', '문틈 아래로 아무 움직임도 없다.');
          await say('지아', '자는 건가. 충전기 꽂아 놓고.', 'inner');
        }},
        { id:'c7s_pos', label:'포스기 영수증', x:1000, y:380, w:120, h:110, look: async () => {
          await say('', '포스기 입구에 영수증 한 장이 말려 있다. 손님이 안 가져간 것.');
          await say('', '「4번 1인실 · 입실 20:50:12」');
          await say('지아', '나가실 때 드려야지.', 'inner');
        }},
        { id:'c7s_win', label:'창밖', x:60, y:150, w:380, h:380, look: async () => {
          await say('', '길 건너 가로등이 안개에 번진다. 젖은 아스팔트에 불빛이 길게 눕는다.');
          await say('지아', '비 그친 지 얼마 안 됐네. 바람도 없고.', 'inner');
        }},
        { id:'c7s_tel', label:'카운터 전화', x:510, y:420, w:140, h:80, look: async () => {
          await say('', '카운터 유선 전화. 점장님 말고는 거의 안 쓴다.');
        }},
        { id:'c7s_cam', label:'복도 CCTV', x:1190, y:140, w:90, h:70, look: async () => {
          await say('', '복도 천장의 CCTV. 카운터 PC에서 돌려 볼 수 있다.');
        }},
      ],
    });
    setT('23:47');
    await say('', '마우스에 손을 뻗는다.');
    showDlg(false);
    await seatPanel();
    await say('지아', '…뭐야, 이거.');
    await say('', '4번 1인실 입실 시각. 20:50이 지워지고 00:15가 저장됐다.');
    await say('지아', '00시 15분? 아직 자정도 안 됐는데.', 'inner');
    clue('c7_2050');
    await say('지아', '누가 밖에서 이 컴퓨터를 움직이고 있어.', 'inner');
    return 'cctv';
  },
  async cctv(){
    if (!document.getElementById('c7cafe')){ await enterCafe(); await black(false, 800); }
    setT('23:49');
    await say('지아', '복도 카메라. 조금 전부터 돌려 보자.', 'inner');
    showDlg(false);
    await hallPanel();
    await say('', '검은 코트를 입은 남자. 비상구로 들어와 4번 방 앞에서 멈췄다.');
    await say('', '허리를 굽혀 문틈을 보더니, 아무 일 없다는 듯 비상구로 나갔다.');
    clue('c7_hall');
    await say('지아', '비상구는 밖에서 못 여는데. 문 소리도 못 들었어.', 'inner');
    setT('23:52');
    telRing(true); S7.ring(); const rt = setInterval(S7.ring, 2400);
    caption('[카운터 전화벨]', 4000);
    await say('', '카운터 전화가 울린다. 이 시간에 이 번호로.');
    const c = await choose(['받는다', '…받지 말까'], '', '벨이 계속 울린다.');
    if (c === 1) await say('', '벨이 그치지 않는다. 다섯 번, 여섯 번. 결국 수화기를 든다.');
    clearInterval(rt); telRing(false);
    await say('지아', '네, 새벽서재입니다.');
    await say('목소리', '한지아 씨.');
    await say('', '낮고 조용한 남자 목소리. 서두르는 기색이 없다.');
    await say('목소리', '어제 정산 때 현금 3만 원이 비어서, 본인 돈으로 몰래 메꿔 넣었죠.');
    await say('목소리', '점장님은 아직 모르시고요.');
    await say('지아', '…그걸 어떻게. 나밖에 모르는 일인데.', 'inner');
    clue('c7_threat');
    const d = await choose(['「누구세요?」', '「무슨 말씀인지 모르겠는데요.」']);
    await say('목소리', d === 0 ? '누군지는 중요하지 않아요.' : '모르셔도 됩니다. 듣기만 하세요.');
    await say('목소리', '4번 방 손님 기록, 건드리지 마세요.');
    await say('목소리', '그 손님은 그냥 12시 15분에 들어온 겁니다.');
    await say('목소리', '깨우지도 마시고요. 알아서 나갈 겁니다.');
    S7.busy(); caption('[뚜— 뚜— 끊긴 신호음]');
    await say('', '전화가 끊긴다.');
    await say('지아', '3만 원. 엄마한테도 말 안 했는데.', 'inner');
    return 'remote';
  },
  async remote(){
    if (!document.getElementById('c7cafe')){ await enterCafe(); await black(false, 800); }
    setT('23:56');
    await say('지아', '건드리지 말라고 하면… 더 봐야 하는 거 아냐?', 'inner');
    await say('', '손이 떨린다. 그래도 관리자 기록은 볼 수 있다.');
    showDlg(false);
    await pcPanel();
    await say('', '키오스크 결제는 지워지지 않았다. 4번 1인실, 20:50:12.');
    await say('', '그리고 원격 접속지. 세현캐피탈 비서실 VPN.');
    clue('c7_vpn');
    await say('지아', '캐피탈 회사 비서실이 왜 동네 스터디카페 컴퓨터를.', 'inner');
    return 'room';
  },
  async room(){
    await black(true, 900);
    setScene(room()); FX.rainRect = null; hud(true); setT('00:02');
    loopStart('hum', SND.hum, .3); loopVol('hum', .3); loopStop('buzz', 1);
    await black(false, 1400);
    await say('', '복도로 나간다. 4번 방 문 유리 너머.');
    await say('', '남자가 책상에 엎드려 자고 있다. 숨소리가 고르다.');
    await explore({
      prompt: '유리 너머를 살펴보세요.',
      need: ['c7s_watch', 'c7s_pen', 'c7s_coat'],
      action: '카운터로 돌아간다',
      spots: [
        { id:'c7s_watch', label:'오른손목', x:930, y:400, w:140, h:100, look: async () => {
          showDlg(false);
          await lens(watchZoom(), '오른손목의 은색 시계. 유리에 가는 금이 하나. 4시 방향.');
          await say('', '오른손목에 은색 시계. 유리 4시 방향에 실금이 가 있다.');
          await say('지아', '아끼는 시계인가 봐. 금 간 채로 차고 다니네.', 'inner');
        }},
        { id:'c7s_pen', label:'왼손', x:520, y:400, w:150, h:100, look: async () => {
          await say('', '왼손에 볼펜을 쥔 채 잠들었다. 메모지 글씨가 오른쪽으로 비스듬하다.');
          await say('지아', '왼손잡이구나.', 'inner');
        }},
        { id:'c7s_coat', label:'의자의 코트', x:620, y:540, w:360, h:140, look: async () => {
          showDlg(false);
          await lens(buttonZoom(), '회색 트렌치코트의 두 번째 단추. 꿰맨 실이 검다.');
          await say('', '의자에 걸친 회색 트렌치코트. 아직 축축하다.');
          await say('', '두 번째 단추를 꿰맨 실이 검다. 새것처럼 반듯하다.');
          await say('지아', '옷은 낡았는데, 단추 실만 새것 같네.', 'inner');
        }},
        { id:'c7s_phone', label:'충전 중인 휴대폰', x:1110, y:420, w:110, h:70, look: async () => {
          await say('', '충전기에 꽂힌 휴대폰. 화면은 꺼져 있다. 전화가 와도 모를 만큼 깊이 잠들었다.');
        }},
      ],
    });
    clue('c7_sleeper');
    await say('지아', '그냥 피곤한 사람이야. 자고 있는 것뿐인데.', 'inner');
    SND.clack(); caption('[딸깍 — 복도 끝에서 작은 금속 뚜껑 소리]', 3800);
    await say('', '복도 끝, 비상구 쪽에서. 딸깍.');
    await say('', '돌아본다. 아무도 없다. 비상구 문이 천천히 닫히고 있다.');
    await black(true, 900);
    await enterCafe(); show('c7mint'); setT('00:05');
    await black(false, 1200);
    await say('', '카운터로 돌아오는데, 발끝에 뭔가 채일 뻔했다.');
    await explore({
      prompt: '살펴볼 곳을 누르세요.',
      need: ['c7s_mint'],
      action: '카운터 안으로 들어가 앉는다',
      spots: [
        { id:'c7s_mint', label:'바닥의 하얀 것', x:1080, y:610, w:100, h:70, look: async () => {
          await say('', '하얀 민트 캔디 한 알. 포장도 없이.');
          await say('', '아까 바닥을 닦을 때는 없었다.');
          await say('지아', '언제 여기까지 왔다 간 거야. 카운터 바로 앞까지.', 'inner');
          clue('c7_mint');
        }},
        { id:'c7s_exit', label:'비상구', x:1335, y:320, w:80, h:80, look: async () => {
          await say('', '비상구 문틈에 접힌 종이가 끼워져 있다. 문이 완전히 닫히지 않게.');
          await say('지아', '그래서 밖에서도 열 수 있었던 거야.', 'inner');
        }},
      ],
    });
    await say('지아', '경찰에… 뭐라고 해. 3만 원 얘기까지 다 나올 텐데.', 'inner');
    await say('', '엎어 둔 휴대폰을 뒤집는다. 무서울 때 버릇처럼.');
    setT('00:08');
    showDlg(false);
    await lockPanel();
    clue('c7_photo');
    await say('', '잠금화면은 몇 년째 같은 사진이다. 목말을 탄 어린 나와, 아빠의 뒷모습.');
    await say('지아', '엄마 성을 쓴 지 십 년이 넘었다.', 'inner');
    await say('지아', '아빠 얼굴은 이제 잘 기억도 안 나. 그 시계만 기억나.', 'inner');
    await say('지아', '무서울 때 이 사진을 보는 버릇. 아직도 못 고쳤네.', 'inner');
    return 'receipt';
  },
  async receipt(){
    if (!document.getElementById('c7cafe')){ await enterCafe(); show('c7mint'); await black(false, 800); }
    setT('00:11');
    await say('', '포스기 입구의 영수증이 눈에 들어온다. 「입실 20:50:12」.');
    await say('지아', '컴퓨터는 고칠 수 있어도, 종이는 못 고치지.', 'inner');
    showDlg(false);
    S7.printer();
    await receiptPanel();
    hide('c7rp');
    setT('00:15');
    SND.door(); caption('[1인실 문 열리는 소리]');
    await say('', '00시 15분. 4번 방 문이 열린다.');
    await say('', '남자가 코트를 걸치며 나온다. 눈이 반쯤 감겨 있다.');
    await say('손님', '…지금 몇 시예요?');
    const c = await choose(['「열두 시 십오 분이요.」', '「자정 조금 넘었어요.」']);
    await say('지아', c === 0 ? '열두 시 십오 분이요.' : '자정 조금 넘었어요.');
    await say('손님', '…큰일 났네.');
    await say('', '남자는 비틀거리며 카운터 앞을 지나간다. 코트 주머니가 바로 눈앞이다.');
    await black(true, 600);
    setScene(pocket());
    await black(false, 700);
    await explore({
      prompt: '지금이다. 코트 주머니를 누르세요.',
      need: ['c7s_pocket'],
      action: '손을 거둔다',
      spots: [
        { id:'c7s_pocket', label:'코트 주머니', x:860, y:330, w:320, h:160, look: async () => {
          const h = document.getElementById('c7hand');
          if (h){ h.style.transform = 'translate(470px,-196px)'; await wait(1700); hide('c7slip'); show('c7tip'); h.style.transform = 'translate(-200px,160px)'; }
          await say('', '스치듯, 영수증을 코트 주머니에 밀어 넣는다.');
          clue('c7_receipt');
        }},
      ],
    });
    await say('손님', '아, 죄송합니다. 부딪혔죠.');
    await say('지아', '…아니에요. 조심히 가세요.');
    SND.chime(); caption('[출입문 열림 알림음]');
    await say('', '남자는 아무것도 모른 채 안개 속으로 나갔다.');
    await black(true, 700);
    await enterCafe(); hide('c7rp'); setT('00:17');
    await black(false, 900);
    await say('', '모니터에는 원격 접속 기록 창이 아직 열려 있다.');
    await say('', '세현캐피탈 비서실 VPN. 그리고 접속 주소 숫자들.');
    await say('지아', '이걸 남기면 3만 원 얘기도 같이 나오겠지.', 'inner');
    const e = await choose(['휴대폰으로 화면을 찍어 둔다', '무서워. 로그 창을 닫는다'], '', '어떻게 할까.');
    G.state.flags.ev7 = e === 0;
    if (e === 0){
      flash(); SND.shutter(); caption('[찰칵]');
      await say('', '찰칵. 접속 기록 화면이 사진첩에 들어갔다.');
      await say('지아', '점장님한테 혼나는 건, 그때 가서 혼나면 되지.', 'inner');
    } else {
      await say('', '창이 닫힌다. 배치도에는 「4번 1인실 · 입실 00:15」만 남았다.');
      await say('지아', '나는 아무것도 못 봤어. 아무것도.', 'inner');
    }
    return 'ending';
  },
  async ending(){
    await black(true, 1400);
    stopAllLoops(2.5); bgm(null); FX.rainRect = null; setClock('00:20 · 안개');
    setScene(street());
    await black(false, 1800);
    await say('', '창밖, 안개 속으로 남자가 걸어간다.');
    await say('', '코트 주머니 끝에 하얀 종이 귀퉁이가 살짝 나와 있다.');
    await say('지아', '꼭 갖고 계세요. 그거.', 'inner');
    await say('', '가로등이 하나씩 남자를 지나 보냈다. 그리고 안개가 남자를 삼켰다.');
    showDlg(false); setClock('');
    await black(true, 2200);
    await motif(6);
    await card('제 7 장 끝', '한지아의 밤', '새벽서재 스터디카페');
    await card('', '다음 날 오전 8시 40분', '');
    return 'end';
  },
  async end(){
    showDlg(false); setScene(''); await black(true, 10);
    await chapterEnd(7, G.state.flags.ev7 ? '원격 접속 기록 화면을 찍어 두었다' : '남기지 않았다');
    return null;
  },
};

window.CH7 = { no:7, title:'지워진 세 시간', first:'intro', secs, CLUES };
})();
