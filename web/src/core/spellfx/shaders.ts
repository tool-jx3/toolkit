/** 顯示卡上的程式：位置、雜訊、每一種東西的畫法、最後的光暈與色調 */

/** 所有頂點都要的鏡頭 */
const CAMERA = `
uniform vec3 right, up, eye, at;
uniform float span, aspect, perspective;
uniform vec2 shift;
vec4 project(vec3 p) {
  p -= at;
  float w = 1.0 - dot(p, eye) * perspective / span;
  float d = perspective > 0.0 ? 0.94 * w - 0.12 : -dot(p, eye) * 0.0001;
  return vec4(2.0 * vec2(dot(p, right) / aspect, dot(p, up)) / span + vec2(shift.x / aspect, shift.y) * w, d, w);
}`;
const HEAD = `#version 300 es
precision highp float;
precision highp sampler3D;
`;
const NOISE = `
float sq(float a) { return a * a; }
float sat(float a) { return clamp(a, 0.0, 1.0); }
float ramp(float a, float b, float x) { float t = sat((x - a) / (b - a)); return t * t * (3.0 - 2.0 * t); }
float hash2(float x, float y) {
  float a = fract(x * 0.1031), b = fract(y * 0.1030), c = fract(x * 0.0973);
  float d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
  return fract((a + b + 2.0 * d) * (c + d));
}
float noise2(float u, float v) {
  float x = floor(u), y = floor(v);
  float a = ramp(0.0, 1.0, u - x), b = ramp(0.0, 1.0, v - y);
  return mix(mix(hash2(x, y), hash2(x + 1.0, y), a), mix(hash2(x, y + 1.0), hash2(x + 1.0, y + 1.0), a), b);
}
float cloud2(float x, float y) {
  float n = 0.0, k = 0.51;
  for (int i = 0; i < 5; i++) {
    n += k * noise2(x, y);
    float b = x * 1.64 + y * 1.26;
    y = y * 1.64 - x * 1.26 + 6.2;
    x = b + 7.7;
    k *= 0.51;
  }
  return n;
}`;

/* ---------- 四邊形 ---------- */
export const QUAD_VERT = `${HEAD}
layout(location=0) in vec3 pos;
layout(location=1) in vec2 uv;
layout(location=2) in vec3 rgb;
layout(location=3) in vec3 info;
${CAMERA}
uniform float gain;
out vec2 tex;
out vec3 tint, world;
out float energy;
flat out float kind, phase;
void main() {
  gl_Position = project(pos);
  tex = uv; tint = rgb; world = pos - at;
  energy = info.x * gain; kind = info.y; phase = info.z;
}`;
const INK = `${HEAD}
in vec2 tex;
in vec3 tint, world;
in float energy;
flat in float kind, phase;
out vec4 result;
${NOISE}`;

/** 粒子：0～3 一點（圓、十字星、霧、菱形），4～7 拖尾，8 花瓣，9 閃電 */
export const SPARK_FRAG = `${INK}
vec3 petal() {
  float x = tex.x - 0.16 * (1.0 - tex.y * tex.y);
  float y = tex.y + 0.18 * ramp(0.35, 0.79, tex.y) / (1.0 + sq(9.0 * x));
  float side = x / (0.62 + 0.21 * y);
  float edge = side * side + sq(y * 1.14);
  float mid = 1.0 / (1.0 + sq(26.0 * x));
  float vein = sq(cos(15.0 * (y - 0.56 * abs(x))));
  float rim = ramp(0.25, 0.84, edge);
  float e = energy * (1.0 - ramp(0.68, 1.0, edge)) * (0.56 + 0.27 * y + 0.33 * rim + 0.13 * mid + 0.11 * vein);
  return e * tint * vec3(1.0, 0.82 + 0.42 * rim, 0.96 + 0.16 * mid);
}
vec3 bolt() {
  float u = tex.x, v = tex.y;
  float fork = 1.0 - ramp(0.48, 0.92, v);
  float d = u - (0.16 + 0.6 * fork) * (cloud2(v * 24.0, 438.1 + phase * 29.0) - 0.5);
  float line = 1.0 / (1.0 + sq(d * 12.8 / (0.56 + 0.44 * ramp(0.0, 0.32, v))));
  float halo = 0.109 / (1.0 + sq(d * 2.64));
  float e = energy * ramp(0.0, 0.15, v) * (1.0 - ramp(0.65, 0.99, abs(u))) * (0.95 * line + halo);
  return e * (tint + 0.082 * line * max(tint.r, max(tint.g, tint.b)));
}
void main() {
  if (kind > 8.5) { result = vec4(bolt(), 0.0); return; }
  if (kind > 7.5) { result = vec4(petal(), 0.0); return; }
  vec2 q = abs(tex);
  float shape = mod(kind, 4.0);
  bool tail = kind > 3.5;
  float r = tail ? q.x : length(q);
  float e = exp2(-9.0 * r * r);
  if (shape > 2.5) e = 1.0 - smoothstep(0.55, 0.95, 1.6 * q.x + q.y);
  else if (shape > 1.5) e = exp2(-5.0 * r * r) * (1.0 - smoothstep(0.65, 1.0, r));
  else if (shape > 0.5) e = exp2(-42.0 * r * r) + 0.6 * exp2(-62.0 * min(q.x, q.y)) * (1.0 - smoothstep(0.0, 1.0, length(q)));
  else e += 0.7 * exp2(-55.0 * r * r);
  if (tail) e *= (1.0 - q.y) * smoothstep(0.0, 0.055, q.y);
  result = vec4(tint * e * energy, 0.0);
}`;

