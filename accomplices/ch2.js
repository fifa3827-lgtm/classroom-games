'use strict';
/* 2장 「연차 중인 팀장님」 — 이수민, 야간 고객센터 4층 칸막이 부스, 19:15 빗방울 */
(function(){

const CLUES = {
  c2_rain:      { t:'19:15, 첫 빗방울', d:'콜센터 4층 창에 막 빗방울이 맺히기 시작했다. 통화 너머 고객 쪽에서도 빗소리가 들렸다.' },
  c2_7402:      { t:'뒷번호 7402', d:'명의도용 신고 전화를 건 고객의 휴대폰 뒷번호는 7402.' },
  c2_offteam:   { t:'연차 중인 팀장', d:'근무표에 박팀장은 오늘 연차. 그런데 메신저는 「근무 중」이었고, 박팀장 계정이 지시를 보냈다.' },
  c2_split:     { t:'쪼개진 확인 문장', d:'고객이 읽은 확인 문장 5개 사이사이에 「삼십팔」 「억」 「원」 「이체에」 「동의합니다」 같은 말이 쪼개져 숨어 있었다.' },
  c2_copy:      { t:'녹취 사본 요청', d:'박팀장 계정이 원격으로 통화 녹취 사본을 외부 주소로 보내 달라고 요청해 두었다.' },
  c2_clockwork: { t:'CLOCKWORK', d:'녹취 파일이 밖으로 빠져나갈 때 화면 구석에 0.5초 스친 폴더 이름. 「CLOCKWORK」.' },
  c2_voice:     { t:'잘라 붙인 목소리', d:'남은 임시 파일: 고객이 읽은 문장을 잘라 이어 붙인 「본인 서…재는 38억 원 이체에 동의합니다」.' },
};

// 고객이 소리 내어 읽은 확인 문장 5개 (쪼개진 말은 [ ]로 표시)
const SENT = [
  '[본인] ○○○[는] 지금부터의 통화 녹음에 동의합니다.',
  '확인 번호 [삼십팔], [억]지로 개통된 회선을 신고합니다.',
  '[원]하지 않은 [이체에] 동의한 적이 없습니다.',
  '제 계좌의 [전액 이체]와 비밀번호 변경을 막아 주십시오.',
  '위 내용이 사실임에 [동의합니다].',
];
const plain = s => s.replace(/[\[\]]/g, '');
const fragHTML = s => s.replace(/\[([^\]]+)\]/g, '<span class="c2frag">$1</span>');

/* ───────── 이 장의 소리 ───────── */
function tone(f, t0, dur, v = .1, type = 'sine'){
  if (!A.ctx) return; const o = A.ctx.createOscillator(); o.type = type; o.frequency.value = f;
  const e = g(0); o.connect(e); e.connect(A.master);
  e.gain.setValueAtTime(0, t0); e.gain.linearRampToValueAtTime(v, t0 + .01); e.gain.setValueAtTime(v, t0 + dur - .02); e.gain.linearRampToValueAtTime(0, t0 + dur);
  o.start(t0); o.stop(t0 + dur + .03);
}
const VOW = [[730,1090],[270,2290],[300,870],[530,1840],[570,840],[440,1020]];
const S2 = {
  now(){ return A.ctx ? A.ctx.currentTime : 0; },
  ring(){ if (!A.ctx) return; const t = S2.now(); for (let i = 0; i < 6; i++){ tone(i%2 ? 1800 : 1400, t + i*.09, .08, .05, 'square'); } },
  ding(){ if (!A.ctx) return; const t = S2.now(); tone(1568, t, .14, .09); tone(2093, t + .12, .32, .08); },
  beep(){ if (!A.ctx) return; tone(1020, S2.now(), .12, .06); },
  hold(){ if (!A.ctx) return; const t = S2.now(); [523, 659, 784].forEach((f, i) => tone(f, t + i*.22, .2, .04, 'triangle')); },
  busy(){ if (!A.ctx) return; const t = S2.now(); for (let i = 0; i < 4; i++){ tone(480, t + i*.5, .25, .07); tone(620, t + i*.5, .25, .05); } },
  key(){ if (!A.ctx) return; SND.tick(S2.now(), 700 + Math.random()*400, .05); },
  // 전화선 너머 목소리 비슷한 음절: 톱니파 + 모음 띠 필터 두 개 + 전화 대역
  syl(t0, dur, f0 = 135, v = .16){
    if (!A.ctx) return; const [f1, f2] = VOW[Math.floor(Math.random()*VOW.length)];
    const o = A.ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0*1.08, t0); o.frequency.linearRampToValueAtTime(f0*.92, t0 + dur);
    const hp = filt('highpass', 320), lp = filt('lowpass', 3200), e = g(0), out = g(1);
    const b1 = filt('bandpass', f1, 5), b2 = filt('bandpass', f2, 7);
    o.connect(hp); hp.connect(b1); hp.connect(b2); b1.connect(g(1)).connect(lp); b2.connect(g(.6)).connect(lp); lp.connect(e).connect(out).connect(A.master);
    e.gain.setValueAtTime(0, t0); e.gain.linearRampToValueAtTime(v, t0 + .02); e.gain.setValueAtTime(v, t0 + dur*.7); e.gain.linearRampToValueAtTime(0, t0 + dur);
    o.start(t0); o.stop(t0 + dur + .05);
  },
  hiss(t0, dur, v = .2){
    if (!A.ctx) return; const s = src(), bp = filt('bandpass', 1900, .8), e = g(0); s.connect(bp).connect(e).connect(A.master);
    e.gain.setValueAtTime(0, t0); e.gain.linearRampToValueAtTime(v, t0 + .03); e.gain.setValueAtTime(v, t0 + dur - .04); e.gain.linearRampToValueAtTime(0, t0 + dur);
    s.start(t0, Math.random()); s.stop(t0 + dur + .05);
  },
};

