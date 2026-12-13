'use strict';
/* 5장 「17번 보관함 앞」 — 정하늘, 지하철 환승역 4번 출구 물품보관함, 21:15 폭우 */
(function(){
const CODE = '2958'; // 17번 보관함 비밀번호
const YEL = '#e2b92b', BLUE = '#2c64c8';

const CLUES = {
  c5_dark:     { t:'21:17, 3초의 어둠', d:'보관함 비밀번호를 누르던 순간 역 천장 조명이 「퍽」 꺼졌다가 3초 뒤에 켜졌다. 휴대폰 시계는 21:17.' },
  c5_chat:     { t:'심부름 채팅', d:'중고거래 앱의 「의뢰인」. 보관함 물건과 50만 원 입금을 남의 손으로 시키고, 역 안 어딘가에서 지켜보며 재촉했다.' },
  c5_idcopy:   { t:'신분증 사본', d:'얼굴은 검게 칠해지고 이름은 「서○재」만 읽힌다. 뒷면에 「무인 복사기 · 출력 21:02」.' },
  c5_receipt:  { t:'「윤재 형」 쪽지', d:'편의점 영수증 뒷면에 「윤재 형, 항공권은 준비됐어요」. 손글씨인데 글자 크기와 간격이 자로 잰 듯 똑같다.' },
  c5_7402:     { t:'명세표의 7402', d:'ATM 입금 명세표. 입금자 서*재, 연락처 010-****-7402. 시키는 대로 적은 남의 이름과 번호.' },
  c5_umbrella: { t:'기둥 뒤 노란 우산', d:'에스컬레이터 옆 기둥 뒤로 삐져나온 노란 우산 끝자락. 손잡이에 반쯤 지워진 글자 「세…현」.' },
  c5_clack:    { t:'어둠 속 딸깍', d:'기둥 뒤 어둠을 지나칠 때 들린 작은 금속 소리. 무언가의 뚜껑을 여닫는 소리.' },
};

/* ───────── 이 장의 소리 ───────── */
const S5 = {
  // 차단기 떨어지는 「퍽」
  pop(){ if (!A.ctx) return; const t = A.ctx.currentTime;
    const o = A.ctx.createOscillator(); o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(28, t + .5);
    const e = g(0); o.connect(e); e.connect(A.master); e.connect(A.rev); SND.env(e, t, .004, .7, .55); o.start(t); o.stop(t + .7);
    const s = src(), lp = filt('lowpass', 900), e2 = g(0); s.connect(lp).connect(e2).connect(A.master); SND.env(e2, t, .002, .6, .18); s.start(t); s.stop(t + .3); },
  // 형광등 다시 켜지는 「지지직」
  zzt(){ if (!A.ctx) return; const t = A.ctx.currentTime;
    [[0,.08],[.14,.05],[.32,.12],[.58,.06],[.8,.35]].forEach(([d, len]) => {
      const o = A.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 120; const bp = filt('bandpass', 2600, 4), e = g(0);
      o.connect(bp).connect(e).connect(A.master); e.gain.setValueAtTime(0, t + d); e.gain.linearRampToValueAtTime(.16, t + d + .01); e.gain.setValueAtTime(.16, t + d + len); e.gain.linearRampToValueAtTime(0, t + d + len + .02);
      o.start(t + d); o.stop(t + d + len + .05); }); },
  // 지하 공간의 웅웅거림 + 멀리 지나가는 열차
  tunnel(out){
    const s = src(), lp = filt('lowpass', 110), body = g(.7); s.connect(lp).connect(body).connect(out);
    const lfo = A.ctx.createOscillator(); lfo.frequency.value = .06; const lg = g(.45); lfo.connect(lg).connect(body.gain);
    const o = A.ctx.createOscillator(); o.frequency.value = 58; o.connect(g(.03)).connect(out);
    [s, lfo, o].forEach(n => n.start()); return [s, lfo, o]; },
  heart(){ if (!A.ctx) return; const t = A.ctx.currentTime;
    [0, .26, 1.1, 1.36].forEach((d, i) => { const o = A.ctx.createOscillator(); o.frequency.setValueAtTime(62, t + d); o.frequency.exponentialRampToValueAtTime(38, t + d + .2);
      const e = g(0); o.connect(e).connect(A.master); SND.env(e, t + d, .01, i % 2 ? .35 : .5, .22); o.start(t + d); o.stop(t + d + .3); }); },
  count(){ if (!A.ctx) return; const t = A.ctx.currentTime; for (let i = 0; i < 16; i++) SND.tick(t + i*.06, 900 + (i%3)*120, .1); },
  print(){ if (!A.ctx) return; const t = A.ctx.currentTime; const s = src(), bp = filt('bandpass', 2800, 2), e = g(0); s.connect(bp).connect(e).connect(A.master);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(.12, t + .05); e.gain.setValueAtTime(.12, t + 1); e.gain.linearRampToValueAtTime(0, t + 1.1); s.start(t); s.stop(t + 1.2); },
  beep(){ if (A.ctx) SND.tick(A.ctx.currentTime, 1900, .16); },
};

/* ───────── 역 그림 (1600×900) ───────── */
function station(open){
  let cells = '';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++){
    const n = r*5 + c + 1, x = 60 + c*92, y = 200 + r*110;
    if (open && n === 17){
      cells += `<rect x="${x+2}" y="${y+2}" width="88" height="104" fill="#050607"/><rect x="${x+2}" y="${y+2}" width="88" height="10" fill="#000"/>`
        + `<rect x="${x+14}" y="${y+66}" width="62" height="36" fill="#e9e3d2" transform="rotate(-4 ${x+44} ${y+82})"/>`
        + `<rect x="${x+28}" y="${y+58}" width="32" height="22" fill="#f4d34a" opacity=".9" transform="rotate(6 ${x+44} ${y+68})"/>`
        + `<path d="M${x+2} ${y+2} L${x-30} ${y-10} L${x-30} ${y+120} L${x+2} ${y+106}z" fill="url(#lk)" stroke="#2a3136" stroke-width="2"/>`
        + `<rect x="${x-24}" y="${y+50}" width="5" height="20" rx="2" fill="#3b444a"/>`;
      continue;
    }
    const led = n === 17 ? '#ffb02e' : (n % 3 === 0 || n === 8 ? '#ff4a4a' : '#3dff8f');
    cells += `<rect x="${x+2}" y="${y+2}" width="88" height="104" rx="3" fill="url(#lk)" stroke="#2a3136" stroke-width="2"/>`
      + `<rect x="${x+8}" y="${y+8}" width="28" height="17" rx="2" fill="#1d2328"/><text x="${x+22}" y="${y+21}" fill="#e8edf0" font-size="13" text-anchor="middle" font-family="sans-serif" font-weight="700">${n}</text>`
      + `<circle cx="${x+78}" cy="${y+16}" r="4" fill="${led}"${n === 17 ? ' class="blk"' : ''} opacity=".9"/>`
      + `<rect x="${x+76}" y="${y+46}" width="6" height="22" rx="3" fill="#3b444a"/><path d="M${x+10} ${y+94} h68" stroke="#000" stroke-opacity=".18" stroke-width="2"/>`;
  }
  const lights = [100, 400, 700, 1000, 1300].map(x => `<rect x="${x}" y="58" width="220" height="14" rx="4" fill="#f3f8ff"/><rect x="${x}" y="56" width="220" height="18" rx="6" fill="#cfe6ff" filter="url(#b8)" opacity=".9"/>`).join('');
  const refl = [100, 400, 700, 1000, 1300].map(x => `<ellipse cx="${x+110}" cy="${770 + (x%3)*6}" rx="110" ry="9" fill="#dfefff" opacity=".09" filter="url(#b8)"/>`).join('');
  let tiles = '';
  for (let y = 132; y < 650; y += 44) tiles += `<line x1="0" y1="${y}" x2="1600" y2="${y}"/>`;
  for (let x = 0; x < 1600; x += 88) tiles += `<line x1="${x}" y1="92" x2="${x}" y2="650"/>`;
  let floor = '';
  for (let i = -6; i <= 22; i++){ const x = i*100; floor += `<line x1="${800 + (x-800)*.7}" y1="650" x2="${800 + (x-800)*2.2}" y2="900"/>`; }
  [672, 702, 742, 800, 878].forEach(y => floor += `<line x1="0" y1="${y}" x2="1600" y2="${y}"/>`);
  return `<svg id="st5" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs>
<linearGradient id="wl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c252b"/><stop offset="1" stop-color="#141a1f"/></linearGradient>
<linearGradient id="fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d262c"/><stop offset="1" stop-color="#07090b"/></linearGradient>
<linearGradient id="lk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a3aeb6"/><stop offset=".6" stop-color="#848f97"/><stop offset="1" stop-color="#69737a"/></linearGradient>
<linearGradient id="pl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2c353b"/><stop offset=".35" stop-color="#5a666f"/><stop offset=".8" stop-color="#3a444b"/><stop offset="1" stop-color="#161b1f"/></linearGradient>
<linearGradient id="scr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a86ee"/><stop offset="1" stop-color="#143e86"/></linearGradient>
<linearGradient id="out" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1522"/><stop offset="1" stop-color="#22374c"/></linearGradient>
<linearGradient id="sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity=".1"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></linearGradient>
<radialGradient id="mir" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#5c6871"/><stop offset=".8" stop-color="#232b31"/><stop offset="1" stop-color="#11161a"/></radialGradient>
<clipPath id="mc"><circle cx="725" cy="195" r="45"/></clipPath>
<clipPath id="escc"><polygon points="1120,700 1270,704 1565,238 1475,228"/></clipPath>
<filter id="b8" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="8"/></filter>
<filter id="b3"><feGaussianBlur stdDeviation="3"/></filter><filter id="b20" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="20"/></filter>
</defs>
<style>.blk{animation:b5 1.2s steps(2) infinite}@keyframes b5{50%{opacity:.15}}.esc{animation:es 1.4s linear infinite}@keyframes es{to{stroke-dashoffset:-40}}
.dr{animation:dr 1.3s linear infinite}.dr2{animation:dr 1.7s linear .6s infinite}@keyframes dr{0%{transform:translateY(0);opacity:.9}100%{transform:translateY(16px);opacity:0}}</style>
<rect width="1600" height="92" fill="#0b0e11"/><path d="M0 40 H1600 M0 80 H1600" stroke="#151a1e" stroke-width="3"/>
<g id="ceil">${lights}</g>
<rect y="92" width="1600" height="560" fill="url(#wl)"/>
<g stroke="#0c1114" stroke-width="2" opacity=".55">${tiles}</g>
<rect y="124" width="1600" height="10" fill="#3c8d5e" opacity=".85"/>
<rect y="650" width="1600" height="250" fill="url(#fl)"/><g stroke="#0a0e11" stroke-width="2">${floor}</g>
<rect y="756" width="1600" height="26" fill="#b89a2a" opacity=".45"/>
${refl}
<rect x="60" y="660" width="460" height="70" fill="url(#lk)" opacity=".08" filter="url(#b3)"/>
<rect x="1440" y="96" width="160" height="140" fill="url(#out)"/><ellipse cx="1515" cy="150" rx="40" ry="30" fill="#ffb066" opacity=".35" filter="url(#b20)"/>
<path d="M1440 96 V236 M1440 236 H1600" stroke="#3a444b" stroke-width="6"/>
<polygon points="1120,700 1270,704 1565,238 1475,228" fill="#1a2025"/>
<g clip-path="url(#escc)"><path class="esc" d="M1195 702 L1520 233" stroke="#3b454c" stroke-width="160" stroke-dasharray="7 13"/></g>
<polygon points="1112,690 1112,610 1468,142 1468,222" fill="#9fc4dd" opacity=".1" stroke="#cfe3f0" stroke-opacity=".25"/>
<path d="M1112 690 L1468 222" stroke="#0d0f11" stroke-width="12" stroke-linecap="round"/><path d="M1114 684 L1470 216" stroke="#bfe3ff" stroke-width="2" opacity=".6"/>
<polygon points="1262,702 1262,622 1562,160 1562,240" fill="#9fc4dd" opacity=".08" stroke="#cfe3f0" stroke-opacity=".2"/>
<path d="M1262 702 L1562 240" stroke="#0d0f11" stroke-width="12" stroke-linecap="round"/>
<path d="M1220 92 V150 M1380 92 V150" stroke="#2a3035" stroke-width="4"/>
<rect x="1195" y="150" width="210" height="48" rx="4" fill="#23282c" stroke="#4a5258" stroke-width="2"/><circle cx="1225" cy="174" r="16" fill="#f2c230"/>
<text x="1225" y="181" fill="#1b1d20" font-size="20" font-weight="800" text-anchor="middle" font-family="sans-serif">4</text>
<text x="1300" y="182" fill="#f1f4f6" font-size="21" font-weight="700" text-anchor="middle" font-family="sans-serif">번 출구</text><text x="1378" y="183" fill="#f2c230" font-size="22" text-anchor="middle" font-family="sans-serif">↗</text>
<rect x="960" y="92" width="120" height="608" fill="url(#pl)"/>
<g stroke="#11161a" stroke-width="2" opacity=".6"><path d="M960 200 H1080 M960 320 H1080 M960 440 H1080 M960 560 H1080"/></g>
<rect x="996" y="236" width="48" height="26" rx="3" fill="#e9eef1"/><text x="1020" y="255" fill="#1d2328" font-size="16" font-weight="700" text-anchor="middle" font-family="sans-serif">B7</text>
<rect x="960" y="700" width="120" height="110" fill="#3a454d" opacity=".22" filter="url(#b3)"/>
<path d="M1080 362 Q1090 360 1092 380 L1094 690 L1080 690z" fill="#0a0b0d"/><ellipse cx="1092" cy="694" rx="12" ry="4" fill="#050506"/>
<path d="M1088 560 Q1100 554 1108 566 L1124 674 L1120 692 L1113 676 L1090 574z" fill="${YEL}"/>
<path d="M1100 560 L1118 680 M1094 566 L1114 672" stroke="#a88515" stroke-width="2" opacity=".7"/><rect x="1094" y="606" width="14" height="6" fill="#a88515" transform="rotate(-12 1101 609)"/>
<ellipse cx="1120" cy="698" rx="20" ry="4" fill="#c9a42a" opacity=".3"/><ellipse cx="1120" cy="730" rx="10" ry="30" fill="${YEL}" opacity=".14" filter="url(#b3)"/>
<circle class="dr" cx="1120" cy="692" r="2.4" fill="#f3e3a0"/>
<rect x="60" y="160" width="460" height="34" rx="3" fill="#1f3d5a"/><text x="290" y="184" fill="#e9f2f8" font-size="19" font-weight="700" text-anchor="middle" font-family="sans-serif" letter-spacing="3">무인 물품보관함 · LOCKER</text>
<rect x="58" y="198" width="464" height="444" fill="#2a3136"/>${cells}
<rect x="58" y="198" width="464" height="444" fill="url(#sheen)" pointer-events="none"/>
<rect x="530" y="290" width="72" height="352" rx="4" fill="#2a3238" stroke="#3e474e" stroke-width="2"/><rect x="538" y="310" width="56" height="80" rx="3" fill="#1e5aa8"/>
<text x="566" y="345" fill="#e6f0fa" font-size="11" text-anchor="middle" font-family="sans-serif">보관함</text><text x="566" y="362" fill="#e6f0fa" font-size="11" text-anchor="middle" font-family="sans-serif">이용 안내</text>
<rect x="548" y="420" width="36" height="6" rx="3" fill="#0d1013"/>
<rect x="620" y="250" width="210" height="392" rx="6" fill="#cdd3d7" stroke="#8a9298" stroke-width="3"/><rect x="620" y="250" width="210" height="38" rx="6" fill="#a23a33"/>
<text x="725" y="276" fill="#fff" font-size="19" font-weight="800" text-anchor="middle" font-family="sans-serif" letter-spacing="2">ATM · 24시</text>
<rect x="644" y="314" width="162" height="112" rx="6" fill="#2d3439"/>
<g fill="#8e979d">${[0,1,2,3].map(r => [0,1,2].map(c => `<rect x="${662 + c*26}" y="${452 + r*22}" width="20" height="16" rx="2"/>`).join('')).join('')}</g>
<rect x="760" y="456" width="44" height="8" rx="3" fill="#20262a"/><rect x="760" y="488" width="44" height="6" rx="3" fill="#20262a"/><rect x="654" y="560" width="142" height="18" rx="4" fill="#222a2f"/>
<path d="M725 250 V242" stroke="#6d767c" stroke-width="5"/><circle cx="725" cy="195" r="50" fill="#d7dde1"/><circle cx="725" cy="195" r="45" fill="url(#mir)"/>
<g clip-path="url(#mc)"><path d="M680 215 Q725 240 770 215 L770 245 L680 245z" fill="#141a1e"/><path d="M684 160 Q694 195 686 228 L700 228 Q706 195 698 160z" fill="#7f8a92"/>
<path d="M752 152 Q762 195 752 238 L768 238 Q778 195 768 152z" fill="#56616a"/><circle cx="748" cy="186" r="3.2" fill="#08090a"/><path d="M744 191 Q748 188 752 191 L753 210 L743 210z" fill="#0c0d0f"/>
<path d="M753 200 L755 214" stroke="${YEL}" stroke-width="1.8"/><rect x="710" y="212" width="30" height="24" rx="3" fill="#c3c9cd"/><rect x="714" y="215" width="22" height="8" fill="#2b6fd6"/>
<ellipse cx="706" cy="172" rx="18" ry="9" fill="#fff" opacity=".22" transform="rotate(-30 706 172)"/></g>
<path d="M875 92 V100 M895 92 V100" stroke="#2a3035" stroke-width="4"/><path d="M864 100 h42 a21 21 0 0 1 -42 0z" fill="#262d32"/><circle cx="885" cy="112" r="8" fill="#0a0d0f"/><circle class="blk" cx="900" cy="106" r="3" fill="#ff3030"/>
<path d="M30 470 q-14 0 -14 14" stroke="#1a1c1f" stroke-width="6" fill="none" stroke-linecap="round"/>
<path d="M26 484 L38 484 L52 640 L45 688 L40 688 L22 640z" fill="${BLUE}"/><path d="M32 486 L44 684 M28 500 L36 660" stroke="#1d4a99" stroke-width="2"/><rect x="24" y="560" width="22" height="7" fill="#1d4a99" transform="rotate(8 35 563)"/>
<ellipse cx="42" cy="696" rx="28" ry="5" fill="#6fa0e8" opacity=".22"/><circle class="dr" cx="43" cy="690" r="2.2" fill="#bcd4f6"/><circle class="dr2" cx="36" cy="680" r="1.8" fill="#bcd4f6"/>
<rect id="dark" width="1600" height="900" fill="#020304" opacity="0"/>
<rect x="650" y="320" width="150" height="100" rx="4" fill="#6fb0ff" opacity=".5" filter="url(#b8)"/><rect x="650" y="320" width="150" height="100" rx="4" fill="url(#scr)"/>
<text x="725" y="362" fill="#fff" font-size="14" text-anchor="middle" font-family="sans-serif">거래를 선택하세요</text><rect x="662" y="380" width="58" height="24" rx="3" fill="#fff" opacity=".85"/><rect x="730" y="380" width="58" height="24" rx="3" fill="#fff" opacity=".85"/>
<ellipse cx="725" cy="716" rx="90" ry="12" fill="#4a90ff" opacity=".16" filter="url(#b8)"/>
<rect x="840" y="226" width="110" height="42" rx="4" fill="#2bff95" opacity=".35" filter="url(#b8)"/><rect x="840" y="226" width="110" height="42" rx="4" fill="#0b8a4a"/>
<circle cx="862" cy="238" r="5" fill="#fff"/><path d="M860 244 l-6 12 l6 -2 l2 10 M860 244 l8 6 l6 -3 M862 252 l8 10" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>
<text x="912" y="254" fill="#fff" font-size="17" font-weight="700" text-anchor="middle" font-family="sans-serif">비상구</text>
</svg>`;
}

/* ───────── 지상 4번 출구 (끝 장면) ───────── */
function street(){
  let bld = '', win = '';
  [[0,140,180],[170,90,260],[420,170,200],[610,60,240],[840,130,220],[1050,80,260],[1300,150,180],[1470,100,200]].forEach(([x, top, w]) => {
    bld += `<rect x="${x}" y="${top}" width="${w}" height="${560 - top}" fill="#070a0f"/>`;
    for (let i = 0; i < 9; i++){ const k = (x*7 + i*53) % 97; if (k < 38) win += `<rect x="${x + 16 + (k*3) % (w - 40)}" y="${top + 26 + i*40}" width="16" height="11" fill="${k % 4 ? '#e9c98a' : '#9fc4ff'}" opacity="${(.25 + (k%5)*.08).toFixed(2)}"/>`; }
  });
  const lamp = x => `<path d="M${x} 820 V270 q0 -22 30 -22 h24" stroke="#1c232a" stroke-width="10" fill="none"/><rect x="${x+44}" y="240" width="34" height="12" rx="4" fill="#ffe2a8"/>`
    + `<polygon points="${x+46},252 ${x+76},252 ${x+200},760 ${x-80},760" fill="url(#cone)"/><circle cx="${x+61}" cy="250" r="40" fill="#ffc06a" opacity=".45" filter="url(#b20)"/>`
    + `<rect x="${x+40}" y="620" width="40" height="260" fill="#ffb456" opacity=".18" filter="url(#b8)"/>`;
  return `<svg id="st5end" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#03060a"/><stop offset="1" stop-color="#101b28"/></linearGradient>
<linearGradient id="road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#121a24"/><stop offset="1" stop-color="#05080b"/></linearGradient>
<linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffcf8a" stop-opacity=".28"/><stop offset="1" stop-color="#ffcf8a" stop-opacity="0"/></linearGradient>
<linearGradient id="umb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16346e"/><stop offset="1" stop-color="#2c64c8"/></linearGradient>
<filter id="b8" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter><filter id="b20" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="20"/></filter>
</defs><style>.dr{animation:dr 1.1s linear infinite}.dr2{animation:dr 1.5s linear .5s infinite}@keyframes dr{0%{transform:translateY(0);opacity:.9}100%{transform:translateY(40px);opacity:0}}</style>
<rect width="1600" height="900" fill="url(#sky)"/>${bld}${win}
<rect y="560" width="1600" height="340" fill="url(#road)"/><path d="M0 560 H1600" stroke="#2a3a4a" stroke-width="3"/>
<path d="M200 760 H560 M760 760 H1100 M1300 760 H1600" stroke="#cfd6dc" stroke-width="6" opacity=".25" stroke-dasharray="80 60"/>
<circle cx="960" cy="540" r="7" fill="#ff3a3a"/><circle cx="990" cy="540" r="7" fill="#ff3a3a"/><rect x="950" y="570" width="50" height="140" fill="#ff3a3a" opacity=".16" filter="url(#b8)"/>
<circle cx="1420" cy="430" r="8" fill="#3dff8f"/><rect x="1410" y="600" width="20" height="200" fill="#3dff8f" opacity=".12" filter="url(#b8)"/>
${lamp(300)}${lamp(1180)}
<g><rect x="40" y="380" width="380" height="24" fill="#1a2128"/><path d="M60 404 V600 M400 404 V600" stroke="#2a333b" stroke-width="10"/>
<rect x="70" y="404" width="320" height="196" fill="#0a0e13" opacity=".8"/><path d="M90 600 L150 470 H320 L380 600" fill="#05070a"/>
<rect x="150" y="320" width="160" height="56" rx="6" fill="#23282c" stroke="#4a5258" stroke-width="2"/><circle cx="182" cy="348" r="18" fill="#f2c230"/>
<text x="182" y="356" fill="#1b1d20" font-size="22" font-weight="800" text-anchor="middle" font-family="sans-serif">4</text><text x="250" y="357" fill="#f1f4f6" font-size="22" font-weight="700" text-anchor="middle" font-family="sans-serif">출구</text>
<rect x="150" y="620" width="160" height="200" fill="#f2c230" opacity=".1" filter="url(#b8)"/></g>
<path d="M-60 0 H1660 V120 Q1420 190 1180 150 Q1000 205 800 160 Q600 205 420 150 Q180 190 -60 120z" fill="url(#umb)"/>
<path d="M800 -200 L420 150 M800 -200 L800 160 M800 -200 L1180 150 M800 -200 L-60 120 M800 -200 L1660 120" stroke="#0f2552" stroke-width="5"/>
<path d="M-60 120 Q180 190 420 150 Q600 205 800 160 Q1000 205 1180 150 Q1420 190 1660 120" stroke="#5d8fe6" stroke-width="3" fill="none" opacity=".6"/>
${[[420,154],[800,164],[1180,154],[230,170],[1000,185],[600,186],[1400,170]].map(([x,y], i) => `<circle class="${i%2 ? 'dr2' : 'dr'}" cx="${x}" cy="${y}" r="3" fill="#cfe0fa"/>`).join('')}
</svg>`;
}

/* ───────── 장면 장치 ───────── */
function clk(t){ G.state.flags.c5_clk = t; setClock(t + ' · 폭우'); }
async function enterStation(open){
  setScene(station(open)); FX.rainRect = [1440, 96, 160, 140]; hud(true);
  setClock((G.state.flags.c5_clk || '21:16') + ' · 폭우');
  loopStart('rain', SND.rain, .28); SND.rainOpen(false); loopStart('hum', SND.hum, .35); loopStart('tunnel', S5.tunnel, .55);
  bgm('ch5');
}
async function ensure(open){ if (!document.getElementById('st5')){ await enterStation(open); await black(false, 800); } }
function darkness(op){ const d = document.getElementById('dark'); if (d) d.setAttribute('opacity', op); }

/* ───────── 휴대폰: 중고거래 채팅 ───────── */
function bub(log, from, text, gone){
  const d = document.createElement('div'); d.textContent = text;
  const base = 'max-width:80%;padding:.5em .8em;border-radius:14px;line-height:1.45;word-break:keep-all;';
  if (from === 'me') d.style.cssText = base + 'align-self:flex-end;background:#ff8a3d;color:#fff;border-bottom-right-radius:4px';
  else if (from === 'sys') d.style.cssText = 'align-self:center;color:#8a9099;font-size:.82em;text-align:center;padding:.2em .6em';
  else d.style.cssText = base + 'align-self:flex-start;background:#fff;border:1px solid #e3e5e8;border-bottom-left-radius:4px' + (gone ? ';opacity:.5' : '');
  log.appendChild(d); log.scrollTop = log.scrollHeight; return d;
}
const PBTN = 'text-align:left;background:#fff;border:1.5px solid #ff8a3d;color:#c45410;border-radius:10px;padding:.5em .9em;min-height:44px;cursor:pointer;font-size:clamp(13px,1.5cqw,16px)';
function phone(gone){
  const F = G.state.flags; F.c5log = F.c5log || [];
  const box = document.createElement('div'); box.className = 'tab';
  box.style.cssText = 'width:min(94%,25rem);height:min(94%,44rem);padding:0;gap:0;overflow:hidden;border-radius:clamp(18px,3cqw,34px);background:#f2f3f5;color:#1b1d21;box-shadow:0 30px 80px #000,inset 0 0 0 4px #15171a';
  box.innerHTML = '<div style="display:flex;justify-content:space-between;padding:10px 20px 4px;font-size:13px;font-weight:700;background:#fff"><span id="c5t"></span><span>LTE ▮▮▮ 23%</span></div>'
    + '<div style="display:flex;align-items:center;gap:10px;padding:6px 14px 10px;background:#fff;border-bottom:1px solid #e3e5e8"><span style="font-size:22px;color:#555">‹</span>'
    + '<div id="c5av" style="flex:none;width:34px;height:34px;border-radius:50%;background:#9aa3ad;display:grid;place-items:center;color:#fff;font-weight:700">의</div>'
    + '<div style="flex:1;min-width:0"><b id="c5nm" style="font-size:15px">의뢰인</b><div id="c5mt" style="font-size:12px;color:#8a9099">매너 온도 36.5° · 거래 후기 없음</div></div></div>'
    + '<div style="display:flex;gap:10px;align-items:center;padding:8px 14px;background:#fafbfc;border-bottom:1px solid #e3e5e8;font-size:13px">'
    + '<div style="flex:none;width:38px;height:38px;border-radius:8px;background:linear-gradient(135deg,#ffb35c,#ff7a3d);display:grid;place-items:center;color:#fff;font-weight:800">심</div>'
    + '<div style="min-width:0"><b>[심부름] 역 보관함 물건 처리</b><div id="c5st" style="color:#666">100,000원 · 거래 중</div></div></div>'
    + '<div id="c5log" style="flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:8px;font-size:clamp(13px,1.6cqw,16px);min-height:90px"></div>'
    + '<div id="c5ft" style="display:flex;flex-direction:column;gap:6px;padding:10px;background:#fff;border-top:1px solid #e3e5e8;min-height:20px"></div>';
  box.querySelector('#c5t').textContent = F.c5_clk || '21:15';
  if (gone){ box.querySelector('#c5nm').textContent = '(탈퇴한 회원)'; box.querySelector('#c5av').textContent = '?'; box.querySelector('#c5av').style.background = '#c9ced4';
    box.querySelector('#c5mt').textContent = '알 수 없음'; box.querySelector('#c5st').textContent = '거래가 취소되었어요'; }
  const close = panel(box);
  const log = box.querySelector('#c5log'), ft = box.querySelector('#c5ft');
  F.c5log.forEach(([f, t]) => bub(log, f, t, gone));
  const api = {
    async add(f, t){
      if (f === 'them'){ const ty = bub(log, 'them', '· · ·'); ty.style.opacity = '.6'; await wait(500 + Math.min(1400, t.length*40)); ty.remove(); if (A.ctx) SND.tick(A.ctx.currentTime, 1500, .12); }
      bub(log, f, t, gone); if (!gone){ F.c5log.push([f, t]); save(); } await wait(f === 'me' ? 250 : 500);
    },
    // 답 고르기. 괄호로 시작하는 것은 말풍선 없이 행동만.
    ask(opts){ return new Promise(res => { ft.innerHTML = '';
      opts.forEach((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.style.cssText = PBTN; b.textContent = t;
        b.onclick = async () => { ft.innerHTML = ''; if (t[0] !== '(') await api.add('me', t); res(i); }; ft.appendChild(b); });
      ft.firstChild.focus({preventScroll:true}); }); },
    async btn(label){ await api.ask(['(' + label + ')']); },
    close(){ close(); },
  };
  return api;
}

/* ───────── 보관함 비밀번호 + 21:17 정전 ───────── */
function lockerPanel(){
  return new Promise(res => {
    const box = document.createElement('div'); box.className = 'tab wide';
    box.style.width = 'min(96%,62cqw)';
    box.innerHTML = '<div id="c5kg" style="display:grid;grid-template-columns:minmax(0,.85fr) minmax(0,1.15fr);gap:12px;align-items:stretch">'
      + '<div id="c5ph" style="position:relative;z-index:2;background:#f2f3f5;color:#1b1d21;border-radius:22px;padding:12px 14px;display:flex;flex-direction:column;gap:8px;box-shadow:inset 0 0 0 4px #15171a;transition:box-shadow .3s">'
      + '<div style="display:flex;justify-content:space-between;align-items:baseline;font-weight:800"><span id="c5pt" style="font-size:clamp(18px,2.6cqw,34px);letter-spacing:.04em">21:16</span><span style="font-size:12px">LTE 23%</span></div>'
      + '<div style="font-size:12px;color:#8a9099">중고마켓 · 의뢰인</div>'
      + '<div style="background:#fff;border:1px solid #e3e5e8;border-radius:12px;padding:8px 10px;font-size:clamp(13px,1.5cqw,17px);line-height:1.45">네. 비밀번호는 <b>2958</b>. 계좌는 안에 메모 있어요.</div>'
      + '<div style="background:#fff;border:1px solid #e3e5e8;border-radius:12px;padding:8px 10px;font-size:clamp(13px,1.5cqw,17px)">네 ㅎㅎ 천천히 하세요.</div></div>'
      + '<div id="c5kp" style="position:relative;background:linear-gradient(#3a434a,#252c31);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:8px;box-shadow:inset 0 0 0 2px #4a545b">'
      + '<div id="c5kd" style="background:#0d2a1c;color:#7dffb4;font-family:monospace;border-radius:6px;padding:8px 10px;font-size:clamp(14px,1.8cqw,22px);line-height:1.35">17번 보관함<br>비밀번호 4자리 : <span id="c5kv">_ _ _ _</span></div>'
      + '<div id="c5keys" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px"></div>'
      + '<div id="c5kx" style="position:absolute;inset:0;border-radius:14px;background:#000;opacity:0;pointer-events:none"></div></div></div>'
      + '<div id="c5km" style="color:#cfd8de;font-size:clamp(13px,1.4cqw,18px);min-height:1.4em">휴대폰에 온 비밀번호를 보고 번호판을 누르세요.</div>';
    if (matchMedia('(max-aspect-ratio: 1/1)').matches) box.querySelector('#c5kg').style.gridTemplateColumns = '1fr';
    const close = panel(box), keys = box.querySelector('#c5keys'), msg = box.querySelector('#c5km'), kx = box.querySelector('#c5kx');
    let typed = '', dark = false, wentDark = false, done = false;
    const show = () => { box.querySelector('#c5kv').textContent = (typed + '____').slice(0, 4).split('').map(c => c === '_' ? '_' : '●').join(' '); };
    ['1','2','3','4','5','6','7','8','9','*','0','#'].forEach(k => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = k; b.dataset.k = k;
      b.style.cssText = 'min-height:40px;border-radius:8px;border:1px solid #59646c;background:linear-gradient(#e7ecef,#b9c2c8);color:#1b2024;font-weight:800;font-size:clamp(15px,1.8cqw,22px);cursor:pointer';
      b.onclick = () => press(k); keys.appendChild(b);
    });
    keys.firstChild.focus({preventScroll:true});
    async function press(k){
      if (dark || done) return; S5.beep();
      if (k !== CODE[typed.length]){ typed = ''; show(); msg.textContent = '삑— 번호가 다르다. 휴대폰을 다시 보자. (2 → 9 → 5 → 8)'; return; }
      typed += k; show();
      if (typed.length === 3 && !wentDark){ await blackout(); return; }
      if (typed.length === 4){ done = true; box.querySelector('#c5kd').innerHTML = '17번 보관함<br>열림 — 문을 당기세요'; SND.door(); msg.textContent = '덜컥. 17번 문이 살짝 튀어나온다.';
        await wait(1300); close(); res(); }
    }
    async function blackout(){
      dark = true; wentDark = true;
      box.querySelector('#c5pt').textContent = '21:17'; clk('21:17');
      await wait(260);
      S5.pop(); loopVol('hum', 0, .05); loopVol('tunnel', .25, .2);
      darkness(.95); box.parentElement.style.background = 'rgba(0,0,0,.15)'; kx.style.opacity = '.93';
      box.querySelector('#c5ph').style.boxShadow = 'inset 0 0 0 4px #15171a,0 0 60px rgba(210,230,255,.55)';
      caption('[퍽 — 역 천장 조명이 한꺼번에 꺼지는 소리]', 3600);
      msg.textContent = '…!'; G.state.flags.c5_dark = true;
      await wait(3000);
      S5.zzt(); caption('[지지직 — 형광등이 다시 켜진다]', 2600);
      for (const [o, ms] of [[.3,90],[.95,120],[.1,80],[.7,150],[0,0]]){ darkness(o); kx.style.opacity = String(Math.min(.93, o)); await wait(ms); }
      box.parentElement.style.background = ''; box.querySelector('#c5ph').style.boxShadow = 'inset 0 0 0 4px #15171a';
      loopVol('hum', .35, 1.5); loopVol('tunnel', .55, 1.5);
      typed = ''; box.querySelector('#c5kd').innerHTML = '전원 재시작 · E-07<br>비밀번호 4자리 : <span id="c5kv">_ _ _ _</span>';
      msg.textContent = '불이 다시 들어왔다. 휴대폰 시계는 21:17. 번호를 처음부터 다시 누르자.';
      dark = false; keys.firstChild.focus({preventScroll:true});
    }
    setTimeout(() => { if (!done) msg.textContent = '도움말: 휴대폰 화면의 비밀번호 2958을 차례로 누르세요.'; }, 30000);
  });
}

