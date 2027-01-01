import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);let l=Object.freeze({duration:.9,start:.14,end:.42,apexTime:.055,color:`#d8161a`,seed:202642}),u=l.duration,d=Object.freeze({size:1,speed:1,intensity:1.12,brushContrast:1,sparkEnergy:1,density:1,glowIntensity:1,forwardAxis:`+z`,originHeight:1.55,hueShiftDeg:0,saturation:1,cutLength:4.4,impactRadius:1.55,cutAngleDeg:-26,cutPitchDeg:8,hitTime:0,hitWindowDuration:.12,duration:.9,colorCrimson:`#d8161a`,colorGold:`#ffb426`,quality:`high`,outputColorSpace:`auto`,seed:202642}),f=Object.freeze({colorCore:`#fffef5`,colorInk:`#1c050c`,colorSmoke:`#6c6278`}),p=d,m=Object.freeze([`impactWhiteHotCore`,`asymmetricHitStarSpikes`,`primaryCutFissure`,`secondaryCrossNeedle`,`impactFractureCrackle`,`directionalCutSplashRibbons`,`rotatingBrokenShockArcs`,`impactPressureRipple`,`calligraphicInkSplatter`,`painterlyEnergyGrainWash`,`radialImpactRays`,`directionalHitSparks`,`explosiveCinderShards`,`risingHitEmbers`,`impactShockSmoke`,`groundHitLightBounce`]),h=m,g=Object.freeze({high:{rayCount:22,sparkCount:48,shardCount:38,emberCount:64,arcSegs:28,ribbonSegs:26},medium:{rayCount:16,sparkCount:34,shardCount:26,emberCount:42,arcSegs:22,ribbonSegs:20},low:{rayCount:12,sparkCount:22,shardCount:18,emberCount:28,arcSegs:16,ribbonSegs:14}}),_=4.4,v=Math.PI*2,y=Object.freeze([{r:1.18,span:Math.PI*.88,w:.44,tilt:[.26,.22,-.35],startSpin:.1,spinDelta:2.45,seed:.8},{r:1.38,span:Math.PI*.78,w:.38,tilt:[.88,-.74,.58],startSpin:2.35,spinDelta:-2.25,seed:2.3},{r:1.08,span:Math.PI*.82,w:.36,tilt:[-.72,.94,.24],startSpin:-1.7,spinDelta:2.1,seed:4.1}]),b=y.map(e=>new t.Matrix3().setFromMatrix4(new t.Matrix4().makeRotationFromEuler(new t.Euler(e.tilt[0],e.tilt[1],e.tilt[2])))),x=new t.Matrix3().setFromMatrix4(new t.Matrix4().makeRotationFromEuler(new t.Euler(.22,.42,1.24)));function S(e){return e<0?0:e>1?1:e}function C(e,t,n){let r=S((n-e)/Math.max(1e-6,t-e));return r*r*(3-2*r)}function w(e,t,n,r){let i=Number(e);return Number.isFinite(i)?Math.min(n,Math.max(t,i)):r}function T(e,n){let r=new t.Color;try{r.set(e||n)}catch{r.set(n)}return r}function E(e){let t=e>>>0||1;return function(){t|=0,t=t+0x6d2b79f5|0;let e=Math.imul(t^t>>>15,1|t);return(((e=e+Math.imul(e^e>>>7,61|e)^e)^e>>>14)>>>0)/4294967296}}function D(e,t){return typeof e==`string`&&/^#[0-9a-fA-F]{6}$/.test(e.trim())?e.trim().toLowerCase():t}function O(e){return typeof e==`string`&&/^#[0-9a-fA-F]{6}$/.test(e.trim())?e.trim().toLowerCase():null}function k(e){return e&&e!==`auto`&&g[e]?e:typeof navigator<`u`&&(navigator.hardwareConcurrency||8)<=4?`medium`:`high`}function A(e={}){let t=e&&typeof e==`object`?e:{},n=d,r=t.quality===`low`||t.quality===`medium`||t.quality===`auto`?t.quality:`high`,i=t.outputColorSpace===`linear`||t.outputColorSpace===`srgb`?t.outputColorSpace:`auto`,a=t.forwardAxis===`+x`?`+x`:`+z`,o=(w(t.hueShiftDeg,-360,360,n.hueShiftDeg)%360+360)%360,s={size:w(t.size,.35,2.2,n.size),speed:w(t.speed,.15,2.5,n.speed),intensity:w(t.intensity,.45,1.85,n.intensity),brushContrast:w(t.brushContrast,0,1.5,n.brushContrast),sparkEnergy:w(t.sparkEnergy,.25,2,n.sparkEnergy),density:w(t.density,.25,1,n.density),glowIntensity:w(t.glowIntensity,0,2,n.glowIntensity),forwardAxis:a,originHeight:w(t.originHeight,0,8,n.originHeight),hueShiftDeg:o,saturation:w(t.saturation,0,2,n.saturation),cutLength:w(t.cutLength,1.6,7.5,n.cutLength),impactRadius:w(t.impactRadius,.6,3.2,n.impactRadius),cutAngleDeg:w(t.cutAngleDeg,-85,85,n.cutAngleDeg),cutPitchDeg:w(t.cutPitchDeg,-45,45,n.cutPitchDeg),hitTime:w(t.hitTime,0,.25,n.hitTime),hitWindowDuration:w(t.hitWindowDuration,.04,.3,n.hitWindowDuration),duration:w(t.duration,.45,1.8,n.duration),colorCrimson:D(t.colorCrimson??t.color,n.colorCrimson),colorGold:D(t.colorGold,n.colorGold),quality:r,outputColorSpace:i,seed:Math.floor(w(t.seed,1,0x7fffffff,n.seed))>>>0||n.seed},c=O(t.colorCore),l=O(t.colorInk),u=O(t.colorSmoke);return c&&(s.colorCore=c),l&&(s.colorInk=l),u&&(s.colorSmoke=u),s}let j={h:0,s:0,l:0};function M(e,t,n,r,i){let a=(n%360+360)%360/360;if(a<1e-4&&Math.abs(r-1)<1e-4)return t.copy(e),t;e.getHSL(j);let o=(j.h+a)%1,s=S(j.s*r),c=j.l;return i===`core`?(s=Math.min(.28,s),c=Math.max(.94,c)):i===`ink`&&(c=Math.min(.11,c)),t.setHSL(o,s,c),t}function N(e={}){let t=w(e.duration,.45,1.8,d.duration),n=w(e.hitTime,0,Math.min(.25,t*.28),d.hitTime),r=w(e.hitWindowDuration,.04,.3,d.hitWindowDuration),i=Math.max(.35,t-n);return{duration:Number(t.toFixed(3)),hitTime:Number(n.toFixed(3)),hitWindowDuration:Number(r.toFixed(3)),instantPeakTime:Number(n.toFixed(3)),punchApexTime:Number((n+Math.min(.045,i*.07)).toFixed(3)),postFlashTime:Number((n+Math.min(.135,i*.17)).toFixed(3)),dissolveTime:Number((n+Math.min(.265,i*.32)).toFixed(3)),afterglowTime:Number((n+Math.min(.54,i*.62)).toFixed(3))}}let P=N,F=null;function I(e,t,n){let r=Math.imul(e,374761393)+Math.imul(t,668265263)+Math.imul(n,0x55fdc781);return r=(r^r>>>13)>>>0,(((r=Math.imul(r,0x4bf19f61)>>>0)^r>>>16)>>>0)/4294967296}function L(e,t,n,r,i){let a=(e%1+1)%1*n,o=(t%1+1)%1*r,s=Math.floor(a),c=Math.floor(o),l=a-s,u=o-c,d=l*l*(3-2*l),f=u*u*(3-2*u),p=(s+1)%n,m=(c+1)%r,h=I(s%n,c%r,i),g=I(p,c%r,i),_=I(s%n,m,i),v=I(p,m,i);return(h*(1-d)+g*d)*(1-f)+(_*(1-d)+v*d)*f}function ee(){if(F)return F;let e=new Uint8Array(131072);for(let t=0;t<128;t++){let n=t/128;for(let r=0;r<256;r++){let i=r/256,a=L(i,n,4,6,11)-.5,o=L(i+.37,n+.19,8,10,23)-.5,s=i+a*.11+o*.05,c=n+o*.08,l=.52*L(s,n,3,14,31)+.34*L(i+o*.04,n,6,28,47)+.14*L(i,n,10,36,59),u=.56*L(s,c,5,10,71)+.3*L(i-a*.1,n+o*.08,10,20,83)+.14*L(i,n,16,28,97),d=.52*L(s,c,4,8,107)+.32*L(i+o*.09,n-a*.07,8,16,127)+.16*L(i,n,14,24,139),f=.56*L(i+a*.12,n+o*.12,4,4,151)+.3*L(s,c,8,8,173)+.14*L(i-o*.06,n+a*.06,14,14,199),p=(t*256+r)*4;e[p]=Math.round(S(l)*255),e[p+1]=Math.round(S(u)*255),e[p+2]=Math.round(S(d)*255),e[p+3]=Math.round(S(f)*255)}}let n=new t.DataTexture(e,256,128,t.RGBAFormat);return n.wrapS=t.RepeatWrapping,n.wrapT=t.RepeatWrapping,n.generateMipmaps=!0,n.minFilter=t.LinearMipmapLinearFilter,n.magFilter=t.LinearFilter,n.anisotropy=4,n.needsUpdate=!0,F=n,n}function R(e){let t=e.getAttribute(`position`),n=e.getIndex();if(!t||!n)return e;let r=n.array,i=0;for(let e=0;e<r.length;e+=3){let n=r[e],a=r[e+1],o=r[e+2],s=t.getX(n),c=t.getY(n),l=t.getZ(n),u=t.getX(a),d=t.getY(a),f=t.getZ(a),p=t.getX(o),m=t.getY(o),h=t.getZ(o);i+=s*(d*h-f*m)+c*(f*p-u*h)+l*(u*m-d*p)}if(i<0){for(let e=0;e<r.length;e+=3){let t=r[e+1];r[e+1]=r[e+2],r[e+2]=t}n.needsUpdate=!0}return e.computeVertexNormals(),e}function z(e,n,r,i,a){let o=e.getAttribute(`position`).count,s=new Float32Array(o*4);for(let e=0;e<o;e++)s[e*4]=n,s[e*4+1]=r,s[e*4+2]=i,s[e*4+3]=a;return e.setAttribute(`aMeta`,new t.BufferAttribute(s,4)),e}function B(e,t){let n=e.getAttribute(`aMeta`);if(!n)return z(e,0,0,t,1),e;for(let e=0;e<n.count;e++)n.setZ(e,t);return n.needsUpdate=!0,e}function V(e){let n=0,r=0,i=!1;for(let t=0;t<e.length;t++)n+=e[t].getAttribute(`position`).count,r+=e[t].getIndex().count,e[t].getAttribute(`aMeta`)&&(i=!0);let a=new Float32Array(n*3),o=new Float32Array(n*3),s=new Float32Array(n*2),c=i?new Float32Array(n*4):null,l=n>65535?new Uint32Array(r):new Uint16Array(r),u=0,d=0;for(let t=0;t<e.length;t++){let n=e[t],r=n.getAttribute(`position`),i=n.getAttribute(`normal`),f=n.getAttribute(`uv`),p=n.getAttribute(`aMeta`),m=n.getIndex();if(a.set(r.array,u*3),i&&o.set(i.array,u*3),f&&s.set(f.array,u*2),c){if(p)c.set(p.array,u*4);else for(let e=0;e<r.count;e++)c[(u+e)*4+3]=1}for(let e=0;e<m.count;e++)l[d+e]=m.getX(e)+u;u+=r.count,d+=m.count,n.dispose()}let f=new t.BufferGeometry;return f.setAttribute(`position`,new t.BufferAttribute(a,3)),f.setAttribute(`normal`,new t.BufferAttribute(o,3)),f.setAttribute(`uv`,new t.BufferAttribute(s,2)),c&&f.setAttribute(`aMeta`,new t.BufferAttribute(c,4)),f.setIndex(new t.BufferAttribute(l,1)),f}function te(e=.28,n=.24,r=.23,i=28,a=14){let o=[],s=[],c=[];o.push(0,n*1.38,0),s.push(.5,0);for(let t=1;t<a;t++){let c=t/a,l=c*Math.PI,u=Math.sin(l),d=Math.cos(l),f=.26+.74*Math.abs(Math.cos(l*2))**2.15;for(let t=0;t<=i;t++){let a=t/i,l=a*v,p=.22+.78*Math.abs(Math.cos(l*2))**2.75,m=Math.max(.2,p*.76+f*.24);o.push(Math.cos(l)*u*e*m*1.16,d*n*(.34+.88*f),Math.sin(l)*u*r*m),s.push(a,c)}}let l=o.length/3;o.push(0,-n*1.38,0),s.push(.5,1);let u=i+1;for(let e=0;e<i;e++)c.push(0,1+e+1,1+e);for(let e=0;e<a-2;e++){let t=1+e*u,n=t+u;for(let e=0;e<i;e++){let r=t+e,i=r+1,a=n+e,o=a+1;c.push(r,i,o),c.push(r,o,a)}}let d=1+(a-2)*u;for(let e=0;e<i;e++)c.push(l,d+e,d+e+1);let f=new t.BufferGeometry;return f.setAttribute(`position`,new t.Float32BufferAttribute(o,3)),f.setAttribute(`uv`,new t.Float32BufferAttribute(s,2)),f.setIndex(c),R(f)}function ne(e,n,r,i){let a=new Float32Array([-n,0,0,0,i,0,0,0,r,0,-i,0,0,0,-r,e,0,0]),o=new Float32Array([.2,0,0,1,0,1,0,1,0,1,1,0]),s=[0,1,2,0,2,3,0,3,4,0,4,1,5,2,1,5,3,2,5,4,3,5,1,4],c=new t.BufferGeometry;return c.setAttribute(`position`,new t.BufferAttribute(a,3)),c.setAttribute(`uv`,new t.BufferAttribute(o,2)),c.setIndex(s),R(c)}function re(){let e=new Float32Array([-.095,-.018,.012,-.02,.052,.026,.042,.024,.04,.018,-.048,.015,-.032,-.014,-.036,.03,.018,-.028,.125,.012,-.006]),n=new Float32Array([.85,.2,.15,.9,.1,.5,.45,.1,.92,.4,.55,.8,.02,.5]),r=[0,1,2,0,2,3,0,3,4,0,4,1,1,4,5,1,5,2,2,5,6,2,6,3,3,6,4,4,6,5],i=new t.BufferGeometry;return i.setAttribute(`position`,new t.BufferAttribute(e,3)),i.setAttribute(`uv`,new t.BufferAttribute(n,2)),i.setIndex(r),R(i)}function ie(){let e=new Float32Array([-.028,-.014,.005,-.022,.018,.009,.016,.022,.002,.036,.004,-.007,.02,-.019,.006,-.006,.004,-.012,.008,-.005,.011]),n=new Float32Array([.88,.25,.65,.85,.22,.92,.04,.52,.34,.12,.95,.5,.18,.5]),r=[6,0,1,6,1,2,6,2,3,6,3,4,6,4,0,5,1,0,5,2,1,5,3,2,5,4,3,5,0,4],i=new t.BufferGeometry;return i.setAttribute(`position`,new t.BufferAttribute(e,3)),i.setAttribute(`uv`,new t.BufferAttribute(n,2)),i.setIndex(r),R(i)}function H(e,n,r){let i=[],a=[],o=[];for(let t=0;t<=e;t++){let o=t/e,s=r(o),c=s.pos,l=s.binormal,u=s.normal,d=s.width,f=s.camber||0,p=Math.hypot(l[0],l[1],l[2])||1,m=Math.hypot(u[0],u[1],u[2])||1,h=l[0]/p,g=l[1]/p,_=l[2]/p,v=u[0]/m,y=u[1]/m,b=u[2]/m;for(let e=0;e<=n;e++){let t=e/n,r=t*2-1,s=(1-r*r)*f;i.push(c[0]+h*r*d*.5+v*s,c[1]+g*r*d*.5+y*s,c[2]+_*r*d*.5+b*s),a.push(o,t)}}let s=n+1;for(let t=0;t<e;t++)for(let e=0;e<n;e++){let n=t*s+e,r=n+1,i=n+s,a=i+1;o.push(n,i,r),o.push(r,i,a)}let c=new t.BufferGeometry;return c.setAttribute(`position`,new t.Float32BufferAttribute(i,3)),c.setAttribute(`uv`,new t.Float32BufferAttribute(a,2)),c.setIndex(o),c.computeVertexNormals(),c}function ae(e,t,n,r,i=0,a=0,o=.14,s=!0){let c=s?[0,1.01,-1.01]:[0,1.57],l=[];for(let s=0;s<c.length;s++){let u=c[s],d=Math.cos(u),f=Math.sin(u),p=s===0?n:r,m=H(e,3,e=>{let n=e*2-1,r=(n+o*(1-n*n))*t,a=i*(1-n*n),c=Math.sin(e*Math.PI)**.72*(.64+.58*Math.exp(-(((e-.44)/.23)**2)));return{pos:[r,a,0],binormal:[0,d,f],normal:[0,-f,d],width:Math.max(.01,p*c),camber:(s===0?.05:.03)*c}});z(m,a+s*1.19,s,0,1),l.push(m)}return V(l)}function U(e,n,r,i){let a=[new t.Euler(.26,-.34,0),new t.Euler(-.48,.86,.42)],o=[];for(let s=0;s<a.length;s++){let c=[],l=[],u=[],d=s===0?1:.86;for(let t=0;t<=e;t++){let a=t/e,o=a*v,u=Math.cos(o),f=Math.sin(o),p=1+.04*Math.sin(o*4+s*2.1);c.push(u*n*d,f*n*d,-i*.4),l.push(a,0),c.push(u*r*d*p,f*r*d*p,i*.6),l.push(a,1)}for(let t=0;t<e;t++){let e=t*2,n=e+1,r=e+2,i=e+3;u.push(e,r,n),u.push(n,r,i)}let f=new t.BufferGeometry;f.setAttribute(`position`,new t.Float32BufferAttribute(c,3)),f.setAttribute(`uv`,new t.Float32BufferAttribute(l,2)),f.setIndex(u),f.applyMatrix4(new t.Matrix4().makeRotationFromEuler(a[s])),f.computeVertexNormals(),z(f,s*2.3+.5,s,0,1),o.push(f)}return V(o)}function oe(e,t,n,r,i=.07){return H(e,3,e=>{let a=(e-.5)*n,o=Math.cos(a),s=Math.sin(a),c=C(0,.54,e)**.85*(1-C(.58,1,e))**.92,l=t+.14*e;return{pos:[o*l,s*l,0],binormal:[o,s,.24],normal:[0,0,1],width:Math.max(.002,r*c),camber:i*c}})}function W(e,n){let r=re(),i=ne(.84,.16,.032,.032),a=ne(.38,.1,.024,.024),o=ie(),s=[],c=[],l=[],u=[],d=[[.98,.14,.1],[-.97,-.16,-.1],[.94,-.26,-.16],[.24,.95,.18],[-.26,-.94,-.18],[.34,.22,.91]];for(let t=0;t<e.rayCount;t++){let r,a,o,c,l,u,f,p;if(t<d.length){let e=d[t];r=e[0],a=e[1],o=e[2],c=1.35+n()*.55,l=.95+n()*.4,u=10+n()*5,f=.28+n()*.26,p=.16+n()*.07}else if(t<Math.floor(e.rayCount*.78)){let e=n()<.72,t=e?.14+n()*.52:.18+n()*.56,i=n()*v;r=(e?1:-1)*(.85+n()*.45),a=Math.cos(i)*t,o=Math.sin(i)*t,c=.65+n()*.75,l=.68+n()*.45,u=11+n()*9.5,f=.22+n()*.34,p=.13+n()*.09}else{let e=t%2==0?1:-1;r=(n()-.35)*.75,a=(n()-.5)*.65,o=e*(.75+n()*.55),c=.75+n()*.6,l=.76+n()*.38,u=9+n()*7,f=.24+n()*.26,p=.14+n()*.08}let m=Math.hypot(r,a,o)||1;s.push({proto:i,p0:[0,0,0,f],p1:[r/m,a/m,o/m,u],p2:[p,0,0,(t+.5)/e.rayCount],p3:[c,l,l,n()],p4:[0,1,0,0]})}for(let t=0;t<e.sparkCount;t++){let r=n()<.64,i=r?.28+n()*.92:.26+n()*.88,o=n()*v,s=(r?1:-1)*(.72+n()*.56),l=Math.cos(o)*i,u=Math.sin(o)*i,d=Math.hypot(s,l,u)||1;s/=d,l/=d,u/=d;let f=s*(.22+n()*.42),p=(r?8.6:6)+n()*10.2,m=2.4+n()*2.1,h=-2.2-n()*1.4,g=n()*.032,_=.22+n()*.28,y=.42+n()*.72;c.push({proto:a,p0:[f,l*.28,u*.28,g],p1:[s,l,u,p],p2:[_,m,h,(t+.5)/e.sparkCount],p3:[y,y,y,n()],p4:[0,1,0,1]})}for(let t=0;t<e.shardCount;t++){let i=n()*v,a=(n()-.35)*1.15,o=(n()<.68?1:-1)*(.58+n()*.65),s=Math.sin(a)*.85+.18,c=Math.cos(i)*(.35+n()*.78),u=Math.hypot(o,s,c)||1;o/=u,s/=u,c/=u;let d=n()-.5,f=n()-.5,p=n()-.5,m=Math.hypot(d,f,p)||1,h=o*(.14+n()*.24),g=6.8+n()*9,_=1.85+n()*1.55,y=-4.4-n()*2.2,b=.34+n()*.3,x=.65+n()*1.45,S=.45+n()*.95,C=.38+n()*.75,w=(n()<.5?-1:1)*(8.5+n()*12);l.push({proto:r,p0:[h,s*.18,c*.18,0],p1:[o,s,c,g],p2:[b,_,y,(t+.5)/e.shardCount],p3:[x,S,C,n()],p4:[d/m*w,f/m*w,p/m*w,2]})}for(let t=0;t<e.emberCount;t++){let r=n()*v,i=.22+n()*1.85,a=n()-.5,s=n()-.5,c=n()-.5,l=Math.hypot(a,s,c)||1,d=n()<.65?.34+n()*.34:.68+n()*.42,f=(n()-.5)*.86,p=Math.cos(r)*(.85+n()*1.85),m=.75+n()*1.55,h=Math.sin(r)*(.65+n()*1.35),g=.02+n()*.16,_=.44+n()*.42,y=d*(.75+n()*.85),b=d*(.6+n()*.7),x=d*(.5+n()*.6),S=(n()<.5?-1:1)*(4.5+n()*9.5),C=3.2+n()*4.4,w=n();u.push({proto:o,p0:[Math.cos(r)*i*1.32,f,Math.sin(r)*i*.9,g],p1:[p,m,h,1],p2:[_,C,0,(t+.5)/e.emberCount],p3:[y,b,x,n()],p4:[a/l*S,s/l*S,c/l*S,3+w*.95]})}let f=[...l,...s,...c,...u],p=0,m=0;for(let e=0;e<f.length;e++)p+=f[e].proto.getAttribute(`position`).count,m+=f[e].proto.getIndex().count;let h=new Float32Array(p*3),g=new Float32Array(p*2),_=new Float32Array(p*4),y=new Float32Array(p*4),b=new Float32Array(p*4),x=new Float32Array(p*4),S=new Float32Array(p*4),C=new Uint16Array(m),w=0,T=0;for(let e=0;e<f.length;e++){let t=f[e],n=t.proto.getAttribute(`position`),r=t.proto.getAttribute(`uv`),i=t.proto.getIndex(),a=n.count;h.set(n.array,w*3),g.set(r.array,w*2);for(let e=0;e<a;e++){let n=(w+e)*4;_[n]=t.p0[0],_[n+1]=t.p0[1],_[n+2]=t.p0[2],_[n+3]=t.p0[3],y[n]=t.p1[0],y[n+1]=t.p1[1],y[n+2]=t.p1[2],y[n+3]=t.p1[3],b[n]=t.p2[0],b[n+1]=t.p2[1],b[n+2]=t.p2[2],b[n+3]=t.p2[3],x[n]=t.p3[0],x[n+1]=t.p3[1],x[n+2]=t.p3[2],x[n+3]=t.p3[3],S[n]=t.p4[0],S[n+1]=t.p4[1],S[n+2]=t.p4[2],S[n+3]=t.p4[3]}for(let e=0;e<i.count;e++)C[T+e]=i.getX(e)+w;w+=a,T+=i.count}r.dispose(),i.dispose(),a.dispose(),o.dispose();let E=new t.BufferGeometry;return E.setAttribute(`position`,new t.BufferAttribute(h,3)),E.setAttribute(`uv`,new t.BufferAttribute(g,2)),E.setAttribute(`aP0`,new t.BufferAttribute(_,4)),E.setAttribute(`aP1`,new t.BufferAttribute(y,4)),E.setAttribute(`aP2`,new t.BufferAttribute(b,4)),E.setAttribute(`aP3`,new t.BufferAttribute(x,4)),E.setAttribute(`aP4`,new t.BufferAttribute(S,4)),E.setIndex(new t.BufferAttribute(C,1)),E}let G=new Map;function se(e,n){let r=`${e}_${n}`,i=G.get(r);if(i)return i.refCount+=1,i.bundle;let a=g[e],o=E(n),s=new t.PlaneGeometry(9,7.8,1,1);s.rotateX(-Math.PI*.5);let c=[{len:2.35,w:1.05,rotX:.18,rotY:.12,rotZ:.08,xOff:.32,yOff:.54,zOff:-.34,curve:.34,seed:1.1},{len:2.2,w:.96,rotX:-.22,rotY:-.14,rotZ:-.1,xOff:-.24,yOff:-.52,zOff:.36,curve:-.3,seed:2.6},{len:1.88,w:.88,rotX:1.15,rotY:.24,rotZ:.18,xOff:.38,yOff:.22,zOff:.56,curve:.28,seed:4},{len:1.82,w:.86,rotX:-1.18,rotY:-.26,rotZ:-.16,xOff:-.32,yOff:-.18,zOff:-.54,curve:-.28,seed:5.5}],l=[];for(let e=0;e<c.length;e++){let n=c[e],r=H(20,3,e=>{let t=e*2-1,r=Math.sin(e*Math.PI)**.78;return{pos:[t*n.len,Math.sin(e*Math.PI)*n.curve,Math.cos(e*Math.PI)*.14],binormal:[0,1,0],normal:[0,0,1],width:Math.max(.02,n.w*r),camber:.14*r}}),i=new t.Matrix4().makeTranslation(n.xOff,n.yOff,n.zOff).multiply(new t.Matrix4().makeRotationFromEuler(new t.Euler(n.rotX,n.rotY,n.rotZ)));r.applyMatrix4(i),z(r,n.seed,e,0,1),l.push(r)}let u=B(ae(20,_*.52,1.44,1.08,.04,1.4,.1,!1),1),d=V([...l,u]),f=B(U(72,1,1.2,.42),0),p=[{dirX:1,len:2.55,spreadR:1.05,az:.18,curl:.34,maxW:.62,seed:.6},{dirX:1,len:2.38,spreadR:1.24,az:1.42,curl:-.32,maxW:.58,seed:1.7},{dirX:1,len:2.3,spreadR:1.18,az:2.76,curl:.3,maxW:.56,seed:2.9},{dirX:1,len:2.18,spreadR:1.28,az:4.08,curl:-.34,maxW:.54,seed:4.1},{dirX:1,len:2.1,spreadR:1.12,az:5.36,curl:.28,maxW:.52,seed:5.2},{dirX:-1,len:1.8,spreadR:.92,az:.88,curl:.28,maxW:.5,seed:6.3},{dirX:-1,len:1.72,spreadR:1.02,az:2.95,curl:-.26,maxW:.48,seed:7.4},{dirX:-1,len:1.65,spreadR:.96,az:4.98,curl:.26,maxW:.46,seed:8.5}],m=[];for(let e=0;e<p.length;e++){let t=p[e],n=Math.cos(t.az),r=Math.sin(t.az),i=-r,o=n,s=H(a.ribbonSegs,3,e=>{let a=.08+e*t.len,s=e**.76*t.spreadR,c=Math.sin(e*Math.PI)*t.curl,l=t.maxW*Math.sin(e*Math.PI)**.72*(1-.26*e);return{pos:[t.dirX*a,n*s+i*c,r*s+o*c],binormal:[.16*t.dirX,n*.62+i*.76,r*.62+o*.76],normal:[.22,i*.68-n*.56,o*.68-r*.56],width:Math.max(.014,l),camber:.06*Math.sin(e*Math.PI)}});z(s,t.seed,e,1,1),m.push(s)}let h=[{dirX:1,len:2.52,spread:.42,az:.08,curl:.18,w:.38,seed:.4},{dirX:1,len:2.15,spread:.86,az:2.25,curl:-.22,w:.34,seed:1.6},{dirX:1,len:2.02,spread:.82,az:4.45,curl:.2,w:.32,seed:2.8},{dirX:-1,len:1.98,spread:.46,az:3.2,curl:-.18,w:.34,seed:3.9},{dirX:-1,len:1.68,spread:.82,az:1.25,curl:.2,w:.3,seed:5.1},{dirX:1,len:1.84,spread:.96,az:1.48,curl:.16,w:.3,seed:6.2}],v=[];for(let e=0;e<h.length;e++){let t=h[e],n=Math.cos(t.az),r=Math.sin(t.az),i=-r,a=n,o=H(20,2,e=>{let o=.14+e*t.len,s=e**.84*t.spread,c=Math.sin(e*Math.PI)*t.curl,l=t.w*Math.sin(e*Math.PI)**.72;return{pos:[t.dirX*o,n*s+i*c,r*s+a*c],binormal:[.12*t.dirX,n*.55+i*.78,r*.55+a*.78],normal:[.2,i*.65-n*.6,a*.65-r*.6],width:Math.max(.012,l),camber:.03*Math.sin(e*Math.PI)}});z(o,t.seed,e,2,1),v.push(o)}let b=V([f,...m,...v]),x=[];for(let e=0;e<y.length;e++){let t=y[e],n=z(oe(a.arcSegs,t.r,t.span,t.w,.07),t.seed,e,0,1);x.push(n)}let S=V(x),C=B(ae(a.ribbonSegs,_*.56,.86,.56,.06,.4,.14,!0),0),w=B(ae(18,_*.34,.28,.22,0,2.1,-.08,!1),1),T=[{len:_*.48,w:.34,rotZ:.03,rotX:0,yOff:.04,zOff:.04,seed:.5},{len:_*.42,w:.3,rotZ:-.06,rotX:1.57,yOff:-.02,zOff:-.02,seed:1.9},{len:_*.28,w:.24,rotZ:.54,rotX:.48,yOff:.06,zOff:.08,seed:3.4},{len:_*.26,w:.24,rotZ:-.58,rotX:-.52,yOff:-.05,zOff:-.06,seed:4.8}],D=[];for(let e=0;e<T.length;e++){let n=T[e],r=H(26,2,e=>{let t=(e*2-1)*n.len,r=Math.sin(e*Math.PI)**.55;return{pos:[t,0,0],binormal:[0,1,0],normal:[0,0,1],width:n.w*r,camber:.02}}),i=new t.Matrix4().makeTranslation(0,n.yOff,n.zOff).multiply(new t.Matrix4().makeRotationFromEuler(new t.Euler(n.rotX,0,n.rotZ)));r.applyMatrix4(i),z(r,n.seed,e,2,1),D.push(r)}let O=V([C,w,...D]),k=W(a,o),A=[{dir:[1,.03,.07],tip:2.25,tail:.22,w:.14,h:.14,rank:0},{dir:[-1,-.04,-.06],tip:1.72,tail:.18,w:.12,h:.12,rank:0},{dir:[.18,.97,.14],tip:1.54,tail:.16,w:.112,h:.112,rank:0},{dir:[-.22,-.95,-.14],tip:1.32,tail:.15,w:.102,h:.102,rank:0},{dir:[.26,.18,.94],tip:1.58,tail:.16,w:.112,h:.112,rank:1},{dir:[-.24,-.14,-.95],tip:1.3,tail:.15,w:.1,h:.1,rank:1},{dir:[.78,.54,.3],tip:1.24,tail:.12,w:.088,h:.088,rank:1},{dir:[-.72,-.6,.34],tip:1.06,tail:.12,w:.08,h:.08,rank:1},{dir:[.6,-.64,-.46],tip:.96,tail:.11,w:.074,h:.074,rank:2},{dir:[-.56,.66,-.48],tip:.92,tail:.11,w:.072,h:.072,rank:2}].map((e,n)=>function(e,n,r,i,a,o,s){let c=ne(n,r,i,a),l=new t.Vector3(e[0],e[1],e[2]).normalize(),u=new t.Quaternion().setFromUnitVectors(new t.Vector3(1,0,0),l);return c.applyMatrix4(new t.Matrix4().makeRotationFromQuaternion(u)),z(c,o,s,0,1),R(c)}(e.dir,e.tip,e.tail,e.w,e.h,n*.73+.2,e.rank)),j=z(te(.28,.24,.23,28,14),0,0,1,1),M={groundGeo:s,backAtmoGeo:d,midSplashInkGeo:b,rotatingArcsGeo:S,heroCutCrackleGeo:O,gpuParticlesGeo:k,frontCoreSpikesGeo:V([...A,j])};if(G.size>=8){for(let[e,t]of G.entries())if(t.refCount<=0){Object.values(t.bundle).forEach(e=>e.dispose()),G.delete(e);break}}return G.set(r,{bundle:M,refCount:1}),M}function ce(e){if(!e)return;let t=G.get(e);t&&(--t.refCount,t.refCount<=0&&(Object.values(t.bundle).forEach(e=>e.dispose()),G.delete(e)))}let K=`
precision highp float;
float safePow(float x, float e) { return pow(max(x, 0.0001), e); }
uniform float uEncodeSrgb;
vec3 finalizeOutColor(vec3 col) {
  if (uEncodeSrgb > 0.5) {
    vec3 c = max(col, vec3(0.0));
    float maxC = max(c.r, max(c.g, c.b));
    if (maxC > 0.94) {
      float compressed = 0.94 + (maxC - 0.94) / (1.0 + (maxC - 0.94) * 0.85);
      c *= compressed / maxC;
    }
    c = clamp(c, 0.0, 1.0);
    return mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
  }
  return col;
}
float triWave(float x) { return abs(fract(x) * 2.0 - 1.0) * 2.0 - 1.0; }
`,le=`
${K}
uniform float uProgress;
uniform float uIntensity;
uniform float uCancelFade;
uniform vec3 uColorGold;
uniform vec3 uColorCrimson;
varying vec2 vUv;

void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float rDist = length(p);
  if (rDist >= 1.0) discard;

  float borderFade = safePow(1.0 - smoothstep(0.28, 0.96, rDist), 1.85);
  float rCore = length(p * vec2(1.55, 1.55));
  float rCut  = length(p * vec2(1.12, 2.85));

  float env = (1.0 - smoothstep(0.14, 0.96, uProgress)) * uCancelFade;
  float glowCore = exp(-rCore * rCore * 3.6) * 0.24;
  float glowCut  = exp(-rCut * rCut * 3.4) * 0.16;
  float alpha = clamp((glowCore + glowCut) * borderFade * env, 0.0, 0.24);
  if (alpha < 0.0012) discard;

  float hot = exp(-rCore * rCore * 7.8) * (1.0 - uProgress * 0.62);
  vec3 col = mix(uColorCrimson * 1.14, uColorGold * (1.18 * uIntensity), clamp(hot * 0.78, 0.0, 1.0));
  gl_FragColor = vec4(finalizeOutColor(col), alpha);
}
`,ue=`
${K}
uniform sampler2D uAtlas;
uniform vec2 uProg2; // x = smoke progress, y = wash progress
uniform float uTime;
uniform float uCancelFade;
uniform vec3 uColorGold;
uniform vec3 uColorCrimson;
uniform vec3 uColorInk;
uniform vec3 uColorSmoke;
varying vec2 vUv;
varying vec4 vMeta;
varying vec3 vNormalV;
varying vec3 vViewDirV;

