'use strict';
/* 4장 「완벽한 얼굴」 — 박정호, 빛결 사진관, 18:20 흐림 (비 오기 전) */
(function(){

const CLUES = {
  c4_cloud:  { t:'18:20, 아직 마른 길', d:'구름만 잔뜩 끼었고 비는 아직 한 방울도 안 왔다. 라디오 예보: 밤 8시부터 서울 전역에 시간당 15mm 이상 강한 비.' },
  c4_clack:  { t:'딸깍', d:'정장 손님이 계산대 앞에서 은색 민트 캔디 틴케이스를 열었다 닫았다. 딸깍.' },
  c4_tele:   { t:'400mm 망원렌즈', d:'사진 스물세 장 모두 400mm 망원렌즈로 수십 미터 밖에서 찍었다. 찍힌 남자는 한 번도 카메라를 보지 않았다.' },
  c4_hidden: { t:'숨어서 찍은 사진', d:'사진 앞쪽에 흐릿한 나뭇잎, 기둥, 유리창 틀. 무언가 뒤에 숨어서 찍었다.' },
  c4_lefty:  { t:'왼손잡이, 오른손목 시계', d:'사진 속 남자는 왼손으로 컵을 들고 왼손으로 펜을 쥔다. 시계는 오른손목. 유리 4시 방향에 실금이 보일락 말락.' },
  c4_angles: { t:'정면·좌우 15도·눈 감는 프레임', d:'요청서: 정면 0도, 좌 15도, 우 15도, 눈 감았다 뜨는 중간 프레임까지 해상도 균일하게. 피부 보정은 하지 말 것. 초상화가 아니라 얼굴 인식용 자료다.' },
  c4_call:   { t:'유리 너머의 통화', d:'손님이 가게 앞에서 한 말: 「…네, 안면인식 통과할 해상도 나왔습니다. 다음 단계 넘어가시죠.」' },
};

/* ───────── 소리 (이 장 전용) ───────── */
// 낡은 라디오: 잡음 + 멀리서 흐르는 듯한 화음
function radioLoop(out){
  const s = src(), bp = filt('bandpass', 1800, 1.1); s.connect(bp).connect(g(.05)).connect(out);
  const mix = g(0), lfo = A.ctx.createOscillator(); lfo.frequency.value = .18; const lg = g(.025); lfo.connect(lg).connect(mix.gain);
  const lp = filt('lowpass', 900); mix.connect(lp).connect(out);
  const os = [220, 277.18, 329.63].map(f => { const o = A.ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(g(.4)).connect(mix); return o; });
  [s, lfo, ...os].forEach(n => n.start()); return [s, lfo, ...os];
}
// 바깥 거리: 낮게 깔린 차 소리
function streetLoop(out){ const s = src(), lp = filt('lowpass', 320); s.connect(lp).connect(g(.25)).connect(out); s.start(0, Math.random()*2); return [s]; }
// 보정할수록 커지는 낮은 울림
function droneLoop(out){
  const lp = filt('lowpass', 380); lp.connect(out);
  const os = [55, 55.6, 82.4].map((f, i) => { const o = A.ctx.createOscillator(); o.type = i < 2 ? 'sawtooth' : 'sine'; o.frequency.value = f; o.connect(g(i < 2 ? .06 : .1)).connect(lp); o.start(); return o; });
  return os;
}
const tok = () => { if (A.ctx) SND.tick(A.ctx.currentTime, 820, .45); };
const blip = v => { if (A.ctx) SND.tick(A.ctx.currentTime, 2200 + v*8, .12); };

/* ───────── 사진관 그림 (1600×900) ───────── */
function guestFig(){
  // 짙은 정장의 뒷모습 (발 위치가 원점). 얼굴은 보이지 않는다.
  return '<g id="guest" style="display:none">'
    + '<ellipse cx="0" cy="0" rx="58" ry="10" fill="#000" opacity=".5"/>'
    + '<path d="M-26 0 L-22 -100 L22 -100 L26 0 L11 0 L4 -74 L-4 -74 L-11 0z" fill="#15171b"/>'
    + '<ellipse cx="-18" cy="-2" rx="14" ry="6" fill="#050505"/><ellipse cx="18" cy="-2" rx="14" ry="6" fill="#050505"/><path d="M-26 -4 q6 -3 12 -2" stroke="#5a5a5a" stroke-width="2" fill="none"/>'
    + '<path d="M-48 -92 Q-55 -168 -44 -196 Q0 -214 44 -196 Q55 -168 48 -92 L30 -84 L-30 -84z" fill="#23262d" stroke="#101216" stroke-width="2"/>'
    + '<path d="M0 -150 L0 -86" stroke="#15171b" stroke-width="2"/><path d="M-30 -196 Q0 -186 30 -196" stroke="#2f333b" stroke-width="3" fill="none"/>'
    + '<path d="M-14 -204 L0 -196 L14 -204 L12 -210 L-12 -210z" fill="#d9d8d3"/>'
    + '<rect x="-10" y="-214" width="20" height="12" fill="#a8866e"/>'
    + '<ellipse cx="-23" cy="-224" rx="5" ry="8" fill="#9c7a63"/><ellipse cx="23" cy="-224" rx="5" ry="8" fill="#9c7a63"/>'
    + '<circle cx="0" cy="-230" r="24" fill="#141313"/><path d="M-22 -222 Q0 -214 22 -222 L20 -212 Q0 -206 -20 -212z" fill="#1d1b1a"/>'
    + '<path d="M-42 -186 Q-56 -136 -48 -96" stroke="#23262d" stroke-width="18" fill="none" stroke-linecap="round"/>'
    + '<path d="M42 -186 Q58 -150 50 -116" stroke="#23262d" stroke-width="18" fill="none" stroke-linecap="round"/>'
    + '<ellipse cx="-48" cy="-90" rx="8" ry="10" fill="#a8866e"/><ellipse cx="50" cy="-110" rx="9" ry="8" fill="#a8866e"/>'
    + '<g id="tin" style="display:none"><rect x="54" y="-122" width="22" height="14" rx="4" fill="#cfd5da" stroke="#7d868d" stroke-width="1.5"/><rect x="56" y="-121" width="18" height="3" rx="1.5" fill="#fff" opacity=".8"/></g>'
    + '</g>';
}
function guestOutFig(){
  // 유리창 밖 가로등 아래에서 통화하는 뒷모습 (작게)
  return '<g id="guestOut" style="display:none" transform="translate(330 588) scale(.62)">'
    + '<ellipse cx="0" cy="0" rx="50" ry="8" fill="#000" opacity=".5"/>'
    + '<path d="M-24 0 L-20 -100 L20 -100 L24 0 L10 0 L4 -74 L-4 -74 L-10 0z" fill="#0b0c0f"/>'
    + '<path d="M-46 -92 Q-52 -168 -42 -196 Q0 -212 42 -196 Q52 -168 46 -92z" fill="#121419"/>'
    + '<circle cx="0" cy="-228" r="23" fill="#0b0b0b"/>'
    + '<path d="M40 -186 Q62 -200 34 -226" stroke="#121419" stroke-width="18" fill="none" stroke-linecap="round"/>'
    + '<rect x="24" y="-240" width="9" height="18" rx="2" fill="#9ec3ff" opacity=".8"/>'
    + '<path d="M-42 -186 Q-54 -136 -46 -96" stroke="#121419" stroke-width="18" fill="none" stroke-linecap="round"/>'
    + '</g>';
}
function frames(){
  // 벽의 가족사진: 얼굴 없는 실루엣
  const fam = (x, y, w, h, heads) => '<g><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#e8dcc4" stroke="#1a1410" stroke-width="7"/>'
    + '<rect x="'+(x+10)+'" y="'+(y+10)+'" width="'+(w-20)+'" height="'+(h-20)+'" fill="url(#sepia)"/>'
    + heads.map(([hx, hy, r]) => '<circle cx="'+(x+hx)+'" cy="'+(y+hy)+'" r="'+r+'" fill="#5c4634" opacity=".85"/><path d="M'+(x+hx-r*1.7)+' '+(y+h-10)+' Q'+(x+hx)+' '+(y+hy+r*.6)+' '+(x+hx+r*1.7)+' '+(y+h-10)+'z" fill="#5c4634" opacity=".7"/>').join('') + '</g>';
  return fam(668, 156, 124, 98, [[38,46,12],[70,40,14],[96,58,9]])
    + fam(812, 146, 136, 116, [[68,56,20]])
    + fam(968, 158, 104, 90, [[34,44,11],[66,44,11]]);
}
function studio(late){
  const sky = late ? ['#161b29','#2b2d3d','#4a3d46'] : ['#3a4459','#7a7286','#cf9a76'];
  const lit = late ? .75 : .3;
  const bld = late ? '#0f121a' : '#232837';
  const wins = (() => { let s = ''; for (let i = 0; i < 18; i++){ const x = 70 + (i*53)%390, y = 340 + ((i*37)%5)*22; if ((i*7)%3 || late) s += '<rect x="'+x+'" y="'+y+'" width="9" height="12" fill="#f4d9a2" opacity="'+(late ? .55 + (i%3)*.12 : .18)+'"/>'; } return s; })();
  const planks = [700, 740, 790, 850].map(y => '<line x1="0" y1="'+y+'" x2="1600" y2="'+y+'" stroke="#120c08" stroke-width="2" opacity=".6"/>').join('')
    + [0,1,2,3,4,5,6,7,8,9,10].map(i => '<line x1="'+(i*160)+'" y1="680" x2="'+(800+(i*160-800)*1.6)+'" y2="900" stroke="#120c08" stroke-width="2" opacity=".4"/>').join('');
  return '<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">'
  + '<defs>'
  + '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+sky[0]+'"/><stop offset=".62" stop-color="'+sky[1]+'"/><stop offset="1" stop-color="'+sky[2]+'"/></linearGradient>'
  + '<linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#241d19"/><stop offset="1" stop-color="#3a2f27"/></linearGradient>'
  + '<linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b2b20"/><stop offset="1" stop-color="#140d09"/></linearGradient>'
  + '<linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6d4d35"/><stop offset="1" stop-color="#3a281b"/></linearGradient>'
  + '<linearGradient id="sepia" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9b08a"/><stop offset="1" stop-color="#9c7f5c"/></linearGradient>'
  + '<linearGradient id="roll" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5e6064"/><stop offset=".45" stop-color="#8a8c90"/><stop offset="1" stop-color="#55575b"/></linearGradient>'
  + '<linearGradient id="sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".09"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>'
  + '<linearGradient id="screen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a3a52"/><stop offset="1" stop-color="#101824"/></linearGradient>'
  + '<radialGradient id="lampG" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#ffd8a0" stop-opacity=".5"/><stop offset="1" stop-color="#ffd8a0" stop-opacity="0"/></radialGradient>'
  + '<radialGradient id="streetG" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffcf88" stop-opacity=".9"/><stop offset="1" stop-color="#ffcf88" stop-opacity="0"/></radialGradient>'
  + '<filter id="b4"><feGaussianBlur stdDeviation="4"/></filter><filter id="b10"><feGaussianBlur stdDeviation="10"/></filter>'
  + '<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="12"/></filter>'
  + '<clipPath id="winclip"><rect x="48" y="138" width="424" height="454"/></clipPath>'
  + '</defs>'
  + '<style>.dial{animation:dl 4s ease-in-out infinite}@keyframes dl{50%{opacity:.6}}.drop{animation:dr 5s ease-in 1 forwards}@keyframes dr{0%{transform:scale(.2);opacity:0}8%{transform:none;opacity:1}60%{transform:none}100%{transform:translateY(46px)}}</style>'
  // 벽·바닥
  + '<rect id="c4studio" width="1600" height="680" fill="url(#wall)"/><rect y="680" width="1600" height="220" fill="url(#floor)"/>' + planks
  + '<rect y="674" width="1600" height="8" fill="#140e0a"/>'
  // 진열창과 바깥
  + '<rect x="34" y="124" width="452" height="482" fill="#120d0a"/>'
  + '<g clip-path="url(#winclip)">'
  + '<rect x="48" y="138" width="424" height="454" fill="url(#sky)"/>'
  + '<g filter="url(#b10)" opacity=".9"><ellipse cx="150" cy="190" rx="150" ry="34" fill="#1c2030" opacity=".45"/><ellipse cx="380" cy="230" rx="170" ry="40" fill="#1c2030" opacity=".4"/><ellipse cx="260" cy="280" rx="200" ry="30" fill="#fff" opacity=".06"/></g>'
  + '<path d="M48 330 L110 330 L110 300 L170 300 L170 340 L230 340 L230 280 L300 280 L300 320 L360 320 L360 296 L472 296 L472 470 L48 470z" fill="'+bld+'"/>' + wins
  // 길 건너 꽃집
  + '<rect x="70" y="430" width="250" height="112" fill="#2a2622"/><rect x="86" y="452" width="218" height="80" fill="#f0d9a8" opacity="'+lit+'"/>'
  + '<path d="M62 430 L328 430 L318 412 L72 412z" fill="#6a3b34"/>' + [0,1,2,3,4,5,6].map(i => '<rect x="'+(76+i*36)+'" y="412" width="18" height="18" fill="#d9cbb5" opacity=".5"/>').join('')
  + (late ? '' : '<g><rect x="120" y="510" width="26" height="30" fill="#4b5a3a"/><circle cx="126" cy="504" r="9" fill="#b85a6a"/><circle cx="140" cy="500" r="8" fill="#e0b25a"/><rect x="250" y="512" width="24" height="28" fill="#4b5a3a"/><circle cx="262" cy="502" r="10" fill="#c97a8a"/></g>')
  + '<rect x="48" y="540" width="424" height="52" fill="'+(late ? '#202328' : '#3a3d42')+'"/><rect x="48" y="538" width="424" height="4" fill="#55585e"/>'
  // 가로등
  + '<rect x="404" y="250" width="7" height="342" fill="#1c1e22"/><path d="M392 250 L424 250 L418 262 L398 262z" fill="#2a2c30"/>'
  + '<ellipse cx="408" cy="266" rx="'+(late ? 80 : 30)+'" ry="'+(late ? 80 : 30)+'" fill="url(#streetG)" opacity="'+(late ? .8 : .35)+'"/>'
  + (late ? '<ellipse cx="380" cy="575" rx="120" ry="18" fill="#ffcf88" opacity=".18" filter="url(#b4)"/>' : '')
  + guestOutFig()
  + '</g>'
  // 진열창 틀, 금박 글씨(안에서 보니 거꾸로), 유리 반사
  + '<rect x="34" y="124" width="452" height="482" fill="none" stroke="#2a1f18" stroke-width="14"/><rect x="255" y="124" width="10" height="482" fill="#2a1f18"/>'
  + '<g transform="translate(260 236) scale(-1 1)" opacity=".62"><text x="0" y="0" text-anchor="middle" font-size="50" fill="#d9b86a" font-family="Noto Serif KR,serif" font-weight="700" letter-spacing="4">빛결 사진관</text>'
  + '<text x="0" y="38" text-anchor="middle" font-size="20" fill="#d9b86a" font-family="sans-serif" letter-spacing="6">증명 · 가족 · 프로필</text></g>'
  + '<path d="M48 138 L200 138 L48 360z M300 138 L380 138 L130 592 L48 592z" fill="url(#sheen)"/>'
  + '<g id="drop" style="display:none"><g class="drop" style="transform-origin:206px 252px"><ellipse cx="206" cy="252" rx="6" ry="7.5" fill="#cfe3f2" opacity=".55"/><ellipse cx="204" cy="249" rx="2" ry="2.6" fill="#fff" opacity=".9"/></g></g>'
  // 출입문
  + '<g><rect x="496" y="156" width="118" height="524" fill="#1a130e" stroke="#2a1f18" stroke-width="8"/><rect x="508" y="170" width="94" height="300" fill="url(#sky)" opacity=".75"/>'
  + '<rect x="508" y="170" width="94" height="300" fill="url(#sheen)"/><rect x="504" y="400" width="10" height="90" rx="4" fill="#b59a6a"/>'
  + '<path d="M552 158 L552 176" stroke="#b59a6a" stroke-width="2"/><path d="M542 192 Q552 172 562 192z" fill="#d9b86a"/><circle cx="552" cy="194" r="3" fill="#8a6a30"/>'
  + '<rect x="520" y="200" width="70" height="40" rx="4" fill="#e8dcc4" opacity=".85"/><path d="M530 200 L555 186 L580 200" stroke="#8a7a60" stroke-width="1.5" fill="none"/></g>'
  // 벽 사진
  + frames()
  // 선반과 라디오
  + '<rect x="652" y="380" width="226" height="12" fill="#5a3f2b"/><path d="M664 392 L676 410 M864 392 L852 410" stroke="#3a281b" stroke-width="6"/>'
  + '<g><rect x="682" y="318" width="118" height="62" rx="10" fill="#6b4a30" stroke="#2c1c12" stroke-width="3"/>'
  + [0,1,2,3,4].map(i => '<circle cx="'+(700+(i%3)*12)+'" cy="'+(336+Math.floor(i/3)*14+(i%3)*0)+'" r="3.5" fill="#2c1c12"/>').join('')
  + '<rect x="742" y="330" width="46" height="18" rx="3" fill="#f2c46a" class="dial" opacity=".9"/><line x1="752" y1="331" x2="752" y2="347" stroke="#7a2a1a" stroke-width="2"/>'
  + '<circle cx="752" cy="364" r="6" fill="#2c1c12"/><circle cx="776" cy="364" r="6" fill="#2c1c12"/><path d="M790 318 L830 252" stroke="#8a8a8a" stroke-width="2"/></g>'
  + '<g><path d="M832 380 L840 350 L862 350 L870 380z" fill="#7a5040"/><path d="M851 350 q-14 -30 -26 -22 M851 350 q4 -36 16 -34 M851 350 q16 -20 28 -10" stroke="#4f6a3a" stroke-width="5" fill="none" stroke-linecap="round"/></g>'
  // 매달린 등
  + '<line x1="1000" y1="0" x2="1000" y2="98" stroke="#111" stroke-width="3"/><path d="M962 128 L1038 128 L1018 96 L982 96z" fill="#2b3a33"/>'
  + '<ellipse cx="1000" cy="128" rx="38" ry="6" fill="#ffe2b0"/><path d="M962 128 L1038 128 L1200 520 L800 520z" fill="url(#lampG)"/>'
  // 계산대, 모니터, USB와 요청서
  + '<rect x="690" y="505" width="500" height="22" fill="#8a6a4c"/><rect x="694" y="527" width="492" height="160" fill="url(#wood)"/>'
  + '<path d="M760 540 L760 676 M880 540 L880 676 M1000 540 L1000 676 M1120 540 L1120 676" stroke="#2a1c12" stroke-width="2" opacity=".6"/>'
  + '<g id="mon"><rect x="992" y="470" width="16" height="36" fill="#2a2a2c"/><rect x="960" y="500" width="80" height="7" rx="3" fill="#2a2a2c"/>'
  + '<rect x="896" y="334" width="208" height="140" rx="6" fill="#0d0d0f"/><rect x="904" y="342" width="192" height="122" fill="url(#screen)"/>'
  + (late ? [0,1,2,3].map(i => '<rect x="'+(912+i*46)+'" y="372" width="40" height="52" fill="#a99a8a" opacity=".55"/>').join('') : [0,1,2,3,4,5].map(i => '<rect x="'+(914+(i%3)*58)+'" y="'+(352+Math.floor(i/3)*52)+'" width="50" height="44" fill="#4a5a70" opacity=".5"/>').join(''))
  + '<rect x="904" y="342" width="192" height="122" fill="#9ec3ff" opacity=".06"/></g>'
  + '<g id="usb"><rect x="768" y="494" width="34" height="12" rx="3" fill="#111"/><rect x="802" y="497" width="10" height="7" fill="#9a9a9a"/></g>'
  + '<path id="reqpaper" d="M816 506 L824 488 L878 488 L872 506z" fill="#efe9dc"/>'
  + '<rect x="720" y="496" width="38" height="10" fill="#c8b48e"/><line x1="1130" y1="500" x2="1170" y2="494" stroke="#1a1a1a" stroke-width="3"/>'
  // 촬영 공간: 배경지, 조명, 카메라
  + '<rect x="1196" y="138" width="370" height="12" rx="6" fill="#1b1b1d"/><rect x="1214" y="150" width="334" height="530" fill="url(#roll)"/>'
  + '<path d="M1214 680 Q1214 760 1170 790 L1590 790 Q1548 760 1548 680z" fill="#6d6f73"/>'
  + '<g transform="rotate(-18 1290 270)"><rect x="1236" y="216" width="110" height="110" rx="6" fill="#d9d9d6" opacity="'+(late ? .5 : .75)+'"/><rect x="1240" y="220" width="102" height="102" fill="#f4f1ea" opacity=".35"/></g>'
  + '<path d="M1300 330 L1300 700 M1300 640 L1260 720 M1300 640 L1340 720" stroke="#1c1c1e" stroke-width="5"/>'
  + '<path d="M1450 440 L1450 650 M1450 600 L1400 740 M1450 600 L1500 740 M1450 600 L1452 740" stroke="#1a1a1c" stroke-width="6"/>'
  + '<rect x="1412" y="398" width="78" height="48" rx="6" fill="#1d1e20"/><rect x="1388" y="408" width="30" height="30" rx="4" fill="#2c2d30"/><circle cx="1396" cy="423" r="11" fill="#0b0c0e" stroke="#555" stroke-width="2"/><rect x="1428" y="390" width="22" height="10" fill="#1d1e20"/>'
  + (late ? '<rect width="1600" height="900" fill="#05070c" opacity=".16"/>' : '')
  + guestFig()
  + '</svg>';
}

function walk(id, from, to, ms){
  // from, to: [x, y, 크기]
  const el = document.getElementById(id); if (!el) return Promise.resolve();
  el.style.display = '';
  return new Promise(res => { const t0 = performance.now();
    (function step(now){ const k = Math.min(1, (now - t0)/ms), e = k < .5 ? 2*k*k : 1 - Math.pow(-2*k + 2, 2)/2;
      const x = from[0] + (to[0]-from[0])*e, y = from[1] + (to[1]-from[1])*e, s = from[2] + (to[2]-from[2])*e, bob = Math.sin(k*ms/110)*3*(k < 1);
      el.setAttribute('transform', 'translate('+x.toFixed(1)+' '+(y+bob).toFixed(1)+') scale('+s.toFixed(3)+')');
      if (k < 1) requestAnimationFrame(step); else res(); })(t0); });
}
const hide = id => { const e = document.getElementById(id); if (e) e.style.display = 'none'; };
const show = id => { const e = document.getElementById(id); if (e) e.style.display = ''; };
const DOOR = [556, 690, 1.0], DESK = [830, 862, 1.62];
function sceneDim(v){ const s = document.getElementById('scene'); if (s) s.style.filter = v ? 'brightness('+v+') saturate('+(.6 + v*.4)+')' : ''; }

/* ───────── USB 속 사진 (480×320, 망원으로 몰래 찍힌 일상) ───────── */
const PDEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'
  + '<filter id="c4b2"><feGaussianBlur stdDeviation="1.6"/></filter><filter id="c4b5" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter>'
  + '<filter id="c4b14" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14"/></filter>'
  + '<filter id="c4n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>'
  + '<radialGradient id="c4vig" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>'
  + '<radialGradient id="c4fbg" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="#6c7075"/><stop offset="1" stop-color="#2c2f33"/></radialGradient>'
  + '<filter id="c4fblur" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur id="c4fsd" stdDeviation="9"/></filter>'
  + '</defs></svg>';
const COAT = '#6b7178', HAIR = '#1d1a18', SKIN = '#b08b72';
function man(x, y, s, pose){
  // 회색 트렌치코트의 남자. 얼굴은 늘 돌아가 있거나 숙여져 있다.
  const T = 'translate('+x+' '+y+') scale('+s+')';
  if (pose === 'back' || pose === 'side'){
    const side = pose === 'side';
    return '<g transform="'+T+'"><ellipse cx="0" cy="0" rx="22" ry="4" fill="#000" opacity=".35"/>'
      + '<path d="M-11 0 L-9 -46 L9 -46 L11 0 L5 0 L2 -34 L-2 -34 L-5 0z" fill="#26282b"/>'
      + '<path d="M'+(side?-17:-21)+' -38 Q-24 -80 -19 -94 Q0 -102 19 -94 Q24 -80 '+(side?17:21)+' -38z" fill="'+COAT+'"/><path d="M-20 -62 L20 -62" stroke="#575c62" stroke-width="3"/>'
      + '<path d="M-19 -92 Q-25 -70 -21 -50" stroke="'+COAT+'" stroke-width="8" fill="none" stroke-linecap="round"/>'
      + (side ? '<path d="M19 -92 Q28 -80 22 -72" stroke="'+COAT+'" stroke-width="8" fill="none" stroke-linecap="round"/><rect x="18" y="-80" width="7" height="11" rx="1.5" fill="#1a1d22"/><rect x="19" y="-79" width="5" height="8" fill="#9ec3ff" opacity=".6"/>'
              : '<path d="M19 -92 Q25 -70 21 -50" stroke="'+COAT+'" stroke-width="8" fill="none" stroke-linecap="round"/>')
      + '<circle cx="0" cy="-108" r="11" fill="'+HAIR+'"/>' + (side ? '<path d="M6 -104 Q12 -100 9 -95 Q4 -96 3 -100z" fill="'+SKIN+'"/><ellipse cx="-2" cy="-104" rx="2.5" ry="4" fill="'+SKIN+'"/>' : '<rect x="-4" y="-99" width="8" height="5" fill="'+SKIN+'"/>')
      + '</g>';
  }
  // 앉아서 고개를 숙인 정면: 'cup' 왼손(화면 오른쪽)에 컵, 'pen' 왼손에 펜. 시계는 오른손목(화면 왼쪽).
  const cup = pose === 'cup';
  return '<g transform="'+T+'">'
    + '<path d="M-26 0 Q-30 -50 -22 -62 Q0 -72 22 -62 Q30 -50 26 0z" fill="'+COAT+'"/><path d="M-6 -66 L0 -40 L6 -66z" fill="#d6d4cf"/>'
    + '<circle cx="0" cy="-74" r="13" fill="'+HAIR+'"/><path d="M-8 -64 Q0 -60 8 -64 L7 -61 Q0 -58 -7 -61z" fill="'+SKIN+'"/>'
    // 오른팔(화면 왼쪽): 탁자 위에 놓인 손목과 은색 시계
    + '<path d="M-22 -58 Q-34 -30 -30 -6 L-8 -4" stroke="'+COAT+'" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    + '<ellipse cx="-4" cy="-4" rx="6" ry="4" fill="'+SKIN+'"/>'
    + '<rect x="-17" y="-8" width="7" height="8" rx="1.5" fill="#d7dde2" stroke="#7d868d" stroke-width=".8"/><path d="M-12.5 -3.5 L-11 -2" stroke="#fff" stroke-width=".7" opacity=".8"/>'
    + (cup
      ? '<path d="M22 -58 Q34 -30 26 -18 L14 -34" stroke="'+COAT+'" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="12" cy="-36" rx="5.5" ry="5" fill="'+SKIN+'"/><path d="M6 -48 L18 -48 L16 -30 L8 -30z" fill="#f1eee8"/><ellipse cx="12" cy="-48" rx="6" ry="1.6" fill="#5a3a24"/>'
      : '<path d="M22 -58 Q34 -30 30 -6 L12 -4" stroke="'+COAT+'" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="10" cy="-4" rx="6" ry="4" fill="'+SKIN+'"/><path d="M8 -2 L-2 8" stroke="#111" stroke-width="1.6"/>')
    + '</g>';
}
const noise = () => '<rect width="480" height="320" filter="url(#c4n)" opacity=".2" style="mix-blend-mode:overlay"/><rect width="480" height="320" fill="url(#c4vig)"/>';
// 장면마다 { svg, zones }. zones: [x, y, w, h] (480×320 기준)
const SCENES = [
  { name:'횡단보도', when:'오전', mins:[[7,42],[7,43],[7,44]], dist:60, draw(dx){
      const mx = 260 + dx*22, my = 298, s = 1.15;
      return { svg: '<rect width="480" height="320" fill="#8b9096"/>'
        + '<g filter="url(#c4b5)"><rect x="40" y="20" width="120" height="190" fill="#5f666d"/><rect x="180" y="0" width="140" height="210" fill="#727980"/><rect x="340" y="30" width="150" height="180" fill="#596067"/>'
        + [0,1,2,3,4,5].map(i => '<rect x="'+(196+(i%3)*40)+'" y="'+(30+Math.floor(i/3)*60)+'" width="24" height="34" fill="#9aa3ab"/>').join('') + '</g>'
        + '<rect y="210" width="480" height="110" fill="#4b4e52"/><g filter="url(#c4b2)">' + [0,1,2,3,4].map(i => '<rect x="0" y="'+(226+i*18)+'" width="480" height="8" fill="#d8d8d4" opacity=".75"/>').join('') + '</g>'
        + '<g filter="url(#c4b5)"><ellipse cx="90" cy="236" rx="10" ry="26" fill="#2d3540"/><ellipse cx="380" cy="240" rx="12" ry="28" fill="#6a4a40"/><ellipse cx="420" cy="232" rx="9" ry="24" fill="#2a2a30"/></g>'
        + man(mx, my, s, 'back')
        + '<g filter="url(#c4b14)"><ellipse cx="30" cy="80" rx="80" ry="60" fill="#1f2a1c"/><ellipse cx="70" cy="230" rx="70" ry="90" fill="#243020"/><ellipse cx="10" cy="320" rx="90" ry="60" fill="#1a2418"/><ellipse cx="160" cy="0" rx="120" ry="30" fill="#2a3826"/></g>',
        person:[mx-26*s, my-122*s, 52*s, 124*s], cover:[0,0,140,320] };
  }},
  { name:'카페 창가', when:'오후', mins:[[12,31],[12,36],[12,44]], dist:45, draw(dx){
      const mx = 250 + dx*16, my = 236, s = 1.55;
      return { svg: '<rect width="480" height="320" fill="#3a2c22"/>'
        + '<g filter="url(#c4b5)"><rect x="0" y="40" width="480" height="10" fill="#5a4030"/><rect x="0" y="110" width="480" height="8" fill="#5a4030"/>'
        + [0,1,2,3,4,5,6,7].map(i => '<circle cx="'+(30+i*60)+'" cy="'+(20+(i%2)*14)+'" r="12" fill="#ffd9a0" opacity=".6"/>').join('')
        + [0,1,2,3,4,5,6,7,8,9].map(i => '<rect x="'+(20+i*46)+'" y="'+(70+(i%3)*4)+'" width="22" height="36" fill="'+['#7a5a3a','#a08060','#5a6a5a'][i%3]+'"/>').join('') + '</g>'
        + man(mx, my, s, 'cup')
        + '<rect y="'+my+'" width="480" height="'+(320-my)+'" fill="#6b5644"/><rect y="'+my+'" width="480" height="4" fill="#8a7058"/>'
        + '<path d="M0 0 L120 0 L0 200z M260 0 L330 0 L120 320 L60 320z" fill="#fff" opacity=".08"/>'
        + '<g filter="url(#c4b14)"><rect x="46" y="-20" width="46" height="360" fill="#121416"/></g><g filter="url(#c4b5)"><ellipse cx="420" cy="150" rx="40" ry="90" fill="#cfd6dc" opacity=".12"/></g>',
        person:[mx-30*s, my-90*s, 60*s, 30*s], cover:[30,0,80,320], hand:[mx-36*s, my-60*s, 72*s, 64*s], lefty:'cup' };
  }},
  { name:'지하주차장', when:'오전', mins:[[8,4],[8,6]], dist:70, draw(dx){
      const mx = 300 + dx*14, my = 286, s = 1.15;
      return { svg: '<rect width="480" height="320" fill="#3c3f42"/><rect width="480" height="70" fill="#2a2c2e"/>'
        + '<g filter="url(#c4b2)">' + [0,1,2].map(i => '<rect x="'+(40+i*160)+'" y="58" width="90" height="6" fill="#e8f0e0" opacity=".8"/>').join('') + '</g>'
        + '<rect x="120" y="70" width="34" height="230" fill="#55595d"/><rect y="280" width="480" height="40" fill="#2e3033"/><path d="M0 300 L480 300" stroke="#c9b24a" stroke-width="3" opacity=".6"/>'
        + '<path d="M170 270 Q178 236 220 230 L260 206 Q300 196 350 202 L394 226 Q420 232 424 256 L424 276 L170 276z" fill="#111316"/><path d="M262 210 L300 202 Q336 200 352 206 L380 226 L250 228z" fill="#2c3440"/>'
        + '<circle cx="214" cy="280" r="15" fill="#070708"/><circle cx="382" cy="280" r="15" fill="#070708"/><path d="M176 252 L420 252" stroke="#3a3d42" stroke-width="2"/>'
        + man(mx, my, s, 'side')
        + '<g filter="url(#c4b14)"><rect x="410" y="-20" width="90" height="360" fill="#25272a"/></g>',
        person:[mx-26*s, my-122*s, 52*s, 124*s], cover:[395,0,85,320] };
  }},
  { name:'회사 앞', when:'오전', mins:[[8,51],[8,53],[8,55]], dist:80, draw(dx){
      const mx = 230 + dx*20, my = 298, s = 1.3;
      return { svg: '<rect width="480" height="320" fill="#5a6a7a"/>'
        + '<g filter="url(#c4b5)">' + [0,1,2,3,4,5,6,7,8,9,10,11].map(i => '<rect x="'+((i%6)*82)+'" y="'+(Math.floor(i/6)*100)+'" width="76" height="94" fill="#8aa0b4" opacity="'+(.35+(i%4)*.1)+'"/>').join('')
        + '<rect x="160" y="190" width="150" height="110" fill="#2b3540"/><rect x="170" y="200" width="130" height="100" fill="#d9e2ea" opacity=".25"/></g>'
        + '<rect y="290" width="480" height="30" fill="#6e7276"/>'
        + man(mx, my, s, 'side'),
        person:[mx-26*s, my-122*s, 52*s, 124*s] };
  }},
  { name:'편의점 앞', when:'오후', mins:[[13,8],[13,12]], dist:55, draw(dx){
      const mx = 236 + dx*16, my = 236, s = 1.5;
      return { svg: '<rect width="480" height="320" fill="#d6dcd6"/>'
        + '<g filter="url(#c4b5)"><rect x="0" y="0" width="480" height="40" fill="#3f8a5a"/><rect x="0" y="40" width="480" height="150" fill="#eef2ee"/>'
        + [0,1,2,3,4,5].map(i => '<rect x="'+(20+i*78)+'" y="60" width="60" height="110" fill="'+['#c95a4a','#e0b25a','#5a7ac9'][i%3]+'" opacity=".35"/>').join('') + '</g>'
        + man(mx, my, s, 'pen')
        + '<rect y="'+my+'" width="480" height="'+(320-my)+'" fill="#5f7268"/><rect x="'+(mx-6)+'" y="'+(my+2)+'" width="34" height="22" fill="#f4f2ec" transform="rotate(-6 '+mx+' '+my+')"/>'
        + '<g filter="url(#c4b14)"><path d="M-40 330 Q60 250 220 290 L240 340z" fill="#1b1d22"/></g>',
        person:[mx-30*s, my-90*s, 60*s, 30*s], cover:[0,260,210,60], hand:[mx-36*s, my-32*s, 72*s, 40*s], lefty:'pen' };
  }},
  { name:'아파트 앞', when:'오전', mins:[[7,28],[7,31]], dist:120, draw(dx){
      const mx = 230 + dx*24, my = 296, s = .95;
      return { svg: '<rect width="480" height="320" fill="#9aa0a3"/>'
        + '<g filter="url(#c4b5)"><rect x="60" y="30" width="360" height="260" fill="#c7c3b8"/>' + [0,1,2,3,4,5,6,7,8,9,10,11].map(i => '<rect x="'+(80+(i%4)*84)+'" y="'+(44+Math.floor(i/4)*76)+'" width="66" height="54" fill="#6a7276" opacity=".6"/>').join('')
        + '<rect x="190" y="220" width="100" height="70" fill="#3a3e42"/></g><rect y="290" width="480" height="30" fill="#7a7e80"/>'
        + man(mx, my, s, 'back')
        + '<g filter="url(#c4b14)"><path d="M-20 40 Q120 10 300 60 Q380 30 500 50" stroke="#20261c" stroke-width="30" fill="none"/><ellipse cx="60" cy="20" rx="120" ry="50" fill="#26301f"/><ellipse cx="420" cy="10" rx="110" ry="40" fill="#2a3424"/></g>'
        + '<g filter="url(#c4b5)">' + [0,1,2,3,4,5,6,7,8].map(i => '<rect x="'+(i*60)+'" y="250" width="6" height="80" fill="#2a2d30"/>').join('') + '<rect y="256" width="480" height="5" fill="#2a2d30"/></g>',
        person:[mx-26*s, my-122*s, 52*s, 124*s], cover:[0,0,480,70] };
  }},
];
// USB 속 23장: [장면, 변형]
const SHOTS = [[0,0],[0,1],[0,2],[5,0],[5,1],[2,0],[2,1],[3,0],[3,1],[3,2],[1,0],[1,1],[1,2],[4,0],[4,1],[0,1],[3,1],[2,0],[1,1],[5,1],[4,1],[0,2],[3,2]];
function shotInfo(k){
  const [si, v] = SHOTS[k], S = SCENES[si], [h, m] = S.mins[v % S.mins.length], p = n => String(n).padStart(2, '0');
  return { file:'DSC_'+(4410 + k*3)+'.JPG', time:(h < 12 ? '오전 ' : '오후 ') + (h > 12 ? h - 12 : h) + ':' + p(m) + ':' + p((k*17) % 60), dist:S.dist + (v*4), name:S.name };
}
function photoPanel(){
  return new Promise(res => {
    const box = document.createElement('div');
    box.className = 'tab wide';
    box.innerHTML = PDEFS
      + '<div style="display:flex;justify-content:space-between;color:#9aa7b1;font-size:clamp(11px,1.2cqw,15px)"><span>빛결 사진 뷰어 · USB 「처남_생일」</span><span id="c4cnt">23장</span></div>'
      + '<div id="c4row" style="display:flex;gap:10px;min-height:0;align-items:stretch">'
      + '<div style="flex:1 1 64%;min-width:0;position:relative"><svg id="c4big" viewBox="0 0 480 320" style="width:100%;max-height:calc(100dvh - 200px);display:block;background:#000;border-radius:6px;cursor:crosshair" role="img" aria-label="선택한 사진. 사진 속을 누를 수 있습니다."></svg></div>'
      + '<button type="button" id="c4info" style="flex:0 1 34%;min-height:40px;text-align:left;background:#14181c;border:1px solid #2c343b;border-radius:8px;padding:.6em .8em;cursor:pointer;color:#cfd8de;font-family:monospace;font-size:clamp(11px,1.15cqw,15px);line-height:1.55" aria-label="사진 정보 창 자세히 보기"></button></div>'
      + '<div id="c4strip" style="display:flex;gap:6px;overflow-x:auto;padding-bottom:4px;flex:none"></div>'
      + '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div id="c4msg" style="flex:1 1 16em;color:#cfd8de;font-size:clamp(13px,1.4cqw,18px);min-height:1.5em"></div>'
      + '<button type="button" id="c4done" class="choice act" style="flex:0 0 auto" hidden>모니터에서 눈을 뗀다</button></div>';
    if (matchMedia('(max-aspect-ratio: 1/1)').matches){ const r = box.querySelector('#c4row'); r.style.flexDirection = 'column'; box.querySelector('#c4info').style.flex = 'none'; }
    const close = panel(box);
    const big = box.querySelector('#c4big'), info = box.querySelector('#c4info'), strip = box.querySelector('#c4strip'), msg = box.querySelector('#c4msg');
    const found = new Set(), need = ['tele', 'gaze', 'cover', 'lefty'];
    let cur = 0, Z = null;
    const base = '가족이 찍은 사진이 아닌 이유 세 가지, 그리고 이 남자의 버릇 하나. 사진 속이나 오른쪽 정보 창을 누르세요.';
    const say2 = t => { msg.textContent = t + ' (' + found.size + '/4)'; };
    function open(k){
      cur = k; const [si, v] = SHOTS[k], d = SCENES[si].draw(v), I = shotInfo(k); Z = d;
      big.innerHTML = d.svg + noise() + '<g id="c4marks"></g>'
        + '<g fill="none" stroke="#fff" stroke-width="1.2" opacity=".55"><path d="M226 150 h-8 v8 M254 150 h8 v8 M226 178 h-8 v-8 M254 178 h8 v-8"/></g>';
      info.innerHTML = '';
      [['파일', I.file], ['촬영 시각', I.time], ['카메라', '같은 기종 · 같은 일련번호'], ['렌즈', '400mm 망원 (f/5.6)'], ['초점 거리', '약 ' + I.dist + 'm'], ['위치 정보', '(지워짐)']].forEach(([a, b]) => {
        const r = document.createElement('div'); r.innerHTML = '<span style="color:#7e8a93"></span> <b style="font-weight:600"></b>'; r.firstChild.textContent = a; r.lastChild.textContent = b;
        if (a === '렌즈' && found.has('tele')) r.style.color = '#d9c27a'; info.appendChild(r); });
      strip.querySelectorAll('button').forEach((b, i) => b.style.borderColor = i === k ? '#d9c27a' : '#2c343b');
      drawMarks();
    }
    function drawMarks(){
      const g = big.querySelector('#c4marks'); if (!g || !Z) return; let s = '';
      const ring = r => { const [x, y, w, h] = r; s += '<ellipse cx="'+(x+w/2)+'" cy="'+(y+h/2)+'" rx="'+(w/2+4)+'" ry="'+(h/2+4)+'" fill="none" stroke="#d9c27a" stroke-width="2.5"/>'; };
      if (found.has('gaze')) ring(Z.person);
      if (found.has('cover') && Z.cover) ring(Z.cover);
      if (found.has('lefty') && Z.hand) ring(Z.hand);
      g.innerHTML = s;
    }
    function hit(id, text, clueId){
      if (found.has(id)){ say2(text); return; }
      found.add(id); if (A.ctx) SND.tick(A.ctx.currentTime, 2600, .3); clue(clueId); say2(text); drawMarks();
      if (found.size === need.length){ const b = box.querySelector('#c4done'); b.hidden = false; b.focus({preventScroll:true}); }
    }
    SHOTS.forEach((sh, k) => {
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', (k+1) + '번 사진');
      b.style.cssText = 'flex:none;width:84px;height:58px;padding:0;border:2px solid #2c343b;border-radius:5px;background:#000;cursor:pointer;overflow:hidden';
      b.innerHTML = '<svg viewBox="0 0 480 320" width="80" height="54" style="display:block">' + SCENES[sh[0]].draw(sh[1]).svg + '</svg>';
      b.onclick = () => { open(k); blip(k); };
      strip.appendChild(b);
    });
    info.onclick = () => {
      const I = shotInfo(cur);
      hit('tele', '렌즈 400mm. 거리 ' + I.dist + 'm 남짓. 길 건너보다 더 멀리서 찍었다. 스물세 장 전부 같은 렌즈다.', 'c4_tele');
      [...info.children].forEach(r => { if (r.firstChild.textContent === '렌즈') r.style.color = '#d9c27a'; });
    };
    big.addEventListener('click', e => {
      if (!Z) return;
      const pt = big.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      const p = pt.matrixTransform(big.getScreenCTM().inverse()), pad = 8;
      const inR = r => r && p.x >= r[0] - pad && p.x <= r[0] + r[2] + pad && p.y >= r[1] - pad && p.y <= r[1] + r[3] + pad;
      if (inR(Z.hand)) return hit('lefty', Z.lefty === 'cup'
        ? '컵을 왼손으로 든다. 시계는 오른손목에. 시계 유리 4시 방향에… 실금인가? 너무 작아 잘 안 보인다.'
        : '펜을 왼손에 쥐었다. 왼손잡이다. 시계는 오른손목에 찼다.', 'c4_lefty');
      if (inR(Z.person)) return hit('gaze', '이 사진도, 다른 사진도. 남자는 한 번도 카메라 쪽을 보지 않는다. 찍히는 줄 몰랐다는 뜻이다.', 'c4_tele');
      if (inR(Z.cover)) return hit('cover', '사진 앞을 흐릿하게 가린 것. 나뭇잎, 기둥, 유리창 틀. 무언가 뒤에 숨어서 찍었다.', 'c4_hidden');
      say2('평범한 거리 풍경이다. 다른 곳을, 다른 사진을 보자.');
    });
    open(0); msg.textContent = base;
    const t1 = setTimeout(() => { if (found.size < 4) say2('도움말: 정보 창의 렌즈 줄, 사진 속 남자, 앞을 가린 흐릿한 것을 눌러 보세요. 카페나 편의점 사진에서는 남자의 손을 보세요.'); }, 35000);
    box.querySelector('#c4done').onclick = () => { clearTimeout(t1); close(); res(); };
    strip.firstChild.focus({preventScroll:true});
  });
}

/* ───────── 요청서 ───────── */
function headTop(deg, label, closed){
  // 위에서 내려다본 머리와 각도
  const r = deg*Math.PI/180, nx = 40 + Math.sin(r)*30, ny = 40 - Math.cos(r)*30;
  return '<svg viewBox="0 0 80 96" style="width:100%;max-width:90px;display:block;margin:auto">'
    + '<circle cx="40" cy="44" r="20" fill="none" stroke="#26221c" stroke-width="2"/><path d="M40 44 L40 6" stroke="#9a8f7a" stroke-width="1" stroke-dasharray="3 3"/>'
    + '<path d="M40 44 L'+nx.toFixed(1)+' '+(ny+4).toFixed(1)+'" stroke="#8a2a1a" stroke-width="2.4"/><circle cx="'+nx.toFixed(1)+'" cy="'+(ny+4).toFixed(1)+'" r="3" fill="#8a2a1a"/>'
    + (closed ? '<path d="M30 40 q4 3 8 0 M42 40 q4 3 8 0" stroke="#26221c" stroke-width="1.6" fill="none"/>' : '')
    + '<text x="40" y="90" text-anchor="middle" font-size="12" fill="#26221c" font-family="sans-serif">'+label+'</text></svg>';
}
function requestPanel(){
  return new Promise(res => {
    const box = document.createElement('div');
    box.className = 'tab';
    box.style.background = '#1a1612';
    box.innerHTML = '<div style="background:#f1ece0;color:#26221c;border-radius:4px;padding:clamp(10px,2cqw,26px);font-size:clamp(13px,1.45cqw,18px);line-height:1.6;max-height:calc(100dvh - 120px);overflow:auto;box-shadow:inset 0 0 40px rgba(120,100,60,.25)">'
      + '<div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:2px solid #26221c;padding-bottom:4px;margin-bottom:8px"><b style="font-family:var(--serif);font-size:1.25em">작업 요청서</b><span style="color:#6b604c">빛결 사진관</span></div>'
      + '<div style="display:grid;grid-template-columns:auto 1fr;gap:2px 12px;margin-bottom:8px"><span style="color:#6b604c">성함</span><span style="color:#9a8f7a">(적지 않음)</span><span style="color:#6b604c">연락처</span><span>직접 찾으러 옴</span>'
      + '<span style="color:#6b604c">용도</span><span>초상화 (선물)</span><span style="color:#6b604c">원본</span><span>USB · 23장</span></div>'
      + '<div style="font-family:monospace;border:1px solid #b9ae96;padding:8px 10px;background:#f7f3ea">'
      + '1. 정면 0도<br>2. 좌 15도<br>3. 우 15도<br>4. 눈을 감았다 뜨는 중간 프레임<br>'
      + '<span style="color:#8a2a1a">※ 네 장 모두 해상도를 균일하게.<br>※ 피부 보정, 잡티 제거 하지 말 것. 배경은 지울 것.</span></div>'
      + '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:10px">' + headTop(0, '정면 0°') + headTop(-15, '좌 15°') + headTop(15, '우 15°') + headTop(0, '눈 감는 중', true) + '</div>'
      + '</div><div style="display:flex;justify-content:flex-end"><button type="button" class="choice act" id="c4rq" style="flex:0 0 auto">요청서를 내려놓는다</button></div>';
    const close = panel(box);
    const b = box.querySelector('#c4rq'); b.onclick = () => { close(); res(); }; b.focus({preventScroll:true});
  });
}

/* ───────── 보정 슬라이더 ───────── */
function face(yaw, closed){
  // 얼굴은 윤곽만. yaw: -1(좌 15도) ~ 1(우 15도)
  const cx = 100 + yaw*8, e = yaw*12, ey = 106;
  const eye = (x) => closed ? '<path d="M'+(x-9)+' '+ey+' q9 4 18 0" stroke="#3a2c24" stroke-width="2" fill="none"/>'
                            : '<path d="M'+(x-9)+' '+ey+' q9 -6 18 0 q-9 5 -18 0z" fill="#3a2c24" opacity=".7"/>';
  return '<rect width="200" height="240" fill="url(#c4fbg)"/>'
    + '<g filter="url(#c4fblur)">'
    + '<path d="M8 240 Q18 196 70 186 L130 186 Q182 196 192 240z" fill="#666c73"/><path d="M82 186 L100 214 L118 186z" fill="#d8d6d0"/>'
    + '<rect x="'+(cx-16)+'" y="150" width="32" height="40" fill="#9c7a63"/>'
    + '<ellipse cx="'+(cx-44+Math.max(0,yaw)*6)+'" cy="112" rx="6" ry="12" fill="#9c7a63" opacity="'+(yaw > 0 ? .5 : 1)+'"/><ellipse cx="'+(cx+44+Math.min(0,yaw)*6)+'" cy="112" rx="6" ry="12" fill="#9c7a63" opacity="'+(yaw < 0 ? .5 : 1)+'"/>'
    + '<ellipse cx="'+cx+'" cy="112" rx="44" ry="56" fill="#b48f76"/>'
    + '<ellipse cx="'+(cx-yaw*20)+'" cy="118" rx="30" ry="44" fill="#000" opacity=".06"/>'
    + '<path d="M'+(cx-46)+' 104 Q'+(cx-48)+' 48 '+cx+' 52 Q'+(cx+48)+' 48 '+(cx+46)+' 104 Q'+(cx+40)+' 70 '+cx+' 72 Q'+(cx-40)+' 70 '+(cx-46)+' 104z" fill="#1d1a18"/>'
    + '<path d="M'+(cx-28+e)+' 94 q10 -5 20 0 M'+(cx+8+e)+' 94 q10 -5 20 0" stroke="#2a201a" stroke-width="3" fill="none" opacity=".7"/>'
    + eye(cx-18+e) + eye(cx+18+e)
    + '<path d="M'+(cx+e*1.1)+' 108 L'+(cx+e*1.5+3)+' 134 L'+(cx+e*1.1-4)+' 136" stroke="#7a5a48" stroke-width="2" fill="none"/>'
    + '<path d="M'+(cx-14+e)+' 150 q14 4 28 0" stroke="#6a4636" stroke-width="2.4" fill="none"/>'
    + '<ellipse cx="'+(cx+e*.4)+'" cy="104" rx="38" ry="40" fill="#fff" opacity=".04"/>'
    + '</g>'
    + '<g class="c4lm" opacity="0" fill="#6dffb0" stroke="#6dffb0" stroke-width=".8">'
    + [[cx-27+e,106],[cx-9+e,106],[cx+9+e,106],[cx+27+e,106],[cx+e*1.5+3,134],[cx-14+e,150],[cx+14+e,150],[cx+e*.8,156],[cx-42,118],[cx+42,118],[cx-36,148],[cx+36,148],[cx-18,166],[cx+18,166],[cx,170],[cx-24+e,93],[cx+24+e,93]]
        .map(([x, y]) => '<circle cx="'+x.toFixed(1)+'" cy="'+y+'" r="2"/>').join('')
    + '<path d="M'+(cx-42)+' 118 L'+(cx-36)+' 148 L'+(cx-18)+' 166 L'+cx+' 170 L'+(cx+18)+' 166 L'+(cx+36)+' 148 L'+(cx+42)+' 118 M'+(cx-9+e)+' 106 L'+(cx+e*1.5+3)+' 134 L'+(cx+9+e)+' 106" fill="none" opacity=".6"/></g>';
}
function retouchPanel(){
  return new Promise(res => {
    const box = document.createElement('div');
    box.className = 'tab wide';
    const cells = [[0, false, '정면 0°'], [-1, false, '좌 15°'], [1, false, '우 15°'], [0, true, '눈 감는 중간']];
    const portrait = matchMedia('(max-aspect-ratio: 1/1)').matches;
    box.innerHTML = PDEFS
      + '<div style="display:flex;justify-content:space-between;color:#9aa7b1;font-size:clamp(11px,1.2cqw,15px)"><span>빛결 리터치 · 해상도 복원 — 4장 한꺼번에</span><span id="c4pct" style="font-family:monospace;color:#d9c27a">선명도 0%</span></div>'
      + '<div style="display:grid;grid-template-columns:repeat('+(portrait ? 2 : 4)+',1fr);gap:8px">'
      + cells.map(([y, c, l]) => '<figure style="margin:0"><svg viewBox="0 0 200 240" style="width:100%;max-height:calc(100dvh - 290px);display:block;border-radius:6px;background:#000">' + face(y, c) + '</svg><figcaption style="text-align:center;color:#9aa7b1;font-size:12px;margin-top:2px">'+l+'</figcaption></figure>').join('')
      + '</div>'
      + '<div style="display:flex;gap:10px;align-items:center"><button type="button" class="hbtn" id="c4m" style="min-height:40px;min-width:44px" aria-label="흐리게">−</button>'
      + '<input id="c4sl" type="range" min="0" max="100" step="1" value="0" aria-label="선명도" style="flex:1;accent-color:#d9c27a;height:32px">'
      + '<button type="button" class="hbtn" id="c4p" style="min-height:40px">+ 선명하게</button></div>'
      + '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div id="c4rm" style="flex:1 1 16em;color:#cfd8de;font-size:clamp(13px,1.4cqw,18px);min-height:1.5em">막대를 끌거나 「+ 선명하게」를 누르세요.</div>'
      + '<button type="button" id="c4rd" class="choice act" style="flex:0 0 auto" hidden>네 장을 저장한다</button></div>';
    const close = panel(box);
    const sl = box.querySelector('#c4sl'), msg = box.querySelector('#c4rm'), sd = box.querySelector('#c4fsd');
    loopStart('drone', droneLoop, .02, .5);
    let best = 0;
    const lines = [[30, '눈썹, 콧날. 흐릿했던 선이 돌아온다.'], [60, '이상하다. 화면이 선명해질수록 가게 안이 어두워지는 것 같다.'], [90, '프로그램이 묻지도 않았는데 얼굴 특징점을 찍기 시작한다.'], [100, '얼굴 특징점 68개 검출 · 네 장 일치율 99.2%. 이런 숫자를 본 적이 없다.']];
    function set(v){
      v = Math.max(0, Math.min(100, v)); sl.value = v;
      sd.setAttribute('stdDeviation', (9*(1 - v/100) + .2).toFixed(2));
      box.querySelectorAll('.c4lm').forEach(l => l.setAttribute('opacity', Math.max(0, (v - 80)/20).toFixed(2)));
      box.querySelector('#c4pct').textContent = '선명도 ' + v + '%';
      sceneDim(1 - v*.0045); loopVol('radio', .3*(1 - v/100), .4); loopVol('drone', .02 + v/100*.4, .4);
      if (v > best){ best = v; const L = lines.filter(([t]) => v >= t).pop(); if (L) msg.textContent = L[1]; }
      if (v >= 100){ const b = box.querySelector('#c4rd'); if (b.hidden){ b.hidden = false; b.focus({preventScroll:true}); } }
    }
    sl.oninput = () => { set(+sl.value); };
    box.querySelector('#c4p').onclick = () => { set(+sl.value + 10); blip(+sl.value); };
    box.querySelector('#c4m').onclick = () => { set(+sl.value - 10); blip(+sl.value); };
    const t1 = setTimeout(() => { if (+sl.value < 100) msg.textContent = '도움말: 막대를 오른쪽 끝까지 끌거나 「+ 선명하게」를 여러 번 누르세요.'; }, 25000);
    box.querySelector('#c4rd').onclick = () => { clearTimeout(t1); close(); res(); };
    box.querySelector('#c4p').focus({preventScroll:true});
  });
}

/* ───────── 대본 ───────── */
function enterStudio(late, clock){
  setScene(studio(late)); sceneDim(0); FX.rainRect = null; setClock(clock); hud(true);
  loopStart('street', streetLoop, .3); loopStart('radio', radioLoop, late ? .1 : .3);
  bgm('ch4');
}
const here = () => document.getElementById('c4studio');
const secs = {
  async intro(){
    stopAllLoops(.5); setScene(''); FX.rainRect = null; setClock(''); hud(false);
    await black(true, 10);
    await card('제 4 장', '완벽한 얼굴', '18:20 · 흐림');
    loopStart('radio', radioLoop, .45, 2);
    await wait(1200);
    caption('[라디오 — 저녁 일기예보]', 4200);
    await say('라디오', '…오늘 밤 8시부터 서울 전역에 시간당 15mm 이상의 강한 비가 내리겠습니다.');
    await say('라디오', '퇴근길 우산 꼭 챙기시고요. 지금은 구름만 잔뜩 끼어 있습니다.');
    return 'arrive';
  },
  async arrive(){
    enterStudio(false, '18:20 · 흐림');
    await black(false, 1600);
    await say('', '빛결 사진관. 동네 상가 1층, 혼자 꾸리는 작은 사진관이다.');
    await say('', '박정호, 마흔여섯. 오늘 찍은 건 백일 사진 한 건, 증명사진 세 건.');
    await say('정호', '비 온다니까 오늘은 일찍 닫을까.', 'inner');
    SND.chime(); caption('[출입문 종소리]');
    await walk('guest', DOOR, DESK, 2600);
    await say('', '짙은 정장을 입은 남자가 들어선다. 우산은 없다. 구두가 반짝인다.');
    await say('손님', '아직 하시죠?');
    await say('정호', '네, 들어오세요.');
    await say('손님', '사진 복원을 좀 부탁드리려고요. 처남 생일 선물로 초상화를 하나 만들 건데.');
    await say('손님', '원본이 다 흐려서요. 이 안에 있습니다.');
    await say('', '남자가 계산대에 USB 하나를 내려놓는다. 접힌 종이도 한 장.');
    await say('손님', '원하는 건 거기 적어 왔습니다. 꼼꼼히 봐 주세요.');
    await say('정호', '네. 성함이랑 연락처를…');
    await say('손님', '찾으러 직접 오겠습니다. 오늘 안에 되죠?');
    await say('', '정호가 접수증을 쓰는 동안, 남자가 주머니에서 무언가를 꺼낸다.');
    show('tin'); SND.clack(); caption('[딸깍 — 작은 금속 뚜껑을 여닫는 소리]', 3600);
    await say('', '은색 민트 캔디 틴케이스. 딸깍 열고, 한 알 꺼내고, 딸깍 닫는다.');
    clue('c4_clack');
    await say('손님', '하나 드릴까요?');
    const c = await choose(['「아, 괜찮습니다.」', '(한 알 받는다)']);
    G.state.flags.c4_mint = c === 1;
    if (c === 0) await say('정호', '아, 괜찮습니다.');
    else await say('', '하얀 알약 같은 사탕. 입에 넣으니 혀끝이 싸하다.');
    hide('tin');
    await say('정호', '손이 참 깨끗하다. 손톱도 반듯하게 다듬었고.', 'inner');
    await say('손님', '근처에서 커피 한잔하고 오겠습니다. 30분이면 될까요?');
    await say('정호', '파일을 봐야 알겠지만… 해 보겠습니다.');
    SND.chime();
    await walk('guest', DESK, DOOR, 2200); hide('guest');
    await say('', '종이 한 번 더 운다. 가게가 다시 조용해진다.');
    return 'look';
  },
  async look(){
    if (!here()){ enterStudio(false, '18:20 · 흐림'); await black(false, 800); }
    await explore({
      prompt: '살펴볼 곳을 누르세요. (빛나는 동그라미)',
      need: ['window', 'radio', 'counter'],
      action: '컴퓨터에 USB를 꽂는다',
      spots: [
        { id:'window', label:'진열창 밖', x:60, y:170, w:400, h:330, look: async () => {
          await say('', '구름이 낮게 깔렸다. 길은 아직 말라 있다.');
          await say('', '건너편 꽃집 사장이 화분을 안으로 들인다. 다들 비를 기다리는 얼굴이다.');
          await say('정호', '8시부터라고 했지. 아직 한 방울도 안 왔네.', 'inner');
          clue('c4_cloud');
        }},
        { id:'radio', label:'선반 위 라디오', x:665, y:300, w:150, h:95, look: async () => {
          loopVol('radio', .55, .3); caption('[라디오 — 일기예보 다시]', 3600);
          await say('라디오', '…다시 알려 드립니다. 오늘 밤 8시부터 강한 비, 시간당 15mm 이상입니다.');
          loopVol('radio', .3, 1);
          await say('정호', '지난주에 고친 라디오다. 주파수가 자꾸 미끄러진다.', 'inner');
          clue('c4_cloud');
        }},
        { id:'counter', label:'계산대의 USB와 종이', x:700, y:452, w:185, h:86, look: async () => {
          await say('', '검은 USB 하나. 상표도, 이름표도 없다.');
          await say('', '접힌 종이는 요청서다. 글씨가 반듯하다. 손으로 쓴 게 아니라 인쇄했다.');
          await say('정호', '파일부터 열어 보고 읽자.', 'inner');
        }},
        { id:'frames', label:'벽의 가족사진', x:660, y:142, w:420, h:126, look: async () => {
          await say('', '벽에는 이십 년 가까이 찍어 온 사진들. 돌잔치, 졸업, 가족.');
          await say('정호', '가족사진은 다 똑같아. 다들 카메라를 본다. 찍히는 줄 아니까.', 'inner');
        }},
        { id:'monitor', label:'보정용 모니터', x:890, y:330, w:225, h:115, look: async () => {
          await say('', '색을 맞춰 둔 보정용 모니터. 이 동네에서 이만한 장비를 둔 사진관은 여기뿐이다.');
        }},
        { id:'camera', label:'촬영 조명과 카메라', x:1230, y:250, w:300, h:320, look: async () => {
          await say('', '삼각대 위의 카메라와 조명. 오늘 마지막으로 찍은 건 수험생 증명사진이었다.');
          await say('정호', '얼굴은 정면, 귀가 보이게, 눈은 뜨고. 증명사진의 규칙이다.', 'inner');
        }},
      ],
    });
    return 'photos';
  },
  async photos(){
    if (!here()){ enterStudio(false, '18:24 · 흐림'); await black(false, 800); }
    setClock('18:24 · 흐림');
    await say('', 'USB를 꽂는다. 폴더 이름은 「처남_생일」. 사진 스물세 장.');
    await say('', '첫 장을 연다. 라디오에서 흐르던 노래가 갑자기 멀게 들린다.');
    loopVol('radio', .12, 1.5); bgm(null);
    showDlg(false);
    await photoPanel();
    await say('정호', '가족이 찍은 사진이 아니야.', 'inner');
    await say('정호', '멀리서, 숨어서, 이 사람 몰래 찍은 거야.', 'inner');
    await say('', '스물세 장 모두 같은 남자. 출근길, 점심, 또 출근길.');
    await say('정호', '처남 생일 선물이라고 했지.', 'inner');
    return 'request';
  },
  async request(){
    if (!here()){ enterStudio(false, '18:31 · 흐림'); await black(false, 800); }
    setClock('18:31 · 흐림');
    await say('정호', '요청서를 읽어 보자.', 'inner');
    showDlg(false);
    await requestPanel();
    await say('정호', '초상화를 맡기면서 피부 보정은 하지 말라는 손님은 처음이다.', 'inner');
    const wrong = ['증명사진은 정면 한 장이면 된다. 좌우 각도까지는 필요 없다.', '', '캐릭터를 만들 거면 웃는 얼굴, 옆얼굴을 더 달라고 했겠지. 이건 너무 정확하다.'];
    for (;;){
      const i = await choose(['증명사진으로 쓰려는 거다', '얼굴 인식에 쓰려는 자료다', '3D 캐릭터를 만들려는 거다'], '', '정면, 좌우 15도, 눈 감는 중간 프레임. 이건…');
      if (i === 1) break;
      await say('정호', wrong[i] + ' 다시 생각해 보자.', 'inner');
    }
    await say('정호', '휴대폰 잠금을 풀 때, 은행 앱을 켤 때. 고개를 좌우로 돌려 보라고 하고, 눈을 깜빡이라고 한다.', 'inner');
    await say('정호', '초상화가 아니야. 얼굴 인식을 통과시키려는 자료야.', 'inner');
    clue('c4_angles');
    const c = await choose(['그래도 일이다. 작업한다', '손님이 오면 따져 묻는다']);
    if (c === 1){
      await say('정호', '물어보면 뭐라고 할까. 그냥 사진 아니냐고 하겠지.', 'inner');
      await say('', '생각과 달리, 손은 이미 보정 프로그램을 열고 있다.');
    } else {
      await say('정호', '사진을 고치는 게 내 일이다. 이 사람이 누군지는 내 일이 아니다.', 'inner');
    }
    return 'retouch';
  },
  async retouch(){
    if (!here()){ enterStudio(false, '18:40 · 흐림'); await black(false, 800); }
    setClock('18:40 · 흐림'); bgm(null); loopVol('radio', .3, 1);
    await say('', '가장 흐린 얼굴 네 장을 골라 나란히 놓는다. 정면, 왼쪽, 오른쪽, 눈을 감는 순간.');
    showDlg(false);
    await retouchPanel();
    loopStop('drone', 3);
    setScene(studio(true)); sceneDim(0); setClock('19:02 · 흐림');
    await say('', '네 얼굴이 똑같은 선명도로 떠 있다. 사진이라기보다 설계도 같다.');
    await say('', '창밖은 어느새 어둑하다. 가로등에 불이 들어와 있다.');
    await say('정호', '이십 년 동안 얼굴을 예쁘게 만들어 왔다.', 'inner');
    await say('정호', '오늘은 처음으로, 얼굴을 정확하게 만들었다.', 'inner');
    return 'evidence';
  },
  async evidence(){
    if (!here()){ enterStudio(true, '19:02 · 흐림'); await black(false, 800); }
    SND.chime(); caption('[출입문 종소리]');
    await walk('guest', DOOR, DESK, 2400);
    await say('', '남자가 커피 두 잔을 들고 돌아왔다.');
    await say('손님', '되셨습니까?');
    await say('정호', '네… 네 장, 말씀하신 대로.');
    await say('', '남자는 모니터를 한참 들여다본다. 고개가 아주 조금 끄덕여진다.');
    await say('손님', '좋네요. 역시 전문가는 다르시네.');
    await say('정호', '그런데 이거, 처남분 사진 맞으세요? 전부 멀리서 찍은—');
    await say('손님', '아, 사실은요.');
    await say('손님', '회사 사보에 실을 인터뷰 사진입니다. 본인한테는 깜짝 선물이라, 보안이 좀 필요해서요.');
    await say('', '남자가 흰 봉투를 계산대에 올린다. 두툼하다.');
    await say('손님', '30만 원입니다. 현금으로요.');
    await say('손님', '대신 원본이랑 작업 기록, 지금 다 지워 주세요. 제가 보는 앞에서.');
    await say('정호', '복원비는 3만 원인데.', 'inner');
    show('tin'); SND.clack(); caption('[딸깍]', 2400);
    await say('', '보정본을 USB에 옮기는 동안, 남자가 화면 쪽으로 몸을 기울인다. 틴케이스가 딸깍, 한 번.');
    hide('tin');
    await say('정호', '지금 지우면, 이 사람이 여기 왔었다는 흔적은 하나도 안 남는다.', 'inner');
    const c = await choose(['지우는 척하며 사진 정보(메타데이터) 사본을 숨김 폴더에 남긴다', '시키는 대로 전부 지운다'], '', '마우스를 쥔 손에 땀이 찬다.');
    G.state.flags.ev4 = c === 0;
    if (c === 0){
      await say('', '「삭제」를 누르기 직전, 단축키 하나. 사진은 빼고 촬영 정보만 시스템 폴더 깊숙이 복사된다.');
      if (A.ctx) SND.tick(A.ctx.currentTime, 1800, .2);
      await say('', '화면에는 삭제 진행 막대만 보인다. 남자는 그것만 본다.');
      await say('정호', '렌즈, 시각, 카메라 일련번호. 사진은 없어도 이건 남는다.', 'inner');
    } else {
      await say('', '원본 스물세 장, 보정본 네 장, 작업 기록. 휴지통까지 비운다.');
      await say('정호', '내 일은 사진을 고치는 거지, 캐묻는 게 아니야.', 'inner');
    }
    await say('손님', '감사합니다. 수고하셨습니다.');
    await say('', '남자는 커피 한 잔을 계산대에 남겨 두고 나간다. 뚜껑도 따지 않은 커피다.');
    SND.chime();
    await walk('guest', DESK, DOOR, 2200); hide('guest');
    return 'ending';
  },
  async ending(){
    if (!here()){ enterStudio(true, '19:13 · 흐림'); await black(false, 800); }
    setClock('19:13 · 흐림'); hide('guest'); show('guestOut');
    await say('', '남자는 바로 떠나지 않는다. 진열창 바로 밖, 가로등 아래에서 전화를 건다.');
    await say('', '등을 돌리고 있다. 유리 너머로 낮은 목소리가 희미하게 새어 들어온다.');
    loopVol('street', .12, 1); loopVol('radio', .04, 1);
    caption('[유리 너머, 낮은 목소리] …네, 안면인식 통과할 해상도 나왔습니다. 다음 단계 넘어가시죠.', 7000);
    await say('손님', '…네, 안면인식 통과할 해상도 나왔습니다.');
    await say('손님', '다음 단계 넘어가시죠.');
    clue('c4_call');
    await say('정호', '안면인식.', 'inner');
    show('drop'); tok(); caption('[톡 — 유리창에 빗방울 하나]', 3000);
    await say('', '톡.');
    await say('', '진열창에 첫 빗방울이 맺힌다. 「빛결 사진관」 금박 글자 한가운데에.');
    hide('guestOut');
    await say('', '남자는 우산도 없이 걸어간다. 그 뒤로 빗방울이 하나, 둘.');
    await say('정호', '사진 속 그 사람은, 오늘 밤 어디에 있을까.', 'inner');
    await say('', '박정호는 손님이 두고 간 커피를 끝내 마시지 않았다.');
    showDlg(false);
    await black(true, 2200);
    stopAllLoops(2.5); bgm(null); setClock('');
    await wait(800);
    await motif(4);
    await card('제 4 장 끝', '박정호의 밤', '빛결 사진관');
    return 'end';
  },
  async end(){
    showDlg(false); setScene(''); sceneDim(0); await black(true, 10);
    await chapterEnd(4, G.state.flags.ev4 ? '사진 정보(메타데이터) 사본을 숨김 폴더에 남겨 두었다' : '남기지 않았다');
    return null;
  },
};

window.CH4 = { no:4, title:'완벽한 얼굴', first:'intro', secs, CLUES };
})();
