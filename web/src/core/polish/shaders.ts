/** 後製的著色程式（自己寫的）。貼圖一律預乘透明度，uv 的原點在左下。 */
export const VERT = `#version 300 es
in vec2 at;
out vec2 uv;
void main() { uv = at * .5 + .5; gl_Position = vec4(at, 0., 1.); }`;

const HEAD = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
float lum(vec3 c) { return dot(c, vec3(.2627, .678, .0593)); }
`;
const NOISE = `
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
vec2 hash2(vec2 p) { return vec2(hash(p), hash(p + 71.7)); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0., k = .5;
  for (int i = 0; i < 4; i++) { s += k * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; k *= .5; }
  return s / .9375;
}`;

/** 鏡頭：波紋、色差、離焦（uSoft 是縮小模糊過的原圖） */
export const LENS = `${HEAD}${NOISE}
uniform sampler2D uImage, uSoft;
uniform vec2 uLamp, uTurn;
uniform float uAspect, uRipple, uShift, uFocus;
void main() {
  vec2 k = vec2(uAspect, 1.);
  vec2 d = (uv - uLamp) * k;
  float r = length(d);
  vec2 dir = d / max(r, 1e-4);
  float wob = noise(dir * 2.4 + uTurn * .7);
  float wave = sin(r * 46. + wob * 9. - atan(uTurn.y, uTurn.x)) * smoothstep(.02, .5, r);
  vec2 at = uv + dir * wave * uRipple * .012 / k;
  vec2 c = at - .5;
  vec2 s = c * (.25 + dot(c, c) * 2.) * uShift * .03;
  float far = smoothstep(.22, .82, length((uv - .5) * vec2(min(uAspect, 1.4), 1.)) * 1.25) * uFocus;
  vec4 mid = mix(texture(uImage, at), texture(uSoft, at), far);
  if (uShift > 0.) {
    vec4 a = mix(texture(uImage, at + s), texture(uSoft, at + s), far);
    vec4 b = mix(texture(uImage, at - s), texture(uSoft, at - s), far);
    mid = vec4(a.r, mid.g, b.b, max(mid.a, max(a.a, b.a)));
  }
  color = mid;
}`;

/** 亮的地方＋自己加的光源（給光暈、光線、橫向耀光用） */
export const BRIGHT = `${HEAD}
uniform sampler2D uImage;
uniform vec2 uLamp;
uniform float uAspect, uCutoff, uLampPower;
uniform vec3 uLight;
void main() {
  vec4 c = texture(uImage, uv);
  float l = max(lum(c.rgb), max(c.r, max(c.g, c.b)) * .8);
  vec3 b = c.rgb * smoothstep(uCutoff, min(1.05, uCutoff + .35), l);
  vec2 d = (uv - uLamp) * vec2(uAspect, 1.);
  float r2 = dot(d, d);
  float core = exp(-r2 * 260.) * 1.4 + exp(-r2 * 34.) * .55;
  color = vec4(b + mix(vec3(1.), uLight, .55) * core * uLampPower, 1.);
}`;

/** 整張圖平均多亮（r）、亮的地方占多少（g）：亮的圖自動少加一點光，字才不會被蓋掉 */
export const MEASURE = `${HEAD}
uniform sampler2D uImage, uBright;
void main() {
  vec2 s = vec2(0.);
  float w = .001;
  for (int y = 0; y < 16; y++) for (int x = 0; x < 16; x++) {
    vec2 at = (vec2(x, y) + .5) / 16.;
    vec4 c = texture(uImage, at);
    s += vec2(lum(c.rgb), min(1., lum(texture(uBright, at).rgb)) * max(c.a, .2));
    w += c.a;
  }
  color = vec4(min(vec2(1.), s / max(w, 24.)), 0., 1.);
}`;

export const COPY = `${HEAD}
uniform sampler2D uImage;
void main() { color = texture(uImage, uv); }`;

/** 高斯模糊：uStep 是每格的 uv 位移 */
export const BLUR = `${HEAD}
uniform sampler2D uImage;
uniform vec2 uStep;
void main() {
  vec4 s = texture(uImage, uv) * .1964825;
  s += (texture(uImage, uv + uStep * 1.4117647) + texture(uImage, uv - uStep * 1.4117647)) * .2969069;
  s += (texture(uImage, uv + uStep * 3.2941176) + texture(uImage, uv - uStep * 3.2941176)) * .0944704;
  s += (texture(uImage, uv + uStep * 5.1764706) + texture(uImage, uv - uStep * 5.1764706)) * .0103814;
  color = s;
}`;

/** 往光源的方向拉長（疊兩次就很長） */
export const RAYS = `${HEAD}
uniform sampler2D uImage;
uniform vec2 uLamp;
uniform float uReach;
void main() {
  vec3 s = vec3(0.);
  float w = 0.;
  for (int i = 0; i < 20; i++) {
    float k = float(i) / 20.;
    float g = 1. - k * .85;
    s += texture(uImage, mix(uv, uLamp, k * uReach)).rgb * g;
    w += g;
  }
  color = vec4(s / w, 1.);
}`;

/** 橫向耀光 */
export const STREAK = `${HEAD}
uniform sampler2D uImage;
uniform float uStep;
void main() {
  vec3 s = vec3(0.);
  float w = 0.;
  for (int i = -9; i <= 9; i++) {
    float g = exp(-abs(float(i)) * .26);
    s += texture(uImage, uv + vec2(float(i) * uStep, 0.)).rgb * g;
    w += g;
  }
  color = vec4(s / w, 1.);
}`;

export const FINAL = `${HEAD}${NOISE}
uniform sampler2D uImage, uNear, uWide, uRays, uStreaks, uMeasure;
uniform vec2 uLamp, uTurn, uSize;
uniform vec3 uShade, uLight, uHazeA, uHazeB;
uniform float uAspect, uDark, uTone, uContrast, uSaturation, uGlow, uRay, uStreak;
uniform float uHaze, uLeak, uDust, uRipple, uVignette, uGrain, uFrame, uSeed, uLampPower;
vec3 screen(vec3 a, vec3 b) { return a + b - a * clamp(b, 0., 1.); }
vec3 soft(vec3 a, vec3 b) {
  return mix(2. * a * b + a * a * (1. - 2. * b), sqrt(max(a, 0.)) * (2. * b - 1.) + 2. * a * (1. - b), step(.5, b));
}
/* 浮塵：每格一顆，沿著小圈飄，一輪剛好回到原位 */
float motes(vec2 p, float cell, float size, float edge, float few) {
  vec2 q = p / cell, i = floor(q);
  float s = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = i + vec2(x, y);
    float h = hash(g + uSeed + cell * 17.);
    if (h > few) continue;
    vec2 o = hash2(g + uSeed * 1.7 + cell);
    vec2 turn = vec2(uTurn.x * cos(h * 90.) - uTurn.y * sin(h * 90.), uTurn.x * sin(h * 90.) + uTurn.y * cos(h * 90.));
    vec2 at = g + .5 + (o - .5) * .7 + turn * (.12 + o.x * .2);
    float z = size * (.45 + o.y * .8);
    float dd = length(q - at) * cell;
    s += smoothstep(z, z * (1. - edge), dd) * (.35 + .65 * o.x) * (.65 + .35 * turn.x);
  }
  return s;
}
void main() {
  vec2 k = vec2(uAspect, 1.);
  vec2 p = (uv - .5) * k;
  vec4 base = texture(uImage, uv);
  float a = base.a;
  vec3 c = a > .001 ? base.rgb / a : vec3(0.);

  vec2 seenBy = texture(uMeasure, vec2(.5)).rg;
  /* 壓暗：越亮的圖壓越多，光才有地方亮 */
  float press = uDark * (.1 + .9 * smoothstep(.05, .7, seenBy.r));
  c = pow(c, vec3(1. + press * 1.7));
  c *= mix(vec3(1.), .5 * uShade / max(lum(uShade), .1) * .55 + .42, min(1., press * .9));
  /* 顏色：對比、飽和、暗部與亮部各染一個顏色 */
  c = clamp((c - .5) * (1. + uContrast) + .5, 0., 1.);
  c = clamp(mix(vec3(lum(c)), c, 1. + uSaturation), 0., 1.);
  float l = lum(c);
  vec3 dye = mix(uShade, uLight, smoothstep(.12, .88, l));
  vec3 toned = soft(c, clamp(dye + (.5 - lum(dye)) * .55, 0., 1.));
  toned = mix(toned, dye * (l * 1.25 + .04) / max(lum(dye), .16) * .75, .1);
  toned = mix(vec3(lum(toned)), toned, 1.18);
  toned += uShade * .16 * pow(1. - l, 3.);
  c = mix(c, clamp(toned, 0., 1.), uTone);

  /* 光 */
  vec2 d = (uv - uLamp) * k;
  float r = length(d);
  vec2 dir = d / max(r, 1e-4);
  float wave = sin(r * 60. + noise(dir * 3. + uTurn * .6) * 12. - atan(uTurn.y, uTurn.x));
  vec2 bend = dir * wave * uRipple * .05 * smoothstep(.0, .35, r) / k;
  float beams = (.35 + 1.3 * smoothstep(.25, .8, noise(dir * 7. + uTurn * .25 + 40.) * .6 + noise(dir * 19. - uTurn * .3 + 9.) * .4)) * smoothstep(.0, .3, r) + .5 * exp(-r * r * 40.);
  vec3 rays = texture(uRays, uv + bend).rgb * beams * uRay * 2.6;
  vec3 glow = (texture(uNear, uv).rgb * .75 + texture(uWide, uv).rgb * 1.05) * uGlow;
  vec3 streak = texture(uStreaks, uv).rgb * mix(vec3(1.), uLight, .5) * uStreak * 2.4;
  vec3 light = (rays + glow) * mix(vec3(1.), uLight, .35) + streak;
  light *= 1. / (1. + 7. * seenBy.g);
  /* 收住最亮的地方，中心留一點過曝 */
  light = light / (1. + .55 * light);

  float core = (exp(-r * r * 420.) * .6 + exp(-r * r * 60.) * .28 + exp(-r * r * 9.) * .26) * uLampPower;
  light += mix(vec3(1.), uLight, .65) * core;

  /* 彩色雜訊：兩層大片的雲，各一個顏色 */
  float n1 = fbm(p * 1.7 + uTurn * .22 + uSeed);
  float n2 = fbm(p * 1.3 - uTurn.yx * .2 + uSeed + 13.);
  vec3 mist = uHazeA * smoothstep(.42, .82, n1) + uHazeB * smoothstep(.46, .84, n2);
  /* 漏光：從畫面邊緣滲進來 */
  vec2 e1 = p - vec2(-.56 * uAspect + .05 * uTurn.x, .34 + .06 * uTurn.y);
  vec2 e2 = p - vec2(.54 * uAspect + .04 * uTurn.y, -.3 - .05 * uTurn.x);
  float ln = .55 + .9 * fbm(p * 2.2 + uTurn * .18 + 31.);
  vec3 leak = (exp(-dot(e1 * vec2(2.6, 1.1), e1 * vec2(2.6, 1.1))) * uLight + exp(-dot(e2 * vec2(2.2, 1.5), e2 * vec2(2.2, 1.5)) * 1.3) * mix(uLight, uHazeB, .55)) * ln;
  /* 浮塵：在光裡才看得清楚 */
  float seen = .22 + 1.5 * smoothstep(0., .8, lum(light));
  float dust = motes(p, .055, .0032, .8, .5) + motes(p + 3., .13, .0055, .7, .5) * .9 + motes(p + 7., .42, .034, .22, .42) * .3;
  vec3 air = mist * uHaze * .62 + leak * uLeak * .85 + mix(vec3(1.), uLight, .6) * dust * seen * uDust * 1.1;
  /* 暗的地方把雲加亮、亮的地方用雲染色，亮的圖才不會變白 */
  float bright = smoothstep(.35, .85, lum(c));
  vec3 stain = clamp(mist, 0., 1.);
  c *= mix(vec3(1.), .45 + .75 * stain / max(max(stain.r, max(stain.g, stain.b)), .25), bright * uHaze * .8 * smoothstep(0., .5, lum(stain) * 1.6));
  c = screen(c, air * (1. - bright * .55));

  /* 光可以照到透明的地方，其他只在有畫的地方 */
  vec3 lit = screen(c * a, light);
  float outA = max(a, clamp(max(light.r, max(light.g, light.b)), 0., 1.));

  float v = smoothstep(.35, 1.05, length((uv - .5) * vec2(mix(1., uAspect, .5), 1.1)) * 1.25);
  lit = mix(lit, lit * mix(vec3(.12), uShade, .35), v * uVignette * (1. - .7 * smoothstep(.4, .85, lum(lit))));
  float g = hash(floor(uv * uSize) + uFrame * 37.7) + hash(floor(uv * uSize) + uFrame * 11.3 + 5.) - 1.;
  float gl = lum(lit) / max(outA, .001);
  lit += g * uGrain * .2 * (.35 + .65 * (1. - abs(gl - .45) * 1.4)) * outA;
  vec4 done = vec4(clamp(lit, 0., outA), outA);
  color = done;
}`;
