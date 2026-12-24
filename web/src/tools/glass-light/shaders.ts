/**
 * 玻璃光影的著色器：一條光線在杯子、飲料、杯裡的東西之間折射，走到桌面或場景為止。
 *
 * - 形狀是「剖面」（uProf，engine.ts 先算好離表面多遠）加上橫切面的樣子與雕花，不是三角形，所以折射很圓滑。
 * - `next()` 沿著光線走到下一個換介質的地方；鏡頭、桌上的光、四周的光三個程式共用它。
 * - 桌上的光紋是真的從光源射出光線、穿過玻璃，落在哪裡就亮哪裡（PHOTON → SPLAT）。
 * 長度的單位是公分；光的強度都先除過圓周率。
 */

export const VERT = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }`;

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;
#define PI 3.14159265
`;

const NOISE = `
uvec3 pcg(uvec3 v){ v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v; }
vec3 hash3(vec3 c){ return vec3(pcg(uvec3(ivec3(floor(c))+ivec3(40000))))*(1./4294967295.); }
float vnoise(vec3 p){ vec3 i=floor(p),f=p-i; f=f*f*(3.-2.*f);
  return mix(mix(mix(hash3(i).x,hash3(i+vec3(1,0,0)).x,f.x),mix(hash3(i+vec3(0,1,0)).x,hash3(i+vec3(1,1,0)).x,f.x),f.y),
             mix(mix(hash3(i+vec3(0,0,1)).x,hash3(i+vec3(1,0,1)).x,f.x),mix(hash3(i+vec3(0,1,1)).x,hash3(i+vec3(1,1,1)).x,f.x),f.y),f.z); }
`;