/** 光束與刀光（編號見 ribbons.ts） */
export const RIBBON_FRAG = `${INK}
const float TAU = 6.2831853;
void main() {
  float u = tex.x, v = tex.y, t = phase, glow = 0.0, hot = 0.0;
  if (kind < 3.5) {
    float x = abs(u);
    float peak = 1.0 / (1.0 + sq(19.0 * x));
    float edge = 1.0 - ramp(0.58, 1.0, x);
    float halo = edge / (1.0 + sq(4.5 * x));
    float flow = sin(TAU * (4.0 * v - 6.0 * t));
    float packet = sq(sq(0.5 + 0.5 * flow));
    if (kind < 0.5) {
      glow = 2.2 * peak + 0.18 * halo;
      hot = sq(peak) * (0.75 + 0.25 * packet);
    } else if (kind < 1.5) {
      glow = (1.25 * peak + 0.19 * halo) * (1.0 + 0.85 * packet);
      hot = 0.62 * sq(peak);
    } else if (kind < 2.5) {
      float mist = noise2(12.0 * v - 10.0 * t, 5.7 * u + 2.4 * t);
      float field = 1.0 / (1.0 + sq(8.0 * u + 0.66 * (mist - 0.5)));
      glow = (1.6 * field + 0.32 * halo) * (0.52 + 1.6 * mist);
      hot = sq(field) * (0.48 + 0.52 * packet);
    } else {
      float gap = ramp(-0.78, -0.06, flow);
      float rim = 1.0 / (1.0 + sq(68.0 * (x - 0.15)));
      glow = 0.27 * peak + 0.09 * halo + gap * (peak + 0.59 * rim) + 1.32 * packet * halo;
      hot = packet * sq(peak);
    }
    float tip = ramp(0.0, 0.013 + 0.15 * x, min(v, 1.0 - v));
    glow *= edge * tip;
    hot *= tip;
  } else if (kind < 7.5) {
    float a = TAU * (u - 2.0 * t);
    float wave = sin(TAU * (3.0 * v - 5.0 * t));
    float pulse = 0.5 + 0.5 * wave;
    float ribs = 1.0 / (1.0 + sq(9.0 * sin(a + 0.18 * wave)));
    if (kind < 4.5) glow = 0.43 * ribs + 0.04 * sq(pulse);
    else if (kind < 5.5) glow = (1.04 * ribs + 0.18 / (1.0 + sq(6.0 * sin(3.0 * a + wave + TAU * v)))) * (0.58 + 0.68 * pulse);
    else if (kind < 6.5) {
      float w = noise2(2.0 * cos(a) + 9.0 * v - 5.0 * t, 2.0 * sin(a) - t);
      glow = 0.34 * sq(w) + 0.78 * w / (1.0 + sq(6.0 * sin(4.0 * a + 6.0 * w + wave)));
    } else {
      float band = sin(TAU * (4.0 * v - 6.0 * t));
      glow = (0.08 + 0.81 * ribs) * ramp(-0.3, 0.3, band) + 0.29 * sq(sq(0.5 + 0.5 * band));
    }
  } else if (kind < 8.5) {
    float r2 = u * u + v * v;
    float core = 1.0 / (1.0 + 96.0 * r2);
    float rays = 1.0 / (1.0 + sq(91.0 * v) + 6.0 * u * u) + 0.46 / (1.0 + sq(88.0 * u) + 17.0 * v * v);
    glow = (1.55 * core + 0.81 * rays + 0.12 / (1.0 + 9.0 * r2)) * (1.0 - ramp(0.46, 1.0, r2));
    hot = sq(core);
  } else if (kind < 9.5) {
    float r = length(tex);
    float orbit = u * cos(TAU * 3.0 * t) + v * sin(TAU * 3.0 * t);
    glow = ((0.28 + 1.21 * sq(orbit)) / (1.0 + sq(36.0 * (r - 0.74))) + 0.33 / (1.0 + sq(47.0 * (r - 0.88)))) * (1.0 - ramp(0.93, 1.0, r));
  } else if (kind < 10.5) {
    glow = sq(1.0 - v) / (1.0 + sq(3.4 * u));
    hot = 0.37 * sq(glow);
  } else {
    float edge = ramp(0.0, 0.18, u) * (1.0 - ramp(0.94, 1.0, u));
    float glint = 1.0 / (1.0 + sq(65.0 * (u - 0.966)));
    float grain = sq(sq(0.5 + 0.5 * sin(TAU * (6.0 * u + 0.11 * sin(11.0 * v + TAU * t) - v))));
    float cut = 1.0 / (1.0 + sq(56.0 * v));
    float tail = sq(1.0 - v);
    glow = ((0.17 + 0.38 * grain + 0.78 * cut) * u * edge + 1.07 * glint) * tail;
    hot = 0.49 * cut * edge + 0.25 * glint * tail;
  }
  result = vec4(energy * (tint * glow + hot), 0.0);
}`;