/* ───────── 보관함 안 물건: 앞뒤 뒤집어 보기 ───────── */
const ITEM = (inner, bg='#1c2125') => `<svg viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg"><rect width="300" height="200" fill="${bg}"/>${inner}</svg>`;
const T = (x, y, s, txt, o='') => `<text x="${x}" y="${y}" font-size="${s}" font-family="sans-serif" ${o}>${txt}</text>`;
const ITEMS = [
  { id:'cash', name:'현금 봉투',
    f: ITEM(`<g transform="rotate(-3 150 105)"><rect x="40" y="44" width="200" height="14" fill="#e6b25a"/><rect x="44" y="40" width="190" height="10" fill="#efc171"/>`
      + `<rect x="30" y="50" width="240" height="120" rx="4" fill="#efe9dc"/><path d="M30 50 L150 110 L270 50" fill="none" stroke="#cfc6b2" stroke-width="2"/>`
      + T(150, 150, 15, '현금 봉투', 'fill="#8a7a5a" text-anchor="middle"') + T(200, 86, 22, '500,000', 'fill="#2a3b6a" font-style="italic" text-anchor="middle"') + `</g>`),
    b: ITEM([0,1,2,3,4].map(i => `<g transform="rotate(${-14 + i*7} 150 190)"><rect x="70" y="${40 - i*2}" width="160" height="78" rx="3" fill="#e9bd63" stroke="#b98a32"/>`
      + `<circle cx="110" cy="${78 - i*2}" r="16" fill="#d9a84e"/>` + T(205, 56 - i*2, 10, 'MA 041237' + (i+1) + ' A', 'fill="#8a2c1c" text-anchor="end" font-family="monospace"') + `</g>`).join('')
      + `<rect x="10" y="162" width="280" height="30" rx="4" fill="#000" opacity=".55"/>` + T(150, 182, 13, '일련번호 041237 1 · 2 · 3 · 4 · 5 …', 'fill="#ffd98a" text-anchor="middle"')),
    lf:'은행 봉투. 5만 원짜리 열 장, 50만 원. 서류는 어디에도 없다.',
    lb:'새 돈이다. 일련번호가 한 장도 빠짐없이 이어진다. 방금 뽑아 온 돈처럼.' },
  { id:'idc', name:'신분증 사본', clueF:'c5_idcopy',
    f: ITEM(`<rect x="20" y="12" width="260" height="176" fill="#dcdcd8"/><rect x="50" y="36" width="200" height="126" rx="9" fill="#c9c9c4" stroke="#5a5a58" stroke-width="2"/>`
      + T(150, 58, 15, '주 민 등 록 증', 'fill="#3a3a3a" text-anchor="middle" font-weight="700"') + `<rect x="64" y="70" width="58" height="76" fill="#121212"/>`
      + `<path d="M66 76 L120 90 M66 92 L120 80 M68 110 L118 124 M66 130 L120 116 M70 142 L116 138" stroke="#2c2c2c" stroke-width="5"/>`
      + T(146, 96, 20, '서', 'fill="#222" font-weight="700"') + `<ellipse cx="180" cy="89" rx="13" ry="10" fill="#444" filter="url(#c5bl)"/>` + T(198, 96, 20, '재', 'fill="#222" font-weight="700"')
      + T(146, 120, 12, '******-*******', 'fill="#444" font-family="monospace"') + `<rect x="146" y="130" width="90" height="5" fill="#8a8a86"/><rect x="146" y="140" width="70" height="5" fill="#8a8a86"/>`, '#2a2f33'),
    b: ITEM(`<rect x="20" y="12" width="260" height="176" fill="#e2e2de"/><rect x="50" y="36" width="200" height="126" rx="9" fill="#d4d4cf" opacity=".5"/>`
      + T(150, 106, 13, '(비어 있음)', 'fill="#9a9a96" text-anchor="middle"') + `<rect x="30" y="160" width="240" height="22" fill="#fff7c2"/>`
      + T(150, 176, 12, '무인 복사기 · 출력 21:02 · 흑백 1매', 'fill="#333" text-anchor="middle" font-family="monospace"'), '#2a2f33'),
    lf:'신분증 사본. 얼굴은 검은 펜으로 박박 칠해져 있다. 이름은 「서○재」. 가운데 글자가 번졌다.',
    lb:'뒷면 맨 아래 작은 글씨. 「무인 복사기 · 출력 21:02」. 겨우 15분 전에 뽑은 사본이다.' },
  { id:'rcpt', name:'영수증', clueB:'c5_receipt',
    f: ITEM(`<path d="M95 8 H205 V184 l-9 8 l-9 -8 l-9 8 l-9 -8 l-9 8 l-9 -8 l-9 8 l-9 -8 l-9 8 l-9 -8 l-9 8 l-9 -8z" fill="#f4f2ec"/>`
      + T(150, 32, 13, '24시 편의점', 'fill="#333" text-anchor="middle" font-weight="700"') + T(104, 60, 11, '보조배터리 1', 'fill="#444"') + T(196, 60, 11, '19,800', 'fill="#444" text-anchor="end"')
      + `<path d="M104 70 H196" stroke="#999" stroke-dasharray="3 3"/>` + T(104, 88, 11, '합계', 'fill="#222" font-weight="700"') + T(196, 88, 11, '19,800', 'fill="#222" text-anchor="end" font-weight="700"')
      + T(150, 112, 11, '21:04', 'fill="#555" text-anchor="middle" font-family="monospace"')
      + `<g fill="#222">${[0,3,5,9,11,14,18,20,23,27,30,32,36,40,43,47,50,54,57,60].map(x => `<rect x="${112 + x*1.3}" y="126" width="${x%3 ? 1.4 : 2.6}" height="34"/>`).join('')}</g>`),
    b: ITEM(`<path d="M95 8 H205 V184 l-9 8 l-9 -8 l-9 8 l-9 -8 l-9 8 l-9 -8 l-9 8 l-9 -8 l-9 8 l-9 -8 l-9 8 l-9 -8z" fill="#efece4"/>`
      + `<path d="M102 66 H200 M102 104 H200 M102 142 H200" stroke="#9aa8c8" stroke-width=".8" opacity=".6"/>`
      + T(108, 62, 19, '윤재 형,', 'fill="#24365f" letter-spacing="5"') + T(108, 100, 19, '항공권은', 'fill="#24365f" letter-spacing="5"') + T(108, 138, 19, '준비됐어요', 'fill="#24365f" letter-spacing="3"')),
    lf:'편의점 영수증. 보조배터리 하나, 21:04. 앞면에는 별것 없다.',
    lb:'뒷면에 손글씨. 「윤재 형, 항공권은 준비됐어요」. 그런데 글자 크기와 간격이 자로 잰 듯 똑같다. 연필 밑줄까지 그어 놓고 베낀 것처럼.' },
  { id:'memo', name:'계좌 메모',
    f: ITEM(`<g transform="rotate(3 150 100)"><rect x="60" y="20" width="180" height="164" fill="#f6df6b"/><rect x="60" y="20" width="180" height="16" fill="#e9cd4e"/>`
      + T(76, 66, 15, '○○은행', 'fill="#3a3320" font-weight="700"') + T(76, 92, 14, '352-0918-6631-07', 'fill="#3a3320" font-family="monospace"')
      + T(76, 120, 14, '(주)해솔트레이딩', 'fill="#3a3320"') + T(76, 156, 20, '500,000원', 'fill="#a0281c" font-weight="700"') + `</g>`),
    b: ITEM(`<g transform="rotate(3 150 100)"><rect x="60" y="20" width="180" height="164" fill="#f3e58f"/>`
      + T(76, 62, 13, '입금자명:', 'fill="#3a3320" font-weight="700"') + T(76, 82, 13, '신분증 이름 그대로', 'fill="#3a3320"')
      + T(76, 112, 13, '연락처:', 'fill="#3a3320" font-weight="700"') + T(76, 132, 13, '010-****-7402', 'fill="#3a3320" font-family="monospace"') + T(76, 164, 16, '꼭 이대로!', 'fill="#a0281c" font-weight="700"') + `</g>`),
    lf:'노란 메모. 받는 계좌와 예금주 「(주)해솔트레이딩」, 금액 500,000원.',
    lb:'뒷면. 「입금자명: 신분증 이름 그대로. 연락처: 010-****-7402. 꼭 이대로!」' },
];
function itemsPanel(){
  return new Promise(res => {
    const box = document.createElement('div'); box.className = 'tab wide';
    box.innerHTML = '<style>.c5card{perspective:900px;background:none;border:0;padding:0;cursor:pointer;width:100%;display:flex;flex-direction:column;gap:4px;color:#cfd8de;font-size:clamp(12px,1.25cqw,16px)}'
      + '.c5in{position:relative;width:100%;aspect-ratio:3/2;transition:transform .6s;transform-style:preserve-3d}.c5card.flip .c5in{transform:rotateY(180deg)}'
      + '.c5f,.c5b{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:8px;overflow:hidden;box-shadow:0 0 0 1px #3a444b}.c5b{transform:rotateY(180deg)}'
      + '.c5in svg{width:100%;height:100%;display:block}.c5card.hint .c5f,.c5card.hint .c5b{box-shadow:0 0 0 3px #d9c27a,0 0 16px #d9c27a}.c5card:focus-visible{outline:2px dashed #d9c27a}'
      + '#c5ig{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}</style>'
      + '<svg width="0" height="0" style="position:absolute"><filter id="c5bl"><feGaussianBlur stdDeviation="3"/></filter></svg>'
      + '<div style="color:#9aa7b1;font-size:clamp(12px,1.3cqw,16px)">17번 보관함 안 — 하나씩 눌러 <b style="color:#d9c27a">앞뒤를 뒤집어</b> 보세요. <span id="c5in">(0/4)</span></div>'
      + '<div id="c5ig"></div>'
      + '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div id="c5im" style="flex:1 1 16em;color:#e9eef2;font-size:clamp(13px,1.45cqw,19px);min-height:2.9em;line-height:1.45">보관함 안은 서늘하다. 종이 냄새가 난다.</div>'
      + '<button type="button" id="c5idone" class="choice act" style="flex:0 0 auto" hidden>물건을 도로 넣는다</button></div>';
    if (matchMedia('(max-aspect-ratio: 1/1)').matches) box.querySelector('style').textContent += '#c5ig{grid-template-columns:repeat(2,minmax(0,1fr))}';
    const close = panel(box), grid = box.querySelector('#c5ig'), msg = box.querySelector('#c5im');
    const backs = new Set(), pend = [];
    ITEMS.forEach(it => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'c5card';
      b.innerHTML = '<div class="c5in"><div class="c5f">' + it.f + '</div><div class="c5b">' + it.b + '</div></div><span></span>';
      const lab = b.querySelector('span'); lab.textContent = it.name + ' · 앞';
      b.onclick = () => {
        const flip = b.classList.toggle('flip'); b.classList.remove('hint'); if (A.ctx) SND.tick(A.ctx.currentTime, 700, .12);
        lab.textContent = it.name + (flip ? ' · 뒤' : ' · 앞'); msg.textContent = flip ? it.lb : it.lf;
        if (!flip && it.clueF) pend.push(it.clueF);
        if (flip){ backs.add(it.id); if (it.clueB) pend.push(it.clueB); }
        box.querySelector('#c5in').textContent = '(' + backs.size + '/4)';
        if (backs.size === 4){ const d = box.querySelector('#c5idone'); if (d.hidden){ d.hidden = false; } }
      };
      grid.appendChild(b);
      if (it.clueF) pend.push(it.clueF); // 앞면은 처음부터 보인다
    });
    grid.firstChild.focus({preventScroll:true});
    setTimeout(() => { if (backs.size < 4){ msg.textContent = '도움말: 아직 뒤집어 보지 않은 물건이 빛납니다. 눌러서 뒷면을 보세요.'; grid.querySelectorAll('.c5card').forEach((c, i) => { if (!backs.has(ITEMS[i].id)) c.classList.add('hint'); }); } }, 30000);
    box.querySelector('#c5idone').onclick = () => { close(); [...new Set(pend)].forEach(clue); res(); };
  });
}

