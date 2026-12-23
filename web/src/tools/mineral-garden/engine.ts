/**
 * 畫礦石的 WebGL2 引擎：晶體是在片段著色器裡追光線畫的（進去、在裡面反射幾次、照走過的長度染色、再出來），
 * 所以看得到對面的稜線、色帶與內含物。工具的預覽、匯出與玩家的 HTML 用同一份。
 *
 * `gemEngine` 是自給自足的函式（匯出時用 toString() 放進 HTML），裡面不可以用到函式外面的東西；型別除外。
 * 「同一份設定、同樣的時間（0～1 的一輪）畫出同樣的圖」，匯出的動畫才接得起來。
 */
import type { GemLook, GemScene, Lamp } from './look';
import type { SceneryKit } from './scenery';
import type { Cluster, Crystal, CrystalKit, Solid, Turn, Vec3 } from './solids';

export interface GemView {
  /** 度 */
  yaw: number;
  pitch: number;
  zoom: number;
}
export interface GemEngine {
  readonly canvas: HTMLCanvasElement;
  setLook(look: GemLook | null): void;
  setScene(scene: GemScene): void;
  setView(view: GemView): void;
  getView(): GemView;
  /** 長到多少 0～1 */
  /** steady：鏡頭照長好的樣子擺，不跟著它拉遠 */
  setGrowth(g: number, steady?: boolean): void;
  /** 揭曉時的光芒 0～1 */
  setBurst(b: number): void;
  resize(width: number, height: number): void;
  /** 畫在畫布上；phase 是一輪裡的 0～1，turn 是另外多轉幾度 */
  render(phase: number, turn?: number): void;
  /** 以 width × height 畫一張到 ctx（畫完要自己 resize 回來） */
  shoot(
    ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    width: number,
    height: number,
    phase: number,
    turn?: number,
  ): void;
  /** 滑鼠、手指轉動與縮放；回傳取消函式 */
  orbit(onChange: () => void): () => void;
  cluster(): Cluster | null;
  dispose(): void;
}

export function gemEngine(
  canvas: HTMLCanvasElement,
  kit: CrystalKit,
  scenery: SceneryKit,
): GemEngine {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    premultipliedAlpha: true,
    preserveDrawingBuffer: true,
  }) as WebGL2RenderingContext;
  if (!gl) throw new Error('webgl2');
  const MAXP = 36;
  const HEAD = '#version 300 es\nprecision highp float;\nprecision highp int;\n';
  const ENV = `
uniform vec3 uSun,uSunC,uAmb,uSky,uLow3;
vec3 env(vec3 d,float blur){
  float y=d.y;
  vec3 c=mix(uLow3,uSky,smoothstep(-.35,.6,y));
  float a=atan(d.z,d.x);
  float w=mix(.06,.6,blur);
  float strip=smoothstep(.45-w,.45+w,sin(a*3.+.9))*smoothstep(-.05-w,.2+w,y)*smoothstep(1.02+w,.8-w,y);
  float roof=smoothstep(.86-w,.9+w,y);
  c+=(uSky*1.5+uSunC*.22)*(strip*.75+roof*.42)*mix(1.,.55,blur);
  c*=1.-.55*smoothstep(.1+w,-.25-w,y)*(1.-blur*.5);
  float s=max(dot(d,uSun),0.);
  c+=uSunC*(pow(s,mix(180.,14.,blur))*mix(5.,.7,blur)+pow(s,5.)*.22);
  return c;
}
vec3 tone(vec3 c){c=max(c,0.);c=mix(c,1.-exp(-c*1.25),smoothstep(.45,1.1,max(c.r,max(c.g,c.b))));return pow(c,vec3(.4545));}
float hash(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec3 hash3(float n){return fract(sin(vec3(n,n+1.7,n+3.1)*vec3(43.17,71.33,19.91))*vec3(4375.5,2257.1,3141.7));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;

  /* ---------- 晶體 ---------- */
  const GEM_V = `${HEAD}
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in float aI;
uniform mat4 uVP;uniform mat3 uR;uniform float uS;uniform vec3 uC;
out vec3 vP;out vec3 vW;flat out vec3 vN;flat out int vI;
void main(){vP=aP;vN=aN;vI=int(aI+.5);vW=uR*aP*uS+uC;gl_Position=uVP*vec4(vW,1.);}`;
  const GEM_F = (inside: number) => `${HEAD}
#define INSIDE ${inside}
in vec3 vP;in vec3 vW;flat in vec3 vN;flat in int vI;out vec4 o;
uniform mat3 uR;uniform float uS,uCut;uniform vec3 uEye;
uniform vec4 uPl[${MAXP}];uniform int uN;uniform float uRad;
uniform vec4 uUp;uniform vec3 uA,uB,uD;uniform int uZone;uniform float uBands;
uniform float uClear,uDepth,uIor,uF0,uSoft,uMetal,uFilm,uLines,uEdge,uMuch,uTint,uT,uSeed;
uniform vec3 uIn,uGlow,uUv;
${ENV}
float gauge(vec3 p){if(uN==0)return length(p)/uRad;float g=0.;for(int i=0;i<uN;i++)g=max(g,dot(uPl[i].xyz,p)/uPl[i].w);return g;}
/* 從晶體裡面看出去的亮光：四周多幾片柔光板，轉動時稜面才會一閃一閃 */
vec3 inner(vec3 d){
  float a=atan(d.z,d.x);
  float p1=smoothstep(.1,.75,sin(a*2.+.6+d.y*1.3))*smoothstep(-.75,-.2,d.y)*smoothstep(.95,.5,d.y);
  float p2=smoothstep(.55,.9,sin(a*5.-d.y*4.));
  return env(d,.12)*1.15+(uSky*1.05+uSunC*.42)*p1+(uSky*.35+uAmb*.4)*p2*.6+uSky*.13;}
float leave(vec3 p,vec3 d,out vec3 n){
  if(uN==0){float b=dot(p,d);float t=-b+sqrt(max(b*b-dot(p,p)+uRad*uRad,0.));n=normalize(p+d*t);return max(t,0.);}
  float t=1e3;n=vec3(0,1,0);
  for(int i=0;i<uN;i++){float k=dot(uPl[i].xyz,d);if(k>1e-4){float s=(uPl[i].w-dot(uPl[i].xyz,p))/k;if(s<t){t=s;n=uPl[i].xyz;}}}
  return max(t,0.);}
/* 進到縮小成 k 倍的同一個形狀要走多遠；沒碰到是 −1 */
float enter(vec3 p,vec3 d,float k){
  if(uN==0){float r=uRad*k,b=dot(p,d),q=b*b-dot(p,p)+r*r;return q<0.?-1.:-b-sqrt(q);}
  float a=-1e3,z=1e3;
  for(int i=0;i<uN;i++){float v=dot(uPl[i].xyz,d),s=uPl[i].w*k-dot(uPl[i].xyz,p);
    if(abs(v)<1e-4){if(s<0.)return -1.;}else if(v<0.)a=max(a,s/v);else z=min(z,s/v);}
  return a<z?a:-1.;}