/** 場景的資料、剖面、介質 */
const SCENE = `
uniform sampler2D uData; uniform sampler2DArray uProf; uniform sampler2DArray uDecal;
uniform sampler2D uEnv,uTable,uLight,uAmb,uGobo;
uniform int uObjs,uSteps,uBounces;
uniform float uFrame,uClock,uEnvPow,uEdge,uWall,uWallOn,uTableOn,uGloss,uTableRough,uBump,uTableSize,uEnvLod;
uniform vec3 uSunDir,uSunU,uSunV,uSunE,uFloorAvg,uWallColor;
uniform float uSunDist,uSunSize,uGoboOn,uGoboSize;
uniform vec4 uMapBox; /* x0,z0,寬,高（牆接在桌子後緣往上） */

const int AIR=0,GLASS=1,LIQ=2,FOAM=3,CAP=4,VESS=5,ITEM=10;

uvec3 gSeed;
vec3 rnd(){ gSeed=pcg(gSeed); return vec3(gSeed)*(1./4294967295.); }

/* 目前這一個東西的資料 */
int gO=-1;
vec4 oPos,oRot,oBox,oDom,oSec,oWall,oGlass,oOpt,oGlass2,oPat,oPat2,oUp,oLiq,oC0,oC1,oC2,oFx,oFoam,oCap,oCap2,oDec,oDec2,oItm,oHnd,oRim;
void load(int o){
  if(o==gO) return; gO=o;
#define R(n) texelFetch(uData,ivec2(n,o),0)
  oPos=R(0);oRot=R(1);oBox=R(2);oDom=R(3);oSec=R(4);oWall=R(5);oGlass=R(6);oOpt=R(7);oGlass2=R(8);oPat=R(9);oPat2=R(10);
  oUp=R(11);oLiq=R(12);oC0=R(13);oC1=R(14);oC2=R(15);oFx=R(16);oFoam=R(17);oCap=R(18);oCap2=R(19);oDec=R(20);oDec2=R(21);oItm=R(22);oHnd=R(23);oRim=R(24);
}
vec3 qrot(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
vec4 qinv(vec4 q){ return vec4(-q.xyz,q.w); }
float smax(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return max(a,b)+h*h*k*.25; }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float tri(float x){ return abs(fract(x)-.5)*2.; }

vec4 prof(float r,float y){
  vec2 q=vec2(r/oDom.x,(y-oDom.y)/(oDom.z-oDom.y)); vec2 c=clamp(q,vec2(.002),vec2(.998));
  vec4 v=textureLod(uProf,vec3(c,float(gO)),0.);
  vec2 out_=(q-c)*vec2(oDom.x,oDom.z-oDom.y);
  v.xyz+=length(out_);
  return v;
}
/* 雕花要削掉多少 */
float carve(vec3 p){
  int k=int(oPat.x+.5); if(k==0) return 0.;
  float band=smoothstep(oPat2.x-.12,oPat2.x+.12,p.y)*(1.-smoothstep(oPat2.y-.12,oPat2.y+.12,p.y));
  if(band<=0.) return 0.;
  float n=oPat.y,amp=oPat.z,a=atan(p.z,p.x),r=length(p.xz),u=a*n/(2.*PI),v=p.y*oPat.w,d=0.;
  if(k==1) d=abs(cos(PI*u));
  else if(k==2) d=1.-abs(cos(PI*u));
  else if(k==3){ float s=2.*PI/n; float w=mod(a+s*.5,s)-s*.5; return band*max(0.,amp-r*(1.-cos(w))); }
  else if(k==4) d=1.-min(tri(u+v),tri(u-v));
  else if(k==5) d=1.-abs(cos(PI*(u+v)));
  else if(k==6){ vec2 g=vec2(u,v); g.x+=.5*mod(floor(g.y),2.); g=fract(g)-.5; float h=dot(g,g)*4.4; d=1.-sqrt(max(0.,1.-min(h,1.))); }
  else if(k==7) d=vnoise(vec3(p.x,p.y,p.z)*oPat.w*2.+7.);
  else if(k==8) d=1.-abs(cos(PI*v));
  return band*amp*d;
}
float handle(vec3 p){
  if(oHnd.w<=0.) return 1e3;
  vec3 q=p-vec3(oHnd.x,oHnd.y,0.); float hh=oHnd.z,rr=hh*.62;
  q.y=q.y-clamp(q.y,-(hh-rr),hh-rr);
  float d=length(vec2(length(q.xy)-rr,q.z*.8))-oHnd.w;
  return max(d,-(p.x-oHnd.x+rr*.4)*.7);
}
/* map() 留下的值 */
int gM; float gG,gL,gC,gI,gIn,gOut; int gN;

float box3(vec3 p,vec3 b,float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float cyl(vec3 p,float r,float h,float e){ vec2 q=vec2(length(p.xz)-r,abs(p.y)-h)+e; return length(max(q,0.))+min(max(q.x,q.y),0.)-e; }
float cap(vec3 p,vec3 a,vec3 b,float r){ vec3 q=p-a,s=b-a; return length(q-s*clamp(dot(q,s)/dot(s,s),0.,1.))-r; }
/* 杯裡的東西：大小約 1 */
float item(int k,vec3 p){
  if(k==0) return box3(p,vec3(.78),.16)+.035*(vnoise(p*2.3+3.)-.5);
  if(k==1) return length(p)-1.;
  if(k==2) return max(cyl(p.xzy,1.,.13,.05),-1.);
  if(k==3) return min(length(p*vec3(1.,1.05,1.)+vec3(0.,.25,0.))-.72+.05*exp(-9.*dot(p.xz,p.xz))*step(0.,p.y),cap(p,vec3(0.,.4,0.),vec3(.35,1.7,.1),.045));
  if(k==4){ float d=length(p)-.8; vec3 q=normalize(p+1e-4); return d-.1*abs(sin(q.x*9.)*sin(q.y*9.+1.)*sin(q.z*9.+2.)); }
  if(k==5){ float d=length(p*vec3(1.,.8,1.))-.62; d=max(d,-(length(p-vec3(0.,.8,0.))-.25)); return min(d,cap(p,vec3(-.2,-2.,0.),vec3(.35,3.,0.),.045)); }
  if(k==6){ vec3 q=p; q.y-=.22*q.x*q.x-.12*abs(q.z); float w=.52*sqrt(max(0.,1.-q.x*q.x))*(1.-.35*q.x); return max(abs(q.y+.03*sin(abs(q.z)*16.-q.x*9.))-.045,length(vec2(max(abs(q.x)-1.,0.),max(abs(q.z)-w+.03*sin(q.x*30.),0.)))-.02)*.7; }
  if(k==7) return max(abs(length(p.xz)-.1)-.012,abs(p.y)-3.2);
  if(k==8) return length(p)-.95;
  if(k==9) return cyl(p,.95,.09,.03)+.02*smoothstep(.72,.68,length(p.xz))*step(.05,abs(p.y));
  if(k==10){ vec3 q=abs(p); float a=mod(atan(p.z,p.x)+PI/8.,PI/4.)-PI/8.; float r=length(p.xz)*cos(a); return max(max(r*.62+p.y*.78-.72,r*.62-p.y*.9-.55),max(p.y-.5,r-.92)); }
  if(k==11){ vec3 q=vec3(abs(p.x),p.yz); float d=smin(length(q-vec3(0.,.2,-.08))-.72,box3(q-vec3(0.,-.45,.22),vec3(.36,.36,.34),.16),.24);
    d=smax(d,-(length((q-vec3(.27,.08,.62))*vec3(1.,1.05,.8))-.2),.06); d=smax(d,-(length((q-vec3(.0,-.2,.66))*vec3(1.6,1.,1.))-.13),.05);
    return max(d,-box3(q-vec3(0.,-.62,.55),vec3(.28,.014,.2),0.)); }
  if(k==12){ float a=atan(p.x,p.y),r=length(p.xy); float s=2.*PI/5.; float w=abs(mod(a+s*.5,s)-s*.5); float e=r*cos(w)*.62+r*sin(w)*.85-.5; return max(e,abs(p.z)-.24*(1.-.55*r))*.8; }
  if(k==13){ vec3 q=p; float r=length(q.xz); q.y-=.35*r*r; float a=atan(q.z,q.x); return (max(abs(q.y)-.04,r-.8-.12*cos(a*2.)))*.65; }
  if(k==14){ vec3 q=vec3(abs(p.x),p.y,p.z); return smin(cap(q,vec3(0.),vec3(.8,0.,0.),.14),min(length(q-vec3(.92,.13,0.)),length(q-vec3(.92,-.13,0.)))-.2,.1); }
  if(k==15) return length(p)-1.;
  if(k==16) return box3(p,vec3(.75),.2);
  if(k==17){ vec3 q=p; float y=clamp(q.y*.5+.5,0.,1.); q.x+=.5*sin(q.y*2.2); q.z+=.35*cos(q.y*1.7); return (length(q.xz)-mix(.42,.07,y))*.6+max(0.,abs(q.y)-1.)*.6; }
  if(k==18){ float d=length(vec2(length(p.xy-vec2(0.,.75))-.32,p.z))-.09; d=min(d,cap(p,vec3(0.,.42,0.),vec3(0.,-1.,0.),.085)); return min(d,min(box3(p-vec3(.2,-.88,0.),vec3(.2,.07,.06),.02),box3(p-vec3(.16,-.62,0.),vec3(.16,.06,.06),.02))); }
  if(k==19){ float d=max(length(p*vec3(1.,1.3,1.)-vec3(0.,.35,0.))-.85,-(p.y-.12)); return smin(d,cap(p,vec3(0.,.2,0.),vec3(.06,-.9,0.),.2),.08); }
  if(k==20) return max(box3(p,vec3(.75),.14),length(p)-1.12);
  if(k==21){ float a=atan(p.z,p.x),r=length(p.xz); float s=fract(a/(2.*PI)+r*4.); return max(max(r-.32,abs(p.y)-2.2),-(max(.03-abs(s-.5)*.12,.08-r)))*.7; }
  return length(p)-.8;
}
bool isClear(int k){ return k==0||k==1||k==10||k==16; }

/* 骷髏瓶的眼窩、鼻子與牙縫；w 是玻璃多厚，裡面那一層也要跟著凹進去 */
float skull(vec3 p,float w){
  vec3 q=vec3(abs(p.x)/oFoam.x,p.y/oFoam.z,p.z/oFoam.x); if(q.z<0.) return -1e3;
  float d=min(length((q-vec3(1.62,6.2,3.9))*vec3(1.,1.1,.7))-1.22,length((q-vec3(.22,4.5,3.4))*vec3(1.5,1.,.8))-.55);
  if(w<=0.){ float shell=abs(length(q.xz)-2.72)-.16; d=min(d,max(shell,min(max(abs(fract(q.x/.62)-.5)*.62-.05,max(abs(q.y-2.25)-.7,q.x-1.7)),max(abs(q.y-2.25)-.05,q.x-1.9)))); }
  return w-d*.8*min(oFoam.x,oFoam.z);
}

float map(vec3 p){
  vec3 q=p;
  if(oPat2.w!=0.){ float a=oPat2.w*p.y,c=cos(a),s=sin(a); q.xz=mat2(c,-s,s,c)*q.xz; }
  float r=length(q.xz); int sec=int(oSec.x+.5); vec4 v;
  if(sec==0) v=prof(r,q.y);
  else if(sec==1){
    float k=prof(0.,q.y).w; vec2 e=abs(q.xz)-vec2(oSec.y,oSec.y*oSec.z)+oSec.w;
    float b=length(max(e,0.))+min(max(e.x,e.y),0.)-oSec.w+oSec.y; v=prof(max(mix(r,b,k),0.),q.y);
  } else if(sec==2){
    float k=prof(0.,q.y).w; float s=2.*PI/oSec.z; float a=mod(atan(q.z,q.x)-PI*.5+s*.5,s)-s*.5; v=prof(r*mix(1.,cos(a),k*oSec.w),q.y);
  } else {
    v=prof(abs(q.x),q.y); float h=v.w,rr=min(h,oSec.w);
    vec2 e=vec2(v.x,abs(q.z)-h)+rr; v.x=length(max(e,0.))+min(max(e.x,e.y),0.)-rr;
    e=vec2(v.y,abs(q.z)-h)+rr; v.y=length(max(e,0.))+min(max(e.x,e.y),0.)-rr;
    e=vec2(v.z,abs(q.z)-oCap2.w)+oCap2.w; v.z=length(max(e,0.))+min(max(e.x,e.y),0.)-oCap2.w;
  }
  float dO=v.x; if(abs(dO)<.8) dO+=carve(q); if(oFoam.x>0.) dO=smax(dO,skull(q,0.),.12);
  dO=smin(dO,handle(p),.35);
  float dI=oWall.w>.5?1e3:smax(v.y+oWall.x,oWall.y-p.y,oWall.z);
  if(oFoam.x>0.) dI=smax(dI,skull(q,oWall.x),.12);
  gOut=dO; gIn=dI; gG=oWall.w>.5?dO:smax(dO,-dI,.07); gC=v.z; gI=1e3; gN=-1;
  float best=abs(gG); gM=gG<0.?(oOpt.w>.5?VESS:GLASS):AIR;
  if(oCap.x>.5){ best=min(best,abs(gC)); if(gC<0.&&gG>=0.) gM=oCap.x==4.?GLASS:CAP; if(oCap.x==4.&&gM==GLASS&&gG>0.) gG=gC; }
  int n0=int(oItm.x),n1=n0+int(oItm.y);
  for(int i=n0;i<n1;i++){
    vec4 a=texelFetch(uData,ivec2(32,i),0); vec3 e=p-a.xyz; vec4 c=texelFetch(uData,ivec2(34,i),0);
    float far=length(e)-a.w*(c.w==7.||c.w==5.?3.4:c.w==21.?2.4:1.85);
    if(far>min(best,gI)) continue;
    float d=item(int(c.w),qrot(texelFetch(uData,ivec2(33,i),0),e)/a.w)*a.w;
    if(d<gI){ gI=d; gN=i; }
  }
  best=min(best,abs(gI)); if(gI<0.&&gM==AIR) gM=ITEM+gN;
  if(gG>0.&&dI<.02){
    gL=dot(p,oUp.xyz)-oUp.w-.13*exp(dI*7.)-oFx.w*sin(p.x*2.2+uClock*6.2831853*2.)*cos(p.z*1.9+uClock*6.2831853)*.12;
    float f=oFoam.w; best=min(best,min(abs(gL),abs(gL-f)));
    if(gM==AIR) gM=gL<0.?LIQ:gL<f?FOAM:AIR;
  } else gL=1e3;
  return best;
}
vec3 normalAt(vec3 p,int a,int b){
  int w=(a==GLASS||b==GLASS||a==VESS||b==VESS)?0:(a==CAP||b==CAP)?1:(a>=ITEM||b>=ITEM)?2:3;
  float e=w==0?oDom.w:w==1?oDom.w*1.4:w==2?.012:.02; vec3 n=vec3(0.);
  for(int i=0;i<4;i++){ vec3 k=i==0?vec3(1,-1,-1):i==1?vec3(-1,-1,1):i==2?vec3(-1,1,-1):vec3(1); map(p+k*e); n+=k*(w==0?gG:w==1?gC:w==2?gI:gL); }
  return normalize(n+1e-9);
}

/* 光線的狀態（世界座標） */
vec3 gP,gD; int gCur; int gObj; float gLen; vec3 gA; /* gA：進到這一段時的位置（自己的座標） */
vec3 gBack; float gFar;
const int K_ENV=0,K_FLOOR=1,K_WALL=2,K_FACE=3;

/* 走到下一個換介質的地方。gP 停在新介質那一邊，gBack 是還沒過去的那一邊 */
/* 射線在外框（方塊和圓柱重疊的地方）裡的一段；bx.y 比一半的高度多 .12 */
vec2 within(vec3 a,vec3 d,vec4 bx){
  a.y-=bx.y-.12; d+=vec3(1e-7); vec3 m=1./d,n=m*a,k=abs(m)*bx.xyz,t1=-n-k,t2=-n+k; vec2 t=vec2(max(max(t1.x,t1.y),t1.z),min(min(t2.x,t2.y),t2.z));
  float A=dot(d.xz,d.xz),B=dot(a.xz,d.xz),C=dot(a.xz,a.xz)-bx.w*bx.w,D=B*B-A*C; if(D<=0.) return vec2(1.,-1.); D=sqrt(D);
  return vec2(max(t.x,(-B-D)/A),min(t.y,(-B+D)/A));
}
int next(out vec3 N,out int to){
  N=vec3(0.,1.,0.); to=AIR; gLen=0.;
  vec3 lo=vec3(0.),ld=vec3(0.); float t=0.,tm=0.,s=0.;
  if(gObj>=0){ load(gObj); lo=qrot(qinv(oRot),gP-oPos.xyz); ld=qrot(qinv(oRot),gD); tm=gFar; gA=lo; s=.0; }
  for(int i=0;i<uSteps;i++){
    if(gObj<0){
      float ft=1e6; int fk=K_ENV;
      if(gD.y<0.&&uTableOn>.5){ float a=max(0.,-gP.y/gD.y); if(gP.z+gD.z*a>-uEdge){ ft=a; fk=K_FLOOR; } }
      if(uWallOn>.5&&gD.z<0.){ float a=max(0.,(-uWall-gP.z)/gD.z); if(a<ft){ ft=a; fk=K_WALL; } }
      if(ft<2e-3){ gP+=gD*ft; return fk; }
      float bt=1e6; int bo=-1; float bf=0.;
      for(int o=0;o<uObjs;o++){
        vec4 p0=texelFetch(uData,ivec2(0,o),0),q=qinv(texelFetch(uData,ivec2(1,o),0)),bx=texelFetch(uData,ivec2(2,o),0);
        vec2 r=within(qrot(q,gP-p0.xyz),qrot(q,gD),bx); float tn=r.x,tf=r.y;
        if(tf>max(tn,0.)+1e-3&&max(tn,0.)<bt){ bt=max(tn,0.); bo=o; bf=tf; }
      }
      if(ft<=bt){ gP+=gD*(fk==K_ENV?0.:ft); gLen+=fk==K_ENV?0.:ft; return fk; }
      if(bo<0) return K_ENV;
      gP+=gD*bt; gLen+=bt; gObj=bo; load(bo); gFar=min(bf,ft)-bt;
      lo=qrot(qinv(oRot),gP-oPos.xyz); ld=qrot(qinv(oRot),gD); t=0.; tm=gFar; s=0.; gA=lo; continue;
    }
    float t0=t; t+=s;
    if(t>=tm){ gP+=gD*(tm+2e-4); gLen+=tm; gObj=-1; gCur=AIR; continue; }
    float d=map(lo+ld*t);
    if(gM!=gCur){
      float a=t0,b=t; for(int j=0;j<6;j++){ float m=(a+b)*.5; map(lo+ld*m); if(gM!=gCur) b=m; else a=m; }
      vec3 h=lo+ld*b; map(h); to=gM; if(to==gCur){ s=.02; continue; }
      int me=gN; float g0=gG,o0=gOut,i0=gIn;
      vec3 n=normalAt(h,gCur,to); map(h); gN=me; gG=g0; gOut=o0; gIn=i0;
      if(dot(n,ld)>0.) n=-n;
      N=qrot(oRot,n); gBack=gP+gD*a; gP+=gD*b; gLen+=b; gFar=tm-b; return K_FACE;
    }
    s=max(d*oPat2.z,.012);
  }
  return K_ENV;
}
void turn(vec3 d){ /* 換方向後，重新算這個東西還要走多遠 */
  gD=normalize(d); if(gObj<0) return; load(gObj);
  vec4 q=qinv(oRot); gFar=max(0.,within(qrot(q,gP-oPos.xyz),qrot(q,gD),oBox).y);
  if(gD.y<0.&&uTableOn>.5) gFar=min(gFar,max(0.,-gP.y/gD.y));
  if(uWallOn>.5&&gD.z<0.) gFar=min(gFar,max(0.,(-uWall-gP.z)/gD.z));
}

float gWave; vec3 gTint; /* 色散：這一條光線是哪個波長 */
float iorOf(int m){
  if(m==GLASS) return oOpt.x+oOpt.z*(gWave-.5);
  if(m==LIQ) return oLiq.x;
  if(m>=ITEM){ float k=texelFetch(uData,ivec2(34,m-ITEM),0).w; return k==10.?2.1+oOpt.z*(gWave-.5):k==16.?1.38:1.31; }
  return 1.;
}
vec3 waveTint(float w){ return max(vec3(0.),vec3(1.9*(1.-smoothstep(.22,.5,w))+.55*smoothstep(.86,1.,w),2.15*smoothstep(.12,.38,w)*(1.-smoothstep(.55,.8,w)),2.2*smoothstep(.52,.75,w))*vec3(1.42,1.12,1.18)); }
float fres(float c,float n1,float n2){ float g=n1/n2,s=g*g*(1.-c*c); if(s>=1.) return 1.; float t=sqrt(1.-s); float a=(n1*c-n2*t)/(n1*c+n2*t),b=(n2*c-n1*t)/(n2*c+n1*t); return .5*(a*a+b*b); }
vec3 ball(){ vec3 r=rnd(); float z=r.x*2.-1.,a=r.y*2.*PI,s=sqrt(1.-z*z); return vec3(s*cos(a),z,s*sin(a))*pow(r.z,.3333); }

vec3 glassSigma(vec3 p){ if(oGlass2.w<.5) return oGlass.xyz; float k=clamp((p.y-oPos.w)/max(.1,oGlass.w-oPos.w),0.,1.); k=smoothstep(.12,.88,k); return mix(oGlass.xyz,oGlass2.xyz,oGlass2.w>1.5?smoothstep(.35,.65,vnoise(p*.55+3.)):k); }
/* 飲料由下往上三個顏色 */
vec3 rampOf(vec3 p){ float h=clamp((dot(p,oUp.xyz)-oC0.w)/max(.05,oUp.w-oC0.w),0.,1.); float m=oC1.w,k=oC2.w*.5; return mix(mix(oC0.xyz,oC1.xyz,smoothstep(m*.5-k*m-.004,m*.5+k*m+.004,h)),oC2.xyz,smoothstep(mix(m,1.,.5)-k*(1.-m)-.004,mix(m,1.,.5)+k*(1.-m)+.004,h)); }
float swirlAt(vec3 p){ float r=length(p.xz),a=oFx.y*(2.6/(.6+r))+p.y*.5+uClock*6.2831853; float c=cos(a),s=sin(a); vec3 q=p; q.xz=mat2(c,-s,s,c)*q.xz; float n=vnoise(q*vec3(1.1,.75,1.1)+5.)*.62+vnoise(q*2.5+19.)*.38; return smoothstep(.44,.74,n); }
`;

