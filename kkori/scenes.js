// 장소와 의뢰. 물체 위치는 x0 + v*t, 뛰기·눈·오르내림은 rules.js의 때 함수로 정해져 언제 다시 찍어도 같다.
const dog = (x0, v = 110) => ({ kind: 'dog', x0, v, L: 213, y: 588 });
const man = (x0, v = 62) => ({ kind: 'man', x0, v, L: 96, y: 560 });
const kid = (x0, v = -60) => ({ kind: 'kid', x0, v, L: 72, y: 570 });
const bus = (x0, v = -150) => ({ kind: 'bus', x0, v, L: 300, y: 491 });
const gull = (x0, v = 58, y = 170) => ({ kind: 'gull', x0, v, L: 56, y });
const bench = x0 => ({ kind: 'bench', x0, v: 0, L: 130, y: 536 });
const chief = (x0, v = 55) => ({ kind: 'chief', x0, v, L: 88, y: 558 });
const porter = (x0, v = 80) => ({ kind: 'porter', x0, v, L: 88, y: 572 });
const cart = (x0, v = 80) => ({ kind: 'cart', x0, v, L: 215, y: 574 });
const pigeon = (x0, v = 0) => ({ kind: 'pigeon', x0, v, L: 46, y: 592 });
const cat = x0 => ({ kind: 'cat', x0, v: 0, L: 62, y: 590 });
const TALL = [150, 122, 125, 156, 112], AT = [90, 300, 510, 720, 930];
const gym = (n, x0, o) => ({ kind: 'gym', who: n, look: n, x0, v: 0, L: 120, y: 556, tall: TALL[n], ...o });
const fence = { kind: 'fence', x0: 0, v: 0, L: 1200, y: 562 };
const balloon = (look, x0, y, A, P, p) => ({ kind: 'balloon', look, x0, v: 0, L: 120, y, A, P, p });
const kite = (x0, y = 210) => ({ kind: 'kite', x0, v: 0, L: 480, y, A: 42, P: 2, p: 0 });
const float = (x0, v = 95) => ({ kind: 'float', x0, v, L: 310, y: 574 });
const truck = (look, x0, v, y = 574) => ({ kind: 'truck', look, rev: look === 1, text: look === 1 ? ['달빛', '대행진'] : ['오늘 밤', '여덟 시'], x0, v, L: 262, y });
const band = (x0, v = 70) => ({ kind: 'band', x0, v, L: 92, y: 566 });
const dance = (x0, v = 85) => ({ kind: 'dance', x0, v, L: 440, y: 578 });
const benches = [395, 550, 705].map(bench);

const longer = n => m => !!m.dog && m.dog.tail && m.dog.nose && m.dog.bench > n;
const fit = (a, b) => m => !!m.dog && m.dog.tail && m.dog.nose && m.dog.bench >= a && m.dog.bench <= b;
const flat = n => m => !!m.bus && m.bus.whole && m.bus.bench < n;
const alike = (l, r) => l.length > 1 && Math.max(...l.map(x => x.w)) <= Math.min(...l.map(x => x.w)) * r;
const apart = l => l.every((x, i) => !i || x.from - (l[i - 1].from + l[i - 1].w) >= 8);
const quick = n => m => !m.timeout && m.time <= n;
const all = (l, n, f) => l.length >= n && l.every(x => x.seen && f(x));
const up = g => g.air >= .8, tilted = (b, n) => b.seen && Math.abs(b.tilt) >= n;
const gymsUp = m => m.gyms.filter(g => g.seen && up(g)).length;

const dogHint = m => !m.dog ? '콩이가 더 빨라서 못 따라잡았어요. 콩이보다 조금만 더 빠르게 밀어요.'
  : !m.dog.tail ? '꼬리가 끊겼어요. 꼬리부터 코까지 멈추지 말고 밀어요.'
  : !m.dog.nose ? '얼굴이 나오기 전에 끝났어요. 조금만 더 빠르게 밀어요.'
  : '개와 비슷한 빠르기로 밀수록 길어져요. 조금 더 천천히요.';
const busHint = m => !m.bus ? '버스를 못 만났어요.' : !m.bus.whole && m.bus.from + m.bus.w > 1199 ? '버스가 다 지나가기 전에 사진이 끝났어요. 버스를 만나면 천천히 밀어요.' : !m.bus.whole ? '버스가 지나가는 동안 선이 계속 움직여야 해요.' : '마주 오는 것은 천천히 밀수록 납작해져요.';
const again = who => `한 번 찍었으면 멈춰요. ${who} 선을 앞질러 가면 다시 휙 밀어요.`;
const missed = m => m.gyms.some(g => !g.seen);

