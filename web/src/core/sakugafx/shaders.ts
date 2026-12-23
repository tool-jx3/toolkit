/**
 * 著色：把團塊、流體、圖形變成賽璐璐動畫的平塗色塊。
 * 做法參考 koukaniFX（852wa，Apache-2.0）的 fx-core.js，拆成小函式重寫。
 */
export const HEAD = `#version 300 es
precision highp float;
precision highp int;
uniform float uSeed;
`;
/** 固定的亂數與雜訊；period 是縱向幾格重複一次（0＝不重複） */
export const NOISE = `
float hash(ivec2 cell) {
  uvec2 q = uvec2(cell + ivec2(40000)) * uvec2(1597334673u, 3812015801u);
  uint n = (q.x ^ q.y ^ uint(int(uSeed) + 7) * 2798796415u) * 1597334673u;
  n ^= n >> 15; n *= 2246822519u; n ^= n >> 13;
  return float(n >> 8) / 16777216.0;
}
float slope(ivec2 cell, vec2 at, float period) {
  if (period > 0.0) { int m = int(period); cell.y = ((cell.y % m) + m) % m; }
  float a = hash(cell) * 6.28318;
  return dot(vec2(cos(a), sin(a)), at);
}
float noise(vec2 p, float period) {
  vec2 base = floor(p), f = p - base;
  ivec2 i = ivec2(base);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float low = mix(slope(i, f, period), slope(i + ivec2(1, 0), f - vec2(1, 0), period), u.x);
  float high = mix(slope(i + ivec2(0, 1), f - vec2(0, 1), period),
                   slope(i + ivec2(1, 1), f - vec2(1, 1), period), u.x);
  return mix(low, high, u.y) * 0.72 + 0.5;
}
float cloud(vec2 p, float period) {
  return noise(p, period) * 0.6 + noise(p * 2.0 + 17.0, period * 2.0) * 0.27
       + noise(p * 4.0 + 31.0, period * 4.0) * 0.13;
}
`;

/** 每顆團塊／水滴一個方塊 */
export const BLOB_VERT = `#version 300 es
layout(location = 0) in vec2 corner;
layout(location = 1) in vec4 box;    // 中心、半徑
layout(location = 2) in vec4 extra;  // 角度、深度、熱度或重量、散掉或年紀
layout(location = 3) in float seed;
uniform float uAspect;
out vec2 vLocal;
out vec2 vTurned;
flat out vec4 vExtra;
flat out float vSeed;
flat out float vRadius;
void main() {
  vec2 k = corner * 1.35;
  float c = cos(extra.x), s = sin(extra.x);
  mat2 turn = mat2(c, s, -s, c);
  vLocal = k;
  vTurned = turn * k;
  vExtra = extra;
  vSeed = seed;
  vRadius = min(box.z, box.w);
  gl_Position = vec4((box.xy + turn * (k * box.zw)) / vec2(uAspect, 1), 0, 1);
}`;
/** 團塊先存「面朝哪裡、多熱、散了多少」，前後用深度決定 */
export const LUMP_FRAG = `${HEAD}${NOISE}
uniform float uRough;
in vec2 vLocal;
in vec2 vTurned;
flat in vec4 vExtra;
flat in float vSeed;
flat in float vRadius;
out vec4 color;
void main() {
  float dent = (noise(vLocal * 1.5 + vSeed * 37.0, 0.0) - 0.5) * uRough * 0.7
             + (noise(vLocal * 3.4 + vSeed * 11.0, 0.0) - 0.5) * uRough * 0.18;
  float d = length(vLocal) + dent;
  if (d > 1.0) discard;
  float height = sqrt(1.0 - d * d);
  vec3 n = normalize(vec3(vTurned, height + 0.05));
  gl_FragDepth = clamp(0.5 - (vExtra.y + height * vRadius * 0.22) * 0.3, 0.0, 1.0);
  color = vec4(n.xy * 0.5 + 0.5, vExtra.z, vExtra.w);
}`;
/** 流體把每一滴的份量加起來，之後取等高線，靠近的就黏在一起 */
export const LIQUID_FRAG = `#version 300 es
precision highp float;
in vec2 vLocal;
in vec2 vTurned;
flat in vec4 vExtra;
flat in float vSeed;
flat in float vRadius;
out vec4 color;
void main() {
  float d = dot(vLocal, vLocal) / 1.8;
  if (d > 1.0) discard;
  float mass = (1.0 - d) * (1.0 - d) * vExtra.z;
  color = vec4(mass, mass * vExtra.w, 0, 0);
}`;
export const FULL_VERT = `#version 300 es
layout(location = 0) in vec2 corner;
out vec2 uv;
void main() { uv = corner * 0.5 + 0.5; gl_Position = vec4(corner, 0, 1); }`;

