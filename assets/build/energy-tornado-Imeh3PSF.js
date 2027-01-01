import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);let l=Object.freeze({size:1,speed:1,startupDuration:.5,sustainDuration:5,dissolveDuration:1,holdSustain:!1,funnelWidth:1.4,spinSpeed:1,swayAmount:1.5,intensity:1.18,inkContrast:1.28,glowIntensity:1,density:1,hitRadius:2.85,pullRadius:4.75,hitHeight:6.75,damageStartDelay:.22,damageEndOffset:.18,hitInterval:.5,moveSpeed:0,leanResponse:1,colorCore:`#f4feff`,colorPrimary:`#24ddff`,colorMid:`#1258ff`,colorInk:`#060c20`,colorAccent:`#7c68ff`,quality:`high`,frustumCulled:!0,seed:48271}),u=Object.freeze({duration:Number((l.startupDuration+l.sustainDuration+l.dissolveDuration).toFixed(3)),start:l.startupDuration,sustain:l.sustainDuration,end:l.dissolveDuration,color:l.colorPrimary,seed:l.seed,maxParticles:446}),d=u.duration,f=Object.freeze([`coreFunnelColumn`,`incandescentCoreSlash`,`innerPlasmaSpine`,`volumetricCrownClouds`,`outerWindMistSheath`,`brightWindRibbons`,`outerVortexScytheArcs`,`tiltedMachShearRings`,`darkInkStormFins`,`stemLightningCoils`,`canopyLightningArcs`,`groundPolarMaelstrom`,`groundSpiralCrescents`,`groundFractureCracks`,`groundDualShockwaveRings`,`groundSuctionStreams`,`groundFoamSprayArcs`,`outerCobaltAuraHalo`,`risingWindCutRings`,`cometEnergySparks`,`swirlingDebrisChips`,`floatingStarMotes`,`groundWakeDustTrails`]),p=Object.freeze({high:{radialSegs:40,heightSegs:28,slashRadialSegs:24,slashHeightSegs:16,sheathRadialSegs:22,sheathHeightSegs:14,cloudRadSegs:32,cloudTubeSegs:10,ribbonSegs:28,scytheSegs:42,machSegs:60,inkFinSegs:34,boltSegs:18,cometSegs:3,groundSegs:18,suctionSegs:14,cometCount:128,debrisCount:144,moteCount:120,wakeCount:40,auraCount:14,auraBoost:1.62},medium:{radialSegs:32,heightSegs:22,slashRadialSegs:20,slashHeightSegs:14,sheathRadialSegs:18,sheathHeightSegs:12,cloudRadSegs:26,cloudTubeSegs:8,ribbonSegs:20,scytheSegs:32,machSegs:44,inkFinSegs:26,boltSegs:14,cometSegs:3,groundSegs:14,suctionSegs:12,cometCount:84,debrisCount:92,moteCount:78,wakeCount:26,auraCount:14,auraBoost:1.72},low:{radialSegs:24,heightSegs:16,slashRadialSegs:16,slashHeightSegs:10,sheathRadialSegs:14,sheathHeightSegs:10,cloudRadSegs:20,cloudTubeSegs:6,ribbonSegs:16,scytheSegs:24,machSegs:34,inkFinSegs:20,boltSegs:12,cometSegs:2,groundSegs:12,suctionSegs:10,cometCount:52,debrisCount:56,moteCount:48,wakeCount:16,auraCount:10,auraBoost:2.05}}),m=Math.PI*2,h=8.6;function g(e,t,n){return e<t?t:e>n?n:e}function _(e,t,n,r){let i=Number(e);return Number.isFinite(i)?g(i,t,n):r}function v(e,t){return typeof e==`string`&&/^#[0-9a-f]{6}$/i.test(e.trim())?e.trim().toLowerCase():t}function y(e,t,n){if(e===t)return n<e?0:1;let r=g((n-e)/(t-e),0,1);return r*r*(3-2*r)}function b(e,t,n){return e+(t-e)*n}function x(e){let t=(Math.floor(e)||1)>>>0;return()=>{t=t+0x6d2b79f5>>>0;let e=Math.imul(t^t>>>15,1|t);return(((e=e+Math.imul(e^e>>>7,61|e)^e)^e>>>14)>>>0)/4294967296}}function S(e=null){try{let t=typeof navigator<`u`?navigator:null,n=t&&typeof t.userAgent==`string`?t.userAgent:``,r=/Android|iPhone|iPad|iPod|Mobile|webOS/i.test(n),i=t&&Number.isFinite(t.hardwareConcurrency)?t.hardwareConcurrency:8,a=typeof window<`u`&&Number.isFinite(window.devicePixelRatio)?window.devicePixelRatio:1;if(e&&typeof e.getContext==`function`){let t=e.getContext();if(t){let e=typeof WebGL2RenderingContext<`u`&&t instanceof WebGL2RenderingContext,n=t.getParameter(t.MAX_TEXTURE_SIZE)||4096,i=t.getExtension(`WEBGL_debug_renderer_info`),o=i?String(t.getParameter(i.UNMASKED_RENDERER_WEBGL)||``):``;if(!e||n<=4096||/SwiftShader|llvmpipe|Mali-4|Adreno\s*\(TM\)\s*[345]/i.test(o))return`low`;if(r||/Intel\(R\)\s*(UHD|HD)|Mali-G|Adreno/i.test(o))return a>=2.5?`low`:`medium`}}if(r)return i<=4?`low`:`medium`;if(i<=4)return`medium`}catch{}return`high`}function C(e={},t=null){let n=e&&typeof e==`object`?e:{},r=`high`;return n.quality===`low`||n.quality===`medium`||n.quality===`high`?r=n.quality:n.quality===`auto`&&(r=S(t)),{size:_(n.size,.3,2.5,l.size),speed:_(n.speed,.2,2.5,l.speed),startupDuration:_(n.startupDuration,.15,1.5,l.startupDuration),sustainDuration:_(n.sustainDuration,.5,20,l.sustainDuration),dissolveDuration:_(n.dissolveDuration,.3,3,l.dissolveDuration),holdSustain:!!n.holdSustain,funnelWidth:_(n.funnelWidth,.55,3.5,l.funnelWidth),spinSpeed:_(n.spinSpeed,.25,2.5,l.spinSpeed),swayAmount:_(n.swayAmount,0,4.5,l.swayAmount),intensity:_(n.intensity,.45,1.85,l.intensity),inkContrast:_(n.inkContrast,0,1.85,l.inkContrast),glowIntensity:_(n.glowIntensity,0,2,l.glowIntensity),density:_(n.density,.2,1,l.density),hitRadius:_(n.hitRadius,.8,6,l.hitRadius),pullRadius:_(n.pullRadius,1.2,9.5,l.pullRadius),hitHeight:_(n.hitHeight,2.5,14,l.hitHeight),damageStartDelay:_(n.damageStartDelay,0,1.2,l.damageStartDelay),damageEndOffset:_(n.damageEndOffset,0,1.5,l.damageEndOffset),hitInterval:_(n.hitInterval,.1,2.5,l.hitInterval),moveSpeed:_(n.moveSpeed,0,12,l.moveSpeed),leanResponse:_(n.leanResponse,0,2,l.leanResponse),colorCore:v(n.colorCore,l.colorCore),colorPrimary:v(n.colorPrimary??n.color,l.colorPrimary),colorMid:v(n.colorMid,l.colorMid),colorInk:v(n.colorInk,l.colorInk),colorAccent:v(n.colorAccent,l.colorAccent),quality:r,frustumCulled:n.frustumCulled===void 0?l.frustumCulled:!!n.frustumCulled,seed:Number.isFinite(Number(n.seed))?Math.floor(Number(n.seed)):l.seed}}function w(e,t=1){let n=g(e,0,1),r=.26*Math.exp(-n*7.2),i=.66+.16*Math.sin(n*Math.PI),a=-.14*Math.exp(-(((n-.36)/.17)**2)),o=2*Math.max(0,(n-.24)/.76)**1.34,s=-.34*Math.max(0,(n-.72)/.28)**1.55;return Math.max(.45,(r+i+a+o+s)*t)}function T(e,t,n){let r=Math.imul(e|0,374761393)+Math.imul(t|0,668265263)+Math.imul(n|0,0x55fdc781);return(((r=Math.imul(r^r>>>13,0x4bf19f61))^r>>>16)>>>0)/4294967296}function E(e,t,n,r){let i=0,a=.52,o=n;for(let n=0;n<3;n++){let s=(e+n*.3713)*o,c=(t+n*.6187)*o,l=Math.floor(s),u=Math.floor(c),d=s-l,f=c-u,p=d*d*(3-2*d),m=f*f*(3-2*f),h=(l%o+o)%o,g=(h+1)%o,_=(u%o+o)%o,v=(_+1)%o,y=r+n*97,b=T(h,_,y),x=T(g,_,y),S=T(h,v,y),C=T(g,v,y),w=(b+(x-b)*p)*(1-m)+(S+(C-S)*p)*m;i+=a*w,o*=2,a*=.5}return g((i-.455)*1.08+.44,0,1)}let D=null;function ee(){if(!D){let e=new Uint8Array(65536),t=1/128,n=0;for(let r=0;r<128;r++){let i=r*t;for(let r=0;r<128;r++){let a=r*t;e[n++]=Math.round(E(a,i,3,17)*255),e[n++]=Math.round(E(a,i,5,131)*255),e[n++]=Math.round(E(a,i,4,293)*255),e[n++]=Math.round(E(a,i,6,467)*255)}}D=e}let e=new t.DataTexture(D,128,128,t.RGBAFormat,t.UnsignedByteType);return e.wrapS=t.RepeatWrapping,e.wrapT=t.RepeatWrapping,e.magFilter=t.LinearFilter,e.minFilter=t.LinearFilter,e.generateMipmaps=!1,e.needsUpdate=!0,e}let O=`
float evalFunnelRadius(float h, float widthScale) {
  float hc = clamp(h, 0.0, 1.0);
  float rootFlare = 0.26 * exp(-hc * 7.2);
  float lowerBody = 0.66 + 0.16 * sin(hc * 3.14159265);
  float waistPinch = -0.14 * exp(-pow((hc - 0.36) / 0.17, 2.0));
  float upperFlare = 2.00 * pow(max(0.0, (hc - 0.24) / 0.76), 1.34);
  float crownRoll = -0.34 * pow(max(0.0, (hc - 0.72) / 0.28), 1.55);
  return max(0.45, (rootFlare + lowerBody + waistPinch + upperFlare + crownRoll) * widthScale);
}

vec2 evalSpineXZ(float h, float vTime, float swayAmp, vec2 leanXZ) {
  float hc = clamp(h, 0.0, 1.0);
  float t = vTime * 1.48;
  float sCurveA = sin(hc * 4.5238934 - 0.44) * 0.58 * pow(hc + 0.0001, 0.70);
  float sCurveB = sin(hc * 6.7858401 + 0.92) * 0.20 * hc;
  float cx = cos(t) * sCurveA - sin(t * 0.78) * sCurveB;
  float cz = sin(t) * sCurveA + cos(t * 0.78) * sCurveB;
  float dragCurve = pow(hc + 0.0001, 1.42);
  return vec2(cx, cz) * swayAmp + leanXZ * dragCurve;
}
`,k=`
uniform sampler2D uNoiseTex;

float fbmP3(vec2 p) { return texture2D(uNoiseTex, p * 0.33333334).r; }
float fbmP4(vec2 p) { return texture2D(uNoiseTex, p * 0.25).b; }
float fbmP5(vec2 p) { return texture2D(uNoiseTex, p * 0.20).g; }
float fbmP6(vec2 p) { return texture2D(uNoiseTex, p * 0.16666667).a; }
float fbmTex(vec2 p) { return texture2D(uNoiseTex, p * 0.25).b; }
float fbmTexAlt(vec2 p) { return texture2D(uNoiseTex, p * 0.16666667 + vec2(0.37, 0.19)).a; }
`;function A(e,n=12.2,r=3.375){return e.boundingSphere=new t.Sphere(new t.Vector3(0,r,0),n),e}function j(e,n,r=0,i=1,a=0){let o=e+1,s=n+1,c=o*s,l=new Float32Array(c*3),u=new Float32Array(c*3),d=new Float32Array(c*2),f=new Float32Array(c),p=new Uint16Array(e*n*6),h=0;for(let t=0;t<s;t++){let s=t/n,c=r+(i-r)*s;for(let t=0;t<o;t++){let n=t/e,r=n*m,i=Math.cos(r),o=Math.sin(r);l[h*3]=i,l[h*3+1]=c,l[h*3+2]=o,u[h*3]=i,u[h*3+1]=0,u[h*3+2]=o,d[h*2]=n,d[h*2+1]=s,f[h]=a,h++}}let g=0;for(let t=0;t<n;t++)for(let n=0;n<e;n++){let e=t*o+n,r=e+1,i=(t+1)*o+n,a=i+1;p[g++]=e,p[g++]=i,p[g++]=r,p[g++]=r,p[g++]=i,p[g++]=a}let _=new t.BufferGeometry;return _.setAttribute(`position`,new t.BufferAttribute(l,3)),_.setAttribute(`normal`,new t.BufferAttribute(u,3)),_.setAttribute(`uv`,new t.BufferAttribute(d,2)),_.setAttribute(`aShellId`,new t.BufferAttribute(f,1)),_.setIndex(new t.BufferAttribute(p,1)),A(_)}function te(e,n){let r=e.attributes.position.count,i=r+n.attributes.position.count,a=new Float32Array(i*3);a.set(e.attributes.position.array,0),a.set(n.attributes.position.array,r*3);let o=new Float32Array(i*3);o.set(e.attributes.normal.array,0),o.set(n.attributes.normal.array,r*3);let s=new Float32Array(i*2);s.set(e.attributes.uv.array,0),s.set(n.attributes.uv.array,r*2);let c=new Float32Array(i);c.set(e.attributes.aShellId.array,0),c.set(n.attributes.aShellId.array,r);let l=e.index.array,u=n.index.array,d=new Uint16Array(l.length+u.length);d.set(l,0);for(let e=0;e<u.length;e++)d[l.length+e]=u[e]+r;e.dispose(),n.dispose();let f=new t.BufferGeometry;return f.setAttribute(`position`,new t.BufferAttribute(a,3)),f.setAttribute(`normal`,new t.BufferAttribute(o,3)),f.setAttribute(`uv`,new t.BufferAttribute(s,2)),f.setAttribute(`aShellId`,new t.BufferAttribute(c,1)),f.setIndex(new t.BufferAttribute(d,1)),A(f)}function ne(e,n){let r=e.length,i=0,a=0;for(let t=0;t<r;t++){let r=e[t].segs||n;i+=(r+1)*2,a+=r*6}let o=new Float32Array(i*3),s=new Float32Array(i*2),c=new Float32Array(i*4),l=new Float32Array(i*4),u=new Float32Array(i*4),d=new Float32Array(i),f=new Uint16Array(a),p=0,m=0;for(let t=0;t<r;t++){let r=e[t],i=r.segs||n,a=i+1,h=p;for(let e=0;e<a;e++){let n=e/i;for(let e=0;e<2;e++){let i=e===0?-1:1;o[p*3]=n,o[p*3+1]=i,o[p*3+2]=t,s[p*2]=n,s[p*2+1]=e,c[p*4]=r.hStart,c[p*4+1]=r.hEnd,c[p*4+2]=r.thetaStart,c[p*4+3]=r.turns,l[p*4]=r.radiusMult,l[p*4+1]=r.halfWidth,l[p*4+2]=r.tiltAngle,l[p*4+3]=r.speedPhase,u[p*4]=r.radialArch??0,u[p*4+1]=r.variant??0,u[p*4+2]=r.speedMult??1,u[p*4+3]=r.opacity??1,d[p]=r.kind??0,p++}}for(let e=0;e<i;e++){let t=h+e*2,n=t+1,r=t+2,i=t+3;f[m++]=t,f[m++]=n,f[m++]=r,f[m++]=r,f[m++]=n,f[m++]=i}}let h=new t.BufferGeometry;return h.setAttribute(`position`,new t.BufferAttribute(o,3)),h.setAttribute(`uv`,new t.BufferAttribute(s,2)),h.setAttribute(`aRibbonA`,new t.BufferAttribute(c,4)),h.setAttribute(`aRibbonB`,new t.BufferAttribute(l,4)),h.setAttribute(`aRibbonC`,new t.BufferAttribute(u,4)),h.setAttribute(`aRibbonKind`,new t.BufferAttribute(d,1)),h.setIndex(new t.BufferAttribute(f,1)),A(h)}function re(e,n){let r=e.length,i=n+1,a=r*i*2,o=r*n*6,s=new Float32Array(a*3),c=new Float32Array(a*2),l=new Float32Array(a*4),u=new Float32Array(a*4),d=new Float32Array(a*4),f=new Uint16Array(o),p=0,m=0;for(let t=0;t<r;t++){let r=e[t],a=p;for(let e=0;e<i;e++){let i=e/n;for(let e=0;e<2;e++){let n=e===0?-1:1;s[p*3]=i,s[p*3+1]=n,s[p*3+2]=t,c[p*2]=i,c[p*2+1]=e,l[p*4]=r.hStart,l[p*4+1]=r.hEnd,l[p*4+2]=r.thetaStart,l[p*4+3]=r.turns,u[p*4]=r.radiusMult,u[p*4+1]=r.halfWidth,u[p*4+2]=r.jitter,u[p*4+3]=r.seed,d[p*4]=+!!r.isCanopy,d[p*4+1]=r.speedMult??1,d[p*4+2]=r.kinks??9,d[p*4+3]=r.bright??1,p++}}for(let e=0;e<n;e++){let t=a+e*2,n=t+1,r=t+2,i=t+3;f[m++]=t,f[m++]=n,f[m++]=r,f[m++]=r,f[m++]=n,f[m++]=i}}let h=new t.BufferGeometry;return h.setAttribute(`position`,new t.BufferAttribute(s,3)),h.setAttribute(`uv`,new t.BufferAttribute(c,2)),h.setAttribute(`aBoltA`,new t.BufferAttribute(l,4)),h.setAttribute(`aBoltB`,new t.BufferAttribute(u,4)),h.setAttribute(`aBoltC`,new t.BufferAttribute(d,4)),h.setIndex(new t.BufferAttribute(f,1)),A(h)}function ie(e,n,r,i,a=.03,o=.03){let s=e+1,c=n+1,l=new Float32Array(s*c*3),u=new Float32Array(s*c*2),d=new Uint16Array(e*n*6),f=0;for(let t=0;t<c;t++){let c=t/n,d=r+(i-r)*c,p=a+(o-a)*c;for(let t=0;t<s;t++){let n=t/e,r=n*m;l[f*3]=Math.cos(r)*d,l[f*3+1]=p,l[f*3+2]=Math.sin(r)*d,u[f*2]=n,u[f*2+1]=c,f++}}let p=0;for(let t=0;t<n;t++)for(let n=0;n<e;n++){let e=t*s+n,r=e+1,i=(t+1)*s+n,a=i+1;d[p++]=e,d[p++]=r,d[p++]=i,d[p++]=r,d[p++]=a,d[p++]=i}let g=new t.BufferGeometry;return g.setAttribute(`position`,new t.BufferAttribute(l,3)),g.setAttribute(`uv`,new t.BufferAttribute(u,2)),g.setIndex(new t.BufferAttribute(d,1)),A(g,h,.3)}function ae(e,n){let r=e.length,i=0,a=0;for(let t=0;t<r;t++){let r=e[t].segs||n;i+=(r+1)*2,a+=r*6}let o=new Float32Array(i*3),s=new Float32Array(i*2),c=new Float32Array(i*4),l=new Float32Array(i*4),u=new Float32Array(i*4),d=new Float32Array(i),f=new Uint16Array(a),p=0,m=0;for(let t=0;t<r;t++){let i=e[t],a=i.segs||n,h=a+1,g=p;for(let e=0;e<h;e++){let n=e/a;for(let e=0;e<2;e++){let a=e===0?-1:1;o[p*3]=n,o[p*3+1]=a,o[p*3+2]=t,s[p*2]=n,s[p*2+1]=e,c[p*4]=i.rStart,c[p*4+1]=i.rEnd,c[p*4+2]=i.thetaStart,c[p*4+3]=i.thetaSweep,l[p*4]=i.width,l[p*4+1]=i.liftStart,l[p*4+2]=i.liftEnd,l[p*4+3]=i.phase,u[p*4]=i.bankAngle??0,u[p*4+1]=i.speedMult??1,u[p*4+2]=i.brightWeight??1,u[p*4+3]=t/Math.max(1,r),d[p]=i.kind??0,p++}}for(let e=0;e<a;e++){let t=g+e*2,n=t+1,r=t+2,i=t+3;f[m++]=t,f[m++]=r,f[m++]=n,f[m++]=r,f[m++]=i,f[m++]=n}}let g=new t.BufferGeometry;return g.setAttribute(`position`,new t.BufferAttribute(o,3)),g.setAttribute(`uv`,new t.BufferAttribute(s,2)),g.setAttribute(`aArcA`,new t.BufferAttribute(c,4)),g.setAttribute(`aArcB`,new t.BufferAttribute(l,4)),g.setAttribute(`aArcC`,new t.BufferAttribute(u,4)),g.setAttribute(`aArcKind`,new t.BufferAttribute(d,1)),g.setIndex(new t.BufferAttribute(f,1)),A(g,h,.8)}function oe(e,n,r,i){let a=new t.InstancedBufferGeometry,o=new Float32Array([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0]),s=new Float32Array([0,0,1,0,1,1,0,1]),c=new Uint16Array([0,1,2,0,2,3]);return a.setAttribute(`position`,new t.BufferAttribute(o,3)),a.setAttribute(`uv`,new t.BufferAttribute(s,2)),a.setIndex(new t.BufferAttribute(c,1)),a.setAttribute(`aSeedA`,new t.InstancedBufferAttribute(n,4)),a.setAttribute(`aSeedB`,new t.InstancedBufferAttribute(r,i)),a.instanceCount=e,A(a)}function se(e,n,r,i){let a=n+1,o=.38,s=1/o,c=[],l=[],u=[];for(let e=0;e<2;e++){let t=c.length/3;for(let t=0;t<a;t++){let r=t/n,i=(r-.5)*o,a=Math.sin(i)*s,u=(Math.cos(i)-1)*s,d=.06*(Math.sin(Math.min(1,r*1.12)*Math.PI*.89)**.78*(.14+.86*r)),f=Math.sin(i),p=Math.cos(i);for(let t=0;t<2;t++){let n=t===0?-1:1;e===0?c.push(a,n*d,u):c.push(a+f*n*d,0,u+p*n*d),l.push(r,t)}}for(let e=0;e<n;e++){let n=t+e*2,r=n+1,i=n+2,a=n+3;u.push(n,r,i,i,r,a)}}let d=new t.InstancedBufferGeometry;return d.setAttribute(`position`,new t.Float32BufferAttribute(c,3)),d.setAttribute(`uv`,new t.Float32BufferAttribute(l,2)),d.setIndex(new t.BufferAttribute(new Uint16Array(u),1)),d.setAttribute(`aSeedA`,new t.InstancedBufferAttribute(r,4)),d.setAttribute(`aSeedB`,new t.InstancedBufferAttribute(i,4)),d.instanceCount=e,A(d)}function ce(e,n,r){let i=[[.092,.022,.014],[.036,.038,.064],[-.062,.024,.044],[-.088,.012,-.026],[-.02,.034,-.062],[.046,-.028,-.048],[.022,-.036,.048],[-.038,-.032,-.014]],a=[[0,2,1],[0,3,2],[0,4,3],[0,5,4],[0,1,5],[1,2,6],[2,3,6],[6,3,7],[3,4,7],[4,5,7],[5,1,6],[6,7,5]],o=new Float32Array(i.length*3);for(let e=0;e<i.length;e++)o[e*3]=i[e][0],o[e*3+1]=i[e][1],o[e*3+2]=i[e][2];let s=new Uint16Array(a.length*3),c=new t.Vector3,l=new t.Vector3,u=new t.Vector3,d=new t.Vector3,f=new t.Vector3,p=new t.Vector3,m=new t.Vector3;for(let e=0;e<a.length;e++){let[t,n,r]=a[e];if(c.set(i[t][0],i[t][1],i[t][2]),l.set(i[n][0],i[n][1],i[n][2]),u.set(i[r][0],i[r][1],i[r][2]),d.subVectors(l,c),f.subVectors(u,c),p.crossVectors(d,f),m.copy(c).add(l).add(u).multiplyScalar(1/3),p.dot(m)<0){let e=n;n=r,r=e}s[e*3]=t,s[e*3+1]=n,s[e*3+2]=r}let h=new t.InstancedBufferGeometry;return h.setAttribute(`position`,new t.BufferAttribute(o,3)),h.setIndex(new t.BufferAttribute(s,1)),h.computeVertexNormals(),h.setAttribute(`aSeedA`,new t.InstancedBufferAttribute(n,4)),h.setAttribute(`aSeedB`,new t.InstancedBufferAttribute(r,3)),h.instanceCount=e,A(h)}let M=null,N=0,P=new Map;function le(e){let n=p[e],r=x(l.seed),i=j(n.radialSegs,n.heightSegs,0,1,0),a=function(e,t,n,r){return te(j(e,t,0,1,0),j(n,r,.04,.94,1))}(n.radialSegs,n.heightSegs,n.sheathRadialSegs,n.sheathHeightSegs),o=function(e,t,n,r){return te(j(e,t,.02,.95,0),j(n,r,.66,.99,1))}(n.slashRadialSegs,n.slashHeightSegs,n.cloudRadSegs,n.cloudTubeSegs),s=j(18,16,.02,.94,0),c=[{kind:0,hStart:.14,hEnd:.28,thetaStart:.3,turns:.72,radiusMult:1.24,halfWidth:.205,tiltAngle:.58,speedPhase:0,radialArch:.3,variant:.1,speedMult:1.12,opacity:.98},{kind:0,hStart:.12,hEnd:.25,thetaStart:3.45,turns:.7,radiusMult:1.22,halfWidth:.185,tiltAngle:.6,speedPhase:.3,radialArch:.26,variant:.2,speedMult:1.16,opacity:.94},{kind:0,hStart:.08,hEnd:.27,thetaStart:2.2,turns:.86,radiusMult:1.07,halfWidth:.165,tiltAngle:.44,speedPhase:.2,radialArch:.07,variant:.32,speedMult:1.08,opacity:.94},{kind:0,hStart:.24,hEnd:.44,thetaStart:4.35,turns:.88,radiusMult:1.07,halfWidth:.165,tiltAngle:.46,speedPhase:.5,radialArch:.08,variant:.46,speedMult:1,opacity:.93},{kind:0,hStart:.4,hEnd:.6,thetaStart:1.25,turns:.84,radiusMult:1.07,halfWidth:.175,tiltAngle:.5,speedPhase:.7,radialArch:.09,variant:.62,speedMult:1.08,opacity:.94},{kind:0,hStart:.56,hEnd:.76,thetaStart:3.7,turns:.78,radiusMult:1.06,halfWidth:.185,tiltAngle:.54,speedPhase:.1,radialArch:.08,variant:.78,speedMult:.92,opacity:.92},{kind:0,hStart:.68,hEnd:.87,thetaStart:.85,turns:.72,radiusMult:1.06,halfWidth:.185,tiltAngle:.56,speedPhase:.6,radialArch:.08,variant:.92,speedMult:.88,opacity:.92},{kind:3,segs:n.scytheSegs,hStart:.16,hEnd:.34,thetaStart:1.4,turns:.52,radiusMult:1.26,halfWidth:.34,tiltAngle:.74,speedPhase:.1,radialArch:.68,variant:.14,speedMult:1.15,opacity:.95},{kind:3,segs:n.scytheSegs,hStart:.24,hEnd:.44,thetaStart:4.55,turns:.5,radiusMult:1.28,halfWidth:.36,tiltAngle:.72,speedPhase:.4,radialArch:.74,variant:.3,speedMult:1.06,opacity:.95},{kind:3,segs:n.scytheSegs,hStart:.4,hEnd:.62,thetaStart:.45,turns:.48,radiusMult:1.26,halfWidth:.38,tiltAngle:.76,speedPhase:.7,radialArch:.82,variant:.48,speedMult:1.02,opacity:.94},{kind:3,segs:n.scytheSegs,hStart:.52,hEnd:.76,thetaStart:3.55,turns:.46,radiusMult:1.24,halfWidth:.4,tiltAngle:.78,speedPhase:.2,radialArch:.88,variant:.66,speedMult:.94,opacity:.94},{kind:3,segs:n.scytheSegs,hStart:.7,hEnd:1.02,thetaStart:2.05,turns:.46,radiusMult:1.2,halfWidth:.42,tiltAngle:.72,speedPhase:.5,radialArch:.94,variant:.82,speedMult:.88,opacity:.95},{kind:3,segs:n.scytheSegs,hStart:.74,hEnd:1.04,thetaStart:5.2,turns:.44,radiusMult:1.2,halfWidth:.4,tiltAngle:.74,speedPhase:.8,radialArch:.88,variant:.95,speedMult:.84,opacity:.93},{kind:4,segs:n.machSegs,hStart:.34,hEnd:.34,thetaStart:0,turns:1,radiusMult:1.48,halfWidth:.22,tiltAngle:.14,speedPhase:.12,radialArch:.12,variant:.22,speedMult:1.18,opacity:.92},{kind:4,segs:n.machSegs,hStart:.62,hEnd:.62,thetaStart:2.1,turns:1,radiusMult:1.38,halfWidth:.24,tiltAngle:-.16,speedPhase:.48,radialArch:.14,variant:.56,speedMult:1.02,opacity:.94},{kind:4,segs:n.machSegs,hStart:.84,hEnd:.84,thetaStart:4.2,turns:1,radiusMult:1.32,halfWidth:.26,tiltAngle:.13,speedPhase:.82,radialArch:.16,variant:.86,speedMult:.9,opacity:.93}];for(let e=0;e<6;e++)c.push({kind:2,hStart:.1,hEnd:.1,thetaStart:e*1.15,turns:.72+e%2*.14,radiusMult:1.1+e%3*.05,halfWidth:.086+e%2*.024,tiltAngle:(e%2==0?1:-1)*(.24+e%3*.08),speedPhase:e/6,radialArch:.07,variant:e/6,speedMult:.9+e%3*.12,opacity:.92});let u=ne(c,n.ribbonSegs),d=ne([{kind:1,segs:n.inkFinSegs,hStart:.64,hEnd:.96,thetaStart:.42,turns:.28,radiusMult:1.04,halfWidth:.6,tiltAngle:.54,speedPhase:0,radialArch:.54,variant:.08,speedMult:.78,opacity:.99},{kind:1,segs:n.inkFinSegs,hStart:.62,hEnd:.92,thetaStart:3.6,turns:.26,radiusMult:1.03,halfWidth:.48,tiltAngle:.52,speedPhase:.5,radialArch:.44,variant:.18,speedMult:.82,opacity:.98},{kind:1,hStart:.12,hEnd:.24,thetaStart:.85,turns:.52,radiusMult:1.05,halfWidth:.145,tiltAngle:.46,speedPhase:.1,radialArch:.06,variant:.3,speedMult:1.04,opacity:.94},{kind:1,hStart:.22,hEnd:.34,thetaStart:3.9,turns:.54,radiusMult:1.05,halfWidth:.165,tiltAngle:.44,speedPhase:.3,radialArch:.07,variant:.42,speedMult:1.02,opacity:.96},{kind:1,hStart:.32,hEnd:.46,thetaStart:2.15,turns:.5,radiusMult:1.05,halfWidth:.185,tiltAngle:.42,speedPhase:.5,radialArch:.08,variant:.54,speedMult:.98,opacity:.97},{kind:1,hStart:.44,hEnd:.58,thetaStart:5.2,turns:.48,radiusMult:1.05,halfWidth:.195,tiltAngle:.44,speedPhase:.7,radialArch:.08,variant:.66,speedMult:.96,opacity:.96},{kind:1,hStart:.54,hEnd:.68,thetaStart:1.8,turns:.46,radiusMult:1.05,halfWidth:.195,tiltAngle:.46,speedPhase:.2,radialArch:.08,variant:.78,speedMult:.92,opacity:.94},{kind:1,hStart:.64,hEnd:.76,thetaStart:4.55,turns:.4,radiusMult:1.04,halfWidth:.165,tiltAngle:.48,speedPhase:.6,radialArch:.07,variant:.88,speedMult:.88,opacity:.9},{kind:1,segs:n.ribbonSegs+4,hStart:.18,hEnd:.35,thetaStart:5.8,turns:.46,radiusMult:1.14,halfWidth:.165,tiltAngle:.54,speedPhase:.4,radialArch:.34,variant:.93,speedMult:1.08,opacity:.95},{kind:1,segs:n.ribbonSegs+4,hStart:.38,hEnd:.56,thetaStart:2.75,turns:.44,radiusMult:1.13,halfWidth:.17,tiltAngle:.52,speedPhase:.8,radialArch:.32,variant:.98,speedMult:1.02,opacity:.95},{kind:1,segs:n.inkFinSegs,hStart:.2,hEnd:.38,thetaStart:1.95,turns:.42,radiusMult:1.18,halfWidth:.25,tiltAngle:.68,speedPhase:.2,radialArch:.52,variant:.36,speedMult:1.06,opacity:.97},{kind:1,segs:n.inkFinSegs,hStart:.48,hEnd:.7,thetaStart:5.05,turns:.4,radiusMult:1.16,halfWidth:.27,tiltAngle:.66,speedPhase:.6,radialArch:.58,variant:.72,speedMult:.92,opacity:.97}],Math.max(14,Math.round(n.ribbonSegs*.8))),f=[];for(let e=0;e<6;e++){let t=.06+e%3*.14;f.push({isCanopy:!1,hStart:t,hEnd:t+.3+e%2*.08,thetaStart:e/6*m,turns:.88+e%2*.26,radiusMult:1.06+e%3*.04,halfWidth:.074+e%2*.018,jitter:.15,kinks:10,seed:e*19.3+4.7,speedMult:.92+e%3*.16,bright:.95})}for(let e=0;e<6;e++){let t=.04+e%3*.18;f.push({isCanopy:!1,hStart:t,hEnd:t+.22+e%2*.06,thetaStart:e/6*m+.52,turns:.62+e%2*.2,radiusMult:1.14+e%3*.05,halfWidth:.044+e%2*.012,jitter:.22,kinks:12,seed:e*31.7+57.3,speedMult:1.24+e%3*.18,bright:.88})}for(let e=0;e<6;e++)f.push({isCanopy:!0,hStart:.64+e%3*.05,hEnd:.82+e%2*.09,thetaStart:e/6*m+.42,turns:.52+e%2*.16,radiusMult:1.02+e%3*.03,halfWidth:.074+e%2*.016,jitter:.11,kinks:11,seed:e*27.9+103.1,speedMult:.82+e%3*.14,bright:.96});let g=re(f,n.boltSegs),_=new t.PlaneGeometry(9.6,9.6);_.rotateX(-Math.PI/2),A(_,h,.02);let v=[{kind:0,segs:n.groundSegs,rStart:3.85,rEnd:.88,thetaStart:0,thetaSweep:3.25,width:1.32,liftStart:.04,liftEnd:.64,phase:0,bankAngle:.14,speedMult:1,brightWeight:1},{kind:0,segs:n.groundSegs,rStart:3.4,rEnd:.82,thetaStart:2.15,thetaSweep:3.15,width:1.12,liftStart:.04,liftEnd:.58,phase:.3,bankAngle:.16,speedMult:1.08,brightWeight:.96},{kind:0,segs:n.groundSegs,rStart:3.08,rEnd:.78,thetaStart:4.3,thetaSweep:3.05,width:1.02,liftStart:.05,liftEnd:.54,phase:.6,bankAngle:.18,speedMult:.94,brightWeight:.96},{kind:0,segs:n.groundSegs,rStart:2.48,rEnd:.66,thetaStart:1.1,thetaSweep:3.65,width:.82,liftStart:.08,liftEnd:.76,phase:.2,bankAngle:.28,speedMult:1.24,brightWeight:.98},{kind:0,segs:n.groundSegs,rStart:2.32,rEnd:.62,thetaStart:4.22,thetaSweep:3.55,width:.78,liftStart:.08,liftEnd:.72,phase:.7,bankAngle:.3,speedMult:1.18,brightWeight:.96},{kind:0,segs:n.groundSegs,rStart:4.18,rEnd:2.25,thetaStart:3.05,thetaSweep:2.65,width:.76,liftStart:.03,liftEnd:.22,phase:.5,bankAngle:.1,speedMult:.88,brightWeight:.94},{kind:0,segs:n.groundSegs,rStart:3.2,rEnd:1.05,thetaStart:.8,thetaSweep:2.4,width:.62,liftStart:.06,liftEnd:1.25,phase:.1,bankAngle:.44,speedMult:1.16,brightWeight:.95},{kind:0,segs:n.groundSegs,rStart:3.1,rEnd:1,thetaStart:2.4,thetaSweep:2.35,width:.58,liftStart:.06,liftEnd:1.18,phase:.4,bankAngle:.42,speedMult:1.22,brightWeight:.94},{kind:0,segs:n.groundSegs,rStart:3.3,rEnd:1.08,thetaStart:3.95,thetaSweep:2.45,width:.64,liftStart:.06,liftEnd:1.32,phase:.7,bankAngle:.46,speedMult:1.1,brightWeight:.95},{kind:0,segs:n.groundSegs,rStart:2.95,rEnd:.96,thetaStart:5.5,thetaSweep:2.3,width:.56,liftStart:.06,liftEnd:1.12,phase:.9,bankAngle:.4,speedMult:1.26,brightWeight:.93}];for(let e=0;e<8;e++){let t=e/8*m+.35;v.push({kind:2,segs:n.suctionSegs+2,rStart:3.65+e%2*.32,rEnd:1.68+e%3*.2,thetaStart:t,thetaSweep:1.8+e%2*.35,width:.88+e%2*.18,liftStart:.08,liftEnd:.78+e%3*.18,phase:e*.13,bankAngle:.28+e%2*.08,speedMult:.86+e%3*.12,brightWeight:.92})}for(let e=0;e<14;e++){let t=e/14*m+(r()-.5)*.24;v.push({kind:1,segs:n.suctionSegs,rStart:4.65+r()*1.05,rEnd:1.05+r()*.4,thetaStart:t,thetaSweep:1.6+r()*.72,width:.24+r()*.1,liftStart:.04,liftEnd:.64+r()*.36,phase:r(),bankAngle:.24,speedMult:.94+r()*.38,brightWeight:.9+r()*.1})}let y=ae(v,n.groundSegs),b=ie(32,2,.5,3.15,.05,.16),S=n.auraCount,C=new Float32Array(S*4),w=new Float32Array(S*2),T=Math.floor(S*.42);for(let e=0;e<S;e++){let t=e>=T,i=t?e-T:e,a=t?S-T:T;C[e*4]=t?.55+r()*.45:r()*.45,C[e*4+1]=i/Math.max(1,a)*m+(r()-.5)*.3,C[e*4+2]=t?2.75+r()*1.9:.14+i/Math.max(1,a-1)*.78,C[e*4+3]=t?4.3+r()*1.65:3.35+r()*1.3,w[e*2]=r(),w[e*2+1]=t?n.auraBoost:n.auraBoost*.72}let E=oe(S,C,w,2),D=n.cometCount,ee=new Float32Array(D*4),O=new Float32Array(D*4);for(let e=0;e<D;e++){let t=r();ee[e*4]=r(),ee[e*4+1]=r()*m,ee[e*4+2]=1.15+r()*.52,ee[e*4+3]=.36+r()*.46,O[e*4]=.58+r()*.76,O[e*4+1]=r(),O[e*4+2]=t,O[e*4+3]=(e+.5)/D}let k=se(D,n.cometSegs,ee,O),M=n.debrisCount,N=new Float32Array(M*4),P=new Float32Array(M*3);for(let e=0;e<M;e++){let t=e%3*(m/3)+(r()-.5)*.9,n=e%5==0;N[e*4]=r(),N[e*4+1]=t,N[e*4+2]=1.18+r()*.78,N[e*4+3]=.26+r()*.38,P[e*3]=n?.82+r()*.42:.38+r()**1.4*.52,P[e*3+1]=4.2+r()*6.8,P[e*3+2]=(e+.5)/M}let le=ce(M,N,P),F=n.moteCount,I=new Float32Array(F*4),ue=new Float32Array(F*3),de=Math.round(F*.22);for(let e=0;e<F;e++){let t=e<de;I[e*4]=r(),I[e*4+1]=r()*m,I[e*4+2]=t?2.85+r()*3.4:2.25+r()*4.2,I[e*4+3]=.08+r()*.2,ue[e*3]=t?.32+r()*.18:.12+r()**1.7*.15,ue[e*3+1]=t?.56+r()*.44:r(),ue[e*3+2]=(e+.5)/F}let et=oe(F,I,ue,3),tt=n.wakeCount,nt=new Float32Array(tt*4),rt=new Float32Array(tt*2);for(let e=0;e<tt;e++)nt[e*4]=r(),nt[e*4+1]=r()*m,nt[e*4+2]=2.65+r()*1.9,nt[e*4+3]=.95+r()*.92,rt[e*2]=r(),rt[e*2+1]=(e+.5)/tt;let it=oe(tt,nt,rt,2);return{coreBackGeo:i,coreAndSheathGeo:a,frontAddGeo:o,innerSpineGeo:s,brightAndRisingGeo:u,darkInkGeo:d,lightningGeo:g,groundPlaneGeo:_,groundSweepGeo:y,shockRingGeo:b,auraGeo:E,cometGeo:k,debrisGeo:le,moteGeo:et,wakeGeo:it,allGeos:[i,a,o,s,u,d,g,_,y,b,E,k,le,et,it]}}function F(e){let t=P.get(e);if(t&&(t.refCount=Math.max(0,t.refCount-1),t.refCount===0)){for(let e=0;e<t.assets.allGeos.length;e++)t.assets.allGeos[e].dispose();P.delete(e)}}let I=`
attribute float aShellId;

uniform float uVisualTime;
uniform float uSpinSpeed;
uniform float uSwayAmount;
uniform float uFunnelWidth;
uniform float uHeight;
uniform float uDissolve;
uniform vec2 uLeanXZ;
uniform float uRadiusMult;
uniform float uRadiusOffset;
uniform float uSheathMult;

varying vec2 vUv;
varying float vH;
varying float vAngle;
varying float vNdv;
varying float vWaveRidge;
varying float vShellId;

${O}

void main() {
  float theta = atan(position.z, position.x);
  float h = position.y;
  vUv = uv;
  vH = h;
  vAngle = theta;
  vShellId = aShellId;

  float t = uVisualTime * uSpinSpeed;
  float rMult = mix(uRadiusMult, uSheathMult, step(0.5, aShellId));
  float rOff  = mix(uRadiusOffset, 0.08, step(0.5, aShellId));

  float baseR = evalFunnelRadius(h, uFunnelWidth) * rMult;
  float twist = theta + h * 11.5 - t * 4.4;
  float ribA = sin(twist) * 0.042;
  float ribB = sin(theta * 2.0 + h * 18.0 - t * 5.2) * 0.018;
  float topZone = smoothstep(0.54, 1.0, h);
  float crownUndulate = (sin(theta * 2.0 - t * 2.4) * 0.022 + sin(theta * 3.0 + t * 1.8) * 0.012) * topZone;
  float crownBillow = sin(theta * 2.0 + h * 7.5 - t * 2.8) * 0.036 * topZone;
  vWaveRidge = ribA + ribB + crownBillow;

  float hActive = clamp(h + crownUndulate, 0.0, 1.02);
  float dissolveSpread = uDissolve > 0.001 ? uDissolve * (0.28 + 0.44 * h + 0.18 * sin(theta * 3.0 + t)) : 0.0;
  float r = (baseR * (1.0 + vWaveRidge) + rOff) * (1.0 + dissolveSpread);

  vec2 spine = evalSpineXZ(h, uVisualTime, uSwayAmount, uLeanXZ);
  vec3 pos = vec3(spine.x + cos(theta) * r, hActive * uHeight, spine.y + sin(theta) * r);

  float rNext = evalFunnelRadius(min(1.0, h + 0.04), uFunnelWidth) * rMult;
  float slope = (rNext - baseR) / max(0.001, 0.04 * uHeight);
  vec3 objN = normalize(vec3(cos(theta), -slope * 0.65, sin(theta)));

  vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
  vec3 viewN = normalize(normalMatrix * objN);
  vNdv = abs(dot(viewN, normalize(-mvPos.xyz)));
  gl_Position = projectionMatrix * mvPos;
}
`,ue=`
uniform float uVisualTime;
uniform float uSpinSpeed;
uniform float uIntensity;
uniform float uInkContrast;
uniform float uGlowIntensity;
uniform float uRise;
uniform float uDissolve;
uniform float uHitPulse;
uniform float uEruptSurge;
uniform float uLayerRole; // 0=Combined Front Core + Sheath, 1=Back Core
uniform float uShowCore;
uniform float uShowSheath;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorMid;
uniform vec3 uColorInk;
uniform vec3 uColorAccent;

varying vec2 vUv;
varying float vH;
varying float vAngle;
varying float vNdv;
varying float vWaveRidge;
varying float vShellId;

${k}

void main() {
  float t = uVisualTime * uSpinSpeed;

  // Fast early path for Outer Wind-Mist Sheath (vShellId > 0.5) -> skips 75% of core funnel ALU!
  if (uLayerRole < 0.5 && vShellId > 0.5) {
    if (uShowSheath < 0.5 || uDissolve > 0.26) discard;
    float ends = smoothstep(0.06, 0.20, vH) * (1.0 - smoothstep(0.38, 0.64, vH));
    if (ends < 0.01) discard;
    float fresnelSoft = pow(smoothstep(0.30, 0.88, vNdv), 2.30);
    if (fresnelSoft < 0.01) discard;

    float warpA = fbmP3(vec2(vUv.x * 3.0 + vH * 10.5 - t * 2.20, vH * 6.2 - t * 2.50));
    float filaments = fbmP6(vec2(vUv.x * 6.0 + vH * 22.0 - t * 4.00 + warpA * 1.40, vH * 13.0 - t * 4.50));
    float shred = fbmP3(vec2(vUv.x * 9.0 + vH * 28.0 - t * 5.10 + warpA * 1.75, vH * 16.5 - t * 5.60));
    float riseMask = 1.0;
    if (uRise < 0.999) {
      float riseWave = uRise * 1.04 - 0.01;
      float riseSpiral = sin((vUv.x * 3.0 + vH * 5.6 - t * 4.6) * 6.2831853 + warpA * 4.2) * 0.11 + (filaments - 0.5) * 0.18;
      riseMask = 1.0 - smoothstep(-0.14, 0.02, vH - (riseWave + riseSpiral));
      if (riseMask < 0.01) discard;
    }
    float dissMask = 1.0;
    if (uDissolve > 0.001) {
      float dissWave = -0.22 + uDissolve * 1.78 - vH * 0.14 + sin(vAngle * 3.0 + warpA * 4.2) * 0.22 * uDissolve;
      dissMask = smoothstep(dissWave - 0.13, dissWave + 0.13, shred * 0.88 + filaments * 0.12);
    }
    float sharpRidge = pow(clamp(1.0 - abs(shred * 2.0 - 1.0), 0.0, 1.0), 2.15);
    float fineWind = sin((vUv.x * 2.0 + vH * 13.5 - t * 3.90) * 6.2831853 + filaments * 3.8) * 0.5 + 0.5;
    float sheathDiss = 1.0 - smoothstep(0.02, 0.24, uDissolve);
    float density = fresnelSoft * ends * (0.20 + 0.84 * fineWind) * (0.36 + 0.86 * sharpRidge);
    float a = smoothstep(0.24 + uDissolve * 0.72, 0.52 + uDissolve * 0.62, density) * riseMask * dissMask * sheathDiss * 0.28;
    if (a < 0.01) discard;
    vec3 col = mix(uColorMid * 1.08, uColorPrimary * 1.18, smoothstep(0.24, 0.64, density));
    col *= uIntensity * (0.98 + 0.16 * uGlowIntensity);
    gl_FragColor = vec4(col, clamp(a, 0.0, 0.52));
    return;
  }

  if (uLayerRole < 0.5 && uShowCore < 0.5) discard;
  if (vNdv < 0.04 || (uLayerRole > 0.5 && vH > 0.89)) discard;

  // 4 Hardware Bilinear Periodic Texture Taps (replaces 48 procedural hash21/mod loops!)
  float warpA = fbmP3(vec2(vUv.x * 3.0 + vH * 10.5 - t * 2.20, vH * 6.2 - t * 2.50));
  float warpB = fbmP5(vec2(vUv.x * 5.0 + vH * 16.5 - t * 3.10 + warpA * 1.50, vH * 10.0 - t * 3.60));
  float filaments = fbmP6(vec2(vUv.x * 6.0 + vH * 22.0 - t * 4.00 + warpB * 1.85, vH * 13.0 - t * 4.50 + warpA * 1.10));
  float shred = fbmP3(vec2(vUv.x * 9.0 + vH * 28.0 - t * 5.10 + warpA * 1.75, vH * 16.5 - t * 5.60));

  float rBase = clamp(1.0 - abs(shred * 2.0 - 1.0), 0.0, 1.0);
  float sharpRidge = rBase * rBase;
  float shearedWind = sin((vUv.x + vH * 6.2 - t * 2.50) * 6.2831853 + warpA * 4.2 + warpB * 2.6) * 0.5 + 0.5;
  float fineWind = sin((vUv.x * 2.0 + vH * 13.5 - t * 3.90) * 6.2831853 + filaments * 3.8) * 0.5 + 0.5;
  float microRipple = sin((vUv.x * 3.0 + vH * 21.5 - t * 5.20) * 6.2831853 + shred * 3.4) * 0.5 + 0.5;
  float mr2 = microRipple * microRipple;
  float carvedTrough = smoothstep(0.20, 0.66, filaments * 0.52 + shearedWind * 0.30 + fineWind * 0.18);
  float fluidDensity = filaments * 0.42 + shearedWind * sqrt(shearedWind) * 0.26 + fineWind * fineWind * 0.22 + sharpRidge * 0.22 + mr2 * 0.14;

  float heroWave = sin((vUv.x + vH * 5.8 - t * 2.35) * 6.2831853 + warpA * 3.8 + (warpB - 0.5) * 2.8) * 0.5 + 0.5;
  float hw3 = heroWave * heroWave * heroWave;
  float plasmaStream = smoothstep(0.46, 0.88, hw3 * (0.54 + 0.78 * filaments));

  // Rise & Dissolve Gated (0 ALU wasted during 5s sustain!)
  float riseMask = 1.0;
  float riseCrest = 0.0;
  if (uRise < 0.999) {
    float riseWave = uRise * 1.04 - 0.01;
    float tendrilA = sin((vUv.x * 3.0 + vH * 5.6 - t * 4.6) * 6.2831853 + warpA * 4.2);
    float tendrilB = sin((vUv.x * 5.0 - vH * 3.6 - t * 6.0) * 6.2831853 + warpB * 3.6);
    float riseDist = vH - (riseWave + tendrilA * 0.11 + tendrilB * 0.055 + (filaments - 0.5) * 0.18 + (shred - 0.5) * 0.10);
    riseMask = 1.0 - smoothstep(-0.14, 0.02, riseDist);
    if (riseMask < 0.01) discard;
    riseCrest = smoothstep(-0.20, -0.02, riseDist) * riseMask * (1.0 - smoothstep(0.86, 1.0, uRise)) * (0.45 + 0.55 * sharpRidge);
  }

  float dissMask = 1.0;
  float bodyDissFade = 1.0;
  float tearEdge = 0.0;
  float evapBoost = 0.0;
  if (uDissolve > 0.001) {
    float tearNoise = fbmP6(vec2(vUv.x * 6.0 + vH * 12.0 - t * 2.7, vH * 9.5));
    float shredMix = shred * 0.52 + tearNoise * 0.48;
    float azBreak = sin(vAngle * 3.0 + warpA * 4.2) * 0.22 * uDissolve;
    float backLead = uLayerRole > 0.5 ? 0.16 : 0.0;
    float dissWave = -0.22 + uDissolve * 1.78 + backLead - vH * 0.14 + azBreak;
    dissMask = smoothstep(dissWave - 0.13, dissWave + 0.13, shredMix * 0.88 + filaments * 0.12);
    bodyDissFade = 1.0 - smoothstep(0.24, 0.80, uDissolve);
    evapBoost = smoothstep(0.05, 0.46, uDissolve);
    tearEdge = smoothstep(0.04, 0.22, uDissolve) * (1.0 - smoothstep(0.80, 1.0, uDissolve))
             * smoothstep(0.08, 0.50, dissMask) * (1.0 - smoothstep(0.50, 0.92, dissMask));
  }

  float chaliceZone = smoothstep(0.46, 0.84, vH);
  float footRadiantLift = 1.0 - smoothstep(0.0, 0.20, vH);
  float crownFroth = exp(-pow((vH - 0.80) / 0.22, 2.0)) * (0.28 + 0.36 * carvedTrough);
  float energy = clamp(
    plasmaStream * (0.50 + 0.16 * chaliceZone) +
    fluidDensity * (0.62 + 0.26 * chaliceZone) * (0.44 + 0.68 * carvedTrough) +
    max(-0.18, vWaveRidge * 0.82) +
    crownFroth +
    footRadiantLift * 0.14 +
    riseCrest * 0.42 +
    uHitPulse * 0.09 +
    uEruptSurge * 0.11,
    0.0,
    1.56
  );

  float topAsym = sin(vAngle * 2.0 - t * 2.2) * 0.05 + cos(vAngle * 3.0 + t * 1.6) * 0.03;
  float topBreak = warpA * 0.11 + filaments * 0.10 + topAsym;
  float edgeBreak = mix(0.16, 0.54, uDissolve) + (1.0 - filaments) * 0.14;
  float edgeFeather = smoothstep(edgeBreak * 0.40, edgeBreak + 0.22, vNdv);
  float botFade = smoothstep(0.0, 0.09 + (1.0 - shearedWind) * 0.07, vH);
  float topFade = uLayerRole > 0.5
    ? (1.0 - smoothstep(0.66 - warpA * 0.10, 0.88, vH))
    : (1.0 - smoothstep(0.80 - topBreak - uDissolve * 0.30, 0.98 - uDissolve * 0.24, vH));

  float alpha = edgeFeather * botFade * topFade * riseMask * dissMask * bodyDissFade;
  if (uLayerRole > 0.5) alpha *= 0.86 * (1.0 - smoothstep(0.04, 0.34, uDissolve));
  if (alpha < 0.015) discard;

  float rimBase = clamp(1.0 - vNdv, 0.0, 1.0);
  float rim = rimBase * rimBase;
  float coreAlphaGate = smoothstep(0.32, 0.72, alpha) * (1.0 - evapBoost * 0.74);
  float curveWrap = smoothstep(0.24, 0.54, vNdv);
  float inkCreviceNoise = (1.0 - filaments) * 0.52 + (1.0 - shearedWind) * 0.30 + (1.0 - sharpRidge) * 0.18;
  float inkTearMask = smoothstep(0.48, 0.72, inkCreviceNoise) * smoothstep(0.14, 0.34, vH) * (1.0 - evapBoost * 0.88) * clamp(uInkContrast * 0.82, 0.0, 1.0);

  vec3 cJetInk = uColorInk * 0.14;
  vec3 cInkBase = mix(cJetInk, mix(uColorInk * 0.55, uColorMid * 0.75, 0.55), clamp(1.0 - uInkContrast * 0.82 + evapBoost * 0.88, 0.0, 0.96));
  vec3 cInkValley = mix(cInkBase, mix(uColorMid, uColorPrimary, 0.30), footRadiantLift * 0.38);

  vec3 col = mix(cInkValley, uColorMid * 1.04, smoothstep(0.26, 0.48, energy));
  float jewelBand = smoothstep(0.22, 0.46, energy) * (1.0 - smoothstep(0.48, 0.74, energy));
  col = mix(col, mix(uColorMid, uColorAccent, 0.72) * 1.18, jewelBand * 0.42);
  col = mix(col, uColorPrimary * 1.08, smoothstep(0.46, 0.70, energy));
  float fineSilk = mr2 * microRipple * sharpRidge;
  col = mix(col, mix(uColorPrimary * 1.20, uColorCore, 0.44), (smoothstep(0.70, 0.90, energy) * (0.48 + 0.52 * microRipple) + fineSilk * 0.52) * (0.45 + 0.55 * curveWrap));
  float crestRazor = (smoothstep(0.90, 1.18, energy) * (0.36 + 0.64 * sharpRidge) + smoothstep(1.18, 1.42, energy) * 0.22) * curveWrap;
  col = mix(col, uColorCore, clamp(crestRazor, 0.0, 0.88) * coreAlphaGate);
  col = mix(col, cJetInk, inkTearMask * (1.0 - smoothstep(0.66, 0.92, energy)) * 0.90);

  vec3 vividEdge = mix(mix(cJetInk, uColorMid * 1.05, smoothstep(0.28, 0.52, energy)), uColorPrimary * 1.18, smoothstep(0.48, 0.78, energy));
  col = mix(vividEdge, col, smoothstep(0.18, 0.68, alpha));

  if (uLayerRole > 0.5) {
    col = mix(mix(cJetInk, uColorMid, 0.32), col * 0.72, 0.70);
  }

  vec3 prismRimCol = mix(uColorAccent * 1.32, uColorPrimary * 1.24, smoothstep(0.44, 0.82, energy));
  col = mix(col, prismRimCol, rim * (0.36 + 0.54 * smoothstep(0.28, 0.78, energy)) * 0.62);
  col += mix(uColorPrimary, uColorCore, coreAlphaGate * 0.58) * riseCrest * 0.48;
  col += uColorPrimary * tearEdge * 1.25;

  gl_FragColor = vec4(col * uIntensity * (0.95 + 0.11 * uGlowIntensity), clamp(alpha * 0.98, 0.0, 0.99));
}
`,de=`
attribute float aShellId;

uniform float uVisualTime;
uniform float uSpinSpeed;
uniform float uSwayAmount;
uniform float uFunnelWidth;
uniform float uHeight;
uniform float uDissolve;
uniform vec2 uLeanXZ;

varying vec2 vUv;
varying float vH;
varying float vAngle;
varying float vNdv;
varying float vShellId;

${O}

void main() {
  float theta = atan(position.z, position.x);
  float h = position.y;
  vUv = uv;
  vH = h;
  vAngle = theta;
  vShellId = aShellId;

  float t = uVisualTime * uSpinSpeed;
  float baseR = evalFunnelRadius(h, uFunnelWidth);
  float isCrown = step(0.5, aShellId);

  float r;
  float yH;
  if (isCrown > 0.5) {
    float crestWave = (sin(theta * 2.0 - t * 2.3) * 0.044 + cos(theta * 3.0 + t * 1.8) * 0.024) * smoothstep(0.25, 1.0, uv.y);
    float bell = sin(clamp(uv.y, 0.0, 1.0) * 3.14159265);
    float wave = sin(theta * 2.0 + h * 11.5 - t * 4.4) * 0.042 + cos(theta * 3.0 - t * 2.4) * 0.020;
    r = baseR * (1.03 + 0.055 * bell + wave) * (1.0 + uDissolve * 0.34);
    yH = h + crestWave;
  } else {
    float ribA = sin(theta + h * 11.5 - t * 4.4) * 0.042;
    float ribB = sin(theta * 2.0 + h * 18.0 - t * 5.2) * 0.018;
    float topZone = smoothstep(0.54, 1.0, h);
    float crownUndulate = (sin(theta * 2.0 - t * 2.4) * 0.022 + sin(theta * 3.0 + t * 1.8) * 0.012) * topZone;
    float crownBillow = sin(theta * 2.0 + h * 7.5 - t * 2.8) * 0.036 * topZone;
    float dissolveSpread = uDissolve > 0.001 ? uDissolve * (0.28 + 0.44 * h + 0.18 * sin(theta * 3.0 + t)) : 0.0;
    r = (baseR * 1.04 * (1.0 + ribA + ribB + crownBillow) + 0.02) * (1.0 + dissolveSpread);
    yH = clamp(h + crownUndulate, 0.0, 1.02);
  }

  vec2 spine = evalSpineXZ(h, uVisualTime, uSwayAmount, uLeanXZ);
  vec3 pos = vec3(spine.x + cos(theta) * r, yH * uHeight, spine.y + sin(theta) * r);

  float rNext = evalFunnelRadius(min(1.0, h + 0.04), uFunnelWidth);
  float slope = (rNext - baseR) / max(0.001, 0.04 * uHeight);
  vec3 objN = normalize(vec3(cos(theta), -slope * 0.62, sin(theta)));

  vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
  vec3 viewN = normalize(normalMatrix * objN);
  vNdv = abs(dot(viewN, normalize(-mvPos.xyz)));
  gl_Position = projectionMatrix * mvPos;
}
`,et=`
uniform float uVisualTime;
uniform float uSpinSpeed;
uniform float uIntensity;
uniform float uGlowIntensity;
uniform float uRise;
uniform float uDissolve;
uniform float uHitPulse;
uniform float uEruptSurge;
uniform float uShowSlash;
uniform float uShowCrown;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorMid;
uniform vec3 uColorAccent;

varying vec2 vUv;
varying float vH;
varying float vAngle;
varying float vNdv;
varying float vShellId;

${k}

void main() {
  float t = uVisualTime * uSpinSpeed;

  if (vShellId > 0.5) {
    // volumetricCrownClouds (strictly convex open crown veil)
    if (uShowCrown < 0.5 || uDissolve > 0.64) discard;
    float rimSoft = pow(smoothstep(0.14, 0.80, vNdv), 1.60);
    float warpA = fbmP3(vec2(vUv.x * 3.0 + vH * 10.5 - t * 2.3, vH * 6.5 - t * 2.6));
    float fil = fbmP6(vec2(vUv.x * 6.0 + vH * 22.0 - t * 4.1 + warpA * 1.6, vH * 12.0 - t * 4.4));
    float topEdgeSculpt = 0.56 + warpA * 0.28 + sin(vAngle * 3.0 - t * 2.2) * 0.10;
    float vertEnv = smoothstep(0.0, 0.24, vUv.y) * (1.0 - smoothstep(topEdgeSculpt * 0.72, min(1.0, topEdgeSculpt + 0.22), vUv.y));
    float streakA = sin((vUv.x + vH * 6.2 - t * 2.65) * 6.2831853 + warpA * 3.8) * 0.5 + 0.5;
    float streakB = sin((vUv.x * 2.0 + vH * 13.8 - t * 4.10) * 6.2831853 + fil * 3.6) * 0.5 + 0.5;
    float sharp = pow(streakA, 2.5) * 0.60 + pow(streakB, 3.0) * 0.48;

    float riseMask = 1.0;
    if (uRise < 0.999) {
      float riseDist = vH - (uRise * 1.04 - 0.01 + (streakA - 0.5) * 0.14 + (fil - 0.5) * 0.14);
      riseMask = 1.0 - smoothstep(-0.14, 0.02, riseDist);
      if (riseMask < 0.01) discard;
    }

    float dissFade = uDissolve > 0.001 ? ((1.0 - smoothstep(0.08, 0.58, uDissolve)) * smoothstep(0.0, 0.34, fil - uDissolve * 1.32)) : 1.0;
    float density = rimSoft * vertEnv * sharp * (0.45 + 0.85 * fil);
    float alpha = smoothstep(0.18 + uDissolve * 0.48, 0.62 + uDissolve * 0.38, density) * riseMask * dissFade * 0.42;
    if (alpha < 0.012) discard;

    vec3 col = mix(mix(uColorMid, uColorAccent, 0.58) * 1.08, uColorPrimary * 1.14, smoothstep(0.18, 0.56, density));
    col = mix(col, uColorCore, smoothstep(0.66, 0.94, density) * 0.50);
    col *= uIntensity * (0.80 + 0.16 * uGlowIntensity + uHitPulse * 0.12);
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.50));
    return;
  }

  // incandescentCoreSlash (2 texture taps total instead of 6 procedural fbmPeriodic loops!)
  if (uShowSlash < 0.5) discard;
  float ends = smoothstep(0.02, 0.12, vH) * (1.0 - smoothstep(0.68, 0.86, vH));
  if (ends < 0.01) discard;

  float warpA = fbmP3(vec2(vUv.x * 3.0 + vH * 10.5 - t * 2.20, vH * 6.2 - t * 2.50));
  float teeth = fbmP4(vec2(vUv.x * 8.0 + vH * 18.0 - t * 4.6, vH * 14.0));
  float riseMask = 1.0;
  float riseCrest = 0.0;
  if (uRise < 0.999) {
    float riseDist = vH - (uRise * 1.04 - 0.01 + sin((vUv.x * 3.0 + vH * 5.6 - t * 4.6) * 6.2831853 + warpA * 4.2) * 0.11 + (teeth - 0.5) * 0.16);
    riseMask = 1.0 - smoothstep(-0.14, 0.02, riseDist);
    if (riseMask < 0.01) discard;
    riseCrest = smoothstep(-0.20, -0.02, riseDist) * riseMask * (1.0 - smoothstep(0.86, 1.0, uRise));
  }

  float dissFade = 1.0;
  if (uDissolve > 0.001) {
    float dissWave = -0.22 + uDissolve * 1.78 - vH * 0.14 + sin(vAngle * 3.0 + warpA * 4.2) * 0.22 * uDissolve;
    dissFade = smoothstep(dissWave - 0.13, dissWave + 0.13, teeth) * (1.0 - smoothstep(0.24, 0.80, uDissolve));
  }

  float edgeFeather = smoothstep(0.14, 0.52, vNdv);
  float slashWave = sin((vUv.x + vH * 6.0 - t * 2.55) * 6.2831853 + warpA * 3.8) * 0.5 + 0.5;
  float sharp = pow(slashWave, 11.5) * (0.58 + 0.86 * teeth) + riseCrest * 0.62;
  float a = smoothstep(0.30 + uDissolve * 0.65, 0.70 + uDissolve * 0.55, sharp * ends) * edgeFeather * riseMask * dissFade;
  a *= (0.56 + 0.20 * uGlowIntensity + uEruptSurge * 0.22);
  if (a < 0.01) discard;

  vec3 col = mix(uColorPrimary, uColorCore, smoothstep(0.42, 0.84, sharp)) * uIntensity * (1.06 + uHitPulse * 0.18 + riseCrest * 0.28);
  gl_FragColor = vec4(col, clamp(a, 0.0, 0.80));
}
`,tt=`
uniform float uVisualTime;
uniform float uSpinSpeed;
uniform float uSwayAmount;
uniform float uFunnelWidth;
uniform float uHeight;
uniform float uDissolve;
uniform vec2 uLeanXZ;

