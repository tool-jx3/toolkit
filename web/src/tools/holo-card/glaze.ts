/**
 * 閃膜的反光：WebGL，一層一層疊上去。照卡片轉的角度算每一點映到哪一盞燈。
 * 預覽、匯出的圖與動畫、玩家的 HTML 用同一份：用 `toString()` 放進 HTML，不可以用到函式外面的東西。
 */
export type GlazeSource = HTMLCanvasElement | OffscreenCanvas | HTMLImageElement;
export interface GlazeLayer<S = GlazeSource> {
  /** 灰階圖：左邊是範圍；有花樣的再接兩格輪流亮的花樣 */
  map: S;
  tiles: 1 | 3;
  /** 閃膜 0、金屬 1、拉絲 2、亮粉 3、珍珠 4、上光 5 */
  kind: number;
  /** 五個顏色 */
  stops: readonly string[];
  tint: string;
  /** 0＝用 tint、1＝照圖的顏色、2＝跟著角度變色 */
  tone: 0 | 1 | 2;
  power: number;
  size: number;
  keep: number;
  raise: number;
  seed: number;
}
export interface GlazeLight {
  gloss: number;
  glow: number;
  dim: number;
  room: number;
}
export interface Glaze {
  /** 換卡面與每一層（同一張圖不會重傳） */
  load(front: GlazeSource, layers: readonly GlazeLayer[]): void;
  /** u、v：左右、上下轉了多少（-1～1） */
  draw(u: number, v: number, light: GlazeLight, width: number, height: number): void;
  lost(): boolean;
  destroy(): void;
}