/** 0 立體冰柱、1 平的冰、2 火球 */
export const GROWTH_FRAG = `${INK}
vec4 crystal(float u, float v) {
  float h = 0.5 + 0.5 * v;
  float rim = 1.0 - ramp(0.0, 0.11, 1.0 - abs(u));
  float deep = noise2(2.1 * u, 5.2 * v + tint.b * 12.0);
  float seam = abs(u * 0.39 + v * 2.2 + deep * 0.72);
  float vein = 0.24 / (1.0 + sq(38.0 * (fract(seam) - 0.52)));
  float gleam = ramp(0.69, 0.93, noise2(11.0 * u + 5.2 * v, 14.0 * v - 1.2 * u)) * ramp(0.43, 0.72, deep);
  float body = 0.16 + 0.23 * h + 0.24 * deep + 0.31 * h * h * h;
  float cut = rim * 0.61 + vein + 0.46 * gleam;
  float e = energy * ramp(0.0, 0.2, h);
  return vec4(e * (tint * body + vec3(0.62, 0.88, 1.0) * cut + vec3(0.0, 0.0, 0.13 * tint.b)), 0.49 * ramp(0.0, 0.68, e));
}
vec4 ice(float u, float v) {
  float k = v * 0.5 + 0.5;
  float edge = min(0.68 + 0.28 * k, (1.0 - k) * 3.6) - abs(u);
  float seam = abs(u + 0.17 - 0.29 * k);
  float n = cloud2(4.0 * u + tint.r * 6.0, 6.0 * v + tint.g * 3.0);
  float a = ramp(0.0, 0.04, edge) * ramp(0.0, 0.13, k);
  float light = 0.05 + 0.34 * ramp(-0.14, -0.13, u - k * 0.29) + 0.33 * ramp(0.64, 0.65, k - 0.13 * u);
  light += 0.7 * ((1.0 - ramp(0.0, 0.045, edge)) + 0.36 * (1.0 - ramp(0.0, 0.04, seam))) + sq(n) * 0.56 + 0.65 * k * k * k;
  return vec4(energy * a * light * tint, a * 0.81);
}
vec4 fire(float u, float v) {
  float d2 = u * u + v * v, t = phase;
  if (d2 > 1.0) return vec4(0.0);
  float x = u * 2.34 + 5.51 * tint.r, y = v * 2.34 - t * 2.48 + 8.0 * tint.b;
  float a = cloud2(x + t, y + 0.7 * t);
  float b = cloud2(x * 0.82 - 3.1, y * 1.06 + a * 1.92);
  float f = cloud2(x * 1.62 + 1.89 * b, y * 1.82 + a * 1.6);
  float thick = 0.74 - d2 + 0.79 * (a - 0.5) + 0.54 * (f - 0.5);
  float cover = ramp(-0.02, 0.39, thick) * (1.0 - ramp(0.53, 0.99, d2)) * ramp(0.0, 0.075, t) * (1.0 - ramp(0.55, 1.0, t));
  float h = sq(sat(f * 0.86 + 0.65 * b + 0.24 * thick + 0.25 - 2.08 * t));
  float ash = 0.009 + 0.039 * a + 0.031 * b;
  vec3 flare = h * h * energy * tint * vec3(2.4, 0.18 + 1.17 * h, 0.085 + 0.64 * h * h);
  return vec4(cover * (ash + flare), cover * 0.95);
}
void main() {
  result = energy <= 0.0 ? vec4(0.0) : kind < 0.5 ? crystal(tex.x, tex.y) : kind < 1.5 ? ice(tex.x, tex.y) : fire(tex.x, tex.y);
}`;

