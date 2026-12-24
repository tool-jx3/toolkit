/**
 * 著色器：天體都是「一個方框裡面追光線」畫的，拉多近邊緣都是圓的。地表先畫成六面的貼圖（bake），再疊上雲、大氣、星環。
 * 自給自足的函式（匯出時用 toString() 放進玩家的 HTML），裡面不可以用到函式外面的東西。
 */
export type ShaderKit = ReturnType<typeof shaderKit>;
export function shaderKit() {
  const HEAD =
    '#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp samplerCube;\n';
  const NOISE = `
uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 h3(ivec3 p){return vec3(pcg(uvec3(p+32768))>>8u)*(1./16777215.);}
float gn(vec3 x){vec3 i=floor(x),f=x-i,u=f*f*f*(f*(f*6.-15.)+10.);ivec3 p=ivec3(i);float s=0.;
for(int k=0;k<8;k++){ivec3 c=ivec3(k&1,(k>>1)&1,k>>2);vec3 q=vec3(c),w=mix(1.-u,u,q);s+=w.x*w.y*w.z*dot(h3(p+c)*2.-1.,f-q);}return s;}
const mat3 TW=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
float fbm(vec3 p,int n){float a=.5,s=0.;for(int i=0;i<n;i++){s+=a*gn(p);p=TW*p*2.03+7.1;a*=.5;}return s;}
vec3 fbm3(vec3 p,float a,float b,int n){vec3 r;for(int k=0;k<3;k++)r[k]=fbm(p+(k==0?0.:k==1?a:b),n);return r;}
float ridge(vec3 p,int n){float a=.5,s=0.,w=1.;for(int i=0;i<n;i++){float r=1.-abs(gn(p)*1.9);r=clamp(r*r,0.,1.)*w;w=clamp(r*1.6,0.,1.);s+=a*r;p=TW*p*2.07+3.7;a*=.5;}return s;}
float n1(float x){float i=floor(x),f=x-i;f=f*f*(3.-2.*f);return mix(h3(ivec3(int(i),7,3)).x,h3(ivec3(int(i)+1,7,3)).x,f);}
`;
  const FULL = `${HEAD}out vec2 vU;void main(){vU=vec2((gl_VertexID&1)*4-1,(gl_VertexID&2)*2-1);gl_Position=vec4(vU,0.,1.);}`;
  /* 色調：亮的地方慢慢變白 */
  const TONE = `
vec3 tone(vec3 c){c=max(c,0.);float m=max(c.r,max(c.g,c.b));c=mix(c,vec3(m),smoothstep(1.4,7.,m)*.6);c=(c*(2.2*c+.04))/(c*(2.1*c+.62)+.13);return pow(clamp(c,0.,1.),vec3(.4545));}
`;

  /* ---------- 地表貼圖 ---------- */
  /** 每一種畫法編譯成自己的程式：用不到的不編譯；FAMILY 換成號碼 */
  const BAKE = `${HEAD}#define uFam FAMILY
in vec2 vU;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
uniform mat3 uFace;uniform float uStep;
uniform vec3 uS;uniform vec3 uK[5];
uniform float uSea,uSeaT,uIce,uWet,uRel,uScl,uCra,uCld,uLit,uGlo,uBan,uSto;
uniform int uMap,uMapSea;uniform sampler2D uImg;
${NOISE}
const float PI=3.14159265;
/* 隕石坑：每一格最多一個，只看自己那一格 */
float pit(vec3 p,float f,vec3 o,out float ray){
  vec3 q=p*f+o,i=floor(q);vec3 h=h3(ivec3(i)),g=h3(ivec3(i)+91);
  float r=mix(.12,.3,g.x*g.x);float d=length(q-i-.5-(h-.5)*.38)/r;ray=0.;
  if(d>1.7||g.y>.75)return 0.;
  float b=min(d,1.);float bowl=(b*b-1.)*.55+smoothstep(.18,0.,d)*.16*step(.2,r);
  float rim=exp(-pow((d-1.)*(d<1.?7.:3.6),2.))*.34;
  ray=smoothstep(1.7,.9,d)*step(g.z,.16);
  return (bowl*step(d,1.)+rim)*r/f*2.2;}
float pits(vec3 p,out float ray){float s=0.,f=2.6;ray=0.;vec3 q=p;
  for(int i=0;i<5;i++){float a,b;s+=pit(q,f,uS*.37,a)+pit(q.yzx,f*1.31,uS*.61+4.,b);ray=max(ray,max(a,b));f*=2.05;q=TW*q;}
  return s;}
float cont(vec3 p){vec3 s=p*uScl;vec3 w=fbm3(s*1.2+uS,11.,23.,3);return fbm(s+uS*1.3+w*1.1,8);}
vec2 uvOf(vec3 p){return vec2(fract(atan(-p.z,p.x)/(2.*PI)+.5),.5-asin(clamp(p.y,-1.,1.))/PI);}
vec3 img(vec3 p){vec2 u=uvOf(p);return pow(textureLod(uImg,u,0.).rgb,vec3(2.2));}
bool wetPix(vec3 c){return uMapSea==1&&c.b>c.r*1.25&&c.b>c.g*.92;}
float cellF(vec3 p,out vec3 id,out vec3 g){vec3 i=floor(p),f=p-i;float a=9.,b=9.;id=vec3(0);vec3 ca,cb;
  for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 o=vec3(x,y,z),h=h3(ivec3(i+o));vec3 r=o+h-f;float d=dot(r,r);
    if(d<a){b=a;cb=ca;a=d;ca=r;id=h;}else if(d<b){b=d;cb=r;}}
  g=ca;return dot((ca+cb)*.5,normalize(cb-ca));}
/* 高度；sea 以下是負的 */
float high(vec3 p,out float e,out float ray){
  ray=0.;e=1.;
  if(uFam==1||uFam==7)return 0.;
  if(uMap==1){vec3 c=img(p);bool w=wetPix(c);e=w?-.1:.12;return (w?0.:dot(c,vec3(.25,.35,.1))*.12+ridge(p*7.+uS,5)*.05*uRel+fbm(p*22.,4)*.02);}
  float c=cont(p);e=c-uSeaT;
  if(uSea<=0.)e=c+.3;
  float up=smoothstep(-.015,.2,e);
  float mask=smoothstep(-.12,.22,gn(p*uScl*1.1+uS+31.)+.1);
  float m=ridge(p*uScl*2.6+uS+3.,7);
  float h=e*.55+up*mask*m*.34*uRel+up*fbm(p*uScl*9.+uS,5)*.07*uRel;
  if(uFam==4)h=e*.2+fbm(p*9.+uS,4)*.05;
  if(uFam==2){float r=0.;for(int i=0;i<3;i++){float f=2.2+float(i)*1.9;float n=abs(gn(p*f+uS*float(i+1)+gn(p*3.+uS)*.7));r=max(r,smoothstep(.045,.0,n)*(1.-float(i)*.25));}h=fbm(p*5.+uS,6)*.09-r*.02;}
  if(uFam==5){vec3 id,g;float d=cellF(p*5.5+uS,id,g);h=(dot(g,normalize(id-.5))*.13+id.x*.09)*(.4+uRel)*smoothstep(0.,.08,d);}
  if(uCra>0.){float k=pits(p,ray);h+=k*uCra*1.15*(uFam==0||uFam==3?smoothstep(-.02,.01,e)*.999+.001:1.);}
  return h;}
vec3 around(vec3 p,vec3 c,float a){float s=sin(a),k=cos(a);return p*k+cross(c,p)*s+c*dot(c,p)*(1.-k);}
/* 雲：先被氣旋捲過，再拉成一片一片 */
float cloud(vec3 p){
  vec3 q=p;
  for(int i=0;i<9;i++){vec3 h=h3(ivec3(uS*3.)+i*17);float la=(h.x*.55+.18)*(h.z<.5?-1.:1.),lo=h.y*2.*PI;vec3 c=vec3(cos(la)*cos(lo),sin(la),cos(la)*sin(lo));
    float d=distance(p,c),w=.13+.16*h3(ivec3(uS*3.)+i*17+5).x;q=around(q,c,(la>0.?1.:-1.)*3.4*exp(-d*d/(w*w)));}
  float la=q.y;
  vec3 s=vec3(q.x*1.7,q.y*3.1,q.z*1.7)+uS*.7;
  vec3 w=fbm3(s*1.4,9.,17.,4);
  float big=fbm(s+w*1.5,8);
  float small=fbm(q*vec3(9.,13.,9.)+w*3.+uS,6);
  float belt=cos(asin(clamp(la,-1.,1.))*6.)*.045;
  return big+small*.24+belt;}
vec3 near5(float t,out float k){t=clamp(t,0.,.9999)*2.;int i=int(t);k=fract(t);k=k*k*(3.-2.*k);return mix(uK[i],uK[i+1],k);}
void main(){
  vec3 p=normalize(uFace*vec3(vU,1.));
  vec3 col=vec3(.5);float water=0.,lit=0.,glow=0.,cl=0.,ray,e;
  /* 自己、往東、往北：寫成迴圈，高度的算式只展開一份，著色器才不會編譯好幾秒 */
  vec3 t=normalize(abs(p.y)<.9?cross(vec3(0,1,0),p):cross(vec3(1,0,0),p)),b=cross(p,t),hs=vec3(0);float st=max(uStep,.0014);
  for(int i=0;i<3;i++){float a1,a2;hs[i]=high(i==0?p:normalize(p+(i==1?t:b)*st),a1,a2);if(i==0){e=a1;ray=a2;}if(uFam==1||uFam==7)break;}
  float h=hs.x;vec3 g=uFam==1||uFam==7?vec3(0):t*(hs.y-h)/st+b*(hs.z-h)/st;
  float lat=abs(p.y),slope=length(g);
  float v1=fbm(p*5.+uS+40.,5),v2=fbm(p*31.+uS,4);
  if(uFam==1){
    vec3 q=p;float f=1.6,a=.1;
    for(int i=0;i<6;i++){vec3 n=vec3(gn(q*vec3(1,2.2,1)*f+uS),gn(q*vec3(1,2.2,1)*f+uS+5.),gn(q*vec3(1,2.2,1)*f+uS+9.));q=normalize(q+cross(q,n)*a);f*=1.9;a*=.56;}
    vec3 h0=h3(ivec3(uS*5.)+3);
    float spot=0.,rim=0.;
    for(int i=0;i<7;i++){vec3 k=h3(ivec3(uS*5.)+i*13);float big=i==0?1.:.22+.25*k.z;if(uSto<=float(i)*.14)break;
      float la=(i==0?-.36:(k.x-.5)*1.7),lo=k.y*2.*PI;vec3 c=vec3(cos(la)*cos(lo),sin(la),cos(la)*sin(lo));
      vec3 east=normalize(cross(vec3(0,1,0),c)),no=cross(c,east);vec3 d=p-c;float w=(.1+.13*uSto)*big;
      float r=length(vec2(dot(d,east)/1.75,dot(d,no)))/w;if(dot(p,c)<0.)r=9.;
      q=normalize(mix(q,around(p,c,6.*exp(-r*r*.7)),smoothstep(2.1,.7,r)));
      spot=max(spot,smoothstep(1.05,.75,r+fbm(around(p,c,5.*exp(-r*r))*14.,3)*.35));rim=max(rim,exp(-pow((r-1.15)*4.,2.)));}
    float y=q.y+gn(q*vec3(3,9,3)+uS)*.015;
    float bf=2.+uBan*14.;
    float t=n1(y*bf+uS.x*7.)*.62+n1(y*bf*2.7+uS.y*5.)*.28+n1(y*bf*7.3+uS.z*3.)*.16;
    t+=fbm(q*vec3(3.,34.,3.)+uS,5)*.22+fbm(q*vec3(7.,16.,7.)+uS+3.,5)*.2;
    t=mix(.5,t,.35+.65*smoothstep(0.,.35,uBan));float k;
    col=near5((t-.5)*2.3+.5,k);
    col*=.9+.24*fbm(q*vec3(12.,60.,12.)+uS,4)+.2*fbm(q*9.+uS,5);
    col=mix(col,uK[4],smoothstep(.72,.98,lat+gn(p*4.+uS)*.1)*.75);
    col=mix(col,uK[2]*1.15,rim*.45);col=mix(col,uK[3]*(.85+.5*fbm(q*vec3(20.,34.,20.),4)+.1),spot*.92);
    glow=uGlo*smoothstep(.45,.8,t+fbm(q*7.,4)*.4)*.7;
  }else if(uFam==7){
    /* 眼睛：瞳孔朝著經度 0 */
    float d=acos(clamp(p.x,-1.,1.));float a=atan(p.z,p.y);
    float wob=fbm(p*6.+uS,4);
    vec3 white=mix(uK[0],uK[0]*uK[0],smoothstep(.0,.5,fbm(p*3.+uS,5)+.12));
    float vein=0.;for(int i=0;i<3;i++){float f=2.4+float(i)*2.1;vein=max(vein,smoothstep(.07-.015*float(i),0.,abs(gn(p*f+uS*float(i+1)+fbm(p*f*2.+uS,4)*1.2)))*(1.-.25*float(i)));}
    col=mix(white,uK[1],vein*smoothstep(.5,1.3,d)*.9);
    float R=.62+wob*.015;float iris=smoothstep(R+.02,R-.02,d);
    float ray2=fbm(vec3(cos(a)*9.,sin(a)*9.,d*2.2+uS.x),6)+.5*ridge(vec3(cos(a)*14.,sin(a)*14.,d*1.5+uS.y),4)-.2;
    vec3 ic=mix(uK[2],uK[3],clamp(d/R*1.2-.15+ray2*.8,0.,1.))*(.6+1.*clamp(ray2+.35,0.,1.));
    ic*=smoothstep(R,R-.12,d)*.85+.15;
    float pu=length(vec2(p.y*.33,p.z*1.9));float pup=smoothstep(.2,.17,pu+wob*.02);
    col=mix(col,ic,iris);col=mix(col,uK[4]*.4,pup*iris);
    glow=iris*(1.-pup)*uGlo*(.35+clamp(ray2,0.,1.));water=.55*(1.-vein*.4);
    g=normalize(cross(p,cross(vec3(1,0,0),p))+1e-5)*(smoothstep(R+.1,R,d)-smoothstep(R,R-.1,d))*-.12;
  }else{
    vec3 plant=uK[0],dry=uK[1],rock=uK[2],sea=uK[3],snow=uK[4];
    float cold=lat+max(h,0.)*.9+v1*.16+v2*.05;
    float line=1.26-uIce*1.36;
    float ice=uIce<=0.?0.:smoothstep(line-.012,line+.03,cold);
    if(uMap==1){col=img(p);if(wetPix(col))water=1.;ice=0.;col*=.94+.24*v2;}
    else if(uFam==4){
      vec3 q=p*13.;float lv=0.,plate=0.;for(int i=0;i<3;i++){vec3 id,k;float d=cellF(q+uS*float(i+1),id,k);plate+=(id.x-.5)*(1.-float(i)*.25);lv=max(lv,smoothstep(.05,.0,d)*(1.-.28*float(i)));q=q*2.9;}
      col=mix(rock,dry,clamp(.5+plate*.8+v1,0.,1.));col=mix(col,plant,smoothstep(.12,.3,v1+plate*.2)*.55);col*=1.-lv*.35;
      vec3 k9=h3(ivec3(floor(p*150.)));float blk=step(k9.x,.62);
      float dens=smoothstep(-.32,.2,fbm(p*3.+uS,4));
      lit=(lv*1.1+blk*k9.y*.75)*dens;water=.12;
      if(uSea>0.&&e<0.){col=sea;water=1.;lit*=.0;}
    }else if(uFam==5){
      vec3 id,k;float d=cellF(p*5.5+uS,id,k);col=mix(mix(plant,dry,smoothstep(.2,.5,id.y)),rock,smoothstep(.5,.85,id.y))*(.75+.5*id.z);
      col*=1.+v2*.4;col=mix(col,snow,smoothstep(.05,0.,d)*.35);glow=smoothstep(.09,0.,d)*.8+step(.82,id.z)*.3;water=.5;
    }else if(uFam==2){
      col=mix(plant,snow,clamp(.5+v1*1.4,0.,1.));float r=0.;
      for(int i=0;i<4;i++){float f=2.2+float(i)*1.9;float n=abs(gn(p*f+uS*float(i+1)+gn(p*3.+uS)*.7));r=max(r,smoothstep(.055-.009*float(i),0.,n)*(1.-float(i)*.2));}
      col=mix(col,dry,r*.8);col=mix(col,rock,smoothstep(.12,.34,fbm(p*2.+uS+5.,5))*.6);water=.22*(1.-r);glow=r*.6;ice=0.;
    }else{
      float wet=(uWet-.5)*.95+cos(asin(lat)*6.)*.13+fbm(p*uScl*1.6+uS+60.,5)*.85+.08-max(h,0.)*.5;
      vec3 low=mix(dry,plant,smoothstep(-.1,.2,wet));
      low=mix(low,plant*.62,smoothstep(.2,.5,wet)*.7);
      low=mix(low,dry*vec3(.72,.76,.7),smoothstep(.62,.95,cold)*.55);
      vec3 hi=mix(rock,rock*.6,clamp(.5+v2*1.6,0.,1.));
      col=mix(low,hi,clamp(smoothstep(1.1,3.2,slope)+smoothstep(.13,.3,h),0.,1.));
      col*=1.+v2*.55+v1*.3;
      if(uFam==3){
        float c1=abs(gn(p*4.+uS+fbm(p*6.+uS,4)*.9)),c2=abs(gn(p*10.+uS+fbm(p*12.,3)*.8));
        float cr=smoothstep(.09,.0,c1)*smoothstep(-.1,.25,v1+.2)+smoothstep(.06,.0,c2)*.55*smoothstep(-.02,.2,v1);
        glow=cr;if(uSea>0.&&e<0.){vec3 id,k;float d=cellF(p*17.+uS+v1,id,k);glow=max(glow,smoothstep(.0,.1,-e)*.35+smoothstep(.12,0.,d)*.9+.12);col=sea;}
        ice=0.;
      }else{
        if(uSea>0.&&e<0.){col=mix(sea*2.1+vec3(.004,.03,.03),sea,smoothstep(0.,.075,-e+v2*.02));water=1.;ice=uIce<=0.?0.:smoothstep(line+.02,line+.045,lat+v1*.16+v2*.1);}
        if(uFam==6){float c1=0.;for(int i=0;i<3;i++){float f=2.3+float(i)*2.3;c1=max(c1,smoothstep(.05-.008*float(i),0.,abs(gn(p*f+uS*float(i+2)+fbm(p*f*1.7+uS,4)*1.1)))*(1.-.22*float(i)));}
          glow=c1*(1.-water*.6);col*=1.-c1*.5;}
      }
      col*=1.+ray*.7*uCra;
    }
    col=mix(col,snow*(1.+v2*.12),ice);water*=1.-ice;g*=1.-water*step(.9,water);
    if(uLit>0.&&uFam!=4){
      float zone=uMap==1?step(water,.5):smoothstep(.0,.012,e)*(1.-ice)*smoothstep(.26,.1,h)*smoothstep(1.,.75,cold);
      float coast=uMap==1?.3:smoothstep(.12,.01,e);
      float spread=smoothstep(.34-uLit*.55,.62-uLit*.5,fbm(p*7.+uS+80.,5)+coast*.32);
      vec3 q=p*95.;vec3 id,k;float d=cellF(q,id,k);float town=exp(-dot(k,k)*(9.-6.*id.x))*step(id.y,.45+spread*.5);
      float road=smoothstep(.07,0.,abs(gn(p*26.+uS)))*smoothstep(.03,.0,abs(gn(p*19.+uS+4.))-.05);
      lit=zone*spread*(town*1.2+road*.3*h3(ivec3(floor(p*240.))).x+.05);}
  }
  if(uCld>0.){float c=cloud(p);float th=.27-uCld*.62;cl=smoothstep(th,th+.34,c);cl=pow(cl,1.25)*min(1.,.55+uCld*1.1);}
  o0=vec4(sqrt(clamp(col,0.,1.)),water);
  o1=vec4(clamp(g*.32+.5,0.,1.),clamp(glow,0.,1.));
  o2=vec4(cl,clamp(lit,0.,1.),clamp(h*1.6+.35,0.,1.),1.);
}`;

  /* ---------- 大氣 ---------- */
  const AIR = `
uniform vec4 uAir;uniform float uHaze;
const float AH=.0085;const float AT=1.055;
float chap(float X,float h,float mu){float c=sqrt(1.5707963*(X+h));
  if(mu>=0.)return c/((c-1.)*mu+1.)*exp(-h);
  float x0=sqrt(max(0.,1.-mu*mu))*(X+h),c0=sqrt(1.5707963*x0);return min(1e4,2.*c0*exp(min(40.,X-x0))-c/((1.-c)*mu+1.)*exp(-h));}
vec3 betaR(){return uAir.rgb*uAir.w;}
/* 沿著光線走過大氣：回傳加上去的光，T 是剩下多少；座標是行星半徑 */
vec3 airAlong(vec3 ro,vec3 rd,float t0,float t1,vec3 L[3],vec3 Lc[3],int n,out vec3 T){
  T=vec3(1);if(uAir.w<=0.||t1<=t0)return vec3(0);
  const int N=9;vec3 sum=vec3(0),b=betaR();float hz=uHaze;float od=0.;
  float tm=clamp(-dot(ro,rd),t0,t1);float last=t0;
  for(int i=0;i<N;i++){
    /* 靠近最低點的地方取密一點 */
    float s=(float(i)+1.)/float(N);float x=s*2.-1.;float t=x<0.?tm-(tm-t0)*pow(-x,1.8):tm+(t1-tm)*pow(x,1.8);
    float dt=t-last;vec3 p=ro+rd*(last+dt*.5);last=t;
    float r=length(p),h=max(0.,(r-1.)/AH),d=exp(-h)*dt/AH;od+=d*.5;
    vec3 tv=exp(-(b+hz)*od);od+=d*.5;
    for(int j=0;j<n;j++){float mu=dot(p/r,L[j]);float o=chap(1./AH,h,mu);float c=dot(rd,L[j]);
      vec3 tl=exp(-(b+hz+vec3(.03,.06,.004)*uAir.w)*o);
      vec3 ph=b*(.75+.75*c*c)*.35+hz*(.12+.09*(1.-.76*.76)/pow(max(.02,1.+.76*.76-1.52*c),1.5));
      sum+=Lc[j]*tv*d*(tl*ph+(b*.05+hz*.06)*smoothstep(-.18,.35,mu));}}
  T=exp(-(b+hz)*od);return sum*1.25;}
vec3 sunThrough(float mu){return uAir.w<=0.?vec3(1):exp(-(betaR()+uHaze)*min(60.,chap(1./AH,0.,mu)));}
`;

  /* ---------- 行星 ---------- */
  const QUAD_V = `${HEAD}
uniform vec4 uBox;uniform vec3 uR,uU,uF;uniform vec2 uTan;out vec3 vD;
void main(){vec2 c=vec2((gl_VertexID&1)*2-1,(gl_VertexID&2)-1)*uBox.zw+uBox.xy;vD=uF+uR*c.x*uTan.x+uU*c.y*uTan.y;gl_Position=vec4(c,0.,1.);}`;
  const WORLD = `${HEAD}
in vec3 vD;out vec4 o;
uniform vec3 uC;uniform mat3 uRot,uRotC;uniform vec3 uAxis;
uniform vec3 uLp[3],uLc[3];uniform float uLs[3];uniform int uLn;uniform vec4 uOc[4];uniform int uOn;
uniform samplerCube uT0,uT1,uT2;uniform float uPx,uFill,uBump,uClock,uFine;
uniform vec3 uCloudC,uLitC,uGloC;uniform vec2 uPow;uniform int uGasy,uGround;
uniform vec4 uRing;uniform vec3 uRingA,uRingB;uniform vec3 uShine;
${NOISE}${TONE}${AIR}
float ringAt(float r,float px){
  float x=(r-uRing.x)/(uRing.y-uRing.x);if(x<0.||x>1.)return 0.;
  float s=uRing.w,d=0.,a=.5,f=7.;
  for(int i=0;i<7;i++){float k=smoothstep(.7,.2,f*px/(uRing.y-uRing.x));d+=a*mix(.5,n1(x*f+s*float(i+1)*3.7),k);f*=2.3;a*=.62;}
  d=smoothstep(.42,.86,d);
  float gap=1.;for(int i=0;i<3;i++){float c=.18+.7*n1(s*9.1+float(i)*5.3+.5),w=.006+.022*n1(s*3.3+float(i)*2.1);gap*=mix(1.,.06,smoothstep(w+px*.5/(uRing.y-uRing.x),w*.7,abs(x-c)));}
  return d*gap*smoothstep(0.,.05,x)*smoothstep(1.,.965,x);}
float hidden(vec3 p,vec3 L,float s){float v=1.;for(int i=0;i<uOn;i++){vec3 q=uOc[i].xyz-p;float al=dot(q,L);if(al<=0.)continue;float d=length(q-L*al),pen=max(al*s,1e-4),ro=uOc[i].w;
    float full=min(1.,ro*ro/(pen*pen));v*=1.-full*smoothstep(ro+pen,abs(ro-pen)*.98,d);}return v;}
vec4 ringLight(vec3 q,vec3 rd,float px){
  float r=length(q),d=ringAt(r,px)*uRing.z;if(d<=.001)return vec4(0);
  float x=(r-uRing.x)/(uRing.y-uRing.x);
  vec3 c=mix(uRingA,uRingB,smoothstep(.2,.8,n1(x*6.+uRing.w*2.)*.7+x*.3))*(.75+.5*n1(x*41.+uRing.w));
  vec3 s=vec3(0);
  for(int j=0;j<uLn;j++){vec3 L=normalize(uLp[j]-q);float al=dot(q,L);float sh=al<0.?smoothstep(.985,1.012+uLs[j]*r,length(q-L*al)):1.;
    sh*=hidden(q,L,uLs[j]);float a=dot(L,uAxis),b=dot(-rd,uAxis);
    float same=a*b>0.?1.:mix(.75,.16,min(1.,d*1.2));float fw=pow(max(0.,dot(rd,L)),10.)*1.4*(1.-d*.6);
    s+=uLc[j]*sh*(same*(.45+.55*sqrt(abs(a)))+fw);}
  return vec4(c*(s*1.05+uFill*.4),clamp(d*1.15,0.,.97));}
void main(){
  vec3 rd=normalize(vD);float cam=length(uC);
  float b=dot(uC,rd);vec3 off=uC-rd*b;float near=length(off);
  bool inside=cam<AT;
  float px=max(uPx*cam,1e-6);
  float cov=clamp((1.-near)/px+.5,0.,1.);
  float q=1.-near*near;bool hit=b>0.&&cov>0.;
  float th=b-sqrt(max(q,0.));if(uGround==1&&th<0.)hit=false;
  vec3 ro=-uC;
  vec3 L[3],Lc[3];for(int j=0;j<3;j++){L[j]=j<uLn?normalize(uLp[j]):vec3(0,1,0);Lc[j]=j<uLn?uLc[j]*(uGround==1?hidden(ro,L[j],uLs[j]):1.):vec3(0);}
  vec3 col=vec3(0);float keep=1.;
  /* 星環：在前面還是後面 */
  vec4 ringF=vec4(0),ringB=vec4(0);
  if(uRing.z>0.){float dn=dot(rd,uAxis),t=abs(dn)>1e-5?dot(uC,uAxis)/dn:-1.;
    if(t>0.){vec4 r=ringLight(ro+rd*t,rd,uPx*t/max(.03,abs(dn)));if(uGround==0&&t<(hit?th:b))ringF=r;else ringB=r;}}
  col+=ringF.rgb*ringF.a;keep*=1.-ringF.a;
  /* 大氣 */
  float far=AT*AT-near*near;vec3 T=vec3(1);vec3 sky=vec3(0);
  if(uAir.w>0.&&far>0.&&b+sqrt(far)>0.){float w=sqrt(far);float t0=max(0.,b-w),t1=hit?mix(b+w,max(th,0.),cov):b+w;
    sky=airAlong(ro,rd,t0,t1,L,Lc,uLn,T);}
  if(hit){
    vec3 n=normalize(ro+rd*th);vec3 l=n*uRot;vec3 lc=n*uRotC;
    float mip=0.;
    vec4 a=texture(uT0,l),s=texture(uT1,l),k=texture(uT2,l);
    float cl=texture(uT2,lc).r;
    vec3 alb=a.rgb*a.rgb;float water=a.a;
    /* 拉近時補一點細節 */
    float fine=smoothstep(.0025,.0006,px)*uFine;
    if(fine>0.&&uGasy==0){float f=fbm(l*190.,4);alb*=1.+f*.55*fine*(1.-water);s.xyz+=vec3(gn(l*320.),gn(l*320.+5.),gn(l*320.+9.))*.05*fine*(1.-water);cl=clamp(cl+fbm(lc*130.,4)*.5*fine*cl*(1.6-cl),0.,1.);}
    vec3 g=uRot*((s.xyz-.5)/.32);
    vec3 N=normalize(n-(g-n*dot(g,n))*uBump);
    vec3 diff=vec3(0),spec=vec3(0),dc=vec3(0);float day=0.;
    for(int j=0;j<uLn;j++){vec3 l1=normalize(uLp[j]-n);float mu=dot(n,l1);
      float sh=hidden(n,l1,uLs[j]);
      if(uRing.z>0.){float dn=dot(l1,uAxis);float t=-dot(n,uAxis)/(abs(dn)<.02?.02*sign(dn+1e-6):dn);if(t>0.){float r=length(n+l1*t);sh*=1.-ringAt(r,.01)*uRing.z*.85;}}
      vec3 c=uLc[j]*sh*sunThrough(mu);
      float soft=smoothstep(-.012-uLs[j],.05+uLs[j],mu);
      float dl=max(0.,dot(N,l1))*soft;
      if(uGasy==1)dl=pow(max(0.,mu),.8)*soft;
      float cs=uPow.x>0.?texture(uT2,normalize(n+(l1-n*mu)*.009)*uRotC).r:0.;
      diff+=c*dl*(1.-cs*.65*uPow.x);
      dc+=c*(smoothstep(-.08,.5,mu)*.75+max(0.,mu)*.35)*(1.-.4*max(0.,cs-cl));
      vec3 H=normalize(l1-rd);float nh=max(0.,dot(N,H));float ro2=mix(60.,420.,water);
      spec+=c*water*soft*(pow(nh,ro2*1.6)*.42+pow(nh,ro2*.14)*.07);
      day=max(day,smoothstep(-.12,.1,mu)*sh);}
    float nv=max(0.,-dot(rd,n));float fr=pow(1.-nv,5.);
    vec3 surf=alb*(diff*1.18+uFill+uShine*.05);
    surf=mix(surf,surf*.55+uAir.rgb*min(1.,uAir.w*3.)*diff*.35,water*(.25+.6*fr)*step(.9,water));
    surf+=spec;
    float night=1.-day;
    vec3 em=uLitC*k.g*k.g*uPow.y*night*2.6+uGloC*s.a*(1.+.18*sin(uClock*.7+l.y*9.+l.x*7.))*2.1;
    if(uGasy==1)surf*=.55+.45*pow(nv,.5);
    surf+=em;
    vec3 cc=uCloudC*(dc*.98+uFill*1.3+uShine*.05);
    surf=mix(surf,cc,cl*uPow.x);
    surf=surf*T+sky;
    col+=keep*cov*surf;
    if(cov<1.){col+=keep*(1.-cov)*sky;}
    float ta=1.-dot(T,vec3(.333));
    keep*=(1.-cov)*(1.-ta);
  }else{
    col+=keep*sky;keep*=dot(T,vec3(.333));
    /* 白天的天空很亮，看不到星星 */
    if(uGround==1)keep*=mix(1.,.42,clamp(dot(sky,vec3(.35,.6,.25))*2.4,0.,1.));
  }
  col+=keep*ringB.rgb*ringB.a;keep*=1.-ringB.a;
  vec3 c=tone(col);float al=1.-keep;
  o=vec4(c,al);
}`;

  /* ---------- 恆星 ---------- */
  const STAR = `${HEAD}
in vec3 vD;out vec4 o;uniform vec3 uC;uniform vec3 uCol;uniform float uPx,uClock,uAct,uSeed,uReach,uSee;uniform mat3 uRot;uniform int uBeam;
${NOISE}${TONE}
void main(){
  vec3 rd=normalize(vD);float cam=length(uC),b=dot(uC,rd);vec3 off=uC-rd*b;float near=length(off);
  if(b<0.)near=99.;float px=uPx*cam;float cov=clamp((1.-near)/px+.5,0.,1.);vec3 col=vec3(0);float a=0.;
  if(cov>0.){vec3 n=normalize(-uC+rd*(b-sqrt(max(0.,1.-near*near))));vec3 l=n*uRot;float mu=max(0.,-dot(rd,n));
    vec3 q=l*7.+uSeed;q+=.35*vec3(gn(q*1.4+uClock*.06),gn(q*1.4+9.),gn(q*1.4-uClock*.05));
    float cell=1.-ridge(q*2.6+vec3(0,uClock*.03,0),3)*1.25;float big=fbm(l*2.4+uSeed+uClock*.01,5);
    float fine=smoothstep(.02,.003,px);cell=mix(.45,cell,.35+.65*fine);
    float spot=smoothstep(.2,.36,fbm(l*3.1+uSeed*2.,5)*uAct*1.7);
    float net=smoothstep(.12,.42,big)*uAct;
    vec3 hot=pow(uCol,vec3(2.8));vec3 c=mix(hot,uCol,.25)*(.55+.62*cell+net*.8)*(1.+.5*fbm(l*6.+uSeed,4));c*=1.-spot*.8;c=mix(c,c*vec3(1.,.62,.36),clamp((1.-mu)*.9+spot*.4,0.,1.)*.75);
    c*=mix(.42,1.,pow(mu,.55));col=c*1.55*cov;a=cov;}
  vec3 hue=pow(uCol,vec3(2.6));float d=max(near-1.,0.);vec3 dir=off/max(near,1e-4);
  vec3 ld=dir*uRot;float ray=fbm(ld*3.2+uSeed+vec3(0,0,uClock*.02),4)+.5*fbm(ld*9.+uSeed-uClock*.015,3);
  float edge=smoothstep(uReach-1.,uReach*.35-.35,d);
  float cor=exp(-d*3.4)*.42*(1.+ray*1.9)+.035/(1.+d*d*2.)*(1.+ray*1.2)+exp(-d*16.)*.9;
  /* 日珥 */
  float loop=smoothstep(.1,.32,fbm(ld*5.+uSeed+4.,4)*uAct)*exp(-d*9.)*ridge(vec3(ld*8.+d*9.-uClock*.05)+uSeed,4)*3.;
  vec3 halo=mix(uCol,hue,.6)*cor*edge+uCol*vec3(1.,.5,.28)*loop;
  col+=(1.-cov)*halo*uSee*smoothstep(0.,2.5,b);
  if(uBeam==1&&b>0.){vec3 ax=normalize(uRot*vec3(.55,.83,0.));vec2 v=vec2(dot(off,normalize(ax-rd*dot(ax,rd))),0.);float al=abs(v.x),w=length(off-normalize(ax-rd*dot(ax,rd))*v.x);
    col+=uCol*exp(-w*w/(.02+al*al*.012))*exp(-al*.28)*edge*1.8;}
  vec3 c=tone(col);o=vec4(c,a);
}`;
  /* 遠遠的天體、恆星的光暈：一個點 */
  const FLARE = `${HEAD}
in vec3 vD;out vec4 o;uniform vec3 uTo;uniform vec3 uCol;uniform vec4 uP;uniform vec3 uR,uU;
void main(){vec3 d=normalize(vD);vec2 q=vec2(dot(d,uR),dot(d,uU))/uP.x;float r=length(q);
  float g=exp(-r*r*18.)+.14/(1.+r*r*60.)*smoothstep(1.,.3,r);
  float s=uP.z*(exp(-abs(q.x)*90.)*exp(-abs(q.y)*5.)+exp(-abs(q.y)*90.)*exp(-abs(q.x)*5.))*.55*smoothstep(1.,.4,r);
  o=vec4(uCol*(g+s)*uP.y,0.);}`;
  const FLARE_V = `${HEAD}
uniform vec4 uP;uniform vec3 uTo,uR,uU,uF;uniform vec2 uTan;out vec3 vD;
void main(){vec2 c=vec2((gl_VertexID&1)*2-1,(gl_VertexID&2)-1);vD=uTo+(uR*c.x+uU*c.y)*uP.x;float z=dot(vD,uF);gl_Position=vec4(dot(vD,uR)/uTan.x,dot(vD,uU)/uTan.y,0.,z);if(dot(uTo,uF)<=0.)gl_Position=vec4(2,2,2,1);vD-=uTo;}`;

  /* ---------- 黑洞 ---------- */
  const HOLE = `${HEAD}
in vec3 vD;out vec4 o;uniform vec3 uC;uniform vec3 uCol,uAxis;uniform float uClock,uSeed,uPx,uAct;uniform samplerCube uSky;
${NOISE}${TONE}
void main(){
  vec3 rd=normalize(vD);float b0=dot(uC,rd);vec3 off=uC-rd*b0;float imp=length(off);const float R=15.;
  if(imp>R||b0<0.){discard;}
  vec3 x=normalize(cross(uAxis,vec3(.3,.1,1.)));vec3 z=cross(x,uAxis);
  float w=sqrt(max(0.,R*R-imp*imp));vec3 p=-uC+rd*max(0.,b0-w),v=rd;vec3 h=cross(p,v);float h2=dot(h,h);
  vec3 col=vec3(0);float keep=1.;bool fall=false;
  for(int i=0;i<130;i++){float r2=dot(p,p),r=sqrt(r2);if(r<1.){fall=true;break;}if(r>R+.6&&dot(p,v)>0.)break;
    float dt=clamp(r*.09,.04,.8);vec3 acc=-1.5*h2*p/(r2*r2*r);v+=acc*dt;vec3 q=p+v*dt;
    float s0=dot(p,uAxis),s1=dot(q,uAxis);
    if(s0*s1<0.){vec3 c=mix(p,q,s0/(s0-s1));float cr=length(c);
      if(cr>2.4&&cr<9.5){float an=atan(dot(c,z),dot(c,x));float sp=uClock*.9*pow(3./cr,1.5);
        vec3 nn=vec3(cos(an+sp)*cr*.5,sin(an+sp)*cr*.5,cr*3.2);
        float d=fbm(nn+uSeed,5)*.9+fbm(vec3(nn.xy*.4,cr*9.),4)*.7+.55;
        d*=smoothstep(2.4,3.1,cr)*smoothstep(9.5,5.,cr);
        vec3 vel=normalize(cross(uAxis,c))*sqrt(.5/cr);float dop=1./max(.2,1.+dot(vel,normalize(v))*1.25);dop=pow(dop,3.);
        float heat=pow(3./cr,1.4);vec3 k=mix(uCol*vec3(1.,.42,.16),uCol*1.15+.1,clamp(heat*.9*dop,0.,1.));
        float al=clamp(d*.95,0.,.97);col+=keep*k*d*heat*dop*2.1*uAct;keep*=1.-al;}}
    p=q;}
  float e=smoothstep(R,R*.72,imp);
  vec3 bg=vec3(0);if(!fall){vec3 dir=normalize(mix(rd,normalize(v),e));bg=texture(uSky,dir).rgb;bg*=bg;}
  col+=keep*(fall?vec3(0):bg+uCol*.03*exp(-imp*.28)*uAct*e);
  o=vec4(tone(col),1.)*smoothstep(0.,.12,e);
}`;

  /* ---------- 彗星的尾巴 ---------- */
  const TAIL_V = `${HEAD}
uniform vec3 uHead,uAway,uR,uU,uF;uniform vec2 uTan;uniform vec2 uLen;out vec2 vQ;
void main(){vec2 c=vec2(float(gl_VertexID&1),float((gl_VertexID&2)-1));vec3 p=uHead+uAway*(c.x*1.08-.06)*uLen.x;vec3 s=normalize(cross(uAway,uHead+uAway*uLen.x*.3));p+=s*c.y*uLen.y;vQ=vec2(c.x*1.08-.06,c.y);
  gl_Position=vec4(dot(p,uR)/uTan.x,dot(p,uU)/uTan.y,0.,dot(p,uF));}`;
  const TAIL = `${HEAD}
in vec2 vQ;out vec4 o;uniform vec3 uCol,uColB;uniform float uClock,uPower,uAspect;
${NOISE}
void main(){float x=vQ.x,y=vQ.y;vec2 h=vec2(x*uAspect,y);float head=exp(-dot(h,h)*1400.)*1.5+exp(-dot(h,h)*300.)*.55;
  float xx=max(x,0.);float w=.045+xx*.5;float st=fbm(vec3(xx*2.-uClock*.12,y/w*2.2,3.),5);
  float dust=exp(-pow((y-xx*xx*.35)/w,2.)*2.2)*(1.+st*1.4)*exp(-xx*2.6)*smoothstep(-.01,.03,x);
  float wi=.02+xx*.13;float ion=exp(-pow((y+xx*.12)/wi,2.)*2.)*(1.+fbm(vec3(xx*5.-uClock*.3,y/wi*1.6,9.),4)*2.)*exp(-xx*1.9)*smoothstep(-.01,.02,x);
  float e=smoothstep(1.02,.7,x)*smoothstep(1.,.8,abs(y));
  o=vec4((uCol*(dust*.55+head)+uColB*ion*.6)*uPower*e,0.);}`;

  /* ---------- 線、點 ---------- */
  const LINE_V = `${HEAD}
layout(location=0) in vec4 aA;layout(location=1) in vec4 aB;
uniform vec3 uR,uU,uF;uniform vec2 uTan,uSize;uniform float uWide;out float vA;out float vS;out float vZ;
vec4 pr(vec3 p){return vec4(dot(p,uR)/uTan.x,dot(p,uU)/uTan.y,0.,dot(p,uF));}
void main(){vec4 a=pr(aA.xyz),b=pr(aB.xyz);float n=1e-5*max(length(aA.xyz),length(aB.xyz));
  if(a.w<n&&b.w<n){gl_Position=vec4(2,2,2,1);return;}
  if(a.w<n)a=mix(a,b,(n-a.w)/(b.w-a.w));if(b.w<n)b=mix(b,a,(n-b.w)/(a.w-b.w));
  vec2 sa=a.xy/a.w*uSize,sb=b.xy/b.w*uSize;vec2 d=sb-sa;d=length(d)<1e-4?vec2(1,0):normalize(d);vec2 q=vec2(-d.y,d.x);
  bool e=(gl_VertexID&1)==1;float s=float((gl_VertexID&2)-1);vec4 c=e?b:a;c.xy+=q*s*(uWide*.5+1.)*2./uSize*c.w;vS=s*(uWide*.5+1.);vA=e?aB.w:aA.w;vZ=c.w;gl_Position=c;}`;
  const LINE = `${HEAD}in float vA;in float vS;in float vZ;out vec4 o;uniform vec4 uCol;uniform float uWide;
void main(){float a=clamp(uWide*.5+.5-abs(vS),0.,1.)*vA*uCol.a;o=vec4(uCol.rgb*a,a);gl_FragDepth=log2(1.+max(vZ,0.)*4096.)*.0125;}`;
  const DEPTH = `${HEAD}in vec3 vD;out vec4 o;uniform vec3 uC,uF;uniform float uScale;
void main(){vec3 rd=normalize(vD);float b=dot(uC,rd);vec3 f=uC-rd*b;float q=1.-dot(f,f);if(q<0.||b<0.)discard;
  o=vec4(0);gl_FragDepth=log2(1.+max(0.,b-sqrt(q))*uScale*dot(rd,uF)*4096.)*.0125;}`;
  const ROCK_V = `${HEAD}
layout(location=0) in vec4 aQ;
uniform vec3 uO,uX,uY,uZ,uR,uU,uF;uniform vec2 uTan;uniform vec4 uB;uniform float uH,uBig,uDay,uUnit;uniform vec3 uSun;
out vec3 vN;out float vA;flat out vec3 vL;flat out float vS;out float vZ;
void main(){
  float r=uB.x*(1.+(aQ.x+(fract(aQ.w*7.31)-.5)*.35)*uB.y);float an=aQ.y*6.2831853+uDay*6.2831853*pow(uB.x/r,1.5);
  vec3 p=uO+uX*r*cos(an)+uY*r*sin(an)+uZ*aQ.z*uB.y*uB.x*.32;
  float z=dot(p,uF);gl_Position=vec4(dot(p,uR)/uTan.x,dot(p,uU)/uTan.y,0.,z);
  float s=uBig*(.25+2.2*pow(fract(aQ.w*13.7),7.))/max(z,1e-9)/uTan.y*uH*.5;
  vA=min(1.,.25+s*1.1);gl_PointSize=clamp(s*2.,1.4,uH*.5);if(z<=0.)gl_Position=vec4(2,2,2,1);
  vec3 l=normalize(uSun-p);vL=vec3(dot(l,uR),dot(l,uU),-dot(l,uF));vS=aQ.w*91.;vN=vec3(fract(aQ.w*3.7));vZ=z*uUnit;}`;
  const ROCK = `${HEAD}
in vec3 vN;in float vA;flat in vec3 vL;flat in float vS;in float vZ;out vec4 o;uniform vec3 uCol;uniform float uFill;
${NOISE}${TONE}
void main(){vec2 q=gl_PointCoord*2.-1.;q.y=-q.y;float r=length(q);
  if(vA<.99){float a=smoothstep(1.,.3,r)*vA;vec3 c=tone(uCol*(.55+.6*vN.x)*(.35+.4*max(0.,vL.z+.4)+uFill));o=vec4(c*a,a);gl_FragDepth=log2(1.+vZ*4096.)*.0125;return;}
  float e=.72+.25*gn(vec3(normalize(q+1e-4)*1.3,vS))+.08*gn(vec3(normalize(q+1e-4)*4.,vS));float k=r/e;if(k>1.)discard;
  vec3 n=vec3(q/e,sqrt(max(0.,1.-k*k)));vec3 w=n*2.2+vS;float s=.06;float h=fbm(w,4);vec3 g=vec3(fbm(w+vec3(s,0,0),4),fbm(w+vec3(0,s,0),4),fbm(w+vec3(0,0,s),4))-h;n=normalize(n-g/s*.75);
  float d=max(0.,dot(n,vL));o=vec4(tone(uCol*(.6+.7*vN.x+h*.8)*(d*1.15+uFill)),1.)*smoothstep(1.,.94,k);gl_FragDepth=log2(1.+vZ*4096.)*.0125;}`;

  /* ---------- 星空 ---------- */
  const SKY_FN = `
uniform vec3 uS,uCa,uCb;uniform vec4 uM;
vec3 heaven(vec3 d){
  vec3 ax=normalize(vec3(.42,.78,.46)+(uS-10.)*.013);float y=dot(d,ax);
  vec3 w=vec3(fbm(d*2.+uS,4),fbm(d*2.+uS+7.,4),fbm(d*2.+uS+13.,4));
  vec3 core=normalize(cross(ax,vec3(.3,uS.y*.02,1.)));float c=max(0.,dot(d,core));
  float band=exp(-pow((y+w.x*.1)*(6.2-2.6*c*c),2.));
  float cloudy=.55+fbm(d*5.+w*1.6+uS,7)*1.35;
  float dust=smoothstep(.02,.42,ridge(d*2.4+w*1.1+uS*1.7,6)*.95-abs(y)*2.1-.12);
  vec3 g=mix(vec3(.62,.72,1.),vec3(1.,.8,.58),smoothstep(.2,1.,c))*band*max(0.,cloudy)*(.35+1.15*c*c*c+.12);
  g*=1.-dust*.86;g+=vec3(1.,.72,.5)*exp(-pow(y*4.,2.))*pow(c,7.)*.3*(1.-dust*.7);
  vec3 col=g*uM.x*.36;
  float n1a=fbm(d*1.6+w*1.9+uS*2.3,7),n2=fbm(d*2.1-w*1.7+uS*3.1,7);
  float m=smoothstep(-.12,.3,fbm(d*.9+uS*4.,3));
  float f1=pow(smoothstep(-.02,.5,n1a),1.6),f2=pow(smoothstep(-.02,.5,n2),1.7);
  float fil=ridge(d*3.1+w*2.2+uS,6);
  col+=(uCa*f1*(.5+1.1*fil)+uCb*f2*(.4+1.2*fil))*m*uM.y*1.25*(1.-dust*.4);
  return col+vec3(.0016,.002,.0034);}
vec3 dots(vec3 d,float n){vec3 c=vec3(0);float f=46.;for(int i=0;i<3;i++){vec3 q=d*f,k=floor(q),h=h3(ivec3(k)+i*50);if(h.x<n){vec3 s=normalize(k+.5+(h-.5)*.6);float r=distance(s,d)*f;c+=mix(vec3(.7,.8,1.),vec3(1.,.82,.62),h.y)*smoothstep(.09,.0,r)*pow(h.z,5.)*3.;}f*=1.8;}return c;}
`;
  const SKY_BAKE = `${HEAD}in vec2 vU;out vec4 o;uniform mat3 uFace;${NOISE}${SKY_FN}
void main(){vec3 d=normalize(uFace*vec3(vU,1.));vec3 c=heaven(d);float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  o=vec4(sqrt(clamp(c,0.,1.))+(n-.5)/255.,1.);}`;
  const SKY_STARS = `${HEAD}in vec2 vU;out vec4 o;uniform mat3 uFace;uniform samplerCube uSky;${NOISE}${SKY_FN}
void main(){vec3 d=normalize(uFace*vec3(vU,1.));vec3 c=texture(uSky,d).rgb;c=c*c+dots(d,uM.z*.5);o=vec4(sqrt(clamp(c,0.,1.)),1.);}`;
  const BACK = `${HEAD}in vec2 vU;out vec4 o;uniform vec3 uR,uU,uF;uniform vec2 uTan;uniform samplerCube uSky;uniform float uDim;${TONE}
void main(){vec3 d=uF+uR*vU.x*uTan.x+uU*vU.y*uTan.y;vec3 c=texture(uSky,d).rgb;o=vec4(tone(c*c*uDim),1.);}`;
  const DOT_V = `${HEAD}
layout(location=0) in vec4 aP;layout(location=1) in vec3 aC;uniform vec3 uR,uU,uF;uniform vec2 uTan;uniform float uPx,uDim;out vec3 vC;
void main(){float z=dot(aP.xyz,uF);gl_Position=vec4(dot(aP.xyz,uR)/uTan.x,dot(aP.xyz,uU)/uTan.y,0.,z);if(z<=0.)gl_Position=vec4(2,2,2,1);
  gl_PointSize=(1.3+aP.w*aP.w*3.4)*uPx;vC=aC*(.16+aP.w*1.1)*uDim;}`;
  const DOT = `${HEAD}in vec3 vC;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);o=vec4(vC*(exp(-r*3.6)),0.);}`;

  /* ---------- 站在地面上 ---------- */
  const LAND = `${HEAD}
in vec2 vU;out vec4 o;
uniform vec3 uR,uU,uF,uE,uN,uUp;uniform vec2 uTan;uniform vec3 uW;uniform vec3 uK[5];uniform vec3 uLd[3],uLc[3];uniform int uLn;
uniform float uSea,uRel,uIce,uWet,uFill,uGlo,uLit,uClock,uPx;uniform int uFam;uniform vec3 uGloC,uLitC,uCloudC;
${NOISE}${TONE}${AIR}
uniform sampler2D uNoise;
/* 雜訊放在貼圖裡：一次取樣就是一格平滑的值 */
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);return textureLod(uNoise,(i+f+.5)/256.,0.).r;}
const mat2 M2=mat2(1.6,1.2,-1.2,1.6);
/* 站的地方是平的，山在遠一點的地方 */
float hill(vec2 p,int n){float d=length(p);vec2 q0=p+uW.xy*97.;float big=vn(q0*.009)*.7+vn(q0*.023+9.)*.3;float a=1.,s=0.;vec2 q=q0*.021;
  float w=1.;for(int i=0;i<n;i++){float v=vn(q);if(uFam!=1)v=mix(v,1.-abs(v*2.-1.),.65);v*=v;s+=a*v*w;w=clamp(v*1.6,.2,1.);q=M2*q*1.01+3.1;a*=.46;}
  if(uFam==1)return s*7.-2.;
  float far=smoothstep(14.,170.,d);
  return s*(1.2+(4.+30.*uRel)*smoothstep(.34,.72,big)*far)+(big*9.-4.5)*(.25+.75*far);}
void main(){
  vec3 d=normalize(uF+uR*vU.x*uTan.x+uU*vU.y*uTan.y);
  vec3 rd=vec3(dot(d,uE),dot(d,uUp),dot(d,uN));
  float sea=uFam==1?-99.:uSea>0.?-2.5+uSea*3.:-99.;
  vec3 ro=vec3(0,max(hill(vec2(0),4),sea)+3.2,0);
  float t=.6,hitT=-1.;const float FAR=520.;
  if(rd.y<.5){float lt=0.,dy=9.,top=uFam==1?12.:1.9*(5.2+30.*uRel)+5.;
    /* 離地面還遠的時候算粗的就好；高過最高的山就不用再找 */
    for(int i=0;i<400;i++){vec3 p=ro+rd*t;if(rd.y>0.&&p.y>top)break;int fine=t<60.?7:t<200.?6:5;
      dy=p.y+t*t*3e-6-hill(p.xz,dy>8.?3:dy>3.?4:fine);
      if(dy<.0012*t){float a=lt,b=t;for(int k=0;k<5;k++){float m=(a+b)*.5;vec3 q=ro+rd*m;if(q.y+m*m*3e-6-hill(q.xz,7)<0.)b=m;else a=m;}hitT=b;break;}
      lt=t;t+=max(dy*.4,.004*t);if(t>FAR)break;}}
  float ws=rd.y<-1e-4?(sea-ro.y)/rd.y:-1.;bool water=false;
  if(ws>0.&&(hitT<0.||ws<hitT)){hitT=ws;water=true;}
  if(hitT<0.&&rd.y>=0.)discard;
  bool lost=hitT<0.;if(lost)hitT=FAR;
  vec3 p=ro+rd*hitT;vec3 L[3],Lc[3];vec3 up=vec3(0,1.0003,0);
  float dayl=0.;vec3 amb=vec3(0);
  for(int j=0;j<3;j++){L[j]=j<uLn?uLd[j]:vec3(0,1,0);Lc[j]=j<uLn?uLc[j]:vec3(0);}
  vec3 T;vec3 flatd=normalize(vec3(rd.x,.012,rd.z));
  vec3 hor=airAlong(up,flatd,0.,.33,L,Lc,uLn,T);
  vec3 zen=airAlong(up,normalize(vec3(rd.x*.3,1.,rd.z*.3)),0.,.055,L,Lc,uLn,T);
  amb=zen*1.1+hor*.35+uFill*.5+.004;
  vec3 col;
  if(water){
    vec2 q=p.xz;float k=min(1.,18./hitT);vec3 n=normalize(vec3((vn(q*1.3+uClock*.35)-.5+vn(q*3.1-uClock*.5)*.6-.3)*.16*k,1.,(vn(q*1.3+40.-uClock*.3)-.5+vn(q*3.1+9.+uClock*.4)*.6-.3)*.16*k));
    vec3 r=reflect(rd,n);r.y=abs(r.y);float fr=.03+.97*pow(1.-max(0.,dot(-rd,n)),5.);vec3 T2;
    vec3 sky=mix(hor,zen,smoothstep(0.,.5,r.y));col=mix(uK[3]*(amb*1.4+.02),sky,fr);
    for(int j=0;j<uLn;j++)if(L[j].y>-.02)col+=Lc[j]*sunThrough(max(L[j].y,0.))*pow(max(0.,dot(r,normalize(L[j]+vec3(0,.02,0)))),340.)*3.;
    if(uFam==3)col=uGloC*(.5+vn(q*.5+uClock*.05)*.9);
  }else{
    float s=max(.05,hitT*.0022);vec2 q=p.xz;float h=hill(q,8);
    vec3 n=normalize(vec3(h-hill(q+vec2(s,0),8),s,h-hill(q+vec2(0,s),8)));
    float v=vn(q*.35+3.)*.5+vn(q*1.7)*.3+vn(q*7.)*.2;float st=1.-n.y;
    vec3 c;
    if(uFam==1){c=mix(uK[1],uK[2],clamp(h*.12+.4+v*.3,0.,1.))*.75;}
    else{float wet=(uWet-.5)*1.2+(vn(q*.02+50.)-.5)*1.1+.12;c=mix(uK[1],uK[0],smoothstep(-.1,.25,wet));
      c=mix(c,uK[2],clamp(smoothstep(.16,.42,st)+smoothstep(14.,26.,h)*.6,0.,1.));c*=.6+.8*v;
      float cold=uIce*1.5+h*.018-st*.8+(v-.5)*.25+uW.z;c=mix(c,uK[4],smoothstep(.95,1.12,cold));
      if(sea>-90.)c=mix(c,mix(uK[1],uK[2],.4)*.8,smoothstep(1.2,.1,h-sea)*.8);}
    col=c*amb;
    for(int j=0;j<uLn;j++){float mu=L[j].y;if(mu<-.05)continue;float df=max(0.,dot(n,L[j]));float sh=1.;
      if(df>0.){float tt=1.5;for(int i=0;i<10;i++){vec3 x=vec3(q.x,h,q.y)+L[j]*tt;float g=x.y-hill(x.xz,4);sh=min(sh,.5+8.*g/tt);if(sh<=0.||x.y>60.)break;tt*=1.6;}sh=clamp(sh,0.,1.);}
      col+=c*Lc[j]*sunThrough(max(mu,0.))*df*sh*smoothstep(-.05,.02,mu)*1.25;}
    if(uFam==3||uFam==6)col+=uGloC*uGlo*smoothstep(.055,0.,abs(vn(q*.09+3.)-.5))*(.5+v)*1.8;
    if(uFam==5)col+=uGloC*uGlo*pow(vn(q*.7+uClock*.02),8.)*2.;
    float dark=1.-smoothstep(-.08,.06,uLn>0?L[0].y:-1.);
    if(uLit>0.&&dark>0.&&hitT>30.){vec2 k=q*.62,id=floor(k),f=fract(k)-.5;vec3 r=h3(ivec3(ivec2(id),11));float town=smoothstep(.62-uLit*.3,.8-uLit*.3,vn(q*.02+uW.xy*9.));float sz=.09+hitT*.0011;
      col+=uLitC*dark*step(r.x,.42)*town*exp(-dot(f-(r.yz-.5)*.6,f-(r.yz-.5)*.6)/(sz*sz))*2.4*(1.-st);}
  }
  float fog=lost?1.:uAir.w<=0.?0.:1.-exp(-pow(hitT*(.0018+.0035*min(1.,uAir.w+uHaze*2.)),1.35));
  if(uFam==1)fog=1.-exp(-pow(hitT*.0065,1.4));
  col=mix(col,hor+uFill*.1*uAir.rgb,fog);
  o=vec4(tone(col),1.);
}`;

  return {
    FULL,
    QUAD_V,
    BAKE,
    WORLD,
    STAR,
    FLARE_V,
    FLARE,
    HOLE,
    TAIL_V,
    TAIL,
    LINE_V,
    LINE,
    DEPTH,
    ROCK_V,
    ROCK,
    SKY_BAKE,
    SKY_STARS,
    BACK,
    DOT_V,
    DOT,
    LAND,
  };
}
