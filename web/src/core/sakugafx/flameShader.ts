/**
 * 手繪風的火焰轉場：先算「多熱」，再切成芯、亮、中、暗四階平塗。
 * 退場時一個一個圓洞越燒越大，剩下來的就是洞和洞中間尖尖的餘燼。
 */
import { HEAD, NOISE } from './shaders';

export const FLAME_FRAG = `${HEAD}${NOISE}
in vec2 uv;
out vec4 color;
uniform vec2 uFlow, uReach;
uniform float uAspect, uForm, uBurn, uClock, uEnter, uLeave, uRagged, uDetail, uBand, uDensity,
  uPhase, uSpin, uRough, uLine, uFlat;
uniform vec3 uTones[8];

/* 這一點在火裡的位置：順著火走的方向、橫向、橫向幾格重複一次（繞圈的火才接得起來） */
struct Spot { float order, along, across, wrap; };
const float TURN = 6.28318;

/* 往尾端拉長的火舌：0～1，越大越突出 */
float tongues(vec2 s, float period) {
  float n = noise(vec2(s.x, s.y), period) * 0.65 + noise(vec2(s.x * 2.0 + 9.0, s.y * 2.0), period * 2.0) * 0.35;
  return smoothstep(0.22, 0.78, n);
}
/* 在幾個地方把畫面擰一下，火的前緣就會捲成鉤子 */
vec2 curl(vec2 q, float grid, float amount, float run) {
  vec2 g = q * grid;
  g.x -= run;
  vec2 c = floor(g), sum = vec2(0);
  for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) {
    vec2 i = c + vec2(x, y);
    ivec2 k = ivec2(i);
    vec2 v = g - i - 0.25 - 0.5 * vec2(hash(k + 211), hash(k + 431));
    float a = amount * (hash(k + 617) > 0.35 ? 1.0 : -0.8) * exp(-dot(v, v) * 5.5);
    float co = cos(a), si = sin(a);
    sum += vec2(v.x * co - v.y * si, v.x * si + v.y * co) - v;
  }
  return q + sum / grid;
}
/* 到最近的洞心多遠；每個洞長大的速度不一樣 */
float holes(vec2 g, float period, float size) {
  vec2 c = floor(g);
  float near = 9.0;
  for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) {
    ivec2 k = ivec2(c) + ivec2(x, y), w = k;
    if (period > 0.0) { int m = int(period); w.y = ((w.y % m) + m) % m; }
    vec2 v = g - vec2(k) - 0.18 - 0.64 * vec2(hash(w + 71), hash(w + 173));
    near = min(near, length(v) - size * (0.82 + 0.36 * hash(w + 311)));
  }
  return near;
}
/* 爆炸的雲團：一圈圓弧，每個大小不同 */
float lobes(float a, int ring) {
  float v = a * uDetail * 0.33 + uPhase + float(ring) * 0.37, i = floor(v), f = (v - i) * 2.0 - 1.0;
  float h = 0.35 + 0.65 * hash(ivec2(int(i), 40 + ring * 7));
  return h * sqrt(max(0.0, 1.0 - f * f));
}
float source(vec2 q) {
  return length(q - vec2(-uReach.x * 1.04, -0.12)) / length(vec2(uReach.x * 2.04, uReach.y + 0.12));
}

void main() {
  vec2 p = (uv * 2.0 - 1.0) * vec2(uAspect, 1);
  /* 轉成火永遠往右走 */
  vec2 q = vec2(dot(p, uFlow), dot(p, vec2(-uFlow.y, uFlow.x)));
  float wob = noise(q * uDetail * 1.6 + uPhase + uClock * 0.4, 0.0) - 0.5;
  wob *= 0.3 + 2.0 * uRough;
  vec2 bent = q;
  Spot s;
  /* core：中間比較不會被撕開；arc：離一層一層的雲團邊緣多遠 */
  float lick, reach = uRagged, core = 0.12, arc = 1.0;
  if (uForm < 0.5) {
    /* 漩渦：火舌從邊緣伸進來，繞一圈多，把中間的洞收掉 */
    vec2 e = p * vec2(0.86, 1.0);
    float r = length(e) / length(vec2(uAspect * 0.86, 1)), a = atan(dot(e, vec2(-uFlow.y, uFlow.x)), dot(e, uFlow));
    a = mod((a + TURN * 0.5) * uSpin, TURN);
    float petals = floor(2.0 + uDetail * 0.7);
    s.wrap = petals;
    s.along = a / TURN * petals - uClock * 1.1 * uSpin * uSpin + r * 2.6;
    s.across = r * uDetail * 1.35;
    lick = tongues(vec2(s.across * 0.55, s.along * 1.0), petals);
    float head = uEnter * TURN * 1.62, deep = 0.0;
    for (int k = -1; k < 2; k++) {
      float at = a + float(k) * TURN, back = head - at;
      if (back <= 0.0 || at < -1.4) continue;
      float thick = 0.62 * (1.0 - exp(-back * 0.75)) + 0.5 * smoothstep(2.6, 9.0, back);
      deep = max(deep, thick * smoothstep(-1.4, 0.3, at));
    }
    s.order = 0.0;
    /* deep：從外圍往裡蓋了多深 */
    float inner = 1.0 - deep;
    s.order = r - inner - (1.0 - deep) * 0.02;
    s.order += (lick - 0.5) * reach * 0.8 * smoothstep(0.0, 0.25, deep) + wob * 0.03;
    if (deep <= 0.0) s.order = -1.0;
    core += smoothstep(0.3, 0.05, r);
    s.order = max(s.order, (uEnter - 1.0) * 2.0);
  } else {
    float run = uClock;
    if (uForm < 1.5) {
      /* 火浪：前緣捲起來 */
      bent = curl(q, uDetail * 0.26, 3.4, run * 0.7);
      float swell = noise(vec2(bent.y * uDetail * 0.28 + uPhase, run * 0.7), 0.0) - 0.5;
      s.order = uEnter * (1.0 + reach * 1.6) - (0.5 + 0.5 * bent.x / uReach.x) - reach * (0.8 + swell * 1.7);
      s.along = mix(q.x, bent.x, 0.6) * uDetail * 0.17 - run * 1.1;
      s.across = mix(q.y, bent.y, 0.6) * uDetail * 0.5;
      s.order += wob * 0.06;
    } else if (uForm < 3.5) {
      /* 噴射與爆炎：從邊上的一點往外衝 */
      vec2 v = q - vec2(-uReach.x * 1.04, -0.12);
      float far = source(q), a = atan(v.y, v.x);
      bool blast = uForm > 2.5;
      if (blast) {
        /* 一團一團圓圓的，往前翻出來；裡面每隔一段再畫一圈邊 */
        s.order = -1.0;
        for (int k = 0; k < 4; k++) {
          float o = uEnter * (1.0 + reach * 1.1) - far - reach * 0.9 * (1.0 - lobes(a, k)) - float(k) * 0.17 + wob * 0.05;
          s.order = max(s.order, o);
          if (o > 0.0) arc = min(arc, o * 0.8 + smoothstep(0.42, 0.7, noise(vec2(a * uDetail * 0.5, float(k) * 5.0 + run), 0.0)) * 0.1);
        }
      } else {
        float spikes = tongues(vec2(a * uDetail * 0.8 + uPhase, far * 1.3 - run * 0.8), 0.0);
        s.order = uEnter * (1.0 + reach * 1.3) - far - reach * 1.25 * (1.0 - pow(spikes, 1.7)) + wob * 0.03;
      }
      /* 剛噴出來的時候是一束一束的，後來整片往前流 */
      float calm = smoothstep(0.55, 1.15, uEnter);
      s.along = mix(far * 1.8, q.x * uDetail * 0.1, calm) - run * 1.6;
      s.across = mix(a * uDetail * (blast ? 0.6 : 0.9), (q.y + q.x * 0.3) * uDetail * 0.8, calm);
      if (blast) { arc += calm; core += (1.0 - calm) * 0.35 * smoothstep(0.12, 0.3, far); }
    } else if (uForm < 4.5) {
      /* 疾走：又細又長的火條 */
      s.along = q.x * uDetail * 0.13 - run * 2.4;
      s.across = q.y * uDetail * 1.05;
      float lead = tongues(vec2(s.across * 0.8, 3.0 + run * 0.3), 0.0);
      s.order = uEnter * (1.0 + reach * 2.2) - (0.5 + 0.5 * q.x / uReach.x) - reach * 2.0 * (1.0 - lead);
    } else {
      /* 奔流：彎彎地流過去 */
      float w = 1.5 + uDetail * 0.16;
      bent.y += 0.17 * sin(q.x * w - run * 2.2 + uPhase) + 0.08 * sin(q.x * w * 2.3 - run * 3.0);
      bent.x += 0.12 * sin(q.y * w * 1.4 + run);
      s.along = bent.x * uDetail * 0.24 - run * 2.1;
      s.across = bent.y * uDetail * 0.85;
      float lead = tongues(vec2(s.across * 0.7, 3.0 + run * 0.5), 0.0);
      s.order = uEnter * (1.0 + reach * 1.6) - (0.5 + 0.5 * bent.x / uReach.x) - reach * 1.4 * (1.0 - lead);
    }
    s.wrap = 0.0;
  }
  float dIn = s.order;

  /* 退場：洞。順著火的方向拉長，或是圓的 */
  float first = 0.5 + 0.5 * q.x / uReach.x, spread = 1.7, size = uDetail * 0.25;
  vec2 g = p * size + uPhase;
  float period = 0.0;
  bool thin = uBurn > 2.5;
  if (uBurn < 0.5) { first = cloud(p * 0.9 + uPhase, 0.0); spread = 0.55; }
  else if (uBurn > 1.5 && uBurn < 2.5) first = uForm < 0.5 ? length(p) / length(vec2(uAspect, 1)) : source(q);
  else if (thin) { first = cloud(p * 0.8 + uPhase, 0.0); spread = 0.5; }
  if (thin || (uBurn > 0.5 && uBurn < 1.5)) {
    if (uForm < 0.5) { g = vec2(s.across * 0.62, s.along); period = s.wrap; }
    else g = vec2(s.across * (thin ? 0.9 : 0.6), s.along * (thin ? 0.75 : 0.9));
  } else if (uForm > 0.5) g = vec2(q.x * size * 0.72 - uClock * 0.35, q.y * size) + uPhase;
  g += (0.4 + 1.6 * uRough) * (vec2(noise(p * uDetail * 0.42 + 3.0, 0.0), noise(p * uDetail * 0.42 + 11.0, 0.0)) - 0.5) * (period > 0.0 ? 0.3 : 0.55);
  float grown = uLeave * ((spread > 1.0 ? 1.3 : 0.85) + spread) - first * spread - 0.32
              + 0.4 * smoothstep(0.93, 1.0, uLeave);
  float dOut = holes(g, period, max(grown, -1.0)) * 0.36;
  if (grown < -0.3) dOut = 1.0;

  float d = min(dIn, dOut);
  float soft = min(fwidth(d), 0.02) + 1e-5;
  float a = smoothstep(0.0, soft, d);
  if (a < 0.01) { color = vec4(0); return; }

  /* 撕開的紅色條紋：順著火的方向 */
  float period2 = s.wrap;
  float tear = noise(vec2(s.across, s.along), period2) * 0.66
             + noise(vec2(s.across * 2.3 + 5.0, s.along * (period2 > 0.0 ? 2.0 : 1.7)), period2 * 2.0) * 0.34;
  float cut = 0.3 + 0.22 * uDensity;
  float band = 0.035 + 0.09 * uBand;
  /* 離邊緣越近越冷；退場時整片都變冷 */
  float rimHeat = min(dIn / band, dOut / (band * mix(0.8, 0.4, smoothstep(0.1, 0.6, uLeave))));
  float heat = min(rimHeat, 3.0) * 0.5 - 0.02;
  heat = min(heat, (tear - cut) * 5.0 + 0.4 + core);
  heat = min(heat, 0.3 + arc * 7.0);
  vec3 c = heat < 0.36 ? uTones[3] : heat < 0.52 ? uTones[2] : heat < 0.66 ? uTones[1] : uTones[0];
  float outline = uLine * 0.03;
  if (uLine > 0.0 && d < outline) c = uTones[4];
  if (uFlat > 0.5) c = vec3(d > outline * 0.6 + 0.008 ? 1.0 : 0.0);
  color = vec4(c * a, a);
}`;