/* ───────── ATM 무통장 입금 ───────── */
function atmPanel(){
  return new Promise(res => {
    const box = document.createElement('div'); box.className = 'tab';
    const low = innerHeight < 500 || innerWidth < 600; // 휴대폰: 넓게 써서 줄 꺾임·높이를 아낀다
    box.style.cssText = 'width:'+(low ? '96%' : 'min(96%,52cqw)')+';background:#c9d0d5;box-shadow:0 30px 80px #000,inset 0 0 0 3px #8a9298';
    box.innerHTML = '<div id="c5pz" style="display:none;background:rgba(245,246,248,.97);color:#111;border-radius:12px;padding:8px 12px;font-size:clamp(13px,1.4cqw,17px);box-shadow:0 4px 14px rgba(0,0,0,.35)"><b style="display:block;font-size:.78em;color:#666">중고마켓 · 의뢰인</b><span></span></div>'
      + '<div style="background:#a23a33;color:#fff;font-weight:800;border-radius:8px;padding:6px 12px;letter-spacing:.1em;font-size:clamp(13px,1.4cqw,17px)">ATM · 24시</div>'
      + '<div id="c5as" style="background:linear-gradient(#2f7be6,#143e86);border-radius:10px;padding:14px;color:#fff;display:flex;flex-direction:column;gap:10px;min-height:11em"></div>'
      + '<div id="c5am" style="color:#20272c;font-size:clamp(13px,1.4cqw,17px);min-height:1.4em">화면의 단추를 누르세요.</div>';
    const close = panel(box), scr = box.querySelector('#c5as'), msg = box.querySelector('#c5am'), pz = box.querySelector('#c5pz');
    let hintT;
    const BST = 'min-height:44px;border-radius:8px;border:0;background:#fff;color:#123a7a;font-weight:700;font-size:clamp(14px,1.6cqw,20px);cursor:pointer;padding:.4em .9em;text-align:left';
    function screen(title, build){
      scr.innerHTML = ''; const h = document.createElement('div'); h.style.cssText = 'font-weight:700;font-size:clamp(15px,1.9cqw,24px)'; h.textContent = title; scr.appendChild(h);
      const area = document.createElement('div'); area.style.cssText = 'display:flex;flex-direction:column;gap:8px'; scr.appendChild(area); build(area);
      const f = area.querySelector('button'); if (f) f.focus({preventScroll:true});
      clearTimeout(hintT); hintT = setTimeout(() => { msg.textContent = '도움말: 파란 화면 속 흰 단추를 차례로 누르면 됩니다.'; }, 30000);
    }
    const btn = (area, label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.style.cssText = BST; b.textContent = label; b.onclick = () => { b.disabled = true; S5.beep(); fn(b); }; area.appendChild(b); return b; };
    const field = area => { const d = document.createElement('div'); d.style.cssText = 'background:#fff;color:#0d2350;border-radius:6px;padding:8px 10px;font-family:monospace;font-size:clamp(15px,1.8cqw,22px);min-height:1.9em'; area.appendChild(d); return d; };
    const typeIn = async (el, text) => { for (const ch of text){ el.textContent += ch; if (A.ctx) SND.tick(A.ctx.currentTime, 1900, .1); await wait(70); } };
    const press = text => { pz.style.display = 'block'; pz.querySelector('span').textContent = text; SND.vib(); };
    function s1(){ screen('원하시는 거래를 누르세요', a => {
      btn(a, '무통장 입금', s2);
      btn(a, '현금 출금', b => { b.disabled = false; msg.textContent = '카드가 없다. 무통장 입금을 눌러야 한다.'; });
      btn(a, '잔액 조회', b => { b.disabled = false; msg.textContent = '카드가 없다. 무통장 입금을 눌러야 한다.'; });
    }); }
    function s2(){ screen('받는 분 계좌번호를 입력하세요', a => { const f = field(a);
      btn(a, '메모를 보며 번호를 누른다', async b => { b.remove(); await typeIn(f, '352-0918-6631-07'); msg.textContent = '';
        const ok = btn(a, '확인', s3); ok.focus({preventScroll:true}); });
    }); press('계좌 틀리면 안 됩니다.'); }
    function s3(){ screen('받는 분이 맞습니까?', a => { const f = field(a); f.textContent = '(주)해솔트레이딩';
      btn(a, '예', s4); }); }
    function s4(){ screen('입금자명과 연락처를 입력하세요', a => { const n = field(a), p = field(a);
      const note = document.createElement('div'); note.style.cssText = 'font-size:.8em;opacity:.8'; note.textContent = '* 개인정보 보호를 위해 일부 글자는 가려집니다.'; a.appendChild(note);
      btn(a, '메모대로 입력한다', async b => { b.remove(); await typeIn(n, '서*재'); await typeIn(p, '010-****-7402');
        const ok = btn(a, '확인', s5); ok.focus({preventScroll:true}); });
    }); press('잘하고 계세요. 메모 그대로.'); }
    function s5(){ screen('현금을 넣어 주세요', a => { const f = field(a); f.textContent = '0 원';
      btn(a, '봉투의 5만 원권 열 장을 넣는다', async b => { b.remove(); S5.count(); caption('[지폐 세는 소리]', 1800); await wait(1100); f.textContent = '500,000 원 확인';
        const ok = btn(a, '입금', s6); ok.focus({preventScroll:true}); press('확인 누르세요. 지금.'); S5.heart(); });
    }); }
    async function s6(){ scr.innerHTML = '<div style="font-weight:700;font-size:clamp(15px,1.9cqw,24px)">처리 중입니다…</div><div style="height:8px;border-radius:4px;background:rgba(255,255,255,.25);overflow:hidden"><div id="c5bar" style="height:100%;width:0;background:#fff;transition:width 1.6s linear"></div></div>';
      clearTimeout(hintT); requestAnimationFrame(() => requestAnimationFrame(() => { const x = box.querySelector('#c5bar'); if (x) x.style.width = '100%'; }));
      await wait(1800); clk('21:27'); S5.print();
      scr.innerHTML = '<div style="font-weight:700;font-size:clamp(15px,1.9cqw,24px)">입금이 완료되었습니다. 명세표를 받아 가세요.</div>';
      const r = document.createElement('div');
      r.style.cssText = 'align-self:center;width:min(100%,19em);background:#f7f5ef;color:#222;font-family:monospace;font-size:clamp(12px,1.35cqw,16px);line-height:1.55;padding:10px 14px;border-radius:2px;box-shadow:0 6px 18px rgba(0,0,0,.4);animation:c5rc 1s ease-out';
      const L = [['무통장 입금 명세표', ''], ['거래 시각', '21:27'], ['받는 분', '(주)해솔트레이딩'], ['계좌', '352-0918-****-07'], ['금액', '500,000원'], ['입금자', '서*재'], ['연락처', '010-****-7402'], ['수수료', '0원']];
      L.forEach(([k, v], i) => { const d = document.createElement('div'); d.style.cssText = i ? 'display:flex;justify-content:space-between;gap:1em' : 'text-align:center;font-weight:700;border-bottom:1px dashed #999;margin-bottom:4px';
        if (i){ d.innerHTML = '<span></span><b></b>'; d.firstChild.textContent = k; d.lastChild.textContent = v; if (k === '연락처') d.lastChild.style.cssText = 'background:#ffe98a'; } else d.textContent = k; r.appendChild(d); });
      const st = document.createElement('style'); st.textContent = '@keyframes c5rc{from{transform:translateY(-30px);clip-path:inset(0 0 100% 0)}to{transform:none;clip-path:inset(0)}}'; box.appendChild(st);
      pz.style.display = 'none';
      const row = document.createElement('div'); row.style.cssText = 'display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:center'; scr.appendChild(row);
      row.appendChild(r);
      const a = document.createElement('div'); row.appendChild(a);
      msg.textContent = '명세표가 아직 따뜻하다.';
      const ok = btn(a, '명세표를 챙긴다', () => { close(); res(); }); ok.focus({preventScroll:true});
    }
    s1();
  });
}

