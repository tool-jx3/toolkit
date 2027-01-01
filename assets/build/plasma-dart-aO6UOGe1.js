import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);let l=1.15,u=Object.freeze({size:1,speed:1,travelSpeed:24,chargeDuration:.38,impactDuration:1.65,skyBoltHeight:8.5,flightMode:`linear`,forwardAxis:`+x`,holdCharge:!1,intensity:1.12,arcChaos:1.1,flickerRate:1,trailIntensity:1.05,impactScale:1,density:1,glowIntensity:1,colorCore:`#f7fdff`,colorPrimary:`#2ae2ff`,colorMid:`#5e2bff`,colorDeep:`#0c042b`,colorAccent:`#b64cff`,impactSurface:`ground`,quality:`high`,seed:30307}),d=Object.freeze([-5.6,1.45,0]),f=Object.freeze([5.6,1.45,0]),p=f[0]-d[0]-l,m=p/u.travelSpeed,h=Number((u.chargeDuration+m+u.impactDuration).toFixed(3)),g=Object.freeze({chargeStart:0,chargeDuration:u.chargeDuration,launchTime:u.chargeDuration,flightDuration:Number(m.toFixed(4)),impactTime:Number((u.chargeDuration+m).toFixed(4)),impactDuration:u.impactDuration,duration:h,tipOffset:l,startX:d[0],impactX:f[0],flightY:d[1]}),_=Object.freeze({duration:h,start:u.chargeDuration,end:u.impactDuration,launchTime:u.chargeDuration,impactTime:g.impactTime,color:u.colorPrimary,seed:u.seed}),v=Object.freeze({high:{chargeSegs:18,dartArcSegs:16,ribbonSegs:36,wakeArcSegs:18,crownSegs:14,skyBoltSegs:30,cageSegs:18,sparkCount:180,vaporCount:36,dustCount:96},medium:{chargeSegs:14,dartArcSegs:12,ribbonSegs:26,wakeArcSegs:14,crownSegs:12,skyBoltSegs:22,cageSegs:14,sparkCount:120,vaporCount:24,dustCount:64},low:{chargeSegs:10,dartArcSegs:10,ribbonSegs:20,wakeArcSegs:10,crownSegs:10,skyBoltSegs:16,cageSegs:10,sparkCount:80,vaporCount:16,dustCount:40}}),y=Object.freeze(`railgunCaliperStages.chargeSnapArcs.chargeSpiralWhips.forgeWeldingCollar.chargeIgnitionFlash.railgunCoreBolt.orbitingCapacitorNodes.plasmaDischargeFins.plasmaCoronaSheath.launchRailBlastRings.hypersonicShockArcs.machIonBowCone.dartBodyLightning.airborneCrownArcs.helicalPlasmaStreams.wakeForkedLightning.impactStarburstCore.orbitalSkyThunderbolts.empPlasmaVortex.impactNeedleBurst.empShockTendrils.stormForkedCage.ballisticElectricSparks.ozoneStormSmoke.impactSurfaceRupture.ionSparkDust`.split(`.`));function b(e){let t=e>>>0||1;return()=>{t|=0,t=t+0x6d2b79f5|0;let e=Math.imul(t^t>>>15,1|t);return(((e=e+Math.imul(e^e>>>7,61|e)^e)^e>>>14)>>>0)/4294967296}}function x(e){return e<0?0:e>1?1:e}function S(e,t,n,r){return Number.isFinite(e)?Math.min(n,Math.max(t,e)):r}function C(e,t){return typeof e==`string`&&/^#[0-9a-f]{6}$/i.test(e.trim())?e.trim().toLowerCase():t}function w(e){return e===`air`||e===`normal`||e===`ground`?e:`ground`}function ee(e){return e===`accelerate`?`accelerate`:`linear`}function te(e={}){var t,n;let r=e&&typeof e==`object`?e:{};return{size:S(r.size,.25,2,u.size),speed:S(r.speed,.25,2,u.speed),travelSpeed:S(r.travelSpeed,4,80,u.travelSpeed),chargeDuration:S(r.chargeDuration,0,.85,u.chargeDuration),impactDuration:S(r.impactDuration,.35,3,u.impactDuration),skyBoltHeight:S(r.skyBoltHeight,0,14.5,u.skyBoltHeight),flightMode:ee(r.flightMode),forwardAxis:(t=r.forwardAxis)===`+z`||t===`z`?`+z`:`+x`,holdCharge:!!r.holdCharge,intensity:S(r.intensity,.45,1.85,u.intensity),arcChaos:S(r.arcChaos,.35,1.85,u.arcChaos),flickerRate:S(r.flickerRate,.4,2,u.flickerRate),trailIntensity:S(r.trailIntensity,0,1.8,u.trailIntensity),impactScale:S(r.impactScale,.5,1.7,u.impactScale),density:S(r.density,.125,1,u.density),glowIntensity:S(r.glowIntensity,0,2,u.glowIntensity),colorCore:C(r.colorCore,u.colorCore),colorPrimary:C(r.colorPrimary??r.color,u.colorPrimary),colorMid:C(r.colorMid,u.colorMid),colorDeep:C(r.colorDeep,u.colorDeep),colorAccent:C(r.colorAccent,u.colorAccent),impactSurface:w(r.impactSurface),quality:(n=r.quality)===`low`||n===`medium`||n===`high`?n:`high`}}function ne(e,n={}){let r=new t.Color(e||u.colorPrimary),i={h:0,s:0,l:0};r.getHSL(i);let a=new t.Color().setHSL(i.h,Math.min(.28,i.s*.3),.98),o=new t.Color().setHSL((i.h+.14)%1,Math.min(1,i.s*1.05+.1),Math.max(.45,i.l*.88)),s=new t.Color().setHSL((i.h+.16)%1,Math.min(1,i.s*.92+.08),.09),c=new t.Color().setHSL((i.h+.22)%1,Math.min(1,i.s*.96+.08),.64);return{colorCore:n.colorCore||`#${a.getHexString()}`,colorPrimary:`#${r.getHexString()}`,colorMid:n.colorMid||`#${o.getHexString()}`,colorDeep:n.colorDeep||`#${s.getHexString()}`,colorAccent:n.colorAccent||`#${c.getHexString()}`}}let re=new Map,ie=511/8,T=new Float32Array(512);for(let e=0;e<512;e++)T[e]=Math.exp(-e/ie);let ae=new Float32Array(257);for(let e=0;e<=256;e++)ae[e]=(e/256)**2.8;function oe(e){let n=new Uint8Array(262144),r=b(e^0x51a77e1d),i=e=>{let t=new Float32Array(e*e);for(let e=0;e<t.length;e++)t[e]=r();return t},a=i(4),o=i(8),s=i(16),c=i(32),l=(e,t,n)=>{let r=e-1,i=new Uint8Array(256),a=new Uint8Array(256),o=new Float32Array(256);for(let s=0;s<256;s++){let c=s*.00390625*t+n,l=(c-Math.floor(c))*e,u=l|0,d=l-u;i[s]=u&r,a[s]=u+1&r,o[s]=d*d*(3-2*d)}return{i0:i,i1:a,sw:o}},u=l(4,1,0),d=l(4,1,.37),f=l(8,1,0),p=l(8,1,.19),m=l(16,1,0),h=l(16,1,.71),g=l(16,2,.31),_=l(16,2,.17),v=l(32,1,0),y=l(32,2,.43),S=(e,t,n)=>{let r=e-1,i=(n-Math.floor(n))*e,a=i|0,o=i-a;return{r0:(a&r)<<t,r1:(a+1&r)<<t,sy:o*o*(3-2*o)}},C=(e,t,n,r,i,a)=>{let o=i.i0[a],s=i.i1[a],c=i.sw[a],l=e[t+o]+(e[t+s]-e[t+o])*c;return l+(e[n+o]+(e[n+s]-e[n+o])*c-l)*r};for(let e=0;e<256;e++){let t=e*.00390625,r=S(4,2,t),i=S(4,2,t+.61),l=S(8,3,t),b=S(8,3,t*2),w=S(8,3,t*3),ee=S(8,3,t+.43),te=S(16,4,t),ne=S(16,4,t*3+.17),re=S(16,4,t*4),ie=S(16,4,t+.29),T=S(32,5,t),oe=S(32,5,t*6),se=e*256*4;for(let e=0;e<256;e++){let t=C(a,r.r0,r.r1,r.sy,u,e)*.45+C(o,l.r0,l.r1,l.sy,f,e)*.3+C(s,te.r0,te.r1,te.sy,m,e)*.17+C(c,T.r0,T.r1,T.sy,v,e)*.08,S=1-Math.abs(C(o,b.r0,b.r1,b.sy,f,e)*2-1),ce=1-Math.abs(C(s,ne.r0,ne.r1,ne.sy,g,e)*2-1),E=x(S*.56+ce*.44),le=ae[E*256+.5|0],ue=C(o,w.r0,w.r1,w.sy,f,e),de=C(s,re.r0,re.r1,re.sy,_,e),et=C(c,oe.r0,oe.r1,oe.sy,y,e),tt=x(ue*.4+de*.38+et*.22),D=tt*Math.sqrt(Math.sqrt(tt)),O=C(a,i.r0,i.r1,i.sy,d,e)*.48+C(o,ee.r0,ee.r1,ee.sy,p,e)*.32+C(s,ie.r0,ie.r1,ie.sy,h,e)*.2,nt=se+(e<<2);n[nt]=x(t)*255+.5|0,n[nt+1]=le*255+.5|0,n[nt+2]=D*255+.5|0,n[nt+3]=x(O)*255+.5|0}}let w=new t.DataTexture(n,256,256,t.RGBAFormat);return w.wrapS=t.RepeatWrapping,w.wrapT=t.RepeatWrapping,w.magFilter=t.LinearFilter,w.minFilter=t.LinearMipmapLinearFilter,w.generateMipmaps=!0,w.needsUpdate=!0,w}function se(e){let n=1/238.08,r=b(e^0x9e3779b9),i=new Float32Array(262144),a=new Float32Array(262144),o=new Float32Array(262144),s=new Float32Array(262144),c=new Float32Array(64),l=new Float32Array(256);for(let e=0;e<64;e++)c[e]=r();for(let e=0;e<256;e++)l[e]=r();let u=1/512,d=new Uint8Array(512),f=new Uint8Array(512),p=new Float32Array(512),m=new Uint8Array(512),h=new Uint8Array(512),g=new Float32Array(512),_=new Float32Array(512);for(let e=0;e<512;e++){_[e]=(e-256)*n;let t=e*u,r=(t*1.4-Math.floor(t*1.4))*8,i=r|0,a=r-i;d[e]=i&7,f[e]=i+1&7,p[e]=a*a*(3-2*a);let o=(t*2.2-Math.floor(t*2.2))*16,s=o|0,c=o-s;m[e]=s&15,h[e]=s+1&15,g[e]=c*c*(3-2*c)}for(let e=0;e<512;e++){let t=(e-256)*n,r=t*t,a=e*u,o=(a*1.4-Math.floor(a*1.4))*8,s=o&7,v=s+1&7,y=o-(o|0),b=y*y*(3-2*y),S=s<<3,C=v<<3,w=(a*2.2-Math.floor(a*2.2))*16,ee=w&15,te=ee+1&15,ne=w-(w|0),re=ne*ne*(3-2*ne),ie=ee<<4,T=te<<4,ae=e*512;for(let e=0;e<512;e++){let t=_[e],n=t*t+r;if(n>1.3456)continue;let a=Math.sqrt(n),o=p[e],s=c[S+d[e]],u=c[S+f[e]],v=c[C+d[e]],y=c[C+f[e]],w=s+(u-s)*o,ee=w+(v+(y-v)*o-w)*b,te=g[e],ne=l[ie+m[e]],oe=l[ie+h[e]],se=l[T+m[e]],ce=l[T+h[e]],E=ne+(oe-ne)*te,le=E+(se+(ce-se)*te-E)*re,ue=ee*.62+le*.38,de=a+(ue-.5)*.28,et=x(1-Math.max(0,(de-.28)*1.388889));i[ae+e]=et*(.65+.35*ue)}}let v=(e,t,n,r,c,l,u,d)=>{let f=Math.ceil(l*2.4+1.5),p=Math.max(0,Math.floor(Math.min(e,n)-f)),m=Math.min(511,Math.ceil(Math.max(e,n)+f)),h=Math.max(0,Math.floor(Math.min(t,r)-f)),g=Math.min(511,Math.ceil(Math.max(t,r)+f)),_=n-e,v=r-t,y=1/(_*_+v*v+1e-6),b=1/(c*c)*ie,x=1/(l*l)*ie,S=l*l*6.4,C=c*c*6.8,w=u*.72,ee=d?a:o;for(let n=h;n<=g;n++){let r=n*512,a=(n-t)*v;for(let o=p;o<=m;o++){let c=((o-e)*_+a)*y;c<0?c=0:c>1&&(c=1);let l=o-(e+_*c),d=n-(t+v*c),f=l*l+d*d;if(f>=S)continue;let p=r+o;if(f<C){let e=f*b|0;if(e<512){let t=T[e]*u;t>ee[p]&&(ee[p]=t)}}let m=f*x|0;if(m<512){let e=T[m]*w,t=s[p]+e*.65;s[p]=t>1?1:t;let n=i[p]+e*.35;i[p]=n>1?1:n}}}},y=(e,t,n,i,a,o,s,c)=>{let l=e,u=t,d=n,f=r()<.5?1:-1;for(let e=0;e<i;e++){let t=e/Math.max(1,i);f=-f;let n=f*(s===0?.3+r()*.42:.34+r()*.5)+(r()-.5)*.36;d+=n;let p=Math.atan2(u-256,l-256)-d;for(;p>Math.PI;)p-=Math.PI*2;for(;p<-Math.PI;)p+=Math.PI*2;d+=p*(s===0?.11:.06);let m=a*(.72+r()*.52),h=l+Math.cos(d)*m,g=u+Math.sin(d)*m,_=h-256,b=g-256;if(_*_+b*b>54437.47577856)break;let x=Math.max(1.05,o*(1-t*.62)),S=c*(1-t*.4);if(v(l,u,h,g,x,x*3.1,S,s===0),s<2&&e>=1&&e<i-1){let t=s===0?.56:.4;if(r()<t){let t=r()<.5?1:-1,n=d+t*(.48+r()*.52),o=Math.max(3,Math.floor((i-e)*(.58+r()*.32)));y(h,g,n,o,a*.8,x*.64,s+1,S*.82)}}l=h,u=g}};for(let e=0;e<15;e++){let t=e/15*Math.PI*2+(r()-.5)*.3,n=e%2==0;y(256,256,t,n?16+Math.floor(r()*5):11+Math.floor(r()*4),n?13.8:11.6,n?3.8:2.5,0,n?1:.8)}let S=new Uint8Array(1048576);for(let e=0;e<262144;e++){let t=e<<2;S[t]=x(i[e])*255+.5|0,S[t+1]=x(a[e])*255+.5|0,S[t+2]=x(o[e])*255+.5|0,S[t+3]=x(s[e])*255+.5|0}let C=new t.DataTexture(S,512,512,t.RGBAFormat);return C.wrapS=t.ClampToEdgeWrapping,C.wrapT=t.ClampToEdgeWrapping,C.magFilter=t.LinearFilter,C.minFilter=t.LinearMipmapLinearFilter,C.generateMipmaps=!0,C.needsUpdate=!0,C}function ce(e,t=!0){e&&(e.refs=Math.max(0,e.refs-1),!t&&e.refs<=0&&(e.texture.dispose(),e.groundTexture.dispose(),re.delete(e.seed)))}function E(e,t){return t<=65535?new Uint16Array(e):new Uint32Array(e)}function le(e,t){let n=0;for(let r=0;r<t.length;r+=3){let i=t[r]*3,a=t[r+1]*3,o=t[r+2]*3,s=e[i],c=e[i+1],l=e[i+2],u=e[a],d=e[a+1],f=e[a+2],p=e[o],m=e[o+1],h=e[o+2];n+=s*(d*h-f*m)+c*(f*p-u*h)+l*(u*m-d*p)}if(n<0)for(let e=0;e<t.length;e+=3){let n=t[e+1];t[e+1]=t[e+2],t[e+2]=n}return Math.abs(n)/6}function ue(e,t){let n=new Float32Array(e.length);for(let r=0;r<t.length;r+=3){let i=t[r]*3,a=t[r+1]*3,o=t[r+2]*3,s=e[i],c=e[i+1],l=e[i+2],u=e[a],d=e[a+1],f=e[a+2],p=e[o],m=e[o+1],h=e[o+2],g=u-s,_=d-c,v=f-l,y=p-s,b=m-c,x=h-l,S=_*x-v*b,C=v*y-g*x,w=g*b-_*y;n[i]+=S,n[i+1]+=C,n[i+2]+=w,n[a]+=S,n[a+1]+=C,n[a+2]+=w,n[o]+=S,n[o+1]+=C,n[o+2]+=w}for(let e=0;e<n.length;e+=3){let t=Math.hypot(n[e],n[e+1],n[e+2])||1;n[e]/=t,n[e+1]/=t,n[e+2]/=t}return n}function de({tipX:e,tailX:t,rings:n,sides:r,ridgePow:i=1}){let a=[],o=[],s=[];a.push(t,0,0),o.push(0,.5);let c=n.length;for(let s=0;s<c;s++){let c=n[s],l=(c.x-t)/Math.max(1e-5,e-t);for(let e=0;e<r;e++){let t=e/r*Math.PI*2+(c.twist||0),n=c.ridgeAmp?1+c.ridgeAmp*Math.abs(Math.cos(t*(c.ridgeCount||4)*.5))**+i:1,s=(c.cy||0)+Math.cos(t)*c.ry*n,u=(c.cz||0)+Math.sin(t)*c.rz*n;a.push(c.x,s,u),o.push(x(l),1-Math.abs(e/r*2-1))}}let l=1+c*r;a.push(e,0,0),o.push(1,.5);for(let e=0;e<r;e++){let t=(e+1)%r;s.push(0,1+t,1+e)}for(let e=0;e<c-1;e++){let t=1+e*r,n=1+(e+1)*r;for(let e=0;e<r;e++){let i=(e+1)%r;s.push(t+e,t+i,n+i,t+e,n+i,n+e)}}let u=1+(c-1)*r;for(let e=0;e<r;e++){let t=(e+1)%r;s.push(u+e,u+t,l)}let d=new Float32Array(a),f=new Float32Array(o),p=E(s,d.length/3);return le(d,p),{positions:d,normals:ue(d,p),uvs:f,indices:p}}function et(){let e=[],n=[],r=[],i=[],a=[],o=[],s=(t,s,c,l,u,d,f,p)=>{for(let m=0;m<u;m++){let h=m/u*Math.PI*2;for(let g=0;g<2;g++){let _=e.length/3;for(let o=0;o<=20;o++){let _=o/20,v=h+(_-.5)*d,y=Math.cos(v),b=Math.sin(v),x=Math.sin(_*Math.PI)**.82,S=(_-.5)*p*(m%2==0?1:-1),C=c*(.18+.82*x),w=l*(.2+.8*x);g===0?(e.push(t+S-w*.35,y*(s-C),b*(s-C)),n.push(1,y*.25,b*.25),r.push(_,0),i.push(f),a.push(m,u,h,0),e.push(t+S+w*.35,y*(s+C),b*(s+C)),n.push(1,y*.25,b*.25),r.push(_,1),i.push(f),a.push(m,u,h,0)):(e.push(t+S-w,y*s,b*s),n.push(0,y,b),r.push(_,0),i.push(f),a.push(m,u,h,1),e.push(t+S+w,y*s,b*s),n.push(0,y,b),r.push(_,1),i.push(f),a.push(m,u,h,1))}for(let e=0;e<20;e++){let t=_+e*2;o.push(t,t+1,t+2,t+1,t+3,t+2)}}}};s(-.62,.56,.086,.086,2,Math.PI*.86,0,.12),s(-.02,.64,.094,.094,2,Math.PI*.82,1,.14),s(.54,.48,.076,.076,2,Math.PI*.78,2,.1);for(let t=0;t<4;t++){let s=t/4*Math.PI*2+Math.PI*.25,c=Math.cos(s),l=Math.sin(s),u=-l,d=c;for(let f=0;f<2;f++){let p=e.length/3;for(let o=0;o<=14;o++){let p=o/14,m=-.82+p*1.66,h=.62-p*.15+Math.sin(p*Math.PI)*.07,g=.042*(.35+.65*Math.sin(p*Math.PI)),_=c*h,v=l*h,y=f===0?u*g:c*g,b=f===0?d*g:l*g;e.push(m,_-y,v-b),n.push(0,f===0?c:u,f===0?l:d),r.push(p,0),i.push(3),a.push(t,4,s,f),e.push(m,_+y,v+b),n.push(0,f===0?c:u,f===0?l:d),r.push(p,1),i.push(3),a.push(t,4,s,f)}for(let e=0;e<14;e++){let t=p+e*2;o.push(t,t+1,t+2,t+1,t+3,t+2)}}}let c=new t.BufferGeometry;return c.setAttribute(`position`,new t.BufferAttribute(new Float32Array(e),3)),c.setAttribute(`normal`,new t.BufferAttribute(new Float32Array(n),3)),c.setAttribute(`uv`,new t.BufferAttribute(new Float32Array(r),2)),c.setAttribute(`aPartId`,new t.BufferAttribute(new Float32Array(i),1)),c.setAttribute(`aMeta`,new t.BufferAttribute(new Float32Array(a),4)),c.setIndex(o),c}function tt(){let e=[];for(let t=-1;t<=1;t+=2){let n=[{x:-.92,y:t*.125,hy:.022,hz:.024},{x:-.52,y:t*.148,hy:.028,hz:.03},{x:-.04,y:t*.128,hy:.024,hz:.025},{x:.42,y:t*.098,hy:.019,hz:.019},{x:.82,y:t*.064,hy:.013,hz:.013},{x:1.04,y:t*.03,hy:.007,hz:.007}],r=[],i=[],a=[],o=[0,.5,1,.5];r.push(-1.02,t*.095,0),i.push(0,.5);for(let e=0;e<n.length;e++){let a=n[e],s=(a.x+1.02)/2.14,c=[[a.x,a.y+t*a.hy*1.15,0],[a.x,a.y,a.hz],[a.x,a.y-t*a.hy*.85,0],[a.x,a.y,-a.hz]];for(let e=0;e<4;e++)r.push(c[e][0],c[e][1],c[e][2]),i.push(s,o[e])}let s=1+n.length*4;r.push(1.12,t*.018,0),i.push(1,.5);for(let e=0;e<4;e++){let t=(e+1)%4;a.push(0,1+t,1+e)}for(let e=0;e<n.length-1;e++){let t=1+e*4,n=1+(e+1)*4;for(let e=0;e<4;e++){let r=(e+1)%4;a.push(t+e,t+r,n+r,t+e,n+r,n+e)}}let c=1+(n.length-1)*4;for(let e=0;e<4;e++){let t=(e+1)%4;a.push(c+e,c+t,s)}let l=new Float32Array(r),u=E(a,l.length/3);le(l,u);let d=ue(l,u);e.push({geo:{positions:l,normals:d,uvs:new Float32Array(i),indices:u},partId:0})}let n=de({tailX:-1.05,tipX:-.28,sides:12,ridgePow:1.6,rings:[{x:-.92,ry:.048,rz:.042,ridgeAmp:.24,ridgeCount:4},{x:-.74,ry:.084,rz:.068,ridgeAmp:.26,ridgeCount:4},{x:-.58,ry:.092,rz:.072,ridgeAmp:.28,ridgeCount:4},{x:-.44,ry:.066,rz:.054,ridgeAmp:.22,ridgeCount:4},{x:-.34,ry:.038,rz:.032,ridgeAmp:.16,ridgeCount:4}]});e.push({geo:n,partId:0});let r=[];for(let e=1;e<22;e++){let t=e/22,n=-.82+t*1.9699999999999998,i=.03*Math.sin(t**.78*Math.PI)+.008*(1-t);r.push({x:n,ry:i,rz:i,ridgeAmp:.16,ridgeCount:4,twist:t*3.2})}let i=de({tailX:-.86,tipX:l,sides:12,ridgePow:1.4,rings:r});e.push({geo:i,partId:.25});for(let t=0;t<4;t++){let n=t/4*Math.PI*2+Math.PI*.25,r=de({tailX:-.16,tipX:.2,sides:8,ridgePow:1.5,rings:[{x:-.09,ry:.017,rz:.013,ridgeAmp:.22,ridgeCount:4},{x:.02,ry:.026,rz:.02,ridgeAmp:.26,ridgeCount:4},{x:.12,ry:.018,rz:.013,ridgeAmp:.18,ridgeCount:4}]}),i=.21,a=Math.cos(n)*i,o=Math.sin(n)*i,s=Math.cos(n),c=Math.sin(n),l=new Float32Array(r.positions.length),u=new Float32Array(r.normals.length);for(let e=0;e<r.positions.length;e+=3){let n=r.positions[e]+(t%2==0?.12:-.26),i=r.positions[e+1],d=r.positions[e+2];l[e]=n,l[e+1]=a+i*s-d*c,l[e+2]=o+i*c+d*s;let f=r.normals[e],p=r.normals[e+1],m=r.normals[e+2];u[e]=f,u[e+1]=p*s-m*c,u[e+2]=p*c+m*s}le(l,r.indices),e.push({geo:{positions:l,normals:u,uvs:r.uvs,indices:r.indices},partId:1})}let a=[[-.56,.08,0],[-.78,.23,0],[-1.04,.28,0],[-.88,.12,0],[-.84,.06,0],[-.74,.14,.006],[-.74,.14,-.006]],o=[.05,0,.55,.96,1,1,.72,.42,.15,0,.45,.32,.45,.32],s=[0,5,1,1,5,2,2,5,3,3,5,4,4,5,0,0,1,6,1,2,6,2,3,6,3,4,6,4,0,6];for(let t=0;t<4;t++){let n=t/4*Math.PI*2,r=Math.cos(n),i=Math.sin(n),c=new Float32Array(a.length*3);for(let e=0;e<a.length;e++){let[t,n,o]=a[e];c[e*3]=t,c[e*3+1]=n*r-o*i,c[e*3+2]=n*i+o*r}let l=E(s,c.length/3);le(c,l);let u=ue(c,l);e.push({geo:{positions:c,normals:u,uvs:new Float32Array(o),indices:l},partId:2})}let c=0,u=0;for(let t of e)c+=t.geo.positions.length/3,u+=t.geo.indices.length;let d=new Float32Array(c*3),f=new Float32Array(c*3),p=new Float32Array(c*2),m=new Float32Array(c),h=c<=65535?new Uint16Array(u):new Uint32Array(u),g=0,_=0;for(let t of e){let e=t.geo.positions.length/3,n=t.geo.indices.length;d.set(t.geo.positions,g*3),f.set(t.geo.normals,g*3),p.set(t.geo.uvs,g*2);for(let n=0;n<e;n++)m[g+n]=t.partId;for(let e=0;e<n;e++)h[_+e]=t.geo.indices[e]+g;g+=e,_+=n}let v=new t.BufferGeometry;return v.setAttribute(`position`,new t.BufferAttribute(d,3)),v.setAttribute(`normal`,new t.BufferAttribute(f,3)),v.setAttribute(`uv`,new t.BufferAttribute(p,2)),v.setAttribute(`aPartId`,new t.BufferAttribute(m,1)),v.setIndex(new t.BufferAttribute(h,1)),v}function D(){let e=[],n={},r=de({tailX:-1.04,tipX:1.19,sides:18,ridgePow:1.4,rings:[{x:-.82,ry:.095,rz:.082,ridgeAmp:.12,ridgeCount:4,twist:0},{x:-.44,ry:.175,rz:.145,ridgeAmp:.14,ridgeCount:4,twist:.35},{x:-.02,ry:.19,rz:.155,ridgeAmp:.15,ridgeCount:4,twist:.7},{x:.42,ry:.145,rz:.118,ridgeAmp:.12,ridgeCount:4,twist:1.05},{x:.82,ry:.092,rz:.075,ridgeAmp:.08,ridgeCount:4,twist:1.4},{x:1.06,ry:.04,rz:.032,ridgeAmp:.04,ridgeCount:4,twist:1.75}]});e.push({geo:r,partId:0,key:`sheath`}),e.push({geo:(()=>{let e=[],t=[],n=[],r=[];for(let r=0;r<=8;r++){let i=r/8,a=-.22+i*.44,o=.18+(1-i)**1.6*.36;for(let r=0;r<=32;r++){let s=r/32,c=s*Math.PI*2,l=Math.cos(c),u=Math.sin(c);e.push(a,l*o,u*o),t.push(.42,l*.9,u*.9),n.push(s,i)}}for(let e=0;e<8;e++)for(let t=0;t<32;t++){let n=e*33+t,i=n+33;r.push(n,i,n+1,n+1,i,i+1)}for(let i=0;i<2;i++){let a=e.length/3,o=i===0?.12:.28,s=i===0?.6:.84,c=i===0?0:-.14;for(let r=0;r<=36;r++){let i=r/36,a=i*Math.PI*2,l=Math.cos(a),u=Math.sin(a);e.push(c,l*o,u*o),t.push(1,0,0),n.push(i,.05),e.push(c,l*s,u*s),t.push(1,0,0),n.push(i,.95)}for(let e=0;e<36;e++){let t=a+e*2;r.push(t,t+1,t+2,t+1,t+3,t+2)}}return{positions:new Float32Array(e),normals:new Float32Array(t),uvs:new Float32Array(n),indices:E(r,e.length/3)}})(),partId:4,key:`forgeCollar`});let i=({hMin:e,hMax:t,rWaist:n,rRootFlare:r,rTopFlare:i,segU:a,segV:o,twistTotal:s})=>{let c=[],l=[],u=[],d=[];for(let d=0;d<=o;d++){let f=d/o,p=e+f*(t-e),m=n+r*(1-f)**2.8+i*f**1.85,h=f*s;for(let e=0;e<=a;e++){let t=e/a,n=t*Math.PI*2+h,r=Math.cos(n),i=Math.sin(n);c.push(r*m,p,i*m),l.push(r,.14*(f-.35),i),u.push(t,f)}}let f=a+1;for(let e=0;e<o;e++)for(let t=0;t<a;t++){let n=e*f+t,r=n+f;d.push(n,r,n+1,n+1,r,r+1)}let p=new Float32Array(l);for(let e=0;e<p.length;e+=3){let t=Math.hypot(p[e],p[e+1],p[e+2])||1;p[e]/=t,p[e+1]/=t,p[e+2]/=t}return{positions:new Float32Array(c),normals:p,uvs:new Float32Array(u),indices:E(d,c.length/3)}};e.push({geo:i({hMin:.02,hMax:3.15,rWaist:.3,rRootFlare:.56,rTopFlare:.92,segU:24,segV:12,twistTotal:3.1}),partId:1,key:`vortexInner`}),e.push({geo:i({hMin:.02,hMax:2.45,rWaist:.58,rRootFlare:.85,rTopFlare:1.24,segU:24,segV:10,twistTotal:-2.6}),partId:2,key:`vortexOuter`}),e.push({geo:i({hMin:.02,hMax:1.18,rWaist:.72,rRootFlare:.22,rTopFlare:.34,segU:28,segV:8,twistTotal:.85}),partId:3,key:`blastCrown`});let a=0,o=0;for(let t of e)a+=t.geo.positions.length/3,o+=t.geo.indices.length;let s=new Float32Array(a*3),c=new Float32Array(a*3),l=new Float32Array(a*2),u=new Float32Array(a),d=a<=65535?new Uint16Array(o):new Uint32Array(o),f=0,p=0;for(let t of e){let e=t.geo.positions.length/3,r=t.geo.indices.length;n[t.key]={start:p,count:r},s.set(t.geo.positions,f*3),c.set(t.geo.normals,f*3),l.set(t.geo.uvs,f*2);for(let n=0;n<e;n++)u[f+n]=t.partId;for(let e=0;e<r;e++)d[p+e]=t.geo.indices[e]+f;f+=e,p+=r}let m=new t.BufferGeometry;return m.setAttribute(`position`,new t.BufferAttribute(s,3)),m.setAttribute(`normal`,new t.BufferAttribute(c,3)),m.setAttribute(`uv`,new t.BufferAttribute(l,2)),m.setAttribute(`aPartId`,new t.BufferAttribute(u,1)),m.setIndex(new t.BufferAttribute(d,1)),n.empVortex={start:n.vortexInner.start,count:n.vortexInner.count+n.vortexOuter.count+n.blastCrown.count},m.userData.ranges=n,m}function O(){let e=2.85,n=new Float32Array([-2.85,.016,-2.85,e,.016,-2.85,e,.016,e,-2.85,.016,e]),r=new Float32Array([0,0,1,0,1,1,0,1]),i=[0,2,1,0,3,2],a=new t.BufferGeometry;return a.setAttribute(`position`,new t.BufferAttribute(n,3)),a.setAttribute(`uv`,new t.BufferAttribute(r,2)),a.setIndex(i),a}function nt(e,n){let r=b(n^0x62c01f93),i=e.vaporCount,a=new t.InstancedBufferGeometry;a.setAttribute(`position`,new t.BufferAttribute(new Float32Array([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0]),3)),a.setAttribute(`uv`,new t.BufferAttribute(new Float32Array([0,0,1,0,1,1,0,1]),2)),a.setIndex([0,1,2,0,2,3]);let o=new Float32Array(i*4),s=new Float32Array(i*4),c=new Float32Array(i*4),l=Math.max(8,Math.floor(i*.34)),u=i-l;for(let e=0;e<i;e++){let t=e*4;if(e<u){let n=e/Math.max(1,u)*Math.PI*2+(r()-.5)*.45,i=.24+r()*.96,a=1+r()*1.65;o[t]=Math.cos(n)*i,o[t+1]=.22+r()*.82,o[t+2]=Math.sin(n)*i,o[t+3]=.01+r()*.14,s[t]=Math.cos(n)*a,s[t+1]=.45+r()*.92,s[t+2]=Math.sin(n)*a,s[t+3]=.78+r()*.52,c[t]=.85+r()*.72,c[t+1]=r()*Math.PI*2,c[t+2]=(r()-.5)*1.6,c[t+3]=1}else{let n=e-u,i=r()*Math.PI*2;o[t]=Math.cos(i)*(.14+r()*.24),o[t+1]=Math.sin(i)*(.14+r()*.24),o[t+2]=0,o[t+3]=n/l,s[t]=-.6-r()*.8,s[t+1]=Math.cos(i)*(.35+r()*.45),s[t+2]=Math.sin(i)*(.35+r()*.45),s[t+3]=.34+r()*.2,c[t]=.48+r()*.34,c[t+1]=r()*Math.PI*2,c[t+2]=(r()-.5)*2.2,c[t+3]=0}}return a.setAttribute(`aSpawn`,new t.InstancedBufferAttribute(o,4)),a.setAttribute(`aMotion`,new t.InstancedBufferAttribute(s,4)),a.setAttribute(`aVisual`,new t.InstancedBufferAttribute(c,4)),a.instanceCount=i,a.userData.phaseCounts={impactOnly:u,all:i},a}function rt(e,n){let r=b(n^998372394),i=e.sparkCount,a=de({tailX:-.34,tipX:.34,sides:4,rings:[{x:0,ry:.011,rz:.011}]}),o=new t.InstancedBufferGeometry;o.setAttribute(`position`,new t.BufferAttribute(a.positions,3)),o.setAttribute(`normal`,new t.BufferAttribute(a.normals,3)),o.setAttribute(`uv`,new t.BufferAttribute(a.uvs,2)),o.setIndex(new t.BufferAttribute(a.indices,1));let s=new Float32Array(i*4),c=new Float32Array(i*4),l=new Float32Array(i*4),u=Math.floor(i*.14),d=Math.floor(i*.14),f=Math.floor(i*.24),p=i-u-d-f;for(let e=0;e<i;e++){let t=e*4;if(e<p){let e=r()*Math.PI*2,n=-.32+r()*1.45,i=4.8+r()*8.6;s[t]=(r()-.5)*.32,s[t+1]=.16+r()*.72,s[t+2]=(r()-.5)*.32,s[t+3]=r()*.08,c[t]=Math.cos(e)*Math.cos(n)*i,c[t+1]=Math.sin(n)*i+1.4,c[t+2]=Math.sin(e)*Math.cos(n)*i,c[t+3]=.36+r()*.56,l[t]=.38+r()*.42,l[t+1]=r(),l[t+2]=r(),l[t+3]=3}else if(e<p+f){let n=e-p,i=r()*Math.PI*2,a=1.4+r()*2.6;s[t]=Math.cos(i)*.18,s[t+1]=Math.sin(i)*.18,s[t+2]=(r()-.5)*.35,s[t+3]=n/Math.max(1,f),c[t]=-2.4-r()*3.6,c[t+1]=Math.cos(i)*a,c[t+2]=Math.sin(i)*a,c[t+3]=.24+r()*.18,l[t]=.3+r()*.3,l[t+1]=r(),l[t+2]=r(),l[t+3]=2}else if(e<p+f+d){let e=r()*Math.PI*2,n=.35+r()*.85,i=4.2+r()*5.8;s[t]=.3,s[t+1]=Math.cos(e)*.18,s[t+2]=Math.sin(e)*.18,s[t+3]=r()*.03,c[t]=i*(r()<.65?.8:-.7),c[t+1]=Math.cos(e)*i*n,c[t+2]=Math.sin(e)*i*n,c[t+3]=.22+r()*.2,l[t]=.34+r()*.32,l[t+1]=r(),l[t+2]=r(),l[t+3]=1}else{let n=(e-(p+f+d))/Math.max(1,u),i=r()*Math.PI*2,a=1.8+r()*3.2;s[t]=-.85+n*1.9,s[t+1]=Math.cos(i)*.16,s[t+2]=Math.sin(i)*.16,s[t+3]=.05+n*.88,c[t]=-.9-r()*1.8,c[t+1]=Math.cos(i)*a,c[t+2]=Math.sin(i)*a,c[t+3]=.18+r()*.16,l[t]=.28+r()*.26,l[t+1]=r(),l[t+2]=r(),l[t+3]=0}}return o.setAttribute(`aSpawn`,new t.InstancedBufferAttribute(s,4)),o.setAttribute(`aMotion`,new t.InstancedBufferAttribute(c,4)),o.setAttribute(`aVisual`,new t.InstancedBufferAttribute(l,4)),o.instanceCount=i,o.userData.phaseCounts={impactOnly:p,impactFlight:p+f,all:i},o}function it(){let e=[],n=[],r=[],i=[],a=[],o={},s=a.length;for(let t=0;t<3;t++){let o=e.length/3,s=t*.024,c=.88+t*.16,l=.58+t*.14,u=.22+t*.025;for(let a=0;a<=40;a++){let o=a/40;for(let a=0;a<2;a++)e.push(o,a,0),n.push(o,a),r.push(0,t,s,c),i.push(l,u,t*1.9,0)}for(let e=0;e<40;e++){let t=o+e*2;a.push(t,t+1,t+2,t+1,t+3,t+2)}}o.launchRings={start:s,count:a.length-s},s=a.length;for(let t=0;t<2;t++){let o=e.length/3;for(let a=0;a<=10;a++){let o=a/10;for(let a=0;a<=28;a++){let s=a/28;e.push(o,s,t),n.push(o,s),r.push(1,t,0,0),i.push(0,0,0,0)}}for(let e=0;e<10;e++)for(let t=0;t<28;t++){let n=o+e*29+t,r=n+29;a.push(n,r,n+1,n+1,r,r+1)}}o.machCone={start:s,count:a.length-s};let c=new t.BufferGeometry;return c.setAttribute(`position`,new t.BufferAttribute(new Float32Array(e),3)),c.setAttribute(`uv`,new t.BufferAttribute(new Float32Array(n),2)),c.setAttribute(`aMetaA`,new t.BufferAttribute(new Float32Array(r),4)),c.setAttribute(`aMetaB`,new t.BufferAttribute(new Float32Array(i),4)),c.setIndex(a),c.userData.ranges=o,c}function at(e,n){let r=b(n^0x45c8a21f),i=[],a=[],o=[],s=[],c=[],l=[],u={},d=(e,t,n,r,u,d,f,p,m,h,g,_,v)=>{let y=i.length/3;for(let l=0;l<=e;l++){let y=l/e;for(let e=0;e<2;e++)i.push(y,e*2-1,0),a.push(y,e),o.push(t,n,r,u),s.push(d,f,p,m),c.push(h,g,_,v)}for(let t=0;t<e;t++){let e=y+t*2;l.push(e,e+1,e+2,e+1,e+3,e+2)}},f=l.length,p=[];for(let t=0;t<20;t++)if(t<8){let n=t/8*Math.PI*2+(r()-.5)*.25,i=.82+r()*.36,a=(r()-.5)*1.45,o=t%2==0?.112:.082,s=.24+r()*.08;p.push({ang:n,startR:i,xOff:a,jitter:s,mode:0}),d(e.chargeSegs,0,t,n,i,a,o,s,t,0,0,+(t%3==0),0)}else if(t<14){let n=t-8,i=n/6*Math.PI*2+.35,a=.6+n%2*.18,o=-.72+n%3*.72,s=.2+r()*.07;p.push({ang:i,startR:a,xOff:o,jitter:s,mode:1}),d(e.chargeSegs,0,t,i,a,o,.095,s,t,1,0,n%2==0?.85:.2,0)}else{let n=t-14,r=p[n],i=.3+n%3*.18,a=r.ang+(n%2==0?.62:-.62);d(Math.max(8,Math.floor(e.chargeSegs*.65)),0,t,r.ang,r.startR,r.xOff,.056,r.jitter,n,2,i,a,1)}u.chargeSnapArcs={start:f,count:l.length-f},f=l.length;for(let t=0;t<6;t++){let n=t/6*Math.PI*2,i=1.02+t%2*.28,a=t%2==0?1:-1,o=t%2==0?.105:.078,s=.19+r()*.06;d(e.chargeSegs,1,t,n,i,a,o,s,t,t%2==0?.85:.25,0,0,0)}u.chargeSpiralWhips={start:f,count:l.length-f},f=l.length;let m=[];for(let t=0;t<16;t++)if(t<6){let n=t/6*Math.PI*2+.15,i=.15+t%2*.09,a=2.05+r()*.62,o=t<2?.095:.068,s=.16+r()*.05;m.push({ang:n,rad:i,len:a,jitter:s}),d(e.dartArcSegs,2,t,n,i,a,o,s,t,0,0,+(t%3==0),0)}else if(t<11){let n=t-6,i=n/5*Math.PI*2+.38,a=.42+r()*.24,o=2.35+r()*.68,s=.21+r()*.06;m.push({ang:i,rad:a,len:o,jitter:s}),d(e.dartArcSegs,2,t,i,a,o,.078,s,t,1,0,n%2==0?.9:0,0)}else{let n=6+(t-11),r=m[n],i=.32+(t-11)%3*.16,a=r.ang+(t%2==0?.62:-.62);d(Math.max(8,Math.floor(e.dartArcSegs*.65)),2,t,r.ang,r.rad,r.len,.048,r.jitter,n,2,i,a,1)}u.dartBodyLightning={start:f,count:l.length-f},f=l.length;let h=[];for(let t=0;t<10;t++)if(t<6){let n=t/6*Math.PI*2+.25,i=.62+t%3*.2,a=-.35+t*.22,o=1.15+t%2*.55,s=t<2?.095:.068,c=.22+r()*.06;h.push({az:n,reachR:i,xLag:a,xSweep:o,jitter:c}),d(e.crownSegs,3,t,n,i,a,o,s,c,t,0,0,t%2==0?.85:.1)}else{let n=t-6,r=h[n],i=.34+n%2*.22,a=r.az+(n%2==0?.72:-.72);d(Math.max(8,Math.floor(e.crownSegs*.65)),3,t,r.az,r.reachR,r.xLag,r.xSweep,.046,r.jitter,n,1,i,a)}u.airborneCrownArcs={start:f,count:l.length-f},f=l.length;let g=[{phase:0,dir:1,rad:.2,width:.13,len:5.4,accent:0},{phase:Math.PI*.5,dir:-1,rad:.28,width:.108,len:6,accent:.85},{phase:Math.PI,dir:1.15,rad:.16,width:.1,len:4.8,accent:.35},{phase:Math.PI*1.5,dir:-1.2,rad:.24,width:.088,len:5.2,accent:.65}];for(let t=0;t<g.length;t++){let n=g[t];d(e.ribbonSegs,4,t,n.phase,n.dir,n.rad,n.width,n.len,0,n.accent,0,0,0)}u.helicalPlasmaStreams={start:f,count:l.length-f},f=l.length;let _=[];for(let t=0;t<12;t++)if(t<7){let n=t/7*Math.PI*2+.18,i=.16+t%3*.08,a=4.6+t%3*.72,o=t<2?.102:.072,s=.24+r()*.07;_.push({ang:n,rad:i,trailLen:a,jitter:s}),d(e.wakeArcSegs,5,t,n,i,a,o,s,t,0,0,+(t%3==0),0)}else{let n=t-7,r=_[n],i=.24+n*.13,a=r.ang+(n%2==0?.68:-.68);d(Math.max(8,Math.floor(e.wakeArcSegs*.65)),5,t,r.ang,r.rad,r.trailLen,.048,r.jitter,n,1,i,a,1)}u.wakeForkedLightning={start:f,count:l.length-f},f=l.length;for(let e=0;e<5;e++){let t=e/5,n=.34+e%2*.11;for(let r=0;r<3;r++)d(12,6,e*3+r,t,0,n,.22,r/3*Math.PI*2+e*.92,e,r,(e+r)%2==0?.8:.22,0,0)}u.hypersonicShockArcs={start:f,count:l.length-f},f=l.length;let v=[];for(let t=0;t<16;t++)if(t===0)d(e.skyBoltSegs,7,t,0,0,1,.34,.88,.48,0,0,.2,0);else if(t<3){let n=t-1,r=n*Math.PI+.52,i=.68+n*.32,a=.96+n*.05;d(e.skyBoltSegs,7,t,r,i,a,.17,.78+n*.08,.38,1,0,n===1?.85:0,0)}else if(t<11){let n=t-3,i=n*2.39996323%(Math.PI*2)+.3,a=1.65+r()*1.45,o=.16+n/8*.58,s=n%2==0?.118:.082,c=.68+r()*.22,l=.32+r()*.1,u=+(n<5);v.push({az:i,reachR:a,uAttach:o,life:c,jitter:l,hitsGround:u,id:t}),d(Math.max(14,Math.floor(e.skyBoltSegs*.62)),7,t,i,a,o,s,c,l,2,u,n%2==0?.82:0,0)}else{let e=t-11,n=v[e],r=n.az+(e%2==0?.66:-.68);d(10,7,t,n.az,n.reachR,n.uAttach,.056,n.life,n.jitter,3,n.hitsGround,r,n.id)}u.orbitalSkyThunderbolts={start:f,count:l.length-f},f=l.length;for(let e=0;e<32;e++){let t=e*2.39996323,n=-.25+(e+.5)/32*1.22,i=e%3==0,a=i?2.35+r()*.95:1.25+r()*.75,o=i?.1:.058,s=i?3.2+r()*1.2:2+r()*1,c=i?.17+r()*.04:.12+r()*.04;d(10,8,e,t,n,a,o,s,c,e%2==0?.72:0,.22+r()*.09,0,0)}u.impactNeedleBurst={start:f,count:l.length-f},f=l.length;for(let e=0;e<10;e++){let t=e/10*Math.PI*2+.24,n=.76+e%5*.044,r=1.85+e%3*.36,i=.36+e%5*.42,a=e%2==0?1:-1,o=.68+e%3*.08,s=e%2==0?.82:.2;d(18,9,e,t,n,r,i,a,o,s,0,0,0)}u.empShockTendrils={start:f,count:l.length-f},f=l.length;let y=[],x=[];for(let t=0;t<24;t++)if(t<5){let n=t/5*Math.PI*2+.45,i=1.95+r()*.95,a=1.95+r()*1.15,o=t%2==0?.125:.09,s=.76+r()*.22,c=.3+r()*.09;y.push({az:n,reachR:i,archH:a,life:s,jitter:c}),d(e.cageSegs,10,t,n,i,a,o,s,c,0,0,t%2==0?.85:0,t)}else if(t<10){let n=t-5,r=y[n],i=.3+n%3*.16,a=r.az+(n%2==0?.64:-.64);d(Math.max(10,Math.floor(e.cageSegs*.65)),10,t,r.az,r.reachR,r.archH,.062,r.life,r.jitter,1,i,a,n)}else if(t<15){let n=t-10,i=n/5*Math.PI*2+.22,a=2.15+r()*.88,o=.42+r()*.3,s=n%2==0?.112:.08,c=.88+r()*.22,l=.24+r()*.07;x.push({az:i,reachR:a,archH:o,life:c,jitter:l}),d(e.cageSegs,10,t,i,a,o,s,c,l,2,0,n%2==0?.82:0,n)}else if(t<20){let n=t-15,r=x[n],i=.34+n%2*.2,a=r.az+(n%2==0?.58:-.58);d(Math.max(10,Math.floor(e.cageSegs*.65)),10,t,r.az,r.reachR,r.archH,.056,r.life,r.jitter,3,i,a,n)}else{let n=t-20,i=n/4*Math.PI*2+.4,a=1.65+r()*.85,o=.44+r()*.36,s=.62+n*.14,c=.22+r()*.06;d(Math.max(10,Math.floor(e.cageSegs*.7)),10,t,i,a,o,.082,s,c,5,0,n%2==0?.85:0,n)}u.stormForkedCage={start:f,count:l.length-f};let S=new t.BufferGeometry;return S.setAttribute(`position`,new t.BufferAttribute(new Float32Array(i),3)),S.setAttribute(`uv`,new t.BufferAttribute(new Float32Array(a),2)),S.setAttribute(`aMetaA`,new t.BufferAttribute(new Float32Array(o),4)),S.setAttribute(`aMetaB`,new t.BufferAttribute(new Float32Array(s),4)),S.setAttribute(`aMetaC`,new t.BufferAttribute(new Float32Array(c),4)),S.setIndex(l),S.userData.ranges=u,S}function ot(e,n){let r=b(n^434480253),i=e.dustCount,a=13+i,o=new t.InstancedBufferGeometry;o.setAttribute(`position`,new t.BufferAttribute(new Float32Array([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0]),3)),o.setAttribute(`uv`,new t.BufferAttribute(new Float32Array([0,0,1,0,1,1,0,1]),2)),o.setIndex([0,1,2,0,2,3]);let s=new Float32Array(a*4),c=new Float32Array(a*4),l=new Float32Array(a*4),u=(e,t,n,r,i,a,o,u,d,f,p,m,h)=>{let g=e*4;s[g]=t,s[g+1]=n,s[g+2]=r,s[g+3]=i,c[g]=a,c[g+1]=o,c[g+2]=u,c[g+3]=d,l[g]=f,l[g+1]=p,l[g+2]=m,l[g+3]=h};u(0,0,0,0,0,0,0,0,.34,2.5,0,0,0),u(1,0,0,0,.14,0,0,0,.62,2,1,.4,0),u(2,.25,0,0,.68,0,0,0,.34,3.2,2,0,0),u(3,.3,0,0,0,0,0,0,.2,3.1,3,.2,0),u(4,.88,0,0,0,0,0,0,1,1.65,2,0,1),u(5,.02,0,0,0,0,0,0,1,2.1,2.5,0,1),u(6,-.82,0,0,0,0,0,0,1,1.45,3,0,1),u(7,0,0,0,0,0,0,0,.28,4.4,5,0,1),u(8,0,.14,0,0,0,0,0,.24,3.8,5.5,.6,1),u(9,0,.18,0,0,0,0,0,.92,3.2,6,0,1),u(10,0,1.55,0,0,0,0,0,.92,3.6,7,0,1),u(11,0,3.8,0,0,0,0,0,.88,3.2,7,0,1),u(12,0,0,0,0,0,0,0,.22,5.2,8,0,1);let d=Math.round(i*.46),f=Math.round(i*.32);for(let e=0;e<i;e++){let t=13+e;if(e<d){let e=r()*Math.PI*2,n=.18+r()*2.45;u(t,Math.cos(e)*n,.1+r()*1.45,Math.sin(e)*n,r()*.34,Math.cos(e)*(.35+r()*.85),.38+r()*.85,Math.sin(e)*(.35+r()*.85),.72+r()*.58,.11+r()*.15,2,r()*6.28,2)}else if(e<d+f){let n=e-d,i=r()*Math.PI*2,a=.16+r()*.58;u(t,Math.cos(i)*a,Math.sin(i)*a,(r()-.5)*.3,n/Math.max(1,f),-1.2-r()*1.4,Math.cos(i)*.55,Math.sin(i)*.55,.28+r()*.26,.1+r()*.13,1,r()*6.28,2)}else{let e=r()*Math.PI*2,n=.55+r()*.72;u(t,(r()-.5)*1.25,Math.cos(e)*n,Math.sin(e)*n,r()*.55,(r()-.5)*.4,-Math.cos(e)*1.5,-Math.sin(e)*1.5,.3+r()*.24,.11+r()*.12,0,r()*6.28,2)}}return o.setAttribute(`aSpawn`,new t.InstancedBufferAttribute(s,4)),o.setAttribute(`aMotion`,new t.InstancedBufferAttribute(c,4)),o.setAttribute(`aVisual`,new t.InstancedBufferAttribute(l,4)),o.instanceCount=a,o.userData.phaseCounts={impactOnly:13+d,impactFlight:13+d+f,all:a},o}let st=new Map;function ct(e,n){let r=`${e}:${n}`,i=st.get(r);if(!i){let a=v[n],o={castAccelerator:et(),dartSolidAssembly:tt(),plasmaSheathAndVortex:D(),impactSurface:O(),ozoneVapor:nt(a,e),ballisticSparks:rt(a,e),shockCones:it(),realLightningMega:at(a,e),additiveBillboards:ot(a,e)};for(let[e,n]of Object.entries(o))n.boundingSphere=e===`castAccelerator`?new t.Sphere(new t.Vector3(0,0,0),2.4):e===`dartSolidAssembly`?new t.Sphere(new t.Vector3(0,0,0),1.6):e===`impactSurface`?new t.Sphere(new t.Vector3(0,0,0),8.5):new t.Sphere(new t.Vector3(0,1.5,0),220);i={key:r,refs:0,profile:a,geos:o},st.set(r,i)}return i.refs++,i}function lt(e,t=!0){if(e&&(e.refs=Math.max(0,e.refs-1),!t&&e.refs<=0)){for(let t of Object.values(e.geos))t.dispose();st.delete(e.key)}}function ut(e){let n=new t.BufferGeometry;for(let[t,r]of Object.entries(e.attributes))n.setAttribute(t,r);return n.setIndex(e.index),n.userData.ranges=e.userData.ranges,n.boundingSphere=e.boundingSphere?e.boundingSphere.clone():new t.Sphere(new t.Vector3(0,1.5,0),220),n}function dt(e){let n=new t.InstancedBufferGeometry;for(let[t,r]of Object.entries(e.attributes))n.setAttribute(t,r);return n.setIndex(e.index),n.instanceCount=e.instanceCount,n.userData.phaseCounts=e.userData.phaseCounts,n.boundingSphere=new t.Sphere(new t.Vector3(0,1.5,0),220),n}function en(e){if(e){for(let t of Object.keys(e.attributes))e.deleteAttribute(t);e.setIndex(null),e.dispose()}}let k=`
const float PI = 3.14159265359;
const float TAU = 6.28318530718;

float safePow(float b, float e) {
  return pow(max(b, 0.0001), e);
}

float gauss1(float d) {
  return exp(-d * d);
}

mat2 rot2(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec3 plasmaTone(vec3 c) {
  vec3 x = max(c, vec3(0.0));
  return clamp((x * (vec3(1.0) + x * 0.24)) / (vec3(1.0) + x * 0.50), 0.0, 1.0);
}

void chordBasis(vec3 chordDir, out vec3 b1, out vec3 b2) {
  float cLen = length(chordDir);
  vec3 D = cLen > 0.0001 ? (chordDir / cLen) : vec3(0.0, 1.0, 0.0);
  vec3 refA = abs(D.y) > 0.85 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
  b1 = normalize(cross(D, refA));
  b2 = normalize(cross(D, b1));
}
`,A=`
vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy) * 2.0 - 1.0;
}