vec3 hue(float h){return clamp(abs(fract(h+vec3(0,.667,.333))*6.-3.)-1.,0.,1.);}
vec3 body(vec3 p){
  float h=clamp(dot(uUp.xyz,p)+uUp.w,0.,1.);vec3 c=uA;
  if(uZone==1)c=h<.5?mix(uA,uB,h*2.):mix(uB,uD,h*2.-1.);
  else if(uZone==2)c=mix(mix(uA,uB,smoothstep(.2,.62,h)),uD,smoothstep(.6,.86,h));
  else if(uZone==3){float g=gauge(p);c=mix(mix(uA,uB,smoothstep(.3,.55,g)),uD,smoothstep(.68,.84,g));}
  else if(uZone==4){float g=gauge(p)*uBands;float f=fract(g),k=mod(floor(g),3.);vec3 a=k<.5?uA:k<1.5?uB:uD,b=k<.5?uB:k<1.5?uD:uA;c=mix(a,b,smoothstep(.62,.98,f));}
  else if(uZone==5){float g=h*uBands*2.+noise(p*3.+uSeed)*.5;float f=fract(g),k=mod(floor(g),3.);vec3 a=k<.5?uA:k<1.5?uB:uD,b=k<.5?uB:k<1.5?uD:uA;c=mix(a,b,smoothstep(.7,1.,f));}
  else if(uZone==6){c=mix(uA,uD,smoothstep(-.02,.02,p.x+(h-.5)*.12));}
  else if(uZone==7){float n=noise(p*uBands*1.6+uSeed)*.65+noise(p*uBands*3.7+uSeed)*.35;c=mix(mix(uA,uB,smoothstep(.34,.5,n)),uD,smoothstep(.54,.68,n));}
  else if(uZone==8)c=mix(uA,hue(h*uBands*.28+p.x*.35+uSeed*.13)*.92+.06,.85);
  return clamp(c*(1.+uTint*.12),.004,1.);}
/* 光走過 p→p+d·t 時碰到的東西：回傳加上去的顏色與擋住多少 */
vec4 meet(vec3 p,vec3 d,float t,vec3 lit){
  vec3 c=vec3(0);float a=0.;
#if INSIDE==1
  for(int i=0;i<4;i++){vec3 h=hash3(float(i)*7.3+uSeed);vec3 n=normalize(h-.5);float k=dot(n,d);if(abs(k)<.02)continue;
    float s=(dot(n,(h-.5)*.22)-dot(n,p))/k;if(s<0.||s>t)continue;vec3 q=p+d*s;
    float m=smoothstep(.5,.86,noise(q*6.+h*9.)*.65+noise(q*23.)*.42)*smoothstep(1.,.6,gauge(q))*(.35+.65*pow(abs(dot(reflect(d,n),uSun*uR)),3.));
    a+=m*.4*uMuch;c+=lit*uIn*m*.75*uMuch;}
#elif INSIDE==2||INSIDE==5||INSIDE==8
  float f=INSIDE==2?9.:INSIDE==5?15.:19.;
  int steps=12;float ds=t/float(steps);
  for(int i=0;i<steps;i++){vec3 q=p+d*ds*(float(i)+.5);vec3 id=floor(q*f);float r=hash(id+uSeed);if(r>uMuch*(INSIDE==2?.55:.6))continue;
    vec3 ctr=(id+.25+.5*vec3(hash(id+3.1),hash(id+5.7),hash(id+8.3)))/f;
    float along=dot(ctr-p,d);if(along<0.||along>t)continue;
    float e=length(p+d*along-ctr)*f;float rad=(INSIDE==2?.24:INSIDE==5?.17:.12)*(.45+hash(id+1.3));
#if INSIDE==2
    float ring=smoothstep(rad,rad*.82,e)*smoothstep(rad*.45,rad*.95,e);float dotw=smoothstep(rad*.3,0.,length(vec2(e-rad*.45,0.)));
    c+=lit*uIn*(ring*.5+dotw*.25)*.7;a+=ring*.25;
#elif INSIDE==5
    float m=smoothstep(rad,rad*.6,e);float spark=.35+1.6*pow(hash(id+floor(d*3.)),4.);
    c=mix(c,uIn*(lit*.6+.25)*spark*1.5,m);a=max(a,m);
#else
    float tw=.55+.45*sin(6.2832*(uT*(1.+floor(r*9.))+r*7.));
    c+=mix(uIn,vec3(1),.45)*(smoothstep(rad,0.,e)*2.2+smoothstep(rad*3.2,0.,e)*.18)*tw;
#endif
  }
#if INSIDE==8
  vec3 q=p+d*t*.5;float n=noise(q*3.2+uSeed)*.6+noise(q*8.)*.4;c+=uIn*smoothstep(.45,.85,n)*.5*uMuch*min(t*2.5,1.);
#endif
#elif INSIDE==3
  int n=int(4.+uMuch*18.);
  for(int i=0;i<n;i++){vec3 h=hash3(float(i)*3.7+uSeed),g=hash3(float(i)*5.9+uSeed+2.);
    vec3 b=(h-.5)*.55;vec3 u=normalize(vec3(g.x-.5,(g.y-.2)*1.6,g.z-.5));
    vec3 w=p-b;float k=dot(d,u),dw=dot(d,w),uw=dot(u,w),q=1.-k*k;if(q<1e-3)continue;
    float s=(k*uw-dw)/q,v=(uw-k*dw)/q;if(s<0.||s>t||abs(v)>.75)continue;
    float e=length(w+d*s-u*v);float wd=.0035+.004*h.x;float m=smoothstep(wd,wd*.4,e);
    c=mix(c,uIn*(lit*.8+.15)*(.6+1.2*pow(abs(dot(normalize(cross(u,d)),uSun*uR)),6.)),m);a=max(a,m*.9);}
#elif INSIDE==4
  for(int i=0;i<3;i++){float k=.42+.2*float(i);float s=enter(p,d,k);if(s<=0.||s>t)continue;
    vec3 q=p+d*s;float m=(.3+.45*noise(q*5.+uSeed)+.25*noise(q*60.))*uMuch*.62;c+=(1.-a)*lit*uIn*m;a+=(1.-a)*m;}
#elif INSIDE==6||INSIDE==9
  int steps=9;float ds=t/float(steps);
  for(int i=0;i<steps;i++){vec3 q=p+d*ds*(float(i)+.5);
#if INSIDE==6
    float m=smoothstep(.62-.2*uMuch,.8-.2*uMuch,noise(q*8.+uSeed)*.6+noise(q*19.)*.4)*smoothstep(1.02,.7,gauge(q));
    m*=.75;
#else
    vec3 z=q*3.4+vec3(0,-1.,0)*0.+uSeed;z+=.8*vec3(noise(z*1.7+4.),noise(z*1.7+9.),noise(z*1.7));
    float m=smoothstep(.5,.85,noise(z))*uMuch*min(ds*9.,.6);
#endif
    c+=(1.-a)*uIn*(lit*.7+.05)*m;a+=(1.-a)*m;}
#elif INSIDE==7
  for(int i=0;i<3;i++){vec3 q=p+d*t*(.06+.2*float(i));float f=6.+3.*float(i);vec3 id=vec3(0);float best=9.;
    vec3 b=floor(q*f);for(int x=0;x<8;x++){vec3 g=b+vec3(x&1,(x>>1)&1,x>>2)-.5;vec3 k=g+.5+(vec3(hash(g+1.),hash(g+2.),hash(g+3.))-.5)*.9;float e=length(q*f-k);if(e<best){best=e;id=g;}}
    float r=hash(id+uSeed);vec3 n=normalize(vec3(hash(id+4.),hash(id+6.),hash(id+7.))-.5);
    float on=pow(max(0.,1.-abs(dot(n,d)-.15)*2.2),2.)*step(1.-uMuch,hash(id+9.));
    c+=hue(r+dot(n,d)*.9)*on*(.5+dot(lit,vec3(.33)))*(1.1-.28*float(i));a+=on*.2;}
#elif INSIDE==10
  float s=clamp(-dot(p,d),0.,t);float e=length(p+d*s)/(uN==0?uRad:.34);float beat=.82+.18*sin(6.2832*uT*2.);
  c+=uIn*(exp(-e*e*16.)*3.2+exp(-e*e*3.)*.55)*uMuch*beat;
#elif INSIDE==11
  float s=clamp(-dot(p,d),0.,t);vec3 q=p+d*s;vec3 v=normalize(uEye*uR);vec3 x=normalize(cross(vec3(0,1,0)*uR+vec3(.001,0,0),v)),y=cross(v,x);
  float blink=1.-.94*smoothstep(.03,0.,abs(uT-.62));
  vec2 e=vec2(dot(q,x),dot(q,y)/blink)/(uN==0?uRad*.62:.15*(.7+uMuch*.6));float l=length(e);
  float lid=smoothstep(.0,.08,.62*(1.-e.x*e.x)-abs(e.y));
  float iris=smoothstep(.6,.55,l);float slit=smoothstep(.09,.05,abs(e.x)/max(.05,1.-e.y*e.y*3.));
  vec3 k=mix(vec3(.92,.9,.84)*(lit*.6+.25),uIn*(.55+.9*noise(vec3(atan(e.y,e.x)*9.,l*3.,1.))),iris);k=mix(k,vec3(.004),slit*iris);
  k+=smoothstep(.12,.04,length(e-vec2(-.2,.2)))*1.2;c=k*lid;a=lid;
#endif
  return vec4(c,clamp(a,0.,1.));}
