import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);let l=1.56,u=.27,d=Object.freeze([0,.26,.56]),f=Object.freeze({duration:2.12,singleDuration:l,doubleDuration:1.83,doubleDelay:u,tripleDelays:d,start:.12,end:.65,apexTime:.13,color:`#ffb42e`,seed:202604}),p=f.duration,m=3.2,h=Object.freeze([`coreRazorBladeArc`,`outerPlasmaEdgeWave`,`calligraphicInkBackbone`,`volumetricShockShell`,`innerHarmonicSpeedArcs`,`dimensionalRiftFlare`,`supersonicShockRings`,`lacquerPaintSlashRibbons`,`microInkSprayDroplets`,`groundGougeScorchArc`,`groundDustShockPlumes`,`bladeEdgeDryBrushFibers`,`razorEnergyShards`,`risingEmberAshVortex`]),g=Object.freeze(h.reduce((e,t,n)=>(e[t]=n,e),{})),_=Object.freeze({comboMode:`triple`,hitTiming:.13,hitRange:3.2,hitArcAngle:240,hitHeight:2.6,hitCount:1,forwardAxis:`+z`,size:1,speed:1,intensity:1.08,arcSpan:1,bladeVolume:1,splatterDensity:1,inkContrast:1.05,windStrength:1,cyanBalance:1,glowIntensity:1,quality:`high`,outputColorSpace:`auto`,seed:202604,colorPrimary:`#ffb42e`,colorCyan:`#24e8ff`}),v=Object.freeze({colorCore:`#fffdf7`,colorSplatter:`#f21c08`,colorInk:`#070208`,colorWind:`#126466`}),y={high:{atlasSize:512,bladeUSegs:68,shellUSegs:56,shellVSegs:7,dustVSegs:5,shockArcSegs:36,groundAnnSegs:40,suctionRibbons:6,sprayDroplets:56,dropRadial:8,dropHeight:5,brushFibers:32,energyShards:44,emberAsh:54},medium:{atlasSize:512,bladeUSegs:52,shellUSegs:44,shellVSegs:6,dustVSegs:4,shockArcSegs:28,groundAnnSegs:32,suctionRibbons:5,sprayDroplets:38,dropRadial:7,dropHeight:5,brushFibers:22,energyShards:30,emberAsh:36},low:{atlasSize:256,bladeUSegs:38,shellUSegs:32,shellVSegs:5,dustVSegs:4,shockArcSegs:22,groundAnnSegs:24,suctionRibbons:4,sprayDroplets:24,dropRadial:6,dropHeight:4,brushFibers:14,energyShards:20,emberAsh:24}};function b(e){return e&&e!==`auto`&&y[e]?e:typeof navigator<`u`&&(navigator.hardwareConcurrency||8)<=4?`medium`:`high`}function x(e,t,n,r){let i=Number(e);return Number.isFinite(i)?i<t?t:i>n?n:i:r}function S(e,t){return typeof e==`string`&&/^#[0-9a-fA-F]{6}$/.test(e.trim())?e.trim().toLowerCase():t}function C(e){return typeof e==`string`&&/^#[0-9a-fA-F]{6}$/.test(e.trim())?e.trim().toLowerCase():null}function w(e={}){let t=e&&typeof e==`object`?e:{},n=_,r=t.quality===`low`||t.quality===`medium`||t.quality===`auto`?t.quality:`high`,i=t.outputColorSpace===`linear`||t.outputColorSpace===`srgb`?t.outputColorSpace:`auto`,a=t.forwardAxis===`+x`?`+x`:`+z`,o=Math.round(x(t.hitCount,1,3,n.hitCount)),s=o===3?3:o===2?2:1,c=n.comboMode;if(t.comboMode===`single`||t.comboMode===`double`||t.comboMode===`triple`)c=t.comboMode;else if(t.comboCount!==void 0){let e=Math.round(Number(t.comboCount));Number.isFinite(e)&&(c=e<=1?`single`:e===2?`double`:`triple`)}let l={comboMode:c,hitTiming:x(t.hitTiming,.05,.55,n.hitTiming),hitRange:x(t.hitRange,1.2,10,n.hitRange),hitArcAngle:x(t.hitArcAngle,100,360,n.hitArcAngle),hitHeight:x(t.hitHeight,.8,8,n.hitHeight),hitCount:s,forwardAxis:a,size:x(t.size,.25,3,n.size),speed:x(t.speed,.15,3,n.speed),intensity:x(t.intensity,.45,2,n.intensity),arcSpan:x(t.arcSpan,.5,1.8,n.arcSpan),bladeVolume:x(t.bladeVolume,.4,2,n.bladeVolume),splatterDensity:x(t.splatterDensity,0,1.5,n.splatterDensity),inkContrast:x(t.inkContrast,0,1.6,n.inkContrast),windStrength:x(t.windStrength,0,1.8,n.windStrength),cyanBalance:x(t.cyanBalance,0,1.8,n.cyanBalance),glowIntensity:x(t.glowIntensity,0,2,n.glowIntensity),quality:r,outputColorSpace:i,seed:Math.floor(x(t.seed,1,0x7fffffff,n.seed)),colorPrimary:S(t.colorPrimary??t.color,n.colorPrimary),colorCyan:S(t.colorCyan,n.colorCyan)},u=C(t.colorCore),d=C(t.colorSplatter),f=C(t.colorInk),p=C(t.colorWind);return u&&(l.colorCore=u),d&&(l.colorSplatter=d),f&&(l.colorInk=f),p&&(l.colorWind=p),l}function T(e){let t=e>>>0;return function(){t|=0,t=t+0x6d2b79f5|0;let e=Math.imul(t^t>>>15,1|t);return(((e=e+Math.imul(e^e>>>7,61|e)^e)^e>>>14)>>>0)/4294967296}}function E(e){return e<0?0:e>1?1:e}function D(e,t,n){let r=E((n-e)/(t-e||1e-6));return r*r*(3-2*r)}function O(e){return e>=1?1:1-2**(-10*E(e))}let k=new Map;function A(e,n){let r=`${e>>>0}:${n}`,i=k.get(r);if(i)return i.refCount+=1,i.texture;let a=T(e>>>0^0x51a7c3f9),o=new Uint8Array(n*n*4),s=1/n,c=(e,t)=>{let n=e+1,r=new Float32Array(n*(t+1));for(let i=0;i<t;i++){let t=i*n;for(let n=0;n<e;n++)r[t+n]=a();r[t+e]=r[t]}let i=t*n;for(let t=0;t<=e;t++)r[i+t]=r[t];return r},l=(e,t,n,r,i,a)=>{let o=i*t,s=Math.floor(o),c=o-s;(s%=t)<0&&(s+=t);let l=a*n,u=Math.floor(l),d=l-u;(u%=n)<0&&(u+=n);let f=c*c*(3-2*c),p=d*d*(3-2*d),m=u*r+s,h=m+r,g=e[m],_=e[m+1],v=e[h],y=e[h+1],b=g+(_-g)*f;return b+(v+(y-v)*f-b)*p},u=c(8,8),d=c(8,8),f=c(16,16),p=c(4,36),m=c(8,96),h=c(16,224),g=c(8,10),_=c(16,20),v=c(32,40),y=c(6,28),b=c(12,64),x=c(3,56),S=new Float32Array(256),C=new Float32Array(256);for(let e=0;e<16;e++)for(let t=0;t<16;t++){let n=(e<<4)+t;S[n]=t+.14+a()*.72,C[n]=e+.14+a()*.72}let w=0;for(let e=0;e<n;e++){let t=e*s;for(let e=0;e<n;e++){let n=e*s,r=(l(u,8,8,9,n,t)-.5)*.14,i=(l(d,8,8,9,n+.37,t+.19)-.5)*.14,a=(l(f,16,16,17,n+r,t+i)-.5)*.055,c=n+r+a,T=t+i-a,E=l(p,4,36,5,n+r*.4,t+i*.75),D=l(m,8,96,9,n+.19,t+i*.55+a*.6),O=l(h,16,224,17,n+.43,t+a*.5),k=(E*.44+D*.36+O*.2-.22)*1.7857143,A=k<0?0:k>1?1:k,ee=A*A*(3-2*A),j=c+T*.28,M=l(g,8,10,9,j,T),N=l(_,16,20,17,j+.23,T-.17),P=l(v,32,40,33,j-.11,T+.31),te=M*.5+N*.32+P*.18,F=1-Math.abs(l(y,6,28,7,c,T)*2-1),I=1-Math.abs(l(b,12,64,13,n+r*.5,t+i*.6)*2-1),L=(l(x,3,56,4,n,t+i*.25)-.28)*1.9230769,ne=L<0?0:L>1?1:L,R=F*F,z=I*I*Math.sqrt(I),B=R*.45+z*.28+ne*ne*(3-2*ne)*.42;B>1&&(B=1);let V=n+r*.45;V=(V-Math.floor(V))*16;let H=t+i*.45;H=(H-Math.floor(H))*16;let re=V|0,U=H|0,W=99,G=99;for(let e=-1;e<=1;e++){let t=U+e,n=(t&15)<<4,r=t<0?-16:t>=16?16:0;for(let e=-1;e<=1;e++){let t=re+e,i=t&15,a=t<0?-16:t>=16?16:0,o=n+i,s=S[o]+a-V,c=C[o]+r-H,l=s*s+c*c;l<W?(G=W,W=l):l<G&&(G=l)}}let K=Math.sqrt(W),q=(Math.sqrt(G)-K-.02)*3.846,J=q<0?0:q>1?1:q,ie=1-J*J*(3-2*J),ae=1-(K*1.1>1?1:K*1.1),Y=ie*.72+ae*.28;o[w++]=ee*255|0,o[w++]=te*255|0,o[w++]=B*255|0,o[w++]=Y*255|0}}let E=new t.DataTexture(o,n,n,t.RGBAFormat);return E.wrapS=t.RepeatWrapping,E.wrapT=t.RepeatWrapping,E.minFilter=t.LinearMipmapLinearFilter,E.magFilter=t.LinearFilter,E.generateMipmaps=!0,E.needsUpdate=!0,k.set(r,{texture:E,refCount:1}),E}function ee(e,t){let n=`${e>>>0}:${t}`,r=k.get(n);r&&(--r.refCount,r.refCount<=0&&(r.texture.dispose(),k.delete(n)))}let j=Object.freeze([0,1.44,0]),M=m,N=new t.Euler(.25,0,-.24,`YXZ`),P=new t.Matrix4().makeRotationFromEuler(N),te=new t.Matrix3().setFromMatrix4(P),F=te.clone().invert(),I=240*Math.PI/180;function L(e){let n=new t.Matrix4().makeRotationFromEuler(new t.Euler(e.rx,e.ry,e.rz+(e.reverse?Math.PI:0),`YXZ`)),r=new t.Matrix3().setFromMatrix4(n),i=r.clone().multiply(F);return Object.freeze({...e,sweepSign:e.reverse?-1:1,localCenterY:e.centerY/e.scale,tiltMat3:r,normalDeltaMat3:i})}let ne=Object.freeze({single:Object.freeze([L({delay:0,rx:.25,ry:0,rz:-.24,reverse:!1,scale:1,centerY:1.44,arcMul:1,intensityMul:1,damageWeight:1,label:`fierceCleave`})]),double:Object.freeze([L({delay:0,rx:.06,ry:.05,rz:.26,reverse:!1,scale:.92,centerY:1.76,arcMul:.94,intensityMul:.96,damageWeight:.44,label:`comboSlash1`}),L({delay:u,rx:.02,ry:-.04,rz:-.1,reverse:!0,scale:1.08,centerY:1.78,arcMul:1.05,intensityMul:1.12,damageWeight:.56,label:`comboSlash2Finisher`})]),triple:Object.freeze([L({delay:d[0],rx:.06,ry:.05,rz:.26,reverse:!1,scale:.9,centerY:1.76,arcMul:.92,intensityMul:.94,damageWeight:.26,label:`comboSlash1`}),L({delay:d[1],rx:.06,ry:-.05,rz:-.26,reverse:!0,scale:.96,centerY:1.78,arcMul:.96,intensityMul:1.02,damageWeight:.3,label:`comboSlash2`}),L({delay:d[2],rx:0,ry:0,rz:-.04,reverse:!1,scale:1.14,centerY:1.78,arcMul:1.08,intensityMul:1.16,damageWeight:.44,label:`comboSlash3Finisher`})])});function R(e){let t=e.getAttribute(`position`),n=e.getIndex();if(t&&n){let e=n.array,r=0;for(let n=0;n<e.length;n+=3){let i=e[n],a=e[n+1],o=e[n+2],s=t.getX(i),c=t.getY(i),l=t.getZ(i),u=t.getX(a),d=t.getY(a),f=t.getZ(a),p=t.getX(o),m=t.getY(o),h=t.getZ(o);r+=s*(d*h-f*m)+c*(f*p-u*h)+l*(u*m-d*p)}if(r<0){for(let t=0;t<e.length;t+=3){let n=e[t+1];e[t+1]=e[t+2],e[t+2]=n}n.needsUpdate=!0}}return e.computeVertexNormals(),e.computeBoundingSphere(),e}function z(e){let n=0,r=0,i=Object.keys(e[0].attributes),a={};for(let t of i)a[t]=e[0].attributes[t].itemSize;for(let t of e)n+=t.attributes.position.count,r+=t.index.count;let o=new t.BufferGeometry;for(let r of i){let i=a[r],s=new Float32Array(n*i),c=0;for(let t of e)s.set(t.attributes[r].array,c),c+=t.attributes[r].array.length;o.setAttribute(r,new t.BufferAttribute(s,i))}let s=n>65535?new Uint32Array(r):new Uint16Array(r),c=0,l=0;for(let t of e){let e=t.index.array;for(let t=0;t<e.length;t++)s[c+t]=e[t]+l;c+=e.length,l+=t.attributes.position.count,t.dispose()}return o.setIndex(new t.BufferAttribute(s,1)),o.boundingSphere=new t.Sphere(new t.Vector3(0,1.4,0),5.6),o}function B(e,n,r){let i=e.attributes.position.array,a=e.attributes.normal.array,o=e.attributes.uv.array,s=e.index.array,c=e.attributes.position.count,l=s.length,u=n.length,d=new Float32Array(u*c*3),f=new Float32Array(u*c*3),p=new Float32Array(u*c*2),m=new Float32Array(u*c*4),h=new Float32Array(u*c*4),g=new Float32Array(u*c*4),_=new Float32Array(u*c*4),v=u*c>65535?new Uint32Array(u*l):new Uint16Array(u*l),y=new Float32Array(4),b=new Float32Array(4),x=new Float32Array(4),S=new Float32Array(4);for(let e=0;e<u;e++){r(n[e],e,y,b,x,S);let t=e*c;d.set(i,t*3),f.set(a,t*3),p.set(o,t*2);for(let e=0;e<c;e++){let n=(t+e)*4;m[n]=y[0],m[n+1]=y[1],m[n+2]=y[2],m[n+3]=y[3],h[n]=b[0],h[n+1]=b[1],h[n+2]=b[2],h[n+3]=b[3],g[n]=x[0],g[n+1]=x[1],g[n+2]=x[2],g[n+3]=x[3],_[n]=S[0],_[n+1]=S[1],_[n+2]=S[2],_[n+3]=S[3]}let u=e*l;for(let e=0;e<l;e++)v[u+e]=s[e]+t}e.dispose();let C=new t.BufferGeometry;return C.setAttribute(`position`,new t.BufferAttribute(d,3)),C.setAttribute(`normal`,new t.BufferAttribute(f,3)),C.setAttribute(`uv`,new t.BufferAttribute(p,2)),C.setAttribute(`aInstA`,new t.BufferAttribute(m,4)),C.setAttribute(`aInstB`,new t.BufferAttribute(h,4)),C.setAttribute(`aInstC`,new t.BufferAttribute(g,4)),C.setAttribute(`aMeta`,new t.BufferAttribute(_,4)),C.setIndex(new t.BufferAttribute(v,1)),C.boundingSphere=new t.Sphere(new t.Vector3(0,1.4,0),6.2),C}function V(e,n=68){let{outerRadius:r=M,maxWidth:i=1.54,maxThick:a=.24,heightOffset:o=0,camberArch:s=.16,layerId:c=2,styleId:l=0}=e,u=[[0,0],[.28,.48],[.64,1],[.86,.62],[1,0],[.86,-.52],[.64,-.82],[.28,-.38]],d=u.length,f=(n+1)*d,p=new Float32Array(f*3),m=new Float32Array(f*2),h=new Float32Array(f*4),g=new Float32Array(f*4),_=I*.5,v=new t.Vector3;for(let e=0;e<=n;e++){let t=e/n,f=-_+t*I,y=Math.PI*.5+f,b=Math.sin(t**.78*Math.PI)**.62,x=i*Math.max(.03,b*(.72+.38*Math.sin(t*Math.PI*.85))),S=a*Math.max(.02,Math.sin(t*Math.PI)**.55),C=.34-t*.62+Math.sin(t*Math.PI)*.14+o;for(let n=0;n<d;n++){let[i,a]=u[n],o=r-(1-i)*x,_=Math.sin(i*Math.PI)*s*Math.sin(t*Math.PI),b=C+_+a*S*.5;v.set(Math.cos(y)*o,b,Math.sin(y)*o).applyMatrix4(P);let w=e*d+n;p[w*3]=v.x+j[0],p[w*3+1]=v.y+j[1],p[w*3+2]=v.z+j[2],m[w*2]=t,m[w*2+1]=i,h[w*4]=f,h[w*4+1]=o,h[w*4+2]=C+_,h[w*4+3]=a*S*.5,g[w*4]=c,g[w*4+1]=l,g[w*4+2]=Math.abs(a),g[w*4+3]=Math.sin(i*Math.PI)}}let y=new Uint16Array((n*d*2+12)*3),b=0;for(let e=0;e<n;e++)for(let t=0;t<d;t++){let n=(t+1)%d,r=e*d+t,i=(e+1)*d+t,a=(e+1)*d+n,o=e*d+n;y[b++]=r,y[b++]=i,y[b++]=a,y[b++]=r,y[b++]=a,y[b++]=o}y[b++]=0,y[b++]=7,y[b++]=1,y[b++]=1,y[b++]=7,y[b++]=6,y[b++]=1,y[b++]=6,y[b++]=2,y[b++]=2,y[b++]=6,y[b++]=5,y[b++]=2,y[b++]=5,y[b++]=3,y[b++]=3,y[b++]=5,y[b++]=4;let x=n*d;y[b++]=x+0,y[b++]=x+1,y[b++]=x+7,y[b++]=x+1,y[b++]=x+6,y[b++]=x+7,y[b++]=x+1,y[b++]=x+2,y[b++]=x+6,y[b++]=x+2,y[b++]=x+5,y[b++]=x+6,y[b++]=x+2,y[b++]=x+3,y[b++]=x+5,y[b++]=x+3,y[b++]=x+4,y[b++]=x+5;let S=new t.BufferGeometry;return S.setAttribute(`position`,new t.BufferAttribute(p,3)),S.setAttribute(`uv`,new t.BufferAttribute(m,2)),S.setAttribute(`aPolar`,new t.BufferAttribute(h,4)),S.setAttribute(`aMeta`,new t.BufferAttribute(g,4)),S.setIndex(new t.BufferAttribute(y,1)),R(S)}function H(e,n=56,r=7){let{outerRadius:i=3.3400000000000003,width:a=.72,heightOffset:o=0,domeArch:s=.35,lipFlareY:c=.28,spanStart:l=0,spanEnd:u=1,radialSpiral:d=0,layerId:f=3,styleId:p=0,ribbonSlot:m=0}=e,h=n+1,g=r+1,_=h*g,v=new Float32Array(_*3),y=new Float32Array(_*3),b=new Float32Array(_*2),x=new Float32Array(_*4),S=new Float32Array(_*4),C=I*.5,w=new t.Vector3;for(let e=0;e<=n;e++){let t=e/n,h=l+t*(u-l),_=-C+h*I,T=Math.PI*.5+_,E=Math.sin(t**.8*Math.PI)**.52,D=a*Math.max(.08,E),O=i+(t-.5)*d,k=.34-h*.62+Math.sin(h*Math.PI)*.14+o;for(let n=0;n<=r;n++){let i=n/r,a=O-(1-i)*D,o=Math.sin(i*Math.PI)*s*Math.sin(t*Math.PI),l=i**1.8*c*Math.sin(t*Math.PI),u=k+o+l;w.set(Math.cos(T)*a,u,Math.sin(T)*a).applyMatrix4(P);let d=e*g+n;v[d*3]=w.x+j[0],v[d*3+1]=w.y+j[1],v[d*3+2]=w.z+j[2];let h=Math.cos(i*Math.PI)*.45;w.set(Math.cos(T)*h,.88,Math.sin(T)*h).normalize().applyMatrix4(P),y[d*3]=w.x,y[d*3+1]=w.y,y[d*3+2]=w.z,b[d*2]=t,b[d*2+1]=i,x[d*4]=_,x[d*4+1]=a,x[d*4+2]=u,x[d*4+3]=o+l,S[d*4]=m,S[d*4+1]=f,S[d*4+2]=p,S[d*4+3]=Math.sin(i*Math.PI)}}let T=new Uint16Array(n*r*6),E=0;for(let e=0;e<n;e++)for(let t=0;t<r;t++){let n=e*g+t,r=(e+1)*g+t,i=(e+1)*g+(t+1),a=e*g+(t+1);T[E++]=n,T[E++]=a,T[E++]=r,T[E++]=r,T[E++]=a,T[E++]=i}let D=new t.BufferGeometry;return D.setAttribute(`position`,new t.BufferAttribute(v,3)),D.setAttribute(`normal`,new t.BufferAttribute(y,3)),D.setAttribute(`uv`,new t.BufferAttribute(b,2)),D.setAttribute(`aPolar`,new t.BufferAttribute(x,4)),D.setAttribute(`aMeta`,new t.BufferAttribute(S,4)),D.setIndex(new t.BufferAttribute(T,1)),D.computeVertexNormals(),D.computeBoundingSphere(),D}function re(e=40,n=56,r=5){let i=I*.5,a=(e+1)*2,o=new Float32Array(a*3),s=new Float32Array(a*2),c=new Float32Array(a*4),l=new Float32Array(a*4);for(let t=0;t<=e;t++){let n=t/e,r=-i+n*I,a=Math.PI*.5+r,u=Math.cos(a),d=Math.sin(a);for(let e=0;e<2;e++){let i=e===0?.42:1.25,a=M*i,f=t*2+e;o[f*3]=u*a,o[f*3+1]=.018,o[f*3+2]=d*a,s[f*2]=n,s[f*2+1]=i,c[f*4]=r,c[f*4+1]=a,c[f*4+2]=.018,c[f*4+3]=0,l[f*4]=0,l[f*4+1]=g.groundGougeScorchArc,l[f*4+2]=i,l[f*4+3]=0}}let u=new Uint16Array(e*6),d=0;for(let t=0;t<e;t++){let e=t*2,n=e+2,r=e+3,i=e+1;u[d++]=e,u[d++]=i,u[d++]=n,u[d++]=n,u[d++]=i,u[d++]=r}let f=new t.BufferGeometry;f.setAttribute(`position`,new t.BufferAttribute(o,3)),f.setAttribute(`uv`,new t.BufferAttribute(s,2)),f.setAttribute(`aPolar`,new t.BufferAttribute(c,4)),f.setAttribute(`aMeta`,new t.BufferAttribute(l,4)),f.setIndex(new t.BufferAttribute(u,1));let p=n+1,m=r+1,h=p*m,_=new Float32Array(h*3),v=new Float32Array(h*2),y=new Float32Array(h*4),b=new Float32Array(h*4);for(let e=0;e<=n;e++){let t=e/n,a=-i+t*I,o=Math.PI*.5+a,s=Math.sin(t*Math.PI)**.58,c=Math.cos(o),l=Math.sin(o);for(let n=0;n<=r;n++){let i=n/r,o=(i*.88-i**2.5*.14)*(.45+.55*s),u=M*.94+o,d=.02+Math.sin(i*Math.PI*.78)*.62*s,f=e*m+n;_[f*3]=c*u,_[f*3+1]=d,_[f*3+2]=l*u,v[f*2]=t,v[f*2+1]=i,y[f*4]=a,y[f*4+1]=u,y[f*4+2]=d,y[f*4+3]=i,b[f*4]=1,b[f*4+1]=g.groundDustShockPlumes,b[f*4+2]=0,b[f*4+3]=0}}let x=new Uint16Array(n*r*6),S=0;for(let e=0;e<n;e++)for(let t=0;t<r;t++){let n=e*m+t,r=(e+1)*m+t,i=(e+1)*m+(t+1),a=e*m+(t+1);x[S++]=n,x[S++]=a,x[S++]=r,x[S++]=r,x[S++]=a,x[S++]=i}let C=new t.BufferGeometry;return C.setAttribute(`position`,new t.BufferAttribute(_,3)),C.setAttribute(`uv`,new t.BufferAttribute(v,2)),C.setAttribute(`aPolar`,new t.BufferAttribute(y,4)),C.setAttribute(`aMeta`,new t.BufferAttribute(b,4)),C.setIndex(new t.BufferAttribute(x,1)),z([f,C])}function U(e=8,n=5){let r=n-1,i=2+r*e,a=new Float32Array(i*3),o=new Float32Array(i*2);a[0]=0,a[1]=.24,a[2]=0,o[0]=.5,o[1]=1;let s=i-1;a[s*3]=0,a[s*3+1]=-.22,a[s*3+2]=0,o[s*2]=.5,o[s*2+1]=0;for(let t=0;t<r;t++){let r=(t+1)/n,i=r*Math.PI,s=Math.sin(i)*.28,c=Math.cos(i)*.23;for(let n=0;n<e;n++){let i=n/e*Math.PI*2,l=s*(1+.14*Math.cos(i*2+r*1.4)+.08*Math.sin(i*3-r*2.1)),u=1+t*e+n;a[u*3]=Math.cos(i)*l*1.18,a[u*3+1]=c,a[u*3+2]=Math.sin(i)*l*.94,o[u*2]=n/e,o[u*2+1]=1-r}}let c=new Uint16Array((e*2+(r-1)*e*2)*3),l=0;for(let t=0;t<e;t++){let n=(t+1)%e;c[l++]=0,c[l++]=1+n,c[l++]=1+t}for(let t=0;t<r-1;t++){let n=1+t*e,r=1+(t+1)*e;for(let t=0;t<e;t++){let i=(t+1)%e;c[l++]=n+t,c[l++]=n+i,c[l++]=r+i,c[l++]=n+t,c[l++]=r+i,c[l++]=r+t}}let u=1+(r-1)*e;for(let t=0;t<e;t++){let n=(t+1)%e;c[l++]=s,c[l++]=u+t,c[l++]=u+n}let d=new t.BufferGeometry;return d.setAttribute(`position`,new t.BufferAttribute(a,3)),d.setAttribute(`uv`,new t.BufferAttribute(o,2)),d.setIndex(new t.BufferAttribute(c,1)),R(d)}function W(e=.46,n=.64,r=.017,i=.017){let a=new Float32Array([e,0,0,.08,i,0,.08,0,r,.08,-i,0,.08,0,-r,-n,0,0]),o=new Float32Array([1,.5,.55,1,.55,.5,.55,0,.55,.5,0,.5]),s=new Uint16Array([0,2,1,0,3,2,0,4,3,0,1,4,5,1,2,5,2,3,5,3,4,5,4,1]),c=new t.BufferGeometry;return c.setAttribute(`position`,new t.BufferAttribute(a,3)),c.setAttribute(`uv`,new t.BufferAttribute(o,2)),c.setIndex(new t.BufferAttribute(s,1)),R(c)}function G(e=36){let n=176*Math.PI/180,r=(e+1)*4,i=new Float32Array(r*3),a=new Float32Array(r*3),o=new Float32Array(r*2);for(let t=0;t<=e;t++){let r=t/e,s=Math.PI*.5+(r-.5)*n,c=Math.cos(s),l=Math.sin(s),u=Math.sin(r*Math.PI)**.62,d=.14*Math.max(.06,u),f=.09*u;for(let e=0;e<4;e++){let n=e/3,s=1-(1-n)*d,p=Math.sin(n*Math.PI)*f+(n-.5)*.04*u,m=t*4+e;i[m*3]=c*s,i[m*3+1]=p,i[m*3+2]=l*s,a[m*3]=c*.42,a[m*3+1]=.9,a[m*3+2]=l*.42,o[m*2]=r,o[m*2+1]=n}}let s=new Uint16Array(e*3*6),c=0;for(let t=0;t<e;t++)for(let e=0;e<3;e++){let n=t*4+e,r=(t+1)*4+e,i=(t+1)*4+(e+1),a=t*4+(e+1);s[c++]=n,s[c++]=a,s[c++]=r,s[c++]=r,s[c++]=a,s[c++]=i}let l=new t.BufferGeometry;return l.setAttribute(`position`,new t.BufferAttribute(i,3)),l.setAttribute(`normal`,new t.BufferAttribute(a,3)),l.setAttribute(`uv`,new t.BufferAttribute(o,2)),l.setIndex(new t.BufferAttribute(s,1)),l.computeVertexNormals(),l}function K(e,n,r){let i=e?[[1,.1,0,1.95,.044],[-1,-.1,0,1.95,.044],[-.1,1,.06,.9,.036],[.1,-1,-.06,.76,.032],[0,.1,1,.72,.032],[0,-.1,-1,.72,.032]]:[[1,.08,0,1.38,.048],[-1,-.08,0,1.38,.048],[0,1,0,.98,.04],[0,-1,0,.98,.04],[0,0,1,.82,.036],[0,0,-1,.82,.036]],a=[],o=new t.Vector3,s=new t.Quaternion,c=new t.Vector3(1,0,0),l=new t.Vector3;for(let e=0;e<i.length;e++){let[u,d,f,p,m]=i[e];o.set(u,d,f).normalize(),s.setFromUnitVectors(c,o);let h=W(p,m*1.4,m,m),g=h.attributes.position,_=g.count,v=new Float32Array(_*4),y=new Float32Array(_*4),b=new Float32Array(_*4),x=new Float32Array(_*4);for(let e=0;e<_;e++){l.fromBufferAttribute(g,e).applyQuaternion(s),g.setXYZ(e,l.x,l.y,l.z);let t=E(l.length()/Math.max(.01,p));x[e*4]=n,x[e*4+1]=r,x[e*4+2]=t,x[e*4+3]=0}h.setAttribute(`aInstA`,new t.BufferAttribute(v,4)),h.setAttribute(`aInstB`,new t.BufferAttribute(y,4)),h.setAttribute(`aInstC`,new t.BufferAttribute(b,4)),h.setAttribute(`aMeta`,new t.BufferAttribute(x,4)),h.computeVertexNormals(),a.push(h)}return z(a)}function q(e=8,n=.82,r=.018){let i=(e+1)*2,a=new Float32Array(i*3),o=new Float32Array(i*3),s=new Float32Array(i*2);for(let t=0;t<=e;t++){let i=t/e,c=(i-.5)*n,l=Math.sin(i*Math.PI)**.65,u=r*Math.max(.08,l),d=Math.sin(c),f=Math.cos(c)-1,p=l*.06,m=t*2;a[m*3]=d,a[m*3+1]=p+u,a[m*3+2]=f,o[m*3]=0,o[m*3+1]=1,o[m*3+2]=0,s[m*2]=i,s[m*2+1]=0;let h=m+1;a[h*3]=d,a[h*3+1]=p-u,a[h*3+2]=f,o[h*3]=0,o[h*3+1]=1,o[h*3+2]=0,s[h*2]=i,s[h*2+1]=1}let c=new Uint16Array(e*6),l=0;for(let t=0;t<e;t++){let e=t*2,n=e+1,r=e+2,i=e+3;c[l++]=e,c[l++]=r,c[l++]=n,c[l++]=n,c[l++]=r,c[l++]=i}let u=new t.BufferGeometry;return u.setAttribute(`position`,new t.BufferAttribute(a,3)),u.setAttribute(`normal`,new t.BufferAttribute(o,3)),u.setAttribute(`uv`,new t.BufferAttribute(s,2)),u.setIndex(new t.BufferAttribute(c,1)),u}let J=new Map;function ie(e,t){let n=`${e}:${t>>>0}`,r=J.get(n);if(r)return r.refCount+=1,r.geos;let i=y[e]||y.high,a=T(t>>>0),o=re(i.groundAnnSegs,i.shellUSegs,i.dustVSegs),s=z([H({outerRadius:3.6,width:.8,heightOffset:.06,domeArch:.14,lipFlareY:.48,spanStart:.02,spanEnd:1,radialSpiral:.16,layerId:g.outerPlasmaEdgeWave,styleId:0,ribbonSlot:0},i.shellUSegs,i.shellVSegs),H({outerRadius:3.06,width:1.48,heightOffset:-.09,domeArch:.1,lipFlareY:-.1,spanStart:0,spanEnd:.99,radialSpiral:-.08,layerId:g.calligraphicInkBackbone,styleId:1,ribbonSlot:1},i.shellUSegs,Math.max(5,i.shellVSegs-1)),H({outerRadius:3.8200000000000003,width:1.88,heightOffset:.1,domeArch:.86,lipFlareY:.24,spanStart:.04,spanEnd:.98,radialSpiral:.22,layerId:g.volumetricShockShell,styleId:2,ribbonSlot:2},i.shellUSegs,i.shellVSegs),H({outerRadius:M*.64,width:.11,heightOffset:.12,domeArch:.04,lipFlareY:.04,spanStart:.08,spanEnd:.92,radialSpiral:.08,layerId:g.innerHarmonicSpeedArcs,styleId:3,ribbonSlot:3},Math.floor(i.shellUSegs*.78),3),H({outerRadius:M*.51,width:.075,heightOffset:.24,domeArch:.03,lipFlareY:.03,spanStart:.14,spanEnd:.86,radialSpiral:-.06,layerId:g.innerHarmonicSpeedArcs,styleId:3,ribbonSlot:4},Math.floor(i.shellUSegs*.72),3)]),c=V({outerRadius:M,maxWidth:1.54,maxThick:.24,heightOffset:0,camberArch:.16,layerId:g.coreRazorBladeArc,styleId:0},i.bladeUSegs),l=z([H({outerRadius:3.12,width:1.38,heightOffset:.1,domeArch:.24,lipFlareY:-.05,spanStart:.03,spanEnd:.99,radialSpiral:.14,layerId:g.lacquerPaintSlashRibbons,styleId:0,ribbonSlot:0},i.shellUSegs,i.shellVSegs),H({outerRadius:2.7,width:.72,heightOffset:.22,domeArch:.28,lipFlareY:.12,spanStart:.16,spanEnd:.92,radialSpiral:.2,layerId:g.lacquerPaintSlashRibbons,styleId:0,ribbonSlot:1},Math.floor(i.shellUSegs*.84),Math.max(5,i.shellVSegs-1))]),u=[];for(let e=0;e<i.suctionRibbons;e++)u.push({ang0:e/i.suctionRibbons*Math.PI*2+a()*.4,tiltX:(a()-.5)*1.1,tiltZ:(a()-.5)*1.1,rStart:1.35+a()*.75,spin:(3.8+a()*2.4)*(e%2==0?1:-1),scale:.72+a()*.42,isCyan:+(e%2==0)});let d=[];for(let e=0;e<i.sprayDroplets;e++){let t=a(),n=t<.5?.42+a()*.2:t<.85?.72+a()*.22:.2+a()*.16,r=a(),o=r<.08?.2+a()*.07:r<.32?.12+a()*.07:.055+a()*.055,s=a()<.74;d.push({uArc:n,rOff:s?.24+a()*.68:-1.28+a()*.45,yOff:(a()-.42)*.58,outSpeed:1.25+a()*2.55,tanSpeed:1.85+a()*3.15,upVel:.45+a()*1.65,gravity:2.15+a()*1.25,scale:o,stretch:1.02+a()*.28,roll:a()*Math.PI*2,tumble:(a()-.5)*4.5,life:.42+a()*.44,colorMode:a()<.28?4:3,normIdx:e/Math.max(1,i.sprayDroplets)})}let f=[];for(let e=0;e<i.brushFibers;e++){let t=+(e%3==0);f.push({u0:.08+a()*.72,uSpeed:.48+a()*.42,rOff:t>.5?.12+a()*.24:-.52+a()*.55,yOff:(a()-.45)*.32,scale:.55+a()*.62,roll:(a()-.5)*.45,life:.34+a()*.28,isCyan:t})}let p=[];for(let e=0;e<i.energyShards;e++){let e=.14+a()*.8;p.push({uArc:e,rOff:-.25+a()*.45,yOff:(a()-.45)*.46,tanSpeed:4.2+a()*4.5,outSpeed:1.2+a()*2.4,upVel:(a()-.35)*2.2,len:.42+a()*.56,thick:.62+a()*.6,life:.28+a()*.36,colorSlot:a()})}let m=[];for(let e=0;e<i.emberAsh;e++)m.push({uArc:.06+a()*.88,rOff:-.95+a()*1.15,yOff:-.35+a()*.72,swirlSpeed:.45+a()*.85,riseVel:.62+a()*1.15,radialDrift:.25+a()*.75,phase:a()*Math.PI*2,scale:.42+a()*.78,tDelay:.16+a()*.36,life:.65+a()*.62,colorMode:e%3==0?4:e%3==1?5:6});let h={groundWakeGeo:o,unifiedRibbonGeo:s,heroBladeGeo:c,lacquerGeo:l,particleBeadsGeo:z([B(U(i.dropRadial,i.dropHeight),d,(e,t,n,r,i,a)=>{n[0]=e.uArc,n[1]=e.rOff,n[2]=e.yOff,n[3]=.11+e.uArc*.14,r[0]=e.tanSpeed,r[1]=e.outSpeed,r[2]=e.upVel,r[3]=e.gravity,i[0]=e.scale,i[1]=e.stretch,i[2]=e.life,i[3]=e.roll,a[0]=0,a[1]=e.colorMode,a[2]=e.normIdx,a[3]=e.tumble}),B(W(.085,.1,.026,.015),m,(e,t,n,r,i,a)=>{n[0]=e.uArc,n[1]=e.rOff,n[2]=e.yOff,n[3]=e.tDelay,r[0]=e.swirlSpeed,r[1]=e.radialDrift,r[2]=e.riseVel,r[3]=e.phase,i[0]=e.scale,i[1]=1.45,i[2]=e.life,i[3]=e.phase,a[0]=1,a[1]=e.colorMode,a[2]=0,a[3]=0})]),additiveDoubleGeo:z([B(G(i.shockArcSegs),[{delay:0,dur:.36,rStart:3.18,rEnd:4.55,yOff:.14,yawOff:0},{delay:.03,dur:.4,rStart:3.3,rEnd:4.88,yOff:-.18,yawOff:.34},{delay:.06,dur:.34,rStart:3.05,rEnd:4.25,yOff:.42,yawOff:-.32}],(e,t,n,r,i,a)=>{n[0]=.16+e.delay,n[1]=e.dur,n[2]=e.rStart,n[3]=e.rEnd,r[0]=e.yOff,r[1]=e.yawOff,r[2]=0,r[3]=0,i[0]=0,i[1]=0,i[2]=0,i[3]=0,a[0]=1,a[1]=g.supersonicShockRings,a[2]=1,a[3]=0}),B(q(7,.82,.018),f,(e,t,n,r,i,a)=>{n[0]=e.u0,n[1]=e.uSpeed,n[2]=e.rOff,n[3]=.1+e.u0*.14,r[0]=e.yOff,r[1]=e.scale,r[2]=e.life,r[3]=e.roll,i[0]=e.isCyan,i[1]=0,i[2]=0,i[3]=0,a[0]=2,a[1]=g.bladeEdgeDryBrushFibers,a[2]=e.isCyan,a[3]=0})]),additiveFrontGeo:z([K(!0,1,g.dimensionalRiftFlare),B(W(.46,.64,.017,.017),p,(e,t,n,r,i,a)=>{let o=e.colorSlot<.35?0:e.colorSlot<.72?1:2;n[0]=e.uArc,n[1]=e.rOff,n[2]=e.yOff,n[3]=.11+e.uArc*.14,r[0]=e.tanSpeed,r[1]=e.outSpeed,r[2]=e.upVel,r[3]=e.life,i[0]=e.len,i[1]=e.thick,i[2]=o,i[3]=0,a[0]=2,a[1]=g.razorEnergyShards,a[2]=0,a[3]=o})])};return J.set(n,{geos:h,refCount:1}),h}function ae(e,t){let n=`${e}:${t>>>0}`,r=J.get(n);if(r&&(--r.refCount,r.refCount<=0)){for(let e of Object.values(r.geos))e.dispose();J.delete(n)}}let Y=`
uniform float uEncodeSrgb;
vec3 finalizeOutColor(vec3 col) {
  if (uEncodeSrgb > 0.5) {
    vec3 c = max(col, vec3(0.0));
    float maxC = max(c.r, max(c.g, c.b));
    if (maxC > 0.92) {
      float compressed = 0.92 + (maxC - 0.92) / (1.0 + (maxC - 0.92) * 0.85);
      c *= compressed / maxC;
    }
    c = clamp(c, 0.0, 1.0);
    return mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
  }
  return col;
}
`,X=`
uniform float uArcAngleScale;
uniform float uArcSpan;
uniform float uBladeVolume;
uniform float uSlashCenterY;
uniform mat3 uSlashTiltMat;
uniform mat3 uNormalDeltaMat;

vec3 evalDeformedSlashPos(vec4 polar, float thickBoost) {
  float theta = 1.57079633 + polar.x * uArcAngleScale;
  float r = polar.y * uArcSpan;
  float ly = polar.z + polar.w * thickBoost;
  return uSlashTiltMat * vec3(cos(theta) * r, ly, sin(theta) * r) + vec3(0.0, uSlashCenterY, 0.0);
}
`,oe=`
void evalUnifiedSlashGPU(
  float u, float radius, float heightOffset, float arcScale, float spanScale,
  mat3 tiltMat, float centerY, out vec3 pos, out vec3 tanDir, out vec3 radDir
) {
  float halfSpan = 2.0943951 * arcScale;
  float theta = 1.57079633 - halfSpan + u * (halfSpan * 2.0);
  float r = radius * spanScale;
  float c = cos(theta);
  float s = sin(theta);
  float hy = (0.34 - u * 0.62) + sin(u * 3.14159265) * 0.14 + heightOffset;
  vec3 p0 = tiltMat * vec3(c * r, hy, s * r) + vec3(0.0, centerY, 0.0);
  p0.y = max(0.08, p0.y);
  pos = p0;

  // Analytical tangent derivative along sweep u!
  float dTheta = halfSpan * 2.0;
  float dHy = -0.62 + cos(u * 3.14159265) * 0.43982297;
  vec3 rawTan = tiltMat * vec3(-s * r * dTheta, dHy, c * r * dTheta);
  tanDir = normalize(rawTan);
  vec2 xz = vec2(p0.x, p0.z);
  float lenXZ = max(0.001, length(xz));
  radDir = vec3(xz.x / lenXZ, 0.0, xz.y / lenXZ);
}

mat3 alignXAxisToDir(vec3 dir, float roll) {
  vec3 x = normalize(dir);
  vec3 upRef = (abs(x.y) > 0.96) ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
  vec3 z0 = normalize(cross(x, upRef));
  vec3 y0 = cross(z0, x);
  float cr = cos(roll);
  float sr = sin(roll);
  vec3 y = y0 * cr + z0 * sr;
  vec3 z = z0 * cr - y0 * sr;
  return mat3(x, y, z);
}

mat3 eulerXYZMat(float rx, float ry, float rz) {
  float cx = cos(rx), sx = sin(rx);
  float cy = cos(ry), sy = sin(ry);
  float cz = cos(rz), sz = sin(rz);
  // Column-major R = Rx * Ry * Rz (matches Three.js default Euler('XYZ')!)
  return mat3(
    cy * cz, sx * sy * cz + cx * sz, -cx * sy * cz + sx * sz,
    -cy * sz, -sx * sy * sz + cx * cz, cx * sy * sz + sx * cz,
    sy, -sx * cy, cx * cy
  );
}

mat3 eulerYXZMat(float rx, float ry, float rz) {
  float cx = cos(rx), sx = sin(rx);
  float cy = cos(ry), sy = sin(ry);
  float cz = cos(rz), sz = sin(rz);
  return mat3(
    cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz,
    -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz,
    sy * cx, -sx, cy * cx
  );
}
`,se=`
uniform sampler2D uAtlas;
uniform float uTime;
uniform float uIntensity;
uniform float uInkContrast;
uniform vec4 uGroundState; // x=head, y=cool, z=alpha, w=vis
uniform vec4 uDustState;   // x=head, y=expand, z=erosion, w=alpha*vis
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorSplatter;
uniform vec3 uColorInk;
uniform vec3 uColorCyan;
uniform vec3 uColorWind;
${Y}

varying vec2 vUv;
varying float vKind;

void main() {
  if (vKind < 0.5) {
    float uHead = uGroundState.x;
    float uCool = uGroundState.y;
    float uAlpha = uGroundState.z * uGroundState.w;
    if (uAlpha <= 0.004 || uHead <= 0.01) discard;

    float uArc = vUv.x;
    float rNorm = vUv.y;
    if (uArc > uHead) discard;

    float headEdge = 1.0 - smoothstep(max(0.0, uHead - 0.07), uHead, uArc);
    float arcEnds = smoothstep(0.0, 0.08, uArc) * (1.0 - smoothstep(0.92, 1.0, uArc));

    vec4 texA = texture2D(uAtlas, vec2(uArc * 2.40, rNorm * 1.85));
    vec4 texB = texture2D(uAtlas, vec2(uArc * 4.80 + 0.31, rNorm * 3.40));
    float voronoiCrack = texA.a * 0.65 + texB.a * 0.35;
    float brushStreak = texA.r;
    float flameNoise = texA.g;

    float distToGouge = abs(rNorm - (0.87 + (flameNoise - 0.5) * 0.08));
    float scorchBand = (1.0 - smoothstep(0.04, 0.24, distToGouge)) * smoothstep(0.24, 0.68, brushStreak * 0.65 + flameNoise * 0.45);
    float crackLine  = (1.0 - smoothstep(0.012, 0.095, distToGouge)) * smoothstep(0.46, 0.72, voronoiCrack);
    float outerShock = (1.0 - smoothstep(0.008, 0.055, abs(rNorm - (1.06 + uCool * 0.12)))) * smoothstep(0.32, 0.74, brushStreak);

    float coolFade = smoothstep(uCool * 0.92 - 0.10, uCool * 0.92 + 0.18, flameNoise * 0.62 + brushStreak * 0.38);
    float a = clamp((scorchBand * 0.85 + crackLine * 1.15 + outerShock * 0.45) * coolFade * arcEnds * headEdge, 0.0, 1.0) * uAlpha;
    if (a < 0.016) discard;

    float heat = clamp(1.0 - uCool * 1.35, 0.0, 1.0);
    vec3 charInk = uColorInk * (0.24 * clamp(uInkContrast, 0.3, 1.3));
    vec3 magma   = mix(uColorSplatter * 0.95, uColorPrimary * 1.25, heat);
    vec3 hotCore = mix(magma, uColorCore * 1.32, heat * smoothstep(0.56, 0.86, voronoiCrack));
    vec3 col = mix(charInk, hotCore, clamp(crackLine * (0.45 + heat * 0.75), 0.0, 1.0));
    col = mix(col, mix(uColorCyan * 0.72, uColorPrimary * 0.80, 0.45), outerShock * 0.55 * heat);

    gl_FragColor = vec4(finalizeOutColor(col * (0.85 + heat * 0.32 * uIntensity)), clamp(a * 0.88, 0.0, 0.88));
    return;
  }

  // Ground Wind-Shock Curtain (exact dual-octave sakuga wind teeth!)
  float dHead = uDustState.x;
  float dErode = uDustState.z;
  float dAlpha = uDustState.w;
  if (dAlpha <= 0.005 || dHead <= 0.01) discard;

  float u = vUv.x;
  float v = vUv.y;
  if (u > dHead) discard;

  float headFade = 1.0 - smoothstep(max(0.0, dHead - 0.09), dHead, u);
  float endFade = smoothstep(0.0, 0.12, u) * (1.0 - smoothstep(0.88, 1.0, u));
  vec4 texA = texture2D(uAtlas, vec2(u * 2.65 - uTime * 0.55, v * 1.15 - dErode * 0.45));
  vec4 texB = texture2D(uAtlas, vec2(u * 5.20 - uTime * 0.90, v * 1.80 + 0.27));
  float brush = mix(texA.r, texB.r, 0.38);
  float flame = mix(texA.g, texB.g, 0.36);

  float crestLine = clamp(0.46 + (flame - 0.5) * 0.58 + sin(u * 17.0 - uTime * 2.5) * 0.14 + (brush - 0.5) * 0.24, 0.14, 0.96);
  float topMask = 1.0 - smoothstep(crestLine - 0.08, crestLine + 0.06, v);
  float baseFade = smoothstep(0.0, 0.14, v);
  float erodeMask = smoothstep(dErode * 1.04 - 0.08, dErode * 1.04 + 0.10, brush * 0.54 + flame * 0.46 + (1.0 - v) * 0.20);

  float alpha = headFade * endFade * topMask * baseFade * erodeMask * dAlpha * 0.46;
  if (alpha < 0.014) discard;

  float rimLine = smoothstep(crestLine - 0.18, crestLine - 0.04, v);
  float streakBand = smoothstep(0.42, 0.58, brush);
  vec3 baseMist = mix(uColorInk * 0.36, uColorWind * 0.96, 0.62);
  vec3 midMist  = mix(baseMist, mix(uColorCyan * 0.78, uColorWind * 1.18, 0.45), streakBand * 0.74);
  vec3 goldRim  = mix(midMist, uColorPrimary * 0.98, smoothstep(0.30, 0.70, rimLine) * 0.56);

  gl_FragColor = vec4(finalizeOutColor(goldRim), clamp(alpha * 0.92, 0.0, 0.44));
}
`,ce=`
attribute vec4 aPolar;
attribute vec4 aMeta; // x=slot(0..4), y=layerId, z=styleId(0..3), w=archWeight
${X}
uniform vec4 uRibbonState[5];
varying vec2 vUv;
varying vec4 vMeta;
varying vec4 vState;
varying vec3 vNormalW;
varying vec3 vViewDir;

vec4 fetchRibbonState(float slot) {
  int idx = int(slot + 0.5);
  if (idx == 0) return uRibbonState[0];
  if (idx == 1) return uRibbonState[1];
  if (idx == 2) return uRibbonState[2];
  if (idx == 3) return uRibbonState[3];
  return uRibbonState[4];
}

void main() {
  vec4 st = fetchRibbonState(aMeta.x);
  if (st.w <= 0.003) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vUv = uv;
  vMeta = aMeta;
  vState = st;

  vec3 pos = evalDeformedSlashPos(aPolar, (uBladeVolume - 1.0) * 0.35);
  vec4 worldPos = modelMatrix * vec4(pos, 1.0);
  vNormalW = normalize(mat3(modelMatrix) * (uNormalDeltaMat * normal));
  vViewDir = normalize(cameraPosition - worldPos.xyz);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`,le=`
uniform sampler2D uAtlas;
uniform float uTime;
uniform float uIntensity;
uniform float uCyanBalance;
uniform float uInkContrast;
uniform float uWindStrength;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorCyan;
uniform vec3 uColorSplatter;
uniform vec3 uColorInk;
uniform vec3 uColorWind;
${Y}

varying vec2 vUv;
varying vec4 vMeta;
varying vec4 vState;
varying vec3 vNormalW;
varying vec3 vViewDir;

void main() {
  float head = vState.x;
  float tail = vState.y;
  float erosion = vState.z;
  float envAlpha = vState.w;
  if (envAlpha <= 0.003) discard;

  float u = vUv.x;
  float v = vUv.y;
  float styleId = vMeta.z;

  float segSpan = max(0.06, head - tail);
  float uLocal = (u - tail) / segSpan;
  if (uLocal <= 0.0 || uLocal >= 1.0) discard;

  float endFade = smoothstep(0.0, 0.06, uLocal) * (1.0 - smoothstep(0.92, 1.0, uLocal));
  vec3 N = gl_FrontFacing ? normalize(vNormalW) : -normalize(vNormalW);
  float ndv = abs(dot(N, normalize(vViewDir)));

  // Style 0: Outer Electric-Cyan Plasma Cutting Rim (exact dual-octave flame silhouettes!)
  if (styleId < 0.5) {
    float cyanVis = smoothstep(0.0, 0.12, uCyanBalance);
    if (cyanVis <= 0.005) discard;

    vec4 tA = texture2D(uAtlas, vec2(u * 1.85 - uTime * 0.82, v * 1.15));
    vec4 tB = texture2D(uAtlas, vec2(u * 3.20 - uTime * 1.25, v * 1.80 + 0.31));
    float flame = mix(tA.g, tB.g, 0.35);
    float plasma = mix(tA.b, tB.b, 0.45);
    float brush = tA.r;

    float flameEdge = 0.22 + sin(u * 20.0 - uTime * 3.5) * 0.14 + (flame - 0.5) * 0.42;
    float outerFlame = 1.0 - smoothstep(clamp(flameEdge + 0.46, 0.35, 0.96), clamp(flameEdge + 0.56, 0.45, 1.0), v);
    float innerEdge = smoothstep(0.04, 0.18, v);
    float erodeMask = smoothstep(erosion * 1.12 - 0.06, erosion * 1.12 + 0.06, plasma * 0.55 + brush * 0.35 + (1.0 - v) * 0.35);

    float alpha = smoothstep(0.08, 0.28, innerEdge * outerFlame * erodeMask * endFade * envAlpha * cyanVis) * envAlpha * cyanVis;
    if (alpha < 0.02) discard;

    vec3 deepPlasma = mix(uColorInk * 0.35, uColorCyan * 0.58, 0.78);
    vec3 brightPlasma = uColorCyan * 1.14;
    vec3 hotEdge = mix(uColorCyan * 1.05, uColorCore, 0.86);

    float coreMask = smoothstep(0.08, 0.42, (1.0 - v) + plasma * 0.42);
    float hotMask = smoothstep(0.62, 0.86, (1.0 - v) * 0.85 + plasma * 0.48);
    vec3 col = mix(mix(deepPlasma, brightPlasma, coreMask), hotEdge, hotMask);

    gl_FragColor = vec4(finalizeOutColor(col * (uIntensity * (1.18 + hotMask * 0.28) * max(0.25, uCyanBalance))), clamp(alpha * 0.95, 0.0, 0.95));
    return;
  }

  // Style 1: Calligraphic Pitch-Black & Deep-Burgundy Sumi-e Ink Backbone (exact dual-octave brush!)
  if (styleId < 1.5) {
    float headPinch = pow(1.0 - smoothstep(0.68, 1.0, uLocal), 0.65);
    float tailPinch = pow(smoothstep(0.0, 0.22, uLocal), 0.65);
    float liveW = clamp(headPinch * tailPinch, 0.05, 1.0);
    float vP = 1.0 - (1.0 - v) / max(0.06, liveW);
    if (vP < 0.0) discard;

    vec4 tA = texture2D(uAtlas, vec2(u * 1.60 - uTime * 0.40, v * 1.25));
    vec4 tB = texture2D(uAtlas, vec2(u * 3.10 - uTime * 0.65, v * 2.10 + 0.17));
    float brush = mix(tA.r, tB.r, 0.40);
    float flame = tA.g;

    float tipQuiet = smoothstep(0.0, 0.22, uLocal) * (1.0 - smoothstep(0.80, 1.0, uLocal));
    float drySplit = 0.08 + ((1.0 - brush) * 0.48 + (flame - 0.5) * 0.22) * (0.28 + 0.72 * tipQuiet);
    float mask = (1.0 - smoothstep(0.86, 0.985, vP)) * smoothstep(drySplit, drySplit + 0.10, vP);
    float erodeMask = smoothstep(erosion * 1.08 - 0.06, erosion * 1.08 + 0.06, brush * 0.62 + flame * 0.34 + 0.10);

    float alpha = smoothstep(0.10, 0.28, mask * erodeMask * endFade) * envAlpha * clamp(uInkContrast, 0.2, 1.35);
    if (alpha < 0.02) discard;

    vec3 deepWine = mix(uColorInk * 0.18, uColorSplatter * 0.36, 0.48);
    vec3 col = mix(deepWine, uColorInk * 0.08, smoothstep(0.20, 0.72, vP + brush * 0.25));
    gl_FragColor = vec4(finalizeOutColor(col), clamp(alpha * 0.96, 0.0, 0.96));
    return;
  }

  // Style 2: Sculptural 3D Volumetric Supersonic Air-Rend Shock Shell (exact dual-octave airflow!)
  if (styleId < 2.5) {
    float windVis = smoothstep(0.0, 0.05, uWindStrength);
    if (windVis <= 0.005) discard;

    vec4 tWind = texture2D(uAtlas, vec2(u * 0.95 - uTime * 0.78, v * 1.45));
    vec4 tFine = texture2D(uAtlas, vec2(u * 2.15 - uTime * 1.15, v * 2.80 + 0.29));
    float streamlines = smoothstep(0.36, 0.80, tWind.b * 0.54 + tFine.r * 0.46);
    float jaggedInner = smoothstep(clamp(0.18 + (1.0 - tWind.g) * 0.38, 0.08, 0.62), clamp(0.32 + (1.0 - tWind.g) * 0.38, 0.22, 0.76), v);
    float outerSoft = 1.0 - smoothstep(0.76, 0.99, v);
    float fresnelRim = pow(1.0 - ndv, 1.65);
    float erodeMask = smoothstep(erosion * 1.05 - 0.08, erosion * 1.05 + 0.14, tWind.g * 0.58 + streamlines * 0.44);

    float alpha = (streamlines * 0.78 + fresnelRim * 0.48) * jaggedInner * outerSoft * erodeMask * endFade * envAlpha * (0.40 * uWindStrength);
    if (alpha < 0.014) discard;

    vec3 shellBase = mix(uColorWind * 1.08, uColorCyan * 0.86, 0.36 + fresnelRim * 0.45);
    vec3 shellRim  = mix(shellBase, uColorCore, fresnelRim * 0.56 * smoothstep(0.45, 0.92, v));
    gl_FragColor = vec4(finalizeOutColor(shellRim * (0.94 + fresnelRim * 0.34)), clamp(alpha, 0.0, 0.68));
    return;
  }

  // Style 3: Razor-Fine Concentric Golden Orbital Speed Filaments
  vec4 tFil = texture2D(uAtlas, vec2(u * 1.90 - uTime * 0.75, v * 1.40));
  float centerBand = 1.0 - abs(v * 2.0 - 1.0);
  float razorLine = smoothstep(0.22, 0.68, centerBand * (0.75 + tFil.r * 0.45));
  float erodeMask = smoothstep(erosion * 1.10 - 0.06, erosion * 1.10 + 0.08, tFil.r * 0.65 + tFil.g * 0.35 + 0.12);
  float alpha = razorLine * erodeMask * endFade * envAlpha;
  if (alpha < 0.02) discard;

  vec3 col = mix(uColorPrimary, uColorCore, smoothstep(0.45, 0.92, centerBand));
  gl_FragColor = vec4(finalizeOutColor(col * (uIntensity * 1.12)), clamp(alpha * 0.92, 0.0, 0.92));
}
`,ue=`
attribute vec4 aPolar;
attribute vec4 aMeta;
${X}
uniform vec4 uState;
varying vec2 vUv;
varying vec4 vMeta;
varying vec3 vNormalW;
varying vec3 vViewDir;

void main() {
  if (uState.w <= 0.003) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vUv = uv;
  vMeta = aMeta;

  vec3 pos = evalDeformedSlashPos(aPolar, uBladeVolume);
  vec4 worldPos = modelMatrix * vec4(pos, 1.0);
  vNormalW = normalize(mat3(modelMatrix) * (uNormalDeltaMat * normal));
  vViewDir = normalize(cameraPosition - worldPos.xyz);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`,de=`
uniform sampler2D uAtlas;
uniform float uTime;
uniform float uIntensity;
uniform float uInkContrast;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorSplatter;
uniform vec3 uColorInk;
uniform vec4 uState;
${Y}

varying vec2 vUv;
varying vec4 vMeta;
varying vec3 vNormalW;
varying vec3 vViewDir;

void main() {
  float head = uState.x;
  float tail = uState.y;
  float erosion = uState.z;
  float envAlpha = uState.w;
  if (envAlpha <= 0.003) discard;

  float u = vUv.x;
  float v = vUv.y;

  float segSpan = max(0.06, head - tail);
  float uLocal = (u - tail) / segSpan;
  if (uLocal <= 0.0 || uLocal >= 1.0) discard;

  float headPinch = pow(1.0 - smoothstep(0.70, 1.0, uLocal), 0.58);
  float tailPinch = pow(smoothstep(0.0, 0.24, uLocal), 0.62);
  float liveW = clamp(headPinch * tailPinch, 0.06, 1.0);
  float vPinch = 1.0 - (1.0 - v) / max(0.06, liveW);
  if (vPinch < 0.0) discard;

  // Exact dual-octave sakuga brushwork on hero beveled blade!
  vec4 texMain = texture2D(uAtlas, vec2(u * 1.45 - uTime * 0.58, vPinch * 1.05));
  vec4 texFine = texture2D(uAtlas, vec2(u * 2.85 - uTime * 0.92, vPinch * 1.65 + 0.19));
  float brush = mix(texMain.r, texFine.r, 0.38);
  float flame = mix(texMain.g, texFine.g, 0.34);
  float ridge = texMain.b;

  float flameWave =
    sin(u * 18.0 - uTime * 3.2) * 0.10 +
    sin(u * 31.0 + 1.4) * 0.055 +
    (flame - 0.5) * 0.44 +
    (1.0 - brush) * 0.24;
  float innerCutEdge = clamp(0.16 + flameWave * (1.0 - vPinch * 0.45), 0.03, 0.72);
  float innerMask = smoothstep(innerCutEdge, innerCutEdge + 0.065, vPinch);
  float outerSharp = 1.0 - smoothstep(0.955, 1.0, vPinch);

  float streakField = brush * 0.58 + flame * 0.30 + smoothstep(0.76, 0.96, vPinch) * 0.32;
  float erodeCut = erosion * 1.14 + (1.0 - vPinch) * erosion * 0.40;
  float erodeMask = smoothstep(erodeCut - 0.05, erodeCut + 0.06, streakField);

  float endFade = smoothstep(0.0, 0.05, uLocal) * (1.0 - smoothstep(0.93, 1.0, uLocal));
  float alpha = smoothstep(0.08, 0.26, innerMask * outerSharp * erodeMask * endFade * envAlpha) * envAlpha;
  if (alpha < 0.02) discard;

  float edgeEnergy = clamp(vPinch + (brush - 0.5) * 0.24 + (uLocal > 0.65 ? 0.06 : 0.0), 0.0, 1.0);
  vec3 deepCrimson = mix(uColorInk * 0.22, uColorSplatter, 0.78);
  vec3 fieryAmber  = mix(uColorSplatter * 0.46 + uColorPrimary * 0.76, uColorPrimary, 0.62);
  vec3 creamGold   = mix(uColorPrimary, uColorCore, 0.48);

  float band1 = smoothstep(0.28, 0.38, edgeEnergy);
  float band2 = smoothstep(0.62, 0.72, edgeEnergy);
  float band3 = smoothstep(0.87, 0.95, edgeEnergy);

  vec3 col = mix(deepCrimson, fieryAmber, band1);
  col = mix(col, creamGold, band2);
  col = mix(col, uColorCore, band3);

  float inkCutTeeth = smoothstep(0.60, 0.76, (1.0 - brush) * (1.0 - vPinch * 0.62)) * (1.0 - band3) * clamp(uInkContrast, 0.0, 1.3);
  float innerOutline = (1.0 - smoothstep(innerCutEdge + 0.03, innerCutEdge + 0.14, vPinch)) * clamp(uInkContrast, 0.0, 1.3);
  col = mix(col, uColorInk * 0.14, clamp(innerOutline * 0.74 + inkCutTeeth * 0.56, 0.0, 0.84));

  vec3 N = normalize(vNormalW);
  float oneMinusNdv = 1.0 - abs(dot(N, normalize(vViewDir)));
  float bevelSheen = 0.86 + 0.18 * vMeta.z + 0.14 * oneMinusNdv * oneMinusNdv;
  float hotBoost = 0.94 + band3 * 0.34 + ridge * 0.10 * band2;

  gl_FragColor = vec4(finalizeOutColor(col * (uIntensity * hotBoost * bevelSheen)), clamp(alpha * 0.97, 0.0, 0.97));
}
`,et=`
attribute vec4 aPolar;
attribute vec4 aMeta;
${X}
uniform vec4 uLacquerState[2];
varying vec2 vUv;
varying vec4 vMeta;
varying vec4 vState;
varying vec3 vNormalW;
varying vec3 vViewDir;

void main() {
  vec4 st = (aMeta.x < 0.5) ? uLacquerState[0] : uLacquerState[1];
  if (st.w <= 0.004) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vUv = uv;
  vMeta = aMeta;
  vState = st;

  vec3 pos = evalDeformedSlashPos(aPolar, (uBladeVolume - 1.0) * 0.30);
  vec4 worldPos = modelMatrix * vec4(pos, 1.0);
  vNormalW = normalize(mat3(modelMatrix) * (uNormalDeltaMat * normal));
  vViewDir = normalize(cameraPosition - worldPos.xyz);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`,tt=`
uniform sampler2D uAtlas;
uniform float uTime;
uniform float uSplatterDensity;
uniform float uInkContrast;
uniform vec3 uColorSplatter;
uniform vec3 uColorPrimary;
uniform vec3 uColorInk;
${Y}

varying vec2 vUv;
varying vec4 vMeta;
varying vec4 vState;
varying vec3 vNormalW;
varying vec3 vViewDir;

void main() {
  float head = vState.x;
  float tail = vState.y;
  float erosion = vState.z;
  float envAlpha = vState.w;
  if (envAlpha <= 0.004) discard;

  float u = vUv.x;
  float v = vUv.y;
  float segSpan = max(0.06, head - tail);
  float uLocal = (u - tail) / segSpan;
  if (uLocal <= 0.0 || uLocal >= 1.0) discard;

  float headPinch = pow(1.0 - smoothstep(0.68, 1.0, uLocal), 0.58);
  float tailPinch = pow(smoothstep(0.0, 0.24, uLocal), 0.62);
  float endSmooth = smoothstep(0.0, 0.06, uLocal) * (1.0 - smoothstep(0.92, 1.0, uLocal));
  float liveW = clamp(headPinch * tailPinch, 0.06, 1.0);
  float vP = 1.0 - (1.0 - v) / max(0.06, liveW);
  if (vP < 0.0) discard;

  float waveOff = vMeta.x * 0.37;
  vec4 tA = texture2D(uAtlas, vec2(u * 1.95 - uTime * 0.72 + waveOff, vP * 1.35));
  vec4 tB = texture2D(uAtlas, vec2(u * 3.80 - uTime * 1.15 - waveOff, vP * 2.25 + 0.21));
  float brush = mix(tA.r, tB.r, 0.36);
  float flame = mix(tA.g, tB.g, 0.38);
  float cellSplash = mix(tA.a, tB.a, 0.35);

  float tipQuiet = smoothstep(0.0, 0.22, uLocal) * (1.0 - smoothstep(0.80, 1.0, uLocal));
  float densBoost = mix(-0.16, 0.06, clamp(uSplatterDensity, 0.15, 1.0));
  float waveCurl = (sin(u * 8.5 - uTime * 3.0 + waveOff * 5.0) * 0.08 + (flame - 0.5) * 0.46) * (0.30 + 0.70 * tipQuiet);

  float innerCut = clamp(0.26 + waveCurl - densBoost, 0.08, 0.72);
  float outerCut = clamp(0.72 + (flame - 0.5) * 0.20 * tipQuiet - vMeta.x * 0.06, 0.48, 0.88);
  float bodyBand = smoothstep(innerCut, innerCut + 0.07, vP) * (1.0 - smoothstep(outerCut - 0.09, outerCut, vP));

  float splashField = flame * 0.48 + brush * 0.36 + (1.0 - cellSplash) * 0.22;
  float holeCut = 0.38 + erosion * 0.84 + (1.0 - vP) * (0.14 + erosion * 0.30) - densBoost * 0.85;
  float holeMask = smoothstep(holeCut, holeCut + 0.065, splashField);

  float alpha = smoothstep(0.10, 0.30, bodyBand * holeMask * endSmooth) * envAlpha;
  if (alpha < 0.02) discard;

  vec3 N = gl_FrontFacing ? normalize(vNormalW) : -normalize(vNormalW);
  float ndv = abs(dot(N, normalize(vViewDir)));

  vec3 deepCrimson = mix(uColorInk * 0.16, uColorSplatter * 0.36, 0.56);
  vec3 vividVermil = uColorSplatter * 1.18;
  vec3 hotLip      = mix(uColorSplatter * 1.15, uColorPrimary * 1.12, 0.58);

  float heatGrad = smoothstep(0.32, 0.72, vP + (brush - 0.5) * 0.24);
  float hotRim   = smoothstep(0.68, 0.86, vP + (1.0 - ndv) * 0.22 + flame * 0.16);
  vec3 col = mix(mix(deepCrimson, vividVermil, heatGrad), hotLip, hotRim * 0.58);

  float rimContour = (1.0 - smoothstep(holeCut + 0.02, holeCut + 0.15, splashField))
                   + (1.0 - smoothstep(innerCut + 0.02, innerCut + 0.13, vP));
  col = mix(col, uColorInk * 0.09, clamp(rimContour * 0.65 * clamp(uInkContrast, 0.2, 1.3), 0.0, 0.84));

  float maxCh = max(col.r, max(col.g, col.b));
  if (maxCh > 0.94) col *= (0.94 / maxCh);

  gl_FragColor = vec4(finalizeOutColor(col), clamp(alpha * 0.96, 0.0, 0.96));
}
`,nt=`
attribute vec4 aInstA;
attribute vec4 aInstB;
attribute vec4 aInstC;
attribute vec4 aMeta; // x=0(bead) | 1(ember), y=colorMode, z=normIdx, w=tumble
uniform float uTv;
uniform float uCancelFade;
uniform float uArcAngleScale;
uniform float uArcSpan;
uniform float uSplatterDensity;
uniform float uIntensity;
uniform vec2 uGroupVis; // x=beadVis, y=emberVis
uniform float uSlashCenterY;
uniform mat3 uSlashTiltMat;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorSplatter;
uniform vec3 uColorInk;
${oe}

varying vec3 vNormalW;
varying vec3 vViewDir;
varying vec3 vColor;
varying float vAlpha;
varying float vKind;

void main() {
  vKind = aMeta.x;
  float age = uTv - aInstA.w;
  float life = aInstC.z;
  float vis = (aMeta.x < 0.5) ? uGroupVis.x : uGroupVis.y;

  if (vis < 0.5 || uCancelFade <= 0.01 || age < 0.0 || age > life || (aMeta.x < 0.5 && aMeta.z > max(0.18, uSplatterDensity))) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vAlpha = 0.0;
    return;
  }

  float u = age / life;
  vec3 basePos, tanDir, radDir;
  evalUnifiedSlashGPU(aInstA.x, 3.20 + aInstA.y, aInstA.z, uArcAngleScale, uArcSpan, uSlashTiltMat, uSlashCenterY, basePos, tanDir, radDir);

  vec3 worldOff;
  mat3 rotM;
  vec3 sc;

  if (aMeta.x < 0.5) {
    // Organic cel-ink splatter bead ballistic burst
    float drag = (1.0 - exp(-age * 2.35)) / 2.35;
    worldOff = basePos + tanDir * (aInstB.x * drag * uArcSpan) + radDir * (aInstB.y * drag * uArcSpan);
    worldOff.y = max(0.06, worldOff.y + aInstB.z * drag - 0.5 * aInstB.w * age * age);

    vec3 launchDir = normalize(tanDir * aInstB.x + radDir * aInstB.y + vec3(0.0, aInstB.z * 0.35, 0.0));
    float tumb = age * aMeta.w;
    rotM = alignXAxisToDir(launchDir, 0.0) * eulerXYZMat(aInstC.w + tumb, tumb * 0.35, tumb * 0.25);

    float pop = 1.0 - pow(2.0, -10.0 * min(1.0, u * 9.5));
    float shrink = pow(1.0 - smoothstep(0.45, 1.0, u), 0.72);
    float s = aInstC.x * pop * shrink;
    sc = vec3(s * aInstC.y, s * 0.85, s * 0.85);
    vAlpha = uCancelFade;
    vColor = (aMeta.y > 3.5) ? (uColorInk * 0.35) : mix(uColorSplatter, uColorPrimary, fract(aMeta.z * 11.3) * 0.16);
  } else {
    // Rising molten ember & curling ink ash vortex
    float phase = aInstB.w;
    float swirl = sin(age * 4.2 + phase) * 0.24;
    worldOff = basePos + tanDir * (aInstB.x * age * uArcSpan) + radDir * ((aInstB.y * age + swirl) * uArcSpan);
    worldOff.y += aInstB.z * age + cos(age * 3.6 + phase) * 0.14;

    rotM = eulerYXZMat(age * 3.1 + phase, age * 4.4, age * 2.2);
    float env = smoothstep(0.0, 0.14, u) * (1.0 - smoothstep(0.55, 1.0, u));
    float s = aInstC.x * env;
    sc = vec3(s * 1.45, s * 0.88, s * 0.88);
    vAlpha = uCancelFade;
    if (aMeta.y < 4.5) vColor = uColorInk * 0.32;
    else if (aMeta.y < 5.5) vColor = mix(uColorPrimary, uColorCore, 0.38) * (1.24 * uIntensity);
    else vColor = mix(uColorSplatter, uColorPrimary, 0.32) * (1.24 * uIntensity);
  }

  vec3 localPos = worldOff + rotM * (position * sc);
  vec4 wp = modelMatrix * vec4(localPos, 1.0);
  vNormalW = normalize(mat3(modelMatrix) * (rotM * normal));
  vViewDir = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,rt=`
uniform vec3 uColorInk;
${Y}
varying vec3 vNormalW;
varying vec3 vViewDir;
varying vec3 vColor;
varying float vAlpha;
varying float vKind;

void main() {
  if (vAlpha <= 0.005) discard;
  if (vKind < 0.5) {
    vec3 N = normalize(vNormalW);
    float ndl = dot(N, normalize(vec3(0.30, 0.85, 0.45)));
    float ndv = abs(dot(N, normalize(vViewDir)));
    vec3 dark = mix(uColorInk * 0.18, vColor * 0.36, 0.54);
    vec3 col = mix(dark, vColor * 1.12, smoothstep(-0.10, 0.20, ndl));
    float inkEdge = smoothstep(0.42, 0.68, 1.0 - ndv);
    col = mix(col, uColorInk * 0.10, inkEdge * 0.82);
    float maxCh = max(col.r, max(col.g, col.b));
    if (maxCh > 0.90) col *= (0.90 / maxCh);
    gl_FragColor = vec4(finalizeOutColor(col), clamp(vAlpha * 0.97, 0.0, 0.97));
    return;
  }
  gl_FragColor = vec4(finalizeOutColor(vColor), clamp(vAlpha * 0.96, 0.0, 0.96));
}
`,it=`
attribute vec4 aInstA;
attribute vec4 aInstB;
attribute vec4 aInstC;
attribute vec4 aMeta; // x=1(shockArc) | 2(fiber), z=isCyan
uniform float uTv;
uniform float uCancelFade;
uniform float uArcAngleScale;
uniform float uArcSpan;
uniform float uIntensity;
uniform float uCyanBalance;
uniform float uSlashCenterY;
uniform vec2 uGroupVis; // x=shockVis, y=fiberVis
uniform mat3 uSlashTiltMat;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorCyan;
${oe}

varying vec2 vUv;
varying vec3 vColor;
varying float vAlpha;
varying float vKind;
varying float vErode;

void main() {
  vKind = aMeta.x;
  vUv = uv;
  vErode = 0.0;

  if (uCancelFade <= 0.01) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vAlpha = 0.0;
    return;
  }

  vec3 localPos;
  if (aMeta.x < 1.5) {
    // Slot 1: Scalloped Tilted Supersonic Mach Shock-Wave Crescent Arcs
    float age = uTv - aInstA.x;
    float dur = aInstA.y;
    if (uGroupVis.x < 0.5 || age < 0.0 || age > dur) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      vAlpha = 0.0;
      return;
    }
    float u = age / dur;
    float easeQ = 1.0 - pow(1.0 - u, 4.0);
    float rad = (aInstA.z + (aInstA.w - aInstA.z) * easeQ) * uArcSpan;
    float yaw = aInstB.y + u * 0.24;
    float cy = cos(yaw), sy = sin(yaw);
    mat3 yawM = mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy);
    vec3 scaled = position * vec3(rad, 1.0 + u * 0.45, rad);
    localPos = vec3(0.0, uSlashCenterY + aInstB.x, 0.0) + uSlashTiltMat * (yawM * scaled);
    localPos.y = max(0.08, localPos.y);
    vAlpha = smoothstep(0.0, 0.12, u) * (1.0 - smoothstep(0.30, 1.0, u)) * uCancelFade;
    vErode = smoothstep(0.22, 1.0, u);
    vColor = uColorCyan * (0.96 * uIntensity * 0.92);
  } else {
    // Slot 2: Host-Locked Blade-Edge Dry-Brush Hairlines
    float age = uTv - aInstA.w;
    float life = aInstB.z;
    if (uGroupVis.y < 0.5 || age < 0.0 || age > life || (aMeta.z > 0.5 && uCyanBalance < 0.05)) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      vAlpha = 0.0;
      return;
    }
    float u = age / life;
    float uNow = min(0.98, aInstA.x + age * aInstA.y);
    vec3 fPos, fTan, fRad;
    evalUnifiedSlashGPU(uNow, 3.20 + aInstA.z, aInstB.x, uArcAngleScale, uArcSpan, uSlashTiltMat, uSlashCenterY, fPos, fTan, fRad);
    mat3 rotM = alignXAxisToDir(fTan, aInstB.w);
    float env = smoothstep(0.0, 0.16, u) * (1.0 - smoothstep(0.45, 1.0, u));
    float sx = aInstB.y * (0.65 + 0.55 * env);
    float sy = 0.72 + 0.35 * env;
    localPos = fPos + rotM * (position * vec3(sx, sy, sy));
    vAlpha = uCancelFade;
    vColor = ((aMeta.z > 0.5) ? mix(uColorCyan, uColorCore, 0.45) : mix(uColorPrimary, uColorCore, 0.58)) * (1.24 * uIntensity);
  }

  gl_Position = projectionMatrix * modelViewMatrix * vec4(localPos, 1.0);
}
`,at=`
uniform sampler2D uAtlas;
uniform float uTime;
uniform float uIntensity;
uniform vec3 uColorCore;
uniform vec3 uColorCyan;
${Y}

varying vec2 vUv;
varying vec3 vColor;
varying float vAlpha;
varying float vKind;
varying float vErode;

void main() {
  if (vAlpha <= 0.005) discard;
  if (vKind > 0.5 && vKind < 1.5) {
    float u = vUv.x;
    float v = vUv.y;
    vec4 tex = texture2D(uAtlas, vec2(u * 2.2 - uTime * 0.95, v * 1.3));
    float endTaper = smoothstep(0.0, 0.16, u) * (1.0 - smoothstep(0.84, 1.0, u));
    float band = smoothstep(0.04, 0.38, v) * (1.0 - smoothstep(0.76, 1.0, v));
    float streaks = smoothstep(0.24 + vErode * 0.72, 0.44 + vErode * 0.72, tex.r * 0.56 + tex.b * 0.44 + 0.12);
    float a = endTaper * band * streaks * vAlpha;
    if (a < 0.015) discard;
    vec3 col = mix(uColorCyan * 0.96, uColorCore, smoothstep(0.45, 0.92, v) * 0.65) * (uIntensity * 0.92);
    gl_FragColor = vec4(finalizeOutColor(col), clamp(a * 0.58, 0.0, 0.58));
    return;
  }

  float mask = smoothstep(0.0, 0.18, vUv.x) * (1.0 - smoothstep(0.82, 1.0, vUv.x));
  mask *= smoothstep(0.06, 0.65, 1.0 - abs(vUv.y * 2.0 - 1.0));
  float a = mask * vAlpha;
  if (a < 0.014) discard;
  gl_FragColor = vec4(finalizeOutColor(vColor), clamp(a, 0.0, 0.96));
}
`,ot=`
attribute vec4 aInstA;
attribute vec4 aInstB;
attribute vec4 aInstC;
attribute vec4 aMeta; // x=1(riftFlare) | 2(shards), z=dist(star), w=colorMode
uniform float uTv;
uniform float uCancelFade;
uniform float uArcAngleScale;
uniform float uArcSpan;
uniform float uIntensity;
uniform float uSlashCenterY;
uniform vec2 uGroupVis; // x=riftVis, y=shardVis
uniform mat3 uSlashTiltMat;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorCyan;
${oe}

varying vec2 vUv;
varying vec3 vColor;
varying float vAlpha;
varying float vKind;
varying float vDist;

void main() {
  vKind = aMeta.x;
  vUv = uv;
  vDist = aMeta.z;

  if (uCancelFade <= 0.01) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vAlpha = 0.0;
    return;
  }

  vec3 localPos;
  if (aMeta.x < 1.5) {
    // Slot 1: Apex 3D Dimensional Rift Flare (tv = 0.17..0.36)
    float age = uTv - 0.17;
    if (uGroupVis.x < 0.5 || age < 0.0 || age > 0.19) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      vAlpha = 0.0;
      return;
    }
    float u = age / 0.19;
    vec3 rPos, rTan, rRad;
    evalUnifiedSlashGPU(0.50, 3.20, 0.04, uArcAngleScale, uArcSpan, uSlashTiltMat, uSlashCenterY, rPos, rTan, rRad);
    float snap = 1.0 - pow(2.0, -10.0 * min(1.0, u * 7.5));
    float thin = pow(1.0 - smoothstep(0.24, 1.0, u), 1.45);
    float sx = (0.58 + 0.52 * snap) * uArcSpan;
    float syz = (0.50 + 0.52 * snap) * max(0.16, thin);
    mat3 rotM = alignXAxisToDir(rTan, 0.0);
    localPos = rPos + rotM * (position * vec3(sx, syz, syz));
    vAlpha = smoothstep(0.0, 0.10, u) * thin * uCancelFade;
    float lum = 1.62 * (0.65 + 0.50 * thin);
    vColor = mix(uColorCore, mix(uColorCyan, uColorPrimary, 0.42), smoothstep(0.50, 0.98, vDist) * 0.48)
           * (lum * uIntensity * (1.55 - vDist * 0.18));
  } else {
    // Slot 2: Supersonic Velocity-Stretched Razor Energy Shards
    float age = uTv - aInstA.w;
    float life = aInstB.w;
    if (uGroupVis.y < 0.5 || age < 0.0 || age > life) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      vAlpha = 0.0;
      return;
    }
    float u = age / life;
    vec3 sPos, sTan, sRad;
    evalUnifiedSlashGPU(aInstA.x, 3.20 + aInstA.y, aInstA.z, uArcAngleScale, uArcSpan, uSlashTiltMat, uSlashCenterY, sPos, sTan, sRad);
    float drag = (1.0 - exp(-age * 3.0)) / 3.0;
    vec3 wPos = sPos + sTan * (aInstB.x * drag * uArcSpan) + sRad * (aInstB.y * drag * uArcSpan);
    wPos.y = max(0.06, wPos.y + aInstB.z * drag - 0.45 * age * age);
    vec3 dir = normalize(sTan * aInstB.x + sRad * aInstB.y + vec3(0.0, aInstB.z * 0.5, 0.0));
    mat3 rotM = alignXAxisToDir(dir, 0.0);
    float env = (1.0 - pow(2.0, -10.0 * min(1.0, u * 9.0))) * (1.0 - smoothstep(0.32, 1.0, u));
    vec3 sc = vec3(aInstC.x * (0.55 + 0.85 * env), aInstC.y * env, aInstC.y * env);
    localPos = wPos + rotM * (position * sc);
    vAlpha = uCancelFade;
    vec3 baseC = (aMeta.w < 0.5) ? uColorCore
               : ((aMeta.w < 1.5) ? mix(uColorPrimary, uColorCore, 0.42) : mix(uColorCyan, uColorCore, 0.38));
    vColor = baseC * (1.38 * uIntensity);
  }

  gl_Position = projectionMatrix * modelViewMatrix * vec4(localPos, 1.0);
}
`,st=`
${Y}
varying vec2 vUv;
varying vec3 vColor;
varying float vAlpha;
varying float vKind;
varying float vDist;

void main() {
  if (vAlpha <= 0.004) discard;
  float a;
  if (vKind < 1.5) {
    a = pow(1.0 - smoothstep(0.04, 1.0, clamp(vDist, 0.0, 1.0)), 1.65) * vAlpha;
  } else {
    a = smoothstep(0.0, 0.30, vUv.x) * vAlpha;
  }
  if (a < 0.015) discard;
  gl_FragColor = vec4(finalizeOutColor(vColor), clamp(a, 0.0, 0.96));
}
`,ct=`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;function lt(e,n=640){let r=new t.BufferGeometry;r.setAttribute(`position`,new t.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3)),r.setAttribute(`uv`,new t.Float32BufferAttribute([0,0,2,0,0,2],2));let i=new t.Scene,a=new t.OrthographicCamera(-1,1,1,-1,0,1),o=new t.ShaderMaterial({vertexShader:ct,fragmentShader:`
uniform sampler2D tInput;
uniform vec2 uTexelSize;
varying vec2 vUv;
vec3 san(vec3 c){ return vec3((c.r>=0.0&&c.r<65000.0)?c.r:0.0,(c.g>=0.0&&c.g<65000.0)?c.g:0.0,(c.b>=0.0&&c.b<65000.0)?c.b:0.0); }
vec3 ex(vec3 raw){
  vec3 c = san(raw);
  float peak = max(c.r, max(c.g, c.b));
  float w = smoothstep(0.52, 1.08, peak);
  return (c / (1.0 + max(0.0, peak - 1.15) * 0.68)) * w;
}
void main(){
  vec2 h = uTexelSize * 0.5;
  vec3 s = ex(texture2D(tInput, vUv + vec2(-h.x, -h.y)).rgb)
         + ex(texture2D(tInput, vUv + vec2( h.x, -h.y)).rgb)
         + ex(texture2D(tInput, vUv + vec2(-h.x,  h.y)).rgb)
         + ex(texture2D(tInput, vUv + vec2( h.x,  h.y)).rgb);
  gl_FragColor = vec4(s * 0.25, 1.0);
}`,uniforms:{tInput:{value:null},uTexelSize:{value:new t.Vector2(1/1280,1/720)}},depthTest:!1,depthWrite:!1,fog:!1,toneMapped:!1}),s=new t.ShaderMaterial({vertexShader:ct,fragmentShader:`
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
}`,uniforms:{tInput:{value:null},uOffset:{value:new t.Vector2(1/640,1/360)}},depthTest:!1,depthWrite:!1,fog:!1,toneMapped:!1}),c=new t.ShaderMaterial({vertexShader:ct,fragmentShader:`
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
    glow = (texture2D(tTight, vUv).rgb * 0.56 + texture2D(tMid, vUv).rgb * 0.24 + texture2D(tWide, vUv).rgb * 0.06)
         * (uGlowStrength * uLightBgScale);
    col += glow;
  }
  float maxC = max(col.r, max(col.g, col.b));
  if (maxC > 0.92) {
    float compressed = 0.92 + (maxC - 0.92) / (1.0 + (maxC - 0.92) * 0.85);
    col *= compressed / maxC;
  }
  col = clamp(col, 0.0, 1.0);
  float outA = clamp(max(b.a, max(glow.r, max(glow.g, glow.b))), 0.0, 1.0);
  vec3 srgb = mix(col * 12.92, 1.055 * pow(max(col, vec3(1e-5)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), col));
  gl_FragColor = vec4(srgb, outA);
}`,uniforms:{tBase:{value:null},tTight:{value:null},tMid:{value:null},tWide:{value:null},uGlowStrength:{value:1},uLightBgScale:{value:1}},depthTest:!1,depthWrite:!1,fog:!1,toneMapped:!1}),l=new t.Mesh(r,o);l.frustumCulled=!1,i.add(l);let u=e&&typeof e.getContext==`function`?e.getContext():null,d=!!e?.capabilities?.isWebGL2,f=u&&(d?u.getExtension(`EXT_color_buffer_float`)||u.getExtension(`EXT_color_buffer_half_float`):u.getExtension(`EXT_color_buffer_half_float`)&&u.getExtension(`OES_texture_half_float_linear`))?t.HalfFloatType:t.UnsignedByteType,p=(e,n,r)=>new t.WebGLRenderTarget(Math.max(2,e),Math.max(2,n),{type:f,format:t.RGBAFormat,minFilter:t.LinearFilter,magFilter:t.LinearFilter,depthBuffer:r,stencilBuffer:!1}),m=null,h=0,g=0,_=n,v=new t.Vector4,y=new t.Vector4,b=new t.Color,x=[],S=[];function C(e,t,n){let r=Math.max(128,n||_);if(m&&h===e&&g===t&&_===r)return;m&&Object.values(m).forEach(e=>e&&typeof e.dispose==`function`&&e.dispose()),h=e,g=t,_=r;let i=Math.max(2,e>>1),a=Math.max(2,t>>1),o=Math.max(i,a);if(o>_){let e=_/o;i=Math.max(2,Math.floor(i*e)),a=Math.max(2,Math.floor(a*e))}let s=Math.max(2,i>>1),c=Math.max(2,a>>1),l=Math.max(2,s>>1),u=Math.max(2,c>>1);m={base:p(e,t,!0),vfxOnly:null,t1a:p(i,a,!1),t1b:p(i,a,!1),t2:p(s,c,!1),t3:p(l,u,!1),s:[[i,a],[s,c],[l,u]]}}return{async prewarmShaders(){let t=[o,s,c];for(let n=0;n<t.length;n++)l.material=t[n],typeof e.compileAsync==`function`?await e.compileAsync(i,a):typeof e.compile==`function`&&e.compile(i,a)},render(n,r,u,d,f,_,w,T,E,D,O={}){C(Math.max(2,Math.floor(f)),Math.max(2,Math.floor(_)),w);let k=e.autoClear,A=e.getScissorTest(),ee=e.toneMapping;e.getViewport(v),e.getScissor(y),e.getClearColor(b);let j=e.getClearAlpha();e.autoClear=!0,e.setScissorTest(!1),e.toneMapping=t.NoToneMapping;try{e.setRenderTarget(m.base),e.clear(!0,!0,!1),e.render(n,r);let t=m.base.texture,f=h,_=g,y=n.background,C=!!(y&&y.isColor&&Math.max(y.r,y.g,y.b)>.25),w=O.isolateVfx===void 0?C:!!O.isolateVfx;if(w){m.vfxOnly||(m.vfxOnly=p(m.s[0][0],m.s[0][1],!0));let i=O.backdropObjects;if(!i){S.length=0;for(let e=0;e<n.children.length;e++){let t=n.children[e];if(t===u)continue;let r=!1,i=u?u.parent:null;for(;i;){if(i===t){r=!0;break}i=i.parent}r||S.push(t)}i=S}x.length=i.length;for(let e=0;e<i.length;e++)x[e]=i[e].visible,i[e].visible=!1;let a=n.background;n.background=null;try{e.setClearColor(0,0),e.setRenderTarget(m.vfxOnly),e.clear(!0,!0,!1),e.render(n,r)}finally{n.background=a;for(let e=0;e<i.length;e++)i[e].visible=x[e];e.setClearColor(b,j)}t=m.vfxOnly.texture,f=m.vfxOnly.width,_=m.vfxOnly.height}let[k,A]=m.s[0],[ee,M]=m.s[1];o.uniforms.tInput.value=t,o.uniforms.uTexelSize.value.set(1/f,1/_),l.material=o,e.setRenderTarget(m.t1a),e.render(i,a),s.uniforms.tInput.value=m.t1a.texture,s.uniforms.uOffset.value.set(1.25/k,1.25/A),l.material=s,e.setRenderTarget(m.t1b),e.render(i,a),s.uniforms.tInput.value=m.t1b.texture,s.uniforms.uOffset.value.set(1.85/k,1.85/A),e.setRenderTarget(m.t2),e.render(i,a),s.uniforms.tInput.value=m.t2.texture,s.uniforms.uOffset.value.set(1.85/ee,1.85/M),e.setRenderTarget(m.t3),e.render(i,a),c.uniforms.tBase.value=m.base.texture,c.uniforms.tTight.value=m.t1b.texture,c.uniforms.tMid.value=m.t2.texture,c.uniforms.tWide.value=m.t3.texture,c.uniforms.uGlowStrength.value=d,c.uniforms.uLightBgScale.value=w?.65:1,l.material=c,T?e.setRenderTarget(T,E,D):e.setRenderTarget(null),e.setViewport(v),e.render(i,a)}finally{T?e.setRenderTarget(T,E,D):e.setRenderTarget(null),e.setViewport(v),e.setScissor(y),e.setScissorTest(A),e.setClearColor(b,j),e.autoClear=k,e.toneMapping=ee}},dispose(){m&&Object.values(m).forEach(e=>e&&typeof e.dispose==`function`&&e.dispose()),r.dispose(),o.dispose(),s.dispose(),c.dispose()}}}let ut=new WeakMap;function dt(e,t,n){let r=ut.get(e);return r||(r={pipeline:lt(e,n),owners:new Set,renderer:e},ut.set(e,r)),r.owners.add(t),r}function en(e,t){e&&(e.owners.delete(t),e.owners.size===0&&(e.pipeline.dispose(),ut.delete(e.renderer)))}function tn(e={},n){let r=n!==void 0||e&&typeof e==`object`&&`id`in e&&!(`hitTiming`in e)&&!(`hitRange`in e),i=r&&e&&typeof e==`object`?e:{id:`fierce-slash`,seed:f.seed},a=r?n&&typeof n==`object`?n:{}:e&&typeof e==`object`?e:{},o=typeof a.onHit==`function`?a.onHit:null,s=typeof a.onComplete==`function`?a.onComplete:null,c=w(a.seed===void 0&&Number.isFinite(Number(i.seed))?{...a,seed:Number(i.seed)}:a),u=Object.freeze({start:Number.isFinite(i?.lifecycle?.start)?i.lifecycle.start:f.start,end:Number.isFinite(i?.lifecycle?.end)?i.lifecycle.end:f.end}),d=[...h],S=new t.Sphere(new t.Vector3(0,1.45,.35),5.6),C={},T=new Set,k=new t.Vector2,j=!1,M=0,N=new t.Group;N.name=`FierceSlashEffect`;let P=new t.Group;P.name=`FierceSlashPivot`,N.add(P);let F=new Float32Array(h.length);F.fill(1);let I=0,L=!1,R=-1,z=-1,B=-.001,V=new t.Vector3,H=new t.Vector3,re=new t.Quaternion,U=new t.Vector3,W=new t.Color,G=new t.Color,K=new t.Color,q=new t.Color,J=new t.Color,Y=new t.Color,X={h:0,s:0,l:0},oe=new t.Color(`#ffffff`);function ct(){if(G.set(c.colorPrimary),K.set(c.colorCyan),c.colorCore?W.set(c.colorCore):c.colorPrimary===_.colorPrimary?W.set(v.colorCore):W.copy(oe).lerp(G,.14),c.colorSplatter)q.set(c.colorSplatter);else if(c.colorPrimary===_.colorPrimary)q.set(v.colorSplatter);else{G.getHSL(X,t.SRGBColorSpace);let e=(X.h-34/360+1)%1,n=Math.min(.98,Math.max(.72,X.s*.96)),r=Math.min(.5,Math.max(.34,X.l*.8));q.setHSL(e,n,r,t.SRGBColorSpace)}if(c.colorInk?J.set(c.colorInk):c.colorPrimary===_.colorPrimary?J.set(v.colorInk):(G.getHSL(X,t.SRGBColorSpace),J.setHSL((X.h-.08+1)%1,Math.min(.65,X.s*.55),.025,t.SRGBColorSpace)),c.colorWind)Y.set(c.colorWind);else if(c.colorCyan===_.colorCyan)Y.set(v.colorWind);else{K.getHSL(X,t.SRGBColorSpace);let e=Math.min(.76,Math.max(.35,X.s*.72)),n=Math.min(.26,Math.max(.15,X.l*.42));Y.setHSL(X.h,e,n,t.SRGBColorSpace)}}ct();function lt(){P.rotation.y=c.forwardAxis===`+x`?Math.PI*.5:0}lt();function ut(){return Math.max(.5,c.hitRange*c.size*c.arcSpan)}function tn(){return c.hitRange/m*c.size}function rn(){return Math.max(100,Math.min(360,Number(c.hitArcAngle)||240))/240}function an(){return ne[c.comboMode]||ne.triple}function on(){let e=Math.max(.05,Math.min(.55,Number(c.hitTiming)||f.apexTime)),t=ut(),n=Math.max(100,Math.min(360,Number(c.hitArcAngle)||240)),r=an();if(r.length>1)return r.map((r,i)=>{let a=r.delay+e;return{hitIndex:i,strikeIndex:i,reverse:r.reverse,label:r.label,time:Number(a.toFixed(4)),windowStart:Number(Math.max(0,a-.045).toFixed(4)),windowEnd:Number((a+.075).toFixed(4)),range:Number((t*r.scale*r.arcMul).toFixed(4)),arcAngleDeg:n,damageWeight:r.damageWeight}});let i=c.hitCount===3?3:c.hitCount===2?2:1;if(i===1)return[{hitIndex:0,strikeIndex:0,reverse:!1,label:`fierceCleave`,time:Number(e.toFixed(4)),windowStart:Number(Math.max(0,e-.045).toFixed(4)),windowEnd:Number((e+.075).toFixed(4)),range:t,arcAngleDeg:n,damageWeight:1}];if(i===2){let r=e*.68;return[{hitIndex:0,strikeIndex:0,reverse:!1,label:`cleaveEntry`,time:Number(r.toFixed(4)),windowStart:Number(Math.max(0,r-.03).toFixed(4)),windowEnd:Number((r+.045).toFixed(4)),range:t*.94,arcAngleDeg:n,damageWeight:.4},{hitIndex:1,strikeIndex:0,reverse:!1,label:`fierceCleaveApex`,time:Number(e.toFixed(4)),windowStart:Number(Math.max(0,e-.03).toFixed(4)),windowEnd:Number((e+.07).toFixed(4)),range:t,arcAngleDeg:n,damageWeight:.6}]}let a=e*.48,o=e*.76;return[{hitIndex:0,strikeIndex:0,reverse:!1,label:`cleaveEdge`,time:Number(a.toFixed(4)),windowStart:Number(Math.max(0,a-.025).toFixed(4)),windowEnd:Number((a+.035).toFixed(4)),range:t*.9,arcAngleDeg:n,damageWeight:.25},{hitIndex:1,strikeIndex:0,reverse:!1,label:`cleaveSweep`,time:Number(o.toFixed(4)),windowStart:Number(Math.max(0,o-.025).toFixed(4)),windowEnd:Number((o+.04).toFixed(4)),range:t*.96,arcAngleDeg:n,damageWeight:.3},{hitIndex:2,strikeIndex:0,reverse:!1,label:`fierceCleaveApex`,time:Number(e.toFixed(4)),windowStart:Number(Math.max(0,e-.025).toFixed(4)),windowEnd:Number((e+.07).toFixed(4)),range:t,arcAngleDeg:n,damageWeight:.45}]}let sn=null;function cn(){return sn||=on()}let Z=null,ln=b(c.quality),un=c.seed;function dn(e,n){let r=y[e]||y.high,i=A(n,r.atlasSize),a=ie(e,n),o=[],s=[],l={value:rn()},u={value:c.bladeVolume},d={value:c.inkContrast},f={value:c.windStrength},p={value:c.cyanBalance},m={value:c.splatterDensity},h={value:c.outputColorSpace===`linear`?0:1},g={value:i},_={value:W},v={value:G},b={value:K},x={value:q},S={value:J},C={value:Y},w=[];for(let e=0;e<3;e++){let n=new t.Group;n.name=`fierceSlashStrike_${e}`,n.visible=!1,P.add(n),s.push(n);let r={value:0},i={value:0},y={value:1},T={value:c.arcSpan},E={value:c.intensity},D={value:1},O={value:1.44},k={value:te.clone()},A={value:new t.Matrix3},ee=new t.Vector4,j=new t.Vector4,M=new t.ShaderMaterial({vertexShader:`
attribute vec4 aPolar;
attribute vec4 aMeta; // x=0(fissure) | 1(curtain)
uniform float uArcAngleScale;
uniform float uArcSpan;
uniform float uBladeVolume;
uniform float uSweepSign;  // +1.0 forehand right-to-left, -1.0 backhand left-to-right (always flat on y=0!)
uniform vec4 uGroundState; // x=head, y=cool, z=alpha, w=vis
uniform vec4 uDustState;   // x=head, y=expand, z=erosion, w=alpha*vis
varying vec2 vUv;
varying float vKind;

void main() {
  vUv = uv;
  vKind = aMeta.x;
  float activeW = (aMeta.x < 0.5) ? (uGroundState.z * uGroundState.w) : uDustState.w;
  if (activeW <= 0.004) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  float theta = 1.57079633 + aPolar.x * uArcAngleScale * uSweepSign;
  vec3 pos;
  if (aMeta.x < 0.5) {
    float r = aPolar.y * uArcSpan;
    pos = vec3(cos(theta) * r, aPolar.z, sin(theta) * r);
  } else {
    float r = (aPolar.y + uDustState.y * (0.45 + 0.55 * aPolar.w)) * uArcSpan;
    float y = aPolar.z * (0.75 + 0.35 * uDustState.y) * (0.82 + 0.18 * uBladeVolume);
    pos = vec3(cos(theta) * r, y, sin(theta) * r);
  }
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`,fragmentShader:se,uniforms:{uAtlas:g,uTime:r,uArcAngleScale:l,uArcSpan:T,uBladeVolume:u,uSweepSign:D,uIntensity:E,uInkContrast:d,uEncodeSrgb:h,uGroundState:{value:ee},uDustState:{value:j},uColorCore:_,uColorPrimary:v,uColorSplatter:x,uColorInk:S,uColorCyan:b,uColorWind:C},transparent:!0,depthWrite:!1,side:t.DoubleSide,fog:!1});o.push(M);let N=new t.Mesh(a.groundWakeGeo,M);N.name=`groundWakeMesh_${e}`,N.renderOrder=14+e,N.frustumCulled=!1,n.add(N);let F=[new t.Vector4,new t.Vector4,new t.Vector4,new t.Vector4,new t.Vector4],I=new t.ShaderMaterial({vertexShader:ce,fragmentShader:le,uniforms:{uAtlas:g,uTime:r,uArcAngleScale:l,uArcSpan:T,uBladeVolume:u,uSlashCenterY:O,uSlashTiltMat:k,uNormalDeltaMat:A,uIntensity:E,uCyanBalance:p,uInkContrast:d,uWindStrength:f,uEncodeSrgb:h,uColorCore:_,uColorPrimary:v,uColorCyan:b,uColorSplatter:x,uColorInk:S,uColorWind:C,uRibbonState:{value:F}},transparent:!0,depthWrite:!1,side:t.DoubleSide,fog:!1});o.push(I);let L=new t.Mesh(a.unifiedRibbonGeo,I);L.name=`unifiedSlashRibbons_${e}`,L.renderOrder=21+e*10,L.frustumCulled=!1,n.add(L);let ne=new t.Vector4,R=new t.ShaderMaterial({vertexShader:ue,fragmentShader:de,uniforms:{uAtlas:g,uTime:r,uArcAngleScale:l,uArcSpan:T,uBladeVolume:u,uSlashCenterY:O,uSlashTiltMat:k,uNormalDeltaMat:A,uIntensity:E,uInkContrast:d,uEncodeSrgb:h,uColorCore:_,uColorPrimary:v,uColorSplatter:x,uColorInk:S,uState:{value:ne}},transparent:!0,depthWrite:!1,side:t.FrontSide,fog:!1});o.push(R);let z=new t.Mesh(a.heroBladeGeo,R);z.name=`coreRazorBladeArc_${e}`,z.renderOrder=24+e*10,z.frustumCulled=!1,n.add(z);let B=[new t.Vector4,new t.Vector4],V=new t.ShaderMaterial({vertexShader:et,fragmentShader:tt,uniforms:{uAtlas:g,uTime:r,uArcAngleScale:l,uArcSpan:T,uBladeVolume:u,uSlashCenterY:O,uSlashTiltMat:k,uNormalDeltaMat:A,uSplatterDensity:m,uInkContrast:d,uEncodeSrgb:h,uColorSplatter:x,uColorPrimary:v,uColorInk:S,uLacquerState:{value:B}},transparent:!0,depthWrite:!1,side:t.DoubleSide,fog:!1});o.push(V);let H=new t.Mesh(a.lacquerGeo,V);H.name=`lacquerPaintSlashRibbons_${e}`,H.renderOrder=25+e*10,H.frustumCulled=!1,n.add(H);let re=new t.Vector2(1,1),U=new t.ShaderMaterial({vertexShader:nt,fragmentShader:rt,uniforms:{uTv:i,uCancelFade:y,uArcAngleScale:l,uArcSpan:T,uSplatterDensity:m,uIntensity:E,uEncodeSrgb:h,uGroupVis:{value:re},uSlashCenterY:O,uSlashTiltMat:k,uColorCore:_,uColorPrimary:v,uColorSplatter:x,uColorInk:S},transparent:!0,depthWrite:!0,side:t.FrontSide,fog:!1});o.push(U);let W=new t.Mesh(a.particleBeadsGeo,U);W.name=`gpuBeadsAndEmbers_${e}`,W.renderOrder=28+e*10,W.frustumCulled=!1,n.add(W);let G=new t.Vector2(1,1),K=new t.ShaderMaterial({vertexShader:it,fragmentShader:at,uniforms:{uAtlas:g,uTime:r,uTv:i,uCancelFade:y,uArcAngleScale:l,uArcSpan:T,uIntensity:E,uCyanBalance:p,uEncodeSrgb:h,uGroupVis:{value:G},uSlashCenterY:O,uSlashTiltMat:k,uColorCore:_,uColorPrimary:v,uColorCyan:b},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,fog:!1});o.push(K);let q=new t.Mesh(a.additiveDoubleGeo,K);q.name=`gpuAdditiveDouble_${e}`,q.renderOrder=26+e*10,q.frustumCulled=!1,n.add(q);let J=new t.Vector2(1,1),ie=new t.ShaderMaterial({vertexShader:ot,fragmentShader:st,uniforms:{uTv:i,uCancelFade:y,uArcAngleScale:l,uArcSpan:T,uIntensity:E,uEncodeSrgb:h,uGroupVis:{value:J},uSlashCenterY:O,uSlashTiltMat:k,uColorCore:_,uColorPrimary:v,uColorCyan:b},transparent:!0,depthWrite:!1,side:t.FrontSide,blending:t.AdditiveBlending,fog:!1});o.push(ie);let ae=new t.Mesh(a.additiveFrontGeo,ie);ae.name=`gpuAdditiveFront_${e}`,ae.renderOrder=29+e*10,ae.frustumCulled=!1,n.add(ae),w.push({strikeIdx:e,strikeRoot:n,uTimeObj:r,uTvObj:i,uCancelObj:y,uArcSpanObj:T,uIntensityObj:E,uSweepSignObj:D,uSlashCenterYObj:O,uTiltObj:k,uNormalDeltaObj:A,groundState:ee,dustState:j,groundWakeMesh:N,ribbonStates:F,unifiedRibbonMesh:L,heroBladeState:ne,heroBladeMesh:z,lacquerStates:B,lacquerMesh:H,beadGroupVis:re,particleBeadsMesh:W,addDoubleVis:G,additiveDoubleMesh:q,addFrontVis:J,additiveFrontMesh:ae})}return{qualityName:e,seedVal:n,atlasSize:r.atlasSize,materials:o,children:s,uArcAngleObj:l,uBladeVolObj:u,uInkContrastObj:d,uWindStrengthObj:f,uCyanBalanceObj:p,uSplatterDensObj:m,uEncodeSrgbObj:h,strikes:w}}function er(e){if(e){for(let t of e.children)P.remove(t);for(let t of e.materials)t.dispose();ae(e.qualityName,e.seedVal),ee(e.seedVal,e.atlasSize)}}Z=dn(ln,un);function tr(e,t,n,r,i,a,o){if(a<.5||e<t||e>r+i)return o.set(0,0,1,0),!1;let s=O(E((e-t)/Math.max(.02,n))),c=E((e-r)/Math.max(.05,i)),l=function(e){let t=E(e);return t<.5?2*t*t:1-(-2*t+2)**2/2}(E((c-.14)/.86))*.78,u=c**1.05,d=D(0,.025,e-t)*(1-D(.68,1,c));return o.set(s,l,u,d),d>.004}function nr(e,t,n,r,i,a,o){if(n<0||n>=i||a<=.004)return e.strikeRoot.visible=!1,e.groundWakeMesh.visible=!1,e.unifiedRibbonMesh.visible=!1,e.heroBladeMesh.visible=!1,e.lacquerMesh.visible=!1,e.particleBeadsMesh.visible=!1,e.additiveDoubleMesh.visible=!1,e.additiveFrontMesh.visible=!1,!1;let s=n<=r?.09+n/r*.13:.22+(n-r);if(o>=0){let e=o<=r?.09+o/r*.13:.22+(o-r);s=Math.min(s,e+.04)}e.strikeRoot.visible=!0,e.strikeRoot.scale.setScalar(t.scale),e.groundWakeMesh.position.y=e.strikeIdx*.008/t.scale,e.uTimeObj.value=s,e.uTvObj.value=s,e.uCancelObj.value=a,e.uArcSpanObj.value=c.arcSpan*t.arcMul,e.uIntensityObj.value=c.intensity*t.intensityMul,e.uSweepSignObj.value=t.sweepSign,e.uSlashCenterYObj.value=t.localCenterY,e.uTiltObj.value.copy(t.tiltMat3),e.uNormalDeltaObj.value.copy(t.normalDeltaMat3);let l=!1,u=!1,d=F[g.groundGougeScorchArc];if(s>=.1&&s<=1.46&&d>.5&&a>.01){let t=(s-.1)/1.36,n=O(E((s-.1)/.16)),r=D(.1,.94,t),i=D(0,.04,t)*(1-D(.74,1,t))*a;e.groundState.set(n,r,i,d),i>.008&&(u=!0)}else e.groundState.set(0,1,0,0);let f=F[g.groundDustShockPlumes];if(s>=.11&&s<=.68&&f>.5&&c.windStrength>.02&&a>.01){let t=(s-.11)/.57,n=O(E((s-.11)/.15)),r=function(e){let t=1-E(e);return 1-t*t*t*t}(t)*1.15,i=D(.28,1,t),o=D(0,.1,t)*(1-D(.55,1,t))*E(c.windStrength)*a;e.dustState.set(n,r,i,o*f),o>.008&&(u=!0)}else e.dustState.set(0,0,1,0);e.groundWakeMesh.visible=u,l||=u;let p=!1;if(p=tr(s,.095,.15,.32,.38,F[g.outerPlasmaEdgeWave],e.ribbonStates[0])||p,p=tr(s,.1,.17,.36,.54,F[g.calligraphicInkBackbone],e.ribbonStates[1])||p,p=tr(s,.1,.18,.34,.44,F[g.volumetricShockShell],e.ribbonStates[2])||p,p=tr(s,.1,.15,.3,.36,F[g.innerHarmonicSpeedArcs],e.ribbonStates[3])||p,p=tr(s,.11,.16,.3,.35,F[g.innerHarmonicSpeedArcs],e.ribbonStates[4])||p,a<1)for(let t=0;t<5;t++)e.ribbonStates[t].w*=a;e.unifiedRibbonMesh.visible=p&&a>.004,l||=e.unifiedRibbonMesh.visible;let m=tr(s,.09,.16,.34,.46,F[g.coreRazorBladeArc],e.heroBladeState);e.heroBladeState.w*=a,e.heroBladeMesh.visible=m&&a>.004,l||=e.heroBladeMesh.visible;let h=F[g.lacquerPaintSlashRibbons],_=!1;_=tr(s,.1,.16,.35,.52,h,e.lacquerStates[0])||_,_=tr(s,.12,.17,.34,.48,h,e.lacquerStates[1])||_,e.lacquerStates[0].w*=a,e.lacquerStates[1].w*=a,e.lacquerMesh.visible=_&&c.splatterDensity>.05&&a>.004,l||=e.lacquerMesh.visible;let v=s>=.12&&s<=1.12&&F[g.microInkSprayDroplets]>.5,y=s>=.16&&s<=1.62&&F[g.risingEmberAshVortex]>.5;e.beadGroupVis.set(+!!v,+!!y),e.particleBeadsMesh.visible=(v||y)&&a>.01,l||=e.particleBeadsMesh.visible;let b=s>=.16&&s<=.62&&F[g.supersonicShockRings]>.5,x=s>=.1&&s<=.84&&F[g.bladeEdgeDryBrushFibers]>.5;e.addDoubleVis.set(+!!b,+!!x),e.additiveDoubleMesh.visible=(b||x)&&a>.01,l||=e.additiveDoubleMesh.visible;let S=s>=.17&&s<=.36&&F[g.dimensionalRiftFlare]>.5,C=s>=.12&&s<=.9&&F[g.razorEnergyShards]>.5;return e.addFrontVis.set(+!!S,+!!C),e.additiveFrontMesh.visible=(S||C)&&a>.01,l||=e.additiveFrontMesh.visible,e.strikeRoot.visible=l,l}function Q(e,t=!1){let n=Math.max(.05,Math.min(.55,Number(c.hitTiming)||f.apexTime)),r=an(),i=r[r.length-1].delay,a=l+(n-f.apexTime),d=i+a,p=Math.max(0,Math.min(d,e)),m=1;R>=0&&(m=E(1-(p-R)/.16)),P.scale.setScalar(tn());let h=r[r.length-1].scale*r[r.length-1].arcMul;S.radius=5.6*Math.max(.5,tn()*c.arcSpan*h);let g=p>=d||R>=0&&m<=.004,_=Math.max(u.start+.1,d-u.end),v=`finished`;R>=0&&m<=.004?v=`cancelled`:p<u.start?v=`sweep`:p<i+n+.24?v=`climax`:p<_?v=`erosion`:p<d&&(v=`dissipate`);let y=`finished`;y=g?`finished`:R>=0||p>=_?`ending`:p>=u.start?`active`:`starting`,$.duration=d,$.cycleDuration=d,$.phase=y,$.stage=v,$.finished=g,$.elapsed=p,$.currentTime=p;let b=cn();z=-1;for(let e=0;e<b.length;e++){let n=b[e];if(R<0&&p>=n.windowStart&&p<=n.windowEnd&&(z=e),t&&R<0&&o){let t=1<<e;(I&t)===0&&p>=n.time&&B<n.time+.08&&(I|=t,N.updateMatrixWorld(!0),N.getWorldPosition(V),N.getWorldQuaternion(re),H.set(+(c.forwardAxis===`+x`),0,c.forwardAxis===`+x`?0:1).applyQuaternion(re).normalize(),o({...n,origin:V.clone(),forward:H.clone(),height:c.hitHeight*c.size}))}}if(t&&s&&!L&&$.finished&&(L=!0,s({cancelled:R>=0,elapsed:p})),B=p,$.finished){N.visible=!1;for(let e=0;e<Z.strikes.length;e++){let t=Z.strikes[e];t.strikeRoot.visible=!1,t.groundWakeMesh.visible=!1,t.unifiedRibbonMesh.visible=!1,t.heroBladeMesh.visible=!1,t.lacquerMesh.visible=!1,t.particleBeadsMesh.visible=!1,t.additiveDoubleMesh.visible=!1,t.additiveFrontMesh.visible=!1}}else{N.visible=!0,Z.uArcAngleObj.value=rn(),Z.uBladeVolObj.value=c.bladeVolume,Z.uInkContrastObj.value=c.inkContrast,Z.uWindStrengthObj.value=c.windStrength,Z.uCyanBalanceObj.value=c.cyanBalance,Z.uSplatterDensObj.value=E(c.splatterDensity),Z.uEncodeSrgbObj.value=c.outputColorSpace===`linear`?0:1;for(let e=0;e<Z.strikes.length;e++){let t=Z.strikes[e];if(e<r.length){let i=r[e],o=p-i.delay,s=R>=0?Math.max(0,R-i.delay):-1;nr(t,i,o,n,a,m,s)}else t.strikeRoot.visible=!1}}}let $={group:N,layers:d,lifecycle:u,settings:c,boundingSphere:S,duration:p,cycleDuration:p,elapsed:0,currentTime:0,phase:`starting`,stage:`sweep`,finished:!1,update(e){if(j||$.finished||!(e>0)||!Number.isFinite(e))return $;M++;let t=e*c.speed;if(o&&t<=.5){let e=t;for(;e>1e-6;){let t=Math.min(.04,e);if(e-=t,Q($.elapsed+t,!0),$.finished)break}}else Q($.elapsed+t,!0);return $},setTime(e){if(j)return $;M++;let t=Number.isFinite(Number(e))?Math.max(0,Number(e)):0;return R=-1,B=Math.max(0,t)-.001,Q(t,!1),$},seek(e){return $.setTime(e)},reset(e){if(j)return $;if(M++,e&&typeof e==`object`&&Number.isFinite(Number(e.variationSeed))){let t=Math.floor(x(e.variationSeed,1,0x7fffffff,c.seed));if(t!==c.seed){c.seed=t,un=t;let e=Z;Z=dn(ln,un),er(e)}}return I=0,L=!1,R=-1,z=-1,B=-.001,Q(0,!1),$},replay(){return $.reset()},trigger(e={}){Array.isArray(e.position)?N.position.set(e.position[0],e.position[1],e.position[2]):e.position&&typeof e.position.x==`number`&&N.position.copy(e.position),typeof e.rotationY==`number`&&(N.rotation.y=e.rotationY);let t=!1,n={};for(let r of Object.keys(_))e[r]!==void 0&&(n[r]=e[r],t=!0);return e.comboCount!==void 0&&e.comboMode===void 0&&(n.comboCount=e.comboCount,t=!0),t&&$.setOptions(n),$.reset(),$},cancel(e=.16){return j||R<0&&(R=$.elapsed,e<=.001&&($.finished=!0,$.phase=`finished`,$.stage=`cancelled`),Q($.elapsed,!1)),$},getHitSchedule(){return cn().map(e=>({...e}))},getHitVolume(){return N.updateMatrixWorld(!0),N.getWorldPosition(V),N.getWorldQuaternion(re),H.set(+(c.forwardAxis===`+x`),0,c.forwardAxis===`+x`?0:1).applyQuaternion(re).normalize(),{origin:V.clone(),forward:H.clone(),radius:ut(),arcAngleDeg:Math.max(100,Math.min(360,Number(c.hitArcAngle)||240)),height:c.hitHeight*c.size,activeHitIndex:z}},isPointInRange(e,n=0){if(!e)return!1;N.updateMatrixWorld(!0),U.set(e.x,e.y,e.z),P.worldToLocal(U);let r=tn(),i=U.x*r,a=U.y*r,o=U.z*r,s=c.hitHeight*c.size+n;if(a<-.25-n||a>s+.5)return!1;let l=Math.hypot(i,o);if(l>ut()+n)return!1;if(l<.05)return!0;let u=t.MathUtils.degToRad(Math.max(100,Math.min(360,Number(c.hitArcAngle)||240))*.5);if(u>=Math.PI-.001)return!0;let d=o/l;return Math.acos(Math.max(-1,Math.min(1,d)))<=u+Math.atan2(n,Math.max(.25,l))},setOptions(e={}){if(j)return $;let t=w({...c,...e}),n=b(t.quality),r=n!==ln||t.seed!==un;if(Object.assign(c,t),`colorCore`in t||delete c.colorCore,`colorSplatter`in t||delete c.colorSplatter,`colorInk`in t||delete c.colorInk,`colorWind`in t||delete c.colorWind,ct(),lt(),r){ln=n,un=c.seed;let e=Z;Z=dn(ln,un),er(e)}return sn=null,Q($.elapsed,!1),$},setLayerVisible(e,t){if(j)return $;let n=g[e];return n===void 0||(F[n]=+!!t,Q($.elapsed,!1)),$},getLayerNames(){return[...h]},async prewarm(e,n,r){if(j||!e||!n)return!1;let i=!!(n.isScene&&r&&r.isCamera),a=i?r:n,o=i?n:r,s=M,l=$.elapsed,u=N.visible,d=null,f=null;try{let n=o||(d=new t.Scene,f=N.parent,d.add(N),d);if(Q(c.comboMode===`single`?.15:c.comboMode===`double`?.41:.7,!1),typeof e.compileAsync==`function`?await e.compileAsync(n,a):typeof e.compile==`function`&&e.compile(n,a),c.glowIntensity>.001&&typeof e.getDrawingBufferSize==`function`){let t=dt(e,C,ln===`low`?360:ln===`medium`?480:640);T.add(t),await t.pipeline.prewarmShaders()}return!0}finally{d&&f?f.add(N):d&&d.remove(N),j||(M===s?(Q(l,!1),N.visible=u):Q($.elapsed,!1))}},render(e,t,n,r=null){if(j||!e||!t||!n)return!1;let i=r&&typeof r==`object`?r:{},a=typeof r==`number`?r:c.glowIntensity;if(!(N.visible&&!$.finished&&$.elapsed>.001)||a<=.001)return e.render(t,n),!1;let o=typeof e.getRenderTarget==`function`?e.getRenderTarget():null,s=typeof e.getActiveCubeFace==`function`?e.getActiveCubeFace():0,l=typeof e.getActiveMipmapLevel==`function`?e.getActiveMipmapLevel():0,u,d;if(o)u=o.width,d=o.height;else if(typeof e.getDrawingBufferSize==`function`)e.getDrawingBufferSize(k),u=k.x,d=k.y;else return e.render(t,n),!1;let f=ln===`low`?360:ln===`medium`?480:640,p=dt(e,C,f);T.add(p);let m=Z?Z.uEncodeSrgbObj.value:1;Z&&(Z.uEncodeSrgbObj.value=0);try{p.pipeline.render(t,n,N,a,u,d,f,o,s,l,i)}finally{Z&&(Z.uEncodeSrgbObj.value=m)}return!0},dispose(){if(!j){j=!0,$.finished=!0,$.phase=`finished`,$.stage=`finished`,N.visible=!1;for(let e of T)en(e,C);T.clear(),er(Z),Z=null,N.parent&&N.parent.remove(N)}}};return nn.set($,e=>{Z&&(Z.uEncodeSrgbObj.value=e)}),Q(0,!1),$}let nn=new WeakMap;return e.FIERCE_SLASH=f,e.FIERCE_SLASH_BASE_RANGE=m,e.FIERCE_SLASH_DEFAULTS=_,e.FIERCE_SLASH_DOUBLE_DELAY=u,e.FIERCE_SLASH_DURATION=p,e.FIERCE_SLASH_LAYER_NAMES=h,e.FIERCE_SLASH_SINGLE_DURATION=l,e.FIERCE_SLASH_TRIPLE_DELAYS=d,e.createFierceSlashEffect=tn,e.createFierceSlashPool=function(e=6,n={}){let r=new t.Group;r.name=`FierceSlashPool`;let i=[],a=new Uint8Array(Math.max(1,e));for(let t=0;t<Math.max(1,e);t++){let e=tn(n);e.setTime(e.duration),e.group.visible=!1,r.add(e.group),i.push(e)}let o={},s=new Set,c=new t.Vector2,l=!1,u=0;return{group:r,get activeCount(){let e=0;for(let t=0;t<a.length;t++)e+=a[t];return e},spawn(e={}){if(l)return null;let t=-1;for(let e=0;e<i.length;e++)if(!a[e]){t=e;break}t<0&&(t=u,u=(u+1)%i.length);let n=i[t];return a[t]=1,n.group.visible=!0,n.trigger(e),n},update(e){if(!l)for(let t=0;t<i.length;t++){if(!a[t])continue;let n=i[t];n.update(e),n.finished&&(a[t]=0,n.group.visible=!1)}},render(e,t,u,d=null){if(l||!e||!t||!u)return!1;let f=d&&typeof d==`object`?d:{},p=Number.isFinite(Number(n.glowIntensity))?Number(n.glowIntensity):_.glowIntensity,m=typeof d==`number`?d:p,h=!1;for(let e=0;e<i.length;e++)if(a[e]&&i[e].group.visible&&!i[e].finished&&i[e].elapsed>.001){h=!0;break}if(!h||m<=.001)return e.render(t,u),!1;let g=typeof e.getRenderTarget==`function`?e.getRenderTarget():null,v=typeof e.getActiveCubeFace==`function`?e.getActiveCubeFace():0,y=typeof e.getActiveMipmapLevel==`function`?e.getActiveMipmapLevel():0,x,S;if(g)x=g.width,S=g.height;else if(typeof e.getDrawingBufferSize==`function`)e.getDrawingBufferSize(c),x=c.x,S=c.y;else return e.render(t,u),!1;let C=b(n.quality??_.quality),w=C===`low`?360:C===`medium`?480:640,T=dt(e,o,w);s.add(T);let E=[];for(let e=0;e<i.length;e++){if(!a[e])continue;let t=nn.get(i[e]);t&&(E.push(t),t(0))}try{T.pipeline.render(t,u,r,m,x,S,w,g,v,y,f)}finally{let e=n.outputColorSpace===`linear`?0:1;for(let t=0;t<E.length;t++)E[t](e)}return!0},cancelAll(e=.12){for(let t=0;t<i.length;t++)a[t]&&i[t].cancel(e)},dispose(){if(!l){l=!0;for(let e of s)en(e,o);s.clear();for(let e=0;e<i.length;e++)i[e].dispose();i.length=0}}}},e.normalizeFierceSlashOptions=w,e.prewarmFierceSlash=function(e,n,r={}){let{keepCached:i=!0,...a}=r,o=b(a.quality??_.quality),s=a.seed??_.seed,c=y[o]||y.high,l=!1;i&&(A(s,c.atlasSize),ie(o,s),l=!0);let u=new t.Scene,d=tn({...a,quality:o,seed:s});return d.setTime(d.settings.comboMode===`single`?.15:.7),u.add(d.group),e&&n&&typeof e.compile==`function`&&e.compile(u,n),d.dispose(),{release(){l&&(l=!1,ae(o,s),ee(s,c.atlasSize))}}},e})({},e),n=t.FIERCE_SLASH,r=t.FIERCE_SLASH_BASE_RANGE,i=t.FIERCE_SLASH_DEFAULTS,a=t.FIERCE_SLASH_DOUBLE_DELAY,o=t.FIERCE_SLASH_DURATION,s=t.FIERCE_SLASH_LAYER_NAMES,c=t.FIERCE_SLASH_SINGLE_DURATION,l=t.FIERCE_SLASH_TRIPLE_DELAYS,u=t.createFierceSlashEffect,d=t.createFierceSlashPool,f=t.normalizeFierceSlashOptions,p=t.prewarmFierceSlash,m={comboMode:`triple`,hitTiming:.13,hitRange:3.2,hitArcAngle:240,hitHeight:2.6,hitCount:1,forwardAxis:`+z`,size:1,speed:1,intensity:1.08,arcSpan:1,bladeVolume:1,splatterDensity:1,inkContrast:1.05,windStrength:1,cyanBalance:1,glowIntensity:1,quality:`high`,outputColorSpace:`auto`,seed:202604,colorPrimary:`#ffb42e`,colorCyan:`#24e8ff`};function h(e={}){return u({id:`fierce-slash`,seed:202604,lifecycle:{start:.12,end:.65}},{...m,...e})}export{n as FIERCE_SLASH,r as FIERCE_SLASH_BASE_RANGE,i as FIERCE_SLASH_DEFAULTS,a as FIERCE_SLASH_DOUBLE_DELAY,o as FIERCE_SLASH_DURATION,s as FIERCE_SLASH_LAYER_NAMES,c as FIERCE_SLASH_SINGLE_DURATION,l as FIERCE_SLASH_TRIPLE_DELAYS,d as createFierceSlashPool,h as default,m as defaultOptions,f as normalizeFierceSlashOptions,p as prewarmFierceSlash};