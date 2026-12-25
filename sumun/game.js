// 손 입력, 화면 전환, 저장. 규칙은 sim.js, 그림은 scene.js
(function () {
  const $ = s => document.querySelector(s), U = 0.625, app = $('#app'), qs = new URLSearchParams(location.search);
  const save = { best: {}, medal: {}, eff: {}, day: {}, seen: {}, fail: {} }; try { const o = JSON.parse(localStorage.getItem('sumun.save') || '{}'); for (const k in o) if (o[k] != null) save[k] = o[k]; } catch { }
  const keep = () => { try { localStorage.setItem('sumun.save', JSON.stringify(save)); } catch { } }, buzz = n => { if (!save.still && navigator.vibrate && !/mute=1/.test(location.search)) navigator.vibrate(n); };
  let w = null, st = null, mode = 'home', speed = 1, last = 0, idle = 0, busyRun = 0, longest = 0, cardT = null, finT = 0, zones = null, W = 0, H = 0, drags = new Map(), slowT = 0, frames = 0, shown = {}, touched = 0;
  const MED = ['', '동', '은', '금'], mmss = s => { s = Math.max(0, Math.ceil(s)); return s >= 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s}초`; };
  const open = i => i === 0 || (save.medal[i] || 0) > 0;   // i번 근무에서 도장을 받았는가

  // ── 근무 지도: 산(위)에서 바다(아래)로 내려가는 물길 단면. 한 칸 = 한 근무
  const NEW = ['채우고 빼기', '짝짓기', '큰 배 등장', '물 나누기', '유리병 배', '배가 몰리는 날', '웅덩이', '우편선', '가뭄', '물칸 셋', '밀물과 썰물', '축제 짝배', '안개', '바다의 문'], ROWS = [['샘골 나루', 1, 3], ['쌍둥이 갑문', 4, 6], ['웅덩이골', 7, 10], ['밀물항', 11, 14]];
  let sel = 0;
  function home() {
    mode = 'home'; w = null; document.body.dataset.mode = 'home'; hush(); panel(null); let now = 1; while (now < 14 && open(now)) now++; if (!sel || !open(sel - 1)) sel = now; draw(); scrollTo(0, 0); const b = document.querySelector(`.duty[data-no="${sel}"]`).getBoundingClientRect().bottom, top = $('#go').getBoundingClientRect(); if (top.left < innerWidth / 2 && b + 30 > top.top) scrollBy(0, b + 30 - top.top);
  }
  function draw() {
    const tight = innerHeight <= 460 && innerWidth >= 640, V = tight ? { w: 262, x: 8, y: 74, s: 8, b: 122, h: 125 } : { w: 366, x: 20, y: 88, s: 13, b: 150, h: 154 };
    $('#duties').innerHTML = ROWS.map(([name, a, b], ri) => {
      const n = b - a + 1, wd = (V.w - V.x * 2) / n, dir = ri % 2 ? -1 : 1; let o = '', bt = '';
      for (let i = 0; i < n; i++) {
        const k = a + i, X = dir > 0 ? V.x + i * wd : V.w - V.x - (i + 1) * wd, Y = V.y + i * V.s, m = save.medal[k] || 0, lock = !open(k - 1), cur = k === sel, cx = X + wd / 2, cy = Y - 38;
        o += `<path d="M${X} ${Y}h${wd}V${V.b}H${X}z" fill="url(#br)" stroke="#17323a" stroke-width="1.6"/><path d="M${X + 6} ${Y}v-13h${wd - 12}v13z" fill="#2f747a" ${lock ? 'opacity=".45"' : ''}/><path d="M${X + 6} ${Y - 13}q${(wd - 12) / 4} -4 ${(wd - 12) / 2} 0t${(wd - 12) / 2} 0" stroke="#e9f1ea" stroke-width="2" fill="none"/>`;
        if (i < n - 1) o += `<path d="M${(dir > 0 ? X + wd : X) - 2.5} ${Y + 4}v-40h5v40z" fill="#B98A44" stroke="#17323a"/>`;
        o += `<circle cx="${cx}" cy="${cy}" r="${cur ? 23 : 20}" fill="${cur ? '#8F3F32' : lock ? '#d3c7ac' : '#f6f0e2'}" stroke="${cur ? '#B98A44' : '#17323a'}" stroke-width="${cur ? 5 : 2}" ${lock ? 'stroke-dasharray="4 3"' : ''}/><text x="${cx}" y="${cy + 7}" text-anchor="middle" font-family="Hahmlet" font-weight="800" font-size="${cur ? 23 : 19}" fill="${cur ? '#fff' : lock ? '#5c4c33' : '#17323a'}">${k}</text>`;
        if (m) o += `<g transform="translate(${cx} ${Y + 13})"><rect x="-19" y="-11" width="38" height="22" rx="3" fill="${['', '#d99a6c', '#c9ced0', '#e0ae45'][m]}" stroke="#17323a" stroke-width="1.5"/><text y="6" text-anchor="middle" font-size="16" font-weight="700" fill="#17323a">${MED[m]}</text></g>`;
        bt += `<button class="duty" data-no="${k}" ${lock ? 'disabled' : ''} aria-pressed="${cur}" aria-label="${k}번 근무, ${NEW[k - 1]}${lock ? ', 잠김' : m ? ', ' + MED[m] + ' 도장' : ''}" style="left:${cx / V.w * 100}%;top:${cy / V.h * 100}%"></button>`;
      }
      return `<div class="port"><svg viewBox="0 0 ${V.w} ${V.h}" aria-hidden="true"><text x="${dir > 0 ? V.w - V.x : V.x}" y="20" text-anchor="${dir > 0 ? 'end' : 'start'}" font-family="Hahmlet" font-weight="800" font-size="19" fill="#17323a">${name}</text>${o}</svg>${bt}</div>`;
    }).join('');
    const s = STAGES[sel - 1], m = save.medal[sel] || 0, d = today(new Date()), day = save.day[d.daily], dl = !open(4);
    $('#go').innerHTML = `<b>${sel}번 근무 시작</b><span>${NEW[sel - 1]}${save.best[sel] ? ` · 최고 ${save.best[sel]}점` : ''}</span>${m && m < 3 ? `<span>${MED[m + 1]} 도장은 ${s.medal[m]}점부터</span>` : ''}`;
    $('#daily').disabled = dl; $('#daily').innerHTML = `<b>오늘의 근무</b><span>${dl ? '4번에서 도장을 받으면 열려요' : day ? `오늘 ${day}척` : '날마다 새로운 판'}</span>${!dl && save.dayBest ? `<span>가장 많이 ${save.dayBest}척</span>` : ''}`;
  }
  $('#duties').onclick = e => { const b = e.target.closest('.duty'); if (!b) return; if (sel === +b.dataset.no) return play(STAGES[sel - 1]); sel = +b.dataset.no; SOUND.start(); SOUND.tap(); draw(); document.querySelector(`.duty[data-no="${sel}"]`).focus({ preventScroll: true }); };
  $('#go').onclick = () => play(STAGES[sel - 1]); $('#daily').onclick = () => play(today(new Date()));

  // ── 판 시작
  function play(s) {
    SOUND.start(); st = s; if (st.no) sel = st.no; cardT = null; finT = 0; ptKey = -1; w = SIM.make(st); mode = 'play'; document.body.dataset.mode = 'play'; speed = 1; idle = busyRun = longest = 0; drags.clear(); shown = {}; touched = 0; panel(null);
    $('#port').textContent = st.port; build(); toast(st.tip, 6); $('#jam').hidden = true;
  }
  function build() { W = innerWidth; H = innerHeight; SCENE.build(w, W / H > 1.15); place(); }
  function place() {
    W = innerWidth; H = innerHeight; const wide = W / H > 1.15; SCENE.fit(W, H, wide ? 14 : st.tide ? 152 : 128); document.body.classList.toggle('wide', wide); document.body.classList.toggle('short', wide && H < 500); zones = SCENE.controls(); let h = '';
    const lb = (p, t, c, id = '') => h += `<span class="lb ${c}" ${id} style="left:${p[0].toFixed(1)}px;top:${p[1].toFixed(1)}px">${t}</span>`;
    zones.lev.forEach((l, i) => { lb(l.up, '채우기 ▲', 'eng', `id="up${i}"`); lb(l.dn, '빼기 ▼', 'eng', `id="dn${i}"`); });
    zones.whl.forEach(o => lb(o.t, o.k === 'share' ? '물 나누기' : '웅덩이', 'eng'));
    zones.pond.forEach((p, i) => lb(p, '', 'plate pd', `id="pd${i}"`)); $('#labels').innerHTML = h; const under = [...zones.whl.filter(o => !SCENE.split || st.n === 2 && o.k === 'share').map(o => o.t[1]), ...(SCENE.split ? [H - 4] : zones.lev.map(l => l.up[1]))]; const j = SCENE.at(0, 4.2, -4.6); $('#jam').style.top = j[1] + 'px'; $('#toast').style.maxWidth = wide && H < 500 && st.n === 2 && st.ponds ? zones.pond[0][0] - 54 + 'px' : ''; $('#toast').style.top = Math.min(...under, SCENE.at(0, -2.1, 12.6)[1]) - (SCENE.split && st.n === 3 ? 0 : W >= 1500 ? 18 : 13) + 'px';
  }
  addEventListener('resize', () => { if (mode === 'home') draw(); if (!w) return; if ((innerWidth / innerHeight > 1.15) !== SCENE.wide || (st.n === 3 && SCENE.wide && (innerHeight < 500) !== SCENE.split)) { build(); if (finT) SCENE.finale((performance.now() - finT) / 1000); } else place(); });

  // ── 손 입력
  const zone = v => Math.abs(v) < .26 ? 0 : Math.sign(v) * (Math.abs(v) < .76 ? .5 : 1);
  function levAt(x, y) { for (let i = 0; i < zones.lev.length; i++) { const l = zones.lev[i], half = Math.max(30, (l.r[0] - l.l[0]) / 2 + 4), cx = (l.l[0] + l.r[0]) / 2; if (Math.abs(x - cx) <= half && y > l.up[1] - 16 && y < l.dn[1] + 18) return i; } return -1; }
  const levV = (i, y) => { const l = zones.lev[i], m = (l.top[1] + l.bot[1]) / 2, r = (l.bot[1] - l.top[1]) / 2 * .8; return Math.max(-1, Math.min(1, (m - y) / r)); };
  function pull(i, z) { touched = w.t; const c = w.ch[i], ok = SIM.valve(w, i, Math.sign(z), Math.abs(z) === .5); SOUND.notch(); buzz(5); if (!ok && z && !w.ev.some(e => e.k === 'dry')) { const same = c.side === (z > 0 ? 'high' : 'low'); if (same && c.ph === 'open') toast(z > 0 ? '이미 가득 찼어요' : '이미 바닥까지 내려왔어요', 1.6); } }
  function wheel(o) { touched = w.t; const ok = o.k === 'share' ? SIM.share(w, o.i) : SIM.pond(w, o.i); if (ok) { SOUND.wheel(); buzz(15); } }
  app.addEventListener('pointerdown', e => {
    if (mode !== 'play' || !w || w.over || e.target.closest('button')) return; e.preventDefault(); SOUND.start(); const x = e.clientX, y = e.clientY, i = levAt(x, y);
    if (i >= 0) { const c = w.ch[i], now = c.dir && c.ph !== 'link' ? c.dir * (c.gentle ? .5 : 1) : c.want ? c.want.dir * (c.want.gentle ? .5 : 1) : 0, v = levV(i, y), grab = Math.abs(v - now) < .24, d = { i, z: zone(now), off: grab ? now - v : 0 }; drags.set(e.pointerId, d); app.setPointerCapture(e.pointerId); if (!grab) move(d, y); else SCENE.hold(i, now); return; }
    for (const o of zones.whl) if (Math.hypot(o.c[0] - x, o.c[1] - y) < Math.max(34, o.r[0] - o.c[0] + 6)) return wheel(o);
    const p = SCENE.pick(x, y); if (!p) return; touched = w.t; const ok = p.boat ? SIM.call(w, p.boat) : SIM.callTo(w, p.ch); if (ok) { SOUND.tap(); buzz(8); }
  });
  function move(d, y) { const v = Math.max(-1, Math.min(1, levV(d.i, y) + d.off)), z = zone(v); SCENE.hold(d.i, v); if (z !== d.z) { d.z = z; pull(d.i, z); } }
  app.addEventListener('pointermove', e => { const d = drags.get(e.pointerId); if (d && w && !w.over) move(d, e.clientY); });
  const drop = e => { const d = drags.get(e.pointerId); if (d) { drags.delete(e.pointerId); SCENE.hold(d.i, undefined); } }; app.addEventListener('pointerup', drop); app.addEventListener('pointercancel', drop);
  app.addEventListener('contextmenu', e => e.preventDefault());
  const bell = $('#bell'); let bellT = 0; bell.onpointerdown = () => { if (mode !== 'play') return; bellT = setTimeout(() => { speed = 2; bellT = 0; }, 260); };
  const slow = () => { speed = 1; }; for (const k of ['pointerup', 'pointerleave', 'pointercancel']) bell.addEventListener(k, () => { clearTimeout(bellT); slow(); });
  bell.onclick = () => { if (bellT) { bellT = 0; pause(); } }; bell.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pause(); } };
  addEventListener('keydown', e => {
    if (e.key === 'Escape' || e.key === 'p' || e.code === 'KeyP') { if (mode === 'play') pause(); else if (mode === 'pause') resume(); return; } if (mode !== 'play' || e.repeat || e.ctrlKey || e.metaKey) return;
    const a = ['KeyQ', 'KeyW', 'KeyE'].indexOf(e.code), b = ['KeyA', 'KeyS', 'KeyD'].indexOf(e.code), i = Math.max(a, b); if (i >= 0 && i < w.ch.length) return pull(i, (a >= 0 ? 1 : -1) * (e.shiftKey ? .5 : 1));
    const k = { KeyZ: ['share', 0], KeyX: ['share', 1], KeyC: ['pond', 0], KeyV: ['pond', 1] }[e.code]; if (k) { const o = zones.whl.find(o => o.k === k[0] && o.i === k[1]); if (o) wheel(o); }
    if (/^Digit[1-6]$/.test(e.code)) { const n = +e.code[5] - 1, q = w.q[n < 3 ? 'up' : 'down'], bo = q.slice(0, 3).sort((x, y) => x.slot - y.slot)[n % 3]; if (bo && SIM.call(w, bo)) SOUND.tap(); }
  });

  // ── 판(멈춤, 결과)
  function panel(html) { const p = $('#panel'); p.hidden = !html; if (html) { p.innerHTML = html; const b = p.querySelector('button.main'); if (b) b.focus({ preventScroll: true }); } }
  const SET = [['sound', '소리', () => SOUND.on, v => SOUND.on = v], ['buzz', '진동', () => !save.still, v => save.still = !v], ['calm', '움직임 줄이기', () => !!save.calm, v => { save.calm = v; calm(); }], ['help', '도움', () => !!save.help, v => save.help = v]];
  const calm = () => { document.body.classList.toggle('calm', !!save.calm); SCENE.quality.calm = !!save.calm; }, sets = () => SET.filter(s => s[0] !== 'buzz' || navigator.vibrate).map(([k, n, f]) => `<button class="set" data-set="${k}" aria-pressed="${f()}">${n} <b>${f() ? '켬' : '끔'}</b></button>`).join('');
  function pause() { if (mode !== 'play' || !w || w.over) return; mode = 'pause'; hush(); drags.clear(); w.ch.forEach((c, i) => SCENE.hold(i, undefined)); slow(); panel(`<div class="paper two" role="dialog" aria-modal="true" aria-label="멈춤"><h1>잠시 멈춤</h1><p>${st.tip}</p><button class="brass main" data-do="resume">이어 하기</button><button class="plate" data-do="again">처음부터</button><button class="plate" data-do="home">지도로</button>${sets()}</div>`); }
  function resume() { mode = 'play'; panel(null); }
  // 처음 보는 배: 꼬리표를 읽는 동안 시간이 멈춘다
  const CARD = { raft: '유람선과 같은 작은 배예요. 한 물칸에 작은 배는 두 척까지 타요.', coal: '큰 배예요. 물칸 하나를 혼자 다 써요. 건네면 20점.', glass: '물살이 세면 병이 깨져요. 레버를 반만 밀어 살살 다뤄 주세요. 무사히 건네면 30점.', mail: '급한 배예요. 배 위의 숫자가 다 되기 전에 건네면 30점, 늦으면 10점.', sail0: '바다를 다니는 작은 배예요. 유람선처럼 한 물칸에 두 척까지 타요.', sail: '바다를 다니는 작은 배예요. 바닷물이 높을 때 올려 보내면 물이 덜 들어요.', fest: '두 척이 짝으로 다녀요. 물칸 하나를 함께 다 써요. 건네면 30점.' };
  const ck = k => k === 'sail' && !st.tide ? 'sail0' : k; let cardAt = 0;
  function card(k) { const c = ck(k); if (save.seen[c] || !CARD[c]) return; save.seen[c] = 1; cardAt = performance.now(); keep(); mode = 'pause'; hush(); drags.clear(); w.ch.forEach((c, i) => SCENE.hold(i, undefined)); slow(); panel(`<div class="paper tag" role="dialog" aria-modal="true" aria-label="새 배"><small>처음 오는 배</small><h1>${SIM.KIND[k].name}</h1><p>${CARD[c]}</p><button class="brass main" data-do="resume">알겠어요</button></div>`); }
  $('#panel').onclick = async e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.do, s = SET.find(s => s[0] === b.dataset.set); if (s) { s[3](!s[2]()); keep(); b.setAttribute('aria-pressed', s[2]()); b.querySelector('b').textContent = s[2]() ? '켬' : '끔'; } if (k === 'resume' && performance.now() - cardAt > 450) resume(); if (k === 'again') play(st); if (k === 'help') { save.help = true; keep(); play(st); } if (k === 'home') home(); if (k === 'next') play(STAGES[st.no]);
    if (k === 'copy') { const t = `수문지기 오늘의 근무(${new Date().getMonth() + 1}월 ${new Date().getDate()}일)\n배 ${w.done}척을 건네고 ${mmss(w.t)} 버텼어요. 한 척에 든 물 ${(w.used / Math.max(1, w.done)).toFixed(1)}눈금\nhttps://game.edoori.co.kr/sumun/`; try { await navigator.clipboard.writeText(t); b.textContent = '복사했어요'; } catch { b.textContent = '복사하지 못했어요'; } } };
  $('#panel').addEventListener('keydown', e => { if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault(); });
  addEventListener('blur', pause); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); hush(); } });
  function result() {
    mode = 'over'; hush(); const day = !!st.endless, m = day ? 0 : SIM.medal(w), eff = w.done ? w.used / w.done : 0, no = st.no, old = day ? save.day[st.daily] || 0 : save.best[no] || 0, oldE = day ? 0 : save.eff[no], jam = w.over === 'jam', val = day ? w.done : w.score, fresh = val > old && old > 0 && (day || !jam), need = m === 3 ? '가장 높은 도장이에요' : `${MED[m + 1]} 도장까지 ${st.medal && !jam ? st.medal[m] - w.score : 0}점`;
    if (day) { save.day = { [st.daily]: Math.max(old, w.done) }; save.dayBest = Math.max(save.dayBest || 0, w.done); } else if (jam) save.fail[no] = (save.fail[no] || 0) + 1; else { save.fail[no] = 0; save.best[no] = Math.max(old, w.score); save.medal[no] = Math.max(save.medal[no] || 0, m); if (w.done && (!oldE || eff < oldE)) save.eff[no] = eff; } keep();
    let i = 0; const line = (a, b) => `<div class="ln" style="animation-delay:${.15 + i++ * .16}s"><span>${a}</span><b>${b}</b></div>`, em = fresh ? ' <em>새 기록</em>' : '', help = !day && jam && save.fail[no] >= 2 && !save.help, next = !help && !day && no < 14 && open(no);
    panel(`<div class="paper log two" role="dialog" aria-modal="true" aria-label="근무 끝"><h1>${day ? '오늘의 근무' : no + '번 근무'} ${jam && !day ? '멈춤' : '끝'}</h1>${jam ? `<p>${day ? `${mmss(w.t)} 동안 버텼어요.` : '한쪽 줄이 여섯 척을 넘어 막혔어요. 많이 밀린 쪽부터 태워 보세요.'}</p>` : no === 14 ? '<p>산꼭대기 샘에서 바다까지, 열네 근무를 모두 마쳤어요.</p>' : ''}${day ? line('건넨 배', w.done + '척' + em) + line('점수', w.score) : line('점수', w.score + em) + line('건넨 배', w.done + '척')}${line('한 척에 든 물', (w.done ? eff.toFixed(1) + '눈금' : '없음') + (oldE ? ` <small>전에 가장 아낀 때 ${oldE.toFixed(1)}</small>` : ''))}${line('이어진 짝짓기', w.best + '번')}${w.bonus ? line('아껴 남긴 물', `+${w.bonus}점`) : ''}${w.broken ? line('깨진 병', w.broken + '척') : ''}${day ? '' : `<div class="stampbox">${m ? `<span class="stamp m${m}">${MED[m]}</span>` : '<span class="stamp none">도장 없음</span>'}<small>${jam ? '끝까지 버티면 도장을 받아요' : need}</small></div>`}${help ? '<p>다음에 태우면 좋은 배를 고리로 짚어 드릴까요? 도장은 그대로 받아요.</p><button class="brass main" data-do="help">도움 켜고 다시</button>' : ''}${next ? `<button class="${help ? 'plate' : 'brass main'}" data-do="next">${no + 1}번 근무로</button>` : ''}<button class="${next || help ? 'plate' : 'brass main'}" data-do="again">다시 하기</button>${day ? '<button class="plate" data-do="copy">결과 복사</button>' : ''}<button class="plate${next || help || day ? '' : ' wide1'}" data-do="home">지도로</button></div>`);
    if (m) { SOUND.stamp(.95); setTimeout(() => { if (mode === 'over') SOUND.win(); }, 1150); }
  }

  // ── 알림
  let toastT = 0; function toast(t, s = 2.4) { const e = $('#toast'); e.textContent = t; e.hidden = false; toastT = s; }
  function pop(x, y, t, c = '') { const s = document.createElement('span'); s.className = 'pop ' + c; s.textContent = t; s.style.left = Math.max(50, Math.min(W - 50, x)) + 'px'; s.style.top = y + 'px'; $('#pops').append(s); setTimeout(() => s.remove(), 1300); }
  function hush() { for (let i = 0; i < 3; i++) SOUND.flow(i, 0, 0, 0); }
  function events() {
    for (const e of w.ev) { const p = e.i != null && SCENE.chamberAt(e.i);
      if (e.k === 'dry') { SOUND.no(); toast('물이 모자라요. 샘물을 기다리거나 나눠 쓰세요.', 3); $('#gauge').classList.remove('shake'); void $('#gauge').offsetWidth; $('#gauge').classList.add('shake'); }
      if (e.k === 'same') { SOUND.no(); toast('두 쪽 높이가 비슷해 나눌 물이 없어요', 2); } if (e.k === 'busy') { SOUND.no(); toast('물칸이 멈춰 있을 때 나눌 수 있어요', 2); }
      if (e.k === 'close') SOUND.thud(); if (e.k === 'level' || e.k === 'even') { SOUND.clank(); buzz(25); } if (e.k === 'gate') SOUND.thud(); if (e.k === 'flag') SOUND.tap();
      if (e.k === 'board') SOUND.tap(); if (e.k === 'pair') { pop(p[0], p[1] - 26, `짝 ${e.n > 1 ? e.n + '번 ' : ''}+${e.pt}`, 'pair'); buzz(10); }
      if (e.k === 'done') { SOUND.horn(e.kind, w.combo); pop(p[0], p[1], `+${e.pt}`, e.late || e.broken ? 'bad' : ''); if (e.late) toast('우편선이 늦었어요. 20초 안에 건네면 30점', 2.4); }
      if (e.k === 'break') { SOUND.glass(); buzz(40); toast('병이 깨졌어요. 유리병 배는 레버를 반만 밀어요.', 3); } if (e.k === 'jam') SOUND.bell();
      if (e.k === 'come' && !save.seen[ck(e.kind)] && CARD[e.kind] && !cardT) cardT = [e.kind, w.t + 1.6];
      if (e.k === 'come' && !shown[e.kind]) { shown[e.kind] = 1; const t = { glass: '유리병 배가 와요. 레버를 반만 밀어 살살.', mail: '우편선이 와요. 숫자가 다 되기 전에 건네요.', fest: '축제 짝배가 와요. 물칸 하나를 다 써요.' }[e.kind]; if (t && save.seen[ck(e.kind)]) toast(t, 3.4); } }
    w.ev.length = 0;
  }

  // ── 위쪽 계기판
  const BO = { 1: '<path d="M2 11h22l-4 6H6z"/><path d="M12 2v8h7z"/>', 2: '<path d="M0 11h34l-4 7H4z"/><path d="M6 6h14v4H6zM24 2h4v8h-4z"/>' }, MARK = { glass: '<path d="M10 0h3v3l2 2v5H8V5l2-2z"/>', mail: '<path d="M4 3h14v7H4z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 3l7 4 7-4" fill="none" stroke="currentColor" stroke-width="2"/>' };
  let g = ''; for (let i = 0; i <= 8; i++) { const a = (-225 + i * 33.75) * Math.PI / 180, c = Math.cos(a), d = Math.sin(a); g += `<path d="M${48 + c * 37} ${48 + d * 37}L${48 + c * 30} ${48 + d * 30}"/>`; } $('#ticks').innerHTML = g;
  let nextKey = '', needle = 1, vel = 0, ptKey = -1;
  function hud(dt) {
    const f = w.water / w.cap; vel += ((f - needle) * 60 - vel * 9) * dt; needle += vel * dt; $('#needle').setAttribute('transform', `rotate(${-225 + Math.max(0, Math.min(1.02, needle)) * 270} 48 48)`); $('#wtxt').textContent = Math.floor(w.water); $('#gauge').classList.toggle('low', w.water < 8);
    $('#time').textContent = speed > 1 ? `두 배 빠르게 ▶▶ ${mmss(st.endless ? Math.floor(w.t) : st.len - w.t)}` : st.endless ? `버틴 시간 ${mmss(Math.floor(w.t))}` : `해 질 때까지 ${mmss(st.len - w.t)}`; if (ptKey !== w.score) { ptKey = w.score; $('#score').textContent = w.score + '점'; }
    const n = st.fog ? 2 : 4, list = w.list.slice(w.i, w.i + n), key = w.i + '/' + st.no; if (key !== nextKey) { nextKey = key; $('#next').innerHTML = '<b>다음</b>' + list.map(b => `<span class="tk ${b.up ? 'u' : 'd'}" title="${SIM.KIND[b.kind].name}"><svg width="${b.size > 1 ? 30 : 23}" height="19" viewBox="0 0 ${b.size > 1 ? 34 : 26} 20">${MARK[b.kind] ? `<path d="${b.size > 1 ? 'M0 11h34l-4 7H4z' : 'M0 11h24l-4 7H4z'}"/>${MARK[b.kind]}` : BO[b.size]}</svg>${b.up ? '▲' : '▼'}</span>`).join('') + (list.length ? '' : '<span class="tk">없음</span>') + (st.fog ? '<span class="tk">안개</span>' : ''); }
    for (const [k, id, z, y] of [['up', '#mu', 7.2, 0], ['down', '#md', -8.6, 5]]) { const e = $(id), more = w.q[k].length - 3; e.hidden = more <= 0; if (more > 0) { const p = SCENE.at(SCENE.half + (SCENE.split && k === 'up' ? .5 : 1.5), y, z); e.textContent = `뒤에 ${more}척`; e.classList.toggle('hot', w.q[k].length > SIM.LIMIT); e.style.left = Math.min(W - 44, p[0]) + 'px'; e.style.top = p[1] + 'px'; } }
    const j = $('#jam'); j.hidden = !(w.jam > 0); if (w.jam > 0) { const left = Math.ceil(SIM.JAM - w.jam); $('#jam b').textContent = left; if (j.dataset.n != left) { if (+j.dataset.n > left) { SOUND.bell(); buzz(20); } j.dataset.n = left; } }
    w.pond.forEach((p, i) => $('#pd' + i).textContent = `웅덩이 ${p.lv.toFixed(1).replace('.0', '')}`); $('#sea').hidden = !st.tide; if (st.tide) $('#sea').textContent = `바닷물 ${w.sea.toFixed(1)} ${SIM.seaAt(w, w.t + 1) > w.sea ? '오르는 중 ▲' : '내리는 중 ▼'}`;
    if (toastT > 0 && (toastT -= dt) <= 0) $('#toast').hidden = true;
  }
  // 1번 근무에서만: 지금 할 일을 고리로 짚어 준다
  function hint() {
    const r = $('#ring'); let p = null, c = w.ch[0]; document.querySelectorAll('.lb.now').forEach(e => e.classList.remove('now'));
    if (st.no === 1 && w.done < 5 && w.t - touched > .9 && (c.ph === 'open' || c.ph === 'still') && !c.want && SIM.inside(c)) { const can = b => b.up === (c.side === 'low'), q = w.q[c.side === 'low' ? 'up' : 'down'][0]; let dir = 0; if (c.ph === 'still') dir = c.load.length ? c.load[0].up ? 1 : -1 : c.lv > 4 ? 1 : -1; else if (c.load.length) dir = c.side === 'low' ? 1 : -1; else if (q && can(q)) p = SCENE.boatAt(q); else if (w.q[c.side === 'low' ? 'down' : 'up'].length) dir = c.side === 'low' ? 1 : -1; if (dir) { const e = $(dir > 0 ? '#up0' : '#dn0'), l = zones.lev[0]; e.classList.add('now'); p = dir > 0 ? [l.top[0], l.top[1] + 6] : [l.bot[0], l.bot[1] - 6]; } }
    if (!p && save.help && st.no !== 1 && mode === 'play' && !w.over) p = advise(); r.hidden = !p; if (p) { r.style.left = p[0] + 'px'; r.style.top = p[1] + 'px'; }
  }
  // 도움: 지금 태울 수 있는 배 가운데 오래 기다린 배를 짚는다. 큰 자리가 비었으면 급한 우편선 먼저
  function advise() { let best = null; for (const c of w.ch) if (c.ph === 'open' && !c.want) for (const b of w.q[c.side === 'low' ? 'up' : 'down'].slice(0, 3)) if (!b.flag && SIM.room(c) >= b.size) { const v = w.t - b.t + (b.kind === 'mail' && w.t - b.t < 15 ? 30 : 0) + (b.size === SIM.room(c) ? 6 : 0); if (!best || v > best[1]) best = [b, v]; } return best && SCENE.boatAt(best[0]); }
  // 느린 기기면 화면 배율 → 그림자 순으로 낮춘다
  function tune(dt) { if (dt > .2) return; frames++; slowT += dt; if (frames < 90) return; const a = slowT / frames; frames = slowT = 0; const q = SCENE.quality; if (a > .024 && Math.min(devicePixelRatio, q.dpr) > 1) { q.dpr = Math.max(1, Math.min(devicePixelRatio, q.dpr) - .4); place(); } else if (a > .03 && !q.noShadow) { q.noShadow = 1; SCENE.shadow(false); } }
  function advance(dt) { SIM.step(w, dt); const busy = w.ch.every(c => !['open', 'still'].includes(c.ph)); if (busy) { idle += dt; busyRun += dt; longest = Math.max(longest, busyRun); } else busyRun = 0; events(); if (w.over) { const me = w; hush(); const fin = st.no === 14 && w.over === 'sunset'; if (fin) { finT = performance.now(); SCENE.finale(); toast('등불을 켠 배들이 바다로 나가요', 6); ['ferry', 'mail', 'coal', 'fest'].forEach((k, i) => setTimeout(() => { if (w === me && mode === 'play') SOUND.horn(k, i * 2); }, 500 + i * 1100)); } setTimeout(() => { if (w === me && mode === 'play') result(); }, fin ? 7100 : 700); } }
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; if (!w) return;
    if (mode === 'play' && !w.over) { tune(dt); if (cardT && w.t > cardT[1]) { const k = cardT[0]; cardT = null; card(k); return; } SOUND.ambient(dt); advance(dt * speed); if (!w.over) w.ch.forEach((c, i) => { const on = c.ph === 'flow' || c.ph === 'link', goal = c.ph === 'link' ? (c.link.a === c ? c.link.b.lv : c.link.a.lv) : c.dir > 0 ? 8 : w.sea; SOUND.flow(i, on ? Math.sqrt(Math.abs(goal - c.lv) / 8) * (c.gentle ? .45 : 1) : 0, c.lv / 8, w.ch.length > 1 ? i / (w.ch.length - 1) * 2 - 1 : 0); }); }
    if (mode !== 'pause') SCENE.sync(mode === 'play' ? dt * speed : dt); hud(dt); hint(); SCENE.render();
  }
  SCENE.init($('#gl')); calm(); home(); requestAnimationFrame(frame);
  window.GAME = { play, result, get save() { return save; }, get w() { return w; }, get zones() { return zones; }, get mode() { return mode; }, skip(s) { advance(s); } };   // 자동 확인용
  if (qs.get('stage')) document.fonts.load('700 38px Hahmlet', '0').then(() => play(STAGES[qs.get('stage') - 1]));
})();