// 사진 위에 붙는 이름표와 결과 제목. 첫 번째 것은 찍는 동안 필름 띠에도 보인다
const dogTape = m => m.dog && m.dog.bench >= .1 ? [{ from: m.dog.from, w: m.dog.w, text: `벤치 ${m.dog.bench.toFixed(1)}개`, short: m.dog.bench.toFixed(1), y: 452 }] : [];
const busTape = m => m.bus && m.bus.bench >= .1 ? [{ from: m.bus.from, w: m.bus.w, text: `벤치 ${m.bus.bench.toFixed(1)}개`, short: m.bus.bench.toFixed(1), y: 338 }] : [];
const count = (key, y = 345) => m => m[key].map((r, i) => ({ from: r.from, w: r.w, text: `${i + 1}`, y }));
const gymTape = f => m => m.gyms.filter(g => g.seen).map(g => ({ from: g.from, w: g.w, text: f(g), y: 318 }));
const tiltTape = m => m.balloons.filter(b => b.seen).map(b => ({ from: b.from, w: b.w, text: `${Math.abs(b.tilt)}도`, y: 520 }));
const flip = (r, y) => r ? [{ from: r.from, w: r.w, text: r.mirror ? '뒤집힘' : '그대로', y }] : [];
const dogHead = m => m.dog ? `벤치 ${m.dog.bench.toFixed(1)}개짜리 개` : '개가 안 보여요';
const busHead = m => m.bus ? `벤치 ${m.bus.bench.toFixed(1)}개짜리 버스` : '버스가 안 보여요';
const D = { tape: dogTape, head: dogHead }, B = { tape: busTape, head: busHead }, DB = { tape: m => [...dogTape(m), ...busTape(m)], head: dogHead };
const airTape = { tape: gymTape(g => up(g) ? '붕' : '땅'), head: m => `다섯 중 ${gymsUp(m)}명이 공중에` };

const hops = (P, air, ps) => ps.map((p, n) => gym(n, AT[n], { P, air, p }));

