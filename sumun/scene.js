// 갑문 모형 그리기. 규칙(sim.js)의 상태를 읽기만 한다. 좌표: x 오른쪽, y 위, z 앞(낮은 물길 쪽). 물 1눈금 = 0.625
(function () {
  const T = THREE, U = 0.625, HI = 5, ZF = 5, ZB = -4.6, ZL = 12.6, ZU = -34;
  let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  const tex = (c, srgb = true) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; };
  const BW = 12, BH = 16, lay = Array.from({ length: BW * BH }, () => [R(), R(), R()]);
  const bricks = (g, w, h, f) => { const a = w / BW, b = h / BH; for (let y = 0; y < BH; y++) for (let x = -1; x < BW; x++) f(lay[y * BW + (x + BW) % BW], x * a + y % 2 * a / 2, y * b, a, b); };
  const brickC = cv(512, 512, (g, w, h) => { g.fillStyle = '#6f6257'; g.fillRect(0, 0, w, h); bricks(g, w, h, (r, x, y, a, b) => { g.fillStyle = `hsl(${6 + r[0] * 10},${36 + r[1] * 16}%,${25 + r[2] * 15}%)`; g.fillRect(x + 2, y + 2, a - 4, b - 4); for (let k = 0; k < 8; k++) { g.fillStyle = `rgba(${R() < .5 ? '20,8,5' : '225,170,140'},${R() * .13})`; g.fillRect(x + 3 + R() * (a - 14), y + 3 + R() * (b - 10), 2 + R() * 8, 1 + R() * 4); } }); });
  const brickB = cv(512, 512, (g, w, h) => { g.fillStyle = '#222'; g.fillRect(0, 0, w, h); bricks(g, w, h, (r, x, y, a, b) => { const v = 170 + r[2] * 70; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x + 3, y + 3, a - 6, b - 6); }); });
  const stoneC = cv(512, 512, (g, w, h) => { g.fillStyle = '#8d867a'; g.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = -1; x < 4; x++) { g.fillStyle = `hsl(38,${10 + R() * 8}%,${58 + R() * 12}%)`; g.fillRect(x * 128 + y % 2 * 64 + 2, y * 128 + 2, 124, 124); } for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${R() < .6 ? '50,45,35' : '255,250,235'},${R() * .16})`; g.fillRect(R() * w, R() * h, 1 + R() * 5, 1 + R() * 4); } });
  const woodC = cv(512, 512, (g, w, h) => { g.fillStyle = '#3a1d12'; g.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { g.strokeStyle = `rgba(${R() < .5 ? '14,5,2' : '132,70,38'},${.05 + R() * .2})`; g.lineWidth = .6 + R() * 2.4; const y = R() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + R() * 22 - 11, 340, y + R() * 22 - 11, w, y); g.stroke(); } });
  const plankC = cv(256, 256, (g, w, h) => { g.fillStyle = '#5b3a20'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) { g.fillStyle = `hsl(27,${38 + R() * 14}%,${27 + R() * 13}%)`; g.fillRect(0, y * 32 + 2, w, 29); } for (let i = 0; i < 130; i++) { g.fillStyle = `rgba(30,14,6,${R() * .25})`; g.fillRect(R() * w, R() * h, 20 + R() * 60, 1); } });
  const waveB = cv(256, 256, (g, w, h) => { const d = g.createImageData(w, h), ws = Array.from({ length: 22 }, () => [Math.round(R() * 14 - 7), Math.round(R() * 14 - 7), R() * 6.28]); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (const [a, b, p] of ws) s += Math.sin(6.283 * (a * x / w + b * y / h) + p) / (1 + Math.hypot(a, b) * .16); const i = (y * w + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = 128 + s * 14; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); });
  const std = o => new T.MeshStandardMaterial(o), phy = o => new T.MeshPhysicalMaterial(o);
  // 물에 젖는 높이 아래는 어둡고 번들거리고 이끼가 낀다
  const wet = m => { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <color_fragment>', `#include <color_fragment>
    float n=sin(vW.x*2.3+vW.z*1.7)*.18+sin(vW.x*6.1-vW.z*4.3)*.09; float k=1.-smoothstep(4.7,5.15,vW.y+n); float mo=smoothstep(.15,1.,sin(vW.x*1.3+vW.y*1.1+sin(vW.x*.37)*3.)*sin(vW.z*1.7-vW.y*2.1+vW.x*.53)*.5+.5)*k;
    diffuseColor.rgb*=mix(1.,.52,k); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.115,.06),mo*.32);`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.32,k);'); }; return m; };
  const wave = tex(waveB, false);
  const M = {
    brick: wet(std({ map: tex(brickC), bumpMap: tex(brickB, false), bumpScale: 4, roughness: .8 })), stone: std({ map: tex(stoneC), roughness: .6 }), dark: std({ color: '#14110f', roughness: .9 }),
    brass: std({ color: '#c08a3a', metalness: 1, roughness: .27 }), brassD: std({ color: '#8a6430', metalness: 1, roughness: .42 }), verd: std({ color: '#4f8577', metalness: .45, roughness: .5 }),
    porc: std({ color: '#e8e1d2', roughness: .2 }), red: std({ color: '#b8371f', roughness: .3 }), wood: std({ map: tex(woodC), roughness: .36 }), plank: std({ map: tex(plankC), roughness: .6 }), bush: std({ color: '#3f5a35', roughness: .85 }),
    glow: new T.MeshBasicMaterial({ color: new T.Color('#ffc46b').multiplyScalar(1.6) }), foam: std({ color: '#eef2ea', roughness: .75, transparent: true, opacity: .92 }), bub: new T.MeshBasicMaterial({ color: '#dff0ea', transparent: true, opacity: .8 }),
    glass: std({ color: '#cfe6e2', roughness: .03, transparent: true, opacity: .13, envMapIntensity: 2.2, depthWrite: false }),
    water: std({ color: '#1f5a63', bumpMap: wave, bumpScale: 2.2, roughness: .1, metalness: .15, transparent: true, opacity: .9 }),
  };
  const faceT = tex(cv(16, 256, g => { const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, 'rgba(96,190,184,.95)'); q.addColorStop(.05, 'rgba(48,134,138,.72)'); q.addColorStop(1, 'rgba(12,52,62,.93)'); g.fillStyle = q; g.fillRect(0, 0, 16, 256); }));
  M.face = std({ map: faceT, transparent: true, roughness: .15, emissive: '#1b5a60', emissiveIntensity: .22, depthWrite: false });
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = !m.transparent && m !== M.glow; o.receiveShadow = true; return o; };
  const uvBox = (w, h, d, s) => { const g = new T.BoxGeometry(w, h, d), u = g.attributes.uv, dim = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let i = 0; i < 24; i++) { const [a, b] = dim[i >> 2]; u.setXY(i, u.getX(i) * a / s, u.getY(i) * b / s); } return g; };
  const box = (m, x0, x1, y0, y1, z0, z1, s = 4) => mesh(uvBox(x1 - x0, y1 - y0, z1 - z0, s), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const cyl = (m, r, h, x, y, z, r2 = r, n = 24) => mesh(new T.CylinderGeometry(r2, r, h, n), m, x, y, z);
  const rb = (m, w, h, d, x, y, z, r = .06) => mesh(new T.RoundedBoxGeometry(w, h, d, 2, r), m, x, y, z);

  // 구운 모형 풀기
  const bin = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer, cache = {};
  function model(k) {
    if (cache[k]) return cache[k]; const d = MODELS[k], g = new T.BufferGeometry(), im = (s, c) => { const t = new T.Texture(), i = new Image(); i.onload = () => { t.image = i; t.needsUpdate = true; }; i.src = s; t.flipY = false; if (c) t.colorSpace = T.SRGBColorSpace; return t; };
    const P = new Int16Array(bin(d.p)), pos = new Float32Array(P.length); for (let i = 0; i < P.length; i++) pos[i] = P[i] / 10000;
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(bin(d.n)), 3, true)); g.setAttribute('uv', new T.BufferAttribute(new Uint16Array(bin(d.u)), 2, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(bin(d.i)), 1));
    const mr = d.mr && im(d.mr); return cache[k] = { g, m: std({ map: im(d.map, true), metalnessMap: mr || null, roughnessMap: mr || null, metalness: mr ? 1 : 0, roughness: mr ? 1 : .5, side: k === 'sail' || k === 'fest' ? T.DoubleSide : 0 }), size: d.size };
  }
  // 모형마다 돌리는 각도(뱃머리가 -z를 보게), 길이, 옆으로 넓히기, 물에 잠기는 깊이
  const FIT = { ferry: [-Math.PI / 2, 4.7, 1.15, .42], raft: [-Math.PI / 2, 4.0, .84, .35], sail: [-Math.PI / 2, 4.1, 1.0, .45], coal: [-Math.PI / 2, 5.6, 1.5, .45], glass: [-Math.PI / 2, 5.6, 1.45, .4], mail: [-Math.PI / 2, 4.5, 1.2, .4], fest: [-Math.PI / 2, 4.0, 1.05, .4] };
  const FUNNEL = { ferry: [0, 2.6, -.2], coal: [0, 1.7, 1.7], mail: [0, 1.7, .5] };
  function one(k) { const [r, L, wx, dr] = FIT[k], m = model(k), o = mesh(m.g, m.m), G = new T.Group(); o.rotation.y = r; const w = new T.Group(); w.add(o); w.scale.set(L * wx, L, L); w.position.y = -dr; G.add(w); G.userData.skin = [o]; return G; }
  const place = (k, x, y, z, s, r) => { const m = model(k), o = mesh(m.g, m.m, x, y, z); o.scale.setScalar(s); o.rotation.y = r; return o; };

  // 배 위의 표지: 방향 화살표, 예약 번호, 우편선 남은 초
  function sign(o) {
    const c = o.cv, g = c.getContext('2d'), up = o.b.up, sec = o.sec != null, f = o.b.flag; g.clearRect(0, 0, 160, 176); g.textAlign = 'center';
    g.fillStyle = up ? '#E9E2D2' : '#17323a'; g.strokeStyle = f ? '#ffd873' : '#b98a44'; g.lineWidth = f ? 14 : 9; g.beginPath(); g.roundRect(...(sec || f ? [8, 8, 144, 160] : [24, 14, 112, 148]), 12); g.fill(); g.stroke();
    g.fillStyle = up ? '#8F3F32' : '#f0d9a4'; g.save(); g.translate(f ? 52 : 80, sec ? 50 : f ? 104 : 88); const z = sec ? .62 : f ? .85 : 1; g.scale(z, up ? z : -z); g.beginPath(); g.moveTo(0, -50); g.lineTo(42, 2); g.lineTo(17, 2); g.lineTo(17, 48); g.lineTo(-17, 48); g.lineTo(-17, 2); g.lineTo(-42, 2); g.fill(); g.restore();
    if (sec) { g.fillStyle = up ? '#17323a' : '#fff'; g.font = `700 ${o.sec > 0 ? 84 : 58}px Sumun, sans-serif`; g.fillText(o.sec > 0 ? o.sec : '늦음', 80, o.sec > 0 ? 154 : 146); }
    if (f) { g.fillStyle = '#ffd873'; g.strokeStyle = '#2a1806'; g.lineWidth = 5; g.beginPath(); g.arc(112, 46, 40, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#2a1806'; g.font = '700 62px Sumun, sans-serif'; g.fillText(o.rank, 112, 68); }
    o.tx.needsUpdate = true;
  }

  let fin = [], ren, cam, S, env, w, L, sun, sky, B = new Map(), ghosts = [], C = [], W = 0, H = 0, puffs = [], time = 0;
  const quality = { dpr: 2 };
  function init(el) {
    ren = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.12; el.append(ren.domElement);
    env = new T.PMREMGenerator(ren).fromScene(new T.RoomEnvironment(), .04).texture; cam = new T.PerspectiveCamera(24, 1, 10, 260);
  }
  // 움직이지 않는 것은 재료별로 한 덩어리로 합친다
  function merge(G) { const by = new Map(), rest = []; G.updateMatrixWorld(true); G.traverse(o => { if (!o.isMesh) return; const k = o.material.uuid + o.castShadow, g = o.geometry.clone().applyMatrix4(o.matrixWorld); const gg = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(gg.attributes)) if (!['position', 'normal', 'uv'].includes(n)) gg.deleteAttribute(n); if (gg.attributes.normal.normalized) rest.push(o); else { if (!by.has(k)) by.set(k, [o, []]); by.get(k)[1].push(gg); } });
    const out = new T.Group(); for (const [o, gs] of by.values()) { const m = new T.Mesh(T.mergeGeometries(gs), o.material); m.castShadow = o.castShadow; m.receiveShadow = true; out.add(m); } for (const o of rest) { const m = new T.Mesh(o.geometry, o.material); m.applyMatrix4(o.matrixWorld); m.castShadow = m.receiveShadow = true; out.add(m); } return out; }

  function layout(st, wide) {
    const pond = !!st.ponds, n = st.n, cw = n === 3 ? 1.55 : n === 2 && pond ? 1.8 : 2.1, xs = n === 3 ? [-4.1, 0, 4.1] : n === 2 ? (pond ? [-2.75, 2.75] : [-3.15, 3.15]) : [pond ? -1 : 0], half = n === 2 && pond ? 5.5 : 6.4;
    const ponds = pond ? (n === 1 ? [[2.75, 5.3]] : [[-7.6, -5.8], [5.8, 7.6]]) : [], bs = n === 3 ? .72 : n === 2 && pond ? .84 : 1;
    let decks; const split = wide && (n < 3 || innerHeight < 500);
    if (split && n === 3) { const s = 1.2, d = (x, w, levers, wheels) => ({ x, y: 3.2, z: 5.75, r: .2, s, w, levers, wheels }); decks = [d(-half - 6.6, 8.8, [[0, -2.9], [1, 2.9]], [['share', 0, 0]]), d(half + 5.2, 6.2, [[2, 1.5]], [['share', 1, -1.5]])]; }
    else if (split) { const big = innerHeight < 500 ? 1.36 : .98, dx = half + (big > 1 ? 6.4 : 5.2) + (pond ? 1.2 : 0), d = (x, i) => { const s = Math.sign(x), hasP = pond && (n === 1 || st.ponds.includes(i)); return { x, y: big > 1 ? 3.3 : 2.9, z: 5.75, r: .2, s: big, w: hasP ? 7.2 : 4.4, levers: [[i, hasP ? -s * 1.7 : 0]], wheels: hasP ? [['pond', n === 1 ? 0 : i, s * 1.75]] : [] }; }; decks = n === 1 ? [d(dx, 0)] : [d(-dx, 0), d(dx, 1)]; if (st.share) decks.push({ x: 0, y: -1.3, z: ZL + .1, r: .2, s: big > 1 ? .86 : .72, w: 4.6, levers: [], wheels: [['share', 0, 0]] }); }
    else { const items = []; for (let i = 0; i < n; i++) { if (pond && n === 2 && i === 0) items.push(['pond', 0]); items.push(['lever', i]); if (i < n - 1) items.push(['share', i]); if (pond && (n === 1 || i === 1)) items.push(['pond', n === 1 ? 0 : 1]); }
      const sp = items.length === 5 ? 2.72 : items.length === 3 ? 4.1 : 4.6, x0 = -(items.length - 1) / 2 * sp; decks = [{ x: 0, y: -.9, z: ZL + 1.1, r: .24, s: 1, w: 14.6, levers: [], wheels: [] }]; items.forEach(([k, i], j) => k === 'lever' ? decks[0].levers.push([i, x0 + j * sp]) : decks[0].wheels.push([k, i, x0 + j * sp])); }
    return { xs, cw, half, ponds, decks, bs, wide, split, low: split && n === 2 && st.share, edge: wide ? 42 : 15, slot: n === 3 ? 3.9 : half === 5.5 ? 3.4 : 3.75 };
  }
  function build(world, wide) {
    if (S) S.traverse(o => o.geometry && o.geometry.dispose()); w = world; const st = w.st; L = layout(st, wide); S = new T.Scene(); S.background = new T.Color('#0f0c0b'); S.environment = env; S.environmentIntensity = .42; S.fog = new T.Fog('#0f0c0b', 95, 135); B.clear(); fin = []; ghosts = []; C = []; seed = 99;
    const F = new T.Group(), A = (...a) => a.forEach(x => F.add(x)), { xs, cw, half, edge } = L;
    // 돌벽 덩어리. 웅덩이 자리는 비운다
    const solid = (x0, x1, z0, z1) => { const p = L.ponds.find(p => p[0] > x0 - .01 && p[1] < x1 + .01), slab = (a, b, c, d) => { if (b - a > .01 && d - c > .01) A(box(M.brick, a, b, -2.6, 6, c, d), box(M.stone, a, b, 6, 6.28, c, d, 3)); }; const q0 = -3.8, q1 = 3.4;
      if (p && z0 < q0 && z1 > q1) { slab(x0, p[0], z0, z1); slab(p[1], x1, z0, z1); slab(p[0], p[1], z0, q0); slab(p[0], p[1], q1, z1); A(box(M.dark, p[0], p[1], -2.6, -.3, q0, q1)); } else slab(x0, x1, z0, z1); };
    A(box(M.dark, -half, half, 2.3, 2.7, ZU, ZB), box(M.dark, -half, half, -2.6, -2.2, ZB, ZL));
    const ed = [-half, ...xs.flatMap(x => [x - cw, x + cw]), half]; for (let i = 0; i < ed.length; i += 2) solid(ed[i], ed[i + 1], ZB - .8, ZF + .5);
    for (const x of xs) A(box(M.brick, x - cw, x + cw, -2.2, 2.7, ZB - .8, ZB - .2));
    for (const s of [-1, 1]) { const a = s < 0 ? -edge : half, b = s < 0 ? -half : edge; solid(a, b, ZU, ZF + .5); A(box(M.brick, a, b, -2.6, 1.7, ZF + .5, ZL), box(M.stone, a - .05, b + .05, 1.7, 1.95, ZF + .5, ZL + .05, 3));
      const lamp = (x, y, z) => A(cyl(M.verd, .07, 1.7, x, y + .85, z), cyl(M.verd, .16, .16, x, y + .08, z), mesh(new T.SphereGeometry(.2, 14, 10), M.glow, x, y + 1.85, z), cyl(M.verd, .24, .1, x, y + 2.08, z, .04)); const lx = s * (half + (L.ponds.length && st.n === 2 ? .15 : .55));
      if (!(L.ponds.length && st.n === 2)) lamp(s * (half + .55), 6.28, 4.2); lamp(s * (half + .55), 6.28, -8.5); if (!L.split) lamp(s * (half + .55), 1.95, 11.4);
      for (const z of [7.4, 9.6]) A(cyl(M.verd, .16, .4, s * (half + .45), 2.15, z), cyl(M.verd, .22, .1, s * (half + .45), 2.36, z)); }
    const bush = (x, z, r) => { for (let i = 0; i < 5; i++) A(mesh(new T.IcosahedronGeometry(r * (.55 + R() * .35), 2), M.bush, x + (R() - .5) * r * 1.4, 6.28 + r * (.4 + R() * .4), z + (R() - .5) * r * 1.2)); };
    if (window.MODELS) { const V = 6.28; A(place('house', -half - 3, V, -12.6, 4.6, .15), place('store', half + 3, V, -12.8, 4.4, -.2)); if (wide) A(place('store', -half - 9.5, V, -11.5, 5.4, .3), place('house', half + 9.6, V, -11.5, 5.2, -.35), place('store', -half - 15.6, V, -9, 5, .5), place('store', half + 15.8, V, -9, 5.2, -.5), place('crane', half + 7, V, -4.5, 3.8, 2.4)); }
    bush(half + 1.7, -10, .6); if (wide) { bush(-half - 6.2, -8.6, .9); bush(half + 12.8, -7.4, .9); bush(-half - 11, -2, 1); }
    A(rb(M.wood, 90, 1.4, 44, 0, -3.3, 8, .2)); S.add(merge(F));
    if (window.MODELS) { const k = place('keeper', st.n === 2 ? 0 : st.n === 3 ? 2.05 : -half + 1.5, 6.28, st.n === 3 ? 3.5 : 3.9, 1, 0); const kh = 1.5 / MODELS.keeper.size[1]; k.scale.setScalar(kh); S.add(k); L.keeper = k; L.keeperY = k.rotation.y; }
    // 물 윗면
    const surf = (x0, x1, y, z0, z1) => { const g = new T.PlaneGeometry(x1 - x0, z1 - z0), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, (u.getX(i) * (x1 - x0) + x0) / 7, u.getY(i) * (z1 - z0) / 7); const m = mesh(g, M.water, (x0 + x1) / 2, y, (z0 + z1) / 2); m.rotation.x = -Math.PI / 2; S.add(m); return m; };
    const face = (x0, x1, z) => { const g = new T.PlaneGeometry(x1 - x0, 1); g.translate(0, -.5, 0); const m = mesh(g, M.face, (x0 + x1) / 2, 0, z); m.renderOrder = 3; m.receiveShadow = false; S.add(m); return m; };
    surf(-half, half, HI, ZU, ZB - .3); L.sea = surf(-half, half, 0, ZF + .25, ZL); L.seaF = face(-half, half, ZL + .01);
    L.pw = L.ponds.map(p => surf(p[0], p[1], 0, -3.8, 3.4));
    const inst = (n, m, r) => { const o = new T.InstancedMesh(new T.IcosahedronGeometry(1, r), m, n); o.frustumCulled = false; S.add(o); return o; };
    st.n && w.ch.forEach((c, i) => { const x = xs[i], o = { x, s: surf(x - cw, x + cw, 0, ZB - .2, ZF - .1), f: face(x - cw, x + cw, ZF - .06), lo: [], hi: [], open: [1, 0], foam: inst(70, M.foam, 1), bub: inst(36, M.bub, 1), pw: 0 }; o.bub.renderOrder = 4; o.fp = Array.from({ length: 70 }, (_, k) => [R(), R(), .5 + R() * .7, R() * 6, k < 46]); o.bp = Array.from({ length: 36 }, () => [R(), R(), .035 + R() * .06, .7 + R()]);
      for (const s of [-1, 1]) { const G = new T.Group(), bar = (a, b, xx, y) => G.add(rb(M.brass, a, b, .22, xx, y, 0, .04)); bar(.2, 8.1, -s * .12, 1.85); bar(.2, 8.1, -s * (cw - .12), 1.85); for (const y of [-2.05, -.2, 1.65, 3.5, 5.8]) bar(cw, .18, -s * cw / 2, y); const GG = merge(G), p = mesh(new T.PlaneGeometry(cw, 8), M.glass, -s * cw / 2, 1.8, .02); p.renderOrder = 5; GG.add(p); GG.position.set(x + s * cw, 0, ZF + .12); S.add(GG); o.lo.push([GG, s]);
        const Q = new T.Group(); Q.add(box(M.plank, 0, cw, 2.7, 6.1, -.14, .14, 2)); for (const y of [3.4, 5.6]) Q.add(rb(M.verd, cw, .2, .36, cw / 2, y, 0, .03)); Q.add(rb(M.porc, 1.3, .2, .24, cw * .7, 6.45, 0, .05)); const QQ = merge(Q); QQ.position.set(x + s * cw, 0, ZB - .5); S.add(QQ); o.hi.push([QQ, s]); }
      const gs = st.n === 3 ? (i ? 1 : -1) : x <= 0 ? -1 : 1, gx = x + gs * (cw + .5), gt = tex(cv(64, 500, g => { g.fillStyle = '#ece5d4'; g.fillRect(0, 0, 64, 500); g.fillStyle = '#17323a'; g.font = '700 38px Hahmlet, serif'; g.textAlign = 'right'; g.textBaseline = 'middle'; for (let i = 0; i <= 8; i++) { const y = 475 - i * 56.25; g.fillRect(0, y - 2, i % 4 ? 19 : 29, 4); if (i % 2 === 0) g.fillText(i, 58, y); } }));
      S.add(rb(M.brass, .86, 6, .1, gx, 2.5, ZF + .53, .04), mesh(new T.PlaneGeometry(.7, 5.56), std({ map: gt, roughness: .35 }), gx, 2.5, ZF + .6)); o.fl = mesh(new T.ConeGeometry(.24, .5, 3), M.red, gx - gs * .42, 0, ZF + .74); o.fl.rotation.z = Math.PI / 2 * gs; S.add(o.fl); C.push(o); });
    // 물 나누는 밸브
    L.valves = []; if (st.share && st.n === 2) { const m = 0, y = 2.6, ring = cyl(M.brass, .62, .3, m, y, ZF + .55); ring.rotation.x = Math.PI / 2; const h = cyl(M.dark, .45, .32, m, y, ZF + .56); h.rotation.x = Math.PI / 2; const b = rb(M.red, .82, .14, .1, m, y, ZF + .74, .04); S.add(ring, h, b); L.valves.push(b); }
    // 조작대
    L.lev = []; L.whl = [];
    for (const q of L.decks) { const D = new T.Group(), P = new T.Group(); P.add(rb(M.wood, q.w, .8, 6.6, 0, .4, 3.3, .22), rb(M.brass, q.w - .3, .1, 6.2, 0, .8, 3.3, .05), rb(M.wood, q.w - .55, .14, 5.95, 0, .82, 3.3, .06));
      for (const [, x] of q.levers) { P.add(rb(M.brass, 2.1, .16, 4.1, x, .92, 3.3, .08), rb(M.dark, .5, .18, 3.3, x, .93, 3.3, .08)); for (let i = -4; i <= 4; i++) for (const s of [-1, 1]) P.add(rb(M.brassD, i % 4 ? .22 : .4, .05, .07, x + s * (i % 4 ? .5 : .56), 1.02, 3.3 + i * .37, .02)); }
      for (const [, , x] of q.wheels) P.add(cyl(M.brassD, .95, .2, x, .9, 3.3), cyl(M.brass, .22, .7, x, 1.2, 3.3));
      D.add(merge(P));
      for (const [i, x] of q.levers) { const h = new T.Group(); h.add(cyl(M.brass, .16, 1.1, 0, .55, 0, .12), mesh(new T.SphereGeometry(.56, 28, 20), M.porc, 0, 1.25, 0), cyl(M.brass, .3, .2, 0, .82, 0)); h.position.set(x, .95, 3.3); D.add(h); L.lev[i] = { h, v: 0, D, x }; }
      for (const [k, i, x] of q.wheels) { const g = new T.Group(), t = mesh(new T.TorusGeometry(.98, .17, 14, 44), k === 'share' ? M.red : M.verd, 0, 0, 0); t.rotation.x = Math.PI / 2; g.add(t, mesh(new T.SphereGeometry(.28, 16, 12), M.brass)); for (let j = 0; j < 5; j++) { const s = cyl(M.brass, .075, .95, .5, 0, 0); s.rotation.z = Math.PI / 2; const e = new T.Group(); e.add(s); e.rotation.y = j * 1.2566 + .3; g.add(e); } const mg = merge(g); mg.position.set(x, 1.5, 3.3); D.add(mg); L.whl.push({ k, i, g: mg, D, x, r: 0 }); }
      D.position.set(q.x, q.y, q.z); D.rotation.x = q.r; D.scale.setScalar(q.s); S.add(D); }
    puffs = Array.from({ length: 26 }, () => { const s = new T.Sprite(puffM.clone()); s.visible = false; S.add(s); return { s, t: 9 }; });
    sun = new T.DirectionalLight('#ffe0b0', 3.6); sun.position.set(-15, 25, 14); sun.castShadow = !quality.noShadow; sun.shadow.mapSize.set(2048, 2048); const sc = wide ? 26 : 19; Object.assign(sun.shadow.camera, { left: -sc, right: sc, top: 19, bottom: -19, near: 1, far: 80 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .05; sun.shadow.radius = 4;
    const f = new T.DirectionalLight('#7fb4c4', .7); f.position.set(16, 12, 6); sky = new T.HemisphereLight('#9fb8bd', '#40261a', .5); S.add(sun, f, sky); time = 0; sync(0, true);
  }
  const puffM = new T.SpriteMaterial({ map: tex(cv(64, 64, g => { const q = g.createRadialGradient(28, 26, 2, 32, 32, 30); q.addColorStop(0, 'rgba(245,240,230,.95)'); q.addColorStop(.6, 'rgba(210,203,190,.6)'); q.addColorStop(1, 'rgba(190,184,172,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); })), transparent: true, depthWrite: false });
  function puff(x, y, z) { const p = puffs.find(p => p.t > 1.6); if (!p) return; p.t = 0; p.s.position.set(x, y, z); }

  // 화면에 맞추기: 위 물길 줄, 조작대, 양옆이 모두 들어오는 가장 가까운 거리
  function fit(width, height, top) {
    W = width; H = height; ren.setPixelRatio(Math.min(devicePixelRatio || 1, quality.dpr)); ren.setSize(W, H); cam.aspect = W / H;
    const el = 39 * Math.PI / 180, v = new T.Vector3(), px = (x, y, z) => { v.set(x, y, z).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
    const bot = L.split ? [0, L.low ? -2.4 : -2.6, L.low ? ZL + 3.7 : ZL + .6] : [0, -2.3, ZL + 7.6], side = L.split ? Math.max(...L.decks.map(d => Math.abs(d.x) + d.w * d.s / 2)) + .2 : w.st.n === 2 && L.ponds.length ? 7.7 : 7.15;
    const at = (d, z) => { cam.position.set(0, -.35 + d * Math.sin(el), z + d * Math.cos(el)); cam.lookAt(0, -.35, z); cam.updateMatrixWorld(); };
    for (let d = 45; d < 190; d += 1) { let a = -30, b = 30; for (let i = 0; i < 16; i++) { const m = (a + b) / 2; at(d, m); if (px(...bot)[1] > H - 2) a = m; else b = m; } at(d, (a + b) / 2); cam.fov = 24; cam.updateProjectionMatrix(); if (px(0, HI + 1.6, -11.6)[1] >= top && px(0, HI + 3.7, -11.6)[1] >= top && px(-side, 1.5, ZL)[0] >= 0 && px(-side, -.5, ZL + 5)[0] >= -W * .02) break; }
    L.ppu = ppu();
  }
  const ppu = () => { const a = screen(0, 0, 0), b = screen(1, 0, 0); return b[0] - a[0]; };
  const screen = (x, y, z) => { const v = new T.Vector3(x, y, z).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  // 조작 자리(글자와 눌리는 곳을 얹을 화면 좌표)
  function controls() {
    S.updateMatrixWorld(true); const P = (D, x, y, z) => { const v = D.localToWorld(new T.Vector3(x, y, z)); return screen(v.x, v.y, v.z); };
    return { lev: L.lev.map(l => ({ top: P(l.D, l.x, .95, 1.25), bot: P(l.D, l.x, .95, 5.35), l: P(l.D, l.x - 1.05, .95, 3.3), r: P(l.D, l.x + 1.05, .95, 3.3), up: P(l.D, l.x, .95, .4), dn: P(l.D, l.x, .95, 5.9) })), whl: L.whl.map(o => ({ k: o.k, i: o.i, c: P(o.D, o.x, 1.5, 3.3), r: P(o.D, o.x + 1.15, 1.5, 3.3), t: P(o.D, o.x, .95, w.st.n === 3 || L.ponds.length && !L.split ? 5.15 : 1.2) })), pond: L.ponds.map(p => screen((p[0] + p[1]) / 2, 6.3, 3.5)) };
  }

  const ease = p => p * p * (3 - 2 * p), lerp = (a, b, p) => a + (b - a) * p;
  // 줄 선 배는 뱃머리를 문짝이 도는 자리 밖에 둔다
  const half = b => FIT[b.kind][1] / 2 * L.bs, slotPos = (side, b) => side === 'up' ? [(b.slot - 1) * L.slot, w.sea * U, 6.95 + half(b)] : [(b.slot - 1) * L.slot, HI, -7.05 - half(b)];
  const near = (o, up, a, b, m = (o.b.kind === "fest" ? 2.8 : 1.9) * L.bs) => [...B.values()].some(p => p !== o && p.a > .1 && (up ? p.z > 5.4 : p.z < -5.4) && p.x > Math.min(a, b) - m && p.x < Math.max(a, b) + m);
  const berth = (c, b) => { const mates = c.load; if (b.size === 2) return [C[c.i].x, .2]; const k = mates.indexOf(b), other = mates.find(m => m !== b); return [C[c.i].x + (b.berth ??= other && other.berth ? -other.berth : (B.get(b) && B.get(b).x > C[c.i].x ? 1 : -1)) * L.cwS, .2]; };
  function obj(b) {
    let o = B.get(b); if (o) return o; const G = new T.Group(); let skins = [];
    if (b.kind === 'fest') for (const s of [-1, 1]) { const x = one('fest'); x.position.x = s * 1.05; G.add(x); skins.push(...x.userData.skin); } else { const x = one(b.kind); G.add(x); skins = x.userData.skin; }
    G.scale.setScalar(L.bs); S.add(G); const c = document.createElement('canvas'); c.width = 160; c.height = 176; const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; const sp = new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, depthTest: false, toneMapped: false })); sp.renderOrder = 20; sp.scale.set(1.3, 1.43, 1); S.add(sp);
    o = { b, G, sp, cv: c, tx, key: '', x: null, skins, a: 1, ph: R() * 6, yaw: 0 }; B.set(b, o); return o;
  }
  function alpha(o, a) { if (a === o.a) return; if (o.a === 1 || !o.own) { o.skins.forEach(m => { m.material = m.material.clone(); m.material.transparent = true; }); o.own = true; } o.a = a; o.skins.forEach(m => { m.material.opacity = a; m.material.transparent = a < 1; m.castShadow = a > .6; }); o.sp.material.opacity = a; }
  function drop(o) { S.remove(o.G, o.sp); o.tx.dispose(); o.sp.material.dispose(); if (o.own) o.skins.forEach(m => m.material.dispose()); }
  const mat = new T.Matrix4();
  function sync(dt, first) { L.ppu ??= 25;
    time += dt; const t = time, st = w.st; L.cwS = L.cw * .5; wave.offset.set(t * .012, t * .02);
    const sy = w.sea * U; L.sea.position.y = sy + Math.sin(t * 1.3) * .015; L.seaF.position.y = sy; L.seaF.scale.y = sy + 2.2; L.pw.forEach((m, i) => m.position.y = Math.max(-.25, w.pond[i].lv * U));
    w.ch.forEach((c, i) => { const o = C[i], y = c.lv * U, flow = c.ph === 'flow' || c.ph === 'link'; const goal = c.ph === 'link' ? c.link.a === c ? c.link.b.lv : c.link.a.lv : c.dir > 0 ? 8 : w.sea, pw = flow ? Math.min(1, Math.sqrt(Math.abs(goal - c.lv) / 8) * (c.gentle ? .6 : 1) * 1.1) : 0; o.pw += (pw - o.pw) * Math.min(1, dt * 6);
      o.s.position.y = y + Math.sin(t * 9) * .03 * o.pw; o.f.position.y = y; o.f.scale.y = y + 2.2; o.fl.position.y = y;
      const lowOpen = c.side === 'low' && (c.ph === 'open' || c.ph === 'out' || c.ph === 'opening'), hiOpen = c.side === 'high' && (c.ph === 'open' || c.ph === 'out' || c.ph === 'opening'), k = first ? 1 : Math.min(1, dt / .6);
      o.open[0] = Math.max(0, Math.min(1, o.open[0] + (lowOpen ? k : -k))); o.open[1] = Math.max(0, Math.min(1, o.open[1] + (hiOpen ? k : -k)));
      for (const [G, s] of o.lo) G.rotation.y = s * ease(o.open[0]) * 1.54; for (const [G, s] of o.hi) { const a = ease(o.open[1]) * 1.5; G.rotation.y = s < 0 ? a : Math.PI - a; } o.f.visible = o.open[0] < .5;
      const n = Math.round(70 * Math.min(1, o.pw * 1.6)); o.foam.count = n; for (let j = 0; j < n; j++) { const p = o.fp[j], back = p[4] === (c.dir >= 0), z = back ? ZB + .1 + p[1] * 2.6 : ZF - .3 - p[1] * 1.3, s = .27 * p[2] * (.55 + .45 * Math.sin(t * 5 + p[3])) * L.bs; mat.makeScale(s, s * .55, s); mat.setPosition(o.x + (p[0] * 2 - 1) * (L.cw - .2) + Math.sin(t * 3 + p[3]) * .08, y + .02, z); o.foam.setMatrixAt(j, mat); } o.foam.instanceMatrix.needsUpdate = true;
      const m = o.pw > .05 ? 36 : 0; o.bub.count = m; for (let j = 0; j < m; j++) { const p = o.bp[j], q = (p[1] + t * p[3] * .45) % 1; mat.makeScale(p[2], p[2], p[2]); mat.setPosition(o.x + (p[0] * 2 - 1) * (L.cw - .3), lerp(-2, y - .1, q), ZF - .03); o.bub.setMatrixAt(j, mat); } o.bub.instanceMatrix.needsUpdate = true; });
    // 배 자리
    const live = new Set();
    for (const side of ['up', 'down']) { const Q = w.q[side], used = new Set(Q.slice(0, 3).map(b => b.slot).filter(v => v != null)); Q.forEach((b, i) => { if (i >= 3) return; if (b.slot == null) { b.slot = [1, 0, 2].find(v => !used.has(v)); used.add(b.slot); } live.add(b); const o = obj(b), [x, y, z] = slotPos(side, b); if (o.x == null) { o.x = x; o.z = side === 'up' ? 13 : -19; o.y = y; if (side === 'up') alpha(o, 0); } if (o.a < 1 || !o.set) { const s = side === 'up' ? 1 : -1; if (w.ch.some(c => c.load.some(m => { const p = B.get(m); return p && p.x != null && p.a > .1 && p.z * s > 4.4 && Math.abs(p.x - x) < 2.3 * L.bs; }))) { o.y = y; return; } o.set = 1; }   // 앞 배가 빠질 때까지 화면 밖에서 기다린다
      o.x += (x - o.x) * Math.min(1, dt * 3); o.z += (z - o.z) * Math.min(1, dt * 2.2); o.y = y; if (o.a < 1) alpha(o, Math.min(1, o.a + dt * 2)); o.rough = .3; }); }
    for (const c of w.ch) for (const b of c.load) { live.add(b); const o = obj(b), [bx, bz] = berth(c, b), y = c.lv * U; if (o.x == null) { o.x = bx; o.z = bz; } if (o.a < 1 && !(b.in > 0)) alpha(o, 1);
      if (b.in > 0) { o.from ??= [o.x, o.z]; o.hop ??= Math.abs(o.x - bx) > 1.3 && near(o, b.up, o.x, bx); 
        if (o.hop) { const h = 1 - b.in / 1.4; if (h < .35) { alpha(o, 1 - h / .35); o.z = o.from[1]; } else { const k = ease((h - .35) / .65); o.x = bx; o.z = lerp(b.up ? 6.2 : -6.2, bz, k); alpha(o, Math.min(1, k * 3)); } }   // 다른 배에 막힌 자리면 건너뛴다
        else { if (o.a < 1) alpha(o, Math.min(1, o.a + dt * 4)); const h = 1 - b.in / 1.4; o.x = lerp(o.from[0], bx, ease(Math.min(1, h / .45))); o.z = lerp(o.from[1], bz, ease(Math.max(0, (h - .3) / .7))); }   // 옆으로 먼저, 그다음 앞으로
      }
      else if (c.ph === 'out' && b.up === (c.side === 'high')) { const p = 1 - Math.max(0, c.tm) / 1.4; o.short ??= near(o, !b.up, o.x, o.x) ? 1 : 0; const far = o.short ? 6.7 - half(b) : 14, s = b.up ? -1 : 1; o.z = lerp(bz, s * far, p * p); alpha(o, Math.max(0, Math.min(1, (1 - p) * 3.2))); }
      else { o.x += (bx - o.x) * Math.min(1, dt * 5); o.z += (bz - o.z) * Math.min(1, dt * 5); }
      o.y = y; o.rough = .3 + C[c.i].pw * (c.gentle || c.ph === 'link' ? .7 : 2.2); o.broken = b.broken; }
    for (const [b, o] of B) { if (!live.has(b)) { drop(o); B.delete(b); continue; }
      const r = o.rough * (quality.calm ? .15 : 1), G = o.G; G.position.set(o.x, o.y + Math.sin(t * 1.7 + o.ph) * .035 * r, o.z); G.rotation.set(Math.sin(t * 2.1 + o.ph) * .016 * r, b.up ? 0 : Math.PI, Math.sin(t * 1.6 + o.ph * 2) * .022 * r + (o.broken ? .09 : 0));
      const waiting = b.in == null, K = SIM.KIND[b.kind], sec = K.quick ? Math.max(0, Math.ceil(K.quick - (w.t - b.t))) : null, rank = b.flag ? w.q[b.up ? 'up' : 'down'].filter(x => x.flag && x.flag <= b.flag).length : 0, key = b.flag + '/' + sec + '/' + rank; if (key !== o.key) { o.key = key; o.sec = sec; o.rank = rank; sign(o); }
      const zz = L.bs, long = b.size === 2 ? 2.4 : 1.7; o.sp.position.set(o.x, o.y + (b.kind === 'sail' ? 2.9 : 2.2) * zz, o.z - long * zz); const big = sec != null || b.flag, sh = Math.max(big ? 1.7 : 1.43 * Math.max(.85, zz), (big ? 50 : 28) / L.ppu); o.sp.scale.set(sh / 1.1, sh, 1); if (big) o.sp.position.y += .7;
      const f = FUNNEL[b.kind]; if (f && dt && R() < dt * (waiting ? .7 : 2)) { const s = b.up ? 1 : -1; puff(o.x + f[0] * s * L.bs, o.y + f[1] * L.bs, o.z + f[2] * s * L.bs); } }
    for (const p of puffs) { p.t += dt; const v = p.t < 1.6; p.s.visible = v; if (v) { p.s.position.y += dt * .9; p.s.position.x += dt * .5; p.s.scale.setScalar(.35 + p.t * .65); p.s.material.opacity = .6 * (1 - p.t / 1.6); } }
    // 레버와 바퀴
    w.ch.forEach((c, i) => { const l = L.lev[i], q = c.after && c.ph !== 'flow' ? c.after : c.want || (c.dir ? c : null), v = l.hold ?? (q && q.dir ? q.dir * (q.gentle ? .5 : 1) : 0); l.v += (v - l.v) * Math.min(1, dt * 14); l.h.rotation.x = -l.v * .72; l.h.position.z = 3.3 - l.v * .4; });
    for (const o of L.whl) { const on = o.k === 'share' ? w.ch.some(c => c.ph === 'link' && !c.link.b.isPond && c.link.a.i === o.i) : w.ch.some(c => c.ph === 'link' && c.link.b === w.pond[o.i]); if (on) { o.r += dt * 4; } o.g.rotation.y = o.r; if (o.k === 'share' && L.valves[o.i]) L.valves[o.i].rotation.z += ((on ? Math.PI / 2 : .5) - L.valves[o.i].rotation.z) * Math.min(1, dt * 6); }
    if (L.keeper) L.keeper.rotation.y = L.keeperY + Math.sin(t * .5) * .35;
    // 마지막 근무: 등불 켠 배들이 바다로
    for (const f of fin) { f.t += dt; const p = f.t / 3.4; f.G.visible = p > 0 && p < 1; if (f.G.visible) { f.G.position.set(f.x, sy + Math.sin(t * 1.7 + f.x) * .03, lerp(7, ZL - 1.1, p)); const o = Math.min(1, p * 6, (1 - p) * 3.5); f.m.forEach(m => m.opacity = o); } }
    // 하루의 빛: 아침 → 낮 → 노을
    const day = st.endless ? (w.t % 240) / 240 : Math.min(1, w.t / st.len), e = Math.max(0, (day - .62) / .38), m = Math.max(0, 1 - day / .2); sun.color.setRGB(1, lerp(lerp(.82, .74, m), .47, e), lerp(lerp(.6, .56, m), .2, e)); sun.intensity = lerp(3.7, 2.7, e); sun.position.set(lerp(-15, -21, e), lerp(25, 13, e), 14); S.environmentIntensity = lerp(.44, .27, e); sky.intensity = lerp(.5, .35, e); if (w.jam > 0 && !w.over) M.glow.color.setRGB(1.1 + Math.sin(t * 7) * .4, .03, .015); else M.glow.color.setRGB(1, .55, .15).multiplyScalar(lerp(1.2, 3.2, e));
  }
  function finale(t0 = 0) { ['ferry', 'sail', 'mail', 'raft', 'fest', 'coal'].forEach((k, i) => { const G = one(k), l = mesh(new T.SphereGeometry(.24, 12, 10), M.glow, 0, 1.9, 0); G.rotation.y = Math.PI; G.add(l); G.scale.setScalar(L.bs); G.visible = false; S.add(G); const m = [G.userData.skin[0], l].map(o => { o.material = o.material.clone(); o.material.transparent = true; return o.material; }); fin.push({ G, m, x: [-3.6, 0, 3.6][i % 3], t: t0 - .2 - i % 3 * .3 - (i > 2 ? 2.7 : 0) }); }); }
  // 손가락 자리에서 배 → 물칸 순으로 찾기
  function pick(x, y) {
    let best = null, bd = 46; for (const [b, o] of B) if (b.in == null) for (const dz of [-1.3, 0, 1.3]) { const [px, py] = screen(o.x, o.y + .6, o.z + dz * L.bs), d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; best = b; } } if (best) return { boat: best };
    for (let i = 0; i < C.length; i++) { const c = C[i], y = 0, a = screen(c.x - L.cw, 6, ZB), b = screen(c.x + L.cw, 6, ZB), d = screen(c.x, sync.y || -.5, ZF); if (x > Math.min(a[0], screen(c.x - L.cw, 0, ZF)[0]) && x < Math.max(b[0], screen(c.x + L.cw, 0, ZF)[0]) && arguments[1] > a[1] && arguments[1] < d[1]) return { ch: i }; } return null;
  }
  window.SCENE = { init, finale, boats: () => [...B.values()].map(o => ({ k: o.b.kind, id: o.b.id, x: o.x, z: o.z, y: o.y, a: o.a, h: half(o.b), w: o.b.kind === "fest" ? 1.9 * L.bs : model(o.b.kind).size[2] * FIT[o.b.kind][1] * FIT[o.b.kind][2] / 2 * L.bs })), doors: () => C.map(o => ({ x: o.x, cw: L.cw, lo: o.lo[1][0].rotation.y, hi: o.open[1] * 1.5 })), at: screen, get half() { return L.half; }, build, fit, controls, sync, pick, render: () => ren.render(S, cam), hold: (i, v) => { if (L.lev[i]) L.lev[i].hold = v; }, info: () => ren.info.render, shadow: v => { sun.castShadow = v; }, boatAt: b => { const o = B.get(b); return o && screen(o.x, o.y + .6, o.z); }, chamberAt: i => screen(C[i].x, w.ch[i].lv * U + .5, 0), quality, get wide() { return L.wide; }, get split() { return L.split; } };
})();