varying vec2 vUv;
varying float vH;
varying float vAngle;
varying float vNdv;

${O}

void main() {
  float theta = atan(position.z, position.x);
  float h = position.y;
  vUv = uv;
  vH = h;
  vAngle = theta;

  float helicalCore = 0.30 + 0.07 * sin(h * 14.0 - uVisualTime * 9.0 * uSpinSpeed + theta * 2.0);
  float r = evalFunnelRadius(h, uFunnelWidth) * helicalCore * (1.0 - uDissolve * 0.42);

  vec2 spine = evalSpineXZ(h, uVisualTime, uSwayAmount, uLeanXZ);
  vec3 pos = vec3(spine.x + cos(theta) * r, h * uHeight, spine.y + sin(theta) * r);

  vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
  vec3 viewN = normalize(normalMatrix * normalize(vec3(cos(theta), 0.0, sin(theta))));
  vNdv = abs(dot(viewN, normalize(-mvPos.xyz)));
  gl_Position = projectionMatrix * mvPos;
}
`,nt=`
uniform float uVisualTime;
uniform float uSpinSpeed;
uniform float uIntensity;
uniform float uGlowIntensity;
uniform float uRise;
uniform float uEruptSurge;
uniform float uDissolve;
uniform float uHitPulse;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorMid;