export const PLACES = [
  { id: 'beach', name: '해변 산책로', trick: '빠르기로 늘이고 줄이기', best: ['제일 긴 개', m => m.dog?.tail && m.dog.nose ? m.dog.bench : 0, v => `벤치 ${v.toFixed(1)}개`],
    free: [gull(300), bus(1700), ...benches, man(560), kid(1100), dog(6)], quests: [
    { id: 'tail', title: '꼬리부터 찰칵', say: '우리 콩이를 길쭉하게 찍어 주세요.',
      actors: [gull(300), ...benches, man(620), dog(6)],
      goals: [['꼬리부터 코까지, 벤치 2개보다 길게', longer(2), '벤치 2개보다 길게'], ['벤치 3개보다 길게', longer(3)], ['신사도 한 장에', m => m.men >= 1]], hint: dogHint, ...D, thanks: '우리 콩이가 이렇게 듬직했나요?' },
    { id: 'bus', title: '납작 버스', say: '버스를 주머니에 넣고 싶어요. 바퀴는 둘 다요.',
      actors: [gull(500), bus(1000), ...benches, man(80), kid(1500)],
      goals: [['벤치 하나보다 짧게', flat(1)], ['벤치 반 개쯤으로', flat(.65)], ['아이는 안 납작하게', m => !!m.kid && m.kid.whole && m.kid.ratio >= .8]], hint: busHint, ...B, thanks: '접어서 지갑에 넣을게요.' },
    { id: 'longest', title: '제일 긴 개', say: '벤치 네 개보다 길게요. 얼굴이 꼭 나와야 해요.',
      actors: [gull(240), bus(2050), ...benches, man(560), dog(6)],
      goals: [['벤치 4개보다 길게, 코끝까지', longer(4)], ['벤치 5개보다 길게', longer(5)], ['버스는 벤치보다 짧게', flat(1)]], hint: dogHint, ...D, thanks: '이제 산책은 세 명이 같이 가야겠어요.' },
    { id: 'exact', title: '자로 잰 듯한 개', say: '액자에 딱 맞게, 벤치 세 개 길이로요.',
      actors: [gull(700, -58), ...benches, man(700), dog(6)],
      goals: [['벤치 2.7~3.3개', fit(2.7, 3.3)], ['벤치 2.9~3.1개', fit(2.9, 3.1)], ['신사는 딱 한 번만', m => m.men === 1]],
      hint: m => longer(3.3)(m) ? '너무 길어요. 조금 더 빠르게 밀어요.' : dogHint(m), ...D, thanks: '액자가 숨을 쉬네요. 딱 맞아요.' },
    { id: 'family', title: '온 가족 기념사진', say: '콩이는 벤치 3개보다 길게, 버스는 하나보다 짧게, 아이는 그대로요.',
      actors: [gull(260), bus(1500), ...benches, man(640), kid(900), dog(6)],
      goals: [['콩이 벤치 3개보다 길게, 버스 1개보다 짧게, 아이 그대로', m => longer(3)(m) && flat(1)(m) && !!m.kid && m.kid.whole && m.kid.ratio >= .75, '콩이 3개보다 길게, 버스 1개보다 짧게, 아이 그대로', '셋 다 한 장에'], ['개를 벤치 3.5개보다 길게', longer(3.5)], ['신사도 한 장에', m => m.men >= 1]],
      hint: m => !longer(3)(m) ? (m.dog?.tail && m.dog.nose ? '콩이가 벤치 3개를 넘어야 해요. 콩이를 지날 때 더 천천히 밀어요.' : dogHint(m)) : !(m.kid?.whole && m.kid.ratio >= .75) ? '아이를 지날 때는 휙 빠르게 밀어요.' : !m.bus?.whole ? busHint(m) : '버스가 벤치 하나보다 짧아야 해요. 버스를 지날 때 더 천천히 밀어요.', ...DB, thanks: '집에 가서 큰 벽부터 알아봐야겠어요.' },
  ] },
  { id: 'station', name: '바닷가 기차역', trick: '멈춰서 먼저 보내기', best: ['한 장에 신사 여러 명', m => m.men, v => `${v}명`],
    free: [pigeon(860), man(60), chief(330), cart(-420), porter(-215), kid(1150)], quests: [
    { id: 'chief', title: '쌍둥이 역장', say: '오늘은 역장이 둘이어야 해요. 표 받을 손이 모자라거든요.', tip: '찍고 멈춰요. 역장이 앞질러 가면 다시 찍어요',
      actors: [pigeon(880), chief(60), kid(1250)],
      goals: [['역장 2번', m => m.chief.length >= 2], ['두 역장 폭이 비슷하게', m => alike(m.chief, 1.2)], ['꼬마도 한 장에', m => !!m.kid?.whole]],
      hint: m => !m.chief.length ? '역장을 못 만났어요. 역장보다 빠르게 밀어요.' : m.chief.length < 2 ? again('역장이') : '두 번 다 같은 빠르기로 지나가요.', tape: count('chief'), head: m => `역장 ${m.chief.length}명`, thanks: '한 명은 차를 끓이게 하죠.' },
    { id: 'triplet', title: '혼자 온 세쌍둥이', say: '단체 할인을 받고 싶어요. 저 혼자 왔지만요.', tip: '자리를 아껴 써요. 휙 지나가면 좁게 찍혀요',
      actors: [pigeon(420), pigeon(960), man(50, 70)],
      goals: [['신사 3번', m => m.men >= 3], ['신사 5번', m => m.men >= 5], ['서로 안 붙게', m => m.men >= 3 && apart(m.man)]],
      hint: m => !m.men ? '신사를 못 만났어요. 신사보다 빠르게 밀어요.' : again('신사가'), tape: count('man'), head: m => `신사 ${m.men}명`, thanks: '세 명이면 도시락이 하나 더 나온대요.' },
    { id: 'nobody', title: '텅 빈 승강장', say: '광고 사진이라 사람이 없어야 해요. 하필 다들 바쁘네요.', tip: '사람이 선을 지나갈 때는 멈춰서 보내요',
      actors: [pigeon(800, -50), kid(330, -70), man(520, -80), chief(230, 90), man(900, -110), kid(1300, -95)],
      goals: [['걷는 사람 0명', m => !m.timeout && !m.walkers.length], ['비둘기도 없이', m => !m.timeout && !m.walkers.length && !m.pigeon], ['13초 안에', quick(13)]],
      hint: m => m.timeout ? '태엽이 먼저 풀렸어요. 빈 곳은 휙 지나가요.' : `사람이 ${m.walkers.length}번 찍혔어요. 다가오면 멈추고, 지나가면 휙 밀어요.`, tape: m => m.walkers.map(r => ({ from: r.from, w: r.w, text: '앗', y: 345 })), head: m => m.walkers.length ? `지나가던 사람 ${m.walkers.length}번` : '아무도 없는 승강장', thanks: '이렇게 한가한 역이라니, 저도 가고 싶네요.' },
    { id: 'line', title: '새치기 금지', say: '왼쪽부터 짐꾼, 신사, 꼬마 순서로 줄을 세워 주세요.', tip: '짐꾼은 뒤에서 와요. 먼저 보내고 시작해요',
      actors: [pigeon(1020), dog(-250, 150), man(260, 40), kid(1400, -60), porter(-400, 105)],
      goals: [['짐꾼, 신사, 꼬마 순서로', m => inLine(m)], ['간격을 고르게', m => inLine(m) && even(m)], ['개는 짐꾼 왼쪽에', m => inLine(m) && !!m.dog && m.dog.cover > .6 && m.dog.from < m.porter[0].from]],
      hint: m => !m.porter.length ? '짐꾼이 뒤에서 와요. 멈춰서 짐꾼이 지나가게 기다려요.' : !m.men ? '신사가 안 찍혔어요. 신사를 앞질러요.' : !m.kid?.whole ? '꼬마가 다 안 나왔어요. 꼬마를 만나면 멈추지 말고 지나가요.' : '순서가 바뀌었어요. 짐꾼을 먼저 찍고 신사를 앞질러요.', tape: m => [...tag(m.porter, '짐꾼'), ...tag(m.man, '신사'), ...tag(m.kid ? [m.kid] : [], '꼬마')], head: m => inLine(m) ? '줄을 잘 섰어요' : '줄이 엉켰어요', thanks: '질서가 이렇게 아름다울 줄이야.' },
    { id: 'leave', title: '떠나는 날', say: '신사는 셋으로, 짐수레는 길게요. 짐이 많거든요.', tip: '멈추기와 따라가기를 한 장에 섞어요',
      actors: [pigeon(1010), man(50, 70), kid(1750, -60), cart(-330, 84), porter(-122, 84)],
      goals: [['신사 3번, 짐수레는 1.5배 길게', m => m.men >= 3 && !!m.cart && m.cart.whole && m.cart.ratio >= 1.5, '신사 3번, 수레 1.5배'], ['신사 4번', m => m.men >= 4], ['꼬마도 한 장에', m => !!m.kid?.whole]],
      hint: m => m.men < 3 ? again('신사가') : !m.cart?.whole ? '짐수레가 다 안 나왔어요. 뒤에서 오니 먼저 보내고 따라가요.' : '짐수레가 1.5배는 되어야 해요. 짐수레와 비슷한 빠르기로 밀어요.', tape: m => [...count('man')(m), ...(m.cart ? [{ from: m.cart.from, w: m.cart.w, text: `수레 ${m.cart.ratio.toFixed(1)}배`, y: 470 }] : [])], head: m => `신사 ${m.men}명, 수레 ${(m.cart?.ratio ?? 0).toFixed(1)}배`, thanks: '셋이서 들면 가볍겠죠?' },
  ] },
  { id: 'park', name: '공원 체조 대회', trick: '딱 그 순간에 지나가기', best: ['다섯 명이 뛴 높이 점수', m => Math.round(m.gyms.filter(g => g.seen && g.high).reduce((n, g) => n + g.high * 100, 0)), v => `${v}점`],
    free: [cat(1110), ...hops(2, .44, [.1, .5, .3, .8, .6]), dog(-260)], quests: [
    { id: 'jump', title: '다 같이 붕', say: '다섯 명 모두 하늘에 떠 있게 찍어 주세요. 우승이 걸렸어요.', tip: '뛰어오를 때 그 사람을 휙 지나가요',
      actors: [cat(1110), ...hops(2, .44, [.1, .55, .3, .85, .6])],
      goals: [['다섯 명 모두 공중에', m => all(m.gyms, 5, up)], ['모두 높이', m => all(m.gyms, 5, g => up(g) && g.high >= .6)], ['12초 안에', quick(12)]],
      hint: m => missed(m) ? '다섯 명을 끝까지 다 찍어요.' : '땅에 있는 사람 앞에서 멈췄다가, 뛰어오를 때 휙 지나가요.', ...airTape, thanks: '심판도 점수판을 놓쳤어요.' },
    { id: 'blink', title: '눈 감지 마세요', say: '단체 사진마다 꼭 누가 눈을 감아요. 이번엔 다섯 명 모두 뜨게요.', tip: '눈을 뜬 순간에 얼굴을 지나가요',
      actors: [cat(1110), ...[.15, .7, .4, .95, .55].map((p, n) => gym(n, AT[n], { P: 1.8, open: .42, p })), kid(1420)],
      goals: [['다섯 명 모두 눈 뜨게', m => all(m.gyms, 5, g => g.eyes >= .9)], ['12초 안에', quick(12)], ['꼬마도 한 장에', m => !!m.kid?.whole]],
      hint: m => missed(m) ? '다섯 명을 끝까지 다 찍어요.' : '눈을 감은 사람 앞에서 멈췄다가, 눈을 뜨면 얼굴을 휙 지나가요.', tape: gymTape(g => g.eyes >= .9 ? '반짝' : '깜빡'), head: m => `다섯 중 ${m.gyms.filter(g => g.seen && g.eyes >= .9).length}명이 눈을 떴어요`, thanks: '십 년 만에 다 눈 뜬 사진이에요.' },
    { id: 'steps', title: '도레미 계단', say: '왼쪽부터 오른쪽으로 점점 커지게요. 다들 앉았다 일어나는 중이에요.', tip: '왼쪽은 머리만 보일 때, 오른쪽은 일어섰을 때',
      actors: [...[.2, .6, .9, .45, .1].map((p, n) => gym([1, 4, 2, 0, 3][n], AT[n], { P: 3.6, squat: true, p })), fence, cat(1110)],
      goals: [['다 보이게, 왼쪽부터 점점 크게', m => m.gyms.every((g, i) => g.seen && g.top >= 4 && (!i || g.top > m.gyms[i - 1].top)), '왼쪽부터 점점 크게'], ['옆 사람과 키 차이 4까지', m => m.gyms.every((g, i) => g.seen && (!i || (g.top > m.gyms[i - 1].top && g.top - m.gyms[i - 1].top <= 4)))], ['마지막 사람은 다 일어서게', m => m.gyms.length === 5 && m.gyms[4].seen && m.gyms[4].up >= .9]],
      hint: m => missed(m) ? '다섯 명을 끝까지 다 찍어요.' : m.gyms.some(g => g.top < 4) ? '울타리에 숨은 사람이 있어요. 머리가 보일 때 지나가요.' : '첫 사람은 머리만 보일 때 지나가요. 뒤로 갈수록 조금씩 더 일어섰을 때요.', tape: gymTape(g => `${g.top}`), head: m => `키 ${m.gyms.map(g => g.seen ? g.top : '?').join(', ')}`, thanks: '이대로 실로폰으로 쓸게요.' },
    { id: 'late', title: '한 명만 늦었네', say: '넷은 뛰었는데 가운데 한 명만 땅에 있는 사진이요. 놀려 주려고요.', tip: '가운데 사람만 땅에 있을 때 지나가요',
      actors: [cat(1110), ...hops(1.9, .45, [.7, .2, .95, .5, .1])],
      goals: [['넷은 공중, 가운데는 땅', m => all(m.gyms, 5, () => true) && m.gyms.every((g, i) => i === 2 ? g.air <= .1 : up(g))], ['넷은 높이', m => all(m.gyms, 5, () => true) && m.gyms.every((g, i) => i === 2 ? g.air <= .1 : g.high >= .6)], ['11초 안에', quick(11)]],
      hint: m => missed(m) ? '다섯 명을 끝까지 다 찍어요.' : m.gyms[2].air > .1 ? '가운데 사람은 땅에 내려왔을 때 지나가요.' : '양쪽 넷은 뛰어오를 때 휙 지나가요.', ...airTape, thanks: '액자에 넣어 선물할 거예요.' },
    { id: 'finish', title: '결승선', say: '다섯 명은 공중에, 앞에 달리는 콩이는 길게요. 콩이가 우승했거든요.', tip: '콩이를 따라가며 뛰는 순간도 맞춰요',
      actors: [...[.82, .02, .3, .75, .5].map((p, n) => gym(n, [130, 430, 650, 850, 1050][n], { P: 2, air: .64, p })), dog(4, 100)],
      goals: [['모두 공중에, 콩이는 벤치 2개보다 길게', m => all(m.gyms, 5, up) && longer(2)(m), '모두 공중, 콩이 벤치 2개'], ['콩이 벤치 3개보다 길게', longer(3)], ['14초 안에', quick(14)]],
      hint: m => !longer(2)(m) ? dogHint(m) : missed(m) ? '다섯 명을 끝까지 다 찍어요.' : '콩이를 지난 뒤에는 뛰어오를 때를 기다렸다가 휙 밀어요.', tape: m => [...airTape.tape(m), ...dogTape(m).map(x => ({ ...x, y: 478 }))], head: m => `${gymsUp(m)}명이 공중에, 콩이 벤치 ${(m.dog?.bench ?? 0).toFixed(1)}개`, thanks: '콩이가 메달을 먹으려고 해요.' },
  ] },
  { id: 'hill', name: '기구 축제 언덕', trick: '떠오르는 것 기울이기', best: ['가장 삐딱한 기구', m => Math.max(0, ...m.balloons.filter(b => b.seen).map(b => Math.abs(b.tilt))), v => `${v}도`],
    free: [gull(700, -40, 120), balloon(0, 120, 330, 95, 9, 0), balloon(1, 420, 330, 95, 7.5, .4), balloon(2, 1000, 330, 95, 8, .7), dog(-300), cat(700)], quests: [
    { id: 'lean', title: '삐딱한 기구', say: '바람이 세 보이게 기울여 주세요. 사실은 바람 한 점 없었어요.', tip: '기구가 움직일 때 천천히 지나가요',
      actors: [gull(900, -40, 110), balloon(0, 540, 330, 100, 9, 0), cat(300)],
      goals: [['기구를 30도 넘게', m => m.balloons.some(b => tilted(b, 30))], ['45도 넘게', m => m.balloons.some(b => tilted(b, 45))], ['갈매기도 한 장에', m => m.gull >= 1]],
      hint: m => !m.balloons[0].seen ? '기구를 끝까지 다 찍어요.' : '기구가 오르내리는 동안 더 천천히 지나가요. 꼭대기에서 멈칫할 때는 안 기울어요.', tape: tiltTape, head: m => `${Math.abs(m.balloons[0].tilt ?? 0)}도 기운 기구`, thanks: '손님이 안 내리려고 해서 큰일이에요.' },
    { id: 'upright', title: '반듯한 증명사진', say: '기구 셋을 똑바로요. 비행 허가증에 붙일 거예요.', tip: '꼭대기나 바닥에서 멈칫할 때 휙 지나가요',
      actors: [gull(300, 40, 90), balloon(1, 170, 330, 105, 6.4, .1), balloon(0, 540, 330, 105, 7, .88), balloon(2, 910, 330, 105, 5.8, .76), cat(420)],
      goals: [['셋 다 5도 안으로', m => all(m.balloons, 3, b => Math.abs(b.tilt) <= 5)], ['셋 다 3도 안으로', m => all(m.balloons, 3, b => Math.abs(b.tilt) <= 3)], ['13초 안에', quick(13)]],
      hint: m => m.balloons.some(b => !b.seen) ? '기구 셋을 끝까지 다 찍어요.' : '기구가 꼭대기나 바닥에서 멈칫하는 순간을 기다렸다가 휙 밀어요.', tape: tiltTape, head: m => `기울기 ${m.balloons.map(b => b.seen ? Math.abs(b.tilt) : '?').join(', ')}도`, thanks: '합격이에요. 귀 대신 바구니가 보이네요.' },
    { id: 'wave', title: '용 연의 춤', say: '연이 위아래로만 움직여서 심심해요. 꼬불꼬불 춤추게 해 주세요.', tip: '멈추지 말고 아주 천천히 지나가요',
      actors: [kite(330), cat(1040), dog(-700, 110)],
      goals: [['물결 3개', m => m.kite?.whole && m.kite.waves >= 3], ['물결 5개', m => m.kite?.whole && m.kite.waves >= 5], ['콩이도 끝까지 나오게', m => !!m.dog && m.dog.tail && m.dog.nose]],
      hint: m => !m.kite?.whole ? '연을 꼬리부터 머리까지 다 찍어요.' : '연을 지날 때 멈추지 말고 더 천천히 밀어요. 느릴수록 물결이 늘어요.', tape: m => m.kite ? [{ from: m.kite.from, w: m.kite.w, text: `물결 ${m.kite.waves}개`, y: 330 }] : [], head: m => `물결 ${m.kite?.waves ?? 0}개`, thanks: '용이 드디어 용답네요.' },
    { id: 'roof', title: '뾰족지붕', say: '기구 둘로 지붕 모양을 만들어 주세요. 비를 피하게요.', tip: '왼쪽은 오를 때, 오른쪽은 내릴 때',
      actors: [gull(860, -46, 120), balloon(0, 300, 330, 105, 8, .45), balloon(1, 700, 330, 105, 7.4, .1), cat(560)],
      goals: [['왼쪽은 오르막, 오른쪽은 내리막으로 25도 넘게', m => roof(m, 25), 'ㅅ 모양으로 25도 넘게'], ['두 각도가 비슷하게', m => roof(m, 25) && Math.abs(m.balloons[0].tilt + m.balloons[1].tilt) <= 8], ['갈매기도 한 장에', m => m.gull >= 1]],
      hint: m => m.balloons.some(b => !b.seen) ? '기구 둘을 끝까지 다 찍어요.' : m.balloons[0].tilt < 25 ? '왼쪽 기구가 떠오르기 시작하면 천천히 지나가요.' : '오른쪽 기구가 내려가기 시작하면 천천히 지나가요.', tape: tiltTape, head: m => roof(m, 25) ? '지붕이 섰어요' : '지붕이 아직 삐뚤어요', thanks: '비 오는 날 꼭 놀러 오세요.' },
    { id: 'poster', title: '축제 포스터', say: '삐딱한 기구 하나, 반듯한 기구 하나, 긴 콩이까지 한 장에요.', tip: '물체마다 빠르기를 바꿔요',
      actors: [balloon(0, 470, 330, 100, 8, .5), balloon(2, 930, 330, 105, 5, .2), cat(760), dog(6)],
      goals: [['기구 하나는 30도 넘게, 하나는 5도 안으로, 콩이는 벤치 2개보다 길게', m => oneLean(m) && longer(2)(m), '기구 30도·5도, 콩이 벤치 2개'], ['콩이 벤치 3개보다 길게', longer(3)], ['15초 안에', quick(15)]],
      hint: m => !longer(2)(m) ? dogHint(m) : m.balloons.some(b => !b.seen) ? '기구 둘을 끝까지 다 찍어요.' : !m.balloons.some(b => tilted(b, 30)) ? '기구 하나는 오르내릴 때 천천히 지나가요.' : '다른 기구는 멈칫하는 순간에 휙 지나가요.', tape: m => [...tiltTape(m).map(x => ({ ...x, y: 60 })), ...dogTape(m)], head: m => oneLean(m) ? '삐딱이와 반듯이' : '기구가 아직 아쉬워요', thanks: '내년 포스터도 부탁할게요.' },
  ] },
  { id: 'night', name: '달빛 대행진', trick: '앞질러 가게 두어 뒤집기', best: ['머리가 가장 많은 용', m => m.dance?.n ?? 0, v => `머리 ${v}개`],
    free: [balloon(0, 980, 260, 80, 8, 0), man(420), band(120), dance(-560)], quests: [
    { id: 'swan', title: '거꾸로 가는 꽃차', say: '꽃차가 왼쪽을 보게 찍어 주세요. 집에 가기 싫대요.', tip: '꽃차는 뒤에서 와요. 아주 천천히 밀며 앞질러 가게 두어요',
      actors: [man(760, 40), float(-330)],
      goals: [['꽃차가 왼쪽을 보게', m => !!m.float && m.float.whole && m.float.mirror], ['길이는 본래와 비슷하게', m => !!m.float && m.float.whole && m.float.mirror && m.float.ratio >= .8 && m.float.ratio <= 1.25], ['신사도 한 장에', m => m.men >= 1]],
      hint: m => !m.float ? '너무 빨라서 꽃차가 못 따라왔어요. 아주 천천히 밀며 기다려요.' : !m.float.mirror ? '꽃차를 앞지르면 그대로 찍혀요. 꽃차가 나를 앞질러 가게 천천히 밀어요.' : !m.float.whole ? '꽃차가 다 지나갈 때까지 멈추지 말고 천천히 밀어요.' : '빠르면 늘어나고 느리면 줄어요. 꽃차의 절반 빠르기가 딱 좋아요.', tape: m => flip(m.float, 360), head: m => !m.float ? '꽃차가 안 보여요' : m.float.mirror ? '집으로 돌아가는 꽃차' : '그대로 가는 꽃차', thanks: '이제 밤새 놀 수 있겠어요.' },
    { id: 'sign', title: '간판이 뒤집혔어요', say: '한 간판은 글자를 거꾸로 썼어요. 사진에서만이라도 둘 다 바로 읽히게요.', tip: '거꾸로 쓴 차는 앞질러 가게, 바른 차는 내가 앞지르기',
      actors: [truck(0, 640, 34), truck(1, -290, 110)],
      goals: [['두 간판 모두 바로 읽히게', m => signs(m)], ['글자가 안 늘어나게', m => signs(m) && m.signs.every(s => s.ratio >= .75 && s.ratio <= 1.35)], ['17초 안에', quick(17)]],
      hint: m => !m.signs[1] || !m.signs[1].whole ? '거꾸로 쓴 차가 뒤에서 와요. 다 지나갈 때까지 천천히 밀어요.' : !m.signs[1].right ? '거꾸로 쓴 차는 나를 앞질러 가야 글자가 바로 서요.' : '바른 간판은 내가 휙 앞질러야 그대로 읽혀요.', tape: m => m.signs.filter(s => s && s.cover > .3).map(s => ({ from: s.from, w: s.w, text: s.right ? '바로' : '거꾸로', y: 390 })), head: m => signs(m) ? '둘 다 바로 읽혀요' : '아직 거꾸로 읽혀요', thanks: '페인트값을 아꼈어요.' },
    { id: 'face', title: '나랑 마주 보기', say: '악대장이 자기랑 마주 보게요. 연습 상대가 없거든요.', tip: '빠르게 한 번, 그다음 아주 천천히 한 번',
      actors: [band(90, 78), man(900, 40)],
      goals: [['오른쪽을 보는 대장, 왼쪽을 보는 대장', m => !!facing(m), '둘이 마주 보게'], ['둘의 크기도 비슷하게', m => !!facing(m) && alike(facing(m), 1.3)], ['신사도 한 장에', m => m.men >= 1]],
      hint: m => !m.band.length ? '대장을 못 만났어요. 대장보다 빠르게 밀어요.' : !m.band.some(b => b.mirror) ? '한 번 앞지른 뒤에는 아주 천천히 밀며 대장이 앞질러 가게 두어요.' : '먼저 빠르게 한 번 찍고, 그다음에 천천히 뒤집어 찍어요.', tape: m => m.band.map(b => ({ from: b.from, w: b.w, text: b.mirror ? '왼쪽' : '오른쪽', y: 345 })), head: m => facing(m) ? '대장 대 대장' : `대장 ${m.band.length}명`, thanks: '드디어 말이 통하는 사람을 만났어요.' },
    { id: 'heads', title: '머리 셋 용', say: '머리는 셋, 몸은 하나로 이어진 용이 필요해요.', tip: '머리를 찍고 멈춰요. 머리가 앞으로 나가면 또 휙',
      actors: [dance(20)],
      goals: [['이어진 용에 머리 3개', m => m.dance?.n >= 3], ['머리 4개', m => m.dance?.n >= 4], ['꼬리 끝까지 나오게', m => m.dance?.n >= 1 && m.dance.tail]],
      hint: m => !m.dance?.n ? '용의 꼬리부터 머리까지 휙 지나가요.' : '머리를 지나면 바로 멈춰요. 머리만 다시 앞으로 나가면 휙 지나가요. 몸까지 다 보내면 끊겨요.', tape: m => m.dance?.w ? [{ from: m.dance.from, w: m.dance.w, text: `머리 ${m.dance.n}개`, y: 330 }] : [], head: m => `머리 ${m.dance?.n ?? 0}개짜리 용`, thanks: '모자를 두 개 더 사야겠네요.' },
    { id: 'last', title: '마지막 한 장', say: '긴 콩이, 신사 둘, 하늘에 뜬 둘, 삐딱한 기구까지. 전부 한 장에요.', tip: '배운 것을 순서대로 하나씩',
      actors: [balloon(0, 670, 250, 85, 7, .2), gym(2, 850, { P: 2, air: .5, p: .2 }), gym(1, 1020, { P: 2, air: .5, p: .7 }), man(240, 62), dog(6)],
      goals: [['콩이 벤치 2개보다 길게, 신사 2번, 둘 다 공중에, 기구 20도 넘게', m => longer(2)(m) && m.men >= 2 && all(m.gyms, 2, up) && m.balloons.some(b => tilted(b, 20)), '콩이 벤치 2개, 신사 2번, 둘 공중, 기구 20도', '넷을 한 장에'], ['콩이 벤치 2.5개, 기구 30도', m => longer(2.5)(m) && m.balloons.some(b => tilted(b, 30)), '콩이 2.5개, 기구 30도'], ['20초 안에', quick(20)]],
      hint: m => !longer(2)(m) ? dogHint(m) : m.men < 2 ? again('신사가') : !m.balloons.some(b => tilted(b, 20)) ? '기구가 오르내릴 때 천천히 지나가요.' : '마지막 두 명은 뛰어오를 때 휙 지나가요.', tape: m => [...dogTape(m), ...count('man', 370)(m), ...tiltTape(m).map(x => ({ ...x, y: 60 })), ...airTape.tape(m)], head: m => `신사 ${m.men}명, 콩이 벤치 ${(m.dog?.bench ?? 0).toFixed(1)}개`, thanks: '이 사진은 사진관 진열창에 걸게요.' },
  ] },
];
const tag = (l, text) => l.map(r => ({ from: r.from, w: r.w, text, y: 345 }));
const mid = r => r.from + r.w / 2;
const inLine = m => m.porter.length > 0 && m.men > 0 && !!m.kid?.whole && mid(m.porter[0]) < mid(m.man[0]) && mid(m.man.at(-1)) < mid(m.kid) && mid(m.porter.at(-1)) < mid(m.man[0]);
const even = m => { const a = mid(m.man[0]) - mid(m.porter.at(-1)), b = mid(m.kid) - mid(m.man.at(-1)); return Math.max(a, b) <= Math.min(a, b) * 1.4; };
const roof = (m, n) => m.balloons.length === 2 && m.balloons.every(b => b.seen) && m.balloons[0].tilt >= n && m.balloons[1].tilt <= -n;
const oneLean = m => m.balloons.length === 2 && m.balloons.every(b => b.seen) && m.balloons.some(b => tilted(b, 30)) && m.balloons.some(b => Math.abs(b.tilt) <= 5);
const signs = m => m.signs.every(s => s && s.whole && s.right);
const facing = m => { const i = m.band.findIndex((b, i) => i && b.mirror && !m.band[i - 1].mirror); return i > 0 ? [m.band[i - 1], m.band[i]] : null; };

PLACES.forEach((p, i) => { p.no = i; p.quests.forEach((q, k) => { q.place = p; q.no = k; }); });
export const QUESTS = PLACES.flatMap(p => p.quests);
export const FREE = PLACES.map(p => ({ id: 'free-' + p.id, place: p, free: true, title: '마음대로 찍기', say: '의뢰는 없어요. 찍고 싶은 대로 찍어요.', actors: p.free, goals: [], tape: { beach: DB.tape, station: count('man'), park: airTape.tape, hill: tiltTape, night: QUESTS[23].tape }[p.id] }));
export const sceneOf = id => QUESTS.find(q => q.id === id) ?? FREE.find(f => f.id === id);