/** 0 黑洞、1 地上的裂痕 */
export const MARK_FRAG = `${INK}
uniform float slope;
float band(float x, float y, float time, float seed) {
  float r = sqrt(0.01 + x * x + y * y);
  float spin = seed + time * 3.15 / (0.48 + r) + r * 1.84;
  float a = cos(spin), b = sin(spin), k = 1.0 / sqrt(0.53 + r * r);
  float p = (x * a - y * b) * k, q = (x * b + y * a) * k;
  float w = cloud2(p * 2.1 + r * 1.7 + seed, q * 2.1 - time * 0.36);
  float s = r + 0.37 * (w - 0.5) + 0.124 * q;
  float body = cloud2(s * 3.6 + q, p * 1.8 + seed);
  float ripple = noise2(s * 13.0 + q * 3.6, p * 2.0 + seed + body);
  float thread = cloud2(s * 22.0 + q * 2.6 + 0.68 * body, p * 2.6 + seed + time * 0.25);
  float braid = 0.5 + 0.5 * sin(s * 73.0 + q * 9.0 + thread * 4.0);
  float strands = sq(thread) * (0.56 + 1.52 * ripple) + 0.13 * braid * braid;
  return ramp(0.87, 1.44, r) * 0.98 * (1.0 - ramp(1.61, 3.94, r)) * (0.23 + sq(w) * 2.6) * (0.19 + sq(body) * 1.83 + strands);
}
vec4 hole(float u, float v) {
  float x = 3.95 * u, y = 3.95 * v, d = length(vec2(x, y)), t = phase;
  float shadow = 1.0 - ramp(0.993, 1.008, d);
  float bend = 1.0 / (1.0 + 0.48 * x * x);
  float swirl = t * 4.31 + 2.65 * t * t * t * t;
  float w = cloud2(x * 0.82 + swirl * 0.48, y * 1.55 + 0.29 * swirl) - 0.5;
  float top = y - 1.01 * bend + 0.19 * w - 0.06 * x;
  float low = y + 0.444 * bend + 0.185 * w + 0.072 * x;
  float back = band(x, top * 3.34, swirl, 7.67) * (1.0 - shadow) * ramp(-0.24, 0.31, top);
  float front = band(x, low * 3.33, swirl, 1.11) * (1.0 - ramp(-0.24, 0.32, low));
  float halo = 1.0 / (1.0 + sq((d - 1.079) * 6.1));
  float fog = cloud2(x * 2.42 + swirl * 0.25, y * 5.42 + w * 2.34);
  float flow = back * (0.82 - 0.10 * x) + front * (0.86 + 0.134 * x);
  float above = ramp(0.26, 0.95, slope);
  if (above > 0.0) flow = mix(flow, band(x, y / max(0.26, slope), swirl, 1.11) * (1.0 - shadow), above);
  float core = 1.0 - ramp(1.05, 2.98, d);
  float hot = ramp(-1.7, 1.47, x) * core;
  float rim = 1.0 / (1.0 + sq((d - 1.0) * 157.0));
  float lum = energy * ((flow * (0.43 + 0.75 * core + 0.77 * hot) + 0.48 * halo * fog) * (0.64 + 0.67 * fog)
    + rim * (1.02 + 0.53 * hot) + 0.20 / (1.0 + sq((d - 1.031) * 71.0)));
  float white = sat(lum * 0.5 + 0.18 * hot);
  vec3 c = mix(tint, vec3(1.0, 0.23 + 0.39 * hot, 0.28 + 0.24 * hot), core);
  return vec4(lum * (c + white * vec3(0.34, 0.49, 0.30)), shadow);
}
void main() {
  float u = tex.x, v = tex.y, d2 = u * u + v * v;
  if (d2 > 1.0) { result = vec4(0.0); return; }
  if (kind < 0.5) { result = hole(u, v); return; }
  float a = cloud2(2.4 * u, 2.4 * v);
  float n = cloud2(5.0 * u + phase, 5.0 * v + a);
  float crack = (1.0 - ramp(0.0, 0.021, abs(n - 0.47))) * (1.0 - ramp(0.1, 0.62, d2));
  result = vec4(tint * energy * sq(1.0 - d2) * (0.09 + 0.52 * a * n + 2.08 * crack), 0.0);
}`;