/* ───────── 이 장의 화면 장치 모양 ───────── */
function css(){
  if (document.getElementById('c2css')) return;
  const s = document.createElement('style'); s.id = 'c2css';
  s.textContent = `
.c2{font-size:clamp(12px,1.35cqw,17px);color:#dfe6ec;gap:8px;background:#0b1016}
.c2top{display:flex;justify-content:space-between;align-items:center;gap:8px;background:linear-gradient(90deg,#173252,#10233a);padding:6px 12px;border-radius:8px;font-size:.92em}
.c2top b{letter-spacing:.04em}
.c2rec{color:#ff7a7a;font-family:monospace;white-space:nowrap}
.c2rec::before{content:"●";margin-right:.35em;animation:c2bl 1.2s steps(2) infinite}
.c2tabs{display:flex;gap:6px;flex-wrap:wrap}
.c2tb{flex:1 1 6.5em;min-height:40px;background:#18202a;border:1px solid #2c3946;border-radius:8px;cursor:pointer;padding:.3em .6em;color:#b9c6d1}
.c2tb.on{background:#22476d;border-color:#5b9bd5;color:#fff}
.c2tb.pulse{border-color:var(--accent);animation:c2p 1.1s infinite}
.c2body{flex:1 1 auto;min-height:80px;max-height:calc(100dvh - 220px);overflow:auto;background:#0f151c;border:1px solid #222c36;border-radius:8px;padding:10px}
.c2h{display:flex;justify-content:space-between;color:#8fb6dd;font-weight:700;margin:0 0 8px;font-size:.95em}
.c2dim{color:#7d8b97;font-weight:400}
.c2it{display:flex;gap:.6em;align-items:center;width:100%;text-align:left;background:none;border:1px solid transparent;border-radius:6px;padding:.35em .6em;cursor:pointer;min-height:40px;color:inherit;font-size:1em}
.c2it:hover,.c2it:focus-visible{border-color:#3d566e;background:#16212c;outline:none}
.c2it.found{border-color:var(--accent);background:rgba(217,194,122,.12)}
.c2it .k{color:#8495a4;flex:0 0 6.2em}
.c2it .v{flex:1}
.c2it.row .k{flex:0 0 7.5em;color:#dfe6ec}
.c2it.row .m{flex:0 0 8em;font-family:monospace;color:#a9c3da}
.c2off{color:#ff8f8f;font-weight:700}
.c2it.sent{display:block;background:#15202b;border-color:#24384b}
.c2it.sent ol{margin:.3em 0 0;padding-left:1.6em}
.c2it.sent li{margin:.2em 0}
.c2frag{border-radius:3px;transition:background .5s,color .5s}
.c2it.found .c2frag{background:rgba(255,196,80,.38);color:#fff3c4;padding:0 .15em}
.c2line{color:#9fb0bf;margin:6px 0;font-size:.92em}
.c2line b{color:#e5b85c}
.c2foot{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.c2msg{flex:1 1 14em;min-height:1.5em;color:#cfd8de}
.c2n{color:var(--accent);white-space:nowrap}
.c2log{flex:1 1 auto;min-height:60px;max-height:calc(100dvh - 300px);overflow:auto;background:#0f151c;border:1px solid #222c36;border-radius:8px;padding:8px 10px;display:flex;flex-direction:column;gap:6px}
.c2b{max-width:82%;padding:.4em .75em;border-radius:10px;background:#1b2a3a;align-self:flex-start;line-height:1.45;transition:opacity .45s}
.c2b small{display:block;color:#7f93a6;font-size:.78em}
.c2b.me{align-self:flex-end;background:#263f2c}
.c2b.del{text-decoration:line-through;opacity:.18}
.c2sys{align-self:center;color:#8a9aa8;font-size:.85em}
.c2typing{align-self:flex-start;color:#7f93a6;font-size:.85em}
.c2head{background:#141b22;border-left:3px solid #6fa8dc;padding:.3em .7em;border-radius:4px;color:#cfe0ee;min-height:1.6em}
.c2note{color:#c4d2dc;font-style:italic;min-height:1.4em}
.c2opts{display:flex;flex-direction:column;gap:6px}
.c2opts .choice{flex:0 0 auto}
.c2xfer[hidden]{display:none}.c2xfer{background:#1c1114;border:1px solid #6b2a2f;border-radius:8px;padding:8px 10px;display:flex;flex-direction:column;gap:6px}
.c2bar{height:8px;background:#2c1b1e;border-radius:4px;overflow:hidden}
.c2bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#b8323b,#ff6b6b)}
.c2path{font-family:monospace;color:#ffb3b3;min-height:1.4em;overflow-wrap:anywhere}
.c2cw{color:#fff;background:#b3242e;padding:0 .3em;border-radius:3px;box-shadow:0 0 10px #ff4a4a}
.c2warn{background:#2a0f12;border:1px solid #ff4a4a;border-radius:6px;padding:6px 10px;color:#ffd2d2;font-family:monospace;font-size:.9em;line-height:1.5}
.c2wave{width:100%;display:block;max-height:calc(100dvh - 250px);background:#06090c;border-radius:8px}
.c2sub{text-align:center;font-family:var(--serif);font-size:clamp(15px,2cqw,26px);min-height:1.6em;color:#f2ead2}
.c2sub .nz{color:#7d8790;filter:blur(1px)}
@keyframes c2p{50%{box-shadow:0 0 0 4px rgba(217,194,122,.25)}}
@keyframes c2bl{50%{opacity:.15}}
@media (orientation: landscape) and (max-height:450px){
  .c2{gap:5px}.c2top{padding:3px 10px}
  .c2body{max-height:calc(100dvh - 190px)}
  .c2log{max-height:calc(100dvh - 270px)}
  .c2tb{flex-basis:5em}
}`;
  document.head.appendChild(s);
}