varying vec2 vUv;
varying float vH;
varying float vAngle;
varying float vNdv;

${k}

void main() {
  float t = uVisualTime * uSpinSpeed;
  float n1 = fbmP3(vec2(vUv.x * 3.0 + vH * 6.0 - t * 4.2, vH * 4.6 - t * 3.8));
  float n2 = fbmP6(vec2(vUv.x * 6.0 - vH * 4.0 - t * 2.8, vH * 6.2 - t * 4.6));
  float helixA = pow(sin((vUv.x * 2.0 + vH * 7.2 - t * 4.2) * 6.2831853 + n1 * 3.0) * 0.5 + 0.5, 2.2);
  float helixB = pow(sin((vUv.x * 3.0 + vH * 12.0 - t * 5.6) * 6.2831853 + n2 * 2.8) * 0.5 + 0.5, 2.6);
  float pulse = clamp(n1 * 0.42 + n2 * 0.34 + helixA * 0.56 + helixB * 0.42 + uEruptSurge * 0.28, 0.0, 1.55);

  float riseMask = 1.0;
  float riseCrest = 0.0;
  if (uRise < 0.999) {
    float riseDist = vH - (uRise * 1.04 + 0.02 + sin(vAngle * 3.0 + vH * 5.2 - t * 4.6) * 0.10 + (n1 - 0.5) * 0.12);
    riseMask = 1.0 - smoothstep(-0.12, 0.02, riseDist);
    if (riseMask < 0.01) discard;
    riseCrest = smoothstep(-0.22, -0.02, riseDist) * riseMask * (1.0 - smoothstep(0.86, 1.0, uRise));
  }

  float vMask = smoothstep(0.0, 0.05, vH) * (1.0 - smoothstep(0.76, 0.97, vH));
  float dissFade = uDissolve > 0.001 ? (1.0 - smoothstep(0.0, 0.54, uDissolve + (1.0 - vH) * 0.18)) : 1.0;

  vec3 col = mix(uColorMid, uColorPrimary, smoothstep(0.22, 0.52, pulse));
  col = mix(col, uColorCore, smoothstep(0.56, 0.88, pulse) * 0.92 + riseCrest * 0.35);
  col *= uIntensity * (0.98 + 0.24 * uGlowIntensity + uHitPulse * 0.24 + riseCrest * 0.42);

  float alpha = pow(vNdv, 1.15) * vMask * riseMask * dissFade * smoothstep(0.24, 0.72, pulse) * (0.24 + riseCrest * 0.42);
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.90));
}
`,rt=`
attribute vec4 aRibbonA; // hStart, hEnd, thetaStart, turns
attribute vec4 aRibbonB; // radiusMult, halfWidth, tiltAngle, speedPhase
attribute vec4 aRibbonC; // radialArch, variant, speedMult, opacityWeight
attribute float aRibbonKind;