export function foilGlaze(canvas: HTMLCanvasElement | OffscreenCanvas): Glaze | null {
  const found = canvas.getContext('webgl', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    preserveDrawingBuffer: true,
  }) as WebGLRenderingContext | null;
  if (!found) return null;
  const gl = found;
  const VERT = 'attribute vec2 a;varying vec2 q;void main(){q=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
  /* q：畫面座標（下面是 0）；圖片的上面是 0，所以讀圖要翻過來 */
  const HEAD = `precision highp float;
varying vec2 q;
uniform sampler2D uPrev;
uniform sampler2D uBase;
uniform sampler2D uMap;
uniform mat3 uTurn;
uniform float uRoom;
const vec2 CARD=vec2(750.,1050.);
vec3 lin(vec3 c){return pow(max(c,0.),vec3(2.2));}
vec3 out3(vec3 c){return pow(clamp(c,0.,1.),vec3(1./2.2));}
float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
float bar(float s,float c,float w,float e){return 1.-smoothstep(max(w-e,0.),w+e,abs(s-c));}
/* 四周的燈：r 是反射的方向，e 是多糊 */
vec3 room(vec3 r,float e){
  float a=atan(r.x,r.z)+r.y*.42;
  float up=r.y*.5+.5;
  if(uRoom<.5){
    float k=.09+.2*up+1.2*bar(a,-1.02,.17,e)+.75*bar(a,-.52,.05,e)+1.35*bar(a,.02,.19,e)+.7*bar(a,.5,.05,e)+1.15*bar(a,.98,.17,e);
    return vec3(k)*vec3(1.,.985,.96);
  }
  if(uRoom<1.5){
    float b=atan(r.x,r.z);
    float x=bar(b,-.3,.2,e)+bar(b,.18,.2,e)+.8*bar(b,.95,.2,e)+.8*bar(b,-1.05,.2,e);
    float y=bar(r.y,.24,.15,e)+bar(r.y,-.13,.15,e);
    return vec3(.12,.13,.17)+.22*up*vec3(.7,.85,1.)+1.35*x*y*vec3(1.,.97,.88);
  }
  if(uRoom<2.5)
    return vec3(.07,.05,.13)+.12*up
      +1.4*bar(a,-.62,.16,e)*vec3(1.,.18,.62)+1.4*bar(a,.05,.12,e)*vec3(.2,.85,1.)
      +1.3*bar(a,.62,.17,e)*vec3(.62,.3,1.)+1.1*bar(a,1.15,.1,e)*vec3(1.,.75,.3)+1.1*bar(a,-1.2,.12,e)*vec3(.25,.6,1.);
  vec3 sky=mix(vec3(1.05,.42,.16),vec3(.16,.24,.55),smoothstep(-.3,.55,r.y+a*.12));
  return sky*.55+1.7*bar(a,.1,.13,e)*vec3(1.,.8,.5)+.6*bar(a,-.8,.22,e)*vec3(1.,.5,.4)+.6*bar(a,.95,.2,e)*vec3(.5,.6,1.);
}
/* 卡片上的一點，法線偏 n，映到哪個方向 */
vec3 bounce(vec2 p,vec2 n){
  vec3 at=uTurn*vec3(p,0.);
  return reflect(normalize(at-vec3(0.,0.,3.2)),normalize(uTurn*normalize(vec3(n,1.))));
}
vec2 spot(vec2 uv){return vec2((uv.x-.5)*2.*CARD.x/CARD.y,(.5-uv.y)*2.);}
`;
  const BASE = `uniform float uDim;
void main(){
  vec2 uv=vec2(q.x,1.-q.y);
  vec4 b=texture2D(uBase,uv);
  vec2 p=spot(uv);
  vec3 r=bounce(p,vec2(0.));
  float d=length(vec2(r.x,r.y-.05));
  float pool=exp(-d*d*3.4);
  gl_FragColor=vec4(out3(lin(b.rgb)*mix(1.,.05+1.25*pool,uDim)),1.);
}`;
  const LAYER = `uniform float uTiles;
uniform float uKind;
uniform vec3 uStops[5];
uniform vec3 uTint;
uniform float uTone;
uniform float uPower;
uniform float uSize;
uniform float uKeep;
uniform float uRaise;
uniform float uSeed;
float tile(vec2 uv,float n){
  float x=clamp(uv.x,.5/CARD.x,1.-.5/CARD.x);
  return texture2D(uMap,vec2((x+n)/uTiles,clamp(uv.y,0.,1.))).r;
}
float hash(vec2 p){
  vec3 k=fract(vec3(p.xyx)*.1031);
  k+=dot(k,k.yzx+33.33);
  return fract((k.x+k.y)*k.z);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
}
vec3 stop(float n){
  vec3 c=uStops[0];
  for(int i=1;i<5;i++)if(abs(float(i)-n)<.5)c=uStops[i];
  return c;
}
vec3 ramp(float t){
  t=fract(t)*5.;
  float i=floor(t);
  return mix(stop(i),stop(mod(i+1.,5.)),smoothstep(0.,1.,t-i));
}
/* 圖自己的顏色，鮮一點、亮一點 */
vec3 rich(vec3 c){
  float l=luma(c);
  return clamp(pow(clamp(mix(vec3(l),c,1.4),0.,1.),vec3(.78))*1.06,0.,1.);
}
vec3 over(vec3 a,vec3 b){return 1.-(1.-a)*(1.-clamp(b,0.,1.));}
void main(){
  vec2 uv=vec2(q.x,1.-q.y);
  vec3 now=texture2D(uPrev,q).rgb;
  gl_FragColor=vec4(now,1.);
  float m=tile(uv,0.);
  vec2 slope=vec2(0.);
  if(uRaise>0.){
    for(int i=0;i<8;i++){
      float a=float(i)*.7853982;
      vec2 d=vec2(cos(a),sin(a));
      slope+=d*(tile(uv+d*2.5/CARD,0.)+.7*tile(uv+d*6./CARD,0.)+.4*tile(uv+d*11./CARD,0.));
    }
    /* 邊緣外面的影子 */
    float shade=tile(uv+vec2(-3.,-5.)/CARD,0.)*(1.-m);
    now*=1.-shade*.4*uRaise;
    gl_FragColor.rgb=now;
  }
  if(m<.004)return;
  vec3 base=texture2D(uBase,uv).rgb;
  vec2 px=uv*CARD;
  vec2 p=spot(uv);
  vec2 n=vec2(-slope.x,slope.y)*.16*uRaise;
  vec3 c=now;
  float amt=m*uPower;
  if(uKind<.5){
    vec3 r=bounce(p,n);
    float t=dot(r.xy,vec2(1.45,.95))+dot(p,vec2(.26,.18));
    float swing=r.x*3.3+r.y*2.3+p.x*.8;
    float shine=.62+.5*luma(room(r,.24));
    float a=tile(uv,1.)*(.2+.8*(.5+.5*sin(swing)))*shine;
    float b=tile(uv,2.)*(.2+.8*(.5-.5*sin(swing)))*shine;
    vec3 k1=uTone>.5&&uTone<1.5?rich(base):ramp(t);
    vec3 k2=uTone>.5&&uTone<1.5?over(rich(base),vec3(.18)):ramp(t+.23);
    vec3 g=clamp(k1*a,0.,1.)*amt;
    c=c/(1.-g*.93);
    vec3 h=clamp(k2*b,0.,1.)*amt;
    c=min(c,1.)/(1.-h*.93);
    c=over(min(c,1.),(g+h)*.3);
    /* 白的地方加亮看不出來：改成染上顏色 */
    float pale=smoothstep(.5,.92,luma(base));
    vec3 dye=now*(1.-(1.-k1)*clamp(a*amt*.8,0.,1.))*(1.-(1.-k2)*clamp(b*amt*.8,0.,1.));
    c=mix(c,over(dye,(g+h)*.12),pale*.85);
  }else if(uKind<2.5){
    float grain=0.;
    float soft=.07;
    if(uKind>1.5){
      grain=noise(vec2(px.x*.018,px.y*1.15/uSize)+uSeed)+.5*noise(vec2(px.x*.05,px.y*2.3/uSize)+uSeed);
      n.y+=(grain-.75)*.3;
      n.x+=(grain-.75)*.1;
      soft=.2;
    }
    /* 金屬片不會真的完全平 */
    n+=(vec2(noise(p*2.3/uSize+uSeed),noise(p*2.3/uSize+uSeed+31.))-.5)*.16;
    vec3 r=bounce(p,n);
    vec3 lamp=room(r,soft);
    float l=luma(base);
    vec3 tint=uTone<.5?uTint:uTone<1.5?rich(base):ramp(dot(r.xy,vec2(1.1,.8))+dot(p,vec2(.2,.16)));
    vec3 metal=lin(tint)*(lamp*1.12+.05);
    float line=uTone>.5&&uTone<1.5?1.:mix(1.,smoothstep(-.02,.72,l)*1.12,uKeep);
    metal*=line;
    /* 本來就是黑的（字的底、線條）留著黑的 */
    if(uTone<.5||uTone>1.5)amt*=mix(1.,smoothstep(.12,.42,l),uKeep*uKeep);
    else metal+=lin(mix(tint,vec3(1.),.3))*max(luma(lamp)-.3,0.)*.3+lamp*.035;
    metal+=lin(mix(tint,vec3(1.),.6))*pow(max(luma(lamp)-.75,0.),2.)*.75*mix(1.,.25+.75*l,uKeep);
    if(uKind>1.5)metal*=.86+.28*grain;
    c=mix(c,out3(metal),amt);
  }else if(uKind<3.5){
    vec3 r=bounce(p,n);
    float swing=r.x*9.+r.y*7.;
    float shine=.55+.6*luma(room(r,.3));
    vec3 add=vec3(0.);
    float cover=0.;
    for(int j=0;j<3;j++){
      float w=float(j);
      float cell=(5.6+w*3.6)*uSize;
      /* 每一批轉不同的角度，才看不出格子 */
      float o=.6+w*1.13;
      vec2 g=mat2(cos(o),-sin(o),sin(o),cos(o))*px/cell+w*17.3+uSeed*1.7;
      vec2 id=floor(g);
      float h=hash(id);
      float h2=hash(id+71.7);
      vec2 f=fract(g)-.5-(vec2(hash(id+13.1),hash(id+37.9))-.5)*.5;
      float a=h*6.283;
      f=abs(mat2(cos(a),-sin(a),sin(a),cos(a))*f);
      float big=.14+.13*hash(id+53.3);
      float flake=(1.-smoothstep(big,big+.1,max(f.x*.87+f.y*.5,f.y)))*step(.3,hash(id+91.));
      float spark=pow(.5+.5*cos(h2*6.283+swing*(.55+h*.9)),18.);
      vec3 k=uTone>1.5?ramp(h2+swing*.05):uTone>.5?rich(base):mix(uTint,ramp(h2),.3);
      add+=flake*(k*(.06+.3*h*h)+mix(k,vec3(1.),.12)*spark*1.25)*shine;
      cover=max(cover,flake*(.2+.3*h));
    }
    /* 偶爾一顆特別亮的 */
    vec2 g=px/(74.*uSize)+uSeed*2.3;
    vec2 id=floor(g);
    vec2 f=(fract(g)-.5-(vec2(hash(id+3.),hash(id+9.))-.5)*.55)*(1.6+hash(id+5.));
    float on=pow(.5+.5*cos(hash(id+21.)*6.283+swing*.8),26.);
    float ray=max(0.,1.-length(f)*2.6);
    float star=ray*ray*(.012/(abs(f.x)+.012)+.012/(abs(f.y)+.012))+pow(ray,7.)*1.6;
    add+=star*on*1.5;
    c=mix(c,c*.72+rich(base)*.1,cover*amt);
    c=over(c,add*amt);
  }else if(uKind<4.5){
    n+=(vec2(noise(p*1.7/uSize+uSeed),noise(p*1.7/uSize+uSeed+31.))-.5)*.3;
    vec3 r=bounce(p,n);
    float t=dot(r.xy,vec2(1.5,1.1))+dot(p,vec2(.3,.2));
    vec3 film=.5+.5*cos(6.283*(t+vec3(0.,.33,.67)));
    vec3 k=uTone>1.5?mix(film,vec3(1.),.25):uTone>.5?mix(rich(base),vec3(1.),.35):mix(uTint,film,.25);
    float shine=.35+.85*luma(room(r,.38));
    float l=luma(base);
    c=mix(c,over(c,k*shine*.62*mix(1.,.3+.8*l,uKeep)),amt);
    c=mix(c,c*(.86+.3*k),amt*.7);
  }else{
    vec3 r=bounce(p,n);
    vec3 lamp=room(r,.05);
    vec3 deep=rich(base)*.93;
    c=mix(c,mix(c,deep,.65),amt);
    c=over(c,out3(lamp*.42)*uTintOr()*amt*.62*smoothstep(.2,1.1,luma(lamp)));
  }
  gl_FragColor.rgb=clamp(c,0.,1.);
}`.replace('uTintOr()', '(uTone<.5?mix(uTint,vec3(1.),.5):vec3(1.))');
  /* 膜多出來的光才暈開，白的紙不會 */
  const BRIGHT = `uniform vec2 uStep;
void main(){
  vec3 sum=vec3(0.);
  for(int i=0;i<4;i++){
    vec2 d=vec2(mod(float(i),2.)-.5,floor(float(i)*.5)-.5)*uStep;
    vec2 at=q+d;
    sum+=max(texture2D(uPrev,at).rgb-texture2D(uBase,vec2(at.x,1.-at.y)).rgb*.92-.1,0.);
  }
  gl_FragColor=vec4(sum*.25,1.);
}`;
  const BLUR = `uniform vec2 uStep;
void main(){
  vec3 sum=vec3(0.);
  float all=0.;
  for(int i=-8;i<=8;i++){
    float k=exp(-float(i*i)/26.);
    sum+=texture2D(uPrev,q+uStep*float(i)).rgb*k;
    all+=k;
  }
  gl_FragColor=vec4(sum/all,1.);
}`;
  const LAST = `uniform sampler2D uGlowMap;
uniform float uGlow;
uniform float uGloss;
void main(){
  vec2 uv=vec2(q.x,1.-q.y);
  vec3 c=texture2D(uPrev,q).rgb;
  c=1.-(1.-c)*(1.-clamp(texture2D(uGlowMap,q).rgb*uGlow*1.5,0.,1.));
  vec3 r=bounce(spot(uv),vec2(0.));
  vec3 lamp=room(r,.34);
  c=1.-(1.-c)*(1.-clamp(lamp*uGloss*.2,0.,1.));
  float a=texture2D(uBase,uv).a;
  gl_FragColor=vec4(c*a,a);
}`;
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.disable(gl.BLEND);
  gl.disable(gl.DEPTH_TEST);
  const activate = gl.useProgram.bind(gl);
  const program = (body: string) => {
    const id = gl.createProgram() as WebGLProgram;
    for (const [type, text] of [
      [gl.VERTEX_SHADER, VERT],
      [gl.FRAGMENT_SHADER, HEAD + body],
    ] as const) {
      const s = gl.createShader(type) as WebGLShader;
      gl.shaderSource(s, text);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost())
        throw new Error(`閃膜的著色程式有錯：${gl.getShaderInfoLog(s)}`);
      gl.attachShader(id, s);
      gl.deleteShader(s);
    }
    gl.bindAttribLocation(id, 0, 'a');
    gl.linkProgram(id);
    const names: Record<string, WebGLUniformLocation | null> = {};
    return {
      id,
      at: (n: string) => {
        if (!(n in names)) names[n] = gl.getUniformLocation(id, n);
        return names[n]!;
      },
    };
  };
  type Program = ReturnType<typeof program>;
  const [base, layer, bright, blur, last] = [BASE, LAYER, BRIGHT, BLUR, LAST].map(program) as [
    Program,
    Program,
    Program,
    Program,
    Program,
  ];
  const texture = () => {
    const t = gl.createTexture() as WebGLTexture;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  interface Target {
    frame: WebGLFramebuffer;
    map: WebGLTexture;
    w: number;
    h: number;
  }
  let targets: Target[] = [];
  const drop = () => {
    for (const t of targets) {
      gl.deleteFramebuffer(t.frame);
      gl.deleteTexture(t.map);
    }
    targets = [];
  };
  const resize = (w: number, h: number) => {
    if (canvas.width === w && canvas.height === h && targets.length) return;
    canvas.width = w;
    canvas.height = h;
    drop();
    const [sw, sh] = [Math.max(2, w >> 2), Math.max(2, h >> 2)];
    for (const [tw, th] of [
      [w, h],
      [w, h],
      [sw, sh],
      [sw, sh],
    ] as const) {
      const map = texture();
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, tw, th, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      const frame = gl.createFramebuffer() as WebGLFramebuffer;
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, map, 0);
      targets.push({ frame, map, w: tw, h: th });
    }
  };
  const sent = new Map<GlazeSource, WebGLTexture>();
  const send = (s: GlazeSource) => {
    const had = sent.get(s);
    if (had) return had;
    const t = texture();
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s);
    sent.set(s, t);
    return t;
  };
  const rgb = (c: string) => {
    const v = Number.parseInt(c.slice(1, 7), 16);
    return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
  };
  let front: WebGLTexture | null = null;
  let list: { l: GlazeLayer; map: WebGLTexture }[] = [];
  const bind = (p: Program, unit: number, name: string, t: WebGLTexture | null) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.uniform1i(p.at(name), unit);
  };
  const paint = (to: Target | null) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.frame : null);
    gl.viewport(0, 0, to ? to.w : canvas.width, to ? to.h : canvas.height);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  return {
    load(source, layers) {
      const used = new Set<GlazeSource>([source, ...layers.map((l) => l.map)]);
      for (const [s, t] of sent)
        if (!used.has(s)) {
          gl.deleteTexture(t);
          sent.delete(s);
        }
      gl.activeTexture(gl.TEXTURE0);
      front = send(source);
      list = layers.map((l) => ({ l, map: send(l.map) }));
    },
    draw(u, v, light, width, height) {
      if (!front || gl.isContextLost()) return;
      gl.activeTexture(gl.TEXTURE0);
      resize(width, height);
      /* 轉的角度，一欄一欄放 */
      const [a, b] = [u * 0.6, v * 0.42];
      const [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
      const turn = [ca, 0, -sa, sa * sb, cb, ca * sb, sa * cb, -sb, ca * cb];
      const start = (p: Program, prev: WebGLTexture | null) => {
        activate(p.id);
        gl.uniformMatrix3fv(p.at('uTurn'), false, turn);
        gl.uniform1f(p.at('uRoom'), light.room);
        if (prev) bind(p, 0, 'uPrev', prev);
        bind(p, 1, 'uBase', front);
      };
      let [now, next] = [targets[0]!, targets[1]!];
      start(base, null);
      gl.uniform1f(base.at('uDim'), light.dim);
      paint(now);
      for (const { l, map } of list) {
        start(layer, now.map);
        bind(layer, 2, 'uMap', map);
        gl.uniform1f(layer.at('uTiles'), l.tiles);
        gl.uniform1f(layer.at('uKind'), l.kind);
        gl.uniform3fv(layer.at('uStops[0]'), l.stops.slice(0, 5).flatMap(rgb));
        gl.uniform3fv(layer.at('uTint'), rgb(l.tint));
        gl.uniform1f(layer.at('uTone'), l.tone);
        gl.uniform1f(layer.at('uPower'), l.power);
        gl.uniform1f(layer.at('uSize'), l.size);
        gl.uniform1f(layer.at('uKeep'), l.keep);
        gl.uniform1f(layer.at('uRaise'), l.raise);
        gl.uniform1f(layer.at('uSeed'), l.seed % 97);
        paint(next);
        [now, next] = [next, now];
      }
      const [one, two] = [targets[2]!, targets[3]!];
      if (light.glow > 0 && list.length) {
        start(bright, now.map);
        gl.uniform2f(bright.at('uStep'), 2 / now.w, 2 / now.h);
        paint(one);
        start(blur, one.map);
        gl.uniform2f(blur.at('uStep'), (now.w / 750) * (1 / one.w), 0);
        paint(two);
        start(blur, two.map);
        gl.uniform2f(blur.at('uStep'), 0, (now.w / 750) * (1 / one.h));
        paint(one);
      }
      start(last, now.map);
      bind(last, 3, 'uGlowMap', one.map);
      gl.uniform1f(last.at('uGlow'), list.length ? light.glow : 0);
      gl.uniform1f(last.at('uGloss'), light.gloss);
      paint(null);
    },
    lost: () => gl.isContextLost(),
    destroy() {
      drop();
      for (const t of sent.values()) gl.deleteTexture(t);
      sent.clear();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
