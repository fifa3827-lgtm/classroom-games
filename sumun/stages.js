// 근무 14개와 오늘의 근무. gap = 배가 오는 평균 간격(초), T = 8눈금을 활짝 채우는 시간(초), medal = [동, 은, 금]
(function (g) {
  const small = { ferry: 3, raft: 3 }, S = [
    { port: '샘골 나루', n: 1, len: 90, gap: 11, T: 2.6, water: 48, spring: 0.4, mix: { ferry: 1 }, aboard: 'ferry', first: 5, tip: '레버를 위로 밀면 물이 차고, 아래로 내리면 빠져요.' },
    { port: '샘골 나루', n: 1, len: 110, gap: 10, T: 2.6, water: 48, spring: 0.3, mix: small, tip: '물칸이 가득 찼을 때 내려갈 배를 태우면 새 물이 들지 않아요.' },
    { port: '샘골 나루', n: 1, len: 120, gap: 8, T: 2.6, water: 48, spring: 0.3, mix: { ferry: 3, raft: 3, coal: 3 }, tip: '작은 배는 한 물칸에 두 척까지. 큰 배는 혼자 타요.' },
    { port: '쌍둥이 갑문', n: 2, share: 1, len: 150, gap: 6, T: 3.5, water: 56, spring: 0.4, mix: { ferry: 3, raft: 3, coal: 3 }, tip: '붉은 바퀴를 누르면 두 물칸이 물을 나눠 써요.' },
    { port: '쌍둥이 갑문', n: 2, share: 1, len: 180, gap: 5.5, T: 3.5, water: 56, spring: 0.4, mix: { ferry: 3, raft: 3, coal: 2, glass: 2 }, tip: '유리병 배는 레버를 반만 밀어 살살. 활짝 열면 병이 깨져요.' },
    { port: '쌍둥이 갑문', n: 2, share: 1, len: 210, gap: 4, T: 3.5, water: 64, spring: 0.5, mix: { ferry: 3, raft: 3, coal: 3, glass: 1 }, tip: '배가 많고 물이 빠듯해요. 배운 것을 모두 써 보세요.' },
    { port: '웅덩이골', n: 1, ponds: [0], len: 150, gap: 7, T: 2.6, water: 40, spring: 0.25, mix: { ferry: 3, raft: 3, coal: 2 }, tip: '녹색 바퀴를 누르면 물을 웅덩이에 담거나 꺼내 써요.' },
    { port: '웅덩이골', n: 2, share: 1, ponds: [0, 1], len: 180, gap: 5, T: 3.5, water: 56, spring: 0.4, mix: { ferry: 3, raft: 3, coal: 3, mail: 2 }, tip: '우편선은 20초 안에 건네야 점수가 커요.' },
    { port: '웅덩이골', n: 2, share: 1, ponds: [0, 1], len: 200, gap: 4.5, T: 3.5, water: 56, spring: 0.25, mix: { ferry: 3, raft: 3, coal: 3, mail: 1, glass: 1 }, tip: '가뭄이에요. 샘물이 절반만 나와요.' },
    { port: '웅덩이골', n: 3, share: 1, len: 210, gap: 3.8, T: 3.5, water: 80, spring: 0.5, mix: { ferry: 3, raft: 3, coal: 3, mail: 1 }, tip: '물칸이 셋. 물을 나눌 곳도 두 군데예요.' },
    { port: '밀물항', n: 2, share: 1, tide: 1, len: 180, gap: 5, T: 3.5, water: 56, spring: 0.35, mix: { ferry: 2, raft: 2, sail: 3, coal: 3 }, tip: '바닷물이 높을 때 올려 보내면 물이 덜 들어요.' },
    { port: '밀물항', n: 2, share: 1, tide: 1, len: 200, gap: 4.5, T: 3.5, water: 56, spring: 0.4, mix: { ferry: 2, raft: 2, sail: 3, coal: 2, fest: 2 }, tip: '축제 짝배는 두 척이 함께 타서 물칸 하나를 다 써요.' },
    { port: '밀물항', n: 3, share: 1, tide: 1, fog: 1, len: 220, gap: 3.5, T: 3.5, water: 80, spring: 0.5, mix: { ferry: 2, raft: 2, sail: 3, coal: 3, mail: 1 }, tip: '안개가 끼어 다음 배가 두 척만 보여요.' },
    { port: '바다의 문', n: 3, share: 1, tide: 1, len: 240, gap: 3, T: 3.5, water: 80, spring: 0.6, mix: { ferry: 3, raft: 2, sail: 3, coal: 2, glass: 1, mail: 1, fest: 1 }, tip: '마지막 근무. 바다로 가는 모든 배가 모여요.' },
  ];
  const MEDAL = [[85,135,170],[90,140,175],[115,185,230],[185,295,365],[260,415,520],[420,670,835],[180,290,360],[415,665,830],[420,670,835],[530,845,1055],[315,500,625],[450,720,900],[575,920,1150],[860,1370,1715]];
  S.forEach((s, i) => { s.no = i + 1; s.seed = 1000 + i * 77; s.medal = MEDAL[i]; });
  // 오늘의 근무: 날짜가 같으면 누구나 같은 판
  function today(d) {
    const day = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(), k = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) % 3;
    return { ...S[[5, 7, 10][k]], no: 0, endless: 1, daily: day, seed: day, gap: 6, mix: { ferry: 3, raft: 3, coal: 3, sail: 1, mail: 1, glass: 1 }, tip: '해가 져도 끝나지 않아요. 배가 점점 자주 와요.' };
  }
  const o = { STAGES: S, today }; if (typeof module !== 'undefined') module.exports = o; else Object.assign(g, o);
})(this);