uniform float uVisualTime;
uniform float uSpinSpeed;
uniform float uSwayAmount;
uniform float uFunnelWidth;
uniform float uHeight;
uniform float uDissolve;
uniform vec2 uLeanXZ;

varying vec2 vUv;
varying float vS;
varying float vSide;
varying float vH;
varying float vAngle;
varying float vVariant;
varying float vOpacity;
varying float vZRel;
varying float vPerpRatio;
varying float vKind;

${O}

void main() {
  float s = position.x;
  float side = position.y;
  vUv = uv;
  vS = s;
  vSide = side;
  vKind = aRibbonKind;

  float hStart = aRibbonA.x;
  float hEnd = aRibbonA.y;
  float theta0 = aRibbonA.z;
  float turns = aRibbonA.w;
  float rMult = aRibbonB.x;
  float halfW = aRibbonB.y;
  float tilt = aRibbonB.z;
  float phase = aRibbonB.w;
  float radialArch = aRibbonC.x;
  vVariant = aRibbonC.y;
  float spdMult = aRibbonC.z;
  vOpacity = aRibbonC.w;

  float t = uVisualTime * uSpinSpeed;
  float isInk = step(0.5, vKind) * (1.0 - step(1.5, vKind));
  float isRising = step(1.5, vKind) * (1.0 - step(2.5, vKind));
  float isScythe = step(2.5, vKind) * (1.0 - step(3.5, vKind));
  float isMach = step(3.5, vKind);

  float spinRate = isInk > 0.5 ? 3.0 : (isMach > 0.5 ? 6.4 : (isScythe > 0.5 ? 3.9 : 4.7));
  float theta = theta0 - s * turns * 6.2831853 - t * spinRate * spdMult;
  vAngle = theta;

  float h = mix(hStart, hEnd, s);
  if (isRising > 0.5) {
    float cyc = fract(phase + t * 0.58 * spdMult);
    h = clamp(0.04 + cyc * 0.88 + sin(s * 6.2831853) * tilt * 0.11, 0.02, 0.98);
    vOpacity *= smoothstep(0.0, 0.14, cyc) * (1.0 - smoothstep(0.76, 1.0, cyc));
  } else if (isMach > 0.5) {
    h = clamp(hStart + sin(theta + phase * 6.2831853 + t * 0.85) * tilt, 0.08, 0.97);
  }
  vH = h;

  float funnelR = evalFunnelRadius(h, uFunnelWidth);
  float isCrownFin = isInk * smoothstep(0.60, 0.72, hStart);
  float archCurve = (isCrownFin > 0.5 || isScythe > 0.5)
    ? pow(max(0.0, sin(pow(clamp(s, 0.0, 1.0), 0.62) * 3.14159265)), 0.75)
    : sin(s * 3.14159265);
  float arch = archCurve * radialArch * (isScythe > 0.5 ? (0.72 + 0.28 * uFunnelWidth) : 1.0);
  float dissFling = uDissolve > 0.001 ? uDissolve * (0.55 + 1.05 * h + 0.40 * sin(theta * 2.0 + vVariant * 6.2831853)) : 0.0;
  float r = funnelR * rMult + arch + dissFling;

  float asymCallig = sin(pow(clamp(s, 0.0, 1.0), 0.65) * 3.14159265);
  float sickleHook = sin(pow(clamp(s, 0.0, 1.0), 0.64) * 3.14159265);
  float tipTaper = (isRising > 0.5 || isMach > 0.5)
    ? (0.38 + 0.62 * sin(s * 6.2831853 + phase * 6.2831853))
    : ((isCrownFin > 0.5 || isScythe > 0.5)
        ? pow(max(0.0, sickleHook), isScythe > 0.5 ? 0.72 : 0.58)
        : pow(max(0.0, asymCallig), isInk > 0.5 ? 1.48 : 1.35));

  float w = halfW * tipTaper * (1.0 - uDissolve * 0.26);

  vec2 spine = evalSpineXZ(h, uVisualTime, uSwayAmount, uLeanXZ);
  vec3 radialDir = vec3(cos(theta), 0.0, sin(theta));
  vec3 widthDir = normalize(mix(vec3(0.0, 1.0, 0.0), radialDir, clamp(isMach > 0.5 ? 0.54 : tilt, -0.95, 0.95)));
  float sideOffset = isCrownFin > 0.5 ? ((side + 0.48) * w) : (side * w);
  vec3 pos = vec3(
    spine.x + radialDir.x * r,
    h * uHeight + uDissolve * 0.20 * vVariant * (1.0 - isCrownFin),
    spine.y + radialDir.z * r
  ) + widthDir * sideOffset;

  vec4 mvSpine = modelViewMatrix * vec4(spine.x, h * uHeight, spine.y, 1.0);
  vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
  vZRel = (mvPos.z - mvSpine.z) / max(0.45, r);
  vPerpRatio = length(mvPos.xy - mvSpine.xy) / max(0.35, funnelR);

  gl_Position = projectionMatrix * mvPos;
}
`,it=`
uniform float uVisualTime;
uniform float uSpinSpeed;
uniform float uIntensity;
uniform float uInkContrast;
uniform float uGlowIntensity;
uniform float uRise;
uniform float uDissolve;
uniform float uHitPulse;
uniform float uEruptSurge;
uniform float uShowBright;
uniform float uShowInk;
uniform float uShowRising;
uniform float uShowScythe;
uniform float uShowMach;
uniform float uDepthPass;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorMid;
uniform vec3 uColorInk;
uniform vec3 uColorAccent;

varying vec2 vUv;
varying float vS;
varying float vSide;
varying float vH;
varying float vAngle;
varying float vVariant;
varying float vOpacity;
varying float vZRel;
varying float vPerpRatio;
varying float vKind;

${k}

