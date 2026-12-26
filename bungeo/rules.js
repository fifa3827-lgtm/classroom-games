// 붕어빵 장사 규칙. 화면과 떨어져 있어서 node 시험에서도 그대로 쓴다.
const BEAT = 60 / 108;          // 배경음악 한 박(초). 빵이 익고 바삭해지는 때를 박자에 맞춘다
const MAX_MOLDS = 9, MAX_MISS = 3, SEATS = 3, NIGHT = 75, TWO_STARS = 1.6; // TWO_STARS: 목표의 몇 배를 벌면 별 하나를 더 주나
const PRICE = { soft: 500, crisp: 1000, left: 200, beat: 300, tip: 500 };
const FILLS = [{ id: 'pat', name: '팥', mark: '팥' }, { id: 'syu', name: '슈크림', mark: '슈' }, { id: 'goguma', name: '고구마', mark: '고' }];

// wait: 기다려 주는 시간(배), n: 주문 개수, pay: 값(배), tip: 덤(배)
const GUESTS = {
  rabbit: { name: '토끼', wait: 1, n: [1, 2], pay: 1, tip: 1 },
  penguin: { name: '펭귄', wait: 0.65, n: [1, 2], pay: 1, tip: 2.5, about: '성격이 급하지만 빨리 주면 덤을 많이 줘요' },
  cat: { name: '고양이', wait: 1.1, n: [1, 2], pay: 2, tip: 1, only: 'crisp', about: '바삭한 것만 받아요. 대신 값이 두\u00a0배!' },
  turtle: { name: '거북 할머니', wait: 1.6, n: [2, 3], pay: 1, tip: 1, likes: 'soft', about: '말랑한 것도 바삭한 값에 사요. 이어 온 바삭도 안 끊겨요' },
  bear: { name: '곰', wait: 1.7, n: [4, 5], pay: 1, tip: 1.5, about: '한꺼번에 네다섯 개를 시켜요' },
  moon: { name: '달토끼', wait: 1, n: [2, 3], pay: 1.5, tip: 1, about: '실수한 날에만 가끔 와요. 다 채우면 실수 하나를 지워 줘요' },
};
// start·max: 틀 수, cook: 익는 시간, crisp: 바삭한 채로 버티는 시간, every: 손님 오는 간격, wait: 기다리는 시간
const NIGHTS = [
  { name: '첫째 밤', news: '', start: 1, max: 4, fills: 1, cook: 4.6, crisp: 3.2, every: 7, wait: 26, guests: { rabbit: 1 }, goal: 45000 },
  { name: '둘째 밤', news: '슈크림이 들어왔어요', tell: '팥이나 슈크림을 골라 두면 다음에 부을 틀에 들어가요', start: 2, max: 4, fills: 2, cook: 4.6, crisp: 3.1, every: 6.2, wait: 25, guests: { rabbit: 3, penguin: 2 }, meet: 'penguin', goal: 70000 },
  { name: '셋째 밤', news: '까다로운 고양이가 와요', tell: '음악 박자에 맞춰 바삭한 빵을 꺼내면 「딱!」 덤 300원', start: 2, max: 5, fills: 2, cook: 4.6, crisp: 3.0, every: 5.6, wait: 24, guests: { rabbit: 3, penguin: 1, cat: 3 }, meet: 'cat', goal: 100000 },
  { name: '넷째 밤', news: '거북 할머니가 와요', start: 2, max: 5, fills: 2, cook: 4.5, crisp: 2.9, every: 5.6, wait: 23, guests: { rabbit: 2, penguin: 2, cat: 2, turtle: 3 }, meet: 'turtle', goal: 100000 },
  { name: '다섯째 밤', news: '고구마가 들어왔어요', start: 3, max: 6, fills: 3, cook: 4.5, crisp: 2.9, every: 5.4, wait: 23, guests: { rabbit: 2, penguin: 1, cat: 2, turtle: 1, bear: 2 }, meet: 'bear', goal: 120000 },
  { name: '여섯째 밤', news: '마지막 25초에 손님이 몰려요', start: 3, max: 6, fills: 3, cook: 4.4, crisp: 2.8, every: 5.6, wait: 22, rush: 25, guests: { rabbit: 2, penguin: 2, cat: 2, turtle: 2, bear: 1, moon: 1 }, meet: 'moon', goal: 130000 },
  { name: '축제의 밤', news: '모두가 모이는 마지막 밤', start: 3, max: 7, fills: 3, cook: 4.3, crisp: 2.7, every: 4.6, wait: 21, rush: 20, guests: { rabbit: 2, penguin: 3, cat: 3, turtle: 2, bear: 2, moon: 1 }, goal: 150000 },
];
const ENDLESS = { name: '끝없는 밤', news: '실수 세 번까지, 얼마나 벌 수 있을까요?', start: 1, max: 9, fills: 3, cook: 4.4, crisp: 2.7, every: 6, wait: 25, guests: { rabbit: 3, penguin: 2, cat: 2, turtle: 2, bear: 1, moon: 1 }, endless: true };
const TOOLS = {
  mold: { name: '두꺼운 틀', about: '바삭한 채로 더 오래 버텨요' },
  fire: { name: '센 불', about: '붕어빵이 더 빨리 익어요' },
  soup: { name: '어묵 국물', about: '손님이 더 오래 기다려요' },
  rack: { name: '넓은 따뜻한 칸', about: '빵을 세 개 더 넣어 둬요' },
  bag: { name: '예쁜 봉투', about: '손님이 덤 돈을 더 줘요' },
  dust: { name: '별가루', about: '별 붕어빵이 더 자주 나와요' },
  glove: { name: '두꺼운 장갑', about: '덜 익은 빵을 눌러도 하룻밤에 한 번은 괜찮아요' },
  drum: { name: '작은 북', about: '음악 박자에 맞춰 꺼내면 받는 덤이 두 배' },
};