export const LUMP_SHADE = `${HEAD}${NOISE}
in vec2 uv;
out vec4 color;
uniform sampler2D uSource;
uniform float uAspect, uTime, uRough, uLine, uBurning;
uniform vec3 uTones[8];
uniform vec2 uLight;
/* 邊緣抖一點，不會是完美的圓 */
vec4 sampleAt(vec2 p) {
  float by = 0.012 + uRough * 0.045;
  vec2 q = p + by * 1.6 * vec2(noise(p * 5.0 + uTime * 1.3, 0.0) - 0.5,
                               noise(p * 5.0 + 40.0 - uTime * 1.1, 0.0) - 0.5);
  return texture(uSource, q / vec2(uAspect, 1) * 0.5 + 0.5);
}
/* 散掉時從雜訊低的地方開始破洞 */
float cover(vec2 p, vec4 g) {
  if (g.a > 0.985) return 0.0;
  if (g.a < 0.003) return 1.0;
  float n = cloud(p * vec2(3.2, 3.8) - vec2(0, uTime * 1.6), 0.0);
  return smoothstep(-0.012, 0.012, n - mix(0.1, 0.93, g.a));
}
void main() {
  vec2 p = (uv * 2.0 - 1.0) * vec2(uAspect, 1);
  vec4 g = sampleAt(p);
  float a = cover(p, g);
  if (a < 0.02) { color = vec4(0); return; }
  vec2 n = g.xy * 2.0 - 1.0;
  float up = sqrt(max(0.0, 1.0 - dot(n, n)));
  float lit = dot(vec3(n, up), normalize(vec3(-0.45, 0.72, 0.35)))
            + (cloud(p * 6.0, 0.0) - 0.5) * 0.4 * uRough;
  vec3 c;
  if (uBurning > 0.5) {
    float facing = dot(n, normalize(uLight - p + 1e-4));
    float heat = g.b * 1.1 + lit * 0.13 - facing * 0.05
               + (cloud(p * 3.4 + 9.0, 0.0) - 0.5) * 0.55;
    c = heat > 1.12 ? uTones[0] : heat > 0.86 ? uTones[1] : heat > 0.62 ? uTones[2]
      : heat > 0.42 ? uTones[3]
      : lit > 0.5 ? uTones[5] : lit > 0.02 ? uTones[6] : uTones[7];
  } else {
    c = lit > 0.86 ? uTones[0] : lit > 0.36 ? uTones[1] : lit > -0.12 ? uTones[2] : uTones[3];
  }
  if (uLine > 0.0) {
    float w = (0.0025 + uLine * 0.013) * (0.45 + 1.1 * noise(p * 4.0 + 3.0, 0.0));
    float inside = 1.0;
    for (int i = 0; i < 6; i++) {
      vec2 q = p + w * vec2(cos(float(i) * 1.0472), sin(float(i) * 1.0472));
      inside = min(inside, cover(q, sampleAt(q)));
    }
    c = mix(uTones[4], c, inside);
  }
  color = vec4(c * a, a);
}`;

