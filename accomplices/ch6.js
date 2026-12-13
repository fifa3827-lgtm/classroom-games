'use strict';
/* 6장 「백미러 너머의 손님」 — 강태수(38, 대리운전 기사), 검정 세단 47무 2058 운전석, 22:30 비 가늘어짐 → 23:20 공항철도역 */
(function(){
const NAVY = '#22397e', BLACK = '#121214';

const CLUES = {
  c6_route:  { t:'미리 찍힌 경유지', d:'손님이 타기 전부터 내비에 찍혀 있던 길. 세현캐피탈 본사 후문을 거쳐 공항철도역으로.' },
  c6_face:   { t:'닮았지만 다른 얼굴', d:'블랙박스에 등록된 차주 사진은 안경을 썼고 턱 밑에 작은 점이 있다. 뒷좌석 남자는 안경도, 점도 없다.' },
  c6_hand:   { t:'왼손잡이 차, 오른손잡이 손님', d:'차 안은 왼손잡이 주인의 흔적투성이(왼쪽 컵홀더 손때, 왼손용 가위). 그런데 뒷좌석 남자는 오른손으로만 휴대폰을 쓴다.' },
  c6_watch:  { t:'왼손목의 깨끗한 시계', d:'뒷좌석 남자의 은색 시계는 왼손목에 있다. 유리가 매끈하다. 금 간 곳이 없다.' },
  c6_thread: { t:'두 번째 단추의 남색 실', d:'남자가 입은 회색 코트. 두 번째 단추만 남색 실로 꿰매져 있다. 나머지는 검은 실.' },
  c6_pouch:  { t:'「내부감사 원본」 파우치', d:'본사 후문에 들어갔다 10분 만에 돌아온 남자. 무릎 위 파우치의 흰 스티커에 「내부감사 원본」.' },
  c6_news:   { t:'23시 라디오 뉴스', d:'「조금 전 밤 9시 17분경, 서울 남부 변전소 순간 전압 강하로 일대 건물과 지하철역에 약 3초간 정전.」' },
  c6_memo:   { t:'조수석 바닥의 쪽지', d:'남자가 내리며 떨어뜨린 종이 조각. 「7402 — 마지막 단계: 24시 스터디카페」.' },
};

/* ───────── 작은 도구 ───────── */
const $id = id => document.getElementById(id);
const hide = id => { const e = $id(id); if (e) e.style.display = 'none'; };
const show = id => { const e = $id(id); if (e) e.style.display = ''; };
function rng(seed){ let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const f1 = n => n.toFixed(1);

/* ───────── 소리 (이 장에서만 쓰는 것) ───────── */
const E = {};
function engine(out){
  const o = A.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 36;
  const lp = filt('lowpass', 110); o.connect(lp).connect(g(.09)).connect(out);
  const s = src(), lp2 = filt('lowpass', 220); s.connect(lp2).connect(g(.22)).connect(out);
  o.start(); s.start(0, Math.random()*2); E.o = o; E.lp = lp; return [o, s];
}
// 와이퍼: 2.6초에 한 번 왕복 — 사인파의 위·아래 반쪽이 각각 한 번씩 「쓱」
function wiper(out){
  const s = src(), bp = filt('bandpass', 1500, 1.1), e = g(0), lfo = A.ctx.createOscillator(), lg = g(.16);
  lfo.frequency.value = 1/2.6; lfo.connect(lg).connect(e.gain); s.connect(bp).connect(e).connect(out);
  s.start(0, Math.random()*2); lfo.start(); return [s, lfo];
}
function beep(f, d, v=.14){
  if (!A.ctx) return; const t = A.ctx.currentTime, o = A.ctx.createOscillator(), e = g(0);
  o.frequency.value = f; o.connect(e).connect(A.master);
  e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + .01); e.gain.setValueAtTime(v, t + d - .02); e.gain.linearRampToValueAtTime(0, t + d);
  o.start(t); o.stop(t + d + .05);
}
async function pips(){ for (let i = 0; i < 3; i++){ beep(440, .12); await wait(900); } beep(880, .7); await wait(900); }

/* ───────── 바깥 풍경 (앞유리 안, 1600×540) ───────── */
function bldg(r, x0, x1, base, hmin, hmax, tone){
  let s = '', x = x0;
  while (x < x1){
    const w = 50 + r()*90, h = hmin + r()*(hmax - hmin), y = base - h;
    s += '<rect x="'+f1(x)+'" y="'+f1(y)+'" width="'+f1(w)+'" height="'+f1(h)+'" fill="'+tone+'"/>';
    for (let wy = y + 12; wy < base - 12; wy += 16) for (let wx = x + 8; wx < x + w - 10; wx += 14)
      if (r() < .16) s += '<rect x="'+f1(wx)+'" y="'+f1(wy)+'" width="7" height="9" fill="'+(r() < .6 ? '#ffcf8a' : '#a9d3ff')+'" opacity="'+(.3 + r()*.5).toFixed(2)+'"/>';
    x += w + 4;
  }
  return s;
}
function figure(id, bag){
  // 뒷모습: 회색 코트, 검은 모자. 발이 원점. 캐리어는 오른손(화면 오른쪽)
  return '<g id="'+id+'" style="display:none">'
    + '<ellipse cx="0" cy="0" rx="40" ry="8" fill="#000" opacity=".5"/>'
    + '<path d="M-20 0 L-17 -80 L17 -80 L20 0 L8 0 L3 -60 L-3 -60 L-8 0z" fill="#121519"/>'
    + '<path d="M-40 -55 Q-44 -150 -32 -180 Q0 -196 32 -180 Q44 -150 40 -55 L26 -48 L-26 -48z" fill="#5d646b" stroke="#2c3036" stroke-width="2"/>'
    + '<path d="M-36 -112 L36 -112" stroke="#454b51" stroke-width="6"/>'
    + '<path d="M-34 -172 Q-46 -128 -40 -96" stroke="#5d646b" stroke-width="14" fill="none" stroke-linecap="round"/>'
    + '<path d="M34 -172 Q46 -128 40 -96" stroke="#5d646b" stroke-width="14" fill="none" stroke-linecap="round"/>'
    + '<circle cx="0" cy="-200" r="21" fill="#0f1215"/><path d="M-23 -203 Q-22 -228 0 -230 Q22 -228 23 -203z" fill="#050607"/>'
    + (bag ? '<g><path d="M40 -96 L52 -96 L52 -66" stroke="#8a9096" stroke-width="3" fill="none"/><rect x="34" y="-66" width="40" height="62" rx="7" fill="#2b3036" stroke="#151719" stroke-width="2"/>'
      + '<path d="M44 -58 L44 -10 M64 -58 L64 -10" stroke="#1d2125" stroke-width="3"/><circle cx="40" cy="-2" r="4" fill="#111"/><circle cx="68" cy="-2" r="4" fill="#111"/></g>' : '')
    + '</g>';
}
function lamp(x, y, c){ return '<circle cx="'+x+'" cy="'+y+'" r="5" fill="#fff6dd"/><circle cx="'+x+'" cy="'+y+'" r="26" fill="'+c+'" opacity=".45" filter="url(#bl6)"/>'; }
function viewCity(o){
  const r = rng(7), sig = o.sig || 'none', stop = !o.moving;
  const neon = [[170,282,120,'#ff5a7a'],[330,292,70,'#7affd8'],[1120,288,110,'#ffd25a'],[1300,280,90,'#7ab8ff']]
    .map(([x,y,w,c]) => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="20" rx="3" fill="'+c+'" opacity=".55" filter="url(#bl3)"/>'
      + '<rect x="'+(x+10)+'" y="'+470+'" width="'+(w-20)+'" height="60" fill="'+c+'" opacity=".12" filter="url(#bl6)"/>').join('');
  const mlamps = [[560,246,0],[1040,246,-.9],[560,246,-.45],[1040,246,-1.35]]
    .map(([x,y,d]) => '<g class="ml" style="transform-origin:800px 300px;animation-delay:'+d+'s">'+lamp(x, y, '#ffcf7a')+'</g>').join('');
  return '<rect width="1600" height="540" fill="url(#sky6)"/><rect y="180" width="1600" height="140" fill="url(#haze6)"/>'
    + bldg(r, 640, 960, 302, 40, 110, '#0e121a') + bldg(r, 40, 640, 312, 120, 260, '#0a0d13') + bldg(r, 960, 1520, 312, 120, 280, '#0a0d13')
    + neon
    // 길
    + '<polygon points="20,540 1580,540 870,300 730,300" fill="url(#road6)"/>'
    + '<path d="M730 300 L60 540 M870 300 L1540 540" stroke="#3a3f45" stroke-width="4"/>'
    + '<line class="lane" x1="776" y1="300" x2="520" y2="540" stroke="#8d8c7c" stroke-width="5"/>'
    + '<line class="lane" x1="824" y1="300" x2="1080" y2="540" stroke="#8d8c7c" stroke-width="5"/>'
    + '<path d="M150 300 L150 360 M1450 300 L1450 360" stroke="#1c2026" stroke-width="6"/>' + lamp(150, 296, '#ffbf6a') + lamp(1450, 296, '#ffbf6a')
    + '<ellipse cx="150" cy="470" rx="14" ry="70" fill="#ffbf6a" opacity=".2" filter="url(#bl6)"/><ellipse cx="1450" cy="470" rx="14" ry="70" fill="#ffbf6a" opacity=".2" filter="url(#bl6)"/>'
    + mlamps
    // 앞차
    + '<g><ellipse cx="800" cy="458" rx="140" ry="10" fill="#000" opacity=".6"/>'
    + '<path d="M680 455 L684 400 Q690 380 712 376 L740 345 Q800 335 860 345 L888 376 Q910 380 916 400 L920 455 Z" fill="#1b1f25"/>'
    + '<path d="M745 350 Q800 342 855 350 L878 374 L722 374 Z" fill="#0a0d11"/>'
    + '<rect x="690" y="392" width="50" height="14" rx="4" fill="#ff2a2a"/><rect x="860" y="392" width="50" height="14" rx="4" fill="#ff2a2a"/>'
    + '<rect x="776" y="418" width="48" height="15" rx="2" fill="#c9cbbd"/>'
    + '<g id="brk6" style="transition:opacity .5s;opacity:'+(stop ? 1 : .35)+'"><ellipse cx="715" cy="399" rx="60" ry="22" fill="#ff2020" opacity=".45" filter="url(#bl6)"/><ellipse cx="885" cy="399" rx="60" ry="22" fill="#ff2020" opacity=".45" filter="url(#bl6)"/>'
    + '<rect x="700" y="462" width="30" height="70" fill="#ff3030" opacity=".22" filter="url(#bl6)"/><rect x="870" y="462" width="30" height="70" fill="#ff3030" opacity=".22" filter="url(#bl6)"/></g></g>'
    // 신호등 (가로형: 빨강·노랑·화살표·초록)
    + (sig === 'none' ? '' : '<path d="M1476 190 L1350 190" stroke="#16191d" stroke-width="10"/>'
      + '<rect x="1168" y="164" width="186" height="52" rx="8" fill="#0d0f12" stroke="#262a2f" stroke-width="2"/>'
      + '<circle id="tl6r" cx="1196" cy="190" r="16" fill="'+(sig === 'red' ? '#ff3a2a' : '#3a1210')+'"/>'
      + '<circle cx="1241" cy="190" r="16" fill="#3a2c0c"/><circle cx="1286" cy="190" r="16" fill="#0c2a16"/>'
      + '<circle id="tl6g" cx="1331" cy="190" r="16" fill="'+(sig === 'green' ? '#33ff8a' : '#0c2a16')+'"/>'
      + '<circle id="tl6rg" cx="1196" cy="190" r="40" fill="#ff3a2a" opacity="'+(sig === 'red' ? .45 : 0)+'" filter="url(#bl6)"/>'
      + '<circle id="tl6gg" cx="1331" cy="190" r="40" fill="#33ff8a" opacity="'+(sig === 'green' ? .45 : 0)+'" filter="url(#bl6)"/>');
}
function viewGate(){
  const r = rng(11);
  let win = '';
  for (let y = 24; y < 320; y += 22) for (let x = 576; x < 1030; x += 30) if (r() < .07) win += '<rect x="'+x+'" y="'+y+'" width="20" height="12" fill="#9fd0ff" opacity="'+(.25 + r()*.4).toFixed(2)+'"/>';
  return '<rect width="1600" height="540" fill="url(#sky6)"/>'
    + '<rect x="560" y="0" width="480" height="330" fill="#0a0d13"/>' + win
    + '<path d="M560 0 L560 330 M1040 0 L1040 330" stroke="#1a2029" stroke-width="3"/>'
    + bldg(r, 60, 540, 320, 100, 200, '#080a0f') + bldg(r, 1060, 1520, 320, 100, 220, '#080a0f')
    // 담장과 문
    + '<rect x="0" y="300" width="700" height="180" fill="#15181d"/><rect x="900" y="300" width="700" height="180" fill="#15181d"/>'
    + '<path d="M0 330 H700 M900 330 H1600" stroke="#1d2127" stroke-width="3"/>'
    + '<rect x="700" y="300" width="200" height="180" fill="#05070a"/>'
    + '<rect x="832" y="360" width="40" height="96" fill="#2a2116"/><rect id="sd6" x="836" y="364" width="32" height="88" fill="#ffd9a0" opacity=".0" style="transition:opacity .4s"/>'
    + '<rect x="694" y="380" width="12" height="96" fill="#d8d8d8"/>'
    + '<g><rect x="700" y="398" width="200" height="10" fill="#e6e6e6"/>' + [0,1,2,3,4].map(i => '<rect x="'+(712 + i*40)+'" y="398" width="18" height="10" fill="#c0302a"/>').join('') + '</g>'
    // 경비실
    + '<rect x="930" y="330" width="130" height="140" fill="#1d2128"/><rect x="944" y="350" width="102" height="50" fill="#ffd27a" opacity=".85"/>'
    + '<rect x="944" y="350" width="102" height="50" fill="#ffd27a" opacity=".5" filter="url(#bl6)"/>'
    + '<ellipse cx="995" cy="500" rx="120" ry="24" fill="#ffd27a" opacity=".14" filter="url(#bl6)"/>'
    // 표지판
    + '<rect x="468" y="326" width="214" height="70" rx="4" fill="#c9ccd0" stroke="#7d8389" stroke-width="2"/>'
    + '<text x="575" y="356" font-size="22" font-weight="700" fill="#16284a" text-anchor="middle" font-family="sans-serif">세현캐피탈 본사</text>'
    + '<text x="575" y="383" font-size="14" fill="#333" text-anchor="middle" font-family="sans-serif">후문 · 관계자 외 출입 금지</text>'
    // 출입 단말기
    + '<rect x="902" y="384" width="10" height="90" fill="#22262b"/><rect x="893" y="370" width="28" height="34" rx="4" fill="#0e1013" stroke="#2c3036"/>'
    + '<circle id="rdr6" cx="907" cy="380" r="4" fill="#ff3030"/>'
    // 문 위 등
    + '<circle cx="800" cy="292" r="6" fill="#fff4d6"/><polygon points="790,296 810,296 880,480 720,480" fill="#fff4d6" opacity=".07"/>'
    // 젖은 바닥
    + '<rect y="470" width="1600" height="70" fill="#0c0f13"/><polygon points="40,540 1560,540 900,470 700,470" fill="url(#road6)"/>'
    + '<ellipse cx="800" cy="505" rx="60" ry="30" fill="#fff4d6" opacity=".08" filter="url(#bl6)"/>'
    + figure('gm6', false);
}
function viewStation(o){
  const r = rng(23);
  let ppl = '';
  for (let i = 0; i < 6; i++){ const x = 420 + r()*740, s = .35 + r()*.15; ppl += '<g transform="translate('+f1(x)+' 470) scale('+s.toFixed(2)+')"><rect x="-14" y="-150" width="28" height="110" rx="12" fill="#2a3a4a" opacity=".55"/><circle cy="-166" r="14" fill="#2a3a4a" opacity=".55"/></g>'; }
  return '<rect width="1600" height="540" fill="url(#sky6)"/>' + bldg(r, 40, 300, 300, 80, 160, '#080a0f') + bldg(r, 1320, 1520, 300, 80, 180, '#080a0f')
    + '<rect x="280" y="170" width="1040" height="310" fill="#0e1620"/>'
    + '<rect x="290" y="260" width="1020" height="210" fill="#bfe0ff" opacity=".2"/>'
    + [0,1,2,3,4,5,6,7,8,9,10,11,12].map(i => '<path d="M'+(290 + i*85)+' 260 V470" stroke="#0e1620" stroke-width="4"/>').join('')
    + '<path d="M290 330 H1310" stroke="#0e1620" stroke-width="3"/>' + ppl
    + '<rect x="560" y="186" width="480" height="58" rx="6" fill="#0a2a4a"/>'
    + '<text x="830" y="228" font-size="34" font-weight="700" fill="#eaf6ff" text-anchor="middle" font-family="sans-serif" filter="url(#gl6)">공항철도</text>'
    + '<path d="M620 216 L676 208 L688 196 L694 198 L690 210 L708 214 L708 220 L690 222 L694 234 L688 236 L676 224 L620 222 Z" fill="#eaf6ff"/>'
    + '<rect x="700" y="330" width="200" height="150" fill="#e9f4ff" opacity=".75"/><path d="M800 330 V480" stroke="#9fb4c8" stroke-width="4"/>'
    + '<rect x="700" y="330" width="200" height="150" fill="#e9f4ff" opacity=".4" filter="url(#bl6)"/>'
    // 오른쪽: 밝은 CCTV 기둥
    + '<rect x="1196" y="200" width="10" height="290" fill="#2a2f36"/><rect x="1172" y="192" width="64" height="14" rx="5" fill="#f2f6ff"/>'
    + '<polygon points="1180,206 1228,206 1340,500 1070,500" fill="url(#cone6)"/>'
    + '<rect x="1210" y="226" width="36" height="18" rx="3" fill="#cfd5db"/><circle class="rec6" cx="1240" cy="235" r="3.5" fill="#ff2a2a"/>'
    + '<rect x="1212" y="262" width="62" height="28" rx="3" fill="#ffd200"/><text x="1243" y="282" font-size="15" font-weight="700" fill="#111" text-anchor="middle" font-family="sans-serif">CCTV</text>'
    // 왼쪽: 어두운 택시 대기줄 끝
    + '<rect x="330" y="300" width="84" height="34" rx="4" fill="#2a2a20"/><text x="372" y="323" font-size="16" fill="#8a8a60" text-anchor="middle" font-family="sans-serif">택시</text>'
    + '<rect x="160" y="160" width="380" height="380" fill="url(#dk6g)"/>'
    // 젖은 광장
    + '<rect y="478" width="1600" height="62" fill="#0b0f14"/><rect x="700" y="482" width="200" height="56" fill="#e9f4ff" opacity=".18" filter="url(#bl6)"/>'
    + '<ellipse cx="1205" cy="510" rx="130" ry="26" fill="#f2f6ff" opacity=".18" filter="url(#bl6)"/>'
    + figure('sm6', true)
    + '<rect id="pk6l" width="1600" height="540" fill="url(#hood6)" opacity="'+(o.park === 'lit' ? 1 : 0)+'" style="transition:opacity 1.2s"/>'
    + '<rect id="pk6d" width="1600" height="540" fill="#000" opacity="'+(o.park === 'dark' ? .38 : 0)+'" style="transition:opacity 1.2s"/>';
}

/* ───────── 룸미러 속 뒷좌석 (800×400, 거울이라 남자의 오른쪽이 화면 오른쪽) ───────── */
function rearInner(p, o={}){
  const L = !!o.light;
  const coat = L ? '#7a8189' : '#596067', coatD = L ? '#5d636a' : '#3e444a', skin = L ? '#9b7a63' : '#5e4a3d';
  const btn = (cx, cy, c) => '<circle cx="'+cx+'" cy="'+cy+'" r="10" fill="#2a2d31" stroke="#15171a" stroke-width="2"/><circle cx="'+cx+'" cy="'+cy+'" r="7" fill="#3a3e43"/>'
    + '<path d="M'+(cx-4)+' '+(cy-4)+' L'+(cx+4)+' '+(cy+4)+' M'+(cx+4)+' '+(cy-4)+' L'+(cx-4)+' '+(cy+4)+'" stroke="'+c+'" stroke-width="2.6" stroke-linecap="round"/>';
  const bokeh = [[160,66,16,'#ffcf8a'],[236,92,10,'#ff8a6a'],[600,58,20,'#ffd9a0'],[660,96,12,'#9ad0ff'],[520,100,8,'#ffb46a'],[300,50,9,'#cfe9ff']]
    .map(([x,y,r,c]) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" opacity=".5" filter="url(#'+p+'b8)"/>').join('');
  return '<defs>'
    + '<linearGradient id="'+p+'bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0d10"/><stop offset="1" stop-color="#17191d"/></linearGradient>'
    + '<radialGradient id="'+p+'ph" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#bfe2ff" stop-opacity=".5"/><stop offset="1" stop-color="#bfe2ff" stop-opacity="0"/></radialGradient>'
    + '<radialGradient id="'+p+'dm" cx=".5" cy="0" r=".9"><stop offset="0" stop-color="#ffe2a8" stop-opacity=".3"/><stop offset="1" stop-color="#ffe2a8" stop-opacity="0"/></radialGradient>'
    + '<linearGradient id="'+p+'gl" x1="0" y1="0" x2="1" y2="1"><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".07"/><stop offset=".58" stop-color="#fff" stop-opacity="0"/></linearGradient>'
    + '<filter id="'+p+'b8" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>'
    + '</defs>'
    + '<rect width="800" height="400" fill="url(#'+p+'bg)"/>'
    // 뒷유리와 바깥 불빛
    + '<path d="M100 22 Q400 0 700 22 L670 130 Q400 118 130 130 Z" fill="#070a0f"/>' + bokeh
    + '<path d="M100 22 Q400 0 700 22 L670 130 Q400 118 130 130 Z" fill="none" stroke="#1d2126" stroke-width="6"/>'
    // 뒷좌석
    + '<path d="M60 400 L80 170 Q90 140 130 136 L670 136 Q710 140 720 170 L740 400 Z" fill="#1c1f23"/>'
    + '<path d="M250 140 L246 400 M560 140 L564 400" stroke="#121417" stroke-width="4"/>'
    + '<rect x="110" y="112" width="110" height="68" rx="22" fill="#202328"/><rect x="590" y="112" width="110" height="68" rx="22" fill="#202328"/>'
    // 코트
    + '<path d="M238 400 L258 262 Q290 214 410 206 Q530 214 562 262 L582 400 Z" fill="'+coat+'"/>'
    + '<path d="M372 210 L410 300 L448 210" fill="'+coatD+'"/>'
    + '<path d="M352 214 L410 318 L388 232 Z M468 214 L410 318 L432 232 Z" fill="'+coat+'" stroke="'+coatD+'" stroke-width="2"/>'
    + '<path d="M246 352 L574 352" stroke="'+coatD+'" stroke-width="12"/>'
    + btn(380, 268, BLACK) + btn(440, 268, BLACK) + btn(380, 318, BLACK) + btn(440, 318, NAVY) + btn(380, 386, BLACK) + btn(440, 386, BLACK)
    // 목·턱·모자
    + '<path d="M388 176 L432 176 L436 212 L384 212 Z" fill="'+skin+'"/>'
    + '<path d="M370 150 Q372 196 410 204 Q448 196 450 150 Z" fill="'+skin+'"/>'
    + '<path d="M410 204 Q448 196 450 150 L440 150 Q436 188 410 198 Z" fill="#9fc6e6" opacity="'+(L ? '.08' : '.22')+'"/>'
    + '<path d="M364 150 Q362 92 410 88 Q458 92 456 150 Z" fill="#0a0b0d"/>'
    + '<path d="M352 150 Q410 134 470 152 L464 166 Q410 152 358 164 Z" fill="#060708"/>'
    + '<rect x="368" y="160" width="84" height="14" fill="#000" opacity=".5"/>'
    // 오른팔(화면 오른쪽): 휴대폰
    + '<path d="M550 254 Q592 300 580 346 L536 292" stroke="'+coat+'" stroke-width="38" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    + '<ellipse cx="530" cy="286" rx="17" ry="13" fill="'+skin+'"/>'
    + '<g transform="rotate(-12 528 262)"><rect x="512" y="234" width="34" height="58" rx="6" fill="#0c0f12"/><rect x="515" y="238" width="28" height="50" rx="3" fill="#cfe8ff" opacity=".9"/></g>'
    + '<path d="M520 284 Q524 268 536 262" stroke="'+skin+'" stroke-width="8" stroke-linecap="round" fill="none"/>'
    + '<ellipse cx="528" cy="262" rx="70" ry="60" fill="url(#'+p+'ph)"/>'
    // 왼팔(화면 왼쪽): 허벅지 위, 손목에 시계 — 실금 없음
    + '<path d="M270 254 Q236 300 250 336 L276 350" stroke="'+coat+'" stroke-width="38" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    + '<ellipse cx="314" cy="366" rx="20" ry="12" fill="'+skin+'"/>'
    + '<g transform="translate(294 357) rotate(28)"><rect x="-6" y="-17" width="12" height="34" rx="3" fill="#2a2c30"/><circle r="11" fill="#c9cfd4" stroke="#8a9096" stroke-width="2.5"/><circle r="8" fill="#eef0f0"/>'
    + '<path d="M0 0 L0 -6 M0 0 L4 2" stroke="#333" stroke-width="1.4"/><path d="M-5 -4 L-1 -7" stroke="#fff" stroke-width="2" opacity=".9"/></g>'
    + (o.pouch ? '<g><rect x="338" y="328" width="154" height="64" rx="12" fill="#14192a" stroke="#0a0d16" stroke-width="2"/><path d="M346 338 L484 338" stroke="#8a8f99" stroke-width="2" stroke-dasharray="3 3"/>'
      + '<rect x="356" y="350" width="116" height="30" rx="3" fill="#eeeae0"/>'
      + '<text x="414" y="371" font-size="16" font-weight="700" fill="#b0281e" text-anchor="middle" font-family="sans-serif" transform="translate(828 0) scale(-1 1)">내부감사 원본</text>'
      + '<ellipse cx="330" cy="362" rx="20" ry="12" fill="'+skin+'"/></g>' : '')
    + (L ? '<rect width="800" height="400" fill="url(#'+p+'dm)"/>' : '')
    + '<rect width="800" height="400" fill="url(#'+p+'gl)"/>';
}

/* ───────── 운전석 (1600×900) ───────── */
function interior(o){
  const r = rng(3);
  let vent = ''; for (let i = 0; i < 5; i++) vent += '<path d="M832 '+(550 + i*8)+' H884 M1156 '+(550 + i*8)+' H1208" stroke="#1d2126" stroke-width="3"/>';
  let map = '';
  for (let i = 0; i < 7; i++){ const y = r()*120, x = r()*230; map += '<path d="M0 '+f1(y)+' L230 '+f1(y + (r() - .5)*60)+' M'+f1(x)+' 0 L'+f1(x + (r() - .5)*80)+' 120" stroke="#1d3343" stroke-width="'+(2 + (i%3)*2)+'"/>'; }
  return ''
    // 천장·기둥·햇빛 가리개
    + '<path d="M0 0 H1600 V78 Q800 26 0 78 Z" fill="url(#roof6)"/>'
    + '<path d="M0 0 L176 0 L152 70 L62 522 L0 548 Z" fill="url(#pil6)"/>'
    + '<path d="M1600 0 L1424 0 L1448 70 L1538 522 L1600 548 Z" fill="url(#pil6)"/>'
    + '<path d="M152 70 Q800 26 1448 70" fill="none" stroke="#1b1f24" stroke-width="6"/>'
    + '<path d="M184 66 Q420 46 600 52 L596 104 Q400 100 194 118 Z" fill="#15181c" stroke="#0a0b0d" stroke-width="3"/>'
    // 블랙박스 (앞유리 위쪽, 룸미러 왼쪽)
    + '<rect x="752" y="96" width="22" height="50" rx="4" fill="#111316"/>'
    + '<rect x="698" y="142" width="128" height="72" rx="12" fill="#14171b" stroke="#262a30" stroke-width="2"/>'
    + '<rect x="708" y="151" width="84" height="54" rx="4" fill="#05121b"/>'
    + '<text id="bb6t" x="714" y="172" font-size="13" font-family="monospace" fill="'+(o.ev ? '#ffd25a' : '#7fe0ff')+'">'+(o.ev ? 'EVENT' : 'REC')+'</text>'
    + '<circle class="rec6" cx="782" cy="167" r="4" fill="#ff3b3b"/>'
    + '<text x="714" y="196" font-size="11" font-family="monospace" fill="#6aa0b8">2CH · IR</text>'
    + '<circle cx="810" cy="166" r="9" fill="#1d2126" stroke="#c03a3a" stroke-width="2.5"/><text x="810" y="200" font-size="10" fill="#9aa" text-anchor="middle" font-family="sans-serif">보호</text>'
    // 룸미러
    + '<rect x="990" y="44" width="20" height="92" rx="6" fill="#121417"/>'
    + '<rect x="856" y="126" width="288" height="102" rx="26" fill="#0d0f12" stroke="#22262b" stroke-width="3"/>'
    + '<g clip-path="url(#mc6)"><svg x="870" y="138" width="260" height="78" viewBox="0 70 800 240" preserveAspectRatio="xMidYMid slice">' + rearInner('s6', { light:o.dome }) + '</svg>'
    + '<rect x="870" y="138" width="260" height="78" fill="#000" opacity=".12"/></g>'
    + '<path d="M880 146 L930 146" stroke="#fff" stroke-width="2" opacity=".12"/>'
    // 대시보드
    + '<path d="M0 540 Q800 486 1600 540 L1600 900 L0 900 Z" fill="url(#dash6)"/>'
    + '<path d="M0 540 Q800 486 1600 540" fill="none" stroke="#262b31" stroke-width="3"/>'
    + '<path d="M200 524 Q800 478 1400 524" fill="none" stroke="#14171b" stroke-width="2" stroke-dasharray="40 8"/>'
    // 계기판
    + '<path d="M300 560 Q470 506 640 560 L640 610 L300 610 Z" fill="#07080a"/>'
    + '<rect x="330" y="556" width="280" height="64" rx="28" fill="#030405" stroke="#1a1d21" stroke-width="2"/>'
    + '<path d="M356 610 A38 38 0 0 1 430 590" stroke="#2e3a44" stroke-width="4" fill="none"/><path d="M356 610 A38 38 0 0 1 372 580" stroke="#9fd8ff" stroke-width="4" fill="none" opacity=".8"/>'
    + '<path d="M510 590 A38 38 0 0 1 584 610" stroke="#2e3a44" stroke-width="4" fill="none"/><path d="M560 580 A38 38 0 0 1 584 610" stroke="#ffb347" stroke-width="4" fill="none" opacity=".7"/>'
    + '<text id="spd6" x="470" y="598" font-size="28" font-weight="700" fill="#dff2ff" text-anchor="middle" font-family="sans-serif">0</text>'
    + '<text x="470" y="612" font-size="10" fill="#7f97a8" text-anchor="middle" font-family="sans-serif">km/h</text>'
    + '<text x="566" y="604" font-size="15" fill="#ffb347" font-family="monospace">D</text>'
    // 운전대와 두 손
    + '<circle cx="470" cy="905" r="290" fill="none" stroke="#0e1013" stroke-width="46"/>'
    + '<circle cx="470" cy="905" r="310" fill="none" stroke="#23272c" stroke-width="2" opacity=".7"/>'
    + '<path d="M300 668 L360 700 L280 900 L160 900 Z" fill="#14171b"/><path d="M640 668 L580 700 L660 900 L780 900 Z" fill="#14171b"/>'
    + '<ellipse cx="332" cy="652" rx="34" ry="22" fill="#7d604d" transform="rotate(-35 332 652)"/><path d="M314 640 Q330 628 348 636 M318 652 Q334 642 350 650" stroke="#5a4334" stroke-width="2" fill="none"/>'
    + '<ellipse cx="608" cy="652" rx="34" ry="22" fill="#7d604d" transform="rotate(35 608 652)"/><path d="M626 640 Q610 628 592 636 M622 652 Q606 642 590 650" stroke="#5a4334" stroke-width="2" fill="none"/>'
    // 가운데: 송풍구·내비·라디오
    + '<rect x="820" y="520" width="400" height="380" rx="14" fill="#0b0d10"/>' + vent
    + '<rect x="895" y="528" width="250" height="140" rx="10" fill="#040506" stroke="#23272c" stroke-width="3"/>'
    + '<svg x="905" y="538" width="230" height="120" viewBox="0 0 230 120"><rect width="230" height="120" fill="#0a1822"/>' + map
    + '<path d="M115 112 L112 84 L138 70 L150 44 L196 30" stroke="#3ad0ff" stroke-width="5" fill="none" stroke-linejoin="round"/>'
    + '<circle cx="150" cy="44" r="6" fill="#ffd25a"/><path d="M196 30 l0 -14 l10 5 l-10 5" fill="#ff5a5a" stroke="#ff5a5a" stroke-width="2"/>'
    + '<path d="M115 104 l-8 14 l8 -4 l8 4z" fill="#fff"/>'
    + '<rect width="230" height="22" fill="#000" opacity=".65"/><text id="nav6t" x="8" y="16" font-size="12.5" fill="#eaf4fa" font-family="sans-serif">'+(o.navT || '경유 1 · 세현캐피탈 본사 후문')+'</text>'
    + '<rect y="98" width="230" height="22" fill="#000" opacity=".65"/><text id="nav6b" x="8" y="114" font-size="12.5" fill="#9fe3ff" font-family="sans-serif">'+(o.navB || '도착 공항철도역 · 23:21 도착 예정')+'</text></svg>'
    + '<rect x="905" y="672" width="230" height="26" rx="4" fill="#120c04" stroke="#2a2016"/>'
    + '<text id="rad6" x="1020" y="690" font-size="13" fill="#ffb347" text-anchor="middle" font-family="monospace">'+(o.radio ? 'FM 95.9 · 교통방송' : 'RADIO OFF')+'</text>'
    // 조수석 수납함
    + '<path d="M1230 560 Q1400 548 1560 566" stroke="#1a1d22" stroke-width="2" fill="none"/><text x="1470" y="580" font-size="12" fill="#3a3f46" font-family="sans-serif">AIRBAG</text>'
    + '<rect x="1232" y="594" width="290" height="92" rx="14" fill="#101317" stroke="#1d2127" stroke-width="2"/>'
    + '<rect x="1350" y="612" width="60" height="12" rx="6" fill="#050607"/>'
    + '<g id="glv6" style="display:none"><rect x="1232" y="594" width="290" height="92" rx="14" fill="#030405"/>'
    + '<rect x="1252" y="626" width="96" height="54" fill="#d9d4c4" transform="rotate(-6 1300 650)"/><path d="M1262 640 H1330 M1262 652 H1320 M1262 664 H1326" stroke="#8a8676" stroke-width="2" transform="rotate(-6 1300 650)"/>'
    + '<g transform="translate(1390 650) rotate(18)"><circle cx="-16" cy="16" r="10" fill="none" stroke="#3fae6a" stroke-width="5"/><circle cx="8" cy="20" r="10" fill="none" stroke="#3fae6a" stroke-width="5"/>'
    + '<path d="M-10 8 L24 -28 M2 10 L18 -30" stroke="#cfd5da" stroke-width="4" stroke-linecap="round"/></g>'
    + '<circle cx="1470" cy="652" r="22" fill="#c9cfd4" stroke="#8a9096" stroke-width="2"/><circle cx="1464" cy="650" r="8" fill="'+NAVY+'"/><circle cx="1480" cy="656" r="7" fill="#1a1a1a"/><circle cx="1474" cy="640" r="6" fill="#b8b8b8"/>'
    + '<rect x="1232" y="682" width="290" height="18" rx="6" fill="#16191e"/></g>'
    // 운전석 문 컵홀더
    + '<path d="M0 548 L190 560 L200 900 L0 900 Z" fill="#0b0d10"/><path d="M0 590 L196 600" stroke="#1d2127" stroke-width="10"/>'
    + '<ellipse cx="96" cy="646" rx="44" ry="16" fill="#050607" stroke="#3a3530" stroke-width="5"/>'
    + '<path d="M70 600 L76 646 L116 646 L122 600 Z" fill="#cfc6b4"/><ellipse cx="96" cy="600" rx="26" ry="8" fill="#6b4a2e"/><ellipse cx="96" cy="600" rx="26" ry="8" fill="none" stroke="#e9e1d0" stroke-width="3"/>'
    + '<path d="M58 640 Q96 628 134 640" stroke="#6a5e50" stroke-width="2" fill="none" opacity=".8"/>'
    // 실내등
    + '<rect id="dome6" width="1600" height="900" fill="url(#domeg6)" opacity="'+(o.dome ? 1 : 0)+'" style="transition:opacity .6s;pointer-events:none"/>';
}
function carScene(view, o={}){
  const r = rng(5);
  let drops = '';
  for (let i = 0; i < 80; i++){ const x = 180 + r()*1250, y = 84 + r()*420, s = 1.4 + r()*3.4;
    drops += '<ellipse cx="'+f1(x)+'" cy="'+f1(y)+'" rx="'+f1(s)+'" ry="'+f1(s*1.2)+'" fill="#cfe2f2" opacity=".55"/><circle cx="'+f1(x - s*.3)+'" cy="'+f1(y - s*.4)+'" r="'+f1(s*.35)+'" fill="#fff" opacity=".7"/>'; }
  const out = view === 'gate' ? viewGate() : view === 'station' ? viewStation(o) : viewCity(o);
  return '<svg id="car6" class="'+(o.moving ? 'mv' : '')+(o.still ? ' stopw' : '')+'" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">'
    + '<defs>'
    + '<linearGradient id="sky6" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#03050a"/><stop offset="1" stop-color="#151b28"/></linearGradient>'
    + '<linearGradient id="haze6" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9a4a" stop-opacity="0"/><stop offset=".7" stop-color="#ff9a4a" stop-opacity=".1"/><stop offset="1" stop-color="#ff9a4a" stop-opacity="0"/></linearGradient>'
    + '<linearGradient id="road6" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c0f14"/><stop offset="1" stop-color="#1b2028"/></linearGradient>'
    + '<linearGradient id="roof6" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#08090b"/><stop offset="1" stop-color="#15181c"/></linearGradient>'
    + '<linearGradient id="pil6" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#07080a"/><stop offset=".5" stop-color="#14171b"/><stop offset="1" stop-color="#0a0b0d"/></linearGradient>'
    + '<linearGradient id="dash6" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16191e"/><stop offset=".25" stop-color="#0b0d10"/><stop offset="1" stop-color="#040506"/></linearGradient>'
    + '<linearGradient id="cone6" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2f6ff" stop-opacity=".35"/><stop offset="1" stop-color="#f2f6ff" stop-opacity=".05"/></linearGradient>'
    + '<linearGradient id="dk6g" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".5" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity=".7"/></linearGradient>'
    + '<radialGradient id="hood6" cx=".75" cy="0" r="1"><stop offset="0" stop-color="#f2f6ff" stop-opacity=".28"/><stop offset="1" stop-color="#f2f6ff" stop-opacity="0"/></radialGradient>'
    + '<radialGradient id="domeg6" cx=".62" cy="0" r=".8"><stop offset="0" stop-color="#ffe2a8" stop-opacity=".22"/><stop offset="1" stop-color="#ffe2a8" stop-opacity="0"/></radialGradient>'
    + '<clipPath id="ws6"><path d="M152 70 Q800 26 1448 70 L1538 522 L62 522 Z"/></clipPath>'
    + '<clipPath id="mc6"><rect x="870" y="138" width="260" height="78" rx="16"/></clipPath>'
    + '<filter id="bl6" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter><filter id="bl3"><feGaussianBlur stdDeviation="3"/></filter>'
    + '<filter id="gl6" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
    + '</defs>'
    + '<style>.wp{animation:wp6 2.6s ease-in-out infinite}@keyframes wp6{0%,6%{transform:rotate(-3deg)}43%{transform:rotate(-150deg)}80%,100%{transform:rotate(-3deg)}}'
    + '.drops{animation:dr6 2.6s linear infinite}@keyframes dr6{0%{opacity:.3}36%{opacity:.6}42%{opacity:.06}74%{opacity:.4}80%{opacity:.05}100%{opacity:.3}}'
    + '.stopw .wp{animation:none;transform:rotate(-3deg)}.stopw .drops{animation:none;opacity:.75}'
    + '.lane{stroke-dasharray:26 34}.mv .lane{animation:ln6 .45s linear infinite}@keyframes ln6{to{stroke-dashoffset:-60}}'
    + '.ml{opacity:0}.mv .ml{animation:ml6 1.8s linear infinite}@keyframes ml6{0%{transform:scale(.12);opacity:0}25%{opacity:.9}100%{transform:scale(2.4);opacity:0}}'
    + '.rec6{animation:bk6 1.4s steps(2) infinite}@keyframes bk6{50%{opacity:0}}'
    + '@media (prefers-reduced-motion: reduce){.mv .ml,.mv .lane{animation:none}}</style>'
    + '<rect width="1600" height="900" fill="#050608"/>'
    + '<g clip-path="url(#ws6)">' + out
    + '<g class="drops">' + drops + '</g>'
    + '<g class="wp" style="transform-origin:330px 520px"><path d="M330 520 L800 520" stroke="#050505" stroke-width="6" stroke-linecap="round"/><path d="M400 514 L800 514" stroke="#111" stroke-width="5"/></g>'
    + '<g class="wp" style="transform-origin:900px 520px"><path d="M900 520 L1380 520" stroke="#050505" stroke-width="6" stroke-linecap="round"/><path d="M970 514 L1380 514" stroke="#111" stroke-width="5"/></g>'
    + '</g>'
    + interior(o)
    + '</svg>';
}

function enterCar(view, o={}){
  setScene(carScene(view, o)); FX.rainRect = [160, 228, 1280, 290]; hud(true);
  if (o.clock) setClock(o.clock);
  loopStart('rain', SND.rain, .32); SND.rainOpen(false); loopStart('eng', engine, .7);
  if (!o.still) loopStart('wipe', wiper, .5);
  bgm('ch6');
  setMoving(!!o.moving);
}
function setMoving(on){
  const s = $id('car6'); if (s) s.classList.toggle('mv', on);
  const sp = $id('spd6'); if (sp) sp.textContent = on ? '52' : '0';
  const b = $id('brk6'); if (b) b.style.opacity = on ? .35 : 1;
  if (E.o && A.ctx){ E.o.frequency.setTargetAtTime(on ? 54 : 36, A.ctx.currentTime, .6); E.lp.frequency.setTargetAtTime(on ? 180 : 110, A.ctx.currentTime, .6); }
}
function setSignal(c){
  const R = $id('tl6r'), Gn = $id('tl6g'), Rg = $id('tl6rg'), Gg = $id('tl6gg'); if (!R) return;
  R.setAttribute('fill', c === 'red' ? '#ff3a2a' : '#3a1210'); Gn.setAttribute('fill', c === 'green' ? '#33ff8a' : '#0c2a16');
  Rg.setAttribute('opacity', c === 'red' ? .45 : 0); Gg.setAttribute('opacity', c === 'green' ? .45 : 0);
}
function setText(id, t, fill){ const e = $id(id); if (e){ e.textContent = t; if (fill) e.setAttribute('fill', fill); } }
function dome(on){ const d = $id('dome6'); if (d) d.setAttribute('opacity', on ? 1 : 0); }
function walk(id, from, to, ms, s0, s1){
  const el = $id(id); if (!el) return Promise.resolve();
  el.style.display = '';
  return new Promise(res => { const t0 = performance.now();
    (function step(now){ const k = Math.min(1, (now - t0)/ms), x = from[0] + (to[0] - from[0])*k, y = from[1] + (to[1] - from[1])*k, s = s0 + (s1 - s0)*k, bob = Math.sin(k*ms/110)*2*(k < 1);
      el.setAttribute('transform', 'translate('+f1(x)+' '+f1(y + bob)+') scale('+s.toFixed(3)+')');
      if (k < 1) requestAnimationFrame(step); else res(); })(t0); });
}

/* ───────── 블랙박스 패널 (전방 / 실내 / 운전자 등록) ───────── */
function rr(x, X, Y, w, h, r){ x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
function grain(x, W, H, amt, tint){
  const img = x.getImageData(0, 0, W, H), d = img.data;
  for (let i = 0; i < d.length; i += 4){ const n = (Math.random() - .5)*amt;
    if (tint){ const l = d[i]*.3 + d[i+1]*.59 + d[i+2]*.11; d[i] = l*.85 + n; d[i+1] = l + n; d[i+2] = l*.9 + n; }
    else { d[i] += n; d[i+1] += n; d[i+2] += n; } }
  x.putImageData(img, 0, 0);
  x.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 0; y < H; y += 3) x.fillRect(0, y, W, 1);
}
function bbStamp(x, W, H, label, t){
  const p2 = n => String(n).padStart(2, '0'), s = 12 + Math.floor(t);
  x.font = 'bold 15px monospace'; x.fillStyle = '#f2f2f2'; x.shadowColor = '#000'; x.shadowBlur = 4;
  x.fillText(label + '   47무 2058', 14, H - 14); x.fillText('22:34:' + p2(s % 60), W - 98, 26);
  x.fillStyle = '#ff3b3b'; x.fillText('● REC', W - 168, 26); x.shadowBlur = 0;
}
function bbFront(x, t){
  const W = 640, H = 360, r = rng(9);
  let gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#05070b'); gr.addColorStop(.55, '#151b26'); gr.addColorStop(1, '#0c0f13');
  x.fillStyle = gr; x.fillRect(0, 0, W, H);
  x.fillStyle = '#090c11'; [[0,50,140,140],[130,90,90,100],[420,70,110,120],[520,30,120,160]].forEach(([a,b,c,d]) => x.fillRect(a, b, c, d));
  for (let i = 0; i < 46; i++){ x.fillStyle = r() < .6 ? 'rgba(255,205,140,.55)' : 'rgba(170,210,255,.5)'; const bx = r() < .5 ? r()*210 : 430 + r()*200; x.fillRect(bx, 40 + r()*140, 5, 6); }
  x.fillStyle = '#171b21'; x.beginPath(); x.moveTo(0, H); x.lineTo(W, H); x.lineTo(345, 190); x.lineTo(295, 190); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(200,200,170,.5)'; x.lineWidth = 3; x.setLineDash([14, 18]);
  x.beginPath(); x.moveTo(310, 190); x.lineTo(170, H); x.moveTo(330, 190); x.lineTo(470, H); x.stroke(); x.setLineDash([]);
  x.fillStyle = '#20242a'; rr(x, 240, 210, 160, 70, 10); x.fill(); x.fillStyle = '#0c0e11'; rr(x, 262, 196, 116, 28, 8); x.fill();
  x.shadowColor = '#ff2020'; x.shadowBlur = 24; x.fillStyle = '#ff3030'; x.fillRect(250, 232, 34, 10); x.fillRect(356, 232, 34, 10);
  x.fillStyle = '#111'; x.shadowBlur = 0; x.fillRect(470, 40, 100, 28);
  x.shadowColor = '#ff3a2a'; x.shadowBlur = 20; x.fillStyle = '#ff3a2a'; x.beginPath(); x.arc(484, 54, 9, 0, 7); x.fill(); x.shadowBlur = 0;
  x.strokeStyle = 'rgba(200,220,240,.25)'; x.lineWidth = 1; x.beginPath();
  for (let i = 0; i < 40; i++){ const px = Math.random()*W, py = Math.random()*H; x.moveTo(px, py); x.lineTo(px - 2, py + 10); } x.stroke();
  grain(x, W, H, 18, false); bbStamp(x, W, H, 'FRONT', t);
}
function bbCabin(x, t){
  const W = 640, H = 360;
  x.fillStyle = '#1b1d1d'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#3a3d3d'; rr(x, 160, 16, 320, 80, 24); x.fill();
  x.fillStyle = '#2a2c2c'; x.fillRect(70, 90, 500, 270);
  // 뒷좌석 남자(가운데): 적외선이라 피부가 하얗게 뜬다
  x.fillStyle = '#868a8a'; x.beginPath(); x.moveTo(200, H); x.lineTo(214, 230); x.quadraticCurveTo(240, 186, 320, 182); x.quadraticCurveTo(400, 186, 426, 230); x.lineTo(440, H); x.closePath(); x.fill();
  x.fillStyle = '#6a6e6e'; x.beginPath(); x.moveTo(296, 186); x.lineTo(320, 250); x.lineTo(344, 186); x.closePath(); x.fill();
  x.fillStyle = '#c9cdcd'; x.fillRect(306, 160, 28, 26);
  x.beginPath(); x.ellipse(320, 146, 30, 30, 0, 0, Math.PI); x.fill(); // 턱
  x.fillStyle = '#0d0e0e'; x.beginPath(); x.arc(320, 128, 34, Math.PI, 0); x.fill(); x.fillRect(282, 124, 78, 14); // 모자
  x.fillStyle = 'rgba(10,10,10,.75)'; x.fillRect(290, 136, 60, 10);
  // 오른손(정면이라 화면 왼쪽)에 휴대폰
  x.strokeStyle = '#868a8a'; x.lineWidth = 26; x.lineCap = 'round'; x.beginPath(); x.moveTo(226, 230); x.quadraticCurveTo(200, 290, 214, 300); x.lineTo(256, 262); x.stroke();
  x.fillStyle = '#c9cdcd'; x.beginPath(); x.ellipse(262, 262, 12, 9, 0, 0, 7); x.fill();
  x.shadowColor = '#fff'; x.shadowBlur = 26; x.fillStyle = '#f4f8ff'; x.fillRect(250, 228, 22, 36); x.shadowBlur = 0;
  x.strokeStyle = '#868a8a'; x.beginPath(); x.moveTo(414, 230); x.quadraticCurveTo(440, 290, 420, 320); x.lineTo(384, 330); x.stroke();
  x.fillStyle = '#c9cdcd'; x.beginPath(); x.ellipse(376, 332, 12, 8, 0, 0, 7); x.fill();
  // 앞좌석 머리받침(가까워서 크고 어둡다)
  x.fillStyle = '#0b0c0c'; rr(x, 500, 150, 170, 230, 46); x.fill(); rr(x, -40, 170, 150, 210, 46); x.fill();
  const vg = x.createRadialGradient(W/2, H/2, 100, W/2, H/2, 380); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.6)'); x.fillStyle = vg; x.fillRect(0, 0, W, H);
  grain(x, W, H, 30, true); bbStamp(x, W, H, 'CABIN · IR', t);
}
function bbReg(x){
  const W = 640, H = 360;
  x.fillStyle = '#0b1520'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#12324d'; x.fillRect(0, 0, W, 40);
  x.font = 'bold 17px "Malgun Gothic","Apple SD Gothic Neo",sans-serif'; x.fillStyle = '#eaf4fa'; x.fillText('운전자 등록 · 졸음 감지', 16, 27);
  // 등록 사진: 흑백, 이목구비 없이 윤곽만
  x.fillStyle = '#2a3138'; x.fillRect(38, 58, 204, 254);
  let gr = x.createLinearGradient(0, 62, 0, 308); gr.addColorStop(0, '#c2c6c9'); gr.addColorStop(1, '#8d9398'); x.fillStyle = gr; x.fillRect(42, 62, 196, 246);
  x.fillStyle = '#4a4f55'; x.beginPath(); x.moveTo(48, 308); x.quadraticCurveTo(60, 246, 140, 240); x.quadraticCurveTo(220, 246, 232, 308); x.closePath(); x.fill();
  x.fillStyle = '#e8e8e8'; x.beginPath(); x.moveTo(118, 244); x.lineTo(140, 280); x.lineTo(162, 244); x.closePath(); x.fill();
  x.fillStyle = '#9a9a9a'; x.fillRect(124, 214, 32, 32);
  x.fillStyle = '#ababab'; x.beginPath(); x.ellipse(140, 172, 50, 64, 0, 0, 7); x.fill();
  x.fillStyle = '#2a2a2a'; x.beginPath(); x.moveTo(88, 170); x.quadraticCurveTo(86, 102, 140, 100); x.quadraticCurveTo(196, 102, 192, 170); x.quadraticCurveTo(186, 132, 152, 124); x.lineTo(118, 126); x.quadraticCurveTo(94, 136, 88, 170); x.fill();
  x.strokeStyle = '#1a1a1a'; x.lineWidth = 3; rr(x, 104, 158, 30, 20, 7); x.stroke(); rr(x, 146, 158, 30, 20, 7); x.stroke();
  x.beginPath(); x.moveTo(134, 166); x.lineTo(146, 166); x.stroke();
  x.fillStyle = '#2e2e2e'; x.beginPath(); x.arc(118, 222, 3, 0, 7); x.fill(); // 턱 밑 점
  x.font = '13px "Malgun Gothic",sans-serif'; x.fillStyle = '#8fa6b8'; x.fillText('등록 사진 1장 · 정면', 60, 332);
  const rows = [['구분', '차주'], ['차량', '47무 2058'], ['사진', '정면 · 안경 착용'], ['제스처 조작', '왼손'], ['졸음 경보', '켬']];
  x.font = 'bold 21px "Malgun Gothic","Apple SD Gothic Neo",sans-serif'; x.fillStyle = '#eaf4fa'; x.fillText('등록 운전자 1', 276, 92);
  x.font = '17px "Malgun Gothic","Apple SD Gothic Neo",sans-serif';
  rows.forEach(([a, b], i) => { x.fillStyle = '#7f97a8'; x.fillText(a, 276, 136 + i*34); x.fillStyle = '#dfeaf2'; x.fillText(b, 400, 136 + i*34); });
}
function bboxPanel(){
  return new Promise(res => {
    const box = document.createElement('div'); box.className = 'tab';
    const T = [['front', '전방 영상'], ['cabin', '실내 영상'], ['reg', '운전자 등록']];
    box.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;color:#9aa7b1;font-size:clamp(12px,1.3cqw,16px)"><span>블랙박스 · 2채널 실내 겸용</span><span style="color:#ff6b6b">● 녹화 중</span></div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap">' + T.map(([k, n]) => '<button type="button" class="hbtn" data-k="'+k+'" style="min-height:40px;flex:1 1 7em">'+n+'</button>').join('') + '</div>'
      + '<canvas id="c6bb" width="640" height="360" class="cvv"></canvas>'
      + '<div style="color:#7f8c95;font-size:clamp(11px,1.15cqw,14px)">본체 옆 빨간 테두리 단추 「보호」: 누르면 그 앞뒤 영상이 덮어쓰이지 않게 잠깁니다.</div>'
      + '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div id="c6bbMsg" style="flex:1 1 16em;color:#cfd8de;font-size:clamp(13px,1.4cqw,18px);min-height:1.5em">위의 단추로 화면을 바꿔 보세요.</div>'
      + '<button type="button" id="c6bbDone" class="choice act" style="flex:0 0 auto" hidden>블랙박스에서 손을 뗀다</button></div>';
    const close = panel(box);
    const cv = box.querySelector('#c6bb'), x = cv.getContext('2d', { willReadFrequently:true }), msg = box.querySelector('#c6bbMsg'), done = box.querySelector('#c6bbDone');
    const lines = { front:'앞차 브레이크등. 빨간불이 길다.', cabin:'실내 적외선 화면. 모자 아래로 턱만 하얗게 떠 있다. 안경은 없다. 턱 밑도 매끈하다.', reg:'등록 운전자: 차주. 안경을 썼고, 턱 밑에 작은 점. 제스처 조작은 「왼손」.' };
    const seen = new Set(); let mode = 'front', t = 0, last = performance.now(), raf;
    function pick(k){ mode = k; seen.add(k); if (A.ctx) SND.tick(A.ctx.currentTime, 2400, .2);
      box.querySelectorAll('[data-k]').forEach(b => b.style.borderColor = b.dataset.k === k ? '#d9c27a' : '');
      msg.textContent = lines[k];
      if (seen.has('cabin') && seen.has('reg') && done.hidden){ done.hidden = false; msg.textContent = lines[k] + ' …둘을 번갈아 본다. 닮았다. 그런데 같은 사람인가?'; } }
    function loop(now){ raf = requestAnimationFrame(loop); t += Math.min(.1, (now - last)/1000); last = now;
      if (mode === 'front') bbFront(x, t); else if (mode === 'cabin') bbCabin(x, t); else bbReg(x); }
    box.querySelectorAll('[data-k]').forEach(b => b.onclick = () => pick(b.dataset.k));
    pick('front'); raf = requestAnimationFrame(loop);
    const hint = setTimeout(() => { if (done.hidden) msg.textContent = '도움말: 「실내 영상」과 「운전자 등록」을 둘 다 눌러 비교해 보세요.'; }, 25000);
    done.onclick = () => { clearTimeout(hint); cancelAnimationFrame(raf); close(); res(); };
    box.querySelector('[data-k]').focus({ preventScroll:true });
  });
}

/* ───────── 룸미러 패널: 시선 막대가 차기 전에 3곳 찾기 ───────── */
function mirrorFrame(svg){
  return '<div class="c6mw" style="position:relative;align-self:center;width:100%;max-width:calc((100dvh - 210px) * 2);border-radius:clamp(14px,3cqw,40px);overflow:hidden;box-shadow:0 0 0 clamp(5px,.8cqw,10px) #15181b">'
    + '<svg viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">' + svg + '</svg></div>';
}
function mirrorPanel(){
  return new Promise(res => {
    const f = G.state.flags, found = new Set(f.c6_mf || []), tries = f.c6_mtry = (f.c6_mtry || 0) + 1;
    const box = document.createElement('div'); box.className = 'tab';
    box.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;color:#9aa7b1;font-size:clamp(12px,1.3cqw,16px)"><span>룸미러</span>'
      + '<span style="display:flex;align-items:center;gap:8px">시선<span style="display:inline-block;width:clamp(90px,14cqw,200px);height:10px;border-radius:5px;background:#24282c;overflow:hidden"><span id="c6gz" style="display:block;height:100%;width:0;background:linear-gradient(90deg,#d9c27a,#ff4a4a)"></span></span></span></div>'
      + mirrorFrame(rearInner('c6m'))
      + '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div id="c6mMsg" style="flex:1 1 16em;color:#cfd8de;font-size:clamp(13px,1.4cqw,18px);min-height:1.5em"></div>'
      + '<button type="button" id="c6mDone" class="choice act" style="flex:0 0 auto" hidden>앞을 본다</button></div>';
    const close = panel(box);
    const wrap = box.querySelector('.c6mw'), msg = box.querySelector('#c6mMsg'), bar = box.querySelector('#c6gz'), done = box.querySelector('#c6mDone');
    wrap.style.cursor = 'pointer';
    const zones = [ // 0~1 비율 좌표 (가운데 x, y, 너비, 높이). 단추를 손보다 먼저 검사한다
      { id:'c6_thread', r:[.55, .795, .07, .1], line:'코트 두 번째 단추. 다른 단추는 검은 실인데, 이것만 남색 실이다.' },
      { id:'c6_hand', r:[.665, .64, .14, .24], line:'휴대폰은 오른손에. 화면을 넘기는 것도 오른손 엄지. 왼손은 한 번도 안 쓴다.' },
      { id:'c6_watch', r:[.37, .89, .1, .14], line:'시계는 왼손목에. 은색. 유리가 매끈하다. 금 간 데가 없다.' },
    ];
    const n = () => ' (' + found.size + '/3)';
    function mark(z){ const [cx, cy, w, h] = z.r, m = document.createElement('div');
      m.style.cssText = 'position:absolute;pointer-events:none;border:3px solid #d9c27a;border-radius:50%;box-shadow:0 0 14px #d9c27a;left:'+(cx*100)+'%;top:'+(cy*100)+'%;width:'+(w*100)+'%;height:'+(h*100)+'%;translate:-50% -50%';
      wrap.appendChild(m); }
    zones.filter(z => found.has(z.id)).forEach(mark);
    msg.textContent = (tries > 1 ? '도움말: 휴대폰을 쥔 손, 반대쪽 손목, 코트 단추를 보세요.' : '거울 속 남자에게서 눈에 걸리는 곳 3곳을 찾아 누르세요. 너무 오래 보면 눈이 마주칩니다.') + n();
    let gz = 0, over = false, last = performance.now(), raf;
    function finish(ok){ over = true; cancelAnimationFrame(raf);
      if (ok){ done.hidden = false; done.focus({ preventScroll:true }); return; }
      msg.textContent = '모자 챙이 천천히 올라간다—'; setTimeout(() => { close(); res(false); }, 900); }
    function tick(now){ raf = requestAnimationFrame(tick); const dt = Math.min(.1, (now - last)/1000); last = now; if (over) return;
      gz += dt/16; bar.style.width = Math.min(100, gz*100) + '%'; if (gz >= 1) finish(false); }
    raf = requestAnimationFrame(tick);
    if (found.size === 3) finish(true); // 이어 하기로 다 찾은 채 돌아왔을 때
    wrap.addEventListener('click', e => {
      if (over) return;
      const b = wrap.getBoundingClientRect(), px = (e.clientX - b.left)/b.width, py = (e.clientY - b.top)/b.height;
      const z = zones.find(z => Math.abs(px - z.r[0]) < z.r[2]/2 + .03 && Math.abs(py - z.r[1]) < z.r[3]/2 + .03);
      if (!z){ gz += .06; msg.textContent = '거기는 별다를 게 없다.' + n(); return; }
      if (found.has(z.id)) return;
      found.add(z.id); f.c6_mf = [...found]; save(); mark(z); if (A.ctx) SND.tick(A.ctx.currentTime, 2600, .3);
      clue(z.id); msg.textContent = z.line + n();
      if (found.size === 3) finish(true);
    });
    done.onclick = () => { close(); res(true); };
  });
}
function pouchPanel(){
  return new Promise(res => {
    const box = document.createElement('div'); box.className = 'tab';
    box.innerHTML = '<div style="color:#9aa7b1;font-size:clamp(12px,1.3cqw,16px)">룸미러 · 실내등이 켜진 사이</div>'
      + mirrorFrame(rearInner('c6p', { light:true, pouch:true }))
      + '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div style="flex:1 1 16em;color:#cfd8de;font-size:clamp(13px,1.4cqw,18px)">무릎 위 파우치. 흰 스티커. 거울이라 글씨가 뒤집혀 있다. 거꾸로 읽으면… 「내부감사 원본」.</div>'
      + '<button type="button" class="choice act" style="flex:0 0 auto">못 본 척 앞을 본다</button></div>';
    const close = panel(box), b = box.querySelector('button');
    b.onclick = () => { close(); res(); }; b.focus({ preventScroll:true });
  });
}
function memoPanel(){
  return new Promise(res => {
    const box = document.createElement('div'); box.className = 'tab';
    box.innerHTML = '<div style="color:#9aa7b1;font-size:clamp(12px,1.3cqw,16px)">조수석 바닥에서 주운 종이 조각</div>'
      + '<svg viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;max-height:calc(100dvh - 190px);display:block;border-radius:8px">'
      + '<defs><pattern id="c6mat" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#15171a"/><path d="M0 7 H14 M7 0 V14" stroke="#1c1f23" stroke-width="2"/></pattern>'
      + '<filter id="c6sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="6" dy="10" stdDeviation="8" flood-opacity=".6"/></filter></defs>'
      + '<rect width="800" height="400" fill="url(#c6mat)"/><ellipse cx="400" cy="200" rx="420" ry="230" fill="#000" opacity=".25"/>'
      + '<g transform="rotate(-5 400 200)" filter="url(#c6sh)"><path d="M170 92 L640 80 L652 186 L636 300 L180 316 L162 210 Z" fill="#ece6d6"/>'
      + '<path d="M162 210 L652 186" stroke="#cfc7b2" stroke-width="2"/><path d="M400 86 L408 308" stroke="#d6cfbb" stroke-width="1.5"/>'
      + '<text x="214" y="176" font-size="62" fill="#1f3a8a" font-family="Noto Serif KR,serif" font-weight="700" transform="skewX(-8)">7402 —</text>'
      + '<text x="236" y="248" font-size="36" fill="#1f3a8a" font-family="Noto Serif KR,serif" transform="skewX(-8)">마지막 단계:</text>'
      + '<text x="256" y="292" font-size="36" fill="#1f3a8a" font-family="Noto Serif KR,serif" transform="skewX(-8)">24시 스터디카페</text></g></svg>'
      + '<div style="display:flex;justify-content:flex-end"><button type="button" class="choice act" style="flex:0 0 auto">종이를 접어 지갑에 끼운다</button></div>';
    const close = panel(box), b = box.querySelector('button');
    b.onclick = () => { close(); res(); }; b.focus({ preventScroll:true });
  });
}

/* ───────── 대본 ───────── */
const AFTER = { navT:'경유지 통과 · 세현캐피탈 본사 후문', navB:'도착 공항철도역 · 23:21 도착 예정' };
async function caught(){
  const f = G.state.flags;
  if (A.ctx) SND.note(146.83, .22);
  await say('', '거울 속에서 모자 챙이 천천히 올라간다.');
  await say('손님', '기사님.');
  await say('손님', '아까부터 거울로 뭘 그렇게 보십니까?');
  const i = await choose(['「뒤차가 너무 붙어서요. 비 오는 날엔 신경 쓰여서요.」', '「졸음 쫓으려고 이것저것 봅니다. 죄송합니다.」', '「손님, 어디서 뵌 분 같아서요.」'], '', '뭐라고 둘러댈까.');
  f.c6_caught = true; f.c6_lie = i;
  if (i === 0){
    await say('태수', '뒤차가 너무 붙어서요. 비 오는 날엔 신경 쓰여서요.');
    await say('손님', '뒤에 차 없습니다.');
    await say('', '맞는 말이었다. 뒤는 텅 비어 있다.');
    await say('손님', '앞만 보고 가시죠.');
  } else if (i === 1){
    await say('태수', '졸음 쫓으려고 이것저것 봅니다. 죄송합니다.');
    await say('손님', '졸리시면 창문을 여세요.');
    await say('손님', '공항까지는 가셔야 하니까.');
  } else {
    await say('태수', '손님, 어디서 뵌 분 같아서요.');
    await say('손님', '…처음 보실 겁니다.');
    await say('', '남자가 모자를 더 깊이 눌러쓴다.');
  }
  await say('', '등줄기가 서늘하다. 와이퍼 소리만 커진다.');
}
const secs = {
  async intro(){
    stopAllLoops(.5); setScene(''); FX.rainRect = null; setClock(''); hud(false);
    await black(true, 10);
    await card('제 6 장', '백미러 너머의 손님', '22:30 · 비 가늘어짐');
    loopStart('rain', SND.rain, .45, 3); SND.rainOpen(true);
    await wait(1400);
    await notif('대리 콜', '배정 완료 — 한별로 먹자골목 입구 → 경유 1곳 → 공항철도역', '대');
    await notif('대리 콜', '차량 검정 세단 47무 2058 · 고객 요청: 통화 말고 문자로만', '대');
    await say('', '빗줄기가 가늘어졌다. 우산을 접어도 될 만큼.');
    await say('', '강태수, 서른여덟. 밤마다 남의 차 운전석에 앉는 사람.');
    await say('태수', '공항까지 장거리네. 오늘 운 좋다.', 'inner');
    await say('', '먹자골목 입구, 검정 세단이 비상등을 켜고 서 있다.');
    return 'pickup';
  },
  async pickup(){
    enterCar('city', { clock:'22:31 · 비 가늘어짐', sig:'green' });
    await black(false, 1600);
    SND.door(); caption('[차 문 닫히는 소리]');
    await say('', '운전석에 앉는다. 남의 차 냄새. 방향제와 식은 커피.');
    SND.door(); caption('[뒷문 닫히는 소리]');
    await say('', '뒷문이 열리고 남자가 탄다. 검은 야구모자를 눈썹까지 눌러썼다.');
    await say('태수', '안녕하세요, 대리 기사입니다. 공항철도역 맞으시죠?');
    await say('', '대답 대신, 룸미러 속 남자가 턱으로 앞을 가리킨다.');
    await say('', '내비게이션에는 이미 길이 찍혀 있다. 경유지가 한 곳.');
    setMoving(true); caption('[엔진 소리 · 와이퍼]');
    await say('', '차가 미끄러지듯 나간다. 와이퍼가 일정한 박자로 앞유리를 닦는다.');
    await say('', '뒷좌석은 조용하다. 휴대폰 불빛만 깜빡인다.');
    await say('태수', '음악 틀어 드릴까요?');
    await say('', '대답이 없다.');
    await say('태수', '…네.');
    setClock('22:34 · 비 가늘어짐'); setMoving(false); setSignal('red'); caption('[브레이크 밟는 소리]');
    await say('', '사거리 빨간불. 이 신호는 길다.');
    return 'signal';
  },
  async signal(){
    const f = G.state.flags;
    if (!$id('car6')){ enterCar('city', { clock:'22:34 · 비 가늘어짐', sig:'red' }); await black(false, 800); }
    await say('태수', '신호 기다리는 동안만. 슬쩍 둘러보자.', 'inner');
    await explore({
      prompt: '신호 대기 중. 차 안을 살펴보세요. (룸미러는 너무 자주 보지 말 것)',
      need: ['nav', 'bbox', 'glove'],
      action: '초록불. 출발한다',
      spots: [
        { id:'bbox', label:'블랙박스', x:690, y:135, w:140, h:85, look: async () => {
          await say('', '앞유리 위 블랙박스. 앞뒤 2채널에 실내까지 찍는 모델이다.');
          showDlg(false);
          await bboxPanel();
          await say('태수', '사진 속 차주는 안경을 썼다. 턱 밑에 작은 점도 있고.', 'inner');
          await say('태수', '뒤에 앉은 사람은 안경이 없다. 턱도 매끈하고.', 'inner');
          await say('태수', '닮았는데… 다르다. 차주가 아닌가?', 'inner');
          clue('c6_face');
          await say('태수', '친구 차일 수도 있지. 대리 부르는 사람이 다 차주는 아니니까.', 'inner');
        }},
        { id:'mirror', label:'룸미러', x:860, y:128, w:280, h:96, look: async () => {
          const n = f.c6_mir = (f.c6_mir || 0) + 1;
          if (f.c6_caught){ await say('', '거울은 이제 못 보겠다. 모자 챙이 이쪽을 향해 있다.'); return; }
          if (n === 1){
            await say('', '룸미러. 모자 챙 아래로 턱만 보인다. 휴대폰 불빛이 그 턱을 파랗게 비춘다.');
            await say('태수', '공항 가는 사람이 가방도 없네. 트렁크에 있나.', 'inner');
          } else if (n === 2){
            await say('', '남자는 창밖을 한 번도 보지 않는다. 고개를 숙인 채 화면만 넘긴다.');
            await say('태수', '…너무 자주 보면 안 되겠다.', 'inner');
          } else await caught();
        }},
        { id:'nav', label:'내비게이션', x:890, y:524, w:260, h:146, look: async () => {
          await say('', '경유 1: 세현캐피탈 본사 후문. 도착: 공항철도역.');
          await say('', '손님이 타기 전부터 찍혀 있던 길이다. 최근 목적지 맨 위에는 「집」.');
          await say('태수', '밤 열한 시 다 돼서 회사 후문 들렀다가 공항이라.', 'inner');
          clue('c6_route');
        }},
        { id:'glove', label:'조수석 수납함', x:1225, y:585, w:300, h:104, look: async () => {
          show('glv6'); SND.door();
          await say('', '조수석 수납함. 차 서류와 휴지, 초록 손잡이 가위.');
          await say('', '가위 날에 작게 찍힌 글씨. 「왼손용」.');
          await say('', '구석에 동그란 반짇고리. 실패 셋 가운데 남색 실만 눈에 띄게 줄어 있다.');
          await say('태수', '차 주인은 왼손잡이구나.', 'inner');
          hide('glv6');
        }},
        { id:'door', label:'운전석 문 컵홀더', x:15, y:556, w:170, h:124, look: async () => {
          await say('', '운전석 문 쪽 컵홀더. 손때가 반질반질하다. 커피 자국이 여러 겹.');
          await say('', '가운데 컵홀더에는 먼지가 뽀얗다. 이 차 주인은 늘 왼손으로 컵을 집었다.');
        }},
        { id:'light', label:'신호등', x:1160, y:140, w:200, h:100, look: async () => {
          await say('', '빨간불. 남은 시간 표시가 없는 신호등이다.');
          await say('', '앞차 브레이크등이 빗물에 번져 길게 늘어진다.');
        }},
      ],
    });
    if (!f.c6_caught){
      await say('', '신호가 바뀌기 직전, 무심코 한 번 더 룸미러를 본다.');
      await caught();
    }
    setSignal('green'); setMoving(true);
    return 'hq';
  },
  async hq(){
    if (!$id('car6')){ enterCar('city', { clock:'22:36 · 비 가늘어짐', sig:'green', moving:true }); await black(false, 800); }
    await say('', '큰길을 벗어나 불 꺼진 빌딩 사이로 들어간다.');
    await black(true, 900);
    enterCar('gate', { clock:'22:44 · 비 가늘어짐' });
    await black(false, 1200);
    await say('', '높은 건물 뒤편, 차단봉이 내려진 좁은 문. 경비실 불빛만 노랗다.');
    await say('', '담벼락 표지판. 「세현캐피탈 본사 · 후문 — 관계자 외 출입 금지」.');
    await say('손님', '여기서 십 분.');
    SND.rainOpen(true); SND.door(); caption('[뒷문 열리고 닫히는 소리]'); setTimeout(() => SND.rainOpen(false), 900);
    await walk('gm6', [820, 540], [880, 470], 2400, 1.05, .62);
    await say('', '남자는 우산도 없이 내린다. 경비실은 쳐다보지도 않는다.');
    beep(1900, .12); caption('[삑 — 출입 단말기]');
    const rd = $id('rdr6'); if (rd) rd.setAttribute('fill', '#33ff8a');
    const sd = $id('sd6'); if (sd) sd.style.opacity = '.85';
    await say('', '카드 단말기에 무언가를 대자, 삑. 초록불. 쪽문이 열린다.');
    await walk('gm6', [880, 470], [852, 456], 1000, .62, .5);
    hide('gm6'); if (sd) sd.style.opacity = '0'; if (rd) rd.setAttribute('fill', '#ff3030');
    await say('태수', '이 시간에 출입증이 되네. 직원인가.', 'inner');
    await notif('대리 콜', '경유지 대기 중 — 10분이 지나면 대기 요금이 붙습니다', '대');
    const c = await choose(['라디오를 켜고 기다린다', '뒷좌석을 돌아본다'], '', '기다리는 동안.');
    if (c === 1){
      await say('', '몸을 돌려 뒷좌석을 본다. 아무것도 없다. 시트에 빗물 자국만.');
      await say('태수', '빈손으로 들어가서… 뭘 가지고 나오려나.', 'inner');
      await say('', '괜히 앞을 보며 라디오를 켠다.');
    } else await say('', '라디오를 켠다. 지지직, 음악이 끊겼다 이어진다.');
    setText('rad6', 'FM 95.9 · 교통방송'); G.state.flags.c6_radio = true;
    setClock('22:55 · 비 가늘어짐');
    await say('', '시계가 10분을 넘긴다.');
    SND.door(); dome(true); caption('[뒷문 열리는 소리]');
    await say('', '뒷문이 열린다. 실내등이 켜진다.');
    await say('', '남자가 작은 파우치를 무릎에 올려놓는다. 거울에 그 모서리가 비친다.');
    showDlg(false);
    await pouchPanel();
    clue('c6_pouch');
    await say('태수', '내부감사… 원본?', 'inner');
    SND.door(); dome(false);
    await say('', '문이 닫히고 실내등이 꺼진다. 파우치는 코트 안으로 사라졌다.');
    await say('손님', '공항철도역으로 가 주세요.');
    await say('태수', '…네.');
    return 'news';
  },
  async news(){
    await black(true, 800);
    enterCar('city', Object.assign({ clock:'22:59 · 비 가늘어짐', sig:'none', moving:true, radio:true }, AFTER));
    await black(false, 1200);
    await say('', '공항 가는 고가도로. 와이퍼 박자가 느려졌다. 비가 그쳐 간다.');
    setClock('23:00 · 비 가늘어짐'); setText('rad6', 'FM 95.9 · 23:00 뉴스');
    caption('[라디오: 정시를 알리는 소리]', 4200);
    await pips();
    await say('라디오', '밤 11시 뉴스입니다.');
    await say('라디오', '조금 전 밤 9시 17분경, 서울 남부 변전소에서 순간 전압 강하가 있었습니다.');
    await say('라디오', '이 여파로 일대 건물과 지하철역에 약 3초간 정전이 일어났습니다.');
    await say('라디오', '현재는 모두 복구됐고, 다친 사람은 없는 것으로 전해졌습니다.');
    await say('라디오', '비는 자정 무렵 대부분 그치겠고, 새벽에는 짙은 안개가 끼겠습니다.');
    clue('c6_news');
    await say('태수', '9시 17분이면 콜 기다리며 편의점에 있을 때다. 3초면 모르고 지나갔겠지.', 'inner');
    SND.vib(); caption('[휴대폰 진동]');
    await say('', '뒷좌석에서 휴대폰이 짧게 떤다. 남자가 화면을 두드린다.');
    await say('태수', '앞만 보라고 했지. 그래도… 한 번만.', 'inner');
    showDlg(false);
    while (!(await mirrorPanel())){
      await say('', '눈이 마주치기 직전, 얼른 앞을 본다. 심장이 쿵쿵 뛴다.');
      await say('태수', '…조금 있다가 다시.', 'inner');
      showDlg(false);
    }
    await say('태수', '이 차 주인은 왼손잡이다. 그런데 저 사람은 오른손만 쓴다.', 'inner');
    await say('태수', '단추 하나만 실 색이 다르다. 누가 급하게 꿰맨 것처럼.', 'inner');
    await say('태수', '남의 차. 남의 코트일지도.', 'inner');
    return 'arrive';
  },
  async arrive(){
    const f = G.state.flags;
    await black(true, 900);
    enterCar('station', Object.assign({ clock:'23:20 · 비 가늘어짐', radio:true }, AFTER, { navT:'목적지 부근입니다' }));
    await black(false, 1400);
    await say('', '공항철도역. 유리 건물이 빗속에서 하얗게 빛난다.');
    await say('', '오른쪽 기둥 CCTV 아래는 대낮처럼 밝다. 왼쪽 택시 줄 끝은 어둡다.');
    await say('손님', '저쪽 어두운 데 세우세요. 가까운 데.');
    await say('태수', '블랙박스 옆 「보호」 단추. 누르면 지금 영상은 덮어쓰이지 않는다.', 'inner');
    const i = await choose(['CCTV 밝은 정면에 세우고, 몰래 「보호」를 누른다', '손님 말대로 어두운 구석에 내려 주고 빨리 떠난다'], '', '어디에 세울까.');
    f.ev6 = i === 0;
    if (i === 0){
      await say('태수', '저기는 택시 자리라 단속 카메라가 있어서요. 여기가 정차 구역입니다.');
      const L = $id('pk6l'); if (L) L.setAttribute('opacity', 1);
      await say('', '하얀 불빛이 보닛 위로 쏟아진다. CCTV 렌즈가 정면에서 이쪽을 본다.');
      await say('', '룸미러를 고치는 척 손을 올린다. 손끝으로 블랙박스 옆 단추를 꾹.');
      beep(1700, .14); setText('bb6t', 'EVENT', '#ffd25a'); caption('[블랙박스: 삑 — 이벤트 영상 보호]', 3400);
      await say('손님', '방금 그거 뭡니까.');
      await say('태수', '와이퍼 속도 줄인 겁니다. 비가 그쳐 가서요.');
      await say('', '남자는 대답하지 않는다.');
    } else {
      const D = $id('pk6d'); if (D) D.setAttribute('opacity', .38);
      await say('', '시키는 대로 어두운 구석에 차를 붙인다. CCTV 불빛이 닿지 않는 곳.');
      await say('태수', '빨리 내려 주고, 빨리 잊자.', 'inner');
    }
    setMoving(false);
    await say('', '남자가 앞좌석 사이로 손을 뻗어, 조수석에 만 원짜리 한 장을 툭 놓는다.');
    await say('손님', '수고하셨습니다. 차는 역 주차장에 넣어 두세요. 열쇠는 콘솔에.');
    await say('태수', '네? 차를 두고 가세요?');
    SND.rainOpen(true); SND.door(); caption('[뒷문 · 트렁크 여닫는 소리]'); setTimeout(() => { SND.door(); SND.rainOpen(false); }, 1300);
    await say('', '남자는 대답 없이 내린다. 트렁크가 열렸다 닫힌다.');
    await walk('sm6', i === 0 ? [1060, 540] : [520, 540], [800, 478], 3200, 1.1, .5);
    await say('', '작은 캐리어 하나. 남자는 한 번도 돌아보지 않는다.');
    await walk('sm6', [800, 478], [800, 470], 700, .5, .42);
    hide('sm6');
    await say('', '회색 코트 자락이 자동문 너머로 사라진다.');
    return 'ending';
  },
  async ending(){
    const f = G.state.flags;
    if (!$id('car6')){ enterCar('station', Object.assign({ clock:'23:20 · 비 가늘어짐', radio:true, park:f.ev6 ? 'lit' : 'dark', ev:f.ev6 }, AFTER, { navT:'목적지 부근입니다' })); await black(false, 800); }
    await say('', '조수석의 만 원짜리를 집는다. 그 아래, 바닥에 접힌 종이 조각 하나.');
    showDlg(false);
    await memoPanel();
    clue('c6_memo');
    await say('태수', '7402. 마지막 단계… 24시 스터디카페?', 'inner');
    await say('태수', '공항 간다던 사람이, 마지막은 스터디카페라고?', 'inner');
    await say('', '역 주차장 맨 끝 칸. 남의 차를 세우고 시동을 끈다.');
    loopStop('eng', 1.5); loopStop('wipe', .8); const s = $id('car6'); if (s) s.classList.add('stopw'); setMoving(false);
    await say('', '와이퍼가 멈춘다. 앞유리에 빗방울이 하나둘 다시 앉는다.');
    await say('태수', '경찰에 말해? 뭐라고. 손님이 오른손잡이였다고?', 'inner');
    await say('', '강태수는 종이를 지갑에 끼웠다. 다음 콜 알림이 울렸다.');
    await notif('대리 콜', '새 콜이 들어왔습니다 — 수락하시겠습니까?', '대');
    showDlg(false);
    await black(true, 2200);
    stopAllLoops(2.5); bgm(null); FX.rainRect = null; setClock('');
    await motif(6);
    await card('제 6 장 끝', '강태수의 밤', '검정 세단 · 공항철도역 앞');
    return 'end';
  },
  async end(){
    showDlg(false); setScene(''); await black(true, 10);
    await chapterEnd(6, G.state.flags.ev6 ? 'CCTV 정면에 차를 대고 블랙박스 영상을 보호해 두었다' : '남기지 않았다');
    return null;
  },
};

window.CH6 = { no:6, title:'백미러 너머의 손님', first:'intro', secs, CLUES };
})();