/* ───────── 장면 그림: 콜센터 4층 부스 (1600×900) ───────── */
function seeded(n){ let s = n; return () => (s = (s*16807) % 2147483647) / 2147483647; }
function drops(x, y, w, h, n, seed, big){
  // 유리에 맺히는 빗방울: 하나씩 늦게 나타난다
  const r = seeded(seed); let s = '';
  for (let i = 0; i < n; i++){
    const cx = x + r()*w, cy = y + r()*h, rr = (big ? 3 : 2) + r()*(big ? 5 : 3.5), d = (r()*(big ? 6 : 14)).toFixed(1);
    s += '<g class="dr" style="animation-delay:'+d+'s"><circle cx="'+cx.toFixed(1)+'" cy="'+cy.toFixed(1)+'" r="'+rr.toFixed(1)+'" fill="#9fb8cc" opacity=".35"/>'
      + '<circle cx="'+(cx - rr*.3).toFixed(1)+'" cy="'+(cy - rr*.35).toFixed(1)+'" r="'+(rr*.35).toFixed(1)+'" fill="#eef6ff" opacity=".8"/></g>';
  }
  for (let i = 0; i < (big ? 6 : 2); i++){ // 흘러내리는 물줄기
    const sx = x + 30 + r()*(w - 60), sy = y + r()*h*.3, len = 120 + r()*160;
    s += '<path class="st" style="animation-delay:'+(4 + r()*8).toFixed(1)+'s" d="M'+sx.toFixed(0)+' '+sy.toFixed(0)+' q4 '+(len/2).toFixed(0)+' -2 '+len.toFixed(0)+'" stroke="#c6dcee" stroke-width="2" fill="none" opacity=".45"/>';
  }
  return s;
}
function booth(){
  const r = seeded(11);
  // 창밖 건물들과 불 켜진 창
  let city = '';
  [[44,330,70],[106,250,62],[160,300,84],[236,210,58],[284,280,76]].forEach(([bx, by, bw]) => {
    city += '<rect x="'+bx+'" y="'+by+'" width="'+bw+'" height="'+(570-by)+'" fill="#0b1119"/>';
    for (let yy = by + 14; yy < 520; yy += 22) for (let xx = bx + 8; xx < bx + bw - 10; xx += 16)
      if (r() < .32) city += '<rect x="'+xx+'" y="'+yy+'" width="8" height="10" fill="'+(r() < .7 ? '#e9c98a' : '#9cc4e8')+'" opacity="'+(.35 + r()*.5).toFixed(2)+'"/>';
  });
  const bokeh = [[70,540,14,'#ffb46a'],[130,548,9,'#ff7a6a'],[200,536,18,'#ffd38a'],[270,546,10,'#9ad0ff'],[330,540,15,'#ffcf7a']]
    .map(([x, y, rr, c]) => '<circle cx="'+x+'" cy="'+y+'" r="'+rr+'" fill="'+c+'" opacity=".5" filter="url(#bl6)"/>').join('');
  // 천장 등(원근)
  let ceil = '';
  [[0,1],[1,.78],[2,.6],[3,.46]].forEach(([i, k]) => { const y = 30 + i*34, w = 300*k, h = 16*k;
    [-1, 0, 1].forEach(c => { const cx = 960 + c*(420*k);
      ceil += '<rect x="'+(cx - w/2).toFixed(0)+'" y="'+y+'" width="'+w.toFixed(0)+'" height="'+h.toFixed(0)+'" rx="3" fill="#eaf4ff" opacity="'+(.95 - i*.12).toFixed(2)+'"/>'
        + '<rect x="'+(cx - w/2).toFixed(0)+'" y="'+y+'" width="'+w.toFixed(0)+'" height="'+h.toFixed(0)+'" fill="#bfe0ff" filter="url(#glow)" opacity=".7"/>'; }); });
  // 먼 부스 줄
  let far = '';
  for (let i = 0; i < 9; i++){ const x = 440 + i*122;
    far += '<rect x="'+x+'" y="318" width="112" height="70" fill="#2c3846"/><rect x="'+x+'" y="314" width="112" height="6" fill="#55626f"/>'
      + '<rect x="'+(x + 30)+'" y="290" width="50" height="30" fill="#0b0f14"/>'
      + (i === 3 ? '<rect x="'+(x + 33)+'" y="293" width="44" height="24" fill="#22476d" opacity=".6"/>' : '')
      + '<path d="M'+(x + 40)+' 388 l-6 24 M'+(x + 72)+' 388 l6 24" stroke="#151b22" stroke-width="5"/>'; }
  return '<svg id="booth" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">'
  + '<defs>'
  + '<linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a2330"/><stop offset="1" stop-color="#26313e"/></linearGradient>'
  + '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c1320"/><stop offset=".7" stop-color="#1b2738"/><stop offset="1" stop-color="#2b3445"/></linearGradient>'
  + '<linearGradient id="desk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9b0b8"/><stop offset=".25" stop-color="#8e969f"/><stop offset="1" stop-color="#4a5058"/></linearGradient>'
  + '<linearGradient id="fab" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#34475c"/><stop offset="1" stop-color="#2a3a4c"/></linearGradient>'
  + '<linearGradient id="scr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#132a44"/><stop offset="1" stop-color="#0b1a2c"/></linearGradient>'
  + '<radialGradient id="mglow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#5b9bd5" stop-opacity=".35"/><stop offset="1" stop-color="#5b9bd5" stop-opacity="0"/></radialGradient>'
  + '<pattern id="weave" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 3h6M3 0v6" stroke="#000" stroke-opacity=".12" stroke-width="1"/></pattern>'
  + '<filter id="bl6"><feGaussianBlur stdDeviation="6"/></filter><filter id="bl2"><feGaussianBlur stdDeviation="2"/></filter>'
  + '<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10"/></filter>'
  + '</defs>'
  + '<style>.dr{opacity:0;animation:drin 1.2s ease-out forwards}@keyframes drin{to{opacity:1}}'
  + '.st{stroke-dasharray:0 400;animation:fall 7s ease-in infinite}@keyframes fall{0%{stroke-dasharray:0 400}60%,100%{stroke-dasharray:300 400}}'
  + '.led{animation:led 1s steps(2) infinite}@keyframes led{50%{opacity:.15}}'
  + '.tube{animation:tb 8s infinite}@keyframes tb{0%,88%,100%{opacity:1}89%{opacity:.35}90%{opacity:1}}'
  + '.wv{animation:wv 1.4s ease-in-out infinite alternate;transform-origin:715px 450px}@keyframes wv{to{transform:scaleY(.4)}}'
  + '.pop{animation:pop 1s steps(2) infinite}@keyframes pop{50%{opacity:.55}}</style>'
  // 벽, 천장
  + '<rect width="1600" height="620" fill="url(#wall)"/><rect width="1600" height="170" fill="#121a24"/>'
  + '<g class="tube">' + ceil + '</g>'
  // 창문
  + '<rect x="30" y="122" width="340" height="458" fill="#0a0e14"/><rect x="44" y="136" width="312" height="430" fill="url(#sky)"/>' + city + bokeh
  + '<g id="wdrops">' + drops(48, 140, 304, 420, 22, 5, false) + '</g>'
  + '<rect x="30" y="122" width="340" height="458" fill="none" stroke="#5a6672" stroke-width="10"/><rect x="196" y="122" width="8" height="458" fill="#5a6672"/>'
  + '<rect x="30" y="580" width="340" height="14" fill="#6b7682"/>'
  // 먼 부스, 팀 표지판, 팀장 자리
  + far
  + '<g><rect x="1316" y="150" width="200" height="40" rx="4" fill="#1d2a38" stroke="#3b4c5e"/><text x="1416" y="177" fill="#a9c3da" font-size="20" text-anchor="middle" font-family="sans-serif">고객보호2팀</text><path d="M1350 150 v-20 M1482 150 v-20" stroke="#3b4c5e" stroke-width="3"/></g>'
  + '<g id="teamseat"><rect x="1300" y="350" width="230" height="70" fill="#3a4654"/><rect x="1296" y="344" width="238" height="10" fill="#6e7b88"/>'
  + '<rect x="1360" y="284" width="104" height="62" rx="4" fill="#07090c" stroke="#2a323b" stroke-width="3"/><rect x="1404" y="346" width="16" height="6" fill="#2a323b"/>'
  + '<rect x="1322" y="326" width="40" height="18" fill="#c9b98f"/><text x="1342" y="340" fill="#3a3020" font-size="11" text-anchor="middle" font-family="sans-serif">팀장</text>'
  + '<path d="M1470 340 q8 -30 22 -34 q-4 18 -12 34z M1482 340 q4 -26 -10 -36 q14 4 18 36z" fill="#3e5a3e"/><rect x="1470" y="332" width="22" height="14" fill="#6b4a36"/>'
  + '<path d="M1388 420 l-10 40 M1440 420 l10 40" stroke="#151b22" stroke-width="6"/><rect x="1380" y="380" width="68" height="40" rx="6" fill="#1c232b"/></g>'
  // 내 부스 칸막이
  + '<path d="M372 170 L436 196 L436 640 L372 660z" fill="url(#fab)"/><path d="M372 170 L436 196 L436 640 L372 660z" fill="url(#weave)"/><path d="M372 166 L438 192" stroke="#9aa6b2" stroke-width="7"/>'
  + '<path d="M1150 196 L1250 166 L1250 660 L1150 640z" fill="url(#fab)"/><path d="M1150 196 L1250 166 L1250 660 L1150 640z" fill="url(#weave)"/><path d="M1148 194 L1252 162" stroke="#9aa6b2" stroke-width="7"/>'
  + '<g transform="rotate(-4 386 300)"><rect x="380" y="250" width="48" height="66" fill="#e6e6e0"/>' + [262,272,282,292,302].map(y => '<line x1="386" y1="'+y+'" x2="'+(420 - (y%20))+'" y2="'+y+'" stroke="#888" stroke-width="2"/>').join('') + '</g>'
  + '<g id="note"><rect x="1166" y="300" width="70" height="66" fill="#f4dc6a" transform="rotate(5 1200 333)"/><text x="1200" y="332" fill="#3a3020" font-size="17" text-anchor="middle" font-family="sans-serif" font-weight="700" transform="rotate(5 1200 333)">퇴사 D-7</text>'
  + '<text x="1200" y="354" fill="#5a4a2a" font-size="13" text-anchor="middle" font-family="sans-serif" transform="rotate(5 1200 333)">참자</text>'
  + '<rect x="1176" y="386" width="56" height="50" fill="#9fd8c9" transform="rotate(-6 1204 411)"/><text x="1204" y="415" fill="#24483e" font-size="12" text-anchor="middle" font-family="sans-serif" transform="rotate(-6 1204 411)">미소 :)</text></g>'
  // 책상
  + '<path d="M0 620 L1600 620 L1600 900 L0 900z" fill="url(#desk)"/><rect y="612" width="1600" height="10" fill="#c3c9cf"/>'
  // 모니터
  + '<ellipse cx="795" cy="360" rx="420" ry="260" fill="url(#mglow)"/>'
  + '<rect x="770" y="540" width="50" height="70" fill="#1a1d21"/><ellipse cx="795" cy="618" rx="120" ry="14" fill="#14171a"/>'
  + '<rect x="500" y="160" width="590" height="384" rx="12" fill="#0d0f12" stroke="#2a2f35" stroke-width="3"/>'
  + '<rect x="516" y="176" width="558" height="350" fill="url(#scr)"/>'
  + '<rect x="516" y="176" width="558" height="24" fill="#1f4a75"/><text x="528" y="193" fill="#dbe9f6" font-size="13" font-family="sans-serif">세움텔레콤 고객보호 상담 시스템</text>'
  + '<circle cx="1000" cy="188" r="5" fill="#ff5a5a" class="led"/><text x="1012" y="193" fill="#ffb3b3" font-size="12" font-family="monospace">REC</text>'
  + '<rect x="516" y="200" width="80" height="326" fill="#0f2238"/>' + [220,250,280,310].map((y, i) => '<rect x="526" y="'+y+'" width="60" height="18" rx="3" fill="'+(i ? '#1a3352' : '#2d6aa3')+'"/>').join('')
  + '<rect x="610" y="212" width="210" height="170" rx="4" fill="#132c47" stroke="#29507a"/><text x="620" y="232" fill="#8fb6dd" font-size="12" font-family="sans-serif">고객 정보</text>'
  + [252,274,296,318,340].map(y => '<rect x="620" y="'+y+'" width="'+(90 + (y%3)*30)+'" height="8" rx="3" fill="#3d5d80"/>').join('')
  + '<text x="620" y="372" fill="#d6e6f4" font-size="13" font-family="monospace">010-****-7402</text>'
  + '<rect x="610" y="394" width="210" height="118" rx="4" fill="#0d1e31" stroke="#29507a"/><text x="620" y="412" fill="#8fb6dd" font-size="12" font-family="sans-serif">통화 녹취</text>'
  + '<g class="wv"><path d="M620 450 ' + Array.from({ length:46 }, (_, i) => 'L'+(620 + i*4)+' '+(450 + Math.sin(i*1.7)*(6 + (i*7)%15))).join(' ') + '" fill="none" stroke="#6fd3a0" stroke-width="2"/></g>'
  + '<rect x="832" y="212" width="232" height="300" rx="4" fill="#132c47" stroke="#29507a"/><text x="842" y="232" fill="#8fb6dd" font-size="12" font-family="sans-serif">사내 메신저</text>'
  + [248,284,320].map((y, i) => '<rect x="'+(i === 1 ? 940 : 842)+'" y="'+y+'" width="'+(i === 1 ? 112 : 150)+'" height="26" rx="8" fill="'+(i === 1 ? '#25402e' : '#1f3a58')+'"/>').join('')
  + '<g id="popup" style="display:none"><rect x="838" y="300" width="232" height="132" rx="6" fill="#3a1014" stroke="#ff5a5a" stroke-width="3"/>'
  + '<rect x="838" y="300" width="232" height="26" rx="6" fill="#b3242e" class="pop"/><text x="848" y="318" fill="#fff" font-size="13" font-weight="700" font-family="sans-serif">긴급 · 박팀장</text>'
  + '<text x="848" y="346" fill="#ffd6d6" font-size="12" font-family="sans-serif">특수 보안 민원.</text><text x="848" y="366" fill="#ffd6d6" font-size="12" font-family="sans-serif">확인 문장 5개를 고객이</text>'
  + '<text x="848" y="386" fill="#ffd6d6" font-size="12" font-family="sans-serif">소리 내어 읽게 할 것.</text><text x="848" y="410" fill="#ff9a9a" font-size="12" font-weight="700" font-family="sans-serif">녹취 필수.</text></g>'
  + '<g id="offline" style="display:none"><rect x="838" y="440" width="232" height="60" rx="6" fill="#20262d" stroke="#59636e"/><circle cx="856" cy="470" r="6" fill="#7a838c"/>'
  + '<text x="870" y="465" fill="#c9d1d8" font-size="12" font-family="sans-serif">박팀장님이 오프라인</text><text x="870" y="483" fill="#c9d1d8" font-size="12" font-family="sans-serif">상태입니다.</text></g>'
  + '<path d="M516 176 L760 176 L600 526 L516 526z" fill="#fff" opacity=".025"/>'
  // 키보드, 마우스, 컵, 헤드셋 증폭기, 전화기
  + '<path d="M590 660 L1000 660 L1030 728 L560 728z" fill="#24282d"/><path d="M590 660 L1000 660 L1030 728 L560 728z" fill="none" stroke="#3a4047" stroke-width="2"/>'
  + [672,688,704].map((y, i) => '<path d="M'+(586 - i*8)+' '+y+' L'+(1004 + i*8)+' '+y+'" stroke="#3a4047" stroke-width="10" stroke-dasharray="22 5"/>').join('')
  + '<ellipse cx="1080" cy="700" rx="26" ry="36" fill="#2a2e33"/><path d="M1080 668 v20" stroke="#454b52" stroke-width="2"/>'
  + '<g><path d="M424 574 L496 574 L490 660 Q460 672 430 660z" fill="#e8e4da"/><ellipse cx="460" cy="574" rx="36" ry="9" fill="#5a3a26"/><ellipse cx="460" cy="574" rx="36" ry="9" fill="none" stroke="#cfcabd" stroke-width="3"/>'
  + '<path d="M494 590 q30 6 26 30 q-4 20 -28 18" fill="none" stroke="#e8e4da" stroke-width="8"/><text x="458" y="624" fill="#7a2f2f" font-size="11" text-anchor="middle" font-family="sans-serif">고객이 먼저</text></g>'
  + '<rect x="456" y="690" width="70" height="40" rx="6" fill="#1b1e22"/><circle cx="510" cy="702" r="4" fill="#5af08a"/><path d="M490 730 Q480 800 540 900" stroke="#15181b" stroke-width="6" fill="none"/>'
  + '<g><path d="M1110 610 L1320 600 L1336 690 L1104 694z" fill="#1d2126"/><rect x="1136" y="616" width="112" height="44" rx="4" fill="#9fc1a8"/>'
  + '<text x="1144" y="634" fill="#1d3a28" font-size="12" font-family="monospace" id="phTxt">통화 중 04:12</text><text x="1144" y="652" fill="#1d3a28" font-size="12" font-family="monospace">010-****-7402</text>'
  + '<circle id="phoneLed" class="led" cx="1290" cy="622" r="7" fill="#ff3b3b"/>'
  + [0,1,2].map(i => '<rect x="'+(1262 + i*0)+'" y="'+(640 + i*14)+'" width="40" height="9" rx="3" fill="#3a4047"/>').join('') + '</g>'
  + '<rect width="1600" height="900" fill="#0a1a30" opacity=".12"/>'
  + '</svg>';
}