/** 光與材質 */
const LIGHT = `
vec2 dirUv(vec3 d){ return vec2(atan(d.x,-d.z)/(2.*PI)+.5,acos(clamp(d.y,-1.,1.))/PI); }
vec3 envAt(vec3 d,float lod){ return textureLod(uEnv,dirUv(d),lod+(textureSize(uEnv,0).x>1024&&lod>0.?1.:0.)).rgb*uEnvPow; }
vec3 around(vec3 n){ vec3 e=envAt(normalize(n+vec3(0.,.25,0.)),6.5); return mix(uFloorAvg*(uTableOn>.5?1.:0.)+e*(uTableOn>.5?0.:1.),e,smoothstep(-.7,.35,n.y)); }
vec3 gobo(vec3 p){ if(uGoboOn<.5) return vec3(1.); vec2 u=vec2(dot(p,uSunU),dot(p,uSunV))/uGoboSize; vec3 c=textureLod(uGobo,u+.5,0.).rgb; return c; }
vec3 lit(vec3 alb,vec3 N,vec3 P,float wrap){ return alb*(around(N)+uSunE*gobo(P)*max(0.,(dot(N,uSunDir)+wrap)/(1.+wrap))*.85); }
vec3 skyOf(vec3 d,float lod){ vec3 c=envAt(d,lod); float k=dot(d,uSunDir); return c+uSunE*(k>.9994?34.:0.)+uSunE*1.4*pow(max(k,0.),900.); }
/* 直接看到的背景：在一小圈裡隨便看一個方向，亮點會糊成圓圈 */
vec3 backdrop(vec3 d){ if(uEnvLod<=0.) return envAt(d,0.); vec3 r=fract(hash3(vec3(gl_FragCoord.xy,13.))+uFrame*vec3(.75487766,.56984029,.61803399)); float a=r.x*2.*PI,q=sqrt(r.y)*uEnvLod*.024; vec3 u=normalize(cross(vec3(0.,1.,.001),d)); return envAt(normalize(d+(u*cos(a)+cross(d,u)*sin(a))*q),max(0.,uEnvLod*.4)); }
/* 不再追下去的反射：看到桌面就用桌面的平均 */
vec3 cheap(vec3 d,float lod){ if(d.y<-.02&&uTableOn>.5) return uFloorAvg; return min(skyOf(d,lod),vec3(26.)); }

vec3 rainbow(float x){ return .5+.5*cos(6.2831853*(x*vec3(1.,1.22,1.5)+vec3(0.,.33,.67))); }

vec2 mapUv(vec3 p,int k){ vec2 q=vec2(p.x,k==K_WALL?-uWall-p.y:p.z); return (q-uMapBox.xy)/uMapBox.zw; }
vec3 lightOn(vec3 p,int k,out vec3 base){
  vec3 n=k==K_WALL?vec3(0.,0.,1.):vec3(0.,1.,0.); vec2 u=mapUv(p,k);
  base=uSunE*max(0.,dot(n,uSunDir))*gobo(p);
  vec2 e=min(u,1.-u); if(min(e.x,e.y)<=0.) return base;
  return textureLod(uLight,u,0.).rgb;
}
vec3 ambOn(vec3 p,int k){ vec3 n=k==K_WALL?vec3(0.,0.,1.):vec3(0.,1.,0.); vec2 u=clamp(mapUv(p,k),vec2(.004),vec2(.996)); return textureLod(uAmb,u,0.).rgb; }
#ifdef CAMERA
#define TAB(q,l) textureLod(uTable,(q)/uTableSize+.5,l)
#else
#define TAB(q,l) textureLod(uTable,(q)/uTableSize+.5,3.)
#endif
uniform float uPix;
float tabLod(float len,float c){ return max(0.,log2(len*uPix/max(c,.12)*float(textureSize(uTable,0).x)/uTableSize)); }

/* 杯裡的東西、瓶塞的顏色 */
vec4 itemLook(int i,vec3 lp,out float gloss){ /* rgb 顏色；w：0 普通、1 金屬 */
  vec4 a=texelFetch(uData,ivec2(32,i),0),c=texelFetch(uData,ivec2(34,i),0),c2=texelFetch(uData,ivec2(35,i),0); int k=int(c.w);
  vec3 p=qrot(texelFetch(uData,ivec2(33,i),0),lp-a.xyz)/a.w; gloss=.04; vec3 col=c.rgb;
  if(k==2){ float r=length(p.xy),t=atan(p.y,p.x)*9./(2.*PI); float seg=smoothstep(.06,.13,abs(fract(t)-.5)*-1.+.5)*smoothstep(.12,.2,r)*(1.-smoothstep(.8,.84,r)); vec3 pith=mix(c.rgb,vec3(1.,.97,.86),.8); col=mix(pith,c2.rgb*(.85+.3*vnoise(vec3(r*3.,t*14.,1.))),seg); col=mix(col,c.rgb,smoothstep(.9,.94,r)); }
  else if(k==3) col=p.y>.42?vec3(.18,.24,.05):c.rgb;
  else if(k==5) col=length(p*vec3(1.,.8,1.))<.7?(length(p-vec3(0.,.8,0.))<.36?vec3(.62,.05,.03):c.rgb*(.8+.4*vnoise(p*5.))):vec3(.62,.45,.24);
  else if(k==6) col=mix(c.rgb,c.rgb*1.7,smoothstep(.05,0.,abs(p.z)))*(.75+.5*vnoise(p*6.));
  else if(k==7){ gloss=.05; col=fract(p.y*.55+atan(p.z,p.x)/6.2831853)<.5?c.rgb:c2.rgb; }
  else if(k==8){ float t=acos(clamp(normalize(p).z,-1.,1.)); col=t<.2?vec3(.01):t<.5?mix(c.rgb*1.5,c.rgb*.45,smoothstep(.2,.5,t))*(.6+.8*vnoise(vec3(atan(p.y,p.x)*7.,t*4.,3.))):mix(vec3(.88,.84,.78),vec3(.55,.05,.04),smoothstep(.62,.7,vnoise(normalize(p)*vec3(9.,9.,3.)))*smoothstep(.7,2.4,t)); }
  else if(k==9||k==18) return vec4(col,1.);
  else if(k==11||k==14) col*=.72+.4*vnoise(p*4.);
  else if(k==13) col=mix(c.rgb,c2.rgb,smoothstep(.1,.8,length(p.xz)));
  else if(k==17) col=mix(c.rgb,c2.rgb,step(.55,sin(p.y*24.)*.5+.5)*step(0.,p.x));
  else if(k==19){ col=p.y>.16?(hash3(floor(p*3.2)+9.).x>.72?c2.rgb:c.rgb):vec3(.82,.76,.62); }
  else if(k==20){ vec3 q=abs(p); vec3 f=q.x>max(q.y,q.z)?vec3(p.yz,p.x>0.?1.:6.):q.y>q.z?vec3(p.xz,p.y>0.?2.:5.):vec3(p.xy,p.z>0.?3.:4.); vec2 u=f.xy; int n=int(f.z); float d=1e3; float s=.36;
    if(n%2==1) d=length(u); if(n>1){ d=min(d,min(length(u-s),length(u+s))); } if(n>3){ d=min(d,min(length(u-vec2(s,-s)),length(u-vec2(-s,s)))); } if(n==6){ d=min(d,min(length(u-vec2(s,0.)),length(u+vec2(s,0.)))); } col=mix(c2.rgb,c.rgb,smoothstep(.12,.15,d)); }
  else if(k==21) col*=.7+.5*vnoise(vec3(atan(p.z,p.x)*3.,p.y*2.,1.));
  return vec4(col,0.);
}
`;