void main() {
  // Fast early depth-pass & layer-toggle rejection BEFORE texture fetches!
  if (vKind > 0.5 && vKind < 1.5) {
    if (uShowInk < 0.5 || uDissolve > 0.52) discard;
    if (uDepthPass < -0.5 && vZRel > 0.06) discard;
    if (uDepthPass > 0.5 && vZRel < -0.06) discard;
  } else if (vKind > 3.5) {
    if (uShowMach < 0.5) discard;
  } else if (vKind > 2.5) {
    if (uShowScythe < 0.5) discard;
  } else if (vKind > 1.5) {
    if (uShowRising < 0.5) discard;
  } else {
    if (uShowBright < 0.5) discard;
  }

  float t = uVisualTime * uSpinSpeed;
  float crossDist = abs(vSide);

  float n1 = fbmTex(vec2(vS * 5.2 - t * 2.8 + vVariant * 7.3, vUv.y * 2.2 + vVariant * 3.1));
  float n2 = fbmTexAlt(vec2(vS * 9.6 - t * 4.2 + vVariant * 11.7, vUv.y * 3.4));

  float riseMask = 1.0;
  float riseCrest = 0.0;
  if (uRise < 0.999) {
    float riseDist = vH - (uRise * 1.04 - 0.01 + sin(vAngle * 3.0 + vH * 4.8 - t * 4.6) * 0.11 + (n1 - 0.5) * 0.16);
    riseMask = 1.0 - smoothstep(-0.14, 0.02, riseDist);
    if (riseMask < 0.01) discard;
    riseCrest = smoothstep(-0.22, -0.02, riseDist) * riseMask * (1.0 - smoothstep(0.86, 1.0, uRise));
  }

  float dissMask = 1.0;
  float lateRibbonFade = 1.0;
  if (uDissolve > 0.001) {
    float azBreak = sin(vAngle * 3.0 + vVariant * 6.2831853) * 0.24 * uDissolve;
    float dissWave = -0.22 + uDissolve * 1.88 - vH * 0.14 + azBreak;
    dissMask = smoothstep(dissWave - 0.14, dissWave + 0.14, n2 * 0.60 + n1 * 0.40);
    lateRibbonFade = 1.0 - smoothstep(0.42, 0.76, uDissolve);
  }
  float ends = smoothstep(0.0, 0.14, vS) * (1.0 - smoothstep(0.86, 1.0, vS));

  if (vKind > 0.5 && vKind < 1.5) {
    float passMask = uDepthPass < -0.5
      ? (1.0 - smoothstep(-0.06, 0.06, vZRel))
      : (uDepthPass > 0.5 ? smoothstep(-0.06, 0.06, vZRel) : 1.0);
    float earlyFade = 1.0 - smoothstep(0.10, 0.50, uDissolve);
    float isCrownFin = smoothstep(0.58, 0.68, vH) * step(vVariant, 0.22);
    float outerSilhouette = smoothstep(0.86, 1.10, vPerpRatio);
    float finFrontSoft = isCrownFin > 0.5 ? max(outerSilhouette, 1.0 - smoothstep(-0.08, 0.26, vZRel)) : 1.0;
    float finEnds = isCrownFin > 0.5 ? (smoothstep(0.0, 0.24, vS) * (1.0 - smoothstep(0.74, 1.0, vS))) : ends;

    float raggedDist = crossDist + (n1 - 0.5) * mix(0.46, 0.22, isCrownFin) + (n2 - 0.5) * mix(0.24, 0.12, isCrownFin);
    float inkShape = 1.0 - smoothstep(mix(0.36, 0.64, isCrownFin), mix(0.80, 0.94, isCrownFin), raggedDist);
    float brush = mix(smoothstep(0.22, 0.54, n1 * 0.60 + n2 * 0.50 + 0.12), 0.92 + 0.08 * n1, isCrownFin);
    float alpha = inkShape * brush * finEnds * riseMask * dissMask * earlyFade * vOpacity * passMask * finFrontSoft * clamp(0.76 + uInkContrast * 0.28, 0.0, 1.0);
    if (alpha < 0.025) discard;

    float rimHighlight = smoothstep(0.74, 0.90, crossDist) * (1.0 - smoothstep(0.92, 0.99, crossDist));
    vec3 col = mix(uColorInk * 0.10, mix(uColorInk * 0.26, uColorMid * 0.35, 0.20), n2 * 0.28);
    col = mix(col, mix(uColorAccent, uColorPrimary, 0.62) * 1.18, rimHighlight * (0.42 + 0.30 * isCrownFin));
    gl_FragColor = vec4(col, clamp(alpha * 0.99, 0.0, 0.99));
    return;
  }

  float behindCore = (1.0 - smoothstep(-0.18, 0.12, vZRel)) * (1.0 - smoothstep(0.70, 1.06, vPerpRatio));
  float coreOcc = 1.0 - behindCore * 0.84;

  if (vKind > 3.5) {
    float dashA = smoothstep(0.28, 0.78, sin((vS * 3.0 - t * 2.4 + vVariant * 6.0) * 6.2831853 + n1 * 3.2) * 0.5 + 0.5);
    float dashB = smoothstep(0.44, 0.88, sin((vS * 7.0 - t * 4.2 + vVariant * 9.0) * 6.2831853 + n2 * 2.6) * 0.5 + 0.5);
    float razorEdge = exp(-pow((vSide - 0.16), 2.0) * 6.6) + exp(-crossDist * crossDist * 2.4) * 0.44;
    float speedArcs = dashA * 0.68 + dashB * 0.56;
    float alpha = razorEdge * speedArcs * riseMask * dissMask * lateRibbonFade * vOpacity * coreOcc * (0.56 + 0.24 * uGlowIntensity + riseCrest * 0.34);
    if (alpha < 0.012) discard;

    vec3 col = mix(uColorAccent * 1.18, uColorPrimary * 1.12, smoothstep(0.20, 0.68, razorEdge + n1 * 0.22));
    col = mix(col, uColorCore, smoothstep(0.76, 1.12, razorEdge) * 0.74);
    col *= uIntensity * (1.12 + uHitPulse * 0.22 + uEruptSurge * 0.20);
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.84));
    return;
  }

  if (vKind > 2.5) {
    float leadEdge = exp(-pow((vSide - 0.58), 2.0) * 16.0);
    float bladeBody = smoothstep(-0.96, 0.52, vSide) * (1.0 - smoothstep(0.58, 0.98, vSide));
    float wakeFray = smoothstep(0.20, 0.72, n1 * 0.62 + n2 * 0.50 + leadEdge * 0.60);
    float scytheShape = bladeBody * wakeFray * 0.64 + leadEdge * 1.06;
    float alpha = scytheShape * ends * riseMask * dissMask * lateRibbonFade * vOpacity * coreOcc * (0.56 + 0.22 * uGlowIntensity + riseCrest * 0.26);
    if (alpha < 0.014) discard;

    vec3 wakeCol = mix(uColorMid, uColorAccent * 1.26, smoothstep(-0.65, 0.22, vSide));
    vec3 col = mix(wakeCol, uColorPrimary * 1.14, smoothstep(0.20, 0.66, scytheShape + n1 * 0.18));
    col = mix(col, uColorCore, clamp(leadEdge * 0.82 + smoothstep(0.76, 0.96, n2) * 0.16, 0.0, 0.82));
    col *= uIntensity * (1.06 + uHitPulse * 0.20 + uEruptSurge * 0.22);
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.82));
    return;
  }

  if (vKind > 1.5) {
    float core = pow(max(0.0, 1.0 - crossDist), 2.15);
    float breakup = smoothstep(0.24, 0.68, n1 * 0.65 + n2 * 0.45);
    float alpha = core * breakup * riseMask * dissMask * lateRibbonFade * vOpacity * coreOcc * (0.48 + 0.24 * uGlowIntensity + riseCrest * 0.36);
    if (alpha < 0.01) discard;
    vec3 col = mix(uColorPrimary, uColorCore, smoothstep(0.36, 0.80, core)) * uIntensity * (1.12 + uHitPulse * 0.24 + riseCrest * 0.34);
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.90));
    return;
  }

  float blade = exp(-crossDist * crossDist * 2.8) * (1.0 - smoothstep(0.66 - n1 * 0.14, 0.96, crossDist));
  float hotCore = exp(-crossDist * crossDist * 9.5);
  float alpha = blade * ends * riseMask * dissMask * lateRibbonFade * vOpacity * coreOcc * (0.74 + 0.22 * uGlowIntensity);
  if (alpha < 0.015) discard;

  vec3 col = mix(uColorMid, uColorPrimary, smoothstep(0.14, 0.56, blade + n1 * 0.28));
  col = mix(col, uColorCore, clamp(hotCore * 0.96 + smoothstep(0.62, 0.88, n2) * 0.30 + riseCrest * 0.28, 0.0, 0.92));
  col *= uIntensity * (1.10 + uHitPulse * 0.18 + riseCrest * 0.24);
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.94));
}
`,at=`
attribute vec4 aBoltA;
attribute vec4 aBoltB;
attribute vec4 aBoltC;

uniform float uVisualTime;
uniform float uSpinSpeed;
uniform float uSwayAmount;
uniform float uFunnelWidth;
uniform float uHeight;
uniform float uDissolve;
uniform vec2 uLeanXZ;
uniform float uShowStem;
uniform float uShowCanopy;

varying float vS;
varying float vSide;
varying float vH;
varying float vSeed;
varying float vBright;

${O}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}


vec3 evalSmoothHelixLocal(float s, float hStart, float hEnd, float theta0, float turns, float rMult, float spdMult, float t) {
  float h = mix(hStart, hEnd, s);
  float theta = theta0 - s * turns * 6.2831853 - t * (3.4 * spdMult);
  float r = evalFunnelRadius(h, uFunnelWidth) * rMult + uDissolve * 0.48;
  vec2 spine = evalSpineXZ(h, uVisualTime, uSwayAmount, uLeanXZ);
  return vec3(spine.x + cos(theta) * r, h * uHeight, spine.y + sin(theta) * r);
}

vec3 evalJaggedOffsetLocal(float s, float theta0, float turns, float jitterAmp, float seed, float spdMult, float kinks, float isCanopy, float stepT, float t) {
  float theta = theta0 - s * turns * 6.2831853 - t * (3.4 * spdMult);
  float uSeg = s * kinks;
  float i0 = floor(uSeg);
  float i1 = i0 + 1.0;
  float f = fract(uSeg);

  float radBias = mix(0.50, 0.58, isCanopy);
  float jR0 = (hash21(vec2(i0 + seed * 3.1, stepT * 1.37 + seed)) - radBias) * 1.85;
  float jR1 = (hash21(vec2(i1 + seed * 3.1, stepT * 1.37 + seed)) - radBias) * 1.85;
  float jY0 = (hash21(vec2(i0 + seed * 7.7, stepT * 2.13 + seed * 1.9)) - 0.5) * 2.0;
  float jY1 = (hash21(vec2(i1 + seed * 7.7, stepT * 2.13 + seed * 1.9)) - 0.5) * 2.0;
  float jT0 = (hash21(vec2(i0 + seed * 11.3, stepT * 0.91 + seed * 2.7)) - 0.5) * 2.0;
  float jT1 = (hash21(vec2(i1 + seed * 11.3, stepT * 0.91 + seed * 2.7)) - 0.5) * 2.0;

  float env = pow(max(0.0, sin(s * 3.14159265)), mix(1.0, 1.65, isCanopy));
  float jR = mix(jR0, jR1, f) * jitterAmp * env * mix(1.0, 0.68, isCanopy);
  float jY = mix(jY0, jY1, f) * jitterAmp * 0.68 * env;
  float jT = mix(jT0, jT1, f) * jitterAmp * 0.52 * env;

  vec3 radial = vec3(cos(theta), 0.0, sin(theta));
  vec3 tangXZ = vec3(-radial.z, 0.0, radial.x);
  return radial * jR + tangXZ * jT + vec3(0.0, jY, 0.0);
}

void main() {
  float s = position.x;
  float side = position.y;
  vS = s;
  vSide = side;

  float hStart = aBoltA.x;
  float hEnd = aBoltA.y;
  float theta0 = aBoltA.z;
  float turns = aBoltA.w;
  float rMult = aBoltB.x;
  float halfW = aBoltB.y;
  float jitterAmp = aBoltB.z;
  float seed = aBoltB.w;
  float isCanopy = aBoltC.x;
  float spdMult = aBoltC.y;
  float kinks = aBoltC.z;
  float bright = aBoltC.w;

  float layerMask = mix(uShowStem, uShowCanopy, step(0.5, isCanopy));
  vSeed = seed;
  vH = mix(hStart, hEnd, s);

  if (layerMask < 0.5) {
    vBright = 0.0;
    gl_Position = vec4(0.0, 0.0, -2.0, 1.0);
    return;
  }

  float t = uVisualTime * uSpinSpeed;
  float stepT = floor(uVisualTime * 16.0);

  float sPrev = max(0.0, s - 0.022);
  float sNext = min(1.0, s + 0.022);
  vec3 baseLocal = evalSmoothHelixLocal(s, hStart, hEnd, theta0, turns, rMult, spdMult, t);
  vec3 jaggedOff = evalJaggedOffsetLocal(s, theta0, turns, jitterAmp, seed, spdMult, kinks, isCanopy, stepT, t);
  vec3 pPrevL = evalSmoothHelixLocal(sPrev, hStart, hEnd, theta0, turns, rMult, spdMult, t)
              + evalJaggedOffsetLocal(sPrev, theta0, turns, jitterAmp * 0.45, seed, spdMult, kinks, isCanopy, stepT, t);
  vec3 pNextL = evalSmoothHelixLocal(sNext, hStart, hEnd, theta0, turns, rMult, spdMult, t)
              + evalJaggedOffsetLocal(sNext, theta0, turns, jitterAmp * 0.45, seed, spdMult, kinks, isCanopy, stepT, t);

  vec3 centerW = (modelMatrix * vec4(baseLocal + jaggedOff, 1.0)).xyz;
  vec3 prevW = (modelMatrix * vec4(pPrevL, 1.0)).xyz;
  vec3 nextW = (modelMatrix * vec4(pNextL, 1.0)).xyz;

  vec3 tangW = nextW - prevW;
  float tLen = length(tangW);
  tangW = tLen > 0.0001 ? (tangW / tLen) : vec3(0.0, 1.0, 0.0);

  vec3 toCam = cameraPosition - centerW;
  float distToCam = length(toCam);
  vec3 viewDir = distToCam > 0.0001 ? (toCam / distToCam) : vec3(0.0, 0.0, 1.0);

  vec3 sideW = cross(viewDir, tangW);
  float sLen = length(sideW);
  if (sLen < 0.04) {
    sideW = cross(vec3(0.0, 1.0, 0.0), tangW);
    sLen = length(sideW);
  }
  sideW = sLen > 0.0001 ? (sideW / sLen) : vec3(1.0, 0.0, 0.0);

  float env = sin(s * 3.14159265);
  float worldScale = length(modelMatrix[0].xyz);
  float baseW = halfW * (0.42 + 0.58 * pow(max(0.0, env), 0.70)) * worldScale;
  float w = max(baseW, distToCam * 0.0056 * (0.38 + 0.62 * env));
  vec3 finalW = centerW + sideW * (side * w);

  vec2 spineL = evalSpineXZ(vH, uVisualTime, uSwayAmount, uLeanXZ);
  vec4 mvSpine = modelViewMatrix * vec4(spineL.x, vH * uHeight, spineL.y, 1.0);
  vec4 mvFinal = viewMatrix * vec4(finalW, 1.0);
  float funnelR = evalFunnelRadius(vH, uFunnelWidth);
  float zRel = (mvFinal.z - mvSpine.z) / max(0.45, funnelR);
  float perpRatio = length(mvFinal.xy - mvSpine.xy) / max(0.35, funnelR);
  float behindCore = (1.0 - smoothstep(-0.18, 0.12, zRel)) * (1.0 - smoothstep(0.72, 1.08, perpRatio));
  float coreOcc = 1.0 - behindCore * 0.82;

  float boltStrobe = 0.58 + 0.42 * step(0.22, hash21(vec2(floor(seed + 0.5), stepT)));
  vBright = bright * layerMask * boltStrobe * coreOcc;
  gl_Position = projectionMatrix * mvFinal;
}
`,ot=`
uniform float uVisualTime;
uniform float uSpinSpeed;
uniform float uIntensity;
uniform float uInkContrast;
uniform float uGlowIntensity;
uniform float uRise;
uniform float uEruptSurge;
uniform float uDissolve;
uniform float uHitPulse;
uniform float uShowMaelstrom;
uniform float uShowCracks;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorMid;
uniform vec3 uColorInk;

varying vec2 vUv;

${k}

void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  if (r > 0.98) discard;

  float t = uVisualTime * uSpinSpeed;
  float ang = atan(p.y, p.x);
  float normAng = (ang / 6.2831853) + 0.5;
  float groundReveal = uRise < 0.999 ? (1.0 - smoothstep(uRise * 3.8 - 0.14, uRise * 3.8 + 0.14, r)) : 1.0;
  if (groundReveal < 0.01) discard;

  vec3 totalCol = vec3(0.0);
  float totalAlpha = 0.0;

  if (uShowMaelstrom > 0.5) {
    float n = fbmP6(vec2(normAng * 6.0 - t * 1.7, r * 5.8 - t * 2.2));
    float turb = fbmP4(vec2(normAng * 4.0 + n * 1.35 - t * 1.25, r * 4.8 - t * 1.85));
    float sharpTurb = pow(clamp(1.0 - abs(turb * 2.0 - 1.0), 0.0, 1.0), 1.9);

    float logR = log(r + 0.095);
    float armA = pow(sin(ang * 2.0 + logR * 5.8 - t * 6.8 + turb * 3.4) * 0.5 + 0.5, 2.3);
    float fineSpiral = pow(sin(ang * 3.0 + logR * 13.8 - t * 9.2 + turb * 4.0) * 0.5 + 0.5, 2.1);
    float microGroove = smoothstep(0.22, 0.78, sin(ang * 2.0 + logR * 21.5 - t * 10.8 + n * 4.8) * 0.5 + 0.5);
    float heroArc = pow(sin(ang + 0.65 + logR * 2.3 - t * 3.4 + turb * 2.0) * 0.5 + 0.5, 1.85);
    float coreThroat = exp(-r * r * 14.0) * (0.58 + 0.36 * fineSpiral);

    float carvedHero = (armA * 0.68 + fineSpiral * 0.58) * (0.42 + 0.58 * microGroove);
    float brightSpiral = clamp(carvedHero * (0.38 + 0.74 * heroArc) + sharpTurb * 0.14 * heroArc + coreThroat * 0.72, 0.0, 1.24);

    float spiralFlare = pow(armA, 1.25) * 0.22 + turb * 0.16 + heroArc * 0.10;
    float outerCut = clamp(0.60 + spiralFlare, 0.58, 0.96);
    float radialEnv = 1.0 - smoothstep(0.46, outerCut, r);
    float spiralInkBreak = smoothstep(0.32, 0.78, (1.0 - armA) * 0.56 + turb * 0.58 + (1.0 - microGroove) * 0.22);
    float outerInkRing = smoothstep(0.44, 0.68, r) * (1.0 - smoothstep(0.56, outerCut, r)) * spiralInkBreak;
    float deepTrench = (smoothstep(0.16, 0.64, (1.0 - armA) * 0.62 + (1.0 - microGroove) * 0.28 + turb * 0.44) * smoothstep(0.14, 0.32, r) * radialEnv) + outerInkRing * 1.02;

    float dissCut = uDissolve > 0.001 ? (1.0 - smoothstep(0.08, 0.66, uDissolve + (1.0 - turb) * 0.22)) : 1.0;
    float life = groundReveal * dissCut;
    float maelAlpha = clamp((brightSpiral * 0.94 * radialEnv + deepTrench * (0.64 + 0.34 * uInkContrast)) * life, 0.0, 0.96);

    float dissGlow = uDissolve > 0.001 ? smoothstep(0.18, 0.62, uDissolve) : 0.0;
    float coreAlphaGate = smoothstep(0.52, 0.86, maelAlpha) * (1.0 - smoothstep(0.16, 0.58, uDissolve));
    vec3 darkTrenchCol = mix(uColorInk * 0.16, mix(uColorInk * 0.40, uColorMid * 0.65, 0.34 + dissGlow * 0.52), turb * 0.38 + dissGlow * 0.55);
    vec3 energyCol = mix(uColorMid * 1.06, uColorPrimary * 1.12, smoothstep(0.20, 0.58, brightSpiral));
    energyCol = mix(energyCol, uColorCore, (smoothstep(0.88, 1.12, brightSpiral) * 0.88 * (1.0 - r * 0.22) + uEruptSurge * 0.14) * coreAlphaGate);
    energyCol *= uIntensity * (0.98 + 0.13 * uGlowIntensity + uHitPulse * 0.13);

    totalCol = mix(darkTrenchCol, energyCol, clamp(smoothstep(0.22, 0.50, brightSpiral) + dissGlow * 0.48, 0.0, 1.0));
    vec3 outerEdgeTint = mix(uColorInk * 0.20, uColorMid * 0.92, smoothstep(0.26, 0.62, brightSpiral));
    totalCol = mix(outerEdgeTint, totalCol, smoothstep(0.14, 0.62, maelAlpha));
    totalAlpha = maelAlpha;
  }

  if (uShowCracks > 0.5 && uDissolve < 0.60) {
    float radialMask = smoothstep(0.10, 0.24, r) * (1.0 - smoothstep(0.58, 0.94, r));
    if (radialMask > 0.01) {
      float warp1 = fbmP6(vec2(normAng * 6.0, r * 4.4));
      float warp2 = fbmP6(vec2(normAng * 12.0 + warp1 * 1.6, r * 7.2));
      float azCluster = smoothstep(0.24, 0.82, fbmP3(vec2(normAng * 3.0 + 1.3, r * 2.2)));

      float f1 = clamp(1.0 - abs(sin(ang * 4.0 + warp1 * 4.6 + r * 3.2)), 0.0, 1.0);
      float f2 = clamp(1.0 - abs(sin(ang * 7.0 - warp2 * 5.2 - r * 5.4)), 0.0, 1.0);
      float f1_2 = f1 * f1; float f1_4 = f1_2 * f1_2; float f1_8 = f1_4 * f1_4;
      float crack1 = f1_8 * f1_8;
      float f2_2 = f2 * f2; float f2_4 = f2_2 * f2_2; float f2_8 = f2_4 * f2_4;
      float crack2 = f2_8 * f2_8 * f2_4 * f2_2 * smoothstep(0.22, 0.64, r);
      float crackEnergy = clamp((crack1 * 1.25 + crack2 * 0.90) * (0.35 + 0.95 * azCluster), 0.0, 1.55) * radialMask;

      float crackLife = groundReveal * (1.0 - smoothstep(0.06, 0.56, uDissolve));
      float flare = 0.62 + uEruptSurge * 1.65 + uHitPulse * 0.54;
      float crackA = clamp(crackEnergy * crackLife * flare * (0.68 + 0.28 * uGlowIntensity), 0.0, 0.96);

      if (crackA > 0.014) {
        vec3 crackCol = mix(uColorMid, uColorPrimary, smoothstep(0.14, 0.44, crackEnergy));
        crackCol = mix(crackCol, uColorCore, smoothstep(0.46, 0.84, crackEnergy) * 0.96);
        crackCol *= uIntensity * (1.24 + uEruptSurge * 0.52);

        totalCol = totalAlpha > 0.01 ? (totalCol + crackCol * crackA) : crackCol;
        totalAlpha = clamp(max(totalAlpha, crackA) + crackA * 0.35, 0.0, 0.97);
      }
    }
  }

  if (totalAlpha < 0.015) discard;
  gl_FragColor = vec4(totalCol, totalAlpha);
}
`,st=`
uniform float uVisualTime;
uniform float uSpinSpeed;
uniform float uIntensity;
uniform float uGlowIntensity;
uniform float uRise;
uniform float uEruptSurge;
uniform float uDissolve;
uniform float uHitPulse;
uniform float uShowCrescents;
uniform float uShowSuction;
uniform float uShowFoam;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorMid;
uniform vec3 uColorAccent;