function endScene(){
  // 창에 붙은 빗방울 가까이, 유리에 비친 모니터 빛, 책상에 놓인 헤드셋
  return '<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs>'
    + '<linearGradient id="gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#08101a"/><stop offset="1" stop-color="#18222f"/></linearGradient>'
    + '<radialGradient id="rf" cx=".72" cy=".45" r=".4"><stop offset="0" stop-color="#5b9bd5" stop-opacity=".28"/><stop offset="1" stop-color="#5b9bd5" stop-opacity="0"/></radialGradient>'
    + '<linearGradient id="dk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a6169"/><stop offset="1" stop-color="#1c2025"/></linearGradient>'
    + '<filter id="b8"><feGaussianBlur stdDeviation="8"/></filter></defs>'
    + '<style>.dr{opacity:0;animation:drin 1.4s ease-out forwards}@keyframes drin{to{opacity:1}}.st{stroke-dasharray:0 400;animation:fall 6s ease-in infinite}@keyframes fall{0%{stroke-dasharray:0 400}60%,100%{stroke-dasharray:300 400}}</style>'
    + '<rect width="1600" height="900" fill="url(#gl)"/>'
    + [[180,610,20,'#ffcf7a'],[420,640,32,'#ffb46a'],[760,600,24,'#9ad0ff'],[1020,650,36,'#ffd38a'],[1320,620,22,'#ff8a6a']].map(([x, y, rr, c]) => '<circle cx="'+x+'" cy="'+y+'" r="'+rr+'" fill="'+c+'" opacity=".35" filter="url(#b8)"/>').join('')
    + '<rect width="1600" height="900" fill="url(#rf)"/>'
    + '<rect x="1060" y="260" width="300" height="190" rx="8" fill="none" stroke="#5b9bd5" stroke-opacity=".18" stroke-width="4"/>'
    + '<text x="1210" y="370" fill="#9fb0bf" fill-opacity=".22" font-size="22" text-anchor="middle" font-family="sans-serif">오프라인</text>'
    + drops(40, 40, 1520, 640, 70, 23, true)
    + '<path d="M0 720 L1600 700 L1600 900 L0 900z" fill="url(#dk)"/>'
    + '<g transform="translate(640 760) rotate(-8)"><path d="M-150 0 Q0 -150 150 0" fill="none" stroke="#15181b" stroke-width="16" stroke-linecap="round"/>'
    + '<ellipse cx="-150" cy="10" rx="44" ry="30" fill="#202428"/><ellipse cx="150" cy="10" rx="44" ry="30" fill="#202428"/><ellipse cx="-150" cy="6" rx="30" ry="18" fill="#2e3439"/>'
    + '<path d="M-150 30 q-20 60 30 90" stroke="#202428" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="-118" cy="122" r="6" fill="#2a3035"/></g>'
    + '<path d="M820 820 Q1000 780 1600 840" stroke="#15181b" stroke-width="6" fill="none"/>'
    + '</svg>';
}