export const LIQUID_SHADE = `${HEAD}${NOISE}
in vec2 uv;
out vec4 color;
uniform sampler2D uSource;
uniform float uAspect, uTime, uRough, uLine, uStyle, uPeriod, uBreakup;
uniform vec3 uTones[8];
const float EDGE = 0.3;
vec2 warp(vec2 p) {
  if (uStyle < 0.5) {
    /* 火：紋路往上流，越上面晃得越大 */
    float s = uTime * uPeriod;
    float by = (0.05 + uRough * 0.22) * smoothstep(-0.95, 0.3, p.y);
    float sway = noise(vec2(p.x * 2.6, p.y * 2.0 - s), uPeriod) - 0.5
               + (noise(vec2(p.x * 6.0, p.y * 4.0 - s * 2.0), uPeriod * 2.0) - 0.5) * 0.45;
    return p + by * vec2(sway, (noise(vec2(p.x * 3.0 + 50.0, p.y * 2.0 - s), uPeriod) - 0.5) * 0.8);
  }
  return p + (0.02 + uRough * 0.09) * 1.5 * vec2(cloud(p * 3.0 + uTime * 2.0, 0.0) - 0.5,
                                                 cloud(p * 3.0 + 60.0 - uTime * 2.0, 0.0) - 0.5);
}
vec4 massAt(vec2 p) { return texture(uSource, warp(p) / vec2(uAspect, 1) * 0.5 + 0.5); }
/* 份量扣掉被撕開的部分 */
float body(vec2 p) {
  vec4 g = massAt(p);
  float life = g.g / max(g.r, 1e-3);
  float n = uStyle < 0.5
    ? (cloud(vec2(p.x * 5.2, p.y * 2.0 - uTime * uPeriod), uPeriod) - 0.24) * 1.75
    : cloud(p * 4.0 - uTime * 1.5, 0.0);
  return g.r - life * n * (0.75 + uBreakup * 2.1) * min(1.0, g.r * 1.6) - uBreakup * 0.12 * n;
}
vec3 glowing(vec2 p, float over) {
  float drift = uStyle > 0.5 ? uTime * 4.0 : 0.0;
  float j = (noise(p * 7.0 + drift, 0.0) - 0.5) * 0.16;
  return over > 1.05 + j ? uTones[0] : over > 0.55 + j ? uTones[1] : over > 0.2 + j ? uTones[2] : uTones[3];
}
/* 水：亮邊、暗部、裡面的反光 */
vec3 watery(vec2 p, float over) {
  float e = 0.022;
  vec2 g = vec2(body(p + vec2(e, 0)) - body(p - vec2(e, 0)),
                body(p + vec2(0, e)) - body(p - vec2(0, e))) / (2.0 * e);
  float steep = length(g);
  float depth = over / max(steep, 0.6);
  float lit = dot(-g / max(steep, 0.001), normalize(vec2(-0.55, 0.8)));
  float n = cloud(vec2(p.x * 5.0, p.y * 2.6 + uTime * 2.0), 0.0);
  vec3 c = uTones[2];
  if (lit < -0.15 + (n - 0.5) * 1.4 && depth > 0.012) c = uTones[3];
  if (n > 0.58 && depth > 0.02) c = uTones[1];
  if (depth < 0.011 + 0.016 * n) c = lit > -0.35 ? uTones[0] : uTones[1];
  if (lit > 0.62 && depth > 0.028 && depth < 0.05 + 0.02 * n) c = uTones[0];
  return c;
}
void main() {
  vec2 p = (uv * 2.0 - 1.0) * vec2(uAspect, 1);
  if (massAt(p).r < 0.02) { color = vec4(0); return; }
  float over = body(p) - EDGE;
  float a = smoothstep(-0.012, 0.012, over + uLine * 0.09);
  if (a < 0.02) { color = vec4(0); return; }
  vec3 c = uStyle < 1.5 ? glowing(p, over) : watery(p, over);
  if (uLine > 0.0) c = mix(uTones[4], c, smoothstep(-0.012, 0.012, over));
  color = vec4(c * a, a);
}`;

