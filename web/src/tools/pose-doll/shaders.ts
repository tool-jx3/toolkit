/** 分層合成的著色（規格 3.7）：先畫「哪一塊、朝哪邊、多遠」，再從這張找出線條、換成深度圖。 */

/** 每一塊的編號與表面方向 */
export const TAG_VERTEX = /* glsl */ `
varying vec3 vN;
varying vec3 vP;
void main() {
  vN = normalMatrix * normal;
  vP = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
/* rg＝方向、b＝哪一個人（輪廓用）、a＝哪一塊；頭的前面再分成四塊，交界就是臉的十字線 */
export const TAG_FRAGMENT = /* glsl */ `
uniform float uId;
uniform float uGroup;
uniform float uFace;
varying vec3 vN;
varying vec3 vP;
void main() {
  vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
  float id = uId;
  if (uFace > 0.0 && vP.z > 0.0 && vP.y < 18.5 * uFace)
    id += (vP.x > 0.0 ? 1.0 : 0.0) + (vP.y > 10.2 * uFace ? 2.0 : 0.0);
  gl_FragColor = vec4(n.xy * 0.5 + 0.5, uGroup / 255.0, id / 255.0);
}`;

export const SCREEN_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

/** uKind：0＝人偶、1＝深度圖、2＝線稿 */
export const COMPOSE_FRAGMENT = /* glsl */ `
uniform sampler2D tTag;
uniform sampler2D tDepth;
uniform sampler2D tColor;
uniform int uKind;
uniform int uDetail;
uniform vec2 uTexel;
uniform float uWide;
uniform float uSeam;
uniform float uLine;
uniform vec3 uInk;
uniform vec4 uBack;
uniform vec2 uClip;
uniform vec2 uRange;
uniform float uFar;
uniform float uFloor;
varying vec2 vUv;

float far(vec2 p) {
  float d = texture2D(tDepth, p).x;
  return uClip.x * uClip.y / (uClip.y - d * (uClip.y - uClip.x));
}
bool same(vec4 a, vec4 b, int c) {
  return c == 0 ? abs(a.a - b.a) < 0.002 : abs(a.b - b.b) < 0.002;
}
/** x＝輪廓與前後的落差、y＝同一個人身上兩塊的交界 */
vec2 edge(vec2 p) {
  vec4 g = texture2D(tTag, p);
  float z = far(p);
  vec2 n = g.xy * 2.0 - 1.0;
  float nz = sqrt(max(0.0, 1.0 - dot(n, n)));
  vec2 hit = vec2(0.0);
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.7853982;
    vec2 d = vec2(cos(a), sin(a));
    vec2 q = p + d * uTexel * uWide;
    vec4 s = texture2D(tTag, q);
    if (!same(g, s, 1)) hit.x = 1.0;
    else if (g.a > 0.0) {
      float dz = abs(far(q) - z);
      if (dz > 2.6 + z * 0.0045 * uWide / max(0.12, nz)) hit.x = 1.0;
      if (uDetail < 2) {
        vec4 t = texture2D(tTag, p + d * uTexel * uSeam);
        bool limb = !same(g, t, 0);
        if (limb && (uDetail == 0 || abs(far(p + d * uTexel * uSeam) - z) > 0.9)) hit.y = 1.0;
        vec2 m = t.xy * 2.0 - 1.0;
        float mz = sqrt(max(0.0, 1.0 - dot(m, m)));
        if (!limb && g.b > 0.38 && dot(vec3(n, nz), vec3(m, mz)) < 0.72) hit.y = 1.0;
      }
    }
  }
  return hit;
}
void main() {
  vec2 e = vec2(0.0);
  float deep = 0.0;
  for (int i = 0; i < 4; i++) {
    vec2 p = vUv + (vec2(mod(float(i), 2.0), floor(float(i) / 2.0)) - 0.5) * uTexel;
    if (uKind == 1) {
      if (texture2D(tTag, p).a > 0.0) {
        float t = clamp((far(p) - uRange.x) / max(1.0, uRange.y - uRange.x), 0.0, 1.0);
        float v = mix(1.0, uFar, t);
        if (texture2D(tTag, p).b > 0.97) v *= uFloor * (1.0 - smoothstep(0.9, 1.6, (far(p) - uRange.x) / max(1.0, uRange.y - uRange.x)));
        deep += v * 0.25;
      }
    } else if (uLine > 0.0) e += edge(p) * 0.25;
  }
  if (uKind == 1) {
    gl_FragColor = vec4(vec3(deep), 1.0);
    return;
  }
  float line = max(e.x, e.y * (uKind == 2 ? 0.8 : 0.55)) * uLine;
  vec4 c = uBack;
  if (uKind == 0) {
    vec4 s = texture2D(tColor, vUv);
    vec3 l = s.a > 0.0 ? s.rgb / s.a : vec3(0.0);
    l = mix(l * 12.92, 1.055 * pow(max(l, vec3(0.0031308)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, l));
    c = vec4(clamp(l, 0.0, 1.0) * s.a, s.a) + uBack * (1.0 - s.a);
  }
  gl_FragColor = vec4(uInk, 1.0) * line + c * (1.0 - line);
}`;