/** 走一條光線，回傳看到的顏色。AMBIENT 是桌面的一點往四周看 */
const TRACE = `
uniform float uAlphaMode;
float gAlpha;
/* 液體裡走一段：吸收、混濁、發光、氣泡、亮粉 */
void liquid(vec3 a,vec3 d,float len,inout vec3 T,inout vec3 L){
  float cl=oLiq.y,gl=oLiq.z; bool rich=oFx.x>0.||oFx.z>0.||oLiq.w>0.; int n=rich?int(clamp(len/.42,4.,22.)):cl>0.||gl>0.?5:3;
  float ds=len/float(n); float j=rich?rnd().x:.5; vec3 wd=qrot(oRot,d);
  for(int i=0;i<n;i++){
    vec3 p=a+d*ds*(float(i)+j); vec3 c=rampOf(p); vec3 sa=-log(max(c,vec3(.0015)))*oFoam.y; float s=cl; vec3 em=c*gl;
    if(oFx.x>0.){ float w=swirlAt(p)*oFx.x; s+=w*3.2; c=mix(c,oCap2.rgb,min(1.,w*1.3)); em=mix(em,oCap2.rgb*gl*2.4,min(1.,w)); }
    vec3 st=sa*(1.-.72*min(1.,cl*.2))+s; vec3 tr=exp(-st*ds);
    float dep=max(0.,oSec.y-oWall.x-length(p.xz)); vec3 nn=normalize(vec3(p.x,.35*dep,p.z)); vec3 wn=qrot(oRot,nn);
    vec3 li=around(wn)*.9+uSunE*(.22+.78*max(0.,dot(wn,uSunDir)))*exp(-dep*s*.35)*.8;
    L+=T*(c*li*s+em)*(1.-tr)/max(st,vec3(1e-4)); T*=tr;
    if(oLiq.w>0.){ vec3 g=p*1.7; g.y-=uClock*16.; vec3 id=floor(g); id.y=mod(id.y,16.); vec3 h=hash3(id+11.); if(h.x<oLiq.w){ vec3 o=(floor(g)+.25+.5*h)-g; float e=length(o-d*dot(o,d)),r=.035+.11*h.z*h.y; if(e<r){ float k=e/r; vec3 w=skyOf(reflect(wd,normalize(qrot(oRot,-o)+1e-3)),2.); L+=T*min(w,vec3(3.))*(.12+.5*k*k*k); T*=1.-.45*k*k*k; } } }
    if(oFx.z>0.){ vec3 g=p*3.3; vec3 id=floor(g),h=hash3(id+71.); if(h.x<oFx.z*.5){ vec3 o=(id+.2+.6*h.yzx)-g; float e=length(o-d*dot(o,d)),r=.05+.12*h.y; float tw=pow(.5+.5*sin(h.z*40.+uClock*6.2831853*(1.+floor(h.y*3.))+dot(wd,h-.5)*22.),5.); L+=T*mix(oCap2.rgb,vec3(1.),.45)*tw*smoothstep(r,0.,e)*(1.2+3.*dot(uSunE,vec3(.12))); } }
  }
}
/* 貼在玻璃外面的標籤；回傳透明度。kind：0 紙、1 蝕刻、2 金屬、3 印色 */
vec4 decalAt(vec3 lp,out float metal){
  metal=0.; if(oDec2.x<.5) return vec4(0.);
  int sec=int(oSec.x+.5); float u=sec==0||sec==2?atan(lp.x,lp.z)*oDec2.z:lp.x; if(sec!=0&&sec!=2&&lp.z<0.) return vec4(0.);
  vec2 q=vec2((u-oDec.x)/oDec.z,(lp.y-oDec.y)/oDec.w); if(max(abs(q.x),abs(q.y))>.5) return vec4(0.);
  vec4 c=textureLod(uDecal,vec3(q.x+.5,.5-q.y,float(gO)),0.); if(c.a>0.) c.rgb/=c.a; c.rgb=pow(c.rgb,vec3(2.2)); metal=oDec2.y; return c;
}

vec3 trace(vec3 ro,vec3 rd){
  vec3 L=vec3(0.),T=vec3(1.); gP=ro; gObj=-1; gCur=AIR; gD=rd; gAlpha=1.;
  vec3 sT=vec3(0.),sP=ro,sD=rd; int sObj=-1; float sFar=0.; bool onTable=false,has=false,pushed=false,waved=false,first=true; vec3 start=rd; float walk=0.;
  int lim=uBounces;
  for(int b=0;b<48;b++){
    if(b>=lim){ L+=T*cheap(gD,3.); if(has){ has=false; T=sT; gP=sP; gObj=sObj; gD=sD; gFar=sFar; gCur=AIR; lim+=5; start=vec3(0.); } else break; }
    vec3 N; int to; vec3 a0=gObj>=0?qrot(qinv(oRot),gP-oPos.xyz):vec3(0.); int cur=gCur; int k=next(N,to); walk+=gLen; bool done=false;
    if(cur==GLASS){ T*=exp(-glassSigma(a0)*gLen); if(oRim.w>0.) L+=T*oRim.rgb*oRim.w*min(gLen,2.)*(.25+.75*around(vec3(0.,1.,0.))); }
    else if(cur==LIQ) liquid(gA,qrot(qinv(oRot),gD),gLen,T,L);
    else if(cur>=ITEM){ vec4 c=texelFetch(uData,ivec2(34,cur-ITEM),0); if(c.w<2.){ T*=exp(-vec3(.035,.02,.012)*gLen); float fog=1.-exp(-gLen*.22*smoothstep(.42,.75,vnoise((a0+qrot(qinv(oRot),gD)*gLen*.5)*1.7+4.))); L+=T*fog*around(vec3(0.,1.,0.))*.85; T*=1.-fog; } else { vec3 s=-log(max(c.rgb,vec3(.002)))*.55; if(c.w==16.){ vec3 tr=exp(-(s+.35)*gLen); L+=T*c.rgb*around(N)*.6*(1.-tr); T*=tr; } else T*=exp(-s*gLen); } }
    if(k==K_ENV){
#ifdef CAMERA
      bool clean=dot(gD,start)>.985; float lod=max(uEnvLod-1.3,0.);
      if(uAlphaMode>.5&&clean){ float m=dot(T,vec3(.3333)); gAlpha-=m; L+=max(T-m,vec3(0.))*.45; }
      else L+=T*(first?backdrop(gD):onTable&&uTableRough>.02?envAt(gD,3.)+uSunE*.3*pow(max(0.,dot(gD,uSunDir)),3./(uTableRough*uTableRough+.004)):min(skyOf(gD,lod),vec3(40.)));
#else
      L+=T*envAt(gD,4.5);
#endif
      done=true;
    } else if(k==K_FLOOR||k==K_WALL){
#ifdef CAMERA
      vec3 bs; vec3 n=k==K_WALL?vec3(0.,0.,1.):vec3(0.,1.,0.); vec3 li=lightOn(gP,k,bs),am=ambOn(gP,k); vec3 alb; vec3 bn=n;
      if(k==K_WALL) alb=uWallColor*(.96+.06*vnoise(gP*vec3(3.,3.,1.))); else { float l=tabLod(walk,abs(gD.y)); vec4 t=TAB(gP.xz,l); alb=pow(t.rgb,vec3(2.2)); if(uBump>0.&&l<3.){ float e=uTableSize/float(textureSize(uTable,0).x)*1.5; bn=normalize(vec3((t.a-TAB(gP.xz+vec2(e,0.),l).a)*uBump,1.,(t.a-TAB(gP.xz+vec2(0.,e),l).a)*uBump)); li*=max(0.,dot(bn,uSunDir))/max(.05,uSunDir.y); } }
      if(uAlphaMode>.5){
        if(uAlphaMode<1.5){ if(dot(gD,start)>.985){ float m=dot(T,vec3(.3333)); gAlpha-=m; L+=max(T-m,vec3(0.))*.4; } else L+=T*alb*(li+am); }
        else { vec3 full=bs+around(n); vec3 q=(li+am)/max(full,vec3(.02)); float m=min(1.,min(q.r,min(q.g,q.b))); float tm=dot(T,vec3(.3333)); if(dot(gD,start)>.985){ gAlpha-=tm*m; L+=T*(q-m)*.5*(alb*full); } else L+=T*alb*(li+am); }
        done=true;
      } else {
        L+=T*alb*(li+am);
        if(k==K_FLOOR&&uGloss>0.&&b<lim-2){ vec3 h=normalize(bn+ball()*uTableRough); vec3 r=reflect(gD,h); if(r.y>.002){ float F=uGloss*(.06+.94*pow(1.-max(0.,dot(-gD,h)),5.)); T*=F; if(max(T.r,max(T.g,T.b))<.004) done=true; else { gP.y=2e-4; onTable=true; gObj=-1; gCur=AIR; gD=r; pushed=true; if(uAlphaMode>.5) done=true; } } else done=true; } else done=true;
      }
#else
      L+=T*uFloorAvg; done=true;
#endif
    } else {
      vec3 lp=qrot(qinv(oRot),gP-oPos.xyz);
      if(to==FOAM){ float nz=vnoise(lp*9.)*.5+vnoise(lp*19.)*.5; vec3 c=texelFetch(uData,ivec2(25,gO),0).rgb*(.8+.28*nz); L+=T*lit(c,normalize(N+(vec3(nz)-.5)*.5),gP,.5); done=true; }
      else if(to==CAP||to==VESS||(to>=ITEM&&!isClear(int(texelFetch(uData,ivec2(34,to-ITEM),0).w)))){
        vec3 c; float met=0.,gls=.04,ro2=.06;
        if(to==CAP){ c=oCap.yzw; met=oCap.x==2.?1.:0.; if(oCap.x==1.){ c*=.62+.5*vnoise(lp*vec3(5.,9.,5.))*vnoise(lp*2.+4.)+.25*vnoise(lp*14.); gls=.0; } if(oCap.x==3.){ gls=.06; ro2=.12; N=normalize(N+(vec3(vnoise(lp*2.),vnoise(lp*2.+9.),vnoise(lp*2.+17.))-.5)*.5); } }
        else if(to==VESS){ c=oGlass.xyz; met=oOpt.w==1.?1.:0.; ro2=oOpt.y; if(oOpt.w==2.) c*=.95+.1*vnoise(lp*3.); if(oOpt.w==3.){ c*=.55+.8*vnoise(vec3(lp.x*1.1+lp.z,lp.y*.22,lp.z)*3.)*vnoise(vec3(lp.x*9.,lp.y*.8,lp.z*9.)); gls=.02; ro2=.4; }
          float mt; vec4 dc=abs(gOut)<.06?decalAt(lp,mt):vec4(0.); if(dc.a>0.){ c=mix(c,dc.rgb,dc.a); if(oDec2.y<1.5&&dc.a>.5) met=0.; } }
        else { float g2; vec4 q=itemLook(to-ITEM,lp,g2); c=q.rgb; met=q.w; gls=g2; ro2=.12; }
        vec3 h=ro2>0.?normalize(N+ball()*ro2):N; float cs=max(0.,dot(-gD,h));
        if(met<.5){ L+=T*lit(c,N,gP,to>=ITEM?.35:.08); T*=gls+(1.-gls)*pow(1.-cs,5.)*step(.001,gls); } else T*=c+(1.-c)*pow(1.-cs,5.);
#ifdef CAMERA
        if(max(T.r,max(T.g,T.b))<.012) done=true; else if(met<.5||cur!=AIR){ L+=T*cheap(reflect(gD,h),ro2*14.); done=true; }
        else { gP=gBack; gCur=cur; turn(reflect(gD,h)); }
#else
        L+=T*cheap(reflect(gD,h),4.); done=true;
#endif
      } else {
        if((cur==AIR&&to==GLASS||cur==GLASS&&to==AIR)&&abs(gOut)<.05){
          float mt; vec4 c=decalAt(lp,mt);
          if(c.a>0.){ vec3 s; vec3 fn=cur==AIR?N:-N;
            if(mt<.5) s=lit(c.rgb,fn,gP,.1); else if(mt<1.5){ s=lit(vec3(.82,.86,.88),fn,gP,.9); c.a*=.62; } else if(mt<2.5) s=c.rgb*(around(fn)*.5+min(cheap(reflect(gD,normalize(N+ball()*.18)),3.),vec3(6.))); else s=lit(c.rgb,fn,gP,.3);
            L+=T*s*c.a; T*=1.-c.a; if(c.a>.985) done=true; }
          if(!done&&oDec2.w>0.){ /* 杯口描金 */ float dd=oItm.w-lp.y; if(dd<oDec2.w){ vec3 gc=texelFetch(uData,ivec2(26,gO),0).rgb; L+=T*gc*(around(N)*.4+min(cheap(reflect(gD,normalize(N+ball()*.1)),2.),vec3(8.))); T=vec3(0.); done=true; } }
        }
        if(!done){
          if(cur==GLASS||to==GLASS){
            if(oOpt.z>0.&&!waved){ waved=true; T*=gTint; }
            float ro2=oOpt.y; if(ro2>0.) N=normalize(N+ball()*ro2);
            if(oItm.z>0.){ vec3 g=lp*2.4; vec3 id=floor(g); float d1=9.,d2=9.; for(int q=0;q<8;q++){ vec3 o=vec3(q&1,(q>>1)&1,q>>2)+floor(fract(g)-.5); vec3 c=id+o+hash3(id+o+5.)-g; float e=dot(c,c); if(e<d1){d2=d1;d1=e;} else d2=min(d2,e); } float cr=(1.-smoothstep(.0,.05,sqrt(d2)-sqrt(d1)))*oItm.z; L+=T*cr*.5*around(N); T*=1.-cr*.5; N=normalize(N+(hash3(floor(lp*2.4)+3.)-.5)*.3*oItm.z); }
          }
          if(dot(N,gD)>0.) N=normalize(N-gD*(dot(N,gD)+.01));
          float n1=iorOf(cur),n2=iorOf(to),cs=clamp(-dot(N,gD),0.,1.),F=fres(cs,n1,n2); vec3 rf=reflect(gD,N); vec3 fc=vec3(F);
          float film=texelFetch(uData,ivec2(26,gO),0).w; if(film>0.&&(cur==AIR||to==AIR)&&(cur==GLASS||to==GLASS)) fc=mix(fc,min(vec3(1.),(F*1.6+.14)*rainbow(1.25*cs+.55*vnoise(lp*.45+2.)+lp.y*.05)*1.7),film);
          if(F>=.999){ gP=gBack; turn(rf); }
          else {
#ifdef CAMERA
            if(!pushed&&cur==AIR&&F>.0){ pushed=true; has=true; sT=T*fc; sP=gBack; sObj=gObj; sD=rf; vec3 kd=gD,kp=gP; float kf=gFar; gP=gBack; turn(rf); sFar=gFar; gD=kd; gP=kp; gFar=kf; }
            else
#endif
            L+=T*fc*cheap(rf,oOpt.y*12.+(cur==AIR?0.:1.));
            T*=1.-min(fc,vec3(1.)); gCur=to; turn(refract(gD,N,n1/n2));
          }
        }
      }
    }
    first=false;
    if(!done&&max(T.r,max(T.g,T.b))<.004) done=true;
    if(done){ if(has){ has=false; T=sT; gP=sP; gObj=sObj; gD=sD; gFar=sFar; gCur=AIR; start=vec3(0.); lim=b+1+max(4,uBounces/2); if(gObj>=0) load(gObj); } else break; }
  }
  gAlpha=clamp(gAlpha,0.,1.);
  return any(isnan(L))||any(isinf(L))?vec3(0.):min(L,vec3(60.));
}
`;

