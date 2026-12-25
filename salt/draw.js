// 그림. 밭·하늘·둑은 셰이더(그래픽 칩이 점마다 계산하는 짧은 프로그램) 한 장, 대파·수레는 그 위에 얹는 그림.
function Draw(cv, tv) {
  const S = Sim, gl = cv.getContext('webgl2', { antialias: false, alpha: false }), c2 = tv.getContext('2d'); if (!gl) return null;
  const FS = `#version 300 es
precision highp float;out vec4 o;
uniform vec3 V,R,W,Su,B;uniform float L,T,N,G,O,Wl;uniform vec2 A;uniform vec4 C[6];uniform float D[6],K[6];uniform float Hb[20];uniform sampler2D F,tN,tS,tP,tA,tM,tE,tG;
// V=밭 자리와 1m 픽셀, W=아침·낮·저녁 몫, Su=햇빛 색, B=대파(x,y,각), Hb=밀고 있는 더미 길이, N=밤, G=안개, O=물꼬 열림, Wl=두 판 둑, A=바람, K=구름 종류(0 비, 1 흰 구름, 2 태풍), tG=갓 긁은 자리
vec4 nz(vec2 p){return textureLod(tN,p*.25,0.);}
vec4 nk(vec2 p,float k){return textureLod(tN,p*k*.25,max(0.,log2(k*64./(V.z*R.z))+.3));} // 잘게 줄여 읽을 때는 줄인 그림에서(안 그러면 가로줄로 뭉개진다)
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 rot(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x+s*p.y,-s*p.x+c*p.y);}
float cloud(vec2 p,vec4 c){vec2 q=p-c.xy;return smoothstep(1.12,.66,length(q)/c.z+(nz(q*.62+c.z*7.).r-.5)*.85+(nz(q*2.1+c.z*3.).g-.5)*.4);}
float heap(vec2 p){vec2 q=p-B.xy;float f=dot(q,vec2(cos(B.z),sin(B.z))),s=dot(q,vec2(-sin(B.z),cos(B.z)));if(f<-.02||f>2.||abs(s)>1.25)return 0.;
 float u=clamp((s/2.5+.5)*20.-.5,0.,19.);int i=int(u);float l=mix(Hb[i],Hb[min(i+1,19)],fract(u))*(1.-pow(abs(s)/1.25,8.));if(l<.03)return 0.;float k=(f/l-.32)/.72;return 1.25*min(1.,l*1.3)*max(0.,1.-k*k);}
vec3 sky(vec2 p){vec2 u=(p+vec2(T*.012,0.))/vec2(10.6,16.)+vec2(.02,.03);vec3 c=vec3(0);
 if(W.x>0.)c+=W.x*textureLod(tA,u,0.).rgb*vec3(.80,.86,.90);if(W.y>0.)c+=W.y*textureLod(tM,u,0.).rgb*vec3(.82,.88,.92);if(W.z>0.)c+=W.z*textureLod(tE,u,0.).rgb*1.12;
 if(N>.5){c=mix(vec3(.030,.055,.095),vec3(.085,.135,.19),u.y)+vec3(.10,.13,.17)*pow(nz(rot(p,.6)*vec2(.35,1.3)).r,2.);
  for(int k=0;k<2;k++){float z=k==0?3.2:7.;vec2 g=p*z+T*.01,i=floor(g);vec2 o=vec2(h1(i+float(k)*31.),h1(i+7.7+float(k)));float m=h1(i+9.);c+=vec3(.9,.95,1.)*(1.-smoothstep(.0,k==0?.09:.11,length(fract(g)-.15-.7*o)))*step(k==0?.40:.58,m)*(k==0?1.:.6)*(.8+.2*sin(T*2.+m*90.));}
  float md=length(p-vec2(7.3,3.4));c+=vec3(.55,.6,.62)*exp(-md*1.3)*.75;c=mix(c,vec3(.97,.95,.86)*(.86+.2*nz(p*2.6).g),1.-smoothstep(.89,.93,md));}
 vec2 b=p-vec2(mod(T*.33+2.5,26.)-6.,9.-mod(T*.12,14.));if(N<.5&&dot(b,b)<5.)for(int i=0;i<6;i++){vec2 q=rot(b-vec2(-abs(float(i)-2.)*.42,(float(i)-2.)*.40),.35);float w=.17+.04*sin(T*7.+float(i)*2.);float y=q.y-abs(sin(q.x/w*1.57))*.055*(1.+.6*sin(T*7.+float(i)*2.));c*=1.-.62*smoothstep(.03,.012,abs(y))*step(abs(q.x),w);}
 for(int i=0;i<6;i++)if(C[i].w>0.){vec2 q=p-C[i].xy;if(dot(q,q)>C[i].z*C[i].z*2.6)continue;float a=cloud(p,C[i]),l=cloud(p+vec2(-.35,.45),C[i]);
  if(K[i]>.5&&K[i]<1.5){c=mix(c,mix(N>.5?vec3(.16,.20,.26):vec3(.74,.78,.80),N>.5?vec3(.34,.39,.46):vec3(1.,.98,.95),nz(p*1.1-C[i].xy).b+(a-l)*.6),a*(N>.5?.35:.88));continue;}
  if(N>.5){c=mix(c,mix(vec3(.010,.014,.020),vec3(.045,.058,.072),nz(p*1.5-C[i].xy).b)+vec3(.30,.35,.39)*max(0.,a-l),a*.985*C[i].w);continue;}
  vec3 k=mix(vec3(.035,.045,.062),vec3(.17,.19,.23),nz(p*1.5-C[i].xy).b)+mix(vec3(.42,.45,.47),vec3(.60,.27,.12),W.z)*max(0.,a-l)*1.25;c=mix(c,k,a*.97*C[i].w);}
 return c;}
vec3 dyke(float g,float v){vec3 c=texture(tP,vec2(g/2.6,0.642+v*.085)).rgb*vec3(1.12,.92,.76);
 return c*mix(.40,1.,smoothstep(.0,.16,v))*mix(.55,1.,1.-smoothstep(.90,1.,v))+vec3(.13,.10,.07)*(1.-smoothstep(.0,.10,abs(v-.86)));}
void main(){
 vec2 px=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/R.z,q=px-V.xy;vec2 p=L>.5?vec2(q.y,15.*V.z-q.x)/V.z:q/V.z;vec2 d2=abs(p-vec2(5,7.5))-vec2(5,7.5);float d=max(d2.x,d2.y);vec3 c;
 if(d>=0.){ // 바닥 널빤지 위에 모서리를 맞댄 나무 둑
  if(d>.29){c=texture(tP,(L>.5?q.yx:q)/V.z/2.6+vec2(.17,.02)).rgb*vec3(.60,.51,.44);c*=mix(.42,1.,smoothstep(.0,.30,d-.29));}
  else{bool sd=d2.x>d2.y;vec2 g=sd?p.yx:p;float v=d/.29;c=dyke(g.x+(p.x+p.y>12.5?.96:.0),v);
   if(min(d2.x,d2.y)>-.02)c*=mix(.35,1.,smoothstep(.0,.022,abs(d2.x-d2.y)));}
  c*=N>.5?vec3(.33,.44,.58):mix(vec3(1),Su,.6);
 }else if(Wl>.5&&abs(p.y-7.5)<.30&&abs(p.x-5.)>1.9){c=dyke(p.x+3.,1.-abs(p.y-7.5)/.30*.9);c*=mix(.45,1.,smoothstep(.0,.03,abs(p.x-5.)-1.9));
 }else{
  vec2 uv=p/vec2(10,15);vec4 f=texture(F,uv),n1=nk(p,1.7),n2=.5+(nk(rot(p,.63),6.5)+nk(rot(p,-.97),4.3)-1.)*.65;float hp=heap(p+(n2.rg-.5)*.16);float h=max(f.r*1.6*(hp>0.?.6:1.),hp);float g=hp>0.?max(f.g,.75):f.g;
  // 소금
  float cov=smoothstep(.03,.52,h+((n1.r-.5)*.22+(n2.r-.5)*.30)*step(.02,h));cov-=.62*smoothstep(.36,.46,g)*(1.-smoothstep(.55,.62,g))*smoothstep(.53,.66,n2.a+(n1.g-.5)*.3);vec2 gh=(f.ba-.5)*7.;
  if(hp>0.){float e=.06;gh=vec2(heap(p+vec2(e,0))-heap(p-vec2(e,0)),heap(p+vec2(0,e))-heap(p-vec2(0,e)))/(2.*e);}
  float pick=smoothstep(.47,.53,nz(p*.9+31.).g+(n2.g-.5)*.25);
  vec3 tc=mix(texture(tS,p/3.1).rgb,texture(tS,rot(p,1.1)/2.9+.37).rgb,pick);tc=mix(texture(tS,rot(p,.4)/1.4).rgb,tc,smoothstep(.38,.6,g+(n2.b-.5)*.4));
  float lum=dot(tc,vec3(.33)),cx=smoothstep(.42,.92,lum);
  float lit=clamp(.82-dot(gh,vec2(.55,.83))*.30,.30,1.32);
  vec3 cr=pow(mix(vec3(lum)*vec3(.97,1.,1.05),tc,.35),vec3(1.6))*1.46;
  vec3 salt=cr*mix(vec3(.56,.60,.67),Su*1.08,smoothstep(.35,1.12,lit))*mix(.86,1.06,lit)+Su*smoothstep(.84,.98,lum)*.16;
  salt+=Su*step(.8,g)*step(.9,lum)*pow(max(0.,sin(T*1.7+h1(floor(p*9.))*40.)),24.)*.5;
  if(N>.5)salt=pow(vec3(dot(salt,vec3(.4,.4,.2))),vec3(1.15))*vec3(.50,.59,.71);
  float al=smoothstep(.0,.12,cov*1.42-(1.-cx)*.62-(1.-smoothstep(.25,.75,n2.a))*.22*(1.-cov)-.12);
  // 물에 비친 하늘. 소금에 다 덮인 점은 건너뛴다(휴대폰 속도)
  c=salt;if(al<.995){
  vec2 lap=(nz(p*2.3+vec2(T*.10,0.)).rg-.5)*.10,nr=vec2(0);float sp=0.;
  if(A.x!=0.||A.y!=0.){vec2 v=vec2(dot(p,A),dot(p,vec2(-A.y,A.x)));float g=nz(vec2(v.x*.5-T*1.3,v.y*3.)).b;lap+=A*(g-.5)*.35;sp+=smoothstep(.62,.80,g)*.22;}   // 바람결
  for(int i=0;i<6;i++)if(C[i].w>0.&&D[i]>=0.){vec2 e=p-C[i].xy;if(dot(e,e)>C[i].z*C[i].z*1.2)continue;float z0=min(C[i].z,3.5),m=K[i]>1.5?12.:D[i]<1.?2.:D[i]<2.?5.:12.;
   for(float k=0.;k<12.;k++){if(k>=m)break;float t=D[i]*1.1+k*.37,b=floor(t),r=fract(t);vec2 z=(vec2(h1(vec2(k,b)),h1(vec2(b,k+7.)))-.5)*1.35*C[i].z,v=e-z;float w=(1.-smoothstep(.015,.065,abs(length(v)-r*.65)))*(1.-r);sp+=w*C[i].w;nr+=normalize(v+1e-4)*w;}}
  vec3 s=sky(p+lap+nr*.2);vec2 tp=p*2.,tf=abs(fract(tp)-.5);float hh=h1(floor(tp)),gr=smoothstep(.5,.468,max(tf.x,tf.y));
  vec3 mir=vec3(.075,.095,.105)*(.7+.7*hh)*mix(.35,1.,gr)*.7+s*(.84+.08*hh)*mix(.72,1.,gr)+sp*vec3(.42,.45,.46)*(N>.5?.6:1.);
  if(O>0.)mir=mix(mir,vec3(.20,.19,.175)*(.7+.6*hh)*mix(.45,1.,gr)*(.75+.5*n1.g)*(N>.5?.45:1.),O*.95);   // 물이 빠진 바닥
  if(G>0.){float w=G*(1.-texture(tG,uv+(n1.rg-.5)*vec2(.05,.033)+(n2.rg-.5)*vec2(.03,.02)).r)*(.90+.08*nz(p*.8+vec2(T*.05,0.)).r);mir=mix(mir,vec3(.74,.79,.81)*(.92+.14*nz(p*.5-vec2(T*.03,0.)).g),w);}
  mir*=1.-.45*smoothstep(.05,.5,texture(F,uv-vec2(.0038,.0039)).r*1.6)*(1.-cov);mir=mix(mir,vec3(.75,.77,.76)*.85,cov*.22);
  c=mix(mir,salt,al);}
  c*=mix(.45,1.,smoothstep(0.,.22,-d));if(Wl>.5&&abs(p.x-5.)>1.8)c*=mix(.5,1.,smoothstep(.30,.50,abs(p.y-7.5)));
 }
 vec2 vg=px*R.z/R.xy-.5;c*=1.-.35*dot(vg,vg);c+=(h1(px)-.5)*.015;o=vec4(pow(clamp(c,0.,1.),vec3(.94)),1);}`;
  const P = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}'], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); gl.attachShader(P, o); }
  gl.linkProgram(P); gl.useProgram(P); const U = {}; for (const k of ['V', 'R', 'W', 'Su', 'B', 'L', 'T', 'C', 'D', 'Hb', 'N', 'G', 'O', 'Wl', 'A', 'K']) U[k] = gl.getUniformLocation(P, k);
  function tex(unit, name, wrap, mip) {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(gl.getUniformLocation(P, name), unit);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  }
  const pixels = (w, h, d) => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);

  // 잡무늬: 이어 붙는 256×256 한 장에 서로 다른 무늬 넷
  const Z = 256, noise = new Uint8Array(Z * Z * 4); let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  for (let ch = 0; ch < 4; ch++) {
    const sum = new Float32Array(Z * Z); let amp = .5;
    for (let n = 4; n <= 128; n *= 2, amp /= 2) {
      const g = Float32Array.from({ length: n * n }, rnd);
      for (let y = 0; y < Z; y++) { const v = y * n / Z, j = v | 0, b = v - j, fy = b * b * (3 - 2 * b), r0 = j * n, r1 = (j + 1) % n * n; for (let x = 0; x < Z; x++) { const u = x * n / Z, i = u | 0, a = u - i, fx = a * a * (3 - 2 * a), i1 = (i + 1) % n; sum[y * Z + x] += amp * ((g[r0 + i] * (1 - fx) + g[r0 + i1] * fx) * (1 - fy) + (g[r1 + i] * (1 - fx) + g[r1 + i1] * fx) * fy); } }
    }
    for (let k = 0; k < Z * Z; k++) noise[k * 4 + ch] = sum[k] * 255;
  }
  tex(1, 'tN', gl.REPEAT, true); pixels(Z, Z, noise); gl.generateMipmap(gl.TEXTURE_2D); tex(7, 'tG', gl.CLAMP_TO_EDGE); pixels(1, 1, new Uint8Array(4)); tex(0, 'F', gl.CLAMP_TO_EDGE);
  // 소금밭의 잔잔한 높낮이
  const lump = new Float32Array(S.W * S.H).fill(1); for (let i = 0; i < 70; i++) { const x = rnd() * 10, y = rnd() * 15, r = .4 + rnd() * 1.4, a = (rnd() - .5) * .5; for (let k = 0; k < lump.length; k++) { const dx = (k % S.W) * S.C - x, dy = (k / S.W | 0) * S.C - y, d = dx * dx + dy * dy; if (d < r * 6) lump[k] += a * Math.exp(-d / r); } }
  // 밭 가장자리는 들쭉날쭉하게 얇아진다
  for (let k = 0; k < lump.length; k++) { const x = (k % S.W + .5) * S.C, y = ((k / S.W | 0) + .5) * S.C, e = Math.min(x, y, 10 - x, 15 - y); lump[k] *= Math.max(0, Math.min(1, (e - .45 - .11 * (1 + Math.sin(x * 2.1 + y * 1.3) * Math.sin(x * .9 - y * 1.7 + 1)) - .07 * Math.sin(x * 7.3 + y * 5.1)) / .3)); }

  const img = {}, dark = {}, moonlit = {};
  async function load() {
    const get = async n => { const i = new Image(); i.src = `tex/${n}.webp`; await i.decode(); return i; };
    const [salt, planks, am, noon, eve, blade, cart, cart0] = await Promise.all(['salt', 'planks', 'sky_am', 'sky_noon', 'sky_eve', 'blade', 'cart', 'cart0'].map(get));
    for (const [u, n, w, i] of [[2, 'tS', gl.REPEAT, salt], [3, 'tP', gl.MIRRORED_REPEAT, planks], [4, 'tA', gl.MIRRORED_REPEAT, am], [5, 'tM', gl.MIRRORED_REPEAT, noon], [6, 'tE', gl.MIRRORED_REPEAT, eve]]) { tex(u, n, w, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D); }
    Object.assign(img, { blade, cart, cart0 });
    for (const k of ['blade', 'cart0']) { const c = Object.assign(document.createElement('canvas'), { width: 192, height: 128 }), x = c.getContext('2d'); x.filter = 'blur(2px)'; x.drawImage(img[k], 0, 0, 192, 128); x.filter = 'none'; x.globalCompositeOperation = 'source-in'; x.fillStyle = '#05080a'; x.fillRect(0, 0, 192, 128); dark[k] = c; }
    for (const k of ['blade', 'cart', 'cart0']) { const c = Object.assign(document.createElement('canvas'), { width: img[k].width, height: img[k].height }), x = c.getContext('2d'); x.drawImage(img[k], 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = '#7f96b8'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(img[k], 0, 0); moonlit[k] = c; }
  }

  // 튀는 알갱이: 깎인 소금 결정 여섯 모양
  const grain = Array.from({ length: 6 }, () => {
    const c = Object.assign(document.createElement('canvas'), { width: 32, height: 32 }), x = c.getContext('2d'), a0 = rnd() * 6, P = Array.from({ length: 6 }, (_, i) => { const a = a0 + i * 1.047 + rnd() * .5, r = 8 + rnd() * 4; return [16 + Math.cos(a) * r, 15 + Math.sin(a) * r]; });
    const face = (Q, f) => { x.beginPath(); for (const p of Q) x.lineTo(...p); x.closePath(); x.fillStyle = f; x.fill(); };
    x.shadowColor = '#10181cb0'; x.shadowBlur = 3; x.shadowOffsetY = 2; face(P, '#e8e4da'); x.shadowColor = 'transparent';
    P.forEach((p, i) => { const q = P[(i + 1) % 6], l = 16 - (p[0] + q[0]) / 2 + 15 - (p[1] + q[1]) / 2; face([p, q, [15, 14]], l > 4 ? '#fffdf6' : l > -5 ? '#e6e3dc' : '#a9b1bc'); }); return c;
  });
  const fresh = new Uint8Array(S.W * S.H * 4), buf = new Uint8Array(S.W * S.H * 4), hs = new Float32Array(S.W * S.H), hb = new Float32Array(S.W * S.H), ramp = (a, x, y) => a <= x ? 0 : a >= y ? 1 : (a - x) / (y - x);
  // 밭 한 장. plain이면 구름·대파 없이(소금 일지용)
  function field(w, view, clock, plain) {
    const n = S.W, t = S.light(w), o = w.o, fog = plain ? 0 : Math.max(0, Math.min(1, (w.fogT - w.t) / 3));
    for (let k = 0; k < hs.length; k++) { const a = w.age[k], l = w.lw[k] / S.A; hs[k] = (.25 * ramp(a, 7, 12) + .22 * ramp(a, 24, 30) + .33 * ramp(a, 44, 50)) * lump[k] + Math.min(.75, .28 * Math.min(1, l) + .045 * l); }
    // 칸 모서리가 톱니로 보이지 않게 이웃과 살짝 섞는다
    for (let k = 0; k < hs.length; k++) { const x = k % n; hb[k] = hs[k] * .5 + ((x ? hs[k - 1] : 0) + (x < n - 1 ? hs[k + 1] : 0)) * .25; }
    for (let k = 0; k < hs.length; k++) hs[k] = hb[k] * .5 + ((k >= n ? hb[k - n] : 0) + (k + n < hs.length ? hb[k + n] : 0)) * .25;
    for (let k = 0; k < hs.length; k++) {
      const x = k % n, a = w.age[k], i = k * 4, gx = (hs[x < n - 1 ? k + 1 : k] - hs[x ? k - 1 : k]) / (2 * S.C), gy = ((k + n < hs.length ? hs[k + n] : 0) - (k >= n ? hs[k - n] : 0)) / (2 * S.C);
      buf[i] = Math.min(255, hs[k] * 159); buf[i + 1] = a >= 50 ? 230 : w.lw[k] > .4 * S.A ? 165 : a >= 28 ? 130 : 60; buf[i + 2] = Math.max(0, Math.min(255, 127.5 + gx * 36)); buf[i + 3] = Math.max(0, Math.min(255, 127.5 + gy * 36));
    }
    gl.viewport(0, 0, cv.width, cv.height); gl.activeTexture(gl.TEXTURE0); pixels(S.W, S.H, buf);
    const k = cv.width / view.W, am = Math.max(0, 1 - t / .4), ev = Math.max(0, Math.min(1, (t - .5) / .4)), no = 1 - am - ev, mix = i => o.night ? [.62, .74, .95][i] : am * [1.02, 1.03, 1.05][i] + no * [1.05, 1.05, 1.03][i] + ev * [1.10, .98, .84][i];
    gl.uniform3f(U.V, view.ox, view.oy, view.s); gl.uniform3f(U.R, cv.width, cv.height, k); gl.uniform3f(U.W, o.night ? 0 : am, o.night ? 0 : no, o.night ? 0 : ev); gl.uniform1f(U.N, o.night ? 1 : 0); gl.uniform1f(U.G, fog); gl.uniform1f(U.Wl, o.wall ? 1 : 0);
    gl.uniform1f(U.O, plain ? 0 : Math.max(0, Math.min(1, w.gate.open * 2, (S.GATE[0] - w.gate.open) * 3))); w.wind === null || plain ? gl.uniform2f(U.A, 0, 0) : gl.uniform2f(U.A, Math.cos(w.wind), Math.sin(w.wind));
    if (fog > 0) { for (let k = 0; k < hs.length; k++) { fresh[k * 4] = 255 * ramp(S.CLEAR + .6 - (w.t - w.cut[k]), 0, .8); } gl.activeTexture(gl.TEXTURE7); pixels(S.W, S.H, fresh); gl.activeTexture(gl.TEXTURE0); } gl.uniform3f(U.Su, mix(0), mix(1), mix(2)); gl.uniform1f(U.L, view.land ? 1 : 0); gl.uniform1f(U.T, plain ? 67 : clock);
    const C = new Float32Array(24), D = new Float32Array(6).fill(-1), K = new Float32Array(6), b = w.b;
    if (!plain) w.clouds.slice(0, 6).forEach((c, i) => { K[i] = c.white ? 1 : c.storm ? 2 : 0; C.set([c.x, c.y, c.r, Math.min(1, (S.STAY + S.RAIN + S.GONE - c.st) / S.GONE)], i * 4); D[i] = c.storm ? c.rained ? clock : -1 : c.d > 0 || c.white ? -1 : c.st; });
    gl.uniform4fv(U.C, C); gl.uniform1fv(U.D, D); gl.uniform1fv(U.K, K); gl.uniform3f(U.B, b.x, b.y, b.a); gl.uniform1fv(U.Hb, b.w.map(v => plain ? 0 : Math.min(1.7, Math.sqrt(v) * .62)));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // 수레에 쌓인 소금의 테두리: 입구 쪽부터 울퉁불퉁하게 차오른다
  function pile(f) { c2.beginPath(); for (let i = 0; i <= 60; i++) { const u = i / 60, y = 1.62 * f * (1 - .22 * Math.abs(u * 2 - 1) ** 2 * (1 - f)) + .05 * Math.sin(u * 17) + .03 * Math.sin(u * 41 + 1) + .02 * Math.sin(u * 97); c2.lineTo(-1.5 + 3 * u, .72 - Math.max(0, y)); } c2.lineTo(1.5, .8); c2.lineTo(-1.5, .8); c2.closePath(); }
  function top(w, v, k, o) {
    const b = w.b, u = v.s * k; c2.setTransform(1, 0, 0, 1, 0, 0); c2.clearRect(0, 0, tv.width, tv.height); if (!img.blade) return; const im0 = w.o.night ? moonlit : img;
    v.land ? c2.setTransform(0, u, -u, 0, (v.ox + 15 * v.s) * k, v.oy * k) : c2.setTransform(u, 0, 0, u, v.ox * k, v.oy * k); c2.imageSmoothingQuality = 'high';
    const sun = v.land ? [.17, -.09] : [.09, .17];                                // 화면에서 그림자가 늘 오른쪽 아래로 지게
    for (const c of w.clouds) if (c.storm ? c.rained : c.st > S.STAY && c.st < S.STAY + S.RAIN) { c2.fillStyle = 'rgba(70,102,124,.5)'; for (let i = 0; i < (c.storm ? 260 : 40); i++) { const z = (i * 12.9898 + c.seed) * (1 + Math.floor(o.clock * 9 + i * .37)), a = z % 6.283, r = (c.storm ? c.r - S.STORM.rim : c.r) * Math.sqrt((z * 7.31) % 1), x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r; if (x > .1 && x < 9.9 && y > .1 && y < 14.9) c2.fillRect(x, y, .055, .055); } }
    if (o.hint > 0) { c2.strokeStyle = `rgba(255,255,255,${.7 * Math.abs(Math.sin(o.hint * 4))})`; c2.lineWidth = .12; c2.strokeRect(.2, .2, 9.6, 14.6); }
    // 수레
    const s = w.cart.swap, x = 5 + (s > 0 ? (s > 1 ? 2 - s : s) * 7 * (s > 1 ? 1 : -1) : 0), full = s > 1 ? 1 : s > 0 ? 0 : Math.min(1, w.cart.w / S.CART);
    c2.save(); c2.beginPath(); c2.rect(-3, -3, 16, 3); c2.clip(); c2.translate(x, -1.35 + (o.still ? 0 : 3 / v.s * Math.min(1, o.sink))); const bw = 3.92, bh = 2.61;
    c2.globalAlpha = .55; c2.drawImage(dark.cart0, -bw / 2 + sun[0], -bh / 2 + sun[1], bw, bh); c2.globalAlpha = 1; c2.drawImage(im0.cart0, -bw / 2, -bh / 2, bw, bh);
    if (full > .01) { c2.save(); pile(.12 + .88 * full); c2.clip(); c2.drawImage(im0.cart, -bw / 2, -bh / 2, bw, bh); c2.restore(); } c2.restore();
    // 대파: 머리는 판을 따라, 자루는 손까지 휘어서
    const [hx, hy] = o.hand, bow = Math.min(1, S.load(w) / S.CAP) * .13, up = b.down ? 0 : .12, iw = img.blade.width, ih = img.blade.height, bx = b.x - Math.cos(b.a) * .22, by = b.y - Math.sin(b.a) * .22;
    for (const sh of [1, 0]) {
      const im = sh ? dark.blade : im0.blade, fx = im.width / iw, dx = sh ? sun[0] + up * .3 * sun[0] / .17 : 0, dy = sh ? sun[1] + up * .3 * sun[1] / .17 : 0; c2.globalAlpha = sh ? .5 : 1;
      if (sh) { c2.strokeStyle = '#05080a'; c2.lineWidth = .13; c2.beginPath(); c2.moveTo(bx + dx, by + dy); c2.quadraticCurveTo((bx + hx) / 2 - Math.sin(b.a) * bow * 2 + dx, (by + hy) / 2 + Math.cos(b.a) * bow * 2 + dy, hx + dx, hy + dy); c2.stroke(); }
      let lx = bx, ly = by; if (!sh) for (let i = 1; i <= 10; i++) { const t = i / 10, m = 2 * t * (1 - t), nx = bx * (1 - t) ** 2 + ((bx + hx) / 2 - Math.sin(b.a) * bow * 2) * m + hx * t * t, ny = by * (1 - t) ** 2 + ((by + hy) / 2 + Math.cos(b.a) * bow * 2) * m + hy * t * t, l = Math.hypot(nx - lx, ny - ly); c2.save(); c2.translate(lx, ly); c2.rotate(Math.atan2(ny - ly, nx - lx)); c2.rotate(-Math.PI / 2); c2.drawImage(im, iw * .465 * fx, ih * (.40 + (i - 1) * .058) * fx, iw * .07 * fx, ih * .058 * fx, -.0893, -.01, .1786, l + .03); c2.restore(); lx = nx; ly = ny; }
      c2.save(); c2.translate(b.x + dx, b.y + dy); c2.rotate(b.a + Math.PI / 2); c2.drawImage(im, 0, 0, iw * fx, ih * .33 * fx, -1.275, -.264, 2.55, .561); c2.restore();
    } c2.globalAlpha = 1;
    if (w.wind !== null) {                                                        // 바람: 밭 위로 흘러가는 흰 결과 둑에 꽂은 깃발
      const wx = Math.cos(w.wind), wy = Math.sin(w.wind), rn = i => { const v = Math.sin(i * 127.1) * 43758.5; return v - Math.floor(v); }; c2.lineCap = 'round';
      if (!o.still) for (let i = 0; i < 16; i++) { const f = (o.clock * (.35 + rn(i) * .25) + rn(i + 50)) % 1, n = Math.floor(o.clock * (.35 + rn(i) * .25) + rn(i + 50)), x0 = 5 + (rn(i + n * 7) - .5) * 13 + wx * (f - .5) * 12, y0 = 7.5 + (rn(i + n * 13 + 3) - .5) * 17 + wy * (f - .5) * 12; if (x0 < .6 || x0 > 9.4 || y0 < 1.2 || y0 > 13.8) continue; c2.strokeStyle = `rgba(84,112,132,${.5 * Math.sin(f * 3.14)})`; c2.lineWidth = .05; c2.beginPath(); c2.moveTo(x0, y0); c2.lineTo(x0 + wx * .9, y0 + wy * .9); c2.stroke(); }
      const fx = v.land ? 8.3 : 1.7, fy = -.15, wave = i => (o.still ? 0 : Math.sin(o.clock * 9 - i * 1.3) * .10 * i / 5); c2.save(); c2.translate(fx, fy); c2.fillStyle = '#05080a70'; c2.beginPath(); c2.arc(sun[0] * .6, sun[1] * .6, .13, 0, 7); c2.fill(); c2.rotate(w.wind); c2.beginPath(); for (let i = 0; i <= 5; i++) c2.lineTo(i * .28, -.24 * (1 - i / 6) + wave(i)); for (let i = 5; i >= 0; i--) c2.lineTo(i * .28, .24 * (1 - i / 6) + wave(i)); c2.closePath(); c2.fillStyle = '#c8492c'; c2.strokeStyle = '#2a0f08'; c2.lineWidth = .04; c2.fill(); c2.stroke(); c2.fillStyle = '#e9dcc0'; c2.beginPath(); c2.arc(0, 0, .11, 0, 7); c2.fill(); c2.restore();
    }
    if (o.gold > 0) { c2.save(); c2.globalCompositeOperation = 'lighter'; c2.translate(b.x + Math.cos(b.a) * .45, b.y + Math.sin(b.a) * .45); const g = c2.createRadialGradient(0, 0, .1, 0, 0, 1.6); g.addColorStop(0, `rgba(255,176,60,${.6 * o.gold})`); g.addColorStop(1, 'rgba(255,150,40,0)'); c2.fillStyle = g; c2.fillRect(-1.6, -1.6, 3.2, 3.2); c2.restore(); }
    for (const p of o.bits) c2.drawImage(grain[p.q], p.x - p.r * .7, p.y - p.r * .7, p.r * 1.4, p.r * 1.4);
    for (const r of o.rings) for (const [col, lw] of [['38,62,78', .2], ['255,255,255', .08]]) { c2.strokeStyle = `rgba(${col},${.8 - r.t * 1.6})`; c2.lineWidth = lw; c2.beginPath(); c2.arc(r.x, r.y, 1.35 + r.t * 1.6, 0, 7); c2.stroke(); }
    c2.setTransform(k, 0, 0, k, 0, 0);
  }
  return { load, field, top, c2 };
}
