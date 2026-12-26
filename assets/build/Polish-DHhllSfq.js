import{r as e}from"./rolldown-runtime-BLXQ4ufn.js";import{i as t}from"./shared-CAquHkaB.js";import{n,r,t as i}from"./settings-Z6BpoNeX.js";import{i as a}from"./vector-F0B_e6ko.js";import{t as o}from"./docFields-BZrLCkpg.js";import{i as s}from"./shared-GqQMye0j.js";import{l as c}from"./shared-DlQIcpZT.js";import{n as l}from"./ThumbChoice-LFlXEcpD.js";import{n as u}from"./shared-CPjkvWvE.js";var d=e(t(),1),f=`#version 300 es
in vec2 at;
out vec2 uv;
void main() { uv = at * .5 + .5; gl_Position = vec4(at, 0., 1.); }`,p=`#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
float lum(vec3 c) { return dot(c, vec3(.2627, .678, .0593)); }
`,m=`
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
}`,h=`${p}${m}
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
}`,g=`${p}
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
}`,_=`${p}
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
}`,v=`${p}
uniform sampler2D uImage;
void main() { color = texture(uImage, uv); }`,y=`${p}
uniform sampler2D uImage;
uniform vec2 uStep;
void main() {
  vec4 s = texture(uImage, uv) * .1964825;
  s += (texture(uImage, uv + uStep * 1.4117647) + texture(uImage, uv - uStep * 1.4117647)) * .2969069;
  s += (texture(uImage, uv + uStep * 3.2941176) + texture(uImage, uv - uStep * 3.2941176)) * .0944704;
  s += (texture(uImage, uv + uStep * 5.1764706) + texture(uImage, uv - uStep * 5.1764706)) * .0103814;
  color = s;
}`,b=`${p}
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
}`,x=`${p}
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
}`,S=`${p}${m}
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
}`,C=2,w=8,T=12,E=e=>{let t=Number.parseInt(e.slice(1),16);return[(t>>16)/255,(t>>8&255)/255,(t&255)/255]},D=class{canvas=document.createElement(`canvas`);#e;#t;#n=new Map;#r=new Map;maxSide;constructor(){let e=this.canvas.getContext(`webgl2`,{alpha:!0,premultipliedAlpha:!0,antialias:!1,preserveDrawingBuffer:!0});if(!e)throw Error(`這個瀏覽器不能用 WebGL2。`);this.#e=e,this.#t=!!(e.getExtension(`EXT_color_buffer_float`)??e.getExtension(`EXT_color_buffer_half_float`)),this.maxSide=Math.min(e.getParameter(e.MAX_TEXTURE_SIZE),e.getParameter(e.MAX_RENDERBUFFER_SIZE));let t=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,t),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0)}get lost(){return this.#e.isContextLost()}#i(e){let t=this.#n.get(e);if(t)return t;let n=this.#e,r=n.createProgram();for(let[t,i]of[[n.VERTEX_SHADER,f],[n.FRAGMENT_SHADER,e]]){let e=n.createShader(t);if(n.shaderSource(e,i),n.compileShader(e),n.attachShader(r,e),!n.getShaderParameter(e,n.COMPILE_STATUS)&&!n.isContextLost())throw Error(`後製的著色程式有錯：${n.getShaderInfoLog(e)}`)}if(n.bindAttribLocation(r,0,`at`),n.linkProgram(r),!n.getProgramParameter(r,n.LINK_STATUS)&&!n.isContextLost())throw Error(`後製的著色程式接不起來：${n.getProgramInfoLog(r)}`);let i=new Map,a=n.getProgramParameter(r,n.ACTIVE_UNIFORMS)??0;for(let e=0;e<a;e++){let t=n.getActiveUniform(r,e).name;i.set(t,n.getUniformLocation(r,t))}let o={id:r,at:i};return this.#n.set(e,o),o}#a(e,t,n){let r=this.#e,i=r.createTexture();r.bindTexture(r.TEXTURE_2D,i),n&&this.#t?r.texImage2D(r.TEXTURE_2D,0,r.RGBA16F,e,t,0,r.RGBA,r.HALF_FLOAT,null):r.texImage2D(r.TEXTURE_2D,0,r.RGBA8,e,t,0,r.RGBA,r.UNSIGNED_BYTE,null);for(let[e,t]of[[r.TEXTURE_MIN_FILTER,r.LINEAR],[r.TEXTURE_MAG_FILTER,r.LINEAR],[r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE],[r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE]])r.texParameteri(r.TEXTURE_2D,e,t);return i}#o(e,t,n=!0){let r=this.#e,i=Math.max(1,Math.round(e)),a=Math.max(1,Math.round(t)),o=this.#a(i,a,n),s=r.createFramebuffer();return r.bindFramebuffer(r.FRAMEBUFFER,s),r.framebufferTexture2D(r.FRAMEBUFFER,r.COLOR_ATTACHMENT0,r.TEXTURE_2D,o,0),{frame:s,texture:o,width:i,height:a}}#s(e,t){let n=`${e}x${t}`,r=this.#r.get(n);if(r)this.#r.delete(n);else{let n=this.#r.keys().next().value;this.#r.size>=C&&n!==void 0&&(this.#c(this.#r.get(n)),this.#r.delete(n));let i=(n,r=!0)=>{let i=n/Math.min(e,t);return this.#o(e*i,t*i,r)};r={image:this.#a(e,t,!1),lens:this.#o(e,t,!1),half:[i(270,!1),i(270,!1)],bright:i(270),measure:this.#o(1,1),near:[i(180),i(180)],wide:[i(60),i(60)],rays:[i(180),i(180)],streak:[i(135),i(135)]}}return this.#r.set(n,r),r}#c(e){let t=this.#e;t.deleteTexture(e.image);for(let n of[e.lens,...e.half,e.bright,e.measure,...e.near,...e.wide,...e.rays,...e.streak])t.deleteTexture(n.texture),t.deleteFramebuffer(n.frame)}#l(e,t,n,r={}){let i=this.#e,a=this.#i(e);i.useProgram(a.id),i.bindFramebuffer(i.FRAMEBUFFER,t?.frame??null),i.viewport(0,0,t?.width??this.canvas.width,t?.height??this.canvas.height);let o=0;for(let[e,t]of Object.entries(n)){i.activeTexture(i.TEXTURE0+o),i.bindTexture(i.TEXTURE_2D,t);let n=a.at.get(e);n&&i.uniform1i(n,o),o++}for(let[e,t]of Object.entries(r)){let n=a.at.get(e);n&&(typeof t==`number`?i.uniform1f(n,t):t.length===2?i.uniform2f(n,t[0],t[1]):i.uniform3f(n,t[0],t[1],t[2]))}i.drawArrays(i.TRIANGLE_STRIP,0,4)}#u(e,t,n){for(let r=0;r<t;r++){let t=n*(r+1),[i,a]=e;this.#l(y,a,{uImage:i.texture},{uStep:[t/i.width,0]}),this.#l(y,i,{uImage:a.texture},{uStep:[0,t/i.height]})}}run(e,t,n,r,i){let a=this.#e;(this.canvas.width!==t||this.canvas.height!==n)&&(this.canvas.width=t,this.canvas.height=n),a.disable(a.BLEND);let o=this.#s(t,n);a.activeTexture(a.TEXTURE0),a.bindTexture(a.TEXTURE_2D,o.image),a.pixelStorei(a.UNPACK_FLIP_Y_WEBGL,!0),a.pixelStorei(a.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),a.texImage2D(a.TEXTURE_2D,0,a.RGBA8,a.RGBA,a.UNSIGNED_BYTE,e);let s=r.amount/100,c=e=>e/100*s,l=t/n,u=[r.x/100,1-r.y/100],d=Math.max(1,Math.round(i.duration/w)),f=i.time/Math.max(.001,i.duration)*Math.PI*2*d,p=[Math.cos(f),Math.sin(f)],m=o.image;if((r.ripple||r.shift||r.focus)&&(r.focus&&(this.#l(v,o.half[0],{uImage:o.image}),this.#u(o.half,2,1)),this.#l(h,o.lens,{uImage:o.image,uSoft:o.half[0].texture},{uLamp:u,uTurn:p,uAspect:l,uRipple:c(r.ripple),uShift:c(r.shift),uFocus:Math.min(1,c(r.focus))}),m=o.lens.texture),r.glow||r.rays||r.streak||r.dark){this.#l(g,o.bright,{uImage:m},{uLamp:u,uAspect:l,uCutoff:r.cutoff/100,uLampPower:r.lamp/100,uLight:E(r.light)});let e={uImage:o.bright.texture};if(this.#l(_,o.measure,{uImage:m,uBright:o.bright.texture}),r.glow){let t=.5+r.glowSize/60;this.#l(v,o.near[0],e),this.#u(o.near,2,t*.8),this.#l(v,o.wide[0],{uImage:o.near[0].texture}),this.#u(o.wide,3,t*.75)}r.rays&&(this.#l(b,o.rays[1],e,{uLamp:u,uReach:.62}),this.#l(b,o.rays[0],{uImage:o.rays[1].texture},{uLamp:u,uReach:.4})),r.streak&&(this.#l(x,o.streak[1],e,{uStep:.006}),this.#l(x,o.streak[0],{uImage:o.streak[1].texture},{uStep:.034}))}let y=720/Math.min(t,n);this.#l(S,null,{uImage:m,uNear:o.near[0].texture,uWide:o.wide[0].texture,uRays:o.rays[0].texture,uStreaks:o.streak[0].texture,uMeasure:o.measure.texture},{uLamp:u,uTurn:p,uSize:[t*y,n*y],uShade:E(r.shade),uLight:E(r.light),uHazeA:E(r.hazeA),uHazeB:E(r.hazeB),uAspect:l,uDark:Math.min(1,c(r.dark)),uTone:Math.min(1,c(r.tone)),uContrast:r.contrast/100*s,uSaturation:r.saturation/100*s,uGlow:r.glow?c(r.glow):0,uRay:r.rays?c(r.rays):0,uStreak:r.streak?c(r.streak):0,uLampPower:c(r.lamp),uHaze:c(r.haze),uLeak:c(r.leak),uDust:c(r.dust),uRipple:c(r.ripple),uVignette:Math.min(1,c(r.vignette)),uGrain:c(r.grain),uFrame:Math.floor(i.time*T+.001)%97,uSeed:4})}},O=(e,t,r,i)=>({id:e,name:t,note:r,polish:{...n(),...i,preset:e}}),k=[O(`deep-sea`,`深海光`,`從水面照下來的光，帶一點波紋`,{saturation:14,dark:62,x:50,y:6,shade:`#0c2a6e`,light:`#a9f2ff`,hazeA:`#1f6dff`,hazeB:`#7a4be0`,tone:55,lamp:60,glow:55,glowSize:70,cutoff:62,rays:60,haze:45,dust:55,ripple:22,vignette:55,grain:14}),O(`starlight`,`星夜`,`冷藍的夜，橫向的耀光與浮塵`,{saturation:10,dark:58,x:72,y:16,shade:`#141a4a`,light:`#dfe6ff`,hazeA:`#3b57d9`,hazeB:`#a04fd0`,tone:45,lamp:34,glow:50,glowSize:45,cutoff:60,streak:62,haze:35,dust:70,shift:18,vignette:50,grain:16}),O(`dream`,`夢境`,`亮的地方暈開，邊緣柔焦`,{dark:10,x:50,y:20,contrast:4,shade:`#6a5aa8`,light:`#ffe3ef`,hazeA:`#9ac4ff`,hazeB:`#ffa6d2`,tone:30,glow:66,glowSize:80,cutoff:56,haze:20,dust:45,focus:16,grain:10,saturation:10}),O(`dawn`,`晨光`,`暖色的斜光從左上照進來`,{saturation:10,dark:22,x:12,y:4,shade:`#5a4a72`,light:`#ffd9a0`,hazeA:`#ffb46a`,hazeB:`#ff8f8f`,tone:45,lamp:34,glow:45,glowSize:70,cutoff:65,rays:78,leak:48,dust:60,vignette:25,grain:14}),O(`film`,`舊底片`,`漏光、褪色與粗顆粒`,{dark:12,x:50,y:40,contrast:-6,saturation:-16,shade:`#2c3f4a`,light:`#ffcf96`,hazeA:`#d98a4a`,hazeB:`#c9443a`,tone:60,glow:25,glowSize:60,cutoff:70,leak:65,shift:14,focus:12,vignette:45,grain:55}),O(`neon`,`霓虹`,`青與洋紅，光暈很重`,{dark:60,x:50,y:45,contrast:12,saturation:20,shade:`#2a0f5e`,light:`#8ff4ff`,hazeA:`#00b7ff`,hazeB:`#ff2f9e`,tone:45,glow:80,glowSize:55,cutoff:50,streak:35,haze:45,shift:26,vignette:50,grain:18}),O(`ember`,`餘燼`,`暗紅的底，火光與飄起的灰`,{saturation:16,dark:62,x:50,y:106,contrast:10,shade:`#3a0f18`,light:`#ffb25e`,hazeA:`#ff5a26`,hazeB:`#a3182e`,tone:60,lamp:70,glow:60,glowSize:65,cutoff:55,rays:30,haze:45,dust:75,vignette:60,grain:20}),O(`cinema`,`電影`,`青影、暖光，低飽和`,{dark:24,x:50,y:35,contrast:14,saturation:8,shade:`#0f3a4a`,light:`#ffd2a1`,hazeA:`#1f8a9c`,hazeB:`#c9763a`,tone:66,glow:45,glowSize:60,cutoff:68,streak:36,shift:8,focus:8,vignette:50,grain:20,haze:14}),O(`mystery`,`迷霧`,`灰綠的霧，看不清遠處`,{dark:30,x:50,y:30,contrast:-14,saturation:-40,shade:`#22342f`,light:`#cfe3d6`,hazeA:`#7fa894`,hazeB:`#5f7f86`,tone:60,glow:40,glowSize:90,cutoff:50,haze:48,dust:25,focus:18,vignette:55,grain:28}),O(`dread`,`不祥`,`抽掉顏色，只剩一點紅`,{dark:45,x:50,y:40,contrast:22,saturation:-62,shade:`#1c0b12`,light:`#e8dcd2`,hazeA:`#7a0f1e`,hazeB:`#3a1430`,tone:50,glow:25,glowSize:50,cutoff:65,haze:30,shift:22,focus:14,vignette:80,grain:48}),O(`magic`,`魔法`,`粉紫的雲與滿天光點`,{dark:22,x:50,y:20,saturation:10,shade:`#4a2a8a`,light:`#fff0c8`,hazeA:`#ff7ab8`,hazeB:`#7d8bff`,tone:35,lamp:30,glow:60,glowSize:60,cutoff:60,rays:35,haze:55,dust:90,shift:10,vignette:20,grain:8}),O(`sacred`,`聖光`,`正上方落下的金色光線`,{saturation:8,dark:40,x:50,y:-6,shade:`#4a3a5a`,light:`#ffe6a6`,hazeA:`#ffd27a`,hazeB:`#c9a0ff`,tone:45,lamp:80,glow:45,glowSize:80,cutoff:65,rays:95,dust:55,vignette:40,grain:10}),O(`print`,`印刷`,`只加紙的顆粒與一點套印偏移`,{contrast:-4,saturation:-8,shade:`#3a3550`,light:`#fff4e0`,tone:22,shift:11,vignette:10,grain:42}),O(`clear`,`清透`,`不改氣氛，只讓亮部通透一點`,{contrast:8,saturation:12,shade:`#33406a`,light:`#fff6ea`,tone:18,glow:34,glowSize:55,cutoff:66,vignette:12,grain:8})],A=e=>k.find(t=>t.id===e),j;function M(){if(j?.lost&&(j=void 0),j===void 0)try{j=new D}catch{j=null}return j}var N=()=>M()!==null,P={time:0,duration:8};function F(e,t,n=P){if(!r(t))return!0;let i=M(),{width:a,height:o}=e.canvas;if(!i||a<1||o<1)return!1;if(Math.max(a,o)>i.maxSide)throw Error(`加了後製的圖單邊最多 ${i.maxSide} px，請降低倍率。`);return i.run(e.canvas,a,o,t,n),e.save(),e.setTransform(1,0,0,1,0,0),e.globalAlpha=1,e.filter=`none`,e.globalCompositeOperation=`copy`,e.drawImage(i.canvas,0,0),e.restore(),!0}function I(e,t){return r(e)?(n,r)=>{t?.(n,r),F(n,e)}:t}var L=u(),R=(e,t)=>({width:e.width,height:e.height,draw:(n,r)=>{a(n,e,r),t?.(n,r)}}),z=(e,t=e.duration*.6)=>({width:e.width,height:e.height,draw:(n,r)=>{e.render?(n.setTransform(r,0,0,r,0,0),e.render(n,t)):a(n,e.frame(t),r)}});function B(e,t){if(!r(t))return e;let n=(n,r)=>{e.render?e.render(n,r):a(n,e.frame(r),n.getTransform().a),F(n,t,{time:r,duration:e.duration})};return{...e,heavy:!0,render:(e,t)=>{e.save(),n(e,t),e.restore()}}}var V=(e,t)=>d.useMemo(()=>B(e,t),[e,t]);function H(e){let t=d.useRef(null),n=e.use(e=>{let n=t.current;return n&&U(n,e)?n:e});return d.useEffect(()=>{t.current=n},[n]),n}function U(e,t){let n=new Set([...Object.keys(e),...Object.keys(t)]);n.delete(`polish`);for(let r of n)if(!Object.is(e[r],t[r]))return!1;return!0}var W=`none`,G=[{value:W,label:`沒有`},...k.map(e=>({value:e.id,label:e.name,description:e.note}))],K=208,q=6,J=[{amount:`lamp`,label:`光源`},{color:`light`,label:`光的顏色`},{amount:`rays`,label:`放射光線`},{amount:`streak`,label:`橫向耀光`},{amount:`glow`,label:`光暈`},{amount:`glowSize`,label:`光暈範圍`},{amount:`cutoff`,label:`多亮才發光`,hint:`光暈、光線與耀光都從這麼亮的地方散出來。`}],Y=[{amount:`tone`,label:`染色`},{color:`shade`,label:`暗部的顏色`},{amount:`dark`,label:`壓暗`}],X=[{amount:`haze`,label:`彩色光霧`},{color:`hazeA`,label:`光霧顏色 1`},{color:`hazeB`,label:`光霧顏色 2`},{amount:`leak`,label:`漏光`},{amount:`dust`,label:`浮塵`},{amount:`ripple`,label:`水波`}],Z=[{amount:`shift`,label:`紅藍錯位`},{amount:`focus`,label:`邊緣失焦`},{amount:`vignette`,label:`暗角`},{amount:`grain`,label:`底片顆粒`}];function Q({tool:e,sample:t,note:n}){let r=d.useMemo(()=>o(e),[e]),a=e.use(e=>e.polish),u=Math.min(1,K/Math.max(t.width,t.height)),f=Math.max(1,Math.round(t.width*u)),p=Math.max(1,Math.round(t.height*u)),m=d.useMemo(()=>{let e=document.createElement(`canvas`);e.width=f,e.height=p;let n=e.getContext(`2d`);return n&&t.draw(n,u),e},[t,f,p,u]),h=d.useMemo(()=>({base:m,waiting:new Map,seen:new Set}),[m]);d.useEffect(()=>{let e=0,t=()=>{let[n,r]=h.waiting.entries().next().value??[];n!==void 0&&r&&(h.waiting.delete(n),r(),e=requestAnimationFrame(t))};return e=requestAnimationFrame(t),()=>cancelAnimationFrame(e)},[h]);let g=d.useCallback((e,t,n)=>{e.drawImage(h.base,0,0);let r=A(t)?.polish;if(!r)return;let i=()=>F(e,r,{time:n*q,duration:q});h.seen.has(t)?(h.waiting.delete(t),i()):(h.seen.add(t),h.waiting.set(t,i))},[h]),_=e=>`amount`in e?L.jsx(r.Slide,{label:e.label,hint:e.hint,get:t=>t.polish?.[e.amount]??0,set:(t,n)=>{t.polish&&(t.polish[e.amount]=n)},min:0,max:100,unit:`%`},e.amount):L.jsx(r.Color,{label:e.label,get:t=>t.polish?.[e.color]??`#ffffff`,set:(t,n)=>{t.polish&&(t.polish[e.color]=n)}},e.color),v=(e,t,n,i)=>L.jsx(r.Slide,{label:t,get:t=>t.polish?.[e]??0,set:(t,n)=>{t.polish&&(t.polish[e]=n)},min:n,max:i,unit:`%`});return N()?L.jsxs(`div`,{className:`flex min-w-0 flex-col gap-4`,children:[L.jsx(l,{"aria-label":`後製風格`,options:G,value:a?a.preset||`custom`:W,onValueChange:t=>e.edit(e=>{let n=i(A(t)?.polish);n?e.polish=n:delete e.polish}),draw:g,thumbWidth:f,thumbHeight:p,period:q}),n?L.jsx(`p`,{className:`m-0 text-sm text-muted`,children:n}):null,a?L.jsxs(L.Fragment,{children:[v(`amount`,`整體強度`,0,150),L.jsxs(c,{title:`光`,defaultOpen:!1,persistKey:`polish:light`,children:[v(`x`,`光源左右`,-20,120),v(`y`,`光源上下`,-20,120),J.map(_)]}),L.jsxs(c,{title:`顏色`,defaultOpen:!1,persistKey:`polish:color`,children:[Y.map(_),v(`contrast`,`對比`,-50,50),v(`saturation`,`鮮豔`,-100,100)]}),L.jsx(c,{title:`空氣`,defaultOpen:!1,persistKey:`polish:air`,children:X.map(_)}),L.jsx(c,{title:`鏡頭與底片`,defaultOpen:!1,persistKey:`polish:lens`,children:Z.map(_)})]}):null]}):L.jsx(s,{tone:`warning`,children:`這個瀏覽器不能加後製（要用 WebGL2）。請更新瀏覽器，或在瀏覽器設定打開「硬體加速」。`})}var $=(e,t,n)=>({value:`polish`,label:`後製`,content:L.jsx(Q,{tool:e,sample:t,note:n})}),ee={Tab:function({tool:e,picture:t,finish:n,clip:r}){let i=d.useMemo(()=>r?z(r):R(t,n),[r,t,n]);return L.jsx(Q,{tool:e,sample:i})},finish:I,clip:B};export{B as a,V as c,A as d,R as i,F as l,Q as n,$ as o,z as r,H as s,ee as t,I as u};