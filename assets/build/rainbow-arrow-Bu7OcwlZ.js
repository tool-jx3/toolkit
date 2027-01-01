import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);let l=Object.freeze({duration:7.36,start:1.24,end:2.14,launchTime:1.24,impactTime:5.22,color:`#ff1a8c`,seed:4219}),u=l.duration,d=4.56;function f(e=1){return d*(Number.isFinite(e)?e:1)}let p=Object.freeze({size:1,speed:1,glowIntensity:1,waveSpeed:1,waveAmp:1,tailSpread:1,intensity:1.05,starIntensity:1.15,saturation:1.15,density:1,colorCore:`#f6fcff`,colorMagenta:`#ff1a8c`,colorGold:`#ffe429`,colorEmerald:`#00f296`,colorCyan:`#00d8ff`,colorViolet:`#7b2cff`,quality:`ultra`});function m(e,t,n,r){let i=Number(e);return Number.isFinite(i)?i<t?t:i>n?n:i:r}function h(e,t){if(typeof e==`string`){let t=e.trim();if(/^#[0-9a-f]{6}$/i.test(t))return t.toLowerCase()}return t}function g(e={},t=p){let n=e&&typeof e==`object`?e:{},r=t||p,i=n.quality===void 0?r.quality:n.quality,a=i===`medium`||i===`high`?i:`ultra`;return{size:m(n.size,.25,2,r.size),speed:m(n.speed,.25,2,r.speed),glowIntensity:m(n.glowIntensity,0,2.2,r.glowIntensity),waveSpeed:m(n.waveSpeed,.25,2.5,r.waveSpeed),waveAmp:m(n.waveAmp,.2,2,r.waveAmp),tailSpread:m(n.tailSpread,.5,1.8,r.tailSpread),intensity:m(n.intensity,.45,1.85,r.intensity),starIntensity:m(n.starIntensity,0,2,r.starIntensity),saturation:m(n.saturation,.5,1.6,r.saturation),density:m(n.density,.125,1,r.density),colorCore:h(n.colorCore,r.colorCore),colorMagenta:h(n.colorMagenta,r.colorMagenta),colorGold:h(n.colorGold,r.colorGold),colorEmerald:h(n.colorEmerald,r.colorEmerald),colorCyan:h(n.colorCyan,r.colorCyan),colorViolet:h(n.colorViolet,r.colorViolet),quality:a}}function _(e){let t=e>>>0||1;return()=>{t=t+0x6d2b79f5>>>0;let e=Math.imul(t^t>>>15,1|t);return(((e=e+Math.imul(e^e>>>7,61|e)^e)^e>>>14)>>>0)/4294967296}}function v(e){return e<0?0:e>1?1:e}function y(e,t,n){let r=v((n-e)/(t-e));return r*r*(3-2*r)}function b(e,t,n){let r=v((n-e)/Math.max(1e-5,t-e));return r*r*r*(r*(r*6-15)+10)}function x(e,t,n){let r=v((n-e)/Math.max(1e-5,t-e)),i=.22,a=.78;if(r<=0)return 0;if(r>=1)return 1;if(r<i){let e=r/i;return i*(e*e*e-.5*e*e*e*e)/a}if(r>.78){let e=(1-r)/i;return 1-i*(e*e*e-.5*e*e*e*e)/a}return(r-.5*i)/a}function S(e,t,n){let r=Math.max(0,n-e);if(r<=0)return 0;if(r>=t)return .5*t+(r-t);let i=r/t;return t*(i*i*i-.5*i*i*i*i)}function C(e,t,n,r){let i=(e%n+n)%n,a=(t%n+n)%n,o=Math.imul(i,374761393)+Math.imul(a,668265263)+Math.imul(r,0x55fdc781)|0;return(((o=Math.imul(o^o>>>13,0x4bf19f61))^o>>>16)>>>0)/4294967296}function w(e,t,n,r){let i=Math.floor(e),a=Math.floor(t),o=e-i,s=t-a,c=o*o*(3-2*o),l=s*s*(3-2*s),u=C(i,a,n,r),d=C(i+1,a,n,r),f=C(i,a+1,n,r),p=C(i+1,a+1,n,r);return u+(d-u)*c+(f+(p-f)*c-(u+(d-u)*c))*l}let T=null;function E(){if(!T){let e=new Uint8Array(262144);for(let t=0;t<256;t++){let n=(t+.5)/256;for(let r=0;r<256;r++){let i=(r+.5)/256,a=w(i*32,n*32,32,17),o=w(i*16,n*16,16,101),s=w(i*24+n*24,-i*24+n*24,24,211),c=w(i*64,n*64,64,307),l=w(i*88+n*88,-i*88+n*88,88,409),u=.5*o+.25*s+.125*c+.0625*l,d=(t*256+r)*4;e[d+0]=Math.round(v(a)*255),e[d+1]=Math.round(v(u)*255),e[d+2]=0,e[d+3]=255}}let n=new t.DataTexture(e,256,256,t.RGBAFormat);n.colorSpace=t.NoColorSpace,n.wrapS=t.RepeatWrapping,n.wrapT=t.RepeatWrapping,n.minFilter=t.LinearFilter,n.magFilter=t.LinearFilter,n.generateMipmaps=!1,n.flipY=!1,n.needsUpdate=!0,T={tex:n,refCount:0}}return T.refCount++,T.tex}function D(){T&&(T.refCount--,T.refCount<=0&&(T.tex.dispose(),T=null))}function O(e){let t=e*.1031%1;t<0&&(t+=1),t*=t+33.33,t*=t+t;let n=t%1;return n<0?n+1:n}let k=null;function A(){if(!k){let e=1152,n=new Uint8Array(e*384*4),r=Math.PI*2,i=.0052,a=1/384,o=(t,r,i,a,o,s,c)=>{if(r<0||r>=384||i<0||i>=384)return;let l=(i*e+t+r)*4,u=Math.round(v(a)*255),d=Math.round(v(o)*255),f=Math.round(v(s)*255);if(u>n[l+0]&&(n[l+0]=u),d>n[l+1]){n[l+1]=d;let e=(c%1+1)%1;n[l+3]=Math.round(e*255)}if(f>n[l+2]&&(n[l+2]=f,n[l+1]===0)){let e=(c%1+1)%1;n[l+3]=Math.round(e*255)}},s=e=>(e*.5+.5)*384-.5,c=new Int32Array(147456),l=0;for(let e=0;e<3;e++){let t=e*384,n=[];for(let t=0;t<15;t++){let i=t/15*r+(O(t*5.7+e*13.1)-.5)*.32+e*.48,a=Math.cos(i),o=Math.sin(i),s=.58+O(t*9.3+e*17.7)*.4;n.push({fk:t,baseAng:i,dx:a,dy:o,px:-o,py:a,reach:s})}for(let r=0;r<15;r++){l++;let u=n[r],d=Math.ceil(u.reach*384*.55),f=(u.reach-.02)/Math.max(1,d);for(let n=0;n<=d;n++){let d=.02+n*f,p=1-y(u.reach*.4,u.reach,d);if(p<=.01)continue;let m=(w(d*8.2+r*3.1,e*4.7+r*1.7,32,17)-.5)*.14*y(.04,.4,d),h=(.013+(.0022-.013)*y(.04,.86,d))*p,g=Math.ceil((h*1.85+i*1.45)*384*.5)+2,_=u.dx*d+u.px*m,v=u.dy*d+u.py*m,b=Math.round(s(_)),x=Math.round(s(v));for(let n=-g;n<=g;n++){let s=x+n;if(s<0||s>=384)continue;let d=s*384,f=((s+.5)*a-.5)*2;for(let n=-g;n<=g;n++){let p=b+n;if(p<0||p>=384||c[d+p]===l)continue;c[d+p]=l;let m=((p+.5)*a-.5)*2;if(m*m+f*f>1)continue;let h=m*u.dx+f*u.dy;if(h<=.02||h>=u.reach)continue;let g=1-y(u.reach*.4,u.reach,h);if(g<=.01)continue;let _=(w(h*8.2+r*3.1,e*4.7+r*1.7,32,17)-.5)*.14*y(.04,.4,h),v=Math.abs(m*u.px+f*u.py-_),x=(.013+(.0022-.013)*y(.04,.86,h))*g;v<x*1.85+i*1.45&&o(t,p,s,1-y(x*.42,x*.42+i,v),1-y(x*1.85,x*1.85+i*1.4,v),0,r*.15+h*.35+e*.25)}}}}for(let r=0;r<10;r++){let c=n[r],l=n[(r+1)%15],u=.2+O(r*11.3+e*3.9)*.42+.22*.18,d=u+(O(r*19.1+e*7.1)-.5)*.12,f=c.dx*u,p=c.dy*u,m=l.dx*d,h=l.dy*d,g=m-f,_=h-p,b=1/Math.max(g*g+_*_,1e-5),x=.025,S=Math.max(0,Math.floor(s(Math.min(f,m)-x))),C=Math.min(383,Math.ceil(s(Math.max(f,m)+x))),w=Math.max(0,Math.floor(s(Math.min(p,h)-x))),T=Math.min(383,Math.ceil(s(Math.max(p,h)+x)));for(let e=w;e<=T;e++){let n=((e+.5)*a-.5)*2;for(let s=S;s<=C;s++){let c=((s+.5)*a-.5)*2,l=c*c+n*n;if(l>1)continue;let u=c-f,d=n-p,m=v((u*g+d*_)*b),h=y(0,.24,m)*(1-y(.76,1,m));if(h<=.02)continue;let x=Math.hypot(u-g*m,d-_*m),S=.0054*h;if(x<S*1.8+i*1.45){let n=1-y(S*.45,S*.45+i,x),a=1-y(S*1.8,S*1.8+i*1.4,x);o(t,s,e,n,a,0,r*.21+Math.sqrt(l)*.4)}}}if(O(r*7.1+e*5.3)>=.42){let e=(f+m)*.4,n=(p+h)*.4,i=c.baseAng+.4,l=Math.cos(i),u=Math.sin(i),d=.125,g=Math.max(0,Math.floor(s(e-d))),_=Math.min(383,Math.ceil(s(e+d))),v=Math.max(0,Math.floor(s(n-d))),b=Math.min(383,Math.ceil(s(n+d)));for(let i=v;i<=b;i++){let s=((i+.5)*a-.5)*2,c=s-n;for(let n=g;n<=_;n++){let d=((n+.5)*a-.5)*2,f=d-e;if(f*f+c*c>.015||d*d+s*s>1)continue;let p=f*l-c*u,m=f*u+c*l,h=Math.abs(p)*1.4+Math.abs(m)*2.2;if(h<.11){let e=1-y(.04,.11,h);o(t,n,i,0,0,e,r*.21+Math.hypot(d,s)*.4)}}}}}}let u=new t.DataTexture(n,e,384,t.RGBAFormat);u.colorSpace=t.NoColorSpace,u.wrapS=t.ClampToEdgeWrapping,u.wrapT=t.ClampToEdgeWrapping,u.minFilter=t.LinearFilter,u.magFilter=t.LinearFilter,u.generateMipmaps=!1,u.flipY=!1,u.needsUpdate=!0,k={tex:u,refCount:0}}return k.refCount++,k.tex}function ee(){k&&(k.refCount--,k.refCount<=0&&(k.tex.dispose(),k=null))}function te(e,t,n,r,i,a,o){let s=n.r+(1-n.r)*.58,c=n.g+(.14-n.g)*.58,l=n.b+(.08-n.b)*.58,u=s+(r.r-s)*.54,d=c+(r.g-c)*.54,f=l+(r.b-l)*.54,p=a.r+(o.r-a.r)*.56,m=a.g+(o.g-a.g)*.56,h=a.b+(o.b-a.b)*.56,g=o.r+(n.r-o.r)*.52,_=o.g+(n.g-o.g)*.52,b=o.b+(n.b-o.b)*.52;for(let x=0;x<256;x++){let S=x/255,C,w,T;if(S<.13){let e=y(0,.13,S);C=n.r+(s-n.r)*e,w=n.g+(c-n.g)*e,T=n.b+(l-n.b)*e}else if(S<.25){let e=y(.13,.25,S);C=s+(u-s)*e,w=c+(d-c)*e,T=l+(f-l)*e}else if(S<.39){let e=y(.25,.39,S);C=u+(r.r-u)*e,w=d+(r.g-d)*e,T=f+(r.b-f)*e}else if(S<.54){let e=y(.39,.54,S);C=r.r+(i.r-r.r)*e,w=r.g+(i.g-r.g)*e,T=r.b+(i.b-r.b)*e}else if(S<.69){let e=y(.54,.69,S);C=i.r+(a.r-i.r)*e,w=i.g+(a.g-i.g)*e,T=i.b+(a.b-i.b)*e}else if(S<.81){let e=y(.69,.81,S);C=a.r+(p-a.r)*e,w=a.g+(m-a.g)*e,T=a.b+(h-a.b)*e}else if(S<.91){let e=y(.81,.91,S);C=p+(o.r-p)*e,w=m+(o.g-m)*e,T=h+(o.b-h)*e}else{let e=y(.91,1,S);C=o.r+(g-o.r)*e,w=o.g+(_-o.g)*e,T=o.b+(b-o.b)*e}let E=(t+x)*4;e[E+0]=Math.round(Math.sqrt(v(C))*255),e[E+1]=Math.round(Math.sqrt(v(w))*255),e[E+2]=Math.round(Math.sqrt(v(T))*255),e[E+3]=255}}let j=new Map;function ne(e,n,r,i,a,o){let s=j.get(e);if(!s){let c=new Uint8Array(2048);te(c,0,n,r,i,a,o),te(c,256,a,n,r,i,o);let l=new t.DataTexture(c,256,2,t.RGBAFormat);l.colorSpace=t.NoColorSpace,l.wrapS=t.ClampToEdgeWrapping,l.wrapT=t.ClampToEdgeWrapping,l.minFilter=t.LinearFilter,l.magFilter=t.LinearFilter,l.generateMipmaps=!1,l.flipY=!1,l.needsUpdate=!0,s={tex:l,refCount:0},j.set(e,s)}return s.refCount++,s.tex}function re(e){let t=j.get(e);t&&(t.refCount--,t.refCount<=0&&(t.tex.dispose(),j.delete(e)))}let M=`
float safePow(float x, float p) {
  float cx = max(x, 0.0);
  return (cx > 1e-5) ? pow(cx, p) : 0.0;
}

vec2 rot2D(vec2 v, float a) {
  float c = cos(a), s = sin(a);
  return vec2(v.x * c - v.y * s, v.x * s + v.y * c);
}
`,N=`
uniform sampler2D uNoiseTex;
uniform sampler2D uSpectrumTex;

float safePow(float x, float p) {
  float cx = max(x, 0.0);
  return (cx > 1e-5) ? pow(cx, p) : 0.0;
}

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

float vnoise(vec2 p) {
  return texture2D(uNoiseTex, p * 0.03125).r;
}

float fbm(vec2 p) {
  return texture2D(uNoiseTex, p * 0.0625).g;
}

vec3 adjustSaturation(vec3 c, float sat) {
  float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
  return max(vec3(0.0), mix(vec3(luma), c, sat));
}

vec3 sampleSpectrum(
  float h,
  vec3 cMagenta,
  vec3 cGold,
  vec3 cEmerald,
  vec3 cCyan,
  vec3 cViolet
) {
  vec3 s = texture2D(uSpectrumTex, vec2(fract(h) * 0.99609375 + 0.001953125, 0.25)).rgb;
  return s * s;
}

vec3 sampleSpectrumAlt(float h) {
  vec3 s = texture2D(uSpectrumTex, vec2(fract(h) * 0.99609375 + 0.001953125, 0.75)).rgb;
  return s * s;
}

vec2 rot2D(vec2 v, float a) {
  float c = cos(a), s = sin(a);
  return vec2(v.x * c - v.y * s, v.x * s + v.y * c);
}
`;function P(){let e=[{x:1.76,rMaj:.075,rMin:.055,twist:0},{x:2.04,rMaj:.21,rMin:.11,twist:.015},{x:2.36,rMaj:.44,rMin:.18,twist:.03},{x:2.68,rMaj:.46,rMin:.19,twist:.035},{x:3.14,rMaj:.34,rMin:.145,twist:.02},{x:3.68,rMaj:.19,rMin:.085,twist:.01},{x:4.18,rMaj:.08,rMin:.038,twist:0},{x:4.56,rMaj:.002,rMin:.002,twist:0}],n=[],r=[],i=[],a=[],o=[];for(let t=0;t<e.length;t++){let o=e[t],s=t/(e.length-1);for(let e=0;e<=16;e++){let t=e/16,c=t*Math.PI*2+o.twist,l=Math.cos(c*2),u=Math.abs(l)**1.9,d=o.rMin+(o.rMaj-o.rMin)*u;n.push(o.x,d*Math.cos(c),d*Math.sin(c)),r.push(s,t),i.push(u),a.push(Math.sin(c*4))}}for(let t=0;t<e.length-1;t++)for(let e=0;e<16;e++){let n=t*17+e,r=n+1,i=(t+1)*17+e,a=i+1;o.push(n,r,i),o.push(i,r,a)}let s=n.length/3;n.push(1.66,0,0),r.push(0,.5),i.push(0),a.push(0);for(let e=0;e<16;e++)o.push(s,e+1,e);let c=new t.BufferGeometry;return c.setAttribute(`position`,new t.Float32BufferAttribute(n,3)),c.setAttribute(`uv`,new t.Float32BufferAttribute(r,2)),c.setAttribute(`aRidge`,new t.Float32BufferAttribute(i,1)),c.setAttribute(`aFacet`,new t.Float32BufferAttribute(a,1)),c.setIndex(o),c.computeVertexNormals(),c}function ie(){let e=[],n=[],r=[];for(let t=0;t<=14;t++){let r=t/14,i=1.66+r*2.65,a=Math.sin(r**.72*Math.PI),o=Math.max(.002,a*.13);for(let t=0;t<=16;t++){let a=t/16,s=a*Math.PI*2;e.push(i,o*Math.cos(s),o*Math.sin(s)),n.push(r,a)}}for(let e=0;e<14;e++)for(let t=0;t<16;t++){let n=e*17+t,i=n+1,a=(e+1)*17+t,o=a+1;r.push(n,i,a),r.push(a,i,o)}let i=new t.BufferGeometry;return i.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),i.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),i.setIndex(r),i.computeVertexNormals(),i}function ae(){let e=[],n=[],r=[],i=[],a=0,o=[Math.PI*.25,Math.PI*.75,Math.PI*1.25,Math.PI*1.75];for(let s=0;s<o.length;s++){let c=o[s],l=[];for(let e=0;e<=20;e++){let n=e/20,r=c+Math.sin(n*Math.PI*.85)*.28,i=2.66-n*1.98-Math.sin(n*Math.PI)*.18,a=.14+Math.sin(n**.65*Math.PI*.72)*.78+n*.08;l.push(new t.Vector3(i,a*Math.cos(r),a*Math.sin(r)))}for(let i=0;i<=20;i++){let a=i/20,o=l[i],c=l[Math.max(0,i-1)],u=l[Math.min(20,i+1)],d=new t.Vector3().subVectors(u,c).normalize(),f=new t.Vector3(0,o.y,o.z).normalize(),p=new t.Vector3().crossVectors(d,f).normalize(),m=new t.Vector3().crossVectors(p,d).normalize(),h=new t.Vector3().crossVectors(d,m).normalize(),g=Math.sin(a**.56*Math.PI),_=g*.115+(1-a)*.018,v=g*.024+.003,y=[[_,0],[0,v],[-_*.5,0],[0,-v],[_,0]];for(let t=0;t<5;t++){let[i,c]=y[t];e.push(o.x+m.x*i+h.x*c,o.y+m.y*i+h.y*c,o.z+m.z*i+h.z*c),n.push(a,t/4),r.push(s/4)}}for(let e=0;e<20;e++)for(let t=0;t<4;t++){let n=a+e*5+t,r=n+1,o=a+(e+1)*5+t,s=o+1;i.push(n,r,o),i.push(o,r,s)}a+=105}let s=new t.BufferGeometry;return s.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),s.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),s.setAttribute(`aVaneId`,new t.Float32BufferAttribute(r,1)),s.setIndex(i),s.computeVertexNormals(),s}function oe(){let e=[],n=[],r=[],i=[],a=0,o=[{x:2.72,radius:.96,halfW:.052,tiltY:.24,tiltZ:.14,id:0},{x:2.42,radius:1.44,halfW:.04,tiltY:-.32,tiltZ:-.22,id:1}],s=new t.Quaternion,c=new t.Euler,l=new t.Vector3;for(let t of o){c.set(0,t.tiltY,t.tiltZ),s.setFromEuler(c);for(let i=0;i<=80;i++){let a=i/80,o=a*Math.PI*2,c=Math.cos(o),u=Math.sin(o);for(let i=0;i<=1;i++){let o=t.radius+(i===0?-t.halfW:t.halfW);l.set(0,o*c,o*u).applyQuaternion(s),e.push(l.x+t.x,l.y,l.z),n.push(a,i),r.push(t.id)}}for(let e=0;e<80;e++){let t=a+e*2,n=t+1,r=t+2,o=t+3;i.push(t,r,n),i.push(r,o,n)}a+=162}let u=new t.BufferGeometry;return u.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),u.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),u.setAttribute(`aRingId`,new t.Float32BufferAttribute(r,1)),u.setIndex(i),u}function se(){let e=[],n=[],r=[],i=[],a=0,o=new t.Vector3(2.74,0,0),s=[{dir:new t.Vector3(.22,.94,.25).normalize(),len:3.75,halfW:.068,id:0},{dir:new t.Vector3(-.32,-.35,.88).normalize(),len:3.3,halfW:.064,id:.2},{dir:new t.Vector3(.46,-.82,-.34).normalize(),len:2.85,halfW:.058,id:.4},{dir:new t.Vector3(-.24,.48,-.84).normalize(),len:2.65,halfW:.054,id:.6},{dir:new t.Vector3(.96,.14,-.16).normalize(),len:2.55,halfW:.056,id:.8}],c=new t.Vector3(0,1,0),l=new t.Vector3(1,0,0);for(let u of s){let s=Math.abs(u.dir.dot(c))>.9?l:c,d=new t.Vector3().crossVectors(u.dir,s).normalize(),f=new t.Vector3().crossVectors(u.dir,d).normalize();for(let t of[d,f]){let s=o.clone().addScaledVector(u.dir,-u.len*.68),c=o.clone().addScaledVector(u.dir,u.len),l=[s.clone().addScaledVector(t,-u.halfW),s.clone().addScaledVector(t,u.halfW),c.clone().addScaledVector(t,-u.halfW),c.clone().addScaledVector(t,u.halfW)],d=[[0,0],[0,1],[1,0],[1,1]];for(let t=0;t<4;t++)e.push(l[t].x,l[t].y,l[t].z),n.push(d[t][0],d[t][1]),r.push(u.id);i.push(a+0,a+2,a+1),i.push(a+2,a+3,a+1),a+=4}}let u=new t.BufferGeometry;return u.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),u.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),u.setAttribute(`aFlareId`,new t.Float32BufferAttribute(r,1)),u.setIndex(i),u}function ce(){let e=[{phase:0,turns:3.6,ampScale:1,flareScale:.85,rWide:.052,rFlat:.022,id:0},{phase:Math.PI,turns:3.6,ampScale:1,flareScale:.85,rWide:.052,rFlat:.022,id:.5},{phase:Math.PI*.5,turns:2.7,ampScale:1.18,flareScale:.42,rWide:.024,rFlat:.016,id:1}],n=[],r=[],i=[],a=[],o=0;for(let s of e){let e=[];for(let n=0;n<=44;n++){let r=n/44,i=2.1-r*3.75,a=.036+.155*Math.sin(r*Math.PI*2.5)**2,o=y(.68,1,r)**1.55*.52*s.flareScale,c=.24+.76*y(0,.13,r),l=(a*s.ampScale+o)*c,u=s.phase+r*Math.PI*s.turns;e.push(new t.Vector3(i,l*Math.cos(u),l*Math.sin(u)))}let c=new t.Vector3(0,1,0);for(let a=0;a<=44;a++){let o=a/44,l=e[a],u=e[Math.max(0,a-1)],d=e[Math.min(44,a+1)],f=new t.Vector3().subVectors(d,u).normalize(),p=Math.abs(f.dot(c))>.92?new t.Vector3(0,0,1):c,m=new t.Vector3().crossVectors(p,f).normalize(),h=new t.Vector3().crossVectors(f,m).normalize(),g=(.76+.42*Math.sin(o*Math.PI*3))*(1-.3*y(.8,1,o)),_=s.rWide*g,v=s.rFlat*g;for(let e=0;e<=5;e++){let t=e/5,a=t*Math.PI*2,c=Math.cos(a),u=Math.sin(a);n.push(l.x+c*_*m.x+u*v*h.x,l.y+c*_*m.y+u*v*h.y,l.z+c*_*m.z+u*v*h.z),r.push(o,t),i.push(s.id)}}for(let e=0;e<44;e++)for(let t=0;t<5;t++){let n=o+e*6+t,r=n+1,i=o+(e+1)*6+t,s=i+1;a.push(n,r,i),a.push(i,r,s)}o+=270}let s=new t.BufferGeometry;return s.setAttribute(`position`,new t.Float32BufferAttribute(n,3)),s.setAttribute(`uv`,new t.Float32BufferAttribute(r,2)),s.setAttribute(`aStrandId`,new t.Float32BufferAttribute(i,1)),s.setIndex(a),s.computeVertexNormals(),s}function le(e,{lengthSegs:n=48,crossSegs:r=4}={}){let i=[],a=[],o=[],s=[],c=[],l=[],u=[],d=[],f=0,p=r+1;for(let t=0;t<e.length;t++){let m=e[t],h=Math.cos(m.azimuth),g=Math.sin(m.azimuth),_=h,v=g,b=-g,x=h;for(let e=0;e<=n;e++){let t=e/n,d=m.startX-t*m.length,f=t**+m.flarePower*m.endRadius,p=Math.sin(t*Math.PI*m.curveCycles+m.curvePhase)*m.curveAmp*y(.05,.44,t),h=Math.cos(t*Math.PI*(m.curveCycles*.72)+m.curvePhase*1.4)*(m.curveAmp*.42)*y(.1,.55,t),g=m.azimuth+t*m.helicalTwist+p*.24,S=Math.cos(g),C=Math.sin(g),w=-C,T=S,E=m.startRadius+f+h*.36,D=E*S+w*p*.68,O=E*C+T*p*.68,k=y(0,.22,t)*(.32+.8*Math.sin(t**.78*Math.PI))*(1-.6*y(.75,1,t)),A=m.width*(.18+.82*k),ee=m.rollBase+t*m.rollTwist,te=Math.cos(ee),j=Math.sin(ee),ne=w*te+S*j,re=T*te+C*j,M=S*te-w*j,N=C*te-T*j;for(let e=0;e<=r;e++){let n=e/r,f=n*2-1,p=(1-f*f)*m.camber*A;i.push(d,D+ne*f*A+M*p,O+re*f*A+N*p),a.push(t,n),o.push(m.hueStart,m.hueEnd),s.push(m.wavePhase,m.waveFreq,m.waveAmp,m.seed),c.push(0,_,v),l.push(0,b,x),u.push(0,D,O)}}for(let e=0;e<n;e++)for(let t=0;t<r;t++){let n=f+e*p+t,r=n+1,i=f+(e+1)*p+t,a=i+1;d.push(n,r,i),d.push(i,r,a)}f+=(n+1)*p}let m=new t.BufferGeometry;return m.setAttribute(`position`,new t.Float32BufferAttribute(i,3)),m.setAttribute(`uv`,new t.Float32BufferAttribute(a,2)),m.setAttribute(`aHueSpan`,new t.Float32BufferAttribute(o,2)),m.setAttribute(`aWaveMeta`,new t.Float32BufferAttribute(s,4)),m.setAttribute(`aWaveDirA`,new t.Float32BufferAttribute(c,3)),m.setAttribute(`aWaveDirB`,new t.Float32BufferAttribute(l,3)),m.setAttribute(`aSpreadVec`,new t.Float32BufferAttribute(u,3)),m.setIndex(d),m}function ue(e,n=80){let r=[],i=[],a=[],o=[],s=[],c=[],l=[],u=0;for(let t=0;t<e.length;t++){let d=e[t];for(let e=0;e<=n;e++){let t=e/n;for(let e=0;e<=1;e++)r.push(d.startX-t*d.length,0,0),i.push(t,e),a.push(d.azimuth,d.startX,d.length,d.endRadius),o.push(d.flarePower,d.curveCycles,d.curvePhase,d.curveAmp),s.push(d.helicalTwist,d.width,d.wavePhase,d.waveFreq),c.push(d.waveAmp,d.hueStart,d.hueEnd,d.seed)}for(let e=0;e<n;e++){let t=u+e*2,n=t+1,r=t+2,i=r+1;l.push(t,n,r),l.push(r,n,i)}u+=(n+1)*2}let d=new t.BufferGeometry;return d.setAttribute(`position`,new t.Float32BufferAttribute(r,3)),d.setAttribute(`uv`,new t.Float32BufferAttribute(i,2)),d.setAttribute(`aGeoA`,new t.Float32BufferAttribute(a,4)),d.setAttribute(`aGeoB`,new t.Float32BufferAttribute(o,4)),d.setAttribute(`aGeoC`,new t.Float32BufferAttribute(s,4)),d.setAttribute(`aGeoD`,new t.Float32BufferAttribute(c,4)),d.setIndex(l),d}function F(e){let n=[],r=[],i=[],a=[],o=0;for(let t=0;t<14;t++){let s=t/14*Math.PI*2+(e()-.5)*.22,c=Math.cos(s),l=Math.sin(s),u=-l,d=c,f=2.05-e()*1.65,p=-7.8-e()*1.9,m=.52+e()*.42,h=3.5+e()*1.65,g=.42,_=1.65+e()*.65;for(let a=0;a<=16;a++){let o=a/16,s=f+(p-f)*o,v=m+(h-m)*o**.88,y=g+(_-g)*o;for(let a=0;a<=1;a++){let f=a===0?-1:1;n.push(s,v*c+u*y*f,v*l+d*y*f),r.push(o,a),i.push(t/14,e()*6.28,(t+1)*.43)}}for(let e=0;e<16;e++){let t=o+e*2,n=t+1,r=t+2,i=t+3;a.push(t,n,r),a.push(r,n,i)}o+=34}let s=new t.BufferGeometry;return s.setAttribute(`position`,new t.Float32BufferAttribute(n,3)),s.setAttribute(`uv`,new t.Float32BufferAttribute(r,2)),s.setAttribute(`aMeta`,new t.Float32BufferAttribute(i,3)),s.setIndex(a),s}function I(){let e=[],n=[],r=[],i=[],a=0;for(let t of[{xStart:4.62,xEnd:-.65,rStart:.04,rEnd:2.05,pow:.68,id:0},{xStart:3.92,xEnd:-2.25,rStart:.24,rEnd:2.72,pow:.8,id:1}]){for(let i=0;i<=12;i++){let a=i/12,o=t.xStart+(t.xEnd-t.xStart)*a,s=t.rStart+(t.rEnd-t.rStart)*a**+t.pow;for(let i=0;i<=20;i++){let c=i/20,l=c*Math.PI*2;e.push(o,s*Math.cos(l),s*Math.sin(l)),n.push(a,c),r.push(t.id)}}for(let e=0;e<12;e++)for(let t=0;t<20;t++){let n=a+e*21+t,r=n+1,o=a+(e+1)*21+t,s=o+1;i.push(n,o,r),i.push(o,s,r)}a+=273}let o=new t.BufferGeometry;return o.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),o.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),o.setAttribute(`aConeId`,new t.Float32BufferAttribute(r,1)),o.setIndex(i),o.computeVertexNormals(),o}function L(){let e=[],n=[],r=[];for(let t=0;t<=36;t++){let r=t/36,i=r*Math.PI*2,a=Math.cos(i),o=Math.sin(i);e.push(.34,.84*a,.84*o),n.push(r,0),e.push(-.46,1.12*a,1.12*o),n.push(r,1)}for(let e=0;e<36;e++){let t=e*2,n=t+1,i=t+2,a=t+3;r.push(t,i,n),r.push(i,a,n)}let i=new t.BufferGeometry;return i.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),i.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),i.setIndex(r),i}function R(e){let t=[],n=[0,.08,.65,.84,.94,.04,.62,.88,.72,.98];for(let r=0;r<10;r++){let i=r/10*Math.PI*2+(e()-.5)*.22,a=n[r];t.push({azimuth:i,startX:-1.8-e()*.9,length:6.2+e()*1.9,startRadius:.55+e()*.25,endRadius:3.15+e()*1.2,flarePower:.9+e()*.22,width:.82+e()*.34,camber:.16,rollBase:e()*Math.PI,rollTwist:(r%2==0?1:-1)*1.05,curveCycles:1.2+e()*.35,curvePhase:e()*6.28,curveAmp:.78+e()*.3,helicalTwist:(r%2==0?1:-1)*.36,hueStart:a,hueEnd:a+.08,wavePhase:r*.74,waveFreq:.88+e()*.18,waveAmp:1.02,seed:.17+r*.091})}return le(t,{lengthSegs:20,crossSegs:2})}function z(e){let n=new t.InstancedBufferGeometry,r=new Float32Array([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0]),i=new Float32Array([0,0,1,0,1,1,0,1]);return n.setAttribute(`position`,new t.BufferAttribute(r,3)),n.setAttribute(`uv`,new t.BufferAttribute(i,2)),n.setIndex([0,1,2,0,2,3]),n.instanceCount=e,n}function de(e,n){let r=new t.InstancedBufferGeometry;for(let t in e.attributes)r.setAttribute(t,e.attributes[t]);return e.index&&r.setIndex(e.index),r.instanceCount=n,r}function et(){let e=[],n=[],r=[],i=[],a=0,o=[{x:2.52,radius:.96,halfW:.072,tiltY:.48,tiltZ:.34,idx:0},{x:2.4,radius:1.38,halfW:.088,tiltY:-.78,tiltZ:.56,idx:1},{x:2.26,radius:1.78,halfW:.078,tiltY:.68,tiltZ:-.66,idx:2}],s=new t.Quaternion,c=new t.Euler,l=new t.Vector3;for(let t of o){c.set(0,t.tiltY,t.tiltZ),s.setFromEuler(c);for(let i=0;i<=72;i++){let a=i/72,o=a*Math.PI*2,c=Math.cos(o),u=Math.sin(o);for(let i=0;i<=1;i++){let o=t.radius+(i===0?-t.halfW:t.halfW);l.set(0,o*c,o*u).applyQuaternion(s),e.push(l.x+t.x,l.y,l.z),n.push(a,i),r.push(t.idx,0)}}for(let e=0;e<72;e++){let t=a+e*2,n=t+1,r=t+2,o=t+3;i.push(t,r,n),i.push(r,o,n)}a+=146}c.set(0,o[1].tiltY,o[1].tiltZ),s.setFromEuler(c);for(let c=0;c<8;c++){let l=c/8*Math.PI*2,u=Math.cos(l),d=Math.sin(l),f=-d,p=u,m=1.38,h=[new t.Vector3(0,1.16*u,1.16*d),new t.Vector3(0,m*u+f*.09,m*d+p*.09),new t.Vector3(0,1.66*u,1.66*d),new t.Vector3(0,m*u-f*.09,m*d-p*.09)],g=[[.5,0],[1,.5],[.5,1],[0,.5]];for(let t=0;t<4;t++)h[t].applyQuaternion(s),e.push(h[t].x+o[1].x,h[t].y,h[t].z),n.push(g[t][0],g[t][1]),r.push(1,1);i.push(a+0,a+1,a+2),i.push(a+0,a+2,a+3),a+=4}let u=new t.BufferGeometry;return u.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),u.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),u.setAttribute(`aRingMeta`,new t.Float32BufferAttribute(r,2)),u.setIndex(i),u}function B(){let e=[],n=[],r=[],i=[],a=0,o=[0,.13,.26,.39,.55,.7,.86];for(let t=0;t<7;t++){let s=t/7*Math.PI*2+.32,c=t%2==0?1:-1;for(let i=0;i<=44;i++){let a=i/44;for(let i=0;i<=1;i++)e.push(2.74,0,0),n.push(a,i),r.push(t,o[t],s,c)}for(let e=0;e<44;e++){let t=a+e*2,n=t+1,r=t+2,o=t+3;i.push(t,n,r),i.push(r,n,o)}a+=90}let s=new t.BufferGeometry;return s.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),s.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),s.setAttribute(`aCometMeta`,new t.Float32BufferAttribute(r,4)),s.setIndex(i),s}function tt(){let e=[],n=[],r=[],i=[],a=0,o=[{tiltY:.42,tiltZ:.24,id:0},{tiltY:-.76,tiltZ:-.34,id:1}],s=new t.Quaternion,c=new t.Euler,l=2.05,u=1/Math.cos(Math.PI/12),d=new t.Vector3;for(let t of o){c.set(0,t.tiltY,t.tiltZ),s.setFromEuler(c);for(let i=0;i<12;i++){let a=i/12*Math.PI*2,o=Math.cos(a),c=Math.sin(a);for(let i=0;i<2;i++){let a=i===0?.16:u;d.set(0,l*a*o,l*a*c).applyQuaternion(s),e.push(d.x,d.y,d.z),n.push(.5+.5*a*o,.5+.5*a*c),r.push(t.id)}}for(let e=0;e<12;e++){let t=(e+1)%12,n=a+e*2,r=n+1,o=a+t*2,s=o+1;i.push(n,r,s),i.push(n,s,o)}a+=24}let f=new t.BufferGeometry;return f.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),f.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),f.setAttribute(`aPlaneId`,new t.Float32BufferAttribute(r,1)),f.setIndex(i),f}function nt(){let e=.088,n=[],r=[],i=[];for(let t=0;t<6;t++){let i=t/6*Math.PI*2;n.push(0,e*Math.cos(i),e*Math.sin(i)),r.push(.5,t/6)}n.push(.32,0,0),r.push(1,.5),n.push(-.2,0,0),r.push(0,.5);for(let e=0;e<6;e++){let t=(e+1)%6;i.push(e,t,6),i.push(t,e,7)}let a=new t.BufferGeometry;return a.setAttribute(`position`,new t.Float32BufferAttribute(n,3)),a.setAttribute(`uv`,new t.Float32BufferAttribute(r,2)),a.setIndex(i),a.computeVertexNormals(),a}function rt(){let e=[],n=[],r=[],i=[],a=0;function o(t,o,s,c,l,u,d){let f=a,p=o;for(let i=0;i<=t;i++){let a=i/t,f=s+(c-s)*a,p=.008,m=u(f),h=u(Math.min(c,f+p)),g=u(Math.max(s,f-p)),_=h[0]-g[0],v=h[1]-g[1],y=Math.hypot(_,v)||1;_/=y,v/=y;let b=-v,x=_,[S,C]=d(f,a),w=m[2]||0;for(let t=0;t<o;t++){let i=t/o*Math.PI*2,s=Math.cos(i),c=Math.sin(i);e.push(m[0]+b*S*s,m[1]+x*S*s,w+C*c),n.push(a,t/o),r.push(f,l)}}for(let e=0;e<t;e++)for(let t=0;t<o;t++){let n=(t+1)%o,r=f+e*p+t,a=f+e*p+n,s=f+(e+1)*p+t,c=f+(e+1)*p+n;i.push(r,a,s),i.push(s,a,c)}let m=u(s),h=f+(t+1)*p;e.push(m[0]-.06,m[1]-.1,m[2]||0),n.push(0,.5),r.push(s,l);let g=u(c),_=h+1;e.push(g[0]-.06,g[1]+.1,g[2]||0),n.push(1,.5),r.push(c,l);for(let e=0;e<o;e++){let n=(e+1)%o;i.push(f+n,f+e,h);let r=f+t*p;i.push(r+e,r+n,_)}a=_+1}o(48,6,-1,1,0,e=>{let t=e*e,n=t*t;return[-1.7-1.55*t+.28*n,e*4.05]},e=>{let t=Math.abs(e),n=Math.exp(-((t-.26)*(t-.26))*20)*.16,r=(1-.68*t*t)*.175+n;return[Math.max(.042,r),Math.max(.028,r*.64)]});for(let e of[-1,1])for(let t of[-1,1])o(20,5,e>0?.12:-.9,e>0?.9:-.12,1,e=>{let n=e*e,r=n*n,i=Math.sin(v((Math.abs(e)-.12)/.78)*Math.PI),a=i*.5;return[-1.7-1.55*n+.28*r+a,e*4.05,t*i*.42]},e=>{let t=Math.sin(v((Math.abs(e)-.12)/.78)*Math.PI);return[.03+t*.058,.022+t*.038]});let s=a;for(let t=0;t<6;t++){let i=t/6*Math.PI*2;e.push(-1.67,Math.cos(i)*.62,Math.sin(i)*.3),n.push(.5,t/6),r.push(0,2)}let c=s+6;e.push(-1.15,0,0),n.push(1,.5),r.push(0,2);let l=c+1;e.push(-2.01,0,0),n.push(0,.5),r.push(0,2);for(let e=0;e<6;e++){let t=(e+1)%6;i.push(s+e,s+t,c),i.push(s+t,s+e,l)}let u=new t.BufferGeometry;return u.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),u.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),u.setAttribute(`aBowMeta`,new t.Float32BufferAttribute(r,2)),u.setIndex(i),u.computeVertexNormals(),u}function it(){let e=[],n=[],r=[],i=[],a=0;for(let t=0;t<2;t++){let o=a;for(let i=0;i<=36;i++){let a=i/36,o=a*2-1;for(let i=0;i<=1;i++){let s=i===0?-1:1;e.push(t===0?s:0,0,t===1?s:0),n.push(a,i),r.push(o,0)}}for(let e=0;e<36;e++){let t=o+e*2,n=t+1,r=t+2,a=t+3;i.push(t,n,r),i.push(r,n,a)}a+=74}let o=a;for(let t=0;t<=28;t++){let i=t/28,a=i*Math.PI*2,o=Math.cos(a),s=Math.sin(a);for(let t=0;t<=1;t++){let a=.28+(t===0?-.055:.055);e.push(0,a*o,a*s),n.push(i,t),r.push(0,1)}}for(let e=0;e<28;e++){let t=o+e*2,n=t+1,r=t+2,a=t+3;i.push(t,r,n),i.push(r,a,n)}let s=new t.BufferGeometry;return s.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),s.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),s.setAttribute(`aStrMeta`,new t.Float32BufferAttribute(r,2)),s.setIndex(i),s}function at(e,n=120){let r=z(n),i=new Float32Array(n*4),a=new Float32Array(n*4);for(let t=0;t<n;t++){let r=t%4==0,o=t%3==0;i[t*4+0]=(t+e())/n,i[t*4+1]=o?.62+e()*1.65:1.75+t%4*.95+e()*1.1,i[t*4+2]=t*2.399963229728653+(e()-.5)*.25,i[t*4+3]=r?1.35+e()*.85:.95+e()*.72,a[t*4+0]=r?5.8+e()*3.8:3.6+e()*3.4,a[t*4+1]=r?.056+e()*.042:.03+e()*.032,a[t*4+2]=(t/n+e()*.14)%1,a[t*4+3]=t/n}return r.setAttribute(`aWindA`,new t.InstancedBufferAttribute(i,4)),r.setAttribute(`aWindB`,new t.InstancedBufferAttribute(a,4)),r}function ot(){let e=[],n=[],r=[],i=[],a=0,o=4.75,s=[{id:0,rotY:0,rotZ:0},{id:1,rotY:.34,rotZ:.18},{id:2,rotY:-.82,rotZ:-.35},{id:3,beam:`xy`},{id:4,beam:`xz`}],c=new t.Quaternion,l=new t.Euler,u=new t.Vector3,d=1/Math.cos(Math.PI/12),f=[[-.78,-.14],[-.48,-.98],[.56,-.98],[.74,-.46],[.98,-.22],[.98,.22],[.74,.46],[.56,.98],[-.48,.98],[-.78,.14]];for(let t of s)if(t.id<.5){e.push(0,0,0),n.push(.5,.5),r.push(t.id);for(let i=0;i<f.length;i++){let[a,o]=f[i];e.push(a*12.6,o*5.4,0),n.push(.5+.5*a,.5+.5*o),r.push(t.id)}for(let e=0;e<f.length;e++){let t=(e+1)%f.length;i.push(a,a+1+e,a+1+t)}a+=1+f.length}else if(t.beam===`xy`||t.beam===`xz`){let o=t.beam===`xy`,s=[[-3,0,0,.5],[.2,-2.1,.2,0],[10.2,-1.55,.825,.131],[13,0,1,.5],[10.2,1.55,.825,.869],[.2,2.1,.2,1]];e.push(4.5,0,0),n.push(.46875,.5),r.push(t.id);for(let i=0;i<s.length;i++){let[a,c,l,u]=s[i];e.push(a,o?c:0,o?0:c),n.push(l,u),r.push(t.id)}for(let e=0;e<s.length;e++){let t=(e+1)%s.length;i.push(a,a+1+e,a+1+t)}a+=1+s.length}else{l.set(0,t.rotY,t.rotZ),c.setFromEuler(l),e.push(0,0,0),n.push(.5,.5),r.push(t.id);for(let i=0;i<12;i++){let a=i/12*Math.PI*2,s=Math.cos(a),l=Math.sin(a);u.set(0,o*d*s,o*d*l).applyQuaternion(c),e.push(u.x,u.y,u.z),n.push(.5+.5*d*s,.5+.5*d*l),r.push(t.id)}for(let e=0;e<12;e++){let t=(e+1)%12;i.push(a,a+1+e,a+1+t)}a+=13}let p=new t.BufferGeometry;return p.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),p.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),p.setAttribute(`aFlashPlane`,new t.Float32BufferAttribute(r,1)),p.setIndex(i),p}function st(e,n=116){let r=z(n),i=new Float32Array(n*3),a=new Float32Array(n*4),o=[],s=[];for(let t=0;t<9;t++)o.push(t/9*Math.PI*2+(e()-.5)*.22),s.push((e()-.45)*1.18);for(let t=0;t<n;t++)if(t<68){let n=t%9,r=Math.floor(t/9),c=r===0||r===1&&n%2==0,l=!c&&r<=3,u=c?.08:l?.19:.34,d=o[n]+(e()-.5)*u*2,f=s[n]+(e()-.5)*(c?.28:.62),p=Math.sqrt(Math.max(.24,1-f*f*.32)),m=f,h=Math.cos(d)*p,g=Math.sin(d)*p,_=Math.hypot(m,h,g)||1;m/=_,h/=_,g/=_,i[t*3+0]=m,i[t*3+1]=h,i[t*3+2]=g,c?(a[t*4+0]=5.45+e()*2.15,a[t*4+1]=.132+e()*.052,a[t*4+2]=.85+e()*.35):l?(a[t*4+0]=3.25+e()*1.65,a[t*4+1]=.084+e()*.034,a[t*4+2]=.72+e()*.4):(a[t*4+0]=1.55+e()*1.25,a[t*4+1]=.054+e()*.024,a[t*4+2]=.56+e()*.42),a[t*4+3]=(n/9+e()*.14)%1}else{let r=t-68,o=r%3==0,s=r*2.3999632+(e()-.5)*.18,c=o?.06+e()*.24:.14+e()*.34,l=1,u=Math.cos(s)*c,d=Math.sin(s)*c,f=Math.hypot(l,u,d)||1;l/=f,u/=f,d/=f,i[t*3+0]=l,i[t*3+1]=u,i[t*3+2]=d,a[t*4+0]=o?7.4+e()*3.8:4.6+e()*3.4,a[t*4+1]=o?.145+e()*.055:.078+e()*.038,a[t*4+2]=o?2.2+e()*1.15:1.55+e()*1.1,a[t*4+3]=(r/(n-68)+e()*.12)%1}return r.setAttribute(`aSpikeDir`,new t.InstancedBufferAttribute(i,3)),r.setAttribute(`aSpikeMeta`,new t.InstancedBufferAttribute(a,4)),r}function ct(){let e=[],n=[],r=[],i=[],a=0,o=[{radius:1,halfW:.068,tiltY:.34,tiltZ:.22,idx:0},{radius:.88,halfW:.062,tiltY:.96,tiltZ:-.44,idx:1},{radius:.76,halfW:.056,tiltY:-.88,tiltZ:.52,idx:2},{radius:.64,halfW:.052,tiltY:1.26,tiltZ:.38,idx:3},{radius:.52,halfW:.048,tiltY:-.46,tiltZ:-.76,idx:4}],s=new t.Quaternion,c=new t.Euler,l=new t.Vector3;for(let t of o){c.set(0,t.tiltY,t.tiltZ),s.setFromEuler(c);for(let i=0;i<=48;i++){let a=i/48,o=a*Math.PI*2,c=Math.cos(o),u=Math.sin(o);for(let i=0;i<=1;i++){let o=t.radius+(i===0?-t.halfW:t.halfW);l.set(0,o*c,o*u).applyQuaternion(s),e.push(l.x,l.y,l.z),n.push(a,i),r.push(t.idx,t.idx%2==0?1:-1)}}for(let e=0;e<48;e++){let t=a+e*2,n=t+1,r=t+2,o=t+3;i.push(t,r,n),i.push(r,o,n)}a+=98}let u=new t.BufferGeometry;return u.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),u.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),u.setAttribute(`aArcMeta`,new t.Float32BufferAttribute(r,2)),u.setIndex(i),u}function lt(){let e=[],n=[],r=[],i=[],a=0;for(let t of[{id:0,xStart:.15,xEnd:11.8,rStart:.34,rEnd:4.45,curve:.68,rings:9,segs:24,spear:!1},{id:1,xStart:.25,xEnd:-4.6,rStart:.3,rEnd:3.65,curve:.62,rings:7,segs:20,spear:!1},{id:2,xStart:-.85,xEnd:13.8,rStart:.14,rEnd:1.2,curve:.56,rings:9,segs:18,spear:!0},{id:3,xStart:.95,xEnd:10.2,rStart:.46,rEnd:2.7,curve:.76,rings:7,segs:18,spear:!1}]){let o=t.segs+1,s=t.xEnd<t.xStart;for(let i=0;i<=t.rings;i++){let a=i/t.rings,o=t.xStart+(t.xEnd-t.xStart)*a,s=t.spear?.05+Math.sin(a**.58*Math.PI)*t.rEnd:t.rStart+(t.rEnd-t.rStart)*a**+t.curve;for(let i=0;i<=t.segs;i++){let c=i/t.segs,l=c*Math.PI*2,u=s*(1+(t.spear?.16:.12)*Math.sin(l*8+t.id*1.7)*Math.sin(a*Math.PI));e.push(o,u*Math.cos(l),u*Math.sin(l)),n.push(a,c),r.push(t.id)}}for(let e=0;e<t.rings;e++)for(let n=0;n<t.segs;n++){let t=a+e*o+n,r=t+1,c=a+(e+1)*o+n,l=c+1;s?(i.push(t,c,r),i.push(c,l,r)):(i.push(t,r,c),i.push(c,r,l))}a+=(t.rings+1)*o}let o=new t.BufferGeometry;return o.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),o.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),o.setAttribute(`aShellId`,new t.Float32BufferAttribute(r,1)),o.setIndex(i),o.computeVertexNormals(),o}function ut(){let e=[],n=[],r=[],i=[],a=[],o=0,s=5.45,c=[{id:0,rotY:.38,rotZ:.18},{id:1,rotY:-.78,rotZ:-.34},{id:2,rotY:1.18,rotZ:.52}],l=new t.Quaternion,u=new t.Euler,d=new t.Vector3;for(let t of c){u.set(0,t.rotY,t.rotZ),l.setFromEuler(u);for(let a=0;a<12;a++){let o=a/12*Math.PI*2,c=Math.cos(o),u=Math.sin(o);d.set(0,s*c,s*u).applyQuaternion(l);for(let a=0;a<2;a++)e.push(d.x,d.y,d.z),n.push(.5+.5*c,.5+.5*u),r.push(t.id),i.push(a)}for(let e=0;e<12;e++){let t=(e+1)%12,n=o+e*2,r=n+1,i=o+t*2,s=i+1;a.push(n,r,s),a.push(n,s,i)}o+=24}let f=new t.BufferGeometry;return f.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),f.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),f.setAttribute(`aGlassPlane`,new t.Float32BufferAttribute(r,1)),f.setAttribute(`aRingEdge`,new t.Float32BufferAttribute(i,1)),f.setIndex(a),f}function dt(){let e=[],n=[],r=[],i=[],a=0;for(let t of[{id:0,radius:1,rings:16,segs:28},{id:1,radius:.68,rings:12,segs:20}]){let o=t.segs+1;for(let i=0;i<=t.rings;i++){let a=i/t.rings,o=.04+a*(Math.PI-.08),s=Math.cos(o),c=Math.sin(o);for(let i=0;i<=t.segs;i++){let o=i/t.segs,l=o*Math.PI*2,u=Math.cos(l),d=Math.sin(l),f=t.radius;e.push(f*c*u,f*s,f*c*d),n.push(a,o),r.push(t.id)}}for(let e=0;e<t.rings;e++)for(let n=0;n<t.segs;n++){let t=a+e*o+n,r=t+1,s=a+(e+1)*o+n,c=s+1;i.push(t,r,s),i.push(s,r,c)}a+=(t.rings+1)*o}let o=new t.BufferGeometry;return o.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),o.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),o.setAttribute(`aDomeShell`,new t.Float32BufferAttribute(r,1)),o.setIndex(i),o.computeVertexNormals(),o}function en(e,n=180){let r=z(n),i=new Float32Array(n*3),a=new Float32Array(n*4),o=new Float32Array(n*4);for(let t=0;t<n;t++){let r=(t+.5)/n,s=t%3==0,c=Math.acos(1-2*r),l=t*2.399963229728653,u=Math.cos(c)*1.06,d=Math.sin(c)*Math.cos(l)*.84,f=Math.sin(c)*Math.sin(l),p=Math.hypot(u,d,f)||1;u/=p,d/=p,f/=p,i[t*3+0]=u,i[t*3+1]=d,i[t*3+2]=f,a[t*4+0]=(t/n+e()*.17)%1,a[t*4+1]=s?4.7+e()*1.45:2.75+e()*2.55,a[t*4+2]=s?1.95+e()*.95:1.1+e()*.85,a[t*4+3]=s?.082+e()*.042:.042+e()*.032,o[t*4+0]=(t/n+e()*.14)%1,o[t*4+1]=t%2==0?1:-1,o[t*4+2]=s?1.5+e()*.65:1.1+e()*.75,o[t*4+3]=t/n}return r.setAttribute(`aChDir`,new t.InstancedBufferAttribute(i,3)),r.setAttribute(`aChMeta`,new t.InstancedBufferAttribute(a,4)),r.setAttribute(`aChMisc`,new t.InstancedBufferAttribute(o,4)),r}function tn(){let e=[],n=[],r=[],i=[],a=0;for(let t=0;t<=16;t++){let i=t/16,a=-1.85+i*7.6,o=.18+i**.72*2.25;for(let t=0;t<=36;t++){let s=t/36,c=s*Math.PI*2,l=1+.16*Math.sin(c*10)*Math.sin(i*Math.PI);e.push(a,o*l*Math.cos(c),o*l*Math.sin(c)),n.push(i,s),r.push(0)}}for(let e=0;e<16;e++)for(let t=0;t<36;t++){let n=a+e*37+t,r=n+1,o=a+(e+1)*37+t,s=o+1;i.push(n,r,o),i.push(o,r,s)}a+=629;for(let t of[{part:1,x:-1.65,rIn:.94,rOut:1},{part:2,x:-.3,rIn:.952,rOut:1}]){for(let i=0;i<=64;i++){let a=i/64,o=a*Math.PI*2,s=Math.cos(o),c=Math.sin(o);e.push(t.x,t.rIn*s,t.rIn*c),n.push(a,0),r.push(t.part),e.push(t.x,t.rOut*s,t.rOut*c),n.push(a,1),r.push(t.part)}for(let e=0;e<64;e++){let t=a+e*2,n=t+1,r=t+2,o=t+3;i.push(t,r,n),i.push(r,o,n)}a+=130}let o=8.4,s=5.4,c=[[-8.4,-5.4,0],[o,-5.4,0],[o,s,0],[-8.4,s,0]],l=[[0,0],[1,0],[1,1],[0,1]];for(let t=0;t<4;t++)e.push(c[t][0],c[t][1],c[t][2]),n.push(l[t][0],l[t][1]),r.push(3);i.push(a+0,a+1,a+2),i.push(a+0,a+2,a+3);let u=new t.BufferGeometry;return u.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),u.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),u.setAttribute(`aBlastPart`,new t.Float32BufferAttribute(r,1)),u.setIndex(i),u.computeVertexNormals(),u}function nn(){let e=[],n=[],r=[],i=[],a=0,o=[{id:0,horizontal:!0,rIn:.88,rOut:1,xIn:0,xOut:0,rx:.36,ry:0,rz:.14},{id:1,horizontal:!1,rIn:.89,rOut:1,xIn:0,xOut:0,rx:.44,ry:.62,rz:.32},{id:2,horizontal:!1,rIn:.72,rOut:1,xIn:.28,xOut:-.92,rx:0,ry:0,rz:0},{id:3,horizontal:!1,rIn:.74,rOut:1,xIn:.26,xOut:-.86,rx:0,ry:0,rz:0},{id:4,horizontal:!1,rIn:.76,rOut:1,xIn:.24,xOut:-.8,rx:0,ry:0,rz:0}],s=new t.Quaternion,c=new t.Euler,l=new t.Vector3;for(let t of o){c.set(t.rx,t.ry,t.rz),s.setFromEuler(c);for(let i=0;i<=44;i++){let a=i/44,o=a*Math.PI*2,c=Math.cos(o),u=Math.sin(o);t.horizontal?l.set(t.rIn*c,0,t.rIn*u).applyQuaternion(s):l.set(t.xIn,t.rIn*c,t.rIn*u).applyQuaternion(s),e.push(l.x,l.y,l.z),n.push(a,0),r.push(t.id),t.horizontal?l.set(t.rOut*c,0,t.rOut*u).applyQuaternion(s):l.set(t.xOut,t.rOut*c,t.rOut*u).applyQuaternion(s),e.push(l.x,l.y,l.z),n.push(a,1),r.push(t.id)}for(let e=0;e<44;e++){let t=a+e*2,n=t+1,r=t+2,o=t+3;i.push(t,r,n),i.push(r,o,n)}a+=90}let u=new t.BufferGeometry;return u.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),u.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),u.setAttribute(`aRingId`,new t.Float32BufferAttribute(r,1)),u.setIndex(i),u}let rn=[{azimuth:.12,startX:-1.16,length:8.15,startRadius:.12,endRadius:3.15,flarePower:.84,width:.56,camber:.36,rollBase:.25,rollTwist:1.4,curveCycles:1.48,curvePhase:.3,curveAmp:1.08,helicalTwist:.45,hueStart:.98,hueEnd:.18,wavePhase:0,waveFreq:1,waveAmp:1.08,seed:.11},{azimuth:1.02,startX:-1.26,length:8.55,startRadius:.14,endRadius:3.45,flarePower:.82,width:.54,camber:.38,rollBase:.9,rollTwist:-1.45,curveCycles:1.38,curvePhase:1.6,curveAmp:1.15,helicalTwist:-.42,hueStart:.16,hueEnd:.36,wavePhase:1,waveFreq:.92,waveAmp:1.14,seed:.23},{azimuth:1.92,startX:-1.14,length:7.9,startRadius:.13,endRadius:3,flarePower:.9,width:.5,camber:.34,rollBase:-.4,rollTwist:1.65,curveCycles:1.54,curvePhase:2.7,curveAmp:1.02,helicalTwist:.48,hueStart:.34,hueEnd:.54,wavePhase:2.1,waveFreq:1.06,waveAmp:1.02,seed:.37},{azimuth:2.82,startX:-1.24,length:8.45,startRadius:.14,endRadius:3.35,flarePower:.86,width:.54,camber:.36,rollBase:1.25,rollTwist:-1.55,curveCycles:1.44,curvePhase:3.8,curveAmp:1.12,helicalTwist:-.46,hueStart:.5,hueEnd:.72,wavePhase:3.1,waveFreq:.9,waveAmp:1.16,seed:.49},{azimuth:3.74,startX:-1.2,length:8.2,startRadius:.13,endRadius:3.18,flarePower:.88,width:.52,camber:.35,rollBase:.45,rollTwist:1.5,curveCycles:1.48,curvePhase:4.9,curveAmp:1.06,helicalTwist:.4,hueStart:.7,hueEnd:.92,wavePhase:4.2,waveFreq:.98,waveAmp:1.08,seed:.61},{azimuth:4.64,startX:-1.18,length:8.35,startRadius:.12,endRadius:3.25,flarePower:.84,width:.56,camber:.36,rollBase:-.8,rollTwist:-1.55,curveCycles:1.4,curvePhase:5.7,curveAmp:1.12,helicalTwist:-.48,hueStart:.86,hueEnd:1.08,wavePhase:5,waveFreq:.94,waveAmp:1.12,seed:.73},{azimuth:5.52,startX:-1.22,length:7.8,startRadius:.13,endRadius:2.95,flarePower:.88,width:.48,camber:.32,rollBase:.65,rollTwist:1.42,curveCycles:1.58,curvePhase:1.1,curveAmp:1,helicalTwist:.38,hueStart:.08,hueEnd:.28,wavePhase:.6,waveFreq:1.1,waveAmp:1,seed:.86},{azimuth:.56,startX:-1.48,length:8.65,startRadius:.2,endRadius:3.85,flarePower:1.02,width:.44,camber:.38,rollBase:1.1,rollTwist:1.75,curveCycles:1.28,curvePhase:2,curveAmp:1.24,helicalTwist:.52,hueStart:.22,hueEnd:.46,wavePhase:1.6,waveFreq:.86,waveAmp:1.24,seed:.19},{azimuth:1.46,startX:-1.42,length:8.4,startRadius:.2,endRadius:3.7,flarePower:.98,width:.4,camber:.36,rollBase:-.6,rollTwist:-1.7,curveCycles:1.34,curvePhase:3.2,curveAmp:1.18,helicalTwist:-.5,hueStart:.02,hueEnd:.22,wavePhase:2.8,waveFreq:.9,waveAmp:1.18,seed:.31},{azimuth:2.38,startX:-1.52,length:8.75,startRadius:.18,endRadius:3.95,flarePower:1.06,width:.46,camber:.38,rollBase:.35,rollTwist:1.7,curveCycles:1.26,curvePhase:4.4,curveAmp:1.28,helicalTwist:.48,hueStart:.88,hueEnd:1.12,wavePhase:3.9,waveFreq:.84,waveAmp:1.26,seed:.43},{azimuth:3.28,startX:-1.46,length:8.3,startRadius:.2,endRadius:3.6,flarePower:1,width:.38,camber:.34,rollBase:1.4,rollTwist:-1.8,curveCycles:1.36,curvePhase:5.3,curveAmp:1.16,helicalTwist:-.48,hueStart:.26,hueEnd:.44,wavePhase:4.9,waveFreq:.88,waveAmp:1.2,seed:.55},{azimuth:4.18,startX:-1.5,length:8.6,startRadius:.18,endRadius:3.8,flarePower:1.04,width:.42,camber:.37,rollBase:-.2,rollTwist:1.75,curveCycles:1.3,curvePhase:.8,curveAmp:1.22,helicalTwist:.46,hueStart:.46,hueEnd:.68,wavePhase:.5,waveFreq:.86,waveAmp:1.22,seed:.67},{azimuth:5.08,startX:-1.4,length:8.25,startRadius:.2,endRadius:3.55,flarePower:.96,width:.4,camber:.34,rollBase:.95,rollTwist:-1.6,curveCycles:1.38,curvePhase:1.9,curveAmp:1.14,helicalTwist:-.44,hueStart:.76,hueEnd:.98,wavePhase:1.5,waveFreq:.9,waveAmp:1.16,seed:.79},{azimuth:5.96,startX:-1.45,length:8.5,startRadius:.19,endRadius:3.75,flarePower:1.02,width:.42,camber:.36,rollBase:-.8,rollTwist:1.6,curveCycles:1.32,curvePhase:3,curveAmp:1.2,helicalTwist:.48,hueStart:.1,hueEnd:.3,wavePhase:2.5,waveFreq:.88,waveAmp:1.22,seed:.91}];function V(e,n,r){return e.boundingSphere=new t.Sphere(new t.Vector3(n,0,0),r),e}let H=null;function an(){if(!H){let e=de(L(),7),n=new Float32Array(7);for(let e=0;e<7;e++)n[e]=e/7;e.setAttribute(`aRingPhase`,new t.InstancedBufferAttribute(n,1)),H={geos:{core:V(ie(),0,12),arrowhead:V(P(),0,12),vanes:V(ae(),0,12),halo:V(oe(),0,12),flares:V(se(),0,12),braid:V(ce(),0,12),primaryRib:V(le(rn,{lengthSegs:34,crossSegs:2}),-1.5,18.5),slip:V(I(),0,12),shock:V(e,0,13.5),astrolabe:V(et(),-4,14.5),comet:V(B(),0,16.5),aperture:V(tt(),0,16.5),bow:V(rt(),-4,14.5),bowstring:V(it(),-4,14.5),impactFlash:V(ot(),0,17.5),shockArc:V(ct(),3.5,16.5),pierceCone:V(lt(),3.5,16.5),fractureGlass:V(ut(),3.5,16.5),shockDome:V(dt(),3.5,16.5),launchBlast:V(tn(),-4,14.5),supernovaRings:V(nn(),3.5,16.5)},refCount:0}}return H.refCount++,H.geos}function on(){if(H&&(H.refCount--,H.refCount<=0)){for(let e of Object.values(H.geos))e.dispose();H=null}}let sn=new Map;function cn(e){let n=e>>>0||1,r=sn.get(n);if(!r){let e=_(n),i=2.399963229728653,a=[];for(let t=0;t<9;t++){let n=t/9*Math.PI*2+.34+(e()-.5)*.16,r=(t/9+.06)%1;a.push({azimuth:n,startX:-1.75-e()*.55,length:7.8+e()*1.35,startRadius:.38+e()*.15,endRadius:3.7+e()*.95,flarePower:.92+e()*.2,width:.34+e()*.16,camber:.26,rollBase:e()*Math.PI,rollTwist:(t%2==0?1:-1)*(1.7+e()*1),curveCycles:1.48+e()*.38,curvePhase:e()*6.28,curveAmp:.98+e()*.36,helicalTwist:(t%2==0?1:-1)*(.44+e()*.3),hueStart:r,hueEnd:r+.24+e()*.1,wavePhase:t*.68+e()*.5,waveFreq:1+e()*.22,waveAmp:1.18+e()*.24,seed:(t+1)*.097})}let o=le(a,{lengthSegs:28,crossSegs:2}),s=[];for(let t=0;t<7;t++){let n=t/7*Math.PI*2+.42,r=(t/7+.68)%1;s.push({azimuth:n,startX:-1.65-e()*.35,length:7.45+e()*1.05,startRadius:.24,endRadius:3.1+e()*.75,flarePower:.94,width:.64+e()*.16,camber:.24,rollBase:e()*Math.PI,rollTwist:(t%2==0?-1:1)*1.25,curveCycles:1.35,curvePhase:t*.9,curveAmp:.88,helicalTwist:(t%2==0?-1:1)*.36,hueStart:r,hueEnd:r+.18,wavePhase:t*.88+.4,waveFreq:.9,waveAmp:.94,seed:.5+t*.13})}let c=le(s,{lengthSegs:26,crossSegs:2}),l=[];for(let t=0;t<9;t++){let n=t/9*Math.PI*2+.18+(e()-.5)*.2,r=t/9%1;l.push({azimuth:n,startX:-.9-e()*.55,length:8.1+e()*1.25,endRadius:3.35+e()*1.1,flarePower:.9+e()*.18,curveCycles:1.12+e()*.36,curvePhase:e()*6.28,curveAmp:.62+e()*.36,helicalTwist:(t%2==0?1:-1)*(.48+e()*.28),width:.032+e()*.012,wavePhase:t*.72+e()*.5,waveFreq:1.05+e()*.22,waveAmp:1.08+e()*.22,hueStart:r,hueEnd:r+.28,seed:.04+t*.103})}let u=ue(l,48),d=F(e),f=z(26),p=new Float32Array(78),m=new Float32Array(104);for(let t=0;t<26;t++){let n=t/26,r=(t+.25+e()*.5)/26,a=1.3+t%3*1.15+e()*.95,o=t*i+(e()-.5)*.25;p[t*3+0]=r,p[t*3+1]=a,p[t*3+2]=o,m[t*4+0]=.28+(t%4==0?.28:e()*.22),m[t*4+1]=(t%2==0?-1:1)*(.24+e()*.45),m[t*4+2]=e()*Math.PI*2,m[t*4+3]=n}f.setAttribute(`aAnchor`,new t.InstancedBufferAttribute(p,3)),f.setAttribute(`aMeta`,new t.InstancedBufferAttribute(m,4));let h=z(64),g=new Float32Array(192),v=new Float32Array(256);for(let t=0;t<64;t++)g[t*3+0]=(t+e())/64,g[t*3+1]=.65+e()*4.1,g[t*3+2]=t*i+e()*.35,v[t*4+0]=.17+e()*.26,v[t*4+1]=2.6+e()*4.2,v[t*4+2]=e()*Math.PI*2,v[t*4+3]=t/64;h.setAttribute(`aAnchor`,new t.InstancedBufferAttribute(g,3)),h.setAttribute(`aMeta`,new t.InstancedBufferAttribute(v,4));let y=z(210),b=new Float32Array(840),x=new Float32Array(630);for(let t=0;t<210;t++)b[t*4+0]=e()*Math.PI*2,b[t*4+1]=.55+e()*3.85,b[t*4+2]=.12+e()*.14,b[t*4+3]=t/210,x[t*3+0]=e(),x[t*3+1]=.038+e()*.07,x[t*3+2]=e()*Math.PI*2;y.setAttribute(`aSeed`,new t.InstancedBufferAttribute(b,4)),y.setAttribute(`aMisc`,new t.InstancedBufferAttribute(x,3));let S=R(e),C=z(64),w=new Float32Array(256),T=new Float32Array(256);for(let t=0;t<64;t++)w[t*4+0]=t*i+e()*.35,w[t*4+1]=1.4+e()*3.25,w[t*4+2]=.09+e()*.11,w[t*4+3]=t/64,T[t*4+0]=e(),T[t*4+1]=.18+e()*.25,T[t*4+2]=(t%2==0?-1:1)*(1+e()*1.8),T[t*4+3]=e()*Math.PI*2;C.setAttribute(`aAnchor`,new t.InstancedBufferAttribute(w,4)),C.setAttribute(`aMeta`,new t.InstancedBufferAttribute(T,4));let E=de(nt(),180),D=new Float32Array(720),O=new Float32Array(720);for(let t=0;t<180;t++){let n=t/180,r=t%2==0&&t<162;D[t*4+0]=r?.1+e()*1.4:-1.1+n*1.4,D[t*4+1]=t*i+(e()-.5)*.26;let a=t%5==0;r?(D[t*4+2]=a?2.55+e()*1.4:1.2+e()*2.15,D[t*4+3]=a?6.2+e()*2.8:3.6+e()*3.8):(D[t*4+2]=a?3.85+e()*1.1:2.1+e()*2.35,D[t*4+3]=(e()-.62)*13.2),O[t*4+0]=a?1.32+e()*.72:.56+e()*.58,O[t*4+1]=(n+e()*.16)%1,O[t*4+2]=(t%2==0?1:-1)*(3.6+e()*4.8),O[t*4+3]=.78+e()*.21}E.setAttribute(`aShInit`,new t.InstancedBufferAttribute(D,4)),E.setAttribute(`aShMeta`,new t.InstancedBufferAttribute(O,4));let k=at(e,120),A=st(e,116),ee=en(e,180);r={geos:{veilRib:V(o,-1.5,18.5),darkRib:V(c,-1.5,18.5),thread:V(u,-1.5,18.5),curtain:V(d,-1.5,18.5),hollowStar:V(f,-1.5,18.5),spark:V(h,-1.5,18.5),mote:V(y,-1.5,18.5),stipple:V(S,-1.5,18.5),petal:V(C,-1.5,18.5),shard:V(E,3.5,16.5),wind:V(k,-1.5,18.5),spike:V(A,3.5,16.5),chargeVortex:V(ee,-4,14.5)},refCount:0},sn.set(n,r)}return r.refCount++,r.geos}function ln(e){let t=e>>>0||1,n=sn.get(t);if(n&&(n.refCount--,n.refCount<=0)){for(let e of Object.values(n.geos))e.dispose();sn.delete(t)}}let un=new Set,dn=!1,er=`
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;function tr(e){let n=e&&typeof e.getContext==`function`?e.getContext():null;return n?e.capabilities?.isWebGL2?n.getExtension(`EXT_color_buffer_float`)||n.getExtension(`EXT_color_buffer_half_float`)?t.HalfFloatType:t.UnsignedByteType:n.getExtension(`OES_texture_half_float`)&&n.getExtension(`EXT_color_buffer_half_float`)&&n.getExtension(`OES_texture_half_float_linear`)?t.HalfFloatType:t.UnsignedByteType:t.UnsignedByteType}function nr(e,n,r){let i=new t.WebGLRenderTarget(Math.max(1,e),Math.max(1,n),{type:r,format:t.RGBAFormat,minFilter:t.LinearFilter,magFilter:t.LinearFilter,depthBuffer:!0,stencilBuffer:!1});return i.texture.colorSpace=t.LinearSRGBColorSpace,i}function rr(e,n,r){let i=new t.WebGLRenderTarget(Math.max(1,e),Math.max(1,n),{type:r,format:t.RGBAFormat,minFilter:t.LinearFilter,magFilter:t.LinearFilter,depthBuffer:!1,stencilBuffer:!1});return i.texture.colorSpace=t.LinearSRGBColorSpace,i}var ir=class{constructor(e,n,r){this.renderer=e,this.targetType=tr(e),this.quadScene=new t.Scene,this.quadCamera=new t.OrthographicCamera(-1,1,1,-1,0,1),this.quadGeo=new t.PlaneGeometry(2,2),this._savedClearColor=new t.Color,this._savedViewport=new t.Vector4,this._savedScissor=new t.Vector4,this._backdropObjects=[],this._savedVis=[],this.extractQuarterMat=new t.ShaderMaterial({vertexShader:er,fragmentShader:`
uniform sampler2D tInput;
uniform vec2 uSampleOffset;
varying vec2 vUv;

vec3 extractBright(vec3 raw) {
  vec3 c = vec3(
    (raw.r >= 0.0 && raw.r < 65000.0) ? raw.r : 0.0,
    (raw.g >= 0.0 && raw.g < 65000.0) ? raw.g : 0.0,
    (raw.b >= 0.0 && raw.b < 65000.0) ? raw.b : 0.0
  );
  float peak = max(c.r, max(c.g, c.b));
  float w = smoothstep(0.24, 0.78, peak);
  vec3 capped = c / (1.0 + max(0.0, peak - 1.05) * 0.62);
  // Bounded strictly in [0, 1.613]; pack *0.5 into RGBA8 [0, 0.807] -> 50% less blur VRAM bandwidth with zero clipping!
  return capped * (w * 0.5);
}

void main() {
  vec2 o = uSampleOffset;
  vec3 sum =
    extractBright(texture2D(tInput, vUv + vec2(-o.x, -o.y)).rgb) +
    extractBright(texture2D(tInput, vUv + vec2( o.x, -o.y)).rgb) +
    extractBright(texture2D(tInput, vUv + vec2(-o.x,  o.y)).rgb) +
    extractBright(texture2D(tInput, vUv + vec2( o.x,  o.y)).rgb);
  gl_FragColor = vec4(max(sum * 0.25, vec3(0.0)), 1.0);
}
`,uniforms:{tInput:{value:null},uSampleOffset:{value:new t.Vector2(1/1920,1/1080)}},depthTest:!1,depthWrite:!1,fog:!1,toneMapped:!1}),this.blurDownMat=new t.ShaderMaterial({vertexShader:er,fragmentShader:`
uniform sampler2D tInput;
uniform vec2 uStep;
varying vec2 vUv;
void main() {
  vec2 d = uStep;
  vec3 sum = texture2D(tInput, vUv).rgb * 0.24;
  sum += (texture2D(tInput, vUv + vec2( d.x, 0.0)).rgb
        + texture2D(tInput, vUv + vec2(-d.x, 0.0)).rgb
        + texture2D(tInput, vUv + vec2(0.0,  d.y)).rgb
        + texture2D(tInput, vUv + vec2(0.0, -d.y)).rgb) * 0.125;
  sum += (texture2D(tInput, vUv + vec2( d.x,  d.y)).rgb
        + texture2D(tInput, vUv + vec2(-d.x,  d.y)).rgb
        + texture2D(tInput, vUv + vec2( d.x, -d.y)).rgb
        + texture2D(tInput, vUv + vec2(-d.x, -d.y)).rgb) * 0.065;
  gl_FragColor = vec4(max(sum, vec3(0.0)), 1.0);
}
`,uniforms:{tInput:{value:null},uStep:{value:new t.Vector2(1/480,1/270)}},depthTest:!1,depthWrite:!1,fog:!1,toneMapped:!1}),this.compositeMat=new t.ShaderMaterial({vertexShader:er,fragmentShader:`
uniform sampler2D tBase;
uniform sampler2D tTight;
uniform sampler2D tMid;
uniform sampler2D tWide;
uniform float uGlowStrength;
varying vec2 vUv;

vec3 sanitize(vec3 c) {
  return vec3(
    (c.r >= 0.0 && c.r < 65000.0) ? c.r : 0.0,
    (c.g >= 0.0 && c.g < 65000.0) ? c.g : 0.0,
    (c.b >= 0.0 && c.b < 65000.0) ? c.b : 0.0
  );
}

void main() {
  vec3 base = sanitize(texture2D(tBase, vUv).rgb);
  vec3 col = base;
  if (uGlowStrength > 0.001) {
    // Unpack *2.0 from RGBA8 blur pyramid -> exact linear HDR bloom range [0, 2.0]
    vec3 glow =
      texture2D(tTight, vUv).rgb * 0.96 +
      texture2D(tMid, vUv).rgb * 0.48 +
      texture2D(tWide, vUv).rgb * 0.14;
    col += glow * uGlowStrength;
  }

  float maxC = max(col.r, max(col.g, col.b));
  if (maxC > 0.94) {
    float compressed = 0.94 + (maxC - 0.94) / (1.0 + (maxC - 0.94) * 0.78);
    col *= compressed / maxC;
  }

  col = clamp(col, 0.0, 1.0);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`,uniforms:{tBase:{value:null},tTight:{value:null},tMid:{value:null},tWide:{value:null},uGlowStrength:{value:1}},depthTest:!1,depthWrite:!1,fog:!1,toneMapped:!1}),this.quadMesh=new t.Mesh(this.quadGeo,this.extractQuarterMat),this.quadMesh.frustumCulled=!1,this.quadScene.add(this.quadMesh),this.targets=null,this.width=0,this.height=0,this.setSize(n,r)}setSize(e,n){let r=Math.max(2,Math.floor(e)),i=Math.max(2,Math.floor(n));if(this.targets&&this.width===r&&this.height===i)return;this.disposeTargets(),this.width=r,this.height=i;let a=Math.max(2,Math.floor(r/4)),o=Math.max(2,Math.floor(i/4)),s=Math.max(2,Math.floor(r/8)),c=Math.max(2,Math.floor(i/8)),l=Math.max(2,Math.floor(r/16)),u=Math.max(2,Math.floor(i/16));this.targets={base:nr(r,i,this.targetType),vfxOnly:null,t1a:rr(a,o,t.UnsignedByteType),t1b:rr(a,o,t.UnsignedByteType),t2a:rr(s,c,t.UnsignedByteType),t3a:rr(l,u,t.UnsignedByteType),sizes:[[a,o],[s,c],[l,u]]}}_ensureVfxOnlyTarget(){if(!this.targets.vfxOnly){let[e,t]=this.targets.sizes[0];this.targets.vfxOnly=rr(e,t,this.targetType)}return this.targets.vfxOnly}async prewarmShaders(){let e=this.renderer,t=[this.extractQuarterMat,this.blurDownMat,this.compositeMat];for(let n of t)this.quadMesh.material=n,typeof e.compileAsync==`function`?await e.compileAsync(this.quadScene,this.quadCamera):typeof e.compile==`function`&&e.compile(this.quadScene,this.quadCamera)}renderPass(e,t,n=0,r=0){this.quadMesh.material=e,t?this.renderer.setRenderTarget(t,n,r):this.renderer.setRenderTarget(null),this.renderer.render(this.quadScene,this.quadCamera)}render(e,t,n,r,i,a,o){let s=this.renderer,c=this.targets,l=s.autoClear;s.getClearColor(this._savedClearColor);let u=s.getClearAlpha();s.getViewport(this._savedViewport);let d=s.getScissorTest();s.getScissor(this._savedScissor),s.setScissorTest(!1);try{s.setRenderTarget(c.base),s.clear(!0,!0,!1),s.render(e,t);let l=e.background,d=!!(l&&l.isColor&&Math.max(l.r,l.g,l.b)>.25),f=c.base.texture,p=this.width,m=this.height;if(d){let r=this._ensureVfxOnlyTarget(),i=this._backdropObjects,a=this._savedVis;i.length=0;for(let t=0;t<e.children.length;t++){let r=e.children[t],a=!1;for(let e=0;e<n.length;e++){let t=n[e];if(r===t){a=!0;break}let i=t.parent;for(;i;){if(i===r){a=!0;break}i=i.parent}if(a)break}a||i.push(r)}let o=e.background;a.length=i.length;for(let e=0;e<i.length;e++)a[e]=i[e].visible,i[e].visible=!1;e.background=null;try{s.setClearColor(0,0),s.setRenderTarget(r),s.clear(!0,!1,!1),s.render(e,t)}finally{e.background=o;for(let e=0;e<i.length;e++)i[e].visible=a[e];s.setClearColor(this._savedClearColor,u)}f=r.texture,p=r.width,m=r.height}let[h,g]=c.sizes[0],[_,v]=c.sizes[1],[y,b]=c.sizes[2];this.extractQuarterMat.uniforms.tInput.value=f,d?this.extractQuarterMat.uniforms.uSampleOffset.value.set(0,0):this.extractQuarterMat.uniforms.uSampleOffset.value.set(1/p,1/m),this.renderPass(this.extractQuarterMat,c.t1b),this.blurDownMat.uniforms.tInput.value=c.t1b.texture,this.blurDownMat.uniforms.uStep.value.set(.92/h,.92/g),this.renderPass(this.blurDownMat,c.t1a),this.blurDownMat.uniforms.tInput.value=c.t1a.texture,this.blurDownMat.uniforms.uStep.value.set(1.42/_,1.42/v),this.renderPass(this.blurDownMat,c.t2a),this.blurDownMat.uniforms.tInput.value=c.t2a.texture,this.blurDownMat.uniforms.uStep.value.set(1.42/y,1.42/b),this.renderPass(this.blurDownMat,c.t3a),this.compositeMat.uniforms.tBase.value=c.base.texture,this.compositeMat.uniforms.tTight.value=c.t1a.texture,this.compositeMat.uniforms.tMid.value=c.t2a.texture,this.compositeMat.uniforms.tWide.value=c.t3a.texture,this.compositeMat.uniforms.uGlowStrength.value=r,this.renderPass(this.compositeMat,i,a,o)}finally{s.setRenderTarget(i,a,o),s.setViewport(this._savedViewport),s.setScissor(this._savedScissor),s.setScissorTest(d),s.setClearColor(this._savedClearColor,u),s.autoClear=l}}disposeTargets(){if(this.targets){for(let e of[`base`,`vfxOnly`,`t1a`,`t1b`,`t2a`,`t3a`])this.targets[e]?.dispose();this.targets=null}}dispose(){this.disposeTargets(),this.quadGeo.dispose(),this.extractQuarterMat.dispose(),this.blurDownMat.dispose(),this.compositeMat.dispose()}};let ar=new WeakMap,or=new Set;function sr(e,t,n,r){let i=ar.get(e);return i?i.pipeline.setSize(n,r):(i={pipeline:new ir(e,n,r),owners:new Set,renderer:e},ar.set(e,i)),i.owners.add(t),i}function cr(e,t){e&&(e.owners.delete(t),e.owners.size===0&&(e.pipeline.dispose(),ar.get(e.renderer)===e&&ar.delete(e.renderer)))}function lr(e,t){let n=e;for(;n;){if(n===t)return!0;n=n.parent}return!1}function ur(e={},n){let r=!!(e&&typeof e==`object`&&(`id`in e||`lifecycle`in e||`burst`in e)),i=r?e:null,a=r?n&&typeof n==`object`?n:{}:e&&typeof e==`object`?e:{},o=g(a),s=(Number.isFinite(a.seed)?a.seed:Number.isFinite(i?.seed)?i.seed:l.seed)>>>0||1,c=!!a.continuous,p=a.mode===`game`?`game`:`showcase`,m=typeof a.onImpact==`function`?a.onImpact:null,h={},_=new Set,C=new t.Vector2,w=[],T=0,O=an(),k=cn(s),te=E(),j=A(),P=new t.Color(o.colorCore),ie=new t.Color(o.colorMagenta),ae=new t.Color(o.colorGold),oe=new t.Color(o.colorEmerald),se=new t.Color(o.colorCyan),ce=new t.Color(o.colorViolet),le=`${o.colorMagenta}|${o.colorGold}|${o.colorEmerald}|${o.colorCyan}|${o.colorViolet}`,ue=ne(le,ie,ae,oe,se,ce),F=new t.Group;F.name=`rainbow-arrow-vfx`;let I=new t.Group;F.add(I);let L=new t.Group;L.name=`bow-anchor`,I.add(L);let R=new t.Group;R.name=`impact-anchor`,R.position.set(6.36,0,0),I.add(R);let z={uNoiseTex:{value:te},uFractureTex:{value:j},uSpectrumTex:{value:ue},uQualityScale:{value:1},uTime:{value:0},uWaveSpeed:{value:o.waveSpeed},uWaveAmp:{value:o.waveAmp},uTailSpread:{value:o.tailSpread},uIntensity:{value:o.intensity},uStarIntensity:{value:o.starIntensity},uDensity:{value:o.density},uSaturation:{value:o.saturation},uHeadVis:{value:0},uHeadForge:{value:0},uFlareVis:{value:0},uWingUnfold:{value:0},uBraidVis:{value:0},uTailUnfurl:{value:0},uSurge:{value:0},uCrystalCharge:{value:0},uCloseFlow:{value:0},uHeadShatter:{value:0},uFinaleBurst:{value:0},uErosion:{value:0},uGlobalAlpha:{value:0},uArrowX:{value:0},uImpactX:{value:6.36},uImpactFollowX:{value:0},uBowVis:{value:0},uBowDraw:{value:0},uBowTwang:{value:0},uBowDriftX:{value:0},uChargePower:{value:0},uChargeTargetX:{value:-2},uLaunchBlastProg:{value:0},uFlightWindVis:{value:0},uFlightClock:{value:0},uImpactFlashProg:{value:0},uImpactSpikeProg:{value:0},uImpactArcProg:{value:0},uImpactConeProg:{value:0},uImpactGlassProg:{value:0},uImpactDomeProg:{value:0},uImpactRingProg:{value:0},uAstrolabeVis:{value:0},uAstrolabeScale:{value:0},uAstrolabeSpin:{value:0},uAstrolabeX:{value:0},uCometProg:{value:0},uCometMode:{value:0},uCometVis:{value:0},uApertureProg:{value:0},uApertureVis:{value:0},uApertureMode:{value:0},uApertureX:{value:0},uShardProg:{value:0},uShardVis:{value:0},uArrowRoll:{value:0},uColCore:{value:P},uColMagenta:{value:ie},uColGold:{value:ae},uColEmerald:{value:oe},uColCyan:{value:se},uColViolet:{value:ce}},de=[],et={};function B(e,t,n,r,i=I){return t.name=`layer-${e}`,t.frustumCulled=!0,i.add(t),et[e]=t,r&&de.push(r),t}let tt=O.core,nt=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.FrontSide,blending:t.AdditiveBlending,vertexShader:`
      ${M}
      uniform float uHeadVis;
      uniform float uHeadForge;
      uniform float uArrowX;
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vUv = uv;
        vec3 p = position;
        // Pure monotonic crystallization along +X + live axial arrow flight position uArrowX!
        float stretch = mix(0.24, 1.0, uHeadForge);
        float rad = mix(0.24, 1.0, uHeadVis);
        p.x = mix(2.74, p.x, stretch) + uArrowX;
        p.yz *= rad;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,fragmentShader:`
      ${N}
      uniform float uTime;
      uniform float uIntensity;
      uniform float uHeadVis;
      uniform float uSurge;
      uniform float uCrystalCharge;
      uniform float uHeadShatter;
      uniform float uGlobalAlpha;
      uniform vec3 uColCore;
      uniform vec3 uColCyan;
      uniform vec3 uColMagenta;
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        float ndv = clamp(abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0);
        float coreHot = safePow(ndv, 1.22);
        float plasma = 0.88 + 0.12 * sin(vUv.x * 18.0 - uTime * 8.5);
        vec3 tint = mix(mix(uColCyan, uColMagenta, 0.45), uColCore, smoothstep(0.16, 0.72, ndv));
        float burstFade = 1.0 - smoothstep(0.0, 0.65, uHeadShatter);
        float a = coreHot * uHeadVis * burstFade * uGlobalAlpha * 0.90;
        if (a < 0.008) discard;
        vec3 col = tint * (0.98 + uSurge * 0.16 + uCrystalCharge * 0.22) * plasma * uIntensity;
        gl_FragColor = vec4(col * a, a);
      }
    `}),rt=B(`arrowheadCoreHeart`,new t.Mesh(tt,nt),tt,nt);rt.renderOrder=20;let it=O.arrowhead,at=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.FrontSide,blending:t.NormalBlending,vertexShader:`
      ${M}
      attribute float aRidge;
      attribute float aFacet;
      uniform float uHeadForge;
      uniform float uArrowRoll;
      uniform float uArrowX;
      varying vec2 vUv;
      varying float vRidge;
      varying float vFacet;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      void main() {
        vUv = uv;
        vRidge = aRidge;
        vFacet = aFacet;
        vec3 pos = position;

        pos.yz = rot2D(pos.yz, uArrowRoll);
        vec3 nRot = vec3(normal.x, rot2D(normal.yz, uArrowRoll));

        // Pure monotonic forge extension along +X + live axial arrow flight position uArrowX!
        float scaleIn = mix(0.24, 1.0, uHeadForge);
        pos.x = mix(2.55, pos.x, scaleIn) + uArrowX;
        pos.yz *= scaleIn;

        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        vNormalView = normalize(normalMatrix * nRot);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,fragmentShader:`
      ${N}
      uniform float uTime;
      uniform float uIntensity;
      uniform float uSaturation;
      uniform float uHeadVis;
      uniform float uHeadForge;
      uniform float uSurge;
      uniform float uCrystalCharge;
      uniform float uHeadShatter;
      uniform float uGlobalAlpha;
      uniform vec3 uColCore;
      uniform vec3 uColMagenta;
      uniform vec3 uColGold;
      uniform vec3 uColEmerald;
      uniform vec3 uColCyan;
      uniform vec3 uColViolet;

      varying vec2 vUv;
      varying float vRidge;
      varying float vFacet;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      void main() {
        float forgeWipe = smoothstep(vUv.x - 0.16, vUv.x + 0.06, uHeadForge * 1.18) * smoothstep(0.0, 0.06, uHeadForge);
        float fe = (vUv.x - uHeadForge) * 9.0;
        float forgeEdge = exp(-(fe * fe)) * (1.0 - smoothstep(0.85, 1.0, uHeadForge)) * smoothstep(0.0, 0.08, uHeadForge);
        if (forgeWipe < 0.01) discard;

        // Instant crisp crystal fracture hand-off into 180 heavy gravity-arced diamond shards right on impact (t = 5.22s)!
        float nFract = fbm(vec2(vUv.x * 7.0, vUv.y * 12.0));
        float shatterMask = 1.0 - smoothstep(0.0, 0.82, uHeadShatter * 1.05 + (nFract - 0.5) * 0.22);
        if (shatterMask < 0.01) discard;

        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewDir);
        float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
        float fresnel = safePow(1.0 - ndv, 1.80);

        vec3 keyLight = normalize(vec3(0.42, 0.78, 0.46));
        float keyDiff = clamp(dot(N, keyLight), 0.0, 1.0);
        float spec = safePow(clamp(dot(reflect(-keyLight, N), V), 0.0, 1.0), 18.0);
        float facetContrast = smoothstep(-0.30, 0.62, vFacet * 0.52 + keyDiff * 0.68);

        float iridHue = fract(vUv.y * 1.6 + (1.0 - ndv) * 0.64 - uTime * 0.16 + vUv.x * 0.34);
        vec3 prism = adjustSaturation(
          sampleSpectrum(iridHue, uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
          uSaturation
        );

        vec3 deepFacet = mix(vec3(0.10, 0.05, 0.34), uColViolet * 0.50, 0.60);
        vec3 litFacet  = mix(prism * 0.78, uColCyan * 0.85, 0.25);
        vec3 col = mix(deepFacet, litFacet, facetContrast);

        float tipFocus = smoothstep(0.72, 1.0, vUv.x);
        float ridgeLine = smoothstep(0.74, 0.99, vRidge);
        // Luminous golden-white crystalline fracture veins charging smoothly before shatter!
        float crackVein = smoothstep(0.58, 0.88, abs(sin(vUv.x * 26.0 + vUv.y * 18.0) * cos(vUv.x * 14.0 - vUv.y * 28.0)));
        float critCharge = (uCrystalCharge * uCrystalCharge) * (0.28 + 0.82 * crackVein);
        col += prism * (0.20 + 0.44 * fresnel);
        col += uColCore * (ridgeLine * 0.46 + tipFocus * 0.44 + spec * 0.48 + uSurge * 0.14 + forgeEdge * 0.65);
        col += mix(uColGold, uColCore, 0.62) * critCharge;

        float alpha = clamp((0.62 + 0.36 * fresnel + 0.22 * ridgeLine + 0.18 * tipFocus) * uHeadVis * forgeWipe * shatterMask * uGlobalAlpha, 0.0, 0.96);
        if (alpha < 0.01) discard;

        gl_FragColor = vec4(col * uIntensity * 0.84, alpha);
      }
    `}),ot=B(`crystalArrowhead`,new t.Mesh(it,at),it,at);ot.renderOrder=22;let st=O.vanes,ct=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.FrontSide,blending:t.NormalBlending,vertexShader:`
      ${M}
      attribute float aVaneId;
      uniform float uTime;
      uniform float uWaveSpeed;
      uniform float uWingUnfold;
      uniform float uCloseFlow;
      uniform float uArrowRoll;
      uniform float uArrowX;
      varying vec2 vUv;
      varying float vVaneId;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vUv = uv;
        vVaneId = aVaneId;
        vec3 p = position;

        // Pure monotonic unfold (zero overshoot) -> steady cruise flutter -> live axial arrow flight uArrowX!
        float flutter = 1.0 + sin(uTime * 1.6 * uWaveSpeed + aVaneId * 6.2831) * 0.05 * uv.x;
        float spreadR = mix(0.24, 1.0, uWingUnfold) * (1.0 + uCloseFlow * 0.34 * uv.x);
        p.yz *= flutter * spreadR;
        p.x += (1.0 - uWingUnfold) * 0.65 * uv.x + uArrowX;
        p.yz = rot2D(p.yz, uArrowRoll);
        vec3 nRot = vec3(normal.x, rot2D(normal.yz, uArrowRoll));

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vN = normalize(normalMatrix * nRot);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,fragmentShader:`
      ${N}
      uniform float uTime;
      uniform float uIntensity;
      uniform float uSaturation;
      uniform float uWingUnfold;
      uniform float uSurge;
      uniform float uHeadShatter;
      uniform float uGlobalAlpha;
      uniform vec3 uColCore;
      uniform vec3 uColMagenta;
      uniform vec3 uColGold;
      uniform vec3 uColEmerald;
      uniform vec3 uColCyan;
      uniform vec3 uColViolet;
      varying vec2 vUv;
      varying float vVaneId;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        float unfoldMask = smoothstep(0.02, 0.32, uWingUnfold);
        float burstFade = 1.0 - smoothstep(0.0, 0.85, uHeadShatter);
        if (unfoldMask * burstFade < 0.01) discard;

        float ndv = clamp(abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0);
        float rim = safePow(1.0 - ndv, 1.55);
        float brush = fbm(vec2(vUv.x * 7.0 - uTime * 1.4, vUv.y * 8.0 + vVaneId * 5.0));
        float hue = fract(vVaneId + vUv.x * 0.55 - uTime * 0.14);
        vec3 prism = adjustSaturation(
          sampleSpectrum(hue, uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
          uSaturation
        );
        vec3 darkWing = mix(vec3(0.12, 0.05, 0.32), prism * 0.50, 0.48);
        vec3 col = mix(darkWing, prism, 0.42 + 0.58 * rim);
        col += uColCore * (0.36 * (1.0 - smoothstep(0.0, 0.35, vUv.x)) + 0.26 * rim);

        float tipFeath = 1.0 - smoothstep(0.45, 0.98, vUv.x + (brush - 0.5) * 0.25);
        float alpha = (0.46 + 0.36 * rim) * tipFeath * unfoldMask * burstFade * uGlobalAlpha;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col * uIntensity * (0.90 + uSurge * 0.18), alpha);
      }
    `}),lt=B(`sweptPrismVanes`,new t.Mesh(st,ct),st,ct);lt.renderOrder=21;let ut=O.halo,dt=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,vertexShader:`
      attribute float aRingId;
      uniform float uTime;
      uniform float uHeadVis;
      uniform float uCloseFlow;
      uniform float uArrowX;
      varying vec2 vUv;
      varying float vRingId;
      void main() {
        vUv = uv;
        vRingId = aRingId;
        vec3 p = position;
        float pivotX = mix(2.72, 2.42, aRingId);
        vec3 local = p - vec3(pivotX, 0.0, 0.0);
        // Constant silky counter-rotation + outward expansion on impact + live arrow position uArrowX!
        float ang = uTime * mix(0.55, -0.40, aRingId) + uCloseFlow * mix(0.85, -0.75, aRingId);
        float c = cos(ang), s = sin(ang);
        vec3 rot = vec3(local.x, local.y * c - local.z * s, local.y * s + local.z * c);
        float sc = mix(0.32, 1.0, uHeadVis) * (1.0 + uCloseFlow * mix(0.55, 0.72, aRingId));
        p = vec3(pivotX + uArrowX, 0.0, 0.0) + rot * sc;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,fragmentShader:`
      ${N}
      uniform float uTime;
      uniform float uIntensity;
      uniform float uSaturation;
      uniform float uHeadVis;
      uniform float uSurge;
      uniform float uHeadShatter;
      uniform float uGlobalAlpha;
      uniform vec3 uColCore;
      uniform vec3 uColMagenta;
      uniform vec3 uColGold;
      uniform vec3 uColEmerald;
      uniform vec3 uColCyan;
      uniform vec3 uColViolet;
      varying vec2 vUv;
      varying float vRingId;
      void main() {
        float crossDist = abs(clamp(vUv.y, 0.0, 1.0) - 0.5) * 2.0;
        float coreLine = exp(-(crossDist * crossDist) * 16.0);
        float outerContour = exp(-(crossDist * crossDist) * 3.4);
        float shimmer = 0.74 + 0.26 * sin(vUv.x * 12.56637 - uTime * 2.8 + vRingId * 3.14);
        float arcBreak = mix(1.0, smoothstep(0.10, 0.34, 0.5 + 0.5 * sin(vUv.x * 18.8495 + uTime * 1.1)), vRingId * 0.50);

        vec3 prism = adjustSaturation(
          sampleSpectrum(vUv.x + uTime * 0.08 + vRingId * 0.4, uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
          uSaturation
        );
        vec3 rimDark = mix(vec3(0.14, 0.05, 0.42), prism * 0.60, 0.45);
        vec3 coreCol = mix(prism, uColCore * 1.15, mix(0.76, 0.48, vRingId));
        vec3 col = mix(rimDark, coreCol, smoothstep(0.28, 0.86, coreLine));

        float dissolve = 1.0 - smoothstep(0.0, 0.88, uHeadShatter);
        float alpha = outerContour * shimmer * arcBreak * uHeadVis * dissolve * uGlobalAlpha * mix(0.96, 0.80, vRingId);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col * uIntensity * (1.02 + uSurge * 0.18), alpha);
      }
    `}),en=B(`celestialHaloRing`,new t.Mesh(ut,dt),ut,dt);en.renderOrder=26;let tn=O.flares,nn=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,vertexShader:`
      attribute float aFlareId;
      uniform float uTime;
      uniform float uFlareVis;
      uniform float uCrystalCharge;
      uniform float uCloseFlow;
      uniform float uStarIntensity;
      uniform float uArrowX;
      varying vec2 vUv;
      varying float vFlareId;
      void main() {
        vUv = uv;
        vFlareId = aFlareId;
        vec3 pivot = vec3(2.74, 0.0, 0.0);
        vec3 local = position - pivot;
        // Dramatic flare expansion during full bow overcharge & pre-impact coil telegraph!
        float seqIn = smoothstep(aFlareId * 0.28, aFlareId * 0.28 + 0.72, uFlareVis);
        float twinkle = 0.99 + 0.01 * sin(uTime * 2.6 + aFlareId * 17.3);
        float chargeBoost = 1.0 + uCrystalCharge * 0.92;
        float sc = seqIn * twinkle * chargeBoost * (1.0 + uCloseFlow * 0.22) * clamp(uStarIntensity, 0.0, 2.0);
        vec3 p = vec3(pivot.x + uArrowX, pivot.y, pivot.z) + local * sc;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,fragmentShader:`
      ${N}
      uniform float uTime;
      uniform float uIntensity;
      uniform float uStarIntensity;
      uniform float uFlareVis;
      uniform float uSurge;
      uniform float uHeadShatter;
      uniform float uGlobalAlpha;
      uniform vec3 uColCore;
      uniform vec3 uColCyan;
      uniform vec3 uColMagenta;
      uniform vec3 uColViolet;
      varying vec2 vUv;
      varying float vFlareId;
      void main() {
        float along = abs(clamp(vUv.x, 0.0, 1.0) - 0.405) / 0.595;
        float tipAntiAlias = smoothstep(0.0, 0.22, max(0.0, 1.0 - along));
        float lenFade = safePow(max(0.0, 1.0 - along), 1.35) * tipAntiAlias;
        float widthMask = abs(clamp(vUv.y, 0.0, 1.0) - 0.5) * 2.0;
        float nw = widthMask / max(0.18, lenFade * 0.88);
        float coreNeedle = exp(-(nw * nw) * 8.2);
        float haloContour = exp(-(nw * nw) * 2.4);

        float centerCalm = 0.58 + 0.42 * smoothstep(0.0, 0.16, along);
        float fTwk = 0.88 + 0.12 * sin(uTime * 2.6 + vFlareId * 17.3);
        float dissolve = 1.0 - smoothstep(0.0, 0.88, uHeadShatter);
        float a = haloContour * lenFade * smoothstep(0.0, 0.55, uFlareVis) * fTwk * dissolve * uGlobalAlpha * clamp(uStarIntensity, 0.0, 1.5) * 0.94;
        if (a < 0.01) discard;

        vec3 edgeTint = mix(vec3(0.16, 0.07, 0.48), mix(uColCyan, uColMagenta, fract(vFlareId * 2.3 + 0.15)), 0.48);
        vec3 col = mix(edgeTint, uColCore * 1.18, smoothstep(0.28, 0.84, coreNeedle)) * centerCalm;
        gl_FragColor = vec4(col * (1.06 + uSurge * 0.18) * uIntensity, a);
      }
    `}),rn=B(`needleStarFlares`,new t.Mesh(tn,nn),tn,nn);rn.renderOrder=29;let V=O.braid,H=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.FrontSide,blending:t.NormalBlending,vertexShader:`
      ${M}
      attribute float aStrandId;
      uniform float uTime;
      uniform float uWaveSpeed;
      uniform float uWaveAmp;
      uniform float uBraidVis;
      uniform float uTailUnfurl;
      uniform float uCloseFlow;
      uniform float uArrowX;
      uniform float uImpactFollowX;
      varying vec2 vUv;
      varying float vStrandId;
      varying vec3 vN;
      varying vec3 vV;

      void main() {
        vUv = uv;
        vStrandId = aStrandId;
        vec3 p = position;

        // Pinch rear tailFlare smoothly to a sleek nock point while drawn on the bowstring (ZERO splayed whiskers in Top/Side!)
        float drawPinch = mix(1.0 - smoothstep(0.56, 0.98, uv.x) * 0.88, 1.0, smoothstep(0.0, 0.45, uTailUnfurl));
        p.yz *= drawPinch;

        // Pure constant-flow helix rotation; glides cleanly into impact core & dissolves BEFORE ribbons splash (ZERO giant vertical white disc!)
        float spin = uTime * (0.90 * uWaveSpeed) * (0.28 + 0.72 * uv.x) + uCloseFlow * 0.65 * uv.x;
        float cs = cos(spin), sn = sin(spin);
        float radExpand = 1.0 + uCloseFlow * 0.28;
        float ry = (p.y * cs - p.z * sn) * radExpand;
        float rz = (p.y * sn + p.z * cs) * radExpand;
        p.y = ry;
        p.z = rz;

        float swayWeight = smoothstep(0.55, 1.0, uv.x) * smoothstep(0.0, 0.40, uTailUnfurl);
        p.y += sin(uv.x * 4.0 - uTime * uWaveSpeed * 1.40 + aStrandId * 2.4) * 0.16 * swayWeight * uWaveAmp;
        p.z += cos(uv.x * 3.4 - uTime * uWaveSpeed * 1.12 + aStrandId * 3.2) * 0.14 * swayWeight * uWaveAmp;

        p.x += uArrowX + uImpactFollowX * 0.42;

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vec3 nRot = vec3(normal.x, normal.y * cs - normal.z * sn, normal.y * sn + normal.z * cs);
        vN = normalize(normalMatrix * nRot);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,fragmentShader:`
      ${N}
      uniform float uTime;
      uniform float uIntensity;
      uniform float uSaturation;
      uniform float uBraidVis;
      uniform float uSurge;
      uniform float uFinaleBurst;
      uniform float uGlobalAlpha;
      uniform vec3 uColCore;
      uniform vec3 uColMagenta;
      uniform vec3 uColGold;
      uniform vec3 uColEmerald;
      uniform vec3 uColCyan;
      uniform vec3 uColViolet;

      varying vec2 vUv;
      varying float vStrandId;
      varying vec3 vN;
      varying vec3 vV;

      void main() {
        // Reveal nock-first (u=1 -> u=0) so the braided shaft seats immediately inside the bowstring nock ring!
        // On impact (t=5.22s+), swiftly dissolves front-to-back into the impact flash before ribbons splash!
        float grow = smoothstep((1.0 - vUv.x) - 0.14, (1.0 - vUv.x) + 0.04, uBraidVis * 1.16) * smoothstep(0.0, 0.06, uBraidVis);
        float dissolve = 1.0 - smoothstep(0.0, 0.22, uFinaleBurst * 4.20 - vUv.x * 0.12);

        float ndv = clamp(abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0);
        float energyPulse = 0.86 + 0.16 * sin(vUv.x * 14.0 - uTime * 4.4 + vStrandId * 6.28);

        float hue = fract(vStrandId * 0.65 + vUv.x * 0.55 - uTime * 0.08);
        vec3 prism = adjustSaturation(
          sampleSpectrum(hue, uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
          uSaturation
        );
        float colorBlend = smoothstep(0.65, 1.0, vUv.x);

        vec3 outerEdge = mix(vec3(0.045, 0.014, 0.25), prism * 0.48, 0.18 + 0.42 * colorBlend);
        vec3 innerLight = mix(uColCore * 1.14, mix(prism, uColCore, 0.32), colorBlend);
        vec3 col = mix(outerEdge, innerLight, smoothstep(0.42, 0.80, ndv));
        col *= energyPulse * (1.0 + uSurge * 0.20) * uIntensity;

        float tipEnd = mix(0.86, 0.72, step(0.8, vStrandId));
        float tipSoft = 1.0 - smoothstep(tipEnd, tipEnd + 0.14, vUv.x);
        float alpha = grow * dissolve * tipSoft * uGlobalAlpha * (0.88 + 0.12 * ndv);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `}),sn=B(`braidedHelixShaft`,new t.Mesh(V,H),V,H);sn.renderOrder=19;function un({mode:e,blending:n,waveLag:r=0,waveScale:i=1,opacityBase:a=.96}){return new t.ShaderMaterial({uniforms:{...z,uWaveLag:{value:r},uWaveScale:{value:i},uOpacityBase:{value:a}},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:n,vertexShader:`
        ${M}
        attribute vec2 aHueSpan;
        attribute vec4 aWaveMeta;
        attribute vec3 aWaveDirA;
        attribute vec3 aWaveDirB;
        attribute vec3 aSpreadVec;

        uniform float uTime;
        uniform float uWaveSpeed;
        uniform float uWaveAmp;
        uniform float uTailSpread;
        uniform float uTailUnfurl;
        uniform float uCloseFlow;
        uniform float uErosion;
        uniform float uArrowX;
        uniform float uImpactX;
        uniform float uImpactFollowX;
        uniform float uWaveLag;
        uniform float uWaveScale;

        varying vec2 vUv;
        varying vec2 vHueSpan;
        varying float vSeed;
        varying float vWaveCrest;
        varying float vLocalUnfurl;
        varying float vSplash;

        void main() {
          vUv = uv;
          vHueSpan = aHueSpan;
          vSeed = aWaveMeta.w;

          // Zero-visual-loss whole-ribbon vertex cull once ribbon has 100% evaporated during impact
          if (uErosion > 0.06) {
            float ribStagV = fract(vSeed * 3.7) * ${e===`dark`?`0.68`:e===`veil`?`0.72`:`0.76`};
            float minErodeV = uErosion * ${e===`dark`?`2.16`:e===`veil`?`1.98`:`1.84`} - ribStagV - 0.54;
            if (minErodeV > ${e===`dark`?`0.63`:e===`veil`?`0.65`:`0.69`}) {
              vWaveCrest = 0.0;
              vLocalUnfurl = 0.0;
              vSplash = 0.0;
              gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
              return;
            }
          }

          float u = clamp(uv.x, 0.0, 1.0);
          vec3 p = position;

          // Gentle staggered brushstroke reveal delay across ribbons during Opening
          float ribDelay = fract(vSeed * 3.7) * 0.15;
          float localUnfurl = clamp((uTailUnfurl - ribDelay) / max(0.01, 1.0 - ribDelay), 0.0, 1.0);
          vLocalUnfurl = localUnfurl;

          // Steady geometric spread boosted 18% wider & wilder for 1000x aggressive Mach-10 overdrive flight!
          float spreadFactor = (uTailSpread * 1.18 - 1.0) * smoothstep(0.04, 0.92, u)
                             + uCloseFlow * 0.10 * safePow(u, 0.85);
          p.yz += aSpreadVec.yz * spreadFactor;

          // HYPER-AGGRESSIVE 1000x SCULPTURAL WAVE TEMPO (fierce fluid whip-billows racing down the tail!)
          float tWave = uTime * uWaveSpeed - uWaveLag;
          float phase = aWaveMeta.x;
          float freq  = aWaveMeta.y;
          float amp   = aWaveMeta.z * uWaveAmp * uWaveScale * 2.12;

          float env = safePow(smoothstep(0.0, 0.88, u), 1.08) * (0.36 + 0.64 * u);

          float w1 = sin(u * freq * 4.8 - tWave * 3.35 + phase);
          float w2 = sin(u * (freq * 2.60) - tWave * 2.05 + phase * 1.618) * 0.58;
          float w3 = cos(u * (freq * 3.90) - tWave * 2.65 + phase * 2.27);

          vec3 sway = aWaveDirA * ((w1 + w2) * 0.46 * amp * env)
                    + aWaveDirB * (w3 * 0.38 * amp * env);

          p.x += (w1 * 0.22) * amp * env;
          p.yz += sway.yz;

          // Live arrow translation + post-impact inertia follow-through & colossal 3D conical rainbow flare!
          p.x += uArrowX + uImpactFollowX;
          if (uCloseFlow > 0.0005) {
            p.yz = rot2D(p.yz, uCloseFlow * (0.12 + u * 0.22));
            p.y += uCloseFlow * 0.16 * u;
          }
          // High-speed wide conical 3D vortex flare (ribbons whip cleanly THROUGH & blast wide -> ZERO flat vertical wall!)
          float ribStopX = uImpactX - 2.20 + (vSeed - 0.5) * 4.60;
          float dImp = max(0.0, p.x - ribStopX);
          float overImp = (dImp * dImp) / (dImp + 2.60);
          float satFlare = overImp / (1.0 + overImp * 0.20);
          vSplash = smoothstep(0.12, 1.85, overImp);
          if (overImp > 0.0) {
            float axialBrake = mix(0.22, 0.06, fract(vSeed * 3.71));
            float curlSign = (vSeed > 0.5) ? 1.0 : -1.0;
            p.x -= overImp * axialBrake;
            p.yz = rot2D(p.yz, satFlare * (0.58 + 0.28 * fract(vSeed * 2.3)) * curlSign);
            float rLen = max(length(p.yz), 0.14);
            p.yz += (p.yz / rLen) * (satFlare * (1.85 + 0.62 * fract(vSeed * 5.3)));
          }

          vWaveCrest = 0.5 + 0.5 * w1;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,fragmentShader:`
        ${N}
        uniform float uTime;
        uniform float uWaveSpeed;
        uniform float uIntensity;
        uniform float uSaturation;
        uniform float uSurge;
        uniform float uCrystalCharge;
        uniform float uErosion;
        uniform float uGlobalAlpha;
        uniform float uOpacityBase;
        uniform vec3 uColCore;
        uniform vec3 uColMagenta;
        uniform vec3 uColGold;
        uniform vec3 uColEmerald;
        uniform vec3 uColCyan;
        uniform vec3 uColViolet;

        varying vec2 vUv;
        varying vec2 vHueSpan;
        varying float vSeed;
        varying float vWaveCrest;
        varying float vLocalUnfurl;
        varying float vSplash;

        void main() {
          float u = clamp(vUv.x, 0.0, 1.0);
          float v = clamp(vUv.y, 0.0, 1.0);

          // Pointed wet-ink calligraphy brushstroke unfurl (pinches smoothly to a sharp tip at advancing front!)
          float leadDist = vLocalUnfurl * 1.14 - u;
          float unfurlMask = smoothstep(-0.04, 0.14, leadDist) * smoothstep(0.0, 0.08, vLocalUnfurl);
          if (unfurlMask < 0.005) discard;
          float leadTaper = mix(smoothstep(0.0, 0.30, leadDist), 1.0, smoothstep(0.86, 1.0, vLocalUnfurl));
          float ue = (u - vLocalUnfurl) * 8.0;
          float unfurlTipGlow = exp(-(ue * ue)) * (1.0 - smoothstep(0.88, 1.0, vLocalUnfurl)) * smoothstep(0.0, 0.08, vLocalUnfurl);

          // Early conservative erosion cull BEFORE 2x fbm() texture fetches (100% bit-exact!)
          float ribStagger = fract(vSeed * 3.7) * ${e===`dark`?`0.68`:e===`veil`?`0.72`:`0.76`};
          float erodeActive = smoothstep(0.0, 0.05, uErosion);
          float erodeWin = ${e===`dark`?`0.62`:e===`veil`?`0.64`:`0.68`};
          float erodeBase = uErosion * ${e===`dark`?`2.16`:e===`veil`?`1.98`:`1.84`} + vSplash * 0.22 * erodeActive - ribStagger - u * 0.32;
          float erodeNoiseAmp = (0.16 + vSplash * 0.22) * erodeActive;
          if (erodeActive > 0.0 && (erodeBase - 0.5 * erodeNoiseAmp) >= erodeWin) discard;

          float flowU = u * 6.4 - uTime * uWaveSpeed * 1.45;
          float brushFine = fbm(vec2(flowU * 2.5 + vSeed * 7.1, v * 12.0 + vSeed * 3.7));
          float brushCoarse = fbm(vec2(flowU * 1.15 - vSeed * 4.3, v * 4.5));
          float bristle = mix(brushCoarse, brushFine, 0.58);

          float edgeDist = abs(v - 0.5) * 2.0;

          // Delayed front-to-back liquid rainbow splash evaporation with pointed wet-ink calligraphy tip-pinch (ZERO square stumps!)
          float erodeProgress = erodeBase + (bristle - 0.5) * erodeNoiseAmp;
          float erodeMask = mix(1.0, 1.0 - smoothstep(0.0, erodeWin, erodeProgress), erodeActive);
          if (erodeMask < 0.01) discard;
          float erodeRem = clamp(1.0 - erodeProgress / erodeWin, 0.0, 1.0);
          float erodeTaper = mix(1.0, smoothstep(0.0, 0.62, erodeRem), erodeActive);
          float raggedEdge = edgeDist + (brushFine - 0.5) * 0.44 + (1.0 - leadTaper) * 0.78 + (1.0 - erodeTaper) * 0.92;
          float sparkleBurnEdge = smoothstep(-0.04, 0.22, erodeProgress) * (1.0 - smoothstep(0.30, 0.62, erodeProgress)) * erodeActive;

          float rootWeld = smoothstep(0.0, 0.06, u);
          float tipFeath = 1.0 - smoothstep(0.75, 1.0, u + (brushFine - 0.5) * 0.18);

          ${e===`primary`?`
                float bodyAlpha = 1.0 - smoothstep(0.54, 0.94, raggedEdge);
                float alpha = bodyAlpha * rootWeld * tipFeath * unfurlMask * erodeMask * uOpacityBase * uGlobalAlpha;
                if (alpha < 0.01) discard;

                float hueT = mix(vHueSpan.x, vHueSpan.y, smoothstep(0.05, 0.96, u))
                           + (brushCoarse - 0.5) * 0.070
                           + sin(uTime * 0.18 + vSeed * 5.0) * 0.022;
                vec3 rainbow = adjustSaturation(
                  sampleSpectrum(hueT, uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
                  uSaturation
                );

                float veinArg = (v - 0.5) * 4.0 + (brushCoarse - 0.5) * 0.80;
                float innerVein = exp(-(veinArg * veinArg));
                float rimLine = smoothstep(0.48, 0.78, edgeDist) * (1.0 - smoothstep(0.78, 0.96, edgeDist));
                float waistGlow = 1.0 - smoothstep(0.0, 0.07, u);

                float ribDepth = 0.76 + 0.30 * fract(vSeed * 7.31);
                float sideShade = mix(0.60, 1.12, smoothstep(0.15, 0.85, v * 0.55 + bristle * 0.55) * (0.76 + 0.24 * vWaveCrest));
                vec3 deepEdgeCol = mix(vec3(0.09, 0.025, 0.24), rainbow * 0.36, 0.45);

                vec3 col = mix(rainbow * sideShade * ribDepth, deepEdgeCol, rimLine * 0.72);
                col += rainbow * innerVein * (0.20 + 0.16 * vWaveCrest);
                col = mix(col, uColCore * 1.08, waistGlow * 0.48);

                // Continuous blazing hypersonic triple plasma surge crests racing furiously down every ribbon!
                float surgeBase = uTime * 1.95 * uWaveSpeed + vSeed * 0.37;
                float sArg1 = (u - fract(surgeBase)) * 6.8;
                float sArg2 = (u - fract(surgeBase + 0.33)) * 7.6;
                float sArg3 = (u - fract(surgeBase + 0.67)) * 8.2;
                float sw1 = (abs(sArg1) < 2.6) ? exp(-(sArg1 * sArg1)) : 0.0;
                float sw2 = (abs(sArg2) < 2.6) ? exp(-(sArg2 * sArg2)) * 0.78 : 0.0;
                float sw3 = (abs(sArg3) < 2.6) ? exp(-(sArg3 * sArg3)) * 0.62 : 0.0;
                float surgeWave = (sw1 + sw2 + sw3) * (0.58 + uSurge * 0.68 + uCrystalCharge * 0.55);
                col += (rainbow * 0.55 + uColCore * 0.34) * surgeWave;

                // Luminous brushstroke tip on Opening unfurl, bright starlight edge & vivid jewel-saturated impact splash!
                col += mix(rainbow, uColCore, 0.55) * unfurlTipGlow * 0.62;
                col += mix(uColGold, uColCore, 0.42) * sparkleBurnEdge * 0.24;
                col += mix(rainbow * 1.24, uColCore, 0.28) * vSplash * 0.38;

                gl_FragColor = vec4(col * uIntensity * 0.94, alpha);
              `:e===`veil`?`
                float bodyAlpha = 1.0 - smoothstep(0.32, 0.95, raggedEdge);
                float silkStreak = smoothstep(0.28, 0.84, brushFine);
                float midReveal = smoothstep(0.22, 0.48, u);
                float alpha = bodyAlpha * (0.40 + 0.60 * silkStreak) * midReveal * tipFeath * unfurlMask * erodeMask * uOpacityBase * uGlobalAlpha;
                if (alpha < 0.01) discard;

                float hueT = mix(vHueSpan.x, vHueSpan.y, smoothstep(0.05, 0.96, u))
                           + (brushCoarse - 0.5) * 0.070
                           + sin(uTime * 0.18 + vSeed * 5.0) * 0.022;
                vec3 rainbow = adjustSaturation(
                  sampleSpectrum(hueT, uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
                  uSaturation
                );
                vec3 col = rainbow * (0.68 + 0.46 * silkStreak) * (1.0 + uSurge * 0.14) * uIntensity;
                col += mix(uColGold, uColCore, 0.45) * sparkleBurnEdge * 0.14;
                gl_FragColor = vec4(col, alpha);
              `:`
                float bodyAlpha = 1.0 - smoothstep(0.42, 0.95, raggedEdge);
                float alpha = bodyAlpha * smoothstep(0.14, 0.34, u) * tipFeath * unfurlMask * erodeMask * uOpacityBase * uGlobalAlpha;
                if (alpha < 0.01) discard;

                float hueT = mix(vHueSpan.x, vHueSpan.y, smoothstep(0.05, 0.96, u))
                           + (brushCoarse - 0.5) * 0.070
                           + sin(uTime * 0.18 + vSeed * 5.0) * 0.022;
                vec3 rainbow = adjustSaturation(
                  sampleSpectrum(hueT, uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
                  uSaturation
                );
                float edgeRim = smoothstep(0.56, 0.84, edgeDist) * (1.0 - smoothstep(0.84, 0.98, edgeDist));
                float silkSheen = smoothstep(0.52, 0.88, fbm(vec2(flowU * 2.2 + vSeed * 6.0, v * 7.5)));
                vec3 royalInk = mix(vec3(0.08, 0.025, 0.24), uColViolet * 0.42, 0.38 + 0.40 * bristle);
                vec3 col = royalInk + mix(uColViolet, uColMagenta, 0.45) * silkSheen * 0.28 + rainbow * edgeRim * (0.62 + 0.18 * uSurge) * uIntensity;
                gl_FragColor = vec4(col, alpha);
              `}
        }
      `})}let dn=O.primaryRib,er=un({mode:`primary`,blending:t.NormalBlending,waveLag:0,waveScale:1,opacityBase:.96}),tr=B(`primaryRainbowRibbons`,new t.Mesh(dn,er),dn,er);tr.renderOrder=14;let nr=k.veilRib,rr=un({mode:`veil`,blending:t.NormalBlending,waveLag:.62,waveScale:1.14,opacityBase:.44}),ir=B(`secondaryVeilRibbons`,new t.Mesh(nr,rr),nr,rr);ir.renderOrder=16;let ar=k.darkRib,ur=un({mode:`dark`,blending:t.NormalBlending,waveLag:.26,waveScale:.94,opacityBase:.72}),dr=B(`darkCosmicInkRibbons`,new t.Mesh(ar,ur),ar,ur);dr.renderOrder=10;let ei=k.thread,ti=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,vertexShader:`
      ${M}
      attribute vec4 aGeoA;
      attribute vec4 aGeoB;
      attribute vec4 aGeoC;
      attribute vec4 aGeoD;

      uniform float uTime;
      uniform float uWaveSpeed;
      uniform float uWaveAmp;
      uniform float uTailSpread;
      uniform float uTailUnfurl;
      uniform float uCloseFlow;
      uniform float uArrowX;
      uniform float uImpactX;
      uniform float uImpactFollowX;

      varying vec2 vUv;
      varying vec2 vHueSpan;
      varying float vSeed;
      varying float vLocalUnfurl;
      varying float vSplash;

      vec3 evalThreadPos(float u) {
        float az       = aGeoA.x;
        float startX   = aGeoA.y;
        float len      = aGeoA.z;
        float endRad   = aGeoA.w;
        float flarePow = aGeoB.x;
        float cCyc     = aGeoB.y;
        float cPh      = aGeoB.z;
        float cAmp     = aGeoB.w;
        float hTwist   = aGeoC.x;
        float wPh      = aGeoC.z;
        float wFreq    = aGeoC.w;
        float wAmp     = aGeoD.x;

        float x = startX - u * len;
        float flare = safePow(u, flarePow) * endRad;
        float archS = sin(u * 3.14159265 * cCyc + cPh) * cAmp * smoothstep(0.05, 0.42, u);
        float swirlAng = az + u * hTwist + archS * 0.28;
        float sy = cos(swirlAng), sz = sin(swirlAng);
        float ty = -sz, tz = sy;
        float baseR = 0.14 + flare;
        vec3 p = vec3(x, baseR * sy + ty * archS * 0.72, baseR * sz + tz * archS * 0.72);

        float spreadFactor = (uTailSpread - 1.0) * smoothstep(0.05, 0.95, u)
                           + uCloseFlow * 0.08 * safePow(u, 0.85);
        p.yz *= (1.0 + spreadFactor);

        float tWave = uTime * uWaveSpeed + 0.14;
        float amp = wAmp * uWaveAmp * 2.02;
        float env = safePow(smoothstep(0.0, 0.88, u), 1.08) * (0.36 + 0.64 * u);

        float w1 = sin(u * wFreq * 4.7 - tWave * 3.30 + wPh);
        float w2 = sin(u * (wFreq * 2.55) - tWave * 2.00 + wPh * 1.618) * 0.56;
        float w3 = cos(u * (wFreq * 3.85) - tWave * 2.60 + wPh * 2.27);

        float radY = cos(az), radZ = sin(az);
        float swlY = -radZ, swlZ = radY;
        p.x += w1 * 0.20 * amp * env;
        p.y += (radY * (w1 + w2) * 0.46 + swlY * w3 * 0.38) * amp * env;
        p.z += (radZ * (w1 + w2) * 0.46 + swlZ * w3 * 0.38) * amp * env;

        p.x += uArrowX + uImpactFollowX;
        if (uCloseFlow > 0.0005) {
          p.yz = rot2D(p.yz, uCloseFlow * (0.12 + u * 0.22));
          p.y += uCloseFlow * 0.16 * u;
        }
        float ribStopT = uImpactX - 2.20 + (aGeoD.w - 0.5) * 4.60;
        float dImp = max(0.0, p.x - ribStopT);
        float overImp = (dImp * dImp) / (dImp + 2.60);
        float satFlareT = overImp / (1.0 + overImp * 0.20);
        if (overImp > 0.0) {
          float axialBrakeT = mix(0.22, 0.06, fract(aGeoD.w * 3.71));
          float curlSignT = (aGeoD.w > 0.5) ? 1.0 : -1.0;
          p.x -= overImp * axialBrakeT;
          p.yz = rot2D(p.yz, satFlareT * (0.56 + 0.26 * fract(aGeoD.w * 2.3)) * curlSignT);
          float rLen = max(length(p.yz), 0.14);
          p.yz += (p.yz / rLen) * (satFlareT * (1.80 + 0.58 * fract(aGeoD.w * 5.3)));
        }
        return p;
      }

      void main() {
        vUv = uv;
        vHueSpan = aGeoD.yz;
        vSeed = aGeoD.w;

        float ribDelay = fract(vSeed * 4.3) * 0.15;
        float localUnfurl = clamp((uTailUnfurl - ribDelay) / max(0.01, 1.0 - ribDelay), 0.0, 1.0);
        vLocalUnfurl = localUnfurl;

        float u = clamp(uv.x, 0.0, 1.0);
        float sideSign = uv.y * 2.0 - 1.0;

        float du = 0.014;
        vec3 pCurr = evalThreadPos(u);
        float dCurr = max(0.0, pCurr.x - (uImpactX - 1.15));
        vSplash = smoothstep(0.16, 2.10, dCurr);
        vec3 pNext = evalThreadPos(min(1.0, u + du));
        vec3 pPrev = evalThreadPos(max(0.0, u - du));
        vec3 liveT = normalize(pNext - pPrev + vec3(1e-5, 0.0, 0.0));

        vec4 mvPos = modelViewMatrix * vec4(pCurr, 1.0);
        vec3 tView = (modelViewMatrix * vec4(liveT, 0.0)).xyz;
        float lenXY = length(tView.xy);
        vec2 rawPerp = (lenXY > 0.001) ? (vec2(-tView.y, tView.x) / lenXY) : vec2(0.0, 1.0);
        vec2 fallbackPerp = (rawPerp.y < 0.0) ? vec2(0.0, -1.0) : vec2(0.0, 1.0);
        vec2 blendedPerp = mix(fallbackPerp, rawPerp, smoothstep(0.04, 0.16, lenXY));
        float bLen = length(blendedPerp);
        vec2 safePerp = (bLen > 1e-4) ? (blendedPerp / bLen) : vec2(1.0, 0.0);

        float taper = smoothstep(0.0, 0.12, u) * (1.0 - 0.65 * smoothstep(0.74, 1.0, u));
        float viewDist = max(1.0, -mvPos.z);
        float hw = max(aGeoC.y * (0.45 + 0.55 * taper), viewDist * 0.0019);
        mvPos.xy += safePerp * (sideSign * hw);

        gl_Position = projectionMatrix * mvPos;
      }
    `,fragmentShader:`
      ${N}
      uniform float uTime;
      uniform float uWaveSpeed;
      uniform float uIntensity;
      uniform float uSaturation;
      uniform float uSurge;
      uniform float uErosion;
      uniform float uGlobalAlpha;
      uniform vec3 uColCore;
      uniform vec3 uColMagenta;
      uniform vec3 uColGold;
      uniform vec3 uColEmerald;
      uniform vec3 uColCyan;
      uniform vec3 uColViolet;

      varying vec2 vUv;
      varying vec2 vHueSpan;
      varying float vSeed;
      varying float vLocalUnfurl;
      varying float vSplash;

      void main() {
        float u = clamp(vUv.x, 0.0, 1.0);
        float v = clamp(vUv.y, 0.0, 1.0);
        float unfurlMask = smoothstep(u - 0.14, u + 0.04, vLocalUnfurl * 1.15) * smoothstep(0.0, 0.08, vLocalUnfurl);
        if (unfurlMask < 0.005) discard;

        float edgeDist = abs(v - 0.5) * 2.0;
        float coreLine = exp(-(edgeDist * edgeDist) * 5.2);
        float outerContour = exp(-(edgeDist * edgeDist) * 1.9);
        float pulse = 0.80 + 0.22 * sin(u * 11.0 - uTime * uWaveSpeed * 2.8 + vSeed * 12.0);

        float rootWeld = smoothstep(0.0, 0.09, u);
        float tipFeath = 1.0 - smoothstep(0.74, 1.0, u);
        float ribStagger = fract(vSeed * 4.3) * 0.86;
        float erodeActive = smoothstep(0.0, 0.05, uErosion);
        float erodeMask = mix(1.0, 1.0 - smoothstep(0.0, 0.68, uErosion * 1.72 + vSplash * 0.24 * erodeActive - ribStagger - u * 0.14), erodeActive);

        vec3 prism = adjustSaturation(
          sampleSpectrum(mix(vHueSpan.x, vHueSpan.y, u), uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
          uSaturation
        );
        vec3 rimCol = mix(vec3(0.08, 0.025, 0.30), prism * 0.50, 0.32);
        vec3 coreCol = mix(prism, uColCore * 1.18, 0.80);
        vec3 col = mix(rimCol, coreCol, smoothstep(0.28, 0.80, coreLine));

        float alpha = outerContour * rootWeld * tipFeath * unfurlMask * erodeMask * uGlobalAlpha * 0.88;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col * pulse * (1.0 + uSurge * 0.18) * uIntensity, alpha);
      }
    `}),ni=B(`calligraphyLightThreads`,new t.Mesh(ei,ti),ei,ti);ni.renderOrder=23;let ri=k.curtain,ii=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,vertexShader:`
      ${M}
      attribute vec3 aMeta;
      uniform float uTime;
      uniform float uWaveSpeed;
      uniform float uWaveAmp;
      uniform float uTailSpread;
      uniform float uCloseFlow;
      uniform float uErosion;
      uniform float uArrowX;
      uniform float uImpactFollowX;
      varying vec2 vUv;
      varying vec3 vMeta;
      void main() {
        vUv = uv;
        vMeta = aMeta;
        if (uErosion * 1.65 - aMeta.x * 0.42 >= 0.505) {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          return;
        }
        vec3 p = position;
        float u = clamp(uv.x, 0.0, 1.0);
        p.yz *= mix(1.0, uTailSpread + uCloseFlow * 0.10, smoothstep(0.1, 0.9, u));
        p.y += sin(u * 3.2 - uTime * uWaveSpeed * 0.85 + aMeta.y) * 0.24 * u * uWaveAmp;
        p.z += cos(u * 2.8 - uTime * uWaveSpeed * 0.70 + aMeta.y * 1.4) * 0.24 * u * uWaveAmp;
        p.x += uArrowX + uImpactFollowX * 0.52;
        if (uCloseFlow > 0.0005) {
          p.yz = rot2D(p.yz, uCloseFlow * 0.14 * u);
        }
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,fragmentShader:`
      ${N}
      uniform float uTime;
      uniform float uIntensity;
      uniform float uSaturation;
      uniform float uTailUnfurl;
      uniform float uSurge;
      uniform float uErosion;
      uniform float uGlobalAlpha;
      uniform vec3 uColMagenta;
      uniform vec3 uColGold;
      uniform vec3 uColEmerald;
      uniform vec3 uColCyan;
      uniform vec3 uColViolet;
      varying vec2 vUv;
      varying vec3 vMeta;
      void main() {
        float u = clamp(vUv.x, 0.0, 1.0);
        float v = clamp(vUv.y, 0.0, 1.0);
        float unfurl = smoothstep(u - 0.16, u + 0.06, uTailUnfurl * 1.15) * smoothstep(0.0, 0.08, uTailUnfurl);
        float dissolve = 1.0 - smoothstep(0.0, 0.50, uErosion * 1.65 - vMeta.x * 0.42);
        float edgeV = max(0.0, sin(v * 3.14159265));
        float edgeU = smoothstep(0.0, 0.20, u) * (1.0 - smoothstep(0.65, 1.0, u));
        float baseMask = (edgeV * edgeV) * edgeU * unfurl * dissolve * uGlobalAlpha * 0.64;
        if (baseMask < 0.005) discard;

        float vnA = max(vnoise(vec2(v * 18.0 + vMeta.z * 5.0, u * 3.4 - uTime * 1.15)), 0.0);
        float vnB = max(vnoise(vec2(v * 36.0 - vMeta.z * 3.0, u * 5.6 - uTime * 1.85)), 0.0);
        float rayA = vnA * sqrt(sqrt(vnA));
        float rayB = vnB * sqrt(vnB);
        float rays = rayA * 0.68 + rayB * 0.45;
        float shimmer = 0.72 + 0.28 * sin(v * 14.0 + uTime * 3.2 + vMeta.y);
        float a = baseMask * (0.42 + 0.58 * rays) * shimmer;
        if (a < 0.005) discard;

        vec3 colA = mix(uColViolet * 1.12, uColMagenta * 1.05, 0.48 + 0.44 * sin(vMeta.x * 6.28 + u * 2.2 - uTime * 0.85));
        vec3 col = mix(colA, uColCyan * 1.08, smoothstep(0.46, 0.88, rays) * 0.62);
        col = adjustSaturation(col, uSaturation * 1.14);
        gl_FragColor = vec4(col * uIntensity * (1.14 + uSurge * 0.34) * a, a);
      }
    `}),ai=B(`auroraCurtainRays`,new t.Mesh(ri,ii),ri,ii);ai.renderOrder=8;let oi=O.slip,si=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,vertexShader:`
      attribute float aConeId;
      uniform float uArrowX;
      varying vec2 vUv;
      varying float vConeId;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vUv = uv;
        vConeId = aConeId;
        vec3 p = position;
        p.x += uArrowX;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,fragmentShader:`
      ${N}
      uniform float uTime;
      uniform float uIntensity;
      uniform float uSaturation;
      uniform float uHeadForge;
      uniform float uSurge;
      uniform float uHeadShatter;
      uniform float uGlobalAlpha;
      uniform vec3 uColCore;
      uniform vec3 uColMagenta;
      uniform vec3 uColGold;
      uniform vec3 uColEmerald;
      uniform vec3 uColCyan;
      uniform vec3 uColViolet;
      varying vec2 vUv;
      varying float vConeId;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        float u = clamp(vUv.x, 0.0, 1.0);
        // Clear the front faceted crystal arrowhead tip (u < 0.10) so crystal facets stay 100% razor-readable!
        float endFade = smoothstep(0.08, 0.24, u) * (1.0 - smoothstep(0.56, 1.0, u));
        float dissolve = 1.0 - smoothstep(0.0, 0.78, uHeadShatter);
        float mask0 = endFade * smoothstep(0.18, 0.72, uHeadForge) * dissolve * uGlobalAlpha * mix(0.90, 0.70, vConeId);
        if (mask0 < 0.008) discard;

        float v = clamp(vUv.y, 0.0, 1.0);
        float ndv = clamp(abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0);
        float fresnel = safePow(1.0 - ndv, 1.65);

        // Fierce razor-sharp twin aerodynamic Mach bow-shock chevrons trailing cleanly BEHIND the faceted crystal nose!
        float spiralAngle = (v * 4.0 + u * 2.45 - uTime * 3.45 + vConeId * 0.5) * 6.2831853;
        float ribbonBand = smoothstep(0.38, 0.88, 0.5 + 0.5 * sin(spiralAngle));
        float bowChevron = exp(-((u - 0.25) * (u - 0.25)) * 120.0) * 0.44 * (0.35 + 0.65 * fresnel);
        float vAngS = v * 6.2831853;
        float fineFlow = 0.44 + 0.56 * vnoise(vec2(cos(vAngS) * 5.2, sin(vAngS) * 5.2) + vec2(u * 12.5 - uTime * 14.5, vConeId * 3.7));

        float a = clamp((0.28 + 0.72 * fresnel) * (0.20 + 0.80 * ribbonBand) * fineFlow + bowChevron, 0.0, 1.0) * mask0;
        if (a < 0.008) discard;

        vec3 prism = adjustSaturation(
          sampleSpectrum(v + u * 0.62 - uTime * 0.88 + vConeId * 0.35, uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
          uSaturation * 1.34
        );
        vec3 col = mix(prism * 1.20, uColCore * 1.24, clamp(0.28 * (1.0 - u) + 0.34 * ribbonBand + bowChevron * 0.42, 0.0, 0.78));
        gl_FragColor = vec4(col * uIntensity * (1.18 + uSurge * 0.32) * a, a);
      }
    `}),ci=B(`prismSlipstreamCones`,new t.Mesh(oi,si),oi,si);ci.renderOrder=20;let li=O.shock,ui=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,vertexShader:`
      ${M}
      attribute float aRingPhase;
      uniform float uTime;
      uniform float uWaveSpeed;
      uniform float uArrowX;
      varying vec2 vUv;
      varying float vLife;
      varying float vPhase;
      void main() {
        vUv = uv;
        vPhase = aRingPhase;
        float life = fract(uTime * 1.48 * max(0.45, uWaveSpeed) + aRingPhase);
        vLife = life;
        // Razor-sleek swept conical Mach shock-collars peeling off behind the arrowhead (ZERO thick rainbow lamp-shades!)
        float xPos = mix(3.70, -7.60, safePow(life, 0.86)) + uArrowX;
        float rad  = mix(0.62, 4.30, safePow(life, 0.58));
        float thickX = mix(0.42, 0.84, life);
        vec3 p = vec3(position.x * thickX + xPos, position.y * rad, position.z * rad);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,fragmentShader:`
      ${N}
      uniform float uTime;
      uniform float uIntensity;
      uniform float uSaturation;
      uniform float uHeadForge;
      uniform float uSurge;
      uniform float uHeadShatter;
      uniform float uGlobalAlpha;
      uniform vec3 uColCore;
      uniform vec3 uColMagenta;
      uniform vec3 uColGold;
      uniform vec3 uColEmerald;
      uniform vec3 uColCyan;
      uniform vec3 uColViolet;
      varying vec2 vUv;
      varying float vLife;
      varying float vPhase;
      void main() {
        float vy = clamp(vUv.y, 0.0, 1.0);
        // Razor-crisp leading Mach shock lip (vy 0..0.14) with short speed-torn wake (ZERO chunky accordion bands!)
        float leadEdge = smoothstep(0.0, 0.12, vy) * (1.0 - smoothstep(0.16, 0.62, vy));
        float sharpRing = leadEdge;

        float lifeEnv = smoothstep(0.0, 0.08, vLife) * (1.0 - smoothstep(0.36, 0.94, vLife));
        // Jagged speed-torn conical Mach-collar arcs with fierce anime contrast!
        float arcBreak = smoothstep(0.28, 0.74, 0.5 + 0.5 * sin(vUv.x * 12.56637 + vPhase * 18.85 - uTime * 6.5));
        float teeth = smoothstep(0.20, 0.74, 0.5 + 0.5 * sin(vUv.x * 43.9823 - uTime * 12.5 + vPhase * 12.56));
        float seg = arcBreak * (0.42 + 0.58 * teeth);
        float dissolve = 1.0 - smoothstep(0.0, 0.75, uHeadShatter);
        float a = sharpRing * lifeEnv * seg * smoothstep(0.30, 0.85, uHeadForge) * dissolve * uGlobalAlpha * (0.86 + uSurge * 0.14);
        if (a < 0.01) discard;

        vec3 prism = adjustSaturation(
          sampleSpectrum(vUv.x + vPhase + vLife * 0.55 - uTime * 0.55, uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
          uSaturation * 1.38
        );
        vec3 chromaInk = mix(vec3(0.055, 0.014, 0.28), prism * 0.55, 0.42);
        float hotLead = (1.0 - smoothstep(0.08, 0.42, vy)) * (1.0 - vLife * 0.45);
        vec3 hotEdge = mix(prism * 1.20, uColCore * 1.26, clamp(hotLead * 0.72, 0.0, 0.78));
        vec3 col = mix(chromaInk, hotEdge, smoothstep(0.16, 0.62, sharpRing));
        gl_FragColor = vec4(col * uIntensity, a);
      }
    `}),di=B(`chromaticShockRings`,new t.Mesh(li,ui),li,ui);di.renderOrder=24;let ea=k.hollowStar,ta=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,vertexShader:`
      ${M}
      attribute vec3 aAnchor;
      attribute vec4 aMeta;
      uniform float uTime;
      uniform float uWaveSpeed;
      uniform float uWaveAmp;
      uniform float uTailSpread;
      uniform float uDensity;
      uniform float uStarIntensity;
      uniform float uTailUnfurl;
      uniform float uCloseFlow;
      uniform float uFinaleBurst;
      uniform float uArrowX;
      uniform float uImpactX;
      uniform float uImpactFollowX;

      varying vec2 vUv;
      varying float vPhase;
      varying float vVis;

      void main() {
        vUv = uv;
        vPhase = aMeta.z;
        float rankVis = step(aMeta.w, max(0.15, uDensity));

        float drift = fract(aAnchor.x + uTime * 0.125 * uWaveSpeed);
        float x = mix(1.85, -9.20, drift);
        float along = clamp((1.9 - x) / 11.1, 0.0, 1.0);
        float unfurlBound = smoothstep(along - 0.08, along + 0.06, uTailUnfurl * 1.08) * smoothstep(0.0, 0.08, uTailUnfurl);

        // Smooth outward & upward zero-G float + live arrow momentum follow-through!
        float burstExp = 1.0 + uCloseFlow * 0.30;
        float r = aAnchor.y * mix(0.42, 1.05, along) * mix(1.0, uTailSpread, along * 0.72) * burstExp;
        float az = aAnchor.z + sin(uTime * 0.38 * uWaveSpeed + aMeta.z) * 0.16 * uWaveAmp + uCloseFlow * 0.35;

        float xRaw = x + uArrowX + uImpactFollowX * 0.78 + uCloseFlow * 0.32 * sin(aMeta.z);
        float dImpS = max(0.0, xRaw - (uImpactX - 1.10 + (aMeta.w - 0.5) * 1.60));
        float overS = (dImpS * dImpS) / (dImpS + 2.15);
        float satS = overS / (1.0 + overS * 0.26);
        float rSplash = r + satS * 1.08;
        vec3 center = vec3(
          xRaw - overS * 0.52,
          max(-6.8, rSplash * cos(az) + sin(uTime * 0.78 * uWaveSpeed + aMeta.z) * 0.22 * uWaveAmp * along + uCloseFlow * 0.08 - (uFinaleBurst * uFinaleBurst) * 0.75),
          rSplash * sin(az) + cos(uTime * 0.65 * uWaveSpeed + aMeta.z * 1.3) * 0.22 * uWaveAmp * along
        );

        float personalEnd = 0.64 + fract(aMeta.w * 3.17) * 0.36;
        float pFade = 1.0 - smoothstep(personalEnd - 0.28, personalEnd, uFinaleBurst);

        float driftEnv = smoothstep(0.0, 0.14, drift) * (1.0 - smoothstep(0.82, 1.0, drift));
        float twinkle = 0.86 + 0.14 * sin(uTime * 2.4 + aMeta.z * 3.1);
        float sc = aMeta.x * twinkle * rankVis * driftEnv * unfurlBound;
        vVis = rankVis * driftEnv * unfurlBound * pFade * clamp(uStarIntensity, 0.0, 2.0);

        float ang = aMeta.z + uTime * aMeta.y + uCloseFlow * 0.75;
        float ca = cos(ang), sa = sin(ang);
        vec2 quad = vec2(position.x * ca - position.y * sa, position.x * sa + position.y * ca) * sc;

        vec4 mvCenter = modelViewMatrix * vec4(center, 1.0);
        mvCenter.xy += quad;
        gl_Position = projectionMatrix * mvCenter;
      }
    `,fragmentShader:`
      ${N}
      uniform float uTime;
      uniform float uIntensity;
      uniform float uGlobalAlpha;
      uniform vec3 uColCore;
      uniform vec3 uColMagenta;
      uniform vec3 uColGold;
      uniform vec3 uColEmerald;
      uniform vec3 uColCyan;
      uniform vec3 uColViolet;

      varying vec2 vUv;
      varying float vPhase;
      varying float vVis;

      float sdStar5(vec2 p, float r, float rf) {
        const vec2 k1 = vec2(0.809016994375, -0.587785252292);
        const vec2 k2 = vec2(-k1.x, k1.y);
        p.x = abs(p.x);
        p -= 2.0 * max(dot(k1, p), 0.0) * k1;
        p -= 2.0 * max(dot(k2, p), 0.0) * k2;
        p.x = abs(p.x);
        p.y -= r;
        vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0.0, 1.0);
        float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
        return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
      }

      void main() {
        if (vVis < 0.01) discard;
        vec2 p = (vUv - 0.5) * 2.0;
        p.x *= 1.0 + 0.06 * sin(vPhase * 5.0);
        p.y *= 1.0 - 0.06 * cos(vPhase * 3.0);
        float wobble = 0.018 * sin(atan(p.y, p.x + 1e-5) * 3.0 + vPhase * 4.0);
        float d = sdStar5(p, 0.70, 0.44) + wobble;
        float ad = abs(d);

        float innerWhite = 1.0 - smoothstep(0.028, 0.072, ad);
        float outerOutline = 1.0 - smoothstep(0.082, 0.175, ad);
        float a = clamp(outerOutline * 0.86 + innerWhite * 0.14, 0.0, 1.0) * min(1.0, vVis) * uGlobalAlpha;
        if (a < 0.01) discard;

        vec3 tint = sampleSpectrum(fract(vPhase * 0.37), uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet);
        vec3 darkRim = mix(vec3(0.08, 0.025, 0.30), tint * 0.44, 0.30);
        vec3 whiteStroke = mix(tint, uColCore * 1.22, 0.86);
        vec3 col = mix(darkRim, whiteStroke, smoothstep(0.24, 0.82, innerWhite));
        gl_FragColor = vec4(col * uIntensity, a);
      }
    `}),na=B(`hollowOutlineStars`,new t.Mesh(ea,ta),ea,ta);na.renderOrder=28;let ra=k.spark,ia=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,vertexShader:`
      ${M}
      attribute vec3 aAnchor;
      attribute vec4 aMeta;
      uniform float uTime;
      uniform float uWaveSpeed;
      uniform float uTailSpread;
      uniform float uDensity;
      uniform float uStarIntensity;
      uniform float uTailUnfurl;
      uniform float uCloseFlow;
      uniform float uFinaleBurst;
      uniform float uArrowX;
      uniform float uImpactX;
      uniform float uImpactFollowX;

      varying vec2 vUv;
      varying float vPhase;
      varying float vVis;

      void main() {
        vUv = uv;
        vPhase = aMeta.z;
        float rankVis = step(aMeta.w, max(0.15, uDensity));

        float drift = fract(aAnchor.x + uTime * 0.185 * uWaveSpeed);
        float x = mix(3.15, -9.30, drift);
        float along = clamp((3.2 - x) / 12.5, 0.0, 1.0);
        float unfurlBound = smoothstep(along - 0.10, along + 0.06, uTailUnfurl * 1.12) * smoothstep(0.0, 0.08, uTailUnfurl);

        float r = aAnchor.y * mix(0.32, 1.05, along) * mix(1.0, uTailSpread, along * 0.72) * (1.0 + uCloseFlow * 0.32);
        float az = aAnchor.z + uTime * 0.09 * uWaveSpeed + uCloseFlow * 0.44;
        float xRawSp = x + uArrowX + uImpactFollowX * 0.80;
        float dImpSp = max(0.0, xRawSp - (uImpactX - 1.10 + (aMeta.w - 0.5) * 1.60));
        float overSp = (dImpSp * dImpSp) / (dImpSp + 2.15);
        float satSp = overSp / (1.0 + overSp * 0.26);
        float rSp = r + satSp * 1.10;
        vec3 center = vec3(xRawSp - overSp * 0.52, rSp * cos(az) + uCloseFlow * 0.08 - (uFinaleBurst * uFinaleBurst) * 0.95, rSp * sin(az));

        float personalEnd = 0.60 + fract(aMeta.w * 4.71) * 0.40;
        float pFade = 1.0 - smoothstep(personalEnd - 0.28, personalEnd, uFinaleBurst);

        float twk = safePow(0.5 + 0.5 * sin(uTime * aMeta.y + aMeta.z * 5.0), 2.0);
        float env = smoothstep(0.0, 0.12, drift) * (1.0 - smoothstep(0.84, 1.0, drift));
        float sc = aMeta.x * (0.56 + 0.64 * twk) * rankVis * env * unfurlBound;
        vVis = rankVis * env * unfurlBound * pFade * (0.40 + 0.72 * twk) * clamp(uStarIntensity, 0.0, 2.0);

        vec4 mvCenter = modelViewMatrix * vec4(center, 1.0);
        mvCenter.xy += position.xy * sc;
        gl_Position = projectionMatrix * mvCenter;
      }
    `,fragmentShader:`
      ${N}
      uniform float uIntensity;
      uniform float uGlobalAlpha;
      uniform vec3 uColCore;
      uniform vec3 uColMagenta;
      uniform vec3 uColGold;
      uniform vec3 uColEmerald;
      uniform vec3 uColCyan;
      uniform vec3 uColViolet;
      varying vec2 vUv;
      varying float vPhase;
      varying float vVis;
      void main() {
        if (vVis < 0.01) discard;
        vec2 p = abs(vUv - 0.5) * 2.0;
        float crossH = exp(-p.y * 15.0) * max(0.0, 1.0 - p.x);
        float crossV = exp(-p.x * 15.0) * max(0.0, 1.0 - p.y);
        float centerDot = exp(-dot(p, p) * 18.0);
        float star = clamp((crossH + crossV) * 0.95 + centerDot * 1.15, 0.0, 1.2);
        float a = clamp(star, 0.0, 1.0) * vVis * uGlobalAlpha;
        if (a < 0.01) discard;
        vec3 tint = sampleSpectrum(fract(vPhase * 0.53), uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet);
        vec3 col = mix(tint, uColCore * 1.24, smoothstep(0.22, 0.78, star));
        gl_FragColor = vec4(col * uIntensity * a, a);
      }
    `}),aa=B(`fourPointSparkleStars`,new t.Mesh(ra,ia),ra,ia);aa.renderOrder=27;let oa=k.mote,sa=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,vertexShader:`
      ${M}
      attribute vec4 aSeed;
      attribute vec3 aMisc;
      uniform float uTime;
      uniform float uWaveSpeed;
      uniform float uWaveAmp;
      uniform float uTailSpread;
      uniform float uDensity;
      uniform float uTailUnfurl;
      uniform float uCloseFlow;
      uniform float uFinaleBurst;
      uniform float uArrowX;
      uniform float uImpactX;
      uniform float uImpactFollowX;

      varying vec2 vUv;
      varying float vHue;
      varying float vVis;
      varying float vWaistPure;

      void main() {
        vUv = uv;
        vHue = aMisc.x;
        float rankVis = step(aSeed.w, max(0.20, uDensity));

        float life = fract(aMisc.z * 0.15915 + uTime * aSeed.z * 2.45 * uWaveSpeed);
        float x = mix(2.70, -9.50, life);
        float along = clamp((2.7 - x) / 12.2, 0.0, 1.0);
        float unfurlBound = smoothstep(along - 0.10, along + 0.06, uTailUnfurl * 1.10) * smoothstep(0.0, 0.08, uTailUnfurl);

        float waistZone = smoothstep(-1.35, -0.15, x);
        vWaistPure = waistZone * (1.0 - smoothstep(0.0, 0.25, uFinaleBurst));

        float flare = safePow(life, 0.85) * aSeed.y * uTailSpread * (1.0 + uCloseFlow * 0.32);
        float az = aSeed.x + life * 2.05 + sin(uTime * 0.80 * uWaveSpeed + aMisc.z) * 0.24 * uWaveAmp + uCloseFlow * 0.58;
        float xRawM = x + uArrowX + uImpactFollowX * 0.82;
        float dImpM = max(0.0, xRawM - (uImpactX - 1.10 + (aSeed.w - 0.5) * 1.60));
        float overM = (dImpM * dImpM) / (dImpM + 2.15);
        float satM = overM / (1.0 + overM * 0.26);
        float flareM = flare + satM * 1.12;
        vec3 center = vec3(
          xRawM - overM * 0.52,
          flareM * cos(az) + sin(life * 4.8 - uTime * 1.30 * uWaveSpeed + aMisc.z) * 0.26 * life * uWaveAmp + uCloseFlow * 0.08 - (uFinaleBurst * uFinaleBurst) * 1.25,
          flareM * sin(az) + cos(life * 4.2 - uTime * 1.02 * uWaveSpeed + aMisc.z) * 0.26 * life * uWaveAmp
        );

        float personalEnd = 0.62 + fract(aSeed.w * 5.13) * 0.38;
        float pFade = 1.0 - smoothstep(personalEnd - 0.28, personalEnd, uFinaleBurst);

        float env = smoothstep(0.0, 0.10, life) * (1.0 - smoothstep(0.75, 1.0, life));
        float waistScale = mix(1.0, 0.42, vWaistPure);
        float sc = aMisc.y * waistScale * (0.80 + 0.30 * sin(uTime * 3.4 + aMisc.z)) * rankVis * env * unfurlBound;
        vVis = rankVis * env * unfurlBound * pFade * mix(1.0, 0.58, vWaistPure);

        vec4 mvCenter = modelViewMatrix * vec4(center, 1.0);
        mvCenter.xy += vec2(position.x * sc * 3.60, position.y * sc * 1.15);
        gl_Position = projectionMatrix * mvCenter;
      }
    `,fragmentShader:`
      ${N}
      uniform float uIntensity;
      uniform float uSaturation;
      uniform float uGlobalAlpha;
      uniform vec3 uColCore;
      uniform vec3 uColMagenta;
      uniform vec3 uColGold;
      uniform vec3 uColEmerald;
      uniform vec3 uColCyan;
      uniform vec3 uColViolet;
      varying vec2 vUv;
      varying float vHue;
      varying float vVis;
      varying float vWaistPure;
      void main() {
        if (vVis < 0.01) discard;
        vec2 p = (vUv - 0.5) * 2.0;
        float d = length(p);
        float dotShape = smoothstep(1.0, 0.12, d);
        float a = dotShape * vVis * uGlobalAlpha * 0.90;
        if (a < 0.008) discard;
        vec3 prism = adjustSaturation(
          sampleSpectrum(vHue, uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
          uSaturation
        );
        vec3 waistTint = mix(uColCyan, uColCore, 0.72);
        vec3 baseCol = mix(prism, waistTint, vWaistPure * 0.85);
        vec3 col = mix(baseCol, uColCore, smoothstep(0.55, 0.95, dotShape) * 0.52);
        gl_FragColor = vec4(col * uIntensity * 1.12 * a, a);
      }
    `}),ca=B(`prismaticStardustMotes`,new t.Mesh(oa,sa),oa,sa);ca.renderOrder=26;let la=k.stipple,ua=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,vertexShader:`
      ${M}
      attribute vec2 aHueSpan;
      attribute vec4 aWaveMeta;
      attribute vec3 aWaveDirA;
      attribute vec3 aWaveDirB;
      attribute vec3 aSpreadVec;

      uniform float uTime;
      uniform float uWaveSpeed;
      uniform float uWaveAmp;
      uniform float uTailSpread;
      uniform float uCloseFlow;
      uniform float uArrowX;
      uniform float uImpactX;
      uniform float uImpactFollowX;

      varying vec2 vUv;
      varying vec2 vHueSpan;
      varying float vSeed;

      void main() {
        vUv = uv;
        vHueSpan = aHueSpan;
        vSeed = aWaveMeta.w;

        float u = clamp(uv.x, 0.0, 1.0);
        vec3 p = position;
        p.yz += aSpreadVec.yz * ((uTailSpread - 1.0) * smoothstep(0.08, 0.95, u) + uCloseFlow * 0.10 * safePow(u, 0.85));

        float tWave = uTime * uWaveSpeed - 0.32;
        float env = safePow(smoothstep(0.0, 0.95, u), 1.25);
        float w1 = sin(u * aWaveMeta.y * 3.9 - tWave * 1.38 + aWaveMeta.x);
        float w3 = cos(u * aWaveMeta.y * 3.3 - tWave * 1.04 + aWaveMeta.x * 2.1);
        p.yz += (aWaveDirA.yz * w1 * 0.42 + aWaveDirB.yz * w3 * 0.34) * aWaveMeta.z * uWaveAmp * env;

        p.x += uArrowX + uImpactFollowX;
        if (uCloseFlow > 0.0005) {
          p.yz = rot2D(p.yz, uCloseFlow * (0.08 + u * 0.15));
          p.y += uCloseFlow * 0.16 * u;
        }
        float ribStopA = uImpactX - 1.90 + (vSeed - 0.5) * 3.80;
        float dImpA = max(0.0, p.x - ribStopA);
        float overImpA = (dImpA * dImpA) / (dImpA + 2.80);
        float satA = overImpA / (1.0 + overImpA * 0.24);
        if (overImpA > 0.0) {
          p.x -= overImpA * mix(0.24, 0.08, fract(vSeed * 3.71));
          float rLen = max(length(p.yz), 0.14);
          p.yz += (p.yz / rLen) * (satA * (1.28 + 0.36 * fract(vSeed * 5.3)));
        }
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,fragmentShader:`
      ${N}
      uniform float uTime;
      uniform float uWaveSpeed;
      uniform float uIntensity;
      uniform float uSaturation;
      uniform float uTailUnfurl;
      uniform float uSurge;
      uniform float uErosion;
      uniform float uGlobalAlpha;
      uniform vec3 uColMagenta;
      uniform vec3 uColGold;
      uniform vec3 uColEmerald;
      uniform vec3 uColCyan;
      uniform vec3 uColViolet;
      varying vec2 vUv;
      varying vec2 vHueSpan;
      varying float vSeed;
      void main() {
        float u = clamp(vUv.x, 0.0, 1.0);
        float v = clamp(vUv.y, 0.0, 1.0);
        float unfurl = smoothstep(u - 0.08, u + 0.10, max(0.0, uTailUnfurl - 0.16) * 1.30) * smoothstep(0.16, 0.26, uTailUnfurl);
        float edgeV = max(0.0, sin(v * 3.14159265));
        float edgeU = smoothstep(0.08, 0.30, u) * (1.0 - smoothstep(0.68, 1.0, u));
        float dissolve = 1.0 - smoothstep(0.0, 0.46, uErosion * 1.35 - vSeed * 0.48);
        float baseMask = (edgeV * edgeV) * edgeU * unfurl * dissolve * uGlobalAlpha * (0.34 + uSurge * 0.14);
        if (baseMask < 0.006) discard;

        float verticalStreaks = safePow(vnoise(vec2(u * 14.0 - uTime * uWaveSpeed * 0.55 + vSeed * 9.0, v * 42.0)), 1.65);
        float silkGlaze = fbm(vec2(u * 4.0 - uTime * 0.25 + vSeed * 5.0, v * 6.0));
        float sheen = smoothstep(0.24, 0.84, verticalStreaks * 0.70 + silkGlaze * 0.45);
        float a = sheen * baseMask;
        if (a < 0.006) discard;

        vec3 prism = adjustSaturation(
          sampleSpectrum(mix(vHueSpan.x, vHueSpan.y, u), uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
          uSaturation * 1.12
        );
        gl_FragColor = vec4(prism * uIntensity * a, a);
      }
    `}),da=B(`chromaticBrushAura`,new t.Mesh(la,ua),la,ua);da.renderOrder=11;let eo=k.petal,to=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,vertexShader:`
      ${M}
      attribute vec4 aAnchor;
      attribute vec4 aMeta;
      uniform float uTime;
      uniform float uWaveSpeed;
      uniform float uWaveAmp;
      uniform float uTailSpread;
      uniform float uDensity;
      uniform float uTailUnfurl;
      uniform float uCloseFlow;
      uniform float uFinaleBurst;
      uniform float uArrowX;
      uniform float uImpactX;
      uniform float uImpactFollowX;

      varying vec2 vUv;
      varying float vHue;
      varying float vVis;

      void main() {
        vUv = uv;
        vHue = aMeta.x;
        float rankVis = step(aAnchor.w, max(0.20, uDensity));

        float life = fract(aMeta.w * 0.15915 + uTime * aAnchor.z * uWaveSpeed);
        float x = mix(-1.40, -9.90, life) + uArrowX + uImpactFollowX * 0.85 + uCloseFlow * (0.72 * cos(aMeta.w * 3.0));
        float along = clamp((-1.0 - mix(-1.40, -9.90, life)) / 9.0, 0.0, 1.0);
        float unfurlBound = smoothstep(along - 0.10, along + 0.08, max(0.0, uTailUnfurl - 0.10) * 1.15) * smoothstep(0.10, 0.20, uTailUnfurl);

        // Smooth outward zero-G feather drift + impact barrier splash!
        float burstFan = 1.0 + uCloseFlow * 0.45;
        float flare = (0.72 + safePow(life, 0.80) * aAnchor.y) * uTailSpread * burstFan;
        float az = aAnchor.x + life * 1.25 + sin(uTime * 0.70 * uWaveSpeed + aMeta.w) * 0.28 * uWaveAmp + uCloseFlow * 0.82;

        float dImpP = max(0.0, x - (uImpactX - 1.10 + (aAnchor.w - 0.5) * 1.60));
        float overP = (dImpP * dImpP) / (dImpP + 2.15);
        float satP = overP / (1.0 + overP * 0.26);
        float flareP = flare + satP * 1.14;
        vec3 center = vec3(
          x - overP * 0.52,
          max(-6.8, flareP * cos(az) + sin(life * 4.4 - uTime * 1.18 * uWaveSpeed + aMeta.w) * 0.34 * uWaveAmp + uCloseFlow * 0.12 - (uFinaleBurst * uFinaleBurst) * 1.65),
          flareP * sin(az) + cos(life * 3.9 - uTime * 0.92 * uWaveSpeed + aMeta.w) * 0.34 * uWaveAmp
        );

        float personalEnd = 0.64 + fract(aAnchor.w * 3.73) * 0.34;
        float pFade = 1.0 - smoothstep(personalEnd - 0.28, personalEnd, uFinaleBurst);

        float env = smoothstep(0.0, 0.14, life) * (1.0 - smoothstep(0.72, 1.0, life));
        float burstReveal = mix(env, 1.0, smoothstep(0.05, 0.50, uFinaleBurst) * 0.30);
        float flutter = 0.58 + 0.42 * abs(cos(uTime * aMeta.z * 1.4 + aMeta.w));
        float sc = aMeta.y * rankVis * burstReveal * unfurlBound;
        vVis = rankVis * burstReveal * unfurlBound * pFade;

        float ang = aMeta.w + uTime * aMeta.z + uCloseFlow * 1.15;
        float ca = cos(ang), sa = sin(ang);
        vec2 p2 = vec2(position.x * 1.85, position.y * 0.72 * flutter) * sc;
        vec2 rot2 = vec2(p2.x * ca - p2.y * sa, p2.x * sa + p2.y * ca);

        vec4 mvCenter = modelViewMatrix * vec4(center, 1.0);
        mvCenter.xy += rot2;
        gl_Position = projectionMatrix * mvCenter;
      }
    `,fragmentShader:`
      ${N}
      uniform float uIntensity;
      uniform float uSaturation;
      uniform float uGlobalAlpha;
      uniform vec3 uColCore;
      uniform vec3 uColMagenta;
      uniform vec3 uColGold;
      uniform vec3 uColEmerald;
      uniform vec3 uColCyan;
      uniform vec3 uColViolet;
      varying vec2 vUv;
      varying float vHue;
      varying float vVis;
      void main() {
        if (vVis < 0.01) discard;
        vec2 p = (vUv - 0.5) * 2.0;
        float curveY = p.y - 0.24 * (1.0 - p.x * p.x);
        float d = length(vec2(p.x * 0.95, curveY * 1.95));
        float shape = 1.0 - smoothstep(0.68, 0.96, d);
        float inner = 1.0 - smoothstep(0.32, 0.72, d);

        float a = shape * vVis * uGlobalAlpha * 0.94;
        if (a < 0.01) discard;

        vec3 prism = adjustSaturation(
          sampleSpectrum(vHue, uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
          uSaturation
        );
        vec3 darkEdge = mix(vec3(0.11, 0.035, 0.30), prism * 0.42, 0.45);
        vec3 col = mix(darkEdge, mix(prism, uColCore, 0.24 * inner), smoothstep(0.15, 0.75, inner));
        gl_FragColor = vec4(col * uIntensity, a);
      }
    `}),no=B(`prismaticPetalPlumes`,new t.Mesh(eo,to),eo,to);no.renderOrder=25;let ro=O.astrolabe,io=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,extensions:{derivatives:!0},vertexShader:`
      ${M}
      attribute vec2 aRingMeta; // ringIdx 0..2, isTick
      uniform float uAstrolabeScale;
      uniform float uAstrolabeSpin;
      uniform float uAstrolabeX;
      varying vec2 vUv;
      varying vec2 vMeta;
      void main() {
        vUv = uv;
        vMeta = aRingMeta;
        float pivotX = mix(2.52, mix(2.40, 2.26, step(1.5, aRingMeta.x)), step(0.5, aRingMeta.x));
        vec3 local = position - vec3(pivotX, 0.0, 0.0);
        // Alternating counter-rotating gyroscopic spin anchored cleanly to the Bow Sight Gate!
        float dir = (mod(aRingMeta.x, 2.0) < 0.5) ? 1.0 : -1.0;
        float ang = uAstrolabeSpin * dir * (1.20 - aRingMeta.x * 0.20);
        local.yz = rot2D(local.yz, ang);
        float sc = uAstrolabeScale * (1.0 + aRingMeta.x * 0.03);
        vec3 p = vec3(uAstrolabeX + (pivotX - 2.40) * 0.7, 0.0, 0.0) + local * sc;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,fragmentShader:`
      ${N}
      uniform float uTime;
      uniform float uIntensity;
      uniform float uSaturation;
      uniform float uAstrolabeVis;
      uniform float uGlobalAlpha;
      uniform vec3 uColCore;
      uniform vec3 uColMagenta;
      uniform vec3 uColGold;
      uniform vec3 uColEmerald;
      uniform vec3 uColCyan;
      uniform vec3 uColViolet;
      varying vec2 vUv;
      varying vec2 vMeta;
      void main() {
        if (uAstrolabeVis < 0.008) discard;
        float hue = fract(vUv.x + vMeta.x * 0.33 - uTime * 0.25);
        vec3 prism = adjustSaturation(
          sampleSpectrum(hue, uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
          uSaturation
        );

        if (vMeta.y > 0.5) {
          // Sculpted celestial diamond star-pointers
          vec2 p = abs(vUv - 0.5) * 2.0;
          float d = p.x + p.y;
          float shape = 1.0 - smoothstep(0.75, 1.0, d);
          float a = shape * uAstrolabeVis * uGlobalAlpha * 0.94;
          if (a < 0.01) discard;
          float core = 1.0 - smoothstep(0.25, 0.68, d);
          vec3 rimDark = mix(vec3(0.14, 0.05, 0.42), prism * 0.55, 0.45);
          vec3 col = mix(rimDark, mix(prism, uColCore * 1.20, 0.65), core);
          gl_FragColor = vec4(col * uIntensity, a);
          return;
        }

        // Screen-space fwidth()-antialiased calligraphic arc-rings + 8 clean compass ticks (WebGL 1+2 safe!)
        float crossDist = abs(clamp(vUv.y, 0.0, 1.0) - 0.5) * 2.0;
        #if defined(GL_OES_standard_derivatives) || __VERSION__ >= 300
        float fw = max(fwidth(crossDist), 0.06);
        #else
        float fw = 0.08;
        #endif
        float mainLine = 1.0 - smoothstep(0.16, 0.16 + fw * 2.2, crossDist);
        float td = abs(crossDist - 0.62);
        float twinLine = (1.0 - smoothstep(0.08, 0.08 + fw * 1.8, td)) * 0.58;
        float outerContour = exp(-(crossDist * crossDist) * 2.4);

        // 8 crisp celestial compass tick notches (aliasing-free!)
        float ticks = smoothstep(0.74, 0.94, sin(vUv.x * 50.2655)) * smoothstep(0.24, 0.80, crossDist);
        // Sculpted open calligraphic breaks on outer ring
        float arcGap = mix(1.0, smoothstep(0.12, 0.34, 0.5 + 0.5 * sin(vUv.x * 25.1327 + vMeta.x * 2.1)), step(0.5, vMeta.x) * 0.62);

        float bright = clamp(mainLine + twinLine + ticks * 0.55, 0.0, 1.0);
        vec3 rimDark = mix(vec3(0.10, 0.03, 0.34), prism * 0.50, 0.42);
        vec3 col = mix(rimDark, mix(prism, uColCore * 1.18, 0.58), smoothstep(0.18, 0.82, bright));
        float a = clamp(outerContour * 0.68 + bright * 0.32, 0.0, 1.0) * arcGap * uAstrolabeVis * uGlobalAlpha * 0.90;
        if (a < 0.01) discard;
        gl_FragColor = vec4(col * uIntensity, a);
      }
    `}),ao=B(`summonAstrolabeRings`,new t.Mesh(ro,io),ro,io,L);ao.renderOrder=24;let oo=O.comet,so=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,vertexShader:`
      ${M}
      attribute vec4 aCometMeta; // cometIdx, hue, az0, spiralSign
      uniform float uCometProg;
      uniform float uCometMode; // 0 = Bow charge/launch streams, 1 = Impact outward ricochets
      uniform float uTailSpread;
      uniform float uBowDriftX;
      uniform float uChargeTargetX;
      uniform float uImpactX;

      varying vec2 vUv;
      varying float vHue;

      vec3 evalCometPos(float u) {
        float cIdx = aCometMeta.x;
        float az0  = aCometMeta.z;
        float sgn  = aCometMeta.w;
        float pHead = clamp(uCometProg, 0.02, 1.0);

        if (uCometMode < 0.5) {
          // ACT I OVERCHARGE BOW DRAW: 7 blazing rainbow energy-river comets SIPHON INWARD from r=6.2u -> arrowhead core!
          float tailStart = max(0.0, pHead - 0.52);
          float pTime = mix(pHead, tailStart, u);
          float inv = 1.0 - pTime;
          float r = 0.22 + safePow(inv, 1.15) * 5.95;
          float theta = az0 + sgn * (pTime * 5.20);
          float startX = mix(-5.8, 3.6, fract(cIdx * 0.43 + 0.15));
          float x = mix(startX, uChargeTargetX, safePow(pTime, 0.85)) + uBowDriftX * 0.55;
          return vec3(x, r * cos(theta), r * sin(theta));
        } else {
          // ACT III SUPERNOVA IMPACT RICOCHET (graceful sweeping shooting-star arcs -> ZERO coiled vertical bed-springs!)
          float tailStart = max(0.0, pHead - 0.38);
          float pTime = mix(pHead, tailStart, u);
          float r = 0.28 + pTime * 5.85 * min(uTailSpread, 1.04);
          float theta = az0 + sgn * (pTime * 2.35 + pTime * pTime * 0.55);
          float relEndX = mix(-6.6, 6.8, fract(cIdx * 0.37 + 0.22));
          float x = relEndX * pTime;
          float buoyY = pTime * 0.42;
          return vec3(x, r * cos(theta) + buoyY, r * sin(theta));
        }
      }

      void main() {
        vUv = uv;
        vHue = aCometMeta.y;
        float u = clamp(uv.x, 0.0, 1.0);
        float sideSign = uv.y * 2.0 - 1.0;

        float du = 0.018;
        vec3 pCurr = evalCometPos(u);
        vec3 pNext = evalCometPos(min(1.0, u + du));
        vec3 pPrev = evalCometPos(max(0.0, u - du));
        vec3 liveT = normalize(pNext - pPrev + vec3(1e-5, 0.0, 0.0));

        vec4 mvPos = modelViewMatrix * vec4(pCurr, 1.0);
        vec3 tView = (modelViewMatrix * vec4(liveT, 0.0)).xyz;
        float lenXY = length(tView.xy);
        vec2 rawPerp = (lenXY > 0.001) ? (vec2(-tView.y, tView.x) / lenXY) : vec2(0.0, 1.0);
        vec2 fallbackPerp = (rawPerp.y < 0.0) ? vec2(0.0, -1.0) : vec2(0.0, 1.0);
        vec2 blendedPerp = mix(fallbackPerp, rawPerp, smoothstep(0.04, 0.16, lenXY));
        float bLen = length(blendedPerp);
        vec2 safePerp = (bLen > 1e-4) ? (blendedPerp / bLen) : vec2(1.0, 0.0);

        // Sleek blazing shooting-star comet head -> dramatic glowing silk whip-tail (extra lush during Act I draw convergence!)
        float modeBoost = mix(1.32, 1.0, uCometMode);
        float headBulb = 0.32 * modeBoost * safePow(smoothstep(0.0, 0.10, u), 0.62) * safePow(max(0.0, 1.0 - u), 0.95);
        float hw = max(headBulb, 0.024);
        mvPos.xy += safePerp * (sideSign * hw);

        gl_Position = projectionMatrix * mvPos;
      }
    `,fragmentShader:`
      ${N}
      uniform float uTime;
      uniform float uIntensity;
      uniform float uSaturation;
      uniform float uCometVis;
      uniform float uGlobalAlpha;
      uniform vec3 uColCore;
      uniform vec3 uColMagenta;
      uniform vec3 uColGold;
      uniform vec3 uColEmerald;
      uniform vec3 uColCyan;
      uniform vec3 uColViolet;

      varying vec2 vUv;
      varying float vHue;

      void main() {
        if (uCometVis < 0.008) discard;
        float u = clamp(vUv.x, 0.0, 1.0);
        float v = clamp(vUv.y, 0.0, 1.0);
        float edgeDist = abs(v - 0.5) * 2.0;

        float brush = fbm(vec2(u * 8.0 - uTime * 3.5 + vHue * 9.0, v * 7.0));
        float core = exp(-(edgeDist * edgeDist) * 7.2);
        float halo = exp(-(edgeDist * edgeDist) * 2.2) * (0.72 + 0.28 * brush);
        float tailFade = smoothstep(0.0, 0.04, u) * safePow(max(0.0, 1.0 - u), 1.18);
        float a = clamp(core * 0.72 + halo * 0.46, 0.0, 1.0) * tailFade * uCometVis * uGlobalAlpha * 0.92;
        if (a < 0.008) discard;

        vec3 prism = adjustSaturation(
          sampleSpectrum(vHue + u * 0.14, uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
          uSaturation * 1.32
        );
        float headHot = 1.0 - smoothstep(0.0, 0.22, u);
        vec3 col = mix(prism * 1.05, uColCore * 1.26, clamp(headHot * 0.85 + core * 0.45, 0.0, 1.0));
        gl_FragColor = vec4(col * uIntensity * a, a);
      }
    `}),U=B(`summonCometOrbits`,new t.Mesh(oo,so),oo,so,L);U.renderOrder=25;let co=O.aperture,lo=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,extensions:{derivatives:!0},vertexShader:`
      ${M}
      attribute float aPlaneId;
      uniform float uApertureProg;
      uniform float uApertureMode;
      uniform float uApertureX;
      varying vec2 vUv;
      varying float vPlaneId;
      void main() {
        vUv = uv;
        vPlaneId = aPlaneId;
        // Anchored cleanly to Bow Muzzle Gate on Release (Mode 0) and Crisp Supernova Crest on Hit (Mode 1, strictly floor-safe!)
        float maxScale = mix(2.35, 2.95, uApertureMode);
        float sc = (0.48 + clamp(uApertureProg, 0.0, 1.0) * maxScale) * mix(1.0, 0.84, aPlaneId);
        vec3 p = position * sc;
        p.yz = rot2D(p.yz, uApertureProg * mix(0.85, -0.75, aPlaneId));
        p.x += uApertureX;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,fragmentShader:`
      ${N}
      uniform float uTime;
      uniform float uIntensity;
      uniform float uSaturation;
      uniform float uApertureProg;
      uniform float uApertureVis;
      uniform float uApertureMode;
      uniform float uGlobalAlpha;
      uniform vec3 uColCore;
      uniform vec3 uColMagenta;
      uniform vec3 uColGold;
      uniform vec3 uColEmerald;
      uniform vec3 uColCyan;
      uniform vec3 uColViolet;

      varying vec2 vUv;
      varying float vPlaneId;

      void main() {
        if (uApertureVis < 0.008) discard;
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;

        // Keep center strictly hollow so the arrowhead core & front angle NEVER stack white-on-white!
        float hollowCenter = smoothstep(0.18, 0.36, r);
        float ang = atan(p.y, p.x + 1e-5);

        // Twin counter-rotated concave diamond astroids with screen-space fwidth() AA (ZERO sub-pixel flicker!)
        float rot1 = uApertureProg * 0.36;
        float rot2 = -uApertureProg * 0.30 + 0.78539816;
        vec2 p1 = abs(rot2D(p, rot1));
        vec2 p2 = abs(rot2D(p, rot2));
        float dAst1 = abs(safePow(p1.x, 0.62) + safePow(p1.y, 0.62) - 0.90);
        float dAst2 = abs(safePow(p2.x, 0.64) + safePow(p2.y, 0.64) - 0.76);

        float dCircle = abs(r - 0.86);
        #if defined(GL_OES_standard_derivatives) || __VERSION__ >= 300
        float fw1 = max(fwidth(dAst1), 0.014);
        float fw2 = max(fwidth(dAst2), 0.014);
        float fwC = max(fwidth(dCircle), 0.010);
        #else
        float fw1 = 0.022;
        float fw2 = 0.022;
        float fwC = 0.016;
        #endif
        float ast1Sharp = 1.0 - smoothstep(0.012, 0.012 + fw1 * 2.0, dAst1);
        float ast1Glow  = exp(-(dAst1 * dAst1) * 140.0) * 0.24;
        float ast2Sharp = (1.0 - smoothstep(0.010, 0.010 + fw2 * 2.0, dAst2)) * 0.72;
        float ast2Glow  = exp(-(dAst2 * dAst2) * 160.0) * 0.18;
        float thinRing = (1.0 - smoothstep(0.005, 0.005 + fwC * 1.6, dCircle)) * 0.58 + exp(-(dCircle * dCircle) * 340.0) * 0.08;

        float needles = safePow(max(0.0, cos(ang * 8.0 - rot1 * 8.0)), 44.0)
                      * smoothstep(0.24, 0.42, r) * (1.0 - smoothstep(0.76, 0.90, r)) * 0.36;

        float razorCore = clamp(ast1Sharp + ast2Sharp * 0.80 + thinRing * 0.65, 0.0, 1.0);
        float shape = clamp(ast1Sharp + ast1Glow + ast2Sharp + ast2Glow + thinRing + needles, 0.0, 1.0) * hollowCenter;
        float a = shape * uApertureVis * uGlobalAlpha * mix(0.56, 0.36, vPlaneId);
        if (a < 0.008) discard;

        float hue = fract(ang / 6.2831853 + uApertureProg * 0.36 + vPlaneId * 0.38);
        vec3 prism = adjustSaturation(
          sampleSpectrum(hue, uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
          uSaturation * 1.12
        );
        vec3 col = mix(prism * 1.02, uColCore * 1.10, smoothstep(0.24, 0.85, razorCore) * 0.60);
        gl_FragColor = vec4(col * uIntensity * a, a);
      }
    `}),W=B(`summonPrismAperture`,new t.Mesh(co,lo),co,lo,L);W.renderOrder=26;let uo=k.shard,es=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.FrontSide,blending:t.NormalBlending,extensions:{derivatives:!0},vertexShader:`
      ${M}
      attribute vec4 aShInit; // relX0, az, speedR, speedX
      attribute vec4 aShMeta; // scale, hue, spinSpeed, personalLife
      uniform float uShardProg;
      uniform float uShardVis;
      uniform float uQualityScale;

      varying vec2 vUv;
      varying float vHue;
      varying float vFade;
      varying vec3 vN;
      varying vec3 vV;
      varying vec3 vViewPos;

      void main() {
        vUv = uv;
        vHue = aShMeta.y;
        if (uQualityScale < 0.99 && fract(aShInit.y * 1.37) > uQualityScale) {
          vFade = 0.0;
          vN = vec3(0.0, 0.0, 1.0);
          vV = vec3(0.0, 0.0, 1.0);
          vViewPos = vec3(0.0);
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          return;
        }

        float p = clamp(uShardProg, 0.0, 1.0);
        // INSTANT 75ms ballistic outward explosion -> HEAVY air-drag deceleration & full 2.0s weighty gravity-arced crystal rain!
        float burstTravel = (1.0 - exp(-p * 26.0)) * 0.78;
        float liveMomentum = p * 0.26;
        float travel = burstTravel + liveMomentum;
        float shardShrink = 1.0 - smoothstep(aShMeta.w * 0.80, aShMeta.w, p);
        float pFade = smoothstep(0.0, 0.012, p) * shardShrink;
        vFade = pFade * uShardVis;
        if (vFade < 0.008) {
          vN = vec3(0.0, 0.0, 1.0);
          vV = vec3(0.0, 0.0, 1.0);
          vViewPos = vec3(0.0);
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          return;
        }

        // Heavy decelerating tumble: violent initial shatter spin -> weighty slow crystal glints as shards settle!
        float spinPhase = burstTravel * 3.8 + p * 2.4;
        float spinA = spinPhase * aShMeta.z + aShInit.y * 1.9;
        float spinB = spinPhase * aShMeta.z * 0.72 + aShInit.y * 1.37 + aShMeta.y * 6.2831;
        vec3 localP = position * (aShMeta.x * (0.34 + 0.66 * shardShrink));
        vec3 localN = normal;

        localP.yz = rot2D(localP.yz, spinA);
        localP.xy = rot2D(localP.xy, spinB);
        localN.yz = rot2D(localN.yz, spinA);
        localN.xy = rot2D(localN.xy, spinB);

        float r = 0.18 + travel * aShInit.z;
        float az = aShInit.y + burstTravel * 0.35;
        // True 3D blast-vector meteor velocity-streak stretch on detonation, easing smoothly into crisp heavy faceted gems!
        vec3 blastVec = vec3(aShInit.w, aShInit.z * cos(az), aShInit.z * sin(az));
        vec3 blastDir = normalize(blastVec + vec3(1e-5, 0.0, 0.0));
        float streakAmt = exp(-p * 18.0) * 4.8 + (1.0 - smoothstep(0.0, 0.55, p)) * 0.60;
        localP += blastDir * (dot(localP, blastDir) * streakAmt);

        // Real weighty ballistic arc: brief blast lift -> unmistakable heavy 2.5u downward crystal rain (floor-safe y_min >= +2.3u!)
        float ry = r * cos(az);
        if (ry < 0.0) ry *= 0.72;
        float gravArc = burstTravel * 0.28 - (p * p) * 2.85;
        vec3 center = vec3(
          aShInit.x + travel * aShInit.w,
          ry + gravArc,
          r * sin(az)
        );

        vec4 mv = modelViewMatrix * vec4(center + localP, 1.0);
        vViewPos = mv.xyz;
        vN = normalize(normalMatrix * localN);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,fragmentShader:`
      ${N}
      uniform float uIntensity;
      uniform float uSaturation;
      uniform float uGlobalAlpha;
      uniform vec3 uColCore;
      uniform vec3 uColMagenta;
      uniform vec3 uColGold;
      uniform vec3 uColEmerald;
      uniform vec3 uColCyan;
      uniform vec3 uColViolet;

      varying vec2 vUv;
      varying float vHue;
      varying float vFade;
      varying vec3 vN;
      varying vec3 vV;
      varying vec3 vViewPos;

      void main() {
        if (vFade < 0.01) discard;
        // Knife-edge flat-cut diamond facet normal derived from screen-space view-position derivatives (WebGL 1+2 safe!)
        vec3 smoothN = normalize(vN);
        #if defined(GL_OES_standard_derivatives) || __VERSION__ >= 300
        vec3 rawFlat = cross(dFdx(vViewPos), dFdy(vViewPos));
        float fLen = length(rawFlat);
        vec3 flatN = (fLen > 1e-5) ? (rawFlat / fLen) : smoothN;
        vec3 N = normalize(mix(smoothN, flatN, 0.88));
        #else
        vec3 N = smoothN;
        #endif
        vec3 V = normalize(vV);

        float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
        float fresnel = safePow(1.0 - ndv, 1.55);

        const vec3 keyLight = vec3(0.441819, 0.805093, 0.392728);
        const vec3 rimLight = vec3(-0.621276, -0.350720, 0.701441);
        float diff = clamp(dot(N, keyLight), 0.0, 1.0);
        float rimDiff = clamp(dot(N, rimLight), 0.0, 1.0);
        float glint = safePow(clamp(dot(reflect(-keyLight, N), V), 0.0, 1.0), 24.0);

        // Distinct per-facet dispersion shift so neighboring cut faces flash contrasting jewel hues!
        vec3 prism = adjustSaturation(
          sampleSpectrum(vHue + dot(N, vec3(0.32, 0.45, -0.25)) * 0.32, uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
          uSaturation * 1.12
        );
        vec3 deepFacet = mix(vec3(0.10, 0.04, 0.34), prism * 0.44, 0.45);
        vec3 col = mix(deepFacet, prism, smoothstep(0.10, 0.72, diff * 0.75 + rimDiff * 0.35));
        col += prism * fresnel * 0.68 + uColCore * (glint * 1.35 + fresnel * 0.42);

        float a = clamp((0.76 + 0.24 * fresnel) * vFade * uGlobalAlpha, 0.0, 0.96);
        if (a < 0.01) discard;
        gl_FragColor = vec4(col * uIntensity, a);
      }
    `}),ts=B(`finalePrismShards`,new t.Mesh(uo,es),uo,es,R);ts.renderOrder=29;let ns=O.bow,rs=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.FrontSide,blending:t.NormalBlending,vertexShader:`
      ${M}
      attribute vec2 aBowMeta; // (s in -1..1, partId 0=main, 1=filigree, 2=riser)
      uniform float uTime;
      uniform float uBowDraw;
      uniform float uBowDriftX;
      varying vec2 vUv;
      varying vec2 vBowMeta;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vUv = uv;
        vBowMeta = aBowMeta;
        vec3 p = position;
        float s = aBowMeta.x;
        float s2 = s * s;
        // Violent deep recurve bow limb flex (-0.95u!) under extreme overcharge tension + subtle full-draw quiver!
        float quiver = smoothstep(0.62, 1.0, uBowDraw) * sin(uTime * 68.0 + s * 4.0) * 0.032 * s2;
        p.x += (-0.95 * uBowDraw + quiver) * s2 + uBowDriftX;
        p.y *= (1.0 - 0.08 * uBowDraw);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,fragmentShader:`
      ${N}
      uniform float uTime;
      uniform float uIntensity;
      uniform float uSaturation;
      uniform float uBowVis;
      uniform float uBowDraw;
      uniform float uGlobalAlpha;
      uniform vec3 uColCore;
      uniform vec3 uColMagenta;
      uniform vec3 uColGold;
      uniform vec3 uColEmerald;
      uniform vec3 uColCyan;
      uniform vec3 uColViolet;
      varying vec2 vUv;
      varying vec2 vBowMeta;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        if (uBowVis < 0.008) discard;
        float sAbs = abs(vBowMeta.x);
        // Smooth radial crystallization from center grip outward to tips
        float reveal = smoothstep(sAbs - 0.24, sAbs + 0.04, uBowVis * 1.38);
        if (reveal < 0.01) discard;

        vec3 N = normalize(vN);
        vec3 V = normalize(vV);
        float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
        float fresnel = safePow(1.0 - ndv, 1.65);

        float hue = fract(sAbs * 0.72 + (1.0 - ndv) * 0.45 - uTime * 0.24 + vBowMeta.y * 0.22);
        vec3 prism = adjustSaturation(
          sampleSpectrum(hue, uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
          uSaturation
        );

        vec3 deepBody = mix(vec3(0.09, 0.035, 0.30), uColViolet * 0.56, 0.58);
        vec3 col = mix(deepBody, prism * 0.96, 0.34 + 0.66 * fresnel);
        // Glowing celestial filigree spine + limb-tip energy + roaring overcharge surge on deep full draw!
        float tipGlow = smoothstep(0.70, 1.0, sAbs) * (0.55 + 0.85 * uBowDraw);
        float riserGlow = step(1.5, vBowMeta.y) * (0.60 + 0.65 * uBowDraw);
        float pulse = 0.86 + 0.14 * sin(sAbs * 18.0 - uTime * 11.0);
        col += uColCore * (fresnel * 0.65 + tipGlow * 0.72 + riserGlow * 0.64 + uBowDraw * 0.42) * pulse;
        col += prism * (uBowDraw * 0.52 * pulse);

        float a = clamp((0.72 + 0.28 * fresnel) * reveal * uBowVis * uGlobalAlpha, 0.0, 0.98);
        if (a < 0.01) discard;
        gl_FragColor = vec4(col * uIntensity * 1.02, a);
      }
    `}),is=B(`celestialLightBow`,new t.Mesh(ns,rs),ns,rs,L);is.renderOrder=23;let as=O.bowstring,os=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,vertexShader:`
      ${M}
      attribute vec2 aStrMeta; // (s in -1..1, isRing 0/1)
      uniform float uBowDraw;
      uniform float uBowTwang;
      uniform float uBowDriftX;
      varying vec2 vUv;
      varying vec2 vStrMeta;
      void main() {
        vUv = uv;
        vStrMeta = aStrMeta;

        // Exact mathematical match with giant celestialLightBow limb tips (bowBaseX = -2.25 -> rest tipX = -2.97, y = ±4.05)!
        float tipX = -2.97 - 0.95 * uBowDraw;
        float tipY = 4.05 * (1.0 - 0.08 * uBowDraw);
        float nockBaseX = tipX - 2.85 * uBowDraw;

        vec3 p;
        if (aStrMeta.y > 0.5) {
          // Blazing overcharged nock jewel ring sitting strictly on the deep-drawn nock point!
          float ringSc = 1.0 + uBowDraw * 0.68;
          p = position * ringSc + vec3(nockBaseX + uBowTwang + uBowDriftX, 0.0, 0.0);
        } else {
          float s = aStrMeta.x;
          float a = abs(s);
          // Razor-straight V-string on massive 3.80u draw; violent curved standing-wave vibration on elastic release twang!
          float sx = mix(nockBaseX, tipX, a) + uBowTwang * cos(a * 1.5707963) + uBowDriftX;
          float sy = s * tipY;
          float hw = (0.056 + 0.036 * uBowDraw) * (1.0 - 0.22 * a);
          p = vec3(sx + position.x * hw, sy, position.z * hw);
        }
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,fragmentShader:`
      ${N}
      uniform float uTime;
      uniform float uIntensity;
      uniform float uSaturation;
      uniform float uBowVis;
      uniform float uBowDraw;
      uniform float uGlobalAlpha;
      uniform vec3 uColCore;
      uniform vec3 uColMagenta;
      uniform vec3 uColGold;
      uniform vec3 uColEmerald;
      uniform vec3 uColCyan;
      uniform vec3 uColViolet;
      varying vec2 vUv;
      varying vec2 vStrMeta;
      void main() {
        if (uBowVis < 0.008) discard;
        float crossDist = abs(clamp(vUv.y, 0.0, 1.0) - 0.5) * 2.0;
        float coreLine = exp(-(crossDist * crossDist) * 14.0);
        float outerContour = exp(-(crossDist * crossDist) * 2.8);

        float hue = fract(abs(vStrMeta.x) * 0.65 - uTime * 0.55);
        vec3 prism = adjustSaturation(
          sampleSpectrum(hue, uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
          uSaturation
        );
        vec3 rimDark = mix(vec3(0.10, 0.03, 0.36), prism * 0.58, 0.42);
        vec3 hotCore = mix(prism, uColCore * 1.24, 0.80);
        vec3 col = mix(rimDark, hotCore, smoothstep(0.22, 0.82, coreLine));

        float energy = 0.86 + 0.24 * uBowDraw + 0.14 * sin(vUv.x * 24.0 - uTime * 12.0);
        float a = outerContour * uBowVis * uGlobalAlpha * mix(0.94, 0.88, vStrMeta.y);
        if (a < 0.01) discard;
        gl_FragColor = vec4(col * energy * uIntensity, a);
      }
    `}),ss=B(`celestialBowstring`,new t.Mesh(as,os),as,os,L);ss.renderOrder=25;let cs=k.wind,ls=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,vertexShader:`
      ${M}
      attribute vec4 aWindA; // phase, radius, az, speed
      attribute vec4 aWindB; // len, thick, hue, rank
      uniform float uFlightClock;
      uniform float uFlightWindVis;
      uniform float uTailSpread;
      uniform float uDensity;
      uniform float uArrowX;

      varying vec2 vUv;
      varying float vHue;
      varying float vEnv;

      void main() {
        vUv = uv;
        vHue = aWindB.z;
        float rankVis = step(aWindB.w, max(0.25, uDensity));

        float prog = fract(aWindA.x + uFlightClock * aWindA.w);
        float cx = mix(10.4, -10.0, prog);
        // Aerodynamic bow-wave deflection parting sharply around the flying crystal arrowhead!
        float noseDist = cx - (2.8 + uArrowX);
        float deflect = exp(-(noseDist * noseDist) * 0.16) * 0.68;
        float r = (aWindA.y + deflect) * mix(0.90, 1.18, clamp(uTailSpread - 0.5, 0.0, 1.0));
        float az = aWindA.z + prog * 0.55;
        vec3 center = vec3(cx, r * cos(az), r * sin(az));

        // Stretch strictly along flight axis (+X) with camera-perpendicular needle thickness!
        vec4 mvCenter = modelViewMatrix * vec4(center, 1.0);
        vec3 axisView = (modelViewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz;
        float lenXY = length(axisView.xy);
        vec2 perp = (lenXY > 0.002) ? (vec2(-axisView.y, axisView.x) / lenXY) : vec2(0.0, 1.0);

        vec3 pAlong = center + vec3(position.x * aWindB.x, 0.0, 0.0);
        vec4 mvPos = modelViewMatrix * vec4(pAlong, 1.0);
        mvPos.xy += perp * (position.y * aWindB.y * 3.1);

        // Clean viewport-safe left-tail fade so ZERO wind-lances ever slice off x=0 border!
        float leftGuard = smoothstep(-12.6, -9.2, pAlong.x);
        float edgeFade = smoothstep(0.0, 0.12, prog) * (1.0 - smoothstep(0.76, 1.0, prog)) * leftGuard;
        vEnv = edgeFade * rankVis * uFlightWindVis;
        gl_Position = projectionMatrix * mvPos;
      }
    `,fragmentShader:`
      ${N}
      uniform float uIntensity;
      uniform float uSaturation;
      uniform float uGlobalAlpha;
      uniform vec3 uColCore;
      uniform vec3 uColMagenta;
      uniform vec3 uColGold;
      uniform vec3 uColEmerald;
      uniform vec3 uColCyan;
      uniform vec3 uColViolet;
      varying vec2 vUv;
      varying float vHue;
      varying float vEnv;
      void main() {
        if (vEnv < 0.008) discard;
        float u = clamp(vUv.x, 0.0, 1.0);
        float v = abs(clamp(vUv.y, 0.0, 1.0) - 0.5) * 2.0;
        // Razor-sharp leading lance tip -> long glowing supersonic speed-streak tail!
        float headTaper = smoothstep(0.0, 0.18, u) * (1.0 - smoothstep(0.36, 1.0, u));
        float crossLine = exp(-(v * v) * 6.5);
        float a = headTaper * crossLine * vEnv * uGlobalAlpha * 0.94;
        if (a < 0.008) discard;

        vec3 prism = adjustSaturation(
          sampleSpectrum(vHue + u * 0.26, uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
          uSaturation * 1.38
        );
        vec3 col = mix(prism * 1.24, uColCore * 1.30, smoothstep(0.28, 0.84, crossLine) * 0.62);
        gl_FragColor = vec4(col * uIntensity * a, a);
      }
    `}),us=B(`flightWindLines`,new t.Mesh(cs,ls),cs,ls);us.renderOrder=19;let ds=O.impactFlash,ec=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,vertexShader:`
      ${M}
      attribute float aFlashPlane;
      uniform float uImpactFlashProg;
      varying vec2 vUv;
      varying float vPlane;
      void main() {
        vUv = uv;
        vPlane = aFlashPlane;
        float p = clamp(uImpactFlashProg, 0.0, 1.0);
        // INSTANT 18ms explosive slam -> heavy smoldering star-core aftermath across 1.28s!
        float sc = 1.02 + (1.0 - exp(-p * 68.0)) * 0.24;
        if (aFlashPlane < 0.5) {
          vec4 mvCenter = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          mvCenter.xy += position.xy * sc;
          gl_Position = projectionMatrix * mvCenter;
        } else if (aFlashPlane > 2.5) {
          // Planes 3 & 4: Collapse off-screen once beamFade hits 0 at p >= 0.845 (saves 100% late-tail lance overdraw!)
          if (p >= 0.845) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          // Instantaneous 15ms Over-Penetration Railgun Flash Lance piercing +14.6u THROUGH the target, cooling heavily!
          float snapBeam = 1.0 - exp(-p * 82.0);
          float bx = position.x * (0.28 + 0.72 * snapBeam);
          float byz = (0.75 + 0.45 * snapBeam) * (1.0 - 0.62 * p);
          vec3 pb = vec3(bx, position.y * byz, position.z * byz);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pb, 1.0);
        } else {
          // Planes 1 & 2: Dynamically shrink disc once slashDecay vanishes (p > 0.60) so late ember tail cuts ~68% overdraw!
          float shrink3D = mix(1.0, 0.56, smoothstep(0.60, 0.74, p));
          vUv = vec2(0.5) + (uv - 0.5) * shrink3D;
          vec3 p3 = position * (sc * 1.12 * shrink3D);
          p3.yz = rot2D(p3.yz, p * mix(2.45, -2.25, step(1.5, aFlashPlane)));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p3, 1.0);
        }
      }
    `,fragmentShader:`
      ${N}
      uniform float uIntensity;
      uniform float uSaturation;
      uniform float uImpactFlashProg;
      uniform float uGlobalAlpha;
      uniform vec3 uColCore;
      uniform vec3 uColMagenta;
      uniform vec3 uColGold;
      uniform vec3 uColEmerald;
      uniform vec3 uColCyan;
      uniform vec3 uColViolet;
      varying vec2 vUv;
      varying float vPlane;
      void main() {
        float p = clamp(uImpactFlashProg, 0.0, 1.0);
        if (p > 0.99) discard;

        // Planes 3 & 4: 3D Through-Target Over-Penetration Railgun Flash Lance (razor needle-tapered at BOTH ends -> ZERO flat edge!)
        if (vPlane > 2.5) {
          float u = clamp(vUv.x, 0.0, 1.0);
          float v = abs(clamp(vUv.y, 0.0, 1.0) - 0.5) * 2.0;
          float beamEnv = smoothstep(0.0, 0.14, u) * (1.0 - smoothstep(0.32, 0.96, u));
          float beamFade = exp(-p * 5.4) * (1.0 - smoothstep(0.46, 0.84, p));
          if (beamEnv * beamFade < 0.006) discard;
          float coreBeam = exp(-(v * v) * mix(28.0, 72.0, u)) * beamEnv;
          float outerSheath = exp(-(v * v) * mix(6.0, 16.0, u)) * beamEnv * (0.65 + 0.35 * sin(u * 26.0 - p * 48.0));
          float aB = clamp(coreBeam * 1.12 + outerSheath * 0.56, 0.0, 0.96) * beamFade * uGlobalAlpha;
          if (aB < 0.008) discard;
          vec3 prismB = adjustSaturation(
            sampleSpectrum(u * 0.85 - p * 1.1 + vPlane * 0.22, uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
            uSaturation * 1.38
          );
          vec3 colB = mix(prismB * 1.24, uColCore * 1.36, smoothstep(0.18, 0.78, coreBeam));
          gl_FragColor = vec4(colB * uIntensity * aB, aB);
          return;
        }

        vec2 q = (vUv - 0.5) * 2.0;
        float isBill = 1.0 - step(0.5, vPlane);
        // Keep core & starburst strictly circular on the wide 12.6x5.4 billboard! (ZERO flat 2D circular loading-spinner rings!)
        vec2 qCirc = vec2(q.x * mix(1.0, 2.3333, isBill), q.y);
        float r2 = dot(qCirc, qCirc);
        if (isBill < 0.5 && r2 > 1.0) discard;
        float r = sqrt(r2);

        float coreDecay = exp(-p * 28.0);
        float slashDecay = exp(-p * 9.5) * (1.0 - smoothstep(0.38, 0.72, p));
        // Skip entire 8x exp() starburst block once slashDecay & coreDecay fade out!
        float coreSpot = 0.0;
        float slashSum = 0.0;
        float star12 = 0.0;
        float ang = 0.0;
        bool hasAng = false;
        if (slashDecay > 0.0025 || coreDecay > 0.0025) {
          float leftFade = 1.0 - smoothstep(0.24, 0.44, max(0.0, -q.x));
          float rightFade = 1.0 - smoothstep(0.56, 0.94, max(0.0, q.x));
          float quadEdgeX = leftFade * rightFade;
          float quadEdgeY = 1.0 - smoothstep(0.60, 0.96, abs(q.y));
          float quadGuard = quadEdgeX * quadEdgeY;
          if (coreDecay > 0.0025 && r2 < 0.52) {
            float pinchR = mix(30.0, 16.5, smoothstep(0.0, 0.04, p));
            coreSpot = exp(-r2 * pinchR) * coreDecay * quadGuard;
          }
          if (slashDecay > 0.0025) {
            float horizSlash = (abs(q.y) < 0.22) ? (exp(-abs(q.y) * 34.0) * exp(-abs(q.x) * 1.35) * quadEdgeX * slashDecay * mix(0.85, 1.55, isBill)) : 0.0;
            float vertSlash  = (abs(qCirc.x) < 0.22) ? (exp(-abs(qCirc.x) * 34.0) * exp(-abs(qCirc.y) * 1.65) * quadEdgeY * slashDecay * 1.08) : 0.0;
            vec2 qDiag = vec2(qCirc.x - qCirc.y, qCirc.x + qCirc.y) * 0.70710678;
            float diagSlash  = ((abs(qDiag.y) < 0.22 ? exp(-abs(qDiag.y) * 36.0) * exp(-abs(qDiag.x) * 1.80) : 0.0)
                              + (abs(qDiag.x) < 0.22 ? exp(-abs(qDiag.x) * 36.0) * exp(-abs(qDiag.y) * 1.80) : 0.0)) * quadGuard * slashDecay * 1.00;
            if (slashDecay > 0.004 && r2 < 2.56 && quadGuard > 0.002) {
              ang = atan(qCirc.y, qCirc.x + 1e-5);
              hasAng = true;
              float c1 = max(0.0, cos(ang * 6.0 + p * 3.6));
              float c2 = c1 * c1;
              float c4 = c2 * c2;
              float c8 = c4 * c4;
              star12 = (c8 * c8 * c2) * exp(-r * 2.6) * quadGuard * slashDecay * 0.96;
            }
            slashSum = horizSlash + vertSlash + diagSlash + star12;
          }
        }

        // Searing heavy residual prismatic jewel star smoldering steadily at epicenter across 1.44s (ZERO whiteout!)
        float emberPulse = 0.88 + 0.12 * sin(p * 28.0);
        float emberDecay = exp(-p * 2.2) * (1.0 - smoothstep(0.68, 0.98, p)) * emberPulse;
        float prismEmber = (r2 < 0.3025) ? (exp(-r2 * 44.0) * emberDecay * 1.06) : 0.0;
        float emberCross = ((abs(qCirc.y) < 0.20 ? exp(-abs(qCirc.y) * 40.0) * exp(-abs(qCirc.x) * 2.9) : 0.0)
                          + (abs(qCirc.x) < 0.20 ? exp(-abs(qCirc.x) * 40.0) * exp(-abs(qCirc.y) * 2.9) : 0.0)) * emberDecay * 0.78;

        float a = clamp(coreSpot + slashSum * 0.88 + prismEmber + emberCross * 0.65, 0.0, 0.97)
                * uGlobalAlpha * mix(0.96, 0.76, step(0.5, vPlane));
        if (a < 0.008) discard;

        if (!hasAng) {
          ang = atan(qCirc.y, qCirc.x + 1e-5);
        }
        vec3 prism = adjustSaturation(
          sampleSpectrum(ang / 6.2831853 + p * 0.85 + vPlane * 0.30, uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
          uSaturation * 1.34
        );
        vec3 prismFringe = (slashSum > 0.002) ? adjustSaturation(
          sampleSpectrumAlt(r * 1.15 - p * 0.9 + vPlane * 0.35),
          uSaturation * 1.36
        ) : vec3(0.0);
        vec3 col = uColCore * (coreSpot * 1.34 + slashSum * 0.80 + prismEmber * 0.72 + emberCross * 0.58)
                 + prism * (prismEmber * 1.08 + emberCross * 0.86 + star12 * 1.18)
                 + prismFringe * (slashSum * 0.88);
        gl_FragColor = vec4(col * uIntensity * a, a);
      }
    `}),tc=B(`impactCoreFlash`,new t.Mesh(ds,ec),ds,ec,R);tc.renderOrder=33;let nc=k.spike,rc=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,vertexShader:`
      ${M}
      attribute vec3 aSpikeDir;
      attribute vec4 aSpikeMeta; // len, thick, speed, hue
      uniform float uImpactSpikeProg;
      uniform float uQualityScale;
      varying vec2 vUv;
      varying float vHue;
      varying float vFade;
      void main() {
        vUv = uv;
        vHue = aSpikeMeta.w;
        if (uQualityScale < 0.99 && fract(aSpikeMeta.w * 11.73 + aSpikeMeta.x * 0.31) > uQualityScale) {
          vFade = 0.0;
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          return;
        }
        float p = clamp(uImpactSpikeProg, 0.0, 1.0);
        // SUPERSONIC 45ms detonation snap -> heavy drag linger & clean razor burn-out across 0.88s!
        float travel = 1.0 - exp(-p * 42.0);
        float rootHold = mix(0.16, 0.76, fract(aSpikeMeta.w * 7.13));
        float innerR = 0.06 + (travel * 0.84 + p * 0.14) * aSpikeMeta.z * rootHold;
        float curLen = aSpikeMeta.x * (0.68 + 0.42 * travel) * (1.0 - 0.66 * p);
        float curThick = aSpikeMeta.y * (1.38 - 0.86 * p);

        vec3 basePos = aSpikeDir * (innerR + (position.x + 0.5) * curLen);
        basePos.y *= 0.72; // Guarantees y_min >= +1.8u above floor grid while preserving huge horizontal blast span!
        basePos.x *= 1.16;
        vec4 mvPos = modelViewMatrix * vec4(basePos, 1.0);
        vec3 dirView = (modelViewMatrix * vec4(aSpikeDir.x * 1.16, aSpikeDir.y * 0.72, aSpikeDir.z, 0.0)).xyz;
        float lenXY = length(dirView.xy);
        vec2 perp = (lenXY > 0.002) ? (vec2(-dirView.y, dirView.x) / lenXY) : vec2(0.0, 1.0);
        mvPos.xy += perp * (position.y * curThick * 2.25);

        vFade = (1.0 - smoothstep(0.26, 0.96, p));
        gl_Position = projectionMatrix * mvPos;
      }
    `,fragmentShader:`
      ${N}
      uniform float uIntensity;
      uniform float uSaturation;
      uniform float uGlobalAlpha;
      uniform vec3 uColCore;
      uniform vec3 uColMagenta;
      uniform vec3 uColGold;
      uniform vec3 uColEmerald;
      uniform vec3 uColCyan;
      uniform vec3 uColViolet;
      varying vec2 vUv;
      varying float vHue;
      varying float vFade;
      void main() {
        if (vFade < 0.01) discard;
        float u = clamp(vUv.x, 0.0, 1.0);
        float v = abs(clamp(vUv.y, 0.0, 1.0) - 0.5) * 2.0;
        float daggerEnv = smoothstep(0.0, 0.16, u) * (1.0 - smoothstep(0.18, 1.0, u));
        float alongMask = smoothstep(0.0, 0.08, u) * (1.0 - smoothstep(0.20, 1.0, u));
        float nw = v / max(0.10, daggerEnv * 0.95);
        float coreNeedle = exp(-(nw * nw) * 8.5);
        float outerContour = exp(-(nw * nw) * 2.4);
        float a = outerContour * alongMask * vFade * uGlobalAlpha * 0.97;
        if (a < 0.01) discard;

        vec3 prism = adjustSaturation(
          sampleSpectrum(vHue + u * 0.28, uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
          uSaturation * 1.28
        );
        vec3 darkEdge = mix(vec3(0.035, 0.008, 0.22), prism * 0.28, 0.28);
        vec3 hotCore = mix(prism * 1.12, uColCore * 1.24, smoothstep(0.26, 0.86, coreNeedle) * (0.78 - 0.34 * u));
        vec3 col = mix(darkEdge, hotCore, smoothstep(0.24, 0.82, coreNeedle));
        gl_FragColor = vec4(col * uIntensity, a);
      }
    `}),ic=B(`impactRadialSpikes`,new t.Mesh(nc,rc),nc,rc,R);ic.renderOrder=32;let ac=O.shockArc,oc=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,extensions:{derivatives:!0},vertexShader:`
      ${M}
      attribute vec2 aArcMeta; // (ringIdx 0..4, tiltSign)
      uniform float uImpactArcProg;
      varying vec2 vUv;
      varying vec2 vArcMeta;
      void main() {
        vUv = uv;
        vArcMeta = aArcMeta;
        float p = clamp(uImpactArcProg, 0.0, 1.0);
        // EXPLOSIVE 45ms ballistic launch -> heavy inertial orbital sweep & grinding deceleration across 1.12s!
        float travel = 1.0 - exp(-p * 42.0);
        float sc = (0.72 + travel * 5.20 + p * 0.35) * mix(1.0, 0.64, aArcMeta.x * 0.22);
        float spinAng = (travel * 6.2 + p * 4.0) * aArcMeta.y;
        vec3 pLocal = position * sc;
        pLocal.yz = rot2D(pLocal.yz, spinAng);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pLocal, 1.0);
      }
    `,fragmentShader:`
      ${N}
      uniform float uIntensity;
      uniform float uSaturation;
      uniform float uImpactArcProg;
      uniform float uGlobalAlpha;
      uniform vec3 uColCore;
      uniform vec3 uColMagenta;
      uniform vec3 uColGold;
      uniform vec3 uColEmerald;
      uniform vec3 uColCyan;
      uniform vec3 uColViolet;
      varying vec2 vUv;
      varying vec2 vArcMeta;
      void main() {
        float p = clamp(uImpactArcProg, 0.0, 1.0);
        if (p > 0.99) discard;

        // Sleek sweeping calligraphic crescent blades (stays razor-thin -> NEVER morphs into stubby neon bananas!)
        float rIdx = floor(vArcMeta.x + 0.5);
        float lobes = mix(2.0, 3.0, step(0.5, mod(rIdx, 2.0)));
        float wave = 0.5 + 0.5 * sin(vUv.x * 6.2831853 * lobes + rIdx * 1.65);
        float cutLow = mix(0.16, 0.74, p);
        float lobeDome = clamp((wave - cutLow) / max(0.08, 1.0 - cutLow), 0.0, 1.0);
        if (lobeDome < 0.008) discard;

        float crossDist = abs(clamp(vUv.y, 0.0, 1.0) - 0.5) * 2.0;
        float tipPinch = safePow(lobeDome, 0.78);
        float thinFactor = mix(0.84, 0.18, p) * max(0.03, tipPinch);
        float nw = crossDist / thinFactor;
        #if defined(GL_OES_standard_derivatives) || __VERSION__ >= 300
        float fw = max(fwidth(nw), 0.08);
        #else
        float fw = 0.12;
        #endif
        // Sculpted cel-shaded anime crescent: crisp royal-indigo ink outline + kinetic velocity streak + hot core!
        float inkSilhouette = 1.0 - smoothstep(0.74, 0.74 + fw * 1.6, nw);
        float fade = (1.0 - smoothstep(0.42, 0.98, p));
        float a = inkSilhouette * smoothstep(0.0, 0.14, lobeDome) * fade * uGlobalAlpha * 0.98;
        if (a < 0.01) discard;

        float prismBody = 1.0 - smoothstep(0.46, 0.46 + fw * 1.6, nw);
        float razorCore = 1.0 - smoothstep(0.20, 0.20 + fw * 1.5, nw);
        float brushStreak = 0.74 + 0.26 * vnoise(vec2(vUv.x * 28.0 - p * 9.0, vUv.y * 8.0 + rIdx * 3.1));

        float hue = fract(vUv.x + rIdx * 0.22 + p * 0.65);
        vec3 prism = adjustSaturation(
          sampleSpectrum(hue, uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
          uSaturation * 1.32
        );
        vec3 rimDark = mix(vec3(0.035, 0.008, 0.20), prism * 0.24, 0.24);
        vec3 midPrism = prism * (1.02 + 0.22 * brushStreak);
        vec3 hotCore = mix(prism * 1.10, uColCore * 1.20, 0.50);
        vec3 col = mix(rimDark, midPrism, prismBody);
        col = mix(col, hotCore, razorCore);
        gl_FragColor = vec4(col * uIntensity, a);
      }
    `}),sc=B(`impactShockArcs`,new t.Mesh(ac,oc),ac,oc,R);sc.renderOrder=30;let cc=O.pierceCone,lc=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,vertexShader:`
      ${M}
      attribute float aShellId;
      uniform float uImpactConeProg;
      varying vec2 vUv;
      varying float vShellId;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vUv = uv;
        vShellId = aShellId;
        float p = clamp(uImpactConeProg, 0.0, 1.0);
        // Cull outer shells (0, 1, 3) off-screen once their fadeP hits 0 at p >= 0.845 (saves 75% of late cone overdraw!)
        float shIdV = floor(aShellId + 0.5);
        float isCoreV = step(1.5, shIdV) * (1.0 - step(2.5, shIdV));
        if (isCoreV < 0.5 && p >= 0.845) {
          vN = vec3(0.0, 0.0, 1.0);
          vV = vec3(0.0, 0.0, 1.0);
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          return;
        }
        // SUPERSONIC 40ms Mach exit-wound over-penetration slam -> heavy churning jewel plasma wake across 1.04s!
        float snap = 1.0 - exp(-p * 52.0);
        float lenScale = 0.24 + snap * 0.70 + p * 0.06;
        float radScale = 0.42 + snap * 0.68 + p * 0.10;
        vec3 pos = vec3(position.x * lenScale, position.y * radScale, position.z * radScale);
        // Heavy counter-twisting magical drill spin decelerating organically through the over-penetration wake!
        float twistSign = mix(1.0, -1.0, mod(floor(aShellId + 0.5), 2.0));
        float twist = (snap * 1.4 + p * 3.8 + uv.x * 0.82) * twistSign;
        pos.yz = rot2D(pos.yz, twist);

        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        vec3 nRot = vec3(normal.x, rot2D(normal.yz, twist));
        vN = normalize(normalMatrix * nRot);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,fragmentShader:`
      ${N}
      uniform float uIntensity;
      uniform float uSaturation;
      uniform float uImpactConeProg;
      uniform float uGlobalAlpha;
      uniform vec3 uColCore;
      uniform vec3 uColMagenta;
      uniform vec3 uColGold;
      uniform vec3 uColEmerald;
      uniform vec3 uColCyan;
      uniform vec3 uColViolet;
      varying vec2 vUv;
      varying float vShellId;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        float p = clamp(uImpactConeProg, 0.0, 1.0);
        if (p > 0.99) discard;
        float shId = floor(vShellId + 0.5);
        float isCoreLance = step(1.5, shId) * (1.0 - step(2.5, shId));
        float fadeP = 1.0 - smoothstep(mix(0.36, 0.56, isCoreLance), mix(0.84, 0.98, isCoreLance), p);
        if (fadeP < 0.008) discard;

        float u = clamp(vUv.x, 0.0, 1.0);
        float v = clamp(vUv.y, 0.0, 1.0);
        // Conservative early u-tail discard BEFORE vnoise/fbm/normalize (100% bit-exact: fangMask<=1 -> u-0.38*0.48<=u-0.18 -> u>0.83 always 0 for outer shells!)
        if (u < 0.001 || (isCoreLance < 0.5 && u > 0.995)) discard;

        // 100% SEAMLESS periodic cylindrical speed-streaks (ZERO v=0/1 UV wrap seam; algebraic x*sqrt(x) replaces transcendental pow!)
        float vAng = v * 6.2831853;
        vec2 cyl = vec2(cos(vAng), sin(vAng));
        float vn1 = max(vnoise(cyl * 5.2 + vec2(u * 2.4 - p * 18.0 + shId * 4.3, shId * 2.7)), 0.0);
        float streak1 = vn1 * sqrt(vn1);
        // Check tipFade BEFORE expensive fbm() + normalize(vN) + normalize(vV)!
        float fRib = 0.5 + 0.5 * sin(vAng * 12.0 + shId * 2.1 - p * 11.0);
        float fangRibs = fRib * fRib;
        float fangMask = clamp(streak1 * (0.32 + 0.68 * fangRibs), 0.0, 1.0);
        float tipFade = smoothstep(0.0, 0.07, u)
                      * (1.0 - smoothstep(mix(0.16, 0.44, isCoreLance), mix(0.82, 0.96, isCoreLance), u + (0.62 - fangMask) * mix(0.48, 0.24, isCoreLance)));
        if (tipFade < 0.01) discard;

        // Conservative erode check before fbm() (streak2 <= 1 -> jag <= streak1*0.52 + 0.48)
        float maxJag = streak1 * 0.52 + 0.48;
        float erodeBase = p * mix(2.05, 1.38, isCoreLance) - u * mix(0.46, 0.44, isCoreLance);
        if (erodeBase - (maxJag - 0.5) * 0.34 > 0.38) discard;

        float fb2 = max(fbm(cyl * 2.8 + vec2(u * 3.8 - p * 21.0, -p * 4.6 + shId * 3.1)), 0.0);
        float streak2 = fb2 * sqrt(sqrt(fb2));
        float jag = mix(streak1, streak2, 0.48);

        // Shell 2 is the razor-tapered through-target railgun lance core; diffuse outer Shells 0/1/3 shred fast into crisp jewel plasma filaments (ZERO grey smoke!)
        float erodeFront = erodeBase - (jag - 0.5) * 0.34;
        float erodeMask = 1.0 - smoothstep(0.05, 0.38, erodeFront);
        if (erodeMask < 0.01) discard;

        float ndv = clamp(abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0);
        float om = max(1.0 - ndv, 0.0);
        float rim = om * sqrt(om);
        float raySignal = mix(fangMask * 0.78 + jag * 0.32 + rim * 0.28, jag * 0.88 + rim * 0.34 + 0.28, isCoreLance);
        float bandCut = smoothstep(mix(0.46, 0.18, isCoreLance), mix(0.68, 0.44, isCoreLance), raySignal);
        if (bandCut < 0.04) discard;

        float shellAlpha = mix(0.90, mix(0.82, mix(0.96, 0.74, step(2.5, shId)), step(1.5, shId)), step(0.5, shId));
        float a = bandCut * tipFade * erodeMask * (0.48 + 0.52 * rim) * fadeP * shellAlpha * uGlobalAlpha;
        if (a < 0.01) discard;

        // DUAL-AXIS MIRROR-INVARIANT cos(2*theta) = cyl.x^2 - cyl.y^2 (zero extra trig!)
        float hue = fract(u * 0.45 + 0.24 * (cyl.x * cyl.x - cyl.y * cyl.y) - p * 0.85 + shId * 0.08);
        vec3 prism = adjustSaturation(
          sampleSpectrum(hue, uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
          uSaturation * 1.62
        );
        // Hue-harmonious deepened jewel shade (NEVER fixed blue-violet over gold/yellow -> 0% olive-taupe desaturation!)
        vec3 deepShade = prism * prism * 0.48 + prism * 0.26;
        float hotZone = smoothstep(0.42, 0.86, streak1 * 0.68 + rim * 0.42) * (1.0 - u * 0.46) + isCoreLance * 0.52;
        vec3 brightPlasma = mix(prism * 1.40, uColCore * 1.36, clamp(hotZone * 0.62, 0.0, 0.64));
        vec3 col = mix(deepShade, brightPlasma, smoothstep(0.04, 0.16, bandCut));
        gl_FragColor = vec4(col * uIntensity, a);
      }
    `}),uc=B(`impactPierceBlastCone`,new t.Mesh(cc,lc),cc,lc,R);uc.renderOrder=29;let dc=O.fractureGlass,el=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,vertexShader:`
      ${M}
      attribute float aGlassPlane;
      attribute float aRingEdge;
      uniform float uImpactGlassProg;
      varying vec2 vUv;
      varying float vPlane;
      void main() {
        vPlane = aGlassPlane;
        float p = clamp(uImpactGlassProg, 0.0, 1.0);
        // Dynamic annular 12-gon bounds: skips cleared inner shatter hole & unreached outer radius BEFORE rasterization!
        float crackSnap = 1.0 - exp(-p * 72.0);
        float sc = 0.62 + crackSnap * 0.50 + p * 0.18;
        float crackWave = 0.30 + (1.0 - exp(-p * 64.0)) * 0.74;
        float shatterOut = smoothstep(0.32, 0.98, p);
        float rIn  = clamp(shatterOut * 0.92 - 0.16, 0.0, 0.98);
        float rOut = min(1.0353, (crackWave + 0.05) * 1.0353);
        float rVert = mix(rIn, rOut, aRingEdge);
        vec2 dir2 = (uv - 0.5) * 2.0;
        vUv = vec2(0.5) + dir2 * (rVert * 0.5);
        vec3 pos = position * (sc * rVert);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,fragmentShader:`
      ${N}
      uniform sampler2D uFractureTex;
      uniform float uIntensity;
      uniform float uSaturation;
      uniform float uImpactGlassProg;
      uniform float uGlobalAlpha;
      uniform vec3 uColCore;
      uniform vec3 uColMagenta;
      uniform vec3 uColGold;
      uniform vec3 uColEmerald;
      uniform vec3 uColCyan;
      uniform vec3 uColViolet;
      varying vec2 vUv;
      varying float vPlane;

      void main() {
        float p = clamp(uImpactGlassProg, 0.0, 1.0);
        if (p > 0.99) discard;
        vec2 q = (vUv - 0.5) * 2.0;
        float r = length(q);
        if (r > 1.0) discard;

        float crackWave = 0.30 + (1.0 - exp(-p * 64.0)) * 0.74;
        float shatterOut = smoothstep(0.32, 0.98, p);
        float centerClear = smoothstep(shatterOut * 0.92 - 0.14, shatterOut * 0.92 + 0.16, r);
        float waveMask = 1.0 - smoothstep(crackWave - 0.04, crackWave + 0.02, r);
        float fade = (1.0 - smoothstep(0.50, 0.98, p)) * centerClear * waveMask;
        if (fade < 0.008) discard;

        float pId = floor(vPlane + 0.5);
        // Single hardware-filtered lookup into pre-baked 3-plane 384x384 fracture atlas (10x faster than 3-ray loop!)
        vec2 tileUv = vec2((clamp(vUv.x, 0.002, 0.998) + pId) * 0.33333333, clamp(vUv.y, 0.002, 0.998));
        vec4 gTex = texture2D(uFractureTex, tileUv);
        float crackCore = gTex.r;
        float crackInk = gTex.g;
        float paneGlint = gTex.b * exp(-p * 3.8) * 0.38;

        float a = clamp(crackInk * 0.92 + crackCore * 0.22 + paneGlint, 0.0, 0.95) * fade * uGlobalAlpha * mix(0.94, 0.66, step(0.5, pId));
        if (a < 0.01) discard;

        vec3 prism = adjustSaturation(
          sampleSpectrum(fract(gTex.a + p * 0.58), uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
          uSaturation * 1.34
        );
        vec3 darkGlass = mix(uColViolet * 0.56, prism * 0.52, 0.44);
        vec3 hotCrack = mix(prism * 1.18, uColCore * 1.24, 0.54);
        vec3 col = mix(darkGlass, hotCrack, smoothstep(0.18, 0.78, crackCore)) + prism * paneGlint * 1.15;
        gl_FragColor = vec4(col * uIntensity, a);
      }
    `}),tl=B(`impactFractureGlass`,new t.Mesh(dc,el),dc,el,R);tl.renderOrder=31;let nl=O.shockDome,rl=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.FrontSide,blending:t.NormalBlending,vertexShader:`
      ${M}
      attribute float aDomeShell;
      uniform float uImpactDomeProg;
      varying vec3 vLocalDir;
      varying float vShell;
      varying float vSpike;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        float p = clamp(uImpactDomeProg, 0.0, 1.0);
        float shId = floor(aDomeShell + 0.5);
        vShell = aDomeShell;
        vec3 d = normalize(position);
        vLocalDir = d;

        // Sleek sculpted directional spiky star-flame crown (lower-frequency smooth lobes -> ZERO low-poly bumps in closeup!)
        float h1 = abs(sin(d.x * 3.6 + d.y * 3.2 + shId * 1.9) * cos(d.z * 3.8 - d.y * 3.0));
        float h2 = abs(sin(d.y * 5.2 - d.z * 3.8 + p * 3.2));
        float spikeLobe = safePow(mix(h1, h2, 0.42), 0.85);
        vSpike = spikeLobe;

        // Compact open-carved 2-shell directional shock-crown: 45ms detonation -> heavy billowing 0.96s dissipation!
        float snap = 1.0 - exp(-p * 46.0);
        float baseR = mix(0.36 + snap * 3.82 + p * 0.35, 0.24 + snap * 2.62 + p * 0.27, shId);
        float spikyScale = baseR * (0.76 + 0.34 * spikeLobe);
        // Strong directional railgun elongation along flight impact axis (+X) -> NEVER a round cabbage ball!
        vec3 pos = vec3(d.x * spikyScale * 1.38, d.y * spikyScale * 0.92, d.z * spikyScale * 0.92);
        float twist = (snap * 1.2 + p * 2.8) * mix(1.0, -1.25, shId);
        pos.yz = rot2D(pos.yz, twist);

        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        vec3 nRot = vec3(normal.x, rot2D(normal.yz, twist));
        vN = normalize(normalMatrix * nRot);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,fragmentShader:`
      ${N}
      uniform float uIntensity;
      uniform float uSaturation;
      uniform float uImpactDomeProg;
      uniform float uGlobalAlpha;
      uniform vec3 uColCore;
      uniform vec3 uColMagenta;
      uniform vec3 uColGold;
      uniform vec3 uColEmerald;
      uniform vec3 uColCyan;
      uniform vec3 uColViolet;
      varying vec3 vLocalDir;
      varying float vShell;
      varying float vSpike;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        float p = clamp(uImpactDomeProg, 0.0, 1.0);
        float fade = (1.0 - smoothstep(0.50, 0.96, p));
        if (fade < 0.005) discard;
        float shId = floor(vShell + 0.5);
        // Seamless 3D unit direction coordinates (ZERO UV wrap seam, ZERO X-axis pole pinch!)
        vec3 d = normalize(vLocalDir);

        // OPEN-CARVED torn anime star-flame tongues (conservative early discard BEFORE fbm() + N/V/fresnel/spectrum!)
        float tearCut = mix(0.62, 1.22, smoothstep(0.02, 0.90, p));
        float nA = vnoise(vec2(d.y * 7.2 + d.z * 5.4 + shId * 4.3, d.x * 6.2 - p * 11.5));
        // Since nB <= 1.0, plasmaField <= nA*0.48 + 0.52 + vSpike*0.22 -> skips fbm() on >60% open-carved pixels!
        if (nA * 0.48 + 0.52 + vSpike * 0.22 < tearCut - 0.04) discard;
        float nB = fbm(vec2(d.z * 10.2 - d.x * 5.0, d.y * 9.0 + p * 9.5 + shId * 2.1));
        float plasmaField = mix(nA, nB, 0.52) + vSpike * 0.22;
        float shellMask = smoothstep(tearCut - 0.04, tearCut + 0.02, plasmaField);
        if (shellMask < 0.08) discard;

        vec3 N = normalize(vN);
        vec3 V = normalize(vV);
        float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
        float fresnel = safePow(1.0 - ndv, 1.45);

        // Crisp razor anime cel-ink border (thin dark royal-indigo edge -> pops razor-sharp on daylight sky with ZERO grey fill!)
        float innerRibbon = smoothstep(tearCut + 0.015, tearCut + 0.065, plasmaField);
        float hotLip = smoothstep(tearCut + 0.01, tearCut + 0.055, plasmaField)
                     * (1.0 - smoothstep(tearCut + 0.055, tearCut + 0.13, plasmaField));
        float shellAlpha = mix(0.88, 0.68, shId);
        float a = shellMask * clamp(0.48 + fresnel * 0.48 + hotLip * 0.32, 0.0, 0.92) * fade * uGlobalAlpha * shellAlpha;
        if (a < 0.01) discard;

        float hue = fract(d.y * 0.45 + d.z * 0.45 + d.x * 0.28 - p * 0.85 + shId * 0.35);
        vec3 prism = adjustSaturation(
          sampleSpectrum(hue, uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
          uSaturation * 1.44
        );
        vec3 deepCelInk = mix(vec3(0.055, 0.012, 0.32), prism * 0.44, 0.36);
        vec3 brightPlasma = mix(prism * 1.12, uColCore * 1.16, clamp(hotLip * 0.44 + fresnel * 0.26, 0.0, 0.48));
        vec3 col = mix(deepCelInk, brightPlasma, smoothstep(0.06, 0.30, innerRibbon * 0.94 + hotLip * 0.96));
        gl_FragColor = vec4(col * uIntensity, a);
      }
    `}),il=B(`impactShockDome`,new t.Mesh(nl,rl),nl,rl,R);il.renderOrder=27;let al=k.chargeVortex,ol=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,vertexShader:`
      ${M}
      attribute vec3 aChDir;
      attribute vec4 aChMeta; // phase, startR, len, thick
      attribute vec4 aChMisc; // hue, swirlSign, speed, rank
      uniform float uTime;
      uniform float uChargePower;
      uniform float uChargeTargetX;
      uniform float uBowDriftX;
      uniform float uDensity;

      varying vec2 vUv;
      varying float vHue;
      varying float vEnv;

      void main() {
        vUv = uv;
        vHue = aChMisc.x;
        float rankVis = step(aChMisc.w, max(0.25, uDensity));
        float pwr = clamp(uChargePower, 0.0, 1.0);
        if (pwr < 0.008 || rankVis < 0.5) {
          vEnv = 0.0;
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          return;
        }

        // STRICTLY RADIAL-INWARD suction speed-needles accelerating into the overcharging arrowhead (ZERO crisscross sticks!)
        // Inner hollow exclusion r >= 0.72 keeps the sculpted giant bow & taut V-bowstring 100% hero-readable!
        float prog = fract(aChMeta.x + uTime * aChMisc.z * (1.15 + pwr * 1.35));
        float invR = safePow(max(0.0, 1.0 - prog), 1.45);
        float curR = 0.72 + invR * aChMeta.y * (0.74 + 0.26 * pwr);
        // Gentle cohesive global rotation around X axis + post-rotation vertical oblate scale (y_min >= +1.7u strictly floor-safe!)
        float slowOrbit = uTime * 0.35 * aChMisc.y;
        vec3 dRad = vec3(aChDir.x, rot2D(aChDir.yz, slowOrbit));
        vec3 targetCenter = vec3(uChargeTargetX + uBowDriftX * 0.55, 0.0, 0.0);
        vec3 offset = vec3(dRad.x * curR, dRad.y * curR * 0.78, dRad.z * curR);
        vec3 center = targetCenter + offset;
        vec3 inwardDir = normalize(-offset);

        float curLen = aChMeta.z * (0.62 + 0.72 * pwr) * (0.40 + 0.60 * invR);
        float curThick = aChMeta.w * (0.72 + 0.86 * pwr);

        vec3 pAlong = center + inwardDir * (position.x * curLen);
        vec4 mvPos = modelViewMatrix * vec4(pAlong, 1.0);
        vec3 dirView = (modelViewMatrix * vec4(inwardDir, 0.0)).xyz;
        float lenXY = length(dirView.xy);
        vec2 perp = (lenXY > 0.002) ? (vec2(-dirView.y, dirView.x) / lenXY) : vec2(0.0, 1.0);
        mvPos.xy += perp * (position.y * curThick * 2.35);

        float edgeFade = smoothstep(0.0, 0.14, prog) * (1.0 - smoothstep(0.78, 0.98, prog));
        vEnv = edgeFade * rankVis * pwr;
        gl_Position = projectionMatrix * mvPos;
      }
    `,fragmentShader:`
      ${N}
      uniform float uIntensity;
      uniform float uSaturation;
      uniform float uGlobalAlpha;
      uniform vec3 uColCore;
      uniform vec3 uColMagenta;
      uniform vec3 uColGold;
      uniform vec3 uColEmerald;
      uniform vec3 uColCyan;
      uniform vec3 uColViolet;
      varying vec2 vUv;
      varying float vHue;
      varying float vEnv;
      void main() {
        if (vEnv < 0.008) discard;
        float u = clamp(vUv.x, 0.0, 1.0);
        float v = abs(clamp(vUv.y, 0.0, 1.0) - 0.5) * 2.0;
        // Bright leading energy head plunging into the bow, needle-tapered tail!
        float headTaper = smoothstep(0.0, 0.36, u) * (1.0 - smoothstep(0.78, 1.0, u));
        float crossLine = exp(-(v * v) * 5.8);
        float a = headTaper * crossLine * vEnv * uGlobalAlpha * 0.95;
        if (a < 0.008) discard;

        vec3 prism = adjustSaturation(
          sampleSpectrum(vHue + u * 0.25, uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
          uSaturation * 1.32
        );
        vec3 col = mix(prism * 1.24, uColCore * 1.30, smoothstep(0.20, 0.78, crossLine) * (0.48 + 0.44 * u));
        gl_FragColor = vec4(col * uIntensity * a, a);
      }
    `}),sl=B(`drawChargeVortex`,new t.Mesh(al,ol),al,ol,L);sl.renderOrder=26;let cl=O.launchBlast,ll=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,vertexShader:`
      ${M}
      attribute float aBlastPart; // 0 = forward cone, 1 = ring A, 2 = ring B, 3 = cross-flash billboard
      uniform float uLaunchBlastProg;
      uniform float uBowDriftX;
      varying vec2 vUv;
      varying float vPart;
      void main() {
        vUv = uv;
        vPart = aBlastPart;
        float p = clamp(uLaunchBlastProg, 0.0, 1.0);
        float snap = 1.0 - exp(-p * 18.0);
        float part = floor(aBlastPart + 0.5);

        if (part > 2.5) {
          // Part 3: View-aligned muzzle anamorphic cross-slash flash at (-1.65, 0, 0)!
          float sc = 0.72 + snap * 0.56;
          vec4 mvCenter = modelViewMatrix * vec4(-1.65 + uBowDriftX * 0.55, 0.0, 0.0, 1.0);
          mvCenter.xy += position.xy * sc;
          gl_Position = projectionMatrix * mvCenter;
          return;
        }

        if (part < 0.5) {
          // Part 0: Forward-tapering razor Mach launch spear-sheath (snug around escaping arrow -> ZERO blunt megaphone!)
          float lenSc = 0.34 + snap * 0.78 + p * 0.16;
          float radSc = 0.46 + snap * 0.62 + p * 0.14;
          float relX = position.x + 1.95;
          vec3 pos = vec3(-1.95 + relX * lenSc + uBowDriftX * 0.55, position.y * radSc, position.z * radSc);
          pos.yz = rot2D(pos.yz, p * 3.8 + uv.x * 1.15);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          return;
        }

        // Parts 1 & 2: Twin NEEDLE-THIN calligraphic muzzle Mach shock-crescents (maxR <= 4.7u, physical width <= 0.22u!)
        float isRing2 = step(1.5, part);
        float ringSc = mix(0.68 + snap * 3.65 + p * 0.40, 0.54 + snap * 2.95 + p * 0.36, isRing2);
        float xPush = mix(0.0, 1.85 * snap, isRing2);
        vec3 pos = vec3(position.x + xPush + uBowDriftX * 0.55, position.y * ringSc, position.z * ringSc);
        pos.yz = rot2D(pos.yz, p * mix(3.4, -4.2, isRing2));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,fragmentShader:`
      ${N}
      uniform float uIntensity;
      uniform float uSaturation;
      uniform float uLaunchBlastProg;
      uniform float uGlobalAlpha;
      uniform vec3 uColCore;
      uniform vec3 uColMagenta;
      uniform vec3 uColGold;
      uniform vec3 uColEmerald;
      uniform vec3 uColCyan;
      uniform vec3 uColViolet;
      varying vec2 vUv;
      varying float vPart;
      void main() {
        float p = clamp(uLaunchBlastProg, 0.0, 1.0);
        if (p > 0.99) discard;
        float part = floor(vPart + 0.5);

        if (part > 2.5) {
          // Part 3: Smoothly needle-tapered muzzle cross-slash flash (strict quad-edge guard -> ZERO square brick ends!)
          vec2 q = (vUv - 0.5) * 2.0;
          vec2 qCirc = vec2(q.x * 1.3548, q.y);
          float r = length(qCirc);
          float qGuardX = 1.0 - smoothstep(0.56, 0.97, abs(q.x));
          float qGuardY = 1.0 - smoothstep(0.56, 0.97, abs(q.y));
          float flashFade = exp(-p * 8.5) * (1.0 - smoothstep(0.36, 0.78, p));
          float hSlash = exp(-abs(q.y) * 42.0) * exp(-abs(q.x) * 2.2) * qGuardX;
          float vSlash = exp(-abs(qCirc.x) * 38.0) * exp(-abs(qCirc.y) * 2.4) * qGuardY;
          vec2 qDiag = rot2D(qCirc, 0.78539816);
          float dSlash = (exp(-abs(qDiag.y) * 40.0) * exp(-abs(qDiag.x) * 2.8)
                        + exp(-abs(qDiag.x) * 40.0) * exp(-abs(qDiag.y) * 2.8)) * qGuardX * qGuardY * 0.72;
          float core = exp(-(r * r) * 24.0) * qGuardX * qGuardY;
          float shape = clamp(core * 1.15 + hSlash * 1.12 + vSlash * 0.95 + dSlash, 0.0, 1.0);
          float crispShape = smoothstep(0.10, 0.72, shape);
          float a = crispShape * flashFade * uGlobalAlpha * 0.96;
          if (a < 0.01) discard;
          vec3 prism = adjustSaturation(
            sampleSpectrum(atan(qCirc.y, qCirc.x + 1e-5) / 6.2831853 + p * 0.8, uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
            uSaturation * 1.38
          );
          vec3 col = mix(prism * 1.32, uColCore * 1.34, smoothstep(0.20, 0.76, shape));
          gl_FragColor = vec4(col * uIntensity, a);
          return;
        }

        if (part < 0.5) {
          // Part 0: Blazing forward-shooting needle-carved plasma Mach spear-cone (ZERO onion bulb, ZERO blunt wall!)
          float u = clamp(vUv.x, 0.0, 1.0);
          float v = clamp(vUv.y, 0.0, 1.0);
          float vAng = v * 6.2831853;
          vec2 cyl = vec2(cos(vAng), sin(vAng));
          float spearRibs = safePow(0.5 + 0.5 * sin(vAng * 10.0 - p * 12.0), 1.85);
          float st = safePow(vnoise(cyl * 8.4 + vec2(u * 3.6 - p * 16.0, 2.3)), 1.45) * (0.38 + 0.62 * spearRibs);
          float erode = 1.0 - smoothstep(0.04, 0.42, p * 1.65 - u * 0.46 - (st - 0.45) * 0.44);
          // Aggressive spear-needle taper ending cleanly BEFORE u = 0.78 (every streak terminates in a sharp plasma lance!)
          float tipFade = smoothstep(0.0, 0.08, u) * (1.0 - smoothstep(0.16, 0.78, u + (0.55 - st) * 0.36));
          float bandCut = smoothstep(0.24, 0.56, st);
          float a = bandCut * tipFade * erode * (1.0 - smoothstep(0.42, 0.94, p)) * uGlobalAlpha * 0.96;
          if (a < 0.01) discard;
          float earlyBoost = 1.0 + 0.22 * (1.0 - smoothstep(0.0, 0.36, p));
          vec3 prism = adjustSaturation(
            sampleSpectrum(fract(v + u * 0.52 - p * 0.95), uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
            uSaturation * 1.42
          );
          vec3 chromaInk = mix(vec3(0.055, 0.014, 0.28), prism * 0.52, 0.42);
          vec3 col = mix(chromaInk, mix(prism * 1.24, uColCore * 1.28, 0.56 * (1.0 - u)), smoothstep(0.14, 0.56, bandCut)) * earlyBoost;
          gl_FragColor = vec4(col * uIntensity, a);
          return;
        }

        // Parts 1 & 2: Twin NEEDLE-THIN Calligraphic Muzzle Mach Shock-Crescents (ZERO chunky neon C-arcs!)
        float u = clamp(vUv.x, 0.0, 1.0);
        float v = clamp(vUv.y, 0.0, 1.0);
        float uAng = u * 6.2831853;
        vec2 cylR = vec2(cos(uAng), sin(uAng));
        float jagR = vnoise(cylR * 8.5 + vec2(p * 12.0 + part * 3.7, part * 2.1));
        float waveA = 0.5 + 0.5 * sin(uAng * 3.0 + part * 2.2 - p * 5.0);
        float lobe = clamp((waveA - mix(0.24, 0.72, p)) / max(0.10, 1.0 - mix(0.24, 0.72, p)), 0.0, 1.0);
        if (lobe < 0.01) discard;
        // Calligraphic tip-pinch across ring thickness so ends taper to razor points!
        float crossD = abs(v - 0.5) * 2.0;
        float tipW = safePow(lobe, 0.78) * mix(0.92, 0.30, p);
        float ringMask = (1.0 - smoothstep(tipW * 0.62, tipW, crossD)) * (0.72 + 0.28 * jagR);
        float a = ringMask * smoothstep(0.0, 0.16, lobe) * (1.0 - smoothstep(0.28, 0.86, p)) * uGlobalAlpha * mix(0.92, 0.76, step(1.5, part));
        if (a < 0.01) discard;
        float hotCore = 1.0 - smoothstep(tipW * 0.22, tipW * 0.55, crossD);

        vec3 prism = adjustSaturation(
          sampleSpectrum(fract(u + part * 0.35 - p * 0.90), uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
          uSaturation * 1.40
        );
        vec3 chromaInk = mix(vec3(0.055, 0.014, 0.28), prism * 0.50, 0.40);
        vec3 col = mix(chromaInk, mix(prism * 1.18, uColCore * 1.24, hotCore * 0.65), smoothstep(0.14, 0.62, ringMask));
        gl_FragColor = vec4(col * uIntensity, a);
      }
    `}),ul=B(`launchMuzzleBlast`,new t.Mesh(cl,ll),cl,ll,L);ul.renderOrder=27;let dl=O.supernovaRings,eu=new t.ShaderMaterial({uniforms:z,transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,vertexShader:`
      ${M}
      attribute float aRingId;
      uniform float uImpactRingProg;
      varying vec2 vUv;
      varying float vRingId;
      varying float vRingProg;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vUv = uv;
        vRingId = aRingId;
        float rId = floor(aRingId + 0.5);
        // Staggered heavy bass-drum cascade for 3 hierarchical through-target shockwave collars (+0ms, +53ms, +106ms)!
        float delay = (rId > 1.5) ? ((rId - 2.0) * 0.036) : 0.0;
        float p = clamp((uImpactRingProg - delay) / max(0.20, 1.0 - delay), 0.0, 1.0);
        vRingProg = p;
        if (uImpactRingProg < delay) {
          vN = vec3(0.0, 0.0, 1.0);
          vV = vec3(0.0, 0.0, 1.0);
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          return;
        }

        // Blistering 35ms punch-out -> HEAVY aerodynamic deceleration drift across 1.48s!
        float snap = 1.0 - exp(-p * 36.0);
        float spin = (snap * 2.4 + p * 2.2) * mix(1.0, -1.0, mod(rId, 2.0));
        vec3 pos;
        vec3 nLocal = vec3(0.0, 0.0, 1.0);

        if (rId < 1.5) {
          // Epicenter Ring 0 (Saturn equatorial R=8.2u) & Ring 1 (Diagonal R=5.8u)
          float maxR = mix(8.20, 5.80, step(0.5, rId));
          float sc = 0.72 + snap * (maxR - 0.72) + p * 0.25;
          pos = position * sc;
          if (rId < 0.5) {
            pos.xz = rot2D(pos.xz, spin);
          } else {
            pos.yz = rot2D(pos.yz, spin);
          }
        } else {
          // 3 Hierarchical True-3D Swept-Back Conical Mach Shock-Collars (POST-SCALE tilt -> NEVER squashed edge-on!)
          float tIdx = rId - 2.0; // 0 = huge exit boom, 1 = mid-wake funnel, 2 = spearhead tip-break funnel
          float maxR = mix(6.05, mix(4.30, 2.65, step(1.5, tIdx)), step(0.5, tIdx));
          float radSc = 0.65 + snap * (maxR - 0.65) + p * 0.26;
          // True aerodynamic swept-back Mach funnel depth (~1.9..2.2u) clearly reading in 3D from EVERY angle!
          float coneDepthSc = 1.05 + snap * 0.90;
          float xStart = mix(1.10, mix(2.70, 4.40, step(1.5, tIdx)), step(0.5, tIdx));
          float xTravel = mix(3.10, mix(5.20, 7.10, step(1.5, tIdx)), step(0.5, tIdx)); // Bounded +4.2u, +7.9u, +11.5u!
          float xOff = xStart + snap * xTravel + p * 0.45;

          vec3 pLocal = vec3(position.x * coneDepthSc, position.y * radSc, position.z * radSc);
          pLocal.yz = rot2D(pLocal.yz, spin * 1.15);
          // Analytical swept-cone outward normal transformed identically so grazing frustum L-folds soften smoothly!
          float rYZ = max(length(position.yz), 1e-4);
          nLocal = normalize(vec3(0.45 * radSc / max(coneDepthSc, 0.2), position.y / rYZ, position.z / rYZ));
          nLocal.yz = rot2D(nLocal.yz, spin * 1.15);
          // Apply 3D oblique tilt strictly AFTER non-uniform scaling so all 3 conical ellipses stay open & never crush edge-on!
          float tiltY = mix(0.40, mix(-0.34, 0.38, step(1.5, tIdx)), step(0.5, tIdx));
          float tiltZ = mix(0.09, mix(-0.08, 0.08, step(1.5, tIdx)), step(0.5, tIdx));
          pLocal.xz = rot2D(pLocal.xz, tiltY);
          pLocal.xy = rot2D(pLocal.xy, tiltZ);
          nLocal.xz = rot2D(nLocal.xz, tiltY);
          nLocal.xy = rot2D(nLocal.xy, tiltZ);
          pos = pLocal + vec3(xOff, 0.0, 0.0);
        }
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        vN = normalize(normalMatrix * nLocal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,fragmentShader:`
      ${N}
      uniform float uIntensity;
      uniform float uSaturation;
      uniform float uImpactRingProg;
      uniform float uGlobalAlpha;
      uniform vec3 uColCore;
      uniform vec3 uColMagenta;
      uniform vec3 uColGold;
      uniform vec3 uColEmerald;
      uniform vec3 uColCyan;
      uniform vec3 uColViolet;
      varying vec2 vUv;
      varying float vRingId;
      varying float vRingProg;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        float p = clamp(vRingProg, 0.0, 1.0);
        if (p <= 0.001 || p > 0.99) discard;
        float u = clamp(vUv.x, 0.0, 1.0);
        float v = clamp(vUv.y, 0.0, 1.0);
        float rId = floor(vRingId + 0.5);
        float isThrough = step(1.5, rId);

        float uAng = u * 6.2831853;
        vec2 cyl = vec2(cos(uAng), sin(uAng));

        if (isThrough > 0.5) {
          float fade = 1.0 - smoothstep(0.40, 0.96, p);
          if (fade < 0.008) discard;
          // THROUGH-TARGET 3D SWEPT MACH SHOCK-COLLARS: razor-smooth leading rim + calligraphic tip-pinch + grazing-softened skirt!
          float vCoord = 1.0 - v; // 1.0 = leading supersonic nose rim (+0.28), 0.0 = trailing swept funnel skirt (-0.92)
          if (vCoord < 0.18) discard;
          float lobeWave = 0.5 + 0.5 * sin(uAng * 3.0 + rId * 2.15 - p * 4.5);
          float lobeCut = mix(0.05, 0.58, p);
          float lobeDome = clamp((lobeWave - lobeCut) / max(0.10, 1.0 - lobeCut), 0.0, 1.0);
          if (lobeDome < 0.01) discard;
          // Calligraphic tip-pinching pinches arc width smoothly to a needle point at breaks (ZERO blunt chopped worm ends!)
          float tipPinch = safePow(lobeDome, 0.72);
          float lipW = mix(0.24, 0.08, p) * max(0.04, tipPinch);
          bool inSkirt = (p < 0.82 && vCoord > 0.18 && vCoord < 0.88);
          bool inLead = (vCoord > 1.0 - lipW);
          if (!inSkirt && !inLead) discard;
          // Smooth grazing-angle silhouette softening -> eliminates sharp polygonal frustum L-bends in close-up!
          float ndv = clamp(abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0);
          float grazing = smoothstep(0.08, 0.36, ndv);

          // Razor-SMOOTH leading supersonic shock lip (ZERO wavy wobble, sleek grazing silhouette in close-up!)
          float leadRim = inLead ? (smoothstep(1.0 - lipW, 1.0 - lipW * 0.34, vCoord) * (1.0 - smoothstep(0.93, 1.0, vCoord)) * (0.35 + 0.65 * grazing)) : 0.0;
          float hotLead = inLead ? (smoothstep(1.0 - lipW * 0.62, 0.94, vCoord) * leadRim) : 0.0;

          // Swept-back translucent supersonic Mach funnel streaks tapering cleanly inside the leading rim (ZERO sharp L-corners!)
          float skirtMask = 0.0;
          if (inSkirt) {
            float skirtEnv = smoothstep(0.18, 0.66, vCoord) * (1.0 - smoothstep(0.72, 0.88, vCoord));
            if (skirtEnv > 0.01) {
              float skirtNoise = safePow(vnoise(cyl * 14.0 + vec2(vCoord * 3.8 - p * 26.0, rId * 3.7)), 1.85);
              skirtMask = skirtEnv * skirtNoise * tipPinch * grazing * (1.0 - smoothstep(0.32, 0.82, p)) * 0.74;
            }
          }

          float totalMask = clamp(leadRim + skirtMask, 0.0, 1.0);
          if (totalMask < 0.02) discard;

          float ringWeight = 0.94 - (rId - 2.0) * 0.06;
          float a = totalMask * smoothstep(0.0, 0.14, lobeDome) * fade * ringWeight * uGlobalAlpha;
          if (a < 0.01) discard;

          float hue = fract(u + rId * 0.27 - p * 0.95);
          vec3 prism = adjustSaturation(
            sampleSpectrum(hue, uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
            uSaturation * 1.42
          );
          vec3 chromaInk = mix(vec3(0.048, 0.012, 0.30), prism * 0.42, 0.34);
          vec3 brightCol = mix(prism * 1.24, uColCore * 1.34, clamp(hotLead * 0.84, 0.0, 0.86));
          vec3 col = mix(chromaInk, brightCol, smoothstep(0.06, 0.32, leadRim * 0.94 + hotLead * 0.96 + skirtMask * 0.88));
          gl_FragColor = vec4(col * uIntensity, a);
          return;
        }

        // EPICENTER SATURN & DIAGONAL RAZOR SHOCK-BLADES (ids 0, 1)
        float fade = 1.0 - smoothstep(0.32, 0.96, p);
        if (fade < 0.008 || v < 0.08) discard;
        float jagA = vnoise(cyl * 9.5 + vec2(p * 11.5 + rId * 3.1, rId * 2.4));
        float jagB = 0.5 + 0.5 * sin(uAng * 16.0 - p * 16.0 + rId * 1.9);
        float sweepLobe = smoothstep(0.16, 0.68, 0.5 + 0.5 * sin(uAng * mix(2.0, 3.0, step(0.5, rId)) + rId * 2.4 - p * 3.2) + (jagA - 0.5) * 0.34);
        if (sweepLobe < 0.01) discard;
        float leadCut = mix(0.48, 0.88, p) + (jagA - 0.5) * 0.20 - jagB * 0.10;
        float outerCut = 0.98 - (1.0 - jagB) * 0.05;
        float leadBlade = smoothstep(leadCut - 0.04, leadCut + 0.03, v) * (1.0 - smoothstep(outerCut - 0.05, outerCut, v));
        float streakWisps = (v < leadCut + 0.05)
          ? (safePow(vnoise(cyl * 18.0 + vec2(v * 3.5 - p * 14.0, rId * 4.3)), 2.5) * smoothstep(0.08, leadCut, v) * (1.0 - smoothstep(leadCut, leadCut + 0.05, v)) * 0.55)
          : 0.0;
        float totalMask = clamp(leadBlade + streakWisps, 0.0, 1.0) * sweepLobe;
        if (totalMask < 0.02) discard;

        float ringWeight = mix(0.92, 0.80, step(0.5, rId));
        float a = totalMask * fade * ringWeight * uGlobalAlpha;
        if (a < 0.01) discard;

        float hue = fract(u + rId * 0.27 - p * 0.95);
        vec3 prism = adjustSaturation(
          sampleSpectrum(hue, uColMagenta, uColGold, uColEmerald, uColCyan, uColViolet),
          uSaturation * 1.42
        );
        vec3 chromaInk = mix(vec3(0.048, 0.012, 0.30), prism * 0.42, 0.34);
        float hotOuterRim = smoothstep(outerCut - 0.16, outerCut - 0.04, v) * leadBlade;
        vec3 brightRing = mix(prism * 1.16, uColCore * 1.20, clamp(hotOuterRim * 0.56, 0.0, 0.60));
        vec3 col = mix(chromaInk, brightRing, smoothstep(0.14, 0.54, leadBlade * 0.90 + hotOuterRim * 0.88 + streakWisps));
        gl_FragColor = vec4(col * uIntensity, a);
      }
    `}),tu=B(`impactSupernovaRings`,new t.Mesh(dl,eu),dl,eu,R);tu.renderOrder=30;let nu=5.02,ru=5.1,iu=5.22,au=6.359999999999999,ou=2.06,su=.48,cu=new t.Vector3(-1,0,0),lu=new t.Vector3(0,1,0),uu=new t.Vector3(0,0,-1),du=new t.Vector3,ed=new t.Vector3,td=new t.Vector3,nd=new t.Vector3,rd=new t.Vector3,id=new t.Vector3,ad=new t.Vector3,od=new t.Vector3,sd=new t.Vector3,cd=new t.Vector3,ld=new t.Matrix4,ud=new t.Quaternion,dd=new t.Quaternion,ef=new t.Matrix3,tf=new t.Matrix4,nf=new t.Matrix4,rf=new t.Matrix4,G=0,af=`starting`,of=`draw`,K=!1,q=!1,J=p,sf=new t.Vector3(1,0,0),cf=0,lf=null,uf=!1,Y=!1,df=-1,X=!1,Z=-1,ep=0,Q=!1,$=-1;function tp(){let e=o.quality===`medium`?.48:o.quality===`high`?.72:1;I.scale.setScalar(o.size),z.uWaveSpeed.value=o.waveSpeed,z.uWaveAmp.value=o.waveAmp,z.uTailSpread.value=o.tailSpread,z.uIntensity.value=o.intensity,z.uStarIntensity.value=o.starIntensity,z.uDensity.value=o.density*e,z.uQualityScale.value=e,z.uSaturation.value=o.saturation,z.uColCore.value.set(o.colorCore),z.uColMagenta.value.set(o.colorMagenta),z.uColGold.value.set(o.colorGold),z.uColEmerald.value.set(o.colorEmerald),z.uColCyan.value.set(o.colorCyan),z.uColViolet.value.set(o.colorViolet);let t=`${o.colorMagenta}|${o.colorGold}|${o.colorEmerald}|${o.colorCyan}|${o.colorViolet}`;if(t!==le){let e=ne(t,z.uColMagenta.value,z.uColGold.value,z.uColEmerald.value,z.uColCyan.value,z.uColViolet.value);re(le),le=t,ue=e,z.uSpectrumTex.value=e}}function np(e){td.copy(e),F.parent&&(F.parent.updateWorldMatrix(!0,!1),F.parent.worldToLocal(td)),F.position.copy(td)}function rp(e){(function(e,t){od.copy(e).normalize();let n=Math.abs(od.y)>.99?uu:lu;return cd.crossVectors(od,n).normalize(),sd.crossVectors(cd,od).normalize(),ld.makeBasis(od,sd,cd),t.setFromRotationMatrix(ld)})(e,ud),F.parent?(F.parent.updateWorldMatrix(!0,!1),F.parent.getWorldQuaternion(dd),F.quaternion.copy(dd).invert().multiply(ud)):F.quaternion.copy(ud)}function ip(){uf=!1,L.position.set(0,0,0),L.quaternion.identity(),L.scale.setScalar(1),R.position.set(au,0,0),R.quaternion.identity(),z.uImpactX.value=au,U.parent!==L&&L.add(U),W.parent!==L&&L.add(W)}function ap(){uf?(F.updateWorldMatrix(!0,!1),I.updateWorldMatrix(!0,!1),nf.copy(I.matrixWorld).invert(),rf.multiplyMatrices(nf,tf),rf.decompose(L.position,L.quaternion,L.scale)):(L.position.set(0,0,0),L.quaternion.identity(),L.scale.setScalar(1))}function op(e,t){z.uImpactX.value=t,R.position.set(t,0,0),e<0?(ts.visible=!1,z.uShardVis.value=0,tc.visible=!1,z.uImpactFlashProg.value=1,ic.visible=!1,z.uImpactSpikeProg.value=1,sc.visible=!1,z.uImpactArcProg.value=1,uc.visible=!1,z.uImpactConeProg.value=1,tl.visible=!1,z.uImpactGlassProg.value=1,il.visible=!1,z.uImpactDomeProg.value=1,tu.visible=!1,z.uImpactRingProg.value=1):(e<2.04?(ts.visible=!0,z.uShardProg.value=v(e/2.02),z.uShardVis.value=1):(ts.visible=!1,z.uShardVis.value=0),e<1.42?(tc.visible=!0,z.uImpactFlashProg.value=v(e/1.44)):(tc.visible=!1,z.uImpactFlashProg.value=1),e<.85?(ic.visible=!0,z.uImpactSpikeProg.value=v(e/.88)):(ic.visible=!1,z.uImpactSpikeProg.value=1),e<1.1?(sc.visible=!0,z.uImpactArcProg.value=v(e/1.12)):(sc.visible=!1,z.uImpactArcProg.value=1),e<1.025?(uc.visible=!0,z.uImpactConeProg.value=v(e/1.04)):(uc.visible=!1,z.uImpactConeProg.value=1),e<1.2?(tl.visible=!0,z.uImpactGlassProg.value=v(e/1.22)):(tl.visible=!1,z.uImpactGlassProg.value=1),e<.925?(il.visible=!0,z.uImpactDomeProg.value=v(e/.96)):(il.visible=!1,z.uImpactDomeProg.value=1),e<1.43?(tu.visible=!0,z.uImpactRingProg.value=v(e/1.48)):(tu.visible=!1,z.uImpactRingProg.value=1))}function sp(e,t=-1,n=-1){if(c&&t<0&&n<0&&J!==`game`){af=`active`,of=`flight`,K=!1,F.visible=!0,z.uTime.value=e,z.uHeadVis.value=x(0,.35,e),z.uHeadForge.value=x(0,.42,e),z.uFlareVis.value=x(.06,.55,e),z.uWingUnfold.value=x(.06,.5,e),z.uBraidVis.value=x(.05,.45,e),z.uTailUnfurl.value=x(.08,.65,e),z.uSurge.value=.25+.25*Math.sin(e*.9),z.uCrystalCharge.value=0,z.uCloseFlow.value=0,z.uHeadShatter.value=0,z.uFinaleBurst.value=0,z.uErosion.value=0,z.uGlobalAlpha.value=1,z.uArrowRoll.value=0,z.uArrowX.value=0,z.uImpactX.value=d,z.uImpactFollowX.value=0,z.uBowVis.value=0,z.uBowDraw.value=0,z.uBowTwang.value=0,z.uBowDriftX.value=0,z.uChargePower.value=0,z.uLaunchBlastProg.value=1,z.uFlightWindVis.value=x(.05,.45,e),z.uFlightClock.value=e*3.85*o.waveSpeed,rt.visible=!0,ot.visible=!0,lt.visible=!0,en.visible=!0,rn.visible=!0,sn.visible=!0,tr.visible=!0,ir.visible=!0,dr.visible=!0,ni.visible=!0,ai.visible=!0,ci.visible=!0,di.visible=!0,na.visible=!0,aa.visible=!0,ca.visible=!0,da.visible=!0,no.visible=!0,us.visible=!0,ao.visible=!1,U.visible=!1,W.visible=!1,is.visible=!1,ss.visible=!1,sl.visible=!1,ul.visible=!1,op(-1,d),I.position.set(0,Math.sin(e*1.65)*.14,Math.cos(e*1.22)*.08);return}let r=J===`game`;if(!r&&e>=u-.015||r&&t>=ou||r&&n>=su){af=`finished`,of=`finished`,K=!0,F.visible=!1,z.uGlobalAlpha.value=0;return}K=!1,F.visible=!0,z.uTime.value=e;let i=r&&Y?e+2.4:e,a=r&&df>=0?df:i,s=r?t:e>=5.219999?Math.max(0,e-iu):-1,l=s>=0;n>=0?(af=`ending`,of=`afterglow`):l?(af=`ending`,of=s<.85?`impact`:`afterglow`):!r&&e>=nu?(af=`active`,of=`strike`):a<1.239999?(af=`starting`,of=`draw`):a<1.72?(af=`active`,of=`release`):(af=`active`,of=`flight`);let f=r&&Y||l?0:b(0,.16,a)*(1-b(1.36,1.54,a)),p=a<1.24?x(.14,1.24,a):a<1.3?Math.cos(v((a-1.24)/.06)*Math.PI*.5):0,m=!l&&a>=1.29&&a<1.54?Math.exp(-(a-1.29)*9.2)*Math.sin((a-1.29)*64)*.82:0,h=uf?0:-S(1.24,.07,a)*32,g=-2.97-.95*p-2.85*p,_=0;if(r&&l)_=ep;else if(a<1.3)_=g+1.65;else if(r||e<nu){let e=a-1.3;_=-1.32*Math.exp(-e*9.5)*(1-y(1.72,1.96,a))}else _=e<ru?-.95*b(nu,ru,e):e<iu?-.95+2.75*v((e-ru)/.1200000000000001)**2:1.8;let C=r?d+ep:au,w=l?10.5*(1-Math.exp(-s*10.8)):0,T=b(.03,.22,a),E=x(.04,.26,a),D=x(.12,.65,a),O=x(.16,.78,a),k=x(.02,.18,a),A=y(1.24,1.46,a),ee=r?.62+.38*Math.sin(e*2.8):.55+.45*(.5+.5*Math.sin(e*3.1))*b(1.42,1.75,e),te=b(1.2,1.38,a)*(l?1-b(0,.14,s):1),j=(r&&Y?e:S(1.18,.24,a))*3.85*o.waveSpeed,ne=!(r&&Y)&&!l&&a<1.32?b(.28,1.22,a)*(1-y(1.24,1.32,a)):0,re=!r&&e>=nu&&e<iu?x(nu,iu,e):0,M=Math.max(ne,re),N=l?S(0,.25,s)*.92:0,P=l?x(0,.055,s):0,ie=l?x(0,2.02,s):0,ae=l?x(.06,.92,s):0,oe=r&&l?1:b(0,.12,a);n>=0?oe*=1-b(0,su,n):l&&(oe*=1-b(1.84,ou,s));let se=(1-x(1.24,1.88,a))*-3.6+e*.45;z.uArrowRoll.value=se,z.uHeadVis.value=T,z.uHeadForge.value=E,z.uFlareVis.value=D,z.uWingUnfold.value=O,z.uBraidVis.value=k,z.uTailUnfurl.value=A,z.uSurge.value=ee,z.uCrystalCharge.value=M,z.uCloseFlow.value=N,z.uHeadShatter.value=P,z.uFinaleBurst.value=ie,z.uErosion.value=ae,z.uGlobalAlpha.value=oe,z.uArrowX.value=_,z.uImpactX.value=C,z.uImpactFollowX.value=w,z.uBowVis.value=f,z.uBowDraw.value=p,z.uBowTwang.value=m,z.uBowDriftX.value=h,z.uChargeTargetX.value=Math.min(-1.4,_+2.6),z.uFlightWindVis.value=te,z.uFlightClock.value=j;let ce=E>.002,le=A>.002;rt.visible=T>.002&&P<.72,ot.visible=ce&&P<.96,en.visible=T>.002&&P<.94,ci.visible=ce&&le&&P<.85,di.visible=ce&&a>=1.32&&P<.88,rn.visible=D>.002&&P<.94,lt.visible=O>.002&&P<.92,sn.visible=k>.002&&ie<.09;let ue=A>.002&&oe>.001;tr.visible=ue&&ae<.99,ir.visible=ue&&ae<.99,dr.visible=ue&&ae<.99,ni.visible=ue&&ae<.99,ai.visible=ue&&ae<.57,da.visible=A>.16&&ae<.96;let de=A>.002;na.visible=de,aa.visible=de,ca.visible=de,no.visible=A>.1;let et=f>.004;if(is.visible=et,ss.visible=et,!(r&&Y)&&a>.02&&a<1.32&&!l?(sl.visible=!0,z.uChargePower.value=b(.02,1.12,a)*(1-y(1.22,1.32,a))):(sl.visible=!1,z.uChargePower.value=0),!(r&&Y)&&a>=1.24&&a<1.5&&!l?(ul.visible=!0,z.uLaunchBlastProg.value=v((a-1.24)/.25)):(ul.visible=!1,z.uLaunchBlastProg.value=1),us.visible=te>.004,!(r&&Y)&&a<1.46&&!l?(ao.visible=!0,z.uAstrolabeX.value=-1.65+h,z.uAstrolabeScale.value=.58+x(0,1.24,a)*.66,z.uAstrolabeVis.value=b(0,.2,a)*(1-b(1.24,1.46,a))*.78,z.uAstrolabeSpin.value=a*(1.85+p*2.25)):(ao.visible=!1,z.uAstrolabeVis.value=0),!(r&&Y)&&a<1.32&&!l)U.parent!==L&&L.add(U),U.visible=!0,z.uCometMode.value=0,z.uCometProg.value=v(a/1.24),z.uCometVis.value=b(.02,.24,a)*(1-b(1.18,1.32,a))*.98;else if(l&&s<1.05){U.parent!==R&&R.add(U),U.visible=!0,z.uCometMode.value=1;let e=v(s/1.02);z.uCometProg.value=v((1-Math.exp(-e*5.8))*.74+e*.26),z.uCometVis.value=y(0,.015,e)*(1-y(.38,.94,e))*.96}else U.visible=!1,z.uCometVis.value=0;if(!(r&&Y)&&a>1.2&&a<1.62&&!l){W.parent!==L&&L.add(W),W.visible=!0,z.uApertureMode.value=0,z.uApertureX.value=-1.45+h*.55;let e=v((a-1.2)/.4);z.uApertureProg.value=v(1-Math.exp(-e*5.2)),z.uApertureVis.value=y(0,.08,e)*(1-y(.28,.96,e))*.92}else if(l&&s<.88){W.parent!==R&&R.add(W),W.visible=!0,z.uApertureMode.value=1,z.uApertureX.value=0;let e=v(s/.86);z.uApertureProg.value=v((1-Math.exp(-e*22))*.82+e*.18),z.uApertureVis.value=(1-y(.42,.96,e))*.96}else W.visible=!1,z.uApertureVis.value=0;op(s,C);let B=b(1.3,1.75,a)*(l?0:r?1:1-b(nu,iu,e)),tt=Math.sin(e*1.65*o.waveSpeed)*.14*B,nt=Math.cos(e*1.22*o.waveSpeed)*.08*B;I.position.set(0,tt,nt),ap()}function cp(e){if(q||!Number.isFinite(e))return;if(T++,J===`game`){G=Math.max(0,e),sp(G,X?Math.max(0,Z):-1,Q?Math.max(0,$):-1);return}let t=c?Math.max(0,e):Math.max(0,Math.min(u,e));G=t,R.quaternion.identity(),sp(t,-1,-1)}function lp(e=new t.Vector3){let n=d+z.uArrowX.value;return e.set(n,0,0),I.updateWorldMatrix(!0,!1),e.applyMatrix4(I.matrixWorld)}function up(e,t){!q&&e&&(ed.copy(e),!Number.isFinite(ed.lengthSq())||ed.lengthSq()<1e-8||(ed.normalize(),sf.copy(ed),rp(ed),t!==void 0&&Number.isFinite(t)&&(cf=Math.max(0,t))>0&&(J=`game`)))}function dp(e={}){q||(T++,J=`game`,c=!1,G=0,K=!1,X=!1,Z=-1,ep=0,Q=!1,$=-1,df=-1,lf=null,Y=!!e.skipDraw,cf=Number.isFinite(e.speed)?Math.max(0,e.speed):0,ip(),e.origin&&np(e.origin),e.direction&&up(e.direction),e.target&&(lf=e.target.clone(),e.direction||(e.origin?du.subVectors(e.target,e.origin):(F.updateWorldMatrix(!0,!1),ad.setFromMatrixPosition(F.matrixWorld),du.subVectors(e.target,ad)),du.lengthSq()>1e-8&&up(du))),sp(0,-1,-1))}function em(e,t){if(q||K||X||Q||e&&(!Number.isFinite(e.x)||!Number.isFinite(e.y)||!Number.isFinite(e.z)))return;T++,J=`game`,c=!1,df=Y?G+2.4:G,X=!0,Z=0,Q=!1,$=-1,cf=0,ep=z.uArrowX.value,I.position.set(0,0,0);let n=d+ep;e&&(F.updateWorldMatrix(!0,!0),lp(id),ad.setFromMatrixPosition(F.matrixWorld),rd.subVectors(id,ad),td.copy(e).sub(rd),np(td)),R.position.set(n,0,0),t&&Number.isFinite(t.lengthSq())&&t.lengthSq()>1e-8?(F.updateWorldMatrix(!0,!0),I.updateWorldMatrix(!0,!1),ef.setFromMatrix4(I.matrixWorld).transpose(),nd.copy(t).normalize().applyMatrix3(ef).normalize(),Number.isFinite(nd.lengthSq())&&nd.lengthSq()>1e-8?R.quaternion.setFromUnitVectors(cu,nd):R.quaternion.identity()):R.quaternion.identity(),sp(G,0,-1),m&&m()}let tm=Object.values(et),nm={group:F,isActiveForRender:()=>!q&&F.visible&&!K&&(G>.001||X||c),glowIntensity:()=>o.glowIntensity};return or.add(nm),tp(),cp(0),{group:F,layers:et,settings:o,duration:u,lifecycle:Object.freeze({start:l.start,end:l.end,hitEnd:ou,draw:l.start,impact:ou,stopFade:su}),get elapsed(){return G},get phase(){return af},get stage(){return of},get finished(){return K},get impacted(){return X},get mode(){return J},get particleCount(){return Math.round(900*o.density)},seek:cp,update:function(e){if(q||K||!Number.isFinite(e)||e<0)return;T++;let t=e*o.speed;if(J===`game`){G+=t;let n=Y?G+2.4:G;if(!X&&!Q){if(!Y&&n>=1.24&&(uf||=(F.updateWorldMatrix(!0,!0),tf.copy(L.matrixWorld),!0)),cf>0&&n>=1.24){let t=e*cf;if(lf){let e=lp(id);if(rd.subVectors(lf,e).dot(sf)<=t){em(lf);return}}{let e=sf,n=t;F.updateWorldMatrix(!0,!1),ad.setFromMatrixPosition(F.matrixWorld).addScaledVector(e,n),np(ad)}}}else X?Z+=t:Q&&($+=t);sp(G,X?Z:-1,Q?$:-1)}else cp(G+t)},reset:function(e={}){if(!q){if(T++,e&&typeof e==`object`){let t=g(e,o);Object.assign(o,t),e.mode!==void 0&&(p=e.mode===`game`?`game`:`showcase`),e.continuous!==void 0&&(c=!!e.continuous),e.onImpact!==void 0&&(m=typeof e.onImpact==`function`?e.onImpact:null),tp()}J=p,cf=0,lf=null,Y=!1,df=-1,X=!1,Z=-1,ep=0,Q=!1,$=-1,K=!1,ip(),cp(0)}},setOptions:function(e={}){if(q||!e||typeof e!=`object`)return;let t=J,n=g(e,o);Object.assign(o,n),e.continuous!==void 0&&(c=!!e.continuous),e.onImpact!==void 0&&(m=typeof e.onImpact==`function`?e.onImpact:null),e.mode!==void 0&&(p=e.mode===`game`?`game`:`showcase`,J=p,t===`game`&&J!==`game`&&(cf=0,lf=null,Y=!1,df=-1,X=!1,Z=-1,Q=!1,$=-1,ip())),tp(),K?F.visible=!1:J===`game`?sp(G,X?Z:-1,Q?$:-1):cp(G)},setContinuous:function(e){q||(T++,(c=!!e)?(J=`showcase`,df=-1,X=!1,Z=-1,Q=!1,$=-1,ip(),cp(Math.max(2,G))):(J=p,df=-1,X=!1,Z=-1,Q=!1,$=-1,ip(),cp(0)))},prewarm:async function(e,n,r){if(q||!e||!n)return!1;let i=T,a=G,s=F.visible,c=X?Z:-1,l=Q?$:-1,u=null,d=null;try{sp(5.34,-1,-1);for(let e=0;e<tm.length;e++)tm[e].visible=!0;F.visible=!0;let i=r||(u=new t.Scene,d=F.parent,u.add(F),u);if(typeof e.compileAsync==`function`?await e.compileAsync(i,n):typeof e.compile==`function`&&e.compile(i,n),o.glowIntensity>.001&&typeof e.getDrawingBufferSize==`function`){let t=typeof e.getRenderTarget==`function`?e.getRenderTarget():null,n,r;t?(n=t.width,r=t.height):(e.getDrawingBufferSize(C),n=C.x,r=C.y);let i=sr(e,h,Math.max(2,n),Math.max(2,r));_.add(i),await i.pipeline.prewarmShaders()}return!0}finally{u&&d?d.add(F):u&&u.remove(F),q||(T===i?(G=a,sp(G,c,l),F.visible=s):sp(G,X?Z:-1,Q?$:-1))}},render:function(e,t,n){if(q||!e||!t||!n)return!1;w.length=0;let r=0;for(let e of or)e.isActiveForRender()&&lr(e.group,t)&&(w.push(e.group),e.glowIntensity()>r&&(r=e.glowIntensity()));if(w.length===0||r<=.001)return e.render(t,n),!1;let i=typeof e.getRenderTarget==`function`?e.getRenderTarget():null,a=typeof e.getActiveCubeFace==`function`?e.getActiveCubeFace():0,o=typeof e.getActiveMipmapLevel==`function`?e.getActiveMipmapLevel():0,s,c;if(i)s=i.width,c=i.height;else if(typeof e.getDrawingBufferSize==`function`)e.getDrawingBufferSize(C),s=C.x,c=C.y;else return e.render(t,n),!1;let l=sr(e,h,s,c);return _.add(l),l.pipeline.render(t,n,w,r,i,a,o),!0},dispose:function(){if(!q){q=!0,or.delete(nm),af=`finished`,of=`finished`,K=!0,F.visible=!1,F.removeFromParent();for(let e of _)cr(e,h);_.clear();for(let e of de)e.dispose?.();de.length=0,on(),ln(s),D(),ee(),re(le)}},fire:dp,hit:em,stop:function(){q||K||X||Q||(T++,J=`game`,c=!1,df=Y?G+2.4:G,Q=!0,$=0,cf=0,sp(G,-1,0))},setDirection:up,setEndpoints:function(e,t,n){!q&&e&&t&&(du.subVectors(t,e),!Number.isFinite(du.lengthSq())||du.lengthSq()<1e-8||(n!==void 0&&Number.isFinite(n)&&n>0?dp({origin:e,direction:du,speed:n,target:t,skipDraw:!1}):(np(e),up(du,n===void 0?0:n),lf=t.clone())))},getTipOffset:function(){return f(o.size)},getTipWorldPosition:lp}}return e.RAINBOW_ARROW=l,e.RAINBOW_ARROW_DEFAULTS=p,e.RAINBOW_ARROW_DURATION=u,e.RAINBOW_ARROW_MAX_PARTICLES=900,e.RAINBOW_ARROW_TIP_LOCAL_X=d,e.createRainbowArrowEffect=ur,e.normalizeRainbowArrowOptions=g,e.rainbowArrowTipOffset=f,e.releaseRainbowArrowCaches=function(){dn&&=(on(),D(),ee(),!1);for(let e of un)ln(e);un.clear()},e.warmupRainbowArrowEffect=function(e,n,r={}){let i=Number.isFinite(r.seed)?r.seed:l.seed,a=r.keepCache!==!1,o=new t.Scene,s=n||new t.PerspectiveCamera(45,1,.1,100),c=ur({...r,seed:i});o.add(c.group);for(let e of Object.values(c.layers))e.visible=!0;if(a){dn||=(an(),E(),A(),!0);let e=i>>>0||1;un.has(e)||(cn(e),un.add(e))}try{e&&typeof e.compile==`function`&&e.compile(o,s)}finally{c.dispose()}},e})({},e),n=t.RAINBOW_ARROW,r=t.RAINBOW_ARROW_DEFAULTS,i=t.RAINBOW_ARROW_DURATION;t.RAINBOW_ARROW_MAX_PARTICLES;var a=t.RAINBOW_ARROW_TIP_LOCAL_X,o=t.createRainbowArrowEffect,s=t.normalizeRainbowArrowOptions,c=t.rainbowArrowTipOffset,l=t.releaseRainbowArrowCaches,u=t.warmupRainbowArrowEffect,d={size:1,speed:1,glowIntensity:1,waveSpeed:1,waveAmp:1,tailSpread:1,intensity:1.05,starIntensity:1.15,saturation:1.15,density:1,colorCore:`#f6fcff`,colorMagenta:`#ff1a8c`,colorGold:`#ffe429`,colorEmerald:`#00f296`,colorCyan:`#00d8ff`,colorViolet:`#7b2cff`,quality:`ultra`};function f(e={}){return o({id:`rainbow-arrow`,seed:4219,lifecycle:{start:1.24,end:2.14}},{...d,...e})}export{n as RAINBOW_ARROW,r as RAINBOW_ARROW_DEFAULTS,i as RAINBOW_ARROW_DURATION,a as RAINBOW_ARROW_TIP_LOCAL_X,f as default,d as defaultOptions,s as normalizeRainbowArrowOptions,c as rainbowArrowTipOffset,l as releaseRainbowArrowCaches,u as warmupRainbowArrowEffect};