class Shop {
  constructor(night, tools = [], rand = Math.random) {
    this.night = night; this.rand = rand; this.has = id => tools.includes(id);
    this.t = 0; this.openT = 0;  // openT: 첫 빵을 꺼낸 뒤 지난 시간(장사 시간)
    this.waiting = night === NIGHTS[0]; // 첫째 밤은 첫 빵을 꺼낼 때까지 아무것도 타거나 가지 않는다
    this.money = 0; this.count = this.crisps = 0;
    this.early = this.burnt = this.healed = this.lost = 0; this.last = null;
    this.streak = this.charge = 0; this.starNext = false; this.partyEnd = 0;
    this.sel = 0; this.rack = []; this.rackMax = this.has('rack') ? 8 : 5;
    this.guests = []; this.nextGuest = 0; this.guestId = 0;
    this.glove = this.has('glove');
    this.events = [];           // 화면과 소리에 알릴 일
    this.molds = [];
    for (let i = 0; i < night.start; i++) this.addMold();
    this.seat();
  }
  get miss() { return this.early + this.burnt - this.healed; }
  get timeLeft() { return this.night.endless ? Infinity : Math.max(0, NIGHT - this.openT); }
  get over() { return this.miss >= MAX_MISS || this.timeLeft <= 0; }
  get won() { return this.miss < MAX_MISS && this.money >= this.night.goal; }
  get stars() { return !this.won ? 0 : 1 + (this.money >= this.night.goal * TWO_STARS) + (this.early + this.burnt === 0); }
  get heat() { return this.night.endless ? 1 + this.openT / 90 + Math.max(0, this.openT - 90) ** 2 / 5000 : 1; } // 1분 반 뒤로는 부쩍 빨라져 아주 빠른 손도 5분 안팎에 끝난다
  get rushing() { return this.night.rush > 0 && this.timeLeft < this.night.rush; }
  get party() { return this.t < this.partyEnd; }
  get bonus() { return 1 + Math.min(this.streak, 10) * 0.1; }
  get fills() { return this.night.endless ? Math.min(3, 1 + Math.floor(this.openT / 25)) : this.night.fills; }
  say(type, more) { this.events.push({ type, ...more }); }