/* ---------- 曲面 ---------- */
/**
 * 一張極座標的網（角度、離中心多遠、哪一面）→ 球殼、花瓣或平面。
 * 法線用前後左右各移一點點的差算出來，形狀怎麼改都對。
 */
export const SHEET_VERT = `${HEAD}
layout(location=0) in vec3 grid;
${CAMERA}
uniform vec3 center, axisX, axisY, axisZ;
uniform int form;      /* 0 球殼、1 花瓣、2 平面 */
uniform bool wave, veil;
uniform float depth, phase, spin;
out vec2 tex;
out float lift, facing;
const float TAU = 6.2831853;
vec3 shape(float a, float f, float side) {
  float r, h, turn = a + spin;
  if (form == 1) {
    float w = cos(3.0 * (a + 0.5 * f) + phase + 0.18 * sin(6.0 * f + phase) + side * 0.58);
    float k = clamp(f * 3.4, 0.0, 1.0);
    float tilt = depth * (0.55 + 0.62 * w + 0.06 * f) * (0.23 + 0.77 * k * k * (3.0 - 2.0 * k));
    h = side * f * sin(tilt);
    r = f * cos(tilt);
    turn += side * (0.04 + 0.22 * f);
  } else {
    float b = TAU * 0.25 * f;
    r = sin(b);
    h = side * depth * cos(b);
  }
  if (wave && form == 0) h += depth * r * r * (0.23 * sin(3.0 * a + phase) + 0.12 * cos(5.0 * a - phase));
  return vec3(r * cos(turn), r * sin(turn), h);
}
vec3 place(vec3 p) { return axisX * p.x + axisY * p.y + axisZ * p.z; }
void main() {
  float a = grid.x * TAU, f = grid.y, side = grid.z;
  vec3 p, n;
  if (form == 2) {
    p = vec3(mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * grid.xy, 0.0);
    tex = grid.xy;
    n = cross(axisX, axisY);
  } else {
    float g = clamp(f, 0.004, 0.996), e = 0.002;
    p = shape(a, f, side);
    vec3 da = place(shape(a + e, g, side) - shape(a - e, g, side));
    vec3 df = place(shape(a, g + e, side) - shape(a, g - e, side));
    n = cross(da, df);
    float r = form == 1 ? f : sin(TAU * 0.25 * f);
    tex = r * vec2(cos(a), sin(a));
  }
  vec3 at3 = center + place(p);
  float len = length(n);
  vec3 toEye = perspective > 0.0 ? normalize(eye * span / perspective - (at3 - at)) : eye;
  facing = len > 1e-9 ? dot(n / len, toEye) : 1.0;
  lift = p.z;
  gl_Position = project(at3);
}`;
const PATTERN_LIB = `${NOISE}
float hold(float a) { return clamp(a, -100000.0, 100000.0); }
float pSafe(float a) { return abs(a) < 0.00001 ? 0.00001 : a; }
float pDiv(float a, float b) { return a / pSafe(b); }
float pMod(float a, float b) { b = pSafe(b); return a - b * floor(a / b); }
float pSqrt(float a) { return sqrt(max(0.0, a)); }
float pLog(float a) { return log(max(0.00001, a)); }
float pExp(float a) { return exp(clamp(a, -20.0, 11.5)); }
float pTanh(float a) { return tanh(clamp(a, -10.0, 10.0)); }
float pPow(float a, float b) { return pExp(pLog(a) * b); }
float pAtan(float a, float b) { return atan(a, abs(b) < 0.000001 ? 0.000001 : b); }
float pLength(float a, float b) { return sqrt(a * a + b * b); }
float pSmooth(float a, float b, float x) { return abs(b - a) < 0.00001 ? step(a, x) : ramp(a, b, x); }
float pClamp(float a, float lo, float hi) { return min(max(a, lo), hi); }
`;
export const sheetFrag = (body: string) => `${HEAD}
in vec2 tex;
in float lift, facing;
uniform vec3 tint;
uniform float energy, time;
uniform bool both;
out vec4 result;
${PATTERN_LIB}
vec4 pattern(float i_x, float i_y, float i_z, float i_t, float i_red, float i_green, float i_blue, float i_facing) {
  float i_pi = 3.14159265359, i_tau = 6.28318530718, i_r = length(vec2(i_x, i_y)), i_a = pAtan(i_y, i_x);
${body}
}
void main() {
  vec4 c = pattern(tex.x, tex.y, lift, time, tint.r, tint.g, tint.b, abs(facing));
  result = vec4(clamp(c.rgb, 0.0, 16.0) * energy * (both ? 0.5 : 1.0), sat(c.a));
}`;
/** 自己的圖貼在曲面上 */
export const PIC_FRAG = `${HEAD}
in vec2 tex;
in float lift, facing;
uniform vec3 tint;
uniform float energy, time;
uniform bool both;
uniform sampler2D picture;
uniform vec4 flow;   /* 幾格、往右、往上、漣漪 */
uniform float ratio;
out vec4 result;
void main() {
  /* 圓裡面放一張正方形的圖，再照圖的比例留邊 */
  vec2 p = tex * (ratio > 1.0 ? vec2(1.0, ratio) : vec2(1.0 / ratio, 1.0));
  vec2 q = (p * 0.5 + 0.5) * flow.x;
  float a = time * 6.2831853;
  q += 0.06 * flow.w * (1.0 - cos(a)) * vec2(sin(12.566 * tex.y + a), cos(6.283 * tex.x + a));
  bool still = flow.x < 1.5 && flow.y == 0.0 && flow.z == 0.0;
  q -= flow.yz * time * 2.0;
  vec4 c = texture(picture, vec2(q.x, 1.0 - q.y));
  if (still && (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0)) c = vec4(0.0);
  result = vec4(c.rgb * tint * energy * (both ? 0.5 : 1.0), 0.0);
}`;
/** 衝擊波：一圈亮邊；霧的是撕開的薄紗 */
export const WAVE_FRAG = `${HEAD}
in vec2 tex;
in float lift, facing;
uniform vec3 tint;
uniform float energy, time;
uniform bool both, veil;
out vec4 result;
${NOISE}
void main() {
  float d = length(tex), t = time;
  if (d > 1.0) { result = vec4(0.0); return; }
  float k = both ? 0.5 : 1.0;
  if (!veil) {
    float e = d * 1.12;
    float ring = 1.0 / (1.0 + sq((e - 1.0) * 162.0)) + 0.23 / (1.0 + sq((e - 0.98) * 23.0));
    /* 側著看的邊緣比較亮，殼才看得出是立體的 */
    ring += both ? 0.05 * pow(1.0 - abs(facing), 3.0) : 0.0;
    result = vec4(tint * ring * k * energy * (1.0 - ramp(1.01, 1.116, e)) * (0.32 + cloud2(tex.x * 4.0 + t, tex.y * 4.0)), 0.0);
    return;
  }
  vec2 xy = tex;
  float a = 1.78 * t + 1.53 * d;
  float p = xy.x * cos(a) - xy.y * sin(a), q = xy.x * sin(a) + xy.y * cos(a);
  float fold = cloud2(p * 2.1, q * 2.1 + 3.18 * t);
  float s = d + 0.29 * (fold - 0.5) + 0.14 * p * q;
  float waves = cloud2(s * 5.2 + q, p * 2.9 + t);
  float threads = cloud2(s * 23.3 + waves * 1.67 + q, p * 2.7 + 2.6 * t);
  float e = energy * k * (0.18 + sq(waves) * 2.42) * (0.38 + sq(threads) * 3.74);
  e *= ramp(0.10, 0.78, s) * (1.0 - ramp(0.82, 1.115, s)) * (1.0 - ramp(0.9, 1.0, d));
  e *= 0.33 + 0.67 * abs(xy.x) + 0.79 / (1.0 + sq((s - 0.867) * 46.0));
  result = vec4(e * tint * vec3(1.0 + 0.62 * xy.x, 1.0, 1.0 - 0.62 * xy.x), 0.0);
}`;