/* ───────── 상담 PC 패널: 탭 4개, 이상한 점 3가지 ───────── */
const ITEMS = {
  name:  { msg:'본인 인증이 끝나야 이름이 보인다. 아직이다.' },
  phone: { msg:'7402. 고객이 말한 번호와 같다.' },
  line:  { msg:'19시 2분, 비대면 개통. 고객이 받았다는 문자와 시각이 맞는다.' },
  type:  { msg:'긴급 표시. 고객은 정말 놀란 목소리였다.' },
  hist:  { msg:'이 고객은 처음 전화했다.' },
  status:{ msg:'박팀장 이름 옆에 초록불. 「근무 중」이라고 떠 있다.' },
  last:  { msg:'「한 글자도 바꾸지 말고. 끊기지 않게.」 끊기면 안 되는 이유가 뭘까.' },
  jung:  { msg:'오늘 팀장 대행은 정 파트장님. 급한 지시는 원래 정 파트장님이 한다.' },
  choi:  { msg:'최 선배는 병가. 그래서 옆자리가 텅 비었다.' },
  me:    { msg:'퇴사 예정. 다음 주면 이 표에서 내 이름이 빠진다.' },
  han:   { msg:'한 선배는 외부 교육.' },
  path:  { msg:'늘 쓰는 사내 녹취 서버.' },
  list:  { msg:'오늘 녹취 세 건. 지금 통화가 세 번째.' },
  off:   { a:true, clue:'c2_offteam', msg:'박팀장 — 연차. 오늘은 출근하지 않는 날이다. 그런데 메신저는 「근무 중」. 지시도 그 계정에서 왔다.' },
  sent:  { a:true, clue:'c2_split', msg:'문장마다 낯선 말이 끼어 있다. 「삼십팔」 「억」 「이체에」 「동의합니다」 「전액 이체」. 떼어 내면 전혀 다른 문장이 된다.' },
  copy:  { a:true, clue:'c2_copy', msg:'녹취 사본을 밖으로 보내 달라는 요청. 상담 녹취는 사내 서버 밖으로 못 나간다. 요청한 계정은 박팀장.' },
};
const TAB_OF = { off:'duty', sent:'msg', copy:'rec' };
function it(k, label, value, extra = ''){ return '<button type="button" class="c2it'+(extra ? ' '+extra : '')+'" data-k="'+k+'"><span class="k">'+label+'</span><span class="v">'+value+'</span></button>'; }
function row(k, name, time, note){ return '<button type="button" class="c2it row" data-k="'+k+'"><span class="k">'+name+'</span><span class="m">'+time+'</span><span class="v">'+note+'</span></button>'; }
const TABS = {
  info: () => '<div class="c2h">고객 정보 <span class="c2dim">본인 인증 진행 중</span></div>'
    + it('name', '고객명', '본인 인증 전 — 표시되지 않음') + it('phone', '휴대폰', '010-****-7402')
    + it('line', '신규 개통', '알뜰폰 「모아모바일」 010-****-1193 · 19:02 · 비대면')
    + it('type', '상담 유형', '명의도용 신고 · <span class="c2off">긴급</span>') + it('hist', '지난 상담', '없음'),
  msg: () => '<div class="c2h">사내 메신저 <span class="c2dim">고객보호2팀</span></div>'
    + it('status', '대화 상대', '<span style="color:#5af08a">●</span> 박○○ 팀장 · 근무 중')
    + '<div class="c2line"><b>19:13 박팀장</b> 특수 보안 민원. 내가 보내는 확인 문장 5개, 반드시 고객이 소리 내어 읽게 할 것. 녹취 필수.</div>'
    + '<button type="button" class="c2it sent" data-k="sent"><span class="c2dim">19:13 박팀장 — 확인 문장</span><ol>' + SENT.map(s => '<li>'+fragHTML(s)+'</li>').join('') + '</ol></button>'
    + it('last', '19:14 박팀장', '한 글자도 바꾸지 말고. 끊기지 않게.'),
  duty: () => '<div class="c2h">4층 고객보호2팀 · 오늘 근무표 <span class="c2dim">야간조</span></div>'
    + row('off', '박○○ 팀장', '—', '<span class="c2off">연차</span>') + row('jung', '정○○ 파트장', '13:00~22:00', '팀장 대행')
    + row('choi', '최○○', '18:00~03:00', '병가') + row('me', '이수민', '18:00~03:00', '퇴사 예정(다음 주)') + row('han', '한○○', '19:00~04:00', '외부 교육'),
  rec: () => '<div class="c2h">통화 녹취 <span class="c2rec" id="c2recT">녹음 중 04:12</span></div>'
    + '<svg viewBox="0 0 600 70" style="width:100%;height:auto;display:block;margin-bottom:6px"><rect width="600" height="70" fill="#081018" rx="6"/><path id="c2mini" fill="none" stroke="#6fd3a0" stroke-width="2"/></svg>'
    + it('path', '저장 위치', '<span style="font-family:monospace">//rec-04/고객보호2팀/</span>')
    + it('copy', '사본 요청', '1건 · 요청 계정: 박○○(원격) · 받는 곳: <span class="c2off">외부 주소</span>')
    + it('list', '오늘 녹취', '3건'),
};
function pcPanel(){
  return new Promise(res => {
    css();
    const box = document.createElement('div'); box.className = 'tab wide c2';
    box.innerHTML = '<div class="c2top"><b>세움텔레콤 고객보호 상담 시스템</b><span class="c2rec">통화 대기 중</span></div>'
      + '<div class="c2tabs" role="tablist">' + [['info','고객 정보'],['msg','사내 메신저'],['duty','근무표'],['rec','통화 녹취']].map(([k, n]) => '<button type="button" class="c2tb" data-t="'+k+'">'+n+'</button>').join('') + '</div>'
      + '<div class="c2body"></div>'
      + '<div class="c2foot"><div class="c2msg">탭을 오가며 <b style="color:#d9c27a">이상한 점 3가지</b>를 찾아 누르세요. <span class="c2n">(0/3)</span></div>'
      + '<button type="button" class="choice act" id="c2pcDone" hidden>메신저로 팀장님을 떠본다</button></div>';
    const close = panel(box), body = box.querySelector('.c2body'), msg = box.querySelector('.c2msg');
    const found = new Set(), f = G.state.flags; let cur = 'info', raf = 0, hintT;
    const say2 = t => { msg.innerHTML = ''; msg.textContent = t + ' '; const n = document.createElement('span'); n.className = 'c2n'; n.textContent = '(' + found.size + '/3)'; msg.appendChild(n); };
    function mini(now){ // 녹취 탭 파형
      raf = requestAnimationFrame(mini); const p = box.querySelector('#c2mini'); if (!p) return;
      let d = 'M0 35'; for (let i = 0; i <= 150; i++){ const x = i*4, a = (Math.sin(i*.9 + now/180) + Math.sin(i*.31 - now/400))*(8 + 10*Math.abs(Math.sin(now/700 + i*.05))); d += ' L'+x+' '+(35 + a).toFixed(1); }
      p.setAttribute('d', d);
      const s = 252 + Math.floor((now - t0)/1000), t = box.querySelector('#c2recT'); if (t) t.textContent = '녹음 중 ' + String(Math.floor(s/60)).padStart(2, '0') + ':' + String(s%60).padStart(2, '0');
    }
    const t0 = performance.now();
    function show(k){
      cur = k; box.querySelectorAll('.c2tb').forEach(b => { b.classList.toggle('on', b.dataset.t === k); b.setAttribute('aria-selected', b.dataset.t === k); });
      body.innerHTML = TABS[k](); body.scrollTop = 0;
      body.querySelectorAll('.c2it').forEach(b => { if (found.has(b.dataset.k)) b.classList.add('found'); b.onclick = () => pick(b); });
    }
    function pick(b){
      const k = b.dataset.k, I = ITEMS[k]; S2.key();
      if (!I.a){ say2(I.msg + (k === 'status' && found.has('off') ? ' 연차인데.' : '')); return; }
      if (found.has(k)){ say2(I.msg); return; }
      found.add(k); b.classList.add('found'); if (A.ctx) SND.tick(A.ctx.currentTime, 2600, .3); clue(I.clue);
      box.querySelector('.c2tb[data-t="'+TAB_OF[k]+'"]').classList.remove('pulse');
      say2(I.msg);
      if (k === 'off') f.c2_offFound = true;
      if (found.size === 3){ const d = box.querySelector('#c2pcDone'); d.hidden = false; d.scrollIntoView({ block:'nearest' }); d.focus({ preventScroll:true }); }
      else armHint();
    }
    function armHint(){
      clearTimeout(hintT);
      hintT = setTimeout(() => { if (found.size >= 3) return;
        const left = Object.keys(TAB_OF).find(k => !found.has(k)), tb = box.querySelector('.c2tb[data-t="'+TAB_OF[left]+'"]');
        tb.classList.add('pulse');
        say2('도움말: 「' + tb.textContent + '」 탭을 열어 줄마다 눌러 보세요. 평소와 다른 것이 있습니다.'); }, 30000);
    }
    box.querySelectorAll('.c2tb').forEach(b => b.onclick = () => { S2.key(); show(b.dataset.t); });
    box.querySelector('#c2pcDone').onclick = () => { clearTimeout(hintT); cancelAnimationFrame(raf); close(); res(); };
    show('info'); raf = requestAnimationFrame(mini); armHint();
    box.querySelector('.c2tb').focus({ preventScroll:true });
  });
}

