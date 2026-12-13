'use strict';
/* 최종장 「오전 8시 40분, 멈춰 선 시계」 — 서윤재, 세현캐피탈 14층 대회의실, 다음 날 08:40 */
(function(){
const CLUES = {
  f_receipt: { t:'20:50 입실 영수증', d:'코트 주머니에 들어 있던 새벽서재 스터디카페 종이 영수증. 어젯밤 8시 50분부터 그곳에 있었다는 증거.' },
  f_plan:    { t:'여섯 시간의 설계도', d:'18:20부터 00:20까지. 일곱 곳의 밤은 모두 같은 밤, 한 사람을 노린 하나의 공작이었다.' },
};
const F = () => G.state.flags;
const ct = (ch, id, fb) => { const c = window['CH' + ch] && window['CH' + ch].CLUES && window['CH' + ch].CLUES[id]; return c ? c.t : fb; };

/* ───────── 일곱 밤 (시간순) ───────── */
const NIGHTS = [
  { no:4, place:'빛결 사진관', who:'박정호', tm:'18:20 · 흐림' },
  { no:2, place:'야간 고객센터', who:'이수민', tm:'19:15 · 빗방울' },
  { no:1, place:'하얀밤 빨래방', who:'최미란', tm:'20:10 · 장대비' },
  { no:3, place:'청운아파트 경비실', who:'오성철', tm:'21:05 · 폭우' },
  { no:5, place:'지하철 물품보관함', who:'정하늘', tm:'21:15 · 폭우' },
  { no:6, place:'심야 대리운전', who:'강태수', tm:'22:30 · 비 가늘어짐' },
  { no:7, place:'새벽서재 스터디카페', who:'한지아', tm:'23:40 · 비 그침, 안개' },
];
const night = no => NIGHTS.find(n => n.no === no);

/* ───────── 차민석의 증거 여섯 ───────── */
const CLAIMS = [
  { scr:['증거 1 · 본사 후문 게이트', '어젯밤 22:58 안면인식 통과 — 서윤재'], ch:4,
    say:['어젯밤 10시 58분. 본사 후문 게이트가 자네 얼굴을 알아봤어.', '안면인식은 거짓말을 못 해.'],
    opts:[['c4_clack','틴케이스 소리'],['c4_angles','각도별 얼굴 보정 요청'],['c4_cloud','비 오기 전 하늘'],['c4_call','유리창 밖 통화']], ok:['c4_angles'],
    rebut:[['서윤재','그 사진관에 누군가 제 사진을 맡겼습니다. 멀리서 몰래 찍은 사진들이요.'], ['서윤재','정면, 좌우 15도, 눈을 감는 순간까지. 초상화가 아니라 얼굴 인식을 속이는 자료를 주문한 겁니다.'], ['조사관','…게이트 기록만으로 본인이라 단정할 수는 없겠군요.']],
    pov:'photo' },
  { scr:['증거 2 · 이체 승인 녹취', '「본인 서윤재는 38억 원 이체에 동의합니다」'], ch:2,
    say:['그리고 이 목소리. 38억 이체 승인 전화야.', '자네 목소리 맞지?'],
    opts:[['c2_rain','창밖의 첫 빗방울'],['c2_7402','고객 번호 뒷자리'],['c2_split','쪼개진 확인 문장'],['c2_clockwork','스쳐 간 폴더 이름']], ok:['c2_split','c2_voice','c2_offteam'],
    rebut:[['서윤재','제 목소리는 맞습니다. 하지만 저는 저 문장을 말한 적이 없어요.'], ['서윤재','어젯밤 명의도용 문자를 받고 고객센터에 전화했습니다. 상담원이 읽어 달라던 확인 문장들… 그 말을 한 마디씩 잘라 붙인 겁니다.'], ['조사관','녹취의 이음매를 감정하겠습니다. 지시를 내린 팀장 계정도 확인하죠.']],
    pov:'voice' },
  { scr:['증거 3 · 소지품', '코트 주머니의 대포폰, 「오늘 밤 11시. 공항에서.」'], ch:1,
    say:['오늘 아침 자네 코트 주머니에서 나온 거야. 대포폰. 그리고 공항에서 만나자는 쪽지.', '누구랑 만나기로 했나?'],
    opts:[['clack','딸깍 소리'],['airport','공항 메모'],['rain','벽시계 8시 12분'],['thread','두 번째 단추의 남색 실']], ok:['thread','swap','watch'],
    rebut:[['서윤재','이 코트를 보십시오. 두 번째 단추가 검은 실입니다.'], ['서윤재','제 코트는 단추가 떨어져서 제가 직접 남색 실로 꿰맸어요. 어젯밤 빨래방에서 누군가 제 코트를 똑같은 코트로 바꿔 입고 갔습니다.'], ['서윤재','이 대포폰은 그 사람 코트에 들어 있던 겁니다. 빨래방 CCTV에 다 찍혀 있을 거예요.'], ['조사관','빨래방 영상을 확보하겠습니다.']],
    pov:'coat' },
  { scr:['증거 4 · 청운아파트 출입 기록', '104동 702호 — 21:18 세대 내부에서 외출'], ch:3,
    say:['밤 9시 18분, 자네 집에서 나간 기록이야.', '그 뒤로 자네 차도 사라졌지.'],
    opts:[['c3_car','주차장의 702호 차'],['c3_loop','되풀이되는 인터폰 목소리'],['c3_dark','21:17:04, 3초 정전'],['c3_umbrella','노란 우산의 로고']], ok:['c3_dark','c3_umbrella','c3_log'],
    rebut:[['서윤재','그 기록, 단지 전체가 3초 동안 정전된 바로 다음에 생겼습니다.'], ['서윤재','들어간 기록은 없는데 나간 기록만 있어요. 그 직전에 노란 우산을 쓴 남자가 1층 현관에 서 있었고요.'], ['조사관','경비실 CCTV 원본을 요청하겠습니다.']],
    pov:'dark' },
  { scr:['증거 5 · 송금 기록', '21:27 지하철역 ATM → 차명 계좌 500,000원'], ch:5,
    say:['9시 27분, 지하철역 ATM에서 50만 원.', '받은 쪽은 도피 자금 통장이고. 공범한테 보낸 거지?'],
    opts:[['c5_receipt','「윤재 형」 쪽지'],['c5_7402','연락처 뒷자리'],['c5_dark','역 조명 3초'],['c5_chat','심부름 채팅 기록']], ok:['c5_chat','c5_umbrella','c5_clack'],
    rebut:[['서윤재','그 돈은 제 손으로 보낸 게 아닙니다.'], ['서윤재','중고거래 앱으로 심부름할 사람을 불러서 시킨 거예요. 보관함에서 꺼내 입금만 해 달라고. 그 대화가 남아 있을 겁니다.'], ['조사관','받은 사람이 아니라 보낸 손이 달랐다… 앱 회사에 기록을 요청하죠.']],
    pov:'atm' },
  { scr:['증거 6 · 도주 경로', '23:20 공항철도역 — 서윤재 차량에서 하차'], ch:6,
    say:['마지막이야. 자네 차로 본사를 들렀다가 공항철도역에서 내렸어.', '캐리어까지 끌고. 도망치려던 거지.'],
    opts:[['c6_news','23시 라디오 뉴스'],['c6_route','내비 경유지'],['c6_watch','실금 없는 왼손목 시계'],['c6_pouch','「내부감사 원본」 파우치']], ok:['c6_watch','c6_hand','c6_thread','c6_face'],
    rebut:[['서윤재','그 차에 탄 사람은 휴대폰을 오른손으로만 썼고, 시계는 왼손목에 있었습니다. 유리도 깨끗했고요.'], ['','서윤재가 오른손목을 들어 보인다. 은색 시계, 유리 4시 방향에 가는 실금.'], ['서윤재','저는 왼손잡이입니다. 그리고 그 사람이 입은 코트의 두 번째 단추는 남색 실이었을 겁니다. 제 코트니까요.'], ['조사관','…대리운전 기사의 블랙박스를 찾겠습니다.']],
    pov:'airport' },
];

/* ───────── 그림 ───────── */
function room(){
  const sky = '<linearGradient id="fsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ea6b8"/><stop offset=".65" stop-color="#d6d4c8"/><stop offset="1" stop-color="#efdcb4"/></linearGradient>';
  const town = [[900,470,60,90],[960,430,50,130],[1010,455,80,105],[1090,400,46,160],[1136,440,70,120],[1206,380,60,180],[1266,450,90,110],[1356,420,54,140],[1410,460,80,100],[1490,395,60,165],[1550,440,60,120]]
    .map(([x,y,w,h]) => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#6c7c88" opacity=".55"/>').join('');
  const blinds = Array.from({ length:9 }, (_, i) => '<rect x="900" y="'+(66+i*15)+'" width="700" height="7" fill="#c9cdcf" opacity=".5"/>').join('');
  const ticks = [0,30,60,90,120,150,180,210,240,270,300,330].map(a => '<line x1="800" y1="58" x2="800" y2="64" stroke="#333" stroke-width="3" transform="rotate('+a+' 800 92)"/>').join('');
  return '<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs>' + sky
    + '<linearGradient id="fwall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#20262c"/><stop offset="1" stop-color="#14181c"/></linearGradient>'
    + '<linearGradient id="ftbl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c211a"/><stop offset="1" stop-color="#4a362a"/></linearGradient>'
    + '<linearGradient id="fshaft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1d0" stop-opacity=".22"/><stop offset="1" stop-color="#fff1d0" stop-opacity="0"/></linearGradient>'
    + '<linearGradient id="fscr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#10202e"/><stop offset="1" stop-color="#0a121a"/></linearGradient>'
    + '<linearGradient id="fsleeve" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5d646b"/><stop offset="1" stop-color="#7a8188"/></linearGradient>'
    + '<filter id="fsoft"><feGaussianBlur stdDeviation="10"/></filter><filter id="fglow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="16"/></filter>'
    + '</defs>'
    + '<rect width="1600" height="900" fill="url(#fwall)"/>'
    // 창: 갠 아침
    + '<rect x="900" y="60" width="700" height="500" fill="url(#fsky)"/>' + town + blinds
    + '<rect x="900" y="60" width="700" height="500" fill="none" stroke="#2a3036" stroke-width="8"/><rect x="1128" y="60" width="10" height="500" fill="#2a3036"/><rect x="1362" y="60" width="10" height="500" fill="#2a3036"/>'
    + '<polygon points="900,560 1600,560 1600,900 1100,900" fill="url(#fshaft)"/>'
    // 벽시계 8:40
    + '<g id="fclock"><circle cx="800" cy="92" r="38" fill="#e8ecee" stroke="#1d2328" stroke-width="5"/>' + ticks
    + '<line x1="800" y1="92" x2="800" y2="70" stroke="#111" stroke-width="5" stroke-linecap="round" transform="rotate(260 800 92)"/>'
    + '<line id="fmin" x1="800" y1="92" x2="800" y2="62" stroke="#111" stroke-width="3" stroke-linecap="round" transform="rotate(240 800 92)"/>'
    + '<line id="fsec" x1="800" y1="100" x2="800" y2="60" stroke="#c0392b" stroke-width="1.5" style="transform-origin:800px 92px"/><circle cx="800" cy="92" r="3" fill="#111"/></g>'
    // 대형 화면
    + '<rect x="100" y="110" width="660" height="380" rx="6" fill="#07090b" stroke="#2a3036" stroke-width="6"/>'
    + '<rect x="114" y="124" width="632" height="352" fill="url(#fscr)"/><ellipse cx="430" cy="300" rx="300" ry="160" fill="#5d8fb8" opacity=".08" filter="url(#fglow)"/>'
    + '<text x="136" y="160" fill="#d9c27a" font-size="18" font-family="sans-serif" letter-spacing="3">세현캐피탈 · 내부 조사 자료</text>'
    + '<text id="scrT" x="430" y="285" fill="#e9eef2" font-size="34" font-family="Noto Serif KR,serif" font-weight="700" text-anchor="middle"></text>'
    + '<text id="scrS" x="430" y="335" fill="#9fb3c2" font-size="21" font-family="sans-serif" text-anchor="middle"></text>'
    + '<rect id="scrStamp" x="520" y="380" width="200" height="56" rx="6" fill="none" stroke="#ff4a4a" stroke-width="4" opacity="0" transform="rotate(-8 620 408)"/>'
    + '<text id="scrStampT" x="620" y="418" fill="#ff4a4a" font-size="28" font-weight="900" text-anchor="middle" font-family="sans-serif" opacity="0" transform="rotate(-8 620 408)">반박됨</text>'
    // 탁자
    + '<polygon points="230,900 1370,900 1060,540 540,540" fill="url(#ftbl)"/><polygon points="540,540 1060,540 1066,548 534,548" fill="#5e4636"/>'
    + '<rect x="700" y="610" width="120" height="80" fill="#e8e4da" transform="rotate(-6 760 650)" opacity=".85"/><rect x="900" y="590" width="100" height="70" fill="#e8e4da" transform="rotate(8 950 625)" opacity=".7"/>'
    // 조사관 둘 (오른쪽, 창 앞 역광 실루엣)
    + '<g fill="#0e1114"><path d="M1130 560 Q1128 470 1170 450 Q1212 470 1210 560z"/><circle cx="1170" cy="420" r="30"/>'
    + '<path d="M1260 600 Q1258 500 1304 478 Q1350 500 1348 600z"/><circle cx="1304" cy="446" r="32"/></g>'
    // 차민석 (화면 옆에 선 옆모습, 오른팔로 화면을 가리킴)
    + '<g id="cha"><ellipse cx="870" cy="700" rx="70" ry="12" fill="#000" opacity=".4"/>'
    + '<path d="M842 700 L846 560 L894 560 L898 700 L880 700 L872 600 L866 600 L860 700z" fill="#151a22"/>'
    + '<path d="M828 570 Q822 450 846 410 Q870 396 894 410 Q912 450 908 570z" fill="#1c2433"/>'
    + '<path d="M862 412 L870 470 L878 412z" fill="#d9dde0"/><path d="M868 418 L872 470 L876 418z" fill="#6b1f2a"/>'
    + '<circle cx="870" cy="378" r="28" fill="#0f1317"/><path d="M846 366 Q870 340 896 366 Q884 354 870 352 Q856 354 846 366z" fill="#4a4d52"/>'
    + '<path id="chaArm" d="M850 430 Q800 420 770 380" stroke="#1c2433" stroke-width="22" fill="none" stroke-linecap="round"/>'
    + '<g id="chaWatch" transform="translate(782 392)"><circle r="9" fill="#c9a24a"/><circle r="6.5" fill="#1d4a34"/></g><circle cx="766" cy="374" r="10" fill="#b48c70"/></g>'
    // 내 손 (앞쪽): 왼손 펜, 오른손목 실금 시계
    + '<g><path d="M380 900 Q420 790 520 760 L560 800 Q470 830 450 900z" fill="url(#fsleeve)"/><ellipse cx="545" cy="770" rx="40" ry="26" fill="#c49c80"/>'
    + '<path d="M560 760 L640 720" stroke="#1b1e22" stroke-width="7" stroke-linecap="round"/>'
    + '<path d="M1220 900 Q1180 790 1080 760 L1040 800 Q1130 830 1150 900z" fill="url(#fsleeve)"/><ellipse cx="1055" cy="772" rx="40" ry="26" fill="#c49c80"/>'
    + '<g transform="translate(1092 786)"><rect x="-24" y="-7" width="48" height="14" rx="5" fill="#2a2d31"/><circle r="15" fill="#cfd5d9" stroke="#80878d" stroke-width="2.5"/><circle r="11.5" fill="#f2f2ee"/>'
    + '<path d="M4 5 L9 8 L7 10 L11 12" stroke="#556" stroke-width="1.2" fill="none"/></g></g>'
    + '</svg>';
}
function setScreen(t, s, stamp){
  const T = document.getElementById('scrT'), S = document.getElementById('scrS'); if (!T) return;
  T.textContent = t || ''; S.textContent = s || '';
  ['scrStamp','scrStampT'].forEach(id => { const e = document.getElementById(id); e.style.transition = 'opacity .4s'; e.setAttribute('opacity', stamp ? '1' : '0'); });
}
// 다른 쪽 시점: 그림 한 장 + 두세 줄
const POV = {
  photo:{ tm:'19:13', lines:['사진관 유리문 밖. 짙은 정장의 남자가 전화를 건다. 「…안면인식 통과할 해상도 나왔습니다. 다음 단계 넘어가시죠.」', '빗방울이 진열창 금박 글자에 앉기 시작한다. 남자는 전화를 끊고 빗속으로 걸어간다.'] },
  voice:{ tm:'19:31', lines:['불 꺼진 방, 노트북 화면에 잘린 소리 조각들이 한 줄로 붙는다.', '폴더 이름은 CLOCKWORK. 박팀장의 계정은 그 뒤로 다시 접속되지 않았다.'] },
  coat:{ tm:'20:09', lines:['빗속의 은색 차. 모자 쓴 남자가 뒷문을 열고 코트 주머니를 턴다. 출입증, 아파트 카드키, USB.', '운전석에서 누군가 작게 말한다. 「두 번째 단추는 신경 쓰지 마. 아무도 안 봐.」'] },
  dark:{ tm:'21:17:04', lines:['3초. 노란 우산은 그 어둠을 기다리지 않았다. 그저 그 틈을 썼다.', '702호 출입 기록에 한 줄이 원격으로 더해졌다. 「21:18 외출」.'] },
  atm:{ tm:'21:27', lines:['에스컬레이터 뒤 기둥. 노란 우산을 든 남자가 파란 우산의 청년을 지켜본다.', '남의 손으로 보낸 돈은 남의 이름으로 남는다. 딸깍.'] },
  airport:{ tm:'23:21', lines:['공항철도역 CCTV 아래에서, 모자 쓴 남자가 일부러 고개를 든다.', '서윤재의 코트, 서윤재의 차, 서윤재의 출입증. 다만 시계를 찬 손목이 반대였다.'] },
};
function povSvg(kind){
  const rain = (n, op=.35) => Array.from({ length:n }, (_, i) => { const x = (i*137) % 1600, y = (i*271) % 900; return '<line x1="'+x+'" y1="'+y+'" x2="'+(x-8)+'" y2="'+(y+34)+'" stroke="#a9c4dc" stroke-width="2" opacity="'+op+'"/>'; }).join('');
  // 뒷모습 실루엣. cap=모자, umb=노란 우산, phone=귀에 댄 휴대폰
  const man = (x, y, s, col, o={}) => '<g transform="translate('+x+' '+y+') scale('+s+')"><ellipse cx="0" cy="0" rx="44" ry="9" fill="#000" opacity=".45"/>'
    + '<path d="M-22 0 L-18 -92 L18 -92 L22 0 L8 0 L3 -66 L-3 -66 L-8 0z" fill="#0c0f12"/>'
    + '<path d="M-42 -76 Q-46 -160 -34 -188 Q0 -206 34 -188 Q46 -160 42 -76z" fill="'+col+'"/><path d="M-34 -188 Q0 -200 34 -188" stroke="#fff" stroke-opacity=".08" stroke-width="4" fill="none"/>'
    + '<circle cx="0" cy="-214" r="22" fill="#0a0c0e"/>'
    + (o.cap ? '<path d="M-24 -222 Q0 -246 24 -222 L30 -216 L-30 -216z" fill="#050607"/>' : '')
    + (o.phone ? '<path d="M30 -180 Q54 -200 26 -222" stroke="'+col+'" stroke-width="15" fill="none" stroke-linecap="round"/><rect x="18" y="-234" width="10" height="20" rx="2" fill="#9fd0ff" opacity=".8"/>' : '')
    + (o.cumb ? '<path d="M-6 -150 L10 -20" stroke="'+o.cumb+'" stroke-width="12" stroke-linecap="round"/><path d="M-6 -150 q-2 -14 10 -16" stroke="#3a3326" stroke-width="4" fill="none"/>' : '')
    + (o.umb ? '<path d="M-120 -250 Q0 -340 120 -250 Q90 -262 60 -250 Q30 -262 0 -250 Q-30 -262 -60 -250 Q-90 -262 -120 -250z" fill="#e8c547"/><path d="M0 -300 L0 -150" stroke="#3a3326" stroke-width="5"/><path d="M0 -150 q0 14 -12 14" stroke="#3a3326" stroke-width="5" fill="none"/>' : '')
    + '</g>';
  const defs = '<defs><radialGradient id="pvV" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".8"/></radialGradient>'
    + '<filter id="pvG" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22"/></filter><filter id="pvB"><feGaussianBlur stdDeviation="3"/></filter>'
    + '<linearGradient id="pvWarm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd9a0"/><stop offset="1" stop-color="#b9824a"/></linearGradient>'
    + '<linearGradient id="pvWet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c252e"/><stop offset="1" stop-color="#0a0e12"/></linearGradient></defs>';
  const bg = {
    photo:'<rect width="1600" height="900" fill="#14171c"/><rect y="700" width="1600" height="200" fill="url(#pvWet)"/>'
      + '<rect x="240" y="110" width="760" height="590" fill="#0d0f12"/><rect x="260" y="250" width="720" height="450" fill="url(#pvWarm)" opacity=".55"/><rect x="260" y="250" width="720" height="450" fill="#ffd9a0" opacity=".2" filter="url(#pvG)"/>'
      + '<rect x="300" y="300" width="160" height="210" fill="#2a2016" opacity=".6"/><rect x="500" y="320" width="120" height="160" fill="#2a2016" opacity=".5"/><rect x="760" y="300" width="160" height="400" fill="#3a2a1a" opacity=".55"/>'
      + '<rect x="260" y="130" width="720" height="100" fill="#1d1a16"/><text x="620" y="200" fill="#f2d49a" font-size="58" text-anchor="middle" font-family="Noto Serif KR,serif" font-weight="700">빛결 사진관</text>'
      + '<ellipse cx="620" cy="790" rx="380" ry="40" fill="#ffd9a0" opacity=".16" filter="url(#pvB)"/>' + rain(26, .25) + man(1180, 780, 1.6, '#1b2230', { phone:true })
      + '<g transform="translate(1110 560) rotate(-12)"><rect x="-24" y="-12" width="48" height="26" rx="6" fill="#c8cdd2"/><rect x="-24" y="-20" width="48" height="10" rx="4" fill="#eef1f4"/><circle cx="10" cy="-22" r="3" fill="#a9c4dc"/></g>',
    voice:'<rect width="1600" height="900" fill="#05070a"/><ellipse cx="800" cy="450" rx="560" ry="300" fill="#2a6a9a" opacity=".25" filter="url(#pvG)"/>'
      + '<path d="M380 690 L1220 690 L1300 760 L300 760z" fill="#14191f"/><rect x="420" y="200" width="760" height="470" rx="12" fill="#0b131c" stroke="#26313c" stroke-width="8"/>'
      + Array.from({ length:70 }, (_, i) => { const h = 10 + Math.abs(Math.sin(i*1.7)*Math.cos(i*.37))*170; return '<rect x="'+(456+i*10)+'" y="'+(450-h/2)+'" width="6" height="'+h+'" rx="2" fill="'+(i%11 === 0 ? '#ff4a4a' : '#5fb0e8')+'" opacity=".85"/>'; }).join('')
      + [566,676,786,896,1006].map(x => '<line x1="'+x+'" y1="300" x2="'+x+'" y2="600" stroke="#ff4a4a" stroke-dasharray="6 6" opacity=".6"/>').join('')
      + '<rect x="450" y="225" width="230" height="44" rx="4" fill="#d9c27a"/><text x="565" y="256" fill="#111" font-size="24" text-anchor="middle" font-family="monospace" font-weight="700">CLOCKWORK</text>'
      + '<text x="800" y="640" fill="#9fd0ff" font-size="22" text-anchor="middle" font-family="sans-serif">본인 · 서윤재는 · 38억 원 · 이체에 · 동의합니다</text>'
      + '<path d="M1240 900 Q1260 760 1180 700 L1120 720 Q1170 780 1150 900z" fill="#1c222a"/>',
    coat:'<rect width="1600" height="900" fill="#081019"/><rect y="640" width="1600" height="260" fill="url(#pvWet)"/>'
      + [[120,300,30,'#ffb46a'],[260,260,18,'#ff7a6a'],[1380,280,26,'#7ab8ff'],[1480,330,20,'#ffd38a']].map(([x,y,r,c]) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" opacity=".5" filter="url(#pvB)"/>').join('')
      + '<path d="M300 700 Q330 590 420 575 L560 520 Q680 500 820 512 L960 575 Q1010 590 1014 650 L1014 710 L300 710z" fill="#8a96a2"/><path d="M300 690 L1014 690" stroke="#c7d0d8" stroke-width="4"/>'
      + '<path d="M450 575 L570 532 Q680 516 800 528 L880 575z" fill="#141c24"/><ellipse cx="300" cy="640" rx="16" ry="11" fill="#fff6dd"/><ellipse cx="200" cy="650" rx="140" ry="30" fill="#fff2c8" opacity=".25" filter="url(#pvG)"/>'
      + '<circle cx="420" cy="716" r="46" fill="#060708"/><circle cx="880" cy="716" r="46" fill="#060708"/><ellipse cx="660" cy="800" rx="420" ry="26" fill="#c7d0d8" opacity=".08"/>'
      + man(1110, 770, 1.4, '#5b6168', { cap:true }) + '<circle cx="1112" cy="560" r="6" fill="#22397e" stroke="#9fb3ff" stroke-width="1.5"/>' + rain(110),
    dark:'<rect width="1600" height="900" fill="#020304"/><path d="M0 900 L560 360 L1040 360 L1600 900z" fill="#06090c"/>'
      + Array.from({ length:7 }, (_, i) => '<rect x="'+(600+i*60)+'" y="380" width="30" height="40" fill="#0c1218"/>').join('')
      + man(800, 820, 1.5, '#2a2f35', { cumb:'#e8c547' }) + '<text x="878" y="672" fill="#e8c547" font-size="18" font-family="sans-serif" opacity=".7">세ㅎ</text>'
      + '<rect x="660" y="100" width="280" height="80" rx="8" fill="#0a0c0e" stroke="#ff4a4a" stroke-opacity=".4"/><text x="800" y="155" fill="#ff4a4a" font-size="44" text-anchor="middle" font-family="monospace">21:17:04</text>' + rain(40, .15),
    atm:'<rect width="1600" height="900" fill="#0f1317"/><rect width="1600" height="120" fill="#cfe9ff" opacity=".06"/><rect y="640" width="1600" height="260" fill="#1a2026"/><ellipse cx="1100" cy="700" rx="300" ry="30" fill="#5fb0e8" opacity=".12" filter="url(#pvB)"/>'
      + '<path d="M420 640 L700 200 L780 200 L500 640z" fill="#1c2329"/><path d="M430 640 L710 200" stroke="#3a4650" stroke-width="6"/>'
      + '<rect x="160" y="140" width="140" height="620" fill="#262d33"/><rect x="160" y="140" width="14" height="620" fill="#3a434a"/>'
      + man(330, 770, 1.3, '#1b2230', { cumb:'#e8c547' })
      + '<rect x="980" y="290" width="240" height="380" rx="10" fill="#3a4148"/><rect x="1010" y="330" width="180" height="120" fill="#5fb0e8" opacity=".55"/><circle cx="1100" cy="250" r="34" fill="#9aa7b1" opacity=".6"/><circle cx="1100" cy="250" r="28" fill="#1b2230" opacity=".7"/>'
      + man(1100, 790, 1.1, '#3a5578', { cumb:'#3d7fd6' }),
    airport:'<rect width="1600" height="900" fill="#0b1015"/><rect x="0" y="110" width="1600" height="100" fill="#14263a"/><rect x="0" y="110" width="1600" height="100" fill="#5fb0e8" opacity=".15" filter="url(#pvG)"/>'
      + '<text x="800" y="178" fill="#e6f2fb" font-size="46" text-anchor="middle" font-family="sans-serif" font-weight="700">공항철도  AIRPORT RAILROAD</text>'
      + '<rect x="0" y="690" width="1600" height="210" fill="#161c22"/>' + [0,1,2,3,4,5,6,7,8].map(i => '<rect x="'+(i*200+40)+'" y="250" width="120" height="440" fill="#0f151b"/>').join('')
      + '<g transform="translate(1430 250)"><rect x="-30" y="-14" width="60" height="28" rx="6" fill="#2a3036"/><circle cx="-14" cy="0" r="8" fill="#0a0c0e"/><circle cx="20" cy="-4" r="4" fill="#ff3030"/></g>'
      + man(800, 790, 1.6, '#5b6168', { cap:true }) + '<circle cx="802" cy="530" r="7" fill="#22397e" stroke="#9fb3ff" stroke-width="1.5"/>'
      + '<rect x="880" y="640" width="96" height="140" rx="12" fill="#2a2f35"/><path d="M900 640 L900 600 L956 600 L956 640" stroke="#555c63" stroke-width="6" fill="none"/>',
  };
  return '<svg viewBox="0 0 1600 900" xmlns="http://www.w3.org/2000/svg" style="width:100%;display:block;border-radius:8px;max-height:calc(100dvh - 210px)">' + defs + bg[kind] + '<rect width="1600" height="900" fill="url(#pvV)"/></svg>';
}
function povPanel(kind){
  return new Promise(res => {
    const P = POV[kind], box = document.createElement('div'); box.className = 'tab';
    box.innerHTML = '<div style="color:#d9c27a;letter-spacing:.2em;font-size:clamp(12px,1.3cqw,16px)">그날 밤, 다른 쪽에서 · <span></span></div>' + povSvg(kind)
      + '<div class="pl" style="color:#cfd8de;font-size:clamp(14px,1.5cqw,19px);line-height:1.6"></div><div style="display:flex;justify-content:flex-end"><button type="button" class="choice act" style="flex:0 0 auto">계속</button></div>';
    box.querySelector('span').textContent = P.tm;
    P.lines.forEach(l => { const p = document.createElement('p'); p.style.margin = '.2em 0'; p.textContent = l; box.querySelector('.pl').appendChild(p); });
    const close = panel(box); const b = box.querySelector('button');
    b.onclick = () => { close(); res(); }; b.focus({ preventScroll:true });
  });
}

/* ───────── 1단계: 시간선 맞추기 ───────── */
function timelinePanel(){
  return new Promise(res => {
    const box = document.createElement('div'); box.className = 'tab wide';
    box.innerHTML = '<div id="tlMsg" style="color:#cfd8de;font-size:clamp(14px,1.5cqw,19px)">조사관이 건넨 태블릿에 일곱 곳의 기록이 떠 있다. <b style="color:#d9c27a">이른 시각부터 차례로</b> 누르세요.</div>'
      + '<div id="tlCards" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px"></div>'
      + '<div id="tlLine" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(6em,1fr));gap:4px;position:relative;word-break:keep-all;padding-top:6px"></div>'
      + '<div style="display:flex;justify-content:flex-end"><button type="button" id="tlDone" class="choice act" style="flex:0 0 auto" hidden>태블릿을 들여다본다</button></div>';
    const close = panel(box), cards = box.querySelector('#tlCards'), line = box.querySelector('#tlLine'), msg = box.querySelector('#tlMsg');
    for (let i = 0; i < 7; i++){ const s = document.createElement('div'); s.style.cssText = 'border:1px dashed rgba(255,255,255,.2);border-radius:6px;min-height:44px;font-size:clamp(11px,1.1cqw,14px);color:#d9c27a;display:grid;place-items:center;text-align:center;padding:2px'; s.textContent = i + 1; line.appendChild(s); }
    const order = [3, 6, 0, 5, 2, 4, 1]; let next = 0, miss = 0;
    order.forEach(k => { const n = NIGHTS[k], b = document.createElement('button'); b.type = 'button'; b.className = 'choice'; b.style.minHeight = '64px';
      b.innerHTML = '<b style="display:block;font-family:var(--serif)"></b><small style="color:#9aa7b1"></small><br><small style="color:#d9c27a"></small>';
      b.querySelector('b').textContent = n.place; b.querySelectorAll('small')[0].textContent = n.who + ' · ' + n.no + '장'; b.querySelectorAll('small')[1].textContent = n.tm;
      b.onclick = () => {
        if (k !== next){ miss++; msg.textContent = miss < 2 ? '그보다 이른 기록이 있다. 시각과 날씨를 다시 보자.' : '도움말: 비가 오기 전 → 빗방울 → 장대비 → 폭우 → 가늘어짐 → 그침. 시각이 가장 이른 것부터.'; if (A.ctx) SND.tick(A.ctx.currentTime, 600, .2); return; }
        const slot = line.children[next]; slot.textContent = n.tm.split(' · ')[0] + ' ' + n.place; slot.style.border = '1px solid #ff4a4a'; slot.style.background = 'rgba(255,74,74,.08)';
        b.disabled = true; b.style.opacity = '.3'; if (A.ctx) SND.tick(A.ctx.currentTime, 2600, .3); next++;
        msg.textContent = next < 7 ? '그다음은?' : '18:20부터 00:20까지. 여섯 시간. 하나의 밤.';
        if (next === 7){ cards.style.display = 'none'; /* 휴대폰에서 단추가 화면 안에 들도록 */ line.style.boxShadow = '0 -3px 0 #ff4a4a inset'; const d = box.querySelector('#tlDone'); d.hidden = false; d.focus({ preventScroll:true }); }
      };
      cards.appendChild(b); });
    cards.firstChild.focus({ preventScroll:true });
    box.querySelector('#tlDone').onclick = () => { close(); res(); };
  });
}

/* ───────── 2단계: 반박 (장 고르기 → 단서 고르기) ───────── */
function rebutPanel(C, i){
  return new Promise(res => {
    const box = document.createElement('div'); box.className = 'tab wide';
    box.innerHTML = '<div style="color:#9aa7b1;font-size:clamp(12px,1.3cqw,16px)"></div><div id="rbMsg" style="color:#cfd8de;font-size:clamp(14px,1.5cqw,19px);min-height:1.5em"></div>'
      + '<div id="rbBox" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px"></div>';
    box.firstChild.textContent = '반박 ' + (i + 1) + ' / 6 — ' + C.scr[0] + ' · 틀린 반박 ' + (F().fw || 0) + ' / 3';
    const close = panel(box), msg = box.querySelector('#rbMsg'), grid = box.querySelector('#rbBox');
    const btn = (html, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'choice'; b.innerHTML = html; b.onclick = fn; grid.appendChild(b); return b; };
    function stepNight(){
      msg.textContent = '어느 곳의 기록으로 반박할까?'; grid.innerHTML = '';
      NIGHTS.slice().sort((a, b) => a.no - b.no).forEach(n => { const b = btn('<b style="font-family:var(--serif)"></b><br><small style="color:#9aa7b1"></small>', () => {
        if (n.no !== C.ch){ msg.textContent = '「' + n.place + '」의 기록은 이 증거와 관계가 없어 보인다. 무엇이 찍힌 증거인지 다시 보자.'; return; }
        stepClue(n); });
        b.querySelector('b').textContent = n.place; b.querySelector('small').textContent = n.no + '장 · ' + n.who; });
      grid.firstChild.focus({ preventScroll:true });
    }
    function stepClue(n){
      msg.textContent = '「' + n.place + '」 — 무엇을 짚을까?'; grid.innerHTML = '';
      C.opts.forEach(([id, fb]) => btn('', () => {
        if (C.ok.includes(id)){ close(); res(true); return; }
        F().fw = (F().fw || 0) + 1; save();
        box.firstChild.textContent = '반박 ' + (i + 1) + ' / 6 — ' + C.scr[0] + ' · 틀린 반박 ' + F().fw + ' / 3';
        if (F().fw >= 3){ close(); res(false); return; }
        msg.textContent = '조사관: 「그 기록으로는 이 증거를 깰 수 없습니다.」' + (F().fw === 2 ? ' — 한 번 더 틀리면 끝이다.' : '');
        if (A.ctx) SND.tick(A.ctx.currentTime, 500, .3);
      }).textContent = ct(C.ch, id, fb));
      btn('← 다른 곳의 기록', stepNight).style.opacity = '.75';
      grid.firstChild.focus({ preventScroll:true });
    }
    stepNight();
  });
}

/* ───────── 3단계: 시계공 ───────── */
function clockPanel(){
  return new Promise(res => {
    const box = document.createElement('div'); box.className = 'tab wide';
    box.innerHTML = '<div id="ckMsg" style="color:#cfd8de;font-size:clamp(14px,1.5cqw,19px)"></div><div id="ckBox" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px"></div>'
      + '<div style="display:flex;justify-content:flex-end"><button type="button" id="ckGo" class="choice act" style="flex:0 0 auto" hidden>이 밤들이다</button></div>';
    const close = panel(box), msg = box.querySelector('#ckMsg'), grid = box.querySelector('#ckBox'), go = box.querySelector('#ckGo');
    let tries = 0;
    const done = ok => { close(); res(ok); };
    function step1(){
      msg.textContent = '일곱 밤에 되풀이해 나타난 「그 사람」의 버릇은?'; grid.innerHTML = '';
      [['은색 틴케이스를 여닫는 「딸깍」', true], ['노란 우산', false], ['휴대폰 뒷번호 7402', false], ['두 번째 단추의 남색 실', false]].forEach(([t, ok]) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'choice'; b.textContent = t;
        b.onclick = () => { if (ok){ tries = 0; step2(); return; } if (++tries >= 2) return done(false);
          msg.textContent = t.includes('우산') ? '노란 우산은 여러 사람이 들었다. 한 사람만의 버릇을 찾자.' : '그건 누명을 쓴 사람이나 대역의 흔적이다. 설계한 사람의 버릇은?'; };
        grid.appendChild(b); });
      grid.firstChild.focus({ preventScroll:true });
    }
    function step2(){
      if (A.ctx) SND.clack();
      msg.textContent = '그 「딸깍」이 들린 밤을 모두 고르세요.'; grid.innerHTML = ''; go.hidden = false;
      const pick = new Set();
      NIGHTS.slice().sort((a, b) => a.no - b.no).forEach(n => { const b = document.createElement('button'); b.type = 'button'; b.className = 'choice'; b.setAttribute('aria-pressed', 'false');
        b.textContent = n.no + '장 · ' + n.place;
        b.onclick = () => { const on = !pick.has(n.no); on ? pick.add(n.no) : pick.delete(n.no); b.setAttribute('aria-pressed', on); b.style.borderColor = on ? '#d9c27a' : ''; b.style.background = on ? 'rgba(217,194,122,.18)' : ''; };
        grid.appendChild(b); });
      go.onclick = () => { if (!pick.size){ msg.textContent = '먼저 그 소리가 들린 밤을 눌러 고르세요.'; return; } const want = [1, 4, 5, 7], ok = pick.size === want.length && want.every(x => pick.has(x));
        if (ok) return done(true); if (++tries >= 2) return done(false);
        msg.textContent = '조사관: 「하나라도 틀리면 그 사람이라 말할 수 없습니다.」 빨래방 밖의 차, 사진관 계산대, 역의 기둥 뒤, 스터디카페 복도… 다시 떠올려 보자.'; };
      grid.firstChild.focus({ preventScroll:true });
    }
    step1();
  });
}

/* ───────── 소리: 초침 ───────── */
let tickT = null;
function ticking(on){ clearInterval(tickT); tickT = null;
  if (on) tickT = setInterval(() => { if (A.ctx) SND.tick(A.ctx.currentTime, 1700, .05); const s = document.getElementById('fsec'); if (s){ const d = (+(s.dataset.d || 0) + 6) % 360; s.dataset.d = d; s.style.transform = 'rotate(' + d + 'deg)'; } }, 1000); }
async function enterRoom(){
  setScene(room()); FX.rainRect = null; setClock('08:40 · 갬'); hud(true);
  loopStart('buzz', SND.buzz, .25); bgm('final'); ticking(true);
}
const need = async () => { if (!document.getElementById('scrT')){ await enterRoom(); await black(false, 800); } };

/* ───────── 대본 ───────── */
const secs = {
  async intro(){
    ['fw','fClock','fResign','fEnd'].forEach(k => delete F()[k]); save(); // 어느 길로 들어와도 새 판
    stopAllLoops(.5); setScene(''); FX.rainRect = null; setClock(''); hud(false); ticking(false);
    await black(true, 10);
    await card('최종장', '오전 8시 40분, 멈춰 선 시계', '08:40 · 갬');
    await movie('final');
    await enterRoom(); await black(false, 1800);
    setScreen('서윤재 과장 횡령 미수 및 도주 시도', '내부감사팀 · 34세');
    await say('', '세현캐피탈 본사 14층 대회의실. 밤새 내린 비가 그치고, 창밖이 눈부시게 맑다.');
    await say('', '금융감독원 조사관 두 사람. 화면 옆에 선 차민석 전무. 그리고 피의자 자리에 앉은 남자.');
    await say('', '서윤재. 서른넷. 내부감사팀 과장. 9시까지 금감원에 장부 원본을 내기로 한 사람.');
    await say('서윤재', '…USB가 없다. 출입증도, 카드키도. 어젯밤 어디서 잃어버린 거지.', 'inner');
    await say('차민석', '서 과장. 자네가 어젯밤 무슨 짓을 했는지, 여기 다 있네.');
    return 'claims';
  },
  async claims(){
    await need();
    const list = CLAIMS.map(c => c.scr[0].split(' · ')[1]);
    for (let i = 0; i < list.length; i++){ setScreen('증거 ' + (i + 1) + ' / 6', list[i]); if (A.ctx) SND.tick(A.ctx.currentTime, 900, .2); await wait(650); }
    setScreen('증거 여섯 건', '얼굴 · 목소리 · 소지품 · 출입 기록 · 송금 · 도주');
    await say('차민석', '얼굴, 목소리, 소지품, 출입 기록, 송금, 도주 경로. 하룻밤에 이만큼이나 남겼어.');
    await say('서윤재', '아닙니다. 저는 어젯밤…', '');
    await say('서윤재', '어젯밤. 빨래방에 들렀다가, 집 앞에서 카드키가 없어서… 그다음이 잘 기억나지 않는다. 너무 피곤했다.', 'inner');
    await say('차민석', '조용히 사표를 쓰게. 그러면 회사는 고발까지는 하지 않겠네. 자네 앞날을 생각해서 하는 말이야.');
    const c = await choose(['…알겠습니다. 사표를 쓰겠습니다.', '아니요. 저는 하지 않았습니다.'], '서윤재', '');
    if (c === 0){ F().fResign = true; return 'bad'; }
    await say('서윤재', '저는 하지 않았습니다.');
    await say('', '주머니에 손을 넣는다. 손끝에 구겨진 종이 한 장이 걸린다.');
    await say('', '감열지 영수증. 「새벽서재 스터디카페 · 4번 1인실 · 입실 20:50」.');
    clue('f_receipt');
    await say('서윤재', '…스터디카페. 그래. 집에 못 들어가서, 폰 충전하려고 들어갔다가 그대로 잠들었어.', 'inner');
    await say('서윤재', '어젯밤 8시 50분부터 자정 넘어서까지, 저는 스터디카페에서 자고 있었습니다.');
    await say('조사관', '…좋습니다. 공정하게 하죠. 어젯밤 관련 원본 기록을 모을 수 있는 만큼 모아 두었습니다.');
    await say('조사관', '이 증거들이 조작됐다면, 직접 짚어 보십시오. 10분 드리겠습니다.');
    return 'timeline';
  },
  async timeline(){
    await need(); showDlg(false);
    await timelinePanel();
    clue('f_plan');
    await say('서윤재', '사진관, 고객센터, 빨래방, 아파트, 지하철역, 대리운전, 스터디카페.', 'inner');
    await say('서윤재', '서로 다른 일곱 사람. 서로 다른 일곱 곳. 그런데 전부… 어젯밤이다.', 'inner');
    await say('', '18시 20분부터 0시 20분까지. 여섯 시간. 일곱 개의 밤은, 하나의 밤이었다.');
    await say('서윤재', '이건 전부, 나 하나를 노린 거였어.', 'inner');
    return 'r0';
  },
  r0(){ return rebut(0); }, r1(){ return rebut(1); }, r2(){ return rebut(2); },
  r3(){ return rebut(3); }, r4(){ return rebut(4); }, r5(){ return rebut(5); },
  async alibi(){
    await need();
    setScreen('여섯 건 모두 반박됨', '남은 질문: 어젯밤 20:50 ~ 00:20', true);
    await say('차민석', '…다 우연이야. 끼워 맞춘 거라고.');
    await say('차민석', '그래서, 자네는 어젯밤 어디 있었나? 그 영수증? 그 카페 기록엔 자네가 0시 15분에 들어왔다고 돼 있던데.');
    await say('', '회의실이 조용해진다.');
    await say('조사관', '전무님. 그 카페의 입실 기록을, 어떻게 알고 계십니까?');
    await say('차민석', '……');
    await say('서윤재', '기록이 바뀌었다면, 바꾼 사람이 있겠죠.', 'inner');
    const opts = [['c7_mint','바닥의 민트 캔디'], ['c7_threat','협박 전화'], ['c7_vpn','원격 접속지'], ['c7_photo','잠금화면 사진']];
    let k;
    while (true){
      k = await choose(opts.map(([id, fb]) => ct(7, id, fb)), '', '새벽서재의 기록을 덮어쓴 흔적 — 무엇을 짚을까?');
      if (opts[k][0] === 'c7_vpn') break;
      await say('조사관', '그건 누가 기록을 바꿨는지 말해 주지 않습니다. 접속 기록을 보시죠.');
    }
    await say('조사관', '…20:50 입실 기록을 0시 15분으로 덮어쓴 원격 접속.');
    await say('조사관', '접속지는 「세현캐피탈 비서실 VPN」.');
    setScreen('원격 접속지', '세현캐피탈 비서실 VPN', true);
    flash(); ticking(false); loopVol('buzz', 0, 2);
    await wait(600);
    await motif(7);
    await say('', '처음으로, 일곱 음이 끝까지 이어졌다.');
    return 'jia';
  },
  async jia(){
    await need(); ticking(false);
    await say('', '조사관이 영수증을 집어 든다. 뒤집는다.');
    await say('', '뒷면에 볼펜 손글씨. 동그랗고, 「ㅇ」을 유난히 크게 쓰는 글씨.');
    await say('차민석', '…그 글씨.');
    showDlg(false); await movie('jia');
    await say('', '차민석의 손이 멈춘다. 손목의 시계가 아침 햇빛에 걸린다. 금색 테, 짙은 초록 문자판.');
    if (G.state.clues.includes('c7_photo')) await say('', '스터디카페 알바생의 휴대폰 잠금화면. 어린 딸을 목말 태운 아빠의 손목에 있던, 바로 그 시계.');
    await say('차민석', '……지아야?');
    await say('조사관', '아는 사람입니까?');
    await say('차민석', '…그 애가, 거기서 일해?');
    await say('', '차민석은 대답하지 않았다. 천천히 의자에 앉았다.');
    await say('서윤재', '나를 지킨 건, 이름도 모르는 사람이었다. 그리고 그 사람은.', 'inner');
    return 'clockmaker';
  },
  async clockmaker(){
    await need();
    await say('차민석', '…나는 부탁만 했어. 설계는 내가 한 게 아니야.');
    await say('차민석', '이름도 몰라. 다들 「시계공」이라고만 불러.');
    await say('조사관', '그 외부 총책의 흔적이 이 기록들 안에 남아 있습니까?');
    showDlg(false);
    const ok = await clockPanel();
    F().fClock = ok; save();
    if (ok){
      SND.clack(); caption('[딸깍]', 2600);
      await say('서윤재', '빨래방 밖 은색 차. 사진관 계산대. 지하철역 기둥 뒤. 스터디카페 복도.');
      await say('서윤재', '같은 소리입니다. 은색 틴케이스를 여닫는 소리. 같은 사람이 네 곳에 다 있었습니다.');
      await say('조사관', '…네 곳의 목격자를 모두 부르겠습니다.');
    } else {
      await say('서윤재', '분명 무언가 있었는데. 같은 사람이 남긴 무언가가.', 'inner');
      await say('조사관', '외부 총책은… 지금 기록으로는 특정하기 어렵겠군요.');
    }
    const ev = [1,2,3,4,5,6,7].filter(n => F()['ev' + n]).length;
    return ok && ev >= 5 ? 'trueEnd' : 'normalEnd';
  },
  async trueEnd(){ await need(); return ending('true'); },
  async normalEnd(){ await need(); return ending('normal'); },
  async bad(){ await need(); return ending('bad'); },
  async end(){ if (F().fEnd){ showDlg(false); setScene(endScene(F().fEnd)); hud(false); await black(false, 900); endPanel(F().fEnd); } return null; },
};
async function rebut(i){
  await need();
  const C = CLAIMS[i];
  setScreen(C.scr[0], C.scr[1]);
  for (const l of C.say) await say('차민석', l);
  showDlg(false);
  const ok = await rebutPanel(C, i);
  if (!ok) return 'bad';
  for (const [w, l] of C.rebut) await say(w, l);
  setScreen(C.scr[0], C.scr[1], true); if (A.ctx) SND.tick(A.ctx.currentTime, 2200, .35);
  showDlg(false);
  await povPanel(C.pov);
  return i < 5 ? 'r' + (i + 1) : 'alibi';
}

/* ───────── 결말 ───────── */
const EPI = [
  [1, '최미란은 앞치마 주머니의 남색 실과, 찍어 둔 CCTV 사진을 경찰에게 건넸다.', '최미란은 뉴스를 보다가, 앞치마 주머니의 남색 실을 만지작거렸다.'],
  [2, '이수민은 백업해 둔 메일을 열었다. 퇴사 엿새 전이었다.', '이수민은 그날 밤 닫아 버린 창을 오래 떠올렸다.'],
  [3, '오성철은 잠가 둔 정전 직전 화면을 형사에게 넘겼다.', '오성철은 덮어써진 녹화 화면 앞에서 혀를 찼다.'],
  [4, '박정호는 숨김 폴더를 열었다. 촬영 정보가 그대로 남아 있었다.', '박정호는 지워 버린 사진들을 생각하며 셔터를 내렸다.'],
  [5, '정하늘은 볼록거울 사진을 지우지 않았다. 처음으로 잘했다는 생각이 들었다.', '정하늘은 수고비 10만 원을 끝내 쓰지 못했다.'],
  [6, '강태수는 이벤트 보호된 블랙박스 영상을 들고 경찰서에 들어섰다.', '강태수는 그날 밤 어두운 구석을 고른 자신을 조금 미워했다.'],
  [7, '한지아는 찍어 둔 접속 기록을 들고, 처음으로 아빠의 이름을 검색했다.', '한지아는 아침 뉴스에 나온 얼굴을 한참 들여다보았다.'],
];
function endScene(kind){
  const sun = '<radialGradient id="esun" cx=".7" cy=".35" r=".6"><stop offset="0" stop-color="#fff4d8"/><stop offset=".4" stop-color="#e9c98a" stop-opacity=".5"/><stop offset="1" stop-color="#2a3a48" stop-opacity="0"/></radialGradient>';
  if (kind === 'bad') return '<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><rect width="1600" height="900" fill="#0b0d10"/>'
    + '<rect x="380" y="140" width="840" height="480" rx="8" fill="#05070a" stroke="#2a3036" stroke-width="10"/><rect x="396" y="156" width="808" height="448" fill="#13212e"/>'
    + '<rect x="396" y="520" width="808" height="84" fill="#b3261e"/><text x="420" y="572" fill="#fff" font-size="34" font-weight="700" font-family="sans-serif">[속보] 세현캐피탈 과장, 38억 횡령 미수 후 도주 시도</text>'
    + '<circle cx="800" cy="330" r="70" fill="#0a0c0e"/><path d="M690 520 Q700 420 800 410 Q900 420 910 520z" fill="#0a0c0e"/><rect x="740" y="300" width="120" height="22" fill="#000"/>'
    + '<rect y="700" width="1600" height="200" fill="#15181c"/><ellipse cx="800" cy="760" rx="500" ry="30" fill="#000" opacity=".4"/></svg>';
  if (kind === 'normal') return '<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs>' + sun + '</defs><rect width="1600" height="900" fill="#1f2a33"/><rect width="1600" height="900" fill="url(#esun)"/>'
    + '<rect x="560" y="120" width="480" height="720" rx="48" fill="#0c0e11"/><rect x="580" y="160" width="440" height="640" rx="20" fill="#14181d"/>'
    + '<rect x="610" y="420" width="380" height="140" rx="18" fill="#2a3038"/><text x="630" y="455" fill="#9aa7b1" font-size="20" font-family="sans-serif">발신번호 표시 제한</text>'
    + '<text x="630" y="495" fill="#e9eef2" font-size="22" font-family="sans-serif">훌륭한 반격이었습니다.</text><text x="630" y="530" fill="#e9eef2" font-size="22" font-family="sans-serif">다음엔 시계를 더 잘 숨기죠.</text></svg>';
  return '<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs>' + sun
    + '<linearGradient id="ewet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4650"/><stop offset="1" stop-color="#151b20"/></linearGradient></defs>'
    + '<rect width="1600" height="560" fill="#7f97a8"/><rect width="1600" height="560" fill="url(#esun)"/>'
    + [[0,330,140,230],[140,280,120,280],[260,360,160,200],[420,250,110,310],[530,320,150,240],[680,290,100,270],[1040,300,130,260],[1170,240,120,320],[1290,340,160,220],[1450,280,150,280]].map(([x,y,w,h]) => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#3c4a56" opacity=".85"/>').join('')
    + '<rect y="560" width="1600" height="340" fill="url(#ewet)"/><ellipse cx="1120" cy="700" rx="380" ry="50" fill="#fff4d8" opacity=".25"/>'
    + '<path d="M760 900 Q790 740 800 560 Q810 740 840 900z" fill="#fff4d8" opacity=".12"/></svg>';
}
async function ending(kind){
  ticking(false); stopAllLoops(2); bgm(null);
  await black(true, 1400);
  showDlg(false); await movie('end_' + kind);
  setScene(endScene(kind)); hud(false); setClock('');
  await black(false, 1800);
  if (kind === 'bad'){
    await say('', '오전 9시 정각. 금감원 제출 기한이 지났다.');
    await say('', '1층 로비 텔레비전에 낯익은 얼굴이 뜬다. 모자이크 너머로도 알 수 있는 얼굴.');
    await say('서윤재', '그날 밤 일곱 사람이 본 것을, 나는 끝내 하나로 잇지 못했다.', 'inner');
  } else if (kind === 'normal'){
    await say('', '서윤재의 혐의는 벗겨졌다. 차민석 전무는 해임되었다.');
    await say('', '그러나 원본 USB는 끝내 나오지 않았고, 「시계공」은 흔적 없이 사라졌다.');
    await say('', '일주일 뒤, 서윤재의 새 휴대폰에 문자가 한 통 왔다.');
    SND.vib(); await wait(900); SND.clack(); caption('[딸깍]', 3000);
    await say('', '발신번호 표시 제한.');
  } else {
    await say('', '그날 오후, 공항철도역 물품보관함에서 원본 USB가 나왔다. 대역이 넣어 두고 간 것이었다.');
    await say('', '일곱 사람이 남긴 작은 기록들이 하나씩 모였다. 「시계공」에게 체포 영장이 나왔다.');
    for (const [n, yes, no] of EPI) await say('', F()['ev' + n] ? yes : no);
    await say('', '비가 갠 아침. 아무도 몰랐던 공범들은, 아무도 모르게 증인이 되었다.');
    SND.note(MOTIF[6], .3);
  }
  showDlg(false);
  F().fEnd = kind; save();
  await black(true, 1800);
  await card('끝', END_NAME[kind][1], END_NAME[kind][0]);
  return 'end';
}
const END_NAME = { true:['진엔딩','멈춘 시계'], normal:['일반 엔딩','반쪽짜리 무죄'], bad:['배드 엔딩','완벽한 유령'] };
function endPanel(kind){
  const name = END_NAME[kind][0] + ' 〈' + END_NAME[kind][1] + '〉';
  const box = document.createElement('div'); box.className = 'nb';
  box.innerHTML = '<h2></h2><ul></ul><p></p><div class="close" style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" id="fRetry">최종장 다시 도전</button><button type="button" id="fNew">처음부터</button></div>';
  box.querySelector('h2').textContent = name;
  const ev = [1,2,3,4,5,6,7].filter(n => F()['ev' + n]).length;
  [['추가 증거', ev + ' / 7개'], ['시계공 지목', F().fClock ? '성공' : (kind === 'bad' ? '하지 못함' : '실패')], ['틀린 반박', (F().fw || 0) + '번']].forEach(([a, b]) => {
    const li = document.createElement('li'); li.innerHTML = '<b></b> — <span></span>'; li.querySelector('b').textContent = a; li.querySelector('span').textContent = b; box.querySelector('ul').appendChild(li); });
  box.querySelector('p').textContent = kind === 'true' ? '모든 밤을 이었습니다. 끝까지 함께해 주셔서 고맙습니다.'
    : '진엔딩 조건: 각 장의 「추가 증거」를 5개 이상 남기고, 최종장에서 시계공을 지목하기. 제목 화면의 「장 고르기」로 앞 장을 다시 할 수 있습니다.';
  const close = panel(box);
  box.querySelector('#fRetry').onclick = () => { close(); delete F().fw; delete F().fClock; delete F().fResign; delete F().fEnd; save(); runChapter(window.FINAL, null); };
  box.querySelector('#fNew').onclick = () => { localStorage.removeItem(SAVE_KEY); location.reload(); };
  box.querySelector('#fRetry').focus({ preventScroll:true });
}

window.FINAL = { no:8, title:'오전 8시 40분, 멈춰 선 시계', first:'intro', secs, CLUES };
})();