const SEED = `void seed(){ gSeed=uvec3(gl_FragCoord.xy,uint(uFrame)*7919u+17u); gWave=fract(hash3(vec3(gl_FragCoord.xy,9.)).x+uFrame*.61803399); gTint=waveTint(gWave); }
`;

export const CAMERA = `${HEAD}#define CAMERA
${NOISE}${SCENE}${LIGHT}${TRACE}${SEED}
uniform vec3 uEye,uFwd,uRight,uUp; uniform vec2 uTan,uRes,uJit; uniform float uLens,uFocus,uMix; uniform sampler2D uPrev;
out vec4 O;
void main(){
  seed(); vec2 px=(gl_FragCoord.xy+uJit)/uRes*2.-1.; vec3 d=uFwd+uRight*px.x*uTan.x+uUp*px.y*uTan.y; vec3 o=uEye;
  if(uLens>0.){ vec3 r=fract(hash3(vec3(gl_FragCoord.xy,3.))+uFrame*vec3(.75487766,.56984029,.61803399)); float a=r.x*6.2831853,q=sqrt(r.y)*uLens; vec3 off=uRight*cos(a)*q+uUp*sin(a)*q; o+=off; d=d*uFocus-off; }
  vec3 c=trace(o,normalize(d)); vec4 v=vec4(c,gAlpha); O=uMix>=1.?v:mix(texelFetch(uPrev,ivec2(gl_FragCoord.xy),0),v,uMix);
}`;