void main(){
  if(vW.y<uCut)discard;
  vec3 Ew=normalize(vW-uEye);vec3 d=Ew*uR;vec3 N=uN==0?normalize(vP):vN;vec3 p=vP;
  float edge=0.,wide=1.;vec3 M=N;
  if(uN>0){float e1=1e3;vec3 nn=N;
    for(int i=0;i<uN;i++){if(i==vI)continue;float k=dot(uPl[i].xyz,N);float s=(uPl[i].w-dot(uPl[i].xyz,p))/max(.18,sqrt(max(0.,1.-k*k)));if(s<e1){e1=s;nn=uPl[i].xyz;}}
    float w=.0085/max(uS,.25)*(.6+uEdge);edge=1.-smoothstep(w*.25,w,e1);wide=1.-smoothstep(0.,w*6.,e1);
    M=normalize(mix(N,nn,edge*.5));
    vec3 side=normalize(cross(N,abs(N.y)>.9?vec3(1,0,0):vec3(0,1,0)));
    float sc=dot(p,cross(N,side));float lw=noise(vec3(sc*46.,vI,uSeed))-.5;
    M=normalize(M+cross(N,side)*lw*uLines*.38+(vec3(noise(p*5.+uSeed),noise(p*5.+3.),noise(p*5.+7.))-.5)*.035);
  }else{M=normalize(N+(vec3(noise(p*9.),noise(p*9.+4.),noise(p*9.+8.))-.5)*.05*(1.+uLines*4.));}
  vec3 Mw=normalize(uR*M);if(dot(Mw,Ew)>0.)Mw=normalize(Mw-Ew*dot(Mw,Ew)*1.05);
  float cs=clamp(-dot(Mw,Ew),0.,1.);float F=uF0+(1.-uF0)*pow(1.-cs,5.);
  float shade=mix(.38,1.,smoothstep(-.06,.5,vW.y));
  float sun=max(dot(Mw,uSun),0.);
  vec3 lit=(uAmb*(.65+.35*Mw.y)+uSunC*(.2+.8*sun))*shade;
  vec3 base=body(p*.97);
  vec3 film=.5+.5*cos(6.2832*(cs*1.35+noise(p*2.6+uSeed)*.8+dot(uUp.xyz,p)*.5+vec3(0,.33,.67)));
  vec3 refl=env(reflect(Ew,Mw),uSoft)*shade;
  if(uMetal>.5){
    vec3 f0=mix(base,film,uFilm);
    vec3 c=refl*mix(f0,vec3(1),pow(1.-cs,5.)*.6)*1.25+f0*lit*.22+edge*uEdge*f0*(uAmb+uSunC*.4)*.5;
    c+=uGlow*(.35+.65*wide)+uUv;o=vec4(tone(c),1.);return;}
  vec3 through=vec3(0);
  if(uClear>.01){
    vec3 q=p,r=refract(d,normalize(mix(N,M,.6)),1./uIor);vec3 T=vec3(1);vec3 L=-log(base);
    float cloud=(1.-uClear)*(1.-uClear)*9.+.16;
    for(int b=0;b<4;b++){
      vec3 n;float t=leave(q,r,n);
      vec3 col=(body(q+r*t*.18)+body(q+r*t*.5)+body(q+r*t*.82))*.3333;
      vec4 in4=vec4(0);if(b<2)in4=meet(q,r,t,lit);
      through+=T*in4.rgb;T*=1.-in4.a;
      float s=1.-exp(-cloud*t);through+=T*s*col*lit*mix(.95,1.35,uClear);T*=1.-s;
      T*=exp(log(col)*uDepth*t*3.1);
      q+=r*t;
      vec3 out3=refract(r,-n,uIor);vec3 ew;
      if(dot(out3,out3)<.01){ew=vec3(0);}
      else{float k=1.-max(dot(out3,n),0.);float f=uF0+(1.-uF0)*k*k*k*k*k;ew=uR*out3;
        vec3 e=inner(ew);
        if(uF0>.1){vec3 sw=cross(ew,Ew)*.09;e=vec3(inner(normalize(ew+sw)).r,e.g,inner(normalize(ew-sw)).b)*1.15;}
        float dn=smoothstep(.3,-.2,q.y*uS+vW.y*0.+(ew.y));
        through+=T*(1.-f)*e*mix(1.,.6,dn);T*=f;}
      if(max(T.r,max(T.g,T.b))<.02)break;
      r=normalize(reflect(r,n));
      if(b==3)through+=T*inner(uR*r)*.6;
    }
    through+=base*uSunC*pow(max(dot(-Ew,-uSun)*.5+.5,0.),3.)*.18*uClear;
    through*=mix(.72,1.,shade);
  }
  vec3 solid=base*lit*(1.+uSoft*.25);
  if(uSoft>.3)solid+=base*uSunC*pow(max(0.,1.-abs(dot(normalize(uR*vec3(uUp.xyz)+1e-4),normalize(uSun-Ew)))),5.)*.55;
#if INSIDE!=0
  if(uClear<.55){vec4 s=meet(p,d,.16,lit);solid=mix(solid,solid*(1.-s.a)+s.rgb,1.-uClear*1.4);}
#endif
  vec3 c=mix(solid,through,smoothstep(0.,.5,uClear));
  c=mix(c,c*(.45+film*1.1),uFilm*.55);
  c=c*(1.-F)+refl*mix(vec3(1),film*1.7,uFilm)*(F+uFilm*.16);
  c+=edge*uEdge*(.4*base+.12)*(uAmb*.7+uSunC*(.12+1.3*pow(sun,2.)))*shade;
  c+=uGlow*(.28+.5*pow(1.-cs,2.)+.55*wide)*(.55+.45*base)+uUv*(.5+.6*noise(p*7.+uSeed)+.5*wide);
  o=vec4(tone(c),1.);}`;

  /* ---------- 石頭、場景 ---------- */
  const SOLID_V = `${HEAD}
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec3 aC;layout(location=3) in float aE;
uniform mat4 uVP,uLP;uniform float uScale;out vec3 vW;out vec3 vC;out vec4 vL;out float vE;flat out vec3 vN;
void main(){vW=aP*uScale;vN=aN;vC=aC;vE=aE;vL=uLP*vec4(vW,1.);gl_Position=uVP*vec4(vW,1.);}`;
  const SOLID_F = `${HEAD}