/* ---------- 石頭 ---------- */
export const ROCK_VERT = `${HEAD}
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 grain;
${CAMERA}
uniform mat3 turn;
uniform vec3 center;
uniform float size;
out vec3 body, world, face;
out vec2 stone;
void main() {
  world = center + turn * pos * size;
  face = normalize(turn * normal);
  body = pos; stone = grain;
  gl_Position = project(world);
}`;
const LIGHTING = `
uniform vec3 sun, lampAt, eye, at;
uniform vec4 power;     /* 主光、環境、邊緣、點光源 */
uniform float reach, span, perspective;
float lit(vec3 n, vec3 p) {
  vec3 view = perspective > 0.0 ? normalize(eye * span / perspective - (p - at)) : eye;
  float rim = 1.0 - sat(abs(dot(n, view)));
  float spec = pow(sat(dot(n, normalize(sun + view))), 16.0);
  float b = 0.086 * power.y + power.x * (0.64 * sat(dot(n, sun)) + 0.25 * spec) + 0.36 * power.z * rim * rim * rim;
  if (power.w > 0.0) {
    vec3 ray = lampAt - p;
    float q = sat(1.0 - dot(ray, ray) / (reach * reach));
    b += power.w * q * q * sat(dot(n, normalize(ray)));
  }
  return b / (0.84 + b * 0.68);
}`;
const STONE = `
vec3 stoneColor(float u, float v, float light, float glow, vec3 tint) {
  float stone = cloud2(12.0 * u + 1.38, 13.0 * v);
  float grain = cloud2(44.0 * u + stone * 3.2, 51.0 * v + stone * 4.8);
  float crack = abs(u - 0.51 + 0.19 * (stone - 0.5) + 0.058 * (grain - 0.5));
  float thin = abs(v - 0.54 + 0.09 * (stone - 0.5) + 0.026 * (grain - 0.5));
  float seam = 1.0 / (1.0 + sq(128.0 * crack)) + 0.56 / (1.0 + sq(232.0 * thin));
  float lava = glow * (0.35 + grain) * (0.96 * seam + 0.18 / (1.0 + sq(28.0 * crack)));
  float base = light * (0.037 + 0.26 * stone * grain + 0.18 * sq(grain));
  return base * vec3(0.94, 1.0, 1.17) + tint * lava * vec3(1.64, 0.54 + 0.76 * seam, 0.32 + 0.63 * seam);
}`;
const ROCK_HEAD = `${HEAD}
in vec3 body, world, face;
in vec2 stone;
uniform vec3 tint;
uniform float energy, time;
out vec4 result;
${PATTERN_LIB}${LIGHTING}`;
export const ROCK_FRAG = `${ROCK_HEAD}${STONE}
void main() {
  result = vec4(stoneColor(stone.x, stone.y, lit(normalize(face), world), energy, tint), 1.0);
}`;
export const rockFrag = (body: string) => `${ROCK_HEAD}
vec4 pattern(float i_x, float i_y, float i_z, float i_t, float i_red, float i_green, float i_blue, float i_light, float i_glow) {
  float i_pi = 3.14159265359, i_tau = 6.28318530718, i_r = length(vec2(i_x, i_y)), i_a = pAtan(i_y, i_x);
${body}
}
void main() {
  vec4 c = pattern(body.x, body.y, body.z, time, tint.r, tint.g, tint.b, lit(normalize(face), world), energy);
  result = vec4(clamp(c.rgb, 0.0, 16.0), 1.0);
}`;
/** 碎塊：每一面一個法線 */
export const SHARD_FRAG = `${INK}${LIGHTING}${STONE}
void main() {
  vec3 n = normalize(cross(dFdx(world), dFdy(world)));
  result = vec4(stoneColor(tex.x, tex.y, lit(dot(n, eye) < 0.0 ? -n : n, world + at), energy, tint), 1.0);
}`;