vec2 steppedOctave2D(float uc, float segCount, float seed, float tick) {
  float sf = uc * segCount;
  float s0 = floor(sf);
  float fr = fract(sf);
  vec2 j0 = hash22(vec2(s0 + seed * 31.1, tick));
  vec2 j1 = hash22(vec2(s0 + 1.0 + seed * 31.1, tick));
  return mix(j0, j1, fr);
}

// TRUE 3-OCTAVE FRACTAL DIELECTRIC BREAKDOWN LIGHTNING DISPLACEMENT (with precomputed basis fast-path!)
vec3 evalFractalBasis(float u, vec3 b1, vec3 b2, float sTot, float macroSegs, float mesoSegs, float microSegs, float tick, float amp, float endMode) {
  float uc = clamp(u, 0.0, 1.0);
  vec2 kMacro = steppedOctave2D(uc, macroSegs, sTot + 1.7, tick);
  vec2 kMeso  = steppedOctave2D(uc, mesoSegs,  sTot + 19.3, tick);
  vec2 kMicro = steppedOctave2D(uc, microSegs, sTot + 47.9, tick);
  vec2 k = kMacro * 0.60 + kMeso * 0.30 + kMicro * 0.14;
  float env = endMode < 0.5 ? safePow(sin(uc * PI), 0.72) : (smoothstep(0.0, 0.12, uc) * (0.58 + 0.56 * uc));
  return (b1 * k.x + b2 * k.y) * (amp * env);
}

vec3 fractalLightningOffset(float u, vec3 chordDir, float seed, float mesoSegs, float hz, float amp, float endMode, float tNow, float fRate, float castSeed) {
  vec3 b1, b2;
  chordBasis(chordDir, b1, b2);
  float rate = max(0.25, fRate);
  float tick = floor(tNow * hz * rate + (seed + castSeed) * 13.7);
  float sTot = seed + castSeed * 0.37;
  float macroSegs = max(3.0, floor(mesoSegs * 0.36));
  float microSegs = min(28.0, floor(mesoSegs * 1.75));
  return evalFractalBasis(u, b1, b2, sTot, macroSegs, mesoSegs, microSegs, tick, amp, endMode);
}

float evalPlasmaPinch(float u, float seed, float tick) {
  float sf = clamp(u, 0.0, 1.0) * 6.5;
  float s0 = floor(sf);
  float fr = fract(sf);
  float v0 = hash21(vec2(s0 + seed * 17.3, tick));
  float v1 = hash21(vec2(s0 + 1.0 + seed * 17.3, tick));
  return 0.44 + 0.84 * safePow(mix(v0, v1, fr), 1.35);
}
`,j=`
float evalForgeFrontX(float chargeFrac) {
  float f = clamp((chargeFrac - 0.14) / 0.58, 0.0, 1.0);
  float ease = 1.0 - safePow(1.0 - f, 1.85);
  return -1.06 + ease * 2.28;
}
`,M=`
float evalReturnStroke(float dt) {
  float s0 = exp(-max(0.0, dt) * 20.0);
  float s1 = exp(-abs(dt - 0.09) * 34.0) * 0.78 * step(0.06, dt);
  float s2 = exp(-abs(dt - 0.21) * 28.0) * 0.62 * step(0.17, dt);
  return 1.0 + s0 * 1.15 + s1 + s2;
}
`,N=`
vec3 evalElectricStopStrobe(float stopFade, float tNow, float rate, float seed, float spatialId) {
  if (stopFade >= 0.995) return vec3(1.0, 1.0, 1.0);
  if (stopFade <= 0.008) return vec3(0.0, 0.0, 1.0);
  float dieP = clamp(1.0 - stopFade, 0.0, 1.0);
  float r = max(0.35, rate);
  float gPhase = dieP * (10.5 + dieP * 5.5) * r + tNow * 3.0 * r;
  float gTick = floor(gPhase + seed * 7.3);
  float lTick = floor(gPhase * 1.35 + seed * 13.1 + spatialId * 4.9);
  float rG = hash21(vec2(gTick, seed * 3.1 + 19.7));
  float rL = hash21(vec2(lTick, spatialId * 9.3 + seed * 5.9));
  float altBias = mod(gTick, 2.0) < 0.5 ? 0.14 : -0.14;
  float dutyG = clamp(mix(0.76, 0.16, safePow(dieP, 0.88)) + altBias, 0.0, 0.92) * smoothstep(0.0, 0.06, stopFade);
  float dutyL = clamp(mix(0.86, 0.18, safePow(dieP, 0.82)), 0.0, 0.95) * smoothstep(0.0, 0.05, stopFade);
  float gOn = step(1.0 - dutyG, rG);
  float lOn = step(1.0 - dutyL, rL);
  float strandGate = max(gOn * (0.45 + 0.55 * lOn), (1.0 - gOn) * step(0.86, rL) * smoothstep(0.0, 0.25, stopFade));
  float surge = 1.0 + (0.34 + 0.46 * dieP) * (0.45 + 0.55 * step(0.45, rL)) * gOn;
  return vec3(gOn, strandGate, surge);
}
`,P=`
uniform vec4 uTrailPts[16];
uniform float uTrailLen;

vec3 sampleTrailPos(float uNorm, out vec3 tang) {
  float f = clamp(uNorm, 0.0, 1.0) * 15.0;
  int i0 = int(floor(f));
  int i1 = i0 < 15 ? (i0 + 1) : 15;
  float fr = fract(f);
  vec3 p0 = uTrailPts[i0].xyz;
  vec3 p1 = uTrailPts[i1].xyz;
  vec3 delta = i0 < 15 ? (p1 - p0) : (p0 - uTrailPts[14].xyz);
  float dLen = length(delta);
  tang = dLen > 0.0001 ? (delta / dLen) : vec3(-1.0, 0.0, 0.0);
  return mix(p0, p1, fr);
}
`,tn=`
uniform float uVisualTime;
uniform float uSeedOffset;
uniform float uChargeFrac;
uniform float uLaunchAge;
uniform float uStopFade;
uniform float uArcChaos;
uniform float uFlickerRate;
attribute float aPartId;
attribute vec4 aMeta;