varying vec2 vUv;
varying float vS;
varying float vSide;
varying float vBright;
varying float vArcId;
varying float vKind;

${k}

void main() {
  if (vKind > 1.5) {
    if (uShowFoam < 0.5) discard;
  } else if (vKind > 0.5) {
    if (uShowSuction < 0.5) discard;
  } else {
    if (uShowCrescents < 0.5 || uDissolve > 0.64) discard;
  }

  float t = uVisualTime * uSpinSpeed;
  float crossDist = abs(vSide);

  float n1 = fbmTex(vec2(vS * 3.8 - t * 2.6 + vArcId * 7.1, vUv.y * 1.8 + vArcId * 3.7));
  float n2 = fbmTexAlt(vec2(vS * 6.8 - t * 3.6 + vArcId * 2.9, vUv.y * 2.4));

  float riseArc = uRise < 0.999 ? smoothstep(0.0, 0.28, uRise * 1.85 - (1.0 - vS) * 0.34) : 1.0;
  float dissCut = uDissolve > 0.001 ? smoothstep(-0.20 + uDissolve * 1.68 - 0.16, -0.20 + uDissolve * 1.68 + 0.16, n1 * 0.65 + n2 * 0.35) : 1.0;

  if (vKind > 1.5) {
    float ends = smoothstep(0.0, 0.22, vS) * (1.0 - smoothstep(0.78, 1.0, vS));
    float softCross = exp(-crossDist * crossDist * 3.6);
    float wispy = smoothstep(0.26, 0.74, n1 * 0.55 + n2 * 0.55);
    float alpha = wispy * softCross * ends * dissCut * riseArc * vBright * (0.42 + 0.16 * uGlowIntensity);
    if (alpha < 0.01) discard;
    vec3 col = mix(uColorMid, uColorPrimary, smoothstep(0.24, 0.70, n1));
    col = mix(col, uColorCore, smoothstep(0.68, 0.94, n2) * 0.68);
    col *= uIntensity * 0.96;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.76));
    return;
  }

  if (vKind > 0.5) {
    float ends = smoothstep(0.0, 0.14, vS) * (1.0 - smoothstep(0.84, 1.0, vS));
    float core = exp(-crossDist * crossDist * 3.8);
    float alpha = core * ends * dissCut * riseArc * vBright * (0.64 + 0.24 * uGlowIntensity + uEruptSurge * 0.30);
    if (alpha < 0.01) discard;
    vec3 col = mix(uColorAccent, uColorPrimary, smoothstep(0.12, 0.70, vS));
    col = mix(col, uColorCore, core * vS * 0.84);
    col *= uIntensity * 1.12;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.90));
    return;
  }

  float crescentEnds = smoothstep(0.0, 0.22, vS) * (1.0 - smoothstep(0.68, 1.0, vS));
  float crescentDiss = 1.0 - smoothstep(0.06, 0.60, uDissolve);
  float streak = 0.62 + 0.38 * sin((vUv.y * 2.5 + n2 * 1.45 - t * 1.2) * 6.2831853);
  float ridge = exp(-crossDist * crossDist * 3.6);
  float hotCore = exp(-crossDist * crossDist * 11.0);
  float alpha = ridge * streak * crescentEnds * dissCut * crescentDiss * riseArc * clamp(vBright, 0.0, 1.0) * (0.66 + 0.18 * uGlowIntensity);
  if (alpha < 0.014) discard;

  float hotSpot = smoothstep(0.08, 0.54, vS) * (1.0 - smoothstep(0.66, 0.96, vS));
  vec3 col = mix(uColorMid, uColorPrimary, smoothstep(0.16, 0.56, ridge * streak + n2 * 0.32));
  col = mix(col, uColorCore, clamp(hotCore * (0.72 + 0.26 * hotSpot) + uHitPulse * 0.14 + uEruptSurge * 0.20, 0.0, 0.94));
  col *= uIntensity * 1.04;
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.88));
}
`,ct=`
uniform float uVisualTime;
uniform float uSpinSpeed;
uniform float uIntensity;
uniform float uGlowIntensity;
uniform float uShockProgress;
uniform float uShockAlpha;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorMid;

varying vec2 vUv;
varying float vR;

${k}

void main() {
  if (uShockAlpha <= 0.008) discard;
  float t = uVisualTime * uSpinSpeed;
  float ang = vUv.x * 6.2831853;
  float logR = log(vR + 0.14);

  float w1 = fbmP5(vec2(vUv.x * 5.0 - t * 2.4, vR * 3.4 - uShockProgress * 2.6));
  float w2 = fbmP3(vec2(vUv.x * 9.0 + w1 * 1.8 - t * 3.4, vR * 5.6 - uShockProgress * 3.8));

  float arcA = pow(smoothstep(0.28, 0.88, sin(ang * 2.0 + logR * 4.4 - t * 6.6 + w1 * 3.4) * 0.5 + 0.5), 1.55);
  float arcB = pow(smoothstep(0.34, 0.90, sin(ang * 3.0 + 1.8 + logR * 6.8 - t * 8.4 + w2 * 3.2) * 0.5 + 0.5), 1.85);
  float heroGap = smoothstep(0.18, 0.72, sin(ang - t * 3.2 + w1 * 3.0) * 0.5 + 0.5);

  float jaggedR = vR + (w1 - 0.5) * 0.18 + (w2 - 0.5) * 0.10;
  float frontSlash = exp(-pow((jaggedR - 0.80) / 0.046, 2.0)) * arcA * (0.25 + 0.85 * heroGap) * (0.45 + 0.75 * w2);
  float innerSlash = exp(-pow((jaggedR - 0.56) / 0.070, 2.0)) * arcB * (0.40 + 0.70 * w1) * 0.88;
  float wakeStreaks = smoothstep(0.18, 0.78, vR) * (1.0 - smoothstep(0.76, 0.96, vR)) * (arcA * 0.55 + arcB * 0.50) * w2 * 0.76;

  float shape = frontSlash * 1.25 + innerSlash + wakeStreaks;
  float alpha = shape * uShockAlpha * (0.78 + 0.24 * uGlowIntensity);
  if (alpha < 0.016) discard;

  vec3 col = mix(uColorMid, uColorPrimary, smoothstep(0.14, 0.48, shape));
  col = mix(col, uColorCore, clamp(frontSlash * 0.92 + innerSlash * 0.42, 0.0, 1.0));
  col *= uIntensity * (1.20 + 0.20 * uGlowIntensity);
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
}
`,lt=`
attribute vec4 aSeedA; // kind, theta0, hOrR, sz
attribute vec2 aSeedB; // ph, auraBoost

uniform float uVisualTime;
uniform float uSpinSpeed;
uniform float uSwayAmount;
uniform float uFunnelWidth;
uniform float uHeight;
uniform float uRise;
uniform float uDissolve;
uniform float uEruptSurge;
uniform float uSeedOffset;
uniform vec2 uLeanXZ;

varying vec2 vUv;
varying float vAlpha;
varying float vKind;
varying vec2 vRotCS;

${O}

void main() {
  vUv = uv;
  float kind = aSeedA.x;
  float theta0 = aSeedA.y + uSeedOffset;
  float hOrR = aSeedA.z;
  float sz = aSeedA.w;
  float ph = aSeedB.x;
  float auraBoost = aSeedB.y;
  vKind = kind;
  float rot = kind * 6.2831853 + uVisualTime * 0.28;
  vRotCS = vec2(cos(rot), sin(rot));

  float t = uVisualTime * uSpinSpeed;
  float riseFront = uRise * 1.06 + 0.04;
  float auraDissolve = 1.0 - smoothstep(0.08, 0.92, uDissolve);
  vec3 center;
  float scale;
  float alpha;

  if (kind >= 0.5) {
    float theta = theta0 - t * 0.36;
    float r = hOrR * max(0.88, uFunnelWidth) * (1.0 + uDissolve * 0.28);
    float y = 0.75 + ph * 2.15;
    float hNorm = clamp(y / max(0.1, uHeight), 0.0, 1.0);
    float hGate = smoothstep(hNorm - 0.12, hNorm + 0.14, riseFront);
    float pulse = 0.86 + 0.14 * sin(uVisualTime * 2.1 + ph * 6.2831853);
    center = vec3(cos(theta) * r, y, sin(theta) * r);
    scale = sz * uFunnelWidth * (0.96 + uDissolve * 0.22);
    alpha = hGate * auraDissolve * pulse * (0.20 + uEruptSurge * 0.06) * auraBoost;
  } else {
    float h = hOrR;
    float theta = theta0 - t * 0.62;
    float funR = evalFunnelRadius(h, uFunnelWidth);
    float r = funR * 0.45;
    vec2 spine = evalSpineXZ(h, uVisualTime, uSwayAmount, uLeanXZ);
    float hGate = smoothstep(h - 0.10, h + 0.12, riseFront);
    float pulse = 0.86 + 0.14 * sin(uVisualTime * 2.8 + ph * 6.2831853);
    center = vec3(spine.x + cos(theta) * r, h * uHeight, spine.y + sin(theta) * r);
    scale = sz * 0.68 + funR * 1.55;
    alpha = hGate * auraDissolve * pulse * (0.068 + uEruptSurge * 0.05) * auraBoost;
  }

  vAlpha = alpha;
  if (alpha <= 0.004) {
    gl_Position = vec4(0.0, 0.0, -2.0, 1.0);
    return;
  }
  vec4 mvCenter = modelViewMatrix * vec4(center, 1.0);
  float worldScale = length(modelMatrix[0].xyz);
  mvCenter.xy += position.xy * (scale * worldScale);
  gl_Position = projectionMatrix * mvCenter;
}
`,ut=`
uniform float uVisualTime;
uniform float uIntensity;
uniform float uGlowIntensity;
uniform float uHitPulse;
uniform float uEruptSurge;
uniform vec3 uColorPrimary;
uniform vec3 uColorMid;
uniform vec3 uColorAccent;

varying vec2 vUv;
varying float vAlpha;
varying float vKind;
varying vec2 vRotCS;

${k}

void main() {
  if (uGlowIntensity <= 0.005 || vAlpha <= 0.004) discard;
  vec2 p = vUv * 2.0 - 1.0;
  float r2 = dot(p, p);
  if (r2 >= 1.0) discard;

  float edgeZero = 1.0 - smoothstep(0.18, 1.0, r2);
  float gauss = exp(-r2 * 3.15) * edgeZero;

  vec2 nuv = vec2(p.x * vRotCS.x - p.y * vRotCS.y, p.x * vRotCS.y + p.y * vRotCS.x) * 0.35 + vec2(vKind * 1.25);
  float mistMod = 0.78 + 0.22 * texture2D(uNoiseTex, nuv).b;

  float glowScale = clamp(uGlowIntensity, 0.0, 2.0);
  float alpha = gauss * mistMod * vAlpha * glowScale;
  if (alpha < 0.003) discard;

  vec3 col = (vKind >= 0.5)
    ? mix(uColorMid, uColorAccent, 0.62)
    : mix(uColorMid, uColorPrimary, 0.62);
  col *= uIntensity * (0.94 + uHitPulse * 0.16 + uEruptSurge * 0.22);
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.44));
}
`,dt=`
attribute vec4 aSeedA; // ph, theta0, rPad, spd
attribute vec3 aSeedB; // scBase, tumble, rank

uniform float uVisualTime;
uniform float uSpinSpeed;
uniform float uSwayAmount;
uniform float uFunnelWidth;
uniform float uHeight;
uniform float uRise;
uniform float uDissolve;
uniform float uDensity;
uniform float uSeedOffset;
uniform vec2 uLeanXZ;

varying vec3 vNormalV;
varying vec3 vViewDir;

${O}

mat3 rotXYZ(vec3 e) {
  float cx = cos(e.x), sx = sin(e.x);
  float cy = cos(e.y), sy = sin(e.y);
  float cz = cos(e.z), sz = sin(e.z);
  return mat3(
    cy * cz, sx * sy * cz + cx * sz, -cx * sy * cz + sx * sz,
    -cy * sz, -sx * sy * sz + cx * cz, cx * sy * sz + sx * cz,
    sy, -sx * cy, cx * cy
  );
}

void main() {
  if (aSeedB.z > uDensity) {
    gl_Position = vec4(0.0, 0.0, -2.0, 1.0);
    return;
  }

  float t = uVisualTime * uSpinSpeed;
  float ph = fract(aSeedA.x + uSeedOffset * 0.15915494);
  float theta0 = aSeedA.y + uSeedOffset;
  float rPad = aSeedA.z;
  float spd = aSeedA.w;
  float scBase = aSeedB.x;
  float tumble = aSeedB.y;

  float riseFront = uRise * 1.06 + 0.04;
  float debrisDiss = 1.0 - smoothstep(0.20, 0.80, uDissolve);
  float cyc = fract(ph + t * spd);
  float h = clamp(0.03 + cyc * 0.93, 0.02, 0.97);
  float hGate = smoothstep(h - 0.08, h + 0.10, riseFront);
  float env = smoothstep(0.0, 0.12, cyc) * (1.0 - smoothstep(0.78, 1.0, cyc)) * hGate * debrisDiss;
  float sc = scBase * env;

  if (sc < 0.012) {
    gl_Position = vec4(0.0, 0.0, -2.0, 1.0);
    return;
  }

  float theta = theta0 + cyc * 10.2 - t * (3.8 + spd * 2.6);
  float r = evalFunnelRadius(h, uFunnelWidth) * rPad + uDissolve * (1.25 + h * 1.35);
  vec2 spine = evalSpineXZ(h, uVisualTime, uSwayAmount, uLeanXZ);
  vec3 center = vec3(spine.x + cos(theta) * r, h * uHeight, spine.y + sin(theta) * r);

  mat3 R = rotXYZ(vec3(t * tumble * 0.70 + ph * 6.0, t * tumble * 0.58 + theta, t * tumble * 0.48));
  vec3 localScaled = position * vec3(sc * 0.78, sc * 0.46, sc * 0.68);
  vec3 worldLocal = center + R * localScaled;

  vec4 mvPos = modelViewMatrix * vec4(worldLocal, 1.0);
  vNormalV = normalize(normalMatrix * (R * normal));
  vViewDir = normalize(-mvPos.xyz);
  gl_Position = projectionMatrix * mvPos;
}
`,en=`
attribute vec4 aSeedA; // ph, theta0, rMult, spd
attribute vec4 aSeedB; // len, bandBias, bright, rank

uniform float uVisualTime;
uniform float uSpinSpeed;
uniform float uSwayAmount;
uniform float uFunnelWidth;
uniform float uHeight;
uniform float uRise;
uniform float uDissolve;
uniform float uHitPulse;
uniform float uEruptSurge;
uniform float uDensity;
uniform float uSeedOffset;
uniform vec2 uLeanXZ;

varying vec2 vUv;
varying float vBright;
varying float vFade;

${O}

void main() {
  vUv = uv;
  vBright = aSeedB.z;
  float fade = 1.0 - smoothstep(0.32, 0.96, uDissolve);
  vFade = fade;

  if (aSeedB.w > uDensity || fade < 0.01) {
    gl_Position = vec4(0.0, 0.0, -2.0, 1.0);
    return;
  }

  float t = uVisualTime * uSpinSpeed;
  float ph = fract(aSeedA.x + uSeedOffset * 0.15915494);
  float theta0 = aSeedA.y + uSeedOffset;
  float rMult = aSeedA.z;
  float spd = aSeedA.w;
  float len = aSeedB.x;
  float bandBias = aSeedB.y;

  float riseFront = uRise * 1.06 + 0.04;
  float cyc = fract(ph + t * spd);
  float h = clamp(0.04 + cyc * 0.88 + bandBias * 0.08, 0.03, 0.96);
  float hGate = smoothstep(h - 0.08, h + 0.10, riseFront);
  float env = smoothstep(0.0, 0.12, cyc) * (1.0 - smoothstep(0.76, 1.0, cyc)) * hGate * fade;

  if (env < 0.02) {
    gl_Position = vec4(0.0, 0.0, -2.0, 1.0);
    return;
  }

  float theta = theta0 + cyc * 11.5 - t * (4.8 + spd * 2.6);
  float r = evalFunnelRadius(h, uFunnelWidth) * rMult + uDissolve * (1.15 + h * 1.25);
  vec2 spine = evalSpineXZ(h, uVisualTime, uSwayAmount, uLeanXZ);

  float cosT = cos(theta);
  float sinT = sin(theta);
  vec3 center = vec3(spine.x + cosT * r, h * uHeight, spine.y + sinT * r);

  vec3 radial = vec3(cosT, 0.0, sinT);
  vec3 tang = normalize(vec3(sinT, 0.24, -cosT));
  vec3 upDir = normalize(cross(radial, tang));
  vec3 radOrtho = normalize(cross(tang, upDir));

  float arcScale = len * (0.94 + 0.30 * uHitPulse + 0.26 * uEruptSurge) * env;
  vec3 worldLocal = center
    + tang * (position.x * arcScale)
    + upDir * (position.y * (0.92 * env))
    + radOrtho * (position.z * arcScale);

  gl_Position = projectionMatrix * modelViewMatrix * vec4(worldLocal, 1.0);
}
`,tn=`
attribute vec4 aSeedA; // ph, theta0, rDist, riseRate
attribute vec3 aSeedB; // sz, tw, rank