/* ---------- 整個畫面 ---------- */
export const FULL_VERT = `#version 300 es
out vec2 uv;
void main() {
  uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
}`;
/** 穿過煙：每 0.76 格取一次，用立體雜訊把邊緣弄碎 */
export const FOG_FRAG = `${HEAD}
in vec2 uv;
out vec4 result;
uniform sampler3D plume, detail;
uniform highp sampler2D solid;
uniform vec3 eye, right, up, at, lower;
uniform vec2 shift;
uniform float span, perspective, aspect, cell, size, scale, offset, time, rough;
float turb(vec3 q) { return texture(detail, (q + 0.5) / 32.0).r - 0.5; }
void main() {
  vec2 xy = (uv - 0.5) * vec2(aspect, 1.0) - shift * 0.5;
  vec3 side = right * xy.x + up * xy.y;
  vec3 ray = side * perspective - eye;
  vec3 from = (at + side * span - lower) / cell;
  vec3 safe = mix(ray, vec3(1e-7), lessThan(abs(ray), vec3(1e-7)));
  vec3 a = (0.5 - from) / safe, b = (size - 0.501 - from) / safe;
  vec3 lo = min(a, b), hi = max(a, b);
  float t0 = max(lo.x, max(lo.y, lo.z)), t1 = min(hi.x, min(hi.y, hi.z));
  if (perspective > 0.0) t0 = max(t0, -0.938 * span / (perspective * cell));
  float depth = texture(solid, uv).r;
  if (depth < 1.0) {
    float z = depth * 2.0 - 1.0;
    float along = perspective > 0.0 ? span * (0.12 / max(1e-6, 0.94 - z) - 1.0) / perspective : z * 10000.0;
    t1 = min(t1, along / cell);
  }
  if (t0 >= t1) discard;
  float ds = 0.76 / length(ray);
  vec3 q = from + ray * (t0 + 0.5 * ds);
  vec4 sum = vec4(0.0);
  for (int i = 0; i < 260; i++) {
    if (t0 + (0.5 + float(i)) * ds >= t1 || sum.a > 0.996) break;
    vec4 s = texture(plume, q / size);
    if (s.a > 0.0078) {
      vec3 f = (lower + q * cell) * scale * 3.7 + vec3(offset, -0.73 * time, -2.25 * time);
      float m = turb(f);
      float n = turb(f.yzx * 2.39 + m * 1.27);
      float c = turb(f.zxy * 5.73 + n * 0.83);
      float r = (1.26 * m + 1.12 * n + 0.64 * c) * rough;
      s = texture(plume, (q + vec3(m + n, n - c, c + m) * rough * 0.19 / (scale * cell)) / size);
      float w = clamp(0.76 * s.a * s.a * clamp(0.85 + 1.38 * r, 0.0, 2.3), 0.0, 1.0) * (1.0 - sum.a);
      float heat = smoothstep(0.24, 0.66, s.r);
      vec3 v = 4.0 * s.rgb * s.rgb * clamp(1.0 + r * (0.82 + heat * 0.45), 0.1, 2.35);
      v.gb *= 1.0 + heat * 0.54 * r;
      sum += vec4(v, 1.0) * w;
    }
    q += ds * ray;
  }
  result = sum;
}`;
/**
 * 光暈、曝光、對比，再變成透明的圖。
 * 光暈取自縮小很多次的同一張圖；放大時用四次取樣的平滑曲線，才不會看到一塊一塊。
 */