in vec3 vW;in vec3 vC;in vec4 vL;in float vE;flat in vec3 vN;out vec4 o;
uniform highp sampler2DShadow uMap;uniform vec3 uEye,uGem;uniform float uGemY,uUvOn,uWet;
${ENV}
void main(){
  vec3 E=normalize(vW-uEye),N=vN;if(dot(N,E)>0.)N=-N;
  vec3 s=vL.xyz/vL.w*.5+.5;float sh=0.;float b=.0016+.004*(1.-max(dot(N,uSun),0.));
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)sh+=texture(uMap,vec3(s.xy+vec2(x,y)*.0011,s.z-b));sh/=9.;
  if(s.x<0.||s.x>1.||s.y<0.||s.y>1.)sh=1.;
  float g=noise(vW*34.)*.5+noise(vW*90.)*.5;vec3 col=vC*(.86+.28*g);
  vec3 toG=vec3(0,uGemY,0)-vW;float r2=dot(toG,toG);float near=max(dot(N,normalize(toG))*.6+.4,0.)/(1.+r2*2.6);
  float occ=mix(.62,1.,smoothstep(.1,1.15,length(vW.xz)+max(vW.y,0.)*.7));
  vec3 l=uAmb*(.6+.4*N.y)*mix(1.,occ,step(-.3,vW.y))+uSunC*max(dot(N,uSun),0.)*mix(.07,1.,sh);
  vec3 c=col*l+col*uGem*near*(1.4-.5*sh)+uGem*near*.05;
  float h=pow(max(dot(reflect(E,N),uSun),0.),mix(9.,60.,uWet));c+=uSunC*h*sh*mix(.04,.5,uWet);
  c+=vC*vE*mix(1.6,2.4,uUvOn);
  o=vec4(tone(c),1.);}`;
  const DEPTH_V = `${HEAD}
layout(location=0) in vec3 aP;uniform mat4 uLP;uniform mat3 uR;uniform float uS;uniform vec3 uC;
void main(){gl_Position=uLP*vec4(uR*aP*uS+uC,1.);}`;
  const DEPTH_F = `${HEAD}void main(){}`;

  /* ---------- 背景、光點 ---------- */
  const BACK_V = `${HEAD}out vec2 v;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);v=p*2.-1.;gl_Position=vec4(v,.99999,1.);}`;
  const BACK_F = `${HEAD}in vec2 v;out vec4 o;uniform vec3 uIn3,uOut3,uRay;uniform float uAsp,uBurst,uT,uHas;uniform vec2 uMid;
void main(){vec2 p=(v-uMid)*vec2(max(uAsp,1.),max(1./uAsp,1.));float r=length(p);
  vec3 c=mix(uIn3,uOut3,smoothstep(0.,1.45,r));float a=uHas;
  float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5);c+=(n-.5)/255.;
  if(uBurst>0.){float g=atan(p.y,p.x);float w=sin(g*13.+uT*6.2832)*.5+.5;w*=.55+.45*sin(g*7.-uT*6.2832+1.);
    float k=uBurst*(pow(w,2.)*smoothstep(1.7,.1,r)*.75+exp(-r*r*3.2)*.9);c=mix(c,vec3(1),0.)+uRay*k;a=max(a,min(k,1.));}
  o=vec4(min(c,1.)*(uHas>.5?1.:1.),a);if(uHas<.5)o=vec4(min(uRay*a,vec3(a)),a);}`;
  const DOT_V = `${HEAD}
layout(location=0) in vec2 aQ;layout(location=1) in vec4 aA;layout(location=2) in vec4 aB;layout(location=3) in float aK;
uniform mat4 uVP;uniform vec3 uX,uY;out vec2 v;out vec4 vB;flat out float vK;
void main(){v=aQ;vB=aB;vK=aK;gl_Position=uVP*vec4(aA.xyz+(uX*aQ.x+uY*aQ.y)*aA.w,1.);}`;
  const DOT_F = `${HEAD}in vec2 v;in vec4 vB;flat in float vK;out vec4 o;