/** 桌面（與牆）每一點：四周的光 */
export const AMBIENT = `${HEAD}
${NOISE}${SCENE}${LIGHT}${TRACE}${SEED}
uniform vec2 uRes; uniform float uMix; uniform sampler2D uPrev; out vec4 O;
void main(){
  seed(); vec2 q=uMapBox.xy+(gl_FragCoord.xy+rnd().xy-.5)/uRes*uMapBox.zw; bool wall=uWallOn>.5&&q.y<-uWall;
  vec3 p=wall?vec3(q.x,-uWall-q.y,-uWall+1e-3):vec3(q.x,1e-3,q.y); vec3 r=fract(hash3(vec3(gl_FragCoord.xy,5.))+uFrame*vec3(.75487766,.56984029,.61803399)); float a=r.x*6.2831853,s=sqrt(r.y),c=sqrt(1.-r.y);
  vec3 d=wall?vec3(s*cos(a),s*sin(a),c):vec3(s*cos(a),c,s*sin(a)); vec3 v=min(trace(p,normalize(d)),vec3(8.));
  O=vec4(uMix>=1.?v:mix(texelFetch(uPrev,ivec2(gl_FragCoord.xy),0).rgb,v,uMix),1.);
}`;

const LAMP = `
vec3 lampAt(){ vec3 r=rnd(); float a=r.x*6.2831853,q=sqrt(r.y)*uSunSize; return uSunDir*uSunDist+(uSunU*cos(a)+uSunV*sin(a))*q*uSunDist; }
`;
/** 沒有被擋住的陽光 */
export const DIRECT = `${HEAD}
${NOISE}${SCENE}${LIGHT}${SEED}${LAMP}
uniform vec2 uRes; out vec4 O;
void main(){
  seed(); vec2 q=uMapBox.xy+(gl_FragCoord.xy+rnd().xy-.5)/uRes*uMapBox.zw; bool wall=uWallOn>.5&&q.y<-uWall;
  vec3 p=wall?vec3(q.x,-uWall-q.y,-uWall+1e-3):vec3(q.x,1e-3,q.y); vec3 n=wall?vec3(0.,0.,1.):vec3(0.,1.,0.);
  float c=max(0.,dot(n,uSunDir)); if(c<=0.){ O=vec4(0.,0.,0.,1.); return; }
  vec3 l=lampAt()-p; gP=p; gD=normalize(l); gObj=-1; gCur=AIR; vec3 N; int to; int k=next(N,to);
  O=vec4(k==K_ENV?uSunE*c*gobo(p):vec3(0.),1.);
}`;