varying vec2 vUv;
varying float vPartId;
varying float vFade;
varying float vChargeP;
varying float vSnapFlash;

${k}
${A}
${j}
${N}

void main() {
  vUv = uv;
  vPartId = aPartId;

  float postCut = uLaunchAge < 0.0 ? 1.0 : (1.0 - smoothstep(0.01, 0.19, uLaunchAge));
  float rate = max(0.25, uFlickerRate);
  vec3 stopStrobe = evalElectricStopStrobe(uStopFade, uVisualTime, rate, uSeedOffset, aPartId * 2.3 + aMeta.x);
  if (postCut <= 0.002 || stopStrobe.y <= 0.002) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  float chargeP = clamp(uChargeFrac, 0.0, 1.0);
  vChargeP = chargeP;
  float launchP = uLaunchAge < 0.0 ? 0.0 : clamp(uLaunchAge / 0.19, 0.0, 1.0);
  float compressP = smoothstep(0.68, 0.98, chargeP);
  float stopChaos = 1.0 + 0.65 * (1.0 - uStopFade);
  vec3 pos = position;

  if (aPartId < 2.5) {
    // Crisp staggered concentric plasma emitter snap-lock across 0.00..0.32 of charge (ZERO detached right-side fragments!)
    float stageDelay = aPartId * 0.06;
    float lockP = clamp((chargeP - stageDelay) / 0.22, 0.0, 1.0);
    if (lockP <= 0.002) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    float snapEase = 1.0 - safePow(1.0 - lockP, 3.2);
    float overshoot = sin(lockP * PI) * (1.0 - lockP) * 0.20;
    float spinDir = mod(aPartId, 2.0) < 0.5 ? 1.0 : -1.0;

    float lockRot = spinDir * (1.0 - snapEase) * 1.45;
    float forgeSpin = spinDir * (uVisualTime * (2.6 + aPartId * 0.9) + compressP * compressP * 2.4);
    float radialClamp = 1.0 + (1.0 - snapEase) * 0.42 - overshoot * 0.22 - compressP * 0.12 + launchP * 0.65;
    // Tight axial snap around the railgun breech (ZERO detached hovering fragments or backward chest-clip!)
    float axialSlam = (1.0 - snapEase) * (aPartId < 1.5 ? -0.24 : 0.24) - launchP * (0.48 + aPartId * 0.20);

    vec3 arcJitter = fractalLightningOffset(uv.x, vec3(0.0, -sin(aMeta.z), cos(aMeta.z)), aMeta.x * 5.1 + aPartId * 9.3, 8.0, 24.0, 0.032 * uArcChaos * stopChaos, 0.0, uVisualTime, rate, uSeedOffset);
    pos += arcJitter;
    pos.yz = rot2(lockRot + forgeSpin) * (pos.yz * radialClamp);
    pos.x += axialSlam;
    vFade = smoothstep(0.0, 0.20, lockP) * postCut * stopStrobe.y;
    vSnapFlash = exp(-abs(lockP - 0.85) * 12.0) + exp(-abs(chargeP - 0.72) * 14.0) * 0.75 + (1.0 - launchP) * step(0.0, uLaunchAge) + (stopStrobe.z - 1.0);
  } else {
    float railP = clamp((chargeP - 0.06) / 0.24, 0.0, 1.0);
    if (railP <= 0.002) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    float slam = 1.0 - safePow(1.0 - railP, 3.0);
    float forgeX = evalForgeFrontX(chargeP);
    float forgePinch = gauss1((pos.x - forgeX) * 2.1) * smoothstep(0.12, 0.22, chargeP);
    vec3 zap = fractalLightningOffset(uv.x, vec3(1.0, 0.0, 0.0), 33.7 + aMeta.x * 7.3, 12.0, 26.0, (0.115 + 0.055 * compressP) * uArcChaos * stopChaos, 0.0, uVisualTime, rate, uSeedOffset);
    float radFactor = mix(1.62, 1.00, slam) - forgePinch * 0.22 - compressP * 0.16 + launchP * 0.72;
    pos.yz = rot2(uVisualTime * 1.4 + compressP * 1.4) * (pos.yz * radFactor + zap.yz);
    pos.x -= launchP * 0.55;
    vFade = smoothstep(0.0, 0.22, railP) * postCut * stopStrobe.y;
    vSnapFlash = exp(-abs(railP - 0.88) * 12.0) + forgePinch * 0.75 + compressP * 0.65 + (stopStrobe.z - 1.0);
  }

  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`,nn=`
uniform float uVisualTime;
uniform float uSeedOffset;
uniform float uIntensity;
uniform float uGlowIntensity;
uniform float uFlickerRate;
uniform sampler2D uNoiseTex;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorMid;
uniform vec3 uColorDeep;
uniform vec3 uColorAccent;

varying vec2 vUv;
varying float vPartId;
varying float vFade;
varying float vChargeP;
varying float vSnapFlash;

${k}

void main() {
  if (vFade <= 0.005) discard;
  float rate = max(0.25, uFlickerRate);
  float glowScale = clamp(uGlowIntensity, 0.0, 2.0);
  float tick = floor(uVisualTime * 24.0 * rate + vPartId * 5.3 + uSeedOffset);
  float strobe = 0.78 + 0.48 * step(0.40, hash21(vec2(vPartId + 3.1, tick)));
  float accPulse = step(0.52, hash21(vec2(floor(vUv.x * 8.0), tick + vPartId)));

  vec4 n1 = texture2D(uNoiseTex, vec2(vUv.x * 4.8 - uVisualTime * 4.6 + fract(tick * 0.17), vUv.y * 1.5));
  vec4 n2 = texture2D(uNoiseTex, vec2(vUv.x * 9.6 + uVisualTime * 3.2, vUv.y * 2.4 + 0.37));
  float signedCross = vUv.y * 2.0 - 1.0;
  float microWarp = (n1.g - 0.5) * 0.28 + (n2.b - 0.5) * 0.18;
  float d = abs(signedCross + microWarp);
  float edgeSoft = 1.0 - smoothstep(0.76, 1.0, abs(signedCross));

  if (vPartId < 2.5) {
    float endTaper = smoothstep(0.0, 0.18, vUv.x) * (1.0 - smoothstep(0.82, 1.0, vUv.x));
    float filament = exp(-d * d * 30.0);
    float innerGlow = exp(-d * 4.8) * 0.74;
    float outerGlow = exp(-d * 2.1) * 0.36 * glowScale;
    float current = smoothstep(0.28, 0.84, n1.b * 0.65 + n2.g * 0.55);
    float travel = gauss1((fract(vUv.x * 1.8 - uVisualTime * 3.8 + vPartId * 0.31) - 0.5) * 6.5);

    float energy = (filament * (0.78 + 0.42 * current) + innerGlow * (0.62 + 0.55 * current) + outerGlow) * edgeSoft * endTaper;
    float alpha = clamp(energy * vFade * (0.72 + 0.30 * vChargeP) * strobe * (0.45 + 0.55 * glowScale), 0.0, 0.96);
    if (alpha < 0.015) discard;

    vec3 arcHue = mix(uColorPrimary, uColorAccent, clamp(accPulse * 0.65 + travel * 0.35, 0.0, 0.85));
    vec3 col = mix(uColorMid * 1.35, arcHue, clamp(innerGlow * 1.35 + filament + current * 0.55, 0.0, 1.0));
    col = mix(col, uColorCore, clamp(safePow(filament, 1.05) * 0.86 + vSnapFlash * 0.52 + travel * filament * 0.45, 0.0, 0.96));
    col *= uIntensity * (0.96 + 0.26 * vChargeP + 0.34 * vSnapFlash + 0.22 * glowScale);
    gl_FragColor = vec4(plasmaTone(col), alpha);
  } else {
    float endTaper = smoothstep(0.0, 0.14, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x));
    float filament = exp(-d * d * 34.0);
    float innerGlow = exp(-d * 5.2) * 0.68;
    float outerGlow = exp(-d * 2.3) * 0.32 * glowScale;
    float travel = gauss1((fract(vUv.x * 2.4 - uVisualTime * 5.4) - 0.5) * 7.2);
    float crackle = 0.70 + 0.55 * smoothstep(0.32, 0.86, n1.g * 0.65 + n2.b * 0.55);

    float energy = (filament * 0.95 + innerGlow + outerGlow) * crackle * (0.64 + 0.60 * travel) * edgeSoft * endTaper;
    float alpha = clamp(energy * vFade * strobe * (0.45 + 0.55 * glowScale), 0.0, 0.96);
    if (alpha < 0.015) discard;

    vec3 arcHue = mix(uColorPrimary, uColorAccent, clamp(accPulse * 0.62 + travel * 0.35, 0.0, 0.82));
    vec3 col = mix(uColorMid * 1.32, arcHue, clamp(innerGlow * 1.3 + filament + travel * 0.5, 0.0, 1.0));
    col = mix(col, uColorCore, clamp(safePow(filament, 1.05) * 0.86 + travel * 0.55 + vSnapFlash * 0.52, 0.0, 0.96));
    col *= uIntensity * (0.94 + 0.28 * vChargeP + 0.32 * vSnapFlash + 0.20 * glowScale);
    gl_FragColor = vec4(plasmaTone(col), alpha);
  }
}
`,rn=`
uniform float uVisualTime;
uniform float uSeedOffset;
uniform float uChargeFrac;
uniform float uDartVisible;
uniform float uStopFade;
uniform float uArcChaos;
uniform float uFlickerRate;
uniform vec3 uDartLayerMask;
attribute float aPartId;

varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec3 vObjPos;
varying vec2 vUv;
varying float vPartId;
varying float vForgeFrontX;
varying float vStopSurge;

${k}
${A}
${j}
${N}