/* ───────── 볼록거울 몰래 찍기 ───────── */
function mirrorCam(){
  return new Promise(res => {
    const box = document.createElement('div'); box.className = 'tab';
    box.style.width = 'min(96%,58cqw)';
    const TX = 410, TY = 205; // 거울 속 감시자 위치(640×400 기준)
    box.innerHTML = '<div id="c5cm" style="color:#cfd8de;font-size:clamp(13px,1.45cqw,18px)">카메라 화면. 거울 속 <b style="color:#d9c27a">기둥 옆 그림자</b>를 눌러 초점을 맞추세요.</div>'
      + '<div id="c5vf" style="position:relative;cursor:crosshair;border-radius:10px;overflow:hidden;max-height:calc(100dvh - 170px);aspect-ratio:16/10;margin:0 auto;width:100%">'
      + '<svg viewBox="0 0 640 400" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block"><defs>'
      + '<radialGradient id="c5mg" cx=".42" cy=".38" r=".75"><stop offset="0" stop-color="#46525b"/><stop offset=".85" stop-color="#1a2126"/><stop offset="1" stop-color="#0c1013"/></radialGradient>'
      + '<clipPath id="c5mc"><circle cx="320" cy="200" r="168"/></clipPath><filter id="c5b6"><feGaussianBlur stdDeviation="6"/></filter></defs>'
      + '<rect width="640" height="400" fill="#0d1114"/><rect width="640" height="400" fill="#1c2329" opacity=".6" filter="url(#c5b6)"/>'
      + '<circle cx="320" cy="200" r="178" fill="#d4dade"/><circle cx="320" cy="200" r="168" fill="url(#c5mg)"/>'
      + '<g clip-path="url(#c5mc)"><path d="M140 250 Q320 330 500 250 L500 380 L140 380z" fill="#141a1e"/>'
      + '<path d="M156 110 Q196 200 166 296 L232 296 Q252 200 226 100z" fill="#7d8890"/><path d="M170 150 H236 M168 200 H244 M170 250 H240 M200 104 V296" stroke="#4d575e" stroke-width="3"/>'
      + '<path d="M196 60 H450" stroke="#dfeeff" stroke-width="6" opacity=".7"/>'
      + '<path d="M428 64 Q462 200 428 336 L486 336 Q516 200 486 64z" fill="#56616a"/><path d="M486 64 Q516 200 486 336" stroke="#20282d" stroke-width="6" fill="none"/>'
      + '<path d="M384 176 Q410 160 432 176 L438 290 L380 290z" fill="#101215"/><circle cx="408" cy="150" r="14" fill="#08090b"/>'
      + '<path d="M396 160 Q408 156 420 160" stroke="#1d2024" stroke-width="3" fill="none"/><path d="M402 176 L408 200 L414 176" fill="#1d2228"/>'
      + '<circle cx="383" cy="214" r="4" fill="#cfd6dc"/>'
      + '<path d="M436 220 L446 300" stroke="' + YEL + '" stroke-width="7" stroke-linecap="round"/><path d="M446 300 L448 312" stroke="#555" stroke-width="2"/>'
      + '<rect x="250" y="256" width="140" height="104" rx="8" fill="#c3c9cd"/><rect x="266" y="268" width="108" height="40" rx="3" fill="#2b6fd6"/>'
      + '<circle cx="300" cy="238" r="9" fill="#151719"/><path d="M290 250 Q300 244 310 250 L312 290 L288 290z" fill="#1a1d22"/><path d="M314 250 L318 296" stroke="' + BLUE + '" stroke-width="5"/>'
      + '<ellipse cx="250" cy="120" rx="80" ry="40" fill="#fff" opacity=".12" transform="rotate(-30 250 120)"/></g>'
      + '<g stroke="#fff" stroke-width="3" fill="none" opacity=".8"><path d="M24 54 V24 H54 M586 24 H616 V54 M616 346 V376 H586 M54 376 H24 V346"/></g>'
      + '<text x="34" y="368" fill="#fff" font-size="16" font-family="sans-serif" opacity=".85">무음 · 1.0x</text>'
      + '<rect id="c5fx" x="0" y="0" width="90" height="90" fill="none" stroke="#ffd34a" stroke-width="3" opacity="0"/>'
      + '<circle id="c5ring" cx="' + TX + '" cy="' + TY + '" r="62" fill="none" stroke="#d9c27a" stroke-width="3" opacity="0"/>'
      + '</svg><div id="c5wf" style="position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;transition:opacity .4s"></div></div>'
      + '<div style="display:flex;justify-content:center"><button type="button" id="c5sh" class="choice act" style="flex:0 0 auto" disabled>찰칵 (소리 없이 찍는다)</button></div>';
    const close = panel(box), vf = box.querySelector('#c5vf'), svg = vf.querySelector('svg'), fx = box.querySelector('#c5fx'), msg = box.querySelector('#c5cm'), sh = box.querySelector('#c5sh');
    let ok = false;
    vf.addEventListener('click', e => {
      const r = svg.getBoundingClientRect(), s = Math.min(r.width/640, r.height/400), ox = r.left + (r.width - 640*s)/2, oy = r.top + (r.height - 400*s)/2;
      const x = (e.clientX - ox)/s, y = (e.clientY - oy)/s;
      fx.setAttribute('x', x - 45); fx.setAttribute('y', y - 45); fx.setAttribute('opacity', '1'); if (A.ctx) SND.tick(A.ctx.currentTime, 2400, .08);
      if (Math.hypot(x - TX, y - TY) < 75){ ok = true; fx.setAttribute('x', TX - 45); fx.setAttribute('y', TY - 45); fx.setAttribute('stroke', '#6dff9a');
        msg.textContent = '초점이 맞았다. 검은 정장, 노란 우산. 얼굴은 그늘에 묻혔다.'; sh.disabled = false; sh.focus({preventScroll:true}); }
      else if (!ok) msg.textContent = '초점이 엉뚱한 데 잡혔다. 거울 오른쪽, 기둥 옆 그림자를 누르자.';
    });
    setTimeout(() => { if (!ok){ box.querySelector('#c5ring').setAttribute('opacity', '1'); msg.textContent = '도움말: 노란 동그라미 안의 그림자를 누르세요.'; } }, 30000);
    sh.onclick = async () => {
      sh.disabled = true; const w = box.querySelector('#c5wf'); w.style.transition = 'none'; w.style.opacity = '.85'; await wait(40); w.style.transition = 'opacity .5s'; w.style.opacity = '0';
      if (A.ctx) SND.vib();
      msg.textContent = '저장됨 — 사진첩 「17번」 폴더: 거울 사진 1장, 명세표 사진 1장.';
      sh.textContent = '휴대폰을 주머니에 넣는다'; sh.disabled = false; sh.onclick = () => { close(); res(); }; sh.focus({preventScroll:true});
    };
  });
}