/** 從光源射出去，穿過玻璃：落在哪裡、剩下什麼顏色 */
export const PHOTON = `${HEAD}
${NOISE}${SCENE}${LIGHT}${SEED}${LAMP}
uniform vec2 uRes; uniform vec4 uCast[8]; uniform vec4 uCastU[8];
layout(location=0) out vec4 O0; layout(location=1) out vec4 O1;
vec4 pDecal(vec3 lp){ if(oDec2.x<.5) return vec4(0.); int sec=int(oSec.x+.5); float u=sec==0||sec==2?atan(lp.x,lp.z)*oDec2.z:lp.x; if(sec!=0&&sec!=2&&lp.z<0.) return vec4(0.); vec2 q=vec2((u-oDec.x)/oDec.z,(lp.y-oDec.y)/oDec.w); if(max(abs(q.x),abs(q.y))>.5) return vec4(0.); return textureLod(uDecal,vec3(q.x+.5,.5-q.y,float(gO)),1.); }
void main(){
  seed(); O0=vec4(-9.,-9.,0.,0.); O1=vec4(0.); float each=uRes.x/float(max(1,uObjs)); int o=min(uObjs-1,int(gl_FragCoord.x/each));
  vec2 g=vec2(fract(gl_FragCoord.x/each),gl_FragCoord.y/uRes.y); vec3 r=rnd();
  g=fract(g+vec2(r.x/each,r.y/uRes.y)+fract(uFrame*vec2(.75487766,.56984029))*vec2(1./each,1./uRes.y)*3.);
  /* uCast：這個東西從光源看過去的範圍 */
  vec4 c=uCast[o]; vec3 at=uSunU*mix(c.x,c.y,g.x)+uSunV*mix(c.z,c.w,g.y); vec3 lamp=lampAt(); vec3 d=normalize(at-lamp);
  float near=dot(at-lamp,-uSunDir); float fall=uSunDist*uSunDist/(near*near); fall*=max(0.,dot(d,-uSunDir));
  float area=(c.y-c.x)*(c.w-c.z)/(each*uRes.y);
  gP=at-d*uCastU[o].x; gD=d; gObj=-1; gCur=AIR; vec3 T=uSunE*fall*area*gobo(at); bool touched=false,waved=false;
  for(int b=0;b<uBounces+4;b++){
    vec3 N; int to; int cur=gCur; bool out0=gObj<0; vec3 a0=gObj>=0?qrot(qinv(oRot),gP-oPos.xyz):vec3(0.); int k=next(N,to);
    if(cur==GLASS) T*=exp(-glassSigma(a0)*gLen);
    else if(cur==LIQ){ vec3 dd=qrot(qinv(oRot),gD); for(int i=0;i<4;i++){ vec3 p=gA+dd*gLen*(float(i)+.5)*.25; vec3 cc=rampOf(p); float s=oLiq.y; if(oFx.x>0.) s+=swirlAt(p)*oFx.x*2.; T*=exp(-(-log(max(cc,vec3(.0015)))*oFoam.y*(1.-.72*min(1.,oLiq.y*.2))+s)*gLen*.25); } }
    else if(cur>=ITEM){ vec4 cc=texelFetch(uData,ivec2(34,cur-ITEM),0); if(cc.w>1.) T*=exp(log(max(cc.rgb,vec3(.002)))*.55*gLen); }
    if(k==K_ENV) return;
    if(k==K_FLOOR||k==K_WALL){ if(!touched) return; O0=vec4(mapUv(gP,k),0.,1.); O1=vec4(T,1.); return; }
    if(!touched){ touched=true; if(gObj!=o) return; }
    vec3 lp=qrot(qinv(oRot),gP-oPos.xyz);
    if(to==FOAM) return;
    if(to==CAP||to==VESS||(to>=ITEM&&!isClear(int(texelFetch(uData,ivec2(34,to-ITEM),0).w)))){
      vec3 c2; if(to==CAP&&oCap.x==2.) c2=oCap.yzw; else if(to==VESS&&oOpt.w==1.) c2=oGlass.xyz; else return;
      T*=c2; gP=gBack; turn(reflect(gD,normalize(N+ball()*.04))); continue;
    }
    if((cur==AIR&&to==GLASS||cur==GLASS&&to==AIR)&&abs(gOut)<.05){ vec4 dc=pDecal(lp); T*=1.-dc.a*(oDec2.y==1.?.55:1.); if(oDec2.w>0.&&oItm.w-lp.y<oDec2.w) return; }
    if(cur==GLASS||to==GLASS){ if(oOpt.z>0.&&!waved){ waved=true; T*=gTint; } if(oOpt.y>0.) N=normalize(N+ball()*oOpt.y); if(dot(N,gD)>0.) N=normalize(N-gD*(dot(N,gD)+.01)); }
    float n1=iorOf(cur),n2=iorOf(to),F=fres(clamp(-dot(N,gD),0.,1.),n1,n2);
    if(rnd().x<F){ gP=gBack; turn(reflect(gD,N)); } else { gCur=to; turn(refract(gD,N,n1/n2)); }
    if(max(T.r,max(T.g,T.b))<1e-7) return;
  }
}`;

export const SPLAT_VERT = `#version 300 es
precision highp float; uniform sampler2D uPos,uCol; uniform float uDot,uTexel; flat out vec3 vC;
void main(){ ivec2 s=textureSize(uPos,0); ivec2 i=ivec2(gl_VertexID%s.x,gl_VertexID/s.x); vec4 p=texelFetch(uPos,i,0); vC=texelFetch(uCol,i,0).rgb/uTexel; gl_PointSize=uDot; gl_Position=p.w<.5?vec4(9.,9.,9.,1.):vec4(p.xy*2.-1.,0.,1.); }`;
export const SPLAT_FRAG = `#version 300 es
precision highp float; uniform float uDot; flat in vec3 vC; out vec4 O;
void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); if(uDot>1.5&&r>1.) discard; float w=uDot>1.5?(1.-r)*2./(3.14159265*.25*uDot*uDot):1.; O=vec4(min(vC*w,vec3(400.)),0.); }`;

/** 累加：前面的平均與這一次的混在一起 */
export const BLEND = `#version 300 es
precision highp float; uniform sampler2D uPrev,uNow; uniform float uMix; out vec4 O;
void main(){ ivec2 i=ivec2(gl_FragCoord.xy); vec4 n=texelFetch(uNow,i,0); O=uMix>=1.?n:mix(texelFetch(uPrev,i,0),n,uMix); }`;
/** 抹平一點，順便換成可以內插的格式 */
export const SMOOTH = `#version 300 es
precision highp float; uniform sampler2D uNow; uniform float uWide; out vec4 O;
void main(){ ivec2 i=ivec2(gl_FragCoord.xy),s=textureSize(uNow,0)-1; int r=int(ceil(uWide)); vec4 a=vec4(0.); float w=0.;
  for(int y=-r;y<=r;y++) for(int x=-r;x<=r;x++){ float k=exp(-float(x*x+y*y)/max(.12,uWide*uWide*.5)); a+=k*texelFetch(uNow,clamp(i+ivec2(x,y),ivec2(0),s),0); w+=k; } O=a/w; }`;

/** 剖面 → 離表面多遠。uPath：一列一條折線（xy 是點） */
export const PROFILE = `#version 300 es
precision highp float; precision highp sampler2D; uniform sampler2D uPath; uniform vec2 uRes; uniform vec4 uDom; uniform ivec4 uCount; uniform ivec2 uDepth; out vec4 O;
float poly(vec2 p,int row,int n){ if(n<2) return 50.; float d=1e9; bool in_=false; vec2 a=texelFetch(uPath,ivec2(0,row),0).xy;
  vec2 last=texelFetch(uPath,ivec2(n-1,row),0).xy; if((a.y>p.y)!=(last.y>p.y)&&p.x<(last.x-a.x)*(p.y-a.y)/(last.y-a.y)+a.x) in_=!in_;
  for(int i=1;i<n;i++){ vec2 b=texelFetch(uPath,ivec2(i,row),0).xy; vec2 e=b-a,w=p-a; if(!(a.x<1e-4&&b.x<1e-4)){ vec2 q=w-e*clamp(dot(w,e)/max(dot(e,e),1e-9),0.,1.); d=min(d,dot(q,q)); }
    if((a.y>p.y)!=(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x) in_=!in_; a=b; }
  return in_?-sqrt(d):sqrt(d); }
float depth(float y){ vec2 a=texelFetch(uPath,ivec2(0,3),0).xy; if(uDepth.x<1) return 1.; if(y<=a.x) return a.y; for(int i=1;i<uDepth.x;i++){ vec2 b=texelFetch(uPath,ivec2(i,3),0).xy; if(y<b.x){ float k=(y-a.x)/(b.x-a.x); return mix(a.y,b.y,k*k*(3.-2.*k)); } a=b; } return a.y; }
void main(){ vec2 u=gl_FragCoord.xy/uRes; vec2 p=vec2(u.x*uDom.x,mix(uDom.y,uDom.z,u.y)); p.x=max(p.x,1e-4); O=vec4(poly(p,0,uCount.x),poly(p,1,uCount.y),poly(p,2,uCount.z),depth(p.y)); }`;

/** 場景：一張圖（畫好的背景）加上很亮的燈箱 */
export const STUDIO = `#version 300 es
precision highp float; uniform sampler2D uArt; uniform vec4 uP0[12],uP1[12],uP2[12]; uniform int uPanels; uniform float uArtPow; uniform vec2 uRes; uniform vec4 uPhoto; out vec4 O;
#define PI 3.14159265
void main(){ vec2 u=gl_FragCoord.xy/uRes; float a=(u.x-.5)*2.*PI,t=u.y*PI; vec3 d=vec3(sin(a)*sin(t),cos(t),-cos(a)*sin(t));
  vec2 q=u; if(uPhoto.x>0.) q=1.-abs(1.-mod((u-uPhoto.zw)/uPhoto.xy+.5,2.));
  vec3 c=pow(texture(uArt,q).rgb,vec3(2.2))*uArtPow; c*=1.+1.6*smoothstep(.72,1.,dot(c,vec3(.3333))/max(uArtPow,.01));
  for(int i=0;i<uPanels;i++){ vec4 A=uP0[i],B=uP1[i],C=uP2[i]; /* A: 方位、高度、寬、高（度）；B: 顏色、柔邊；C: 窗格直、橫、轉、形狀 */
    vec3 f=vec3(sin(A.x)*cos(A.y),sin(A.y),-cos(A.x)*cos(A.y)); float k=dot(d,f); if(k<=0.05) continue; vec3 r=normalize(cross(vec3(0.,1.,.0001),f)),up=cross(f,r); vec2 e=vec2(dot(d,r),dot(d,up))/k; float cz=cos(C.z),sz=sin(C.z); e=mat2(cz,-sz,sz,cz)*e; vec2 h=vec2(tan(A.z),tan(A.w));
    float s=max(B.w,.004); vec2 g=C.w>.5?vec2(length(e/h)*h.x):abs(e); float m=C.w>.5?1.-smoothstep(h.x-s,h.x+s,g.x):(1.-smoothstep(h.x-s,h.x+s,g.x))*(1.-smoothstep(h.y-s,h.y+s,g.y));
    if(C.x>0.){ float x=abs(fract((e.x/h.x*.5+.5)*C.x)-.5); m*=1.-smoothstep(.5-.05*C.x*.5-.01,.5-.05*C.x*.5+.01,x)*step(.5,C.x-.6); } if(C.y>0.){ float y=abs(fract((e.y/h.y*.5+.5)*C.y)-.5); m*=1.-smoothstep(.46,.475,y)*step(.5,C.y-.6); }
    c=mix(c,B.rgb,m); }
  O=vec4(min(c,vec3(60.)),1.); }`;