/* ───────── 메신저 떠보기 → 녹취 유출 → 추가 증거 ───────── */
function probePanel(){
  return new Promise(res => {
    css();
    const f = G.state.flags;
    const box = document.createElement('div'); box.className = 'tab wide c2';
    box.innerHTML = '<div class="c2top"><b>사내 메신저 — 박○○ 팀장</b><span class="c2rec" id="c2st" style="color:#5af08a">근무 중</span></div>'
      + '<div class="c2xfer" hidden></div>'
      + '<div class="c2log" aria-live="polite"></div>'
      + '<div class="c2head">[헤드셋] 고객: …</div>'
      + '<div class="c2note"></div>'
      + '<div class="c2opts"></div>';
    const close = panel(box);
    const log = box.querySelector('.c2log'), head = box.querySelector('.c2head'), note = box.querySelector('.c2note'), opts = box.querySelector('.c2opts'), xfer = box.querySelector('.c2xfer');
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const add = (who, text, me) => { const d = document.createElement('div'); d.className = 'c2b' + (me ? ' me' : ''); d.innerHTML = '<small></small><span></span>';
      d.querySelector('small').textContent = who; d.querySelector('span').textContent = text; log.appendChild(d); log.scrollTop = log.scrollHeight; return d; };
    const sys = t => { const d = document.createElement('div'); d.className = 'c2sys'; d.textContent = t; log.appendChild(d); log.scrollTop = log.scrollHeight; return d; };
    async function boss(text, ms = 1400){
      const t = document.createElement('div'); t.className = 'c2typing'; t.textContent = '박팀장 님이 입력 중…'; log.appendChild(t); log.scrollTop = log.scrollHeight;
      await sleep(ms); t.remove(); S2.ding(); return add('박팀장', text);
    }
    function ask(list, prompt){
      note.textContent = prompt || '';
      return new Promise(r => { opts.innerHTML = '';
        list.forEach((o, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'choice'; b.textContent = o;
          b.onclick = () => { opts.innerHTML = ''; r(i); }; opts.appendChild(b); });
        opts.lastChild.scrollIntoView({ block:'nearest' }); opts.firstChild.focus({ preventScroll:true }); });
    }
    const headset = t => { head.textContent = '[헤드셋] ' + t; };
    (async () => {
      const old = [add('박팀장', '특수 보안 민원. 내가 보내는 확인 문장 5개, 반드시 고객이 소리 내어 읽게 할 것. 녹취 필수.'),
        add('박팀장', '확인 문장 1~5 (첨부)'), add('박팀장', '한 글자도 바꾸지 말고. 끊기지 않게.'), add('나', '고객 낭독 끝났습니다.', true)];
      headset('고객: (거친 숨소리. 빗소리.)');
      // 1. 떠보기
      const r1 = await ask(['「팀장님, 오늘 연차 아니셨어요?」', '「팀장님, 지난주에 말씀하신 제 송별회 장소 정해졌어요?」', '「2번 문장은 왜 숫자를 한글로 풀어 읽게 하나요?」'], '팀장님께 무엇을 물어볼까. 진짜 팀장님이라면 알 만한 것을.');
      const myQ = ['팀장님, 오늘 연차 아니셨어요?', '팀장님, 지난주에 말씀하신 제 송별회 장소 정해졌어요?', '2번 문장은 왜 숫자를 한글로 풀어 읽게 하나요?'][r1];
      add('나', myQ, true); S2.key(); note.textContent = '';
      await boss(['급한 건이라 집에서 잠깐 접속했어요. 다음 진행하세요.', '그건 나중에 얘기합시다. 지금은 민원부터.', '보안 규정입니다. 묻지 말고 진행하세요.'][r1], 1800);
      note.textContent = ['대답이 너무 빠르다. 연차 날 집에서, 이 시간에.', '송별회 같은 건 없다. 팀장님이 「우리 팀은 그런 거 안 한다」고 딱 잘랐었다.', '그런 규정은 들어 본 적이 없다. 3년 동안 한 번도.'][r1];
      f.c2_probe = r1;
      await sleep(2200);
      // 2. 고객 쪽 시간 벌기
      headset('고객: 저기요, 아직이에요? 다 읽었잖아요. 이제 막아 주시는 거죠?');
      const r2 = await ask(['(고객에게) 「전산 확인 중입니다. 조금만 기다려 주세요.」', '(고객에게) 「혹시 문자를 보낸 번호를 불러 주실 수 있을까요?」'], '고객이 기다리고 있다.');
      headset(r2 ? '고객: 번호요? 잠깐만요… 1588로 시작하는데… 비 때문에 화면이 잘 안 보여서…' : '고객: …네. 빨리 좀 부탁드려요. 비가 점점 와서요.');
      note.textContent = '';
      await sleep(1800);
      // 3. 한 번 더
      const r3 = await ask(['「녹취는 정 파트장님께 먼저 보고드릴게요.」', '「팀장님 휴대폰으로 지금 전화드려도 될까요?」'], '한 번 더. 이번에는 확실하게.');
      add('나', ['녹취는 정 파트장님께 먼저 보고드릴게요.', '팀장님 휴대폰으로 지금 전화드려도 될까요?'][r3], true); S2.key();
      await boss('…', 2600);
      await boss('이수민 씨는 다음 주에 그만두죠.', 2000);
      await boss('조용히 마무리하는 게 서로 좋을 텐데.', 1800);
      note.textContent = '등골이 서늘해진다. 이 사람은 내가 누군지 안다.';
      await sleep(2000);
      // 4. 녹취 유출과 기록 삭제
      note.textContent = '';
      xfer.hidden = false;
      xfer.innerHTML = '<div style="display:flex;justify-content:space-between;gap:8px"><b style="color:#ff9a9a">통화 녹취 원격 전송 중</b><span id="c2pct" style="font-family:monospace">0%</span></div>'
        + '<div class="c2bar"><i></i></div><div class="c2path">//rec-04/고객보호2팀/call_0715.wav</div>';
      const bar = xfer.querySelector('i'), pct = xfer.querySelector('#c2pct'), path = xfer.querySelector('.c2path');
      caption('[경고음 — 파일 전송]', 2600); S2.beep();
      for (let p = 0; p <= 100; p += 4){
        bar.style.width = p + '%'; pct.textContent = p + '%';
        if (p === 56){ path.innerHTML = '//203.0.113.47/<span class="c2cw">CLOCKWORK</span>/voice_src/call_0715.wav'; S2.key(); await sleep(500); path.textContent = '//203.0.113.47/••••••••/voice_src/••••'; }
        if (p % 16 === 0){ const o = old.find(d => !d.classList.contains('del')); if (o){ o.classList.add('del'); } }
        await sleep(150);
      }
      path.textContent = '전송 완료 · 원본 삭제됨';
      log.querySelectorAll('.c2b').forEach(d => d.classList.add('del'));
      await sleep(500); log.querySelectorAll('.c2b').forEach(d => d.remove()); sys('대화 기록이 삭제되었습니다.');
      const warn = document.createElement('div'); warn.className = 'c2warn';
      warn.innerHTML = '⚠ 비정상 접속 감지<br>계정: 박○○(팀장) · 동시 접속 2곳<br>접속지 IP: 203.0.113.47 (해외 경유)<br>마지막 작업: 녹취 원본 삭제 · 메신저 기록 삭제';
      xfer.appendChild(warn);
      note.textContent = '방금, 경로 글자가 0.5초쯤 다른 것으로 바뀌었다가 사라졌다.';
      // 5. 다시 보기 (CLOCKWORK을 놓치지 않게)
      let ht = setTimeout(() => { const b = opts.firstChild; if (b){ b.classList.add('act'); note.textContent = '도움말: 아래 단추를 누르면 방금 스친 화면을 멈춰서 볼 수 있습니다.'; } }, 25000);
      await ask(['되감기: 방금 스친 경로를 멈춰서 본다'], note.textContent);
      clearTimeout(ht);
      path.innerHTML = '<span style="color:#9aa7b1">[되감기 0.5초]</span> //203.0.113.47/<span class="c2cw">CLOCKWORK</span>/voice_src/call_0715.wav';
      clue('c2_clockwork');
      note.textContent = '「CLOCKWORK」. 시계 장치. 우리 회사 폴더 이름이 아니다.';
      await sleep(2200);
      // 6. 추가 증거
      const ev = await ask(['이 경고 화면을 캡처해 개인 메일로 보낸다', '업무 화면 외부 반출은 규정 위반이다. 창을 닫는다'], '기록이 지워지고 있다. 이 경고 창도 곧 사라질 것이다.');
      f.ev2 = ev === 0;
      if (ev === 0){ flash(); SND.shutter(); caption('[찰칵 — 화면 캡처]'); note.textContent = '캡처 1장. 개인 메일 「보낸 편지함」으로 들어갔다.'; }
      else { note.textContent = '창을 닫는다. 경고도, 주소도, 화면에서 사라진다.'; xfer.hidden = true; }
      box.querySelector('#c2st').textContent = '오프라인'; box.querySelector('#c2st').style.color = '#8a949d';
      sys('박팀장님이 오프라인 상태입니다.');
      await sleep(2200);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'choice act'; b.textContent = '메신저 창에서 눈을 뗀다';
      opts.innerHTML = ''; opts.appendChild(b); note.textContent = ''; b.scrollIntoView({ block:'nearest' }); b.focus({ preventScroll:true });
      b.onclick = () => { close(); res(); };
    })();
  });
}