void main(){float r=length(v),a=0.;
  if(vK<.5)a=pow(max(0.,1.-r),2.2);
  else if(vK<1.5){float x=abs(v.x),y=abs(v.y);a=max(0.,1.-r)*(.02/(x*y*9.+.02))*smoothstep(1.,.2,r)+pow(max(0.,1.-r*2.6),2.);a=min(a,1.);}
  else if(vK<2.5)a=smoothstep(1.,.75,r);
  else{a=smoothstep(1.,.92,r)*smoothstep(.62,.98,r)*.7+smoothstep(.22,.08,length(v-vec2(-.4,.4)))*.8;}
  a*=vB.a;o=vec4(vB.rgb*a,vK>1.5&&vK<2.5?a:a*max(vB.r,max(vB.g,vB.b))*.8);}`;

  /** 收掉畫面時要還給顯示卡的東西 */
  const made: (() => void)[] = [];
  const compile = (v: string, f: string) => {
    const p = gl.createProgram();
    made.push(() => gl.deleteProgram(p));
    for (const [type, src] of [
      [gl.VERTEX_SHADER, v],
      [gl.FRAGMENT_SHADER, f],
    ] as const) {
      const s = gl.createShader(type) as WebGLShader;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost())
        throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error(gl.getProgramInfoLog(p) ?? 'program');
    const at = new Map<string, WebGLUniformLocation | null>();
    const u = (name: string) => {
      if (!at.has(name)) at.set(name, gl.getUniformLocation(p, name));
      return at.get(name) ?? null;
    };
    return { p, u };
  };
  type Program = ReturnType<typeof compile>;
  const activate = gl.useProgram.bind(gl);
  const turnOn = (p: Program) => activate(p.p);
  const gems = new Map<number, Program>();
  const INSIDE_AT = [
    'none',
    'veil',
    'bubbles',
    'needles',
    'phantom',
    'flecks',
    'moss',
    'fire',
    'galaxy',
    'smoke',
    'ember',
    'eye',
  ];
  const ZONE_AT = [
    'one',
    'rise',
    'tip',
    'core',
    'shells',
    'layers',
    'halves',
    'patches',
    'rainbow',
  ];
  const gemProgram = (look: GemLook): Program => {
    const k = look.much > 0 ? Math.max(0, INSIDE_AT.indexOf(look.inside)) : 0;
    let p = gems.get(k);
    if (!p) {
      p = compile(GEM_V, GEM_F(k));
      gems.set(k, p);
    }
    return p;
  };
  const solidP = compile(SOLID_V, SOLID_F);
  const depthP = compile(DEPTH_V, DEPTH_F);
  const backP = compile(BACK_V, BACK_F);
  const dotP = compile(DOT_V, DOT_F);

  /* ---------- 影子 ---------- */
  const MAP = 1024;
  const map = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, map);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, MAP, MAP);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fbo = gl.createFramebuffer();
  made.push(
    () => gl.deleteTexture(map),
    () => gl.deleteFramebuffer(fbo),
  );
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  /* ---------- 頂點 ---------- */
  const mesh = (data: Float32Array, parts: readonly number[]) => {
    const vao = gl.createVertexArray();
    const buf = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const stride = parts.reduce((a, b) => a + b, 0);
    let off = 0;
    parts.forEach((n, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, off * 4);
      off += n;
    });
    gl.bindVertexArray(null);
    return {
      vao,
      count: data.length / stride,
      free: () => {
        gl.deleteVertexArray(vao);
        gl.deleteBuffer(buf);
      },
    };
  };
  type Mesh = ReturnType<typeof mesh>;
  const dotVao = gl.createVertexArray();
  const dotBuf = gl.createBuffer();
  const quadBuf = gl.createBuffer();
  gl.bindVertexArray(dotVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, dotBuf);
  [4, 4, 1].reduce((off, n, i) => {
    gl.enableVertexAttribArray(i + 1);
    gl.vertexAttribPointer(i + 1, n, gl.FLOAT, false, 36, off * 4);
    gl.vertexAttribDivisor(i + 1, 1);
    return off + n;
  }, 0);
  gl.bindVertexArray(null);
  const blank = gl.createVertexArray();
  made.push(
    () => gl.deleteBuffer(dotBuf),
    () => gl.deleteBuffer(quadBuf),
    () => gl.deleteVertexArray(dotVao),
    () => gl.deleteVertexArray(blank),
  );

  /* ---------- 狀態 ---------- */
  interface Piece {
    crystal: Crystal;
    solid: Solid;
    first: number;
    count: number;
    planes: Float32Array;
    up: [number, number, number, number];
  }
  let look: GemLook | null = null;
  let group: Cluster | null = null;
  let pieces: Piece[] = [];
  let gemMesh: Mesh | null = null;
  let rockMesh: Mesh | null = null;
  let stageMesh: (Mesh & { radius: number; bottom: number; top: number }) | null = null;
  let stageKind = '';
  let scene: GemScene | null = null;
  let view: GemView = { yaw: 24, pitch: 20, zoom: 1 };
  let growth = 1;
  /** 長大的時候鏡頭不跟著拉遠 */
  let steady = false;
  let burst = 0;
  let stale = true;
  /** 閃光的位置：晶體的頂點 */
  let tips: Vec3[] = [];

  const globe = (r: number): number[] => {
    const out: number[] = [];
    const rows = 20;
    const cols = 32;
    const at = (i: number, j: number): Vec3 => {
      const f = (j / rows) * Math.PI;
      const a = (i / cols) * Math.PI * 2;
      return [Math.sin(f) * Math.cos(a), Math.cos(f), Math.sin(f) * Math.sin(a)];
    };
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)] as [
          Vec3,
          Vec3,
          Vec3,
          Vec3,
        ];
        for (const v of [q[0], q[1], q[2], q[0], q[2], q[3]])
          out.push(v[0] * r, v[1] * r, v[2] * r, ...v, 0);
      }
    return out;
  };

  const build = () => {
    gemMesh?.free();
    rockMesh?.free();
    gemMesh = null;
    rockMesh = null;
    pieces = [];
    tips = [];
    stale = true;
    if (!look) {
      group = null;
      return;
    }
    group = kit.cluster(look);
    const data: number[] = [];
    for (const c of group.crystals) {
      const [lo, hi] = c.span;
      const long = Math.max(0.05, hi - lo);
      for (const s of c.solids) {
        const first = data.length / 7;
        let far: Vec3 = [0, -9, 0];
        if (s.round) {
          data.push(...globe(s.round));
          far = [s.round * 0.5, s.round * 0.8, s.round * 0.3];
        } else
          for (const f of kit.faces(s.planes)) {
            const n = s.planes[f.plane] as number[];
            for (let k = 1; k + 1 < f.ring.length; k++)
              for (const v of [f.ring[0], f.ring[k], f.ring[k + 1]] as Vec3[])
                data.push(
                  v[0],
                  v[1],
                  v[2],
                  n[0] as number,
                  n[1] as number,
                  n[2] as number,
                  f.plane,
                );
            for (const v of f.ring) if (v[1] > far[1]) far = v;
          }
        /* 刺球的每一根照自己的方向上色，其他照高度 */
        let up: Piece['up'] = [0, 1 / long, 0, (s.center[1] - lo) / long];
        if (c.solids.length > 8) {
          const d: Vec3 = [s.center[0], s.center[1] - 0.42, s.center[2]];
          const l = Math.hypot(...d) || 1;
          up = [d[0] / l / 0.7, d[1] / l / 0.7, d[2] / l / 0.7, l / 0.7];
        }
        const planes = new Float32Array(MAXP * 4);
        s.planes.slice(0, MAXP).forEach((p, i) => {
          planes.set(p, i * 4);
        });
        pieces.push({ crystal: c, solid: s, first, count: data.length / 7 - first, planes, up });
        const v = kit.spun(c.turn, [
          far[0] + s.center[0],
          far[1] + s.center[1],
          far[2] + s.center[2],
        ]);
        tips.push([v[0] * c.scale + c.at[0], v[1] * c.scale + c.at[1], v[2] * c.scale + c.at[2]]);
      }
    }
    gemMesh = mesh(new Float32Array(data), [3, 3, 1]);
    const ROCK: Record<string, [string, string | null]> = {
      none: ['#8b8580', null],
      granite: ['#8d8786', null],
      lime: ['#cfc4ae', null],
      basalt: ['#413e48', null],
      sand: ['#c4965f', null],
      rust: ['#8a4a32', null],
      moss: ['#6d6860', '#6e9c3f'],
      ice: ['#b9dcf2', null],
    };
    const [color, moss] = ROCK[look.rock] ?? ['#8d8786', null];
    const rocks = scenery.rocks(group.lumps, group.shell, color, moss);
    if (rocks.length) rockMesh = mesh(rocks, [3, 3, 3, 1]);
  };

  /* ---------- 矩陣 ---------- */
  type M4 = Float32Array;
  const mul = (a: ArrayLike<number>, b: ArrayLike<number>): M4 => {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 4; r++) {
        let s = 0;
        for (let k = 0; k < 4; k++) s += (a[k * 4 + r] as number) * (b[c * 4 + k] as number);
        o[c * 4 + r] = s;
      }
    return o;
  };
  const lookAt = (eye: Vec3, at: Vec3, up: Vec3) => {
    const z = kit.unit([eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]]);
    const x = kit.unit(kit.cross(up, z));
    const y = kit.cross(z, x);
    const m = [
      x[0],
      y[0],
      z[0],
      0,
      x[1],
      y[1],
      z[1],
      0,
      x[2],
      y[2],
      z[2],
      0,
      -kit.dot(x, eye),
      -kit.dot(y, eye),
      -kit.dot(z, eye),
      1,
    ];
    return { m, x, y, z };
  };
  const FOV = (28 * Math.PI) / 180;
  const camera = (turn: number) => {
    const aspect = gl.drawingBufferWidth / Math.max(1, gl.drawingBufferHeight);
    const st = stageMesh;
    const top = Math.max(
      group ? group.top * (steady ? 1 : Math.max(0.35, growth)) : 0.3,
      st ? st.top * 0.9 : 0,
    );
    const low = st ? st.bottom : -0.12;
    const wide = Math.max((group?.radius ?? 0.5) * 1.04, (st?.radius ?? 0) * 0.94);
    const p = (view.pitch * Math.PI) / 180;
    const y = ((view.yaw + turn) * Math.PI) / 180;
    const mid = (top + low) / 2;
    const tall = ((top - low) / 2) * Math.cos(p) + wide * Math.abs(Math.sin(p)) * 0.9;
    const t = Math.tan(FOV / 2);
    const dist = (Math.max(tall / t, wide / (t * aspect)) * 1.06 + wide * 0.55) / view.zoom;
    /* 拉近時改看著礦石 */
    const k = Math.min(1, Math.max(0, (view.zoom - 1) / 1.2));
    const gemY = group ? group.top * 0.5 : 0.4;
    const target: Vec3 = [0, mid + (gemY - mid) * k, 0];
    const eye: Vec3 = [
      Math.sin(y) * Math.cos(p) * dist,
      target[1] + Math.sin(p) * dist,
      Math.cos(y) * Math.cos(p) * dist,
    ];
    const v = lookAt(eye, target, [0, 1, 0]);
    const near = Math.max(0.05, dist - 6);
    const far = dist + 8;
    const f = 1 / t;
    const proj = [
      f / aspect,
      0,
      0,
      0,
      0,
      f,
      0,
      0,
      0,
      0,
      (far + near) / (near - far),
      -1,
      0,
      0,
      (2 * far * near) / (near - far),
      0,
    ];
    return { vp: mul(proj, v.m), eye, x: v.x, y: v.y, aspect, target };
  };

  /* ---------- 光 ---------- */
  type Light = { sun: Vec3; amb: Vec3; sky: Vec3; low: Vec3; uv: number };
  const LIGHTS: Record<Lamp, [string, number, string, number, string, string, number]> = {
    /* 主光、強度、環境光、強度、天空、地面、紫外光 */
    day: ['#fff3dc', 1.5, '#c9dcff', 0.62, '#dfeaff', '#6d6458', 0],
    sunset: ['#ff9d57', 1.7, '#a58bd0', 0.5, '#ffc7a0', '#4c3550', 0],
    moon: ['#a9c6ff', 1.05, '#4c63a8', 0.42, '#7e9be8', '#1a2140', 0.12],
    candle: ['#ffb35c', 1.35, '#6b3f2a', 0.42, '#c98548', '#2a1710', 0],
    studio: ['#ffffff', 1.55, '#d5dbe6', 0.6, '#f4f7ff', '#22242c', 0],
    forest: ['#e8ffb8', 1.25, '#6fa07a', 0.55, '#bfe8b0', '#2e4430', 0],
    blood: ['#ff4b3c', 1.5, '#5a1722', 0.5, '#d04a4a', '#22060b', 0],
    uv: ['#6a4dff', 0.42, '#3a1f9a', 0.32, '#5a35d8', '#0a0518', 1],
    own: ['#ffffff', 1.5, '#ffffff', 0.4, '#ffffff', '#30303a', 0],
  };
  const times = (c: Vec3, k: number): Vec3 => [c[0] * k, c[1] * k, c[2] * k];
  const light = (s: GemScene): Light & { dir: Vec3 } => {
    const [c, k, a, ak, sky, low, uv] = LIGHTS[s.lamp];
    const own = s.lamp === 'own';
    const sun = scenery.rgb(own ? s.lampColor : c);
    const soft = (v: Vec3): Vec3 =>
      own
        ? [v[0] * (0.4 + sun[0] * 0.6), v[1] * (0.4 + sun[1] * 0.6), v[2] * (0.4 + sun[2] * 0.6)]
        : v;
    const p = s.power / 100;
    const h = (s.high * Math.PI) / 180;
    const t = (s.turn * Math.PI) / 180;
    return {
      sun: times(sun, k * p),
      amb: times(soft(scenery.rgb(a)), ak * (0.55 + 0.45 * p)),
      sky: times(soft(scenery.rgb(sky)), 0.85 * (0.5 + 0.5 * p)),
      low: times(soft(scenery.rgb(low)), 0.8),
      uv,
      dir: [Math.sin(t) * Math.cos(h), Math.sin(h), Math.cos(t) * Math.cos(h)],
    };
  };

  const ease = (t: number) => 1 - (1 - t) ** 3;
  const sizeOf = (c: Crystal) =>
    c.scale *
    (growth >= 1
      ? 1
      : ease(Math.min(1, Math.max(0, (growth - c.born * 0.8) / (1 - c.born * 0.8)))));
  const place = (p: Program, c: Crystal, s: Solid, k: number) => {
    const o = kit.spun(c.turn, s.center);
    gl.uniformMatrix3fv(p.u('uR'), false, c.turn as Turn);
    gl.uniform1f(p.u('uS'), k);
    gl.uniform3f(p.u('uC'), o[0] * k + c.at[0], o[1] * k + c.at[1], o[2] * k + c.at[2]);
  };
  const ONE = [1, 0, 0, 0, 1, 0, 0, 0, 1];

  const sunMatrix = (dir: Vec3): M4 => {
    const r = Math.max(1.3, stageMesh ? stageMesh.radius * 1.12 : 0, (group?.radius ?? 1) * 1.2);
    const d: Vec3 = dir[1] < 0.08 ? kit.unit([dir[0], 0.08, dir[2]]) : dir;
    const v = lookAt(
      [d[0] * 6, d[1] * 6 + 0.2, d[2] * 6],
      [0, 0.2, 0],
      Math.abs(d[1]) > 0.98 ? [0, 0, 1] : [0, 1, 0],
    );
    const far = 12;
    return mul([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / far, 0, 0, 0, -1, 1], v.m);
  };
  const drawShadow = (lp: M4) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, MAP, MAP);
    gl.colorMask(false, false, false, false);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    turnOn(depthP);
    gl.uniformMatrix4fv(depthP.u('uLP'), false, lp);
    gl.uniformMatrix3fv(depthP.u('uR'), false, ONE);
    gl.uniform3f(depthP.u('uC'), 0, 0, 0);
    for (const m of [stageMesh, rockMesh]) {
      if (!m) continue;
      gl.uniform1f(depthP.u('uS'), m === rockMesh ? rockGrow() : 1);
      gl.bindVertexArray(m.vao);
      gl.drawArrays(gl.TRIANGLES, 0, m.count);
    }
    if (gemMesh) {
      gl.bindVertexArray(gemMesh.vao);
      for (const q of pieces) {
        const k = sizeOf(q.crystal);
        if (k < 0.01) continue;
        place(depthP, q.crystal, q.solid, k);
        gl.drawArrays(gl.TRIANGLES, q.first, q.count);
      }
    }
    gl.colorMask(true, true, true, true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
  const rockGrow = () => (growth >= 1 ? 1 : 0.35 + 0.65 * ease(Math.max(0, growth)));

  const lights = (p: Program, l: ReturnType<typeof light>) => {
    gl.uniform3fv(p.u('uSun'), l.dir);
    gl.uniform3fv(p.u('uSunC'), l.sun);
    gl.uniform3fv(p.u('uAmb'), l.amb);
    gl.uniform3fv(p.u('uSky'), l.sky);
    gl.uniform3fv(p.u('uLow3'), l.low);
  };

  /** 光暈、閃光與飄的東西；每一個都在一輪裡轉整數圈 */
  const dots = (
    phase: number,
    s: GemScene,
    l: ReturnType<typeof light>,
    eye: Vec3,
  ): { back: number[]; front: number[] } => {
    const back: number[] = [];
    const front: number[] = [];
    const TAU = Math.PI * 2;
    if (look && group) {
      const pulse = look.pulse ? 0.72 + 0.28 * Math.sin(phase * TAU) : 1;
      const g = (look.glow / 100) * pulse * growth;
      const mid = group.top * 0.45 * Math.max(0.3, growth);
      const size = Math.max(group.radius, group.top * 0.6);
      if (g > 0.02) {
        const c = scenery.rgb(look.glowColor).map((v) => v ** 0.5) as Vec3;
        back.push(0, mid, 0, size * 2.1, ...c, 0.6 * g, 0);
        front.push(0, mid, 0, size * 1.5, ...c, 0.13 * g, 0);
      }
      if (l.uv && look.uv) {
        const c = scenery.rgb(look.uvColor).map((v) => v ** 0.5) as Vec3;
        back.push(0, mid, 0, size * 1.9, ...c, 0.45 * (look.uv / 100) * l.uv * growth, 0);
      }
      const n = Math.round((look.sparkle / 100) * 16 * (0.3 + 0.7 * growth));
      const r = kit.random(look.seed + 5);
      for (let i = 0; i < n && tips.length; i++) {
        const t = tips[Math.floor(r() * tips.length)] as Vec3;
        const at = r();
        const turns = 1 + Math.floor(r() * 2);
        const k = Math.max(0, Math.sin((phase * turns + at) * TAU)) ** 6;
        const big = (0.05 + r() * 0.1) * k;
        const m = r();
        if (big < 0.004) continue;
        const q: Vec3 = [
          t[0] * (0.75 + m * 0.25) * growth,
          t[1] * (0.55 + m * 0.45) * growth,
          t[2] * (0.75 + m * 0.25) * growth,
        ];
        const toEye = kit.unit([eye[0] - q[0], eye[1] - q[1], eye[2] - q[2]]);
        front.push(
          q[0] + toEye[0] * 0.12,
          q[1] + toEye[1] * 0.12,
          q[2] + toEye[2] * 0.12,
          big,
          1,
          1,
          0.94,
          k,
          1,
        );
      }
      if (burst > 0) {
        const b = kit.random(99);
        for (let i = 0; i < 46; i++) {
          const a = b() * TAU;
          const e = b() * 1.6 - 0.5;
          const d = (0.5 + b() * 1.3) * (0.4 + burst * 0.8);
          front.push(
            Math.cos(a) * d,
            mid + e * d,
            Math.sin(a) * d,
            0.04 + b() * 0.07,
            1,
            0.95,
            0.75,
            burst * (0.4 + 0.6 * Math.sin(phase * TAU * 2 + i) ** 2),
            1,
          );
        }
      }
    }
    if (s.drift !== 'none' && s.drifting) {
      const r = kit.random(23);
      const n = Math.round(s.drifting * 0.9);
      const wide = (stageMesh?.radius ?? 1.3) * 1.15;
      for (let i = 0; i < n; i++) {
        const [a, d, h, z, w] = [r() * TAU, Math.sqrt(r()) * wide, r(), r(), r()];
        const sway = Math.sin((phase + w) * TAU) * 0.09;
        const bob = Math.sin((phase * (1 + Math.floor(z * 2)) + w) * TAU);
        const x = Math.cos(a) * d + sway;
        const zz = Math.sin(a) * d + Math.cos((phase + z) * TAU) * 0.09;
        if (s.drift === 'dust')
          front.push(
            x,
            h * 2 - 0.2 + bob * 0.04,
            zz,
            0.012 + z * 0.02,
            1,
            0.95,
            0.8,
            0.35 + 0.35 * bob,
            0,
          );
        else if (s.drift === 'firefly')
          front.push(
            x,
            h * 1.7 - 0.1 + bob * 0.08,
            zz,
            0.035 + z * 0.045,
            1,
            0.86,
            0.35,
            Math.max(0.04, 0.5 + 0.5 * bob),
            0,
          );
        else {
          const up = s.drift === 'bubble';
          const f = (phase + h) % 1;
          const y = up ? f * 2.4 - 0.4 : 2.1 - f * 2.5;
          const fade = Math.min(1, f * 6, (1 - f) * 6);
          if (s.drift === 'snow') front.push(x, y, zz, 0.014 + z * 0.016, 1, 1, 1, 0.9 * fade, 2);
          else if (s.drift === 'ash')
            front.push(
              x,
              y,
              zz,
              0.01 + z * 0.014,
              ...(w > 0.7 ? [1, 0.45, 0.15] : [0.32, 0.3, 0.32]),
              0.85 * fade,
              2,
            );
          else front.push(x, y, zz, 0.025 + z * 0.045, 0.75, 0.9, 1, 0.6 * fade, 3);
        }
      }
    }
    return { back, front };
  };
  const drawDots = (list: number[], cam: ReturnType<typeof camera>) => {
    if (!list.length) return;
    turnOn(dotP);
    gl.uniformMatrix4fv(dotP.u('uVP'), false, cam.vp);
    gl.uniform3fv(dotP.u('uX'), cam.x);
    gl.uniform3fv(dotP.u('uY'), cam.y);
    gl.bindVertexArray(dotVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, dotBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.DYNAMIC_DRAW);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, list.length / 9);
  };

  const render = (phase: number, turn = 0) => {
    const s = scene;
    if (!s || gl.isContextLost()) return;
    const l = light(s);
    const lp = sunMatrix(l.dir);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    if (stale) {
      drawShadow(lp);
      stale = false;
    }
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const cam = camera(turn);

    if (s.back || burst > 0) {
      const flat = (h: string) => scenery.rgb(h).map((v) => v ** (1 / 2.2)) as Vec3;
      turnOn(backP);
      gl.disable(gl.DEPTH_TEST);
      gl.uniform3fv(backP.u('uIn3'), flat(s.back?.[0] ?? '#000000'));
      gl.uniform3fv(backP.u('uOut3'), flat(s.back?.[1] ?? '#000000'));
      gl.uniform3fv(
        backP.u('uRay'),
        look ? flat(look.glow > 20 ? look.glowColor : '#ffe2a0') : [1, 1, 1],
      );
      gl.uniform1f(backP.u('uAsp'), cam.aspect);
      gl.uniform1f(backP.u('uBurst'), burst);
      gl.uniform1f(backP.u('uT'), phase);
      gl.uniform1f(backP.u('uHas'), s.back ? 1 : 0);
      gl.uniform2f(backP.u('uMid'), 0, 0.02);
      gl.bindVertexArray(blank);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.DEPTH_TEST);
    }

    /* 礦石的光染到旁邊 */
    let gem: Vec3 = [0, 0, 0];
    if (look && group) {
      const pulse = look.pulse ? 0.72 + 0.28 * Math.sin(phase * Math.PI * 2) : 1;
      const g = scenery.rgb(look.glowColor);
      const u = scenery.rgb(look.uvColor);
      const b = scenery.rgb(look.mid);
      const [kg, ku, kb] = [
        (look.glow / 100) * pulse * 2.6,
        (look.uv / 100) * l.uv * 1.8,
        look.luster === 'metal' ? 0 : (look.clear / 100) * 0.3,
      ];
      gem = [0, 1, 2].map(
        (i) =>
          ((g[i] as number) * kg +
            (u[i] as number) * ku +
            (b[i] as number) * kb * (l.sun[i] as number)) *
          growth,
      ) as Vec3;
    }
    turnOn(solidP);
    lights(solidP, l);
    gl.uniformMatrix4fv(solidP.u('uVP'), false, cam.vp);
    gl.uniformMatrix4fv(solidP.u('uLP'), false, lp);
    gl.uniform3fv(solidP.u('uEye'), cam.eye);
    gl.uniform3fv(solidP.u('uGem'), gem);
    gl.uniform1f(solidP.u('uGemY'), (group?.top ?? 0.6) * 0.4);
    gl.uniform1f(solidP.u('uUvOn'), l.uv);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, map);
    gl.uniform1i(solidP.u('uMap'), 0);
    for (const m of [stageMesh, rockMesh]) {
      if (!m) continue;
      gl.uniform1f(solidP.u('uScale'), m === rockMesh ? rockGrow() : 1);
      gl.uniform1f(
        solidP.u('uWet'),
        (m === rockMesh && look?.rock === 'ice') || (m === stageMesh && s.stage === 'stand')
          ? 0.6
          : 0,
      );
      gl.bindVertexArray(m.vao);
      gl.drawArrays(gl.TRIANGLES, 0, m.count);
    }

    const d = dots(phase, s, l, cam.eye);
    const blend = () => {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
    };
    if (d.back.length) {
      blend();
      gl.disable(gl.DEPTH_TEST);
      drawDots(d.back, cam);
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.depthMask(true);
    }

    if (look && gemMesh) {
      const p = gemProgram(look);
      const { u } = p;
      turnOn(p);
      lights(p, l);
      gl.uniformMatrix4fv(u('uVP'), false, cam.vp);
      gl.uniform3fv(u('uEye'), cam.eye);
      gl.uniform3fv(u('uA'), scenery.rgb(look.low));
      gl.uniform3fv(u('uB'), scenery.rgb(look.mid));
      gl.uniform3fv(u('uD'), scenery.rgb(look.high));
      gl.uniform1i(u('uZone'), Math.max(0, ZONE_AT.indexOf(look.zone)));
      gl.uniform1f(u('uBands'), look.bands);
      gl.uniform1f(u('uClear'), look.clear / 100);
      gl.uniform1f(u('uDepth'), look.depth / 100);
      const [ior, f0, soft] = {
        glass: [1.52, 0.05, 0.05],
        diamond: [2.1, 0.16, 0],
        silk: [1.5, 0.06, 0.5],
        wax: [1.45, 0.035, 0.7],
        metal: [1.5, 0.6, 0.12],
      }[look.luster] as [number, number, number];
      gl.uniform1f(u('uIor'), ior);
      gl.uniform1f(u('uF0'), f0);
      gl.uniform1f(u('uSoft'), soft);
      gl.uniform1f(u('uMetal'), look.luster === 'metal' ? 1 : 0);
      gl.uniform1f(u('uFilm'), look.film / 100);
      gl.uniform1f(u('uLines'), look.lines / 100);
      gl.uniform1f(u('uEdge'), look.edge / 100);
      gl.uniform1f(u('uMuch'), look.much / 100);
      gl.uniform3fv(u('uIn'), scenery.rgb(look.insideColor));
      gl.uniform1f(u('uT'), phase);
      const loose =
        look.arrange === 'float' || look.arrange === 'geode' || (!rockMesh && !stageMesh);
      gl.uniform1f(u('uCut'), loose ? -9 : -0.07);
      const pulse = look.pulse ? 0.65 + 0.35 * Math.sin(phase * Math.PI * 2) : 1;
      gl.uniform3fv(
        u('uGlow'),
        times(scenery.rgb(look.glowColor), (look.glow / 100) * 1.25 * pulse),
      );
      gl.uniform3fv(u('uUv'), times(scenery.rgb(look.uvColor), (look.uv / 100) * l.uv * 0.75));
      gl.bindVertexArray(gemMesh.vao);
      pieces.forEach((q, i) => {
        const k = sizeOf(q.crystal);
        if (k < 0.01) return;
        place(p, q.crystal, q.solid, k);
        gl.uniform1i(u('uN'), q.solid.round ? 0 : Math.min(MAXP, q.solid.planes.length));
        gl.uniform1f(u('uRad'), q.solid.round || 1);
        gl.uniform4fv(u('uPl[0]'), q.planes);
        gl.uniform4fv(u('uUp'), q.up);
        gl.uniform1f(u('uTint'), q.crystal.tint);
        gl.uniform1f(u('uSeed'), ((look?.seed ?? 0) % 97) * 0.37 + (i % 31) * 1.3);
        gl.drawArrays(gl.TRIANGLES, q.first, q.count);
      });
    }
    if (d.front.length) {
      blend();
      drawDots(d.front, cam);
      gl.disable(gl.BLEND);
      gl.depthMask(true);
    }
    gl.bindVertexArray(null);
  };

  const resize = (w: number, h: number) => {
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  };

  return {
    canvas,
    setLook(v) {
      look = v;
      build();
    },
    setScene(v) {
      if (v.stage !== stageKind) {
        stageMesh?.free();
        stageMesh = null;
        stageKind = v.stage;
        if (v.stage !== 'none') {
          const m = scenery.stage(v.stage);
          stageMesh = {
            ...mesh(m.data, [3, 3, 3, 1]),
            radius: m.radius,
            bottom: m.bottom,
            top: m.top,
          };
        }
      }
      scene = v;
      stale = true;
    },
    setView(v) {
      view = { ...v };
    },
    getView: () => ({ ...view }),
    setGrowth(g, still = false) {
      steady = still;
      if (g !== growth) stale = true;
      growth = g;
    },
    setBurst(b) {
      burst = b;
    },
    resize,
    render,
    shoot(ctx, w, h, phase, turn = 0) {
      /* 畫兩倍大再縮小，晶體裡面的稜線才不會有鋸齒 */
      const k = Math.max(w, h) * 2 <= 4096 ? 2 : 1;
      resize(w * k, h * k);
      render(phase, turn);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(canvas, 0, 0, w, h);
      ctx.restore();
    },
    orbit(onChange) {
      canvas.style.touchAction = 'none';
      const held = new Map<number, [number, number]>();
      let gap = 0;
      const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
      const down = (e: PointerEvent) => {
        if (e.button > 0) return;
        held.set(e.pointerId, [e.clientX, e.clientY]);
        gap = 0;
        canvas.setPointerCapture(e.pointerId);
      };
      const move = (e: PointerEvent) => {
        const was = held.get(e.pointerId);
        if (!was) return;
        held.set(e.pointerId, [e.clientX, e.clientY]);
        if (held.size > 1) {
          const [a, b] = [...held.values()] as [[number, number], [number, number]];
          const now = Math.hypot(a[0] - b[0], a[1] - b[1]);
          if (gap) view.zoom = clamp((view.zoom * now) / gap, 0.6, 5);
          gap = now;
        } else {
          view.yaw -= (e.clientX - was[0]) * 0.45;
          view.pitch = clamp(view.pitch + (e.clientY - was[1]) * 0.35, -8, 88);
        }
        onChange();
      };
      const up = (e: PointerEvent) => {
        held.delete(e.pointerId);
        gap = 0;
      };
      const wheel = (e: WheelEvent) => {
        e.preventDefault();
        view.zoom = clamp(view.zoom * Math.exp(-e.deltaY * 0.0012), 0.6, 5);
        onChange();
      };
      canvas.addEventListener('pointerdown', down);
      canvas.addEventListener('pointermove', move);
      canvas.addEventListener('pointerup', up);
      canvas.addEventListener('pointercancel', up);
      canvas.addEventListener('wheel', wheel, { passive: false });
      return () => {
        canvas.removeEventListener('pointerdown', down);
        canvas.removeEventListener('pointermove', move);
        canvas.removeEventListener('pointerup', up);
        canvas.removeEventListener('pointercancel', up);
        canvas.removeEventListener('wheel', wheel);
      };
    },
    cluster: () => group,
    dispose() {
      gemMesh?.free();
      rockMesh?.free();
      stageMesh?.free();
      for (const free of made) free();
    },
  };
}