void main() {
  float u = vUv.x;
  float v = vUv.y;
  float edge = abs(v * 2.0 - 1.0);
  float seed = vMeta.x;
  float outDir = (u - 0.5) * 2.0;
  float ends = smoothstep(0.0, 0.24, u) * (1.0 - smoothstep(0.76, 1.0, u));

  if (vMeta.z > 0.5) {
    // Layer 10: Painterly Crimson Pigment-Mist Wash
    float uProgress = uProg2.y;
    vec4 tA = texture2D(uAtlas, vec2(u * 1.6 - outDir * uTime * 1.2 + seed * 0.29, v * 0.95 + seed * 0.17));
    vec4 tB = texture2D(uAtlas, vec2(u * 2.8 - outDir * uTime * 1.8 + seed * 0.51, v * 1.35));
    float wash = tA.b * 0.62 + tB.b * 0.38;
    float radSoft = 1.0 - smoothstep(0.10 + wash * 0.36, 0.96, edge);
    float env = (1.0 - smoothstep(0.24, 0.96, uProgress)) * uCancelFade;
    float alpha = ends * radSoft * (0.44 + 0.56 * wash) * env * 0.30;
    if (alpha < 0.012) discard;

    vec3 col = mix(uColorCrimson * 0.88, mix(uColorCrimson, uColorGold, 0.36) * 0.96, (1.0 - edge) * (0.55 + 0.45 * wash));
    col = min(col, vec3(0.92));
    gl_FragColor = vec4(finalizeOutColor(col), clamp(alpha, 0.0, 0.32));
  } else {
    // Layer 15: Aspect-Corrected Fresnel-Faded Cel-Billow Smoke Wakes
    float uProgress = uProg2.x;
    vec4 sA = texture2D(uAtlas, vec2(u * 4.2 - outDir * uTime * 0.95 + seed * 0.29, v * 1.15 + seed * 0.17));
    vec4 sB = texture2D(uAtlas, vec2(u * 7.6 - outDir * uTime * 1.45 + seed * 0.51, v * 1.85 + 0.31));
    float puff = sA.a * 0.62 + sB.a * 0.38;
    float ndv = clamp(abs(dot(normalize(vNormalV), normalize(vViewDirV))), 0.0, 1.0);
    float viewSoft = smoothstep(0.12, 0.62, safePow(ndv, 1.25));
    float wSoft = 1.0 - smoothstep(0.14 + puff * 0.44, 0.96, edge);
    float env = smoothstep(0.0, 0.12, uProgress) * (1.0 - smoothstep(0.46, 0.98, uProgress)) * uCancelFade;
    float billow = smoothstep(0.38 + uProgress * 0.16, 0.72 + uProgress * 0.10, puff * 0.76 + sA.b * 0.24);
    float alpha = ends * wSoft * billow * viewSoft * env * 0.28;
    if (alpha < 0.010) discard;

    vec3 darkWisp = mix(uColorInk * 1.15, uColorSmoke * 0.66, 0.72);
    vec3 lightWisp = uColorSmoke * 1.18;
    vec3 col = mix(darkWisp, lightWisp, smoothstep(0.36, 0.76, puff));
    col = mix(col, uColorCrimson * 0.78 + uColorGold * 0.26, (1.0 - uProgress) * (1.0 - edge) * 0.22);
    gl_FragColor = vec4(finalizeOutColor(col), clamp(alpha, 0.0, 0.30));
  }
}
`,de=`
attribute vec4 aMeta;
uniform vec3 uScale0;
uniform vec3 uScale1;
uniform vec3 uScale2;
uniform vec3 uVis3;
uniform mat3 uSub1Rot;
uniform float uUseSub1Rot;
varying vec2 vUv;
varying vec4 vMeta;
void main() {
  float sub = aMeta.z;
  float vis = (sub < 0.5) ? uVis3.x : ((sub < 1.5) ? uVis3.y : uVis3.z);
  if (vis < 0.5) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vec3 sc = (sub < 0.5) ? uScale0 : ((sub < 1.5) ? uScale1 : uScale2);
  vec3 p = position * sc;
  if (uUseSub1Rot > 0.5 && sub > 0.5 && sub < 1.5) {
    p = uSub1Rot * p;
  }
  vUv = uv;
  vMeta = aMeta;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`,et=`
${K}
uniform sampler2D uAtlas;
uniform vec3 uProg3; // x = ripple, y = splash, z = ink
uniform float uIntensity;
uniform float uBrush;
uniform float uTime;
uniform float uCancelFade;
uniform vec3 uColorCore;
uniform vec3 uColorGold;
uniform vec3 uColorCrimson;
uniform vec3 uColorInk;
varying vec2 vUv;
varying vec4 vMeta;

void main() {
  float u = vUv.x;
  float v = vUv.y;
  float seed = vMeta.x;
  float sub = vMeta.z;

  if (sub < 0.5) {
    // Layer 8: Clean Single-Stroke Broken Cel-Shock Crescents
    float uProgress = uProg3.x;
    vec4 tex = texture2D(uAtlas, vec2(u * 1.8 - uTime * 1.2 + seed * 0.37, 0.32 + v * 0.14));
    float gapField = tex.g * 0.54 + tex.b * 0.46;
    float gapMask = smoothstep(0.47 + uProgress * 0.24, 0.62 + uProgress * 0.20, gapField);
    float singleStroke = smoothstep(0.24 + uProgress * 0.24, 0.72, v) * (1.0 - smoothstep(0.82, 1.0, v));
    float env = (1.0 - smoothstep(0.24, 1.0, uProgress)) * uCancelFade;
    float alpha = singleStroke * gapMask * env * 0.48;
    if (alpha < 0.015) discard;

    vec3 col = mix(uColorInk, uColorCrimson * 1.24, smoothstep(0.28, 0.64, v));
    col = mix(col, uColorGold * 1.28, smoothstep(0.66, 0.92, v) * (1.0 - uProgress * 0.68));
    gl_FragColor = vec4(finalizeOutColor(col * (0.94 + 0.10 * uIntensity)), clamp(alpha, 0.0, 0.50));
  } else if (sub < 1.5) {
    // Layer 6: 8 Bold 3D Conical Relink Flame-Ink Splash Ribbons
    float uProgress = uProg3.y;
    float edge = abs(v * 2.0 - 1.0);
    vec4 tA = texture2D(uAtlas, vec2(u * 2.0 - uTime * 2.8 + seed * 0.31, v * 1.05 + seed * 0.23));
    vec4 tB = texture2D(uAtlas, vec2(u * 3.6 - uTime * 4.0 + seed * 0.59, v * 1.55));
    float bristle = tA.r * 0.56 + tB.r * 0.44;
    float splash = tA.g * 0.62 + tB.g * 0.38;
    float wash = tA.b * 0.62 + tB.b * 0.38;

    float erode = smoothstep(0.16, 0.96, uProgress);
    float tailChase = smoothstep(erode * 0.80 - 0.18 + (bristle - 0.5) * 0.18, erode * 0.80 + 0.06, u);
    float rootFade = smoothstep(0.0, 0.18, u);
    float tipFade = 1.0 - smoothstep(0.72, 1.0, u);

    float wCut = (0.46 + 0.48 * splash - erode * 0.40) * mix(0.62, 1.0, rootFade) * tipFade;
    float wMask = 1.0 - smoothstep(wCut - 0.14, wCut + 0.03, edge);
    float holeM = smoothstep(erode * 0.96 - 0.06, erode * 0.96 + 0.06, wash * 0.66 + (1.0 - edge) * 0.34);
    float env = (1.0 - smoothstep(0.76, 1.0, uProgress)) * uCancelFade;
    float alpha = tailChase * rootFade * wMask * holeM * env * 0.90;
    if (alpha < 0.02) discard;

    float heat = clamp((1.0 - edge * 0.82) * (1.0 - u * 0.38) * (0.56 + 0.44 * splash) - erode * 0.28, 0.0, 1.0);
    vec3 col = mix(uColorInk, uColorCrimson * 1.22, smoothstep(0.06, 0.30, heat));
    col = mix(col, mix(uColorCrimson, uColorGold, 0.30) * 1.26, smoothstep(0.32, 0.60, heat));
    col = mix(col, uColorGold * 1.32, smoothstep(0.62, 0.84, heat));
    col = mix(col, uColorCore * 1.40, smoothstep(0.84, 0.96, heat));

    float inkEdge = smoothstep(wCut - 0.16, wCut, edge) * (0.56 + 0.28 * uBrush);
    float inkHole = (1.0 - smoothstep(0.02, 0.18, holeM)) * 0.76;
    col = mix(col, uColorInk, clamp(max(inkEdge, inkHole), 0.0, 0.82));

    float hdr = mix(1.0, 1.12 * uIntensity, smoothstep(0.68, 0.94, heat) * (1.0 - erode * 0.55));
    gl_FragColor = vec4(finalizeOutColor(col * hdr), clamp(alpha, 0.0, 0.94));
  } else {
    // Layer 9: Split-Bristle Calligraphic Sumi-Ink Impact Splatter
    float uProgress = uProg3.z;
    float edge = abs(v * 2.0 - 1.0);
    vec4 tA = texture2D(uAtlas, vec2(u * 2.0 - uTime * 2.4 + seed * 0.33, v * 1.05 + seed * 0.21));
    vec4 tB = texture2D(uAtlas, vec2(u * 3.4 - uTime * 3.2 + seed * 0.61, v * 1.50));
    float bristle = tA.r * 0.54 + tB.r * 0.46;
    float erode = smoothstep(0.22, 0.96, uProgress);

    float rootFade = smoothstep(0.0, 0.18, u);
    float tipFade = 1.0 - smoothstep(0.78, 1.0, u);
    float hairSplits = smoothstep(0.34 + erode * 0.42, 0.62 + erode * 0.32, bristle);
    float strokeBreak = smoothstep(0.22, 0.60, tA.b + (1.0 - edge) * 0.24);
    float wCut = (0.46 + 0.48 * tA.r - erode * 0.36) * rootFade * tipFade;
    float wMask = 1.0 - smoothstep(wCut - 0.14, wCut + 0.02, edge);
    float env = (1.0 - smoothstep(0.74, 1.0, uProgress)) * uCancelFade;

    float alpha = wMask * hairSplits * strokeBreak * env * (0.70 + 0.26 * uBrush);
    if (alpha < 0.025) discard;

    vec3 col = mix(uColorInk * 0.72, uColorCrimson * 0.94, smoothstep(0.56, 0.90, bristle * (1.0 - edge)));
    gl_FragColor = vec4(finalizeOutColor(col), clamp(alpha, 0.0, 0.90));
  }
}
`,tt=`
${K}
uniform sampler2D uAtlas;
uniform float uProgress;
uniform float uIntensity;
uniform float uBrush;
uniform float uTime;
uniform float uCancelFade;
uniform vec3 uColorCore;
uniform vec3 uColorGold;
uniform vec3 uColorCrimson;
uniform vec3 uColorInk;
varying vec2 vUv;
varying vec4 vMeta;

void main() {
  float u = vUv.x;
  float v = vUv.y;
  float edge = abs(v * 2.0 - 1.0);
  float seed = vMeta.x;

  vec4 tA = texture2D(uAtlas, vec2(u * 2.0 - uTime * 2.8 + seed * 0.31, v * 1.05 + seed * 0.23));
  vec4 tB = texture2D(uAtlas, vec2(u * 3.6 - uTime * 4.0 + seed * 0.59, v * 1.55));
  float bristle = tA.r * 0.56 + tB.r * 0.44;
  float splash = tA.g * 0.62 + tB.g * 0.38;
  float wash = tA.b * 0.62 + tB.b * 0.38;

  float erode = smoothstep(0.28, 0.98, uProgress);
  float tailRetract = smoothstep(erode * 0.82 - 0.18 + (bristle - 0.5) * 0.18, erode * 0.82 + 0.06, u);
  float ends = smoothstep(0.0, 0.14, u) * (1.0 - smoothstep(0.80, 1.0, u));
  float toothLick = 0.16 * sin(u * 20.0 - uTime * 9.0 + seed * 2.0);
  float wCut = (0.48 + 0.44 * splash + toothLick * (1.0 - u * 0.4) - erode * 0.36) * ends;
  float wMask = 1.0 - smoothstep(wCut - 0.12, wCut + 0.02, edge);
  float breakM = smoothstep(erode * 0.96 - 0.06, erode * 0.96 + 0.06, wash * 0.64 + bristle * 0.22 + (1.0 - edge) * 0.22);
  float env = (1.0 - smoothstep(0.76, 1.0, uProgress)) * uCancelFade;
  float alpha = tailRetract * wMask * breakM * env * 0.94;
  if (alpha < 0.02) discard;

  float heat = clamp((1.0 - edge * 0.78) * (0.34 + 0.66 * u) + (splash - 0.5) * 0.18 - erode * 0.24, 0.0, 1.0);
  vec3 col = mix(uColorInk, uColorCrimson * 1.24, smoothstep(0.08, 0.32, heat));
  col = mix(col, mix(uColorCrimson, uColorGold, 0.32) * 1.28, smoothstep(0.36, 0.62, heat));
  col = mix(col, uColorGold * 1.34, smoothstep(0.62, 0.82, heat));
  col = mix(col, uColorCore * 1.44, smoothstep(0.82, 0.96, heat));

  float inkTrim = smoothstep(wCut - 0.16, wCut, edge) * (0.64 + 0.26 * uBrush);
  float inkErode = (1.0 - smoothstep(0.02, 0.16, breakM)) * 0.78;
  float dryGroove = (1.0 - smoothstep(0.24, 0.48, bristle)) * (1.0 - smoothstep(0.50, 0.88, u)) * 0.42 * uBrush;
  col = mix(col, uColorInk, clamp(max(inkTrim, inkErode) + dryGroove, 0.0, 0.84));

  float hdr = mix(1.0, 1.12 * uIntensity, smoothstep(0.66, 0.94, heat) * (1.0 - erode * 0.5));
  gl_FragColor = vec4(finalizeOutColor(col * hdr), clamp(alpha, 0.0, 0.96));
}
`,nt=`
${K}
uniform sampler2D uAtlas;
uniform vec3 uProg3; // x = fissure, y = cross, z = crackle
uniform float uIntensity;
uniform float uBrush;
uniform float uTime;
uniform float uCancelFade;
uniform vec3 uColorCore;
uniform vec3 uColorGold;
uniform vec3 uColorCrimson;
uniform vec3 uColorInk;
varying vec2 vUv;
varying vec4 vMeta;

void main() {
  float u = vUv.x;
  float v = vUv.y;
  float seed = vMeta.x;
  float sub = vMeta.z;

  if (sub > 1.5) {
    // Layer 5: True Piecewise-Linear Sharp Angular Impact Fracture Crackle
    float uProgress = uProg3.z;
    float stepTime = floor(uTime * 22.0) * 0.37;
    float k1 = triWave(u * 5.2 + seed * 1.31 + stepTime * 0.18);
    float k2 = triWave(u * 11.4 - seed * 2.17 + stepTime * 0.25) * 0.42;
    float k3 = triWave(u * 21.0 + seed * 0.73) * 0.16;
    float jag = clamp((k1 + k2 + k3) * 0.28, -0.40, 0.40);
    float dist = abs(v - (0.5 + jag)) * 2.0;

    vec4 tA = texture2D(uAtlas, vec2(u * 2.6 - uTime * 3.8 + seed * 0.27, v * 1.2));
    float ends = smoothstep(0.03, 0.14, u) * (1.0 - smoothstep(0.84, 1.0, u));
    float erode = smoothstep(0.18, 1.0, uProgress);
    float widthLim = mix(0.19, 0.06, erode) * ends;
    float bolt = 1.0 - smoothstep(widthLim * 0.28, widthLim, dist);
    float breakM = smoothstep(erode * 0.98 - 0.08, erode * 0.98 + 0.06, tA.b + 0.24);
    float env = (1.0 - smoothstep(0.42, 1.0, uProgress)) * uCancelFade;
    float alpha = bolt * breakM * env * 0.94;
    if (alpha < 0.02) discard;

    float spine = 1.0 - smoothstep(0.0, widthLim * 0.45, dist);
    vec3 col = mix(uColorCrimson * 1.26, uColorGold * 1.32, smoothstep(0.18, 0.62, spine));
    col = mix(col, uColorCore * 1.44, smoothstep(0.64, 0.94, spine));
    gl_FragColor = vec4(finalizeOutColor(col * (0.94 + 0.13 * uIntensity)), clamp(alpha, 0.0, 0.96));
    return;
  }

  float edge = abs(v * 2.0 - 1.0);
  float distFromHit = abs(u - 0.44) * 2.0;
  float outDir = clamp((u - 0.44) * 5.0, -1.0, 1.0);
  vec4 tA = texture2D(uAtlas, vec2(u * 2.1 - outDir * uTime * 3.4 + seed * 0.31, v * 1.05 + seed * 0.19));
  vec4 tB = texture2D(uAtlas, vec2(u * 3.6 - outDir * uTime * 4.8 + seed * 0.43, v * 1.65));
  float bristle = tA.r * 0.58 + tB.r * 0.42;
  float splash = tA.g * 0.62 + tB.g * 0.38;
  float wash = tA.b * 0.64 + tB.b * 0.36;
  float ends = smoothstep(0.0, 0.09, u) * (1.0 - smoothstep(0.91, 1.0, u));

  if (sub > 0.5) {
    // Layer 4: Secondary Cross Needle
    float uProgress = uProg3.y;
    float erode = smoothstep(0.14, 0.96, uProgress);
    float wLim = (0.58 + 0.34 * bristle - erode * 0.52) * ends;
    float wMask = 1.0 - smoothstep(wLim - 0.16, wLim + 0.03, edge);
    float env = (1.0 - smoothstep(0.22, 1.0, uProgress)) * uCancelFade;
    float alpha = wMask * env;
    if (alpha < 0.02) discard;

    float heat = clamp((1.0 - edge * 0.88) * (1.0 - distFromHit * 0.54) * (1.0 - uProgress * 0.40), 0.0, 1.0);
    vec3 darkTip = mix(uColorInk, uColorCrimson * 0.90, 0.45);
    vec3 col = mix(darkTip, uColorCrimson * 1.24, smoothstep(0.08, 0.34, heat));
    col = mix(col, uColorGold * 1.32, smoothstep(0.34, 0.66, heat));
    col = mix(col, uColorCore * 1.44, smoothstep(0.68, 0.92, heat));
    col = mix(col, darkTip, smoothstep(0.55, 0.94, edge) * 0.58);
    gl_FragColor = vec4(finalizeOutColor(col * (0.94 + 0.13 * uIntensity)), clamp(alpha, 0.0, 0.96));
  } else {
    // Layer 3: Hero 3-Plane Volumetric Diagonal Blade-Cut Fissure
    float uProgress = uProg3.x;
    float erode = smoothstep(0.14, 0.96, uProgress);
    float grainCell = sin(u * 64.0) * sin(v * 22.0) * 0.5 + 0.5;
    float outerStipple = mix(1.0, 0.72 + 0.28 * smoothstep(0.25, 0.75, grainCell), smoothstep(0.45, 0.92, edge) * 0.55);

    float edgeCut = (0.48 + 0.46 * splash + (bristle - 0.5) * 0.16 * uBrush - erode * 0.48) * ends;
    float shapeM = 1.0 - smoothstep(edgeCut - 0.14, edgeCut + 0.03, edge);
    float dissolveField = wash * 0.58 + bristle * 0.24 + (1.0 - edge) * 0.24;
    float dissolveM = smoothstep(erode * 1.02 - 0.06, erode * 1.02 + 0.06, dissolveField);
    float env = (1.0 - smoothstep(0.76, 1.0, uProgress)) * uCancelFade;
    float alpha = shapeM * dissolveM * outerStipple * env;
    if (alpha < 0.02) discard;

    float centerGlow = exp(-safePow(distFromHit / 0.50, 2.0)) * (1.0 - smoothstep(0.10, 0.56, uProgress));
    float spine = 1.0 - smoothstep(0.06, 0.46, edge);
    float heat = clamp(spine * 0.60 + centerGlow * 0.42 + (splash - 0.48) * 0.20 - distFromHit * 0.30 - erode * 0.34, 0.0, 1.0);

    vec3 deepWine = mix(uColorInk, uColorCrimson * 0.58, 0.56);
    vec3 vermilion = mix(uColorCrimson, uColorGold, 0.24);
    vec3 col = mix(uColorInk, deepWine, smoothstep(0.04, 0.18, heat));
    col = mix(col, uColorCrimson * 1.24, smoothstep(0.18, 0.44, heat));
    col = mix(col, vermilion * 1.26, smoothstep(0.44, 0.66, heat));
    col = mix(col, uColorGold * 1.30, smoothstep(0.66, 0.84, heat));
    col = mix(col, uColorCore * 1.44, smoothstep(0.84, 0.96, heat));

    float inkLip = smoothstep(edgeCut - 0.18, edgeCut, edge) * (0.58 + 0.30 * uBrush);
    float inkDissolve = (1.0 - smoothstep(0.02, 0.18, dissolveM)) * 0.80;
    float dryGroove = (1.0 - smoothstep(0.24, 0.52, bristle)) * smoothstep(0.24, 0.72, edge) * 0.46 * uBrush;
    col = mix(col, uColorInk, clamp(max(inkLip * 0.74, inkDissolve) + dryGroove, 0.0, 0.86));

    float hdr = mix(1.0, 1.13 * uIntensity, smoothstep(0.68, 0.94, heat) * (1.0 - erode * 0.55));
    gl_FragColor = vec4(finalizeOutColor(col * hdr), clamp(alpha * 0.96, 0.0, 0.98));
  }
}
`,rt=`
${K}
uniform float uIntensity;
uniform vec3 uColorCrimson;
uniform vec3 uColorInk;
varying vec4 vColorLife;
varying vec2 vUv;
varying float vKind;

void main() {
  float a = vColorLife.a;
  if (a <= 0.01) discard;

  if (vKind < 0.5) {
    float tip = smoothstep(0.42, 0.92, vUv.x);
    vec3 darkTip = mix(uColorInk, uColorCrimson * 1.15, 0.62);
    vec3 col = mix(vColorLife.rgb * (1.34 * uIntensity), darkTip, tip * 0.74);
    gl_FragColor = vec4(finalizeOutColor(col), a);
  } else if (vKind < 1.5) {
    float rim = smoothstep(0.44, 0.92, vUv.x);
    vec3 coreCol = mix(vColorLife.rgb, vec3(1.0, 0.98, 0.86), (1.0 - vUv.x) * 0.60) * (1.36 * uIntensity);
    vec3 col = mix(coreCol, uColorCrimson * 1.24, rim * 0.72);
    gl_FragColor = vec4(finalizeOutColor(col), a);
  } else if (vKind < 2.5) {
    float hotEdge = 1.0 - smoothstep(0.08, 0.55, vUv.x);
    vec3 col = mix(uColorInk * 0.82, vColorLife.rgb * (1.30 * uIntensity), hotEdge * 0.86);
    gl_FragColor = vec4(finalizeOutColor(col), a);
  } else {
    float lum = dot(vColorLife.rgb, vec3(0.299, 0.587, 0.114));
    float hotEdge = 1.0 - smoothstep(0.08, 0.72, vUv.x);
    if (lum < 0.18) {
      vec3 col = mix(uColorInk * 0.85, uColorCrimson * 1.15, hotEdge * 0.58);
      gl_FragColor = vec4(finalizeOutColor(col), a);
    } else {
      vec3 rimCol = mix(uColorCrimson * 1.18, vColorLife.rgb, 0.55);
      vec3 hotCol = mix(vColorLife.rgb, vec3(1.0, 0.97, 0.80), 0.58) * (1.36 * uIntensity);
      vec3 col = mix(rimCol, hotCol, hotEdge);
      gl_FragColor = vec4(finalizeOutColor(col), a);
    }
  }
}
`,it=`
${K}
uniform vec2 uProg2; // x = spikes progress, y = core progress
uniform float uIntensity;
uniform float uCancelFade;
uniform vec3 uColorCore;
uniform vec3 uColorGold;
uniform vec3 uColorCrimson;
uniform vec3 uColorInk;
varying vec2 vUv;
varying vec4 vMeta;
varying vec3 vNormalV;
varying vec3 vViewDirV;

void main() {
  if (vMeta.z > 0.5) {
    // Layer 1: Razor-Concave 3D 4-Point Anime Star-Diamond Heart
    float uProgress = uProg2.y;
    float env = (1.0 - smoothstep(0.14, 1.0, uProgress)) * uCancelFade;
    if (env < 0.02) discard;

    float ndv = clamp(abs(dot(normalize(vNormalV), normalize(vViewDirV))), 0.0, 1.0);
    float coreSpot = smoothstep(0.18, 0.68, ndv * (1.0 - uProgress * 0.34));
    vec3 col = mix(uColorCrimson * 1.24, uColorGold * 1.32, smoothstep(0.04, 0.42, ndv));
    col = mix(col, uColorCore * 1.44, coreSpot);

    float alpha = env * smoothstep(0.04, 0.36, ndv);
    gl_FragColor = vec4(finalizeOutColor(col * (0.94 + 0.14 * uIntensity)), clamp(alpha, 0.0, 0.98));
  } else {
    // Layer 2: 10 Asymmetric 3D Closed Starburst Spikes
    float uProgress = uProg2.x;
    float tTip = vUv.x;
    float ridge = vUv.y;
    float rank = vMeta.y;

    float lifeFade = (1.0 - smoothstep(0.20 - rank * 0.03, 1.0, uProgress)) * uCancelFade;
    float tipRetract = 1.0 - smoothstep(1.0 - uProgress * 0.54, 1.06 - uProgress * 0.42, tTip);
    float alpha = lifeFade * tipRetract * (1.0 - smoothstep(0.86, 1.0, tTip));
    if (alpha < 0.02) discard;

    float heat = clamp((1.0 - tTip * 1.04) * (1.0 - uProgress * 0.42) + (1.0 - rank * 0.18) * 0.12, 0.0, 1.0);
    vec3 darkTip = mix(uColorInk, uColorCrimson * 0.85, 0.48);
    vec3 col = mix(darkTip, uColorCrimson * 1.24, smoothstep(0.06, 0.34, heat));
    col = mix(col, uColorGold * 1.32, smoothstep(0.36, 0.68, heat));
    col = mix(col, uColorCore * 1.44, smoothstep(0.68, 0.92, heat));
    col = mix(col, darkTip, smoothstep(0.56, 0.94, tTip) * 0.62 + ridge * smoothstep(0.32, 0.72, tTip) * 0.28);

    float hdr = mix(1.0, 1.12 * uIntensity, smoothstep(0.52, 0.92, heat));
    gl_FragColor = vec4(finalizeOutColor(col * hdr), clamp(alpha, 0.0, 0.98));
  }
}
`,at=`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;function ot(e,n=640){let r=new t.BufferGeometry;r.setAttribute(`position`,new t.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3)),r.setAttribute(`uv`,new t.Float32BufferAttribute([0,0,2,0,0,2],2));let i=new t.Scene,a=new t.OrthographicCamera(-1,1,1,-1,0,1),o=new t.ShaderMaterial({vertexShader:at,fragmentShader:`
uniform sampler2D tInput;
uniform vec2 uTexelSize;
varying vec2 vUv;
vec3 san(vec3 c){ return vec3((c.r>=0.0&&c.r<65000.0)?c.r:0.0,(c.g>=0.0&&c.g<65000.0)?c.g:0.0,(c.b>=0.0&&c.b<65000.0)?c.b:0.0); }
vec3 ex(vec3 raw){
  vec3 c = san(raw);
  float peak = max(c.r, max(c.g, c.b));
  float w = smoothstep(0.32, 0.86, peak);
  return (c / (1.0 + max(0.0, peak - 1.05) * 0.58)) * w;
}
void main(){
  vec2 h = uTexelSize * 0.5;
  vec3 s = ex(texture2D(tInput, vUv + vec2(-h.x, -h.y)).rgb)
         + ex(texture2D(tInput, vUv + vec2( h.x, -h.y)).rgb)
         + ex(texture2D(tInput, vUv + vec2(-h.x,  h.y)).rgb)
         + ex(texture2D(tInput, vUv + vec2( h.x,  h.y)).rgb);
  gl_FragColor = vec4(s * 0.25, 1.0);
}`,uniforms:{tInput:{value:null},uTexelSize:{value:new t.Vector2(1/1280,1/720)}},depthTest:!1,depthWrite:!1,fog:!1,toneMapped:!1}),s=new t.ShaderMaterial({vertexShader:at,fragmentShader:`
uniform sampler2D tInput;
uniform vec2 uOffset;
varying vec2 vUv;
void main(){
  vec3 s = texture2D(tInput, vUv).rgb * 0.28;
  s += texture2D(tInput, vUv + vec2(-uOffset.x, -uOffset.y)).rgb * 0.18;
  s += texture2D(tInput, vUv + vec2( uOffset.x, -uOffset.y)).rgb * 0.18;
  s += texture2D(tInput, vUv + vec2(-uOffset.x,  uOffset.y)).rgb * 0.18;
  s += texture2D(tInput, vUv + vec2( uOffset.x,  uOffset.y)).rgb * 0.18;
  gl_FragColor = vec4(max(s, vec3(0.0)), 1.0);
}`,uniforms:{tInput:{value:null},uOffset:{value:new t.Vector2(1/640,1/360)}},depthTest:!1,depthWrite:!1,fog:!1,toneMapped:!1}),c=new t.ShaderMaterial({vertexShader:at,fragmentShader:`
uniform sampler2D tBase;
uniform sampler2D tTight;
uniform sampler2D tMid;
uniform sampler2D tWide;
uniform float uGlowStrength;
uniform float uLightBgScale;
varying vec2 vUv;
vec3 san(vec3 c){ return vec3((c.r>=0.0&&c.r<65000.0)?c.r:0.0,(c.g>=0.0&&c.g<65000.0)?c.g:0.0,(c.b>=0.0&&c.b<65000.0)?c.b:0.0); }
void main(){
  vec4 b = texture2D(tBase, vUv);
  vec3 col = san(b.rgb);
  vec3 glow = vec3(0.0);
  if (uGlowStrength > 0.001) {
    glow = (texture2D(tTight, vUv).rgb * 0.48 + texture2D(tMid, vUv).rgb * 0.22 + texture2D(tWide, vUv).rgb * 0.06)
         * (uGlowStrength * uLightBgScale);
    col += glow;
  }
  float maxC = max(col.r, max(col.g, col.b));
  if (maxC > 0.94) {
    float compressed = 0.94 + (maxC - 0.94) / (1.0 + (maxC - 0.94) * 0.85);
    col *= compressed / maxC;
  }
  col = clamp(col, 0.0, 1.0);
  float outA = clamp(max(b.a, max(glow.r, max(glow.g, glow.b))), 0.0, 1.0);
  vec3 srgb = mix(col * 12.92, 1.055 * pow(max(col, vec3(1e-5)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), col));
  gl_FragColor = vec4(srgb, outA);
}`,uniforms:{tBase:{value:null},tTight:{value:null},tMid:{value:null},tWide:{value:null},uGlowStrength:{value:1},uLightBgScale:{value:1}},depthTest:!1,depthWrite:!1,fog:!1,toneMapped:!1}),l=new t.Mesh(r,o);l.frustumCulled=!1,i.add(l);let u=e&&typeof e.getContext==`function`?e.getContext():null,d=!!e?.capabilities?.isWebGL2,f=u&&(d?u.getExtension(`EXT_color_buffer_float`)||u.getExtension(`EXT_color_buffer_half_float`):u.getExtension(`EXT_color_buffer_half_float`)&&u.getExtension(`OES_texture_half_float_linear`))?t.HalfFloatType:t.UnsignedByteType,p=(e,n,r)=>new t.WebGLRenderTarget(Math.max(2,e),Math.max(2,n),{type:f,format:t.RGBAFormat,minFilter:t.LinearFilter,magFilter:t.LinearFilter,depthBuffer:r,stencilBuffer:!1}),m=null,h=0,g=0,_=n,v=new t.Vector4,y=new t.Vector4,b=new t.Color,x=[],S=[];function C(e,t,n){let r=Math.max(128,n||_);if(m&&h===e&&g===t&&_===r)return;m&&Object.values(m).forEach(e=>e&&typeof e.dispose==`function`&&e.dispose()),h=e,g=t,_=r;let i=Math.max(2,e>>1),a=Math.max(2,t>>1),o=Math.max(i,a);if(o>_){let e=_/o;i=Math.max(2,Math.floor(i*e)),a=Math.max(2,Math.floor(a*e))}let s=Math.max(2,i>>1),c=Math.max(2,a>>1),l=Math.max(2,s>>1),u=Math.max(2,c>>1);m={base:p(e,t,!0),vfxOnly:null,t1a:p(i,a,!1),t1b:p(i,a,!1),t2:p(s,c,!1),t3:p(l,u,!1),s:[[i,a],[s,c],[l,u]]}}return{async prewarmShaders(){let t=[o,s,c];for(let n=0;n<t.length;n++)l.material=t[n],typeof e.compileAsync==`function`?await e.compileAsync(i,a):typeof e.compile==`function`&&e.compile(i,a)},render(n,r,u,d,f,_,w,T,E,D,O={}){C(Math.max(2,Math.floor(f)),Math.max(2,Math.floor(_)),w);let k=e.autoClear,A=e.getScissorTest(),j=e.toneMapping;e.getViewport(v),e.getScissor(y),e.getClearColor(b);let M=e.getClearAlpha();e.autoClear=!0,e.setScissorTest(!1),e.toneMapping=t.NoToneMapping;try{e.setRenderTarget(m.base),e.clear(!0,!0,!1),e.render(n,r);let t=m.base.texture,f=h,_=g,y=n.background,C=!!(y&&y.isColor&&Math.max(y.r,y.g,y.b)>.25),w=O.isolateVfx===void 0?C:!!O.isolateVfx;if(w){m.vfxOnly||(m.vfxOnly=p(m.s[0][0],m.s[0][1],!0));let i=O.backdropObjects;if(!i){S.length=0;for(let e=0;e<n.children.length;e++){let t=n.children[e];if(t===u)continue;let r=!1,i=u?u.parent:null;for(;i;){if(i===t){r=!0;break}i=i.parent}r||S.push(t)}i=S}x.length=i.length;for(let e=0;e<i.length;e++)x[e]=i[e].visible,i[e].visible=!1;let a=n.background;n.background=null;try{e.setClearColor(0,0),e.setRenderTarget(m.vfxOnly),e.clear(!0,!0,!1),e.render(n,r)}finally{n.background=a;for(let e=0;e<i.length;e++)i[e].visible=x[e];e.setClearColor(b,M)}t=m.vfxOnly.texture,f=m.vfxOnly.width,_=m.vfxOnly.height}let[k,A]=m.s[0],[j,N]=m.s[1];o.uniforms.tInput.value=t,o.uniforms.uTexelSize.value.set(1/f,1/_),l.material=o,e.setRenderTarget(m.t1a),e.render(i,a),s.uniforms.tInput.value=m.t1a.texture,s.uniforms.uOffset.value.set(1.25/k,1.25/A),l.material=s,e.setRenderTarget(m.t1b),e.render(i,a),s.uniforms.tInput.value=m.t1b.texture,s.uniforms.uOffset.value.set(1.85/k,1.85/A),e.setRenderTarget(m.t2),e.render(i,a),s.uniforms.tInput.value=m.t2.texture,s.uniforms.uOffset.value.set(1.85/j,1.85/N),e.setRenderTarget(m.t3),e.render(i,a),c.uniforms.tBase.value=m.base.texture,c.uniforms.tTight.value=m.t1b.texture,c.uniforms.tMid.value=m.t2.texture,c.uniforms.tWide.value=m.t3.texture,c.uniforms.uGlowStrength.value=d,c.uniforms.uLightBgScale.value=w?.65:1,l.material=c,T?e.setRenderTarget(T,E,D):e.setRenderTarget(null),e.setViewport(v),e.render(i,a)}finally{T?e.setRenderTarget(T,E,D):e.setRenderTarget(null),e.setViewport(v),e.setScissor(y),e.setScissorTest(A),e.setClearColor(b,M),e.autoClear=k,e.toneMapping=j}},dispose(){m&&Object.values(m).forEach(e=>e&&typeof e.dispose==`function`&&e.dispose()),r.dispose(),o.dispose(),s.dispose(),c.dispose()}}}let st=new WeakMap;function ct(e,t,n){let r=st.get(e);return r||(r={pipeline:ot(e,n),owners:new Set,renderer:e},st.set(e,r)),r.owners.add(t),r}function lt(e,t){e&&(e.owners.delete(t),e.owners.size===0&&(e.pipeline.dispose(),st.delete(e.renderer)))}function ut(e={},n){let r=n!==void 0||e&&typeof e==`object`&&`id`in e&&!(`cutLength`in e)&&!(`impactRadius`in e)&&!(`hueShiftDeg`in e),i=r&&e&&typeof e==`object`?e:{id:`crimson-slash-hit`,seed:l.seed},a=r?n&&typeof n==`object`?n:{}:e&&typeof e==`object`?e:{},o={onHit:typeof a?.onHit==`function`?a.onHit:null,onComplete:typeof a?.onComplete==`function`?a.onComplete:null},s=A(a.seed===void 0&&Number.isFinite(Number(i.seed))?{...a,seed:Number(i.seed)}:a),c=Object.freeze({start:Number.isFinite(i?.lifecycle?.start)?i.lifecycle.start:l.start,end:Number.isFinite(i?.lifecycle?.end)?i.lifecycle.end:l.end}),u=[...m],p=new t.Sphere(new t.Vector3(0,1.55,0),3.6),h={},g=new Set,v=new t.Vector2,E={value:s.outputColorSpace===`linear`?0:1},D=!1,O=0,j=N(s),P=ee(),F=new t.Group;F.name=`crimson-slash-hit-vfx`;let I=new t.Group;F.add(I);let L=new t.Group;I.add(L);let R={core:new t.Color,gold:new t.Color,crimson:new t.Color,ink:new t.Color,smoke:new t.Color},z={core:new t.Color,gold:new t.Color,crimson:new t.Color,ink:new t.Color,smoke:new t.Color},B={};for(let e=0;e<m.length;e++)B[m[e]]=!0;let V=null,te=null,ne=[],re={},ie=new t.Matrix4,H=new t.Matrix4,ae=new t.Matrix3,U=new t.Vector3,oe=new t.Quaternion,W=new t.Vector3,G=new t.Euler;function K(e){return e.uniforms.uEncodeSrgb=E,e.fog=!1,e.toneMapped=!1,ne.push(e),e}let at=null;function ot(){for(;L.children.length>0;)L.remove(L.children[0]);for(let e=0;e<ne.length;e++)ne[e].dispose();ne=[],at&&=(ce(at),null),re={}}function st(){ot();let e=k(s.quality);V=e,te=s.seed,at=`${e}_${s.seed}`;let n=se(e,s.seed),r=new t.Group;r.position.set(0,s.originHeight,0),L.add(r);let i=new t.Group;r.add(i);let a=K(new t.ShaderMaterial({vertexShader:`
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`,fragmentShader:le,uniforms:{uProgress:{value:0},uIntensity:{value:s.intensity},uCancelFade:{value:1},uColorGold:{value:z.gold.clone()},uColorCrimson:{value:z.crimson.clone()}},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending})),o=new t.Mesh(n.groundGeo,a);o.name=`batchGroundBounce`,o.position.set(0,.02,0),o.renderOrder=4,L.add(o);let c=K(new t.ShaderMaterial({vertexShader:`
attribute vec4 aMeta;
uniform vec3 uScale0;
uniform vec3 uScale1;
uniform vec2 uVis2;
varying vec2 vUv;
varying vec4 vMeta;
varying vec3 vNormalV;
varying vec3 vViewDirV;
void main() {
  float isWash = step(0.5, aMeta.z);
  float vis = mix(uVis2.x, uVis2.y, isWash);
  if (vis < 0.5) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vec3 sc = mix(uScale0, uScale1, isWash);
  vec3 p = position * sc;
  vUv = uv;
  vMeta = aMeta;
  vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
  vNormalV = normalize(normalMatrix * (normal / max(sc, vec3(0.001))));
  vViewDirV = normalize(-mvPos.xyz);
  gl_Position = projectionMatrix * mvPos;
}
`,fragmentShader:ue,uniforms:{uAtlas:{value:P},uScale0:{value:new t.Vector3(1,1,1)},uScale1:{value:new t.Vector3(1,1,1)},uVis2:{value:new t.Vector2(1,1)},uProg2:{value:new t.Vector2(0,0)},uTime:{value:0},uCancelFade:{value:1},uColorGold:{value:z.gold.clone()},uColorCrimson:{value:z.crimson.clone()},uColorInk:{value:z.ink.clone()},uColorSmoke:{value:z.smoke.clone()}},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending})),l=new t.Mesh(n.backAtmoGeo,c);l.name=`batchBackAtmosphere`,l.frustumCulled=!1,l.renderOrder=8,i.add(l);let u=K(new t.ShaderMaterial({vertexShader:de,fragmentShader:et,uniforms:{uAtlas:{value:P},uScale0:{value:new t.Vector3(1,1,1)},uScale1:{value:new t.Vector3(1,1,1)},uScale2:{value:new t.Vector3(1,1,1)},uVis3:{value:new t.Vector3(1,1,1)},uSub1Rot:{value:new t.Matrix3},uUseSub1Rot:{value:0},uProg3:{value:new t.Vector3(0,0,0)},uIntensity:{value:s.intensity},uBrush:{value:s.brushContrast},uTime:{value:0},uCancelFade:{value:1},uColorCore:{value:z.core.clone()},uColorGold:{value:z.gold.clone()},uColorCrimson:{value:z.crimson.clone()},uColorInk:{value:z.ink.clone()}},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending})),d=new t.Mesh(n.midSplashInkGeo,u);d.name=`batchMidSplashInk`,d.frustumCulled=!1,d.renderOrder=16,i.add(d);let f=K(new t.ShaderMaterial({vertexShader:`
attribute vec4 aMeta;
uniform mat3 uTilt0;
uniform mat3 uTilt1;
uniform mat3 uTilt2;
uniform vec3 uArcSpin;
uniform float uArcScale;
varying vec2 vUv;
varying vec4 vMeta;
void main() {
  float idx = aMeta.y;
  float ang = (idx < 0.5) ? uArcSpin.x : ((idx < 1.5) ? uArcSpin.y : uArcSpin.z);
  float c = cos(ang), s = sin(ang);
  vec3 spun = vec3(position.x * c - position.y * s, position.x * s + position.y * c, position.z);
  vec3 tilted = (idx < 0.5) ? (uTilt0 * spun) : ((idx < 1.5) ? (uTilt1 * spun) : (uTilt2 * spun));
  vUv = uv;
  vMeta = aMeta;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(tilted * uArcScale, 1.0);
}
`,fragmentShader:tt,uniforms:{uAtlas:{value:P},uTilt0:{value:b[0]},uTilt1:{value:b[1]},uTilt2:{value:b[2]},uArcSpin:{value:new t.Vector3(y[0].startSpin,y[1].startSpin,y[2].startSpin)},uArcScale:{value:1},uProgress:{value:0},uIntensity:{value:s.intensity},uBrush:{value:s.brushContrast},uTime:{value:0},uCancelFade:{value:1},uColorCore:{value:z.core.clone()},uColorGold:{value:z.gold.clone()},uColorCrimson:{value:z.crimson.clone()},uColorInk:{value:z.ink.clone()}},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending})),p=new t.Mesh(n.rotatingArcsGeo,f);p.name=`batchRotatingArcs`,p.frustumCulled=!1,p.renderOrder=21,r.add(p);let m=K(new t.ShaderMaterial({vertexShader:de,fragmentShader:nt,uniforms:{uAtlas:{value:P},uScale0:{value:new t.Vector3(1,1,1)},uScale1:{value:new t.Vector3(1,1,1)},uScale2:{value:new t.Vector3(1,1,1)},uVis3:{value:new t.Vector3(1,1,1)},uSub1Rot:{value:x},uUseSub1Rot:{value:1},uProg3:{value:new t.Vector3(0,0,0)},uIntensity:{value:s.intensity},uBrush:{value:s.brushContrast},uTime:{value:0},uCancelFade:{value:1},uColorCore:{value:z.core.clone()},uColorGold:{value:z.gold.clone()},uColorCrimson:{value:z.crimson.clone()},uColorInk:{value:z.ink.clone()}},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending})),h=new t.Mesh(n.heroCutCrackleGeo,m);h.name=`batchHeroCutCrackle`,h.frustumCulled=!1,h.renderOrder=24,i.add(h);let g=K(new t.ShaderMaterial({vertexShader:`
attribute vec4 aP0; // origin.xyz, delay/initDist
attribute vec4 aP1; // dirOrVel.xyz, speed
attribute vec4 aP2; // life, drag/swirlFreq, gravity, rankNorm
attribute vec4 aP3; // scaleXYZ, colorMix
attribute vec4 aP4; // axis*spinSpd, packed(kind + phaseFrac*0.95)

uniform float uAfterHit;
uniform float uRadScale;
uniform float uSparkEnergy;
uniform float uDensity;
uniform float uCancelFade;
uniform vec4 uLayerVis; // x=rays(0), y=sparks(1), z=shards(2), w=embers(3)
uniform mat3 uCutRotMat;
uniform vec3 uColorCore;
uniform vec3 uColorGold;
uniform vec3 uColorCrimson;
uniform vec3 uColorInk;

varying vec4 vColorLife;
varying vec2 vUv;
varying float vKind;

vec3 rotAxisAngle(vec3 v, vec3 k, float ang) {
  float c = cos(ang), s = sin(ang);
  return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c);
}

vec3 alignXToDir(vec3 localP, vec3 d) {
  vec3 up = abs(d.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, 1.0);
  vec3 side = normalize(cross(up, d));
  vec3 orthoUp = cross(d, side);
  return d * localP.x + orthoUp * localP.y + side * localP.z;
}

void main() {
  float kind = floor(aP4.w + 0.001);
  float phase = (aP4.w - kind) * (6.2831853 / 0.95);
  float rankNorm = aP2.w;

  float layerOn = (kind < 0.5) ? uLayerVis.x : ((kind < 1.5) ? uLayerVis.y : ((kind < 2.5) ? uLayerVis.z : uLayerVis.w));
  if (layerOn < 0.5 || rankNorm > uDensity) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vColorLife = vec4(0.0);
    return;
  }

  float life = aP2.x;
  float colorMix = aP3.w;
  vec3 worldLocalPos = vec3(0.0);
  vec3 col = uColorGold;
  float alpha = 0.0;

  if (kind < 0.5) {
    // Kind 0: Layer 11 — Hierarchical Straight Lance Rays (cutFrame space)
    if (uAfterHit < 0.0 || uAfterHit >= life) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      vColorLife = vec4(0.0);
      return;
    }
    float rp = uAfterHit / life;
    float spdMul = 0.72 + 0.28 * uSparkEnergy;
    float dist = (aP0.w + aP1.w * spdMul * uAfterHit * (1.0 - rp * 0.34)) * uRadScale;
    float lenS = aP3.x * (0.95 + 0.45 * (1.0 - rp)) * uRadScale;
    float thkS = aP3.y * (1.0 - rp * 0.58) * uRadScale;
    vec3 center = aP1.xyz * dist;
    vec3 local = alignXToDir(vec3(position.x * lenS, position.y * thkS, position.z * thkS), aP1.xyz);
    worldLocalPos = uCutRotMat * (center + local);
    alpha = (1.0 - smoothstep(0.28, 1.0, rp)) * uCancelFade;
    col = (colorMix < 0.16)
      ? mix(uColorCore, uColorGold, 0.30)
      : ((colorMix < 0.56) ? mix(uColorGold, uColorCrimson, 0.20) : mix(uColorCrimson, uColorGold, 0.26));
  } else if (kind < 1.5) {
    // Kind 1: Layer 12 — Directional Blade-Hit Sparks (cutFrame space)
    float age = uAfterHit - aP0.w;
    if (age < 0.0 || age >= life) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      vColorLife = vec4(0.0);
      return;
    }
    float sp = age / life;
    float k = aP2.y;
    float disp = (1.0 - exp(-k * age)) / k;
    float v0 = aP1.w * uSparkEnergy;
    float curSpd = v0 * exp(-k * age);
    float grav = aP2.z;
    vec3 center = (aP0.xyz + aP1.xyz * (v0 * disp) + vec3(0.0, 0.5 * grav * age * age, 0.0)) * uRadScale;
    vec3 vel = aP1.xyz * curSpd + vec3(0.0, grav * age, 0.0);
    float vLen = length(vel);
    vec3 fwd = vLen > 1e-4 ? (vel / vLen) : aP1.xyz;
    float stretch = aP3.x * (0.68 + min(2.0, vLen * 0.22)) * (1.0 - sp * 0.48) * uRadScale;
    float thick = aP3.x * (1.0 - sp * 0.54) * uRadScale;
    vec3 local = alignXToDir(vec3(position.x * stretch, position.y * thick, position.z * thick), fwd);
    worldLocalPos = uCutRotMat * (center + local);
    alpha = (1.0 - smoothstep(0.36, 1.0, sp)) * uCancelFade;
    col = (colorMix < 0.14)
      ? mix(uColorCore, uColorGold, 0.30)
      : ((colorMix < 0.54) ? mix(uColorGold, uColorCrimson, 0.18) : mix(uColorCrimson, uColorGold, 0.24));
  } else if (kind < 2.5) {
    // Kind 2: Layer 13 — Explosive Charred Cinder Shards (cutFrame space)
    if (uAfterHit < 0.0 || uAfterHit >= life) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      vColorLife = vec4(0.0);
      return;
    }
    float shp = uAfterHit / life;
    float k = aP2.y;
    float disp = (1.0 - exp(-k * uAfterHit)) / k;
    float v0 = aP1.w * uSparkEnergy;
    float grav = aP2.z;
    vec3 center = (aP0.xyz + aP1.xyz * (v0 * disp) + vec3(0.0, 0.5 * grav * uAfterHit * uAfterHit, 0.0)) * uRadScale;
    float shrink = (1.0 - smoothstep(0.55, 1.0, shp) * 0.72) * uRadScale;
    float spinMag = length(aP4.xyz);
    vec3 axis = aP4.xyz / max(spinMag, 1e-5);
    vec3 local = rotAxisAngle(position * (aP3.xyz * shrink), axis, uAfterHit * spinMag);
    worldLocalPos = uCutRotMat * (center + local);
    alpha = (1.0 - smoothstep(0.52, 1.0, shp)) * uCancelFade;
    col = (colorMix < 0.44)
      ? mix(uColorGold, uColorCrimson, shp * 0.65)
      : mix(uColorCrimson, uColorInk, shp * 0.45);
  } else {
    // Kind 3: Layer 14 — Rising Tumbling Embers & Ash Flecks (hitAnchor world-up space!)
    float age = uAfterHit - aP0.w;
    if (age < 0.0 || age >= life) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      vColorLife = vec4(0.0);
      return;
    }
    float ep = age / life;
    float swirlFreq = aP2.y;
    float swirlX = sin(age * swirlFreq + phase) * 0.28 * ep;
    float swirlZ = cos(age * swirlFreq * 0.85 + phase) * 0.28 * ep;
    vec3 center = vec3(
      aP0.x + aP1.x * age * (1.0 - ep * 0.35) + swirlX,
      aP0.y + aP1.y * age,
      aP0.z + aP1.z * age * (1.0 - ep * 0.35) + swirlZ
    ) * uRadScale;
    float flicker = 0.76 + 0.24 * sin(age * 19.0 + phase);
    float envS = (0.48 + 0.72 * sin(ep * 3.14159265)) * flicker * uRadScale;
    float spinMag = length(aP4.xyz);
    vec3 axis = aP4.xyz / max(spinMag, 1e-5);
    vec3 local = rotAxisAngle(position * (aP3.xyz * envS), axis, phase + age * spinMag);
    worldLocalPos = center + local;
    alpha = smoothstep(0.0, 0.12, ep) * (1.0 - smoothstep(0.58, 1.0, ep)) * 0.96 * uCancelFade;
    col = (colorMix > 0.66)
      ? mix(uColorInk, uColorCrimson, 0.18 * (1.0 - ep))
      : ((colorMix < 0.36) ? mix(uColorGold, uColorCore, (1.0 - ep) * 0.24) : mix(uColorCrimson, uColorGold, (1.0 - ep) * 0.24));
  }

  vUv = uv;
  vKind = kind;
  vColorLife = vec4(col, alpha);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(worldLocalPos, 1.0);
}
`,fragmentShader:rt,uniforms:{uAfterHit:{value:0},uRadScale:{value:1},uSparkEnergy:{value:s.sparkEnergy},uDensity:{value:s.density},uCancelFade:{value:1},uLayerVis:{value:new t.Vector4(1,1,1,1)},uCutRotMat:{value:new t.Matrix3},uIntensity:{value:s.intensity},uColorCore:{value:z.core.clone()},uColorGold:{value:z.gold.clone()},uColorCrimson:{value:z.crimson.clone()},uColorInk:{value:z.ink.clone()}},transparent:!0,depthWrite:!1,side:t.FrontSide,blending:t.NormalBlending})),_=new t.Mesh(n.gpuParticlesGeo,g);_.name=`batchGpuParticles`,_.frustumCulled=!1,_.renderOrder=27,r.add(_);let v=K(new t.ShaderMaterial({vertexShader:`
attribute vec4 aMeta;
uniform vec3 uScale0; // spikes scale
uniform vec3 uScale1; // core scale
uniform vec2 uVis2;   // x = spikes, y = core
varying vec2 vUv;
varying vec4 vMeta;
varying vec3 vNormalV;
varying vec3 vViewDirV;
void main() {
  float isCore = step(0.5, aMeta.z);
  float vis = mix(uVis2.x, uVis2.y, isCore);
  if (vis < 0.5) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vec3 sc = mix(uScale0, uScale1, isCore);
  vec3 p = position * sc;
  vUv = uv;
  vMeta = aMeta;
  vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
  vNormalV = normalize(normalMatrix * (normal / max(sc, vec3(0.001))));
  vViewDirV = normalize(-mvPos.xyz);
  gl_Position = projectionMatrix * mvPos;
}
`,fragmentShader:it,uniforms:{uScale0:{value:new t.Vector3(1,1,1)},uScale1:{value:new t.Vector3(1,1,1)},uVis2:{value:new t.Vector2(1,1)},uProg2:{value:new t.Vector2(0,0)},uIntensity:{value:s.intensity},uCancelFade:{value:1},uColorCore:{value:z.core.clone()},uColorGold:{value:z.gold.clone()},uColorCrimson:{value:z.crimson.clone()},uColorInk:{value:z.ink.clone()}},transparent:!0,depthWrite:!1,side:t.FrontSide,blending:t.NormalBlending})),S=new t.Mesh(n.frontCoreSpikesGeo,v);S.name=`batchFrontCoreSpikes`,S.frustumCulled=!1,S.renderOrder=29,i.add(S),re={hitAnchor:r,cutFrame:i,groundMesh:o,groundMat:a,backAtmoMesh:l,backAtmoMat:c,midSplashInkMesh:d,midSplashInkMat:u,rotatingArcsMesh:p,rotatingArcsMat:f,heroCutCrackleMesh:h,heroCutCrackleMat:m,gpuParticlesMesh:_,gpuParticlesMat:g,frontCoreSpikesMesh:S,frontCoreSpikesMat:v,allMats:[a,c,u,f,m,g,v]}}let ut=new t.Color(`#ffffff`),q={h:0,s:0,l:0};function dt(){R.crimson.copy(T(s.colorCrimson,d.colorCrimson)),R.gold.copy(T(s.colorGold,d.colorGold)),s.colorCore?R.core.copy(T(s.colorCore,f.colorCore)):s.colorGold===d.colorGold?R.core.set(f.colorCore):R.core.copy(ut).lerp(R.gold,.14),s.colorInk?R.ink.copy(T(s.colorInk,f.colorInk)):s.colorCrimson===d.colorCrimson?R.ink.set(f.colorInk):(R.crimson.getHSL(q,t.SRGBColorSpace),R.ink.setHSL((q.h-.04+1)%1,Math.min(.75,q.s*.72),.055,t.SRGBColorSpace)),s.colorSmoke?R.smoke.copy(T(s.colorSmoke,f.colorSmoke)):s.colorCrimson===d.colorCrimson?R.smoke.set(f.colorSmoke):(R.crimson.getHSL(q,t.SRGBColorSpace),R.smoke.setHSL((q.h-.18+1)%1,Math.min(.24,Math.max(.08,q.s*.18)),.43,t.SRGBColorSpace));let e=s.hueShiftDeg,n=s.saturation;M(R.core,z.core,e,n,`core`),M(R.gold,z.gold,e,n,`gold`),M(R.crimson,z.crimson,e,n,`crimson`),M(R.ink,z.ink,e,n,`ink`),M(R.smoke,z.smoke,e,n,`smoke`);let r=re;if(!r.groundMat)return;for(let e=0;e<r.allMats.length;e++){let t=r.allMats[e].uniforms;t.uColorCore&&t.uColorCore.value.copy(z.core),t.uColorGold&&t.uColorGold.value.copy(z.gold),t.uColorCrimson&&t.uColorCrimson.value.copy(z.crimson),t.uColorInk&&t.uColorInk.value.copy(z.ink),t.uColorSmoke&&t.uColorSmoke.value.copy(z.smoke),t.uIntensity&&(t.uIntensity.value=s.intensity),t.uBrush&&(t.uBrush.value=s.brushContrast)}r.gpuParticlesMat.uniforms.uSparkEnergy.value=s.sparkEnergy,r.gpuParticlesMat.uniforms.uDensity.value=s.density,I.rotation.y=s.forwardAxis===`+x`?Math.PI*.5:0,L.scale.setScalar(s.size),r.hitAnchor.position.set(0,s.originHeight,0);let i=s.cutAngleDeg*Math.PI/180,a=s.cutPitchDeg*Math.PI/180;r.cutFrame.rotation.set(a,0,i),G.set(a,0,i),H.makeRotationFromEuler(G),ae.setFromMatrix4(H),r.gpuParticlesMat.uniforms.uCutRotMat.value.copy(ae),E.value=s.outputColorSpace===`linear`?0:1}function en(){let e=j,t=s.size,n=s.cutAngleDeg*Math.PI/180,r=s.cutPitchDeg*Math.PI/180,i=s.cutLength*.44*t,a=s.impactRadius*.4*t,o=s.impactRadius*.48*t,c=s.impactRadius*.58*t;return[{id:`crimson_slash_hit_impact`,label:`熾紅斬擊命中·裂刃爆閃`,index:0,hitTime:e.hitTime,windowStart:e.hitTime,windowEnd:Number((e.hitTime+e.hitWindowDuration).toFixed(3)),shape:`slash_hit_volume`,localCenter:[0,s.originHeight*t,0],localEuler:[r,0,n],halfExtents:[Number(i.toFixed(3)),Number(a.toFixed(3)),Number(o.toFixed(3))],coreRadius:Number(c.toFixed(3)),damageWeight:1}]}let J=en(),tn=!1;function nn(e){F.updateMatrixWorld(!0);let n=new t.Vector3(e.localCenter[0],e.localCenter[1],e.localCenter[2]).applyMatrix4(I.matrixWorld),r=new t.Quaternion;I.getWorldQuaternion(r);let i=new t.Quaternion().setFromEuler(new t.Euler(e.localEuler[0],e.localEuler[1],e.localEuler[2]));r.multiply(i);let a=new t.Vector3(1,0,0).applyQuaternion(r).normalize();return{...e,worldCenter:n,worldQuaternion:r,worldDirection:a}}function rn(e,t,n){if(!e||!n)return!1;let r=Math.max(0,Number(t)||0);if(F.updateMatrixWorld(!0),ie.copy(I.matrixWorld).invert(),U.copy(e).applyMatrix4(ie),U.x-=n.localCenter[0],U.y-=n.localCenter[1],U.z-=n.localCenter[2],G.set(n.localEuler[0],n.localEuler[1],n.localEuler[2]),oe.setFromEuler(G).invert(),U.applyQuaternion(oe),U.length()<=n.coreRadius+r)return!0;let i=n.halfExtents[0],a=n.halfExtents[1],o=n.halfExtents[2],s=Math.max(-i,Math.min(i,U.x)),c=Math.max(-a,Math.min(a,U.y)),l=Math.max(-o,Math.min(o,U.z)),u=U.x-s,d=U.y-c,f=U.z-l;return u*u+d*d+f*f<=r*r}st(),dt();let Y=0,an=`starting`,on=`impact`,X=!1,sn=!1,Z=!1,cn=0,ln=.14;function Q(e){let t=j,n=Math.max(0,Math.min(t.duration,e)),r=re,i=Z?1-C(0,ln,cn):1,a=Math.max(.35,t.duration-t.hitTime),o=n-t.hitTime,c=o>=-1e-5&&n<t.duration-1e-4&&i>.001;if(n>=t.duration-1e-4||Z&&i<=.001?(an=`finished`,on=`finished`):o<0?(an=`starting`,on=`armed`):o<.14?(an=`starting`,on=o<.085?`impact`:`burst`):o<.48?(an=`active`,on=o<.22?`burst`:`dissolve`):(an=`ending`,on=`afterglow`),!c){F.visible=!1,r.hitAnchor.visible=!1,r.groundMesh.visible=!1;return}F.visible=!0,r.hitAnchor.visible=!0;let l=s.cutLength/_,u=s.impactRadius/1.55,d=Math.max(0,o);for(let e=0;e<r.allMats.length;e++)r.allMats[e].uniforms.uCancelFade.value=i;let f=Math.min(.42,a*.48),p=d<=f&&B.groundHitLightBounce;if(r.groundMesh.visible=p,p){let e=S(d/f),t=(.86+.26*e)*(.68+.32*u);r.groundMesh.scale.set(t*(.76+.24*l),1,t),r.groundMat.uniforms.uProgress.value=e}let m=Math.min(.76,a*.86),h=d>=.008&&d<=m&&B.impactShockSmoke,g=Math.min(.38,a*.44),v=d<=g&&B.painterlyEnergyGrainWash;if(r.backAtmoMesh.visible=h||v,r.backAtmoMesh.visible){let e=r.backAtmoMat.uniforms;if(e.uVis2.value.set(+!!h,+!!v),e.uTime.value=d,h){let t=S((d-.008)/Math.max(.05,m-.008)),n=.74+.6*(1-(1-t)**1.9);e.uScale0.value.set(n*(.72+.28*l),n*u,n*u),e.uProg2.value.x=t}if(v){let t=S(d/g);e.uScale1.value.set((.88+.26*t)*l,(.94+.24*t)*u,(.94+.24*t)*u),e.uProg2.value.y=t}}let b=Math.min(.21,a*.25),x=d<=b&&B.impactPressureRipple,w=Math.min(.46,a*.52),T=d<=w&&B.directionalCutSplashRibbons,E=Math.min(.5,a*.58),D=d<=E&&B.calligraphicInkSplatter;if(r.midSplashInkMesh.visible=x||T||D,r.midSplashInkMesh.visible){let e=r.midSplashInkMat.uniforms;if(e.uVis3.value.set(+!!x,+!!T,+!!D),e.uTime.value=d,x){let t=S(d/b),n=(.5+1.06*(1-(1-t)**2.4))*u;e.uScale0.value.set(n,n,n),e.uProg3.value.x=t}if(T){let t=S(d/w),n=.72+.54*(1-(1-t)**2.3);e.uScale1.value.set(n*(.65+.35*l),n*u,n*u),e.uProg3.value.y=t}if(D){let t=S(d/E),n=.74+.52*(1-(1-t)**2.2);e.uScale2.value.set(n*(.65+.35*l),n*u,n*u),e.uProg3.value.z=t}}let O=Math.min(.56,a*.64),k=d<=O&&B.rotatingBrokenShockArcs;if(r.rotatingArcsMesh.visible=k,k){let e=S(d/O),t=1-(1-e)**2,n=r.rotatingArcsMat.uniforms;n.uArcScale.value=(.7+.74*t)*u,n.uArcSpin.value.set(y[0].startSpin+y[0].spinDelta*t,y[1].startSpin+y[1].spinDelta*t,y[2].startSpin+y[2].spinDelta*t),n.uProgress.value=e,n.uTime.value=d}let A=Math.min(.42,a*.48),M=d<=A&&B.primaryCutFissure,N=Math.min(.165,a*.2),P=d<=N&&B.secondaryCrossNeedle,I=Math.min(.28,a*.32),L=d<=I&&B.impactFractureCrackle;if(r.heroCutCrackleMesh.visible=M||P||L,r.heroCutCrackleMesh.visible){let e=r.heroCutCrackleMat.uniforms;if(e.uVis3.value.set(+!!M,+!!P,+!!L),e.uTime.value=d,M){let t=S(d/A),n=(.92+.28*(1-(1-t)**2.4))*l,r=(1.04-.32*C(.18,1,t))*u;e.uScale0.value.set(n,r,r),e.uProg3.value.x=t}if(P){let t=S(d/N),n=(.94+.32*t)*(.6+.4*l),r=(1.06-.54*t)*u;e.uScale1.value.set(n,r,r),e.uProg3.value.y=t}if(L){let t=S(d/I);e.uScale2.value.set((.88+.32*t)*l,u,u),e.uProg3.value.z=t}}let ee=B.radialImpactRays||B.directionalHitSparks||B.explosiveCinderShards||B.risingHitEmbers;if(r.gpuParticlesMesh.visible=ee,ee){let e=r.gpuParticlesMat.uniforms;e.uAfterHit.value=d,e.uRadScale.value=u,e.uLayerVis.value.set(+!!B.radialImpactRays,+!!B.directionalHitSparks,+!!B.explosiveCinderShards,+!!B.risingHitEmbers)}let R=Math.min(.175,a*.22),z=d<=R&&B.asymmetricHitStarSpikes,V=Math.min(.095,a*.12),te=d<=V&&B.impactWhiteHotCore;if(r.frontCoreSpikesMesh.visible=z||te,r.frontCoreSpikesMesh.visible){let e=r.frontCoreSpikesMat.uniforms;if(e.uVis2.value.set(+!!z,+!!te),z){let t=S(d/R),n=(.94+.36*(1-(1-t)**2.2))*u,r=Math.max(.2,1-t*.54);e.uScale0.value.set(n*(.65+.35*l),n*r,n*r),e.uProg2.value.x=t}if(te){let t=S(d/V),n=(.94+.14*Math.sin(t*Math.PI*.72)-.56*t*t)*u;e.uScale1.value.set(n*(.82+.18*l),n,n),e.uProg2.value.y=t}}}Q(0);let $={group:F,layers:u,lifecycle:c,settings:s,boundingSphere:p,get duration(){return j.duration},get elapsed(){return Y},get currentTime(){return Y},get cycleDuration(){return j.duration},get phase(){return an},get stage(){return on},get finished(){return X},getTimeline(){return{...j}},getHitSchedule(){return J.map(e=>({...e,halfExtents:[...e.halfExtents]}))},getActiveHitboxes(){if(Z||X)return[];let e=J[0];return e&&Y>=e.windowStart-1e-5&&Y<=e.windowEnd+1e-5?[nn(e)]:[]},isHitWindowActive(){if(Z||X)return!1;let e=J[0];return!!(e&&Y>=e.windowStart-1e-5&&Y<=e.windowEnd+1e-5)},testSphereHit(e,t=0,n=null){if(n)return rn(e,t,n);if(Z||X)return!1;let r=J[0];return!r||Y<r.windowStart-1e-5||Y>r.windowEnd+1e-5?!1:rn(e,t,r)},playAt(e,n={}){if(e){let r=Number.isFinite(n.groundY)?n.groundY:0,i=Number(e.x)||0,a=Number(e.y)||0,o=Number(e.z)||0;F.position.set(i,r,o);let s={originHeight:Math.max(.05,a-r)};if(n.swingDir){let e=n.swingDir;if(W.set(Array.isArray(e)?e[0]:e.x||0,Array.isArray(e)?e[1]:e.y||0,Array.isArray(e)?e[2]:e.z||0),W.lengthSq()>1e-6){W.normalize();let e=Math.hypot(W.x,W.z),n=Math.atan2(-W.z,W.x);F.rotation.set(0,n,0),s.cutAngleDeg=t.MathUtils.clamp(t.MathUtils.radToDeg(Math.atan2(W.y,Math.max(.001,e))),-85,85)}}for(let e of Object.keys(d))n[e]!==void 0&&(s[e]=n[e]);$.setOptions(s)}return $.reset(),$},getLayerNames(){return[...m]},setLayerVisible(e,t){e in B&&(B[e]=!!t,Q(Y))},setAllLayersVisible(e){for(let t of m)B[t]=!!e;Q(Y)},setOptions(e={}){if(D||!e||typeof e!=`object`)return $;let t={...s,...e};e.color!==void 0&&e.colorCrimson===void 0&&(t.colorCrimson=e.color);let n=A(t);return Object.assign(s,n),`colorCore`in n||delete s.colorCore,`colorInk`in n||delete s.colorInk,`colorSmoke`in n||delete s.colorSmoke,j=N(s),J=en(),(k(s.quality)!==V||s.seed!==te)&&st(),dt(),Y=Math.min(Y,j.duration),X=Y>=j.duration-1e-4,Q(Y),$},seek(e){if(D)return $;O++,Z=!1,cn=0;let t=Number.isFinite(Number(e))?Math.max(0,Number(e)):0;return Y=Math.min(j.duration,t),X=Y>=j.duration-1e-4,sn=X,tn=Y>J[0].hitTime,Q(Y),$},setTime(e){return $.seek(e)},reset(e){if(D)return $;if(O++,e&&typeof e==`object`&&Number.isFinite(Number(e.variationSeed))){let t=Math.floor(w(e.variationSeed,1,0x7fffffff,s.seed))>>>0||d.seed;t!==s.seed&&(s.seed=t,st(),dt())}return Z=!1,cn=0,Y=0,X=!1,sn=!1,tn=!1,Q(0),$},cancel(e=.14){return D||(Z=!0,cn=0,ln=Math.max(.03,Number(e)||.14),Q(Y)),$},update(e){if(D||X||!Number.isFinite(e)||!(e>0))return $;O++;let t=e*s.speed;if(Z)return(cn+=t)>=ln?(X=!0,Y=j.duration,Q(Y),sn||(sn=!0,o.onComplete&&o.onComplete({canceled:!0})),$):(Q(Y),$);let n=Y,r=Math.min(j.duration,Y+t);Y=r,Q(Y);let i=J[0];return!tn&&i&&(i.hitTime===0&&n===0&&r>=0||n<i.hitTime&&r>=i.hitTime)&&(tn=!0,o.onHit&&o.onHit(nn(i))),Y>=j.duration-1e-4&&(X=!0,Q(j.duration),sn||(sn=!0,o.onComplete&&o.onComplete({canceled:!1}))),$},async prewarm(e,n,r){if(D||!e||!n)return!1;let i=!!(n.isScene&&r&&r.isCamera),a=i?r:n,o=i?n:r,c=O,l=Y,u={};for(let e of m)u[e]=B[e],B[e]=!0;let d=null,f=null;try{let n=o||(d=new t.Scene,f=F.parent,d.add(F),d);if(Q(j.instantPeakTime+.02),typeof e.compileAsync==`function`?await e.compileAsync(n,a):typeof e.compile==`function`&&e.compile(n,a),s.glowIntensity>.001&&typeof e.getDrawingBufferSize==`function`){let t=ct(e,h,V===`low`?360:V===`medium`?480:640);g.add(t),await t.pipeline.prewarmShaders()}return!0}finally{d&&f?f.add(F):d&&d.remove(F);for(let e of m)B[e]=u[e];D||Q(O===c?l:Y)}},render(e,t,n,r=null){if(D||!e||!t||!n)return!1;let i=r&&typeof r==`object`?r:{},a=typeof r==`number`?r:s.glowIntensity;if(!(F.visible&&!X&&Y>=j.hitTime-1e-5)||a<=.001)return e.render(t,n),!1;let o=typeof e.getRenderTarget==`function`?e.getRenderTarget():null,c=typeof e.getActiveCubeFace==`function`?e.getActiveCubeFace():0,l=typeof e.getActiveMipmapLevel==`function`?e.getActiveMipmapLevel():0,u,d;if(o)u=o.width,d=o.height;else if(typeof e.getDrawingBufferSize==`function`)e.getDrawingBufferSize(v),u=v.x,d=v.y;else return e.render(t,n),!1;let f=V===`low`?360:V===`medium`?480:640,p=ct(e,h,f);g.add(p);let m=E.value;E.value=0;try{p.pipeline.render(t,n,F,a,u,d,f,o,c,l,i)}finally{E.value=m}return!0},dispose(){if(!D){D=!0,X=!0,an=`finished`,on=`finished`,F.visible=!1;for(let e of g)lt(e,h);g.clear(),ot(),F.parent&&F.parent.remove(F)}}};return $}let q=ut;return e.CRIMSON_SLASH_DEFAULTS=p,e.CRIMSON_SLASH_HIT=l,e.CRIMSON_SLASH_HIT_DEFAULTS=d,e.CRIMSON_SLASH_HIT_DURATION=u,e.CRIMSON_SLASH_HIT_LAYERS=m,e.CRIMSON_SLASH_LAYERS=h,e.computeCrimsonSlashHitTimeline=N,e.computeCrimsonSlashTimeline=P,e.createCrimsonSlashEffect=q,e.createCrimsonSlashHitEffect=ut,e.createCrimsonSlashHitPool=function(e=6,n={}){let r=Math.max(1,Math.min(32,Math.floor(Number(e)||6))),i=new t.Group;i.name=`crimson-slash-hit-pool`;let a=[];for(let e=0;e<r;e++){let e=ut(n);e.seek(e.duration),i.add(e.group),a.push(e)}let o=0;return{group:i,instances:a,addToScene(e){return e&&i.parent!==e&&e.add(i),this},async prewarm(e,t){return a.length>0&&await a[0].prewarm(e,t),!0},spawn(e,t={}){let n=null;for(let e=0;e<a.length;e++){let t=(o+e)%a.length;if(a[t].finished){n=a[t],o=(t+1)%a.length;break}}return n||(n=a[o],o=(o+1)%a.length),n.playAt(e,t),n},update(e){for(let t=0;t<a.length;t++)a[t].finished||a[t].update(e)},getActiveCount(){let e=0;for(let t=0;t<a.length;t++)a[t].finished||e++;return e},cancelAll(e=.12){for(let t=0;t<a.length;t++)a[t].finished||a[t].cancel(e)},dispose(){for(let e=0;e<a.length;e++)a[e].dispose();i.parent&&i.parent.remove(i)}}},e.disposeSharedSlashHitResources=function(){for(let e of G.values())Object.values(e.bundle).forEach(e=>e.dispose());G.clear(),F&&=(F.dispose(),null)},e.normalizeCrimsonSlashHitOptions=A,e.prewarmCrimsonSlashHit=function(e,n,r={}){let i=new t.Scene,a=ut(r);return a.setTime(.055),i.add(a.group),e&&n&&typeof e.compile==`function`&&e.compile(i,n),a.dispose(),!0},e})({},e);t.CRIMSON_SLASH_DEFAULTS;var n=t.CRIMSON_SLASH_HIT,r=t.CRIMSON_SLASH_HIT_DEFAULTS,i=t.CRIMSON_SLASH_HIT_DURATION,a=t.CRIMSON_SLASH_HIT_LAYERS;t.CRIMSON_SLASH_LAYERS,t.computeCrimsonSlashHitTimeline,t.computeCrimsonSlashTimeline,t.createCrimsonSlashEffect;var o=t.createCrimsonSlashHitEffect,s=t.createCrimsonSlashHitPool,c=t.disposeSharedSlashHitResources,l=t.normalizeCrimsonSlashHitOptions,u=t.prewarmCrimsonSlashHit,d={size:1,speed:1,intensity:1.12,brushContrast:1,sparkEnergy:1,density:1,glowIntensity:1,forwardAxis:`+z`,originHeight:1.55,hueShiftDeg:0,saturation:1,cutLength:4.4,impactRadius:1.55,cutAngleDeg:-26,cutPitchDeg:8,hitTime:0,hitWindowDuration:.12,duration:.9,colorCrimson:`#d8161a`,colorGold:`#ffb426`,quality:`high`,outputColorSpace:`auto`,seed:202642};function f(e={}){return o({id:`crimson-slash-hit`,seed:202642,lifecycle:{start:.14,end:.42}},{...d,...e})}export{n as CRIMSON_SLASH_HIT,r as CRIMSON_SLASH_HIT_DEFAULTS,i as CRIMSON_SLASH_HIT_DURATION,a as CRIMSON_SLASH_HIT_LAYERS,s as createCrimsonSlashHitPool,f as default,d as defaultOptions,c as disposeSharedSlashHitResources,l as normalizeCrimsonSlashHitOptions,u as prewarmCrimsonSlashHit};