// 화면과 상관없는 규칙(물고기 고르기, 의뢰, 달, 시간). node 시험에서도 읽는다.
const L = (() => {
  const DAY = 600;                       // 게임 안 하루 10분(초)
  const PERIOD = s => s < 240 ? 'day' : s < 360 ? 'eve' : 'night';
  const OPEN_AT = [0, 10, 25, 40];       // 장소가 열리는 도감 수
  const PLACES = ['갈대숲', '다리 밑', '깊은 곳', '별빛 여울'];
  const PLACE_KEY = ['reed', 'bridge', 'deep', 'stars'];
  const R = { // 희귀도별 규칙
    c: { w: 100, win: .8, pers: 1, shell: 1, reel: 1, name: '흔함' },
    u: { w: 25, win: .7, pers: 1, shell: 3, reel: .85, name: '드묾' },
    r: { w: 6, win: .6, pers: 2, shell: 10, reel: .75, name: '아주 드묾' },
    l: { w: 4, win: .5, pers: 3, shell: 30, reel: .5, name: '전설' },
  };
  const BAITS = { worm: { name: '지렁이', price: 0 }, mochi: { name: '떡', price: 10 }, candy: { name: '별사탕', price: 20 }, cheese: { name: '치즈', price: 20 } };
  const GOLD = 1 / 80;

  // 달 나이(일). 2000-01-06 18:14 UTC 삭(새달) 기준, 한 바퀴 29.530588일
  function moonAge(ms) { const a = ((ms - Date.UTC(2000, 0, 6, 18, 14)) / 86400000) % 29.530588; return a < 0 ? a + 29.530588 : a; }
  const isFullMoon = ms => Math.abs(moonAge(ms) - 14.765) <= 1.5; // 보름 앞뒤 하루쯤(사흘)

  const openCount = dexN => OPEN_AT.filter(n => dexN >= n).length;

  // 지금 조건에서 나올 수 있는 물고기와 무게
  function candidates(FISH, o) { // o: {place, period, bait, far, fever, fullMoon}
    const out = [];
    for (const f of FISH) {
      if (f.place !== o.place) continue;
      if (f.r === 'l') {
        if (o.period !== 'night' || f.b !== o.bait) continue;
        if (f.id === 'dalgorae' && !o.fullMoon) continue;
      } else if (f.t !== 'any' && f.t !== o.period) continue;
      let w = R[f.r].w * (f.id === 'dalgorae' ? 1.2 : 1); // 별빛 여울은 물고기가 많아 달고래만 조금 올려 1.5%로 맞춤
      if (f.b === o.bait && o.bait !== 'worm') w *= 2;
      if (f.r !== 'c' && o.far) w *= 1.4;
      if (f.r !== 'c' && o.fever) w *= 2;
      out.push([f, w]);
    }
    return out;
  }
  function pick(list, rnd) {
    const sum = list.reduce((a, x) => a + x[1], 0); let v = rnd() * sum;
    for (const x of list) { if ((v -= x[1]) < 0) return x[0]; }
    return list[list.length - 1][0];
  }
  const sizeOf = (f, rnd) => Math.round((f.min + (f.max - f.min) * rnd() ** 2) * 10) / 10; // 큰 쪽일수록 드묾

  // 날짜(한국) 문자열
  const kstDate = ms => new Date(ms + 9 * 3600000).toISOString().slice(0, 10);
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

  // 오늘의 의뢰 3개. caughtIds: 잡아 본 종(틀 ④만 사람마다 다름)
  function requests(FISH, date, open, caughtIds) {
    const r = rng(hash(date + '#' + open)), P = [], seen = new Set();
    const places = [...Array(open).keys()];
    const PER = { day: '낮', eve: '저녁', night: '밤' };
    const mk = k => {
      if (k === 0) { const p = places[Math.floor(r() * open)], n = 3 + Math.floor(r() * 3); return { k, key: 'p' + p, place: p, n, text: `${PLACES[p]}에서 아무거나 ${n}마리`, reward: 20 }; }
      if (k === 1) { const per = ['eve', 'night'][Math.floor(r() * 2)], n = per === 'eve' ? 2 : 3; return { k, key: per, period: per, n, text: `${PER[per]}에 ${n}마리`, reward: 25 }; }
      if (k === 2) return { k, key: 'rare', n: 1, text: '드묾 이상 1마리', reward: 30 };
      if (k === 3) {
        const pool = FISH.filter(f => f.r !== 'l' && f.place < open && caughtIds.includes(f.id)).sort((a, b) => a.id < b.id ? -1 : 1);
        if (!pool.length) return null;
        const f = pool[Math.floor(r() * pool.length)], cm = Math.round(f.min + (f.max - f.min) * .6);
        return { k, key: 'big' + f.id, id: f.id, cm, n: 1, text: `${f.name} ${cm}cm 넘는 것`, reward: 40 };
      }
      const b = ['mochi', 'candy', 'cheese'][Math.floor(r() * 3)], n = 2;
      return { k, key: 'b' + b, bait: b, n, text: `${BAITS[b].name} 미끼로 ${n}마리`, reward: 25 };
    };
    for (let tries = 0; P.length < 3 && tries < 40; tries++) {
      const q = mk(Math.floor(r() * 5));
      if (q && !seen.has(q.key)) { seen.add(q.key); P.push(Object.assign(q, { prog: 0, done: false })); }
    }
    return P;
  }
  // 잡은 물고기가 의뢰에 맞는지
  function reqMatch(q, c) { // c: {f, cm, period, bait, place}
    if (q.k === 0) return c.place === q.place;
    if (q.k === 1) return c.period === q.period;
    if (q.k === 2) return c.f.r !== 'c';
    if (q.k === 3) return c.f.id === q.id && c.cm > q.cm;
    return c.bait === q.bait;
  }

  return { DAY, PERIOD, OPEN_AT, PLACES, PLACE_KEY, R, BAITS, GOLD, moonAge, isFullMoon, openCount, candidates, pick, sizeOf, kstDate, rng, hash, requests, reqMatch };
})();
if (typeof module !== 'undefined') module.exports = L;
