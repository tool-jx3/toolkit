import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);let l=Object.freeze({size:1,radius:2.2,centerY:2.45,shatterRangeMult:1.75,startDuration:.5,sustainDuration:5,shatterDuration:1,deployActiveRatio:.72,shatterDamageDelay:.06,infiniteSustain:!1,speed:1,intensity:1.12,glowIntensity:1,lightningIntensity:1.15,lightningFlickerRate:1,tileDriftAmp:1,tileDriftSpeed:1,rimBlend:1,shatterForce:1,integrity:1,density:1,showGroundCaustic:!0,groundYOffset:null,frustumCulled:!0,colorCore:`#fff2e8`,colorPrimary:`#2478ff`,colorGrid:`#68eeff`,colorMid:`#9a5eff`,colorRim:`#ff8db4`,quality:`high`,seed:40821}),u=Object.freeze({duration:Number((l.startDuration+l.sustainDuration+l.shatterDuration).toFixed(3)),start:l.startDuration,sustain:l.sustainDuration,end:l.shatterDuration,shatterTime:Number((l.startDuration+l.sustainDuration).toFixed(3)),radius:l.radius,centerY:l.centerY,color:l.colorPrimary,seed:l.seed,maxParticles:368});function d(e,t){return typeof e==`string`&&/^#[0-9a-f]{6}$/i.test(e.trim())?e.trim().toLowerCase():t}function f(e={}){let t=e&&typeof e==`object`?e:{},n=l,r=b(t.startDuration,n.startDuration,.05,3),i=b(t.sustainDuration,n.sustainDuration,.2,60),a=b(t.shatterDuration,n.shatterDuration,.15,4),o=t.quality===`low`||t.quality===`medium`?t.quality:`high`,s=t.groundYOffset,c=s!=null&&Number.isFinite(Number(s))?y(Number(s),-20,5):null,u=Number(t.seed),f=Number.isFinite(u)&&Math.floor(Math.abs(u))||n.seed;return{size:b(t.size,n.size,.25,2),radius:b(t.radius,n.radius,.5,10),centerY:b(t.centerY,n.centerY,0,10),shatterRangeMult:b(t.shatterRangeMult,n.shatterRangeMult,1,3.5),startDuration:r,sustainDuration:i,shatterDuration:a,deployActiveRatio:b(t.deployActiveRatio,n.deployActiveRatio,0,1),shatterDamageDelay:b(t.shatterDamageDelay,n.shatterDamageDelay,0,a),infiniteSustain:!!t.infiniteSustain,speed:b(t.speed,n.speed,.05,4),intensity:b(t.intensity,n.intensity,.2,2.5),glowIntensity:b(t.glowIntensity,n.glowIntensity,0,2),lightningIntensity:b(t.lightningIntensity,n.lightningIntensity,0,2),lightningFlickerRate:b(t.lightningFlickerRate,n.lightningFlickerRate,.3,2.5),tileDriftAmp:b(t.tileDriftAmp,n.tileDriftAmp,0,2.5),tileDriftSpeed:b(t.tileDriftSpeed,n.tileDriftSpeed,0,3),rimBlend:b(t.rimBlend,n.rimBlend,0,1),shatterForce:b(t.shatterForce,n.shatterForce,.3,2.5),integrity:b(t.integrity,n.integrity,0,1),density:b(t.density,n.density,.125,1),showGroundCaustic:t.showGroundCaustic===void 0?n.showGroundCaustic:!!t.showGroundCaustic,groundYOffset:c,frustumCulled:t.frustumCulled!==!1,colorCore:d(t.colorCore,n.colorCore),colorPrimary:d(t.colorPrimary??t.color,n.colorPrimary),colorGrid:d(t.colorGrid,n.colorGrid),colorMid:d(t.colorMid,n.colorMid),colorRim:d(t.colorRim,n.colorRim),quality:o,seed:f}}let p=Object.freeze([`groundCausticProjection`,`outerCoronaHalo`,`innerEnergyCore`,`hexArmorBack`,`hexArmorFront`,`hexGridWireframe`,`innerNestedHexLines`,`fresnelAuraEnvelope`,`geodesicNodeStars`,`floatingRimPlates`,`microHexOutlines`,`energyMeridianRibbons`,`deployScanWave`,`surfaceArcLightning`,`orbitalDischargeBolts`,`impactRippleShell`,`fractureFaultWeb`,`shatterBlastWave`,`shatterShockRings`,`shatterCoreFlash`,`shatterCrystalSplinters`,`energySparksDrift`]),m=Object.freeze({high:{floatingPlates:66,microRings:82,surfaceBolts:36,orbitalBolts:28,splinters:168,sparks:200,sphereSegU:24,sphereSegV:16,ribbonSegs:36,shockSegs:48},medium:{floatingPlates:46,microRings:56,surfaceBolts:26,orbitalBolts:20,splinters:112,sparks:132,sphereSegU:20,sphereSegV:13,ribbonSegs:28,shockSegs:36},low:{floatingPlates:32,microRings:36,surfaceBolts:18,orbitalBolts:14,splinters:68,sparks:84,sphereSegU:16,sphereSegV:10,ribbonSegs:22,shockSegs:28}}),h=.42,g=Math.PI*200,_=12.5;function v(e){let t=e>>>0||1;return function(){t|=0,t=t+0x6d2b79f5|0;let e=Math.imul(t^t>>>15,1|t);return(((e=e+Math.imul(e^e>>>7,61|e)^e)^e>>>14)>>>0)/4294967296}}function y(e,t,n){return e<t?t:e>n?n:e}function b(e,t,n,r){let i=Number(e);return Number.isFinite(i)?y(i,n,r):t}function x(e,t,n){let r=y((n-e)/(t-e||1e-6),0,1);return r*r*(3-2*r)}function S(e,t,n){let r=[0,0,0],i=[0,0,0],a=[0,0,0];for(let o=0;o<t.length;o+=3){let s=t[o]*3,c=t[o+1]*3,l=t[o+2]*3,u=e[s],d=e[s+1],f=e[s+2],p=e[c],m=e[c+1],h=e[c+2],g=e[l],_=e[l+1],v=e[l+2];r[0]=p-u,r[1]=m-d,r[2]=h-f,i[0]=g-u,i[1]=_-d,i[2]=v-f,a[0]=r[1]*i[2]-r[2]*i[1],a[1]=r[2]*i[0]-r[0]*i[2],a[2]=r[0]*i[1]-r[1]*i[0];let y=n((u+p+g)/3,(d+m+_)/3,(f+h+v)/3);if(a[0]*y[0]+a[1]*y[1]+a[2]*y[2]<0){let e=t[o+1];t[o+1]=t[o+2],t[o+2]=e}}}function C(e){let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]}function w(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function T(e,t){return e[0]*t[0]+e[1]*t[1]+e[2]*t[2]}function E(e){let t=C(w(Math.abs(e[1])>.92?[1,0,0]:[0,1,0],e));return{t,b:C(w(e,t))}}let D=new Map;function O(e,t){let n=D.get(e);return n||(n={refs:0,geos:t()},D.set(e,n)),n.refs++,n.geos}function k(e){let t=D.get(e);if(t&&(t.refs--,t.refs<=0)){for(let e of Object.values(t.geos))e?.dispose();D.delete(e)}}let A=null;function ee(){if(A)return A;let e=(1+Math.sqrt(5))*.5,t=[[-1,e,0],[1,e,0],[-1,-e,0],[1,-e,0],[0,-1,e],[0,1,e],[0,-1,-e],[0,1,-e],[e,0,-1],[e,0,1],[-e,0,-1],[-e,0,1]].map(C),n=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];for(let e of n){let n=t[e[0]],r=t[e[1]],i=t[e[2]];if(T(w([r[0]-n[0],r[1]-n[1],r[2]-n[2]],[i[0]-n[0],i[1]-n[1],i[2]-n[2]]),[n[0]+r[0]+i[0],n[1]+r[1]+i[1],n[2]+r[2]+i[2]])<0){let t=e[1];e[1]=e[2],e[2]=t}}let r=[],i=new Map,a=[];function o(e,t,n){let a=C([e,t,n]),o=`${Math.round(a[0]*1e4)}_${Math.round(a[1]*1e4)}_${Math.round(a[2]*1e4)}`,s=i.get(o);if(s!==void 0)return s;let c=r.length;return r.push(a),i.set(o,c),c}for(let e of n){let n=t[e[0]],r=t[e[1]],i=t[e[2]],s=[];for(let e=0;e<=4;e++){let t=[];for(let a=0;a<=4-e;a++){let s=4-e-a;t.push(o((s*n[0]+e*r[0]+a*i[0])/4,(s*n[1]+e*r[1]+a*i[1])/4,(s*n[2]+e*r[2]+a*i[2])/4))}s.push(t)}for(let e=0;e<4;e++)for(let t=0;t<4-e;t++){let n=s[e][t],r=s[e+1][t],i=s[e][t+1];a.push([n,r,i]),t+1<4-e&&a.push([r,s[e+1][t+1],i])}}let s=a.map(e=>{let t=r[e[0]],n=r[e[1]],i=r[e[2]];return C([t[0]+n[0]+i[0],t[1]+n[1]+i[1],t[2]+n[2]+i[2]])}),c=r.map(()=>[]);for(let e=0;e<a.length;e++){let t=a[e];c[t[0]].push(e),c[t[1]].push(e),c[t[2]].push(e)}let l=v(9137),u=[];for(let e=0;e<r.length;e++){let t=r[e],{t:n,b:i}=E(t),a=c[e].map(e=>{let r=s[e],a=[r[0]-t[0],r[1]-t[1],r[2]-t[2]];return{p:r,ang:Math.atan2(T(a,i),T(a,n))}});a.sort((e,t)=>e.ang-t.ang);let o=a.map(({p:e})=>{let n=T(e,t),r=1/Math.max(.85,n);return[e[0]*r,e[1]*r,e[2]*r]}),d=C([l()*2-1,l()*2-1,l()*2-1]);u.push({index:e,sides:o.length,center:t,corners:o,tangent:n,bitangent:i,seed:l(),seed2:l(),axis:d})}return A={cells:u,verts:r,faces:a,faceCentroids:s}}function te(e,n=.996){let r=[],i=[],a=[],o=[],s=[],c=[],l=[],u=0;for(let t of e.cells){let e=t.center,d=t.tangent,f=t.bitangent,p=t.sides,m=u;r.push(e[0],e[1],e[2]),i.push(e[0],e[1],e[2]),a.push(t.seed,t.seed2,+(p===5)),o.push(t.axis[0],t.axis[1],t.axis[2]),s.push(0,0),c.push(0,0),u++;for(let l=0;l<p;l++){let m=t.corners[l],h=(m[0]-e[0])*n,g=(m[1]-e[1])*n,_=(m[2]-e[2])*n,v=T([h,g,_],d)*5.2,y=T([h,g,_],f)*5.2;r.push(e[0]+h,e[1]+g,e[2]+_),i.push(e[0],e[1],e[2]),a.push(t.seed,t.seed2,+(p===5)),o.push(t.axis[0],t.axis[1],t.axis[2]),s.push(1,l/p),c.push(v,y),u++}for(let e=0;e<p;e++)l.push(m,m+1+e,m+1+(e+1)%p)}S(r,l,(e,t,n)=>[e,t,n]);let d=new t.BufferGeometry;return d.setAttribute(`position`,new t.Float32BufferAttribute(r,3)),d.setAttribute(`aTileCenter`,new t.Float32BufferAttribute(i,3)),d.setAttribute(`aTileSeed`,new t.Float32BufferAttribute(a,3)),d.setAttribute(`aTileAxis`,new t.Float32BufferAttribute(o,3)),d.setAttribute(`aEdgeUv`,new t.Float32BufferAttribute(s,2)),d.setAttribute(`aLocalXY`,new t.Float32BufferAttribute(c,2)),d.setIndex(new t.Uint16BufferAttribute(l,1)),d.boundingSphere=new t.Sphere(new t.Vector3,_),d}function ne(e,n,r){let i=[],a=[],o=[],s=[],c=[],l=[],u=[],d=Math.PI*(3-Math.sqrt(5)),f=0,p=v(r+131);for(let t=0;t<e;t++){let n=1-(t+.5)/e*2,r=Math.sqrt(Math.max(0,1-n*n)),m=d*t+(p()-.5)*.2,h=C([Math.cos(m)*r+(p()-.5)*.06,n+(p()-.5)*.05,Math.sin(m)*r+(p()-.5)*.06]),{t:g,b:_}=E(h),v=t%5==0?5:6,y=1.045+p()*.115,b=.094+p()*.068,x=.88+p()*.24,S=p()*Math.PI*2,w=p(),T=p(),D=C([p()*2-1,p()*2-1,p()*2-1]),O=[h[0]*y,h[1]*y,h[2]*y],k=f;i.push(O[0],O[1],O[2]),a.push(h[0],h[1],h[2]),o.push(w,T,y),s.push(D[0],D[1],D[2]),c.push(0,+(v===5)),l.push(0,0),f++;for(let e=0;e<v;e++){let t=S+e/v*Math.PI*2,n=Math.cos(t)*b*x,r=Math.sin(t)*b;i.push(O[0]+g[0]*n+_[0]*r,O[1]+g[1]*n+_[1]*r,O[2]+g[2]*n+_[2]*r),a.push(h[0],h[1],h[2]),o.push(w,T,y),s.push(D[0],D[1],D[2]),c.push(1,+(v===5)),l.push(n*6.5,r*6.5),f++}for(let e=0;e<v;e++)u.push(k,k+1+e,k+1+(e+1)%v)}let m=v(r+419);for(let e=0;e<n;e++){let t=1-(e+.5)/n*2,r=Math.sqrt(Math.max(0,1-t*t)),p=d*e*1.37+m()*.4,h=C([Math.cos(p)*r,t,Math.sin(p)*r]),{t:g,b:_}=E(h),v=e%3==0?5:6,y=1.04+m()*.28,b=.03+m()*.054,x=b*(.76+m()*.08),S=m()*Math.PI*2,w=m(),T=m(),D=C([m()*2-1,m()*2-1,m()*2-1]),O=[h[0]*y,h[1]*y,h[2]*y],k=v===5?3:2,A=f;for(let e=0;e<v;e++){let t=S+e/v*Math.PI*2,n=Math.cos(t),r=Math.sin(t);i.push(O[0]+(g[0]*n+_[0]*r)*x,O[1]+(g[1]*n+_[1]*r)*x,O[2]+(g[2]*n+_[2]*r)*x),a.push(h[0],h[1],h[2]),o.push(w,T,y),s.push(D[0],D[1],D[2]),c.push(0,k),l.push(0,0),i.push(O[0]+(g[0]*n+_[0]*r)*b,O[1]+(g[1]*n+_[1]*r)*b,O[2]+(g[2]*n+_[2]*r)*b),a.push(h[0],h[1],h[2]),o.push(w,T,y),s.push(D[0],D[1],D[2]),c.push(1,k),l.push(0,0),f+=2}for(let e=0;e<v;e++){let t=(e+1)%v,n=A+e*2,r=A+e*2+1,i=A+t*2,a=A+t*2+1;u.push(n,r,a,n,a,i)}}S(i,u,(e,t,n)=>[e,t,n]);let h=new t.BufferGeometry;return h.setAttribute(`position`,new t.Float32BufferAttribute(i,3)),h.setAttribute(`aTileCenter`,new t.Float32BufferAttribute(a,3)),h.setAttribute(`aTileSeed`,new t.Float32BufferAttribute(o,3)),h.setAttribute(`aTileAxis`,new t.Float32BufferAttribute(s,3)),h.setAttribute(`aEdgeUv`,new t.Float32BufferAttribute(c,2)),h.setAttribute(`aLocalXY`,new t.Float32BufferAttribute(l,2)),h.setIndex(new t.Uint16BufferAttribute(u,1)),h.boundingSphere=new t.Sphere(new t.Vector3,_),h}function re(e,n,r){let i=[],a=[],o=[],s=[],c=[],l=0,u=v(r+557),d=e.faceCentroids.length;for(let t=0;t<d;t+=3){let n=e.faceCentroids[t],{t:r,b:d}=E(n),f=u(),p=u(),m=1.008,h=.024+f*.026,g=l,_=[[-1,-1],[1,-1],[1,1],[-1,1]];for(let e=0;e<4;e++){let t=_[e][0]*h,c=_[e][1]*h;i.push(n[0]*m+r[0]*t+d[0]*c,n[1]*m+r[1]*t+d[1]*c,n[2]*m+r[2]*t+d[2]*c),a.push(n[0],n[1],n[2]),o.push(_[e][0]*.5+.5,_[e][1]*.5+.5),s.push(f,p,n[1],0),l++}c.push(g,g+1,g+2,g,g+2,g+3)}S(i,c,(e,t,n)=>[e,t,n]);let f=[{tiltX:.42,tiltZ:.25,radius:1.03,width:.024,speedSign:.88,phase:0},{tiltX:-.58,tiltZ:.62,radius:1.04,width:.021,speedSign:-.96,phase:.27},{tiltX:1.08,tiltZ:-.35,radius:1.024,width:.019,speedSign:.82,phase:.54},{tiltX:-.22,tiltZ:-.95,radius:1.046,width:.018,speedSign:-1.08,phase:.81}],p=new t.Quaternion,m=new t.Euler,h=new t.Vector3,g=new t.Vector3;for(let e=0;e<f.length;e++){let t=f[e];m.set(t.tiltX,e*.78,t.tiltZ),p.setFromEuler(m);let r=l;for(let r=0;r<=n;r++){let c=r/n,u=c*Math.PI*2,d=Math.cos(u),m=Math.sin(u);for(let n=0;n<2;n++){let r=(n===0?-.5:.5)*t.width;h.set(d*t.radius,r,m*t.radius).applyQuaternion(p),g.copy(h).normalize(),i.push(h.x,h.y,h.z),a.push(g.x,g.y,g.z),o.push(c,n),s.push(t.speedSign,t.phase,e/f.length,1),l++}}for(let e=0;e<n;e++){let t=r+e*2;c.push(t,t+2,t+1,t+1,t+2,t+3)}}let y=new t.BufferGeometry;return y.setAttribute(`position`,new t.Float32BufferAttribute(i,3)),y.setAttribute(`normal`,new t.Float32BufferAttribute(a,3)),y.setAttribute(`uv`,new t.Float32BufferAttribute(o,2)),y.setAttribute(`aAccentMeta`,new t.Float32BufferAttribute(s,4)),y.setIndex(new t.Uint16BufferAttribute(c,1)),y.boundingSphere=new t.Sphere(new t.Vector3,_),y}function ie(e,n,r){let i=[],a=[],o=[],s=[],c=[],l=[],u=[],d=[],f=[],p=Math.PI*(3-Math.sqrt(5)),m=0,h=(e,t)=>{let n=v(r+(t?3319:2903)),h=t?12:14,g=t?2:0;for(let r=0;r<e;r++){let _=1-(r+.5)/e*2,v=Math.sqrt(Math.max(0,1-_*_)),y=p*r*(t?1.61:1)+(n()-.5)*.42,b=C([Math.cos(y)*v,_,Math.sin(y)*v]),{t:x,b:S}=E(b),D=n()*Math.PI*2,O=C([x[0]*Math.cos(D)+S[0]*Math.sin(D),x[1]*Math.cos(D)+S[1]*Math.sin(D),x[2]*Math.cos(D)+S[2]*Math.sin(D)]),k=n(),A=r/e,ee=t?.42+n()*.36:.58+n()*.54,te=ee/h,ne=t?1.025+n()*.025:1.015+n()*.018,re=t?.068+n()*.058:.028+n()*.028,ie=t?.0105+n()*.0075:.0092+n()*.0078,ae=(e,t,n,r,p,h)=>{let _=m,v=e.length-1,y=g+ +!!n;for(let n=0;n<e.length;n++){let f=n/v,g=e[n],_=e[Math.min(v,n+1)],b=e[Math.max(0,n-1)],x=C([_[0]-b[0],_[1]-b[1],_[2]-b[2]]),S=C(g),T=C(w(S,x));for(let e=0;e<2;e++){let n=e===0?-1:1;i.push(g[0],g[1],g[2]),a.push(x[0],x[1],x[2]),o.push(T[0],T[1],T[2]),s.push(S[0],S[1],S[2]),c.push(f,n),l.push(k,A,ie*t),u.push(y,r,h),d.push(p[0],p[1],p[2]),m++}}for(let e=0;e<v;e++){let t=_+e*2;f.push(t,t+2,t+1,t+1,t+2,t+3)}},oe=[],se=[];for(let e=0;e<=h;e++){let t=e/h,r=ne+Math.sin(t*Math.PI)*re;oe.push([b[0]*r,b[1]*r,b[2]*r]),se.push([...O]);let i=(n()-.5)*.24,a=C(w(b,O));O=C([O[0]+a[0]*i,O[1]+a[1]*i,O[2]+a[2]*i]),b=C([b[0]+O[0]*te,b[1]+O[1]*te,b[2]+O[2]*te]);let o=T(O,b);O=C([O[0]-b[0]*o,O[1]-b[1]*o,O[2]-b[2]*o])}if(ae(oe,1,!1,0,[0,0,0],ee),r%2==0&&oe.length>6){let e=Math.floor(h*(.34+n()*.28)),t=e/h,r=oe[e],i=C(r),a=Math.hypot(r[0],r[1],r[2]),o=se[e],s=C(w(i,o)),c=n()>.5?1:-1,l=C([o[0]*.58+s[0]*c*.82,o[1]*.58+s[1]*c*.82,o[2]*.58+s[2]*c*.82]),u=[],d=ee*.42,f=d/6;for(let e=0;e<=6;e++){let t=e/6,n=a+Math.sin(t*Math.PI)*re*.35;u.push([i[0]*n,i[1]*n,i[2]*n]),i=C([i[0]+l[0]*f,i[1]+l[1]*f,i[2]+l[2]*f]);let r=T(l,i);l=C([l[0]-i[0]*r,l[1]-i[1]*r,l[2]-i[2]*r])}ae(u,.54,!0,t,s,d)}}};h(e,!1),h(n,!0);let g=new t.BufferGeometry;return g.setAttribute(`position`,new t.Float32BufferAttribute(i,3)),g.setAttribute(`aBoltTang`,new t.Float32BufferAttribute(a,3)),g.setAttribute(`aBoltSide`,new t.Float32BufferAttribute(o,3)),g.setAttribute(`aBoltNorm`,new t.Float32BufferAttribute(s,3)),g.setAttribute(`uv`,new t.Float32BufferAttribute(c,2)),g.setAttribute(`aBoltMeta`,new t.Float32BufferAttribute(l,3)),g.setAttribute(`aForkMeta`,new t.Float32BufferAttribute(u,3)),g.setAttribute(`aParentSide`,new t.Float32BufferAttribute(d,3)),g.setIndex(new t.Uint16BufferAttribute(f,1)),g.boundingSphere=new t.Sphere(new t.Vector3,_),g}function ae(e,n,r){let i=[],a=[],o=[],s=[];for(let t=0;t<=r;t++){let s=t/r,c=s*Math.PI,l=Math.sin(c),u=Math.cos(c);for(let t=0;t<=n;t++){let r=t/n,c=r*Math.PI*2,d=l*Math.cos(c),f=u,p=l*Math.sin(c);i.push(d*e,f*e,p*e),a.push(d,f,p),o.push(r,s)}}let c=n+1;for(let e=0;e<r;e++)for(let t=0;t<n;t++){let n=e*c+t,i=n+1,a=n+c,o=a+1;e!==0&&s.push(n,i,o),e!==r-1&&s.push(n,o,a)}S(i,s,(e,t,n)=>[e,t,n]);let l=new t.BufferGeometry;return l.setAttribute(`position`,new t.Float32BufferAttribute(i,3)),l.setAttribute(`normal`,new t.Float32BufferAttribute(a,3)),l.setIndex(new t.Uint16BufferAttribute(s,1)),l.boundingSphere=new t.Sphere(new t.Vector3,_),l}function oe(e){let n=v(e+773),r=[],i=[],a=[],o=[],s=0;for(let e=0;e<28;e++){let e=C([n()*2-1,n()*2-1,n()*2-1]),{t,b:c}=E(e),l=n()*Math.PI*2,u=C([t[0]*Math.cos(l)+c[0]*Math.sin(l),t[1]*Math.cos(l)+c[1]*Math.sin(l),t[2]*Math.cos(l)+c[2]*Math.sin(l)]),d=[e],f=.095+n()*.06;for(let t=1;t<=16;t++){let r=(t%2==0?1:-1)*(.34+n()*.48),i=C(w(e,u));u=C([u[0]+i[0]*r,u[1]+i[1]*r,u[2]+i[2]*r]),e=C([e[0]+u[0]*f,e[1]+u[1]*f,e[2]+u[2]*f]);let a=T(u,e);u=C([u[0]-e[0]*a,u[1]-e[1]*a,u[2]-e[2]*a]),d.push(e)}let p=s,m=n(),h=.009+n()*.009;for(let e=0;e<d.length;e++){let t=e/16,n=d[e],o=d[Math.min(d.length-1,e+1)],c=d[Math.max(0,e-1)],l=C(w(n,C([o[0]-c[0],o[1]-c[1],o[2]-c[2]]))),u=h*(.35+.65*Math.sin(t*Math.PI)),f=1.016;r.push((n[0]-l[0]*u)*f,(n[1]-l[1]*u)*f,(n[2]-l[2]*u)*f),i.push(t,0),a.push(m,t,1),r.push((n[0]+l[0]*u)*f,(n[1]+l[1]*u)*f,(n[2]+l[2]*u)*f),i.push(t,1),a.push(m,t,1),s+=2}for(let e=0;e<16;e++){let t=p+e*2;o.push(t,t+2,t+1,t+1,t+2,t+3)}}let c=new t.BufferGeometry;return c.setAttribute(`position`,new t.Float32BufferAttribute(r,3)),c.setAttribute(`uv`,new t.Float32BufferAttribute(i,2)),c.setAttribute(`aMeta`,new t.Float32BufferAttribute(a,3)),c.setIndex(new t.Uint16BufferAttribute(o,1)),c.boundingSphere=new t.Sphere(new t.Vector3,_),c}function se(e=48){let n=[],r=[],i=[],a=[],o=0,s=[{tiltX:0,tiltZ:0,rIn:.72,rOut:1.04,id:0},{tiltX:.68,tiltZ:.42,rIn:.76,rOut:1.02,id:1},{tiltX:-.58,tiltZ:.56,rIn:.78,rOut:1.01,id:2}],c=new t.Quaternion,l=new t.Euler,u=new t.Vector3;for(let t of s){l.set(t.tiltX,0,t.tiltZ),c.setFromEuler(l);let s=o;for(let a=0;a<=e;a++){let s=a/e,l=s*Math.PI*2,d=Math.cos(l),f=Math.sin(l);u.set(d*t.rIn,0,f*t.rIn).applyQuaternion(c),n.push(u.x,u.y,u.z),r.push(s,0),i.push(t.id,0,0),u.set(d*t.rOut,0,f*t.rOut).applyQuaternion(c),n.push(u.x,u.y,u.z),r.push(s,1),i.push(t.id,1,0),o+=2}for(let t=0;t<e;t++){let e=s+t*2;a.push(e,e+1,e+3,e,e+3,e+2)}}let d=new t.BufferGeometry;return d.setAttribute(`position`,new t.Float32BufferAttribute(n,3)),d.setAttribute(`uv`,new t.Float32BufferAttribute(r,2)),d.setAttribute(`aMeta`,new t.Float32BufferAttribute(i,3)),d.setIndex(new t.Uint16BufferAttribute(a,1)),d.boundingSphere=new t.Sphere(new t.Vector3,_),d}function ce(e,n){let r=v(n+1093),i=[],a=[],o=[],s=[],c=[],l=[],u=[],d=0;for(let t=0;t<e;t++){let n=C([r()*2-1,r()*2-1,r()*2-1]),f=.9+r()*.16,p=r(),m=r(),h=.02+r()*.034,g=1.5+r()*1.55,_=h*.42,v=C([r()*2-1,r()*2-1,r()*2-1]),y=[[0,h*g,0],[0,-h*.72,0],[h,0,0],[0,0,_],[-h*.85,0,0],[0,0,-_]];for(let r of[[0,2,3],[0,3,4],[0,4,5],[0,5,2],[1,3,2],[1,4,3],[1,5,4],[1,2,5]]){let h=y[r[0]],g=y[r[1]],_=y[r[2]],b=C(w([g[0]-h[0],g[1]-h[1],g[2]-h[2]],[_[0]-h[0],_[1]-h[1],_[2]-h[2]])),x=[(h[0]+g[0]+_[0])/3,(h[1]+g[1]+_[1])/3,(h[2]+g[2]+_[2])/3];if(T(b,x)<0){let e=g;g=_,_=e,b=[-b[0],-b[1],-b[2]]}let S=d,E=[h,g,_],D=[[0,1],[1,0],[1,1]];for(let r=0;r<3;r++)i.push(E[r][0],E[r][1],E[r][2]),a.push(b[0],b[1],b[2]),o.push(n[0]*f,n[1]*f,n[2]*f),s.push(p,m,t/e),c.push(v[0],v[1],v[2]),l.push(D[r][0],D[r][1]),d++;u.push(S,S+1,S+2)}}let f=new t.BufferGeometry;return f.setAttribute(`position`,new t.Float32BufferAttribute(i,3)),f.setAttribute(`normal`,new t.Float32BufferAttribute(a,3)),f.setAttribute(`aTileCenter`,new t.Float32BufferAttribute(o,3)),f.setAttribute(`aTileSeed`,new t.Float32BufferAttribute(s,3)),f.setAttribute(`aTileAxis`,new t.Float32BufferAttribute(c,3)),f.setIndex(new t.Uint16BufferAttribute(u,1)),f.boundingSphere=new t.Sphere(new t.Vector3,_),f}function le(e,n){let r=v(n+2207),i=[],a=[],o=[],s=[],c=[],l=0;for(let t=0;t<e;t++){let n=C([r()*2-1,r()*2-1,r()*2-1]),u=r(),d=r(),f=t/e,p=l,m=[[-1,-1],[1,-1],[1,1],[-1,1]];for(let e=0;e<4;e++)i.push(m[e][0],m[e][1],0),a.push(n[0],n[1],n[2]),o.push(u,d,f),s.push(m[e][0]*.5+.5,m[e][1]*.5+.5),l++;c.push(p,p+1,p+2,p,p+2,p+3)}let u=new t.BufferGeometry;return u.setAttribute(`position`,new t.Float32BufferAttribute(i,3)),u.setAttribute(`aDir`,new t.Float32BufferAttribute(a,3)),u.setAttribute(`aSeed`,new t.Float32BufferAttribute(o,3)),u.setAttribute(`uv`,new t.Float32BufferAttribute(s,2)),u.setIndex(new t.Uint16BufferAttribute(c,1)),u.boundingSphere=new t.Sphere(new t.Vector3,_),u}function ue(e,n,r=!1){let i=e*.5,a=n*.5,o=r?[-i,0,-a,i,0,-a,i,0,a,-i,0,a]:[-i,-a,0,i,-a,0,i,a,0,-i,a,0],s=[0,0,1,0,1,1,0,1],c=r?[0,3,2,0,2,1]:[0,1,2,0,2,3],l=new t.BufferGeometry;return l.setAttribute(`position`,new t.Float32BufferAttribute(o,3)),l.setAttribute(`uv`,new t.Float32BufferAttribute(s,2)),l.setIndex(new t.Uint16BufferAttribute(c,1)),l.boundingSphere=new t.Sphere(new t.Vector3,_),l}let j=`
vec3 rotateAxisAngle(vec3 v, vec3 axis, float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return v * c + cross(axis, v) * s + axis * dot(axis, v) * (1.0 - c);
}

vec3 rotateAxisCS(vec3 v, vec3 axis, float c, float s) {
  return v * c + cross(axis, v) * s + axis * dot(axis, v) * (1.0 - c);
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float hash11(float n) {
  return fract(sin(n * 127.1 + 311.7) * 43758.5453123);
}

float smoothValueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbmSmooth(vec2 p) {
  return smoothValueNoise(p) * 0.65 + smoothValueNoise(p * 2.13 + vec2(3.7, 1.9)) * 0.35;
}

// Hue-preserving highlight shoulder prevents bloom/additive whiteout while keeping hues electric!
vec3 softHighlightShoulder(vec3 c) {
  float m = max(c.r, max(c.g, c.b));
  if (m > 0.90) {
    float comp = 0.90 + (m - 0.90) / (1.0 + (m - 0.90) * 1.38);
    c *= comp / max(m, 1e-4);
  }
  return max(c, vec3(0.0));
}

struct TileKinetic {
  vec3 worldLocalPos;
  vec3 tileNormal;
  float alphaScale;
  float igniteFlash;
  float crackHeat;
  float shatterFrac;
  float hitPulse;
  float voltArcFlash;
};

TileKinetic evalGoldbergTile(
  vec3 rawPos,
  vec3 tileCenter,
  vec3 tileSeed,
  vec3 tileAxis,
  float uCycleTime,
  float uDeployFrac,
  float uSustainAge,
  float uShatterFrac,
  float uReleaseFrac,
  float uPreShake,
  float uDriftAmp,
  float uDriftSpeed,
  float uShatterForce,
  vec3 uShatterOrigin,
  float uIntegrity,
  float uFlickerRate,
  float uLightningIntensity,
  float uElectricEnv,
  float uHasActiveHit,
  vec3 uHitDirs[4],
  float uHitAges[4],
  float uHitStrengths[4]
) {
  TileKinetic res;
  vec3 nCenter = tileCenter; // Unit length at build time
  vec3 localOff = rawPos - tileCenter;

  // 1) Act 1 Deploy (0.50s): fast path skips deploy trig once fully deployed!
  float depEase = 1.0;
  float depT = 1.0;
  float deployScale = 1.0;
  float deployPush = 0.0;
  float igniteFlash = 0.0;
  if (uDeployFrac < 0.999) {
    float heightOrder = nCenter.y * 0.5 + 0.5;
    float azOrder = fract(atan(nCenter.z, nCenter.x) * 0.15915494 + 0.5) * 0.09;
    float tileDelay = clamp(heightOrder * 0.56 + tileSeed.x * 0.13 + azOrder * 0.38, 0.0, 0.68);
    depT = clamp((uDeployFrac - tileDelay) / 0.28, 0.0, 1.0);
    float invDep = 1.0 - depT;
    depEase = 1.0 - pow(invDep, 3.4);
    float depOvershoot = sin(depT * 3.14159265) * invDep * 0.22;
    float lockCrown = smoothstep(0.56, 0.98, heightOrder);
    float lockSnap = smoothstep(0.84, 0.94, uDeployFrac) * (1.0 - smoothstep(0.94, 1.0, uDeployFrac));
    deployScale = clamp(depEase + depOvershoot * 0.50, 0.0, 1.07);
    deployPush = (1.0 - depEase) * 0.34 - depOvershoot * 0.09 + lockSnap * 0.032;
    igniteFlash = clamp(sin(depT * 3.14159265) * (1.0 - depT * 0.52) * step(0.001, depT) + lockSnap * lockCrown * 0.58, 0.0, 1.18);
  }

  // 2) Act 2 Sustain (5.00s): dynamic magnetic-levitation drift
  float st = uSustainAge * uDriftSpeed;
  float ph1 = tileSeed.x * 6.2831853 + nCenter.y * 3.2 + nCenter.x * 2.1;
  float ph2 = tileSeed.y * 6.2831853 - nCenter.z * 2.8 + nCenter.y * 1.8;
  float sinWave1 = sin(st * 2.35 + ph1);
  float radialWave = sinWave1 * 0.034 + cos(st * 1.40 + ph2) * 0.019;
  vec3 upRef = abs(nCenter.y) > 0.92 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
  vec3 tangA = normalize(cross(upRef, nCenter));
  vec3 tangB = cross(nCenter, tangA);
  float driftMask = depEase * (1.0 - smoothstep(0.0, 0.10, uShatterFrac));
  float driftMul = uDriftAmp * driftMask;
  vec3 sustainOffset =
    nCenter * (radialWave * driftMul) +
    tangA * (sin(st * 1.70 + ph2) * 0.020 * driftMul) +
    tangB * (cos(st * 1.50 + ph1) * 0.020 * driftMul);
  float sustainBreathScale = 1.0 + sinWave1 * 0.030 * driftMul;
  float sustainTilt = sin(st * 1.90 + ph1) * 0.072 * driftMul;

  // Ending-only stepped voltage charge flashes hopping across hex cells!
  float voltArcFlash = 0.0;
  if (uElectricEnv > 0.005 && uLightningIntensity > 0.005) {
    float voltStep = floor(uCycleTime * 16.0 * uFlickerRate);
    float voltRoll = hash11(voltStep * 0.73 + tileSeed.x * 197.3 + tileSeed.y * 43.1);
    voltArcFlash = smoothstep(0.86, 0.97, voltRoll) * clamp(uLightningIntensity, 0.0, 2.0) * uElectricEnv;
  }

  // Directional Hit Recoil & Hex-Quantized Shockwave Excitation (ZERO ALU cost when no active hit!)
  float hitPulse = 0.0;
  if (uHasActiveHit > 0.5) {
    float hitRecoil = 0.0;
    for (int i = 0; i < 4; i++) {
      float hAge = uHitAges[i];
      float hStr = uHitStrengths[i];
      if (hAge >= 0.0 && hAge < 1.0 && hStr > 0.001) {
        float cosA = clamp(dot(nCenter, uHitDirs[i]), -1.0, 1.0);
        float ang = acos(cosA);
        float waveR = hAge * 2.55;
        float ring = exp(-pow((ang - waveR) / 0.22, 2.0)) * (1.0 - smoothstep(0.30, 1.0, hAge));
        float coreHit = exp(-pow(ang / 0.40, 2.0)) * (1.0 - smoothstep(0.0, 0.40, hAge));
        hitRecoil += (coreHit * -0.115 + ring * 0.056) * hStr;
        hitPulse += (ring * 1.05 + coreHit * 1.35) * hStr;
      }
    }
    sustainOffset += nCenter * (hitRecoil * driftMask);
  }

  // Pre-shatter Anticipation Pinch & Low-HP Overload Tremor (guarded fast path!)
  float dmgTileMask = 0.0;
  if (uIntegrity < 0.995 || uPreShake > 0.001) {
    dmgTileMask = smoothstep(uIntegrity - 0.08, uIntegrity + 0.14, tileSeed.x);
    float stressLevel = max(uPreShake, (1.0 - uIntegrity) * 0.65 * dmgTileMask);
    float tremor = sin(uCycleTime * 68.0 + tileSeed.x * 53.0) * 0.022 * stressLevel * (1.0 - smoothstep(0.0, 0.05, uShatterFrac));
    float prePinch = -smoothstep(0.58, 1.0, uPreShake) * 0.055 * (1.0 - smoothstep(0.0, 0.06, uShatterFrac));
    sustainOffset += nCenter * (tremor + prePinch);
  }

  // 3) Act 3 Cataclysmic 1.00s Shatter (ZERO shatter ALU cost during Deploy & Sustain!)
  float shT = 0.0;
  vec3 shatterDisp = vec3(0.0);
  float shatterShrink = 1.0;
  float tumbleAngle = sustainTilt;
  float shatterAlpha = 1.0;
  float shatterCrack = 0.0;
  if (uShatterFrac > 0.0005) {
    float origAlign = dot(nCenter, uShatterOrigin) * 0.5 + 0.5;
    float shatterDelay = clamp((1.0 - origAlign) * 0.14 + tileSeed.y * 0.15, 0.0, 0.25);
    shT = clamp((uShatterFrac - shatterDelay) / (1.0 - shatterDelay), 0.0, 1.0);
    float shCurve = 1.0 - pow(1.0 - shT, 2.05);
    float blastSpeed = (0.58 + tileSeed.x * 0.72) * uShatterForce;
    vec3 tangScatter = (tangA * (tileSeed.x - 0.5) + tangB * (tileSeed.y - 0.5)) * 0.42;
    shatterDisp =
      (nCenter * blastSpeed + tangScatter * uShatterForce) * shCurve * 1.18 +
      vec3(0.0, -0.45 * shT * shT, 0.0);
    tumbleAngle += shT * (4.0 + tileSeed.x * 6.0) * (tileSeed.y > 0.5 ? 1.0 : -1.0);
    shatterShrink = 1.0 - smoothstep(0.28, 0.94, shT) * 0.72;
    shatterAlpha = 1.0 - smoothstep(0.56, 0.96, shT);
    shatterCrack = smoothstep(0.0, 0.09, uShatterFrac) * (1.0 - smoothstep(0.09, 0.40, shT));
  }

  // Fused single cos/sin rotation for BOTH vertex offset and tile normal!
  vec3 rotOff = localOff;
  vec3 rotNorm = nCenter;
  if (abs(tumbleAngle) > 0.0005) {
    float cRot = cos(tumbleAngle);
    float sRot = sin(tumbleAngle);
    rotOff = rotateAxisCS(localOff, tileAxis, cRot, sRot);
    rotNorm = normalize(rotateAxisCS(nCenter, tileAxis, cRot, sRot));
  }

  float releaseShrink = uReleaseFrac > 0.0005 ? (1.0 - smoothstep(0.0, 0.92, uReleaseFrac)) : 1.0;
  float releaseAlpha = uReleaseFrac > 0.0005 ? (1.0 - smoothstep(0.15, 0.95, uReleaseFrac)) : 1.0;
  float finalTileScale = deployScale * sustainBreathScale * shatterShrink * releaseShrink;
  vec3 releasePull = uReleaseFrac > 0.0005 ? (-nCenter * (uReleaseFrac * uReleaseFrac * 0.35)) : vec3(0.0);

  res.worldLocalPos = tileCenter + nCenter * deployPush + sustainOffset + shatterDisp + releasePull + rotOff * finalTileScale;
  res.tileNormal = rotNorm;
  res.alphaScale = smoothstep(0.0, 0.24, depT) * shatterAlpha * releaseAlpha;
  res.igniteFlash = igniteFlash;
  res.crackHeat = clamp(uPreShake * (0.50 + 0.50 * tileSeed.x) + (1.0 - uIntegrity) * 0.48 * dmgTileMask + shatterCrack, 0.0, 1.0);
  res.shatterFrac = shT;
  res.hitPulse = clamp(hitPulse, 0.0, 1.45);
  res.voltArcFlash = voltArcFlash;
  return res;
}
`,de=`
uniform float uCycleTime;
uniform float uDeployFrac;
uniform float uScale;
uniform float uCoronaOpacity;
uniform float uCoreOpacity;
uniform float uIntensity;
uniform float uGlowIntensity;
uniform float uRimBlend;
uniform vec2  uBackdropMask; // x = outerCoronaHalo, y = innerEnergyCore
uniform vec3  uColorPrimary;
uniform vec3  uColorGrid;
uniform vec3  uColorMid;
uniform vec3  uColorRim;

varying vec2 vUv;
varying vec3 vMvCol0;
varying vec3 vMvCol1;
varying vec3 vMvCol2;

${j}

void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float r2 = dot(p, p);
  if (r2 > 1.0) discard;

  vec3 totalRgb = vec3(0.0);

  // Layer A: Outer Corona Halo (skip center pixels where innerCut == 0!)
  if (uBackdropMask.x > 0.5 && uCoronaOpacity > 0.004 && uGlowIntensity > 0.005 && r2 > 0.16) {
    float hHalo = vUv.y;
    float depHalo = uDeployFrac >= 0.995 ? 1.0 : (1.0 - smoothstep(uDeployFrac * 1.18 - 0.16, uDeployFrac * 1.18 + 0.08, hHalo));
    if (depHalo > 0.005) {
      float r = sqrt(r2);
      float innerCut = smoothstep(0.46, 0.66, r);
      float tightRim = exp(-pow((r - 0.67) / 0.082, 2.0));
      float wideHalo = exp(-pow(max(0.0, r - 0.64) / 0.21, 1.65)) * innerCut * (1.0 - smoothstep(0.84, 1.0, r));
      float ang = atan(p.y, p.x);
      float subtleRays = 0.93 + 0.07 * sin(ang * 6.0 + uCycleTime * 0.8) * cos(ang * 4.0 - uCycleTime * 0.5);
      vec3 innerCol = mix(uColorGrid, uColorRim, uRimBlend * 0.92);
      vec3 outerCol = mix(uColorPrimary, mix(uColorMid, uColorRim, 0.66), uRimBlend);
      vec3 col = mix(outerCol, innerCol, tightRim);
      float g = clamp(uGlowIntensity, 0.0, 2.0);
      float strength = (tightRim * 0.22 + wideHalo * 0.21) * subtleRays * g * uCoronaOpacity * depHalo * uIntensity;
      totalRgb += softHighlightShoulder(col * strength);
    }
  }

  // Layer B: Analytic 3D Inner Energy Core Sphere (0.88R) — exact 360° volumetric swirl in 0 extra triangles!
  if (uBackdropMask.y > 0.5 && uCoreOpacity > 0.004) {
    vec2 q = p * (uScale / 0.88);
    float q2 = dot(q, q);
    if (q2 < 0.998) {
      float ndv = sqrt(max(0.0, 1.0 - q2));
      vec3 viewN = vec3(q.x, q.y, ndv);
      vec3 localDir = normalize(vec3(dot(vMvCol0, viewN), dot(vMvCol1, viewN), dot(vMvCol2, viewN)));
      float hCore = localDir.y * 0.5 + 0.5;
      float depCore = uDeployFrac >= 0.995 ? 1.0 : (1.0 - smoothstep(uDeployFrac * 1.15 - 0.14, uDeployFrac * 1.15 + 0.04, hCore));
      if (depCore > 0.005) {
        float depthBand = pow(1.0 - ndv, 1.75) * smoothstep(0.02, 0.35, ndv);
        float w1 = sin(localDir.x * 5.2 + localDir.z * 4.1 + uCycleTime * 0.85) * cos(localDir.y * 4.8 - uCycleTime * 0.65);
        float w2 = smoothValueNoise(vec2(localDir.x * 3.4 - localDir.z * 2.6 + uCycleTime * 0.38, localDir.y * 3.6 + uCycleTime * 0.30));
        float swirl = clamp(0.46 + w1 * 0.28 + (w2 - 0.5) * 0.54, 0.0, 1.0);
        float filaments = smoothstep(0.42, 0.82, swirl);

        vec3 col = mix(uColorPrimary, uColorMid, smoothstep(0.25, 0.78, swirl) * uRimBlend);
        col = mix(col, uColorGrid, filaments * 0.48);
        col = mix(col, uColorRim, pow(1.0 - ndv, 2.5) * 0.55 * uRimBlend);

        float val = (0.16 + filaments * 0.36) * depthBand * uCoreOpacity * depCore * (0.78 + 0.25 * uGlowIntensity) * uIntensity;
        totalRgb += softHighlightShoulder(col * val);
      }
    }
  }

  if (totalRgb.r + totalRgb.g + totalRgb.b < 0.002) discard;
  gl_FragColor = vec4(totalRgb, 1.0);
}
`,et=`
attribute vec3 aTileCenter;
attribute vec3 aTileSeed;
attribute vec3 aTileAxis;
attribute vec2 aEdgeUv;
attribute vec2 aLocalXY;

uniform float uCycleTime;
uniform float uDeployFrac;
uniform float uSustainAge;
uniform float uShatterFrac;
uniform float uReleaseFrac;
uniform float uPreShake;
uniform float uDriftAmp;
uniform float uDriftSpeed;
uniform float uShatterForce;
uniform vec3  uShatterOrigin;
uniform float uIntegrity;
uniform float uFlickerRate;
uniform float uLightningIntensity;
uniform float uElectricEnv;
uniform float uHasActiveHit;
uniform float uRadius;
uniform vec3  uHitDirs[4];
uniform float uHitAges[4];
uniform float uHitStrengths[4];

varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vUnitDir;
varying vec2 vEdgeUv;
varying vec2 vLocalXY;
varying vec3 vTileSeed;
varying float vAlphaScale;
varying float vIgniteFlash;
varying float vCrackHeat;
varying float vShatterT;
varying float vHitPulse;
varying float vVoltFlash;

${j}

void main() {
  TileKinetic tk = evalGoldbergTile(
    position, aTileCenter, aTileSeed, aTileAxis,
    uCycleTime, uDeployFrac, uSustainAge, uShatterFrac, uReleaseFrac,
    uPreShake, uDriftAmp, uDriftSpeed, uShatterForce, uShatterOrigin, uIntegrity,
    uFlickerRate, uLightningIntensity, uElectricEnv, uHasActiveHit, uHitDirs, uHitAges, uHitStrengths
  );
  vec3 scaledPos = tk.worldLocalPos * uRadius;
  vec4 wp = modelMatrix * vec4(scaledPos, 1.0);
  vWorldPos = wp.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * tk.tileNormal);
  vUnitDir = aTileCenter;
  vEdgeUv = aEdgeUv;
  vLocalXY = aLocalXY;
  vTileSeed = aTileSeed;
  vAlphaScale = tk.alphaScale;
  vIgniteFlash = tk.igniteFlash;
  vCrackHeat = tk.crackHeat;
  vShatterT = tk.shatterFrac;
  vHitPulse = tk.hitPulse;
  vVoltFlash = tk.voltArcFlash;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,tt=`
uniform float uCycleTime;
uniform float uIntensity;
uniform float uGlowIntensity;
uniform float uRimBlend;
uniform float uIsBackPass;
uniform float uIntegrity;
uniform float uArmorGlassOn;     // 1.0 = render glass fill, 0.0 = isolate frames only
uniform vec2  uFrameLayerMask;   // x = outer hexGridWireframe, y = innerNestedHexLines
uniform vec3  uColorCore;
uniform vec3  uColorPrimary;
uniform vec3  uColorGrid;
uniform vec3  uColorMid;
uniform vec3  uColorRim;

varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vUnitDir;
varying vec2 vEdgeUv;
varying vec2 vLocalXY;
varying vec3 vTileSeed;
varying float vAlphaScale;
varying float vIgniteFlash;
varying float vCrackHeat;
varying float vShatterT;
varying float vHitPulse;
varying float vVoltFlash;

${j}

void main() {
  if (vAlphaScale < 0.004) discard;

  float burnBand = 0.0;
  float dissolveFade = 1.0;
  float inSh = step(0.05, vShatterT);
  if (vShatterT > 0.05) {
    if (vShatterT > 0.725) discard;
    float nVal = fbmSmooth(vLocalXY * 2.15 + vec2(vTileSeed.x * 11.3, vTileSeed.y * 7.9));
    float sweep = dot(normalize(vec2(vTileSeed.x - 0.5, vTileSeed.y - 0.5) + vec2(0.01, 0.0)), vLocalXY) * 0.16;
    float progress = (vShatterT - 0.05) / 0.82;
    float metric = progress * 1.48 + sweep - nVal * 0.52;
    if (metric > 0.58) discard;
    burnBand = smoothstep(0.28, 0.56, metric);
    dissolveFade = 1.0 - smoothstep(0.46, 0.58, metric);
  }

  vec3 V = normalize(cameraPosition - vWorldPos);
  vec3 N = normalize(vWorldNormal);
  if (!gl_FrontFacing) N = -N;
  float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
  float fresnel = pow(1.0 - ndv, 1.38);
  float rimHot = pow(1.0 - ndv, 2.70);
  float edgeR = clamp(vEdgeUv.x, 0.0, 1.0);

  // Shared Low-HP damage state (computed ONCE for both glass & fused hex frames; 0 ALU when HP > 58%!)
  float lowHpUrgency = 0.0;
  float dmgMask = 0.0;
  float shortDimGlass = 1.0;
  float shortDimFrame = 1.0;
  vec3 criticalTint = vec3(0.0);
  if (uIntegrity < 0.58) {
    lowHpUrgency = 1.0 - smoothstep(0.0, 0.58, uIntegrity);
    dmgMask = smoothstep(uIntegrity - 0.08, uIntegrity + 0.12, vTileSeed.x) * lowHpUrgency;
    float shortTick = hash11(floor(uCycleTime * 15.0) * 1.37 + vTileSeed.x * 89.0);
    shortDimGlass = mix(1.0, 0.14, step(0.62, shortTick) * dmgMask);
    shortDimFrame = mix(1.0, 0.12, step(0.60, shortTick) * dmgMask);
    criticalTint = mix(uColorRim * 1.18, uColorMid * 0.72, 0.28);
  }

  vec3 rimTint = mix(uColorGrid, uColorRim, uRimBlend);
  vec3 warmPeachGlint = mix(rimTint, uColorCore, 0.24 * uRimBlend);

  // A) Translucent Glass Hex Armor Fill
  vec3 premulGlass = vec3(0.0);
  float glassAlpha = 0.0;
  if (uArmorGlassOn > 0.5 && vShatterT < 0.605) {
    float caustic = 0.50
      + 0.28 * sin(vUnitDir.x * 9.5 + uCycleTime * 1.05) * cos(vUnitDir.y * 9.5 - vUnitDir.z * 6.2 - uCycleTime * 0.78)
      + 0.22 * sin((vUnitDir.y + vUnitDir.z) * 13.5 + uCycleTime * 0.68);
    float scanPhase = fract(vUnitDir.y * 0.48 - uCycleTime * 0.36 + vUnitDir.x * 0.22);
    float scanWave = smoothstep(0.0, 0.14, scanPhase) * (1.0 - smoothstep(0.14, 0.32, scanPhase));
    float tileBreath = 0.84 + 0.22 * sin(uCycleTime * 2.6 + vTileSeed.x * 19.0 + vUnitDir.y * 4.5);
    float centerGemSheen = (1.0 - edgeR * 0.65) * (0.20 + caustic * 0.18);

    vec3 midTint = mix(mix(uColorPrimary, uColorGrid, 0.52), uColorMid, uRimBlend);
    vec3 centerGlass = mix(uColorPrimary * 1.18, mix(uColorPrimary, uColorGrid, 0.45), smoothstep(0.15, 0.92, edgeR) + centerGemSheen);
    vec3 baseGlass = mix(centerGlass, midTint * 1.15, smoothstep(0.10, 0.52, fresnel));
    baseGlass = mix(baseGlass, mix(rimTint, warmPeachGlint, 0.45) * 1.24, smoothstep(0.36, 0.78, fresnel));
    if (dmgMask > 0.001) {
      baseGlass = mix(baseGlass, criticalTint, clamp(dmgMask * 0.88, 0.0, 0.92)) * shortDimGlass;
    }

    float innerBevel = smoothstep(0.76, 0.96, edgeR);
    float shatterEdgeFade = mix(1.0, smoothstep(0.10, 0.36, ndv), inSh);
    float shatterGrazingFade = mix(1.0, smoothstep(0.16, 0.42, ndv), inSh);
    float edgeGlow = smoothstep(0.86, 1.0, edgeR) * shatterEdgeFade;
    vec3 borderCol = mix(uColorGrid, mix(warmPeachGlint, uColorCore, 0.32), smoothstep(0.20, 0.72, fresnel) * uRimBlend);
    if (dmgMask > 0.001) {
      borderCol = mix(borderCol, criticalTint * 1.15, clamp(dmgMask * 0.85, 0.0, 0.92));
    }

    vec3 col = baseGlass * tileBreath * (0.94 + scanWave * 0.28 + caustic * 0.14 + vTileSeed.z * 0.10);
    col = mix(col, borderCol * (1.12 + uGlowIntensity * 0.18), innerBevel * 0.50);
    col += borderCol * edgeGlow * (0.44 + uGlowIntensity * 0.22);
    col += mix(warmPeachGlint, uColorCore, 0.38) * rimHot * (0.36 + uGlowIntensity * 0.28);

    if (vShatterT > 0.05) {
      float emberHeat = smoothstep(0.20, 0.60, vShatterT);
      vec3 emberCol = mix(uColorGrid, rimTint, 0.55 * uRimBlend) * 1.38;
      col = mix(col, emberCol, emberHeat * 0.72);
      col += mix(rimTint, uColorCore, 0.18) * burnBand * 1.15;
    }

    col += mix(uColorGrid, uColorCore, 0.40) * (vVoltFlash * 0.48);
    vec3 hitTint = mix(uColorGrid, uColorRim, 0.42 * uRimBlend);
    col += mix(uColorGrid, uColorCore, 0.46) * (vIgniteFlash * 0.68 + vCrackHeat * 0.48);
    col += mix(hitTint, uColorCore, 0.20) * (vHitPulse * 0.34);

    float passMul = mix(1.0, 0.64, uIsBackPass);
    col = softHighlightShoulder(col * uIntensity * passMul);

    float baseAlpha = mix(0.35, 0.76, fresnel) + edgeGlow * 0.16 + vIgniteFlash * 0.18 + vHitPulse * 0.10 + vVoltFlash * 0.12 + burnBand * 0.24;
    float lateExitFade = vShatterT > 0.42 ? (1.0 - smoothstep(0.42, 0.60, vShatterT)) : 1.0;
    glassAlpha = clamp(baseAlpha * mix(0.90, 0.46, uIsBackPass) * vAlphaScale * dissolveFade * lateExitFade * shatterGrazingFade, 0.0, 0.92);
    premulGlass = col * glassAlpha;
  }

  // B) Procedurally Fused Outer Hex Grid + Inner Nested Hex Wireframes (exact polygonal barycentric bands!)
  vec3 frameEmissive = vec3(0.0);
  float outerBand = uFrameLayerMask.x > 0.5 && edgeR > 0.934 ? (1.0 - abs(clamp((edgeR - 0.936) / 0.064, 0.0, 1.0) * 2.0 - 1.0)) : 0.0;
  float innerBand = uFrameLayerMask.y > 0.5 && edgeR > 0.692 && edgeR < 0.758 ? (1.0 - abs(clamp((edgeR - 0.694) / 0.062, 0.0, 1.0) * 2.0 - 1.0)) : 0.0;
  if (outerBand > 0.005 || innerBand > 0.005) {
    float rimPeak = pow(1.0 - ndv, 2.85);
    float pulseWave = fract(vUnitDir.y * 0.52 - uCycleTime * 0.44 + vUnitDir.z * 0.24);
    float pulseGlow = smoothstep(0.0, 0.10, pulseWave) * (1.0 - smoothstep(0.10, 0.26, pulseWave));

    vec3 frontLine = mix(uColorPrimary, uColorGrid, 0.84);
    vec3 midLine = mix(uColorGrid, uColorMid, 0.65 * uRimBlend);
    vec3 warmEdge = mix(rimTint, uColorCore, 0.22 * uRimBlend);
    vec3 lineCol = mix(frontLine, midLine, smoothstep(0.10, 0.48, fresnel));
    lineCol = mix(lineCol, warmEdge, smoothstep(0.34, 0.74, fresnel));
    if (lowHpUrgency > 0.001) {
      lineCol = mix(lineCol, uColorRim * 1.26, clamp(lowHpUrgency * 0.48 + dmgMask * 0.78, 0.0, 0.96));
    }
    lineCol = mix(lineCol, uColorCore, clamp(rimPeak * 0.34 + vIgniteFlash * 0.40 + vHitPulse * 0.36 + vVoltFlash * 0.48, 0.0, 0.68));

    float frameDissolve = dissolveFade * (vShatterT > 0.54 ? (1.0 - smoothstep(0.54, 0.72, vShatterT)) : 1.0);
    float burnBoost = burnBand * 0.95;
    float glowFactor = 0.70 + 0.30 * clamp(uGlowIntensity, 0.0, 2.0);
    // Compensate back-pass frame energy for front glass transmission so back honeycomb luminance matches 100%!
    float passFrameAtten = mix(1.0, mix(0.34, 0.48, uArmorGlassOn), uIsBackPass);
    float commonMul = (0.86 + pulseGlow * 0.38 + vIgniteFlash * 0.74 + vHitPulse * 0.62 + vVoltFlash * 0.68 + vCrackHeat * 0.48 + burnBoost)
                    * passFrameAtten * vAlphaScale * frameDissolve * glowFactor * shortDimFrame * uIntensity * 0.88;

    float outerE = 0.0;
    if (outerBand > 0.005) {
      float sharpO = mix(smoothstep(0.16, 0.74, outerBand), smoothstep(0.10, 0.86, outerBand), inSh);
      float haloO = smoothstep(0.0, 0.95, outerBand);
      float stipO = mix(1.0, smoothstep(0.14, 0.44, ndv), inSh);
      outerE = (sharpO * 0.90 + haloO * (0.18 + 0.24 * uGlowIntensity)) * stipO;
    }

    float innerE = 0.0;
    if (innerBand > 0.005) {
      float sharpI = mix(smoothstep(0.18, 0.76, innerBand), smoothstep(0.10, 0.86, innerBand), inSh);
      float haloI = smoothstep(0.0, 0.95, innerBand);
      float stipI = mix(1.0, smoothstep(0.24, 0.54, ndv), inSh);
      innerE = (sharpI * 0.86 + haloI * (0.18 + 0.24 * uGlowIntensity)) * stipI * 0.58;
    }

    frameEmissive = softHighlightShoulder(lineCol * (outerE + innerE) * commonMul);
  }

  vec3 outRgb = premulGlass + frameEmissive;
  if (glassAlpha < 0.002 && outRgb.r + outRgb.g + outRgb.b < 0.002) discard;
  gl_FragColor = vec4(outRgb, glassAlpha);
}
`,nt=`
uniform float uCycleTime;
uniform float uDeployFrac;
uniform float uSustainAge;
uniform float uAuraOpacity;
uniform float uScanOpacity;
uniform float uHasActiveHit;
uniform float uIntensity;
uniform float uGlowIntensity;
uniform float uRimBlend;
uniform float uPreShake;
uniform vec3  uEnvelopeMask; // x = fresnelAura, y = deployScan, z = impactRipple
uniform vec3  uColorCore;
uniform vec3  uColorPrimary;
uniform vec3  uColorGrid;
uniform vec3  uColorMid;
uniform vec3  uColorRim;
uniform vec3  uHitDirs[4];
uniform float uHitAges[4];
uniform float uHitStrengths[4];

varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vLocalDir;

${j}

void main() {
  vec3 V = normalize(cameraPosition - vWorldPos);
  vec3 N = normalize(vWorldNormal);
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float h = vLocalDir.y * 0.5 + 0.5;

  vec3 totalRgb = vec3(0.0);

  // Layer A: Fresnel Aura Envelope
  if (uEnvelopeMask.x > 0.5 && uAuraOpacity > 0.004) {
    float deployMask = uDeployFrac >= 0.995 ? 1.0 : (1.0 - smoothstep(uDeployFrac * 1.16 - 0.14, uDeployFrac * 1.16 + 0.06, h));
    if (deployMask > 0.005) {
      float outerRim = pow(1.0 - ndv, 2.65);
      float thinPeak = pow(1.0 - ndv, 5.40);
      float breath = 0.92 + 0.08 * sin(uCycleTime * 2.5 + vLocalDir.y * 3.5);
      float prePulse = 1.0 + uPreShake * (0.34 + 0.34 * sin(uCycleTime * 42.0));

      vec3 rimCol = mix(uColorGrid, mix(uColorRim, uColorCore, 0.16), uRimBlend);
      vec3 midCol = mix(uColorPrimary, uColorMid, uRimBlend);
      vec3 col = mix(midCol, rimCol, smoothstep(0.06, 0.50, outerRim));
      col = mix(col, uColorCore, thinPeak * 0.22);

      float g = clamp(uGlowIntensity, 0.0, 2.0);
      float strength = (outerRim * (0.14 + 0.34 * g) + thinPeak * (0.10 + 0.22 * g)) * breath * prePulse * uAuraOpacity * deployMask * uIntensity;
      totalRgb += softHighlightShoulder(col * strength);
    }
  }

  // Layer B: Deploy Scan Wave + subtle Sustain Sweep (early-skips ~80% of pixels outside scan band!)
  if (uEnvelopeMask.y > 0.5 && uScanOpacity > 0.004 && uDeployFrac > 0.005) {
    float deployFront = uDeployFrac * 1.15 - 0.03;
    float sweepCycle = fract(uSustainAge * 0.38);
    float sustainFront = sweepCycle * 1.42 - 0.20;
    bool inBand = (uDeployFrac < 0.995 && (abs(h - deployFront) < 0.15 || (uDeployFrac > 0.83 && h > 0.60)))
               || (uDeployFrac > 0.93 && abs(h - sustainFront) < 0.16);
    if (inBand) {
      float deployBand = exp(-pow((h - deployFront) / 0.042, 2.0)) * (1.0 - smoothstep(0.90, 1.0, uDeployFrac));
      float crownLock = smoothstep(0.84, 0.94, uDeployFrac) * (1.0 - smoothstep(0.94, 1.0, uDeployFrac)) * smoothstep(0.62, 0.98, h) * 0.65;
      float sustainBand = exp(-pow((h - sustainFront) / 0.048, 2.0)) * smoothstep(0.94, 1.0, uDeployFrac) * 0.24;
      float baseBand = deployBand * 1.15 + sustainBand + crownLock;
      if (baseBand > 0.01) {
        float az = atan(vLocalDir.z, vLocalDir.x);
        float hexWeave = 0.45 + 0.55 * pow(abs(sin(az * 6.0 + h * 18.0 - uCycleTime * 8.0)), 1.6);
        float lines = (0.68 + 0.32 * sin(h * 92.0 - uCycleTime * 20.0)) * hexWeave;
        float energy = baseBand * lines;
        float fres = pow(1.0 - ndv, 1.35);
        vec3 col = mix(uColorGrid, mix(uColorRim, uColorCore, 0.48), fres * uRimBlend + deployBand * 0.35);
        totalRgb += softHighlightShoulder(col * energy * (0.80 + 0.24 * uGlowIntensity) * uIntensity * uScanOpacity);
      }
    }
  }

  // Layer C: Impact Ripple Shell (ZERO ALU cost when no hit is active!)
  if (uEnvelopeMask.z > 0.5 && uHasActiveHit > 0.5) {
    vec3 pDir = normalize(vLocalDir);
    float totalEnergy = 0.0;
    float hotCore = 0.0;
    for (int i = 0; i < 4; i++) {
      float age = uHitAges[i];
      float str = uHitStrengths[i];
      if (age >= 0.0 && age < 1.0 && str > 0.001) {
        vec3 hitN = uHitDirs[i];
        float cosAng = clamp(dot(pDir, hitN), -1.0, 1.0);
        float ang = acos(cosAng);
        float waveFront = age * 2.50;
        float ring1 = exp(-pow((ang - waveFront) / (0.052 + age * 0.040), 2.0));
        float ring2 = exp(-pow((ang - waveFront * 0.62) / 0.048, 2.0)) * 0.52;
        vec3 refU = abs(hitN.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
        vec3 hT = normalize(cross(refU, hitN));
        vec3 hB = cross(hitN, hT);
        float phi = atan(dot(pDir, hB), dot(pDir, hT));
        float c3 = cos(phi * 3.0);
        float c3_2 = c3 * c3;
        float hexStar = c3_2 * c3_2 * c3_2; // exact pow(abs(cos(3*phi)), 6) in 3 multiplies!
        float spot = exp(-pow(ang / 0.22, 2.0)) * (0.55 + 0.75 * hexStar) * (1.0 - smoothstep(0.0, 0.32, age));
        float fade = (1.0 - smoothstep(0.28, 1.0, age)) * str;
        float modHex = 0.80 + 0.20 * sin(ang * 20.0 - age * 28.0);
        totalEnergy += (ring1 * 0.96 + ring2) * modHex * fade + spot * 0.92 * str;
        hotCore += spot * str * 0.55 + ring1 * fade * 0.36;
      }
    }
    if (totalEnergy > 0.008) {
      vec3 tint = mix(uColorGrid, uColorRim, 0.58 * uRimBlend);
      vec3 col = mix(tint, uColorCore, clamp(hotCore * 0.42, 0.0, 0.52));
      totalRgb += softHighlightShoulder(col * totalEnergy * (0.68 + 0.22 * uGlowIntensity) * uIntensity);
    }
  }

  if (totalRgb.r + totalRgb.g + totalRgb.b < 0.002) discard;
  gl_FragColor = vec4(totalRgb, 1.0);
}
`,rt=`
uniform float uCycleTime;
uniform float uIntensity;
uniform float uGlowIntensity;
uniform float uRimBlend;
uniform vec3  uColorCore;
uniform vec3  uColorGrid;
uniform vec3  uColorMid;
uniform vec3  uColorRim;

varying vec2 vUv;
varying vec4 vMeta;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying float vVis;

${j}

void main() {
  if (vVis < 0.005) discard;

  vec3 V = normalize(cameraPosition - vWorldPos);
  vec3 N = normalize(vWorldNormal);
  float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);

  if (vMeta.w < 0.5) {
    // Geodesic node star
    vec2 p = (vUv - 0.5) * 2.0;
    float r2 = dot(p, p);
    if (r2 > 1.0) discard;
    float r = sqrt(r2);
    float ang = atan(p.y, p.x);
    float c3 = cos(ang * 3.0);
    float c3_2 = c3 * c3;
    float star = (c3_2 * c3_2 * c3_2) * exp(-r * 3.6);
    float core = exp(-r2 * 11.5);
    float twinkle = 0.50 + 0.50 * sin(uCycleTime * (2.8 + vMeta.y * 3.4) + vMeta.x * 37.0);
    float fres = pow(1.0 - ndv, 1.4);
    float backAtten = gl_FrontFacing ? 1.0 : 0.30;

    vec3 tint = mix(uColorGrid, uColorRim, smoothstep(0.22, 0.72, fres) * uRimBlend);
    vec3 col = mix(tint, uColorCore, core * 0.65);
    float val = (core * 0.78 + star * 0.68) * twinkle * vVis * backAtten * (0.70 + 0.32 * uGlowIntensity) * uIntensity;
    gl_FragColor = vec4(softHighlightShoulder(col * val), 1.0);
  } else {
    // Energy meridian ribbon
    float edgeWeight = mix(0.28, 1.0, pow(1.0 - ndv, 1.35));
    float across = 1.0 - abs(vUv.y * 2.0 - 1.0);
    float coreBand = smoothstep(0.15, 0.85, across);
    float flowU = fract(vUv.x * 2.0 - uCycleTime * 0.42 * vMeta.x + vMeta.y);
    float comet = smoothstep(0.0, 0.16, flowU) * (1.0 - smoothstep(0.16, 0.68, flowU));
    float head = smoothstep(0.08, 0.16, flowU) * (1.0 - smoothstep(0.16, 0.25, flowU));

    vec3 baseCol = mix(uColorGrid, mix(uColorMid, uColorRim, vMeta.z), uRimBlend);
    vec3 col = mix(baseCol, uColorCore, head * 0.42);
    float val = coreBand * (comet * 0.82 + head * 0.68) * edgeWeight * (0.82 + 0.28 * uGlowIntensity) * vVis * uIntensity;
    gl_FragColor = vec4(softHighlightShoulder(col * val), 1.0);
  }
}
`,it=`
attribute vec3 aTileCenter;
attribute vec3 aTileSeed;
attribute vec3 aTileAxis;
attribute vec2 aEdgeUv;
attribute vec2 aLocalXY;

uniform float uCycleTime;
uniform float uDeployFrac;
uniform float uSustainAge;
uniform float uShatterFrac;
uniform float uReleaseFrac;
uniform float uDriftAmp;
uniform float uDriftSpeed;
uniform float uShatterForce;
uniform float uRadius;
uniform vec2  uOrbitMask; // x = floatingRimPlates, y = microHexOutlines

varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec2 vEdgeUv;
varying vec2 vLocalXY;
varying vec3 vTileSeed;
varying float vAlphaScale;
varying float vShatterT;
varying float vIsMicro;

${j}

void main() {
  float isMicro = step(1.5, aEdgeUv.y);
  vIsMicro = isMicro;
  float layerOn = mix(uOrbitMask.x, uOrbitMask.y, isMicro);
  if (layerOn < 0.5) {
    vAlphaScale = 0.0;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  vec3 dir = aTileCenter; // Unit length at build time
  float standoff = aTileSeed.z;
  vec3 baseCenter = dir * standoff;
  vec3 localOff = position - baseCenter;
  float st = uSustainAge * uDriftSpeed;
  float relShrink = uReleaseFrac > 0.0005 ? (1.0 - smoothstep(0.0, 0.85, uReleaseFrac)) : 1.0;

  if (isMicro < 0.5) {
    // Floating detached rim plate
    float hOrder = dir.y * 0.5 + 0.5;
    float delay = clamp(0.16 + hOrder * 0.42 + aTileSeed.x * 0.14, 0.0, 0.70);
    float depT = uDeployFrac >= 0.999 ? 1.0 : clamp((uDeployFrac - delay) / 0.28, 0.0, 1.0);
    float depEase = depT >= 0.999 ? 1.0 : (1.0 - pow(1.0 - depT, 3.2));
    float depPull = (1.0 - depEase) * -0.14;

    float orbitYaw = st * (0.19 + aTileSeed.y * 0.15) * (aTileSeed.x > 0.5 ? 1.0 : -1.0) * uDriftAmp;
    float orbitPitch = sin(st * 0.68 + aTileSeed.x * 6.28318) * 0.09 * uDriftAmp;
    float cY = cos(orbitYaw), sY = sin(orbitYaw);
    vec3 orbDir = vec3(dir.x * cY + dir.z * sY, dir.y, -dir.x * sY + dir.z * cY);
    vec3 pitchAxis = normalize(vec3(orbDir.z, 0.0, -orbDir.x) + vec3(0.001, 0.0, 0.0));
    orbDir = normalize(rotateAxisAngle(orbDir, pitchAxis, orbitPitch));
    float bob = sin(st * 2.10 + aTileSeed.x * 12.56) * 0.038 * uDriftAmp;

    vec3 rotLocal = vec3(localOff.x * cY + localOff.z * sY, localOff.y, -localOff.x * sY + localOff.z * cY);
    float spinAng = sin(st * 1.45 + aTileSeed.y * 9.0) * 0.16 * uDriftAmp;

    float shT = 0.0;
    vec3 shBlast = vec3(0.0);
    float shShrink = 1.0;
    float shAlpha = 1.0;
    vec3 finalNorm = orbDir;
    if (uShatterFrac > 0.0005) {
      float shDelay = aTileSeed.y * 0.12;
      shT = clamp((uShatterFrac - shDelay) / (1.0 - shDelay), 0.0, 1.0);
      float shEase = 1.0 - pow(1.0 - shT, 2.0);
      shBlast = orbDir * (0.68 + aTileSeed.x * 0.72) * uShatterForce * shEase * 1.22 + vec3(0.0, -0.34 * shT * shT, 0.0);
      spinAng += shT * (4.8 + aTileSeed.x * 5.6);
      shShrink = 1.0 - smoothstep(0.22, 0.86, shT) * 0.84;
      shAlpha = 1.0 - smoothstep(0.36, 0.86, shT);
      finalNorm = rotateAxisAngle(orbDir, aTileAxis, shT * 4.4);
    }
    rotLocal = rotateAxisAngle(rotLocal, aTileAxis, spinAng);

    float finalScale = depEase * shShrink * relShrink;
    vec3 pos = orbDir * (standoff + depPull + bob) + shBlast + rotLocal * finalScale;
    vec4 wp = modelMatrix * vec4(pos * uRadius, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * finalNorm);
    vEdgeUv = aEdgeUv;
    vLocalXY = aLocalXY;
    vTileSeed = aTileSeed;
    vAlphaScale = smoothstep(0.0, 0.30, depT) * shAlpha * relShrink;
    vShatterT = shT;
    gl_Position = projectionMatrix * viewMatrix * wp;
  } else {
    // Orbiting micro pentagon/hexagon wireframe outline
    float depT = uDeployFrac >= 0.999 ? 1.0 : clamp((uDeployFrac - 0.30 - aTileSeed.x * 0.35) / 0.35, 0.0, 1.0);
    float yaw = st * (0.24 + aTileSeed.y * 0.22) * (aTileSeed.x > 0.5 ? 1.0 : -1.0) * uDriftAmp;
    float cY = cos(yaw), sY = sin(yaw);
    vec3 orbDir = vec3(dir.x * cY + dir.z * sY, dir.y, -dir.x * sY + dir.z * cY);
    float bob = sin(st * 2.5 + aTileSeed.x * 15.0) * 0.048 * uDriftAmp;
    vec3 rotOff = vec3(localOff.x * cY + localOff.z * sY, localOff.y, -localOff.x * sY + localOff.z * cY);
    rotOff = rotateAxisAngle(rotOff, aTileAxis, st * 0.9 * (aTileSeed.y - 0.5) * uDriftAmp);

    float shT = clamp(uShatterFrac, 0.0, 1.0);
    vec3 shDisp = vec3(0.0);
    float shScale = 1.0;
    float shAlpha = 1.0;
    if (shT > 0.0005) {
      float shEase = 1.0 - pow(1.0 - shT, 2.0);
      shDisp = orbDir * (0.88 + aTileSeed.x * 0.98) * uShatterForce * shEase * 1.28;
      shScale = 1.0 - smoothstep(0.32, 0.90, shT) * 0.8;
      shAlpha = 1.0 - smoothstep(0.45, 0.94, shT);
    }

    float scale = depT * shScale * relShrink;
    vec3 pos = orbDir * (standoff + bob) + shDisp + rotOff * scale;
    vec4 wp = modelMatrix * vec4(pos * uRadius, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = vec3(0.0, 1.0, 0.0);
    vEdgeUv = aEdgeUv;
    vLocalXY = vec2(0.0);
    vTileSeed = aTileSeed;
    float twinkle = 0.62 + 0.38 * sin(uCycleTime * 3.6 + aTileSeed.x * 31.0);
    vAlphaScale = depT * twinkle * shAlpha * relShrink;
    vShatterT = shT;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
}
`,at=`
uniform float uCycleTime;
uniform float uIntensity;
uniform float uGlowIntensity;
uniform float uRimBlend;
uniform vec3  uColorCore;
uniform vec3  uColorPrimary;
uniform vec3  uColorGrid;
uniform vec3  uColorMid;
uniform vec3  uColorRim;

varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec2 vEdgeUv;
varying vec2 vLocalXY;
varying vec3 vTileSeed;
varying float vAlphaScale;
varying float vShatterT;
varying float vIsMicro;

${j}

void main() {
  if (vAlphaScale < 0.004) discard;

  if (vIsMicro > 0.5) {
    // Micro pentagon/hexagon wireframe outline (premultiplied chromatic glow!)
    float band = 1.0 - abs(vEdgeUv.x * 2.0 - 1.0);
    float crisp = smoothstep(0.08, 0.72, band);
    vec3 tint = mix(uColorGrid, mix(uColorRim, uColorCore, 0.26), clamp(vTileSeed.y * uRimBlend, 0.0, 1.0));
    float env = crisp * vAlphaScale;
    vec3 emissive = softHighlightShoulder(tint * (0.96 + 0.26 * uGlowIntensity) * uIntensity) * env;
    float outAlpha = clamp(env * 0.86, 0.0, 0.92);
    gl_FragColor = vec4(emissive, outAlpha);
    return;
  }

  // Floating detached rim plate (premultiplied holographic armor shard!)
  float dissolveFade = 1.0;
  float burnBand = 0.0;
  if (vShatterT > 0.08) {
    float nVal = fbmSmooth(vLocalXY * 1.35 + vec2(vTileSeed.x * 9.1, vTileSeed.y * 5.7));
    float metric = (vShatterT - 0.08) / 0.78 * 1.38 - nVal * 0.42;
    if (metric > 0.56) discard;
    burnBand = smoothstep(0.30, 0.54, metric);
    dissolveFade = 1.0 - smoothstep(0.45, 0.56, metric);
  }

  vec3 V = normalize(cameraPosition - vWorldPos);
  vec3 N = normalize(vWorldNormal);
  if (!gl_FrontFacing) N = -N;
  float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);

  float rimVis = 1.0 - smoothstep(0.16, 0.72, ndv);
  float visFactor = max(rimVis, smoothstep(0.02, 0.15, vShatterT) * 0.84);
  if (visFactor < 0.015) discard;

  float edgeR = clamp(vEdgeUv.x, 0.0, 1.0);
  float border = smoothstep(0.75, 0.94, edgeR);
  float innerBevelLine = smoothstep(0.56, 0.62, edgeR) * (1.0 - smoothstep(0.62, 0.68, edgeR)) * 0.42;
  float innerGlow = smoothstep(0.30, 0.92, edgeR);
  float pulse = 0.92 + 0.12 * sin(uCycleTime * 3.1 + vTileSeed.x * 23.0);

  vec3 activeRim = mix(uColorGrid, uColorRim, uRimBlend);
  vec3 warmRim = mix(activeRim, uColorCore, 0.18 * uRimBlend);
  vec3 richCore = mix(uColorPrimary, uColorMid, 0.65 * uRimBlend);
  vec3 glassFill = mix(richCore, warmRim, 0.68 + innerGlow * 0.32);
  vec3 hotBorder = mix(warmRim, uColorCore, 0.58);

  float envAlpha = visFactor * vAlphaScale * dissolveFade;
  float outAlpha = clamp(mix(0.52, 0.95, border * 0.82 + innerGlow * 0.24) * envAlpha, 0.0, 0.96);

  vec3 emissiveFill = glassFill * (0.80 + 0.28 * innerGlow + 0.18 * uGlowIntensity);
  vec3 emissiveRim = hotBorder * (1.16 + 0.26 * uGlowIntensity);
  vec3 col = mix(emissiveFill, emissiveRim, border) + hotBorder * innerBevelLine;
  col += warmRim * pow(1.0 - ndv, 2.2) * (0.24 + 0.18 * uGlowIntensity);
  col += mix(warmRim, uColorCore, 0.48) * burnBand * 0.68;
  col = softHighlightShoulder(col * uIntensity * pulse) * envAlpha;

  gl_FragColor = vec4(col, outAlpha);
}
`,ot=`
attribute vec3 aBoltTang;
attribute vec3 aBoltSide;
attribute vec3 aBoltNorm;
attribute vec3 aBoltMeta;   // (boltSeed, boltPhase, widthScale)
attribute vec3 aForkMeta;   // (packedType 0..3: orbital*2 + fork, parentAttachU, arcSpan)
attribute vec3 aParentSide; // parent trunk side vector at attachU

uniform float uTime;
uniform float uRadius;
uniform float uDeployFrac;
uniform float uShatterFrac;
uniform float uReleaseFrac;
uniform float uPreShake;
uniform float uIntegrity;
uniform float uFlickerRate;
uniform float uLightningIntensity;
uniform float uElectricEnv;
uniform float uShatterForce;
uniform float uHasActiveHit;
uniform vec2  uLightningMask; // x = surfaceArcLightning, y = orbitalDischargeBolts
uniform vec3  uHitDirs[4];
uniform float uHitAges[4];
uniform float uHitStrengths[4];

varying vec2  vUv;
varying vec3  vMeta;
varying float vStrobeOn;
varying float vOverdrive;
varying float vIsFork;
varying float vIsOrbital;
varying vec3  vWorldPos;
varying vec3  vWorldNormal;

${j}

vec2 evalKinkNodes(float u, float segs, float stepId, float bSeed) {
  float s = clamp(u, 0.0, 1.0) * segs;
  float k0 = floor(s);
  float k1 = min(segs, k0 + 1.0);
  float f = fract(s);

  float e0 = sin((k0 / segs) * 3.14159265);
  float e1 = sin((k1 / segs) * 3.14159265);
  float side0 = (hash11(k0 * 17.3 + stepId * 3.7 + bSeed * 113.1) - 0.5) * 2.0 * e0;
  float side1 = (hash11(k1 * 17.3 + stepId * 3.7 + bSeed * 113.1) - 0.5) * 2.0 * e1;
  float rad0 = (hash11(k0 * 23.1 + stepId * 2.9 + bSeed * 83.7) - 0.35) * e0;
  float rad1 = (hash11(k1 * 23.1 + stepId * 2.9 + bSeed * 83.7) - 0.35) * e1;

  return vec2(mix(side0, side1, f), mix(rad0, rad1, f));
}

void main() {
  vUv = uv;
  vMeta = aBoltMeta;
  float isOrbital = step(1.5, aForkMeta.x);
  float isFork = mod(aForkMeta.x, 2.0);
  vIsOrbital = isOrbital;
  vIsFork = isFork;

  float layerOn = mix(uLightningMask.x, uLightningMask.y, isOrbital);
  if (layerOn < 0.5 || uLightningIntensity < 0.005 || uElectricEnv < 0.005) {
    vStrobeOn = 0.0;
    vOverdrive = 0.0;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  // Strictly monotonic high-frequency electric strobe clock (pre-wrapped on CPU for mobile WebGL1 mediump safety!)
  float baseHz = mix(18.0, 22.0, isOrbital) * uFlickerRate;
  float stepId = floor(uTime * baseHz + aBoltMeta.y * 23.0);

  float rollA = hash11(stepId * 1.17 + aBoltMeta.x * 131.7 + isOrbital * 19.3);
  float rollB = hash11(stepId * 2.41 + aBoltMeta.y * 89.3 + 7.1);
  float microTick = hash11(floor(uTime * baseHz * 2.0) * 0.91 + aBoltMeta.x * 73.0);

  vec3 unitP = normalize(position);
  float hitBoost = 0.0;
  if (uHasActiveHit > 0.5) {
    for (int i = 0; i < 4; i++) {
      if (uHitAges[i] >= 0.0 && uHitAges[i] < 0.70 && uHitStrengths[i] > 0.01) {
        float prox = smoothstep(0.42, 0.94, dot(unitP, uHitDirs[i]));
        hitBoost += prox * (1.0 - uHitAges[i] / 0.70) * uHitStrengths[i];
      }
    }
  }

  float shatterBoost = (1.0 - smoothstep(0.0, 0.62, uShatterFrac)) * step(0.001, uShatterFrac) * 0.58;
  float actBoost = clamp(uPreShake * 0.52 + (1.0 - uIntegrity) * 0.30 + hitBoost * 0.55 + shatterBoost, 0.0, 0.78);
  float threshold = max(0.16, 0.58 - actBoost * 0.44);

  float parentOn = step(threshold, rollA) * step(0.16, microTick);
  float forkGate = mix(1.0, step(0.26, hash11(stepId * 3.1 + aBoltMeta.x * 41.0)), isFork);
  float isOn = parentOn * forkGate;
  float isOver = step(0.80 - actBoost * 0.24, rollA) * isOn;

  float h = unitP.y * 0.5 + 0.5;
  float deployMask = uDeployFrac >= 0.995 ? 1.0 : (1.0 - smoothstep(uDeployFrac * 1.18 - 0.14, uDeployFrac * 1.18 + 0.08, h));
  float shT = clamp(uShatterFrac, 0.0, 1.0);
  float shEnv = 1.0 - smoothstep(0.46, 0.62, shT);
  float relEnv = 1.0 - smoothstep(0.0, 0.45, uReleaseFrac);

  float finalOn = isOn * deployMask * shEnv * relEnv * uElectricEnv;
  vStrobeOn = finalOn * (0.82 + 0.42 * rollB + isOver * 0.50);
  vOverdrive = isOver;

  if (finalOn < 0.005) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  float snapYaw = (hash11(stepId * 0.63 + aBoltMeta.x * 57.1) - 0.5) * 0.58;
  float snapPitch = (hash11(stepId * 1.31 + aBoltMeta.y * 41.9) - 0.5) * 0.36;
  float cy = cos(snapYaw), sy = sin(snapYaw);
  float cp = cos(snapPitch), sp = sin(snapPitch);
  // Inline fused Yaw -> Pitch rotation (4x faster than 8 rotateAxisAngle calls!)
  vec3 pBase = vec3(position.x * cy + position.z * sy, position.y, -position.x * sy + position.z * cy);
  pBase = vec3(pBase.x, pBase.y * cp - pBase.z * sp, pBase.y * sp + pBase.z * cp);
  vec3 tVec = vec3(aBoltTang.x * cy + aBoltTang.z * sy, aBoltTang.y, -aBoltTang.x * sy + aBoltTang.z * cy);
  tVec = normalize(vec3(tVec.x, tVec.y * cp - tVec.z * sp, tVec.y * sp + tVec.z * cp));
  vec3 sVec = vec3(aBoltSide.x * cy + aBoltSide.z * sy, aBoltSide.y, -aBoltSide.x * sy + aBoltSide.z * cy);
  sVec = normalize(vec3(sVec.x, sVec.y * cp - sVec.z * sp, sVec.y * sp + sVec.z * cp));
  vec3 pS = aParentSide + vec3(0.0001, 0.0, 0.0);
  vec3 pSideRot = vec3(pS.x * cy + pS.z * sy, pS.y, -pS.x * sy + pS.z * cy);
  pSideRot = normalize(vec3(pSideRot.x, pSideRot.y * cp - pSideRot.z * sp, pSideRot.y * sp + pSideRot.z * cp));
  vec3 nVec = normalize(pBase);

  float zigAmp = mix(0.056, 0.072, isOrbital) * (1.0 + shT * 0.80);
  float radAmp = mix(0.024, 0.042, isOrbital);
  float u = uv.x;
  float shPush = shT * (0.72 + aBoltMeta.x * 0.80) * uShatterForce;

  vec2 pAttachKink = evalKinkNodes(aForkMeta.y, 7.0, stepId, aBoltMeta.x) * isFork;
  vec3 parentWeldAtU = (pSideRot * (pAttachKink.x * zigAmp) + nVec * (pAttachKink.y * radAmp)) * (1.0 - u);

  float segCount = mix(7.0, 4.0, isFork);
  float ownSeed = aBoltMeta.x + isFork * 0.41;
  float ownAmp = mix(1.0, 0.62, isFork);

  vec2 kCur = evalKinkNodes(u, segCount, stepId, ownSeed);
  vec3 dispCur = parentWeldAtU + sVec * (kCur.x * zigAmp * ownAmp) + nVec * (kCur.y * radAmp * ownAmp + shPush);

  float du = 0.02;
  float u0 = max(0.0, u - du);
  float u1 = min(1.0, u + du);
  vec2 k0 = evalKinkNodes(u0, segCount, stepId, ownSeed);
  vec2 k1 = evalKinkNodes(u1, segCount, stepId, ownSeed);
  vec3 w0 = (pSideRot * (pAttachKink.x * zigAmp) + nVec * (pAttachKink.y * radAmp)) * (1.0 - u0);
  vec3 w1 = (pSideRot * (pAttachKink.x * zigAmp) + nVec * (pAttachKink.y * radAmp)) * (1.0 - u1);
  vec3 pos0 = pBase + tVec * ((u0 - u) * aForkMeta.z) + w0 + sVec * (k0.x * zigAmp * ownAmp) + nVec * (k0.y * radAmp * ownAmp + shPush);
  vec3 pos1 = pBase + tVec * ((u1 - u) * aForkMeta.z) + w1 + sVec * (k1.x * zigAmp * ownAmp) + nVec * (k1.y * radAmp * ownAmp + shPush);
  vec3 realTang = normalize(pos1 - pos0 + vec3(0.0001, 0.0, 0.0));

  vec4 wpCenter = modelMatrix * vec4((pBase + dispCur) * uRadius, 1.0);
  vec3 worldRealTang = normalize(mat3(modelMatrix) * realTang);
  vec3 worldNormVec = normalize(mat3(modelMatrix) * nVec);
  vec3 toCam = normalize(cameraPosition - wpCenter.xyz);
  vec3 rawBill = cross(toCam, worldRealTang);
  vec3 fallbackBill = cross(worldNormVec, worldRealTang);
  float billLen = length(rawBill);
  vec3 billSide = normalize(mix(fallbackBill, rawBill, smoothstep(0.06, 0.22, billLen)) + vec3(0.0001, 0.0, 0.0));

  float trunkTaper = pow(max(0.0, sin(u * 3.14159265)), 0.65);
  float forkTaper = (1.0 - u) * 0.88 + 0.12;
  float taper = mix(trunkTaper, forkTaper, isFork) * (1.0 + isOver * 0.28);
  float halfW = aBoltMeta.z * uRadius * taper;
  vec3 finalWorld = wpCenter.xyz + billSide * (uv.y * halfW);

  vWorldPos = finalWorld;
  vWorldNormal = worldNormVec;
  gl_Position = projectionMatrix * viewMatrix * vec4(finalWorld, 1.0);
}
`,st=`
uniform float uIntensity;
uniform float uGlowIntensity;
uniform float uLightningIntensity;
uniform float uRimBlend;
uniform float uIntegrity;
uniform vec3  uColorCore;
uniform vec3  uColorGrid;
uniform vec3  uColorMid;
uniform vec3  uColorRim;

varying vec2  vUv;
varying vec3  vMeta;
varying float vStrobeOn;
varying float vOverdrive;
varying float vIsFork;
varying float vIsOrbital;
varying vec3  vWorldPos;
varying vec3  vWorldNormal;

${j}

void main() {
  if (vStrobeOn < 0.01) discard;

  float across = abs(vUv.y);
  float a2 = across * across;
  float coreSpine = exp(-a2 * 24.0);
  float plasmaSheath = exp(-a2 * 3.8);
  float edgeMask = 1.0 - smoothstep(0.76, 1.0, across);
  float tipFade = mix(
    smoothstep(0.0, 0.06, vUv.x) * (1.0 - smoothstep(0.92, 1.0, vUv.x)),
    1.0 - smoothstep(0.86, 1.0, vUv.x),
    vIsFork
  );

  vec3 V = normalize(cameraPosition - vWorldPos);
  vec3 N = normalize(vWorldNormal);
  float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
  float fres = pow(1.0 - ndv, 1.35);

  vec3 boltHue = mix(uColorGrid, mix(uColorMid, uColorRim, 0.65 + vIsOrbital * 0.30), smoothstep(0.18, 0.72, fres + vIsOrbital * 0.38) * uRimBlend);
  if (uIntegrity < 0.45) {
    float lowHpWarn = 1.0 - smoothstep(0.0, 0.45, uIntegrity);
    boltHue = mix(boltHue, uColorRim * 1.35, lowHpWarn * 0.75);
  }

  float env = edgeMask * tipFade * clamp(vStrobeOn, 0.0, 1.45) * clamp(uLightningIntensity, 0.0, 2.0);
  if (env < 0.04) discard;
  float softGate = smoothstep(0.04, 0.14, env);
  vec3 rgb = mix(boltHue * (1.18 + 0.32 * uGlowIntensity), uColorCore * 1.28, clamp(coreSpine * (0.76 + vOverdrive * 0.16), 0.0, 0.90));
  vec3 emissive = softHighlightShoulder(rgb * (coreSpine * 1.02 + plasmaSheath * (0.48 + 0.20 * uGlowIntensity)) * env * softGate * uIntensity);
  float outAlpha = clamp((plasmaSheath * 0.68 + coreSpine * 0.30) * env * softGate, 0.0, 0.94);

  gl_FragColor = vec4(emissive, outAlpha);
}
`,ct=`
uniform float uCycleTime;
uniform float uPreShake;
uniform float uShatterFrac;
uniform float uIntegrity;
uniform float uIntensity;
uniform float uGlowIntensity;
uniform float uRimBlend;
uniform vec3  uColorCore;
uniform vec3  uColorGrid;
uniform vec3  uColorRim;

varying vec2 vUv;
varying vec3 vMeta;

${j}

void main() {
  float across = 1.0 - abs(vUv.y * 2.0 - 1.0);
  float spine = smoothstep(0.45, 0.92, across);
  float halo = smoothstep(0.02, 0.82, across);

  float lowHpWarn = 1.0 - smoothstep(0.0, 0.48, uIntegrity);
  float integrityCrack = lowHpWarn * step(vMeta.x, (1.0 - uIntegrity) * 0.92) * 0.82;
  float preWarn = uPreShake * smoothstep(vMeta.x * 0.62, 1.0, uPreShake) * (0.58 + 0.42 * sin(uCycleTime * 48.0 + vMeta.x * 27.0));
  float shatterSnap = smoothstep(0.0, 0.03, uShatterFrac) * (1.0 - smoothstep(0.08, 0.17, uShatterFrac));
  float growMask = smoothstep(vMeta.y * 0.85, vMeta.y * 0.85 + 0.15, max(uPreShake, uShatterFrac * 10.0 + (1.0 - uIntegrity)));

  float energy = max(max(integrityCrack, preWarn), shatterSnap * 1.25) * growMask * (halo * 0.50 + spine * 0.78);
  if (energy < 0.008) discard;

  vec3 crackTint = mix(uColorGrid, uColorRim, 0.82 * uRimBlend);
  crackTint = mix(crackTint, uColorRim * 1.42, lowHpWarn * 0.80);
  float coreMix = mix(0.42, 0.78, shatterSnap);
  vec3 col = mix(crackTint, uColorCore, clamp(spine * coreMix + shatterSnap * 0.22, 0.0, 0.88));
  gl_FragColor = vec4(softHighlightShoulder(col * energy * (0.90 + 0.28 * uGlowIntensity) * uIntensity), 1.0);
}
`,lt=`
uniform float uCycleTime;
uniform float uShatterFrac;
uniform float uIntensity;
uniform float uGlowIntensity;
uniform float uRimBlend;
uniform vec3  uColorCore;
uniform vec3  uColorGrid;
uniform vec3  uColorRim;

varying vec3 vLocalDir;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;

${j}

void main() {
  float t = clamp(uShatterFrac / 0.22, 0.0, 1.0);
  if (t <= 0.001 || t >= 0.995) discard;

  vec3 V = normalize(cameraPosition - vWorldPos);
  vec3 N = normalize(vWorldNormal);
  float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
  float rim = pow(1.0 - ndv, 4.6);
  if (rim < 0.015) discard;

  float az = atan(vLocalDir.z, vLocalDir.x);
  float n1 = fbmSmooth(vec2(az * 4.2 + uCycleTime * 3.2, vLocalDir.y * 6.5 - t * 5.0));
  float n2 = smoothValueNoise(vec2(az * 9.5 - t * 6.0, vLocalDir.y * 12.0));
  float tear = smoothstep(0.38 + t * 0.48, 0.72 + t * 0.26, n1 * 0.72 + n2 * 0.28);
  if (tear < 0.02) discard;

  float env = smoothstep(0.0, 0.08, t) * pow(1.0 - t, 1.75);
  vec3 col = mix(uColorGrid, uColorRim, clamp(n2 * 1.15 * uRimBlend, 0.0, 1.0));
  col = mix(col, uColorCore, smoothstep(0.55, 0.95, tear) * (1.0 - t) * 0.55);

  float energy = rim * tear * env * (0.95 + 0.30 * uGlowIntensity) * uIntensity;
  vec3 emissive = softHighlightShoulder(col * energy);
  float outAlpha = clamp(energy * 0.85, 0.0, 0.88);
  gl_FragColor = vec4(emissive, outAlpha);
}
`,ut=`
uniform float uShatterFrac;
uniform float uIntensity;
uniform float uGlowIntensity;
uniform float uRimBlend;
uniform vec3  uColorCore;
uniform vec3  uColorGrid;
uniform vec3  uColorMid;
uniform vec3  uColorRim;

varying vec2 vUv;
varying vec3 vMeta;

${j}

void main() {
  float speedMul = vMeta.x < 0.5 ? 1.78 : (vMeta.x < 1.5 ? 1.55 : 1.38);
  float t = clamp(uShatterFrac * speedMul, 0.0, 1.0);
  if (t <= 0.001 || t >= 0.995) discard;

  float radial = vUv.y;
  float frontSharp = smoothstep(0.80, 0.94, radial) * (1.0 - smoothstep(0.94, 1.0, radial));
  float trailSoft = smoothstep(0.58, 0.88, radial) * (1.0 - smoothstep(0.90, 1.0, radial)) * 0.24;
  float hexRipple = 0.72 + 0.28 * sin(vUv.x * 37.699 + vMeta.x * 2.1 - t * 18.0) * (0.75 + 0.25 * cos(vUv.x * 75.398 + t * 28.0));
  float env = smoothstep(0.0, 0.05, t) * pow(1.0 - t, 1.25);

  float energy = (frontSharp * 1.08 + trailSoft) * hexRipple * env;
  vec3 r0 = mix(uColorGrid, uColorMid, 0.20 * uRimBlend);
  vec3 r1 = mix(uColorGrid, uColorRim, uRimBlend);
  vec3 r2 = mix(uColorGrid, uColorMid, 0.75 * uRimBlend);
  vec3 pureHue = vMeta.x < 0.5 ? r0 : (vMeta.x < 1.5 ? r1 : r2);

  vec3 col = mix(pureHue * 1.30, mix(pureHue, uColorCore, 0.50), frontSharp * (1.0 - t * 0.35));
  vec3 emissive = softHighlightShoulder(col * (1.08 + 0.28 * uGlowIntensity) * uIntensity) * energy;
  float outAlpha = clamp(energy * 0.86, 0.0, 0.92);
  gl_FragColor = vec4(emissive, outAlpha);
}
`,dt=`
uniform float uShatterFrac;
uniform float uIntensity;
uniform float uGlowIntensity;
uniform float uRimBlend;
uniform vec3  uColorCore;
uniform vec3  uColorGrid;
uniform vec3  uColorMid;
uniform vec3  uColorRim;

varying vec2 vUv;

${j}

void main() {
  float t = clamp(uShatterFrac / 0.26, 0.0, 1.0);
  if (t <= 0.001 || t >= 0.995) discard;

  vec2 p = (vUv - 0.5) * 2.0;
  float r2 = dot(p, p);
  if (r2 > 1.0) discard;
  float r = sqrt(r2);

  float ang = atan(p.y, p.x);
  float heroSpikes = pow(abs(cos(ang * 3.0 + 0.22)), 9.0) * 0.72;
  float fineRays = pow(abs(cos(ang * 6.0 - 0.35)), 14.0) * 0.42 + pow(abs(cos(ang * 9.0 + 0.7)), 18.0) * 0.22;
  float core = exp(-r2 * 11.5);
  float rayMask = exp(-r * 2.6) * (heroSpikes + fineRays) * (1.0 - smoothstep(0.74, 1.0, r));
  float env = smoothstep(0.0, 0.06, t) * pow(1.0 - t, 2.25);

  vec3 rayHue = mix(uColorGrid, mix(uColorMid, uColorRim, smoothstep(0.18, 0.75, r)), uRimBlend);
  vec3 col = mix(rayHue, uColorCore, clamp(core * 0.72 + heroSpikes * 0.22, 0.0, 0.80));
  float val = (core * 0.56 + rayMask * 0.82) * env * (0.76 + 0.26 * uGlowIntensity) * uIntensity;
  gl_FragColor = vec4(softHighlightShoulder(col * val), 1.0);
}
`,en=`
attribute vec3 aTileCenter;
attribute vec3 aTileSeed;
attribute vec3 aTileAxis;

uniform float uRadius;
uniform float uShatterFrac;
uniform float uShatterForce;
uniform float uDensity;

varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vSeed;
varying float vAlpha;

${j}

void main() {
  if (aTileSeed.z > uDensity || uShatterFrac <= 0.001) {
    vAlpha = 0.0;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  float delay = aTileSeed.y * 0.14;
  float t = clamp((uShatterFrac - delay) / (1.0 - delay), 0.0, 1.0);
  float ease = 1.0 - pow(1.0 - t, 1.95);

  vec3 dir = normalize(aTileCenter);
  float speed = (0.78 + aTileSeed.x * 1.05) * uShatterForce;
  vec3 disp = dir * speed * ease * 1.42 + vec3(0.0, -0.70 * t * t, 0.0);

  float spin = t * (7.5 + aTileSeed.x * 8.8);
  float cS = cos(spin), sS = sin(spin);
  vec3 rotLocal = rotateAxisCS(position, aTileAxis, cS, sS);
  vec3 rotNorm = rotateAxisCS(normal, aTileAxis, cS, sS);
  float shrink = smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.48, 0.96, t));

  vec3 pos = (aTileCenter + disp + rotLocal * shrink) * uRadius;
  vec4 wp = modelMatrix * vec4(pos, 1.0);
  vWorldPos = wp.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * rotNorm);
  vSeed = aTileSeed;
  vAlpha = smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.56, 0.96, t));
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,tn=`
uniform float uIntensity;
uniform float uGlowIntensity;
uniform float uRimBlend;
uniform vec3  uColorCore;
uniform vec3  uColorPrimary;
uniform vec3  uColorGrid;
uniform vec3  uColorMid;
uniform vec3  uColorRim;

varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vSeed;
varying float vAlpha;

${j}

void main() {
  if (vAlpha < 0.005) discard;

  vec3 V = normalize(cameraPosition - vWorldPos);
  vec3 N = normalize(vWorldNormal);
  if (!gl_FrontFacing) N = -N;

  vec3 L = vec3(0.40825, 0.77114, 0.49897); // Pre-normalized normalize(vec3(0.45, 0.85, 0.55))!
  float diff = clamp(dot(N, L) * 0.5 + 0.5, 0.0, 1.0);
  vec3 H = normalize(L + V);
  float nh = clamp(dot(N, H), 0.0, 1.0);
  float nh2 = nh * nh;
  float nh4 = nh2 * nh2;
  float nh8 = nh4 * nh4;
  float spec = nh8 * nh8; // Exact pow(nh, 16) in 4 multiplies!
  float fres = pow(1.0 - clamp(abs(dot(N, V)), 0.0, 1.0), 1.60);

  vec3 baseHue = mix(uColorGrid, mix(uColorMid, uColorRim, vSeed.y), clamp(vSeed.x * 1.15 * uRimBlend, 0.0, 1.0));
  vec3 col = baseHue * (0.84 + 0.48 * diff);
  col += mix(uColorGrid, uColorRim, uRimBlend * 0.72) * fres * (0.86 + 0.28 * uGlowIntensity);
  col += uColorCore * spec * 0.78;
  col *= uIntensity;
  col = softHighlightShoulder(col);

  float alpha = clamp(mix(0.56, 0.90, clamp(fres + spec * 0.45, 0.0, 1.0)) * vAlpha, 0.0, 0.92);
  gl_FragColor = vec4(col, alpha);
}
`,nn=`
attribute vec3 aDir;
attribute vec3 aSeed;

uniform float uCycleTime;
uniform float uRadius;
uniform float uDeployFrac;
uniform float uSustainAge;
uniform float uShatterFrac;
uniform float uReleaseFrac;
uniform float uShatterForce;
uniform float uDriftAmp;
uniform float uDriftSpeed;
uniform float uDensity;

varying vec2 vUv;
varying vec3 vSeed;
varying float vAlpha;
varying float vIsBurst;

${j}

void main() {
  if (aSeed.z > uDensity) {
    vAlpha = 0.0;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  vUv = uv;
  vSeed = aSeed;

  vec3 dir = aDir;
  float isShatter = step(0.001, uShatterFrac);
  vIsBurst = isShatter;

  float st = uSustainAge * uDriftSpeed;
  float orbitYaw = st * (0.32 + aSeed.x * 0.36) * (aSeed.y > 0.5 ? 1.0 : -1.0) * uDriftAmp;
  float cY = cos(orbitYaw), sY = sin(orbitYaw);
  vec3 orbDir = vec3(dir.x * cY + dir.z * sY, dir.y, -dir.x * sY + dir.z * cY);
  float baseRad = 0.98 + aSeed.y * 0.32 + sin(st * 2.2 + aSeed.x * 18.0) * 0.05;
  vec3 sustainPos = orbDir * baseRad + vec3(0.0, sin(st * 1.4 + aSeed.x * 10.0) * 0.07, 0.0);

  vec3 centerPos = sustainPos;
  float shT = 0.0;
  if (isShatter > 0.5) {
    float shDelay = aSeed.y * 0.08;
    shT = clamp((uShatterFrac - shDelay) / (1.0 - shDelay), 0.0, 1.0);
    float shEase = 1.0 - pow(1.0 - shT, 2.3);
    float speed = (0.95 + aSeed.x * 1.55) * uShatterForce;
    centerPos = sustainPos + orbDir * speed * shEase * 1.55 + vec3(0.0, -0.54 * shT * shT, 0.0);
  }
  centerPos *= uRadius;

  vec4 mvPos = modelViewMatrix * vec4(centerPos, 1.0);
  vec3 mvDir = normalize((modelViewMatrix * vec4(orbDir, 0.0)).xyz + vec3(0.0001, 0.0001, 0.0));
  vec2 screenDir = normalize(mvDir.xy + vec2(0.0001, 0.0001));
  vec2 screenPerp = vec2(-screenDir.y, screenDir.x);

  float worldScale = length(modelViewMatrix[0].xyz);
  float moteSize = (0.018 + aSeed.x * 0.022) * uRadius * worldScale;
  float stretchLen = mix(1.0, 4.0 * (1.0 - shT * 0.65) + 0.75, isShatter);
  float widthScale = mix(1.0, 0.48, isShatter);

  mvPos.xy += screenDir * (position.x * moteSize * stretchLen) + screenPerp * (position.y * moteSize * widthScale);

  float hOrder = dir.y * 0.5 + 0.5;
  float depVis = uDeployFrac >= 0.999 ? 1.0 : smoothstep(hOrder * 0.75, hOrder * 0.75 + 0.25, uDeployFrac);
  float relVis = uReleaseFrac > 0.0005 ? (1.0 - smoothstep(0.0, 0.85, uReleaseFrac)) : 1.0;
  float twinkle = 0.50 + 0.50 * sin(uCycleTime * (4.5 + aSeed.y * 5.5) + aSeed.x * 41.0);
  float sustainVis = depVis * twinkle * 0.72 * relVis;
  float burstVis = smoothstep(0.0, 0.04, shT) * (1.0 - smoothstep(0.44, 0.96, shT)) * 0.96;
  vAlpha = mix(sustainVis, burstVis, isShatter);

  gl_Position = projectionMatrix * mvPos;
}
`,rn=`
uniform float uIntensity;
uniform float uGlowIntensity;
uniform float uRimBlend;
uniform vec3  uColorCore;
uniform vec3  uColorGrid;
uniform vec3  uColorRim;

varying vec2 vUv;
varying vec3 vSeed;
varying float vAlpha;
varying float vIsBurst;

${j}

void main() {
  if (vAlpha < 0.005) discard;
  vec2 p = (vUv - 0.5) * 2.0;
  float d2 = dot(p, p);
  if (d2 > 1.0) discard;
  float d = sqrt(d2);

  float core = exp(-d2 * 7.2);
  float halo = pow(max(0.0, 1.0 - d), 2.2) * 0.48;
  vec3 tint = mix(uColorGrid, uColorRim, clamp(vSeed.x * 1.15, 0.0, 1.0) * uRimBlend);
  vec3 col = mix(tint, uColorCore, core * (0.50 + vIsBurst * 0.28));
  float val = (core + halo) * vAlpha * (0.80 + 0.24 * uGlowIntensity) * uIntensity;
  gl_FragColor = vec4(softHighlightShoulder(col * val), 1.0);
}
`,an=`
uniform float uCycleTime;
uniform float uDeployFrac;
uniform float uShatterFrac;
uniform float uReleaseFrac;
uniform float uIntensity;
uniform float uGlowIntensity;
uniform float uLightningIntensity;
uniform float uFlickerRate;
uniform float uElectricEnv;
uniform float uRimBlend;
uniform vec3  uColorPrimary;
uniform vec3  uColorGrid;
uniform vec3  uColorMid;
uniform vec3  uColorRim;

varying vec2 vUv;

${j}

float hexGridDist(vec2 p) {
  p *= 3.0;
  vec2 r = vec2(1.0, 1.7320508);
  vec2 h = r * 0.5;
  vec2 a = mod(p, r) - h;
  vec2 b = mod(p - h, r) - h;
  vec2 gv = dot(a, a) < dot(b, b) ? a : b;
  float edge = 0.5 - max(abs(gv.x), dot(abs(gv), vec2(0.5, 0.8660254)));
  return clamp(edge * 2.0, 0.0, 1.0);
}

void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float r2 = dot(p, p);
  if (r2 > 0.96) discard;
  float r = sqrt(r2);

  float depR = smoothstep(0.0, 0.76, uDeployFrac);
  float rel = uReleaseFrac > 0.0005 ? (1.0 - smoothstep(0.0, 0.85, uReleaseFrac)) : 1.0;
  float shFade = uShatterFrac > 0.12 ? (1.0 - smoothstep(0.12, 0.80, uShatterFrac)) : 1.0;
  float poolEnv = depR * rel * shFade;
  float ringEnv = smoothstep(0.0, 0.06, uDeployFrac) * (1.0 - smoothstep(0.48, 0.92, uDeployFrac)) * rel * shFade;
  if (max(poolEnv, ringEnv) < 0.004) discard;

  float rot = uCycleTime * 0.14;
  float c = cos(rot), s = sin(rot);
  vec2 rp = mat2(c, -s, s, c) * p;

  float hx = hexGridDist(rp);
  float softDapple = smoothstep(0.10, 0.68, hx);
  float softSeam = (1.0 - smoothstep(0.04, 0.24, hx)) * 0.46;
  float cloudMod = 0.72 + 0.28 * smoothValueNoise(rp * 2.4 + vec2(uCycleTime * 0.18, -uCycleTime * 0.12));

  float elecFloorPulse = uElectricEnv > 0.005
    ? ((0.90 + 0.18 * hash11(floor(uCycleTime * 18.0 * uFlickerRate))) * clamp(uLightningIntensity, 0.0, 1.5) * uElectricEnv)
    : 0.0;
  float deployRing = ringEnv > 0.004 ? (exp(-pow((r - (0.18 + depR * 0.44)) / 0.052, 2.0)) * ringEnv * 1.25) : 0.0;
  float poolMask = exp(-r2 * 3.3) * (1.0 - smoothstep(0.72, 0.98, r));
  float outerAura = exp(-pow((r - 0.52 * depR) / 0.14, 2.0)) * 0.38;
  float shRipple = uShatterFrac > 0.001
    ? (exp(-pow((r - (0.44 + uShatterFrac * 0.54)) / 0.075, 2.0)) * (1.0 - uShatterFrac))
    : 0.0;

  vec3 poolCol = mix(uColorPrimary * 0.88, uColorMid, smoothstep(0.18, 0.68, r) * uRimBlend);
  poolCol = mix(poolCol, uColorGrid, clamp(softSeam * 0.58 + deployRing * 0.85, 0.0, 1.0));
  poolCol = mix(poolCol, uColorRim, clamp((outerAura * 0.45 + shRipple * 0.88) * uRimBlend, 0.0, 1.0));

  float alpha = clamp((poolMask * (0.26 + softDapple * 0.26 * cloudMod + softSeam * 0.26) + outerAura * 0.42 + shRipple * 0.68) * poolEnv + deployRing * 0.78, 0.0, 0.78);
  vec3 col = softHighlightShoulder(poolCol * (0.82 + 0.22 * uGlowIntensity) * (0.92 + elecFloorPulse * 0.12) * uIntensity);
  gl_FragColor = vec4(col, alpha);
}
`;return e.ENERGY_SHIELD=u,e.ENERGY_SHIELD_DEFAULTS=l,e.ENERGY_SHIELD_LAYER_ORDER=p,e.ENERGY_SHIELD_MAX_PARTICLES=368,e.createEnergyShieldEffect=function(e={},n){let r=n!==void 0||typeof e==`object`&&!!e&&(typeof e.id==`string`||typeof e.kind==`number`),i=r?e||{}:null,a=r?n||{}:e||{},o=f({...i&&Number.isFinite(i.seed)?{seed:i.seed}:{},...a}),s={onDeployStart:typeof a.onDeployStart==`function`?a.onDeployStart:null,onShieldActive:typeof a.onShieldActive==`function`?a.onShieldActive:null,onDeployComplete:typeof a.onDeployComplete==`function`?a.onDeployComplete:null,onHit:typeof a.onHit==`function`?a.onHit:null,onShatterStart:typeof a.onShatterStart==`function`?a.onShatterStart:null,onShatterDamage:typeof a.onShatterDamage==`function`?a.onShatterDamage:null,onReleaseStart:typeof a.onReleaseStart==`function`?a.onReleaseStart:null,onComplete:typeof a.onComplete==`function`?a.onComplete:null},c=new t.Group;c.name=`EnergyShieldEffect`;let u={core:new t.Color(o.colorCore),primary:new t.Color(o.colorPrimary),grid:new t.Color(o.colorGrid),mid:new t.Color(o.colorMid),rim:new t.Color(o.colorRim)},d=new t.Vector3,_=new t.Vector3;new t.Vector3;let v=new t.Quaternion,S=new t.Matrix4,C=[new t.Vector3(0,0,1),new t.Vector3(1,0,0),new t.Vector3(0,1,0),new t.Vector3(-1,0,0)],w=[-1,-1,-1,-1],T=[0,0,0,0],E=0,D=0,A={value:0},j={value:0},M={value:o.radius},on={value:o.radius*o.shatterRangeMult},sn={value:0},cn={value:0},N={value:0},ln={value:0},un={value:0},dn={value:o.tileDriftAmp},er={value:o.tileDriftSpeed},tr={value:o.shatterForce},nr={value:new t.Vector3(0,.25,1).normalize()},rr={value:o.integrity},P={value:o.intensity},F={value:o.glowIntensity},ir={value:o.lightningIntensity},ar={value:o.lightningFlickerRate},or={value:0},sr={value:0},I={value:o.rimBlend},cr={value:o.density},lr={value:-2.435},L={value:u.core},ur={value:u.primary},R={value:u.grid},z={value:u.mid},B={value:u.rim},dr={value:0},ei={value:0},ti={value:1.036},ni={value:0},ri={value:1.5},ii={value:0},ai={value:0},oi={value:new t.Vector2(1,1)},si={value:new t.Vector2(1,1)},ci={value:1},li={value:1},ui={value:new t.Vector3(1,1,1)},di={value:new t.Vector2(1,1)},ea={value:new t.Vector2(1,1)},ta={value:new t.Vector2(1,1)},na={value:C},ra={value:w},ia={value:T},aa=ee(),oa=o.quality,sa=`aegis_hex_v4_core_gp4`,ca=O(sa,()=>({tileSolid:te(aa,.996),billboardQuad:ue(2,2,!1),groundQuad:ue(3.5,3.5,!0)})),la=e=>`aegis_hex_v4_${e}_${o.seed}`,ua=e=>{let t=m[e];return{smoothSphere:ae(1,t.sphereSegU,t.sphereSegV),outerOrbitMerged:ne(t.floatingPlates,t.microRings,o.seed),surfaceAccentsMerged:re(aa,t.ribbonSegs,o.seed),lightningArcsMerged:ie(t.surfaceBolts,t.orbitalBolts,o.seed),fractureWeb:oe(o.seed),shockRings:se(t.shockSegs),splinters:ce(t.splinters,o.seed),sparks:le(t.sparks,o.seed)}},da=la(oa),V=O(da,()=>ua(oa)),eo={uCycleTime:j,uDeployFrac:sn,uSustainAge:cn,uShatterFrac:N,uReleaseFrac:ln,uPreShake:un,uDriftAmp:dn,uDriftSpeed:er,uShatterForce:tr,uShatterOrigin:nr,uIntegrity:rr,uFlickerRate:ar,uLightningIntensity:ir,uElectricEnv:or,uHasActiveHit:sr,uRadius:M,uIntensity:P,uGlowIntensity:F,uRimBlend:I,uColorCore:L,uColorPrimary:ur,uColorGrid:R,uColorMid:z,uColorRim:B,uHitDirs:na,uHitAges:ra,uHitStrengths:ia},H=(e,n)=>{let r=new t.ShaderMaterial({...n,transparent:!0,depthWrite:!1,fog:!1,toneMapped:!1});return r.customProgramCacheKey=()=>e,r},U={groundCausticProjection:H(`aegis_v4_ground`,{vertexShader:`
uniform float uRadius;
uniform float uGroundY;
varying vec2 vUv;

void main() {
  vUv = uv;
  vec3 pos = vec3(position.x * uRadius, uGroundY, position.z * uRadius);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`,fragmentShader:an,uniforms:{uCycleTime:j,uRadius:M,uGroundY:lr,uDeployFrac:sn,uShatterFrac:N,uReleaseFrac:ln,uIntensity:P,uGlowIntensity:F,uLightningIntensity:ir,uFlickerRate:ar,uElectricEnv:or,uRimBlend:I,uColorPrimary:ur,uColorGrid:R,uColorMid:z,uColorRim:B},side:t.DoubleSide,blending:t.NormalBlending}),backdropCoreHalo:H(`aegis_v4_backdrop`,{vertexShader:`
uniform float uRadius;
uniform float uScale;
varying vec2 vUv;
varying vec3 vMvCol0;
varying vec3 vMvCol1;
varying vec3 vMvCol2;

void main() {
  vUv = uv;
  float worldScale = length(modelViewMatrix[0].xyz);
  // Pass normalized upper-3x3 columns of modelViewMatrix to reconstruct exact 3D local sphere normal in fragment!
  vMvCol0 = normalize(modelViewMatrix[0].xyz);
  vMvCol1 = normalize(modelViewMatrix[1].xyz);
  vMvCol2 = normalize(modelViewMatrix[2].xyz);

  vec4 mvCenter = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  mvCenter.z -= uRadius * worldScale * 0.14;
  vec2 offset = (uv - 0.5) * 2.0 * uRadius * worldScale * uScale;
  mvCenter.xy += offset;
  gl_Position = projectionMatrix * mvCenter;
}
`,fragmentShader:de,uniforms:{uCycleTime:j,uDeployFrac:sn,uRadius:M,uScale:ri,uCoronaOpacity:ni,uCoreOpacity:dr,uIntensity:P,uGlowIntensity:F,uRimBlend:I,uBackdropMask:oi,uColorPrimary:ur,uColorGrid:R,uColorMid:z,uColorRim:B},side:t.DoubleSide,blending:t.AdditiveBlending}),hexArmorBack:H(`aegis_v4_hex_armor_fused`,{vertexShader:et,fragmentShader:tt,uniforms:{...eo,uArmorGlassOn:ci,uFrameLayerMask:si,uIsBackPass:{value:1}},premultipliedAlpha:!0,side:t.BackSide,blending:t.NormalBlending}),hexArmorFront:H(`aegis_v4_hex_armor_fused`,{vertexShader:et,fragmentShader:tt,uniforms:{...eo,uArmorGlassOn:li,uFrameLayerMask:si,uIsBackPass:{value:0}},premultipliedAlpha:!0,side:t.FrontSide,blending:t.NormalBlending}),shellEnvelopeMerged:H(`aegis_v4_shell_env`,{vertexShader:`
uniform float uRadius;
uniform float uExpand;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vLocalDir;

void main() {
  vLocalDir = normalize(position);
  vec4 wp = modelMatrix * vec4(position * uRadius * uExpand, 1.0);
  vWorldPos = wp.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,fragmentShader:nt,uniforms:{uCycleTime:j,uDeployFrac:sn,uSustainAge:cn,uRadius:M,uExpand:ti,uAuraOpacity:ei,uScanOpacity:ai,uHasActiveHit:sr,uIntensity:P,uGlowIntensity:F,uRimBlend:I,uPreShake:un,uEnvelopeMask:ui,uColorCore:L,uColorPrimary:ur,uColorGrid:R,uColorMid:z,uColorRim:B,uHitDirs:na,uHitAges:ra,uHitStrengths:ia},side:t.FrontSide,blending:t.AdditiveBlending}),surfaceAccentsMerged:H(`aegis_v4_accents`,{vertexShader:`
attribute vec4 aAccentMeta; // (m0, m1, m2, type: 0 = nodeStar, 1 = meridianRibbon)

uniform float uCycleTime;
uniform float uRadius;
uniform float uDeployFrac;
uniform float uShatterFrac;
uniform float uReleaseFrac;
uniform float uShatterForce;
uniform float uRibbonOpacity;
uniform vec2  uAccentMask; // x = geodesicNodeStars, y = energyMeridianRibbons

varying vec2 vUv;
varying vec4 vMeta;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying float vVis;

void main() {
  vUv = uv;
  vMeta = aAccentMeta;
  float isRibbon = aAccentMeta.w;
  float layerOn = mix(uAccentMask.x, uAccentMask.y, isRibbon);

  if (layerOn < 0.5) {
    vVis = 0.0;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  if (isRibbon < 0.5) {
    // Geodesic node stars
    float h = aAccentMeta.z * 0.5 + 0.5;
    float dep = smoothstep(h * 0.65, h * 0.65 + 0.24, uDeployFrac);
    float sh = 1.0 - smoothstep(0.0, 0.42, uShatterFrac);
    float rel = 1.0 - smoothstep(0.0, 0.72, uReleaseFrac);
    vVis = dep * sh * rel;
    if (vVis < 0.005) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    vec4 wp = modelMatrix * vec4(position * uRadius, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  } else {
    // Energy meridian flow ribbons
    vVis = uRibbonOpacity;
    if (vVis < 0.004) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    float expScale = 1.0 + uShatterFrac * 0.65 * uShatterForce;
    vec4 wp = modelMatrix * vec4(position * uRadius * expScale, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
}
`,fragmentShader:rt,uniforms:{uCycleTime:j,uRadius:M,uDeployFrac:sn,uShatterFrac:N,uReleaseFrac:ln,uShatterForce:tr,uRibbonOpacity:ii,uAccentMask:di,uIntensity:P,uGlowIntensity:F,uRimBlend:I,uColorCore:L,uColorGrid:R,uColorMid:z,uColorRim:B},side:t.DoubleSide,blending:t.AdditiveBlending}),outerOrbitMerged:H(`aegis_v4_orbit`,{vertexShader:it,fragmentShader:at,uniforms:{uCycleTime:j,uDeployFrac:sn,uSustainAge:cn,uShatterFrac:N,uReleaseFrac:ln,uDriftAmp:dn,uDriftSpeed:er,uShatterForce:tr,uRadius:M,uOrbitMask:ea,uIntensity:P,uGlowIntensity:F,uRimBlend:I,uColorCore:L,uColorPrimary:ur,uColorGrid:R,uColorMid:z,uColorRim:B},premultipliedAlpha:!0,side:t.DoubleSide,blending:t.NormalBlending}),lightningArcsMerged:H(`aegis_v4_lightning`,{vertexShader:ot,fragmentShader:st,uniforms:{uTime:A,uRadius:M,uDeployFrac:sn,uShatterFrac:N,uReleaseFrac:ln,uPreShake:un,uIntegrity:rr,uFlickerRate:ar,uLightningIntensity:ir,uElectricEnv:or,uShatterForce:tr,uHasActiveHit:sr,uLightningMask:ta,uIntensity:P,uGlowIntensity:F,uRimBlend:I,uColorCore:L,uColorGrid:R,uColorMid:z,uColorRim:B,uHitDirs:na,uHitAges:ra,uHitStrengths:ia},premultipliedAlpha:!0,side:t.DoubleSide,blending:t.NormalBlending}),fractureFaultWeb:H(`aegis_v4_fracture`,{vertexShader:`
attribute vec3 aMeta;
uniform float uRadius;
uniform float uShatterFrac;
varying vec2 vUv;
varying vec3 vMeta;

void main() {
  vUv = uv;
  vMeta = aMeta;
  float push = 1.0 + uShatterFrac * 0.16;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position * uRadius * push, 1.0);
}
`,fragmentShader:ct,uniforms:{uCycleTime:j,uRadius:M,uPreShake:un,uShatterFrac:N,uIntegrity:rr,uIntensity:P,uGlowIntensity:F,uRimBlend:I,uColorCore:L,uColorGrid:R,uColorRim:B},side:t.DoubleSide,blending:t.AdditiveBlending}),shatterBlastWave:H(`aegis_v4_blast`,{vertexShader:`
uniform float uRadius;
uniform float uShatterFrac;
uniform float uShatterForce;
varying vec3 vLocalDir;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;

void main() {
  vec3 d = normalize(position);
  vLocalDir = d;
  float t = clamp(uShatterFrac / 0.22, 0.0, 1.0);
  float ease = 1.0 - pow(1.0 - t, 3.0);
  float az = atan(d.z, d.x);
  float spikes = sin(az * 7.0 + d.y * 9.0) * cos(d.y * 11.0 - az * 5.0) * 0.14 * ease;
  float rScale = (mix(0.98, 1.46 * uShatterForce, ease) + spikes) * uRadius;
  vec4 wp = modelMatrix * vec4(d * rScale, 1.0);
  vWorldPos = wp.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,fragmentShader:lt,uniforms:{uCycleTime:j,uRadius:M,uShatterFrac:N,uShatterForce:tr,uIntensity:P,uGlowIntensity:F,uRimBlend:I,uColorCore:L,uColorGrid:R,uColorRim:B},premultipliedAlpha:!0,side:t.FrontSide,blending:t.NormalBlending}),shatterShockRings:H(`aegis_v4_shockrings`,{vertexShader:`
attribute vec3 aMeta;
uniform float uShatterRadius;
uniform float uShatterFrac;
varying vec2 vUv;
varying vec3 vMeta;

void main() {
  vUv = uv;
  vMeta = aMeta;
  float speedMul = aMeta.x < 0.5 ? 1.78 : (aMeta.x < 1.5 ? 1.55 : 1.38);
  float t = clamp(uShatterFrac * speedMul, 0.0, 1.0);
  float ease = 1.0 - pow(1.0 - t, 2.9);
  float rScale = mix(0.56, 1.02, ease) * uShatterRadius;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position * rScale, 1.0);
}
`,fragmentShader:ut,uniforms:{uShatterRadius:on,uShatterFrac:N,uIntensity:P,uGlowIntensity:F,uRimBlend:I,uColorCore:L,uColorGrid:R,uColorMid:z,uColorRim:B},premultipliedAlpha:!0,side:t.DoubleSide,blending:t.NormalBlending}),shatterCoreFlash:H(`aegis_v4_coreflash`,{vertexShader:`
uniform float uRadius;
uniform float uShatterFrac;
varying vec2 vUv;

void main() {
  vUv = uv;
  float worldScale = length(modelViewMatrix[0].xyz);
  float t = clamp(uShatterFrac / 0.26, 0.0, 1.0);
  float grow = mix(0.45, 1.48, 1.0 - pow(1.0 - t, 3.0));
  vec4 mvCenter = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  mvCenter.xy += (uv - 0.5) * 2.0 * uRadius * worldScale * grow;
  gl_Position = projectionMatrix * mvCenter;
}
`,fragmentShader:dt,uniforms:{uRadius:M,uShatterFrac:N,uIntensity:P,uGlowIntensity:F,uRimBlend:I,uColorCore:L,uColorGrid:R,uColorMid:z,uColorRim:B},side:t.DoubleSide,blending:t.AdditiveBlending}),shatterCrystalSplinters:H(`aegis_v4_splinters`,{vertexShader:en,fragmentShader:tn,uniforms:{uRadius:M,uShatterFrac:N,uShatterForce:tr,uDensity:cr,uIntensity:P,uGlowIntensity:F,uRimBlend:I,uColorCore:L,uColorPrimary:ur,uColorGrid:R,uColorMid:z,uColorRim:B},side:t.DoubleSide,blending:t.NormalBlending}),energySparksDrift:H(`aegis_v4_sparks`,{vertexShader:nn,fragmentShader:rn,uniforms:{uCycleTime:j,uRadius:M,uDeployFrac:sn,uSustainAge:cn,uShatterFrac:N,uReleaseFrac:ln,uShatterForce:tr,uDriftAmp:dn,uDriftSpeed:er,uDensity:cr,uIntensity:P,uGlowIntensity:F,uRimBlend:I,uColorCore:L,uColorGrid:R,uColorRim:B},side:t.DoubleSide,blending:t.AdditiveBlending})},W=(e,n,r,i)=>{let a=new t.Mesh(n,r);return a.name=e,a.renderOrder=i,c.add(a),a},G={groundCausticProjection:W(`groundCausticProjection`,ca.groundQuad,U.groundCausticProjection,5),backdropCoreHalo:W(`backdropCoreHalo`,ca.billboardQuad,U.backdropCoreHalo,8),hexArmorBack:W(`hexArmorBack`,ca.tileSolid,U.hexArmorBack,10),hexArmorFront:W(`hexArmorFront`,ca.tileSolid,U.hexArmorFront,20),shellEnvelopeMerged:W(`shellEnvelopeMerged`,V.smoothSphere,U.shellEnvelopeMerged,24),surfaceAccentsMerged:W(`surfaceAccentsMerged`,V.surfaceAccentsMerged,U.surfaceAccentsMerged,25),outerOrbitMerged:W(`outerOrbitMerged`,V.outerOrbitMerged,U.outerOrbitMerged,26),lightningArcsMerged:W(`lightningArcsMerged`,V.lightningArcsMerged,U.lightningArcsMerged,30),fractureFaultWeb:W(`fractureFaultWeb`,V.fractureWeb,U.fractureFaultWeb,33),shatterBlastWave:W(`shatterBlastWave`,V.smoothSphere,U.shatterBlastWave,34),shatterShockRings:W(`shatterShockRings`,V.shockRings,U.shatterShockRings,35),shatterCoreFlash:W(`shatterCoreFlash`,ca.billboardQuad,U.shatterCoreFlash,36),shatterCrystalSplinters:W(`shatterCrystalSplinters`,V.splinters,U.shatterCrystalSplinters,37),energySparksDrift:W(`energySparksDrift`,V.sparks,U.energySparksDrift,38)},to=Object.values(G),no={};for(let e of p)no[e]=!0;let K=0,q=`deploy`,J=!1,Y=!1,X=null,Z=null,ro=0,io=!1,ao=!1,oo=!1,so=!1,co=!1,lo=!1,uo=!1,es=()=>o.radius*o.size,ts=()=>o.centerY*o.size,ns=()=>{let e=ts();return o.groundYOffset===null?e>.01?-e+.015:-2.45*o.size:o.groundYOffset*o.size},rs=e=>e===`deploy`?`starting`:e===`sustain`?`active`:e===`shatter`||e===`releasing`?`ending`:`finished`,is=()=>Z===null?X===null?o.startDuration+o.sustainDuration+o.shatterDuration:X+o.shatterDuration:Z+h,as=()=>X===null?o.startDuration+o.sustainDuration:X;function os(){let e=es(),t=ns(),n=Math.hypot(e*Math.max(2.48,o.shatterRangeMult*1.12),Math.abs(t)),r=e*(1.35+3.9*o.shatterForce),i=o.frustumCulled&&n<=12,a=o.frustumCulled&&r<=12;for(let e=0;e<to.length;e++){let t=to[e];t.frustumCulled=t===G.energySparksDrift||t===G.shatterCrystalSplinters?a:i}}function ss(e,t=o.seed){if(!m[e])return;let n=`aegis_hex_v4_${e}_${t}`;if(n===da)return;let r=da;oa=e,da=n,V=O(da,()=>ua(oa)),G.shellEnvelopeMerged.geometry=V.smoothSphere,G.shatterBlastWave.geometry=V.smoothSphere,G.outerOrbitMerged.geometry=V.outerOrbitMerged,G.surfaceAccentsMerged.geometry=V.surfaceAccentsMerged,G.lightningArcsMerged.geometry=V.lightningArcsMerged,G.fractureFaultWeb.geometry=V.fractureWeb,G.shatterShockRings.geometry=V.shockRings,G.shatterCrystalSplinters.geometry=V.splinters,G.energySparksDrift.geometry=V.sparks,k(r)}function cs(){u.core.set(o.colorCore),u.primary.set(o.colorPrimary),u.grid.set(o.colorGrid),u.mid.set(o.colorMid),u.rim.set(o.colorRim);let e=es(),t=ts(),n=ns();for(let e=0;e<to.length;e++)to[e].position.set(0,t,0);M.value=e,on.value=e*o.shatterRangeMult,dn.value=o.tileDriftAmp,er.value=o.tileDriftSpeed,tr.value=o.shatterForce,rr.value=o.integrity,P.value=o.intensity,F.value=o.glowIntensity,ir.value=o.lightningIntensity,ar.value=o.lightningFlickerRate,I.value=o.rimBlend,cr.value=o.density,lr.value=n,os()}function Q(e,t){if(Y)return;let n=o.startDuration,r=o.sustainDuration,i=o.shatterDuration,a=is();A.value=e%1e3,j.value=e%g;let l=0,u=0,d=0,f=0,p=0;if(Z!==null&&e>=Z-1e-9)l=y(Z/n,0,1),u=Math.max(0,Z-n),f=y((e-Z)/h,0,1),J=f>=1-1e-9,q=J?`finished`:`releasing`;else if(!o.infiniteSustain||X!==null){let t=as();if(e<n-1e-9&&(X===null||e<t-1e-9))q=`deploy`,J=!1,l=y(e/n,0,1),u=0;else if(e<t-1e-9){q=`sustain`,J=!1,l=1,u=Math.max(0,e-n);let i=t-e,a=Math.min(.42,r*.28);i<a&&a>.001&&(p=x(a,0,i))}else l=y(t/n,0,1),u=Math.max(0,t-n),d=y((e-t)/i,0,1),J=d>=1-1e-9,q=J?`finished`:`shatter`}else e<n-1e-9?(q=`deploy`,l=y(e/n,0,1),u=0):(q=`sustain`,l=1,u=e-n),J=!1;sn.value=l,cn.value=u,N.value=d,ln.value=f,un.value=p;let m=x(0,.35,l)*(1-x(.03,.24,d))*(1-x(.05,.9,f));dr.value=m*.95,ei.value=m*(1+p*.24),ti.value=1.036+Math.sin(j.value*2.2)*.008-x(.58,1,p)*.045+d*.24;let _=x(0,.05,d)*(1-x(.05,.28,d));ni.value=y(+m+_*.62,0,1.3),ri.value=1.5+_*.34,ii.value=x(.32,.95,l)*(1-x(.02,.28,d))*(1-x(0,.75,f))*.96,ai.value=(1-x(0,.08,d))*(1-x(0,.75,f));let v=p>.01?x(.05,.72,p):0,b=d>.001?1-x(.4,.63,d):0,S=Math.max(v,b)*(1-x(0,.4,f));or.value=S;let C=o.lightningIntensity>.05&&S>.05?.94+.09*S*Math.sin(j.value*48*o.lightningFlickerRate):1;ro=J?0:y(x(0,.35,l)*(1-x(.18,.8,d))*(1-f)*.92*C+_*.54,0,1.48);let w=!J;c.visible=w,sr.value=+(D>0&&d<.25&&f<.5);let T=d>.001&&d<.999,E=l>.001&&d<.96&&f<.96,O=no;G.groundCausticProjection.visible=w&&O.groundCausticProjection&&o.showGroundCaustic&&l>.01&&d<.8&&f<.88;let k=O.outerCoronaHalo&&o.glowIntensity>.005&&ni.value>.005,ee=O.innerEnergyCore&&dr.value>.005;oi.value.set(+!!k,+!!ee),G.backdropCoreHalo.visible=w&&(k||ee);let te=O.hexGridWireframe&&E,ne=O.innerNestedHexLines&&E,re=te||ne;si.value.set(+!!te,+!!ne),ci.value=+!!O.hexArmorBack,li.value=+!!O.hexArmorFront,G.hexArmorBack.visible=w&&E&&(O.hexArmorBack||re),G.hexArmorFront.visible=w&&E&&(O.hexArmorFront||re);let ie=O.fresnelAuraEnvelope&&ei.value>.005,ae=O.deployScanWave&&ai.value>.005&&l>.005,oe=O.impactRippleShell&&sr.value>.5;ui.value.set(+!!ie,+!!ae,+!!oe),G.shellEnvelopeMerged.visible=w&&(ie||ae||oe);let se=O.geodesicNodeStars&&l>.08&&d<.45&&f<.78,ce=O.energyMeridianRibbons&&ii.value>.005;di.value.set(+!!se,+!!ce),G.surfaceAccentsMerged.visible=w&&(se||ce);let le=O.floatingRimPlates&&l>.16&&d<.88&&f<.88,ue=O.microHexOutlines&&l>.28&&d<.94&&f<.88;ea.value.set(+!!le,+!!ue),G.outerOrbitMerged.visible=w&&(le||ue);let de=o.lightningIntensity>.005&&S>.005,et=O.surfaceArcLightning&&de,tt=O.orbitalDischargeBolts&&de&&l>.22;if(ta.value.set(+!!et,+!!tt),G.lightningArcsMerged.visible=w&&(et||tt),G.fractureFaultWeb.visible=w&&O.fractureFaultWeb&&(p>.005||T&&d<.175||o.integrity<.45&&!T)&&f<.3,G.shatterBlastWave.visible=w&&O.shatterBlastWave&&T&&d<.23,G.shatterShockRings.visible=w&&O.shatterShockRings&&T&&d<.74,G.shatterCoreFlash.visible=w&&O.shatterCoreFlash&&T&&d<.27,G.shatterCrystalSplinters.visible=w&&O.shatterCrystalSplinters&&T&&d<.96,G.energySparksDrift.visible=w&&O.energySparksDrift&&l>.04&&d<.96&&f<.88,t){!io&&e>=0&&(io=!0,s.onDeployStart&&s.onDeployStart($)),!ao&&e>=n*o.deployActiveRatio&&Z===null&&(ao=!0,s.onShieldActive&&s.onShieldActive($)),!oo&&l>=1&&Z===null&&(oo=!0,s.onDeployComplete&&s.onDeployComplete($));let t=as();!so&&Z===null&&(!o.infiniteSustain||X!==null)&&e>=t&&(so=!0,s.onShatterStart&&s.onShatterStart($)),!co&&so&&e>=t+o.shatterDamageDelay&&(co=!0,s.onShatterDamage&&s.onShatterDamage($.getHitboxInfo(),$)),!lo&&Z!==null&&e>=Z&&(lo=!0,s.onReleaseStart&&s.onReleaseStart($)),!uo&&J&&(uo=!0,s.onComplete&&s.onComplete($))}J&&a>0&&(K=a)}function ls(e){return c.updateMatrixWorld(!0),e.set(0,ts(),0).applyMatrix4(c.matrixWorld)}function us(e,t,n=null){if(Array.isArray(e))d.set(e[0]||0,e[1]||0,e[2]||0);else if(e&&typeof e.x==`number`)d.set(e.x,e.y,e.z);else return t.set(.35,.25,.9).normalize();let r=d.length();if(r<1e-6)return t.set(0,.2,1).normalize();ls(_),c.getWorldQuaternion(v);let i=es(),a=!1;if(n&&typeof n.isDirection==`boolean`)a=n.isDirection;else{let e=d.distanceTo(_),t=Math.abs(r-1)<.06,n=Math.abs(e-i)<i*.15;a=t&&!(n&&Math.abs(r-1)>.02)}return a?t.copy(d).applyQuaternion(v.invert()).normalize():(S.copy(c.matrixWorld).invert(),d.applyMatrix4(S),d.y-=ts(),d.lengthSq()<1e-6?t.set(0,.2,1).normalize():t.copy(d).normalize())}let $={group:c,settings:o,get elapsed(){return K},get duration(){return is()},get phase(){return rs(q)},get stage(){return q},get finished(){return J},get lifecycle(){return{start:o.startDuration,end:o.shatterDuration}},get radius(){return es()},get shatterRadius(){return es()*o.shatterRangeMult},get particleCount(){let e=m[oa];return Math.round((e.splinters+e.sparks)*o.density)},get variationSeed(){return o.seed},update(e){if(Y||J||!Number.isFinite(e)||e<=0)return $;let t=e*o.speed;if(K+=t,D>0){let e=0,n=t/.85;for(let t=0;t<4;t++)w[t]>=0&&(w[t]+=n,w[t]>=1?(w[t]=-1,T[t]=0):e++);D=e}return Q(K,!0),$},seek(e){if(Y)return $;let t=Math.max(0,Number(e)||0);return K=t,X!==null&&t<X&&(X=null),Z!==null&&t<Z&&(Z=null),Q(K,!1),$},reset(e=null){if(Y)return $;if(e&&Number.isFinite(e.variationSeed)){let t=Math.floor(Math.abs(e.variationSeed))||l.seed;t!==o.seed&&(o.seed=t,ss(o.quality,o.seed))}return K=0,q=`deploy`,J=!1,X=null,Z=null,nr.value.set(0,.25,1).normalize(),function(){for(let e=0;e<4;e++)w[e]=-1,T[e]=0;E=0,D=0}(),io=!1,ao=!1,oo=!1,so=!1,co=!1,lo=!1,uo=!1,Q(0,!1),$},recycle(e=null){return e&&$.setOptions(e),$.reset()},triggerHit(e=[.45,.3,.85],t=1,n=null){if(Y||J||q===`shatter`||q===`releasing`)return $;let r=E;E=(E+1)%4;let i=w[r]<0;return us(e,C[r],n),w[r]=.001,T[r]=b(t,1,.1,2),i&&D++,Q(K,!1),s.onHit&&s.onHit({localDirection:C[r].clone(),strength:T[r],time:K},$),$},hit(e=[.45,.3,.85],t=1,n=null){return $.triggerHit(e,t,n)},shatter(e=null,t=null){return Y||q===`shatter`||q===`finished`||(e&&us(e,nr.value,t),Z=null,X=K,so=!1,co=!1,Q(K,!0)),$},release(){return Y||q===`releasing`||q===`shatter`||q===`finished`||(X=null,Z=K,lo=!1,Q(K,!0)),$},stop(){return $.release()},setHealthRatio(e){return o.integrity=b(e,o.integrity,0,1),rr.value=o.integrity,J||Q(K,!1),$},getHitboxInfo(e=null){let n=e&&e.center?e.center:new t.Vector3;ls(n);let r=c.getWorldScale(_),i=Math.max(r.x,r.y,r.z),a=es()*i,s=a*o.shatterRangeMult,l=!J&&q!==`shatter`&&q!==`releasing`&&K>=o.startDuration*o.deployActiveRatio,u=as(),d=u+o.shatterDamageDelay,f=u+Math.min(o.shatterDuration,o.shatterDamageDelay+.28),p=q===`shatter`&&K>=d&&K<=f,m=e||{};return m.center=n,m.shieldRadius=a,m.shatterRadius=s,m.phase=rs(q),m.stage=q,m.isProtecting=l,m.isShattering=q===`shatter`,m.isDamageWindowActive=p,m.integrity=o.integrity,m.elapsed=K,m},containsPoint(e){ls(_);let t=Array.isArray(e)?e[0]:e.x,n=Array.isArray(e)?e[1]:e.y,r=Array.isArray(e)?e[2]:e.z,i=t-_.x,a=n-_.y,o=r-_.z,s=c.getWorldScale(d),l=es()*Math.max(s.x,s.y,s.z);return i*i+a*a+o*o<=l*l},isInShatterRange(e){ls(_);let t=Array.isArray(e)?e[0]:e.x,n=Array.isArray(e)?e[1]:e.y,r=Array.isArray(e)?e[2]:e.z,i=t-_.x,a=n-_.y,s=r-_.z,l=c.getWorldScale(d),u=es()*o.shatterRangeMult*Math.max(l.x,l.y,l.z);return i*i+a*a+s*s<=u*u},getLightIntensity(){return ro},setOptions(e={}){if(Y||!e||typeof e!=`object`)return $;let t=J,n=o.quality,r=o.seed,i=f({...o,...e,...e.color!==void 0&&e.colorPrimary===void 0?{colorPrimary:e.color}:{}});return Object.assign(o,i),(o.quality!==n||o.seed!==r)&&ss(o.quality,o.seed),cs(),t?(J=!0,q=`finished`,c.visible=!1):Q(K,!1),$},setLayerVisible(e,t){if(e==null||e===`*`)for(let e of p)no[e]=!!t;else Object.prototype.hasOwnProperty.call(no,e)&&(no[e]=!!t);return J||Q(K,!1),$},getLayerNames(){return[...p]},async prewarm(e,n,r){if(Y||!e||!n)return!1;let i=to.map(e=>e.visible),a=c.visible;c.visible=!0;for(let e=0;e<to.length;e++)to[e].visible=!0;let o=null,s=null,l=r||(o=new t.Scene,s=c.parent,o.add(c),o);try{typeof e.compileAsync==`function`?await e.compileAsync(l,n):typeof e.compile==`function`&&e.compile(l,n)}catch{}finally{if(o&&(o.remove(c),s&&s.add(c)),!Y){for(let e=0;e<to.length;e++)to[e].visible=i[e];c.visible=a}}return!0},dispose(){if(!Y){Y=!0,J=!0,q=`finished`,c.visible=!1,k(sa),k(da);for(let e of Object.keys(U))U[e]?.dispose();c.parent&&c.parent.remove(c)}}};return cs(),Q(0,!1),$},e.disposeSharedEnergyShieldResources=function(){for(let e of D.values())for(let t of Object.values(e.geos))t?.dispose();D.clear()},e.normalizeEnergyShieldOptions=f,e})({},e),n=t.ENERGY_SHIELD,r=t.ENERGY_SHIELD_DEFAULTS,i=t.ENERGY_SHIELD_LAYER_ORDER,a=t.ENERGY_SHIELD_MAX_PARTICLES,o=t.createEnergyShieldEffect,s=t.disposeSharedEnergyShieldResources,c=t.normalizeEnergyShieldOptions,l={size:1,radius:2.2,centerY:2.45,shatterRangeMult:1.75,startDuration:.5,sustainDuration:5,shatterDuration:1,deployActiveRatio:.72,shatterDamageDelay:.06,infiniteSustain:!1,speed:1,intensity:1.12,glowIntensity:1,lightningIntensity:1.15,lightningFlickerRate:1,tileDriftAmp:1,tileDriftSpeed:1,rimBlend:1,shatterForce:1,integrity:1,density:1,showGroundCaustic:!0,groundYOffset:null,frustumCulled:!0,colorCore:`#fff2e8`,colorPrimary:`#2478ff`,colorGrid:`#68eeff`,colorMid:`#9a5eff`,colorRim:`#ff8db4`,quality:`high`,seed:40821};function u(e={}){return o({id:`energy-shield`,seed:40821,lifecycle:{start:.5,end:1}},{...l,...e})}export{n as ENERGY_SHIELD,r as ENERGY_SHIELD_DEFAULTS,i as ENERGY_SHIELD_LAYER_ORDER,a as ENERGY_SHIELD_MAX_PARTICLES,u as default,l as defaultOptions,s as disposeSharedEnergyShieldResources,c as normalizeEnergyShieldOptions};