  addMold() { const m = {}; this.molds.push(m); this.pour(m, 0.8); }
  pour(m, wait) {
    let start = this.t + wait;
    const snap = x => Math.ceil(x / BEAT - 1e-6) * BEAT;
    const soft = (this.heat > 1.7 ? 1 : 2) * BEAT;
    let ready, crisp;
    if (this.party) { ready = crisp = start + 0.5; }
    else {
      const cook = this.night.cook * (this.has('fire') ? 0.85 : 1) / this.heat * (0.92 + this.rand() * 0.16);
      ready = snap(start + cook);
      // 바삭해지는 박자가 다른 틀과 겹치지 않게 한 박씩 늦춘다
      const taken = this.molds.filter(o => o !== m && (o.state === 'empty' || o.state === 'cook')).map(o => o.crispAt);
      while (taken.some(c => Math.abs(c - ready - soft) < BEAT * 0.9)) { ready += BEAT; start += BEAT; }
      crisp = ready + soft;
    }
    const hold = this.night.crisp * (this.has('mold') ? 1.25 : 1) / this.heat;
    Object.assign(m, { state: 'empty', star: false, startAt: start, readyAt: ready, crispAt: crisp, burnAt: Math.max(crisp + hold, this.partyEnd + 1.5) });
  }

  seat() {
    if (this.guests.length >= SEATS) return;
    const w = Object.entries(this.night.guests).filter(([k]) => k !== 'moon' || (this.miss > 0 && !this.guests.some(g => g.kind === 'moon')));
    let r = this.rand() * w.reduce((a, [, v]) => a + v, 0);
    const kind = this.guestId === 0 && this.night.meet && this.night.meet !== 'moon' ? this.night.meet : w.find(([, v]) => (r -= v) < 0)[0];
    const G = GUESTS[kind], n = G.n[0] + Math.floor(this.rand() * (G.n[1] - G.n[0] + 1));
    const want = [0, 0, 0];
    const a = this.guestId === 0 ? this.fills - 1 : Math.floor(this.rand() * this.fills), b = Math.floor(this.rand() * this.fills);
    for (let i = 0; i < n; i++) want[i % 2 ? b : a]++;
    const wait = this.night.wait * G.wait * (this.has('soup') ? 1.25 : 1) / Math.sqrt(this.heat);
    const g = { id: this.guestId++, kind, want, n, wait, left: wait };
    this.guests.push(g);
    this.say('guest', { g });
    // 따뜻한 칸에 있던 빵부터 준다
    for (const b of [...this.rack]) if (this.guests.includes(g) && this.fits(g, b)) { this.rack.splice(this.rack.indexOf(b), 1); this.give(g, b, 'rack'); }
  }
  fits(g, b) { return g.want[b.fill] > 0 && (!GUESTS[g.kind].only || b.crisp); }
  give(g, b, from) {
    const G = GUESTS[g.kind], high = b.crisp || G.likes === 'soft';
    const pay = Math.round((high ? PRICE.crisp : PRICE.soft) * G.pay * (b.crisp ? b.bonus : 1) / 100) * 100;
    g.want[b.fill]--;
    this.money += pay;
    this.say('sell', { g, pay, from, b });
    if (g.want.some(Boolean)) return;
    const tip = Math.round(PRICE.tip * g.n * g.left / g.wait * G.tip * (this.has('bag') ? 1.6 : 1) / 100) * 100;
    this.money += tip;
    const heal = g.kind === 'moon' && this.miss > 0;
    if (heal) this.healed++;
    this.guests.splice(this.guests.indexOf(g), 1);
    this.say('done', { g, tip, heal });
    this.nextGuest = Math.min(this.nextGuest, this.t + (this.rushing ? 0.3 : 2));
  }