export const POST_FRAG = `${HEAD}
in vec2 uv;
uniform sampler2D scene;
uniform vec2 pixels;
uniform float exposure, bloom, contrast, keep, scale, fade;
uniform bool deep;
out vec4 result;
vec3 level(float lod) {
  lod = max(0.0, lod + scale);
  float base = floor(lod);
  vec3 sum = vec3(0.0);
  for (int k = 0; k < 2; k++) {
    float share = k == 0 ? 1.0 - (lod - base) : lod - base;
    if (share <= 0.0) continue;
    float l = base + float(k);
    vec2 size = max(vec2(1.0), floor(pixels / exp2(l)));
    vec2 p = uv * size - 0.5, f = fract(p), i = floor(p);
    vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w3 = f * f * f / 6.0;
    vec2 w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0, w2 = 1.0 - w0 - w1 - w3;
    vec2 g0 = w0 + w1, g1 = w2 + w3;
    vec2 a = (i - 0.5 + w1 / g0) / size, b = (i + 1.5 + w3 / g1) / size;
    sum += share * (g0.y * (g0.x * textureLod(scene, a, l).rgb + g1.x * textureLod(scene, vec2(b.x, a.y), l).rgb)
      + g1.y * (g0.x * textureLod(scene, vec2(a.x, b.y), l).rgb + g1.x * textureLod(scene, b, l).rgb));
  }
  return sum;
}
void main() {
  vec4 base = textureLod(scene, uv, 0.0);
  vec3 glow = 0.33 * level(1.5) + 0.48 * level(3.0) + 0.68 * level(4.5) + 0.62 * level(6.0);
  vec3 c = max(vec3(0.0), (base.rgb + glow * (deep ? 0.38 : 0.80) * bloom) * exposure);
  vec3 raw = c;
  vec3 over = max(c - 0.36, vec3(0.0));
  c = min(c, vec3(0.36)) + 0.64 * over / (0.64 + over);
  if (keep > 0.0) {
    float top = max(raw.r, max(raw.g, raw.b));
    c = mix(c, raw * (top > 0.36 ? (0.36 + 0.64 * (top - 0.36) / (top + 0.28)) / top : 1.0), keep);
  }
  c = clamp(c + 2.3 * (contrast - 1.0) * c * (1.0 - c) * (c - 0.38), 0.0, 1.0);
  vec2 rim = min(uv, 1.0 - uv) * pixels / min(pixels.x, pixels.y);
  float edge = fade > 0.0 ? smoothstep(0.0, fade, min(rim.x, rim.y)) : 1.0;
  result = vec4(c, max(clamp(base.a, 0.0, 1.0), max(c.r, max(c.g, c.b)))) * edge;
}`;
