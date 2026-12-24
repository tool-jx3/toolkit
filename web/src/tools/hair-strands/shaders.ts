/** 髮絲的著色器：每一根是一條永遠面向鏡頭的帶子，點的位置從貼圖讀。 */

/** 每一束自己的亮暗（0～1）：和著色器裡的 hash 一樣，匯出的顏色才會和畫面一樣 */
export const lockTone = (lock: number): number => {
  const v = Math.sin((lock + 3.7) * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

const FETCH = /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler2D;
uniform sampler2D uPos;
uniform sampler2D uInfo;
uniform sampler2D uMove;
uniform int uPoints;
uniform float uMoving;
in float strand;
in float corner;
ivec2 cell(sampler2D t, int i) { int w = textureSize(t, 0).x; return ivec2(i % w, i / w); }
vec4 pointAt(int i, int j) { int k = i * uPoints + j; return texelFetch(uPos, cell(uPos, k), 0); }
vec3 moved(vec3 p, vec4 info, float t) {
  if (uMoving < 0.5) return p;
  ivec2 s = textureSize(uMove, 0);
  float x = clamp(t, 0.0, 1.0) * float(s.x - 1);
  int a = int(x);
  int b = min(a + 1, s.x - 1);
  int row = int(info.z + 0.5);
  vec3 d = mix(texelFetch(uMove, ivec2(a, row), 0).xyz, texelFetch(uMove, ivec2(b, row), 0).xyz, fract(x));
  return p + d;
}
float smoother(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
`;

export const HAIR_VERT = /* glsl */ `
${FETCH}
uniform mat4 modelMatrix;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform sampler2D uNormal;
uniform sampler2D uColor;
uniform vec3 uEye;
uniform float uWidth;
uniform float uTaper;
uniform float uPixel;
uniform float uFlat;
uniform vec3 uToward;
out vec3 vPos;
out vec3 vTan;
out vec3 vNor;
out vec3 vCol;
out vec4 vInfo;
out float vShade;
out float vCover;
out float vThin;
out float vSide;
void main() {
  int i = int(strand + 0.5);
  int j = gl_VertexID / 2;
  float side = corner;
  vec4 info = texelFetch(uInfo, cell(uInfo, i), 0);
  float t = float(j) / float(uPoints - 1);
  vec4 here = pointAt(i, j);
  vec3 p = moved(here.xyz, info, t);
  int ja = max(0, j - 1);
  int jb = min(uPoints - 1, j + 1);
  vec3 a = moved(pointAt(i, ja).xyz, info, float(ja) / float(uPoints - 1));
  vec3 b = moved(pointAt(i, jb).xyz, info, float(jb) / float(uPoints - 1));
  mat3 m = mat3(modelMatrix);
  vec3 w = (modelMatrix * vec4(p, 1.0)).xyz;
  vec3 T = normalize(m * (b - a) + vec3(1e-9));
  vec3 view = uFlat > 0.5 ? uToward : normalize(uEye - w);
  vec3 S = normalize(cross(T, view) + vec3(1e-9));
  float width = uWidth * info.w * (1.0 - 0.35 * smoother(0.12, 0.0, t)) * (1.0 - uTaper * 0.92 * smoother(0.35, 1.0, t));
  vec4 clip = projectionMatrix * viewMatrix * vec4(w, 1.0);
  /* 比一個像素細就畫成一個像素，越細的地方留下的根數越少（畫成半透明的話，底下的皮膚會透出來） */
  float px = uPixel * (uFlat > 0.5 ? 1.0 : clip.w);
  float wide = max(width, px);
  vThin = clamp(width / wide, 0.0, 1.0);
  vCover = clamp(sqrt(vThin) * 1.15, 0.4, 1.0);
  w += S * side * wide * 0.5;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  int q = int(info.x + 0.5) * uPoints + j;
  vPos = w;
  vTan = T;
  vNor = m * (texelFetch(uNormal, cell(uNormal, q), 0).xyz * 2.0 - 1.0);
  vCol = texelFetch(uColor, cell(uColor, q), 0).rgb;
  vShade = here.w;
  vInfo = vec4(t, info.y, info.z, side);
  vSide = side;
}
`;

export const HAIR_FRAG = /* glsl */ `
precision highp float;
precision highp sampler2D;
in vec3 vPos;
in vec3 vTan;
in vec3 vNor;
in vec3 vCol;
in vec4 vInfo;
in float vShade;
in float vCover;
in float vThin;
in float vSide;
uniform vec3 uEye;
uniform vec3 uLight;
uniform vec3 uLightColor;
uniform vec3 uRim;
uniform float uAmbient;
uniform float uSource;
uniform vec3 uRoot;
uniform vec3 uMid;
uniform vec3 uTip;
uniform float uVary;
uniform float uGloss;
uniform float uShine;
uniform float uShadow;
uniform float uDeep;
uniform float uRootDark;
uniform float uToon;
uniform float uSat;
uniform float uCross;
uniform mat4 uShadowMatrix;
uniform sampler2D uShadowMap;
uniform float uShadowFar;
out vec4 outColor;
float hash(float n) { return fract(sin(n * 78.233) * 43758.5453); }
vec3 toLinear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 toScreen(vec3 c) { c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
float lit(vec3 p) {
  vec4 q = uShadowMatrix * vec4(p, 1.0);
  vec3 s = q.xyz * 0.5 + 0.5;
  if (s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0) return 1.0;
  float e = 1.3 / float(textureSize(uShadowMap, 0).x);
  float sum = 0.0;
  for (int i = 0; i < 6; i++) {
    float a = float(i) * 2.4 + hash(vInfo.y * 91.0) * 6.28;
    vec2 o = vec2(cos(a), sin(a)) * e * (0.6 + 0.55 * float(i));
    float d = (s.z - texture(uShadowMap, s.xy + o).r) * uShadowFar;
    sum += exp(-max(0.0, d - 0.03) * 7.0);
  }
  return sum / 6.0;
}
void main() {
  float t = vInfo.x;
  float r = vInfo.y;
  if (hash(r * 57.0 + 0.7) > vCover) discard;
  vec3 T = normalize(vTan);
  vec3 N = normalize(vNor);
  vec3 V = normalize(uEye - vPos);
  vec3 L = uLight;
  /* 顏色 */
  vec3 ramp = t < 0.5 ? mix(uRoot, uMid, smoothstep(0.0, 1.0, t * 2.0)) : mix(uMid, uTip, smoothstep(0.0, 1.0, t * 2.0 - 1.0));
  vec3 base = toLinear(mix(ramp, vCol, uSource));
  float lum = dot(base, vec3(0.2126, 0.7152, 0.0722));
  base = max(vec3(0.0), mix(vec3(lum), base, uSat));
  float lock = hash(floor(vInfo.z + 0.5) + 3.7);
  base *= 1.0 + uVary * ((r - 0.5) * 0.75 + (lock - 0.5) * 0.55);
  float bright = clamp(sqrt(lum), 0.0, 1.0);
  /* 光 */
  float sinL = sqrt(max(0.0, 1.0 - pow(dot(T, L), 2.0)));
  float wrap = clamp(dot(N, L) * 0.62 + 0.38, 0.0, 1.0);
  float shadow = mix(1.0, lit(vPos), uShadow);
  float open = 1.0 - uDeep * clamp(vShade, 0.0, 1.0) * 0.86;
  open *= 1.0 - uRootDark * 0.55 * (1.0 - smoothstep(0.0, 0.24, t));
  float shift = (r - 0.5) * 0.14 + (lock - 0.5) * 0.05;
  vec3 H = normalize(L + V);
  vec3 T1 = normalize(T + N * (-0.09 + shift));
  vec3 T2 = normalize(T + N * (0.13 + shift));
  float e1 = mix(260.0, 24.0, uGloss);
  float s1 = pow(sqrt(max(0.0, 1.0 - pow(dot(T1, H), 2.0))), e1);
  float s2 = pow(sqrt(max(0.0, 1.0 - pow(dot(T2, H), 2.0))), e1 * 0.28);
  float face = smoothstep(-0.15, 0.55, dot(N, L));
  float back = pow(clamp(dot(-V, L), 0.0, 1.0), 6.0);
  float diff = wrap * mix(0.72, 1.0, sinL);
  vec3 color;
  if (uToon > 0.5) {
    float k = smoothstep(0.42, 0.5, diff * mix(1.0, shadow, 0.8) * mix(1.0, open, 0.75) + (r - 0.5) * 0.05);
    vec3 dark = base * mix(vec3(0.52, 0.46, 0.66), vec3(0.62, 0.5, 0.6), bright);
    color = mix(dark, base * 1.06, k);
    float band = smoothstep(0.66, 0.74, s2 * face * shadow + (lock - 0.5) * 0.2);
    color = mix(color, mix(base * 1.7 + 0.02, vec3(1.0), 0.12 + 0.3 * bright), clamp(band * uShine * 0.75, 0.0, 1.0));
    color *= mix(1.0, open, 0.35);
  } else {
    vec3 sky = mix(vec3(0.62, 0.6, 0.62), vec3(1.0, 1.02, 1.08), N.y * 0.5 + 0.5);
    color = base * sky * uAmbient * open;
    color += base * uLightColor * diff * shadow * mix(0.55, 1.0, open);
    color += (vec3(0.045 + bright * 0.05) * s1 + (base * 0.85 + 0.03) * s2 * 0.55) * uLightColor * uShine * face * shadow * open * 2.2;
    color += base * uLightColor * back * shadow * 1.5 * uShine;
    float edge = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0) * clamp(dot(N, uRim) + 0.35, 0.0, 1.0);
    color += (base * 0.8 + 0.05) * edge * open * 0.8;
    color = color * (1.0 + color * 0.12) / (1.0 + color * 0.34);
  }
  /* 圓圓的一根：兩側暗一點（夠粗才看得出來） */
  color *= 1.0 - uCross * vSide * vSide * 0.45 * smoothstep(0.75, 1.0, vThin);
  outColor = vec4(toScreen(color), 1.0);
}
`;

export const DEPTH_FRAG = /* glsl */ `
precision highp float;
out vec4 outColor;
void main() { outColor = vec4(1.0); }
`;

export const LINE_VERT = /* glsl */ `
${FETCH}
uniform mat4 modelMatrix;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
out vec3 vCol;
float hash(float n) { return fract(sin(n * 78.233) * 43758.5453); }
void main() {
  int i = int(strand + 0.5);
  int j = int(corner + 0.5);
  vec4 info = texelFetch(uInfo, cell(uInfo, i), 0);
  vec3 p = moved(pointAt(i, j).xyz, info, float(j) / float(uPoints - 1));
  float h = hash(info.z + 1.3);
  vCol = 0.55 + 0.45 * cos(6.283 * (h + vec3(0.0, 0.33, 0.67)));
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0);
}
`;
export const LINE_FRAG = /* glsl */ `
precision highp float;
in vec3 vCol;
out vec4 outColor;
void main() { outColor = vec4(vCol, 1.0); }
`;

/** 頭與原本的模型 */
export const SOLID_VERT = /* glsl */ `
precision highp float;
uniform mat4 modelMatrix;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
in vec3 position;
in vec3 normal;
in vec3 color;
in vec2 uv;
in float scalp;
out float vScalp;
out vec3 vPos;
out vec3 vNor;
out vec3 vCol;
out vec2 vUv;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vPos = w.xyz;
  vNor = mat3(modelMatrix) * normal;
  vCol = color;
  vUv = uv;
  vScalp = scalp;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;
export const SOLID_DEPTH_FRAG = /* glsl */ `
precision highp float;
precision highp sampler2D;
in vec2 vUv;
uniform float uMapped;
uniform sampler2D uMap;
out vec4 outColor;
void main() {
  if (uMapped > 0.5 && texture(uMap, vUv).a < 0.35) discard;
  outColor = vec4(1.0);
}
`;
export const SOLID_FRAG = /* glsl */ `
precision highp float;
precision highp sampler2D;
in vec3 vPos;
in vec3 vNor;
in vec3 vCol;
in vec2 vUv;
in float vScalp;
uniform vec3 uScalp;
uniform vec3 uEye;
uniform vec3 uLight;
uniform vec3 uLightColor;
uniform vec3 uTint;
uniform float uAmbient;
uniform float uShadow;
uniform float uMapped;
uniform sampler2D uMap;
uniform sampler2D uShadowMap;
uniform mat4 uShadowMatrix;
uniform float uShadowFar;
out vec4 outColor;
vec3 toLinear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 toScreen(vec3 c) { c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
void main() {
  if (uMapped > 0.5 && texture(uMap, vUv).a < 0.35) discard;
  vec3 V = normalize(uEye - vPos);
  vec3 N = normalize(vNor);
  if (dot(N, V) < 0.0) N = -N;
  vec3 s = (uShadowMatrix * vec4(vPos + N * 0.03, 1.0)).xyz * 0.5 + 0.5;
  float e = 1.0 / float(textureSize(uShadowMap, 0).x);
  float open = 0.0;
  for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) {
    float d = (s.z - texture(uShadowMap, s.xy + vec2(x, y) * e * 1.6).r) * uShadowFar;
    open += smoothstep(0.09, 0.03, d);
  }
  open = mix(1.0, open / 25.0, uShadow * 0.8);
  vec3 base = toLinear(uTint * vCol * (uMapped > 0.5 ? texture(uMap, vUv).rgb : vec3(1.0)));
  /* 頭皮：頭髮底下染成髮根的顏色，疏的地方才不會露出一塊白的 */
  base = mix(base, toLinear(uScalp) * 0.75, vScalp * 0.92);
  float diff = clamp(dot(N, uLight) * 0.8 + 0.2, 0.0, 1.0);
  vec3 H = normalize(uLight + V);
  vec3 c = base * uAmbient * (0.8 + 0.25 * N.y) + base * uLightColor * diff * open;
  c += vec3(0.05) * pow(max(0.0, dot(N, H)), 30.0) * uLightColor * open;
  c = c * (1.0 + c * 0.12) / (1.0 + c * 0.34);
  outColor = vec4(toScreen(c), 1.0);
}
`;

/** 背景：攝影棚、單色、棋盤格（去背時的預覽） */
export const BACK_VERT = /* glsl */ `
precision highp float;
in vec3 position;
out vec2 vAt;
void main() { vAt = position.xy; gl_Position = vec4(position.xy, 0.9999, 1.0); }
`;
export const BACK_FRAG = /* glsl */ `
precision highp float;
in vec2 vAt;
uniform int uKind;
uniform vec3 uTint;
uniform vec2 uSize;
out vec4 outColor;
void main() {
  vec3 c = uTint;
  if (uKind == 0) c *= mix(1.12, 0.68, smoothstep(0.1, 1.5, length(vAt * vec2(0.85, 1.0) + vec2(0.0, 0.1))));
  if (uKind == 2) {
    vec2 g = floor((vAt * 0.5 + 0.5) * uSize / 14.0);
    c = mix(vec3(0.82), vec3(0.93), mod(g.x + g.y, 2.0));
  }
  outColor = vec4(c, 1.0);
}
`;