  tick(dt) {
    if (this.over) return;
    this.t += dt;
    if (!this.waiting) this.openT += dt;
    const N = this.night, grow = N.endless ? 11 : 12;
    if (this.molds.length < Math.min(N.max, N.start + Math.floor(this.openT / grow))) this.addMold();
    for (const m of this.molds) {
      if (m.state === 'empty' && this.t >= m.startAt) {
        m.state = 'cook'; m.fill = this.sel; m.star = this.starNext; this.starNext = false;
        this.say('pour', { m });
      }
      if (m.state === 'cook' && this.t >= m.readyAt) m.state = 'soft';
      if (m.state === 'soft' && this.t >= m.crispAt) m.state = 'crisp';
      if (m.state === 'crisp' && !this.waiting && this.t >= m.burnAt) {
        m.state = 'burnt'; m.clearAt = this.t + 0.9;
        this.burnt++; this.last = 'burnt'; this.streak = this.charge = 0;
        this.say('burnt', { m });
        if (this.over) return;
      }
      if (m.state === 'burnt' && this.t >= m.clearAt) this.pour(m, 0.3);
    }
    if (this.waiting) return;
    for (const g of [...this.guests]) if ((g.left -= dt) <= 0) {
      this.guests.splice(this.guests.indexOf(g), 1);
      this.lost++;
      this.say('leave', { g });
    }
    if (!this.guests.length) this.nextGuest = Math.min(this.nextGuest, this.t + 0.8);
    if (this.t >= this.nextGuest) {
      this.seat();
      this.nextGuest = this.t + N.every / Math.sqrt(this.heat) * (this.rushing ? 0.3 : 1);
    }
  }

  // 꺼냈으면 'pull', 덜 익었으면 'early', 빈 틀이나 탄 것이면 null
  tap(i) {
    const m = this.molds[i];
    if (this.over || !m) return null;
    if (m.state === 'cook') {
      const free = this.waiting || this.glove;
      if (!this.waiting) this.glove = false;
      if (!free) { this.early++; this.last = 'early'; this.streak = this.charge = 0; }
      if (m.star) this.starNext = true; // 덜 익은 별 붕어빵을 눌러도 별은 다음 틀로 넘어간다
      this.say('early', { m, free });
      this.pour(m, 0.9);
      return 'early';
    }
    if (m.state !== 'soft' && m.state !== 'crisp') return null;
    const b = { fill: m.fill, crisp: m.state === 'crisp', bonus: 1 };
    this.count++; this.waiting = false;
    if (b.crisp) {
      this.crisps++; this.streak++;
      if (!this.party && ++this.charge >= (this.has('dust') ? 10 : 15)) { this.charge = 0; this.starNext = true; }
      b.bonus = this.bonus;
    }
    const off = Math.abs(this.t / BEAT - Math.round(this.t / BEAT)) * BEAT;
    const beat = b.crisp && off <= 0.1 ? PRICE.beat * (this.has('drum') ? 2 : 1) : 0;
    this.money += beat;
    // 곧 갈 손님부터 준다
    const g = this.guests.filter(g => this.fits(g, b)).sort((x, y) => x.left - y.left)[0];
    // 말랑하게 꺼내면 이어 온 바삭이 끊긴다. 말랑한 것을 좋아하는 손님에게 준 것은 괜찮다
    if (!b.crisp && !(g && GUESTS[g.kind].likes)) this.streak = this.charge = 0;
    this.say('pull', { m, b, beat });
    if (g) this.give(g, b, m);
    else if (this.rack.length < this.rackMax) { this.rack.push(b); this.say('store', { m, b }); }
    else { this.money += PRICE.left; this.say('cheap', { m, b, pay: PRICE.left }); }
    const star = m.star;
    if (star) {
      this.partyEnd = this.t + 5;
      this.say('party');
      for (const o of this.molds) if (o !== m && o.state !== 'burnt') {
        if (o.state === 'empty') { o.startAt = this.t; o.readyAt = o.crispAt = this.t + 0.5; }
        else o.readyAt = o.crispAt = Math.min(o.crispAt, this.t);
        o.burnAt = Math.max(o.burnAt, this.partyEnd + 1.5);
      }
    }
    this.pour(m, this.party ? 0.15 : 0.4);
    return 'pull';
  }
}
if (typeof module !== 'undefined') module.exports = { Shop, NIGHTS, ENDLESS, GUESTS, TOOLS, BEAT, FILLS, PRICE, NIGHT, TWO_STARS };