/* ───────── 남은 임시 파일: 잘라 붙인 녹취 파형 ───────── */
const SPLICE = [
  { w:'본인', from:1, syl:2 }, { w:'서…재', from:1, syl:2, nz:true }, { w:'는', from:1, syl:1 },
  { w:'삼십팔', from:2, syl:3 }, { w:'억', from:2, syl:1 }, { w:'원', from:3, syl:1 },
  { w:'이체에', from:3, syl:3 }, { w:'동의합니다', from:5, syl:5 },
];
const SYL = .19, GAP = .07;
function spliceTimes(){ let t = 0; return SPLICE.map(s => { const a = t; t += s.syl*SYL; const b = t; t += GAP; return { ...s, a, b }; }); }
function wavePanel(){
  return new Promise(res => {
    css();
    const seg = spliceTimes(), T = seg[seg.length - 1].b, W = 1000, X0 = 30, X1 = 970, sx = t => X0 + (X1 - X0)*t/T;
    const nums = ['','①','②','③','④','⑤'], r = seeded(77);
    let bars = '', seams = '', labels = '';
    seg.forEach((s, i) => {
      for (let x = sx(s.a); x < sx(s.b); x += 5){
        const k = (x - sx(s.a))/(sx(s.b) - sx(s.a)), syl = (k*s.syl) % 1, env = Math.sin(Math.PI*syl)*.85 + .15;
        const h = s.nz ? 30 + r()*55 : env*(22 + r()*48);
        bars += '<rect x="'+x.toFixed(1)+'" y="'+(110 - h).toFixed(1)+'" width="3" height="'+(h*2).toFixed(1)+'" rx="1.5" fill="'+(s.nz ? '#6c7680' : (i%2 ? '#6fd3a0' : '#5fb8d8'))+'" class="c2wb'+i+'"/>';
      }
      if (i) seams += '<line x1="'+sx(s.a - GAP/2).toFixed(1)+'" y1="20" x2="'+sx(s.a - GAP/2).toFixed(1)+'" y2="200" stroke="#ff5a5a" stroke-width="1.5" stroke-dasharray="4 4" opacity=".7"/>';
      labels += '<text x="'+sx((s.a + s.b)/2).toFixed(1)+'" y="214" fill="#9aa7b1" font-size="14" text-anchor="middle" font-family="sans-serif">'+nums[s.from]+'</text>';
    });
    const box = document.createElement('div'); box.className = 'tab wide c2';
    box.innerHTML = '<div class="c2top"><b>통화 녹취 — 남은 임시 파일</b><span class="c2dim" style="font-family:monospace">test_splice_03.wav · 00:04</span></div>'
      + '<svg class="c2wave" viewBox="0 0 '+W+' 224" xmlns="http://www.w3.org/2000/svg"><rect width="'+W+'" height="224" fill="#06090c"/>'
      + '<line x1="'+X0+'" y1="110" x2="'+X1+'" y2="110" stroke="#1f2a33" stroke-width="1"/>' + bars + seams + labels
      + '<line id="c2ph" x1="'+X0+'" y1="14" x2="'+X0+'" y2="200" stroke="#d9c27a" stroke-width="2.5"/></svg>'
      + '<div class="c2sub" aria-live="polite">&nbsp;</div>'
      + '<div class="c2foot"><button type="button" class="hbtn" id="c2play" style="min-width:7em;min-height:44px">▶ 재생</button>'
      + '<div class="c2msg">빨간 점선은 잘라 붙인 자리. 아래 번호는 고객이 읽은 확인 문장 번호다.</div>'
      + '<button type="button" class="choice act" id="c2wDone" hidden>헤드셋을 벗는다</button></div>';
    const close = panel(box), ph = box.querySelector('#c2ph'), sub = box.querySelector('.c2sub'), play = box.querySelector('#c2play'), msg = box.querySelector('.c2msg');
    let playing = false, raf = 0, plays = 0;
    const hint = setTimeout(() => { if (!plays){ play.style.boxShadow = '0 0 14px #d9c27a'; msg.textContent = '도움말: ▶ 재생을 눌러 들어 보세요.'; } }, 25000);
    play.onclick = () => {
      if (playing) return; playing = true; play.textContent = '재생 중…';
      const c0 = A.ctx ? A.ctx.currentTime + .08 : 0;
      if (A.ctx) seg.forEach((s, i) => {
        for (let k = 0; k < s.syl; k++) S2.syl(c0 + s.a + k*SYL, SYL*.92, s.nz ? 128 : 132 + (i%3)*6, s.nz ? .07 : .16);
        if (s.nz) S2.hiss(c0 + s.a, s.b - s.a, .22);
        if (i) SND.tick(c0 + s.a - GAP/2, 900, .06);
      });
      const t0 = performance.now();
      (function step(now){
        const t = (now - t0)/1000; ph.setAttribute('x1', sx(Math.min(t, T))); ph.setAttribute('x2', sx(Math.min(t, T)));
        sub.innerHTML = seg.filter(s => t >= s.a).map(s => s.nz ? '<span class="nz">서▒…재</span>' : s.w).join(' ').replace(' 는', '는').replace(' 억', '억') || '&nbsp;';
        if (t < T + .3){ raf = requestAnimationFrame(step); return; }
        playing = false; plays++; play.textContent = '↺ 다시 듣기';
        caption('[녹취 재생 — 「본인 서…재는 38억 원 이체에 동의합니다」]', 5200);
        if (plays === 1){ clue('c2_voice'); msg.textContent = '「본인 서…재는 38억 원 이체에 동의합니다.」 고객이 읽은 다섯 문장에서 잘라 낸 말들이다.';
          const d = box.querySelector('#c2wDone'); d.hidden = false; d.focus({ preventScroll:true }); }
      })(t0);
    };
    box.querySelector('#c2wDone').onclick = () => { clearTimeout(hint); cancelAnimationFrame(raf); close(); res(); };
    play.focus({ preventScroll:true });
  });
}