export const INK_VERT = `#version 300 es
layout(location = 0) in vec4 spot;
layout(location = 1) in vec4 tint;
layout(location = 2) in vec2 wear;
uniform float uAspect;
out vec2 vAlong;
out vec4 vTint;
out vec2 vWear;
void main() {
  vAlong = spot.zw; vTint = tint; vWear = wear;
  gl_Position = vec4(spot.xy / vec2(uAspect, 1), 0, 1);
}`;
export const INK_FRAG = `${HEAD}${NOISE}
in vec2 vAlong;
in vec4 vTint;
in vec2 vWear;
out vec4 color;
void main() {
  if (vWear.x > 0.001) {
    float n = cloud(vec2(vAlong.x * 2.6 + vWear.y * 13.0, vAlong.y * 4.5 + vWear.y * 7.0), 0.0);
    if (n < mix(0.12, 0.9, vWear.x)) discard;
  }
  color = vec4(vTint.rgb * vTint.a, vTint.a);
}`;

/**
 * 場面轉換。每個像素算出「第幾個被蓋住」（0～1），再和進場、退場的進度比。
 * 邊緣的凹凸一定在 -1～1，進度走到底時才保證沒有縫。
 */
export const WIPE_FRAG = `${HEAD}${NOISE}
in vec2 uv;
out vec4 color;
uniform vec2 uWay;
uniform float uAspect, uTime, uEnter, uLeave, uRagged, uDetail, uBand, uAngle, uPhase, uSkin, uKey,
  uDensity, uLine, uFlat;
uniform vec3 uTones[8];
/* 順序、沿著邊緣的座標、那個座標幾格重複一次 */
vec3 orderAt(vec2 p, float way) {
  if (way < 3.5) {
    vec2 u = way < 0.5 ? vec2(1, 0) : way < 1.5 ? vec2(0, 1) : way < 2.5 ? vec2(0, -1) : vec2(0.78, 0.62);
    float c = cos(uAngle), s = sin(uAngle);
    u = vec2(u.x * c - u.y * s, u.x * s + u.y * c);
    return vec3(0.5 + 0.5 * dot(p, u) / (abs(u.x) * uAspect + abs(u.y)),
                dot(p, vec2(-u.y, u.x)) * uDetail, 0);
  }
  float r = length(p) / length(vec2(uAspect, 1)), a = atan(p.y, p.x), petals = floor(uDetail * 3.0);
  if (way < 5.5) return vec3(way < 4.5 ? r : 1.0 - r, (a / 6.28318 + 0.5) * petals, petals);
  if (way < 6.5) return vec3(1.0 - abs(p.x) / uAspect, p.y * uDetail, 0);
  if (way < 7.5)
    return vec3(0.45 * r + 0.55 * abs(fract(a / 6.28318 * 3.0 + r * 1.1 + uPhase) * 2.0 - 1.0),
                r * uDetail * 2.0, 0);
  if (way < 8.5)
    return vec3(0.5 + 0.5 * clamp(0.6 * sin(p.x * 3.1 + 1.3 * sin(p.y * 2.3) + uPhase * 6.0)
                                + 0.6 * sin(p.y * 3.7 + 1.1 * sin(p.x * 1.9) + uPhase * 10.0), -1.0, 1.0),
                (p.x * 0.6 + p.y) * uDetail, 0);
  float s = 0.5 + 0.5 * p.x / uAspect;
  return vec3(mod(floor((p.y * 0.5 + 0.5) * 4.999), 2.0) > 0.5 ? s : 1.0 - s, p.y * uDetail, 0);
}
float zigzag(float v, float period, float key) {
  float i = floor(v), f = v - i, j = i + 1.0;
  if (period > 0.0) { i = mod(i, period); j = mod(j, period); }
  return mix(hash(ivec2(int(i), int(key))), hash(ivec2(int(j), int(key))), f);
}
/* 邊緣的形狀：火舌、浪頭、墨滴、閃電、刀痕、雲 */
float rim(vec3 q, vec2 p, float z) {
  float n;
  if (uSkin < 0.5)
    n = (cloud(vec2(q.x * 2.4 - uTime * 7.0 + z, q.y), q.z) - 0.5) * 3.2
      - 0.35 * (noise(vec2(q.x * 7.0 - uTime * 16.0, q.y * 2.0), q.z * 2.0) - 0.5);
  else if (uSkin < 1.5)
    n = (noise(vec2(uTime * 3.0 + z, q.z > 0.0 ? q.y : q.y * 0.5), q.z) - 0.5) * 2.6
      + (noise(vec2(q.x * 4.0 - uTime * 4.0, q.y * 2.0), q.z * 2.0) - 0.5) * 0.9;
  else if (uSkin < 2.5)
    n = (noise(p * 1.7 + z, 0.0) - 0.5) * 1.6
      - smoothstep(0.52, 0.72, noise(vec2(z + uTime * 0.8, q.y), q.z)) * 1.1 + 0.35;
  else if (uSkin < 3.5)
    n = (zigzag(q.z > 0.0 ? q.y : q.y * 1.2, q.z, uKey + z) - 0.5) * 1.5
      + (zigzag(q.y * 3.0, q.z * 3.0, uKey * 3.0 + z + 50.0) - 0.5) * 0.8;
  else if (uSkin < 4.5) {
    float j = floor(q.y), f = q.y - j;
    if (q.z > 0.0) j = mod(j, q.z);
    n = hash(ivec2(int(j), int(z))) * 1.3 - 1.0 + pow(abs(f - 0.5) * 2.0, 0.8) * 0.9;
  } else n = (noise(p * 3.2 + uTime * 1.5 + z, 0.0) - 0.5) * 2.4;
  return clamp(n, -1.0, 1.0);
}
bool round_(float way) { return way > 3.5 && way < 8.5 && (way < 5.5 || way > 6.5); }
/* 飛離邊緣的火星與水滴 */
float specks(vec2 p) {
  float grid = 5.5 + uDetail * 0.5, best = 0.0;
  vec2 c = floor(p * grid);
  for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) {
    vec2 i = c + vec2(x, y);
    ivec2 k = ivec2(i);
    float h = hash(k + 300);
    if (hash(k + 900) > 0.25 + uDensity * 0.6) continue;
    vec2 m = (i + 0.25 + 0.5 * vec2(hash(k + 500), hash(k + 700))) / grid;
    float a = uEnter - clamp(orderAt(m, uWay.x).x, 0.0, 1.0) + uRagged + 0.12 * h;
    float b = clamp(orderAt(m, uWay.y).x, 0.0, 1.0) - uLeave + uRagged + 0.12 * h;
    float r = (0.08 + 0.34 * h * h) / grid * smoothstep(0.0, 0.08, min(a, b));
    vec2 v = p - m;
    if (uSkin < 0.5) v.y *= 0.6;
    if (r > 0.0005) best = max(best, smoothstep(r, r * 0.8, length(v)));
  }
  return best;
}
/* 煙：疊圓形的雲塊，最前面的那塊加月牙形的影子；a 是不透明度 */
vec4 puffs(vec2 p) {
  float grid = uDetail * 0.42, top = -1.0;
  vec4 best = vec4(uTones[6], 0.0);
  vec2 drift = vec2(0, (uTime - 0.42) * 0.35), v = p - drift, c = floor(v * grid);
  float wobble = 1.0 + (noise(v * grid * 1.7, 0.0) - 0.5) * 0.26;
  for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) {
    vec2 i = c + vec2(x, y);
    ivec2 k = ivec2(i);
    float h = hash(k + 300);
    vec2 m = (i + 0.15 + 0.7 * vec2(hash(k + 500), hash(k + 700))) / grid;
    float a = uEnter + 0.34 - clamp(orderAt(m + drift, uWay.x).x, 0.0, 1.0);
    float b = clamp(orderAt(m + drift, uWay.y).x, 0.0, 1.0) - uLeave + 0.34 + 0.14 * (h - 0.5);
    float r = (0.56 + 0.44 * h) / grid * smoothstep(0.0, 0.24, a) * smoothstep(0.0, 0.3, b);
    if (r < 0.004) continue;
    vec2 e = (v - m) / r;
    float l = length(e) * wobble, soft = 2.0 * fwidth(v.x) / r;
    if (l > 1.0 + soft) continue;
    best.a = max(best.a, 1.0 - smoothstep(1.0 - soft, 1.0, l));
    float order = hash(k + 1100);
    if (order < top || l > 1.0) continue;
    top = order;
    best.rgb = l > 1.0 - uLine * 0.05 / (r * grid) ? uTones[4]
      : length(e - vec2(-0.24, 0.32)) * wobble < 0.88 ? uTones[5]
      : length(e - vec2(-0.09, 0.13)) * wobble < 0.94 ? uTones[6] : uTones[7];
  }
  return best;
}
/* 蓋住的裡面怎麼上色；x 是離邊緣多遠 */
vec3 inside(vec2 p, vec3 e, float x, bool rounded) {
  float b = uBand * 0.06, n = cloud(p * 1.35 + uTime * 0.6, 0.0);
  if (uSkin < 0.5) {
    vec2 g = p * 1.5 + uPhase + 1.3 * vec2(noise(p * 1.3 + uTime * 3.0, 0.0), noise(p * 1.3 - uTime * 3.0 + 7.0, 0.0));
    float f = rounded ? cloud(g, 0.0) : cloud(vec2(e.x * 2.2 - uTime * 7.0, e.y * 0.38), 0.0);
    float j = (f - 0.5) * 0.12;
    return x < b * 0.6 + j ? uTones[3] : x < b * 1.9 + j ? uTones[2]
      : f > 0.56 ? uTones[0] : f > 0.4 ? uTones[1] : uTones[2];
  }
  if (uSkin < 1.5) {
    float vein = abs(cloud(p * 1.25 + vec2(uTime * 1.5, -uTime) + 0.5 * n, 0.0) - 0.5);
    return x < b * 0.45 * (0.5 + n) ? uTones[0] : x < b * 1.1 ? uTones[1] : x < b * 1.5 ? uTones[3]
      : vein < 0.012 + 0.02 * (n - 0.3) ? uTones[0] : vein < 0.05 ? uTones[1]
      : n < 0.44 ? uTones[3] : uTones[2];
  }
  if (uSkin < 2.5) {
    if (x > b * 0.45 && x < b * 0.45 + 0.012 * (n - 0.35) * 4.0) return uTones[1];
    return n > 0.56 ? uTones[3] : uTones[4];
  }
  if (uSkin < 3.5) {
    float h = abs(zigzag(p.x * 3.0 + uKey * 5.0, 0.0, uKey + 7.0) * 0.7 - 0.35 - p.y * 0.5 + 0.35 * sin(uKey * 2.1));
    float v = abs(zigzag(p.y * 3.0 + uKey * 3.0, 0.0, uKey + 27.0) * 0.8 - 0.4 - p.x * 0.4 + 0.5 * sin(uKey * 1.3));
    float d = min(h, v);
    return x < b * 0.35 ? uTones[0] : x < b * 0.7 ? uTones[1] : x < b * 1.2 ? uTones[2]
      : d < 0.006 ? uTones[0] : d < 0.016 ? uTones[1] : d < 0.034 ? uTones[3] : uTones[4];
  }
  float g = noise(vec2(e.x * 1.5 - uTime * 3.0, e.y * 5.0), e.z * 5.0);
  return x < b * 0.4 ? uTones[3] : x < b ? uTones[2] : x < b * 1.8 || g > 0.7 ? uTones[1] : uTones[0];
}
void main() {
  vec2 p = (uv * 2.0 - 1.0) * vec2(uAspect, 1);
  vec3 q = orderAt(p, uWay.x), r = orderAt(p, uWay.y);
  q.x = clamp(q.x, 0.0, 1.0);
  r.x = clamp(r.x, 0.0, 1.0);
  /* 退場不只往一個方向退，中間也會破洞 */
  if (uSkin < 3.5) r.x = mix(r.x, clamp((cloud(p * 1.5 + uPhase, 0.0) - 0.3) * 2.5, 0.0, 1.0), 0.27);
  float dIn = uEnter - q.x - uRagged * rim(q, p, 3.0);
  float dOut = r.x - uLeave + uRagged * rim(r, p, 9.0);
  float d = min(dIn, dOut);
  float loose = uSkin < 2.5 && d < 0.02 ? specks(p) : 0.0;
  bool smoke = uSkin > 4.5;
  vec4 puff = smoke ? puffs(p) : vec4(0);
  float soft = min(fwidth(d), 0.012) + 1e-5;
  float a = max(smoothstep(0.0, soft, d), max(loose, puff.a));
  if (a < 0.01) { color = vec4(0); return; }
  float outline = uLine * 0.03;
  vec3 c = smoke ? puff.rgb
    : inside(p, dIn < dOut ? q : r, max(d, 0.0) - outline, round_(uWay.x) || round_(uWay.y));
  if (uLine > 0.0 && d < outline && loose < 0.5 && !smoke) c = uTones[4];
  if (loose > 0.5 && d <= soft) c = uSkin < 0.5 ? uTones[2] : uSkin < 1.5 ? uTones[1] : uTones[4];
  if (uFlat > 0.5) c = vec3(d > outline * 0.6 + 0.012 || loose > 0.5 || smoke ? 1.0 : 0.0);
  color = vec4(c * a, a);
}`;