void main() {
  vUv = uv;
  vPartId = aPartId;
  vObjPos = position;

  float rate = max(0.25, uFlickerRate);
  vec3 stopStrobe = evalElectricStopStrobe(uStopFade, uVisualTime, rate, uSeedOffset, aPartId * 1.7);
  vStopSurge = stopStrobe.z;

  float mask = aPartId < 0.5 ? uDartLayerMask.x : (aPartId < 1.5 ? uDartLayerMask.y : uDartLayerMask.z);
  // High-voltage electric arrow blinks cleanly OFF & ON when stopping/missing!
  if (mask < 0.5 || uDartVisible < 0.5 || stopStrobe.x < 0.5) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  vForgeFrontX = evalForgeFrontX(uChargeFrac);
  vec3 pos = position;
  vec3 norm = normal;
  float overchargeVib = smoothstep(0.68, 0.98, uChargeFrac) * (1.0 - step(0.999, uChargeFrac));
  float stopInstability = (1.0 - uStopFade) * 1.85;
  float vibTick = floor(uVisualTime * 36.0 * rate + uSeedOffset);
  vec2 shudder = hash22(vec2(vibTick, 5.1)) * (0.022 * overchargeVib + 0.030 * stopInstability);

  if (aPartId > 0.1 && aPartId < 0.5) {
    float uSpine = clamp((pos.x + 0.86) / 2.02, 0.0, 1.0);
    vec3 zap = fractalLightningOffset(uSpine, vec3(1.0, 0.0, 0.0), 7.3, 12.0, 28.0, 0.068 * uArcChaos, 0.0, uVisualTime, rate, uSeedOffset);
    pos.yz += zap.yz + shudder;
    float pulse = 0.84 + 0.26 * step(0.42, hash21(vec2(3.1, floor(uVisualTime * 28.0 * rate + uSeedOffset))));
    pos.yz *= pulse;
  } else if (aPartId < 0.5) {
    float roll = uVisualTime * 2.8;
    pos.yz = rot2(roll) * pos.yz + shudder;
    norm.yz = rot2(roll) * norm.yz;
  } else if (aPartId < 1.5) {
    float snapIn = smoothstep(0.14, 0.72, uChargeFrac);
    float orbitSpin = uVisualTime * (9.2 + overchargeVib * 4.0);
    float orbitR = mix(1.95, 1.0, 1.0 - safePow(1.0 - snapIn, 2.5)) + 0.025 * sin(uVisualTime * 28.0);
    pos.yz = rot2(orbitSpin) * (pos.yz * orbitR) + shudder;
    norm.yz = rot2(orbitSpin) * norm.yz;
  } else {
    float finSpin = uVisualTime * 2.8;
    pos.yz = rot2(finSpin) * pos.yz + shudder;
    norm.yz = rot2(finSpin) * norm.yz;
  }

  vec4 wp = modelMatrix * vec4(pos, 1.0);
  vWorldPos = wp.xyz;
  vNormal = normalize(mat3(modelMatrix) * norm);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,an=`
uniform float uVisualTime;
uniform float uSeedOffset;
uniform float uChargeFrac;
uniform float uStopFade;
uniform float uIntensity;
uniform float uGlowIntensity;
uniform float uFlickerRate;
uniform sampler2D uNoiseTex;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorMid;
uniform vec3 uColorDeep;
uniform vec3 uColorAccent;

varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec3 vObjPos;
varying vec2 vUv;
varying float vPartId;
varying float vForgeFrontX;
varying float vStopSurge;

${k}

void main() {
  float isForging = 1.0 - step(0.76, uChargeFrac);
  if (isForging > 0.5 && vPartId < 0.8 && vObjPos.x > vForgeFrontX) discard;
  float forgeSeam = isForging * gauss1((vObjPos.x - vForgeFrontX) * 14.0);

  vec3 N = normalize(vNormal);
  vec3 V = normalize(cameraPosition - vWorldPos);
  float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
  float fresnel = safePow(1.0 - ndv, 2.0);
  float rate = max(0.25, uFlickerRate);
  float tick = floor(uVisualTime * 26.0 * rate + uSeedOffset);

  vec2 nUv = vec2(vUv.x * 3.5 - uVisualTime * 5.2, vUv.y * 2.4 + fract(tick * 0.17));
  vec4 tex = texture2D(uNoiseTex, nUv);

  // Electric short-circuit axial sputter-cutout during ON blinks (tail-to-tip arcing breakup, NOT soft mist!)
  float stopArcBoost = 0.0;
  if (uStopFade < 0.995) {
    float segId = floor((vObjPos.x + 1.15) * 3.6);
    float segRoll = hash21(vec2(segId + uSeedOffset * 5.0, floor(uVisualTime * 28.0 * rate)));
    float tailBias = clamp((vObjPos.x + 1.10) / 2.25, 0.0, 1.0) * 0.26;
    float crackle = tex.g * 0.55 + segRoll * 0.45 + tailBias;
    float thresh = (1.0 - uStopFade) * 0.85;
    if (crackle < thresh) discard;
    stopArcBoost = smoothstep(thresh, thresh + 0.16, crackle) < 0.99 ? 0.65 : 0.0;
  }

  if (vPartId > 0.1 && vPartId < 0.5) {
    float surge = 0.92 + 0.38 * step(0.40, hash21(vec2(9.1, tick)));
    float vein = smoothstep(0.32, 0.86, tex.g * 0.70 + tex.b * 0.50);
    vec3 col = mix(uColorMid * 1.25, uColorPrimary * 1.22, clamp(0.42 + ndv * 0.65 + vein * 0.45, 0.0, 1.0));
    col = mix(col, uColorCore, clamp(safePow(ndv, 1.35) * 0.84 + vein * 0.32 + forgeSeam * 0.75 + stopArcBoost, 0.0, 0.98));
    col *= uIntensity * surge * vStopSurge * (1.28 + 0.24 * uGlowIntensity + forgeSeam * 0.75);
    gl_FragColor = vec4(plasmaTone(col), 1.0);
    return;
  }

  vec3 keyDir = normalize(vec3(0.42, 0.82, 0.38));
  float ndl = dot(N, keyDir) * 0.5 + 0.5;
  float crackleVein = smoothstep(0.42, 0.86, tex.g * 0.72 + tex.b * 0.42);

  if (vPartId < 0.5) {
    float innerEdge = smoothstep(0.54, 0.98, vUv.y);
    float coilBand = gauss1((fract(vUv.x * 6.5 - uVisualTime * 4.2) - 0.5) * 8.0);
    float tipArc = smoothstep(0.76, 1.0, vUv.x);
    float strobe = 0.78 + 0.50 * step(0.48, hash21(vec2(floor(vUv.x * 9.0), tick)));

    vec3 col = mix(uColorDeep * 0.95, uColorMid * 1.28, ndl * 0.58 + fresnel * 0.72);
    col = mix(col, uColorAccent, clamp(coilBand * 0.78 + crackleVein * 0.55 * strobe, 0.0, 0.88));
    col = mix(col, uColorPrimary, clamp(innerEdge * 0.94 + fresnel * 0.82 + crackleVein * 0.80 * strobe + tipArc * 0.88 + forgeSeam + stopArcBoost, 0.0, 1.0));
    col = mix(col, uColorCore, clamp(tipArc * 0.96 + innerEdge * coilBand * 0.85 + safePow(fresnel, 2.1) * 0.62 + forgeSeam * 1.15 + stopArcBoost * 0.85, 0.0, 1.0));
    col *= uIntensity * vStopSurge * (1.10 + 0.22 * uGlowIntensity + forgeSeam * 0.95);
    gl_FragColor = vec4(plasmaTone(col), 1.0);
  } else if (vPartId < 1.5) {
    float tipHot = smoothstep(0.18, 0.92, vUv.x);
    float strobe = 0.88 + 0.44 * step(0.42, hash21(vec2(floor(vObjPos.x * 8.0), tick)));
    vec3 col = mix(uColorDeep * 0.95, uColorMid * 1.25, clamp(0.32 + crackleVein * 0.65 + fresnel * 0.60, 0.0, 1.0));
    col = mix(col, uColorPrimary * 1.22, clamp(0.28 + tipHot * 0.72 + fresnel * 0.70, 0.0, 1.0));
    col = mix(col, uColorCore, clamp(0.12 + safePow(tipHot, 1.45) * 0.76 + safePow(fresnel, 2.2) * 0.56 + stopArcBoost * 0.75, 0.0, 0.96));
    col *= uIntensity * strobe * vStopSurge * (1.22 + 0.24 * uGlowIntensity);
    gl_FragColor = vec4(plasmaTone(col), 1.0);
  } else {
    float rimEdge = smoothstep(0.56, 0.98, vUv.y);
    float wingTip = smoothstep(0.70, 1.0, vUv.x);
    float edgeCrack = smoothstep(0.32, 0.82, tex.b * 0.74 + tex.g * 0.64);
    float arcWeb = smoothstep(0.40, 0.84, tex.g * 0.78 + tex.b * 0.56);
    float energyMask = clamp(rimEdge * (0.45 + 0.82 * edgeCrack) + wingTip * (0.50 + 0.70 * edgeCrack) + arcWeb * 0.88 + forgeSeam, 0.0, 1.0);
    if (energyMask < 0.44) discard;

    float flicker = 0.84 + 0.48 * step(0.40, hash21(vec2(floor(vUv.x * 8.0), tick + 4.0)));
    vec3 col = mix(uColorMid * 1.20, uColorAccent, clamp(arcWeb * 0.78 * flicker, 0.0, 0.85));
    col = mix(col, uColorPrimary, clamp(rimEdge * 0.92 + edgeCrack * 0.88 + arcWeb * 0.82 + forgeSeam + stopArcBoost, 0.0, 1.0));
    col = mix(col, uColorCore, clamp(safePow(rimEdge * edgeCrack, 1.15) * 0.96 + wingTip * 0.95 + forgeSeam + stopArcBoost * 0.85, 0.0, 1.0));
    col *= uIntensity * flicker * vStopSurge * (1.28 + 0.24 * uGlowIntensity);
    gl_FragColor = vec4(plasmaTone(col), 1.0);
  }
}
`,on=`
uniform float uVisualTime;
uniform float uSeedOffset;
uniform float uFlickerRate;
uniform float uChargeFrac;
uniform float uLaunchAge;
uniform float uDartVisible;
uniform float uImpactAge;
uniform float uImpactDur;
uniform float uImpactScale;
uniform float uImpactMode;
uniform float uStopFade;
uniform vec3 uMuzzleOrigin;
uniform mat3 uMuzzleBasis;
uniform vec3 uDartOrigin;
uniform mat3 uDartBasis;
uniform vec3 uImpactOrigin;
uniform mat3 uImpactBasis;
uniform vec3 uSheathCoreMask; // x=sheath, y=empVortex, z=forgeCollar
attribute float aPartId;

varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec3 vObjPos;
varying vec2 vUv;
varying float vPartId;
varying float vAlpha;

${k}
${j}
${N}

void main() {
  vUv = uv;
  vPartId = aPartId;
  vObjPos = position;

  if (aPartId > 3.5) {
    float postCut = uLaunchAge < 0.0 ? 1.0 : (1.0 - smoothstep(0.0, 0.07, uLaunchAge));
    vec3 stopSt = evalElectricStopStrobe(uStopFade, uVisualTime, max(0.25, uFlickerRate), uSeedOffset, 4.1);
    if (uSheathCoreMask.z < 0.5 || uChargeFrac < 0.12 || postCut <= 0.002 || stopSt.x < 0.5) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    float forgeX = evalForgeFrontX(uChargeFrac);
    float compressP = smoothstep(0.72, 0.98, uChargeFrac);
    vec3 pos = position;
    vec3 norm = normal;
    float spin = uVisualTime * 10.5 + (position.x < -0.06 ? -uVisualTime * 15.0 : 0.0);
    float radMod = mix(1.0, 0.56, compressP);
    pos.yz = rot2(spin) * (pos.yz * radMod);
    norm.yz = rot2(spin) * norm.yz;
    pos.x += mix(forgeX, 0.30, compressP);

    float fadeIn = smoothstep(0.12, 0.22, uChargeFrac);
    vAlpha = fadeIn * postCut * stopSt.x;
    vec3 localPos = uMuzzleOrigin + uMuzzleBasis * pos;
    vec3 localNorm = normalize(uMuzzleBasis * norm);
    vec4 wp = modelMatrix * vec4(localPos, 1.0);
    vWorldPos = wp.xyz;
    vNormal = normalize(mat3(modelMatrix) * localNorm);
    gl_Position = projectionMatrix * viewMatrix * wp;
  } else if (aPartId < 0.5) {
    vec3 stopSt = evalElectricStopStrobe(uStopFade, uVisualTime, max(0.25, uFlickerRate), uSeedOffset, 0.7);
    if (uSheathCoreMask.x < 0.5 || uDartVisible < 0.5 || uChargeFrac < 0.65 || stopSt.x < 0.5) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    float formP = smoothstep(0.65, 0.96, uChargeFrac);
    vec3 pos = position;
    vec3 norm = normal;
    pos.yz = rot2(-uVisualTime * 5.8) * pos.yz;
    norm.yz = rot2(-uVisualTime * 5.8) * norm.yz;

    vAlpha = formP * stopSt.x;
    vec3 localPos = uDartOrigin + uDartBasis * pos;
    vec3 localNorm = normalize(uDartBasis * norm);
    vec4 wp = modelMatrix * vec4(localPos, 1.0);
    vWorldPos = wp.xyz;
    vNormal = normalize(mat3(modelMatrix) * localNorm);
    gl_Position = projectionMatrix * viewMatrix * wp;
  } else {
    float dt = uImpactAge;
    float durScale = max(0.35, uImpactDur / 1.65);
    float life = (aPartId > 2.5 ? 0.54 : 1.02) * durScale;
    if (uSheathCoreMask.y < 0.5 || dt < 0.0 || dt >= life) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    float p = dt / life;
    float snapIn = 1.0 - safePow(1.0 - min(1.0, p * 9.0), 3.0);
    float fadeOut = 1.0 - smoothstep(0.50, 1.0, p);
    vec3 pos = position;
    vec3 norm = normal;

    if (aPartId < 2.5) {
      float isOuter = aPartId > 1.5 ? 1.0 : 0.0;
      float spin = dt * (isOuter > 0.5 ? -7.2 : 9.4) + pos.y * (isOuter > 0.5 ? -0.46 : 0.60);
      float expandXZ = (0.44 + 0.66 * snapIn + p * (isOuter > 0.5 ? 0.54 : 0.26)) * uImpactScale;
      float hScale = (0.54 + 0.54 * snapIn) * (0.68 + 0.32 * fadeOut) * uImpactScale;
      float wave = 1.0 + 0.22 * sin(uv.x * TAU * 3.0 + uv.y * 7.5 - dt * 12.0) * (0.4 + 0.6 * uv.y)
                       + 0.14 * cos(uv.x * TAU * 5.0 - uv.y * 5.0 + dt * 9.0);
      float airTaper = uImpactMode > 1.5 ? mix(0.42, 1.0, smoothstep(0.0, 0.30, uv.y)) : 1.0;
      pos.xz = rot2(spin) * (pos.xz * expandXZ * wave * airTaper);
      norm.xz = rot2(spin) * norm.xz;
      pos.y = (pos.y - (uImpactMode > 1.5 ? 0.42 : 0.0)) * hScale + (uImpactMode > 1.5 ? 0.0 : 0.02);
      vAlpha = snapIn * fadeOut;
    } else {
      float ease = 1.0 - safePow(1.0 - p, 2.5);
      float expandR = (0.48 + 1.48 * ease) * uImpactScale;
      float hCrown = (0.58 + 0.70 * sin(p * PI)) * uImpactScale;
      float radialWarp = 0.76 + 0.38 * sin(uv.x * TAU * 5.0 + dt * 6.5) * cos(uv.x * TAU * 3.0 - 1.1);
      float teeth = 0.65 + 0.62 * abs(sin(uv.x * TAU * 7.0 - dt * 11.0)) * uv.y;
      float airCrownTaper = uImpactMode > 1.5 ? mix(0.46, 1.0, smoothstep(0.0, 0.28, uv.y)) : 1.0;
      pos.xz = rot2(dt * 4.0) * (pos.xz * expandR * radialWarp * airCrownTaper);
      norm.xz = rot2(dt * 4.0) * norm.xz;
      pos.y = (pos.y - (uImpactMode > 1.5 ? 0.30 : 0.0)) * hCrown * teeth + (uImpactMode > 1.5 ? 0.0 : 0.02);
      vAlpha = smoothstep(0.0, 0.04, p) * (1.0 - smoothstep(0.36, 1.0, p));
    }

    vec3 localPos = uImpactOrigin + uImpactBasis * pos;
    vec3 localNorm = normalize(uImpactBasis * norm);
    vec4 wp = modelMatrix * vec4(localPos, 1.0);
    vWorldPos = wp.xyz;
    vNormal = normalize(mat3(modelMatrix) * localNorm);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
}
`,sn=`
uniform float uVisualTime;
uniform float uSeedOffset;
uniform float uIntensity;
uniform float uGlowIntensity;
uniform float uFlickerRate;
uniform sampler2D uNoiseTex;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorMid;
uniform vec3 uColorDeep;
uniform vec3 uColorAccent;

varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec3 vObjPos;
varying vec2 vUv;
varying float vPartId;
varying float vAlpha;

${k}

void main() {
  if (vAlpha <= 0.005) discard;
  vec3 N = normalize(vNormal);
  vec3 V = normalize(cameraPosition - vWorldPos);
  float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
  float rate = max(0.25, uFlickerRate);
  float glowScale = clamp(uGlowIntensity, 0.0, 2.0);

  if (vPartId > 3.5) {
    float tick = floor(uVisualTime * 26.0 * rate + uSeedOffset);
    vec4 n = texture2D(uNoiseTex, vec2(vUv.x * 5.0 - uVisualTime * 6.0 + fract(tick * 0.17), vUv.y * 2.2));
    float band = gauss1((vUv.y - 0.50) * 5.2);
    float spokes = smoothstep(0.32, 0.84, n.b * 0.72 + n.g * 0.55);
    float edgeFade = smoothstep(0.0, 0.18, vUv.y) * (1.0 - smoothstep(0.82, 1.0, vUv.y));
    float alpha = clamp((band * 0.88 + spokes * 0.62) * edgeFade * vAlpha * (0.45 + 0.55 * glowScale), 0.0, 0.92);
    if (alpha < 0.02) discard;

    vec3 col = mix(uColorMid * 1.32, mix(uColorPrimary, uColorAccent, 0.45), clamp(band + spokes * 0.75, 0.0, 1.0));
    col = mix(col, uColorCore, clamp(safePow(band, 1.4) * 0.94 + spokes * band * 0.65, 0.0, 1.0));
    col *= uIntensity * (1.28 + 0.25 * glowScale);
    gl_FragColor = vec4(plasmaTone(col), alpha);
  } else if (vPartId < 0.5) {
    float rim = safePow(1.0 - ndv, 2.3);
    float tick = floor(uVisualTime * 22.0 * rate + uSeedOffset);
    vec4 n = texture2D(uNoiseTex, vec2(vUv.x * 3.2 - uVisualTime * 5.0 + fract(tick * 0.19), vUv.y * 2.5));
    float zap = smoothstep(0.40, 0.86, n.g * 0.68 + n.b * 0.48);
    float taper = smoothstep(0.0, 0.16, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x));
    float alpha = clamp((rim * 0.30 + rim * zap * 0.52) * taper * vAlpha * glowScale, 0.0, 0.56);
    if (alpha < 0.015) discard;

    vec3 col = mix(uColorMid * 1.30, uColorPrimary * 1.15, clamp(rim * 0.85 + zap * 0.72, 0.0, 1.0));
    col = mix(col, uColorCore, safePow(rim * zap, 1.25) * 0.94);
    gl_FragColor = vec4(plasmaTone(col * uIntensity * 1.35), alpha);
  } else if (vPartId < 2.5) {
    float isOuter = vPartId > 1.5 ? 1.0 : 0.0;
    float tick = floor(uVisualTime * 22.0 * rate + isOuter * 7.0 + uSeedOffset);
    float spiralCount = isOuter > 0.5 ? 3.0 : 2.0;
    float twistScroll = vUv.x * spiralCount + vUv.y * (isOuter > 0.5 ? -2.2 : 2.8) - uVisualTime * (isOuter > 0.5 ? 3.4 : 5.0);

    vec4 n = texture2D(uNoiseTex, vec2(vUv.x * 2.8 - uVisualTime * 2.4 + fract(tick * 0.11), vUv.y * 2.6 - uVisualTime * 4.2));
    vec4 n2 = texture2D(uNoiseTex, vec2(vUv.x * 5.2 + uVisualTime * 1.8, vUv.y * 4.0 - uVisualTime * 5.5));
    float bandWave = abs(sin((twistScroll + (n.r - 0.5) * 0.72) * PI));
    float ribbon = safePow(1.0 - bandWave, isOuter > 0.5 ? 5.2 : 4.2);
    float streakFil = smoothstep(0.38, 0.88, n.b * 0.65 + n2.g * 0.55);
    float vFade = smoothstep(0.0, 0.16, vUv.y) * (1.0 - smoothstep(0.30, 0.86, vUv.y));
    float rootFlare = gauss1(vUv.y * 5.8) * (0.40 + 0.60 * n.b);

    float energy = clamp(ribbon * (0.55 + 0.75 * streakFil) + rootFlare * 0.45 * ribbon, 0.0, 1.25);
    float grazingFade = smoothstep(0.08, 0.36, ndv);
    float alpha = clamp(energy * vFade * vAlpha * grazingFade * (isOuter > 0.5 ? 0.65 : 0.82) * (0.35 + 0.65 * glowScale), 0.0, 0.85);
    if (alpha < 0.02) discard;

    float hot = clamp(vAlpha * 1.25, 0.0, 1.0);
    vec3 col = mix(uColorMid * 1.25, mix(uColorPrimary, uColorAccent, isOuter * 0.68), clamp(streakFil * 0.90 + ribbon * 0.68, 0.0, 1.0));
    col = mix(col, uColorCore, clamp((ribbon * streakFil * 0.90 + rootFlare * 0.65) * hot, 0.0, 0.98));
    col *= uIntensity * (1.08 + 0.24 * glowScale);
    gl_FragColor = vec4(plasmaTone(col), alpha);
  } else {
    // Part 3: Silky Discontinuous Plasma Flame-Tongues WITH grazingFade softening (fixes oblique silhouette edge!)
    float tick = floor(uVisualTime * 24.0 * rate + uSeedOffset);
    vec4 n = texture2D(uNoiseTex, vec2(vUv.x * 4.8 - uVisualTime * 2.6 + fract(tick * 0.15), vUv.y * 1.6 - uVisualTime * 5.4));
    vec4 n2 = texture2D(uNoiseTex, vec2(vUv.x * 6.5 + uVisualTime * 2.0, vUv.y * 2.2 - uVisualTime * 4.2));
    float tongueGap = smoothstep(0.44, 0.86, n.b * 0.68 + n2.g * 0.54);
    float upperTeeth = smoothstep(vUv.y * 0.82, vUv.y * 0.82 + 0.30, n.b * 0.72 + n2.g * 0.54);
    float streak = smoothstep(0.32, 0.86, n.b * 0.72 + n2.g * 0.50);
    float vSoft = smoothstep(0.0, 0.12, vUv.y) * (1.0 - smoothstep(0.48, 0.96, vUv.y));
    float rootFlicker = exp(-vUv.y * 5.2) * tongueGap;
    float grazingFade = smoothstep(0.10, 0.38, ndv);

    float alpha = clamp((streak * 0.82 + rootFlicker * 0.55) * tongueGap * upperTeeth * vSoft * vAlpha * grazingFade * (0.35 + 0.65 * glowScale), 0.0, 0.84);
    if (alpha < 0.02) discard;

    float hot = clamp(vAlpha * 1.25, 0.0, 1.0);
    vec3 col = mix(uColorMid * 1.28, mix(uColorPrimary, uColorAccent, 0.48), clamp(streak * 0.92 + rootFlicker * 0.55, 0.0, 1.0));
    col = mix(col, uColorCore, clamp((safePow(streak, 1.9) * 0.80 + rootFlicker * 0.68) * hot, 0.0, 0.94));
    col *= uIntensity * (1.14 + 0.24 * glowScale);
    gl_FragColor = vec4(plasmaTone(col), alpha);
  }
}
`,cn=`
uniform float uVisualTime;
uniform float uSeedOffset;
uniform float uImpactAge;
uniform float uImpactDur;
uniform float uIntensity;
uniform float uGlowIntensity;
uniform float uFlickerRate;
uniform sampler2D uNoiseTex;
uniform sampler2D uGroundTex;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorMid;
uniform vec3 uColorDeep;
uniform vec3 uColorAccent;

varying vec2 vUv;

${k}
${M}

void main() {
  float dt = uImpactAge;
  float life = max(0.35, uImpactDur);
  if (dt < 0.0 || dt >= life - 0.01) discard;

  vec2 pRaw = vUv * 2.0 - 1.0;
  float r = length(pRaw);
  if (r > 1.0) discard;
  // Rotate crack pattern uniquely per cast via uSeedOffset!
  vec2 p = rot2(uSeedOffset * 1.618) * pRaw;
  float ang = atan(p.y, p.x);
  float rate = max(0.25, uFlickerRate);

  float expandP = 0.34 + 0.66 * smoothstep(0.0, 0.10, dt);
  float coolP = smoothstep(life * 0.48, life - 0.03, dt);
  float fadeOut = 1.0 - coolP;
  if (fadeOut <= 0.004) discard;

  vec2 lUv = p / max(0.32, expandP) * 0.5 + 0.5;
  vec4 lTex = texture2D(uGroundTex, lUv);
  vec4 nCart = texture2D(uNoiseTex, p * 0.85 + 0.5);
  vec4 nCart2 = texture2D(uNoiseTex, p * 1.65 + 0.31);

  float scorchMask = smoothstep(0.14, 0.68, lTex.r) * (1.0 - smoothstep(0.76, 0.98, r / max(0.32, expandP)));
  float primaryLichtenberg   = smoothstep(0.16, 0.76, lTex.g);
  float secondaryLichtenberg = smoothstep(0.18, 0.78, lTex.b) * 0.82;
  float crackHalo            = lTex.a * 0.82;
  float unifiedVeins = clamp(primaryLichtenberg * 1.08 + secondaryLichtenberg * 0.84, 0.0, 1.45);

  float tick = floor(uVisualTime * 24.0 * rate + uSeedOffset);
  float surgeAngA = hash21(vec2(tick, 3.17)) * TAU;
  float surgeAngB = hash21(vec2(tick, 9.41)) * TAU;
  float smoothSurge = 0.72 + 0.62 * safePow(0.5 + 0.5 * cos(ang - surgeAngA), 2.4);
  float smoothAccent = safePow(0.5 + 0.5 * cos(ang - surgeAngB), 2.4);

  float waveR = 0.10 + smoothstep(0.0, 0.42, dt) * 0.84;
  float ringWarp = (nCart2.b - 0.5) * 0.052 + sin(ang * 13.0 - tick * 1.7) * 0.012;
  float ringCrackle = 0.62 + 0.54 * nCart2.g;
  float shockFade = 1.0 - smoothstep(0.18, 0.46, dt);
  float shockMain = gauss1((r - waveR + ringWarp) * 50.0) * ringCrackle * shockFade;
  float shockEcho = gauss1((r - waveR * 0.80 - ringWarp * 0.7) * 62.0) * 0.48 * shockFade;
  float shockRing = clamp(shockMain + shockEcho, 0.0, 1.25);

  float rs = evalReturnStroke(dt);
  float peakGroundFlash = exp(-dt * 26.0) * exp(-r * r * 14.0) * 1.40;
  float heat = clamp(1.0 - coolP * 1.05 + exp(-dt * 8.0) * 0.45, 0.0, 1.22);
  float veinFlickerDie = mix(1.0, 0.25 + 1.05 * step(0.44, hash21(vec2(floor(ang * 2.5 + r * 3.0), tick))), smoothstep(0.42, 0.92, coolP));
  float hotVeins = unifiedVeins * heat * mix(1.0, smoothSurge, 1.0 - coolP * 0.45) * veinFlickerDie;
  float epicenterGlow = exp(-r * r * 12.0) * (0.68 + 0.45 * exp(-dt * 4.5)) * heat * mix(1.0, 0.45 + 0.75 * step(0.40, hash21(vec2(tick, 17.3))), smoothstep(0.55, 0.95, coolP));

  vec3 col = mix(uColorDeep * 0.92, uColorMid * 0.96, clamp(crackHalo * 0.68 + nCart.r * 0.28, 0.0, 1.0));
  vec3 veinHue = mix(uColorPrimary, uColorAccent, clamp(smoothAccent * 0.65 + coolP * 0.42, 0.0, 0.82));
  vec3 shockHue = mix(uColorMid * 1.38, veinHue, safePow(shockFade, 0.72));
  col = mix(col, shockHue, clamp(shockRing * 0.98, 0.0, 1.0));
  col = mix(col, veinHue, clamp(hotVeins * 0.96 + crackHalo * 0.50 + epicenterGlow * 0.88, 0.0, 1.0));
  col = mix(col, uColorCore, clamp(safePow(hotVeins, 1.55) * 0.90 + shockMain * 0.90 * safePow(shockFade, 2.2) + epicenterGlow * 0.86 + peakGroundFlash, 0.0, 1.0));
  col *= uIntensity * (1.06 + 0.22 * uGlowIntensity + peakGroundFlash * 0.85) * (0.88 + 0.20 * min(rs, 2.2));

  float erodeField = lTex.r * 0.35 + nCart.r * 0.45 + unifiedVeins * 0.72;
  float erodeCut = smoothstep(coolP * 0.92, coolP * 0.92 + 0.26, erodeField);
  float baseAlpha = scorchMask * mix(0.46, 0.68, exp(-r * r * 2.4)) * (1.0 - coolP * 0.58);
  float quadSafety = 1.0 - smoothstep(0.88, 0.99, r);
  float alpha = (baseAlpha + hotVeins * 0.92 + crackHalo * 0.38 + shockRing * 0.94 + epicenterGlow * 0.62 + peakGroundFlash) * fadeOut * quadSafety * mix(1.0, erodeCut, coolP);
  alpha = clamp(alpha, 0.0, 0.96);
  if (alpha < 0.015) discard;
  gl_FragColor = vec4(plasmaTone(col), alpha);
}
`,ln=`
uniform float uFlightAge;
uniform float uFlightEndAge;
uniform float uImpactAge;
uniform float uImpactDur;
uniform float uImpactScale;
uniform float uImpactMode;
uniform float uTrailSpeed;
uniform vec3 uImpactOrigin;
uniform mat3 uImpactBasis;
uniform float uTrailIntensity;
uniform float uVaporMask;

attribute vec4 aSpawn;
attribute vec4 aMotion;
attribute vec4 aVisual;

varying vec2 vUv;
varying float vAge;
varying float vRole;
varying float vSeed;

${k}
${P}

void main() {
  vUv = uv;
  vRole = aVisual.w;
  vSeed = aVisual.y;

  if (uVaporMask < 0.5) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  float durScale = max(0.35, uImpactDur / 1.65);
  vec3 center = vec3(0.0);
  float dt = 0.0;
  float age = 0.0;
  float sc = 1.0;

  if (vRole < 0.5) {
    // Role 0: Continuous world-space flight wake vapor along true curved uTrailPts!
    if (uFlightAge <= 0.005 || uTrailIntensity <= 0.02 || uTrailLen < 0.15) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    float life = aMotion.w;
    float cycle = uFlightAge / life + aSpawn.w;
    float birthAge = (floor(cycle) - aSpawn.w) * life;
    if (birthAge < 0.0 || (uFlightEndAge >= 0.0 && birthAge > uFlightEndAge)) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    dt = uFlightAge - birthAge;
    age = dt / life;
    if (age < 0.0 || age >= 1.0) { gl_Position = vec4(2.0); return; }

    float activeFlightAtBirth = uFlightEndAge >= 0.0 ? max(0.0, uFlightEndAge - birthAge) : dt;
    float dBack = activeFlightAtBirth * uTrailSpeed;
    if (dBack > uTrailLen + 0.10) { gl_Position = vec4(2.0); return; }

    vec3 tang, b1, b2;
    vec3 trailP = sampleTrailPos(dBack / max(0.05, uTrailLen), tang);
    chordBasis(tang, b1, b2);
    float drag = 1.0 - safePow(1.0 - age, 2.2);
    center = trailP + b1 * aSpawn.x + b2 * aSpawn.y + (tang * aMotion.x + b1 * aMotion.y + b2 * aMotion.z) * (life * 0.44 * drag);
  } else {
    float life = aMotion.w * durScale;
    dt = uImpactAge - aSpawn.w;
    age = dt / max(0.01, life);
    if (uImpactAge < 0.0 || age < 0.0 || age >= 1.0) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    sc = uImpactScale;
    float drag = 1.0 - safePow(1.0 - age, 2.2);
    vec3 pRel = vec3(aSpawn.x * sc, (aSpawn.y - (uImpactMode > 1.5 ? 0.55 : 0.0)) * sc, aSpawn.z * sc);
    pRel += aMotion.xyz * (life * 0.44 * drag * sc) + vec3(0.0, 0.28 * dt * sc, 0.0);
    center = uImpactOrigin + uImpactBasis * pRel;
  }

  vAge = age;
  float sz = aVisual.x * mix(0.45, 1.90, safePow(age, 0.72)) * sc;
  if (vRole < 0.5) sz *= clamp(uTrailIntensity, 0.4, 1.4);

  vec2 corner = rot2(aVisual.y + aVisual.z * dt) * position.xy * sz;
  vec3 centerW = (modelMatrix * vec4(center, 1.0)).xyz;
  float mScale = length(vec3(modelMatrix[1][0], modelMatrix[1][1], modelMatrix[1][2]));
  vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 camUp    = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vec3 wp = centerW + (camRight * corner.x + camUp * corner.y) * mScale;

  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}
`,un=`
uniform float uVisualTime;
uniform float uSeedOffset;
uniform float uIntensity;
uniform float uFlickerRate;
uniform sampler2D uNoiseTex;
uniform vec3 uColorPrimary;
uniform vec3 uColorMid;
uniform vec3 uColorDeep;
uniform vec3 uColorAccent;

varying vec2 vUv;
varying float vAge;
varying float vRole;
varying float vSeed;

${k}

void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  if (r > 1.0) discard;

  vec2 nUv = vUv * 1.45 + vec2(vSeed * 0.31, -vAge * 0.55);
  vec4 n = texture2D(uNoiseTex, nUv);
  float billow = smoothstep(0.24, 0.86, n.r * 0.60 + n.a * 0.40);
  float radial = safePow(1.0 - r, 1.65);
  float lifeFade = smoothstep(0.0, 0.14, vAge) * (1.0 - smoothstep(0.32, 1.0, vAge));

  float tick = floor(uVisualTime * 22.0 * max(0.25, uFlickerRate) + vSeed * 4.0 + uSeedOffset);
  float flash = step(0.50, hash21(vec2(vSeed, tick))) * (1.0 - vAge);

  float alpha = billow * radial * lifeFade * (vRole > 0.5 ? 0.34 : 0.22);
  if (alpha < 0.012) discard;

  vec3 col = mix(uColorDeep * 0.90, uColorMid * 0.95, clamp(n.r * 0.72 + flash * 0.38, 0.0, 1.0));
  col = mix(col, mix(uColorPrimary, uColorAccent, 0.42), clamp(flash * 0.58 * n.g + (1.0 - vAge) * 0.20, 0.0, 0.75));
  col *= uIntensity * (0.68 + 0.34 * flash);
  gl_FragColor = vec4(plasmaTone(col), alpha);
}
`,dn=`
uniform float uChargeTime;
uniform float uChargeDur;
uniform float uLaunchAge;
uniform float uFlightAge;
uniform float uFlightEndAge;
uniform float uImpactAge;
uniform float uImpactDur;
uniform float uImpactScale;
uniform float uImpactMode;
uniform float uTrailSpeed;
uniform vec3 uMuzzleOrigin;
uniform mat3 uMuzzleBasis;
uniform vec3 uImpactOrigin;
uniform mat3 uImpactBasis;
uniform float uDensity;
uniform float uSparkMask;

attribute vec4 aSpawn;
attribute vec4 aMotion;
attribute vec4 aVisual;

varying vec2 vUv;
varying float vAge;
varying float vHeat;
varying float vSeed;
varying float vBounced;

${k}
${P}

void main() {
  vUv = uv;
  vHeat = aVisual.y;
  vSeed = aVisual.z;
  vBounced = 0.0;

  if (uSparkMask < 0.5 || aVisual.z > uDensity) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  float role = aVisual.w;
  float dt = 0.0;
  float age = 0.0;
  float sc = 1.0;
  vec3 center = vec3(0.0);
  vec3 vel = vec3(1.0, 0.0, 0.0);

  if (role < 0.5) {
    // Role 0: Charge forging sparks (clock keeps ticking past launch so muzzle sparks never freeze in Act 3/4!)
    if (uChargeTime < 0.0 || uChargeDur <= 0.01) { gl_Position = vec4(2.0); return; }
    float chargeClock = uChargeTime + max(0.0, uLaunchAge);
    float spawnT = aSpawn.w * uChargeDur;
    dt = chargeClock - spawnT;
    age = dt / max(0.01, aMotion.w);
    if (age < 0.0 || age >= 1.0) { gl_Position = vec4(2.0); return; }
    vec3 v0 = aMotion.xyz;
    vec3 pRel = aSpawn.xyz + v0 * dt + vec3(0.0, -0.9 * dt * dt, 0.0);
    vec3 vRel = v0 + vec3(0.0, -1.8 * dt, 0.0);
    center = uMuzzleOrigin + uMuzzleBasis * pRel;
    vel = uMuzzleBasis * vRel;
  } else if (role < 1.5) {
    // Role 1: Launch recoil burst
    dt = uLaunchAge - aSpawn.w;
    age = dt / max(0.01, aMotion.w);
    if (uLaunchAge < 0.0 || age < 0.0 || age >= 1.0) { gl_Position = vec4(2.0); return; }
    vec3 v0 = aMotion.xyz;
    vec3 pRel = aSpawn.xyz + v0 * dt + vec3(0.0, -0.9 * dt * dt, 0.0);
    vec3 vRel = v0 + vec3(0.0, -1.8 * dt, 0.0);
    center = uMuzzleOrigin + uMuzzleBasis * pRel;
    vel = uMuzzleBasis * vRel;
  } else if (role < 2.5) {
    // Role 2: Continuous world-space curved-trail slipstream sparks!
    if (uFlightAge <= 0.005 || uTrailLen < 0.12) { gl_Position = vec4(2.0); return; }
    float life = aMotion.w;
    float cycle = uFlightAge / life + aSpawn.w;
    float birthAge = (floor(cycle) - aSpawn.w) * life;
    if (birthAge < 0.0 || (uFlightEndAge >= 0.0 && birthAge > uFlightEndAge)) { gl_Position = vec4(2.0); return; }
    dt = uFlightAge - birthAge;
    age = dt / life;
    if (age < 0.0 || age >= 1.0) { gl_Position = vec4(2.0); return; }

    float activeFlightAtBirth = uFlightEndAge >= 0.0 ? max(0.0, uFlightEndAge - birthAge) : dt;
    float dBack = activeFlightAtBirth * uTrailSpeed;
    if (dBack > uTrailLen + 0.10) { gl_Position = vec4(2.0); return; }

    vec3 tang, b1, b2;
    vec3 trailP = sampleTrailPos(dBack / max(0.05, uTrailLen), tang);
    chordBasis(tang, b1, b2);
    // Note: sampleTrailPos tang points from head -> tail (rearward!), so -tang is forward!
    vec3 v0 = (-tang) * aMotion.x + b1 * aMotion.y + b2 * aMotion.z;
    center = trailP + b1 * aSpawn.x + b2 * aSpawn.y + tang * aSpawn.z + v0 * dt + vec3(0.0, -0.9 * dt * dt, 0.0);
    vel = v0 + vec3(0.0, -1.8 * dt, 0.0);
  } else {
    // Role 3: Impact ballistic shower
    float durScale = max(0.35, uImpactDur / 1.65);
    float life = aMotion.w * durScale;
    dt = uImpactAge - aSpawn.w;
    age = dt / max(0.01, life);
    if (uImpactAge < 0.0 || age < 0.0 || age >= 1.0) { gl_Position = vec4(2.0); return; }

    sc = uImpactScale;
    vec3 p0Rel = vec3(
      aSpawn.x * sc,
      (uImpactMode > 1.5 ? (aSpawn.y - 0.50) : (uImpactMode > 0.5 ? aSpawn.y * 0.42 : aSpawn.y)) * sc,
      aSpawn.z * sc
    );
    vec3 v0 = aMotion.xyz * sc;
    if (uImpactMode > 0.5 && uImpactMode < 1.5) {
      v0.y = abs(v0.y) * 0.78 + 1.15 * sc;
    }
    float g = uImpactMode < 0.5 ? -14.8 : (uImpactMode < 1.5 ? -3.2 : -1.8);
    vec3 pRel = p0Rel + v0 * dt + vec3(0.0, 0.5 * g * dt * dt, 0.0);
    vec3 vRel = v0 + vec3(0.0, g * dt, 0.0);
    if (uImpactMode < 0.5 && pRel.y < 0.04) {
      vBounced = 1.0;
      float over = 0.04 - pRel.y;
      pRel.y = 0.04 + over * 0.45;
      vRel.y = abs(vRel.y) * 0.46;
      vRel.xz *= 0.78;
    }
    center = uImpactOrigin + uImpactBasis * pRel;
    vel = uImpactBasis * vRel;
  }

  vAge = age;
  float speed = max(0.25, length(vel));
  vec3 fwd = vel / speed;
  vec3 refUp = abs(fwd.y) > 0.90 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
  vec3 side = normalize(cross(fwd, refUp));
  vec3 upV = normalize(cross(side, fwd));

  float fadeSz = 1.0 - safePow(age, 1.45);
  float streakLen = aVisual.x * (0.34 + min(0.85, speed * 0.08)) * fadeSz * sc;
  float streakRad = aVisual.x * (0.48 + 0.20 * (1.0 - age)) * fadeSz * sc;

  vec3 localPos = center + fwd * (position.x * streakLen) + upV * (position.y * streakRad) + side * (position.z * streakRad);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(localPos, 1.0);
}
`,er=`
uniform float uVisualTime;
uniform float uSeedOffset;
uniform float uIntensity;
uniform float uFlickerRate;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorMid;
uniform vec3 uColorAccent;

varying vec2 vUv;
varying float vAge;
varying float vHeat;
varying float vSeed;
varying float vBounced;

${k}

void main() {
  float tick = floor(uVisualTime * 28.0 * max(0.25, uFlickerRate) + uSeedOffset);
  float twinkle = 0.84 + 0.48 * step(0.36, hash21(vec2(vSeed * 43.17, tick)));
  float tip = smoothstep(0.08, 0.98, vUv.x);
  vec3 sparkHue = mix(uColorPrimary, uColorAccent, clamp(vHeat * 0.58 + vBounced * 0.24, 0.0, 0.82));
  vec3 col = mix(uColorMid * 1.40, sparkHue * 1.30, 0.24 + 0.76 * tip);
  col = mix(col, uColorCore, clamp(safePow(tip, 4.4) * 0.90 + vBounced * 0.16, 0.0, 0.96));
  float alpha = clamp((1.0 - safePow(vAge, 1.55)) * (0.48 + 0.52 * tip), 0.0, 1.0);
  if (alpha < 0.02) discard;
  vec3 toned = plasmaTone(col * uIntensity * twinkle * (1.40 - 0.28 * vAge));
  gl_FragColor = vec4(toned, alpha);
}
`,tr=`
uniform float uVisualTime;
uniform float uSeedOffset;
uniform float uLaunchAge;
uniform float uFlightAge;
uniform float uDartVisible;
uniform float uStopFade;
uniform vec3 uMuzzleOrigin;
uniform mat3 uMuzzleBasis;
uniform vec3 uDartOrigin;
uniform mat3 uDartBasis;
uniform float uArcChaos;
uniform float uFlickerRate;
uniform vec2 uShockConeMask;

attribute vec4 aMetaA;
attribute vec4 aMetaB;

varying vec2 vUv;
varying float vType;
varying float vFade;
varying float vParam;
varying float vSubId;
varying float vAccMix;
varying float vEdgeAA;

${k}
${N}

void main() {
  vUv = uv;
  vType = aMetaA.x;
  vSubId = aMetaA.y;
  vFade = 0.0;
  vParam = 0.0;
  vAccMix = 0.0;
  vEdgeAA = 1.0;

  float u = position.x;
  float side = position.y;
  float rate = max(0.25, uFlickerRate);
  vec3 localPos = vec3(0.0);

  if (vType < 0.5) {
    if (uShockConeMask.x < 0.5 || uLaunchAge < 0.0) { gl_Position = vec4(2.0); return; }
    float dt = uLaunchAge - aMetaA.z;
    float life = aMetaB.y;
    if (dt < 0.0 || dt >= life) { gl_Position = vec4(2.0); return; }
    float p = dt / life;
    float ease = 1.0 - safePow(1.0 - p, 2.8);
    float ang = u * TAU + aMetaB.z;
    float tick = floor(uVisualTime * 24.0 * rate + vSubId * 3.0 + uSeedOffset);
    float ripple = 1.0 + (0.048 * sin(ang * 3.0 + tick * 1.7 + vSubId * 1.3) + 0.036 * cos(ang * 7.0 - tick * 2.9) + 0.024 * sin(ang * 13.0 + tick * 4.1)) * uArcChaos;
    float rBase = (0.24 + aMetaA.w * ease) * ripple;
    float rConed = mix(rBase * 1.24, rBase * 0.56, side);
    float xBase = 0.22 + vSubId * 0.24 + ease * 0.85;
    vec3 pRel = vec3(xBase + (side - 0.5) * aMetaB.x * (1.0 - p * 0.40), cos(ang) * rConed, sin(ang) * rConed);
    localPos = uMuzzleOrigin + uMuzzleBasis * pRel;
    vec3 cnW = normalize(mat3(modelMatrix) * (uMuzzleBasis * normalize(vec3(0.52, cos(ang), sin(ang)))));
    vec3 wp = (modelMatrix * vec4(localPos, 1.0)).xyz;
    vEdgeAA = smoothstep(0.05, 0.46, abs(dot(cnW, normalize(cameraPosition - wp))));
    vFade = 1.0 - safePow(p, 1.25);
    vAccMix = vSubId > 1.5 ? 0.72 : 0.25;
    vParam = p;
  } else {
    vec3 stopSt = evalElectricStopStrobe(uStopFade, uVisualTime, rate, uSeedOffset, vSubId + 2.1);
    if (uShockConeMask.y < 0.5 || uDartVisible < 0.5 || uFlightAge < 0.0 || stopSt.x < 0.5) { gl_Position = vec4(2.0); return; }
    float f = smoothstep(0.0, 0.04, uFlightAge) * stopSt.x;
    float isInner = vSubId > 0.5 ? 1.0 : 0.0;
    float ang = side * TAU;
    float len = isInner > 0.5 ? 0.92 : 1.48;
    float maxR = isInner > 0.5 ? 0.19 : 0.30;
    float r = 0.012 + safePow(u, 0.72) * maxR;
    float x = (isInner > 0.5 ? 1.18 : 1.14) - u * len;
    vec3 pRel = vec3(x, cos(ang) * r, sin(ang) * r);
    localPos = uDartOrigin + uDartBasis * pRel;
    vFade = f;
    vAccMix = isInner > 0.5 ? 0.55 : 0.22;
    vParam = isInner;
  }

  gl_Position = projectionMatrix * modelViewMatrix * vec4(localPos, 1.0);
}
`,nr=`
uniform float uVisualTime;
uniform float uSeedOffset;
uniform float uIntensity;
uniform float uGlowIntensity;
uniform float uFlickerRate;
uniform sampler2D uNoiseTex;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorMid;
uniform vec3 uColorAccent;

varying vec2 vUv;
varying float vType;
varying float vFade;
varying float vParam;
varying float vSubId;
varying float vAccMix;
varying float vEdgeAA;

${k}

void main() {
  if (vFade <= 0.004) discard;
  float glowScale = clamp(uGlowIntensity, 0.0, 2.0);
  float hotCool = clamp(vFade * 1.32, 0.0, 1.0);
  vec3 arcTint = mix(uColorPrimary, uColorAccent, clamp(vAccMix, 0.0, 0.88));
  vec3 liveTint = mix(mix(uColorMid * 1.42, uColorAccent, 0.45), arcTint, safePow(hotCool, 0.65));
  vec3 col = liveTint;
  float alpha = 0.0;

  if (vType < 0.5) {
    float softEnv = smoothstep(0.0, 0.26, vUv.y) * (1.0 - smoothstep(0.74, 1.0, vUv.y));
    float arcBand = gauss1((vUv.y - 0.64) * 4.2);
    float tick = floor(uVisualTime * 24.0 * max(0.25, uFlickerRate) + uSeedOffset);
    vec4 n = texture2D(uNoiseTex, vec2(vUv.x * 5.0 + fract(tick * 0.17) + vSubId * 0.31, vUv.y * 2.2 - uVisualTime * 3.0));
    float arcFil = smoothstep(0.32, 0.88, n.b * 0.68 + n.g * 0.52);
    float streakErode = smoothstep(vParam * 0.54, vParam * 0.54 + 0.32, n.b * 0.66 + n.r * 0.48 + n.g * 0.24);
    alpha = clamp((arcBand * (0.48 + 0.58 * arcFil) + softEnv * 0.24 * arcFil * (0.28 + 0.72 * glowScale)) * softEnv * streakErode * vFade * vEdgeAA, 0.0, 0.82);
    col = mix(uColorMid * 1.34, liveTint, clamp(softEnv * 0.78 + arcBand * 0.90 + arcFil * 0.55, 0.0, 1.0));
    col = mix(col, uColorCore, clamp(arcBand * arcFil * 0.90 * hotCool, 0.0, 0.96));
  } else {
    float noseLip = gauss1((vUv.x - 0.12) * 16.0) * smoothstep(0.0, 0.04, vUv.x);
    float axialFade = smoothstep(0.02, 0.14, vUv.x) * (1.0 - smoothstep(0.32, 0.92, vUv.x));
    vec4 n = texture2D(uNoiseTex, vec2(vUv.x * 3.0 - uVisualTime * 6.5, vUv.y * 6.0));
    float slip = smoothstep(0.46, 0.90, n.b * 0.72 + n.g * 0.42);
    alpha = clamp((noseLip * 0.46 + axialFade * (0.05 + 0.26 * slip)) * vFade * (0.18 + 0.82 * glowScale), 0.0, 0.42);
    col = mix(uColorMid * 1.28, liveTint, clamp(slip * 0.85 + noseLip * 0.75, 0.0, 1.0));
    col = mix(col, uColorCore, noseLip * 0.92 * hotCool);
  }

  if (alpha < 0.015) discard;
  col *= uIntensity * (1.06 + 0.22 * glowScale);
  gl_FragColor = vec4(plasmaTone(col), alpha);
}
`,rr=`
float getBoltStrobe(float typeId, float subId, float rate) {
  float st = floor(uVisualTime * 24.0 * rate + subId * 7.31 + typeId * 3.17 + uSeedOffset);
  return hash21(vec2(subId * 2.9 + typeId * 11.3, st));
}

vec3 cameraRibbonWorldPos2Tap(vec3 pCur, vec3 pNext, float duSign, float side, float halfW, out float edgeAA) {
  vec4 wpC = modelMatrix * vec4(pCur, 1.0);
  vec4 wpN = modelMatrix * vec4(pNext, 1.0);
  vec3 tanW = (wpN.xyz - wpC.xyz) * duSign;
  float segLen = length(tanW);
  vec3 T = segLen > 0.0001 ? (tanW / segLen) : vec3(1.0, 0.0, 0.0);
  vec3 V = normalize(cameraPosition - wpC.xyz);
  vec3 S = cross(V, T);
  float sLen = length(S);
  if (sLen < 0.001) {
    vec3 fb = abs(T.y) > 0.85 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
    S = normalize(cross(fb, T));
  } else {
    S /= sLen;
  }
  float mScale = length(vec3(modelMatrix[1][0], modelMatrix[1][1], modelMatrix[1][2]));
  float camDist = length(cameraPosition - wpC.xyz);
  float rawHalfW = halfW * mScale;
  float minHalfW = camDist * 0.0064;
  float effHalfW = min(max(rawHalfW, minHalfW), max(minHalfW, segLen * 1.24));
  edgeAA = clamp(rawHalfW / max(effHalfW, 0.0001), 0.30, 1.0);
  return wpC.xyz + S * (side * effHalfW);
}
`,ir=`
uniform float uVisualTime;
uniform float uSeedOffset;
uniform float uChargeFrac;
uniform float uLaunchAge;
uniform float uFlightAge;
uniform float uFlightEndAge;
uniform float uDartVisible;
uniform float uStopFade;
uniform float uTrailFade;
uniform float uTrailSpeed;
uniform float uArcChaos;
uniform float uFlickerRate;
uniform float uTrailIntensity;
uniform vec3 uMuzzleOrigin;
uniform mat3 uMuzzleBasis;
uniform vec3 uDartOrigin;
uniform mat3 uDartBasis;
uniform vec4 uLightningMaskA; // types 0, 1, 2, 3
uniform vec4 uLightningMaskB; // types 4, 5, 6, (7 unused here)
uniform vec3 uColorPrimary;
uniform vec3 uColorMid;
uniform vec3 uColorAccent;

attribute vec4 aMetaA;
attribute vec4 aMetaB;
attribute vec4 aMetaC;

varying vec4 vUvTick;   // xy=uv, zw=tickShift(0.19, 0.27)
varying vec4 vMeta;     // x=fade, y=boltFlash, z=edgeAA, w=hotCool
varying vec4 vFlags;    // x=type, y=localImpactY, z=isHero, w=0
varying vec3 vLiveTint;

${k}
${A}
${j}
${N}
${P}
${rr}

void main() {
  float vType = aMetaA.x;
  float vSubId = aMetaA.y;
  float fade = 0.0;
  float accMix = 0.0;
  float boltFlash = 1.0;

  float u = position.x;
  float side = position.y;
  float rate = max(0.25, uFlickerRate);

  float du = u < 0.975 ? 0.025 : -0.025;
  float duSign = du > 0.0 ? 1.0 : -1.0;
  float uN = clamp(u + du, 0.0, 1.0);

  float strobeRoll = getBoltStrobe(vType, vSubId, rate);
  float pinchTick = floor(uVisualTime * 24.0 * rate + vSubId * 5.7 + uSeedOffset);
  float pinch = evalPlasmaPinch(u, vSubId + vType * 7.1, pinchTick);

  vec3 baseCur = vec3(0.0), baseNext = vec3(0.0), kDir = vec3(1.0, 0.0, 0.0);
  float kSeed = 1.0, kSegs = 10.0, kHz = 24.0, kAmp = 0.15, kEndMode = 0.0;
  float halfW = 0.05;
  int anchorMode = 0; // 0=muzzle, 1=dart, 2=worldTrail

  bool needForkRoot = false;
  vec3 fpBase = vec3(0.0), fpDir = vec3(1.0, 0.0, 0.0);
  float fpU = 0.0, fpSeed = 1.0, fpSegs = 10.0, fpHz = 24.0, fpAmp = 0.15, fpEndMode = 0.0;
  vec3 forkEndOffset = vec3(0.0);

  if (vType < 0.5) {
    float postCut = uLaunchAge < 0.0 ? 1.0 : (1.0 - smoothstep(0.0, 0.14, uLaunchAge));
    vec3 stopSt = evalElectricStopStrobe(uStopFade, uVisualTime, rate, uSeedOffset, vSubId * 1.3 + 0.5);
    if (uLightningMaskA.x < 0.5 || postCut <= 0.002 || stopSt.y <= 0.002) { gl_Position = vec4(2.0); return; }
    anchorMode = 0;
    float chargeP = clamp(uChargeFrac, 0.0, 1.0);
    float fIn = smoothstep(0.0, 0.08, chargeP) * postCut * stopSt.y;
    float mode = aMetaC.x;
    float ang = aMetaA.z, startR = aMetaA.w, xOff = aMetaB.x, width = aMetaB.y, jitter = aMetaB.z * (1.0 + 0.55 * (1.0 - uStopFade)), tId = aMetaB.w;
    float forgeX = evalForgeFrontX(chargeP);
    float compressP = smoothstep(0.70, 0.98, chargeP);
    float aCur = ang + uVisualTime * (mode < 0.5 || mode > 1.5 ? 2.8 : -3.6);
    vec3 p0, p1;
    if (mode < 0.5 || mode > 1.5) {
      float rCur = startR * mix(1.06, 0.70, compressP);
      p0 = vec3(xOff, cos(aCur) * rCur, sin(aCur) * rCur);
      float targetX = chargeP < 0.14 ? ((fract(tId * 0.37) - 0.5) * 0.85) : mix(forgeX, 0.20, compressP);
      p1 = vec3(targetX, 0.0, 0.0);
    } else {
      float aNext = aCur + 1.45;
      p0 = vec3(xOff, cos(aCur) * startR, sin(aCur) * startR);
      p1 = vec3(xOff * 0.35, cos(aNext) * startR, sin(aNext) * startR);
    }
    if (mode < 1.5) {
      baseCur = mix(p0, p1, u); baseNext = mix(p0, p1, uN);
      kDir = p1 - p0; kSeed = tId * 3.1 + 5.0; kSegs = 11.0; kHz = 24.0; kAmp = jitter * uArcChaos; kEndMode = 0.0;
      halfW = width * (0.42 + 0.65 * sin(u * PI)) * (0.82 + 0.42 * chargeP) * pinch;
      accMix = aMetaC.z * 0.72;
    } else {
      float uA = aMetaC.y, fAng = aMetaC.z;
      needForkRoot = true;
      fpBase = mix(p0, p1, uA); fpDir = p1 - p0; fpU = uA; fpSeed = tId * 3.1 + 5.0; fpSegs = 11.0; fpHz = 24.0; fpAmp = jitter * uArcChaos; fpEndMode = 0.0;
      forkEndOffset = vec3(xOff * 0.40, cos(fAng) * 0.78, sin(fAng) * 0.78);
      kSeed = vSubId * 5.7; kSegs = 7.0; kHz = 24.0; kAmp = jitter * 0.85 * uArcChaos; kEndMode = 1.0;
      halfW = width * (1.0 - u * 0.82) * pinch;
      accMix = 0.85;
    }
    float blink = mode > 1.5 ? step(0.32, strobeRoll) : (0.72 + 0.65 * strobeRoll);
    fade = fIn * blink;
    boltFlash = (1.00 + 0.62 * step(0.52, strobeRoll)) * stopSt.z;

  } else if (vType < 1.5) {
    float postCut = uLaunchAge < 0.0 ? 1.0 : (1.0 - smoothstep(0.0, 0.09, uLaunchAge));
    vec3 stopSt = evalElectricStopStrobe(uStopFade, uVisualTime, rate, uSeedOffset, vSubId * 1.7 + 11.0);
    if (uLightningMaskA.y < 0.5 || uChargeFrac < 0.38 || postCut <= 0.002 || stopSt.y <= 0.002) { gl_Position = vec4(2.0); return; }
    anchorMode = 0;
    float p = clamp((uChargeFrac - 0.38) / 0.62, 0.0, 1.0);
    float fIn = smoothstep(0.38, 0.52, uChargeFrac) * postCut * stopSt.y;
    float ang0 = aMetaA.z, rad0 = aMetaA.w, spinDir = aMetaB.x, width = aMetaB.y, jitter = aMetaB.z * (1.0 + 0.55 * (1.0 - uStopFade)), tId = aMetaB.w;
    float ease = 1.0 - safePow(1.0 - p, 2.2);
    float rC = mix(rad0, 0.11, safePow(u,  0.82)) * (1.0 - ease * 0.26);
    float rN = mix(rad0, 0.11, safePow(uN, 0.82)) * (1.0 - ease * 0.26);
    float aC = ang0 + spinDir * (u  * 3.4 + uVisualTime * 8.4);
    float aN = ang0 + spinDir * (uN * 3.4 + uVisualTime * 8.4);
    baseCur  = vec3(mix(-0.98, 0.42, u),  cos(aC) * rC, sin(aC) * rC);
    baseNext = vec3(mix(-0.98, 0.42, uN), cos(aN) * rN, sin(aN) * rN);
    kDir = normalize(vec3(0.45, -sin(aC) * spinDir, cos(aC) * spinDir));
    kSeed = tId * 4.9 + 23.0; kSegs = 10.0; kHz = 26.0; kAmp = jitter * uArcChaos; kEndMode = 0.0;
    halfW = width * (0.35 + 0.72 * sin(u * PI)) * pinch;
    fade = fIn * (0.72 + 0.58 * strobeRoll);
    accMix = aMetaC.x;
    boltFlash = (1.05 + 0.60 * step(0.48, strobeRoll)) * stopSt.z;

  } else if (vType < 2.5) {
    vec3 stopSt = evalElectricStopStrobe(uStopFade, uVisualTime, rate, uSeedOffset, vSubId * 1.5 + 23.0);
    if (uLightningMaskA.z < 0.5 || uDartVisible < 0.5 || uChargeFrac < 0.40 || stopSt.y <= 0.002) { gl_Position = vec4(2.0); return; }
    anchorMode = 1;
    float form = smoothstep(0.40, 0.78, uChargeFrac) * stopSt.y;
    float mode = aMetaC.x;
    float ang0 = aMetaA.z, rad = aMetaA.w, len = aMetaB.x, width = aMetaB.y, jitter = aMetaB.z * (1.0 + 0.65 * (1.0 - uStopFade)), tId = aMetaB.w;
    if (mode < 0.5) {
      float sC = ang0 + u  * 4.8 - uVisualTime * 7.8, rC = rad * (0.62 + 0.62 * sin(u  * PI));
      float sN = ang0 + uN * 4.8 - uVisualTime * 7.8, rN = rad * (0.62 + 0.62 * sin(uN * PI));
      baseCur  = vec3(1.08 - u  * len, cos(sC) * rC, sin(sC) * rC);
      baseNext = vec3(1.08 - uN * len, cos(sN) * rN, sin(sN) * rN);
      kDir = vec3(-1.0, 0.0, 0.0); kSeed = tId * 4.1 + 11.0; kSegs = 10.0; kHz = 26.0; kAmp = jitter * uArcChaos; kEndMode = 0.0;
      halfW = width * (0.42 + 0.65 * sin(u * PI)) * pinch;
      accMix = aMetaC.z * 0.68;
    } else {
      vec3 p0 = vec3(0.75, 0.0, 0.0);
      float sweepA = ang0 - uVisualTime * 3.6;
      vec3 p1 = vec3(0.75 - len, cos(sweepA) * rad, sin(sweepA) * rad);
      if (mode < 1.5) {
        baseCur = mix(p0, p1, u); baseNext = mix(p0, p1, uN);
        kDir = p1 - p0; kSeed = tId * 4.3 + 17.0; kSegs = 11.0; kHz = 24.0; kAmp = jitter * uArcChaos; kEndMode = 1.0;
        halfW = width * (1.0 - u * 0.80) * pinch;
        accMix = aMetaC.z * 0.75;
      } else {
        float uA = aMetaC.y, fAng = aMetaC.z;
        needForkRoot = true;
        fpBase = mix(p0, p1, uA); fpDir = p1 - p0; fpU = uA; fpSeed = tId * 4.3 + 17.0; fpSegs = 11.0; fpHz = 24.0; fpAmp = jitter * uArcChaos; fpEndMode = 1.0;
        forkEndOffset = vec3(-0.92, cos(fAng) * 0.42, sin(fAng) * 0.42);
        kSeed = vSubId * 6.1; kSegs = 7.0; kHz = 26.0; kAmp = jitter * 0.85 * uArcChaos; kEndMode = 1.0;
        halfW = width * (1.0 - u * 0.84) * pinch;
        accMix = 0.88;
      }
    }
    float blink = mode > 1.5 ? step(0.32, strobeRoll) : (0.70 + 0.66 * strobeRoll);
    fade = form * blink;
    boltFlash = (1.00 + 0.62 * step(0.52, strobeRoll)) * stopSt.z;

  } else if (vType < 3.5) {
    vec3 stopSt = evalElectricStopStrobe(uStopFade, uVisualTime, rate, uSeedOffset, vSubId * 1.9 + 37.0);
    if (uLightningMaskA.w < 0.5 || uDartVisible < 0.5 || uFlightAge < 0.0 || stopSt.y <= 0.002) { gl_Position = vec4(2.0); return; }
    anchorMode = 1;
    float fIn = smoothstep(0.0, 0.03, uFlightAge) * stopSt.y;
    float az = aMetaA.z, reachR = aMetaA.w, xLag = aMetaB.x, xSweep = aMetaB.y, width = aMetaB.z, jitter = aMetaB.w * (1.0 + 0.65 * (1.0 - uStopFade));
    float tId = aMetaC.x, isFork = aMetaC.y;
    float x0 = 0.65 - xLag;
    float rotA = az + uVisualTime * 2.6;
    vec3 p0 = vec3(x0, 0.0, 0.0);
    vec3 p1 = vec3(x0 - xSweep, cos(rotA) * reachR, sin(rotA) * reachR);
    if (isFork < 0.5) {
      baseCur = mix(p0, p1, u); baseNext = mix(p0, p1, uN);
      kDir = p1 - p0; kSeed = tId * 5.3 + 41.0; kSegs = 11.0; kHz = 24.0; kAmp = jitter * uArcChaos; kEndMode = 1.0;
      halfW = width * (1.0 - safePow(u, 1.05) * 0.84) * pinch;
      accMix = aMetaC.w;
    } else {
      float uA = aMetaC.z, fAz = aMetaC.w;
      float rA = fAz + uVisualTime * 2.6;
      needForkRoot = true;
      fpBase = mix(p0, p1, uA); fpDir = p1 - p0; fpU = uA; fpSeed = tId * 5.3 + 41.0; fpSegs = 11.0; fpHz = 24.0; fpAmp = jitter * uArcChaos; fpEndMode = 1.0;
      forkEndOffset = vec3(-0.62, cos(rA) * reachR * 0.58, sin(rA) * reachR * 0.58);
      kSeed = vSubId * 6.3; kSegs = 7.0; kHz = 24.0; kAmp = jitter * 0.80 * uArcChaos; kEndMode = 1.0;
      halfW = width * (1.0 - u * 0.84) * pinch;
      accMix = 0.88;
    }
    float blink = isFork > 0.5 ? step(0.30, strobeRoll) : (0.72 + 0.68 * strobeRoll);
    fade = fIn * blink;
    boltFlash = (1.04 + 0.65 * step(0.50, strobeRoll)) * stopSt.z;

  } else if (vType < 4.5) {
    vec3 trailSt = evalElectricStopStrobe(uTrailFade, uVisualTime, rate, uSeedOffset, vSubId * 2.1 + 51.0);
    if (uLightningMaskB.x < 0.5 || uFlightAge <= 0.002 || uTrailFade <= 0.004 || trailSt.y <= 0.002 || uTrailLen < 0.08 || uTrailIntensity <= 0.01) { gl_Position = vec4(2.0); return; }
    anchorMode = 2;
    float phase = aMetaA.z, dir = aMetaA.w, radBase = aMetaB.x, widthBase = aMetaB.y;
    float maxLen = aMetaB.z * clamp(uTrailIntensity, 0.35, 1.55);
    float uScale = min(1.0, maxLen / max(0.08, uTrailLen));
    vec3 tC, tN, b1C, b2C, b1N, b2N;
    vec3 cC = sampleTrailPos(u  * uScale, tC); chordBasis(tC, b1C, b2C);
    vec3 cN = sampleTrailPos(uN * uScale, tN); chordBasis(tN, b1N, b2N);
    float aC = phase + dir * (u  * 10.5 - uVisualTime * 11.0), rC = radBase * (0.28 + 0.88 * safePow(u,  0.65));
    float aN = phase + dir * (uN * 10.5 - uVisualTime * 11.0), rN = radBase * (0.28 + 0.88 * safePow(uN, 0.65));
    baseCur  = cC + (b1C * cos(aC) + b2C * sin(aC)) * rC;
    baseNext = cN + (b1N * cos(aN) + b2N * sin(aN)) * rN;
    kDir = tC; kSeed = vSubId * 5.7 + 19.0; kSegs = 14.0; kHz = 24.0; kAmp = 0.16 * uArcChaos * (1.0 + 0.55 * (1.0 - uTrailFade)); kEndMode = 0.0;
    halfW = widthBase * (0.30 + 0.80 * sin(u * PI)) * (1.0 - u * 0.35) * pinch;
    float trailGate = mix(uTrailFade, trailSt.y, step(uTrailFade, 0.995));
    fade = smoothstep(0.0, 0.03, uFlightAge) * trailGate * (0.80 + 0.40 * strobeRoll);
    accMix = aMetaC.x;
    boltFlash = (0.98 + 0.50 * step(0.54, strobeRoll)) * trailSt.z;

  } else if (vType < 5.5) {
    vec3 trailSt = evalElectricStopStrobe(uTrailFade, uVisualTime, rate, uSeedOffset, vSubId * 1.7 + 67.0);
    if (uLightningMaskB.y < 0.5 || uFlightAge <= 0.002 || uTrailFade <= 0.004 || trailSt.y <= 0.002 || uTrailLen < 0.08 || uTrailIntensity <= 0.01) { gl_Position = vec4(2.0); return; }
    anchorMode = 2;
    float trailLen = aMetaB.x * clamp(uTrailIntensity, 0.35, 1.55);
    float uScale = min(1.0, trailLen / max(0.08, uTrailLen));
    float ang0 = aMetaA.z, radB = aMetaA.w, width = aMetaB.y, jitter = aMetaB.z * (1.0 + 0.55 * (1.0 - uTrailFade)), tId = aMetaB.w;
    float isFork = aMetaC.x;
    if (isFork < 0.5) {
      vec3 tC, tN, b1C, b2C, b1N, b2N;
      vec3 cC = sampleTrailPos(u  * uScale, tC); chordBasis(tC, b1C, b2C);
      vec3 cN = sampleTrailPos(uN * uScale, tN); chordBasis(tN, b1N, b2N);
      float aC = ang0 + u  * 2.1 - uVisualTime * 3.6, rC = radB * (0.45 + 0.95 * u);
      float aN = ang0 + uN * 2.1 - uVisualTime * 3.6, rN = radB * (0.45 + 0.95 * uN);
      baseCur  = cC + (b1C * cos(aC) + b2C * sin(aC)) * rC;
      baseNext = cN + (b1N * cos(aN) + b2N * sin(aN)) * rN;
      kDir = tC; kSeed = tId * 3.7 + 29.0; kSegs = 12.0; kHz = 24.0; kAmp = jitter * uArcChaos; kEndMode = 0.0;
      halfW = width * (0.38 + 0.68 * sin(u * PI)) * pinch;
      accMix = aMetaC.z * 0.72;
    } else {
      float uA = aMetaC.y, fAng = aMetaC.z;
      vec3 tA, b1A, b2A;
      vec3 cA = sampleTrailPos(uA * uScale, tA); chordBasis(tA, b1A, b2A);
      float aA = ang0 + uA * 2.1 - uVisualTime * 3.6, rA = radB * (0.45 + 0.95 * uA);
      needForkRoot = true;
      fpBase = cA + (b1A * cos(aA) + b2A * sin(aA)) * rA;
      fpDir = tA; fpU = uA; fpSeed = tId * 3.7 + 29.0; fpSegs = 12.0; fpHz = 24.0; fpAmp = jitter * uArcChaos; fpEndMode = 0.0;
      forkEndOffset = tA * 0.95 + (b1A * cos(fAng) + b2A * sin(fAng)) * 0.52;
      kSeed = vSubId * 5.9; kSegs = 7.0; kHz = 24.0; kAmp = jitter * 0.85 * uArcChaos; kEndMode = 1.0;
      halfW = width * (1.0 - u * 0.82) * pinch;
      accMix = 0.85;
    }
    float blink = isFork > 0.5 ? step(0.32, strobeRoll) : (0.66 + 0.66 * strobeRoll);
    float trailGate = mix(uTrailFade, trailSt.y, step(uTrailFade, 0.995));
    fade = smoothstep(0.0, 0.03, uFlightAge) * trailGate * blink * min(1.45, uTrailIntensity);
    boltFlash = (0.98 + 0.56 * step(0.56, strobeRoll)) * trailSt.z;

  } else {
    if (uLightningMaskB.z < 0.5 || uFlightAge <= 0.01 || uTrailLen < 0.25 || uTrailIntensity <= 0.01) { gl_Position = vec4(2.0); return; }
    anchorMode = 2;
    float phaseOff = aMetaA.z, maxR = aMetaB.x, life = aMetaB.y, baseAng = aMetaB.z;
    float cycle = uFlightAge / life + phaseOff;
    float birthAge = (floor(cycle) - phaseOff) * life;
    if (birthAge < 0.0 || (uFlightEndAge >= 0.0 && birthAge > uFlightEndAge)) { gl_Position = vec4(2.0); return; }
    float dt = uFlightAge - birthAge;
    float p = dt / life;
    if (p < 0.0 || p >= 1.0) { gl_Position = vec4(2.0); return; }
    float activeFlightAtBirth = uFlightEndAge >= 0.0 ? max(0.0, uFlightEndAge - birthAge) : dt;
    float dBack = activeFlightAtBirth * uTrailSpeed;
    if (dBack > uTrailLen) { gl_Position = vec4(2.0); return; }
    float uRing = clamp(dBack / max(0.05, uTrailLen), 0.02, 0.96);
    vec3 tang, b1, b2;
    vec3 ringCenter = sampleTrailPos(uRing, tang);
    chordBasis(tang, b1, b2);
    float ease = 1.0 - safePow(1.0 - p, 2.3);
    float span = 0.56 * PI * (1.0 - p * 0.20);
    float rC = 0.24 + maxR * ease * (0.65 + 0.35 * sin(u  * PI));
    float rN = 0.24 + maxR * ease * (0.65 + 0.35 * sin(uN * PI));
    float aC = baseAng + (u  - 0.5) * span + p * 0.70;
    float aN = baseAng + (uN - 0.5) * span + p * 0.70;
    baseCur  = ringCenter + tang * ((u  - 0.5) * 0.36) + (b1 * cos(aC) + b2 * sin(aC)) * rC;
    baseNext = ringCenter + tang * ((uN - 0.5) * 0.36) + (b1 * cos(aN) + b2 * sin(aN)) * rN;
    kDir = normalize(tang * 0.45 + (-b1 * sin(aC) + b2 * cos(aC)));
    kSeed = 181.0 + vSubId * 4.7; kSegs = 7.0; kHz = 24.0; kAmp = 0.07 * uArcChaos; kEndMode = 0.0;
    halfW = 0.056 * (0.28 + 0.80 * sin(u * PI)) * (1.0 - p * 0.45) * pinch;
    fade = safePow(1.0 - p, 1.85) * min(1.25, uTrailIntensity) * (0.72 + 0.48 * strobeRoll);
    accMix = aMetaC.y;
    boltFlash = 1.04 + 0.42 * step(0.50, strobeRoll);
  }

  if (needForkRoot) {
    vec3 root = fpBase + fractalLightningOffset(fpU, fpDir, fpSeed, fpSegs, fpHz, fpAmp, fpEndMode, uVisualTime, rate, uSeedOffset);
    vec3 fEnd = root + forkEndOffset;
    baseCur  = mix(root, fEnd, u);
    baseNext = mix(root, fEnd, uN);
    kDir = fEnd - root;
  }

  vec3 b1, b2;
  chordBasis(kDir, b1, b2);
  float kTick = floor(uVisualTime * kHz * rate + (kSeed + uSeedOffset) * 13.7);
  float sTot = kSeed + uSeedOffset * 0.37;
  float macroSegs = max(3.0, floor(kSegs * 0.36));
  float microSegs = min(28.0, floor(kSegs * 1.75));
  vec3 pCur  = baseCur  + evalFractalBasis(u,  b1, b2, sTot, macroSegs, kSegs, microSegs, kTick, kAmp, kEndMode);
  vec3 pNext = baseNext + evalFractalBasis(uN, b1, b2, sTot, macroSegs, kSegs, microSegs, kTick, kAmp, kEndMode);

  if (anchorMode == 0) {
    pCur  = uMuzzleOrigin + uMuzzleBasis * pCur;
    pNext = uMuzzleOrigin + uMuzzleBasis * pNext;
  } else if (anchorMode == 1) {
    pCur  = uDartOrigin + uDartBasis * pCur;
    pNext = uDartOrigin + uDartBasis * pNext;
  }

  float edgeAA = 1.0;
  vec3 finalWp = cameraRibbonWorldPos2Tap(pCur, pNext, duSign, side, halfW * 2.15, edgeAA);
  float fragTick = floor(uVisualTime * 24.0 * rate + vSubId * 3.1 + vType * 5.7 + uSeedOffset);
  float hotCool = clamp(fade * 1.32, 0.0, 1.0);
  vec3 arcTint = mix(uColorPrimary, uColorAccent, clamp(accMix, 0.0, 0.85));
  vLiveTint = mix(mix(uColorMid * 1.38, uColorAccent, 0.45), arcTint, safePow(hotCool, 0.65));
  vUvTick = vec4(uv, fract(fragTick * 0.19), fract(fragTick * 0.27));
  vMeta = vec4(fade, boltFlash, edgeAA, hotCool);
  vFlags = vec4(vType, 10.0, 0.0, 0.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(finalWp, 1.0);
}
`,ar=`
uniform float uVisualTime;
uniform float uSeedOffset;
uniform float uImpactAge;
uniform float uImpactDur;
uniform float uSkyBoltHeight;
uniform float uArcChaos;
uniform float uFlickerRate;
uniform float uImpactScale;
uniform float uImpactMode;
uniform float uImpactHitHeight;
uniform vec3 uImpactOrigin;
uniform mat3 uImpactBasis;
uniform vec4 uLightningMaskB; // w = type 7
uniform vec3 uLightningMaskC; // types 8, 9, 10
uniform vec3 uColorPrimary;
uniform vec3 uColorMid;
uniform vec3 uColorAccent;

attribute vec4 aMetaA;
attribute vec4 aMetaB;
attribute vec4 aMetaC;

varying vec4 vUvTick;
varying vec4 vMeta;
varying vec4 vFlags;
varying vec3 vLiveTint;

${k}
${A}
${M}
${rr}

void main() {
  if (uImpactAge < 0.0) { gl_Position = vec4(2.0); return; }
  float vType = aMetaA.x;
  float vSubId = aMetaA.y;
  float fade = 0.0;
  float accMix = 0.0;
  float boltFlash = 1.0;
  float isHero = 0.0;

  float u = position.x;
  float side = position.y;
  float rate = max(0.25, uFlickerRate);

  float du = u < 0.975 ? 0.025 : -0.025;
  float duSign = du > 0.0 ? 1.0 : -1.0;
  float uN = clamp(u + du, 0.0, 1.0);

  float strobeRoll = getBoltStrobe(vType, vSubId, rate);
  float pinchTick = floor(uVisualTime * 24.0 * rate + vSubId * 5.7 + uSeedOffset);
  float pinch = evalPlasmaPinch(u, vSubId + vType * 7.1, pinchTick);
  float durScale = max(0.35, uImpactDur / 1.65);
  float dt = uImpactAge;
  float rs = evalReturnStroke(dt);

  vec3 baseCur = vec3(0.0), baseNext = vec3(0.0), kDir = vec3(1.0, 0.0, 0.0);
  float kU = u, kUN = uN;
  float kSeed = 1.0, kSegs = 10.0, kHz = 24.0, kAmp = 0.15, kEndMode = 0.0;
  float kClampGndY = 0.0, kClampEmpY = 0.0;
  float halfW = 0.05;

  bool needSkyMain = false;
  float skyMainU = 0.0;
  bool needForkRoot = false;
  vec3 fpBase = vec3(0.0), fpDir = vec3(1.0, 0.0, 0.0);
  float fpU = 0.0, fpSeed = 1.0, fpSegs = 10.0, fpHz = 24.0, fpAmp = 0.15, fpEndMode = 0.0, fpClampGndY = 0.0;
  vec3 forkEndOffset = vec3(0.0);
  float forkGrow = 1.0;
  bool isEmpRoot = false;

  if (vType < 7.5) {
    if (uLightningMaskB.w < 0.5 || uSkyBoltHeight <= 0.15) { gl_Position = vec4(2.0); return; }
    float life = aMetaB.z * durScale;
    if (dt >= life) { gl_Position = vec4(2.0); return; }
    float pAge = dt / life;
    float role = aMetaC.x;
    float widthBase = aMetaB.y * uImpactScale;
    float jitter = aMetaB.w * uArcChaos * uImpactScale;
    float slam = min(1.0, 0.36 + dt * 90.0);
    float widthTap = 1.0;

    if (role < 0.5) {
      isHero = 1.0;
      float mainH = max(0.0, uSkyBoltHeight) * uImpactScale;
      float botY = uImpactMode > 1.5 ? (-0.14 * uImpactScale) : 0.02;
      vec3 pTop = vec3(0.0, mainH, 0.0), pBot = vec3(0.0, botY, 0.0);
      kU = u * slam; kUN = uN * slam;
      baseCur = mix(pTop, pBot, kU); baseNext = mix(pTop, pBot, kUN);
      kDir = vec3(0.0, -1.0, 0.0); kSeed = 81.3; kSegs = 18.0; kHz = 24.0;
      kAmp = 0.48 * min(1.35, mainH / 7.5) * uArcChaos * uImpactScale; kEndMode = 0.0;
      float topTaper = 0.42 + 0.58 * smoothstep(0.0, 0.18, u);
      float footTaper = uImpactMode > 1.5 ? smoothstep(1.0, 0.86, u) : (0.55 + 0.45 * smoothstep(1.0, 0.94, u));
      widthTap = (0.64 + 0.42 * safePow(u, 1.3)) * topTaper * footTaper * (1.0 - safePow(pAge, 1.5) * 0.58) * (0.82 + 0.36 * pinch);
      accMix = 0.16;
    } else if (role < 1.5) {
      float az = aMetaA.z + dt * 1.3;
      float topR = aMetaA.w * uImpactScale;
      float skyH = aMetaB.x * uSkyBoltHeight * uImpactScale;
      float botY = uImpactMode > 1.5 ? (-0.10 * uImpactScale) : 0.02;
      float botR = (uImpactMode > 1.5 ? 0.12 : 0.18) * uImpactScale;
      vec3 pTop = vec3(cos(az) * topR, skyH, sin(az) * topR);
      vec3 pBot = vec3(cos(az + 1.8) * botR, botY, sin(az + 1.8) * botR);
      kU = u * slam; kUN = uN * slam;
      baseCur = mix(pTop, pBot, kU); baseNext = mix(pTop, pBot, kUN);
      kDir = pBot - pTop; kSeed = 83.0 + vSubId * 5.1; kSegs = 15.0; kHz = 24.0; kAmp = jitter; kEndMode = 0.0;
      widthTap = (0.55 + 0.48 * sin(u * PI)) * (0.45 + 0.55 * smoothstep(0.0, 0.18, u)) * (1.0 - pAge * 0.55) * pinch;
      accMix = aMetaC.z * 0.72;
    } else if (role < 2.5) {
      float grow = smoothstep(0.003, 0.045, dt);
      if (grow < 0.02) { gl_Position = vec4(2.0); return; }
      needSkyMain = true;
      skyMainU = clamp(0.44 + aMetaB.x * 0.46, 0.0, 1.0);
      forkGrow = grow;
      float az = aMetaA.z, reachR = aMetaA.w * uImpactScale, hitsGround = aMetaC.y;
      forkEndOffset = vec3(cos(az) * reachR, hitsGround > 0.5 ? (uImpactMode > 1.5 ? (-1.55 - mod(vSubId, 3.0) * 0.62) * uImpactScale : 0.04) : -999.0, sin(az) * reachR);
      kSeed = 91.0 + vSubId * 4.7; kSegs = 11.0; kHz = 24.0; kAmp = jitter * grow; kEndMode = 1.0;
      widthTap = (1.0 - safePow(u, 1.05) * 0.84) * (1.0 - pAge * 0.48) * grow * pinch;
      accMix = aMetaC.z * 0.75;
    } else {
      float pId = aMetaC.w;
      float parentRoll = getBoltStrobe(7.0, pId, rate);
      float pGrow = smoothstep(0.003, 0.045, dt);
      float subGrow = smoothstep(0.018, 0.072, dt);
      if (parentRoll < 0.30 || subGrow < 0.02) { gl_Position = vec4(2.0); return; }
      needSkyMain = true;
      skyMainU = clamp(0.44 + aMetaB.x * 0.46, 0.0, 1.0);
      needForkRoot = true;
      fpU = 0.46; fpSeed = 91.0 + pId * 4.7; fpSegs = 11.0; fpHz = 24.0; fpAmp = jitter * pGrow; fpEndMode = 1.0;
      forkGrow = subGrow;
      kSeed = vSubId * 6.7; kSegs = 7.0; kHz = 24.0; kAmp = jitter * 0.78 * subGrow; kEndMode = 1.0;
      widthTap = (1.0 - u * 0.86) * (1.0 - pAge * 0.52) * subGrow * pinch;
      accMix = 0.88;
    }

    halfW = widthBase * widthTap;
    float fadeOut = 1.0 - smoothstep(0.50, 1.0, pAge);
    float blink = role < 0.5 ? (0.85 + 0.55 * strobeRoll)
                : (role < 1.5 ? (0.62 + 0.78 * strobeRoll) : step(0.30, strobeRoll) * (0.80 + 0.58 * strobeRoll));
    fade = fadeOut * blink;
    boltFlash = (role < 0.5 ? (1.18 + 0.65 * step(0.46, strobeRoll)) : (0.98 + 0.62 * step(0.48, strobeRoll))) * rs;

  } else if (vType < 8.5) {
    if (uLightningMaskC.x < 0.5) { gl_Position = vec4(2.0); return; }
    float life = aMetaB.w * durScale;
    if (dt >= life) { gl_Position = vec4(2.0); return; }
    float p = dt / life;
    float az = aMetaA.z, yDir = aMetaA.w;
    if (uImpactMode < 1.5) yDir = abs(yDir) * 0.82 + 0.14;
    float rXZ = sqrt(max(0.01, 1.0 - min(0.98, yDir * yDir)));
    vec3 dir = normalize(vec3(cos(az) * rXZ, yDir, sin(az) * rXZ));
    float lenBase = aMetaB.x * uImpactScale, widthBase = aMetaB.y * uImpactScale, spd = aMetaB.z * uImpactScale;
    float tipDist = lenBase * (0.72 + 0.48 * (1.0 - safePow(1.0 - p, 2.2))) + spd * dt * 0.38;
    float tailDist = tipDist * safePow(p, 2.4) * 0.24;
    vec3 origin = vec3(0.0, uImpactMode > 1.5 ? 0.0 : uImpactHitHeight * 0.90, 0.0);
    baseCur  = origin + dir * mix(tailDist, tipDist, u);
    baseNext = origin + dir * mix(tailDist, tipDist, uN);
    kDir = dir; kSeed = vSubId * 3.9 + 141.0; kSegs = 6.0; kHz = 26.0; kAmp = aMetaC.y * uArcChaos * uImpactScale; kEndMode = 1.0;
    halfW = widthBase * (1.0 - u * 0.84) * (0.38 + 0.62 * sin(u * PI)) * (1.0 - p * 0.45) * pinch;
    fade = safePow(1.0 - p, 1.85);
    accMix = aMetaC.x;
    boltFlash = (1.15 + 0.48 * strobeRoll) * rs;

  } else if (vType < 9.5) {
    if (uLightningMaskC.y < 0.5) { gl_Position = vec4(2.0); return; }
    float life = aMetaB.w * durScale;
    if (dt >= life) { gl_Position = vec4(2.0); return; }
    float p = dt / life;
    isEmpRoot = true;
    needSkyMain = uSkyBoltHeight > 0.5;
    skyMainU = aMetaA.w;
    kSeed = 157.0 + vSubId * 6.3; kSegs = 8.0; kHz = 24.0; kAmp = 0.18 * uArcChaos * uImpactScale; kEndMode = 1.0;
    kClampEmpY = 1.0;
    float widthBase = 0.075 * uImpactScale;
    halfW = widthBase * (1.0 - safePow(u, 0.90) * 0.86) * smoothstep(0.0, 0.06, u) * (1.0 - p * 0.42) * pinch;
    float blink = step(0.26, strobeRoll) * (0.78 + 0.54 * strobeRoll);
    fade = smoothstep(0.0, 0.03, p) * (1.0 - smoothstep(0.50, 1.0, p)) * blink;
    accMix = aMetaC.x;
    boltFlash = (1.02 + 0.52 * step(0.50, strobeRoll)) * rs;

  } else {
    if (uLightningMaskC.z < 0.5) { gl_Position = vec4(2.0); return; }
    float mode = aMetaC.x;
    float az = aMetaA.z, reachR = aMetaA.w * uImpactScale, archH = aMetaB.x * uImpactScale;
    float widthBase = aMetaB.y * uImpactScale, life = aMetaB.z * durScale, jitter = aMetaB.w * uArcChaos * uImpactScale;
    float tId = aMetaC.w;

    if (mode > 4.5) {
      float dtR = dt - life;
      float rLife = 0.72 * durScale;
      if (dtR < 0.0 || dtR >= rLife) { gl_Position = vec4(2.0); return; }
      float pR = dtR / rLife;
      float spasmTick = floor(uVisualTime * 18.0 * rate + vSubId * 5.7 + uSeedOffset);
      float spasmOn = step(0.46, hash21(vec2(vSubId, spasmTick)));
      if (spasmOn < 0.5) { gl_Position = vec4(2.0); return; }
      float aSnap = az + spasmTick * 1.15;
      float baseY = uImpactMode > 1.5 ? 0.0 : 0.05;
      vec3 p0 = vec3(cos(aSnap) * 0.22 * uImpactScale, baseY, sin(aSnap) * 0.22 * uImpactScale);
      vec3 p1 = vec3(cos(aSnap + 0.55) * reachR, baseY, sin(aSnap + 0.55) * reachR);
      baseCur  = mix(p0, p1, u)  + vec3(0.0, sin(u  * PI) * archH, 0.0);
      baseNext = mix(p0, p1, uN) + vec3(0.0, sin(uN * PI) * archH, 0.0);
      kDir = p1 - p0; kSeed = vSubId + 121.0; kSegs = 11.0; kHz = 20.0; kAmp = jitter; kEndMode = 0.0; kClampGndY = 1.0;
      halfW = widthBase * (0.28 + 0.78 * sin(u * PI)) * pinch;
      fade = (1.0 - pR * 0.82) * spasmOn;
      accMix = aMetaC.z * 0.75;
      boltFlash = 1.24;
    } else {
      if (dt >= life) { gl_Position = vec4(2.0); return; }
      float p = dt / life;
      float widthTap = 1.0;
      vec3 dirXZ = vec3(cos(az), 0.0, sin(az));

      if (mode < 1.5) {
        float shoot = 0.42 + 0.64 * (1.0 - safePow(1.0 - min(1.0, p * 3.8), 2.4));
        vec3 p0 = vec3(0.0, uImpactMode > 1.5 ? 0.0 : uImpactHitHeight * 0.72, 0.0) + dirXZ * (0.20 * uImpactScale);
        vec3 p1 = vec3(0.0, archH * shoot, 0.0) + dirXZ * (reachR * shoot);
        if (mode < 0.5) {
          baseCur = mix(p0, p1, u); baseNext = mix(p0, p1, uN);
          kDir = p1 - p0; kSeed = tId * 5.1 + 53.0; kSegs = 11.0; kHz = 24.0; kAmp = jitter; kEndMode = 1.0;
          widthTap = (1.0 - safePow(u, 1.08) * 0.84) * smoothstep(0.0, 0.05, u);
          accMix = aMetaC.z * 0.72;
        } else {
          float uA = aMetaC.y, fAz = aMetaC.z;
          needForkRoot = true;
          fpBase = mix(p0, p1, uA); fpDir = p1 - p0; fpU = uA; fpSeed = tId * 5.1 + 53.0; fpSegs = 11.0; fpHz = 24.0; fpAmp = jitter; fpEndMode = 1.0;
          forkEndOffset = vec3(cos(fAz) * reachR * 0.52 * shoot, archH * 0.40 * shoot, sin(fAz) * reachR * 0.52 * shoot);
          kSeed = vSubId * 5.7 + 67.0; kSegs = 8.0; kHz = 24.0; kAmp = jitter * 0.82; kEndMode = 1.0;
          widthTap = 1.0 - safePow(u, 1.05) * 0.86;
          accMix = 0.85;
        }
      } else {
        float race = 0.44 + 0.60 * (1.0 - safePow(1.0 - min(1.0, p * 3.2), 2.2));
        float baseY = uImpactMode > 1.5 ? 0.0 : 0.12;
        float endY = uImpactMode > 1.5 ? (-0.95 * uImpactScale) : 0.06;
        vec3 p0 = vec3(0.0, baseY, 0.0) + dirXZ * (0.24 * uImpactScale);
        vec3 p1 = vec3(0.0, endY, 0.0) + dirXZ * (reachR * race);
        float sArch = uImpactMode > 1.5 ? -archH : archH;
        if (mode < 2.5) {
          baseCur  = mix(p0, p1, u)  + vec3(0.0, sin(u  * PI) * sArch, 0.0);
          baseNext = mix(p0, p1, uN) + vec3(0.0, sin(uN * PI) * sArch, 0.0);
          kDir = p1 - p0; kSeed = tId * 4.7 + 71.0; kSegs = 12.0; kHz = 24.0; kAmp = jitter; kEndMode = 0.0; kClampGndY = 1.0;
          widthTap = 0.36 + 0.70 * sin(u * PI);
          accMix = aMetaC.z * 0.72;
        } else {
          float uA = aMetaC.y, fAz = aMetaC.z;
          needForkRoot = true;
          fpBase = mix(p0, p1, uA) + vec3(0.0, sin(uA * PI) * sArch, 0.0);
          fpDir = p1 - p0; fpU = uA; fpSeed = tId * 4.7 + 71.0; fpSegs = 12.0; fpHz = 24.0; fpAmp = jitter; fpEndMode = 0.0; fpClampGndY = 1.0;
          forkEndOffset = vec3(cos(fAz) * reachR * 0.46 * race, 0.0, sin(fAz) * reachR * 0.46 * race);
          kSeed = vSubId * 5.3 + 89.0; kSegs = 8.0; kHz = 24.0; kAmp = jitter * 0.78; kEndMode = 1.0; kClampGndY = 1.0;
          widthTap = 1.0 - u * 0.84;
          accMix = 0.85;
        }
      }

      halfW = widthBase * widthTap * (1.0 - p * 0.38) * pinch;
      float isFork = (mode > 0.5 && mode < 1.5) || (mode > 2.5 && mode < 3.5) ? 1.0 : 0.0;
      float blink = isFork > 0.5 ? step(0.32, strobeRoll) * (0.80 + 0.58 * strobeRoll) : (0.66 + 0.74 * strobeRoll);
      fade = smoothstep(0.0, 0.025, p) * (1.0 - smoothstep(0.54, 1.0, p)) * blink;
      boltFlash = (0.98 + 0.62 * step(0.50, strobeRoll)) * rs;
    }
  }

  vec3 skyAnchor = vec3(0.0);
  if (needSkyMain) {
    float mainH = max(0.0, uSkyBoltHeight) * uImpactScale;
    float botY = uImpactMode > 1.5 ? (-0.14 * uImpactScale) : 0.02;
    float jAmp = 0.48 * min(1.35, mainH / 7.5) * uArcChaos * uImpactScale;
    skyAnchor = mix(vec3(0.0, mainH, 0.0), vec3(0.0, botY, 0.0), skyMainU)
              + fractalLightningOffset(skyMainU, vec3(0.0, -1.0, 0.0), 81.3, 18.0, 24.0, jAmp, 0.0, uVisualTime, rate, uSeedOffset);
  }

  if (isEmpRoot) {
    float p = dt / max(0.01, aMetaB.w * durScale);
    float ease = 1.0 - safePow(1.0 - p, 2.3);
    vec3 root = needSkyMain ? skyAnchor : vec3(0.0, (0.25 + (1.0 - aMetaA.w) * 1.4) * uImpactScale, 0.0);
    float reachR = aMetaB.x * uImpactScale, tipY = aMetaB.y, spinDir = aMetaB.z, az0 = aMetaA.z;
    float yTarget = (uImpactMode > 1.5 ? (tipY - 1.10) : tipY) * uImpactScale;
    float rC = reachR * ease * safePow(u,  0.85), azC = az0 + spinDir * (u  * 1.40 + dt * 2.4);
    float rN = reachR * ease * safePow(uN, 0.85), azN = az0 + spinDir * (uN * 1.40 + dt * 2.4);
    float yC = mix(root.y, yTarget, u)  + sin(u  * PI) * 0.32 * uImpactScale;
    float yN = mix(root.y, yTarget, uN) + sin(uN * PI) * 0.32 * uImpactScale;
    if (uImpactMode < 1.5) { yC = max(0.22, yC); yN = max(0.22, yN); }
    baseCur  = vec3(root.x + cos(azC) * rC, yC, root.z + sin(azC) * rC);
    baseNext = vec3(root.x + cos(azN) * rN, yN, root.z + sin(azN) * rN);
    kDir = normalize(vec3(cos(azC) * reachR, yTarget - root.y, sin(azC) * reachR));
  } else if (needSkyMain && !needForkRoot) {
    vec3 forkEnd = forkEndOffset;
    if (forkEnd.y < -500.0) forkEnd.y = max(1.2, skyAnchor.y + 1.10 * uImpactScale);
    baseCur  = mix(skyAnchor, forkEnd, u  * forkGrow);
    baseNext = mix(skyAnchor, forkEnd, uN * forkGrow);
    kDir = forkEnd - skyAnchor;
  } else if (needForkRoot) {
    if (needSkyMain) {
      float pAz = aMetaA.z, pReach = aMetaA.w * uImpactScale, pHitsG = aMetaC.y, subAz = aMetaC.z;
      float pId = aMetaC.w;
      float pGrow = smoothstep(0.003, 0.045, dt);
      float endY = pHitsG > 0.5 ? (uImpactMode > 1.5 ? (-1.55 - mod(pId, 3.0) * 0.62) * uImpactScale : 0.04) : max(1.2, skyAnchor.y + 1.10 * uImpactScale);
      vec3 pForkEnd = vec3(cos(pAz) * pReach, endY, sin(pAz) * pReach);
      fpBase = mix(skyAnchor, pForkEnd, fpU * pGrow);
      fpDir = pForkEnd - skyAnchor;
      forkEndOffset = vec3(cos(subAz) * pReach * 0.52, -0.42 * uImpactScale, sin(subAz) * pReach * 0.52);
    }
    vec3 fpDisp = fractalLightningOffset(fpU, fpDir, fpSeed, fpSegs, fpHz, fpAmp, fpEndMode, uVisualTime, rate, uSeedOffset);
    if (fpClampGndY > 0.5 && uImpactMode < 1.5) fpDisp.y = abs(fpDisp.y) * 0.55;
    vec3 root = fpBase + fpDisp;
    vec3 fEnd = root + forkEndOffset;
    if (needSkyMain && uImpactMode < 1.5) fEnd.y = max(0.06, fEnd.y);
    baseCur  = mix(root, fEnd, u  * forkGrow);
    baseNext = mix(root, fEnd, uN * forkGrow);
    kDir = fEnd - root;
  }

  vec3 b1, b2;
  chordBasis(kDir, b1, b2);
  float kTick = floor(uVisualTime * kHz * rate + (kSeed + uSeedOffset) * 13.7);
  float sTot = kSeed + uSeedOffset * 0.37;
  float macroSegs = max(3.0, floor(kSegs * 0.36));
  float microSegs = min(28.0, floor(kSegs * 1.75));
  vec3 dC = evalFractalBasis(kU,  b1, b2, sTot, macroSegs, kSegs, microSegs, kTick, kAmp, kEndMode);
  vec3 dN = evalFractalBasis(kUN, b1, b2, sTot, macroSegs, kSegs, microSegs, kTick, kAmp, kEndMode);
  if (kClampGndY > 0.5 && uImpactMode < 1.5) {
    dC.y = abs(dC.y) * 0.55;
    dN.y = abs(dN.y) * 0.55;
  }
  vec3 pCur  = baseCur  + dC;
  vec3 pNext = baseNext + dN;
  if (kClampEmpY > 0.5 && uImpactMode < 1.5) {
    pCur.y  = max(0.20, pCur.y);
    pNext.y = max(0.20, pNext.y);
  }

  float localImpactY = pCur.y;
  pCur  = uImpactOrigin + uImpactBasis * pCur;
  pNext = uImpactOrigin + uImpactBasis * pNext;

  float edgeAA = 1.0;
  vec3 finalWp = cameraRibbonWorldPos2Tap(pCur, pNext, duSign, side, halfW * 2.15, edgeAA);
  float fragTick = floor(uVisualTime * 24.0 * rate + vSubId * 3.1 + vType * 5.7 + uSeedOffset);
  float hotCool = clamp(fade * 1.32, 0.0, 1.0);
  vec3 arcTint = mix(uColorPrimary, uColorAccent, clamp(accMix, 0.0, 0.85));
  vLiveTint = mix(mix(uColorMid * 1.38, uColorAccent, 0.45), arcTint, safePow(hotCool, 0.65));
  vUvTick = vec4(uv, fract(fragTick * 0.19), fract(fragTick * 0.27));
  vMeta = vec4(fade, boltFlash, edgeAA, hotCool);
  vFlags = vec4(vType, localImpactY, isHero, 0.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(finalWp, 1.0);
}
`,or=`
uniform float uIntensity;
uniform float uGlowIntensity;
uniform float uImpactMode;
uniform sampler2D uNoiseTex;
uniform vec3 uColorCore;
uniform vec3 uColorMid;

varying vec4 vUvTick;
varying vec4 vMeta;
varying vec4 vFlags;
varying vec3 vLiveTint;

${k}

void main() {
  float vFade = vMeta.x;
  float signedCross = vUvTick.y * 2.0 - 1.0;
  float dA = abs(signedCross);
  if (vFade <= 0.004 || dA > 0.975) discard;

  float vType = vFlags.x;
  float vLocalImpactY = vFlags.y;
  float vIsHero = vFlags.z;
  float tipFade = vIsHero > 0.5
    ? (smoothstep(0.0, 0.16, vUvTick.x) * (uImpactMode > 1.5 ? smoothstep(1.0, 0.86, vUvTick.x) : smoothstep(1.0, 0.96, vUvTick.x)))
    : (smoothstep(0.0, 0.04, vUvTick.x) * (1.0 - smoothstep(0.88, 1.0, vUvTick.x)));
  float floorMask = (vType >= 6.5 && uImpactMode < 1.5) ? smoothstep(-0.02, 0.07, vLocalImpactY) : 1.0;
  float maskVis = tipFade * floorMask * vFade * vMeta.z;
  if (maskVis < 0.008) discard;

  float glowScale = clamp(uGlowIntensity, 0.0, 2.0);
  vec4 n = texture2D(uNoiseTex, vec2(vUvTick.x * 5.6 + vUvTick.z, vUvTick.y * 1.4));

  // Component A: Edge-less soft atmospheric plasma scatter (NormalBlending equivalent!)
  float eA = exp(-dA * dA * 3.4);
  float scatter = eA * (1.0 - smoothstep(0.58, 1.0, dA));
  float innerScatter = eA * eA * eA;
  float alphaA = clamp(scatter * (0.14 + 0.20 * glowScale) * (0.78 + 0.32 * n.b) * maskVis, 0.0, 0.34);

  // Component B: Non-outlined micro-serrated incandescent fractal core (AdditiveBlending equivalent!)
  float coreCross = signedCross * 2.15;
  float absCore = abs(coreCross);
  float alphaB = 0.0;
  vec3 colB = vec3(0.0);
  if (absCore < 1.0) {
    vec4 n2 = texture2D(uNoiseTex, vec2(vUvTick.x * 11.2 - vUvTick.w, (coreCross * 0.5 + 0.5) * 2.2 + 0.37));
    float microWarp = (n.g - 0.5) * 0.24 + (n2.b - 0.5) * 0.16;
    float d = abs(coreCross + microWarp);
    float coreExp = vIsHero > 0.5 ? 36.0 : 54.0;
    float filament = exp(-d * d * coreExp);
    float innerGlow = exp(-d * 6.4) * (vIsHero > 0.5 ? 0.68 : 0.56);
    float outerGlow = exp(-d * 2.4) * (vIsHero > 0.5 ? 0.38 : 0.26) * glowScale;
    float dMicro = abs(coreCross - microWarp * 1.55 + (n.r - 0.5) * 0.42);
    float microStrand = exp(-dMicro * dMicro * 115.0) * 0.46 * smoothstep(0.36, 0.86, n.b);
    float edgeFade = 1.0 - smoothstep(0.76, 1.0, absCore);
    float energy = (filament * 0.98 + innerGlow * 0.90 + outerGlow + microStrand * 0.85) * (0.82 + 0.28 * n.b) * edgeFade;
    alphaB = clamp(energy * maskVis, 0.0, 1.0);
    if (alphaB > 0.004) {
      colB = mix(uColorMid * 1.35, vLiveTint, clamp(innerGlow * 1.45 + filament + microStrand, 0.0, 1.0));
      colB = mix(colB, uColorCore, clamp((filament * 0.94 + microStrand * 0.72) * vMeta.w, 0.0, 0.98));
      colB = plasmaTone(colB * uIntensity * vMeta.y * (0.98 + 0.24 * glowScale));
    }
  }

  if (alphaA + alphaB < 0.012) discard;
  vec3 colA = plasmaTone(mix(uColorMid * 1.25, vLiveTint, clamp(innerScatter * 0.85 + 0.15, 0.0, 1.0)) * uIntensity * (0.92 + 0.22 * glowScale));
  gl_FragColor = vec4(colA * alphaA + colB * alphaB, alphaA);
}
`,sr=`
uniform float uVisualTime;
uniform float uSeedOffset;
uniform float uChargeTime;
uniform float uChargeDur;
uniform float uChargeFrac;
uniform float uLaunchAge;
uniform float uFlightAge;
uniform float uFlightEndAge;
uniform float uDartVisible;
uniform float uImpactAge;
uniform float uImpactDur;
uniform float uStopFade;
uniform float uTrailSpeed;
uniform float uSkyBoltHeight;
uniform float uImpactScale;
uniform float uImpactMode;
uniform float uImpactHitHeight;
uniform vec3 uMuzzleOrigin;
uniform mat3 uMuzzleBasis;
uniform vec3 uDartOrigin;
uniform mat3 uDartBasis;
uniform vec3 uImpactOrigin;
uniform mat3 uImpactBasis;
uniform float uDensity;
uniform float uGlowIntensity;
uniform float uFlickerRate;
uniform vec3 uBillboardMask;

attribute vec4 aSpawn;
attribute vec4 aMotion;
attribute vec4 aVisual;

varying vec2 vUv;
varying float vAge;
varying float vRole;
varying float vSubType;
varying float vSeed;
varying float vStrobe;

${k}
${j}
${M}
${N}
${P}

void main() {
  vUv = uv;
  vRole = aVisual.w;
  vSubType = aVisual.y;
  vSeed = aVisual.z;
  vStrobe = 1.0;

  float mask = vRole < 0.5 ? uBillboardMask.x : (vRole < 1.5 ? uBillboardMask.y : uBillboardMask.z);
  if (mask < 0.5) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  float rate = max(0.25, uFlickerRate);
  float glowScale = clamp(uGlowIntensity, 0.0, 2.0);
  float durScale = max(0.35, uImpactDur / 1.65);
  vec3 center = vec3(0.0);
  float sz = aVisual.x;
  float rot = vSeed;
  vec2 aspect = vec2(1.0, 1.0);
  float age = 0.0;

  if (vRole < 0.5) {
    float tick = floor(uVisualTime * 24.0 * rate + vSubType * 5.0 + uSeedOffset);
    float sRoll = hash21(vec2(vSubType + 1.7, tick));
    vec3 stopSt = evalElectricStopStrobe(uStopFade, uVisualTime, rate, uSeedOffset, vSubType + 1.3);
    vStrobe = (0.80 + 0.52 * step(0.40, sRoll)) * stopSt.z;

    if (vSubType < 0.5) {
      if (uChargeDur <= 0.01 || stopSt.x < 0.5) { gl_Position = vec4(2.0); return; }
      age = clamp(uChargeFrac / max(0.01, aMotion.w), 0.0, 1.0);
      if (uChargeFrac >= aMotion.w) { gl_Position = vec4(2.0); return; }
      center = uMuzzleOrigin;
      sz *= (0.85 + 0.55 * (1.0 - safePow(1.0 - age, 3.0))) * (1.0 - age * 0.65) * (0.28 + 0.72 * glowScale) * stopSt.x;
      aspect = vec2(1.45, 0.36);
      rot = 0.0;
    } else if (vSubType < 1.5) {
      if (uChargeDur <= 0.01 || uChargeFrac < aSpawn.w || uChargeFrac >= aSpawn.w + aMotion.w || stopSt.x < 0.5) { gl_Position = vec4(2.0); return; }
      age = (uChargeFrac - aSpawn.w) / max(0.01, aMotion.w);
      center = uMuzzleOrigin + uMuzzleBasis * vec3(evalForgeFrontX(uChargeFrac), 0.0, 0.0);
      sz *= (0.58 + 0.36 * sin(age * PI)) * vStrobe * (0.28 + 0.72 * glowScale) * stopSt.x;
      rot = sRoll * PI * 0.5;
    } else if (vSubType < 2.5) {
      if (uChargeDur <= 0.01 || uChargeFrac < aSpawn.w || uLaunchAge > 0.04 || stopSt.x < 0.5) { gl_Position = vec4(2.0); return; }
      age = clamp((uChargeFrac - aSpawn.w) / max(0.01, aMotion.w), 0.0, 1.0);
      center = uMuzzleOrigin + uMuzzleBasis * vec3(0.22, 0.0, 0.0);
      sz *= (0.45 + 1.05 * safePow(age, 1.4)) * (0.26 + 0.74 * glowScale) * stopSt.x;
      aspect = vec2(1.80, 0.22);
      rot = 0.0;
    } else {
      if (uLaunchAge < 0.0 || uLaunchAge >= aMotion.w) { gl_Position = vec4(2.0); return; }
      age = uLaunchAge / max(0.01, aMotion.w);
      center = uMuzzleOrigin + uMuzzleBasis * vec3(0.30, 0.0, 0.0);
      sz *= (0.82 + 0.68 * (1.0 - safePow(1.0 - age, 2.6))) * (1.0 - age * 0.58) * (0.28 + 0.72 * glowScale);
      rot = sRoll * PI * 0.5;
    }
  } else if (vRole < 1.5) {
    float tick = floor(uVisualTime * 24.0 * rate + vSubType * 3.7 + uSeedOffset);
    float sRoll = hash21(vec2(vSubType + 4.3, tick));
    vStrobe = 0.82 + 0.50 * step(0.44, sRoll);

    if (vSubType < 3.5) {
      vec3 stopSt = evalElectricStopStrobe(uStopFade, uVisualTime, rate, uSeedOffset, vSubType + 3.1);
      if (uDartVisible < 0.5 || uFlightAge < 0.0 || glowScale < 0.01 || stopSt.x < 0.5) { gl_Position = vec4(2.0); return; }
      age = 0.5;
      center = uDartOrigin + uDartBasis * vec3(aSpawn.x, 0.0, 0.0);
      sz *= glowScale * (0.88 + 0.24 * sRoll) * (0.82 + 0.35 * (stopSt.z - 1.0));
      vStrobe *= stopSt.z;
      rot = 0.0;
      if (vSubType > 2.2 && vSubType < 2.8) aspect = vec2(1.65, 0.62);
    } else {
      float life = aMotion.w * durScale;
      if (uImpactAge < 0.0 || uImpactAge >= life) { gl_Position = vec4(2.0); return; }
      age = uImpactAge / max(0.01, life);
      float rs = evalReturnStroke(uImpactAge);

      if (vSubType < 5.8) {
        vec3 pRel = vec3(0.0, vSubType > 5.2 ? (uImpactMode > 1.5 ? 0.0 : 0.14) : (uImpactMode > 1.5 ? 0.0 : uImpactHitHeight), 0.0);
        center = uImpactOrigin + uImpactBasis * pRel;
        float burstGrow = 0.78 + 0.48 * (1.0 - safePow(1.0 - age, 3.0));
        sz *= burstGrow * uImpactScale * (0.32 + 0.68 * glowScale) * (0.88 + 0.18 * rs);
        rot = floor(uVisualTime * 20.0 * rate) * 0.42 + vSeed;
      } else if (vSubType < 7.5) {
        if (glowScale < 0.01 || (vSubType > 6.5 && uSkyBoltHeight <= 0.2)) { gl_Position = vec4(2.0); return; }
        float yH = vSubType > 6.5 ? (aSpawn.y * min(1.3, uSkyBoltHeight / 8.5)) : (aSpawn.y - (uImpactMode > 1.5 ? 0.18 : 0.0));
        vec3 pRel = vec3(0.0, yH * uImpactScale, 0.0);
        center = uImpactOrigin + uImpactBasis * pRel;
        sz *= (0.58 + 0.58 * sin(age * PI)) * (0.82 + 0.36 * sRoll) * uImpactScale * glowScale;
        rot = 0.0;
        if (vSubType > 6.5) aspect = vec2(0.55, 1.70);
      } else {
        vec3 pRel = vec3(0.0, uImpactMode > 1.5 ? 0.0 : uImpactHitHeight, 0.0);
        center = uImpactOrigin + uImpactBasis * pRel;
        sz *= (0.90 + 0.46 * (1.0 - age)) * uImpactScale * (0.30 + 0.70 * glowScale) * (0.88 + 0.18 * rs);
        aspect = vec2(1.75, 0.18);
        rot = 0.0;
      }
    }
  } else {
    float dustHash = hash21(vec2(vSeed * 13.7, aSpawn.w * 7.3));
    if (dustHash > uDensity) { gl_Position = vec4(2.0); return; }

    if (vSubType < 0.5) {
      // Muzzle charge dust (clock continues ticking after launch so motes finish & vanish cleanly before Act 3!)
      if (uChargeTime < 0.0 || uChargeDur <= 0.01 || uStopFade <= 0.01) { gl_Position = vec4(2.0); return; }
      float chargeClock = uChargeTime + max(0.0, uLaunchAge);
      float dt = chargeClock - aSpawn.w * uChargeDur;
      age = dt / max(0.01, aMotion.w);
      if (age < 0.0 || age >= 1.0) { gl_Position = vec4(2.0); return; }
      vec3 pRel = aSpawn.xyz + aMotion.xyz * dt;
      center = uMuzzleOrigin + uMuzzleBasis * pRel;
      sz *= uStopFade;
    } else if (vSubType < 1.5) {
      // Continuous world-space curved-trail flight dust
      if (uFlightAge <= 0.005 || uTrailLen < 0.12) { gl_Position = vec4(2.0); return; }
      float life = aMotion.w;
      float cycle = uFlightAge / life + aSpawn.w;
      float birthAge = (floor(cycle) - aSpawn.w) * life;
      if (birthAge < 0.0 || (uFlightEndAge >= 0.0 && birthAge > uFlightEndAge)) { gl_Position = vec4(2.0); return; }
      float dt = uFlightAge - birthAge;
      age = dt / life;
      if (age < 0.0 || age >= 1.0) { gl_Position = vec4(2.0); return; }
      float activeFlightAtBirth = uFlightEndAge >= 0.0 ? max(0.0, uFlightEndAge - birthAge) : dt;
      float dBack = activeFlightAtBirth * uTrailSpeed;
      if (dBack > uTrailLen + 0.10) { gl_Position = vec4(2.0); return; }
      vec3 tang, b1, b2;
      vec3 trailP = sampleTrailPos(dBack / max(0.05, uTrailLen), tang);
      chordBasis(tang, b1, b2);
      center = trailP + b1 * aSpawn.x + b2 * aSpawn.y + (tang * (-aMotion.x) + b1 * aMotion.y + b2 * aMotion.z) * dt;
    } else {
      // Impact dust
      float life = aMotion.w * durScale;
      float dt = uImpactAge - aSpawn.w;
      age = dt / max(0.01, life);
      if (uImpactAge < 0.0 || age < 0.0 || age >= 1.0) { gl_Position = vec4(2.0); return; }
      vec3 pRel = vec3(aSpawn.x, aSpawn.y - (uImpactMode > 1.5 ? 0.72 : 0.0), aSpawn.z) * uImpactScale;
      pRel += aMotion.xyz * (dt * uImpactScale) + vec3(0.0, 0.20 * dt * dt, 0.0);
      if (uImpactMode < 1.5) pRel.y = max(0.05, pRel.y);
      center = uImpactOrigin + uImpactBasis * pRel;
    }

    float twinkle = step(0.32, hash21(vec2(vSeed, floor(uVisualTime * 24.0 * rate + vSeed * 5.0 + uSeedOffset))));
    vStrobe = 0.34 + 0.96 * twinkle;
    sz *= (1.0 - safePow(age, 1.65)) * (0.65 + 0.45 * twinkle);
  }

  vAge = age;
  vec2 corner = rot2(rot) * (position.xy * aspect) * sz;
  vec3 centerW = (modelMatrix * vec4(center, 1.0)).xyz;
  float mScale = length(vec3(modelMatrix[1][0], modelMatrix[1][1], modelMatrix[1][2]));
  vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 camUp    = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vec3 wp = centerW + (camRight * corner.x + camUp * corner.y) * mScale;

  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}
`,cr=`
uniform float uIntensity;
uniform float uGlowIntensity;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorMid;
uniform vec3 uColorAccent;

varying vec2 vUv;
varying float vAge;
varying float vRole;
varying float vSubType;
varying float vSeed;
varying float vStrobe;

${k}

void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  if (r > 1.0) discard;

  float edgeSoft = 1.0 - smoothstep(0.68, 1.0, r);
  float glowScale = clamp(uGlowIntensity, 0.0, 2.0);
  float env = 1.0;
  vec3 col = uColorPrimary;
  float strength = 0.0;

  if (vRole < 0.5) {
    if (vSubType < 0.5 || (vSubType > 1.5 && vSubType < 2.5)) {
      float streak = exp(-abs(p.y) * 9.5) * exp(-abs(p.x) * 2.4);
      float core = exp(-r * r * 18.0);
      env = vSubType < 0.5 ? (1.0 - safePow(vAge, 0.75)) : (smoothstep(0.0, 0.25, vAge) * (1.0 - smoothstep(0.84, 1.0, vAge)));
      strength = (streak * 0.90 + core * 0.95) * env * edgeSoft * (0.30 + 0.58 * glowScale);
      col = mix(uColorMid * 1.25, mix(uColorPrimary, uColorAccent, 0.35), clamp(streak + core, 0.0, 1.0));
      col = mix(col, uColorCore, clamp(core * 0.98 + streak * 0.65, 0.0, 1.0));
    } else {
      float core = exp(-r * r * 16.0);
      float halo = exp(-r * r * 3.8) * 0.44 * glowScale;
      float rays = (exp(-abs(p.y) * 26.0) * exp(-abs(p.x) * 3.6) + exp(-abs(p.x) * 26.0) * exp(-abs(p.y) * 3.6) * 0.85) * 0.78;
      env = vSubType < 1.5 ? (smoothstep(0.0, 0.12, vAge) * (1.0 - smoothstep(0.86, 1.0, vAge))) : (1.0 - safePow(vAge, 0.85));
      strength = (core * 0.94 + rays + halo) * env * edgeSoft * (0.26 + 0.58 * glowScale);
      col = mix(uColorMid * 1.18, mix(uColorPrimary, uColorAccent, 0.45), clamp(core + rays * 0.9, 0.0, 1.0));
      col = mix(col, uColorCore, clamp(core * 0.96 + rays * 0.65, 0.0, 1.0));
    }
  } else if (vRole < 1.5) {
    if (vSubType < 3.5) {
      float outerBloom = exp(-r * r * 3.4) * 0.46;
      float innerGlow = exp(-r * r * 11.5) * 0.44;
      float streak = exp(-abs(p.y) * 16.0) * exp(-abs(p.x) * 3.4) * 0.36;
      strength = (outerBloom + innerGlow + streak) * edgeSoft * 0.68 * glowScale;
      col = mix(uColorMid * 1.25, mix(uColorPrimary, uColorAccent, vSubType > 2.8 ? 0.55 : 0.25), clamp(innerGlow * 1.6 + outerBloom, 0.0, 1.0));
      col = mix(col, uColorCore, exp(-r * r * 18.0) * 0.58);
    } else if (vSubType < 5.8) {
      float core = exp(-r * r * 15.0);
      float aura = exp(-r * r * 3.8) * 0.40 * glowScale;
      float crossH = exp(-abs(p.y) * 24.0) * exp(-abs(p.x) * 2.8);
      float crossV = exp(-abs(p.x) * 20.0) * exp(-abs(p.y) * 3.2);
      vec2 d = rot2(0.785398) * p;
      float diag = (exp(-abs(d.y) * 30.0) * exp(-abs(d.x) * 4.6) + exp(-abs(d.x) * 30.0) * exp(-abs(d.y) * 4.6)) * 0.64;
      env = 1.0 - safePow(vAge, 0.80);
      strength = (core * 0.98 + (crossH + crossV * 0.85 + diag) * 0.82 + aura) * env * edgeSoft * (0.34 + 0.52 * glowScale);
      col = mix(uColorMid * 1.20, mix(uColorPrimary, uColorAccent, 0.42), clamp(core + crossH + diag, 0.0, 1.0));
      col = mix(col, uColorCore, clamp(core * 0.98 + (crossH + crossV) * 0.64, 0.0, 1.0));
    } else if (vSubType < 7.5) {
      float core = exp(-r * r * 9.5) * 0.46;
      float halo = exp(-r * r * 3.2) * 0.34;
      env = smoothstep(0.0, 0.05, vAge) * (1.0 - smoothstep(0.48, 1.0, vAge));
      strength = (core + halo) * env * edgeSoft * 0.68 * glowScale;
      col = mix(uColorMid * 1.25, mix(uColorPrimary, uColorAccent, vSubType < 6.5 ? 0.45 : 0.25), clamp(core * 1.8, 0.0, 1.0));
      col = mix(col, uColorCore, exp(-r * r * 16.0) * 0.62);
    } else {
      float streak = exp(-abs(p.y) * 8.0) * exp(-abs(p.x) * 2.6);
      env = 1.0 - safePow(vAge, 0.72);
      strength = streak * 0.88 * env * edgeSoft * (0.30 + 0.56 * glowScale);
      col = mix(uColorPrimary, uColorAccent, 0.42);
      col = mix(col, uColorCore, exp(-r * r * 10.0) * 0.94);
    }
  } else {
    float diamond = exp(-(abs(p.x) + abs(p.y)) * 5.2);
    float core = exp(-r * r * 22.0);
    env = smoothstep(0.0, 0.12, vAge) * (1.0 - smoothstep(0.55, 1.0, vAge));
    strength = (core * 0.94 + diamond * 0.74) * env * edgeSoft * vStrobe * (0.42 + 0.48 * glowScale);
    col = mix(uColorPrimary, uColorAccent, vSubType > 0.5 ? 0.72 : 0.12);
    col = mix(col, uColorCore, core * 0.94);
  }

  if (strength < 0.008) discard;
  vec3 finalCol = plasmaTone(col * uIntensity * vStrobe * (0.42 + 0.68 * strength));
  gl_FragColor = vec4(finalCol, clamp(strength * 0.82, 0.0, 0.94));
}
`;return e.PLASMA_DART=_,e.PLASMA_DART_DEFAULTS=u,e.PLASMA_DART_DURATION=h,e.PLASMA_DART_MAX_PARTICLES=312,e.PLASMA_DART_TIMING=g,e.PLASMA_DART_TIP_OFFSET=l,e.clearPlasmaDartSharedCache=function(){for(let e of re.values())e.texture.dispose(),e.groundTexture.dispose();re.clear();for(let e of st.values())for(let t of Object.values(e.geos))t.dispose();st.clear()},e.createPlasmaDartEffect=function(e={},n){var r;let i=!!(e&&typeof e==`object`&&(`id`in e||`lifecycle`in e||`burst`in e)),a=i?e:null,o=i?n&&typeof n==`object`?n:{}:e&&typeof e==`object`?e:{},s=te(o),c=o.colorPrimary??o.color;!c||C(c,u.colorPrimary)===u.colorPrimary||o.colorMid||o.colorDeep||o.colorCore||o.colorAccent||Object.assign(s,ne(s.colorPrimary));let g=(Number.isFinite(o.seed)?o.seed:Number.isFinite(a?.seed)?a.seed:u.seed)|0||u.seed,b=!!o.frustumCulled,S=o.retainSharedCache===void 0||!!o.retainSharedCache,ie=Number.isInteger(o.variationSeed)?o.variationSeed>>>0:g>>>0,T=new t.Group;T.name=a?.id||`PlasmaDartVFX`;let ae=new t.Group;ae.name=`PlasmaDartAxisWrapper`;let E=new t.Group;E.name=`PlasmaDartRoot`,ae.add(E),T.add(ae);let le=new t.Group;le.name=`CastMuzzleAnchor`;let ue=new t.Group;ue.name=`DartTrajectoryAnchor`;let de=new t.Group;de.name=`ImpactSurfaceAnchor`;let et=((r=re.get(g))||(r={seed:g,refs:0,texture:oe(g),groundTexture:se(g)},re.set(g,r)),r.refs++,r);new t.Vector3(1,0,0);let tt=new t.Vector3(0,1,0),D=new t.Vector3,O=new t.Vector3,nt=new t.Vector3,rt=new t.Vector3,it=new t.Vector3,at=new t.Vector3;new t.Quaternion,new t.Quaternion;let ot=new t.Quaternion,st=new t.Matrix4,k=new t.Matrix4,A=new t.Euler(0,0,0,`YXZ`),j=new Float32Array(64),M=new Float32Array(64),N=new Float32Array(64),P=new Float32Array(64),rr=0,lr=0,ur=0,dr=0,ei=0,ti=!1,ni=!1,ri=!0,ii=!1,ai=0,F=new Float32Array(64),oi=new Float32Array(64),si=-1,ci=[NaN,NaN,NaN,NaN],li=[NaN,NaN,NaN,NaN],ui=[NaN,NaN,NaN,NaN],I=new Float32Array(65),di=new Float32Array(65),L=new Float32Array(65),ea=new Float32Array(65),R={uVisualTime:{value:0},uSeedOffset:{value:ie%1e3*.137},uChargeTime:{value:0},uChargeDur:{value:s.chargeDuration},uChargeFrac:{value:0},uLaunchAge:{value:-1},uFlightAge:{value:-1},uFlightEndAge:{value:-1},uDartVisible:{value:0},uImpactAge:{value:-1},uImpactDur:{value:s.impactDuration},uStopFade:{value:1},uTrailFade:{value:0},uTrailLen:{value:0},uTrailSpeed:{value:s.travelSpeed},uTrailPts:{value:oi},uSkyBoltHeight:{value:s.skyBoltHeight},uIntensity:{value:s.intensity},uArcChaos:{value:s.arcChaos},uFlickerRate:{value:s.flickerRate},uTrailIntensity:{value:s.trailIntensity},uImpactScale:{value:s.impactScale},uImpactMode:{value:0},uImpactHitHeight:{value:d[1]},uMuzzleOrigin:{value:new t.Vector3(d[0],d[1],d[2])},uMuzzleBasis:{value:new t.Matrix3},uDartOrigin:{value:new t.Vector3(d[0],d[1],d[2])},uDartBasis:{value:new t.Matrix3},uImpactOrigin:{value:new t.Vector3(f[0],0,f[2])},uImpactBasis:{value:new t.Matrix3},uDensity:{value:s.density},uGlowIntensity:{value:s.glowIntensity},uNoiseTex:{value:et.texture},uGroundTex:{value:et.groundTexture},uColorCore:{value:new t.Color(s.colorCore)},uColorPrimary:{value:new t.Color(s.colorPrimary)},uColorMid:{value:new t.Color(s.colorMid)},uColorDeep:{value:new t.Color(s.colorDeep)},uColorAccent:{value:new t.Color(s.colorAccent)},uDartLayerMask:{value:new t.Vector3(1,1,1)},uSheathCoreMask:{value:new t.Vector3(1,1,1)},uVaporMask:{value:1},uSparkMask:{value:1},uShockConeMask:{value:new t.Vector2(1,1)},uLightningMaskA:{value:new t.Vector4(1,1,1,1)},uLightningMaskB:{value:new t.Vector4(1,1,1,1)},uLightningMaskC:{value:new t.Vector3(1,1,1)},uBillboardMask:{value:new t.Vector3(1,1,1)}},ta=null,na=v[s.quality],ra=[],ia=[],aa=[],oa=null,sa=null,ca=null,la=null,ua=null,da=null,eo=null,to=null,no=null,ro=null,io=null,ao=null,oo=null,so=null,co=null,lo=null,uo=null,es=null,ts=null,ns=null,rs={},is={},as=!0,os=new t.Vector3(0,1,0),ss=e=>{let t={};for(let n=0;n<e.length;n++)t[e[n]]=R[e[n]];return t},cs=(e,n,r,i={})=>{let a=i.uniformKeys?ss(i.uniformKeys):R,o=new t.ShaderMaterial({name:e,vertexShader:n,fragmentShader:r,uniforms:a,transparent:i.transparent===void 0||i.transparent,depthWrite:i.depthWrite!==void 0&&i.depthWrite,depthTest:i.depthTest===void 0||i.depthTest,blending:i.blending===void 0?t.NormalBlending:i.blending,blendEquation:i.blendEquation===void 0?t.AddEquation:i.blendEquation,blendSrc:i.blendSrc===void 0?t.SrcAlphaFactor:i.blendSrc,blendDst:i.blendDst===void 0?t.OneMinusSrcAlphaFactor:i.blendDst,blendEquationAlpha:i.blendEquationAlpha===void 0?t.AddEquation:i.blendEquationAlpha,blendSrcAlpha:i.blendSrcAlpha===void 0?t.SrcAlphaFactor:i.blendSrcAlpha,blendDstAlpha:i.blendDstAlpha===void 0?t.OneMinusSrcAlphaFactor:i.blendDstAlpha,side:i.side===void 0?t.DoubleSide:i.side,toneMapped:!1});return ra.push(o),o},ls=e=>{let n=ta,r=ra,i=ia,a=aa;ra=[],ia=[],aa=[],ta=ct(g,e),na=ta.profile;let o=ta.geos;ua=o.plasmaSheathAndVortex.userData.ranges,oo=o.shockCones.userData.ranges,es=o.realLightningMega.userData.ranges,E.clear(),le.clear(),ue.clear(),de.clear(),E.add(le,ue,de);let s=(e,n,r,i,a)=>{let o=new t.Mesh(r,i);return o.name=e,o.renderOrder=a,o.frustumCulled=b,n.add(o),rs[e]=o,e in is||(is[e]=!0),o},c=(e,t)=>{rs[e]=t,e in is||(is[e]=!0)},l=ut(o.castAccelerator);aa.push(l),oa=s(`railgunCaliperStages`,le,l,cs(`castaccel`,tn,nn,{blending:t.AdditiveBlending,uniformKeys:[`uVisualTime`,`uSeedOffset`,`uChargeFrac`,`uLaunchAge`,`uStopFade`,`uArcChaos`,`uFlickerRate`,`uIntensity`,`uGlowIntensity`,`uNoiseTex`,`uColorCore`,`uColorPrimary`,`uColorMid`,`uColorDeep`,`uColorAccent`]}),4);let u=ut(o.dartSolidAssembly);aa.push(u),sa=s(`railgunCoreBolt`,ue,u,cs(`dartsolid`,rn,an,{transparent:!1,depthWrite:!0,blending:t.NoBlending,side:t.FrontSide,uniformKeys:[`uVisualTime`,`uSeedOffset`,`uChargeFrac`,`uDartVisible`,`uStopFade`,`uArcChaos`,`uFlickerRate`,`uDartLayerMask`,`uIntensity`,`uGlowIntensity`,`uNoiseTex`,`uColorCore`,`uColorPrimary`,`uColorMid`,`uColorDeep`,`uColorAccent`]}),1),c(`orbitingCapacitorNodes`,sa),c(`plasmaDischargeFins`,sa),la=ut(o.plasmaSheathAndVortex),ia.push(la),ca=s(`plasmaCoronaSheath`,E,la,cs(`sheathvortex`,on,sn,{transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.DoubleSide,uniformKeys:`uVisualTime.uSeedOffset.uFlickerRate.uChargeFrac.uLaunchAge.uDartVisible.uImpactAge.uImpactDur.uImpactScale.uImpactMode.uStopFade.uMuzzleOrigin.uMuzzleBasis.uDartOrigin.uDartBasis.uImpactOrigin.uImpactBasis.uSheathCoreMask.uIntensity.uGlowIntensity.uNoiseTex.uColorCore.uColorPrimary.uColorMid.uColorDeep.uColorAccent`.split(`.`)}),6),c(`forgeWeldingCollar`,ca),c(`empPlasmaVortex`,ca);let d=ut(o.impactSurface);aa.push(d),da=s(`impactSurfaceRupture`,de,d,cs(`surfacerupture`,`
uniform float uImpactScale;
varying vec2 vUv;

void main() {
  vUv = uv;
  vec3 pos = vec3(position.x * uImpactScale, position.y, position.z * uImpactScale);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`,cn,{blending:t.NormalBlending,uniformKeys:[`uVisualTime`,`uSeedOffset`,`uImpactAge`,`uImpactDur`,`uImpactScale`,`uIntensity`,`uGlowIntensity`,`uFlickerRate`,`uNoiseTex`,`uGroundTex`,`uColorCore`,`uColorPrimary`,`uColorMid`,`uColorDeep`,`uColorAccent`]}),3),to=dt(o.ozoneVapor),ia.push(to),eo=s(`ozoneStormSmoke`,E,to,cs(`ozonevapor`,ln,un,{blending:t.NormalBlending,uniformKeys:[`uVisualTime`,`uSeedOffset`,`uFlightAge`,`uFlightEndAge`,`uImpactAge`,`uImpactDur`,`uImpactScale`,`uImpactMode`,`uTrailSpeed`,`uTrailPts`,`uTrailLen`,`uImpactOrigin`,`uImpactBasis`,`uTrailIntensity`,`uVaporMask`,`uIntensity`,`uFlickerRate`,`uNoiseTex`,`uColorPrimary`,`uColorMid`,`uColorDeep`,`uColorAccent`]}),5),ro=dt(o.ballisticSparks),ia.push(ro),no=s(`ballisticElectricSparks`,E,ro,cs(`sparks3d`,dn,er,{transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.FrontSide,uniformKeys:`uVisualTime.uSeedOffset.uChargeTime.uChargeDur.uLaunchAge.uFlightAge.uFlightEndAge.uImpactAge.uImpactDur.uImpactScale.uImpactMode.uTrailSpeed.uTrailPts.uTrailLen.uMuzzleOrigin.uMuzzleBasis.uImpactOrigin.uImpactBasis.uDensity.uSparkMask.uIntensity.uFlickerRate.uColorCore.uColorPrimary.uColorMid.uColorAccent`.split(`.`)}),11),ao=ut(o.shockCones),ia.push(ao),io=s(`launchRailBlastRings`,E,ao,cs(`shockcones`,tr,nr,{blending:t.NormalBlending,uniformKeys:[`uVisualTime`,`uSeedOffset`,`uLaunchAge`,`uFlightAge`,`uDartVisible`,`uStopFade`,`uMuzzleOrigin`,`uMuzzleBasis`,`uDartOrigin`,`uDartBasis`,`uArcChaos`,`uFlickerRate`,`uShockConeMask`,`uIntensity`,`uGlowIntensity`,`uNoiseTex`,`uColorCore`,`uColorPrimary`,`uColorMid`,`uColorAccent`]}),7),c(`machIonBowCone`,io);let f={transparent:!0,depthWrite:!1,blending:t.CustomBlending,blendEquation:t.AddEquation,blendSrc:t.OneFactor,blendDst:t.OneMinusSrcAlphaFactor,blendEquationAlpha:t.AddEquation,blendSrcAlpha:t.OneFactor,blendDstAlpha:t.OneMinusSrcAlphaFactor,side:t.DoubleSide};co=ut(o.realLightningMega),ia.push(co),so=s(`chargeSnapArcs`,E,co,cs(`lightningflight`,ir,or,{...f,uniformKeys:`uVisualTime.uSeedOffset.uChargeFrac.uLaunchAge.uFlightAge.uFlightEndAge.uDartVisible.uStopFade.uTrailFade.uTrailSpeed.uTrailPts.uTrailLen.uArcChaos.uFlickerRate.uTrailIntensity.uMuzzleOrigin.uMuzzleBasis.uDartOrigin.uDartBasis.uLightningMaskA.uLightningMaskB.uImpactMode.uIntensity.uGlowIntensity.uNoiseTex.uColorCore.uColorPrimary.uColorMid.uColorAccent`.split(`.`)}),9),c(`chargeSpiralWhips`,so),c(`dartBodyLightning`,so),c(`airborneCrownArcs`,so),c(`helicalPlasmaStreams`,so),c(`wakeForkedLightning`,so),c(`hypersonicShockArcs`,so),uo=ut(o.realLightningMega),ia.push(uo),lo=s(`orbitalSkyThunderbolts`,E,uo,cs(`lightningimpact`,ar,or,{...f,uniformKeys:[`uVisualTime`,`uSeedOffset`,`uImpactAge`,`uImpactDur`,`uSkyBoltHeight`,`uArcChaos`,`uFlickerRate`,`uImpactScale`,`uImpactMode`,`uImpactHitHeight`,`uImpactOrigin`,`uImpactBasis`,`uLightningMaskB`,`uLightningMaskC`,`uIntensity`,`uGlowIntensity`,`uNoiseTex`,`uColorCore`,`uColorPrimary`,`uColorMid`,`uColorAccent`]}),10),c(`impactNeedleBurst`,lo),c(`empShockTendrils`,lo),c(`stormForkedCage`,lo),ns=dt(o.additiveBillboards),ia.push(ns),ts=s(`chargeIgnitionFlash`,E,ns,cs(`billboards`,sr,cr,{blending:t.AdditiveBlending,uniformKeys:`uVisualTime.uSeedOffset.uChargeTime.uChargeDur.uChargeFrac.uLaunchAge.uFlightAge.uFlightEndAge.uDartVisible.uImpactAge.uImpactDur.uStopFade.uTrailSpeed.uTrailPts.uTrailLen.uSkyBoltHeight.uImpactScale.uImpactMode.uImpactHitHeight.uMuzzleOrigin.uMuzzleBasis.uDartOrigin.uDartBasis.uImpactOrigin.uImpactBasis.uDensity.uGlowIntensity.uFlickerRate.uBillboardMask.uIntensity.uColorCore.uColorPrimary.uColorMid.uColorAccent`.split(`.`)}),14),c(`impactStarburstCore`,ts),c(`ionSparkDust`,ts);for(let e of i)en(e);for(let e of a)en(e);for(let e of r)e.dispose();n&&lt(n,S)};ls(s.quality);let z=!1,us=0,B=`aim`,ds=new t.Vector3(d[0],d[1],d[2]),ec=new t.Vector3(f[0],f[1],f[2]),tc=new t.Vector3(1,0,0),nc=new t.Vector3,rc=!1,ic=p,ac=m,oc=0,sc=!0,cc=.55,lc=new t.Vector3().copy(ds),V=new t.Quaternion,H=new t.Vector3().copy(ds),U=new t.Vector3(1,0,0),W=new t.Quaternion,uc=new t.Vector3(f[0],0,f[2]),dc=new t.Quaternion,el=d[1],tl=new t.Vector3(1,0,0),nl=s.travelSpeed,G=`charging`,rl=0,il=0,K=0,q=-1,J=-1,Y=-1,X=-1,al=-1,ol=.38,sl=!1,Z={onChargeStart:typeof o.onChargeStart==`function`?o.onChargeStart:null,onLaunch:typeof o.onLaunch==`function`?o.onLaunch:null,onImpact:typeof o.onImpact==`function`?o.onImpact:null,onStop:typeof o.onStop==`function`?o.onStop:null,onComplete:typeof o.onComplete==`function`?o.onComplete:null};function cl(e,t){let n=Math.hypot(t.x,t.z),r=n>1e-4?Math.atan2(-t.z,t.x):0,i=Math.atan2(t.y,Math.max(1e-4,n));return A.set(0,r,i,`YXZ`),e.setFromEuler(A),e}function ll(){let e=Math.max(.05,s.size),t=l*e,n=Math.max(.5,s.travelSpeed);if(rc){D.subVectors(ec,nc),D.lengthSq()>1e-6?D.normalize():D.set(1,0,0),O.copy(ec).addScaledVector(D,-t);let e=0;for(let t=0;t<=64;t++){let n=t/64,r=1-n,i=r*r*ds.x+2*r*n*nc.x+n*n*O.x,a=r*r*ds.y+2*r*n*nc.y+n*n*O.y,o=r*r*ds.z+2*r*n*nc.z+n*n*O.z;I[t]=i,di[t]=a,L[t]=o,t>0&&(e+=Math.hypot(i-I[t-1],a-di[t-1],o-L[t-1])),ea[t]=e}ic=Math.max(.001,e),ac=ic/n,tc.set(I[1]-I[0],di[1]-di[0],L[1]-L[0]),tc.lengthSq()>1e-8?tc.normalize():tc.set(1,0,0)}else{tc.subVectors(ec,ds);let e=tc.length();e>1e-4?tc.divideScalar(e):tc.set(1,0,0),ic=Math.max(.001,e-t),ac=Math.abs(e-(f[0]-d[0]))<1e-4?p/n:ic/n}let r=Math.max(0,s.chargeDuration),i=Math.max(.25,s.impactDuration);$.duration=sc?r+ac+i:r+cc+.42}function ul(e,t,n){if(!rc){t.copy(ds).addScaledVector(tc,e),n.copy(tc);return}if(e<=0){t.set(I[0],di[0],L[0]),n.set(I[1]-I[0],di[1]-di[0],L[1]-L[0]).normalize();return}if(e>=ic){n.set(I[64]-I[63],di[64]-di[63],L[64]-L[63]).normalize(),t.set(I[64],di[64],L[64]).addScaledVector(n,e-ic);return}let r=0,i=64;for(;i-r>1;){let t=r+i>>1;ea[t]<=e?r=t:i=t}let a=Math.max(1e-6,ea[i]-ea[r]),o=(e-ea[r])/a;t.set(I[r]+(I[i]-I[r])*o,di[r]+(di[i]-di[r])*o,L[r]+(L[i]-L[r])*o);let s=Math.max(0,r-1),c=Math.min(64,i+1);n.set(I[c]-I[s],di[c]-di[s],L[c]-L[s]),n.lengthSq()>1e-8?n.normalize():n.copy(tc)}function dl(e){let t=Math.max(.5,s.travelSpeed);if(s.flightMode===`accelerate`&&B===`aim`){let t=e/Math.max(.001,ac);return(t<=1?.65*t+.35*t*t:1+(t-1)*1.35)*ic}return e*t}function eu(e,t,n){rr=1,lr=0,ur=e,dr=t,ei=n,ti=!1,ni=!1,ai=0,j[0]=e,M[0]=t,N[0]=n,P[0]=0;for(let r=0;r<16;r++){let i=r<<2;F[i]=e,F[i+1]=t,F[i+2]=n,F[i+3]=0}ri=!0}function tu(e,t,n){if(ni)return;if(rr===0){eu(e,t,n);return}ur=e,dr=t,ei=n,ti=!0;let r=rr-1,i=e-j[r],a=t-M[r],o=n-N[r],s=Math.hypot(i,a,o);if(!(s<.04)){if(lr+=s,ti=!1,rr<64){let r=rr++;j[r]=e,M[r]=t,N[r]=n,P[r]=lr}else j.copyWithin(0,1),M.copyWithin(0,1),N.copyWithin(0,1),P.copyWithin(0,1),j[63]=e,M[63]=t,N[63]=n,P[63]=lr}}function nu(){let e=Math.max(.05,s.size);if(rr===0){ai=0;for(let e=0;e<16;e++){let t=e<<2;F[t]=H.x,F[t+1]=H.y,F[t+2]=H.z,F[t+3]=0}ri=!0;return}let t=rr-1,n=ti?Math.hypot(ur-j[t],dr-M[t],ei-N[t]):0,r=P[t]-P[0]+n;if(r<.01){ai=0;let e=ti?ur:j[t],n=ti?dr:M[t],r=ti?ei:N[t];for(let t=0;t<16;t++){let i=t<<2;F[i]=e,F[i+1]=n,F[i+2]=r,F[i+3]=0}ri=!0;return}let i=Math.min(r,6.2*e);ai=i;let a=P[t],o=a+n,c=t;for(let e=0;e<16;e++){let r=e*.06666666666666667,s=o-r*i,l=e<<2;if(n>1e-6&&s>=a){let e=x((s-a)/n);F[l]=j[t]+(ur-j[t])*e,F[l+1]=M[t]+(dr-M[t])*e,F[l+2]=N[t]+(ei-N[t])*e,F[l+3]=r*i}else if(rr<2)F[l]=j[0],F[l+1]=M[0],F[l+2]=N[0],F[l+3]=r*i;else{for(;c>1&&P[c-1]>s;)c--;let e=c-1,t=c,n=Math.max(1e-6,P[t]-P[e]),a=x((s-P[e])/n);F[l]=j[e]+(j[t]-j[e])*a,F[l+1]=M[e]+(M[t]-M[e])*a,F[l+2]=N[e]+(N[t]-N[e])*a,F[l+3]=r*i}}ri=!0}function ru(e,t=!1){let n=Math.max(.05,s.size),r=.72*n,i=l*n,a=Math.min(Math.max(0,e+(t?i:0)),6.2*n);ai=a;let o=Math.min(e,a);for(let n=0;n<16;n++){let s=n*.06666666666666667;if(ul(Math.max(0,e-s*o),it,at),t){let e=(1-s)**2.2,t=i*e-r*(1-e)*(1-s*.45);it.addScaledVector(at,t)}else it.addScaledVector(at,-r*(1-s*.45));let c=n<<2;F[c]=it.x,F[c+1]=it.y,F[c+2]=it.z,F[c+3]=s*a}ri=!0}function iu(e,t,n){return e===`normal`?n.setFromUnitVectors(tt,os):(A.setFromQuaternion(t,`YXZ`),A.set(0,A.y,0,`YXZ`),n.setFromEuler(A)),n}function au(){let e=w(s.impactSurface),t=Math.max(.05,s.size);ul(ic,nt,rt),cl(ot,rt),iu(e,ot,dc),e===`ground`&&Number.isFinite(oc)?(uc.set(ec.x,oc,ec.z),el=Math.max(.24,(ec.y-oc)/t)):(uc.copy(ec),el=e===`air`?0:e===`normal`?.18:.24)}function Q(e){return as||is[e]?1:0}function ou(){let e=Math.max(.05,s.size),t=1/e,n=w(s.impactSurface),r=n===`air`?2:+(n===`normal`);if(ae.rotation.set(0,s.forwardAxis===`+z`?-Math.PI*.5:0,0),E.scale.setScalar(e),le.position.copy(lc).multiplyScalar(t),le.quaternion.copy(V),ue.position.copy(H).multiplyScalar(t),ue.quaternion.copy(W),de.position.copy(uc).multiplyScalar(t),de.quaternion.copy(dc),R.uMuzzleOrigin.value.copy(le.position),(V.x!==ci[0]||V.y!==ci[1]||V.z!==ci[2]||V.w!==ci[3])&&(st.makeRotationFromQuaternion(V),R.uMuzzleBasis.value.setFromMatrix4(st),ci[0]=V.x,ci[1]=V.y,ci[2]=V.z,ci[3]=V.w),R.uDartOrigin.value.copy(ue.position),(W.x!==li[0]||W.y!==li[1]||W.z!==li[2]||W.w!==li[3])&&(st.makeRotationFromQuaternion(W),R.uDartBasis.value.setFromMatrix4(st),li[0]=W.x,li[1]=W.y,li[2]=W.z,li[3]=W.w),R.uImpactOrigin.value.copy(de.position),(dc.x!==ui[0]||dc.y!==ui[1]||dc.z!==ui[2]||dc.w!==ui[3])&&(st.makeRotationFromQuaternion(dc),R.uImpactBasis.value.setFromMatrix4(st),ui[0]=dc.x,ui[1]=dc.y,ui[2]=dc.z,ui[3]=dc.w),ri||t!==si){if(t===1)oi.set(F);else for(let e=0,n=64;e<64;e++)oi[e]=F[e]*t;ri=!1,si=t}let i=Math.max(0,s.chargeDuration),a=i<=.001?1:x(K/i),o=al<0?1:x(1-al/Math.max(.05,ol)),c=0;J>=0&&(c=Y<0?1:G===`stopping`?o:x(1-(J-Y)/.21)**1.35);let l=G===`charging`&&a>=.14||G===`flying`||G===`stopping`&&o>.01&&(!sl||a>=.14);R.uVisualTime.value=il,R.uSeedOffset.value=ie%1e3*.137,R.uChargeTime.value=K,R.uChargeDur.value=i,R.uChargeFrac.value=a,R.uLaunchAge.value=q,R.uFlightAge.value=J,R.uFlightEndAge.value=Y,R.uDartVisible.value=+!!l,R.uImpactAge.value=X,R.uImpactDur.value=Math.max(.25,s.impactDuration),R.uStopFade.value=o,R.uTrailFade.value=c,R.uTrailLen.value=ai*t,R.uTrailSpeed.value=Math.max(.5,B===`free`?nl:s.travelSpeed)*t,R.uSkyBoltHeight.value=Math.max(0,s.skyBoltHeight),R.uImpactMode.value=r,R.uImpactHitHeight.value=el;let u=!z&&G!==`finished`;if(T.visible=u,!u)return;let d=Math.max(.35,s.impactDuration/1.65),f=i>.001&&(G===`charging`||q>=0&&q<.21||G===`stopping`&&sl&&o>.01);oa.visible=Q(`railgunCaliperStages`)>0&&f;let p=Q(`railgunCoreBolt`),m=Q(`orbitingCapacitorNodes`),h=Q(`plasmaDischargeFins`);R.uDartLayerMask.value.set(p,m,h),sa.visible=p+m+h>0&&l;let g=Q(`plasmaCoronaSheath`)>0&&l&&a>=.65,_=Q(`forgeWeldingCollar`)>0&&f&&a>=.12&&(q<0||q<.08),v=Q(`empPlasmaVortex`)>0&&X>=0&&X<1.05*d;R.uSheathCoreMask.value.set(+!!g,+!!v,+!!_);let y=1/0,S=0;if(g){let e=ua.sheath;e.start<y&&(y=e.start),e.start+e.count>S&&(S=e.start+e.count)}if(_){let e=ua.forgeCollar;e.start<y&&(y=e.start),e.start+e.count>S&&(S=e.start+e.count)}if(v){let e=ua.empVortex;e.start<y&&(y=e.start),e.start+e.count>S&&(S=e.start+e.count)}S>y?(ca.visible=!0,la.setDrawRange(y,S-y)):ca.visible=!1,da.visible=n!==`air`&&Q(`impactSurfaceRupture`)>0&&X>=0&&X<s.impactDuration;let C=J>.005&&ai>.12&&(Y<0||J-Y<.58),ee=X>=0&&X<1.48*d,te=Q(`ozoneStormSmoke`)>0&&(C||ee);R.uVaporMask.value=+!!te,eo.visible=te,te&&to.userData.phaseCounts&&(to.instanceCount=C?to.userData.phaseCounts.all:to.userData.phaseCounts.impactOnly);let ne=K>=0&&i>.01&&(q<0||q<.45),re=q>=0&&q<.48,oe=J>.005&&(Y<0||J-Y<.48),se=X>=0&&X<1.05*d,ce=Q(`ballisticElectricSparks`)>0&&s.density>.02&&(ne||re||oe||se);if(R.uSparkMask.value=+!!ce,no.visible=ce,ce&&ro.userData.phaseCounts){let e=ro.userData.phaseCounts;ro.instanceCount=ne||re?e.all:oe?e.impactFlight:e.impactOnly}let et=Q(`launchRailBlastRings`)>0&&q>=0&&q<.3,tt=Q(`machIonBowCone`)>0&&l&&J>=0;R.uShockConeMask.value.set(+!!et,+!!tt);let D=1/0,O=0;if(et){let e=oo.launchRings;e.start<D&&(D=e.start),e.start+e.count>O&&(O=e.start+e.count)}if(tt){let e=oo.machCone;e.start<D&&(D=e.start),e.start+e.count>O&&(O=e.start+e.count)}O>D?(io.visible=!0,ao.setDrawRange(D,O-D)):io.visible=!1;let nt=Q(`chargeSnapArcs`)>0&&f&&(q<0||q<.15),rt=Q(`chargeSpiralWhips`)>0&&f&&a>=.38&&(q<0||q<.1),it=Q(`dartBodyLightning`)>0&&l&&a>=.4,at=Q(`airborneCrownArcs`)>0&&l&&J>=0,ot=Q(`helicalPlasmaStreams`)>0&&J>.002&&c>.004&&ai>.08&&s.trailIntensity>.01,ct=Q(`wakeForkedLightning`)>0&&J>.002&&c>.004&&ai>.08&&s.trailIntensity>.01,lt=Q(`hypersonicShockArcs`)>0&&J>.01&&ai>.25&&(Y<0||J-Y<.25)&&s.trailIntensity>.01,ut=Q(`orbitalSkyThunderbolts`)>0&&X>=0&&X<.94*d&&s.skyBoltHeight>.15,dt=Q(`impactNeedleBurst`)>0&&X>=0&&X<.24*d,en=Q(`empShockTendrils`)>0&&X>=0&&X<.88*d,k=Q(`stormForkedCage`)>0&&X>=0&&X<1.62*d;R.uLightningMaskA.value.set(+!!nt,+!!rt,+!!it,+!!at),R.uLightningMaskB.value.set(+!!ot,+!!ct,+!!lt,+!!ut),R.uLightningMaskC.value.set(+!!dt,+!!en,+!!k);let A=1/0,j=0;if(nt){let e=es.chargeSnapArcs;e.start<A&&(A=e.start),e.start+e.count>j&&(j=e.start+e.count)}if(rt){let e=es.chargeSpiralWhips;e.start<A&&(A=e.start),e.start+e.count>j&&(j=e.start+e.count)}if(it){let e=es.dartBodyLightning;e.start<A&&(A=e.start),e.start+e.count>j&&(j=e.start+e.count)}if(at){let e=es.airborneCrownArcs;e.start<A&&(A=e.start),e.start+e.count>j&&(j=e.start+e.count)}if(ot){let e=es.helicalPlasmaStreams;e.start<A&&(A=e.start),e.start+e.count>j&&(j=e.start+e.count)}if(ct){let e=es.wakeForkedLightning;e.start<A&&(A=e.start),e.start+e.count>j&&(j=e.start+e.count)}if(lt){let e=es.hypersonicShockArcs;e.start<A&&(A=e.start),e.start+e.count>j&&(j=e.start+e.count)}j>A?(so.visible=!0,co.setDrawRange(A,j-A)):so.visible=!1;let M=1/0,N=0;if(ut){let e=es.orbitalSkyThunderbolts;e.start<M&&(M=e.start),e.start+e.count>N&&(N=e.start+e.count)}if(dt){let e=es.impactNeedleBurst;e.start<M&&(M=e.start),e.start+e.count>N&&(N=e.start+e.count)}if(en){let e=es.empShockTendrils;e.start<M&&(M=e.start),e.start+e.count>N&&(N=e.start+e.count)}if(k){let e=es.stormForkedCage;e.start<M&&(M=e.start),e.start+e.count>N&&(N=e.start+e.count)}N>M?(lo.visible=!0,uo.setDrawRange(M,N-M)):lo.visible=!1;let P=Q(`chargeIgnitionFlash`)>0&&(f||q>=0&&q<.24),tn=Q(`impactStarburstCore`)>0&&(l&&J>=0||X>=0&&X<1.05*d),nn=Q(`ionSparkDust`)>0&&s.density>.02;if(R.uBillboardMask.value.set(+!!P,+!!tn,+!!nn),ts.visible=P||tn||nn,ts.visible&&ns.userData.phaseCounts){let e=ns.userData.phaseCounts,t=i>.01&&(q<0||q<.62),n=J>.005&&(Y<0||J-Y<.58);ns.instanceCount=t?e.all:n?e.impactFlight:e.impactOnly}if(b){let e=G===`impact`?de.position:G===`charging`?le.position:ue.position,t=G===`impact`?Math.max(6.5,(s.skyBoltHeight+2.5)*s.impactScale):G===`charging`?4.5:8.5;for(let n=0;n<ia.length;n++)ia[n].boundingSphere.center.copy(e),ia[n].boundingSphere.radius=t}}function su(){G=`flying`,q=0,J=0,Y=-1,lc.copy(H),V.copy(W);let e=Math.max(.05,s.size);D.copy(H).addScaledVector(U,-.72*e),eu(D.x,D.y,D.z);let t=us;return Z.onLaunch&&Z.onLaunch($),us===t}function cu(){R.uIntensity.value=s.intensity,R.uArcChaos.value=s.arcChaos,R.uFlickerRate.value=s.flickerRate,R.uTrailIntensity.value=s.trailIntensity,R.uImpactScale.value=s.impactScale,R.uDensity.value=s.density,R.uGlowIntensity.value=s.glowIntensity,R.uSkyBoltHeight.value=Math.max(0,s.skyBoltHeight),R.uColorCore.value.set(s.colorCore),R.uColorPrimary.value.set(s.colorPrimary),R.uColorMid.value.set(s.colorMid),R.uColorDeep.value.set(s.colorDeep),R.uColorAccent.value.set(s.colorAccent),B===`aim`?(ll(),au()):iu(w(s.impactSurface),W,dc)}let lu=e=>e===`charging`?`starting`:e===`flying`?`active`:e===`impact`||e===`stopping`?`ending`:`finished`,$={group:T,duration:h,lifecycle:Object.freeze({start:_.start,end:_.end,hitEnd:_.end,stopFade:.42}),settings:s,get elapsed(){return rl},get phase(){return lu(G)},get stage(){return G},get finished(){return G===`finished`},get particleCount(){return Math.round(312*s.density)},get variationSeed(){return ie},getTipWorldPosition(e=new t.Vector3){let n=Math.max(.05,s.size);return e.copy(H).addScaledVector(U,l*n),T.updateMatrixWorld(!0),e.applyMatrix4(ae.matrixWorld),e},getLightIntensity(){if(G===`finished`)return 0;if(G===`impact`){let e=Math.max(0,X);return x((Math.exp(-e*20)+.65*Math.exp(-Math.abs(e-.09)*34)+.45*Math.exp(-Math.abs(e-.21)*28))*.85+Math.max(0,1-e/Math.max(.25,s.impactDuration))*.35)}if(G===`flying`)return .55+.15*Math.sin(il*52);if(G===`charging`){let e=Math.max(.01,s.chargeDuration);return x(.18+K/e*.55)}let e=R.uStopFade.value,t=Math.sin(il*135)>1-e*1.75?1:.06;return x(e*.72*t)},launch(){return z||G!==`charging`||(K=s.chargeDuration,su(),nu(),ou()),$},stop(){return z||G===`finished`||G===`impact`||G===`stopping`||(sl=G===`charging`,G=`stopping`,al=0,ol=sl?.24:.42,J>=0&&Y<0&&(Y=J,ni=sl),Z.onStop&&Z.onStop($),nu(),ou()),$},hit(e,{surface:t,normal:n}={}){if(z||G===`finished`||G===`impact`||G===`stopping`)return $;if(t&&(s.impactSurface=w(t)),ae.rotation.set(0,s.forwardAxis===`+z`?-Math.PI*.5:0,0),ae.updateWorldMatrix(!0,!1),k.copy(ae.matrixWorld).invert(),n){let e=Array.isArray(n)?n[0]:n.x,t=Array.isArray(n)?n[1]:n.y,r=Array.isArray(n)?n[2]:n.z;Math.hypot(e,t,r)>.001&&os.set(e,t,r).transformDirection(k).normalize()}else t&&t!==`normal`&&os.set(0,1,0);let r=w(s.impactSurface);if(e){let t=Array.isArray(e)?e[0]:e.x,n=Array.isArray(e)?e[1]:e.y,r=Array.isArray(e)?e[2]:e.z;uc.set(t,n,r).applyMatrix4(k)}else{let e=Math.max(.05,s.size);uc.copy(H).addScaledVector(U,l*e)}el=r===`air`?0:r===`normal`?.18:.24,iu(r,W,dc),J<0&&(J=.01),Y<0&&(Y=J),B!==`aim`&&tu(uc.x,uc.y,uc.z),ni=!0,G=`impact`,X=0;let i=us;return Z.onImpact&&Z.onImpact($),us===i&&(B===`aim`?ru(dl(Y),!0):nu(),ou()),$},triggerImpact(e,t={}){return $.hit(e,{surface:t.surface||`air`,normal:t.normal})},aim(e,t,{impactSurface:n,impactNormal:r,groundY:i,travelSpeed:a,chargeDuration:o,flightMode:c,curveArc:l,autoHit:u=!0,missFlightDuration:d}={}){if(!e||!t)return $;B=`aim`,sc=u!==!1,Number.isFinite(d)&&(cc=Math.max(.15,d));let f=Array.isArray(e)?e[0]:e.x,p=Array.isArray(e)?e[1]:e.y,m=Array.isArray(e)?e[2]:e.z,h=Array.isArray(t)?t[0]:t.x,g=Array.isArray(t)?t[1]:t.y,_=Array.isArray(t)?t[2]:t.z;if(ds.set(f,p,m),ec.set(h,g,_),l){let e=Array.isArray(l)?l[0]:l.x,t=Array.isArray(l)?l[1]:l.y,n=Array.isArray(l)?l[2]:l.z;nc.set(e,t,n),rc=!0}else rc=!1;if(oc=Number.isFinite(i)?i:NaN,Number.isFinite(a)&&(s.travelSpeed=Math.max(.5,a)),Number.isFinite(o)&&(s.chargeDuration=Math.max(0,o)),c&&(s.flightMode=ee(c)),n?s.impactSurface=w(n):r&&(s.impactSurface=`normal`),r){let e=Array.isArray(r)?r[0]:r.x,t=Array.isArray(r)?r[1]:r.y,n=Array.isArray(r)?r[2]:r.z;Math.hypot(e,t,n)>.001&&os.set(e,t,n).normalize()}else n&&n!==`normal`&&os.set(0,1,0);return ll(),au(),ul(0,H,U),cl(W,U),lc.copy(H),V.copy(W),$.seek(rl)},setDirection(e,t=s.travelSpeed,n){if(z||!e)return $;let r=Array.isArray(e)?e[0]:e.x,i=Array.isArray(e)?e[1]:e.y,a=Array.isArray(e)?e[2]:e.z,o=Math.hypot(r,i,a);if(o<1e-4)return $;if(B=`free`,tl.set(r/o,i/o,a/o),nl=Number.isFinite(t)?Math.max(0,t):s.travelSpeed,U.copy(tl),cl(W,U),n){let e=Array.isArray(n)?n[0]:n.x,t=Array.isArray(n)?n[1]:n.y,r=Array.isArray(n)?n[2]:n.z;H.set(e,t,r),lc.copy(H),V.copy(W)}else G===`charging`&&V.copy(W);return $},setProjectileState({position:e,direction:t,tipAligned:n=!0}={}){if(z||!e||!t)return $;B=`physics`;let r=Array.isArray(e)?e[0]:e.x,i=Array.isArray(e)?e[1]:e.y,a=Array.isArray(e)?e[2]:e.z,o=Array.isArray(t)?t[0]:t.x,c=Array.isArray(t)?t[1]:t.y,l=Array.isArray(t)?t[2]:t.z,u=s.forwardAxis===`+x`&&(!T.parent||T.parent.isScene)&&T.position.x===0&&T.position.y===0&&T.position.z===0&&T.quaternion.w===1&&T.quaternion.x===0&&T.quaternion.y===0&&T.quaternion.z===0&&T.scale.x===1&&T.scale.y===1&&T.scale.z===1,d=Math.hypot(o,c,l),f=Math.max(.05,s.size);return u?(d>1e-4&&U.set(o/d,c/d,l/d),D.set(r,i,a)):(ae.rotation.set(0,s.forwardAxis===`+z`?-Math.PI*.5:0,0),ae.updateWorldMatrix(!0,!1),k.copy(ae.matrixWorld).invert(),d>1e-4&&U.set(o/d,c/d,l/d).transformDirection(k).normalize(),D.set(r,i,a).applyMatrix4(k)),cl(W,U),n&&D.addScaledVector(U,-1.15*f),H.copy(D),G===`charging`||G===`finished`||G===`impact`||G===`stopping`?(G=`flying`,K=s.chargeDuration,q=.05,J=.05,Y=-1,X=-1,al=-1,lc.copy(H),V.copy(W),O.copy(H).addScaledVector(U,-.72*f),eu(O.x,O.y,O.z)):(O.copy(H).addScaledVector(U,-.72*f),tu(O.x,O.y,O.z)),nu(),ii=!0,ou(),$},update(e=1/60){if(z||G===`finished`||!(e>0)||!Number.isFinite(e))return $;let t=e*s.speed;if(!(t>0)||!Number.isFinite(t))return $;rl+=t,il+=t;let n=us,r=Math.max(.05,s.size),i=Math.max(.25,s.impactDuration);if(G===`charging`){let e=Math.max(0,s.chargeDuration);if(K+=t,e<=.001||!s.holdCharge&&K>=e-1e-9){let n=e<=.001?t:Math.max(0,K-e);if(K=e,!su())return $;n>0&&(q+=n,J+=n)}}else G===`flying`?(q+=t,J+=t):G===`impact`?(q+=t,J+=t,(X+=t)>=i-1e-6&&(G=`finished`,Z.onComplete&&Z.onComplete($))):G===`stopping`&&(q>=0&&(q+=t),J>=0&&(J+=t),(al+=t)>=ol-1e-6&&(G=`finished`,Z.onComplete&&Z.onComplete($)));if(us!==n)return $;if(G===`flying`){if(B===`aim`){if(sc&&J>=ac-1e-9){let e=Math.max(0,J-ac);if(J=ac,ul(ic,H,U),cl(W,U),ru(ic,!0),au(),Y=ac,ni=!0,G=`impact`,X=e,Z.onImpact&&Z.onImpact($),us!==n||X>=i-1e-6&&(G=`finished`,Z.onComplete&&Z.onComplete($),us!==n))return $}else if(!sc&&J>=cc-1e-9){let e=Math.max(0,J-cc),t=dl(cc);return ul(t,H,U),cl(W,U),ru(t),$.stop(),e>0&&G===`stopping`&&((al+=e)>=ol-1e-6&&(G=`finished`,Z.onComplete&&Z.onComplete($)),ou()),$}else{let e=dl(J);ul(e,H,U),cl(W,U),ru(e)}}else B===`free`?(H.addScaledVector(tl,nl*t),D.copy(H).addScaledVector(U,-.72*r),tu(D.x,D.y,D.z),nu()):(ii||nu(),ii=!1)}else if(G===`stopping`){if(!sl){if(B===`aim`&&Y>=0){let e=dl(Y)+s.travelSpeed*al*.55;ul(e,H,U),cl(W,U),ru(e)}else B===`free`&&(H.addScaledVector(tl,nl*.55*t),D.copy(H).addScaledVector(U,-.72*r),tu(D.x,D.y,D.z)),nu()}}else G===`impact`&&!ni&&(B===`aim`&&Y>=0?ru(dl(Y),!0):nu(),ni=!0);return ou(),$},seek(e=0){if(z)return $;us++,B!==`aim`&&(B=`aim`),ll(),au();let t=Math.max(0,s.chargeDuration),n=Math.max(.25,s.impactDuration),r=$.duration,i=Math.max(0,Math.min(r,Number(e)||0));if(rl=i,il=i,al=-1,sl=!1,ni=!1,ul(0,lc,D),cl(V,D),i<t&&t>.001)G=`charging`,K=i,q=-1,J=-1,Y=-1,X=-1,H.copy(lc),U.copy(D),W.copy(V),eu(lc.x,lc.y,lc.z);else if(!sc){let e=i-t;if(K=t,q=e,J=e,X=-1,e<cc){G=`flying`,Y=-1;let t=dl(e);ul(t,H,U),cl(W,U),ru(t)}else{let t=e-cc;Y=cc,ol=.42,al=t,G=t>=ol?`finished`:`stopping`;let n=dl(Y)+s.travelSpeed*Math.min(t,ol)*.55;ul(n,H,U),cl(W,U),ru(n)}}else if(i<t+ac){G=`flying`,K=t,q=i-t,J=i-t,Y=-1,X=-1;let e=dl(J);ul(e,H,U),cl(W,U),ru(e)}else i<t+ac+n-.005?(G=`impact`,K=t,q=i-t,J=i-t,Y=ac,X=i-(t+ac),ul(ic,H,U),cl(W,U),ru(ic,!0)):(G=`finished`,K=t,q=i-t,J=i-t,Y=ac,X=n);return ou(),$},reset(e={}){return z?$:(ie=e&&Number.isInteger(e.variationSeed)?e.variationSeed>>>0:ie+0x9e3779b9>>>0,B===`free`||B===`physics`?(rl=0,il=0,K=0,q=-1,J=-1,Y=-1,X=-1,al=-1,G=s.chargeDuration>.001?`charging`:`flying`,H.copy(lc),W.copy(V),eu(lc.x,lc.y,lc.z),G===`flying`?su():Z.onChargeStart&&Z.onChargeStart($),nu(),ou(),$):($.seek(0),G===`charging`&&Z.onChargeStart?Z.onChargeStart($):G===`flying`&&s.chargeDuration<=.001&&Z.onLaunch&&Z.onLaunch($),$))},resetTransform(){return z?$:(B=`aim`,ds.set(d[0],d[1],d[2]),ec.set(f[0],f[1],f[2]),rc=!1,oc=0,sc=!0,os.set(0,1,0),T.position.set(0,0,0),T.rotation.set(0,0,0),T.scale.set(1,1,1),ll(),au(),$.seek(rl))},setOptions(e={}){if(z||!e||typeof e!=`object`)return $;let t=s.quality,n=G===`finished`,r=te({...s,...e,...!(`colorPrimary`in e)&&`color`in e?{colorPrimary:e.color}:{}}),i=e.colorPrimary??e.color;return!i||C(i,s.colorPrimary)===s.colorPrimary||e.colorMid||e.colorDeep||e.colorCore||e.colorAccent||Object.assign(r,ne(r.colorPrimary)),Object.assign(s,r),s.quality!==t&&ls(s.quality),cu(),n?(G=`finished`,ou()):B===`aim`?$.seek(rl):ou(),$},setImpactSurface(e=`ground`,{normal:t}={}){if(z)return $;if(s.impactSurface=w(e),t){let e=Array.isArray(t)?t[0]:t.x,n=Array.isArray(t)?t[1]:t.y,r=Array.isArray(t)?t[2]:t.z;Math.hypot(e,n,r)>.001&&os.set(e,n,r).normalize()}else os.set(0,1,0);return B===`aim`?au():iu(s.impactSurface,W,dc),ou(),$},recycle(e={}){if(z)return $;let{origin:t,target:n,groundY:r,impactSurface:i,impactNormal:a,curveArc:o,travelSpeed:c,chargeDuration:l,flightMode:u,autoHit:d,variationSeed:f,options:p,onChargeStart:m,onLaunch:h,onImpact:g,onStop:_,onComplete:v,...y}=e||{};return m!==void 0&&(Z.onChargeStart=m),h!==void 0&&(Z.onLaunch=h),g!==void 0&&(Z.onImpact=g),_!==void 0&&(Z.onStop=_),v!==void 0&&(Z.onComplete=v),p?$.setOptions(p):Object.keys(y).length>0&&$.setOptions(y),t&&n?$.aim(t,n,{groundY:r,impactSurface:i,impactNormal:a,curveArc:o,travelSpeed:c,chargeDuration:l,flightMode:u,autoHit:d}):(i||a)&&$.setImpactSurface(i||s.impactSurface,{normal:a}),$.reset(f===void 0?{}:{variationSeed:f})},async prewarm(e,n,r){if(z||!e||!n)return!1;let i=us,a=rl,o=G,s=T.visible;T.visible=!0;for(let e of[oa,sa,ca,da,eo,no,io,so,lo,ts])e&&(e.visible=!0);la.setDrawRange(0,1/0),ao.setDrawRange(0,1/0),co.setDrawRange(0,1/0),uo.setDrawRange(0,1/0);let c=null,l=null,u=r||(c=new t.Scene,l=T.parent,c.add(T),c);try{typeof e.compileAsync==`function`?await e.compileAsync(u,n):typeof e.compile==`function`&&e.compile(u,n)}finally{c&&(c.remove(T),l&&l.add(T)),z||(us===i?(B===`aim`&&$.seek(a),G=o,ou(),T.visible=s):ou())}return!0},setLayerVisible(e,t){if(e==null)for(let e of y)is[e]=!!t;else e in is&&(is[e]=!!t);return as=Object.values(is).every(Boolean),ou(),$},getLayerNames(){return[...y]},getStats(){return{layers:y.length,drawCallsMax:9,quality:s.quality,profile:na,materials:ra.length}},dispose(){if(!z){z=!0,G=`finished`,T.visible=!1;for(let e of ia)en(e);ia=[];for(let e of aa)en(e);aa=[];for(let e of ra)e.dispose();ra=[],lt(ta,S),ta=null,ce(et,S),T.parent&&T.parent.remove(T)}}};return cu(),$.seek(0),$},e.derivePlasmaDartPalette=ne,e.normalizePlasmaDartOptions=te,e.plasmaDartTip=function(e=1){return l*(Number.isFinite(e)?e:1)},e})({},e),n=t.PLASMA_DART,r=t.PLASMA_DART_DEFAULTS,i=t.PLASMA_DART_DURATION,a=t.PLASMA_DART_MAX_PARTICLES,o=t.PLASMA_DART_TIMING,s=t.PLASMA_DART_TIP_OFFSET,c=t.clearPlasmaDartSharedCache,l=t.createPlasmaDartEffect,u=t.derivePlasmaDartPalette,d=t.normalizePlasmaDartOptions,f=t.plasmaDartTip,p={size:1,speed:1,travelSpeed:24,chargeDuration:.38,impactDuration:1.65,skyBoltHeight:8.5,flightMode:`linear`,forwardAxis:`+x`,holdCharge:!1,intensity:1.12,arcChaos:1.1,flickerRate:1,trailIntensity:1.05,impactScale:1,density:1,glowIntensity:1,colorCore:`#f7fdff`,colorPrimary:`#2ae2ff`,colorMid:`#5e2bff`,colorDeep:`#0c042b`,colorAccent:`#b64cff`,impactSurface:`ground`,quality:`high`};function m(e={}){return l({id:`plasma-dart`,seed:30307,lifecycle:{start:.38,end:1.65,hitEnd:1.65}},{...p,...e})}export{n as PLASMA_DART,r as PLASMA_DART_DEFAULTS,i as PLASMA_DART_DURATION,a as PLASMA_DART_MAX_PARTICLES,o as PLASMA_DART_TIMING,s as PLASMA_DART_TIP_OFFSET,c as clearPlasmaDartSharedCache,m as default,p as defaultOptions,u as derivePlasmaDartPalette,d as normalizePlasmaDartOptions,f as plasmaDartTip};