uniform float uVisualTime;
uniform float uSpinSpeed;
uniform float uSwayAmount;
uniform float uFunnelWidth;
uniform float uHeight;
uniform float uRise;
uniform float uDissolve;
uniform float uHitPulse;
uniform float uDensity;
uniform float uSeedOffset;
uniform vec2 uLeanXZ;

varying vec2 vUv;
varying float vAlpha;
varying float vSeed;

${O}

void main() {
  vUv = uv;
  float tw = aSeedB.y;
  vSeed = tw;

  if (aSeedB.z > uDensity) {
    vAlpha = 0.0;
    gl_Position = vec4(0.0, 0.0, -2.0, 1.0);
    return;
  }

  float t = uVisualTime * uSpinSpeed;
  float ph = fract(aSeedA.x + uSeedOffset * 0.15915494);
  float theta0 = aSeedA.y + uSeedOffset;
  float rDist = aSeedA.z;
  float riseRate = aSeedA.w;
  float sz = aSeedB.x;

  float riseFront = uRise * 1.06 + 0.04;
  float moteDiss = 1.0 - smoothstep(0.36, 0.99, uDissolve);
  float cyc = fract(ph + t * riseRate);
  float h = 0.05 + cyc * 0.90;
  float hGate = smoothstep(h + 0.04, h + 0.24, riseFront);
  float twinkle = 0.62 + 0.38 * sin(uVisualTime * (4.4 + tw * 5.0) + tw * 19.0);
  float env = smoothstep(0.0, 0.14, cyc) * (1.0 - smoothstep(0.76, 1.0, cyc)) * hGate * moteDiss * twinkle;

  vAlpha = env;
  if (env <= 0.005) {
    gl_Position = vec4(0.0, 0.0, -2.0, 1.0);
    return;
  }

  float theta = theta0 - t * (0.55 + riseRate * 1.65) + cyc * 2.4;
  float r = rDist * max(0.88, uFunnelWidth * 0.96) + uDissolve * 1.45;
  vec2 spine = evalSpineXZ(h * 0.6, uVisualTime, uSwayAmount * 0.5, uLeanXZ * 0.5);
  vec3 center = vec3(
    spine.x + cos(theta) * r,
    h * uHeight * 0.98 + sin(uVisualTime * 1.8 + tw * 8.0) * 0.14,
    spine.y + sin(theta) * r
  );

  vec4 mvCenter = modelViewMatrix * vec4(center, 1.0);
  float worldScale = length(modelMatrix[0].xyz);
  float scale = sz * (0.94 + 0.24 * uHitPulse) * worldScale;
  mvCenter.xy += position.xy * scale;
  gl_Position = projectionMatrix * mvCenter;
}
`,nn=`
uniform float uVisualTime;
uniform float uIntensity;
uniform float uGlowIntensity;
uniform float uParticleMode; // 0=4-point jewel stars (Add), 1=ground wake mist plumes (Normal)
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorMid;
uniform vec3 uColorInk;
uniform vec3 uColorAccent;

varying vec2 vUv;
varying float vAlpha;
varying float vSeed;

${k}

void main() {
  if (vAlpha <= 0.005) discard;
  vec2 p = vUv * 2.0 - 1.0;
  float r2 = dot(p, p);
  if (r2 >= 1.0) discard;
  float d = sqrt(r2);

  if (uParticleMode > 0.5) {
    float rot = vSeed * 6.2831853 + uVisualTime * (0.55 + vSeed * 0.35);
    float c = cos(rot), s = sin(rot);
    vec2 ruv = vec2(p.x * c - p.y * s, p.x * s + p.y * c) * 0.55 + vec2(vSeed * 2.25);
    float puffNoise = texture2D(uNoiseTex, ruv).b;
    float puff = pow(max(0.0, 1.0 - d), 1.95) * smoothstep(0.38, 0.84, puffNoise);
    float alpha = puff * vAlpha * 0.30;
    if (alpha < 0.01) discard;
    vec3 col = mix(mix(uColorInk, uColorMid, 0.34), uColorMid * 0.92, smoothstep(0.38, 0.84, puffNoise));
    gl_FragColor = vec4(col, alpha);
    return;
  }

  float core = exp(-r2 * 52.0);
  float halo = exp(-r2 * 5.6) * (0.56 + 0.32 * clamp(uGlowIntensity, 0.0, 2.0));
  float glint = exp(-abs(p.x) * 32.0) * exp(-abs(p.y) * 4.2) + exp(-abs(p.y) * 32.0) * exp(-abs(p.x) * 4.2);
  glint *= step(0.50, vSeed) * 0.86;

  float shape = (core * 1.24 + halo * 0.76 + glint) * (1.0 - smoothstep(0.68, 1.0, d));
  float alpha = clamp(shape * vAlpha * 0.96, 0.0, 0.98);
  if (alpha < 0.008) discard;

  vec3 outerTint = mix(uColorAccent * 1.15, uColorPrimary, fract(vSeed * 3.17));
  vec3 col = mix(outerTint, uColorCore, clamp(core * 1.44 + glint * 0.92, 0.0, 1.0)) * uIntensity;
  gl_FragColor = vec4(col, alpha);
}
`;return e.ENERGY_TORNADO=u,e.ENERGY_TORNADO_DEFAULTS=l,e.ENERGY_TORNADO_DURATION=d,e.ENERGY_TORNADO_LAYERS=f,e.ENERGY_TORNADO_MAX_PARTICLES=446,e.createEnergyTornadoEffect=function(e={},n){let r=n!==void 0||e&&typeof e==`object`&&typeof e.id==`string`,i=r&&e&&typeof e==`object`?e:null,a=(r?n||{}:e||{})||{},o=C(i&&Number.isFinite(i.seed)&&a.seed===void 0?{...a,seed:i.seed}:a,a?.renderer||null),s={onPhaseChange:typeof a.onPhaseChange==`function`?a.onPhaseChange:null,onDamageWindowStart:typeof a.onDamageWindowStart==`function`?a.onDamageWindowStart:null,onHitTick:typeof a.onHitTick==`function`?a.onHitTick:null,onDamageWindowEnd:typeof a.onDamageWindowEnd==`function`?a.onDamageWindowEnd:null,onComplete:typeof a.onComplete==`function`?a.onComplete:null},c=(M||=ee(),N++,M),u=o.quality,d=function(e){let t=P.get(e);return t||(t={refCount:0,assets:le(e)},P.set(e,t)),t.refCount++,t.assets}(u),p=new t.Group;p.name=`energy-tornado-vfx`;let m=new t.Group;m.name=`energy-tornado-body`,p.add(m);let h=[],v=[],x=Object.create(null);for(let e=0;e<f.length;e++)x[f[e]]=!0;let S=((o.seed-l.seed)%1e4+1e4)%1e4*.0062831853,T={uNoiseTex:{value:c},uVisualTime:{value:0},uSpinSpeed:{value:o.spinSpeed},uSwayAmount:{value:o.swayAmount},uFunnelWidth:{value:o.funnelWidth},uHeight:{value:o.hitHeight},uRise:{value:0},uEruptSurge:{value:0},uDissolve:{value:0},uHitPulse:{value:0},uDensity:{value:o.density},uSeedOffset:{value:S},uHitRadiusScale:{value:o.hitRadius/l.hitRadius},uLeanXZ:{value:new t.Vector2(0,0)},uIntensity:{value:o.intensity},uInkContrast:{value:o.inkContrast},uGlowIntensity:{value:o.glowIntensity},uColorCore:{value:new t.Color(o.colorCore)},uColorPrimary:{value:new t.Color(o.colorPrimary)},uColorMid:{value:new t.Color(o.colorMid)},uColorInk:{value:new t.Color(o.colorInk)},uColorAccent:{value:new t.Color(o.colorAccent)}},E=e=>{let n=new t.ShaderMaterial({fog:!1,toneMapped:!1,...e});return h.push(n),n},D=(e,n,r,i)=>{let a=new t.Mesh(e,n);return a.name=r,a.renderOrder=i,a.frustumCulled=o.frustumCulled,m.add(a),v.push(a),a},O=E({vertexShader:I,fragmentShader:ue,uniforms:{...T,uRadiusMult:{value:.99},uRadiusOffset:{value:-.02},uSheathMult:{value:1.24},uLayerRole:{value:1},uShowCore:{value:1},uShowSheath:{value:0}},transparent:!0,depthWrite:!1,side:t.BackSide,blending:t.NormalBlending}),k=D(d.coreBackGeo,O,`coreFunnelColumnBack`,11),A=E({vertexShader:I,fragmentShader:ue,uniforms:{...T,uRadiusMult:{value:1},uRadiusOffset:{value:0},uSheathMult:{value:1.09},uLayerRole:{value:0},uShowCore:{value:1},uShowSheath:{value:1}},transparent:!0,depthWrite:!1,side:t.FrontSide,blending:t.NormalBlending}),j=D(d.coreAndSheathGeo,A,`coreFunnelAndMistSheath`,13),te=E({vertexShader:de,fragmentShader:et,uniforms:{...T,uShowSlash:{value:1},uShowCrown:{value:1}},transparent:!0,depthWrite:!1,side:t.FrontSide,blending:t.AdditiveBlending}),ne=D(d.frontAddGeo,te,`incandescentSlashAndCrown`,15),re=E({vertexShader:tt,fragmentShader:nt,uniforms:{...T},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending}),ie=D(d.innerSpineGeo,re,`innerPlasmaSpine`,12),ae=E({vertexShader:rt,fragmentShader:it,uniforms:{...T,uShowBright:{value:1},uShowInk:{value:0},uShowRising:{value:1},uShowScythe:{value:1},uShowMach:{value:1},uDepthPass:{value:0}},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending}),oe=D(d.brightAndRisingGeo,ae,`brightWindAndRisingRings`,20),se=E({vertexShader:rt,fragmentShader:it,uniforms:{...T,uShowBright:{value:0},uShowInk:{value:1},uShowRising:{value:0},uShowScythe:{value:0},uShowMach:{value:0},uDepthPass:{value:-1}},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending}),ce=D(d.darkInkGeo,se,`darkInkStormFinsBack`,10),rn=E({vertexShader:rt,fragmentShader:it,uniforms:{...T,uShowBright:{value:0},uShowInk:{value:1},uShowRising:{value:0},uShowScythe:{value:0},uShowMach:{value:0},uDepthPass:{value:1}},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending}),an=D(d.darkInkGeo,rn,`darkInkStormFins`,18),on=E({vertexShader:at,fragmentShader:`
uniform float uVisualTime;
uniform float uIntensity;
uniform float uGlowIntensity;
uniform float uRise;
uniform float uDissolve;
uniform float uEruptSurge;
uniform float uHitPulse;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorMid;
uniform vec3 uColorAccent;

varying float vS;
varying float vSide;
varying float vH;
varying float vSeed;
varying float vBright;

void main() {
  if (vBright < 0.01) discard;
  float riseMask = uRise < 0.999 ? (1.0 - smoothstep(-0.10, 0.03, vH - (uRise * 1.04 - 0.03))) : 1.0;
  if (riseMask < 0.01) discard;

  float segPulse = smoothstep(0.08, 0.52, sin(vS * 7.5 + floor(vSeed + 0.5) - uVisualTime * 9.8) * 0.5 + 0.5);
  float earlyOff = 1.0 - smoothstep(0.06, 0.52, uDissolve);
  float ends = smoothstep(0.0, 0.14, vS) * (1.0 - smoothstep(0.86, 1.0, vS));

  float crossDist = abs(vSide);
  float halo = exp(-crossDist * crossDist * 2.5);
  float wire = exp(-crossDist * crossDist * 5.8);

  float alpha = halo * ends * riseMask * segPulse * earlyOff * vBright * (0.68 + 0.22 * uGlowIntensity + uEruptSurge * 0.28);
  if (alpha < 0.018) discard;

  vec3 outerC = mix(uColorMid, uColorAccent, 0.40);
  vec3 col = mix(outerC, uColorPrimary, smoothstep(0.18, 0.64, halo));
  col = mix(col, uColorCore, clamp(wire * 1.18, 0.0, 1.0));
  col *= uIntensity * (1.16 + uHitPulse * 0.24 + uEruptSurge * 0.30);
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.94));
}
`,uniforms:{...T,uShowStem:{value:1},uShowCanopy:{value:1}},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending}),sn=D(d.lightningGeo,on,`stemAndCanopyLightning`,22),cn=E({vertexShader:`
uniform float uHitRadiusScale;
uniform float uFunnelWidth;
uniform float uDissolve;

varying vec2 vUv;

void main() {
  vUv = uv;
  vec3 pos = position;
  float widthBoost = mix(1.0, max(1.0, uFunnelWidth * 0.84), 0.72);
  float scale = uHitRadiusScale * widthBoost * (1.0 - uDissolve * 0.22);
  pos.x *= scale;
  pos.z *= scale;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`,fragmentShader:ot,uniforms:{...T,uShowMaelstrom:{value:1},uShowCracks:{value:1}},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending}),ln=D(d.groundPlaneGeo,cn,`groundMaelstromAndCracks`,6);ln.position.y=.02;let un=E({vertexShader:`
attribute vec4 aArcA;
attribute vec4 aArcB;
attribute vec4 aArcC;
attribute float aArcKind;

uniform float uVisualTime;
uniform float uSpinSpeed;
uniform float uHitRadiusScale;
uniform float uFunnelWidth;
uniform float uDissolve;

varying vec2 vUv;
varying float vS;
varying float vSide;
varying float vBright;
varying float vArcId;
varying float vKind;

void main() {
  float s = position.x;
  float side = position.y;
  vUv = uv;
  vS = s;
  vSide = side;
  vKind = aArcKind;

  float widthBoost = mix(1.0, max(1.0, uFunnelWidth * 0.84), 0.72);
  float groundScale = uHitRadiusScale * widthBoost;
  float rStart = aArcA.x * groundScale;
  float rEnd = aArcA.y * groundScale;
  float theta0 = aArcA.z;
  float sweep = aArcA.w;
  float width = aArcB.x * groundScale;
  float lift0 = aArcB.y;
  float lift1 = aArcB.z;
  float phase = aArcB.w;
  float bank = aArcC.x;
  float spdMult = aArcC.y;
  vBright = aArcC.z;
  vArcId = aArcC.w;

  float t = uVisualTime * uSpinSpeed;
  float dissolveScale = 1.0 - uDissolve * (vKind > 1.5 ? -0.18 : 0.30);

  float flowS = s;
  if (vKind > 0.5 && vKind < 1.5) {
    float cyc = fract(phase + t * 0.90 * spdMult);
    flowS = clamp(s * 0.64 + cyc * 0.54 - 0.08, 0.0, 1.0);
    vBright *= smoothstep(0.0, 0.16, cyc) * (1.0 - smoothstep(0.74, 1.0, cyc));
  }

  float organicR = 1.0 + sin(flowS * 6.2831853 + vArcId * 6.2831853) * 0.075;
  float r = mix(rStart, rEnd, flowS) * organicR * dissolveScale;
  float spinDir = (vKind > 0.5 && vKind < 1.5) ? -2.9 : -4.4;
  float theta = theta0 + flowS * sweep + t * spinDir * spdMult;

  float liftCurve = (vKind < 0.5) ? pow(flowS, 1.55) : pow(flowS, 1.25);
  float lift = mix(lift0, lift1, liftCurve);
  float innerTaper = (vKind < 0.5) ? (1.0 - flowS * 0.54) : 1.0;
  float taper = pow(max(0.0, sin(s * 3.14159265)), (vKind > 1.5) ? 1.40 : 1.05) * innerTaper;
  float w = width * taper * (1.0 - uDissolve * 0.26);

  vec3 radial = vec3(cos(theta), 0.0, sin(theta));
  vec3 spanDir = normalize(mix(radial, vec3(0.0, 1.0, 0.0), clamp(bank + (vKind < 0.5 ? flowS * 0.24 : 0.0), 0.0, 0.85)));
  vec3 pos = radial * r + vec3(0.0, lift, 0.0) + spanDir * (side * w * 0.5);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`,fragmentShader:st,uniforms:{...T,uShowCrescents:{value:1},uShowSuction:{value:1},uShowFoam:{value:1}},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending}),dn=D(d.groundSweepGeo,un,`groundCrescentsSuctionAndFoam`,8),er=E({vertexShader:`
uniform float uHitRadiusScale;
uniform float uShockProgress;

varying vec2 vUv;
varying float vR;

void main() {
  vUv = uv;
  vR = uv.y;
  vec3 pos = position;
  float expand = mix(0.32, 2.50, pow(max(0.0, uShockProgress), 0.52)) * uHitRadiusScale;
  pos.x *= expand;
  pos.z *= expand;
  pos.y += (1.0 - uShockProgress) * 0.24 * uv.y;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`,fragmentShader:ct,uniforms:{...T,uShockProgress:{value:0},uShockAlpha:{value:0}},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending}),tr=D(d.shockRingGeo,er,`groundDualShockwaveRings`,21),nr=E({vertexShader:lt,fragmentShader:ut,uniforms:{...T},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending}),rr=D(d.auraGeo,nr,`outerCobaltAuraHalo`,9),ir=E({vertexShader:en,fragmentShader:`
uniform float uIntensity;
uniform float uGlowIntensity;
uniform float uEruptSurge;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorMid;

varying vec2 vUv;
varying float vBright;
varying float vFade;

void main() {
  float tailToHead = smoothstep(0.0, 0.78, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x));
  float across = (vUv.y - 0.5) * 2.0;
  float haloGlow = exp(-across * across * 2.6);
  float coreGlow = exp(-across * across * 7.8);
  float mask = tailToHead * haloGlow;
  if (mask < 0.015) discard;

  vec3 tint = mix(uColorMid, uColorPrimary, smoothstep(0.08, 0.60, vUv.x));
  vec3 col = mix(tint, uColorCore, smoothstep(0.32, 0.84, vUv.x) * coreGlow) * uIntensity * (1.26 + 0.26 * uGlowIntensity + uEruptSurge * 0.30);
  float alpha = mask * vFade * (0.76 + 0.24 * vBright);
  if (alpha < 0.014) discard;
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.94));
}
`,uniforms:{...T},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending}),ar=D(d.cometGeo,ir,`cometEnergySparks`,21),or=E({vertexShader:dt,fragmentShader:`
uniform float uIntensity;
uniform float uInkContrast;
uniform float uGlowIntensity;
uniform vec3 uColorPrimary;
uniform vec3 uColorMid;
uniform vec3 uColorInk;

varying vec3 vNormalV;
varying vec3 vViewDir;