export const BLUR_FRAG = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D uSource;
uniform vec2 uStep;
uniform float uBrightOnly;
void main() {
  vec4 sum = vec4(0);
  float total = 0.0;
  for (int i = -7; i <= 7; i++) {
    float k = exp(-float(i * i) / 18.0);
    vec4 c = texture(uSource, uv + uStep * float(i));
    if (uBrightOnly > 0.5) c *= smoothstep(0.45, 0.95, max(c.r, max(c.g, c.b)));
    sum += c * k;
    total += k;
  }
  color = sum / total;
}`;
/** 縮小、加光暈、兩色、衝擊格（1＝白底黑、2＝反過來） */
export const POST_FRAG = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D uSource, uGlowMap;
uniform vec2 uPixel, uShake;
uniform float uGlow, uImpact, uTwoTone, uFill;
uniform vec3 uInk, uFront, uBack;
void main() {
  vec2 u = uv + uShake;
  vec4 c = (texture(uSource, u + uPixel * vec2(0.5, 0.5)) + texture(uSource, u + uPixel * vec2(-0.5, 0.5))
          + texture(uSource, u + uPixel * vec2(0.5, -0.5)) + texture(uSource, u - uPixel * 0.5)) * 0.25;
  if (uTwoTone > 0.5) {
    float k = smoothstep(0.3, 0.7, c.r);
    if (uImpact > 0.5 && uImpact < 1.5) k = 1.0 - k;
    color = uFill > 0.5 ? vec4(mix(uBack, uFront, k), 1) : vec4(uFront * k, k);
    return;
  }
  if (uImpact > 0.5) {
    float s = smoothstep(0.42, 0.5, dot(c.rgb, vec3(0.35, 0.5, 0.15)));
    if (uImpact > 1.5) s = 1.0 - s;
    color = vec4(mix(uInk, vec3(1), s), 1);
    return;
  }
  vec3 b = texture(uGlowMap, u).rgb * uGlow;
  float a = max(c.a, min(1.0, max(b.r, max(b.g, b.b))));
  color = vec4(min(c.rgb + b * (1.0 - c.rgb * 0.75), vec3(a)), a);
}`;
