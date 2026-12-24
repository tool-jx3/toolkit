/** 著色器。`shaderKit` 是自給自足的函式，匯出時用 `toString()` 放進玩家的 HTML。 */
export function shaderKit() {
  const HEAD = `#version 300 es
precision highp float;
precision highp int;
`;
  /** 站好時的座標 → 被擠過、拉過的座標：旁邊 27 個格點的平滑平均 */
  const BEND = `
uniform highp sampler2D uLat;
uniform ivec3 uDim;
uniform vec3 uOrg;
uniform float uStep;
void bend(vec3 p, vec3 n, out vec3 q, out vec3 m) {
  vec3 g = (p - uOrg) / uStep;
  ivec3 b = clamp(ivec3(floor(g - .5)), ivec3(0), uDim - 3);
  vec3 t = g - vec3(b);
  vec3 w[3];
  vec3 d[3];
  w[0] = .5 * (1.5 - t) * (1.5 - t);
  w[1] = .75 - (t - 1.) * (t - 1.);
  w[2] = .5 * (t - .5) * (t - .5);
  d[0] = t - 1.5;
  d[1] = -2. * (t - 1.);
  d[2] = t - .5;
  q = vec3(0);
  vec3 fx = vec3(0), fy = vec3(0), fz = vec3(0);
  for (int k = 0; k < 3; k++)
    for (int j = 0; j < 3; j++)
      for (int i = 0; i < 3; i++) {
        vec3 v = texelFetch(uLat, ivec2(b.x + i + uDim.x * (b.y + j), b.z + k), 0).xyz;
        q += v * (w[i].x * w[j].y * w[k].z);
        fx += v * (d[i].x * w[j].y * w[k].z);
        fy += v * (w[i].x * d[j].y * w[k].z);
        fz += v * (w[i].x * w[j].y * d[k].z);
      }
  m = normalize(cross(fy, fz) * n.x + cross(fz, fx) * n.y + cross(fx, fy) * n.z);
  q.y = max(q.y, .004);
}
`;
  const LIGHT = `
uniform vec3 uKey, uKeyDir, uFill, uSky, uGround;
vec3 lin3(vec3 c) { return pow(max(c, 0.), vec3(2.2)); }
vec3 enc3(vec3 c) {
  c = mix(c, .82 + .18 * tanh((c - .82) / .18), step(.82, c));
  return pow(max(c, 0.), vec3(1. / 2.2));
}
float pane(vec3 r, vec3 d, vec2 size, float soft) {
  float f = dot(r, d);
  if (f <= .05) return 0.;
  vec3 u = normalize(cross(vec3(0, 1, 0), d));
  vec3 v = cross(d, u);
  vec2 p = abs(vec2(dot(r, u), dot(r, v)) / f) - size;
  float e = length(max(p, 0.)) + min(max(p.x, p.y), 0.) - .06;
  return smoothstep(soft, -soft, e);
}
/** 反射看到的攝影棚：天、地、一大一小兩個燈箱 */
vec3 room(vec3 r, float rough) {
  vec3 c = mix(uGround, uSky, smoothstep(-.35 - rough, .5 + rough, r.y));
  float s = .05 + rough * .75;
  float dim = 1. / (1. + rough * 9.);
  c += uKey * pane(r, uKeyDir, vec2(.3, .36), s) * 15. * dim;
  c += uFill * pane(r, normalize(vec3(-uKeyDir.x * 1.3, .15, .45)), vec2(.1, .5), s) * 5. * dim;
  return c;
}
`;
  const BODY_VS = `${HEAD}${BEND}
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNor;
uniform mat4 uCam;
out vec3 vP, vN, vQ, vM;
void main() {
  bend(aPos, aNor, vP, vN);
  vQ = aPos;
  vM = aNor;
  gl_Position = uCam * vec4(vP, 1.);
}`;
  /** 背面：只要深度與方向 */
  const BACK_FS = `${HEAD}
in vec3 vP, vN, vQ, vM;
out vec4 o;
void main() { o = vec4(normalize(vN) * .5 + .5, 1.); }`;
  /** 從正上方看下去的影子 */
  const TOP_FS = `${HEAD}
in vec3 vP, vN, vQ, vM;
out vec4 o;
void main() { o = vec4(exp(-max(vP.y - .02, 0.) * 1.5)); }`;
  const BODY_FS = `${HEAD}${LIGHT}
in vec3 vP, vN, vQ, vM;
out vec4 o;
uniform vec3 uEye, uA, uB, uGlowAt, uGlowColor;
uniform mat4 uView;
uniform vec2 uSize, uZ;
uniform float uClear, uGloss, uMetal, uPearl, uGlow, uSparkle, uAmount, uTall, uClock, uGlowK, uSeeFace;
uniform int uPattern;
uniform vec4 uFace;
uniform vec2 uGaze;
uniform sampler2D uInner, uFaceTex;
uniform highp sampler2D uInnerZ, uBackZ;
float depthOf(float z) { return uZ.x * uZ.y / (uZ.y - z * (uZ.y - uZ.x)); }
float hash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
/** 第二個顏色佔多少 */
float second(vec3 q) {
  float y = q.y / uTall;
  float k = uAmount;
  if (uPattern == 1) return smoothstep(k + .45, k - .45, 1. - y);
  if (uPattern == 2) {
    float a = atan(q.z, q.x);
    float drip = .1 * sin(a * 5. + 1.) + .07 * sin(a * 9. + 3.) + .05 * noise(vec3(a * 3., 0, 2));
    return smoothstep(-.012, .012, y - (1. - k * .75) + drip);
  }
  if (uPattern == 3) {
    float n = noise(q * 1.7 + 3.) * 2.6 + noise(q * 3.6) * .8;
    return smoothstep(1. - k - .25, 1. - k + .25, .5 + .5 * sin(q.y * 3. + q.x * 2. + n * 3.));
  }
  if (uPattern == 4) {
    vec3 g = q * 2.6, c = floor(g);
    float best = 9.;
    for (int i = -1; i < 2; i++) for (int j = -1; j < 2; j++) for (int l = -1; l < 2; l++) {
      vec3 e = c + vec3(i, j, l);
      vec3 p = e + .25 + .5 * vec3(hash(e), hash(e + 7.), hash(e + 13.));
      best = min(best, length(g - p) - .16 - .4 * k * hash(e + 3.));
    }
    return smoothstep(.04, -.04, best);
  }
  if (uPattern == 5) return smoothstep(-.09, .09, sin(y * 25.) + (k - .5) * 1.9);
  return 0.;
}
void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(uEye - vP);
  if (dot(N, V) < 0.) N = normalize(N - 1.02 * dot(N, V) * V);
  float nv = clamp(dot(N, V), 0., 1.);
  vec2 uv = gl_FragCoord.xy / uSize;
  float zf = depthOf(gl_FragCoord.z);
  float t = max(0., depthOf(texture(uBackZ, uv).r) - zf);
  float s2 = second(vQ);
  vec3 base = mix(uA, uB, s2);
  if (uPattern == 6) base = mix(uA, uB, smoothstep(.1, 1.3 + uAmount, t * nv));
  float k = uClear;
  if (uPattern == 2) k *= 1. - .75 * s2;
  float rim = pow(1. - nv, 2.6);

  /* 看進去：光線歪一點，經過越厚的地方顏色越深 */
  vec3 nv3 = mat3(uView) * N;
  vec2 bent = uv - nv3.xy * vec2(uSize.y / uSize.x, 1.) * min(t, 1.6) * .07 * k;
  vec4 I = texture(uInner, bent);
  float zi = depthOf(texture(uInnerZ, bent).r);
  if (zi < zf) { I = texture(uInner, uv); zi = 1e3; }
  float ti = min(t, zi - zf);
  float dense = mix(8., .34, pow(k, .55));
  vec3 T = exp(-dense * ti * (1.3 - base)) * smoothstep(0., .06, k);
  /* 泡泡是空的：後面還是整塊身體，不可以變成一個洞 */
  float tc = mix(t, ti, I.a);
  float C = 1. - exp(-dense * tc * .62) * smoothstep(0., .06, k);
  C = max(C, rim * .5);

  vec3 L = uKeyDir;
  float wrap = mix(.35, .75, k);
  float lit = clamp((dot(N, L) + wrap) / (1. + wrap), 0., 1.);
  lit *= lit;
  vec3 amb = mix(uGround, uSky, N.y * .5 + .5);
  float through = pow(clamp(dot(V, -normalize(L + N * .4)), 0., 1.), 3.) * exp(-t * 1.1);
  float bounce = pow(clamp(dot(N, normalize(vec3(-L.x, -.75 * L.y, L.z * .6))), 0., 1.), 1.6);
  vec3 deep = base * mix(vec3(1), base, .35);
  vec3 S = deep * (uKey * (lit * 1.05 + through * 1.3 + bounce * (.12 + .6 * k)) + amb * .72);
  S += base * uKey * exp(-t * 2.4) * .3 * (1. - .6 * k);
  if (uGlowK > 0.) {
    float far = length(vP - uGlowAt);
    S += uGlowColor * uGlowK * (.5 * exp(-far * 1.5) + .1) * mix(vec3(1), base, .5) * 2.2;
  }
  vec3 col = lin3(I.rgb / max(I.a, .001)) * I.a * T + S * C;
  vec3 see = exp(-dense * tc * (1.3 - base)) * smoothstep(0., .06, k);
  float a = 1. - (1. - I.a) * dot(see, vec3(.333)) * (1. - .35 * C);

  col += base * uGlow * (.4 + .9 * nv);
  a = max(a, uGlow * .8);

  if (uSparkle > 0.) {
    vec3 dir = normalize(-V + N * .4);
    for (int i = 0; i < 3; i++) {
      vec3 g = (vQ + dir * (.05 + .2 * float(i) * k)) * (11. + 4. * float(i));
      vec3 c = floor(g);
      float h = hash(c + float(i) * 31.);
      vec3 p = c + .3 + .4 * vec3(hash(c + 5.), hash(c + 11.), hash(c + 23.));
      float tw = pow(.5 + .5 * sin(uClock * (1. + floor(h * 3.)) + h * 40. + dot(V, vec3(9, 7, 5)) * 3.), 5.);
      float on = step(1. - uSparkle * .55, h) * smoothstep(.2, .02, length(g - p)) * (.25 + 1.8 * tw);
      vec3 tone = mix(vec3(1), .6 + .4 * cos(6.28 * (h * 5. + vec3(0, .33, .67))), .55);
      col += tone * on * 1.5;
      a = max(a, min(1., on));
    }
  }
  if (uPearl > 0.) {
    vec3 film = .5 + .5 * cos(6.283 * (nv * 1.15 + vQ.y * .22 + vec3(0, .33, .67)));
    float f = uPearl * (.28 + .6 * (1. - nv));
    col = mix(col, col * .5 + film * film * (.45 + .4 * lit), f);
    a = max(a, f * .8);
  }

  /* 臉：貼在正面 */
  float drawn = 0.;
  if (uSeeFace > 0. && vQ.z > 0.) {
    vec2 q = (vQ.xy - uFace.xy) / uFace.z - uGaze * .07;
    if (abs(q.x) < 1. && abs(q.y) < 1.) {
      vec4 f = texture(uFaceTex, q * .5 + .5) * smoothstep(.02, .2, vM.z);
      vec3 shade = vec3(.55) + .5 * lit * uKey + .12 * amb;
      col = col * (1. - f.a) + pow(f.rgb / max(f.a, .001), vec3(2.2)) * f.a * min(shade, vec3(1.08));
      a = max(a, f.a);
      drawn = f.a;
    }
  }

  float rough = pow(1. - uGloss, 1.4) * .75 + .015;
  vec3 R = reflect(-V, N);
  float F = (.045 + .8 * pow(1. - nv, 4.5)) * mix(.2, 1., uGloss);
  vec3 env = room(R, rough);
  vec3 shine = env * F;
  if (uMetal > 0.) {
    vec3 m = env * mix(base, vec3(1), .15 * rim) * (.75 + .25 * sin(R.y * 7. + R.x * 3.)) * 1.05;
    m = mix(m * .55, m, smoothstep(-.4, .6, N.y)) + base * .06;
    col = mix(col, m, uMetal);
    shine *= 1. - uMetal;
    a = mix(a, 1., uMetal);
  }
  shine *= 1. - .8 * drawn;
  col += shine;
  a = clamp(max(a, dot(shine, vec3(.45))), 0., 1.);
  o = vec4(enc3(col / max(a, .001)) * a, a);
}`;
  /** 小東西：不會變形，只跟著移動、轉 */
  const ITEM_VS = `${HEAD}
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNor;
uniform mat4 uCam, uModel;
out vec3 vP, vN;
void main() {
  vec4 p = uModel * vec4(aPos, 1.);
  vP = p.xyz;
  vN = mat3(uModel) * aNor;
  gl_Position = uCam * p;
}`;
  const ITEM_FS = `${HEAD}${LIGHT}
in vec3 vP, vN;
out vec4 o;
uniform vec3 uEye, uColor;
uniform float uMetal, uGlow, uFlat;
void main() {
  vec3 N = normalize(vN);
  if (uFlat > 0.) N = normalize(cross(dFdx(vP), dFdy(vP)));
  vec3 V = normalize(uEye - vP);
  if (dot(N, V) < 0.) N = -N;
  float nv = clamp(dot(N, V), 0., 1.);
  float lit = clamp(dot(N, uKeyDir) * .6 + .4, 0., 1.);
  vec3 amb = mix(uGround, uSky, N.y * .5 + .5);
  vec3 c = uColor * (uKey * lit * .95 + amb * .7);
  vec3 env = room(reflect(-V, N), mix(.35, .1, uMetal));
  c = mix(c + env * (.04 + .4 * pow(1. - nv, 5.)), uColor * env * 1.2 + uColor * .12, uMetal * .85);
  c += uColor * uGlow * (.5 + .7 * nv);
  o = vec4(enc3(c), 1.);
}`;
  const CARD_FS = `${HEAD}
in vec3 vP, vN;
out vec4 o;
uniform sampler2D uTex;
uniform vec4 uRect;
void main() {
  o = texture(uTex, vN.xy);
  if (o.a < .02) discard;
}`;
  /** 圖片：aNor 拿來放貼圖座標 */
  const CARD_VS = `${HEAD}
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNor;
uniform mat4 uCam, uModel;
out vec3 vP, vN;
void main() {
  vec4 p = uModel * vec4(aPos, 1.);
  vP = p.xyz;
  vN = aNor;
  gl_Position = uCam * p;
}`;
  const BUBBLE_VS = `${HEAD}
layout(location = 0) in vec4 aBubble;
uniform mat4 uCam;
uniform float uScale;
void main() {
  gl_Position = uCam * vec4(aBubble.xyz, 1.);
  gl_PointSize = max(1.5, aBubble.w * uScale / gl_Position.w);
}`;
  const BUBBLE_FS = `${HEAD}
out vec4 o;
void main() {
  vec2 p = gl_PointCoord * 2. - 1.;
  float r = length(p);
  if (r > 1.) discard;
  float a = .05 + .5 * smoothstep(.62, .96, r) * smoothstep(1., .93, r);
  a = max(a, .8 * smoothstep(.22, .1, length(p - vec2(-.36, -.4))));
  a = max(a, .4 * smoothstep(.2, .1, length(p - vec2(.4, .44))));
  o = vec4(a);
}`;
  const QUAD_VS = `${HEAD}
layout(location = 0) in vec3 aPos;
out vec2 vU;
void main() { vU = aPos.xy * .5 + .5; gl_Position = vec4(aPos.xy, .99999, 1.); }`;
  const BACKDROP_FS = `${HEAD}
in vec2 vU;
out vec4 o;
uniform vec3 uA, uB;
void main() { o = vec4(mix(uB, uA, smoothstep(0., 1., vU.y)), 1.); }`;
  const FLOOR_VS = `${HEAD}
layout(location = 0) in vec3 aPos;
uniform mat4 uCam;
uniform float uWide;
out vec2 vU;
void main() { vU = aPos.xy * .5 + .5; gl_Position = uCam * vec4(aPos.x * uWide, 0., aPos.y * uWide, 1.); }`;
  const FLOOR_FS = `${HEAD}
in vec2 vU;
out vec4 o;
uniform sampler2D uTop;
uniform vec3 uTint;
uniform float uK, uClear;
void main() {
  float s = 0., n = 0.;
  for (int i = -3; i <= 3; i++) for (int j = -3; j <= 3; j++) {
    float w = exp(-float(i * i + j * j) * .14);
    s += texture(uTop, vU + vec2(i, j) * .0135).r * w;
    n += w;
  }
  s /= n;
  vec2 e = abs(vU - .5) * 2.;
  s *= smoothstep(1., .8, max(e.x, e.y));
  float a = clamp(s * uK, 0., 1.);
  vec3 c = uTint * (.12 + .6 * uClear * s);
  o = vec4(pow(c, vec3(1. / 2.2)) * a, a);
}`;
  const WIRE_FS = `${HEAD}
in vec3 vP, vN, vQ, vM;
out vec4 o;
uniform vec3 uColor;
void main() { o = vec4(uColor, 1.) * .8; }`;
  return {
    BODY_VS,
    BODY_FS,
    BACK_FS,
    TOP_FS,
    ITEM_VS,
    ITEM_FS,
    CARD_VS,
    CARD_FS,
    BUBBLE_VS,
    BUBBLE_FS,
    QUAD_VS,
    BACKDROP_FS,
    FLOOR_VS,
    FLOOR_FS,
    WIRE_FS,
  };
}
export type Shaders = ReturnType<typeof shaderKit>;