/* ───────── 대본 ───────── */
const show = id => { const e = document.getElementById(id); if (e) e.style.display = ''; };
const hide = id => { const e = document.getElementById(id); if (e) e.style.display = 'none'; };
async function enterBooth(clock){
  css(); setScene(booth()); FX.rainRect = null; setClock(clock || '19:15 · 빗방울'); hud(true);
  loopStart('hum', SND.hum, .3); loopStart('buzz', SND.buzz, .5); loopStart('rain', SND.rain, .12);
  bgm('ch2');
  const f = G.state.flags;
  if (f.c2_popup && !f.c2_hung) show('popup');
  if (f.c2_hung){ show('offline'); const l = document.getElementById('phoneLed'); if (l) l.style.display = 'none'; const t = document.getElementById('phTxt'); if (t) t.textContent = '통화 종료'; }
}
const secs = {
  async intro(){
    stopAllLoops(.5); setScene(''); FX.rainRect = null; setClock(''); hud(false);
    await black(true, 10);
    await card('제 2 장', '연차 중인 팀장님', '19:15 · 빗방울');
    loopStart('hum', SND.hum, .3, 2); loopStart('buzz', SND.buzz, .5, 2);
    await wait(900);
    S2.ring(); caption('[헤드셋 수신음]'); await wait(1300); S2.ring(); await wait(1100);
    await say('', '형광등 아래로 빈 부스가 줄지어 있다. 불 켜진 자리는 하나뿐이다.');
    await say('', '이수민, 스물일곱. 야간 고객센터 상담원. 퇴사까지 일주일.');
    await say('수민', '마지막 주만큼은 조용히 지나가라.', 'inner');
    S2.ring();
    await say('', '수신 단추를 누른다.');
    S2.beep();
    return 'call';
  },
  async call(){
    await enterBooth('19:15 · 빗방울'); await black(false, 1200);
    caption('[헤드셋 너머 — 거친 숨소리]', 3200);
    await say('수민', '안녕하세요, 고객보호센터 이수민입니다.');
    await say('고객', '여보세요?! 제 명의로 알뜰폰이 개통됐다는 문자가 왔어요!');
    await say('고객', '저는 그런 거 신청한 적 없어요. 당장 막아 주세요.');
    await say('수민', '많이 놀라셨죠. 바로 도와드릴게요. 먼저 본인 확인부터 할게요.');
    await say('수민', '지금 거신 휴대폰 번호, 뒷자리가 7402 맞으세요?');
    await say('고객', '네, 7402요. 맞아요.');
    clue('c2_7402');
    loopVol('rain', .26, 2); caption('[통화 너머 — 빗소리, 지나가는 차 소리]', 3600);
    await say('', '헤드셋 너머로 차 지나가는 소리. 그리고 빗소리.');
    await say('고객', '죄송해요, 밖이라서요. 방금 비가 오기 시작했어요.');
    S2.ding(); show('popup'); G.state.flags.c2_popup = true; caption('[메신저 알림음 — 띵동]');
    await say('', '모니터 구석에 붉은 창이 뜬다. 사내 메신저, 긴급 표시.');
    await say('박팀장 (메신저)', '특수 보안 민원. 내가 보내는 확인 문장 5개, 반드시 고객이 소리 내어 읽게 할 것.');
    await say('박팀장 (메신저)', '녹취 필수. 한 글자도 바꾸지 말고.');
    await say('수민', '팀장님이 이 시간에?', 'inner');
    await say('수민', '고객님, 보안 절차라서요. 화면에 나오는 문장을 그대로 따라 읽어 주시겠어요?');
    await say('고객', '…네. 빨리 해요. 뭐든 할게요.');
    await say('고객', plain(SENT[0]));
    await say('', '이름은 화면에 가림 처리되어 나온다. 본인 인증이 끝나기 전에는 늘 그렇다.');
    await say('고객', plain(SENT[1]));
    await say('고객', plain(SENT[2]));
    await say('고객', plain(SENT[3]));
    await say('고객', plain(SENT[4]));
    await say('수민', '2번은 왜 숫자를 한글로 풀어 읽게 하지. 문장도 다 어딘가 삐걱거려.', 'inner');
    await say('고객', '다 읽었어요. 이제 막아 주시는 거죠?');
    await say('수민', '네, 확인할 것이 몇 가지 있어서요. 잠시만 기다려 주시겠어요?');
    S2.hold(); caption('[통화 대기음]');
    return 'booth';
  },
  async booth(){
    if (!document.getElementById('booth')){ await enterBooth('19:16 · 빗방울'); await black(false, 800); }
    setClock('19:16 · 빗방울');
    const f = G.state.flags;
    await explore({
      prompt: '고객은 대기 중이다. 둘러볼 곳을 누르세요.',
      need: ['window', 'teamseat'],
      action: '상담 PC의 창들을 하나씩 확인한다',
      spots: [
        { id:'window', label:'창밖', x:70, y:160, w:260, h:360, look: async () => {
          await say('', '유리에 빗방울이 하나, 둘 맺힌다. 방금 시작된 비다.');
          await say('수민', '고객도 밖이라고 했지. 헤드셋 너머에서 들리던 그 빗소리.', 'inner');
          await say('수민', '우산 안 가져왔는데.', 'inner');
          clue('c2_rain');
        }},
        { id:'teamseat', label:'팀장 자리', x:1290, y:270, w:240, h:160, look: async () => {
          await say('', '창가 쪽 팀장 자리. 모니터는 꺼져 있고, 의자는 책상 밑에 반듯이 밀려 있다.');
          await say('', '가방도, 컵도 없다. 오늘 하루 아무도 앉지 않은 자리처럼.');
          await say('수민', '그럼 메신저는 어디서 보내시는 거지.', 'inner');
          f.c2_seat = true;
        }},
        { id:'note', label:'칸막이 쪽지', x:1150, y:290, w:110, h:150, look: async () => {
          await say('', '노란 포스트잇. 「퇴사 D-7」. 그 아래 작게, 「참자」.');
          await say('수민', '참자. 일주일만.', 'inner');
        }},
        { id:'phone', label:'전화기', x:1104, y:596, w:236, h:94, look: async () => {
          await say('', '전화기 화면에 「통화 중 · 010-****-7402」. 빨간 불이 깜빡인다.');
          await say('', '고객은 끊지 않고 기다리고 있다.');
        }},
        { id:'mug', label:'머그컵', x:404, y:560, w:120, h:110, look: async () => {
          await say('', '아까 타 둔 커피는 식었다. 컵에 새겨진 글씨, 「고객이 먼저」.');
          await say('수민', '회사 기념품. 나갈 때 두고 가야지.', 'inner');
        }},
      ],
    });
    return 'pc';
  },
  async pc(){
    if (!document.getElementById('booth')){ await enterBooth('19:18 · 빗방울'); await black(false, 800); }
    setClock('19:18 · 빗방울');
    await say('수민', '고객 정보, 메신저, 근무표, 녹취. 하나씩 보자.', 'inner');
    showDlg(false);
    await pcPanel();
    await say('수민', '팀장님은 오늘 연차야. 그런데 팀장님 계정이 지금 나한테 지시를 하고 있어.', 'inner');
    await say('수민', '그리고 그 문장들. 고객 목소리에서 무언가를 오려 내려는 거야.', 'inner');
    await say('수민', '녹취 사본은 밖으로 보내 달라고 해 두었고.', 'inner');
    await say('수민', '확인해 보자. 저쪽이 진짜 팀장님인지.', 'inner');
    return 'probe';
  },
  async probe(){
    if (!document.getElementById('booth')){ await enterBooth('19:21 · 빗방울'); await black(false, 800); }
    setClock('19:21 · 빗방울');
    showDlg(false);
    await probePanel();
    const f = G.state.flags;
    S2.busy(); caption('[통화 끊김 — 뚜, 뚜, 뚜]', 3200); loopVol('rain', .12, 1.5);
    f.c2_hung = true; hide('popup'); show('offline');
    const l = document.getElementById('phoneLed'); if (l) l.style.display = 'none';
    const t = document.getElementById('phTxt'); if (t) t.textContent = '통화 종료';
    await say('', '헤드셋에서 신호음만 울린다. 고객 쪽이 끊겼다.');
    await say('', '메신저에는 한 줄만 남았다. [박팀장님이 오프라인 상태입니다]');
    await say('수민', '팀장님이 아니었어. 처음부터.', 'inner');
    if (f.ev2) await say('수민', '메일은 보냈다. 어차피 다음 주면 나가는 사람이야.', 'inner');
    else await say('수민', '창은 닫았다. 나는 아무것도 못 본 거야.', 'inner');
    await say('', '녹취 목록 맨 아래에 처음 보는 파일이 하나 남아 있다. 원본을 빼 가면서 흘린 임시 파일.');
    return 'wave';
  },
  async wave(){
    if (!document.getElementById('booth')){ await enterBooth('19:24 · 빗방울'); await black(false, 800); }
    setClock('19:24 · 빗방울');
    await say('수민', '「test_splice_03」. 재생해 보자.', 'inner');
    showDlg(false);
    await wavePanel();
    clue('c2_voice');
    await say('수민', '방금 그 고객이 읽은 문장들이야. 잘라서, 이어 붙였어.', 'inner');
    await say('수민', '본인, 이름, 38억 원, 이체에 동의합니다.', 'inner');
    await say('수민', '그 사람 목소리로.', 'inner');
    await say('수민', '이름 부분만 지직거려서 잘 안 들려. 서… 뭐였지.', 'inner');
    return 'ending';
  },
  async ending(){
    await black(true, 1400);
    loopStop('hum', 2); loopStop('buzz', 2); loopStart('rain', SND.rain, .12); setClock('');
    setScene(endScene()); hud(true);
    await black(false, 1600);
    await say('', '수민은 헤드셋을 벗어 책상에 내려놓았다.');
    await say('', '창에 빗방울이 늘어난다. 아까보다 굵다.');
    await say('수민', '신고해야 하나. 누구한테. 팀장님한테?', 'inner');
    await say('수민', '일주일만 버티면 되는데.', 'inner');
    S2.ring(); caption('[헤드셋 수신음]');
    await say('', '다음 콜이 들어온다. 수민은 다시 헤드셋을 썼다.');
    await say('수민', '안녕하세요, 고객보호센터 이수민입니다.');
    showDlg(false);
    await black(true, 2200);
    stopAllLoops(2.5); bgm(null);
    await wait(800);
    await motif(2);
    await card('제 2 장 끝', '이수민의 밤', '콜센터 4층');
    return 'end';
  },
  async end(){
    showDlg(false); setScene(''); await black(true, 10);
    await chapterEnd(2, G.state.flags.ev2 ? '비정상 접속 화면을 캡처해 개인 메일로 보냈다' : '남기지 않았다');
    return null;
  },
};

window.CH2 = { no:2, title:'연차 중인 팀장님', first:'intro', secs, CLUES };
})();