/* ───────── 대본 ───────── */
const secs = {
  async intro(){
    stopAllLoops(.5); setScene(''); FX.rainRect = null; setClock(''); hud(false); showDlg(false);
    G.state.flags.c5log = []; G.state.flags.c5_clk = '21:15';
    await black(true, 10);
    await card('제 5 장', '17번 보관함 앞', '21:15 · 폭우');
    loopStart('rain', SND.rain, .35, 3); loopStart('tunnel', S5.tunnel, .5, 3);
    caption('[지하로 쏟아져 내려오는 빗소리]', 3200);
    await wait(1400);
    await notif('중고마켓', '[심부름] 의뢰인님이 메시지를 보냈어요', '중');
    await say('', '지하철 환승역. 4번 출구 계단으로 빗물이 줄줄 흘러내린다.');
    await say('', '정하늘, 스물셋. 취업 준비 2년째. 통장에는 이번 달 교통비가 남았다.');
    await say('하늘', '10만 원이면 학원 교재값은 된다.', 'inner');
    showDlg(false);
    const P = phone();
    await P.add('sys', '[심부름] 역 보관함 물건 처리 · 100,000원');
    await P.add('me', '안녕하세요. 글 보고 연락드려요. 지금 역 근처예요.');
    await P.add('them', '아 다행이다. 비가 너무 와서요.');
    await P.add('them', '17번 보관함에서 서류 꺼내서 바로 옆 ATM으로 50만 원만 입금해 주세요.');
    await P.add('them', '수고비 10만 원 바로 드립니다.');
    await P.ask(['서류랑 돈이 같이 들어 있는 거예요?']);
    await P.add('them', '네. 비밀번호는 2958. 계좌는 안에 메모 있어요.');
    await P.ask(['지금 4번 출구 보관함 앞이에요.']);
    await P.add('them', '네 ㅎㅎ 천천히 하세요.');
    await P.btn('휴대폰을 든 채 보관함 쪽으로 간다');
    P.close();
    return 'arrive';
  },
  async arrive(){
    clk('21:16'); await enterStation(false);
    await black(false, 1400);
    caption('[에스컬레이터 도는 소리, 계단 위 빗소리]', 3200);
    await say('', '4번 출구 앞 무인 물품보관함. 그 옆에 ATM 한 대.');
    await say('', '이 시간엔 사람이 없다. 에스컬레이터만 혼자 올라간다.');
    await explore({
      prompt: '살펴볼 곳을 누르세요. (빛나는 동그라미)',
      need: ['l17', 'atm'],
      action: '17번 보관함 비밀번호를 누른다',
      spots: [
        { id:'l17', label:'17번 보관함', x:152, y:530, w:92, h:106, look: async () => {
          await say('', '17번. 맨 아랫줄 두 번째 칸. 주황 불이 깜빡인다. 사용 중이라는 뜻이다.');
          await say('하늘', '서류 꺼내서 입금만 하면 끝. 쉬운 일이야.', 'inner');
        }},
        { id:'atm', label:'ATM', x:620, y:290, w:210, h:300, look: async () => {
          await say('', 'ATM 화면이 파랗게 켜져 있다. 위에 둥근 볼록거울이 달려 있다.');
          await say('', '거울 속 역 안이 둥글게 휘어 보인다. 보관함도, 기둥도.');
        }},
        { id:'umb0', label:'내 파란 우산', x:10, y:470, w:80, h:220, look: async () => {
          await say('', '접은 파란 우산에서 물이 뚝뚝 떨어진다. 운동화 속까지 다 젖었다.');
          await say('하늘', '면접 구두 안 신고 온 게 다행이다.', 'inner');
        }},
        { id:'esc0', label:'에스컬레이터', x:1230, y:330, w:220, h:200, look: async () => {
          await say('', '에스컬레이터 끝으로 4번 출구가 보인다. 바깥은 하얗게 퍼붓는다.');
          await say('', '내려오는 사람은 없다.');
        }},
      ],
    });
    return 'keypad';
  },
  async keypad(){
    await ensure(false);
    await say('하늘', '비밀번호 2958.', 'inner');
    showDlg(false);
    await lockerPanel();
    await say('', '…불이 다시 들어왔다. 멈췄던 에스컬레이터가 덜컹하고 다시 돈다.');
    await say('하늘', '방금 뭐였지. 3초쯤?', 'inner');
    await say('', '어둠 속에서 휴대폰 화면만 하얗게 떠 있었다. 맨 위 시계는 21:17.');
    clue('c5_dark');
    return 'locker';
  },
  async locker(){
    clk('21:19');
    if (!document.getElementById('st5')){ await enterStation(true); await black(false, 800); }
    else setScene(station(true));
    await say('', '17번 문이 열렸다. 안에 든 것은 서류가 아니었다.');
    showDlg(false);
    await itemsPanel();
    await say('하늘', '서류라며. 이건… 남의 신분증이잖아.', 'inner');
    await say('하늘', '남의 이름으로 돈을 보내라고? 이거 범죄 아니야?', 'inner');
    await say('', '하늘은 물건을 도로 넣고 문을 닫는다. 그대로 돌아서면 된다.');
    SND.vib(); caption('[휴대폰 진동]', 2200);
    await wait(700);
    showDlg(false);
    clk('21:20');
    const P = phone();
    await P.add('them', '파란 우산 접으셨네요.');
    S5.heart();
    await P.add('them', '17번 칸 앞에서 30초 넘게 멈춰 계신데, 그냥 넣으시죠.');
    await P.add('them', '경찰 부르면 보관함엔 본인 지문만 남습니다.');
    await P.btn('…');
    P.close();
    clue('c5_chat');
    await say('', '등 뒤가 서늘해진다.');
    await say('하늘', '보고 있다. 지금, 여기서.', 'inner');
    return 'watch';
  },
  async watch(){
    clk('21:22');
    await ensure(true);
    showDlg(false);
    const F = G.state.flags;
    let P = phone();
    const r = await P.ask(['누구세요? 지금 어디서 보고 있어요?', '이거 서류 아니잖아요. 저 안 할래요.', '경찰 부를게요.']);
    F.c5_reply = r;
    if (r === 0){ await P.add('them', '누군지는 중요하지 않고요.'); await P.add('them', 'ATM은 바로 옆입니다.'); }
    else if (r === 1){ await P.add('them', '서류 맞습니다. 읽을 필요가 없는 서류죠.'); await P.add('them', '그냥 넣고 가시면 하늘 님은 아무 일 없습니다.'); }
    else { await P.add('them', '부르세요. 사본에도, 돈에도, 보관함 문에도 하늘 님 지문뿐입니다.'); await P.add('them', '저는 이 앱에서 없던 사람이 될 거고요.'); }
    await P.btn('휴대폰을 내리고 주위를 둘러본다');
    P.close();
    await say('하늘', '침착하자. 나를 보고 있다면, 나도 볼 수 있어.', 'inner');
    await explore({
      prompt: '감시자가 숨은 곳을 찾으세요. (빛나는 동그라미)',
      need: ['shadow', 'umb'],
      action: 'ATM 앞으로 간다',
      spots: [
        { id:'shadow', label:'기둥 뒤 어둠', x:950, y:290, w:120, h:230, look: async () => {
          await say('', '에스컬레이터 옆 큰 기둥. 그 뒤로 불빛이 닿지 않는 틈이 있다.');
          await say('', '하늘은 지나가는 척, 기둥 쪽으로 천천히 몇 걸음 걷는다.');
          SND.clack(); caption('[딸깍 — 어둠 속, 작은 금속 뚜껑을 여닫는 소리]', 3600);
          await say('', '딸깍.');
          await say('', '기둥 뒤 어둠에서. 아주 작게, 무언가를 여닫는 소리.');
          await say('하늘', '사람이 있어. 숨소리도 안 내고.', 'inner');
          clue('c5_clack');
        }},
        { id:'umb', label:'기둥 아래 노란 것', x:1080, y:560, w:110, h:120, look: async () => {
          await say('', '기둥 아래로 노란 우산 끝자락이 삐죽 나와 있다. 끝에서 물이 고인다.');
          await say('하늘', '방금까지 밖에 있던 사람이다.', 'inner');
          await say('', '몸을 살짝 기울이자 우산 손잡이가 보인다. 글자가 반쯤 지워져 있다.');
          await say('', '「세…현」. 회사 이름 같은 두 글자.');
          clue('c5_umbrella');
        }},
        { id:'esc', label:'에스컬레이터', x:1230, y:330, w:220, h:200, look: async () => {
          await say('', '에스컬레이터엔 아무도 없다. 올라가면 바로 4번 출구.');
          await say('하늘', '뛰면 10초. 근데 그다음엔?', 'inner');
        }},
        { id:'cam', label:'천장 CCTV', x:840, y:120, w:90, h:70, look: async () => {
          await say('', '역 CCTV. 렌즈는 보관함이 아니라 개찰구 쪽을 향해 있다.');
          await say('하늘', '보관함 앞은 사각지대야. 일부러 고른 자리구나.', 'inner');
        }},
        { id:'mirror', label:'ATM 위 볼록거울', x:670, y:140, w:110, h:100, look: async () => {
          await say('', '볼록거울 속에 역 안이 둥글게 다 담겨 있다.');
          await say('', '기둥 옆에 검은 얼룩 같은 것이 서 있다. 사람의 어깨 같다.');
          await say('하늘', '얼굴은… 안 보여.', 'inner');
          F.c5_mirror = true;
        }},
      ],
    });
    showDlg(false);
    P = phone();
    await P.add('them', '기둥 쪽은 그만 보시고요.');
    await P.add('them', '3분 드립니다. 끝나면 수고비 바로 보내 드려요.');
    const r2 = await P.ask(['…알겠어요. 넣을게요.', '(답하지 않고 ATM 앞에 선다)']);
    if (r2 === 0) await P.add('them', '좋습니다.');
    P.close();
    return 'atm';
  },
  async atm(){
    clk('21:24');
    await ensure(true);
    await say('', 'ATM 화면에 손가락을 댄다. 손이 떨려서 같은 곳을 두 번 누른다.');
    await say('하늘', '시키는 대로만 하고 나가자.', 'inner');
    showDlg(false);
    await atmPanel();
    await say('', '명세표를 손에 쥔다. 입금자 서*재, 연락처 010-****-7402.');
    clue('c5_7402');
    await say('하늘', '모르는 사람 이름으로, 모르는 회사 계좌에. 내 손으로.', 'inner');
    return 'evidence';
  },
  async evidence(){
    await ensure(true);
    await say('', '고개를 들자 ATM 위 볼록거울이 눈에 들어온다.');
    await say('', '거울 속, 기둥 옆에 검은 그림자가 비친다. 그 아래 노란 점 하나.');
    await say('하늘', '지금이라면 찍을 수 있어. 휴대폰은 손에 있으니까.', 'inner');
    const c = await choose(['휴대폰 카메라로 거울을 몰래 찍는다', '무섭다. 그냥 계단으로 뛰어나간다'], '', '어떻게 할까.');
    G.state.flags.ev5 = c === 0;
    if (c === 0){
      await say('', '화면 밝기를 가장 어둡게 내린다. 소리 없는 카메라를 켠다.');
      showDlg(false);
      await mirrorCam();
      await say('', '찰칵 소리는 나지 않았다. 사진첩에 「17번」 폴더를 만들어 거울 사진과 명세표 사진을 같이 넣는다.');
      await say('하늘', '괜히 찍었나. …아니, 잘했어.', 'inner');
      await say('', '하늘은 고개를 숙인 채 에스컬레이터로 걷는다. 뛰지 않으려고 이를 악문다.');
    } else {
      await say('', '하늘은 명세표를 주머니에 구겨 넣고 돌아선다.');
      await say('', '에스컬레이터를 두 칸씩 뛰어오른다. 뒤를 돌아보지 않는다.');
    }
    return 'ending';
  },
  async ending(){
    await black(true, 1200);
    stopAllLoops(1.5); bgm(null);
    clk('21:31');
    setScene(street()); FX.rainRect = [0, 150, 1600, 750]; hud(true);
    loopStart('rain', SND.rain, .85, 1.5); SND.rainOpen(true);
    await black(false, 1600);
    caption('[우산을 두드리는 빗소리]', 3000);
    await say('', '지상. 빗줄기가 우산을 두드린다. 숨이 차다.');
    await say('하늘', '…끝났어. 이제 수고비만 받으면 끝이야.', 'inner');
    showDlg(false);
    const P = phone(true);
    await P.add('sys', '탈퇴한 회원입니다. 메시지를 보낼 수 없어요.');
    await P.btn('…');
    P.close();
    await say('하늘', '사라졌어. 처음부터 없던 사람처럼.', 'inner');
    await notif('모바일 뱅킹', '입금 100,000원 · 보낸 분 「수고비」', '은');
    await say('', '휴대폰 화면 위로 빗방울이 번진다.');
    await say('하늘', '받으면 안 되는 돈 같아.', 'inner');
    await say('', '정하늘은 화면을 끄지 못한 채, 한참 동안 출구 앞에 서 있었다.');
    showDlg(false);
    await black(true, 2200);
    stopAllLoops(2.5); SND.rainOpen(false); FX.rainRect = null; setClock('');
    await motif(5);
    await card('제 5 장 끝', '정하늘의 밤', '지하철 환승역 4번 출구');
    return 'end';
  },
  async end(){
    showDlg(false); setScene(''); await black(true, 10);
    await chapterEnd(5, G.state.flags.ev5 ? '볼록거울에 비친 감시자를 찍어 명세표와 함께 저장했다' : '남기지 않았다');
    return null;
  },
};

window.CH5 = { no:5, title:'17번 보관함 앞', first:'intro', secs, CLUES };
})();
