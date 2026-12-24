/**
 * 著色器。寶石是凸的，光線在裡面每次只要找「從哪一面出去」；
 * 座標一律先換到寶石自己的（重心在原點、半長約 1），出去之後再換回紙上。
 */
const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
`;
/** 全螢幕的三角形 */
export const FULL = `${HEAD}
out vec2 vUv;
void main(){
  vec2 p = vec2(float((gl_VertexID<<1)&2), float(gl_VertexID&2));
  vUv = p;
  gl_Position = vec4(p*2.-1., 0., 1.);
}`;

const NOISE = `
float hash1(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.x+p.y)*p.z); }
vec3 hash3(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float noise3(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(hash1(i), hash1(i+vec3(1,0,0)), f.x), mix(hash1(i+vec3(0,1,0)), hash1(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(hash1(i+vec3(0,0,1)), hash1(i+vec3(1,0,1)), f.x), mix(hash1(i+vec3(0,1,1)), hash1(i+vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm3(vec3 p){ return noise3(p)*.55 + noise3(p*2.1+3.7)*.29 + noise3(p*4.3+9.1)*.16; }
`;

/** 寶石的形狀與材質 */
const GEM = `
#define MAXP 96
uniform vec4 uPlane[MAXP];
uniform int uPlanes;
uniform vec3 uEgg;
uniform vec3 uEggAt;
uniform float uHasEgg;
uniform mat3 uRot;
uniform vec3 uPos;
uniform float uSize;
uniform vec3 uHalf;
uniform vec3 uAbs;
uniform vec3 uAbs2;
uniform int uMix;
float mixAt(vec3 p){
  if (uMix == 1) return smoothstep(.95, .5, length(p/uHalf));
  if (uMix == 2) return smoothstep(-.3, .3, p.x/uHalf.x + .12*sin(p.y*5.+p.z*3.));
  if (uMix == 3) return smoothstep(.34, .66, fbm3(p*2.1+4.));
  return 0.;
}
float exitAt(vec3 p, vec3 d, out vec3 n){
  float t = 1e9; int k = -1;
  for (int i = 0; i < MAXP; i++){
    if (i >= uPlanes) break;
    float c = dot(uPlane[i].xyz, d);
    if (c > 1e-5){
      float s = (uPlane[i].w - dot(uPlane[i].xyz, p))/c;
      if (s < t){ t = s; k = i; }
    }
  }
  if (k >= 0) n = uPlane[k].xyz; else n = d;
  if (uHasEgg > .5){
    vec3 q = (p-uEggAt)/uEgg, e = d/uEgg;
    float a = dot(e,e), b = dot(q,e), c = dot(q,q)-1.;
    float s = (-b + sqrt(max(0., b*b-a*c)))/a;
    if (s < t){ t = s; n = normalize((p + d*s - uEggAt)/(uEgg*uEgg)); }
  }
  return max(t, 0.);
}
vec3 through(vec3 a, vec3 b, float len){
  if (uMix == 0) return exp(-uAbs*len);
  float m = .5*(mixAt(mix(a,b,.25)) + mixAt(mix(a,b,.75)));
  return exp(-mix(uAbs, uAbs2, m)*len);
}
float fresnel(float c, float ior){
  /* c：在寶石外面那一側的餘弦 */
  float r = (ior-1.)/(ior+1.); r *= r;
  return r + (1.-r)*pow(1.-clamp(c,0.,1.), 5.);
}
`;

/* ---------- 影子：把每一面沿著光投到紙上 ---------- */
export const SHADOW_VERT = `${HEAD}
layout(location=0) in vec3 aPos;
uniform mat3 uRot; uniform vec3 uPos; uniform float uSize;
uniform vec3 uSun; uniform vec3 uSunU; uniform vec3 uSunV; uniform float uSoft; uniform float uSamples;
uniform vec4 uView; /* 半寬、半高、cos、放大 */
void main(){
  float i = float(gl_InstanceID)+.5;
  float r = sqrt(i/uSamples), a = i*2.39996;
  vec3 L = normalize(uSun + (uSunU*cos(a)+uSunV*sin(a))*r*uSoft);
  vec3 p = uRot*(aPos*uSize) + uPos;
  vec3 h = p - L*(max(p.z,0.)/L.z);
  vec2 s = vec2(h.x/uView.x, h.y*uView.z/uView.y)/uView.w;
  gl_Position = vec4(s, 0., 1.);
}`;
export const SHADOW_FRAG = `${HEAD}
uniform float uSamples; out vec4 o;
void main(){ o = vec4(0.,0.,0.,1./uSamples); }`;

/* ---------- 光斑：一大把光線穿過寶石，落在紙上哪裡就亮哪裡 ---------- */
export const PHOTON_VERT = `${HEAD}${NOISE}${GEM}
uniform vec3 uSun; uniform vec3 uSunU; uniform vec3 uSunV; uniform float uSoft;
uniform vec4 uView;
uniform float uGrid; uniform float uReach; uniform float uIor; uniform float uFire; uniform float uDot;
uniform float uPower; uniform float uMilk;
uniform float uRound;
out vec3 vCol;
vec3 rainbow(float k){
  vec3 c = clamp(1. - abs(vec3(k)-vec3(.17,.5,.83))*vec3(2.6,2.6,2.6), 0., 1.);
  c.r += .22*smoothstep(.86,1.,k);
  return c/vec3(.385,.385,.385);
}
void main(){
  gl_PointSize = 1.; gl_Position = vec4(4.,4.,4.,1.); vCol = vec3(0.);
  float id = float(gl_VertexID);
  vec2 g = vec2(mod(id, uGrid), floor(id/uGrid));
  vec3 h = hash3(vec3(g, 3.+uRound));
  vec3 h2 = hash3(vec3(g.yx, 17.+uRound));
  vec2 q = ((g + h.xy)/uGrid*2.-1.)*uReach;
  float sa = h2.x*6.2832, sr = sqrt(h2.y)*uSoft;
  vec3 L = normalize(uSun + (uSunU*cos(sa)+uSunV*sin(sa))*sr);
  vec3 o = (uSunU*q.x + uSunV*q.y + L*4.)*uRot;
  vec3 d = -L*uRot;
  /* 進來的那一面 */
  float near = -1e9, far = 1e9; vec3 n = -d;
  for (int i = 0; i < MAXP; i++){
    if (i >= uPlanes) break;
    float c = dot(uPlane[i].xyz, d), s = uPlane[i].w - dot(uPlane[i].xyz, o);
    if (c < -1e-6){ float t = s/c; if (t > near){ near = t; n = uPlane[i].xyz; } }
    else if (c > 1e-6) far = min(far, s/c);
    else if (s < 0.) return;
  }
  if (uHasEgg > .5){
    vec3 a = (o-uEggAt)/uEgg, e = d/uEgg;
    float A = dot(e,e), B = dot(a,e), C = dot(a,a)-1., D = B*B-A*C;
    if (D < 0.) return;
    float t = (-B-sqrt(D))/A;
    if (t > near){ near = t; n = normalize((o+d*t-uEggAt)/(uEgg*uEgg)); }
    far = min(far, (-B+sqrt(D))/A);
  }
  if (near >= far) return;
  float k = h.z, ior = uIor + (k-.5)*uFire;
  vec3 p = o + d*near;
  float e = 1.-fresnel(dot(n,-d), ior);
  d = refract(d, n, 1./ior);
  vec3 T = vec3(e);
  vec3 outD = vec3(0.);
  float reach = 0.;
  for (int b = 0; b < 5; b++){
    vec3 m;
    float t = exitAt(p + d*1e-4, d, m);
    vec3 z = p + d*t;
    T *= through(p, z, t) * exp(-uMilk*t*.8);
    vec3 r = refract(d, -m, ior);
    if (dot(r,r) > .5){
      float F = fresnel(dot(r,m), ior);
      vec3 w = uRot*r;
      if (w.z < -.06){ T *= 1.-F; outD = w; p = z; break; }
      T *= max(F, .04);
    }
    d = reflect(d, m); p = z;
  }
  if (outD.z > -.05) return;
  vec3 w = uRot*(p*uSize) + uPos;
  float far2 = max(w.z,0.)/-outD.z;
  vec3 hit = w + outD*far2;
  vec2 s = vec2(hit.x/uView.x, hit.y*uView.z/uView.y)/uView.w;
  gl_Position = vec4(s, 0., 1.);
  gl_PointSize = uDot;
  vCol = T*rainbow(k)*uPower;
}`;
export const PHOTON_FRAG = `${HEAD}
in vec3 vCol; out vec4 o;
void main(){
  vec2 q = gl_PointCoord*2.-1.;
  float w = max(0., 1.-dot(q,q));
  o = vec4(vCol*w, 0.);
}`;
export const BLUR = `${HEAD}
in vec2 vUv; uniform sampler2D uImg; uniform vec2 uStep; out vec4 o;
void main(){
  vec4 s = texture(uImg, vUv)*.227;
  s += (texture(uImg, vUv+uStep*1.385)+texture(uImg, vUv-uStep*1.385))*.316;
  s += (texture(uImg, vUv+uStep*3.231)+texture(uImg, vUv-uStep*3.231))*.0705;
  o = s;
}`;

/* ---------- 紙 ---------- */
const PAPER = `
uniform sampler2D uPaper; uniform sampler2D uLight;
uniform vec4 uView; uniform float uSunShare; uniform vec3 uTint; uniform float uCaustic;
vec3 lin(vec3 c){ return pow(max(c,0.), vec3(2.2)); }
/** 紙上那一點有多亮：四周的光、主光被擋掉多少、加上光斑 */
vec3 lit(vec2 uv, float ao, float lod){
  vec4 l = textureLod(uLight, (uv-.5)/uView.w+.5, lod);
  return vec3((1.-uSunShare)*ao + uSunShare*(1.-min(l.a,1.)));
}
vec3 spot(vec2 uv, float lod){
  vec3 c = textureLod(uLight, (uv-.5)/uView.w+.5, lod).rgb*uCaustic;
  /* 最亮的地方收一點，才看得出顏色與紋路 */
  float m = max(c.r, max(c.g, c.b));
  return c/(1.+m*.55);
}
`;
export const PAPER_FRAG = `${HEAD}${NOISE}${PAPER}
in vec2 vUv; out vec4 o;
uniform sampler2D uInk; uniform float uInkOn; uniform float uGrain; uniform float uMode;
uniform vec4 uFoot[12]; uniform vec3 uFootM[12]; uniform int uFeet; uniform vec2 uSunXY; uniform vec2 uJit;
void main(){
  vec2 uv = vUv + uJit;
  vec2 s = (uv*2.-1.)*uView.xy;
  vec2 w = vec2(s.x, s.y/uView.z);
  float ao = 1.;
  for (int i = 0; i < 12; i++){
    if (i >= uFeet) break;
    vec2 d = w-uFoot[i].xy;
    vec3 m = uFootM[i];
    float rr = m.x*d.x*d.x + 2.*m.y*d.x*d.y + m.z*d.y*d.y;
    float h = max(uFoot[i].z/uFoot[i].w, .3);
    float l2 = h*h + rr;
    ao *= 1. - .92*clamp(h/(l2*sqrt(l2))*.62, 0., 1.);
  }
  vec3 base = lin(texture(uPaper, uv).rgb);
  vec4 ink = texture(uInk, uv);
  float g = noise3(vec3(s*30., 1.))*.5 + noise3(vec3(s*vec2(70.,64.), 5.))*.3 + noise3(vec3(s*9., 9.))*.2;
  float g2 = noise3(vec3(s*30.+uSunXY*.35, 1.))*.5 + noise3(vec3(s*vec2(70.,64.)+uSunXY*.35, 5.))*.3 + noise3(vec3(s*9., 9.))*.2;
  float rough = 1. + uGrain*((g-g2)*.55 + (g-.5)*.05);
  base = mix(base, lin(ink.rgb/max(ink.a,1e-3)), ink.a*uInkOn);
  vec3 L = lit(uv, ao, 0.);
  /* 清楚的光斑，加上一圈散開的顏色 */
  vec3 c = spot(uv, 0.) + spot(uv, 4.5)*.55;
  float slope = 1. + .07*dot(uv-.5, uSunXY);
  vec3 recv = mix(base, vec3(dot(base, vec3(.3,.5,.2))), .1)*.8 + .22;
  if (uMode < .5) o = vec4(base*rough*slope*L*uTint + c*recv*(.9+.1*rough), 1.);
  else if (uMode < 1.5) o = vec4(0.);
  else {
    float k = ink.a*uInkOn;
    float shade = clamp(1.-L.x, 0., 1.);
    vec3 add = min(c*.95, 1.);
    float a = max(shade*(1.-k)+k, max(add.r, max(add.g, add.b)));
    o = vec4(lin(ink.rgb/max(ink.a,1e-3))*k*L + add, clamp(a, 0., 1.));
  }
}`;

/* ---------- 寶石 ---------- */
export const GEM_VERT = `${HEAD}
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNor;
uniform mat3 uRot; uniform vec3 uPos; uniform float uSize; uniform vec4 uView; uniform float uSin; uniform vec2 uJit;
out vec3 vPos; flat out vec3 vFlat; out vec3 vNor;
void main(){
  vPos = aPos; vNor = aNor; vFlat = aNor;
  vec3 w = uRot*(aPos*uSize) + uPos;
  vec2 s = vec2(w.x/uView.x, (w.y*uView.z + w.z*uSin)/uView.y) - uJit*2.;
  /* 越靠近鏡頭越前面 */
  float z = (w.y*uSin - w.z*uView.z)/60.;
  gl_Position = vec4(s, z, 1.);
}`;
export const GEM_FRAG = `${HEAD}${NOISE}${GEM}${PAPER}
#define LAMPS 5
in vec3 vPos; flat in vec3 vFlat; in vec3 vNor;
out vec4 o;
uniform float uSin;
uniform float uIor, uFire, uMilk, uGlow, uOpal, uFilm, uSolid, uVein, uDust;
uniform vec3 uCol, uCol2, uGlowCol;
uniform int uPattern; uniform int uStar; uniform int uDeep;
uniform vec3 uSun, uSunCol;
uniform vec3 uTop, uRim;
uniform vec4 uLampD[LAMPS]; /* 方向、半寬 */
uniform vec4 uLampU[LAMPS]; /* 上方向、半高 */
uniform vec4 uLampC[LAMPS]; /* 顏色、柔邊 */
vec3 sky(vec3 d){
  float up = clamp(d.z, 0., 1.);
  vec3 c = mix(uRim, uTop, pow(up, .7));
  for (int i = 0; i < LAMPS; i++){
    float k = dot(d, uLampD[i].xyz);
    if (k < .05) continue;
    vec3 U = uLampU[i].xyz, R = cross(uLampD[i].xyz, U);
    vec2 q = abs(vec2(dot(d,R), dot(d,U))/k) - vec2(uLampD[i].w, uLampU[i].w);
    float s = uLampC[i].w;
    c += uLampC[i].rgb*smoothstep(s, -s, q.x)*smoothstep(s, -s, q.y);
  }
  /* 看的人自己擋住的那一塊是暗的，切面才有深有淺 */
  c *= mix(.22, 1., smoothstep(.992, .93, dot(d, vec3(0., -uSin, uView.z))));
  c += uSunCol*(smoothstep(.985, .997, dot(d, uSun))*9.);
  return c;
}
/** 從寶石出去的光線看到什麼：往上是棚燈，往下是紙 */
vec3 world(vec3 p, vec3 dl){
  vec3 d = uRot*dl;
  if (d.z > -.02) return sky(normalize(vec3(d.xy, max(d.z,.0))));
  vec3 w = uRot*(p*uSize) + uPos;
  vec3 h = w + d*(max(w.z,0.)/-d.z);
  vec2 uv = vec2(h.x/uView.x, h.y*uView.z/uView.y)*.5+.5;
  vec3 base = lin(textureLod(uPaper, clamp(uv, .01, .99), 5.).rgb);
  /* 正下方是自己的影子，斜斜看出去才是亮的紙 */
  float shy = smoothstep(.25, 2.4, length(h.xy-w.xy)/uSize) * smoothstep(14., 5., length(h.xy-w.xy)/uSize);
  vec3 c = (base*uTint*lit(uv, .5, 2.) + spot(uv, 1.)*.8)*mix(.2, 1.05, shy);
  /* 像底下墊了一層會反光的箔：每一面折出來的方向不同，明暗就不同 */
  return c + sky(normalize(vec3(d.xy*2.6, -d.z)))*.38;
}
vec3 film(float c, float k){ return .5+.5*cos(6.2832*(c*1.35 + k + vec3(0.,.33,.67))); }
vec3 trace(vec3 p, vec3 d, float ior, out vec3 soft){
  vec3 T = vec3(1.), sum = vec3(0.); soft = vec3(0.);
  for (int b = 0; b < 9; b++){
    if (b >= uDeep) break;
    vec3 n;
    float t = exitAt(p + d*1e-4, d, n);
    vec3 z = p + d*t;
    T *= through(p, z, t);
    if (uMilk > 0.){ float s = 1.-exp(-uMilk*t*1.5); soft += T*s; T *= 1.-s; }
    vec3 r = refract(d, -n, ior);
    float F = 1.;
    if (dot(r,r) > .5){
      F = fresnel(dot(r,n), ior);
      sum += T*(1.-F)*world(z, r);
    }
    T *= F;
    if (max(T.r, max(T.g, T.b)) < .012) break;
    d = reflect(d, n); p = z;
  }
  /* 還沒出來的光：當成裡面的平均亮度 */
  return sum + T*(uTop*.7+.12);
}
vec3 opal(vec3 p, vec3 H){
  vec3 g = floor(p), f = fract(p), id = g; float m = 9.;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++){
    vec3 c = vec3(float(x),float(y),float(z));
    vec3 q = c + hash3(g+c) - f; float d = dot(q,q);
    if (d < m){ m = d; id = g+c; }
  }
  vec3 h = hash3(id+7.);
  float a = abs(dot(normalize(h-.5), H));
  float on = smoothstep(.42, .95, a);
  return film(h.x*1.6 + a*.9, h.y)*on*(.35+1.1*h.z);
}
void main(){
  vec3 N = uHasEgg > .5 ? normalize(vNor) : vFlat;
  vec3 V = vec3(0., -uSin, uView.z)*uRot;   /* 往鏡頭 */
  vec3 L = uSun*uRot;
  float nv = max(dot(N,V), .02);
  vec3 H = normalize(V+L);
  float F = fresnel(nv, uIor);
  vec3 rd = uRot*reflect(-V, N);
  vec3 shine = max(sky(rd) - mix(uRim, uTop, .6)*.8, 0.) * F;
  float sun = max(dot(N,L), 0.);
  vec3 day = uTint*(.62 + .5*sun);
  vec3 c = vec3(0.);
  if (uSolid < .99){
    vec3 soft, s2;
    vec3 d = refract(-V, N, 1./uIor);
    if (uFire > .004){
      vec3 g = trace(vPos, d, uIor, soft);
      c.g = g.g;
      c.r = trace(vPos, refract(-V, N, 1./(uIor-uFire*.5)), uIor-uFire*.5, s2).r;
      c.b = trace(vPos, refract(-V, N, 1./(uIor+uFire*.5)), uIor+uFire*.5, s2).b;
    } else c = trace(vPos, d, uIor, soft);
    /* 亮的面更亮、暗的面更暗，切面才分得清楚 */
    float lum = dot(c, vec3(.33));
    c *= .5 + 1.25*smoothstep(.06, .7, lum/(lum+.3));
    c /= 1. + .28*max(lum-.55, 0.);
    c += soft*mix(uCol, vec3(1.), .45)*day*1.25;
    /* 裡面浮著的一團光：在背光的那一側，會跟著轉 */
    vec3 G = -L*.26*uHalf + V*.1;
    float t = max(dot(G-vPos, d), 0.);
    float far = length((vPos+d*t-G)/uHalf);
    c += uGlowCol*(exp(-far*far*6.)*uGlow*(.38+.75*max(dot(uSunCol, vec3(.4)), .3)));
    c *= 1.-F;
  }
  if (uSolid > .01){
    float m = 0.;
    if (uPattern == 1){
      float r = length(vPos*vec3(1.,1.25,1.5)+vec3(.3,.42,.2));
      float s = r*15. + fbm3(vPos*2.4)*5.;
      m = smoothstep(-.35, .5, sin(s)) * (.55+.45*noise3(vec3(s*.7)));
    } else if (uPattern == 2){
      m = smoothstep(.66, .72, fbm3(vPos*4.6+2.)) ;
    } else {
      float r = 1.-abs(fbm3(vPos*2.7+1.)*2.-1.);
      m = smoothstep(.93, .985, r)*.9 + .28*smoothstep(.55,.8,fbm3(vPos*3.3+8.));
    }
    if (uMix > 0 && uPattern != 1) m = max(m, mixAt(vPos)*.8);
    vec3 b = mix(uCol, uCol2, clamp(m*uVein, 0., 1.));
    b *= .92+.16*fbm3(vPos*9.);
    vec3 s = b*uTint*(.34 + .86*sun + .22*max((uRot*N).z,0.));
    s += b*.12*pow(1.-nv, 2.);
    c = mix(c, s, uSolid);
  }
  if (uOpal > .01){
    vec3 d = refract(-V, N, 1./1.45);
    vec3 k = opal((vPos+d*.1)*3.3, H) + .6*opal((vPos+d*.42)*2.1+5., H);
    c += k*k*uOpal*1.25*(.55+.6*sun);
  }
  if (uFilm > .01){
    vec3 k = film(nv*.95 + noise3(vPos*1.3)*.5, .1);
    /* 珍珠的虹彩要淡，像蓋了一層奶白 */
    k = mix(k, vec3(.66), uSolid*.6);
    float edge = .35 + .65*pow(1.-nv, 1.2);
    c = mix(c, c*(k*1.5+.25) + (k-.35)*.35*(.4+sun), uFilm*edge);
    shine *= mix(vec3(1.), k*2., uFilm);
    /* 珠光：一大塊柔和的亮，加上中間小小的窗 */
    float h = max(dot(N,H), 0.);
    c += uSunCol*uSolid*uFilm*(.5*pow(h, 14.) + 2.6*pow(h, 160.));
  }
  if (uStar > 0){
    vec3 S = normalize(H + vec3(0.,0.,.18));
    float all = 0.;
    for (int i = 0; i < 3; i++){
      if (uStar == 1 && i > 0) break;
      float a = uStar == 1 ? 0. : float(i)*1.0472;
      vec3 f = vec3(cos(a), sin(a), 0.);
      float off = dot(N,f)-dot(S,f);
      all += exp(-off*off*(uStar == 1 ? 90. : 170.));
    }
    float fall = exp(-1.9*pow(length(N.xy-S.xy), 2.)) * smoothstep(0.,.2,(N.z));
    c += mix(uGlowCol, vec3(1.), .6)*all*fall*1.15;
  }
  if (uDust > .01){
    vec3 d = refract(-V, N, 1./uIor);
    for (int i = 0; i < 3; i++){
      vec3 q = (vPos + d*(.06+.24*float(i)))*(15.+4.*float(i));
      vec3 g = floor(q), h = hash3(g+float(i)*31.);
      float r = length(fract(q)-.5-(h-.5)*.5);
      float on = step(1.-uDust*.34, h.x)*smoothstep(.24,.06,r);
      float tw = pow(abs(dot(normalize(hash3(g+9.)-.5), H)), 3.);
      c += mix(vec3(1.,.8,.42), uGlowCol, .25)*on*(.25+2.4*tw);
    }
  }
  c += shine + uSunCol*F*pow(max(dot(reflect(-V,N),L),0.), 420.)*22.;
  o = vec4(min(c, vec3(9.)), 1.);
}`;

/* ---------- 收尾 ---------- */
export const COPY = `${HEAD}
in vec2 vUv; uniform sampler2D uImg; uniform float uK; out vec4 o;
void main(){ o = texture(uImg, vUv)*uK; }`;
export const BRIGHT = `${HEAD}
in vec2 vUv; uniform sampler2D uImg; uniform vec2 uPx; out vec4 o;
vec3 at(vec2 d){ vec3 c = texture(uImg, vUv+d*uPx).rgb; float m = max(c.r,max(c.g,c.b)); return c*smoothstep(1.25, 3.4, m); }
void main(){ o = vec4((at(vec2(-1,-1))+at(vec2(1,-1))+at(vec2(-1,1))+at(vec2(1,1)))*.25, 1.); }`;
/** 亮點拉出十字的光芒 */
export const STREAK = `${HEAD}
in vec2 vUv; uniform sampler2D uImg; uniform vec2 uPx; uniform float uLen; out vec4 o;
void main(){
  vec3 s = vec3(0.);
  for (int k = 0; k < 4; k++){
    float a = .26 + float(k)*1.5708;
    vec2 d = vec2(cos(a), sin(a))*uPx*uLen;
    for (int i = 1; i <= 14; i++){
      float f = float(i)/14.;
      vec3 c = texture(uImg, vUv - d*f).rgb;
      s += max(c-.45, 0.)*pow(1.-f, 2.2);
    }
  }
  o = vec4(s*.16, 1.);
}`;
export const FINISH = `${HEAD}
in vec2 vUv; out vec4 o;
uniform sampler2D uImg; uniform sampler2D uBright; uniform sampler2D uStreak;
uniform float uBloom, uSparkle, uContrast, uVivid, uVig, uAlpha; uniform float uAspect, uLod;
void main(){
  vec4 p = texture(uImg, vUv);
  vec3 g = vec3(0.);
  for (int i = 0; i < 4; i++) g += textureLod(uBright, vUv, max(0., uLod + float(i)*.8)).rgb*.32;
  vec3 k = g*uBloom + texture(uStreak, vUv).rgb*uSparkle;
  vec3 c = p.rgb + k;
  float a = mix(1., clamp(max(p.a, max(k.r,max(k.g,k.b))), 0., 1.), uAlpha);
  /* 太亮的往白色收，顏色不要跑掉 */
  float m = max(c.r, max(c.g, c.b));
  if (m > .78){
    float n = .78 + .22*(1.-exp(-(m-.78)/.42));
    c = mix(c*(n/m), vec3(n), smoothstep(1.5, 6., m)*.85);
  }
  c = pow(max(c,0.), vec3(1./2.2));
  float l = dot(c, vec3(.299,.587,.114));
  c = mix(vec3(l), c, uVivid);
  c = mix(c, c*c*(3.-2.*c), uContrast);
  vec2 q = (vUv-.5)*vec2(min(uAspect,1.), min(1./uAspect,1.));
  c *= 1.-uVig*(1.-uAlpha)*smoothstep(.1, 1.15, dot(q,q)*2.2);
  c = clamp(c, 0., 1.);
  o = uAlpha > .5 ? vec4(min(c, vec3(a)), a) : vec4(c, 1.);
}`;