void main() {
  float ndv = clamp(abs(dot(normalize(vNormalV), normalize(vViewDir))), 0.0, 1.0);
  float rim = pow(1.0 - ndv, 2.10);
  float topLight = clamp(vNormalV.y * 0.5 + 0.5, 0.0, 1.0);

  vec3 body = mix(uColorInk * 0.10, mix(uColorInk * 0.24, uColorMid * 0.34, 0.24), topLight * 0.36 + (1.0 - clamp(uInkContrast * 0.76, 0.0, 0.94)) * 0.20);
  vec3 col = body + mix(uColorPrimary, vec3(0.95, 0.99, 1.0), rim * 0.45) * rim * (0.72 + 0.24 * uGlowIntensity) * uIntensity;
  gl_FragColor = vec4(col, 0.99);
}
`,uniforms:{...T},transparent:!1,depthWrite:!0,side:t.FrontSide}),sr=D(d.debrisGeo,or,`swirlingDebrisChips`,16),cr=E({vertexShader:tn,fragmentShader:nn,uniforms:{...T,uParticleMode:{value:0}},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending}),lr=D(d.moteGeo,cr,`floatingStarMotes`,25),ur=E({vertexShader:`
attribute vec4 aSeedA; // ph, theta0, rBase, sz
attribute vec2 aSeedB; // sd, rank

uniform float uVisualTime;
uniform float uSpinSpeed;
uniform float uHitRadiusScale;
uniform float uRise;
uniform float uDissolve;
uniform float uDensity;
uniform float uSeedOffset;
uniform vec2 uLeanXZ;

varying vec2 vUv;
varying float vAlpha;
varying float vSeed;

void main() {
  vUv = uv;
  vSeed = aSeedB.x;

  if (aSeedB.y > uDensity) {
    vAlpha = 0.0;
    gl_Position = vec4(0.0, 0.0, -2.0, 1.0);
    return;
  }

  float wakeLife = smoothstep(0.02, 0.28, uRise) * (1.0 - smoothstep(0.20, 0.80, uDissolve));
  float t = uVisualTime * uSpinSpeed;
  float ph = fract(aSeedA.x + uSeedOffset * 0.15915494);
  float theta0 = aSeedA.y + uSeedOffset;
  float rBase = aSeedA.z;
  float sz = aSeedA.w;

  float cyc = fract(ph + t * 0.38);
  float env = smoothstep(0.0, 0.16, cyc) * (1.0 - smoothstep(0.64, 1.0, cyc)) * wakeLife;
  vAlpha = env;

  if (env <= 0.005) {
    gl_Position = vec4(0.0, 0.0, -2.0, 1.0);
    return;
  }

  float theta = theta0 - t * 1.65 + cyc * 1.7;
  float r = rBase * uHitRadiusScale * (0.76 + cyc * 0.60);
  vec3 center = vec3(
    cos(theta) * r - uLeanXZ.x * 2.25 * cyc,
    0.18 + cyc * 0.62,
    sin(theta) * r - uLeanXZ.y * 2.25 * cyc
  );

  vec4 mvCenter = modelViewMatrix * vec4(center, 1.0);
  float worldScale = length(modelMatrix[0].xyz);
  float scale = sz * uHitRadiusScale * (0.76 + cyc * 0.58) * worldScale;
  mvCenter.xy += position.xy * scale;
  gl_Position = projectionMatrix * mvCenter;
}
`,fragmentShader:nn,uniforms:{...T,uParticleMode:{value:1}},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending}),dr=D(d.wakeGeo,ur,`groundWakeDustTrails`,7);function ei(e=er.uniforms.uShockAlpha.value,t=T.uRise.value,n=T.uDissolve.value){let r=n<=.8,i=!!x.coreFunnelColumn&&r,a=!!x.outerWindMistSheath&&n<=.26;k.visible=i,A.uniforms.uShowCore.value=+!!i,A.uniforms.uShowSheath.value=+!!a,j.visible=i||a;let s=!!x.incandescentCoreSlash&&r,c=!!x.volumetricCrownClouds&&n<=.64;te.uniforms.uShowSlash.value=+!!s,te.uniforms.uShowCrown.value=+!!c,ne.visible=s||c,ie.visible=!!x.innerPlasmaSpine&&n<=.56;let l=n<=.78;ae.uniforms.uShowBright.value=+!!x.brightWindRibbons,ae.uniforms.uShowRising.value=+!!x.risingWindCutRings,ae.uniforms.uShowScythe.value=+!!x.outerVortexScytheArcs,ae.uniforms.uShowMach.value=+!!x.tiltedMachShearRings,oe.visible=l&&!!(x.brightWindRibbons||x.risingWindCutRings||x.outerVortexScytheArcs||x.tiltedMachShearRings);let u=!!x.darkInkStormFins&&n<=.52;se.uniforms.uShowInk.value=+!!u,rn.uniforms.uShowInk.value=+!!u,ce.visible=u,an.visible=u;let d=n<=.52;on.uniforms.uShowStem.value=+!!x.stemLightningCoils,on.uniforms.uShowCanopy.value=+!!x.canopyLightningArcs,sn.visible=d&&!!(x.stemLightningCoils||x.canopyLightningArcs);let f=n<=.72;cn.uniforms.uShowMaelstrom.value=+!!x.groundPolarMaelstrom,cn.uniforms.uShowCracks.value=+!!x.groundFractureCracks,ln.visible=f&&!!(x.groundPolarMaelstrom||x.groundFractureCracks);let p=!!x.groundSpiralCrescents&&n<=.64,m=!!x.groundSuctionStreams&&n<=.82,h=!!x.groundFoamSprayArcs&&n<=.82;un.uniforms.uShowCrescents.value=+!!p,un.uniforms.uShowSuction.value=+!!m,un.uniforms.uShowFoam.value=+!!h,dn.visible=p||m||h,tr.visible=!!x.groundDualShockwaveRings&&e>.008,rr.visible=!!x.outerCobaltAuraHalo&&o.glowIntensity>.005&&n<=.92,ar.visible=!!x.cometEnergySparks&&n<=.96,sr.visible=!!x.swirlingDebrisChips&&n<=.8,lr.visible=!!x.floatingStarMotes&&n<=.99,dr.visible=!!x.groundWakeDustTrails&&t>.02&&n<=.8}let ti=new t.Vector3,L=new t.Vector3,ni=new t.Vector3,R={tickIndex:0,time:0,center:ni,radius:0,height:0,pullRadius:0},ri=new t.Vector2(0,0),ii=new t.Vector2(0,0),ai=new t.Vector3,oi=!1,z=0,si=0,B=`startup`,V=!1,H=!1,U=0,W=!1,G=-1,K=0,q=0,J=!0,Y=!1,ci=e=>e===`startup`?`starting`:e===`sustain`?`active`:e===`dissolve`?`ending`:`finished`,X={active:!1,phase:`starting`,stage:`startup`,center:new t.Vector3,baseRadius:o.hitRadius,waistRadius:o.hitRadius*.44,topRadius:o.hitRadius*1.02,height:o.hitHeight,pullRadius:o.pullRadius,damageWindowStart:o.damageStartDelay,damageWindowEnd:o.startupDuration+o.sustainDuration+o.damageEndOffset,tickIndex:-1,nextTickIn:0,intensity:0};function li(){return Number((o.startupDuration+o.sustainDuration+o.dissolveDuration).toFixed(4))}function ui(){m.scale.setScalar(o.size),T.uSpinSpeed.value=o.spinSpeed,T.uSwayAmount.value=o.swayAmount,T.uFunnelWidth.value=o.funnelWidth,T.uHeight.value=o.hitHeight,T.uDensity.value=g(o.density,.2,1),T.uHitRadiusScale.value=o.hitRadius/l.hitRadius,T.uIntensity.value=o.intensity,T.uInkContrast.value=o.inkContrast,T.uGlowIntensity.value=o.glowIntensity,T.uColorCore.value.set(o.colorCore),T.uColorPrimary.value.set(o.colorPrimary),T.uColorMid.value.set(o.colorMid),T.uColorInk.value.set(o.colorInk),T.uColorAccent.value.set(o.colorAccent);let e=o.funnelWidth>2.2||o.swayAmount>2.8||o.hitHeight>8.5||o.hitRadius>4,t=o.frustumCulled&&!e;for(let e=0;e<v.length;e++)v[e].frustumCulled=t;J=!0}function Z(e,t,n){if(p.matrixWorldNeedsUpdate||J){p.updateMatrixWorld(!1),ti.setFromMatrixPosition(p.matrixWorld),X.center.copy(ti);let e=o.size;X.baseRadius=o.hitRadius*e,X.waistRadius=w(.36,o.funnelWidth)*1.15*e,X.topRadius=w(.88,o.funnelWidth)*1.06*e,X.height=o.hitHeight*e,X.pullRadius=Math.max(o.hitRadius*1.3,o.pullRadius)*e,X.damageWindowStart=o.damageStartDelay,X.damageWindowEnd=o.startupDuration+o.sustainDuration+o.damageEndOffset,J=!1}X.active=W,X.phase=ci(B),X.stage=B,X.tickIndex=e,X.nextTickIn=t,X.intensity=n}function Q(e){var t;let n=o.startupDuration,r=o.sustainDuration,i=o.dissolveDuration,a=n+r+i,c=`startup`,l=1,u=0,d=0,f=0,h=0;if(H){let e=g(U/Math.max(.05,i),0,1);e>=1-1e-6?(c=`finished`,l=0,d=1):(c=`dissolve`,l=1,d=e)}else if(z<n-1e-6){c=`startup`;let e=g(z/Math.max(.05,n),0,1);l=1-(1-e)**1.38,u=Math.exp(-e*4.4),f=g(e/.68,0,1),h=y(0,.05,f)*(1-y(.28,.96,f))}else o.holdSustain||z<n+r-1e-6?(c=`sustain`,l=1,d=0):z<a-1e-6?(c=`dissolve`,l=1,d=g((z-(n+r))/Math.max(.05,i),0,1)):(c=`finished`,l=0,d=1);let _=Math.min(o.damageStartDelay,n+r*.5),v=H?U<o.damageEndOffset?z+.01:z-.01:o.holdSustain?1/0:n+r+Math.min(o.damageEndOffset,i*.5),b=c!==`finished`&&z>=_&&z<=v,x=-1,S=0,C=K;if(b){let e=Math.max(0,z-_);x=Math.floor(e/o.hitInterval);let t=e-x*o.hitInterval;if(S=Math.max(0,o.hitInterval-t),C=Math.max(C,Math.exp(-t*8)),c===`sustain`&&t<.34){let e=g(t/.34,0,1);f=e,h=y(0,.08,e)*(1-y(.24,1,e))*.42}}if(K>.01&&c!==`finished`&&h<K*.65&&(f=Math.max(f,1-K),h=Math.max(h,K*.65)),e){if(c!==B){let e=B;B=c,s.onPhaseChange&&s.onPhaseChange(ci(c),ci(e),$)}b&&!W&&(W=!0,Z(x,S,l*(1-d)),s.onDamageWindowStart&&s.onDamageWindowStart(X,$)),b&&x>G&&(G=x,Z(x,S,l*(1-d)),s.onHitTick&&(ni.copy(X.center),R.tickIndex=x,R.time=z,R.radius=X.baseRadius,R.height=X.height,R.pullRadius=X.pullRadius,s.onHitTick(R,$))),!b&&W&&(W=!1,s.onDamageWindowEnd&&s.onDamageWindowEnd($)),c===`finished`&&!V&&(V=!0,s.onComplete&&s.onComplete($))}else B=c,W=b,G=x,V=c===`finished`;let w=c!==`finished`;p.visible=w,m.visible=w,q=w?g(l*(1-y(.1,.95,d))*(.95+C*.28+u*.6)*o.intensity,0,2.2):0,Z(x,S,q),w?(T.uVisualTime.value=(t=si)+.68*(1-Math.exp(-Math.max(0,t)*6)),T.uRise.value=l,T.uEruptSurge.value=u,T.uDissolve.value=d,T.uHitPulse.value=C,T.uLeanXZ.value.copy(ii),er.uniforms.uShockProgress.value=f,er.uniforms.uShockAlpha.value=h,ei(h,l,d)):(T.uRise.value=0,T.uEruptSurge.value=0,T.uDissolve.value=1)}function di(e){if(e<=0||B===`finished`)return;let t=ri.x,n=ri.y,r=!1;if(oi&&o.moveSpeed>.001&&B!==`dissolve`){let i=ai.x-p.position.x,a=ai.z-p.position.z,s=Math.hypot(i,a);if(s>.02){let c=Math.min(s,o.moveSpeed*e),l=1/s;t=i*l*(c/e),n=a*l*(c/e),p.position.x+=i*l*c,p.position.z+=a*l*c,r=!0}else n=t=0}else(Math.abs(t)>1e-4||Math.abs(n)>1e-4)&&(p.position.x+=t*e,p.position.z+=n*e,r=!0);r&&(J=!0);let i=1.25*o.leanResponse,a=g(-t*.24*o.leanResponse,-i,i),s=g(-n*.24*o.leanResponse,-i,i),c=1-Math.exp(-Math.min(e,1)*6.5);ii.x+=(a-ii.x)*c,ii.y+=(s-ii.y)*c}let $={group:p,settings:o,get lifecycle(){return{start:o.startupDuration,end:o.dissolveDuration}},get elapsed(){return z},get currentTime(){return z},get duration(){return li()},get cycleDuration(){return li()},get phase(){return ci(B)},get stage(){return B},get finished(){return V},get particleCount(){return Math.round(446*o.density)},get variationSeed(){return o.seed},get layerCount(){return f.length},update(e){if(Y||V||!Number.isFinite(e)||!(e>0))return $;let t=e*o.speed;return di(t),z+=t,si+=t,H&&(U+=t),K>0&&(K=Math.max(0,K-t*4.5)),Q(!0),$},seek(e=0){if(Y)return $;let t=li(),n=g(Number.isFinite(e)?e:0,0,t);return z=n,si=n,H=!1,U=0,K=0,V=n>=t-1e-6,Q(!1),$},setTime(e=0){return $.seek(e)},reset(e=null){return Y||(e&&typeof e==`object`&&Number.isFinite(Number(e.variationSeed))&&(o.seed=Math.floor(Number(e.variationSeed))||l.seed,T.uSeedOffset.value=((o.seed-l.seed)%1e4+1e4)%1e4*.0062831853),z=0,si=0,B=`startup`,V=!1,H=!1,U=0,W=!1,G=-1,K=0,ii.set(0,0),Q(!1)),$},stop(){return Y||V||B===`dissolve`||H||(H=!0,U=0,Q(!0)),$},release(){return $.stop()},hit(){return Y||V||B===`dissolve`||(K=1,Q(!1)),$},setPosition(e,t=0,n=0){return e&&typeof e==`object`?p.position.set(e.x||0,e.y||0,e.z||0):p.position.set(Number(e)||0,Number(t)||0,Number(n)||0),J=!0,Z(G,X.nextTickIn,q),$},setTargetPosition(e){return e?(ai.set(e.x||0,e.y||0,e.z||0),oi=!0):oi=!1,$},setVelocity(e=0,t=0){return ri.set(Number(e)||0,Number(t)||0),oi=!1,$},setSustainDuration(e){return o.sustainDuration=_(e,.5,20,o.sustainDuration),J=!0,Q(!1),$},setOptions(e={}){if(Y||!e||typeof e!=`object`)return $;let t=V,n=C({...o,...e,...e.color!==void 0&&e.colorPrimary===void 0?{colorPrimary:e.color}:{}});return n.quality=u,Object.assign(o,n),ui(),t?(V=!0,B=`finished`,p.visible=!1,m.visible=!1):Q(!1),$},isDamageActive(){return W},getHitbox(){return J=!0,Z(G,X.nextTickIn,q),X},containsPoint(e){if(!W||!e)return!1;J=!0,Z(G,X.nextTickIn,q),L.copy(e).sub(X.center);let t=L.y;if(t<-.15||t>X.height)return!1;let n=g(t/Math.max(.001,X.height),0,1),r=n<.22?b(X.baseRadius,X.waistRadius,n/.22):b(X.waistRadius,X.topRadius,(n-.22)/.78);return L.x*L.x+L.z*L.z<=r*r},getPullForce(e,n=new t.Vector3){if(n.set(0,0,0),!W||!e)return n;J=!0,Z(G,X.nextTickIn,q);let r=X.center.x-e.x,i=X.center.z-e.z,a=e.y-X.center.y;if(a<-.5||a>X.height*1.15)return n;let o=Math.hypot(r,i);if(o<.05||o>X.pullRadius)return n;let s=1-y(X.baseRadius*.4,X.pullRadius,o),c=1/o,l=r*c,u=i*c;return n.set((l*.72+u*.28)*s,.16*s,(u*.72-l*.28)*s),n},getLightIntensity(){return q},getLayerNames(){return[...f]},setLayerVisible(e,t){return e in x&&(x[e]=!!t,ei(),!0)},async prewarm(e,n,r){if(Y||!e||!n)return!1;let i=[],a=null,o=null;try{p.visible=!0,m.visible=!0;for(let e=0;e<v.length;e++)i.push(v[e].frustumCulled),v[e].visible=!0,v[e].frustumCulled=!1;let s=r||(a=new t.Scene,o=p.parent,a.add(p),a);typeof e.compileAsync==`function`?await e.compileAsync(s,n):typeof e.compile==`function`&&e.compile(s,n)}catch{}finally{if(a&&(a.remove(p),o&&o.add(p)),!Y){for(let e=0;e<v.length;e++)v[e].frustumCulled=i[e];Q(!1)}}return!0},dispose(){if(!Y){Y=!0,V=!0,B=`finished`,p.visible=!1,m.visible=!1;for(let e=0;e<h.length;e++)h[e]&&typeof h[e].dispose==`function`&&h[e].dispose();h.length=0,F(u),(N=Math.max(0,N-1))===0&&M&&(M.dispose(),M=null),p.clear(),p.parent&&p.parent.remove(p)}}};return ui(),Q(!1),$},e.detectRecommendedQuality=S,e.normalizeEnergyTornadoOptions=C,e})({},e),n=t.ENERGY_TORNADO,r=t.ENERGY_TORNADO_DEFAULTS,i=t.ENERGY_TORNADO_DURATION,a=t.ENERGY_TORNADO_LAYERS,o=t.ENERGY_TORNADO_MAX_PARTICLES,s=t.createEnergyTornadoEffect,c=t.detectRecommendedQuality,l=t.normalizeEnergyTornadoOptions,u={size:1,speed:1,startupDuration:.5,sustainDuration:5,dissolveDuration:1,holdSustain:!1,funnelWidth:1.4,spinSpeed:1,swayAmount:1.5,intensity:1.18,inkContrast:1.28,glowIntensity:1,density:1,hitRadius:2.85,pullRadius:4.75,hitHeight:6.75,damageStartDelay:.22,damageEndOffset:.18,hitInterval:.5,moveSpeed:0,leanResponse:1,colorCore:`#f4feff`,colorPrimary:`#24ddff`,colorMid:`#1258ff`,colorInk:`#060c20`,colorAccent:`#7c68ff`,quality:`high`,frustumCulled:!0,seed:48271};function d(e={}){return s({id:`energy-tornado`,seed:48271,lifecycle:{start:.5,end:1}},{...u,...e})}export{n as ENERGY_TORNADO,r as ENERGY_TORNADO_DEFAULTS,i as ENERGY_TORNADO_DURATION,a as ENERGY_TORNADO_LAYERS,o as ENERGY_TORNADO_MAX_PARTICLES,d as default,u as defaultOptions,c as detectRecommendedQuality,l as normalizeEnergyTornadoOptions};