/** 最後：曝光、光暈、暗角 */
export const FINISH = `#version 300 es
precision highp float; uniform sampler2D uImg; uniform vec2 uRes; uniform float uExpo,uBloom,uVig,uAlpha,uSat,uFlipY,uCon; out vec4 O;
vec3 tone(vec3 x){ x=max(x,vec3(0.)); vec3 a=x*(2.43*x+.05)/(x*(2.36*x+.6)+.13); return clamp(mix(x/(x+.62)*1.22,a,uCon),0.,1.); }
vec4 soft(vec2 u,float l){ vec2 e=exp2(l)/vec2(textureSize(uImg,0))*.75; return .25*(textureLod(uImg,u+e*vec2(1,1),l)+textureLod(uImg,u+e*vec2(-1,1),l)+textureLod(uImg,u+e*vec2(1,-1),l)+textureLod(uImg,u-e,l)); }
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec2 u=gl_FragCoord.xy/uRes; vec4 c=textureLod(uImg,u,0.); 
  if(uBloom>0.){ vec4 b=vec4(0.); float w=0.; for(float l=2.;l<7.;l+=1.){ b+=soft(u,l)*1.; w+=1.; } b/=w; c.rgb=mix(c.rgb,b.rgb,uBloom); if(uAlpha>.5) c.a=max(c.a,min(1.,mix(c.a,b.a,uBloom))); }
  float a=uAlpha>.5?clamp(c.a,0.,1.):1.; vec3 v=c.rgb*uExpo; float g=dot(v,vec3(.2126,.7152,.0722)); v=max(vec3(0.),mix(vec3(g),v,uSat));
  vec2 q=(u-.5)*vec2(1.,.9); if(uAlpha<.5) v*=1.-uVig*smoothstep(.1,.75,dot(q,q)*2.2);
  if(uAlpha>.5){ float k=max(a,.02); v=pow(tone(v/k),vec3(1./2.2)); float m=max(v.r,max(v.g,v.b)); O=vec4(min(v*k,vec3(a)),a); }
  else { v=pow(tone(v),vec3(1./2.2)); O=vec4(v+(hash(gl_FragCoord.xy)-.5)/255.,1.); } }`;

/** 桌面的材質：rgb 顏色、a 高低 */
export const TABLE = `${HEAD}${NOISE}
uniform vec2 uRes; uniform float uSize; uniform int uKind; uniform vec3 uA,uB; out vec4 O;
float n2(vec2 p,float s){ return vnoise(vec3(p*s,1.7*s)); }
float fbm(vec2 p,float s){ float a=.5,v=0.; for(int i=0;i<6;i++){ v+=a*n2(p,s); s*=2.03; a*=.5; p+=17.3; } return v; }
float line(float d,float w){ return 1.-smoothstep(0.,w,abs(d)); }
void main(){ vec2 p=(gl_FragCoord.xy/uRes-.5)*uSize; vec3 c=uA; float h=.5; float f=fbm(p,.09),g=fbm(p+40.,.6),t=n2(p,9.);
  if(uKind==0){ /* 石面 */ c=mix(uA,uB,smoothstep(.3,.72,f*.7+g*.35)); float pit=smoothstep(.72,.8,n2(p+9.,2.2))*smoothstep(.45,.65,g); c*=1.-.35*pit; c*=.94+.12*t; h=.5+.18*g-.4*pit+.05*t; }
  else if(uKind==1){ /* 大理石 */ vec2 q=p+vec2(fbm(p,.12),fbm(p+31.,.12))*9.; float v=line(fbm(q,.07)-.5,.035)*.9+line(fbm(q+70.,.15)-.5,.018)*.55; c=mix(uA,uB,clamp(v*(.35+.9*g)+.18*(f-.4),0.,1.)); }
  else if(uKind==2||uKind==3){ /* 木頭、舊木板 */ float w=uKind==2?14.:8.5; float id=floor(p.y/w),y=p.y-id*w; vec3 r=hash3(vec3(id,3.,7.)); vec2 q=vec2(p.x*.05+r.x*40.,p.y); float wob=fbm(vec2(p.x*.16+r.y*50.,p.y*1.4),.14)*11.; float ring=fract((q.y+wob+r.z*9.)*.42); float grain=n2(vec2(p.x*.03+r.x*9.,p.y),7.)*.55+n2(vec2(p.x*.05,p.y)+5.,19.)*.45; float k=.34*smoothstep(0.,.9,ring)*(1.-smoothstep(.86,1.,ring))+.2+.55*grain; c=mix(uB,uA,k)*(.84+.3*r.x); float gap=min(y,w-y); float seam=1.-smoothstep(uKind==2?.03:.08,uKind==2?.07:.22,gap); c*=1.-.8*seam; h=.6+.18*grain-.55*seam; if(uKind==3){ float dent=smoothstep(.66,.75,n2(p,.9)); c*=.72+.42*g; c*=1.-.25*dent; h-=.2*dent; } }
  else if(uKind==4){ /* 布 */ float a=sin(p.x*26.)*.5+.5,b=sin(p.y*26.)*.5+.5; float ov=mod(floor(p.x*26./6.2831853)+floor(p.y*26./6.2831853),2.); float wv=mix(a,b,ov); float slub=n2(vec2(p.x*.4,p.y*6.),1.)*.5+n2(vec2(p.x*6.,p.y*.4),1.)*.5; c=mix(uB,uA,.35+.5*wv*.6+.4*slub); h=.35+.4*wv+.25*fbm(p,.05)*2.; }
  else if(uKind==5){ /* 光滑的一片 */ c=mix(uA,uB,f*.5); h=.5; }
  else if(uKind==6){ /* 羊皮紙 */ float s=fbm(p,.05); c=mix(uA,uB,smoothstep(.35,.8,s*.6+g*.4)); c*=.93+.1*t; vec2 q=p; float a=line(abs(fbm(q+20.,.045)-.5),.004)+line(abs(fbm(q+20.,.045)-.56),.003); c=mix(c,uB*.45,clamp(a,0.,1.)*.55); vec2 gg=abs(fract(p/9.)-.5); c=mix(c,uB*.6,(1.-smoothstep(.0,.006,.5-max(gg.x,gg.y)))*.35); h=.5+.12*g; }
  else if(uKind==7){ /* 磁磚 */ vec2 id=floor(p/6.),q=fract(p/6.)-.5; float e=.5-max(abs(q.x),abs(q.y)); float m=smoothstep(.012,.03,e); vec3 r=hash3(vec3(id,2.)); float d=abs(length(abs(q)-.5)-.36); float o=1.-smoothstep(.03,.04,d); o=max(o,1.-smoothstep(.11,.12,abs(q.x)+abs(q.y))); c=mix(uA,uB,o*.9)*(.92+.12*r.x); c=mix(vec3(.55,.52,.48),c,m); h=.2+.5*m; }
  else if(uKind==8){ /* 草與苔 */ float k=n2(p,1.6)*.5+n2(vec2(p.x*7.+n2(p,2.)*3.,p.y*2.),1.)*.5; c=mix(uB,uA,k*k*1.4)*(.6+.7*g); h=k; }
  else if(uKind==9){ /* 沙 */ float w=sin(p.y*.9+fbm(p,.07)*14.)*.5+.5; c=mix(uB,uA,.45+.35*w+.3*(t-.5)); h=.3+.35*w+.12*t; }
  else if(uKind==10){ /* 冰、雪 */ float cr=line(fbm(p,.11)-.5,.012)+line(fbm(p+60.,.2)-.5,.008)*.6; c=mix(uB,uA,clamp(f*.8+cr,0.,1.)); h=.5+.1*cr; }
  else { /* 金屬髮絲 */ float k=n2(vec2(p.x*.3,p.y*24.),1.)*.6+n2(vec2(p.x*.1,p.y*60.),1.)*.4; c=mix(uB,uA,k); h=.5+.06*k; }
  O=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),clamp(h,0.,1.)); }`;
