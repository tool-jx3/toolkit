import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);function l(e,t,n,r){return typeof e==`number`&&Number.isFinite(e)?Math.min(n,Math.max(t,e)):r}function u(e,t){return typeof e==`string`&&/^#[0-9a-f]{6}$/i.test(e)?e:t}let d=Object.freeze({duration:8,durationMin:3,durationMax:20,start:.85,end:1.82,ignitionBurst:.04,zenithBurst:3.58,color:`#ff5c00`,seed:20261219}),f=d.duration,p=Object.freeze({size:1,speed:1,duration:8,glowIntensity:1,intensity:1.05,turbulence:1.08,wingSpread:1,starIntensity:1.15,saturation:1.16,density:1,colorCore:`#fff2b2`,colorWarm:`#ff5c00`,colorMagenta:`#ff087f`,colorEmerald:`#0ae69e`,colorCobalt:`#1645ff`,colorVoid:`#2b0659`,quality:`high`}),m=Object.freeze({high:Object.freeze({geoTier:`high`,densityScale:1}),medium:Object.freeze({geoTier:`medium`,densityScale:.72}),low:Object.freeze({geoTier:`low`,densityScale:.48})});function h(e={}){let t=e.quality===`low`||e.quality===`medium`?e.quality:`high`;return{size:l(e.size,.25,2,1),speed:l(e.speed,.25,2,1),duration:l(e.duration,3,20,8),glowIntensity:l(e.glowIntensity,0,2.2,1),intensity:l(e.intensity,.45,1.85,1.05),turbulence:l(e.turbulence,.2,2,1.08),wingSpread:l(e.wingSpread,.6,1.45,1),starIntensity:l(e.starIntensity,0,2,1.15),saturation:l(e.saturation,.5,1.5,1.16),density:l(e.density,.25,1,1),colorCore:u(e.colorCore,`#fff2b2`),colorWarm:u(e.colorWarm,`#ff5c00`),colorMagenta:u(e.colorMagenta,`#ff087f`),colorEmerald:u(e.colorEmerald,`#0ae69e`),colorCobalt:u(e.colorCobalt,`#1645ff`),colorVoid:u(e.colorVoid,`#2b0659`),quality:t}}function g(e){let t=e>>>0;return()=>(t=Math.imul(1664525,t)+0x3c6ef35f>>>0)/4294967296}function _(e){let n=1/256,r=g(e^0x5f3759df),i=new Float32Array(65536);for(let e=0;e<i.length;e++)i[e]=r();let a=(e,t,n,r)=>{let a=e-Math.floor(e);a>=1&&(a=0);let o=t-Math.floor(t);o>=1&&(o=0);let s=a*n,c=o*r,l=s|0,u=c|0,d=s-l,f=c-u,p=d*d*(3-2*d),m=f*f*(3-2*f),h=l+1===n?0:l+1,g=u*256,_=(u+1===r?0:u+1)*256,v=i[l+g],y=i[h+g],b=i[l+_],x=i[h+_],S=v+(y-v)*p;return S+(b+(x-b)*p-S)*m},o=new Uint8Array(262144);for(let e=0;e<256;e++){let t=e*n,r=e*256;for(let e=0;e<256;e++){let i=e*n,s=(a(i,t,3,3)-.5)*.52,c=(a(i+.37,t+.61,3,3)-.5)*.46,l=(a(i+s,t+c,6,6)-.5)*.22,u=(a(i+s+.19,t+c+.43,6,6)-.5)*.18,d=i+s+l,f=t+c+u,p=.56*a(d,f,3,3)+.32*a(d*1.15,f*1.15,6,6)+.12*a(d,f,12,12),m=1-Math.abs(a(d*1.15,f*.85,4,4)*2-1),h=1-Math.abs(a(d+.27,f-.18,8,6)*2-1),g=.58*m*m+.42*h*h,_=g>1?1:g<0?0:g,v=.6*a(d+.41,f+.23,3,3)+.3*a(d-.15,f+.52,6,6)+.1*a(i+s*.7,t+c*.7,12,12),y=v*v*(3-2*v),b=.64*a(d*.85+.21,f*.85+.37,3,3)+.28*a(d+.47,f+.13,6,6)+.08*a(i+.63,t+.29,12,12),x=(r+e)*4;o[x]=p>1?255:p<0?0:p*255+.5|0,o[x+1]=_*255+.5|0,o[x+2]=y>1?255:y<0?0:y*255+.5|0,o[x+3]=b>1?255:b<0?0:b*255+.5|0}}let s=new t.DataTexture(o,256,256,t.RGBAFormat);return s.wrapS=t.RepeatWrapping,s.wrapT=t.RepeatWrapping,s.magFilter=t.LinearFilter,s.minFilter=t.LinearMipmapLinearFilter,s.generateMipmaps=!0,s.needsUpdate=!0,s}function v(e){let n=0,r=0;for(let t of e)n+=(t.segU+1)*(t.segV+1),r+=t.segU*t.segV*6;let i=new Float32Array(n*3),a=new Float32Array(n*3),o=new Float32Array(n*2),s=new Float32Array(n*4),c=new Float32Array(n*4),l=n>65535?new Uint32Array(r):new Uint16Array(r),u=new t.Vector3,d=new t.Vector3,f=new t.Vector3,p=new t.Vector3,m=new t.Vector3,h=new t.Vector3,g=0,_=0;for(let t of e){let{segU:e,segV:n,evalPoint:r,meta:v}=t,y=g,b=e+1;for(let l=0;l<=n;l++){let _=l/n;for(let l=0;l<=e;l++){let y=l/e;r(y,_,u);let b=1/Math.max(e*4,24),x=1/Math.max(n*4,24),S=Math.min(1,y+b),C=Math.max(0,y-b),w=Math.min(1,_+x),T=Math.max(0,_-x);r(S,_,d),r(C,_,p),p.subVectors(d,p),r(y,w,f),r(y,T,m),m.subVectors(f,m),h.crossVectors(p,m),h.lengthSq()<1e-10?h.set(0,0,1):h.normalize(),t.flipNormal&&h.negate();let E=g*3;i[E]=u.x,i[E+1]=u.y,i[E+2]=u.z,a[E]=h.x,a[E+1]=h.y,a[E+2]=h.z;let D=g*2;o[D]=y,o[D+1]=_;let O=g*4;s[O]=v.seed,s[O+1]=v.paletteMode,s[O+2]=v.accentBias,s[O+3]=v.delay,c[O]=v.curlAmp,c[O+1]=v.flowSpeed,c[O+2]=v.tierFactor,c[O+3]=v.roleId,g++}}for(let r=0;r<n;r++)for(let n=0;n<e;n++){let e=y+r*b+n,i=e+1,a=e+b,o=a+1;t.flipWinding?(l[_++]=e,l[_++]=a,l[_++]=i,l[_++]=i,l[_++]=a,l[_++]=o):(l[_++]=e,l[_++]=i,l[_++]=a,l[_++]=i,l[_++]=o,l[_++]=a)}}let v=new t.BufferGeometry;return v.setAttribute(`position`,new t.BufferAttribute(i,3)),v.setAttribute(`normal`,new t.BufferAttribute(a,3)),v.setAttribute(`uv`,new t.BufferAttribute(o,2)),v.setAttribute(`aMetaA`,new t.BufferAttribute(s,4)),v.setAttribute(`aMetaB`,new t.BufferAttribute(c,4)),v.setIndex(new t.BufferAttribute(l,1)),v.computeBoundingSphere(),v}function y({theta0:e,thetaSweep:n,r0:r,r1:i,r2:a,r3:o,y0:s,y1:c,y2:l,y3:u,baseWidth:d,midWidth:f,tipWidth:p,sCurveAmp:m=.44,sCurvePhase:h=0,tipWhip:g=.36,cupDepth:_=.34,twistStart:v=0,twistEnd:y=.92,segU:b=6,segV:x=20,meta:S}){let C=new t.Vector3,w=new t.Vector3,T=new t.Vector3,E=new t.Vector3,D=new t.Vector3,O=new t.Vector3,k=(t,d)=>{let f=1-t,p=f*f,_=t*t,v=Math.sin(t*Math.PI*2+h)*m*Math.sin(t*Math.PI),y=t**2.4*g,b=p*f*r+3*p*t*i+3*f*_*a+_*t*o+v+y,x=p*f*s+3*p*t*c+3*f*_*l+_*t*u+Math.sin(t*Math.PI*2)*.16*t,S=e+n*t**1.05+Math.sin(t*Math.PI*1.8+h)*.15*t;return d.set(Math.cos(S)*b,x,Math.sin(S)*b),d};return{segU:b,segV:x,meta:S,evalPoint(t,n,r){k(n,C),n>.985?(k(n-.015,T),T.subVectors(C,T)):(k(n+.015,w),T.subVectors(w,C)),T.lengthSq()<1e-8?T.set(0,1,0):T.normalize(),E.set(C.x,0,C.z),E.lengthSq()<1e-6?E.set(Math.cos(e),0,Math.sin(e)):E.normalize(),D.crossVectors(T,E),D.lengthSq()<1e-5?D.set(-Math.sin(e),0,Math.cos(e)):D.normalize(),O.crossVectors(D,T).normalize();let i=Math.sin(n*Math.PI)**.58,a=n**.72*(1-n*.42),o=d*(1-n)**1.45+f*i*(1-.14*n)+p*a,s=t*2-1,c=v+(y-v)*n**.92,l=Math.cos(c),u=Math.sin(c),m=(1-s*s)*_*(.35+.65*i),h=s*o*.5,g=D.x*l+O.x*u,b=D.y*l+O.y*u,x=D.z*l+O.z*u,S=-D.x*u+O.x*l,A=-D.y*u+O.y*l,j=-D.z*u+O.z*l;r.set(C.x+g*h+S*m,C.y+b*h+A*m,C.z+x*h+j*m)}}}function b(e=1){let n=[],r=Math.max(28,Math.round(48*e)),i=Math.max(6,Math.round(10*e)),a=Math.max(24,Math.round(40*e)),o=Math.max(4,Math.round(6*e));n.push({segU:r,segV:i,meta:{seed:.19,paletteMode:0,accentBias:0,delay:0,curlAmp:.02,flowSpeed:1,tierFactor:0,roleId:1},evalPoint(e,t,n){let r=e*Math.PI*2,i=1+.045*Math.sin(r*6+.3)+.03*Math.cos(r*12-.8),a=t*5.65*(.65+.35*i),o=.055*Math.sin(t*Math.PI)*(.7+.3*Math.cos(r*12)),s=.22*Math.exp(-t*t*4.8);n.set(Math.cos(r)*a,.02+s+o,Math.sin(r)*a)}}),n.push({segU:a,segV:o,meta:{seed:.73,paletteMode:0,accentBias:1,delay:.01,curlAmp:.05,flowSpeed:1.75,tierFactor:.5,roleId:1},evalPoint(e,t,n){let r=e*Math.PI*2,i=1+.09*Math.sin(r*8-t*2.2)+.05*Math.cos(r*16+t*3),a=(.3+t*4.35)*i,o=.05+.48*Math.sin(t*Math.PI*.86)**1.25+.14*Math.exp(-t*t*6);n.set(Math.cos(r)*a,o,Math.sin(r)*a)}});let s=v(n);return s.boundingSphere=new t.Sphere(new t.Vector3(0,1,0),9),s}let x=[{maxR:2.42,rIn:.84,rOut:2.46,yBase:.14,spinDir:1.25,bias:.08,tier:0,delay:.01,tiltX:0,tiltZ:0},{maxR:4.35,rIn:2.23,rOut:4.38,yBase:.19,spinDir:-.72,bias:.42,tier:1,delay:.03,tiltX:0,tiltZ:0},{maxR:5.82,rIn:4.15,rOut:5.89,yBase:.13,spinDir:.48,bias:.78,tier:2,delay:.06,tiltX:0,tiltZ:0},{maxR:4.46,rIn:3.47,rOut:4.58,yBase:.94,spinDir:-.95,bias:.92,tier:3,delay:.07,tiltX:0,tiltZ:0,isBelt:!1},{maxR:4.78,rBot:4.54,rTop:4.78,yBase:1.48,beltH:.58,spinDir:.78,bias:.25,tier:4,delay:.1,tiltX:0,tiltZ:0,isBelt:!0}];function S(e=!1,n=1){let r=[],i=e?x.filter(e=>e.tier>2.5):x,a=Math.max(32,Math.round(48*n)),o=new t.Euler,s=new t.Vector3;for(let e of i)e.isBelt?r.push({segU:a,segV:1,meta:{seed:e.maxR,paletteMode:e.spinDir,accentBias:e.bias,delay:e.delay,curlAmp:0,flowSpeed:1,tierFactor:e.tier,roleId:2},evalPoint(t,n,r){let i=t*Math.PI*2,a=e.rBot+(e.rTop-e.rBot)*n;r.set(Math.cos(i)*a,e.yBase+n*e.beltH,Math.sin(i)*a)}}):(o.set(e.tiltX,0,e.tiltZ),r.push({segU:24,segV:1,meta:{seed:e.maxR,paletteMode:e.spinDir,accentBias:e.bias,delay:e.delay,curlAmp:0,flowSpeed:1,tierFactor:e.tier,roleId:2},evalPoint(t,n,r){let i=t*Math.PI*2,a=e.rIn+(e.rOut-e.rIn)*n;s.set(Math.cos(i)*a,0,Math.sin(i)*a),(e.tiltX!==0||e.tiltZ!==0)&&s.applyEuler(o),r.set(s.x,s.y+e.yBase,s.z)}}));let c=v(r);return c.boundingSphere=new t.Sphere(new t.Vector3(0,1.2,0),9.2),c}function C(e=1){let n=[],r=Math.max(28,Math.round(48*e)),i=Math.max(4,Math.round(6*e)),a=Math.max(24,Math.round(44*e));n.push({segU:r,segV:i,meta:{seed:.42,paletteMode:0,accentBias:0,delay:0,curlAmp:.05,flowSpeed:1.8,tierFactor:1,roleId:3},evalPoint(e,t,n){let r=e*Math.PI*2,i=1+.055*Math.sin(r*8+t*1.4)+.03*Math.cos(r*16-t*1.8),a=(.72+t**.85*1.18)*i,o=.05+t**1.18*1.32*(.86+.14*Math.sin(r*8));n.set(Math.cos(r)*a,o,Math.sin(r)*a)}}),n.push({segU:a,segV:4,meta:{seed:.81,paletteMode:1,accentBias:.5,delay:0,curlAmp:.04,flowSpeed:2.1,tierFactor:.5,roleId:3},evalPoint(e,t,n){let r=e*Math.PI*2,i=1+.04*Math.sin(r*8-t*1.4),a=(.58+t*1.12)*i,o=.1+Math.sin(t*Math.PI)*.24;n.set(Math.cos(r)*a,o,Math.sin(r)*a)}}),n.push({segU:r,segV:4,meta:{seed:.27,paletteMode:2,accentBias:1,delay:0,curlAmp:.03,flowSpeed:2.4,tierFactor:.8,roleId:3},evalPoint(e,t,n){let r=e*Math.PI*2,i=.55+t*4.55,a=.09+t**1.25*.62+.05*Math.sin(r*12)*t;n.set(Math.cos(r)*i,a,Math.sin(r)*i)}});let o=v(n);return o.boundingSphere=new t.Sphere(new t.Vector3(0,1.4,0),10.6),o}function w(e,n=1){let r=[],i=[{segU:Math.max(32,Math.round(48*n)),segV:Math.max(6,Math.round(8*n)),rBot:.46,rMid:2.15,rLip:2.95,hMax:1.96,lobesA:7,lobesB:11,twist:1.15,bias:0,seed:.23,delay:.01},{segU:Math.max(28,Math.round(44*n)),segV:Math.max(5,Math.round(7*n)),rBot:1.05,rMid:2.92,rLip:3.72,hMax:1.48,lobesA:9,lobesB:13,twist:-1.05,bias:.5,seed:.67,delay:.03}];for(let e of i)r.push({segU:e.segU,segV:e.segV,meta:{seed:e.seed,paletteMode:e.bias<.25?0:1,accentBias:e.bias,delay:e.delay,curlAmp:.14,flowSpeed:1.68,tierFactor:.35,roleId:4},evalPoint(t,n,r){let i=t*Math.PI*2+n*e.twist,a=.8+.22*Math.sin(i*e.lobesA+e.seed*6)+.12*Math.cos(i*e.lobesB-n*2.4),o=(e.rBot*(1-n)*(1-n)+e.rMid*2*n*(1-n)+e.rLip*n*n)*(.78+.22*a),s=Math.sin(n*Math.PI*.78)**1.12,c=Math.max(0,n-.78)*.35,l=.04+(e.hMax*s-c)*(.68+.32*a);r.set(Math.cos(i)*o,Math.max(.03,l),Math.sin(i)*o)}});let a=Math.max(2,Math.round(3*n)),o=Math.max(7,Math.round(10*n));for(let t=0;t<12;t++){let n=t/12*Math.PI*2+.16,i=t%2==0,s=i?2.55+t%3*.32:1.95+t%3*.24,c=i?3.55+t%3*.26:3.95+t%2*.28,l=t%5==2?2:t%2==0?0:1;r.push(y({theta0:n,thetaSweep:(t%2==0?.62:-.58)+(e()-.5)*.14,r0:.16,r1:c*.44,r2:c*.86,r3:c*.98,y0:.05,y1:s*.22,y2:s*.62,y3:s,baseWidth:.14,midWidth:.48,tipWidth:.03,sCurveAmp:.24*(t%2==0?1:-1),sCurvePhase:t*1.15,tipWhip:.38,cupDepth:.14*(t%2==0?1:-1),twistStart:-.18,twistEnd:.88*(t%2==0?1:-1),segU:a,segV:o,meta:{seed:e(),paletteMode:l,accentBias:1,delay:.02+t%4*.015,curlAmp:.2,flowSpeed:1.95+e()*.35,tierFactor:.85,roleId:4}}))}let s=v(r);return s.boundingSphere=new t.Sphere(new t.Vector3(0,1.8,0),7.8),s}let T=[{baseTheta:.68,pMode:1,accent:.72,reach:3.92,height:7.65,emeraldMix:.78},{baseTheta:2.4,pMode:0,accent:.34,reach:3.74,height:7.05,emeraldMix:.22},{baseTheta:3.82,pMode:1,accent:.68,reach:3.88,height:7.45,emeraldMix:.76},{baseTheta:5.56,pMode:0,accent:.38,reach:3.68,height:6.8,emeraldMix:.26}];function E(e,n=1){let r=[],i=Math.max(3,Math.round(4*n)),a=Math.max(9,Math.round(14*n)),o=Math.max(8,Math.round(13*n));for(let t=0;t<4;t++){let n=t/4*Math.PI*2+.18,o=t===0?8.15:t===2?7.65:t===1?7.15:6.85,s=t%2==0?0:1;r.push(y({theta0:n,thetaSweep:1.85+e()*.35,r0:.04,r1:.62+t%2*.18,r2:1.05+t%2*.24,r3:.42+t%2*.22,y0:.05,y1:o*.28,y2:o*.66,y3:o,baseWidth:.86,midWidth:2.15,tipWidth:.62,sCurveAmp:.36,sCurvePhase:t*1.55,tipWhip:.44,cupDepth:.32*(t%2==0?1:-1),twistStart:.15,twistEnd:1.45*(t%2==0?1:-1),segU:i,segV:a,meta:{seed:e(),paletteMode:s,accentBias:s<.5?.36:.72,delay:.03+t*.03,curlAmp:.34,flowSpeed:1.42+e()*.25,tierFactor:.55,roleId:6}}))}for(let t=0;t<4;t++){let n=t/4*Math.PI*2+.96,a=5.55+t%2*.78,s=t===1||t===3?2:+(t===0);r.push(y({theta0:n,thetaSweep:-1.45-e()*.28,r0:.08,r1:.82+t%2*.2,r2:1.55+t%2*.26,r3:1.25+t%2*.25,y0:.08,y1:a*.26,y2:a*.65,y3:a,baseWidth:.8,midWidth:1.9,tipWidth:.56,sCurveAmp:-.34,sCurvePhase:t*1.4+.6,tipWhip:.48,cupDepth:-.28,twistStart:-.2,twistEnd:-1.25,segU:i,segV:o,meta:{seed:e(),paletteMode:s,accentBias:s>1.5?.92:.45,delay:.06+t*.03,curlAmp:.36,flowSpeed:1.52+e()*.26,tierFactor:.72,roleId:6}}))}let s=v(r);return s.boundingSphere=new t.Sphere(new t.Vector3(0,4.6,0),10.6),s}function D(e=1){let n=[],r=Math.max(16,Math.round(24*e)),i=Math.max(8,Math.round(12*e));for(let e of[{rBot:0,rMid:.98,rTop:.06,h:4.75,twist:3.4,lobes:5,bias:0,seed:.21},{rBot:0,rMid:1.38,rTop:.16,h:5.3,twist:-2.8,lobes:7,bias:.78,seed:.64}])n.push({segU:r,segV:i,meta:{seed:e.seed,paletteMode:0,accentBias:e.bias,delay:.02,curlAmp:.18,flowSpeed:2.15,tierFactor:.4,roleId:5},evalPoint(t,n,r){let i=t*Math.PI*2+n*e.twist,a=Math.sin(n*Math.PI),o=(e.rBot*(1-n)+e.rMid*a**.74*(1-.32*n)+e.rTop*n*n)*(1+.22*Math.sin(i*e.lobes-n*5.2)*a),s=.04+e.h*n**.9,c=Math.sin(n*Math.PI*2+e.seed*6)*.18*n,l=Math.cos(n*Math.PI*1.7+e.seed*4)*.18*n;r.set(Math.cos(i)*o+c,s,Math.sin(i)*o+l)}});n.push({segU:r,segV:Math.max(4,Math.round(5*e)),meta:{seed:.47,paletteMode:0,accentBias:.15,delay:.01,curlAmp:.08,flowSpeed:1.85,tierFactor:.2,roleId:5},evalPoint(e,t,n){let r=e*Math.PI*2+t*1.6,i=t*1.08,a=.1+(1-t*t)*.68;n.set(Math.cos(r)*i,a,Math.sin(r)*i)}});let a=v(n);return a.boundingSphere=new t.Sphere(new t.Vector3(0,3.2,0),6.2),a}function O(e,n=1){let r=[],i=Math.max(3,Math.round(5*n)),a=Math.max(10,Math.round(14*n)),o=Math.max(3,Math.round(4*n)),s=Math.max(9,Math.round(13*n)),c=Math.max(8,Math.round(12*n)),l=Math.max(8,Math.round(11*n));for(let t=0;t<4;t++){let n=T[t];r.push(y({theta0:n.baseTheta-.14,thetaSweep:.68+e()*.12,r0:.48,r1:n.reach*.44,r2:n.reach*.86,r3:n.reach*1.02,y0:.08,y1:n.height*.26,y2:n.height*.68,y3:n.height,baseWidth:.92,midWidth:2.85,tipWidth:.68,sCurveAmp:.54,sCurvePhase:t*1.35,tipWhip:.68,cupDepth:.46*(t%2==0?1:-1),twistStart:-.16,twistEnd:.76*(t%2==0?1:-1),segU:i,segV:a,meta:{seed:e(),paletteMode:n.pMode,accentBias:n.accent,delay:.05+t*.04,curlAmp:.36,flowSpeed:1.24+e()*.22,tierFactor:.45,roleId:6}})),r.push(y({theta0:n.baseTheta+.18,thetaSweep:.6+e()*.14,r0:.42,r1:n.reach*.42,r2:n.reach*.8,r3:n.reach*.92,y0:.1,y1:n.height*.25,y2:n.height*.66,y3:n.height*.84,baseWidth:.84,midWidth:2.38,tipWidth:.6,sCurveAmp:-.46,sCurvePhase:t*1.1+.9,tipWhip:.56,cupDepth:-.38*(t%2==0?1:-1),twistStart:.18,twistEnd:-.72*(t%2==0?1:-1),segU:o,segV:s,meta:{seed:e(),paletteMode:n.pMode,accentBias:n.emeraldMix,delay:.09+t*.04,curlAmp:.34,flowSpeed:1.36+e()*.24,tierFactor:.62,roleId:6}}));let l=t===0||t===2;r.push(y({theta0:n.baseTheta-.26,thetaSweep:.68+e()*.14,r0:.66,r1:n.reach*.54,r2:n.reach*.96,r3:n.reach*1.08,y0:.12,y1:n.height*.18,y2:n.height*.46,y3:n.height*.64,baseWidth:.76,midWidth:1.92,tipWidth:.54,sCurveAmp:.48,sCurvePhase:t*1.6+.4,tipWhip:.64,cupDepth:.32,twistStart:.24,twistEnd:-.82,segU:o,segV:c,meta:{seed:e(),paletteMode:l?2:0,accentBias:l?.94:.18,delay:.13+t*.04,curlAmp:.38,flowSpeed:1.4+e()*.24,tierFactor:.82,roleId:6}})),r.push(y({theta0:n.baseTheta+.3,thetaSweep:.66+e()*.16,r0:.76,r1:n.reach*.6,r2:n.reach*1.02,r3:n.reach*1.15,y0:.14,y1:n.height*.16,y2:n.height*.44,y3:n.height*.66,baseWidth:.74,midWidth:1.84,tipWidth:.52,sCurveAmp:-.46,sCurvePhase:t*.8+1.5,tipWhip:.68,cupDepth:-.3,twistStart:-.22,twistEnd:.84,segU:o,segV:c,meta:{seed:e(),paletteMode:n.pMode,accentBias:.24+e()*.24,delay:.15+t*.04,curlAmp:.36,flowSpeed:1.3+e()*.28,tierFactor:.92,roleId:6}}))}for(let t=0;t<8;t++){let n=t/8*Math.PI*2+.06,i=Math.cos(n)<.12,a=4.35+t%3*.65,s=1.95+t%2*.48;r.push(y({theta0:n,thetaSweep:.92+e()*.2,r0:.28,r1:s*.56,r2:s*.92,r3:s*.86,y0:.06,y1:a*.3,y2:a*.68,y3:a,baseWidth:.78,midWidth:1.78,tipWidth:.52,sCurveAmp:.34,sCurvePhase:t*1.1,tipWhip:.44,cupDepth:.26,twistStart:.1,twistEnd:-.78,segU:o,segV:l,meta:{seed:e(),paletteMode:t%4==2?2:+!i,accentBias:i?.28:.66,delay:.03+t%4*.03,curlAmp:.32,flowSpeed:1.48+e()*.26,tierFactor:.42,roleId:6}}))}let u=v(r);return u.boundingSphere=new t.Sphere(new t.Vector3(0,4.6,0),10.6),u}function k(e,n=1){let r=[],i=Math.max(2,Math.round(3*n)),a=Math.max(7,Math.round(11*n));for(let t=0;t<14;t++){let n=t%4,o=T[n],s=Math.floor(t/4)-1.2,c=o.baseTheta+s*.24,l=o.reach*(.76+t%3*.12),u=o.height*(.5+t%3*.14);r.push(y({theta0:c,thetaSweep:.58+e()*.14,r0:1.15,r1:l*.64,r2:l*.92,r3:+l,y0:.22,y1:u*.28,y2:u*.66,y3:u,baseWidth:.64,midWidth:1.38,tipWidth:.36,sCurveAmp:.36,sCurvePhase:t*.95,tipWhip:.46,cupDepth:.24,twistStart:-.15,twistEnd:.6,segU:i,segV:a,meta:{seed:e(),paletteMode:0,accentBias:e(),delay:.1+t%3*.04,curlAmp:.26,flowSpeed:1.05,tierFactor:.6,roleId:7}}))}let o=v(r);return o.boundingSphere=new t.Sphere(new t.Vector3(0,4.2,0),9.6),o}function A(e,n=1){let r=[],i=Math.max(3,Math.round(4*n)),a=Math.max(8,Math.round(12*n));for(let t=0;t<12;t++){let n=t%4,o=T[n],s=Math.floor(t/4)-1,c=o.baseTheta+s*.22+.06,l=o.reach*(.82+t%3*.08),u=o.height*(s===0?1.03:.88);r.push(y({theta0:c,thetaSweep:.66+e()*.14,r0:l*.48,r1:l*.76,r2:l*.96,r3:l*1.04,y0:2.25,y1:u*.52,y2:u*.8,y3:u,baseWidth:.72,midWidth:1.58,tipWidth:.48,sCurveAmp:.42,sCurvePhase:t*1.1,tipWhip:.62,cupDepth:.26,twistStart:-.2,twistEnd:.72,segU:i,segV:a,meta:{seed:e(),paletteMode:o.pMode,accentBias:.8+e()*.18,delay:.2+t%3*.05,curlAmp:.3,flowSpeed:1.08,tierFactor:1,roleId:10}}))}let o=v(r);return o.boundingSphere=new t.Sphere(new t.Vector3(0,5.2,0),10.6),o}function j(e,n=1){let r=[],i=Math.max(8,Math.round(12*n));for(let t=0;t<26;t++){let n=t%4,a=T[n],o=(Math.floor(t/4)/6-.5)*.72,s=a.baseTheta+o+(e()-.5)*.14,c=t%3==0,l=c?1.65+e()*.85:a.reach*(.86+e()*.28),u=c?5.25+e()*2.25:a.height*(.54+e()*.42),d=(n===0||n===2)&&t%4==0?2:a.pMode;r.push(y({theta0:s,thetaSweep:(c?1.18:.58)+e()*.28,r0:c?.2:.62+e()*.32,r1:l*(.58+e()*.12),r2:l*(.94+e()*.1),r3:l*(c?.75:1.08+e()*.12),y0:.62+e()*.55,y1:u*.28,y2:u*.66,y3:u,baseWidth:.24+e()*.1,midWidth:.54+e()*.24,tipWidth:.18,sCurveAmp:.46,sCurvePhase:e()*6.28,tipWhip:.44,cupDepth:.14,twistStart:(e()-.5)*1.2,twistEnd:(e()-.5)*2.2,segU:2,segV:i,meta:{seed:e(),paletteMode:d,accentBias:e(),delay:.14+e()*.18,curlAmp:.38+e()*.16,flowSpeed:1.4+e()*.45,tierFactor:.9,roleId:9}}))}let a=v(r);return a.boundingSphere=new t.Sphere(new t.Vector3(0,4.6,0),10.6),a}function M(e,n=1){let r=[],i=Math.max(12,Math.round(20*n));for(let t=0;t<6;t++){let n=t%4,a=T[n].baseTheta+(t>=4?.28:-.22),o=.78+e()*.28,s=2.35+t%3*.36,c=3.25+t%3*.35,l=4.35+t%3*.42,u=5.95+t%3*.68,d=.22+t%3*.06,f=n===0||n===2?t%3==2?2:1:0,p=.14+t%3*.05;r.push({segU:2,segV:i,meta:{seed:e(),paletteMode:f,accentBias:e(),delay:p,curlAmp:.24,flowSpeed:1.52+e()*.35,tierFactor:.85,roleId:8},evalPoint(e,n,r){let i=a+o*n**.96,f=Math.sin(n*Math.PI),p=s*(1-n)*(1-n)+c*2*n*(1-n)+l*n*n+Math.sin(n*Math.PI*2)*.28*f,m=.82+u*n**1.02,h=Math.min(1,n+.01),g=a+o*h**.96,_=s*(1-h)*(1-h)+c*2*h*(1-h)+l*h*h+Math.sin(h*Math.PI*2)*.28*Math.sin(h*Math.PI),v=.82+u*h**1.02,y=Math.cos(i)*p,b=Math.sin(i)*p,x=Math.cos(g)*_-y,S=v-m,C=Math.sin(g)*_-b,w=Math.hypot(x,S,C)||1,T=Math.cos(i),E=Math.sin(i),D=S*E/w,O=(C*T-x*E)/w,k=-S*T/w,A=Math.hypot(D,O,k)||1;D/=A,O/=A,k/=A;let j=n*2.2+t*.9,M=Math.cos(j),N=Math.sin(j),P=D*M+T*N*.45,F=O*M,I=k*M+E*N*.45,L=Math.sin(n*Math.PI)**1.35,R=(e*2-1)*d*L;r.set(y+P*R,m+F*R,b+I*R)}})}let a=v(r);return a.boundingSphere=new t.Sphere(new t.Vector3(0,4.4,0),9.6),a}function N(e,n=1){let r=[],i=Math.max(14,Math.round(24*n));for(let t=0;t<8;t++){let n=t%4,a=T[n].baseTheta+(t>=4?.22:-.16),o=.56+e()*.22,s=1.95+e()*.3,c=2.75+e()*.35,l=3.25+e()*.35,u=1.15+e()*.55,d=5.1+e()*1.25,f=n===0||n===2?t>=4?2:1:0;r.push({segU:1,segV:i,meta:{seed:e(),paletteMode:f,accentBias:e(),delay:.18+e()*.22,curlAmp:.14,flowSpeed:2.3+e()*.6,tierFactor:.8,roleId:11},evalPoint(e,n,r){let i=a+o*n,f=Math.sin(n*Math.PI),p=Math.sin(n*Math.PI*2+t*1.7)*.12*f,m=s*(1-n)+c*f*.36+l*n+p,h=u+(d-u)*n**.94,g=.36*f**1.2*(e*2-1);r.set(Math.cos(i)*m-Math.sin(i)*g*.72,h+g*.68,Math.sin(i)*m+Math.cos(i)*g*.72)}})}let a=v(r);return a.boundingSphere=new t.Sphere(new t.Vector3(0,3.8,0),8.2),a}function P(){let e=[];for(let t=0;t<6;t++){let n=t/6*Math.PI,r=Math.cos(n),i=Math.sin(n);e.push({segU:6,segV:6,meta:{seed:.14+t*.17,paletteMode:0,accentBias:t/5,delay:.14,curlAmp:.03,flowSpeed:.36,tierFactor:.5,roleId:12},evalPoint(e,t,n){let a=e*2-1,o=a*((.86+1.65*t**.58)*(1-.22*(Math.max(0,t-.68)/.32)**2)),s=2.05+t*5.05,c=-(1-a*a)*.28*Math.sin(t*Math.PI);n.set(o*r-c*i,s,o*i+c*r)}})}let n=v(e);return n.boundingSphere=new t.Sphere(new t.Vector3(0,4.6,0),7.2),n}function F(e=1){let n=[],r=Math.max(20,Math.round(32*e)),i=[{radius:4.35,halfW:.38,yCenter:2.6,tiltX:.24,tiltZ:.16,dir:1,seed:.27,delay:.2,arcSpan:Math.PI*.7,startAng:.45,waveFreq:2},{radius:4.78,halfW:.42,yCenter:3.45,tiltX:-.26,tiltZ:-.18,dir:-1,seed:.74,delay:.28,arcSpan:Math.PI*.66,startAng:3.65,waveFreq:2}],a=new t.Euler,o=new t.Vector3,s=new t.Vector3,c=new t.Vector3,l=new t.Vector3(0,1,0),u=new t.Vector3,d=new t.Vector3;for(let e of i){a.set(e.tiltX,0,e.tiltZ);let t=(t,n)=>{let r=e.startAng+t*e.arcSpan,i=Math.sin(t*Math.PI),o=Math.sin(t*Math.PI*e.waveFreq+e.seed*6)*.22*i,s=Math.cos(t*Math.PI*e.waveFreq+e.seed*9)*.24*i,c=e.radius+o;return n.set(Math.cos(r)*c,s,Math.sin(r)*c).applyEuler(a),n.y+=e.yCenter,n};n.push({segU:r,segV:1,meta:{seed:e.seed,paletteMode:e.dir,accentBias:e.seed,delay:e.delay,curlAmp:.03,flowSpeed:1,tierFactor:1,roleId:14},evalPoint(n,r,i){t(n,o);let a=n>.98?-.015:.015;t(n+a,s),a<0?c.subVectors(o,s):c.subVectors(s,o),c.normalize(),u.set(o.x,0,o.z).normalize(),d.crossVectors(c,u),d.lengthSq()<1e-5?d.copy(l):d.normalize(),d.lerp(u,.42).normalize();let f=Math.sin(n*Math.PI)**1.35*(.48+.52*n**.5),p=(r*2-1)*e.halfW*f;i.set(o.x+d.x*p,o.y+d.y*p,o.z+d.z*p)}})}let f=v(n);return f.boundingSphere=new t.Sphere(new t.Vector3(0,3.2,0),8.6),f}let I=`
uniform float uTime;
uniform float uDuration;
uniform float uEndStart;
uniform float uEndDur;
uniform float uIntensity;
uniform float uTurbulence;
uniform float uWingSpread;
uniform float uStarIntensity;
uniform float uSaturation;
uniform float uZenithPulse;
uniform float uShockWave1;
uniform float uShockWave2;
uniform float uMasterEnv;
uniform float uExitProgress;
uniform sampler2D uNoiseTex;

uniform vec3 uColorCore;
uniform vec3 uColorWarm;
uniform vec3 uColorMagenta;
uniform vec3 uColorEmerald;
uniform vec3 uColorCobalt;
uniform vec3 uColorVoid;

float satf(float x) { return clamp(x, 0.0, 1.0); }

vec3 adjustSat(vec3 c, float sat) {
  float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
  return max(vec3(0.0), mix(vec3(luma), c, sat));
}

float gouacheStep(float x, float levels) {
  float s = floor(x * levels + 0.5) / levels;
  return mix(x, s, 0.52);
}

float frontHemisphereMask(vec3 worldPos) {
  vec2 wpXZ = worldPos.xz;
  vec2 camXZ = cameraPosition.xz;
  float wpLen = length(wpXZ);
  float camLen = length(camXZ);
  if (wpLen < 0.05 || camLen < 0.05) return 1.0;
  float dotFront = dot(wpXZ / wpLen, camXZ / camLen);
  float topView = smoothstep(0.56, 0.84, abs(normalize(cameraPosition - vec3(0.0, 3.0, 0.0)).y));
  return mix(smoothstep(-0.24, 0.22, dotFront), 1.0, topView);
}

// Calibrated so Act 4 (t=5.55s -> exitProg ~ 0.54) displays ~14-18% graceful lacy incandescent gouache flame wisps before spotless 0% exit!
float computeAlive(float exitProg, float heightV, float fieldVal, float heightLag) {
  if (exitProg <= 0.001) return 1.0;
  float wave = exitProg * (0.98 + heightLag) - heightV * heightLag;
  return smoothstep(wave - 0.07, wave + 0.15, fieldVal);
}

vec3 sampleSupernovaFlame(float v, float paletteMode, float accentBias, float marble, float ridge) {
  float mStep = gouacheStep(marble, 3.0);
  float rStep = gouacheStep(ridge, 3.0);
  float band = smoothstep(0.22, 0.66, mStep);

  vec3 scarlet = mix(uColorWarm, uColorMagenta, 0.34) * vec3(1.24, 0.32, 0.20);
  vec3 sunlitGold = mix(uColorWarm * 1.18, uColorCore * 1.12, 0.56);
  vec3 jewelEmerald = mix(uColorEmerald * vec3(0.75, 1.08, 0.72), uColorEmerald, 0.45);
  vec3 deepOceanJade = uColorEmerald * vec3(0.14, 0.34, 0.28) + uColorCobalt * 0.22 + uColorVoid * 0.38;

  // MODE 0: Blazing Solar-Gold -> Fiery Tangerine-Orange -> Vermilion-Scarlet -> Electric Cobalt apex
  vec3 warmBody = mix(uColorWarm * 1.16, sunlitGold * 1.12, satf(smoothstep(0.44, 0.86, rStep) * (1.0 - v * 0.36)));
  warmBody = mix(warmBody, scarlet, smoothstep(0.32, 0.74, band) * smoothstep(0.18, 0.72, v) * 0.68);
  warmBody = mix(warmBody, uColorVoid * 1.15 + scarlet * 0.45, (1.0 - smoothstep(0.18, 0.50, rStep)) * smoothstep(0.16, 0.68, v) * 0.48);
  vec3 warmTip = mix(uColorCobalt * 1.16, uColorVoid * 1.18 + uColorCobalt * 0.70, smoothstep(0.58, 0.95, v));
  vec3 colWarm = mix(warmBody, warmTip, smoothstep(0.64, 0.96, v + (accentBias - 0.20) * 0.32) * 0.86);

  // MODE 1: Golden Throat -> Vibrant Ruby-Crimson & Hot-Magenta with deep obsidian-amethyst folds -> Royal Sapphire crest
  vec3 magBody = mix(sunlitGold, uColorMagenta * 1.18, smoothstep(0.06, 0.30, v + band * 0.16));
  magBody = mix(magBody, scarlet * 1.12, smoothstep(0.18, 0.54, rStep) * (1.0 - v * 0.62) * 0.44);
  magBody = mix(magBody, uColorVoid * 0.95 + uColorMagenta * 0.22, (1.0 - smoothstep(0.20, 0.56, rStep)) * smoothstep(0.14, 0.72, v) * 0.58);
  float jadeSwirl = smoothstep(0.68, 0.82, accentBias) * smoothstep(0.68, 0.88, mStep) * smoothstep(0.12, 0.52, v) * (1.0 - smoothstep(0.50, 0.76, v));
  magBody = mix(magBody, mix(jewelEmerald * 1.06, sunlitGold * 0.95, 0.24), jadeSwirl * 0.80);
  vec3 colMag = mix(magBody, uColorCobalt * 1.18, smoothstep(0.58, 0.94, v + (band - 0.46) * 0.26) * 0.88);

  // MODE 2: Lush Marbled Sunlit-Gold -> Jewel Emerald-Jade -> Deep Forest-Teal Shadows -> Royal Sapphire Tips
  vec3 jadeBase = mix(sunlitGold * 1.08, jewelEmerald * 1.04, smoothstep(0.08, 0.38, v + mStep * 0.18));
  vec3 jadeMid = mix(jadeBase, mix(jewelEmerald * 0.92, uColorCobalt * 1.18, 0.44), smoothstep(0.46, 0.86, v + band * 0.22));
  vec3 jadeCol = mix(deepOceanJade, jadeMid, smoothstep(0.16, 0.58, rStep * 0.64 + mStep * 0.36));
  jadeCol = mix(jadeCol, mix(uColorWarm * 1.14, sunlitGold * 1.14, 0.64), smoothstep(0.66, 0.90, rStep) * (1.0 - v * 0.60) * 0.66);
  jadeCol = mix(jadeCol, uColorCobalt * 1.15 + uColorVoid * 0.55, smoothstep(0.68, 0.96, v) * 0.82);

  vec3 col = paletteMode < 0.5 ? colWarm : (paletteMode < 1.5 ? colMag : jadeCol);

  float throatHeat = (1.0 - smoothstep(0.0, 0.24, v)) * (0.55 + 0.45 * rStep);
  vec3 hotCore = mix(sunlitGold * 1.08, uColorCore * 1.06, smoothstep(0.38, 0.88, throatHeat));
  col = mix(col, hotCore, smoothstep(0.20, 0.76, throatHeat));

  float crevice = (1.0 - smoothstep(0.16, 0.48, rStep)) * smoothstep(0.12, 0.66, v);
  vec3 creviceCol = paletteMode > 1.5 ? deepOceanJade : (uColorVoid * 0.52 + uColorCobalt * 0.10);
  col = mix(col, creviceCol, crevice * 0.62);

  return adjustSat(col, uSaturation);
}
`;function L(e=!1){return`
${I}
attribute vec4 aMetaA;
attribute vec4 aMetaB;
${e?`
attribute float aLayerSlot;
uniform vec4 uBatchVisA;
uniform float uBatchVis4;
varying float vLayerSlot;
`:``}
varying vec2 vUv;
varying vec4 vMetaA;
varying vec4 vMetaB;
varying vec3 vWorldNormal;
varying vec3 vWorldPos;
varying float vIgnition;
varying float vShockAmp;
varying float vFrontProj;
varying vec2 vRingXZ;

void main() {
${e?`
  float slotVis = aLayerSlot < 0.5 ? uBatchVisA.x
    : (aLayerSlot < 1.5 ? uBatchVisA.y
      : (aLayerSlot < 2.5 ? uBatchVisA.z
        : (aLayerSlot < 3.5 ? uBatchVisA.w : uBatchVis4)));
  if (slotVis < 0.5) {
    vLayerSlot = aLayerSlot;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vLayerSlot = aLayerSlot;
`:``}
  vUv = uv;
  vMetaA = aMetaA;
  vMetaB = aMetaB;
  vRingXZ = position.xz;

  float seed = aMetaA.x;
  float palMode = aMetaA.y;
  float delay = aMetaA.w;
  float curlAmp = aMetaB.x;
  float flowSpeed = aMetaB.y;
  float roleId = aMetaB.w;

  float localT = max(0.0, uTime - delay * 0.72);
  float unfurlDur = roleId < 5.5 ? 0.36 : 0.62;
  float unfurl = smoothstep(0.0, unfurlDur, localT);
  float elastic = 1.0 - pow(1.0 - unfurl, 2.8);
  vIgnition = elastic;
  vShockAmp = 0.0;

  vec3 pos = position;

  if (roleId < 1.5) {
    // Role 1: Ground Magma Crater stays planted rock-steady on the floor (ZERO sudden Zenith expansion or Exit lift-off!)
    float sFloor = (0.38 + 0.62 * elastic) * mix(1.0, uWingSpread, 0.52);
    pos.xz *= sFloor;
  }
  else if (roleId > 1.5 && roleId < 2.5) {
    // Role 2: 5-Tier Sharp Sacred Magic Circle — 100% constant calm rotation & steady scale, pure texture dissolve on exit!
    float tier = aMetaB.z;
    float spin = uTime * 0.46 * palMode;
    float cs = cos(spin), sn = sin(spin);
    pos.xz = mat2(cs, -sn, sn, cs) * pos.xz;
    float sRing = (0.34 + 0.66 * elastic) * mix(1.0, uWingSpread, 0.52);
    pos.xz *= sRing;
    if (tier > 2.5) {
      float phaseDir = tier > 3.5 ? -1.0 : 1.0;
      pos.y += sin(uTime * 1.6 * phaseDir + tier) * 0.05;
    }
  }
  else if (roleId > 2.5 && roleId < 3.5) {
    // Role 3: 3-Shell Explosive Supernova Detonation System (cleanly silenced before Act 4 -> ZERO brown floor ring!)
    float exitMute = 1.0 - smoothstep(0.0, 0.22, uExitProgress);
    if (palMode < 0.5) {
      // Shell A: Razor-Crisp 3D Outward-Flaring Supersonic Jewel-Plasma Shock Crown (Act 1 & Act 3 Detonation!)
      float activeShock = max(uShockWave1, uShockWave2);
      float easeBlast = 1.0 - pow(1.0 - activeShock, 2.5);
      vShockAmp = activeShock;
      vIgnition = exitMute;
      float expand = 0.45 + easeBlast * 2.95 * uWingSpread;
      pos.xz *= expand;
      pos.y *= (0.45 + sin(activeShock * 3.14159) * 0.92);
    } else if (palMode < 1.5) {
      // Shell B: Continuous Rhythmic High-Pressure Ground Blast Shock-Rings (strictly stops spawning before Act 4!)
      float pCycle = 0.95;
      float pIdx = floor(uTime / pCycle);
      float pAge = fract(uTime / pCycle);
      float pBirth = pIdx * pCycle;
      float pValid = step(0.02, pBirth) * (1.0 - smoothstep(max(0.15, uEndStart - 0.83), max(0.35, uEndStart - 0.38), pBirth)) * exitMute;
      float easeP = 1.0 - pow(1.0 - pAge, 2.35);
      vShockAmp = pValid > 0.005 ? pAge : 0.0;
      vIgnition = pValid;
      float expand = 0.48 + easeP * 3.05 * uWingSpread * (1.0 + uZenithPulse * 0.16);
      pos.xz *= expand;
      pos.y *= (0.48 + sin(pAge * 3.14159) * 0.78);
    } else {
      // Shell C: 24 Razor-Sharp Blazing Radial Ground-Impact Starburst Blast-Rays!
      float majorBlast = max(uShockWave1, uShockWave2);
      float rCycle = 0.95;
      float rAge = fract((uTime + 0.14) / rCycle);
      float rBirth = floor((uTime + 0.14) / rCycle) * rCycle - 0.14;
      float rValid = step(0.01, rBirth) * (1.0 - smoothstep(max(0.15, uEndStart - 0.83), max(0.35, uEndStart - 0.38), rBirth)) * exitMute;
      float isMajor = step(0.005, majorBlast);
      float pulseAge = isMajor > 0.5 ? majorBlast : (rValid > 0.005 ? rAge : 0.0);
      vShockAmp = pulseAge;
      vIgnition = mix(rValid * 0.72, 1.15 * exitMute, isMajor);
      float easeR = 1.0 - pow(1.0 - pulseAge, 2.1);
      pos.xz *= (0.48 + easeR * 0.94) * mix(1.0, uWingSpread, 0.58) * (1.0 + uZenithPulse * 0.20);
      pos.y *= (0.55 + easeR * 0.78);
    }
    if (vShockAmp <= 0.004 || vShockAmp >= 0.992 || vIgnition <= 0.004) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
  }
  else if (roleId > 13.5 && roleId < 14.5) {
    // Constant smooth orbital speed (never multiplies uTime * uZenithPulse -> ZERO sudden whip/reverse!)
    float spin = uTime * 0.52 * palMode;
    float cs = cos(spin), sn = sin(spin);
    pos.xz = mat2(cs, -sn, sn, cs) * pos.xz;
    float sOrb = (0.52 + 0.48 * elastic) * mix(1.0, uWingSpread, 0.75) * (1.0 + uZenithPulse * 0.08);
    pos.xz *= sOrb;
    pos.y += sin(uTime * 1.5 + seed * 10.0) * 0.12 + uExitProgress * 0.26;
  }
  else {
    float spreadK = mix(1.0, uWingSpread, smoothstep(0.06, 0.62, uv.y));
    if (roleId > 5.5 && roleId < 11.5) {
      pos.xz *= spreadK;
    }

    if (roleId > 4.5 && roleId < 11.5) {
      float ignTwist = (1.0 - elastic) * 0.95 * smoothstep(0.05, 0.85, uv.y);
      // Bounded harmonic vortex sway on outer wings & dark folds keeps Zenith angles pristine,
      // while central vortex core (roleId 5) and streamers (roleId 8) swirl vigorously!
      float cycloneRot = (roleId < 5.5 || (roleId > 7.5 && roleId < 8.5))
        ? (uTime * 0.44 * (0.65 + 0.35 * uTurbulence) + ignTwist)
        : (sin(uTime * 0.90) * 0.10 * (0.65 + 0.35 * uTurbulence) + ignTwist);
      float cr = cos(cycloneRot), sr = sin(cycloneRot);
      pos.xz = mat2(cr, -sr, sr, cr) * pos.xz;
    }

    float zLift = (roleId > 11.5 && roleId < 12.5) ? 0.04 : (roleId > 5.5 ? 0.09 : 0.06);
    float zSpread = (roleId > 11.5 && roleId < 12.5) ? 0.05 : (roleId > 5.5 ? 0.15 : 0.09);
    pos.y *= (0.24 + 0.76 * elastic) * (1.0 + uZenithPulse * zLift * smoothstep(0.10, 0.88, uv.y));
    pos.xz *= (0.38 + 0.62 * elastic) * (1.0 + uZenithPulse * zSpread * smoothstep(0.08, 0.90, uv.y));

    float tFlow = uTime * (1.92 + flowSpeed * 1.16) * (0.55 + 0.45 * uTurbulence);
    float wave1 = uv.y * 5.4 - tFlow + seed * 19.3;
    float wave2 = uv.y * 9.0 - tFlow * 1.48 + seed * 31.7 + uv.x * 2.6;
    float amp = curlAmp * uTurbulence * smoothstep(0.05, 0.68, uv.y) * (1.0 + uZenithPulse * 0.30);

    if (roleId > 10.5 && roleId < 11.5) {
      pos.x += sin(uv.y * 6.5 - uTime * 3.8 + seed * 19.0) * 0.14 * sin(uv.y * 3.14159) * uTurbulence;
      pos.z += cos(uv.y * 6.5 - uTime * 3.8 + seed * 23.0) * 0.14 * sin(uv.y * 3.14159) * uTurbulence;
    } else if (roleId > 4.5 && roleId < 11.5) {
      pos.x += (sin(wave1) * 0.66 + cos(wave2) * 0.34) * amp;
      pos.z += (cos(wave1 * 0.88 + 1.4) * 0.62 + sin(wave2 * 0.92) * 0.38) * amp;
      pos.y += sin(wave1 * 0.70 + uv.x * 3.14159) * amp * 0.18;
    } else if (roleId > 3.5 && roleId < 4.5) {
      // Role 4: Counter-swirling 360° magma tidal-wave collars & sleek outward-upward radial plasma fang-lances!
      float isLance = step(0.75, aMetaA.z);
      float rotDir = aMetaA.z > 0.25 && aMetaA.z < 0.75 ? -1.0 : 1.0;
      float fangRot = uTime * mix(0.42, 0.24, isLance) * rotDir * (0.65 + 0.35 * uTurbulence);
      float fc = cos(fangRot), fs = sin(fangRot);
      pos.xz = mat2(fc, -fs, fs, fc) * pos.xz;
      pos.xz *= (1.0 + uZenithPulse * 0.15 * uv.y);
      pos.x += (sin(wave1 * 1.35) * 0.65 + cos(wave2) * 0.35) * amp * mix(0.62, 0.72, isLance);
      pos.z += (cos(wave1 * 1.25 + 1.2) * 0.65 + sin(wave2) * 0.35) * amp * mix(0.62, 0.72, isLance);
      pos.y += sin(wave1 * 0.95) * amp * 0.22;
    }

    pos.y += uExitProgress * uExitProgress * (0.28 + 0.42 * uv.y);
  }

  vec4 wp = modelMatrix * vec4(pos, 1.0);
  vWorldPos = wp.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  // Exact world-origin-invariant camera-facing depth projection (>0 = front hemisphere closer to camera; <=0 = back hemisphere behind fire!)
  vec3 originW = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  vec2 camRelXZ = cameraPosition.xz - originW.xz;
  vec2 camDirXZ = length(camRelXZ) > 0.001 ? normalize(camRelXZ) : vec2(0.0, 1.0);
  vFrontProj = dot(wp.xz - originW.xz, camDirXZ);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`}let R=L(!1),z=L(!0),ee=`
${I}
varying vec2 vUv;
varying vec4 vMetaA;
varying float vIgnition;

void main() {
  float isApron = vMetaA.z;
  float apronExit = 1.0;
  if (isApron > 0.5) {
    apronExit = 1.0 - smoothstep(0.02, 0.34, uExitProgress);
    if (apronExit < 0.01) discard;
  } else if (vUv.y > 0.995) {
    discard;
  }
  float t = uTime * 0.96 * (0.6 + 0.4 * uTurbulence);

  vec4 n1 = texture2D(uNoiseTex, vec2(vUv.x * 3.0 + vUv.y * 0.45 + t * 0.14, vUv.y * 1.8 - t * 0.88));
  vec4 n2 = texture2D(uNoiseTex, vec2(vUv.x * 7.0 - vUv.y * 0.55 - t * 0.12, vUv.y * 2.8 - t * 1.45));

  if (isApron > 0.5) {
    // Patch 2: High-velocity radial plasma-wind & explosive scorch gusts shooting straight outward across the crater!
    // Fade cleanly early in Act 4 so ZERO dusty tan outer ring lingers during dissolve!
    float streakField = pow(satf(n2.g * 0.58 + n1.g * 0.42), 1.65);
    float rayMask = pow(0.5 + 0.5 * cos(vUv.x * 75.3982 + (n1.r - 0.5) * 2.4), 3.6);
    float radialEnv = smoothstep(0.02, 0.22, vUv.y) * (1.0 - smoothstep(0.45 + n1.r * 0.28, 0.98, vUv.y));
    float windPulse = 0.65 + 0.35 * sin(vUv.y * 16.0 - t * 11.0 + n1.b * 4.0);
    vec3 warmWind = mix(uColorWarm * 1.28, uColorMagenta * 1.26, smoothstep(0.18, 0.76, vUv.y + n1.b * 0.25));
    warmWind = mix(warmWind, mix(uColorEmerald * 1.05, uColorCobalt * 1.32, 0.60), smoothstep(0.58, 0.95, vUv.y) * 0.55);
    vec3 colA = mix(warmWind, uColorCore * 1.28, satf(rayMask * streakField * (1.0 - vUv.y * 0.55)) * 0.68);
    colA = adjustSat(colA, uSaturation) * (0.98 + uZenithPulse * 0.32) * uIntensity;
    float alphaA = satf((rayMask * 0.65 + streakField * 0.55) * radialEnv * windPulse) * apronExit * vIgnition * uMasterEnv * 0.68;
    if (alphaA < 0.012) discard;
    gl_FragColor = vec4(colA, satf(alphaA));
    #include <colorspace_fragment>
    return;
  }

  // Patch 1: High-contrast Deep Obsidian Charred Volcanic Crater ripped open by 12+12 Razor-Sharp Lightning-Jagged Magma Cracks!
  float rimNoise = (n1.r * 0.58 + n2.g * 0.42) * 0.14;
  float radialFade = 1.0 - smoothstep(0.70 + rimNoise, 0.99, vUv.y);

  // Razor-sharp zigzag angular magma fracture fissures with crisp stepped fissure edges!
  float jagA = vUv.x * 12.0 + (n1.r - 0.5) * 0.52 * vUv.y + (n2.g - 0.5) * 0.24;
  float distA = abs(fract(jagA) - 0.5) * 2.0;
  float crackW1 = mix(0.052, 0.016, smoothstep(0.10, 0.88, vUv.y));
  float primaryCrack = (1.0 - smoothstep(crackW1 * 0.45, crackW1 * 1.35, distA)) * smoothstep(0.05, 0.16, vUv.y) * (1.0 - smoothstep(0.72, 0.96, vUv.y));
  float primaryGlow  = exp(-distA * 18.0) * 0.42 * smoothstep(0.05, 0.18, vUv.y) * (1.0 - smoothstep(0.72, 0.96, vUv.y));

  float jagB = vUv.x * 24.0 + 0.37 + (n2.r - 0.5) * 0.64 * vUv.y + sin(vUv.y * 9.0) * 0.12;
  float distB = abs(fract(jagB) - 0.5) * 2.0;
  float branchCrack = (1.0 - smoothstep(0.014, 0.044, distB)) * smoothstep(0.18, 0.36, vUv.y) * (1.0 - smoothstep(0.64, 0.90, vUv.y));

  // Crisp shattered obsidian concentric fracture lines
  float distRing = abs(fract(vUv.y * 4.2 + (n1.r - 0.5) * 0.12) - 0.5) * 2.0;
  float ringFrac = (1.0 - smoothstep(0.015, 0.048, distRing)) * smoothstep(0.16, 0.32, vUv.y) * (1.0 - smoothstep(0.68, 0.92, vUv.y));
  float allCracks = satf(primaryCrack * 1.25 + primaryGlow + branchCrack * 0.85 + ringFrac * 0.45);

  // High-pressure outward-racing fiery surge + Act 1/Act 3 detonation magma flare through the razor cracks!
  float detFlare = sin(max(uShockWave1, uShockWave2) * 3.14159);
  float crackPulse = 0.68 + 0.42 * pow(0.5 + 0.5 * sin(vUv.y * 20.0 - t * 11.0 + n1.r * 2.4), 1.6) + detFlare * 0.45;
  float furnaceEye = exp(-vUv.y * vUv.y * 12.5);
  float causticGlow = pow(satf(n1.g * 0.52 + n2.g * 0.48), 2.3) * (1.0 - smoothstep(0.12, 0.68, vUv.y));

  // Dramatic dark charred obsidian-amethyst volcanic crust -> razor-crisp incandescent magma cracks!
  vec3 obsidianCrust = uColorVoid * 0.20 + uColorCobalt * 0.07;
  vec3 outerScorchEdge = mix(obsidianCrust, uColorVoid * 0.48 + uColorMagenta * 0.16, smoothstep(0.52, 0.88, vUv.y) * n1.g);
  vec3 magmaWarm = mix(uColorWarm * 1.26, uColorCore * 1.20, smoothstep(0.32, 0.88, furnaceEye + primaryCrack * 0.78));
  vec3 magmaPrism = mix(uColorMagenta * 1.26, mix(uColorCobalt * 1.32, uColorEmerald * 1.10, smoothstep(0.45, 0.85, n1.b)), smoothstep(0.28, 0.76, n2.b));
  vec3 crackFireCol = mix(magmaWarm, magmaPrism, smoothstep(0.30, 0.82, vUv.y) * (1.0 - primaryCrack * 0.58));

  float lavaHeat = satf(furnaceEye * 1.10 + allCracks * crackPulse * 1.15 + causticGlow * 0.42);
  vec3 col = mix(outerScorchEdge, crackFireCol, smoothstep(0.10, 0.56, lavaHeat));
  col = mix(col, uColorCore * 1.30, smoothstep(0.52, 0.90, primaryCrack * crackPulse + furnaceEye * 0.62) * 0.78);

  // Act 4 outer-inward fiery cosmic ember dissolve (uniform-guarded -> zero ALU during Acts 1-3!)
  float alive = 1.0;
  float crustFade = 1.0;
  if (uExitProgress > 0.001) {
    float dissolveField = n1.a * 0.62 + (1.0 - vUv.y) * 0.38;
    alive = computeAlive(uExitProgress * 1.45, 1.0 - vUv.y, dissolveField, 0.28);
    if (alive < 0.01) discard;
    crustFade = mix(1.0, smoothstep(0.14, 0.56, lavaHeat), smoothstep(0.05, 0.38, uExitProgress));
    float erodeWave = uExitProgress * 1.45 * 1.24 - (1.0 - vUv.y) * 0.28;
    float erodeEmber = smoothstep(0.04, 0.16, uExitProgress) * (1.0 - smoothstep(0.0, 0.12, abs(dissolveField - erodeWave)));
    vec3 emberCol = mix(uColorMagenta * 1.48, uColorCobalt * 1.45, n2.b);
    col = mix(col, max(col, emberCol), erodeEmber * 0.82);
  }
  col = adjustSat(col, uSaturation + uExitProgress * 0.35) * (0.90 + lavaHeat * 0.54 + uZenithPulse * 0.28 + uExitProgress * 0.18) * uIntensity;

  // Organic shattered-crater feathered alpha (NO hard dark vinyl-record circle edge on light backgrounds!)
  float innerDarkCore = exp(-vUv.y * vUv.y * 3.2);
  float crackSupport = smoothstep(0.08, 0.46, allCracks * 1.25 + furnaceEye);
  float organicEdge = pow(satf(radialFade), 1.48) * (0.24 + 0.76 * smoothstep(0.10, 0.66, n1.r * 0.64 + innerDarkCore * 0.75 + crackSupport * 0.85));
  float alpha = organicEdge * crustFade * alive * vIgnition * uMasterEnv * 0.92;
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(col, satf(alpha));
  #include <colorspace_fragment>
}
`,B=`
${I}
uniform float uRingPass;
varying vec2 vUv;
varying vec4 vMetaA;
varying vec4 vMetaB;
varying vec3 vWorldPos;
varying float vIgnition;
varying float vFrontProj;
varying vec2 vRingXZ;

const mat2 ROT45 = mat2(0.70710678, 0.70710678, -0.70710678, 0.70710678);
const mat2 ROT_HALF16 = mat2(0.98078528, 0.19509032, -0.19509032, 0.98078528);

// Proper GLSL column-major CCW rotation matrix (+a rotates CCW, -a rotates CW!)
mat2 rot2(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, s, -s, c);
}

float sdBox2(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

float sdSeg2(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}

// Exact Euclidean SDF for a razor-crisp concave 4-Corner Cross Star (十字四芒星 ✦)
float sdRingStar4(vec2 p, float r, float innerR) {
  p = abs(p);
  if (p.y > p.x) p = p.yx;
  vec2 a = vec2(r, 0.0);
  vec2 b = vec2(innerR * 0.70710678, innerR * 0.70710678);
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  vec2 d = pa - ba * h;
  float s = sign(pa.x * ba.y - pa.y * ba.x);
  return length(d) * s;
}

// Exact Euclidean rotated Cartesian fold into N equal angular sectors (center lies cleanly along +X!)
vec2 foldSector(vec2 p, float ang, float count, out float sectorIdx) {
  float span = 6.2831853 / count;
  sectorIdx = floor((ang + span * 0.5) / span);
  return rot2(-sectorIdx * span) * p;
}

float hash11(float n) {
  return fract(sin(n * 127.1 + 311.7) * 43758.5453123);
}

// Crisp procedural geometric arcane rune glyphs etched from exact straight vector segments!
float sdCelestialRune(vec2 g, float idx) {
  float h1 = hash11(idx + 1.3);
  float h2 = hash11(idx * 1.7 + 7.1);
  float h3 = hash11(idx * 2.3 + 13.7);
  float d = 1e5;
  if (h1 < 0.55) {
    d = min(d, sdSeg2(g, vec2(-0.13, 0.0), vec2(0.13, 0.0)));
  } else {
    d = min(d, sdSeg2(g, vec2(-0.12, -0.07), vec2(0.12, -0.07)));
    d = min(d, sdSeg2(g, vec2(-0.12,  0.07), vec2(0.12,  0.07)));
  }
  if (h2 < 0.38) {
    d = min(d, sdSeg2(g, vec2(0.12, -0.11), vec2(0.12, 0.11)));
    d = min(d, sdSeg2(g, vec2(-0.12, -0.10), vec2(0.03, 0.10)));
  } else if (h2 < 0.72) {
    d = min(d, sdSeg2(g, vec2(0.0, -0.12), vec2(0.12, 0.0)));
    d = min(d, sdSeg2(g, vec2(0.0,  0.12), vec2(0.12, 0.0)));
    d = min(d, sdSeg2(g, vec2(-0.12, -0.09), vec2(-0.12, 0.09)));
  } else {
    d = min(d, sdSeg2(g, vec2(-0.11, -0.11), vec2(0.11, 0.11)));
    d = min(d, sdSeg2(g, vec2(-0.11,  0.11), vec2(0.11, -0.11)));
  }
  if (h3 > 0.45) {
    d = min(d, sdSeg2(g, vec2(-0.02, -0.11), vec2(-0.02, 0.11)));
  }
  return d;
}

float strokeAA(float d, float hw, float px) {
  return 1.0 - smoothstep(hw - px * 0.42, hw + px * 0.88, abs(d));
}

float fillAA(float d, float px) {
  return 1.0 - smoothstep(-px * 0.42, px * 0.88, d);
}

void main() {
  float maxR = vMetaA.x;
  float dir = vMetaA.y;
  float bias = vMetaA.z;
  float tier = vMetaB.z;

  // True 360° Front/Back 3D Occlusion for floating rings (Tier 3 & Tier 4):
  if (uRingPass > 0.5) {
    if (tier < 2.5 || vFrontProj <= 0.0) discard;
  } else if (tier > 2.5 && vFrontProj > 0.0) {
    discard;
  }

  float t = uTime * 0.82 * dir;

  // Exact Cartesian coordinates (world meters) interpolated linearly from flat annular mesh vertices!
  vec2 p = vRingXZ;
  float r = tier > 3.5 ? maxR * 0.95 : length(p);
  if (tier < 3.5 && r > maxR) discard;

  // Continuous world-space 1px footprint for mathematically razor-sharp vector anti-aliasing across every sector!
  float px = tier > 3.5
    ? clamp(length(vec2(length(dFdx(vWorldPos)), length(dFdy(vWorldPos)))) * 0.72, 0.0022, 0.028)
    : clamp(length(vec2(length(dFdx(p)), length(dFdy(p)))) * 0.72, 0.0022, 0.044);
  float ang = tier > 3.5 ? (vUv.x * 6.2831853) : atan(p.y, p.x);

  // Uniform-branch Act 4 dissolve evaluation BEFORE thin-line discards keeps fwidth(dissVal) 100% derivative-safe!
  vec2 noiseCoord = tier > 3.5 ? vWorldPos.xz : p;
  float sharpAlive = 1.0;
  float lineOutline = 0.0;
  float hairOutline = 0.0;
  float razorLip = 0.0;
  float dissNoiseB = 0.0;
  float edgeDist = 0.0;
  if (uExitProgress > 0.001) {
    vec2 dissUV = tier > 3.5 ? vec2(vWorldPos.x * 0.22 + vWorldPos.z * 0.18, vWorldPos.y * 0.68) : noiseCoord * 0.19;
    vec4 dTex1 = texture2D(uNoiseTex, dissUV + vec2(0.31, 0.17));
    vec4 dTex2 = texture2D(uNoiseTex, dissUV * 1.35 - vec2(0.19, 0.43));
    float dissVal = satf(dTex1.a * 0.72 + dTex2.g * 0.28);
    float cutWave = uExitProgress * 1.06;
    float dAA = clamp(fwidth(dissVal) * 1.10, 0.0025, 0.014);
    sharpAlive = smoothstep(cutWave - dAA, cutWave + dAA, dissVal);
    if (sharpAlive < 0.01) discard;
    float exitActive = smoothstep(0.01, 0.08, uExitProgress);
    edgeDist = max(0.0, dissVal - cutWave);
    lineOutline = (1.0 - smoothstep(0.044 - dAA, 0.044 + dAA, edgeDist)) * exitActive;
    hairOutline = (1.0 - smoothstep(0.018 - dAA, 0.018 + dAA, edgeDist)) * exitActive;
    razorLip    = (1.0 - smoothstep(0.011 - dAA, 0.011 + dAA, edgeDist)) * exitActive;
    dissNoiseB  = dTex1.b;
  }

  float lineMask = 0.0;
  float hotCore = 0.0;
  float darkBack = 0.0;

  if (tier < 0.5) {
    // TIER 0: Inner Spinning Astrolabe Star-Core & Razor-Sharp Interlocking 8-Point Octagram (r=0.92..2.36)
    if (r < 0.86 || r > 2.40) discard;
    float dRing1 = abs(r - 1.24);
    float dRing2 = abs(r - 1.38);
    float dRing3 = abs(r - 2.16);
    float dRing4 = abs(r - 2.28);

    float dOct = 1e5;
    float octMask = 0.0;
    float dSpoke = 1e5;
    float spokes = 0.0;
    float dPip = 1e5;
    float pips = 0.0;
    if (r > 1.16 && r < 2.26) {
      vec2 p45 = ROT45 * p;
      dOct = min(abs(sdBox2(p, vec2(1.52))), abs(sdBox2(p45, vec2(1.52))));
      octMask = strokeAA(dOct, 0.019, px) * step(1.24, r) * step(r, 2.20);

      float idx16;
      vec2 q16 = foldSector(p, ang, 16.0, idx16);
      dSpoke = sdSeg2(q16, vec2(1.42, -0.09), vec2(2.08, 0.09));
      spokes = strokeAA(dSpoke, 0.014, px) * 0.88;
      if (r > 1.54 && r < 1.98) {
        dPip = sdRingStar4(q16 - vec2(1.76, 0.0), 0.14, 0.032);
        pips = fillAA(dPip, px);
      }
    }

    float rings = max(
      max(strokeAA(dRing1, 0.020, px), strokeAA(dRing2, 0.010, px) * 0.85),
      max(strokeAA(dRing3, 0.022, px), strokeAA(dRing4, 0.011, px) * 0.85)
    );

    float dBevel = min(min(min(dRing1, dRing3), dSpoke), dOct);
    darkBack = max(strokeAA(dBevel, 0.044, px) * 0.72, fillAA(dPip - 0.026, px) * 0.72);
    lineMask = satf(max(max(rings, octMask), max(spokes, pips)));
    hotCore = satf(max(pips, max(strokeAA(dRing3, 0.012, px), octMask * 0.82)));
  } else if (tier < 1.5) {
    // TIER 1: HERO Grand Celestial Octagram, 8 Double-Ringed 十字四芒星 Medallions, 32 Sharp Runes & 96 Degree Ticks!
    if (r < 2.26 || r > 4.30) discard;

    float dR1 = abs(r - 2.40);
    float dR2 = abs(r - 2.52);
    float dR3 = abs(r - 3.08);
    float dR4 = abs(r - 3.70);
    float dR5 = abs(r - 4.02);
    float dR6 = abs(r - 4.15);

    float dOctOut = 1e5;
    float octOut = 0.0;
    float octIn = 0.0;
    if (r > 2.32 && r < 4.10) {
      vec2 p45 = ROT45 * p;
      dOctOut = min(abs(sdBox2(p, vec2(2.84))), abs(sdBox2(p45, vec2(2.84))));
      float dOctIn = min(abs(sdBox2(p, vec2(2.70))), abs(sdBox2(p45, vec2(2.70))));
      float inOctBand = step(2.40, r) * step(r, 4.04);
      octOut = strokeAA(dOctOut, 0.022, px) * inOctBand;
      octIn  = strokeAA(dOctIn,  0.011, px) * inOctBand * 0.88;
    }

    float mDist = 1e5;
    float medDiscMask = 0.0;
    float medRingOut = 0.0;
    float medRingIn = 0.0;
    float medStar = 0.0;
    float medStarBevel = 0.0;
    if (r > 2.86 && r < 3.92) {
      float idx8;
      vec2 q8 = foldSector(p, ang, 8.0, idx8);
      vec2 mLocal = q8 - vec2(3.39, 0.0);
      mDist = length(mLocal);
      if (mDist < 0.50) {
        medDiscMask = fillAA(mDist - 0.39, px);
        medRingOut = strokeAA(mDist - 0.40, 0.018, px);
        medRingIn  = strokeAA(mDist - 0.33, 0.010, px) * 0.86;
        if (mDist < 0.40) {
          float dMedStar = sdRingStar4(mLocal, 0.31, 0.064);
          medStar      = fillAA(dMedStar, px);
          medStarBevel = fillAA(dMedStar - 0.024, px);
        }
      }
    }

    float runeMask = 0.0;
    float runeBack = 0.0;
    if (r > 3.08 && r < 3.70 && mDist > 0.44) {
      float idx32;
      vec2 q32 = foldSector(p, ang, 32.0, idx32);
      float inRuneBand = step(3.12, r) * step(r, 3.66) * step(0.47, mDist);
      float dRune = sdCelestialRune(q32 - vec2(3.39, 0.0), idx32);
      runeMask = strokeAA(dRune, 0.015, px) * inRuneBand;
      runeBack = strokeAA(dRune, 0.036, px) * inRuneBand * 0.65;
    }

    float tickMask = 0.0;
    if (r > 3.68 && r < 4.04) {
      float idx96;
      vec2 q96 = foldSector(p, ang, 96.0, idx96);
      float isMajor96 = step(0.5, 1.0 - step(0.1, mod(abs(idx96), 4.0)));
      float dTick = sdSeg2(q96, vec2(mix(3.81, 3.74, isMajor96), 0.0), vec2(3.97, 0.0));
      tickMask = strokeAA(dTick, mix(0.008, 0.014, isMajor96), px) * step(3.71, r) * step(r, 4.01);
    }

    float rings = max(
      max(max(strokeAA(dR1, 0.020, px), strokeAA(dR2, 0.010, px) * 0.84),
          max(strokeAA(dR3, 0.018, px), strokeAA(dR4, 0.018, px))),
      max(strokeAA(dR5, 0.024, px), strokeAA(dR6, 0.011, px) * 0.86)
    );

    float baseGeometry = max(max(rings, max(octOut, octIn)), max(runeMask, tickMask)) * (1.0 - medDiscMask);
    float medallionArt = max(max(medRingOut, medRingIn), medStar);

    float dOutline = min(min(min(dR1, dR5), min(dR3, dR4)), dOctOut);
    darkBack = max(
      max(strokeAA(dOutline, 0.048, px) * 0.78 * (1.0 - medDiscMask), runeBack),
      max(medDiscMask * 0.88, max(strokeAA(mDist - 0.40, 0.044, px) * 0.80, medStarBevel * 0.85))
    );
    lineMask = satf(max(baseGeometry, medallionArt));
    hotCore = satf(max(medStar * 1.0, max(strokeAA(dR5, 0.013, px) * 0.88, max(octOut * 0.78, medRingOut * 0.85))));
  } else if (tier < 2.5) {
    // TIER 2: Outer Grand 16-Pointer Faceted Engraved Spearhead Compass & 16 Mini 十字四芒星 Perimeter Crown!
    if (r < 4.18 || r > 5.80) discard;

    float dR1 = abs(r - 4.30);
    float dR2 = abs(r - 4.46);
    float dR3 = abs(r - 5.42);
    float dR4 = abs(r - 5.56);

    float dEdgeMin = 1e5;
    float dSpine = 1e5;
    float insideSpear = 0.0;
    float spearBlade = 0.0;
    if (r > 4.40) {
      float idx16;
      vec2 q16 = foldSector(p, ang, 16.0, idx16);
      if (abs(q16.y) < 0.34) {
        vec2 qs = vec2(q16.x, abs(q16.y));
        float dEdgeA = sdSeg2(qs, vec2(4.46, 0.0), vec2(4.84, 0.22));
        float dEdgeB = sdSeg2(qs, vec2(4.84, 0.22), vec2(5.74, 0.0));
        dEdgeMin = min(dEdgeA, dEdgeB);
        dSpine = sdSeg2(q16, vec2(4.54, 0.0), vec2(5.68, 0.0));
        float dFacetIn = sdSeg2(qs, vec2(4.58, 0.0), vec2(4.84, 0.13));
        float dFacetIn2 = sdSeg2(qs, vec2(4.84, 0.13), vec2(5.48, 0.0));
        float spearW = q16.x < 4.84
          ? mix(0.0, 0.22, clamp((q16.x - 4.46) / 0.38, 0.0, 1.0))
          : mix(0.22, 0.0, clamp((q16.x - 4.84) / 0.90, 0.0, 1.0));
        insideSpear = fillAA(abs(q16.y) - spearW, px) * step(4.46, q16.x) * step(q16.x, 5.75);
        spearBlade = max(
          max(strokeAA(dEdgeMin, 0.022, px), strokeAA(dSpine, 0.015, px)),
          strokeAA(min(dFacetIn, dFacetIn2), 0.011, px) * 0.85
        );
      }
    }

    float miniStar = 0.0;
    float miniRing = 0.0;
    float miniBack = 0.0;
    if (r > 4.60 && r < 5.32) {
      vec2 pHalf16 = ROT_HALF16 * p;
      float idx16Half;
      vec2 q16Half = foldSector(pHalf16, atan(pHalf16.y, pHalf16.x), 16.0, idx16Half);
      vec2 mPos16 = q16Half - vec2(4.96, 0.0);
      float mLen16 = length(mPos16);
      if (mLen16 < 0.36) {
        float dMiniStar = sdRingStar4(mPos16, 0.24, 0.050);
        miniStar = fillAA(dMiniStar, px);
        miniRing = strokeAA(mLen16 - 0.26, 0.013, px) * 0.86;
        miniBack = fillAA(dMiniStar - 0.028, px) * 0.76;
      }
    }

    float hashMask = 0.0;
    if (r > 4.46 && r < 4.78 && insideSpear < 0.99) {
      float idx64;
      vec2 q64 = foldSector(p, ang, 64.0, idx64);
      float dHash = sdSeg2(q64, vec2(4.52, 0.0), vec2(4.72, 0.0));
      hashMask = strokeAA(dHash, 0.010, px) * (1.0 - insideSpear);
    }

    float rings = max(
      max(strokeAA(dR1, 0.013, px) * 0.84, strokeAA(dR2, 0.024, px)),
      max(strokeAA(dR3, 0.022, px), strokeAA(dR4, 0.012, px) * 0.84)
    ) * (1.0 - insideSpear);

    float dOutRim = min(min(dR2, dR3), dEdgeMin);
    darkBack = max(
      max(strokeAA(dOutRim, 0.048, px) * 0.78, insideSpear * 0.86),
      miniBack
    );
    lineMask = satf(max(max(rings, hashMask), max(spearBlade, max(miniStar, miniRing))));
    hotCore = satf(max(max(miniStar, strokeAA(dSpine, 0.012, px)), max(strokeAA(dEdgeMin, 0.014, px) * 0.90, strokeAA(dR2, 0.012, px) * 0.78)));
  } else if (tier < 3.5) {
    // TIER 3: Floating Elevated 3D Razor-Sharp Celestial Ring hovering cleanly OUTSIDE the inner flame throat (r=3.52..4.48, y=0.94)!
    if (r < 3.50 || r > 4.50) discard;

    float dR1 = abs(r - 3.66);
    float dR2 = abs(r - 4.28);
    float dR3 = abs(r - 4.40);
    float bandFill = step(3.66, r) * step(r, 4.28);

    float idx8f;
    vec2 q8f = foldSector(p, ang, 8.0, idx8f);
    vec2 cLocal = q8f - vec2(3.97, 0.0);
    float cDist = length(cLocal);
    float cDisc = 0.0;
    float cRing = 0.0;
    float cStar = 0.0;
    float cStarBack = 0.0;
    if (cDist < 0.38) {
      cDisc = fillAA(cDist - 0.28, px);
      cRing = strokeAA(cDist - 0.29, 0.020, px);
      if (cDist < 0.32) {
        float dCrownStar = sdRingStar4(cLocal, 0.24, 0.052);
        cStar = fillAA(dCrownStar, px);
        cStarBack = fillAA(dCrownStar - 0.026, px) * 0.88;
      }
    }

    float ticks64 = 0.0;
    if (r > 3.70 && r < 4.24 && cDisc < 0.99) {
      float idx64f;
      vec2 q64f = foldSector(p, ang, 64.0, idx64f);
      float dTick64 = sdSeg2(q64f, vec2(3.76, 0.0), vec2(4.18, 0.0));
      ticks64 = strokeAA(dTick64, 0.014, px) * (1.0 - cDisc) * 0.90;
    }

    float rings = max(strokeAA(dR1, 0.024, px), max(strokeAA(dR2, 0.028, px), strokeAA(dR3, 0.015, px) * 0.88)) * (1.0 - cDisc);

    darkBack = max(
      max(bandFill * 0.44, strokeAA(min(dR1, dR2), 0.052, px) * 0.84 * (1.0 - cDisc)),
      max(cDisc * 0.90, cStarBack)
    );
    lineMask = satf(max(max(rings, ticks64), max(cRing, cStar)));
    hotCore = satf(max(cStar, max(cRing * 0.90, strokeAA(dR2, 0.016, px) * 0.88)));
  } else {
    // TIER 4: True 3D Cylindrical Floating Celestial Rune-Belt encircling the fire waist (y=1.48..2.06)
    float by = (vUv.y - 0.5) * 0.58;
    float aby = abs(by);
    float dBorderOut = abs(aby - 0.255);
    float dBorderIn  = abs(aby - 0.205);
    float bandFill = step(aby, 0.255);

    float medCell = (fract(vUv.x * 8.0) - 0.5) * (29.28 / 8.0);
    vec2 mPos = vec2(medCell, by);
    float mDist = length(mPos);
    float mDisc = 0.0;
    float mRing = 0.0;
    float mStar = 0.0;
    float mStarBack = 0.0;
    if (mDist < 0.30) {
      mDisc = fillAA(mDist - 0.21, px);
      mRing = strokeAA(mDist - 0.215, 0.015, px);
      if (mDist < 0.25) {
        float dBeltStar = sdRingStar4(mPos, 0.175, 0.038);
        mStar = fillAA(dBeltStar, px);
        mStarBack = fillAA(dBeltStar - 0.020, px) * 0.85;
      }
    }

    float runesB = 0.0;
    if (mDist > 0.26 && aby < 0.21) {
      float runeIdx = floor(vUv.x * 48.0);
      float runeCell = (fract(vUv.x * 48.0) - 0.5) * (29.28 / 48.0);
      vec2 gLocal = vec2(by, runeCell) * 0.92;
      float dRuneB = sdCelestialRune(gLocal, runeIdx + 17.0);
      runesB = strokeAA(dRuneB, 0.016, px) * (1.0 - mDisc) * step(0.28, mDist) * step(aby, 0.185) * 0.94;
    }

    float ticksB = 0.0;
    if (aby > 0.185 && aby < 0.275 && mDisc < 0.99) {
      float tickCell = (fract(vUv.x * 96.0) - 0.5) * (29.28 / 96.0);
      float dTickB = sdSeg2(vec2(tickCell, aby), vec2(0.0, 0.205), vec2(0.0, 0.250));
      ticksB = strokeAA(dTickB, 0.009, px) * (1.0 - mDisc) * 0.85;
    }

    float borders = max(strokeAA(dBorderOut, 0.018, px), strokeAA(dBorderIn, 0.010, px) * 0.86) * (1.0 - mDisc);

    darkBack = max(
      max(bandFill * 0.42, strokeAA(dBorderOut, 0.036, px) * 0.82 * (1.0 - mDisc)),
      max(mDisc * 0.88, mStarBack)
    );
    lineMask = satf(max(max(borders, max(runesB, ticksB)), max(mRing, mStar)));
    hotCore = satf(max(mStar, max(mRing * 0.90, strokeAA(dBorderOut, 0.011, px) * 0.86)));
  }

  float totalAlphaMask = max(lineMask, darkBack);
  if (totalAlphaMask < 0.015) discard;

  // Smooth 100% periodic 360° rainbow luminescence (ZERO radial color seam!)
  vec4 n1 = texture2D(uNoiseTex, noiseCoord * 0.14 + vec2(t * 0.06, -t * 0.05));
  float wWarmMag = 0.5 + 0.5 * sin(ang * 2.0 - t * 0.85 + bias * 6.2831853);
  float wCoolMix = 0.5 + 0.5 * cos(ang * 2.0 + t * 0.62 - bias * 6.2831853);
  float wBand    = 0.5 + 0.5 * sin(ang * 1.0 - t * 0.45 + bias * 3.14159);
  vec3 colA = mix(uColorWarm * 1.18, uColorMagenta * 1.22, wWarmMag);
  vec3 colB = mix(uColorEmerald * 1.06, uColorCobalt * 1.30, wCoolMix);
  vec3 lineCol = mix(colA, colB, smoothstep(0.18, 0.82, wBand * 0.72 + n1.b * 0.28));
  lineCol = mix(lineCol, uColorCore * 1.22, hotCore * 0.68);
  lineCol = adjustSat(lineCol, uSaturation + 0.14) * (0.98 + uZenithPulse * 0.26) * uIntensity;

  vec3 darkInkCol = uColorVoid * 0.16 + uColorCobalt * 0.06;
  vec3 finalCol = mix(darkInkCol, lineCol, smoothstep(0.08, 0.58, lineMask));

  float shapedMask = totalAlphaMask;
  if (uExitProgress > 0.001) {
    float outlineStrength = max(lineOutline * smoothstep(0.12, 0.50, lineMask), hairOutline * smoothstep(0.30, 0.65, darkBack));
    if (outlineStrength > 0.001) {
      float hue7 = fract(ang * 0.65 + dissNoiseB * 0.85 + edgeDist * 14.0 - uTime * 0.50);
      vec3 rainbow7 = clamp(0.54 + 0.50 * cos(6.2831853 * (hue7 + vec3(0.0, 0.33, 0.67))), 0.0, 1.0);
      rainbow7 = adjustSat(rainbow7, max(1.28, uSaturation + 0.28)) * 1.42 * uIntensity;
      vec3 outlineCol = mix(rainbow7, mix(rainbow7 * 1.12, uColorCore * 1.36, 0.46), razorLip);
      finalCol = mix(finalCol, outlineCol, satf(outlineStrength));
      shapedMask = max(totalAlphaMask, outlineStrength * 0.98);
    }
  }

  float alpha = satf(shapedMask) * sharpAlive * vIgnition * uMasterEnv * 0.98;
  if (alpha < 0.015) discard;
  gl_FragColor = vec4(finalCol, alpha);
  #include <colorspace_fragment>
}
`,V=`
${I}
varying vec2 vUv;
varying vec4 vMetaA;
varying float vIgnition;
varying float vShockAmp;

// Pure jewel-saturated rainbow-wheel lookup (NEVER linearly blends complementary orange+cyan into beige!)
vec3 jewelPrismWheel(float phi) {
  float p = fract(phi);
  if (p < 0.25) return mix(uColorWarm * 1.32, uColorMagenta * 1.34, p / 0.25);
  if (p < 0.50) return mix(uColorMagenta * 1.34, uColorCobalt * 1.38, (p - 0.25) / 0.25);
  if (p < 0.75) return mix(uColorCobalt * 1.38, uColorEmerald * 1.16, (p - 0.50) / 0.25);
  return mix(uColorEmerald * 1.16, uColorWarm * 1.32, (p - 0.75) / 0.25);
}

void main() {
  if (vShockAmp <= 0.004 || vShockAmp >= 0.992 || vIgnition <= 0.004) discard;
  float seed = vMetaA.x;
  float shellType = vMetaA.y;
  float t = uTime * 2.25;
  vec4 n1 = texture2D(uNoiseTex, vec2(vUv.x * 6.0 + seed, vUv.y * 1.8 - t * 1.3));
  vec4 n2 = texture2D(uNoiseTex, vec2(vUv.x * 16.0 - seed, vUv.y * 3.0 - t * 2.1));

  if (shellType > 1.5) {
    // SHELL C: 24 Razor-Sharp Blazing Radial Ground-Impact Starburst Blast-Rays ("BOOM!" detonation impact needles!)
    float envC = smoothstep(0.0, 0.06, vShockAmp) * pow(1.0 - vShockAmp, 1.85);
    float rayCell = abs(fract(vUv.x * 24.0 + seed * 3.0) - 0.5) * 2.0;
    float raySeed = fract(sin(floor(vUv.x * 24.0 + seed * 3.0) * 127.1) * 43758.5453);
    float rayLen = 0.58 + 0.40 * raySeed;
    float rayWidth = mix(0.26, 0.014, smoothstep(0.04, rayLen, vUv.y));
    float rayCore = (1.0 - smoothstep(rayWidth * 0.30, rayWidth, rayCell)) * smoothstep(0.02, 0.14, vUv.y) * (1.0 - smoothstep(rayLen * 0.74, rayLen, vUv.y));
    float surgePos = vShockAmp * 0.94;
    float travelWave = 0.55 + 0.95 * exp(-pow((vUv.y - surgePos) * 4.2, 2.0));

    vec3 rayHue = jewelPrismWheel(vUv.x * 2.0 + raySeed * 0.35 - t * 0.08);
    vec3 colC = mix(rayHue, uColorCore * 1.34, smoothstep(0.42, 0.95, rayCore * travelWave) * 0.74);
    colC = adjustSat(colC, uSaturation + 0.18) * (1.22 + uZenithPulse * 0.34) * uIntensity;
    float alphaC = satf(rayCore * travelWave) * envC * vIgnition * uMasterEnv * 0.86;
    if (alphaC < 0.003) discard;
    gl_FragColor = vec4(colC, satf(alphaC));
    #include <colorspace_fragment>
    return;
  }

  float isContinuous = step(0.5, shellType);
  // Smooth cubic power-decay + continuous vIgnition fade -> ZERO brown binary cutout in Act 4!
  float env = smoothstep(0.0, 0.06, vShockAmp) * pow(1.0 - vShockAmp, mix(1.95, 2.40, isContinuous));
  float fluidTeeth = (n1.r - 0.5) * 0.22 + (n2.g - 0.5) * 0.14;

  // Shell A = Razor-Sharp Blazing 3D Jewel-Prism Shock Crown Rim + crisp ribbed supersonic wind streaks (ZERO muddy beige haze!)
  // Shell B = Crisp high-pressure continuous ground blast rings!
  float crestTarget = mix(0.78, 0.62, isContinuous);
  float crestLine = exp(-pow((vUv.y - crestTarget + fluidTeeth * 0.55) * mix(16.0, 15.0, isContinuous), 2.0));
  float twinCrest = exp(-pow((vUv.y - (crestTarget - 0.18) + fluidTeeth * 0.40) * 18.0, 2.0)) * 0.58;
  // Crisp sharp radial energy ribs instead of cloudy beige haze fill!
  float sharpRibs = smoothstep(0.54, 0.86, n2.g * 0.68 + n1.g * 0.32) * smoothstep(0.14, 0.68, vUv.y) * (1.0 - smoothstep(0.76, 0.96, vUv.y));
  float edgeFade = smoothstep(0.04, 0.20, vUv.y) * (1.0 - smoothstep(0.84, 0.98, vUv.y));

  // Jewel-saturated rainbow wheel (pure warm-gold -> magenta -> sapphire -> emerald, NEVER beige!)
  vec3 prismCol = jewelPrismWheel(vUv.x * 2.0 - t * 0.12 + seed);
  vec3 col = mix(prismCol, mix(uColorMagenta * 1.32, uColorCore * 1.32, 0.62), satf(crestLine + twinCrest * 0.5) * 0.72);
  col = adjustSat(col, uSaturation + 0.22) * (1.20 + uZenithPulse * 0.30) * uIntensity;

  float shape = satf(crestLine * 1.28 + twinCrest * 0.72 + sharpRibs * mix(0.62, 0.42, isContinuous));
  float alpha = edgeFade * shape * env * vIgnition * uMasterEnv * mix(0.88, 0.62, isContinuous);
  if (alpha < 0.003) discard;
  gl_FragColor = vec4(col, satf(alpha));
  #include <colorspace_fragment>
}
`,te=`
${I}
varying vec2 vUv;
varying vec4 vMetaA;
varying vec4 vMetaB;
varying vec3 vWorldNormal;
varying vec3 vWorldPos;
varying float vIgnition;
varying float vLayerSlot;

void main() {
  if (vLayerSlot < 0.5) {
    // SLOT 0 — Layer 6: Royal Sapphire & Ultramarine Astral Wing Crests
    float rootSoft = smoothstep(0.04, 0.36, vUv.y);
    if (rootSoft < 0.012 || vUv.y >= 0.97) discard;
    float seed = vMetaA.x;
    float palMode = vMetaA.y;
    float t = uTime * 0.58 * (0.65 + 0.35 * uTurbulence);
    vec2 uvFlow = vec2(vUv.x * 1.05 + seed * 4.0, vUv.y * 0.96 - t * 0.88);
    vec4 warp = texture2D(uNoiseTex, uvFlow * 0.75 + vec2(0.2, -t * 0.2));
    vec4 n1 = texture2D(uNoiseTex, uvFlow + (warp.rg - 0.5) * 0.54 * vUv.y);

    float curledX = (vUv.x * 2.0 - 1.0) + (n1.r - 0.5) * 0.76 * vUv.y + sin(vUv.y * 4.8 - t * 2.2 + seed * 9.0) * 0.34;
    float scrollLobe = 0.5 + 0.5 * sin(curledX * 2.30 + n1.g * 3.6 - t * 1.7);
    float upperTaper = 1.0 - smoothstep(0.48, 0.98, vUv.y) * 0.74;
    float lat = 1.0 - smoothstep((0.18 + n1.r * 0.44 + scrollLobe * 0.18) * upperTaper, 0.90, abs(curledX));
    float tip = 1.0 - smoothstep(0.32 + n1.r * 0.36 + scrollLobe * 0.26, 0.97, vUv.y);

    float shape = smoothstep(0.17, 0.28, lat * tip * (0.68 + 0.52 * n1.r)) * rootSoft;
    if (shape < 0.012) discard;

    float alive = 1.0;
    if (uExitProgress > 0.001) {
      vec4 dissN = texture2D(uNoiseTex, vec2(vUv.x * 0.60 + seed * 2.7, vUv.y * 0.68 - t * 0.28));
      alive = computeAlive(uExitProgress * 1.02, vUv.y, dissN.a * 0.78 + n1.r * 0.22, 0.32);
    }
    float alpha = shape * alive * vIgnition * uMasterEnv * 0.88;
    if (alpha < 0.012) discard;

    vec4 n2 = texture2D(uNoiseTex, vec2(vUv.x * 1.75 - seed * 2.0, vUv.y * 1.55 - t * 1.24));

    vec3 warmRoot = palMode < 0.5 ? uColorWarm * 0.98 : uColorMagenta * 1.02;
    vec3 royalBlue = mix(uColorCobalt * 1.15, uColorCobalt * 1.34 + uColorEmerald * 0.18, smoothstep(0.42, 0.86, gouacheStep(n2.g, 3.0)));
    vec3 deepAstral = mix(uColorCobalt * 0.92, uColorVoid * 1.18, smoothstep(0.55, 0.95, vUv.y));
    vec3 col = mix(warmRoot, royalBlue, smoothstep(0.12, 0.50, vUv.y + n1.g * 0.14));
    col = mix(col, deepAstral, smoothstep(0.62, 0.96, vUv.y));
    col = mix(col, uColorVoid * 0.52 + uColorCobalt * 0.24, (1.0 - smoothstep(0.18, 0.48, n2.g)) * 0.42);
    col = adjustSat(col, uSaturation + uExitProgress * 0.30) * (1.02 + n2.g * 0.24 + uZenithPulse * 0.22 + uExitProgress * 0.22) * uIntensity;
    gl_FragColor = vec4(col, satf(alpha));
  } else if (vLayerSlot > 1.5 && vLayerSlot < 2.5) {
    // SLOT 2 — Layer 8: 360° Velvety Sapphire-Indigo Cosmic Nebula Aura
    float seed = vMetaA.x;
    float t = uTime * 0.22;
    vec2 centered = vUv * 2.0 - 1.0;

    float radial = length(vec2(centered.x * 1.04, (centered.y - 0.02) * 1.04));
    float gaussMask = exp(-radial * radial * 2.25) * smoothstep(1.0, 0.36, radial);
    float botFade = smoothstep(0.0, 0.22, vUv.y);
    float topFade = smoothstep(1.0, 0.78, vUv.y);
    float cavityMask = gaussMask * botFade * topFade;
    if (cavityMask < 0.01) discard;

    vec4 n1 = texture2D(uNoiseTex, vec2(vUv.x * 0.95 + seed + t * 0.05, vUv.y * 0.95 - t * 0.09));
    vec4 n2 = texture2D(uNoiseTex, vec2(vUv.x * 1.65 - seed - t * 0.07, vUv.y * 1.65 - t * 0.14));

    float gas1 = smoothstep(0.16, 0.86, n1.r * 0.62 + n2.b * 0.38);
    float gas2 = smoothstep(0.22, 0.88, n2.r * 0.55 + n1.b * 0.45);
    float heartDist = length(vec2(centered.x * 1.25, (centered.y + 0.08) * 1.28));
    float sapphireHeart = exp(-heartDist * heartDist * 2.6) * (0.72 + 0.28 * gas2);

    vec3 midnightIndigo = uColorVoid * 0.48 + uColorCobalt * 0.30;
    vec3 royalSapphire = mix(uColorCobalt * 1.08, uColorVoid * 0.90 + uColorCobalt * 0.56, smoothstep(0.24, 0.84, radial));
    vec3 cyanNebula = mix(uColorCobalt * 1.36, uColorEmerald * 0.68 + uColorCobalt * 0.78, 0.42);

    vec3 col = mix(midnightIndigo, royalSapphire, gas1 * 0.88);
    col = mix(col, cyanNebula * 1.22, sapphireHeart * 0.82);
    col = adjustSat(col, uSaturation) * (0.96 + uZenithPulse * 0.26) * uIntensity;

    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float ndv = abs(dot(normalize(vWorldNormal), viewDir));
    float alive = computeAlive(uExitProgress * 1.04, vUv.y, n1.a * 0.74 + (1.0 - radial) * 0.26, 0.22);

    float alpha = cavityMask * (0.48 + 0.38 * gas1 + 0.24 * sapphireHeart) * smoothstep(0.08, 0.42, ndv) * alive * vIgnition * uMasterEnv * 0.74;
    if (alpha < 0.008) discard;
    gl_FragColor = vec4(col, satf(alpha));
  } else {
    // SLOTS 1 & 3 — Layers 7 & 9: Primary 3D Fire Crown & Central Inferno Spire
    float seed = vMetaA.x;
    float palMode = vMetaA.y;
    float accentBias = vMetaA.z;
    float flowSpeed = vMetaB.y;

    if (vUv.y <= 0.02) discard;
    float t = uTime * (0.62 + 0.38 * uTurbulence) * flowSpeed;

    vec2 uvFlow = vec2(vUv.x * 1.15 + seed * 3.7, vUv.y * 0.96 - t * 0.68);
    vec4 warpSample = texture2D(uNoiseTex, uvFlow * 0.72 + vec2(0.19, -t * 0.24));
    vec2 warpedUv = uvFlow + (warpSample.rg - 0.5) * 0.62 * (0.24 + 0.76 * vUv.y) * uTurbulence;

    vec4 n1 = texture2D(uNoiseTex, warpedUv);

    float billowWave = sin(vUv.y * 5.2 - t * 2.4 + seed * 11.0) * 0.42 + (n1.r - 0.5) * 0.84;
    float curledX = (vUv.x * 2.0 - 1.0) + billowWave * pow(vUv.y, 0.65);
    float xCenter = abs(curledX);

    float scrollLobe = 0.5 + 0.5 * sin(curledX * 2.35 + n1.g * 3.8 - t * 1.9 + seed * 9.0);
    float upperTaper = 1.0 - smoothstep(0.50, 0.98, vUv.y) * 0.72;
    float lateralEdge = (0.18 + n1.r * 0.48 + scrollLobe * 0.24) * upperTaper;
    float lateralMask = 1.0 - smoothstep(lateralEdge, 0.92, xCenter + (1.0 - n1.r) * 0.20);
    float tipThreshold = 0.34 + n1.r * 0.34 + scrollLobe * 0.28;
    float tipMask = 1.0 - smoothstep(tipThreshold, 0.98, vUv.y);
    float rootMask = smoothstep(0.02, 0.17, vUv.y);
    float preCutout = lateralMask * tipMask * rootMask;
    if (preCutout < 0.16) discard;

    vec4 n2 = texture2D(uNoiseTex, vec2(vUv.x * 1.85 - seed * 2.1, vUv.y * 1.50 - t * 1.06) + (n1.rg - 0.5) * 0.30);

    float holeZone = smoothstep(0.18, 0.36, vUv.y) * (1.0 - smoothstep(0.74, 0.94, vUv.y));
    float scrollCutout = smoothstep(0.24, 0.44, n1.r * 0.52 + n2.g * 0.48 + (1.0 - vUv.y) * 0.18);
    float cutout = mix(1.0, scrollCutout, holeZone * 0.90);

    float rawShape = preCutout * cutout;
    float brushStroke = smoothstep(0.16, 0.26, rawShape) * smoothstep(0.01, 0.13, vUv.y);
    if (brushStroke < 0.015) discard;

    float alive = 1.0;
    float erodeRim = 0.0;
    if (uExitProgress > 0.001) {
      vec4 dissNoise = texture2D(uNoiseTex, vec2(vUv.x * 0.60 + seed * 2.3 + (warpSample.r - 0.5) * 0.34, vUv.y * 0.72 - t * 0.32));
      float dissolveField = dissNoise.a * 0.76 + n1.r * 0.24;
      alive = computeAlive(uExitProgress, vUv.y, dissolveField, 0.34);
      if (alive < 0.015) discard;
      float erodeWave = uExitProgress * 1.32 - vUv.y * 0.34;
      erodeRim = smoothstep(0.04, 0.16, uExitProgress) * (1.0 - smoothstep(0.0, 0.18, abs(dissolveField - erodeWave)));
    }

    float marble = satf(n1.b * 0.64 + n2.b * 0.36 + (vUv.x - 0.5) * 0.22);
    float ridge = satf(n1.g * 0.60 + n2.g * 0.40);
    vec3 col = sampleSupernovaFlame(vUv.y, palMode, accentBias, marble, ridge);

    float edgeInk = smoothstep(0.18, 0.26, rawShape) * (1.0 - smoothstep(0.28, 0.44, rawShape)) * smoothstep(0.18, 0.55, vUv.y);
    col = mix(col, uColorVoid * 0.65 + col * 0.35, edgeInk * 0.42);

    float brightVein = smoothstep(0.66, 0.88, n2.g * (1.0 - xCenter * 0.38));
    vec3 veinTint = palMode < 0.5
      ? mix(uColorWarm * 1.24, uColorCore * 1.20, 0.50)
      : (palMode < 1.5 ? mix(uColorMagenta * 1.26, uColorCore * 1.12, 0.34) : mix(uColorEmerald * 1.05, uColorCore * 1.15, 0.52));
    col = mix(col, veinTint * 1.16, brightVein * 0.46);

    if (uExitProgress > 0.001) {
      vec3 wingEmber = palMode < 0.5
        ? mix(uColorWarm * 1.44, uColorCore * 1.28, 0.42)
        : (palMode < 1.5 ? uColorMagenta * 1.44 : mix(uColorEmerald, uColorCore, 0.35) * 1.35);
      col = mix(col, max(col, wingEmber), erodeRim * 0.92);
      col = adjustSat(col, 1.0 + uExitProgress * 0.32) * (1.0 + uExitProgress * 0.22);
    }

    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float ndv = abs(dot(normalize(vWorldNormal), viewDir));
    float grazingLift = pow(1.0 - ndv, 2.0) * 0.22;
    col *= (0.98 + grazingLift + uZenithPulse * 0.22) * uIntensity;

    float angleFeather = smoothstep(0.03, 0.18, ndv);
    float alpha = brushStroke * alive * (0.86 + 0.14 * angleFeather) * vIgnition * uMasterEnv;
    alpha *= (0.98 - vUv.y * 0.05);
    if (alpha < 0.015) discard;
    gl_FragColor = vec4(col, satf(alpha));
  }
  #include <colorspace_fragment>
}
`,ne=`
${I}
varying vec2 vUv;
varying vec4 vMetaA;
varying vec4 vMetaB;
varying vec3 vWorldNormal;
varying vec3 vWorldPos;
varying float vIgnition;
varying float vLayerSlot;

void main() {
  if (vLayerSlot < 0.5) {
    // SLOT 0 — Layer 11: Dark Amethyst Ink Folds
    float hemi = frontHemisphereMask(vWorldPos);
    if (hemi < 0.02) discard;

    float seed = vMetaA.x;
    float t = uTime * 0.52 * (0.6 + 0.4 * uTurbulence);
    vec4 n1 = texture2D(uNoiseTex, vec2(vUv.x * 1.15 + seed, vUv.y * 1.0 - t * 0.92));

    float curledX = (vUv.x * 2.0 - 1.0) + (n1.r - 0.5) * 0.66 * vUv.y;
    float lat = 1.0 - smoothstep(0.18 + n1.r * 0.42, 0.86, abs(curledX));
    float top = 1.0 - smoothstep(0.38 + n1.r * 0.46, 0.96, vUv.y);
    float root = smoothstep(0.0, 0.14, vUv.y);
    float baseEnv = lat * top * root;
    if (baseEnv < 0.18) discard;

    vec4 n2 = texture2D(uNoiseTex, vec2(vUv.x * 1.9 - seed, vUv.y * 1.6 - t * 1.22));
    float inkRibbon = smoothstep(0.28, 0.56, n1.g * 0.55 + n2.r * 0.45);

    float alive = computeAlive(satf(uExitProgress * 1.38), vUv.y, n1.a * 0.76 + n2.r * 0.24, 0.22);
    float mask = smoothstep(0.18, 0.30, baseEnv * inkRibbon) * alive;
    float alpha = mask * hemi * 0.78 * vIgnition * uMasterEnv;
    if (alpha < 0.015) discard;

    vec3 col = mix(uColorVoid * 0.28 + uColorCobalt * 0.10, uColorVoid * 0.85 + uColorMagenta * 0.18, n2.g * 0.50 + vUv.y * 0.24);
    gl_FragColor = vec4(col, satf(alpha));
  } else if (vLayerSlot < 1.5) {
    // SLOT 1 — Layer 12: Violet Hearth Chalice (360° Molten Tidal-Wave Collars + 12 Radial Plasma Fang-Lances)
    float seed = vMetaA.x;
    float palMode = vMetaA.y;
    float roleBias = vMetaA.z;
    float flowSpeed = vMetaB.y;
    float isLance = step(0.75, roleBias);
    float t = uTime * (0.82 + 0.34 * uTurbulence) * flowSpeed;

    if (isLance < 0.5) {
      float isOuterCollar = step(0.25, roleBias);
      vec2 uvFlow = vec2(vUv.x * 5.0 + seed * 3.1 + t * 0.22 * (1.0 - 2.0 * isOuterCollar), vUv.y * 1.35 - t * 1.35);
      vec4 warp = texture2D(uNoiseTex, uvFlow * 0.72 + vec2(0.19, -t * 0.42));
      vec2 wUv = uvFlow + (warp.rg - 0.5) * 0.40 * (0.20 + 0.80 * vUv.y) * uTurbulence;
      vec4 n1 = texture2D(uNoiseTex, wUv);
      vec4 n2 = texture2D(uNoiseTex, vec2(vUv.x * 9.0 - seed * 2.4, vUv.y * 2.2 - t * 1.95));

      float crestPeak = 0.42 + n1.r * 0.34 + n2.g * 0.22;
      float tipCarve = 1.0 - smoothstep(crestPeak, 0.96, vUv.y);
      float cutout = mix(1.0, smoothstep(0.18, 0.46, n1.r * 0.56 + n2.g * 0.44 + (1.0 - vUv.y) * 0.24), smoothstep(0.28, 0.72, vUv.y) * 0.88);
      float rawWave = tipCarve * cutout;
      float brush = smoothstep(0.16, 0.32, rawWave);
      float rootFeather = smoothstep(0.02, 0.26, vUv.y);
      float alive = computeAlive(satf(uExitProgress * 1.12), vUv.y, n1.a * 0.72 + n2.r * 0.28, 0.24);
      float alpha = brush * rootFeather * alive * vIgnition * uMasterEnv * mix(0.92, 0.84, isOuterCollar);
      if (alpha < 0.015) discard;

      float marble = satf(n1.b * 0.62 + n2.b * 0.38);
      float ridge = satf(n1.g * 0.56 + n2.g * 0.44);
      vec3 col = sampleSupernovaFlame(vUv.y * 0.92, palMode, mix(0.22, 0.68, isOuterCollar), marble, ridge);

      float throatGlow = 1.0 - smoothstep(0.0, 0.36, vUv.y);
      col = mix(col, mix(uColorWarm * 1.28, uColorCore * 1.24, throatGlow * 0.65), throatGlow * 0.82);

      float surfFroth = smoothstep(0.54, 0.88, ridge * smoothstep(0.28, 0.84, vUv.y));
      vec3 frothCol = isOuterCollar > 0.5
        ? mix(uColorMagenta * 1.26, uColorCore * 1.22, 0.42)
        : mix(uColorWarm * 1.30, uColorCore * 1.26, 0.52);
      col = mix(col, frothCol, surfFroth * 0.56);

      float troughShadow = (1.0 - smoothstep(0.18, 0.46, ridge)) * smoothstep(0.22, 0.80, vUv.y);
      col = mix(col, uColorVoid * 0.48 + uColorCobalt * 0.22, troughShadow * 0.58);

      vec3 viewDir = normalize(cameraPosition - vWorldPos);
      float ndv = abs(dot(normalize(vWorldNormal), viewDir));
      col = adjustSat(col, uSaturation) * (1.02 + pow(1.0 - ndv, 2.0) * 0.26 + uZenithPulse * 0.30) * uIntensity;
      gl_FragColor = vec4(col, satf(alpha));
    } else {
      if (vUv.y <= 0.05) discard;
      vec2 uvFlow = vec2(vUv.x * 1.25 + seed * 4.3, vUv.y * 1.35 - t * 1.38);
      vec4 warp = texture2D(uNoiseTex, uvFlow * 0.78 + vec2(0.17, -t * 0.38));
      vec2 wUv = uvFlow + (warp.rg - 0.5) * 0.38 * (0.20 + 0.80 * vUv.y) * uTurbulence;
      vec4 n1 = texture2D(uNoiseTex, wUv);

      float whipX = (vUv.x * 2.0 - 1.0) + sin(vUv.y * 5.8 - t * 3.8 + seed * 10.0) * 0.26 * vUv.y + (n1.r - 0.5) * 0.44 * vUv.y;
      float upperTaper = 1.0 - smoothstep(0.28, 0.96, vUv.y) * 0.82;
      float lat = 1.0 - smoothstep((0.16 + n1.g * 0.38) * upperTaper, 0.88, abs(whipX));
      float tip = 1.0 - smoothstep(0.42 + n1.r * 0.42, 0.98, vUv.y);
      if (lat * tip < 0.16) discard;
      vec4 n2 = texture2D(uNoiseTex, vec2(vUv.x * 2.2 - seed * 2.7, vUv.y * 2.4 - t * 1.92));
      float velocityStreak = smoothstep(0.26, 0.76, n2.g * 0.62 + n1.g * 0.38);
      float cutout = mix(1.0, smoothstep(0.20, 0.48, n1.r * 0.58 + n2.g * 0.42 + (1.0 - vUv.y) * 0.24), smoothstep(0.28, 0.70, vUv.y) * 0.82);

      float brush = smoothstep(0.16, 0.30, lat * tip * cutout);
      float rootFade = smoothstep(0.05, 0.30, vUv.y);
      float alive = computeAlive(satf(uExitProgress * 1.15), vUv.y, n1.a * 0.74 + n2.r * 0.26, 0.26);
      float alpha = brush * rootFade * alive * vIgnition * uMasterEnv * 0.90;
      if (alpha < 0.015) discard;

      float marble = satf(n1.b * 0.62 + n2.b * 0.38);
      float ridge = satf(n1.g * 0.58 + n2.g * 0.42);
      vec3 col = sampleSupernovaFlame(vUv.y * 0.90, palMode, 0.45, marble, ridge);

      float rootFurnace = (1.0 - smoothstep(0.0, 0.38, vUv.y)) * (0.68 + 0.32 * velocityStreak);
      col = mix(col, mix(uColorWarm * 1.28, uColorCore * 1.24, smoothstep(0.28, 0.90, rootFurnace)), rootFurnace * 0.86);

      float hotVein = smoothstep(0.58, 0.88, velocityStreak * (1.0 - abs(whipX) * 0.50));
      col = mix(col, max(col * 1.26, uColorCore * 1.18), hotVein * 0.52);

      vec3 viewDir = normalize(cameraPosition - vWorldPos);
      float ndv = abs(dot(normalize(vWorldNormal), viewDir));
      col = adjustSat(col, uSaturation) * (1.04 + pow(1.0 - ndv, 2.0) * 0.24 + uZenithPulse * 0.30) * uIntensity;
      gl_FragColor = vec4(col, satf(alpha));
    }
  } else if (vLayerSlot < 2.5) {
    // SLOT 2 — Layer 13: Whipping Calligraphic Tendrils
    float seed = vMetaA.x;
    float palMode = vMetaA.y;
    float accentBias = vMetaA.z;
    float flowSpeed = vMetaB.y;

    float t = uTime * (0.68 + 0.32 * uTurbulence) * flowSpeed;
    float root = smoothstep(0.0, 0.08, vUv.y);
    if (root < 0.015 || vUv.y >= 0.98) discard;
    vec4 n1 = texture2D(uNoiseTex, vec2(vUv.x * 0.95 + seed * 5.0, vUv.y * 1.25 - t * 1.08));

    float xDist = abs((vUv.x * 2.0 - 1.0) + sin(vUv.y * 6.5 - t * 3.0 + seed * 13.0) * 0.32 * vUv.y + (n1.r - 0.5) * 0.34);
    float lat = 1.0 - smoothstep(0.22 + n1.r * 0.44, 0.92, xDist);
    float tip = 1.0 - smoothstep(0.46 + n1.r * 0.44, 0.98, vUv.y);

    float shapeMask = smoothstep(0.18, 0.30, lat * root * tip * (0.68 + 0.48 * n1.r));
    if (shapeMask < 0.015) discard;

    float alive = 1.0;
    if (uExitProgress > 0.001) {
      vec4 dissN = texture2D(uNoiseTex, vec2(vUv.x * 0.58 + seed * 3.1, vUv.y * 0.65 - t * 0.28));
      alive = computeAlive(uExitProgress * 1.05, vUv.y, dissN.a * 0.78 + n1.r * 0.22, 0.34);
    }
    float alpha = shapeMask * alive * vIgnition * uMasterEnv;
    if (alpha < 0.015) discard;

    vec4 n2 = texture2D(uNoiseTex, vec2(vUv.x * 1.7 - seed * 3.0, vUv.y * 1.9 - t * 1.54));

    float pulse = 0.80 + 0.28 * sin(vUv.y * 6.4 - t * 3.8 + seed * 12.0);
    vec3 col = sampleSupernovaFlame(vUv.y * 0.92 + 0.04, palMode, accentBias, satf(n1.b * 0.65 + n2.b * 0.35), n1.g);
    float spine = (1.0 - smoothstep(0.0, 0.36, xDist)) * (0.58 + 0.42 * n2.g);
    col = mix(col, col * 1.22 + uColorCore * 0.14, spine * (1.0 - vUv.y * 0.52));
    if (uExitProgress > 0.001) {
      col = adjustSat(col, 1.0 + uExitProgress * 0.32);
    }
    col *= pulse * (1.04 + uZenithPulse * 0.24 + uExitProgress * 0.24) * uIntensity;
    gl_FragColor = vec4(col, satf(alpha * 0.92));
  } else if (vLayerSlot < 3.5) {
    // SLOT 3 — Layer 14: Helical Dragon Ribbons
    float seed = vMetaA.x;
    float palMode = vMetaA.y;
    float accentBias = vMetaA.z;
    float flowSpeed = vMetaB.y;

    float t = uTime * (0.78 + 0.22 * uTurbulence) * flowSpeed;
    float root = smoothstep(0.0, 0.16, vUv.y);
    if (root < 0.015 || vUv.y >= 0.96) discard;
    vec4 n1 = texture2D(uNoiseTex, vec2(vUv.x * 1.2 + seed * 4.0, vUv.y * 2.4 - t * 1.42));

    float xDist = abs((vUv.x * 2.0 - 1.0) + (n1.r - 0.5) * 0.36);
    float lat = 1.0 - smoothstep(0.18 + n1.g * 0.42, 0.92, xDist);
    float shape = smoothstep(0.18, 0.34, lat * (0.64 + 0.56 * n1.r));
    if (shape * root < 0.015) discard;

    vec4 n2 = texture2D(uNoiseTex, vec2(vUv.x * 2.4 - seed * 2.0, vUv.y * 3.8 - t * 2.12));
    float tip = 1.0 - smoothstep(0.50 + n2.g * 0.26, 0.96, vUv.y);

    float alive = computeAlive(uExitProgress * 1.08, vUv.y, n1.a * 0.78 + n2.r * 0.22, 0.32);
    float alpha = shape * root * tip * alive * vIgnition * uMasterEnv * 0.78;
    if (alpha < 0.012) discard;

    float surgeWave = 0.68 + 0.44 * pow(0.5 + 0.5 * sin(vUv.y * 10.0 - t * 5.0 + seed * 18.0), 1.6);
    vec3 col = sampleSupernovaFlame(vUv.y * 0.92 + 0.04, palMode, accentBias, satf(n1.b * 0.65 + n2.b * 0.35), n1.g);
    float spine = exp(-xDist * xDist * 9.0) * (0.58 + 0.42 * n2.g);
    col = mix(col, col * 1.22 + uColorCore * 0.18, spine * (1.0 - vUv.y * 0.42));
    if (uExitProgress > 0.001) {
      col = adjustSat(col, 1.0 + uExitProgress * 0.32) * (1.0 + uExitProgress * 0.22 / (1.02 + uZenithPulse * 0.26));
    }
    col *= surgeWave * (1.02 + uZenithPulse * 0.26) * uIntensity;
    gl_FragColor = vec4(col, satf(alpha));
  } else {
    // SLOT 4 — Layer 15: Orbital Prism Comet Brushstroke Swirls
    float endFade = smoothstep(0.04, 0.30, vUv.x) * (1.0 - smoothstep(0.76, 0.98, vUv.x));
    if (endFade < 0.02) discard;
    float seed = vMetaA.x;
    float dir = vMetaA.y;
    float t = uTime * 0.85 * dir;

    vec4 n1 = texture2D(uNoiseTex, vec2(vUv.x * 2.8 + t * 0.42 + seed, vUv.y * 1.5 - t * 0.20));
    vec4 n2 = texture2D(uNoiseTex, vec2(vUv.x * 6.5 - t * 0.55 + seed * 3.0, vUv.y * 3.2));

    float waveV = (vUv.y * 2.0 - 1.0) + (n1.r - 0.5) * 0.50;
    float vC = abs(waveV);
    float brushBody = 1.0 - smoothstep(0.18 + n1.g * 0.36, 0.88, vC);
    float brushStreak = smoothstep(0.28, 0.66, n1.g * 0.62 + n2.r * 0.38) * brushBody;

    float starSpeck = pow(satf(n2.g * n1.b), 2.8) * 2.6 * (1.0 - smoothstep(0.0, 0.86, vC));
    float coreSpine = exp(-vC * vC * 7.5) * 0.68 * smoothstep(0.10, 0.34, vUv.x) * (1.0 - smoothstep(0.84, 0.98, vUv.x));
    float cometHead = exp(-pow((vUv.x - 0.80) * 5.2, 2.0)) * exp(-vC * vC * 4.5);

    float rawShape = satf(brushStreak * 0.76 + coreSpine * 0.78 + cometHead * 0.92 + starSpeck * 0.55);
    float cleanStroke = smoothstep(0.12, 0.32, rawShape);
    float alive = computeAlive(uExitProgress * 1.12, vUv.y, n1.a * 0.75 + 0.25 * (1.0 - vC), 0.18);
    float alpha = cleanStroke * endFade * alive * vIgnition * uMasterEnv * 0.82;
    if (alpha < 0.02) discard;

    float gradU = clamp(vUv.x, 0.0, 1.0);
    vec3 strokeCol = mix(uColorCobalt * 1.28, uColorEmerald * 1.04, smoothstep(0.0, 0.36, gradU));
    strokeCol = mix(strokeCol, uColorMagenta * 1.24, smoothstep(0.26, 0.62, gradU));
    strokeCol = mix(strokeCol, uColorWarm * 1.22, smoothstep(0.54, 0.84, gradU));
    strokeCol = mix(strokeCol, uColorCore * 1.24, smoothstep(0.76, 1.0, gradU));
    vec3 cobaltRim = uColorCobalt * 0.92 + uColorVoid * 0.55;
    vec3 col = mix(cobaltRim, strokeCol, smoothstep(0.14, 0.58, brushStreak + coreSpine + cometHead));
    col = mix(col, uColorCore * 1.32, satf(cometHead * 0.72 + starSpeck * 0.65));
    col = adjustSat(col, uSaturation) * (1.04 + uZenithPulse * 0.32) * uIntensity;
    gl_FragColor = vec4(col, satf(alpha));
  }
  #include <colorspace_fragment>
}
`,re=`
${I}
varying vec2 vUv;
varying vec4 vMetaA;
varying vec3 vWorldNormal;
varying vec3 vWorldPos;
varying float vIgnition;

void main() {
  if (vUv.y <= 0.004 || vUv.y >= 0.96) discard;
  float seed = vMetaA.x;
  float layerBias = vMetaA.z;
  float t = uTime * (0.76 + 0.24 * uTurbulence);
  vec2 swirlUv = vec2(vUv.x * 2.4 + vUv.y * 1.25 + seed, vUv.y * 1.65 - t * 1.75);
  vec4 n1 = texture2D(uNoiseTex, swirlUv);
  vec4 n2 = texture2D(uNoiseTex, vec2(vUv.x * 3.6 - vUv.y * 0.7 - seed, vUv.y * 2.2 - t * 2.25));

  vec3 viewDir = normalize(cameraPosition - vWorldPos);
  float ndv = abs(dot(normalize(vWorldNormal), viewDir));

  float vertical = smoothstep(0.0, 0.10, vUv.y) * (1.0 - smoothstep(0.38 + n1.g * 0.50, 0.96, vUv.y));
  float ribCarve = smoothstep(0.28, 0.74, n1.r * 0.52 + n2.g * 0.48);
  float alive = computeAlive(uExitProgress * 1.12, vUv.y, n1.a * 0.72 + n2.r * 0.28, 0.26);

  float alpha = vertical * ribCarve * pow(ndv, 0.58) * alive * vIgnition * uMasterEnv;
  alpha *= mix(0.48, 0.30, layerBias);
  if (alpha < 0.008) discard;

  float hotRib = smoothstep(0.50, 0.94, ndv * 0.40 + (1.0 - vUv.y) * 0.46 + n2.g * 0.28 - layerBias * 0.26);
  vec3 fieryMid = mix(uColorWarm * 1.16, uColorMagenta * 1.02, smoothstep(0.18, 0.78, vUv.y + layerBias * 0.25));
  fieryMid = mix(fieryMid, uColorCobalt * 1.18, smoothstep(0.68, 0.96, vUv.y) * 0.65);
  vec3 col = mix(fieryMid, mix(uColorWarm, uColorCore, 0.68) * 0.90, hotRib);
  col = adjustSat(col, uSaturation) * (0.76 + uZenithPulse * 0.20) * uIntensity;

  gl_FragColor = vec4(col, satf(alpha));
  #include <colorspace_fragment>
}
`,ie=`
${I}
varying vec2 vUv;
varying vec4 vMetaA;
varying float vIgnition;

void main() {
  float seed = vMetaA.x;
  float palMode = vMetaA.y;

  float endExit = 1.0 - smoothstep(0.02, 0.34, uExitProgress);
  if (endExit < 0.01) discard;

  float cycle = fract(uTime * (0.85 + seed * 0.55) + seed * 9.7);
  float rawBurst = smoothstep(0.0, 0.06, cycle) * (1.0 - smoothstep(0.20, 0.36, cycle));
  float activeEnv = smoothstep(0.16, 0.36, rawBurst) * (1.0 + uZenithPulse * 0.32);
  if (activeEnv < 0.04) discard;

  float snap = floor(uTime * 18.0 + seed * 30.0) * 0.17;
  vec4 n1 = texture2D(uNoiseTex, vec2(vUv.y * 2.2 + seed * 5.0 + snap, vUv.y * 1.4 - uTime * 2.4));
  vec4 n2 = texture2D(uNoiseTex, vec2(vUv.y * 5.5 - seed * 3.0 - snap * 1.3, vUv.y * 3.2 - uTime * 4.2));
  float jagOffset = ((n1.r - 0.5) * 0.62 + (n2.g - 0.5) * 0.36) * sin(vUv.y * 3.14159);
  float dist = abs((vUv.x * 2.0 - 1.0) - jagOffset);

  float forkOffset = ((n2.b - 0.5) * 0.78) * sin(vUv.y * 3.14159);
  float forkDist = abs((vUv.x * 2.0 - 1.0) - forkOffset);
  float coreBolt = exp(-dist * dist * 38.0);
  float forkBolt = exp(-forkDist * forkDist * 64.0) * 0.48 * smoothstep(0.48, 0.86, n1.g);
  float outerAura = exp(-dist * dist * 9.5) * 0.54;

  float endFade = smoothstep(0.0, 0.16, vUv.y) * (1.0 - smoothstep(0.76, 1.0, vUv.y));

  vec3 arcTint = palMode < 0.5
    ? mix(uColorWarm, uColorCore, 0.42)
    : (palMode < 1.5 ? uColorMagenta * 1.24 : mix(uColorEmerald * 1.05, uColorCobalt * 1.32, 0.52));
  vec3 col = mix(arcTint, vec3(1.0, 0.99, 0.95), satf(coreBolt + forkBolt) * 0.78);
  col = adjustSat(col, uSaturation) * (1.26 + uZenithPulse * 0.30) * uIntensity;

  float alpha = satf(coreBolt + forkBolt + outerAura) * endFade * activeEnv * endExit * vIgnition * uMasterEnv * 0.84;
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(col, alpha);
  #include <colorspace_fragment>
}
`,ae=`
${I}
varying vec2 vUv;
varying float vBurstAlpha;
void main() {
  vUv = uv;
  vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 camUp    = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);

  // Continuous rhythmic upward cross-star eruption every 0.95s (zero lingering in place!)
  float hCycle = 0.95;
  float hRaw = uTime + 0.12 * hCycle;
  float hIdx = floor(hRaw / hCycle);
  float hAge = fract(hRaw / hCycle);
  float hBirth = hIdx * hCycle - 0.12 * hCycle;
  float hEndScale = uEndDur / 1.82;
  float hEmitted = step(0.02, hBirth) * (1.0 - smoothstep(uEndStart - 0.13 * hEndScale, uEndStart + 0.57 * hEndScale, hBirth));

  float hEase = 1.0 - pow(1.0 - hAge, 2.25);
  float hRiseY = mix(-1.85, 2.45, hEase);
  float tilt = -0.24 + sin(hIdx * 2.7 + uTime * 1.15) * 0.16;
  float c = cos(tilt), s = sin(tilt);
  vec2 lp = position.xy;
  vec2 rot = vec2(lp.x * c - lp.y * s, lp.x * s + lp.y * c);

  float popScale = smoothstep(0.0, 0.08, hAge) * mix(1.16, 0.34, pow(hAge, 0.85));
  float sc = popScale * (1.0 + uZenithPulse * 0.34);
  // Immediately fades smoothly right after birth pop — NEVER holds flat!
  vBurstAlpha = hEmitted * smoothstep(0.0, 0.07, hAge) * pow(1.0 - smoothstep(0.07, 1.0, hAge), 1.45) * uMasterEnv;
  if (vBurstAlpha < 0.005) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  vec4 originW = modelMatrix * vec4(0.0, hRiseY, 0.0, 1.0);
  float ms = length(vec3(modelMatrix[0][0], modelMatrix[0][1], modelMatrix[0][2]));
  vec3 wp = originW.xyz + (camRight * rot.x + camUp * rot.y) * sc * ms;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}
`,oe=`
${I}
varying vec2 vUv;
varying float vBurstAlpha;
void main() {
  if (vBurstAlpha < 0.005) discard;
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  if (r > 1.0) discard;

  float ax = abs(p.x);
  float ay = abs(p.y);

  // Pure razor-sharp 4-Point Cross Star (十字四芒星) with gleaming concave diamond core!
  float vWidth = mix(46.0, 158.0, smoothstep(0.0, 0.96, ay));
  float hWidth = mix(48.0, 146.0, smoothstep(0.0, 0.88, ax));
  float vSpike = exp(-ax * vWidth) * pow(max(0.0, 1.0 - ay), 1.06);
  float hSpike = exp(-ay * hWidth) * pow(max(0.0, 1.0 - ax / 0.88), 1.16) * step(ax, 0.88);

  float diamondCore = exp(-pow(ax * 1.25 + ay * 1.02, 1.25) * 32.0);
  float prismRing = exp(-pow((r - 0.12 - uZenithPulse * 0.04) * 34.0, 2.0)) * (0.24 + uZenithPulse * 0.22);
  float softHalo = exp(-r * r * 18.0) * 0.22;

  float cyanEdge = exp(-abs(p.x - 0.010) * 40.0) * pow(max(0.0, 1.0 - ay), 1.28) * 0.50;
  float pinkEdge = exp(-abs(p.x + 0.010) * 40.0) * pow(max(0.0, 1.0 - ay), 1.28) * 0.48;
  float goldEdge = exp(-abs(p.y - 0.009) * 42.0) * pow(max(0.0, 1.0 - ax / 0.86), 1.32) * step(ax, 0.86) * 0.46;

  float whiteEnergy = vSpike * 1.56 + hSpike * 1.40 + diamondCore * 1.56;
  vec3 col = mix(uColorCore, vec3(1.0), 0.88) * whiteEnergy;
  col += mix(uColorEmerald, uColorCobalt, 0.42) * (cyanEdge + prismRing * 0.75);
  col += uColorMagenta * (pinkEdge + prismRing * 0.70);
  col += uColorWarm * (goldEdge + prismRing * 0.60);
  col += mix(uColorCobalt * 0.78 + vec3(0.38, 0.54, 1.0), uColorCore * 0.82, 0.45) * softHalo;

  float twinkle = 0.94 + 0.10 * sin(uTime * 7.2) + uZenithPulse * 0.34;
  col *= vBurstAlpha * twinkle * uStarIntensity * uIntensity;

  float alpha = satf(whiteEnergy * 0.92 + softHalo * 0.85 + prismRing * 0.65) * vBurstAlpha * smoothstep(1.0, 0.82, r);
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(col, alpha);
  #include <colorspace_fragment>
}
`,se=`
${I}
uniform float uDensity;
uniform vec4 uInstVis;

attribute vec4 aSeedA;
attribute vec4 aSeedB;
attribute vec3 aInstMeta;

varying vec2 vUv;
varying float vAlpha;
varying float vColorTag;
varying float vTwinkle;
varying float vAge;
varying float vSeed;
varying float vAngleSector;
varying float vMode;

void main() {
  float mode = aInstMeta.x;
  float layerVis = (mode > 1.5 && mode < 4.5)
    ? (mode < 2.5 ? uInstVis.x : (mode < 3.5 ? uInstVis.y : uInstVis.z))
    : uInstVis.x;
  float instLimit = max(1.0, floor(aInstMeta.z * uDensity + 0.5));
  if (layerVis < 0.5 || aInstMeta.y >= instLimit || uMasterEnv < 0.004) {
    vAlpha = 0.0;
    vMode = mode;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  vUv = uv;
  vMode = mode;
  vColorTag = aSeedB.w;
  vSeed = aSeedA.x;
  vAngleSector = aSeedA.x * 6.28318;

  float sizeBase = aSeedB.x;
  float spd = aSeedB.y;
  float phase = aSeedB.z;

  float cycleLen = mix(2.1, 3.6, aSeedA.w) / max(0.35, spd);
  // Snappy continuous spray cycles for ALL star & glint modes (0, 1, 2, 6 -> erupt fast, fade smoothly, ZERO lingering!)
  if (mode < 0.5) {
    cycleLen = mix(0.68, 1.22, aSeedA.w);
  } else if (mode < 1.5) {
    cycleLen = mix(0.88, 1.52, aSeedA.w);
  } else if (mode < 2.5) {
    cycleLen = mix(0.95, 1.78, aSeedA.w);
  } else if (mode > 5.5) {
    cycleLen = mix(1.05, 1.80, aSeedA.w);
  }

  float rawTime = uTime + phase * cycleLen;
  float cycleIdx = floor(rawTime / cycleLen);
  float age = fract(rawTime / cycleLen);
  float birthT = cycleIdx * cycleLen - phase * cycleLen;
  vAge = age;

  float endScale = uEndDur / 1.82;
  float smokeOnset = min(0.85, uEndStart * 0.35);
  float startWin = (mode > 4.5 && mode < 5.5)
    ? smoothstep(smokeOnset + aSeedA.w * 0.40, smokeOnset + 0.65 + aSeedA.w * 0.40, uTime)
    : ((mode > 2.5 && mode < 4.5)
      ? smoothstep(0.05 + aSeedA.w * 0.15, 0.30 + aSeedA.w * 0.18, uTime)
      : step(0.03, birthT));

  float endWin = (mode < 2.5 || mode > 5.5)
    ? (1.0 - smoothstep(uEndStart - 0.13 * endScale, uEndStart + 0.57 * endScale, birthT))
    : (1.0 - smoothstep(uEndStart + (-0.08 + aSeedA.z * 0.70) * endScale, uEndStart + (1.30 + aSeedA.w * 0.38) * endScale, uTime));

  if (startWin * endWin * uMasterEnv < 0.008) {
    vAlpha = 0.0;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  // Per-cycle deterministic 360° hash so every newly emitted star sprays out along a fresh organic trajectory!
  float cHash1 = fract(sin(cycleIdx * 127.1 + aSeedA.x * 311.7 + phase * 74.7) * 43758.5453);
  float cHash2 = fract(sin(cycleIdx * 269.5 + aSeedA.y * 183.3 + phase * 113.1) * 28461.9123);

  float lifeFade = smoothstep(0.0, 0.14, age) * (1.0 - smoothstep(0.70, 1.0, age));
  float scaleEnv = 1.0;

  vec3 pos = vec3(0.0);
  vec3 vel = vec3(0.0, 1.0, 0.0);
  float rotAngle = phase * 6.28318;
  float stretch = 1.0;
  float twinkle = 1.0;

  if (mode < 0.5) {
    // MODE 0: 60 Continuously Spraying Jewel 4-Point Micro-Cross Flares (erupt outward & fade immediately!)
    float easeOut = 1.0 - pow(1.0 - age, 2.15);
    float th = aSeedA.x * 6.28318 + cHash1 * 6.28318 + easeOut * (0.45 + cHash2 * 0.55);
    float launchR = 0.35 + aSeedA.z * 0.95;
    float reachR = (2.45 + aSeedA.z * 2.35 + cHash2 * 0.55) * uWingSpread * (1.0 + uZenithPulse * 0.18);
    float r = mix(launchR, reachR, easeOut);
    float launchH = 0.45 + aSeedA.y * 2.20;
    float h = launchH + easeOut * (3.25 + aSeedA.w * 2.65) - 0.42 * age * age;
    pos = vec3(cos(th) * r, h, sin(th) * r);
    lifeFade = smoothstep(0.0, 0.07, age) * pow(1.0 - smoothstep(0.07, 1.0, age), 1.60);
    scaleEnv = smoothstep(0.0, 0.08, age) * mix(1.18, 0.22, pow(age, 0.85));
    twinkle = 0.86 + 0.18 * sin(uTime * 11.0 + phase * 31.0);
    rotAngle = -0.20 + (cHash1 - 0.5) * 0.45;
  } else if (mode < 1.5) {
    // MODE 1: 64 Continuously Erupting Radiant Canary-Gold 4-Point Cross Stars (十字四芒星 ✦)
    float easeOut = 1.0 - pow(1.0 - age, 2.20);
    float th = aSeedA.x + cHash1 * 6.28318 + easeOut * (0.35 + (cHash2 - 0.5) * 0.65);
    float launchR = 0.22 + (aSeedA.z - 1.90) * 0.28;
    float targetR = (2.35 + (aSeedA.z - 1.50) * 0.95 + cHash2 * 0.75) * uWingSpread * (1.0 + uZenithPulse * 0.18);
    float r = mix(max(0.20, launchR), targetR, easeOut);
    float launchH = 0.35 + (aSeedA.y - 0.85) * 0.34;
    float riseH = 3.55 + (aSeedA.y - 0.85) * 0.58 + cHash1 * 1.15;
    float h = launchH + easeOut * riseH - 0.35 * age * age;
    pos = vec3(cos(th) * r, h, sin(th) * r);
    rotAngle = (cHash1 - 0.5) * 0.38 + sin(uTime * 2.2 + phase * 14.0) * 0.12;
    twinkle = 0.92 + 0.12 * sin(uTime * 7.0 + phase * 19.0);
    lifeFade = smoothstep(0.0, 0.08, age) * pow(1.0 - smoothstep(0.08, 1.0, age), 1.55);
    scaleEnv = smoothstep(0.0, 0.09, age) * mix(1.20, 0.26, pow(age, 0.85));
  } else if (mode < 2.5) {
    // MODE 2: 440 Continuously Spraying Galactic Stardust Sparks
    float easeOut = 1.0 - pow(1.0 - age, 2.05);
    float th = aSeedA.y * 6.28318 + cHash1 * 6.28318 + easeOut * (0.55 + aSeedA.z * 0.55) * (aSeedA.w > 0.5 ? 1.0 : -1.0);
    float launchR = 0.15 + aSeedA.x * 1.15;
    float maxR = (2.05 + aSeedA.w * 3.15) * uWingSpread * (1.0 + uZenithPulse * 0.16);
    float r = mix(launchR, maxR, easeOut);
    float launchH = 0.30 + aSeedA.z * 2.40;
    float h = launchH + easeOut * (3.65 + aSeedA.x * 2.85) - 0.30 * age * age;
    pos = vec3(cos(th) * r, h, sin(th) * r);
    lifeFade = smoothstep(0.0, 0.08, age) * pow(1.0 - smoothstep(0.08, 1.0, age), 1.48);
    scaleEnv = smoothstep(0.0, 0.08, age) * mix(1.15, 0.25, age);
    twinkle = 0.72 + 0.32 * sin(uTime * (6.0 + aSeedA.y * 5.0) + phase * 41.0);
  } else if (mode < 3.5) {
    float th = aSeedA.x * 6.28318;
    float launchH = 0.65 + aSeedA.y * 4.10;
    float baseR = (1.65 + launchH * 0.42) * uWingSpread;
    float vr = (1.85 + aSeedA.z * 2.05) * uWingSpread * (1.0 + uZenithPulse * 0.22);
    float vy = 2.15 + aSeedA.w * 2.15;
    float vTan = (aSeedA.w - 0.5) * 1.55;
    float tAge = age * 1.05;
    float drag = 1.0 - 0.34 * tAge;
    float rNow = baseR + vr * tAge * drag;
    float thNow = th + (vTan * tAge) / max(1.0, rNow);
    pos = vec3(cos(thNow) * rNow, launchH + vy * tAge - 0.42 * tAge * tAge, sin(thNow) * rNow);
    vec3 radialDir = vec3(cos(thNow), 0.0, sin(thNow));
    vec3 tanDir = vec3(-sin(thNow), 0.0, cos(thNow));
    vel = normalize(radialDir * vr * (1.0 - 0.68 * tAge) + tanDir * vTan + vec3(0.0, vy - 0.84 * tAge, 0.0));
    stretch = mix(4.2, 1.7, age);
  } else if (mode < 4.5) {
    float dir = aSeedA.x < 0.5 ? 1.0 : -1.0;
    float h = 0.20 + age * (6.65 + aSeedA.y * 1.35);
    float spiralR = (0.72 + pow(age, 0.78) * (2.90 + aSeedA.z * 1.35)) * uWingSpread * (1.0 + uZenithPulse * 0.14);
    float angle = phase * 6.28318 + age * (5.8 + aSeedA.w * 3.6) * dir;
    pos = vec3(cos(angle) * spiralR, h, sin(angle) * spiralR);
    float dAng = (5.8 + aSeedA.w * 3.6) * dir;
    vel = normalize(vec3(-sin(angle) * spiralR * dAng, 6.2, cos(angle) * spiralR * dAng));
    stretch = 3.6 + aSeedA.z * 2.2;
  } else if (mode < 5.5) {
    float wingPick = floor(aSeedA.x * 4.0);
    float wingAz = wingPick < 0.5 ? 0.68 : (wingPick < 1.5 ? 2.40 : (wingPick < 2.5 ? 3.82 : 5.56));
    float th = wingAz + (fract(aSeedA.x * 4.0) - 0.5) * 0.72 + uTime * 0.16 + age * 0.42;
    float h = 3.45 + aSeedA.y * 2.25 + age * 1.15;
    float r = (2.55 + aSeedA.z * 1.25 + age * 0.42) * uWingSpread;
    pos = vec3(cos(th) * r, h, sin(th) * r);
    vel = normalize(vec3(-sin(th) * 0.85 + cos(th) * 0.55, 2.25, cos(th) * 0.85 + sin(th) * 0.55));
    stretch = 1.60 + aSeedA.w * 0.55;
    sizeBase *= (0.76 + 0.45 * age);
    lifeFade = smoothstep(0.0, 0.24, age) * (1.0 - smoothstep(0.56, 1.0, age));
    endWin = 1.0 - smoothstep(uEndStart + (-0.23 + aSeedA.z * 0.36) * endScale, uEndStart + 0.82 * endScale, uTime);
  } else {
    // MODE 6: Continuously Drifting Outward Starlight Bokeh Glints
    float easeOut = 1.0 - pow(1.0 - age, 1.9);
    float side = aSeedA.x < 0.5 ? -1.0 : 1.0;
    float ang = aSeedA.y * 6.28318 + cHash1 * 6.28318 + easeOut * 0.45 * side;
    float h = 0.85 + aSeedA.z * 3.20 + easeOut * 3.25;
    float r = mix(1.45, (3.45 + aSeedA.w * 2.10) * uWingSpread, easeOut);
    pos = vec3(cos(ang) * r, h, sin(ang) * r);
    lifeFade = smoothstep(0.0, 0.10, age) * pow(1.0 - smoothstep(0.10, 1.0, age), 1.50);
    scaleEnv = smoothstep(0.0, 0.10, age) * mix(1.12, 0.35, age);
    twinkle = 0.80 + 0.22 * sin(uTime * 3.8 + phase * 15.0);
  }

  vAlpha = startWin * endWin * lifeFade * uMasterEnv;
  if (vAlpha < 0.008) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vTwinkle = twinkle;

  pos.y += uExitProgress * uExitProgress * 0.36;

  vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 camUp    = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vec3 camFwd   = normalize(vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]));

  float scaleNow = sizeBase * scaleEnv * (0.94 + uZenithPulse * 0.22);
  if (mode > 2.5 && mode < 5.5) {
    vec3 worldVel = normalize(mat3(modelMatrix) * vel);
    vec3 projVel = worldVel - camFwd * dot(worldVel, camFwd);
    vec3 upAxis = length(projVel) > 0.001 ? normalize(projVel) : camUp;
    vec3 rightAxis = normalize(cross(upAxis, camFwd));
    vec4 centerW = modelMatrix * vec4(pos, 1.0);
    float ms = length(vec3(modelMatrix[0][0], modelMatrix[0][1], modelMatrix[0][2]));
    vec3 wp = centerW.xyz + (rightAxis * position.x * scaleNow + upAxis * position.y * scaleNow * stretch) * ms;
    gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
  } else {
    float c = cos(rotAngle), s = sin(rotAngle);
    vec2 rot = vec2(position.x * c - position.y * s, position.x * s + position.y * c);
    vec4 centerW = modelMatrix * vec4(pos, 1.0);
    float ms = length(vec3(modelMatrix[0][0], modelMatrix[0][1], modelMatrix[0][2]));
    vec3 wp = centerW.xyz + (camRight * rot.x + camUp * rot.y) * scaleNow * ms;
    gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
  }
}
`,ce=`
${I}

varying vec2 vUv;
varying float vAlpha;
varying float vColorTag;
varying float vTwinkle;
varying float vAge;
varying float vSeed;
varying float vAngleSector;
varying float vMode;

vec3 pickPaletteColor(float tag) {
  if (tag < 0.24) return mix(uColorCore, uColorWarm, 0.35);
  if (tag < 0.48) return uColorWarm * 1.15;
  if (tag < 0.72) return uColorMagenta * 1.15;
  if (tag < 0.88) return uColorEmerald * 1.02;
  return mix(uColorCobalt * 1.24, uColorEmerald * 0.42 + uColorCobalt * 0.78, 0.32);
}

// Exact Euclidean SDF for a razor-crisp concave 4-Corner Cross Star (十字四芒星 ✦)
float sdStar4(vec2 p, float r, float innerR) {
  p = abs(p);
  if (p.y > p.x) p = p.yx;
  vec2 a = vec2(r, 0.0);
  vec2 b = vec2(innerR * 0.70710678, innerR * 0.70710678);
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  vec2 d = pa - ba * h;
  float s = sign(pa.x * ba.y - pa.y * ba.x);
  return length(d) * s;
}

void main() {
  if (vAlpha < 0.008) discard;
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  float mode = vMode;

  vec3 col;
  float mask = 0.0;

  if (mode < 0.5) {
    if (r > 1.0) discard;
    float edge = smoothstep(1.0, 0.62, r);
    float spikeV = exp(-abs(p.x) * 26.0) * (1.0 - smoothstep(0.0, 0.96, abs(p.y)));
    float spikeH = exp(-abs(p.y) * 26.0) * (1.0 - smoothstep(0.0, 0.86, abs(p.x)));
    float core = exp(-r * r * 18.0);
    mask = satf(spikeV + spikeH + core * 1.15) * edge;
    if (mask * vAlpha < 0.008) discard;
    vec3 baseCol = adjustSat(pickPaletteColor(vColorTag), uSaturation);
    col = mix(baseCol, vec3(1.0, 0.98, 0.92), smoothstep(0.28, 0.95, core + (spikeV + spikeH) * 0.42));
    col *= 1.34 * vTwinkle * uStarIntensity * uIntensity;
  } else if (mode < 1.5) {
    // MODE 1: Radiant Canary-Gold 4-Corner Cross Stars (十字四芒星 ✦)
    vec2 sp = vec2(p.x * 1.18, p.y * 0.96);
    float d = sdStar4(sp, 0.92, 0.25);
    float starFill = 1.0 - smoothstep(-0.025, 0.032, d);
    float warmRim = (1.0 - smoothstep(0.015, 0.11, abs(d))) * 0.56 * smoothstep(0.98, 0.55, r);
    mask = satf(starFill + warmRim);
    if (mask * vAlpha < 0.008) discard;
    vec3 canaryGold = mix(uColorCore, uColorWarm * vec3(1.0, 1.52, 0.30), 0.34);
    vec3 starTint = mix(canaryGold, mix(uColorEmerald, uColorCore, 0.45), smoothstep(0.84, 0.98, vColorTag) * 0.55);
    vec3 innerFill = mix(starTint, vec3(1.0, 0.99, 0.94) * 1.24, smoothstep(0.46, 0.0, r) * 0.62);
    vec3 rimCol = mix(uColorWarm * 1.12, uColorMagenta * 0.92, 0.24);
    col = mix(rimCol, innerFill, starFill) * (1.32 + uZenithPulse * 0.28) * vTwinkle * uStarIntensity * uIntensity;
  } else if (mode < 2.5) {
    if (r > 1.0) discard;
    float edge = smoothstep(1.0, 0.42, r);
    float pin = exp(-r * r * 10.5);
    float halo = exp(-r * r * 3.5) * 0.34;
    mask = (pin + halo) * edge;
    if (mask * vAlpha < 0.008) discard;
    vec3 baseCol = adjustSat(pickPaletteColor(vColorTag), uSaturation);
    col = mix(baseCol, vec3(1.0, 0.98, 0.90), pin * 0.68) * 1.28 * vTwinkle * uStarIntensity * uIntensity;
  } else if (mode < 3.5) {
    float head = exp(-length(vec2(p.x * 3.2, (p.y - 0.56) * 2.6)) * 3.4);
    float tailWidth = mix(10.5, 4.0, smoothstep(-0.95, 0.56, p.y));
    float tail = exp(-abs(p.x) * tailWidth) * smoothstep(-0.98, 0.45, p.y) * (1.0 - smoothstep(0.52, 0.96, p.y));
    mask = satf(head + tail * 0.90) * smoothstep(1.0, 0.78, r);
    if (mask * vAlpha < 0.008) discard;
    float isWarmSector = step(0.0, -cos(vAngleSector));
    vec3 sideCol = isWarmSector > 0.5
      ? mix(uColorWarm * 1.18, mix(uColorCore, uColorMagenta, 0.45), vColorTag * 0.65)
      : mix(uColorMagenta * 1.18, mix(uColorEmerald * 1.04, uColorCobalt * 1.28, vColorTag), smoothstep(0.42, 0.92, vColorTag));
    sideCol = adjustSat(sideCol, uSaturation);
    col = mix(sideCol, mix(sideCol, uColorCore, 0.58), head * 0.70) * (1.26 + uZenithPulse * 0.34) * uIntensity;
  } else if (mode < 4.5) {
    float body = exp(-abs(p.x) * 7.0) * smoothstep(-1.0, 0.25, p.y) * (1.0 - smoothstep(0.45, 1.0, p.y));
    float head = exp(-length(vec2(p.x * 2.4, (p.y - 0.58) * 3.2)) * 3.6);
    mask = satf(body * 0.84 + head);
    if (mask * vAlpha < 0.008) discard;
    vec3 baseCol = adjustSat(pickPaletteColor(vColorTag), uSaturation);
    col = mix(baseCol, uColorCore * 1.25, head * 0.68) * 1.30 * (1.0 + uZenithPulse * 0.38) * uIntensity;
  } else if (mode < 5.5) {
    if (r > 1.0) discard;
    float curlX = p.x + sin(p.y * 3.2 + vSeed * 12.0 - vAge * 2.6) * 0.24;
    float softEnv = exp(-curlX * curlX * 6.5) * exp(-p.y * p.y * 2.4) * smoothstep(1.0, 0.22, r);
    if (softEnv < 0.02) discard;
    vec4 n1 = texture2D(uNoiseTex, vec2(vUv.x * 1.3 + vSeed * 4.0, vUv.y * 1.5 - vAge * 0.8));
    float wisp = pow(satf(n1.g * 0.58 + n1.r * 0.42), 1.35) * softEnv;
    mask = wisp * 0.36;
    if (mask * vAlpha < 0.008) discard;
    vec3 indigoInk = uColorVoid * 0.65 + uColorCobalt * 0.92;
    vec3 sapphireRim = mix(uColorCobalt * 1.32, uColorEmerald * 0.68 + uColorCobalt * 0.82, 0.40);
    vec3 goldCurl = mix(uColorWarm * 1.12, uColorCore * 1.18, 0.52);
    vec3 wispCol = vColorTag < 0.70
      ? mix(indigoInk, sapphireRim, n1.g * 0.85)
      : mix(uColorCobalt * 0.90 + uColorVoid * 0.52, goldCurl, smoothstep(0.28, 0.76, n1.g));
    col = adjustSat(wispCol, uSaturation) * (1.06 + uZenithPulse * 0.22) * uIntensity;
  } else {
    if (r > 1.0) discard;
    float pin = exp(-r * r * 26.0);
    float softHalo = exp(-r * r * 3.8) * 0.34 * smoothstep(1.0, 0.35, r);
    mask = (pin * 0.92 + softHalo) * vTwinkle;
    if (mask * vAlpha < 0.008) discard;
    vec3 dreamyTint = vColorTag < 0.36
      ? mix(uColorCobalt * 1.18, uColorMagenta * 0.98, 0.45)
      : (vColorTag < 0.70 ? mix(uColorCore, uColorWarm, 0.35) : mix(uColorEmerald, uColorCobalt, 0.45));
    col = mix(adjustSat(dreamyTint, uSaturation), vec3(1.0, 0.98, 0.94), pin * 0.70) * 1.24 * uIntensity;
  }

  float finalAlpha = satf(mask * vAlpha);
  gl_FragColor = vec4(col, finalAlpha);
  #include <colorspace_fragment>
}
`;function H(e,t,n,r,{count:i,mode:a,rng:o,sizeRange:s,speedRange:c,customSeeds:l}){for(let u=0;u<i;u++){let d=(r+u)*4,f=(r+u)*3;if(l&&l[u]){let n=l[u];e[d]=n.a[0],e[d+1]=n.a[1],e[d+2]=n.a[2],e[d+3]=n.a[3],t[d]=n.b[0],t[d+1]=n.b[1],t[d+2]=n.b[2],t[d+3]=n.b[3]}else{e[d]=o(),e[d+1]=o(),e[d+2]=o(),e[d+3]=o();let n=o(),r=n>.84?.74+o()*.26:n>.44?.35+o()*.34:0+o()*.3;t[d]=s[0]+r*(s[1]-s[0]),t[d+1]=c[0]+o()*(c[1]-c[0]),t[d+2]=o(),t[d+3]=o()}n[f]=a,n[f+1]=u,n[f+2]=i}}function U(e,n){let r=0;for(let t of e)r+=t.count;let i=new t.PlaneGeometry(1,1,1,1),a=new t.InstancedBufferGeometry;a.index=i.index,a.attributes.position=i.attributes.position,a.attributes.uv=i.attributes.uv,i.dispose();let o=new Float32Array(r*4),s=new Float32Array(r*4),c=new Float32Array(r*3),l=0;for(let t of e)H(o,s,c,l,{...t,rng:n}),l+=t.count;return a.setAttribute(`aSeedA`,new t.InstancedBufferAttribute(o,4)),a.setAttribute(`aSeedB`,new t.InstancedBufferAttribute(s,4)),a.setAttribute(`aInstMeta`,new t.InstancedBufferAttribute(c,3)),a.instanceCount=r,a.boundingSphere=new t.Sphere(new t.Vector3(0,4.4,0),11.2),a}function le(e){let t=[];for(let n=0;n<64;n++){let r=n/64,i=n*2.399963229728653+.42,a=.85+r*5.65,o=1.9+(.45+.55*Math.sin(r*Math.PI*.9))*2.4,s=n%9==0,c=n%3==0,l=s?.76:c?.48+e()*.14:.3+e()*.12,u=n%7==0?.88:.12+e()*.2;t.push({a:[i,a,o,n*.371%1],b:[l,.85+e()*.35,(n+.5)/64,u]})}return t}let W=new Map,G=new Map,K=0;function ue(e){let t=W.get(e);return t||(t={seed:e,texture:_(e),refCount:0,lastUsed:0},W.set(e,t)),t.refCount++,t.lastUsed=++K,t}function de(e){let n=0,r=0;for(let{geo:t}of e)n+=t.attributes.position.count,r+=t.index.count;let i=new Float32Array(n*3),a=new Float32Array(n*3),o=new Float32Array(n*2),s=new Float32Array(n*4),c=new Float32Array(n*4),l=new Float32Array(n),u=n>65535?new Uint32Array(r):new Uint16Array(r),d=0,f=0;for(let{geo:t,slot:n}of e){let e=t.attributes.position.count;i.set(t.attributes.position.array,d*3),a.set(t.attributes.normal.array,d*3),o.set(t.attributes.uv.array,d*2),s.set(t.attributes.aMetaA.array,d*4),c.set(t.attributes.aMetaB.array,d*4),l.fill(n,d,d+e);let r=t.index.array;for(let e=0;e<r.length;e++)u[f++]=r[e]+d;d+=e,t.dispose()}let p=new t.BufferGeometry;return p.setAttribute(`position`,new t.BufferAttribute(i,3)),p.setAttribute(`normal`,new t.BufferAttribute(a,3)),p.setAttribute(`uv`,new t.BufferAttribute(o,2)),p.setAttribute(`aMetaA`,new t.BufferAttribute(s,4)),p.setAttribute(`aMetaB`,new t.BufferAttribute(c,4)),p.setAttribute(`aLayerSlot`,new t.BufferAttribute(l,1)),p.setIndex(new t.BufferAttribute(u,1)),p.boundingSphere=new t.Sphere(new t.Vector3(0,4.6,0),10.6),p}function et(e,n){let r=n===`low`?.58:n===`medium`?.78:1,i=g(e),a=b(r),o=S(!1,r),s=S(!0,r),c=C(r),l=U([{count:36,mode:6,sizeRange:[.22,.44],speedRange:[.55,1]}],i),u=U([{count:44,mode:5,sizeRange:[.24,.48],speedRange:[.58,1.08]}],i),d=A(i,r),f=O(i,r),p=P(),m=E(i,r),h=de([{geo:d,slot:0},{geo:f,slot:1},{geo:p,slot:2},{geo:m,slot:3}]),_=D(r),v=k(i,r),y=w(i,r),x=j(i,r),T=M(i,r),I=F(r),L=de([{geo:v,slot:0},{geo:y,slot:1},{geo:x,slot:2},{geo:T,slot:3},{geo:I,slot:4}]),R=N(i,r),z=U([{count:440,mode:2,sizeRange:[.048,.148],speedRange:[.55,1.25]},{count:150,mode:3,sizeRange:[.048,.124],speedRange:[.85,1.55]},{count:130,mode:4,sizeRange:[.048,.12],speedRange:[.9,1.65]}],i),ee=U([{count:64,mode:1,sizeRange:[.3,.76],speedRange:[.85,1.2],customSeeds:le(i)}],i),B=U([{count:60,mode:0,sizeRange:[.22,.56],speedRange:[.85,1.45]}],i),V=new t.PlaneGeometry(4.55,6.1,1,1);return V.boundingSphere=new t.Sphere(new t.Vector3(0,0,0),6.2),{baseCausticFloor:a,arcaneFireRingsBack:o,arcaneFireRingsFront:s,ignitionShockwave:c,starlightBokehAura:l,ascendingRainbowSmokePlumes:u,flameBodyBatchA:h,innerVortexPillar:_,flameDetailBatchB:L,prismaticFireArcs:R,additiveParticlesBatched:z,celestialFourPointStars:ee,companionDiamondFlares:B,colossalHeroStarburst:V}}function tt(e,t){let n=`${e}:${t}`,r=G.get(n);return r||(r={key:n,seed:e,geoTier:t,geos:et(e,t),prewarmFx:null,refCount:0,lastUsed:0},G.set(n,r)),r.refCount++,r.lastUsed=++K,r}function q(e,t){if(e.size<=0)return;let n=[];for(let t of e.values())t.refCount<=0&&n.push(t);for(n.sort((e,t)=>e.lastUsed-t.lastUsed);e.size>0&&n.length>0;)t(n.shift())}function J(e){e.prewarmFx&&=(e.prewarmFx._disposeMatsOnly(),null);for(let t of Object.values(e.geos))t.dispose();G.delete(e.key)}function nt(e){e.texture.dispose(),W.delete(e.seed)}function rt(){for(let e of Array.from(G.values()))e.refCount<=0&&J(e);for(let e of Array.from(W.values()))e.refCount<=0&&nt(e)}let Y=`
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;function it(e){let n=e&&typeof e.getContext==`function`?e.getContext():null;return n?e.capabilities?.isWebGL2?n.getExtension(`EXT_color_buffer_float`)||n.getExtension(`EXT_color_buffer_half_float`)?t.HalfFloatType:t.UnsignedByteType:n.getExtension(`EXT_color_buffer_half_float`)&&n.getExtension(`OES_texture_half_float_linear`)?t.HalfFloatType:t.UnsignedByteType:t.UnsignedByteType}function X(e,n,r){let i=new t.WebGLRenderTarget(Math.max(1,e),Math.max(1,n),{type:r,format:t.RGBAFormat,minFilter:t.LinearFilter,magFilter:t.LinearFilter,depthBuffer:!0,stencilBuffer:!1});return i.texture.colorSpace=t.LinearSRGBColorSpace,i}function Z(e,n,r){let i=new t.WebGLRenderTarget(Math.max(1,e),Math.max(1,n),{type:r,format:t.RGBAFormat,minFilter:t.LinearFilter,magFilter:t.LinearFilter,depthBuffer:!1,stencilBuffer:!1});return i.texture.colorSpace=t.LinearSRGBColorSpace,i}var at=class{constructor(e,n,r){this.renderer=e,this.targetType=it(e),this.quadScene=new t.Scene,this.quadCamera=new t.OrthographicCamera(-1,1,1,-1,0,1),this.quadGeo=new t.PlaneGeometry(2,2),this._savedClearColor=new t.Color,this._savedViewport=new t.Vector4,this._savedScissor=new t.Vector4,this._backdropObjects=[],this._savedVis=[],this.extractMat=new t.ShaderMaterial({vertexShader:Y,fragmentShader:`
uniform sampler2D tInput;
uniform vec2 uTexelSize;
varying vec2 vUv;

vec3 extractBright(vec3 c) {
  float peak = max(c.r, max(c.g, c.b));
  float w = smoothstep(0.22, 0.78, peak);
  vec3 capped = c / (1.0 + max(0.0, peak - 1.15) * 0.55);
  return capped * w;
}

void main() {
  vec2 h = uTexelSize * 0.5;
  vec3 sum =
    extractBright(texture2D(tInput, vUv + vec2(-h.x, -h.y)).rgb) +
    extractBright(texture2D(tInput, vUv + vec2( h.x, -h.y)).rgb) +
    extractBright(texture2D(tInput, vUv + vec2(-h.x,  h.y)).rgb) +
    extractBright(texture2D(tInput, vUv + vec2( h.x,  h.y)).rgb);
  gl_FragColor = vec4(sum * 0.25, 1.0);
}
`,uniforms:{tInput:{value:null},uTexelSize:{value:new t.Vector2(1/1280,1/900)}},depthTest:!1,depthWrite:!1,fog:!1,toneMapped:!1}),this.blurMat=new t.ShaderMaterial({vertexShader:Y,fragmentShader:`
uniform sampler2D tInput;
uniform vec2 uStep;
varying vec2 vUv;
void main() {
  vec3 sum = texture2D(tInput, vUv).rgb * 0.227027;
  sum += texture2D(tInput, vUv + uStep * 1.384615).rgb * 0.316216;
  sum += texture2D(tInput, vUv - uStep * 1.384615).rgb * 0.316216;
  sum += texture2D(tInput, vUv + uStep * 3.230769).rgb * 0.070270;
  sum += texture2D(tInput, vUv - uStep * 3.230769).rgb * 0.070270;
  gl_FragColor = vec4(sum, 1.0);
}
`,uniforms:{tInput:{value:null},uStep:{value:new t.Vector2(1,0)}},depthTest:!1,depthWrite:!1,fog:!1,toneMapped:!1}),this.blurWideMat=new t.ShaderMaterial({vertexShader:Y,fragmentShader:`
uniform sampler2D tInput;
uniform vec2 uStep;
varying vec2 vUv;
void main() {
  vec3 sum = texture2D(tInput, vUv).rgb * 0.199676;
  sum += texture2D(tInput, vUv + uStep * 1.407333).rgb * 0.297323;
  sum += texture2D(tInput, vUv - uStep * 1.407333).rgb * 0.297323;
  sum += texture2D(tInput, vUv + uStep * 3.294215).rgb * 0.091848;
  sum += texture2D(tInput, vUv - uStep * 3.294215).rgb * 0.091848;
  sum += texture2D(tInput, vUv + uStep * 5.201813).rgb * 0.010991;
  sum += texture2D(tInput, vUv - uStep * 5.201813).rgb * 0.010991;
  gl_FragColor = vec4(sum, 1.0);
}
`,uniforms:{tInput:{value:null},uStep:{value:new t.Vector2(1,0)}},depthTest:!1,depthWrite:!1,fog:!1,toneMapped:!1}),this.compositeMat=new t.ShaderMaterial({vertexShader:Y,fragmentShader:`
uniform sampler2D tBase;
uniform sampler2D tTight;
uniform sampler2D tMid;
uniform sampler2D tWide;
uniform float uGlowStrength;
varying vec2 vUv;

void main() {
  vec3 base = texture2D(tBase, vUv).rgb;
  vec3 col = base;
  if (uGlowStrength > 0.001) {
    vec3 glow =
      texture2D(tTight, vUv).rgb * 0.48 +
      texture2D(tMid, vUv).rgb * 0.24 +
      texture2D(tWide, vUv).rgb * 0.08;
    col += glow * uGlowStrength;
  }

  float maxC = max(col.r, max(col.g, col.b));
  if (maxC > 0.94) {
    float compressed = 0.94 + (maxC - 0.94) / (1.0 + (maxC - 0.94) * 0.72);
    col *= compressed / maxC;
  }

  col = clamp(col, 0.0, 1.0);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`,uniforms:{tBase:{value:null},tTight:{value:null},tMid:{value:null},tWide:{value:null},uGlowStrength:{value:1}},depthTest:!1,depthWrite:!1,fog:!1,toneMapped:!1}),this.quadMesh=new t.Mesh(this.quadGeo,this.extractMat),this.quadMesh.frustumCulled=!1,this.quadScene.add(this.quadMesh),this.targets=null,this.width=0,this.height=0,this.setSize(n,r)}setSize(e,t){let n=Math.max(2,Math.floor(e)),r=Math.max(2,Math.floor(t));if(this.targets&&this.width===n&&this.height===r)return;this.disposeTargets(),this.width=n,this.height=r;let i=Math.max(2,Math.floor(n/2)),a=Math.max(2,Math.floor(r/2)),o=Math.max(2,Math.floor(n/4)),s=Math.max(2,Math.floor(r/4)),c=Math.max(2,Math.floor(n/8)),l=Math.max(2,Math.floor(r/8));this.targets={base:X(n,r,this.targetType),vfxOnly:null,t1a:Z(i,a,this.targetType),t1b:Z(i,a,this.targetType),t2a:Z(o,s,this.targetType),t2b:Z(o,s,this.targetType),t3a:Z(c,l,this.targetType),t3b:Z(c,l,this.targetType),sizes:[[i,a],[o,s],[c,l]]}}_ensureVfxOnlyTarget(){if(!this.targets.vfxOnly){let[e,t]=this.targets.sizes[0];this.targets.vfxOnly=X(e,t,this.targetType)}return this.targets.vfxOnly}async prewarmShaders(){let e=this.renderer,t=[this.extractMat,this.blurMat,this.blurWideMat,this.compositeMat];for(let n of t)this.quadMesh.material=n,typeof e.compileAsync==`function`?await e.compileAsync(this.quadScene,this.quadCamera):typeof e.compile==`function`&&e.compile(this.quadScene,this.quadCamera)}renderPass(e,t,n=0,r=0){this.quadMesh.material=e,t?this.renderer.setRenderTarget(t,n,r):this.renderer.setRenderTarget(null),this.renderer.render(this.quadScene,this.quadCamera)}render(e,t,n,r,i,a,o){let s=this.renderer,c=this.targets,l=s.autoClear;s.getClearColor(this._savedClearColor);let u=s.getClearAlpha();s.getViewport(this._savedViewport);let d=s.getScissorTest();s.getScissor(this._savedScissor),s.setScissorTest(!1);try{s.setRenderTarget(c.base),s.clear(!0,!0,!1),s.render(e,t);let l=e.background,d=!!(l&&l.isColor&&Math.max(l.r,l.g,l.b)>.25),f=c.base.texture,p=this.width,m=this.height;if(d){let r=this._ensureVfxOnlyTarget(),i=this._backdropObjects,a=this._savedVis;i.length=0;for(let t=0;t<e.children.length;t++){let r=e.children[t];if(r===n)continue;let a=!1,o=n.parent;for(;o;){if(o===r){a=!0;break}o=o.parent}a||i.push(r)}let o=e.background;a.length=i.length;for(let e=0;e<i.length;e++)a[e]=i[e].visible,i[e].visible=!1;e.background=null;try{s.setClearColor(0,0),s.setRenderTarget(r),s.clear(!0,!0,!1),s.render(e,t)}finally{e.background=o;for(let e=0;e<i.length;e++)i[e].visible=a[e];s.setClearColor(this._savedClearColor,u)}f=r.texture,p=r.width,m=r.height}this.extractMat.uniforms.tInput.value=f,this.extractMat.uniforms.uTexelSize.value.set(1/p,1/m),this.renderPass(this.extractMat,c.t1a);let h=(e,t,n,r,i,a)=>{e.uniforms.tInput.value=t.texture,e.uniforms.uStep.value.set(1/i,0),this.renderPass(e,n),e.uniforms.tInput.value=n.texture,e.uniforms.uStep.value.set(0,1/a),this.renderPass(e,r)},[g,_]=c.sizes[0],[v,y]=c.sizes[1],[b,x]=c.sizes[2];h(this.blurMat,c.t1a,c.t1b,c.t1a,g,_),h(this.blurWideMat,c.t1a,c.t2b,c.t2a,v,y),h(this.blurWideMat,c.t2a,c.t3b,c.t3a,b,x),this.compositeMat.uniforms.tBase.value=c.base.texture,this.compositeMat.uniforms.tTight.value=c.t1a.texture,this.compositeMat.uniforms.tMid.value=c.t2a.texture,this.compositeMat.uniforms.tWide.value=c.t3a.texture,this.compositeMat.uniforms.uGlowStrength.value=r,this.renderPass(this.compositeMat,i,a,o)}finally{s.setRenderTarget(i,a,o),s.setViewport(this._savedViewport),s.setScissor(this._savedScissor),s.setScissorTest(d),s.setClearColor(this._savedClearColor,u),s.autoClear=l}}disposeTargets(){if(this.targets){for(let e of[`base`,`vfxOnly`,`t1a`,`t1b`,`t2a`,`t2b`,`t3a`,`t3b`])this.targets[e]?.dispose();this.targets=null}}dispose(){this.disposeTargets(),this.quadGeo.dispose(),this.extractMat.dispose(),this.blurMat.dispose(),this.blurWideMat.dispose(),this.compositeMat.dispose()}};let Q=new WeakMap;function ot(e,t,n,r){let i=Q.get(e);return i?i.pipeline.setSize(n,r):(i={pipeline:new at(e,n,r),owners:new Set,renderer:e},Q.set(e,i)),i.owners.add(t),i}function st(e,t){e&&(e.owners.delete(t),e.owners.size===0&&(e.pipeline.dispose(),Q.get(e.renderer)===e&&Q.delete(e.renderer)))}function $(e,t,n){let r=Math.max(0,Math.min(1,(n-e)/(t-e)));return r*r*(3-2*r)}function ct(e,n){let r=!!(e&&typeof e==`object`&&typeof e.id==`string`),i=r?e:{id:`rainbow-flame`},a=r?n??{}:e??{},o={start:d.start,end:d.end,...i.lifecycle},s=h(a),c=e=>{let t=l(e,d.durationMin,d.durationMax,d.duration),n=Math.min(o.end,t*.42),r=t-n,i=n/d.end,a=Math.min(o.start,r*.48);return{total:t,startDur:a,endDur:n,endStart:r,endScale:i,zenithBurst:Math.round(Math.max(a+.25,r*.58)*100)/100,activeCutoff:t-.015*i}},u=c(s.duration),f={start:u.startDur,end:u.endDur},p=Math.floor(l(a.seed??i.seed,1,0x7fffffff,d.seed)),g=a.frustumCulled===void 0||!!a.frustumCulled,_=a.toneMapped!==void 0&&!!a.toneMapped,v=new t.Group;v.name=i.id;let y=new t.Group;y.name=`RainbowFlameRoot`,v.add(y);let b=ue(p),x=b.texture,S={uTime:{value:0},uDuration:{value:u.total},uEndStart:{value:u.endStart},uEndDur:{value:u.endDur},uIntensity:{value:s.intensity},uTurbulence:{value:s.turbulence},uWingSpread:{value:s.wingSpread},uStarIntensity:{value:s.starIntensity},uSaturation:{value:s.saturation},uDensity:{value:s.density*m[s.quality].densityScale},uZenithPulse:{value:0},uShockWave1:{value:0},uShockWave2:{value:0},uMasterEnv:{value:0},uExitProgress:{value:0},uNoiseTex:{value:x},uColorCore:{value:new t.Color(s.colorCore)},uColorWarm:{value:new t.Color(s.colorWarm)},uColorMagenta:{value:new t.Color(s.colorMagenta)},uColorEmerald:{value:new t.Color(s.colorEmerald)},uColorCobalt:{value:new t.Color(s.colorCobalt)},uColorVoid:{value:new t.Color(s.colorVoid)}},C=null,w=[],T=[],E={},D=null,O=(e,n,r,i,a=R,o=null)=>{let s=new t.ShaderMaterial({vertexShader:a,fragmentShader:n,uniforms:o?{...S,...o}:S,transparent:!0,depthWrite:!1,depthTest:!0,fog:!1,blending:r,side:t.DoubleSide,toneMapped:_});return s.customProgramCacheKey=()=>`rfvfx-v4-${e}-${_?`tm`:`ntm`}`,s.userData.renderOrder=i,s},k=e=>{let n=C,r=w,i=m[e];C=tt(p,i.geoTier);let a=C.geos;y.clear(),w=[],T=[];let o=(e,n,r,i)=>{let a=new t.Mesh(n,r);return a.name=e,a.renderOrder=i,a.frustumCulled=g,y.add(a),w.push(r),T.push(a),E[e]=a,a},s=(e,n,r,i)=>{let a=O(`instanced`,ce,r,i,se,{uInstVis:{value:new t.Vector4(1,1,1,1)}});return o(e,n,a,i)};o(`baseCausticFloor`,a.baseCausticFloor,O(`floor`,ee,t.NormalBlending,1),1);{let e=new t.Group;e.name=`arcaneFireRings`;let n=O(`arcane`,B,t.NormalBlending,2,R,{uRingPass:{value:0}}),r=new t.Mesh(a.arcaneFireRingsBack,n);r.name=`arcaneFireRingsBack`,r.renderOrder=2,r.frustumCulled=g;let i=O(`arcane`,B,t.NormalBlending,16,R,{uRingPass:{value:1}}),o=new t.Mesh(a.arcaneFireRingsFront,i);o.name=`arcaneFireRingsFront`,o.renderOrder=16,o.frustumCulled=g,e.add(r,o),y.add(e),w.push(n,i),T.push(r,o),E.arcaneFireRings=e}o(`ignitionShockwave`,a.ignitionShockwave,O(`shock`,V,t.AdditiveBlending,3),3),s(`starlightBokehAura`,a.starlightBokehAura,t.AdditiveBlending,4),s(`ascendingRainbowSmokePlumes`,a.ascendingRainbowSmokePlumes,t.NormalBlending,5);{let e=[1,1,1,1],n=new t.Vector4(1,1,1,1),r=O(`batchA`,te,t.NormalBlending,6,z,{uBatchVisA:{value:n},uBatchVis4:{value:1}}),i=new t.Mesh(a.flameBodyBatchA,r);i.name=`flameBodyBatchA`,i.renderOrder=6,i.frustumCulled=g,y.add(i),w.push(r),T.push(i);let o=(t,r)=>({name:t,get visible(){return e[r]>.5},set visible(t){e[r]=+!!t,n.set(e[0],e[1],e[2],e[3]),i.visible=e[0]+e[1]+e[2]+e[3]>.5}});E.royalSapphireApexCrowns=o(`royalSapphireApexCrowns`,0),E.primary3DFireCrown=o(`primary3DFireCrown`,1),E.cosmicNebulaAura=o(`cosmicNebulaAura`,2),E.centralInfernoSpire=o(`centralInfernoSpire`,3)}o(`innerVortexPillar`,a.innerVortexPillar,O(`vortex`,re,t.AdditiveBlending,10),10);{let e=[1,1,1,1,1],n=new t.Vector4(1,1,1,1),r={value:1},i=O(`batchB`,ne,t.NormalBlending,11,z,{uBatchVisA:{value:n},uBatchVis4:r}),o=new t.Mesh(a.flameDetailBatchB,i);o.name=`flameDetailBatchB`,o.renderOrder=11,o.frustumCulled=g,y.add(o),w.push(i),T.push(o);let s=(t,i)=>({name:t,get visible(){return e[i]>.5},set visible(t){e[i]=+!!t,n.set(e[0],e[1],e[2],e[3]),r.value=e[4],o.visible=e[0]+e[1]+e[2]+e[3]+e[4]>.5}});E.darkAmethystInkFolds=s(`darkAmethystInkFolds`,0),E.violetHearthChalice=s(`violetHearthChalice`,1),E.whippingCalligraphicTendrils=s(`whippingCalligraphicTendrils`,2),E.helicalDragonRibbons=s(`helicalDragonRibbons`,3),E.orbitalPrismRings=s(`orbitalPrismRings`,4)}o(`prismaticFireArcs`,a.prismaticFireArcs,O(`arc`,ie,t.AdditiveBlending,16),16);{let e=[1,1,1],n=new t.Vector4(1,1,1,1),r=O(`instanced`,ce,t.AdditiveBlending,17,se,{uInstVis:{value:n}}),i=new t.Mesh(a.additiveParticlesBatched,r);i.name=`additiveParticlesBatched`,i.renderOrder=17,i.frustumCulled=g,y.add(i),w.push(r),T.push(i);let o=(t,r)=>({name:t,get visible(){return e[r]>.5},set visible(t){e[r]=+!!t,n.set(e[0],e[1],e[2],1),i.visible=e[0]+e[1]+e[2]>.5}});E.galacticStardustSwirl=o(`galacticStardustSwirl`,0),E.ballisticLiquidFlameDrops=o(`ballisticLiquidFlameDrops`,1),E.helicalPrismaticEmberStreams=o(`helicalPrismaticEmberStreams`,2)}s(`celestialFourPointStars`,a.celestialFourPointStars,t.NormalBlending,20),s(`companionDiamondFlares`,a.companionDiamondFlares,t.AdditiveBlending,21),D=o(`colossalHeroStarburst`,a.colossalHeroStarburst,O(`herostar`,oe,t.AdditiveBlending,22,ae),22),D.position.set(0,4.15,0);for(let e of r)e.dispose();n&&(n.refCount=Math.max(0,n.refCount-1),q(G,J))};k(s.quality);let A=0,j=!1,M=0,N=new t.Vector2,P=new Set,F={};function I(){let e=m[s.quality];u=c(s.duration),f.start=u.startDur,f.end=u.endDur,H.duration=u.total,H.zenithBurst=u.zenithBurst,v.scale.setScalar(s.size),S.uDuration.value=u.total,S.uEndStart.value=u.endStart,S.uEndDur.value=u.endDur,S.uIntensity.value=s.intensity,S.uTurbulence.value=s.turbulence,S.uWingSpread.value=s.wingSpread,S.uStarIntensity.value=s.starIntensity,S.uSaturation.value=s.saturation,S.uDensity.value=s.density*e.densityScale,S.uColorCore.value.set(s.colorCore),S.uColorWarm.value.set(s.colorWarm),S.uColorMagenta.value.set(s.colorMagenta),S.uColorEmerald.value.set(s.colorEmerald),S.uColorCobalt.value.set(s.colorCobalt),S.uColorVoid.value.set(s.colorVoid)}function L(){let{total:e,endStart:t,endScale:n,zenithBurst:r,activeCutoff:i}=u;A=Math.max(0,Math.min(e,A));let a=A;S.uTime.value=a;let o=a>=.04&&a<=1.15?(a-.04)/1.11:0,s=a>=r&&a<=r+.9?(a-r)/.9:0;S.uShockWave1.value=o,S.uShockWave2.value=s;let c=$(r-.2,r+.53,a)*(1-$(r+.61,r+1.31,a));S.uZenithPulse.value=c;let l=$(t,e-.18*n,a);S.uExitProgress.value=l;let d=$(0,.2,a),p=1-$(e-.42*n,e-.02*n,a);S.uMasterEnv.value=d*p,D&&(D.position.y=4.15+Math.sin(a*2)*.06+c*.26);let m=j||a>=e;H.elapsed=a,H.finished=m,H.phase=m?`finished`:a<f.start?`starting`:a>=t?`ending`:`active`;let h=!j&&!m&&a>.001&&a<i;if(v.visible=!j&&!m&&a<i,h){let r=Math.min(.84,t*.35);E.ignitionShockwave.visible=a>=.03&&a<=t+.42*n,E.ascendingRainbowSmokePlumes.visible=a>=r&&a<=t+.83*n,E.prismaticFireArcs.visible=a>=.12&&a<=t+.66*n,E.colossalHeroStarburst.visible=a>=.04&&a<=e-.28*n,E.innerVortexPillar.visible=a>=.02&&a<=t+1.07*n,E.violetHearthChalice.visible=a<=t+1.07*n,E.baseCausticFloor.visible=a<=t+1.17*n}}let H={group:v,layers:E,lifecycle:f,duration:u.total,zenithBurst:u.zenithBurst,settings:s,elapsed:0,phase:`starting`,finished:!1,update(e){!j&&e>0&&Number.isFinite(e)&&(M++,A=Math.min(u.total,A+e*s.speed),L())},seek(e){!j&&Number.isFinite(e)&&(M++,A=Math.max(0,Math.min(u.total,e)),L())},reset(){j||(M++,A=0,L())},setOptions(e={}){if(j)return;M++;let t=h({...s,...e}),n=t.quality!==s.quality;s=t,H.settings=s,n&&k(s.quality),I(),L()},async prewarm(e,n,r){if(j||!e||!n)return!1;let i=M,a=A,o=v.visible,c=null,l=null;try{A=Math.min(2.35,u.endStart*.6),L();for(let e=0;e<T.length;e++)T[e].visible=!0;v.visible=!0;let i=r||(c=new t.Scene,l=v.parent,c.add(v),c);if(typeof e.compileAsync==`function`?await e.compileAsync(i,n):typeof e.compile==`function`&&e.compile(i,n),s.glowIntensity>.001&&typeof e.getDrawingBufferSize==`function`){let t=e.getRenderTarget(),n,r;t?(n=t.width,r=t.height):(e.getDrawingBufferSize(N),n=N.x,r=N.y);let i=ot(e,F,Math.max(2,n),Math.max(2,r));P.add(i),await i.pipeline.prewarmShaders()}return!0}finally{c&&l?l.add(v):c&&c.remove(v),j||(M===i?(A=a,L(),v.visible=o):L())}},render(e,t,n){if(j||!e||!t||!n)return!1;if(!(v.visible&&!H.finished&&A>.001&&A<u.activeCutoff)||s.glowIntensity<=.001)return e.render(t,n),!1;let r=typeof e.getRenderTarget==`function`?e.getRenderTarget():null,i=typeof e.getActiveCubeFace==`function`?e.getActiveCubeFace():0,a=typeof e.getActiveMipmapLevel==`function`?e.getActiveMipmapLevel():0,o,c;if(r)o=r.width,c=r.height;else if(typeof e.getDrawingBufferSize==`function`)e.getDrawingBufferSize(N),o=N.x,c=N.y;else return e.render(t,n),!1;let l=ot(e,F,o,c);return P.add(l),l.pipeline.render(t,n,v,s.glowIntensity,r,i,a),!0},_disposeMatsOnly(){if(!j){j=!0;for(let e of w)e.dispose();y.clear(),v.clear()}},dispose({releaseCache:e=!1}={}){if(!j){j=!0,A=u.total,H.elapsed=u.total,H.finished=!0,H.phase=`finished`,v.visible=!1,v.removeFromParent();for(let e of P)st(e,F);P.clear();for(let e of w)e.dispose();w=[],T=[],C&&(C.refCount=Math.max(0,C.refCount-1)),b.refCount=Math.max(0,b.refCount-1),e?rt():(q(G,J),q(W,nt)),y.clear(),v.clear()}}};return I(),L(),H}return e.RAINBOW_FLAME=d,e.RAINBOW_FLAME_DEFAULTS=p,e.RAINBOW_FLAME_DURATION=f,e.clearRainbowFlameCache=rt,e.createRainbowFlameEffect=ct,e.getRainbowFlameCacheStats=function(){let e=0;for(let t of G.values())e+=t.refCount;let t=0;for(let e of W.values())t+=e.refCount;return{cachedGeometryBundles:G.size,cachedNoiseTextures:W.size,activeGeometryRefs:e,activeNoiseRefs:t}},e.normalizeRainbowFlameOptions=h,e.prewarmRainbowFlameCache=function(e={}){let n=h(e),r=Math.floor(l(e.seed,1,0x7fffffff,d.seed)),i=m[n.quality],a=ue(r),o=tt(r,i.geoTier);if(e.renderer&&e.camera&&!o.prewarmFx){let i=new t.Scene,s=ct({...n,seed:r,frustumCulled:!1});s.seek(2.35),i.add(s.group),typeof e.renderer.compile==`function`&&e.renderer.compile(i,e.camera),i.remove(s.group),o.prewarmFx=s,o.refCount--,a.refCount--}o.refCount--,a.refCount--},e})({},e);t.RAINBOW_FLAME,t.RAINBOW_FLAME_DEFAULTS,t.RAINBOW_FLAME_DURATION;var n=t.clearRainbowFlameCache,r=t.createRainbowFlameEffect;t.getRainbowFlameCacheStats,t.normalizeRainbowFlameOptions;var i=t.prewarmRainbowFlameCache,a={size:1,speed:1,duration:8,glowIntensity:1,intensity:1.05,turbulence:1.08,wingSpread:1,starIntensity:1.15,saturation:1.16,density:1,colorCore:`#fff2b2`,colorWarm:`#ff5c00`,colorMagenta:`#ff087f`,colorEmerald:`#0ae69e`,colorCobalt:`#1645ff`,colorVoid:`#2b0659`,quality:`high`};function o(e={}){return r({id:`rainbow-flame`,seed:20261219,lifecycle:{start:.85,end:1.82}},{...a,...e})}export{n as clearRainbowFlameCache,o as default,a as defaultOptions,i as prewarmRainbowFlameCache};