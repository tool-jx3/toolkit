import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);let l=Object.freeze({duration:8.5,start:2,end:1.5,firstImpact:2.28,finalImpact:6.88,salvoShakeTimes:Object.freeze([2.3,3.15,4.1,5.05,6]),climaxShakeTime:6.75,color:`#24b4ff`,seed:20261226}),u=l.duration,d=Object.freeze({size:1,speed:1,skyHeight:40,swordScale:.72,intensity:1.04,trailLength:1.25,dissolveDrift:1.2,density:1,glowIntensity:1,summonDuration:2,rainDuration:5,outroDuration:1.5,fallDuration:.48,timingMode:`waves`,fallOrder:`inside-out`,swordCount:220,targetCenter:[0,0,0],areaRadius:30,innerRadius:0,landingPattern:`circle`,groundY:0,colorCore:`#f6feff`,colorPrimary:`#24b4ff`,colorAccent:`#82f0ff`,colorSteel:`#9fbde0`,colorDeep:`#0d2868`,colorCloud:`#0c1528`,colorSpark:`#b8f8ff`,seed:20261226,quality:`high`});function f(e,t,n){return e<t?t:e>n?n:e}function p(e,t,n){return e+(t-e)*n}function m(e,t,n){if(t<=e)return+(n>=t);let r=f((n-e)/(t-e),0,1);return r*r*(3-2*r)}function h(e){let t=1-f(e,0,1);return 1-t*t*t}function g(e){let t=1-f(e,0,1);return 1-t*t*t*t}function _(e){let t=f(e,0,1);return t*t}function v(e){let t=f(e,0,1);return 1+2.3*(t-1)**3+1.3*(t-1)**2}function y(e){let t=e>>>0||1;return function(){t|=0,t=t+0x6d2b79f5|0;let e=Math.imul(t^t>>>15,1|t);return(((e=e+Math.imul(e^e>>>7,61|e)^e)^e>>>14)>>>0)/4294967296}}function b(e,t,n,r){return typeof e!=`number`||!Number.isFinite(e)?r:f(e,t,n)}function x(e,t){return typeof e==`string`&&/^#[0-9a-fA-F]{6}$/.test(e)?e.toLowerCase():t}function S(){if(typeof navigator>`u`)return`high`;let e=Number(navigator.hardwareConcurrency)||8,t=typeof window<`u`&&(`ontouchstart`in window||(navigator.maxTouchPoints||0)>1);return t&&e<=4?`low`:t||e<=4?`medium`:`high`}function C(e={}){let t=e&&typeof e==`object`?e:{},n=d,r=t.quality===`low`||t.quality===`medium`||t.quality===`auto`?t.quality:`high`,i=[`circle`,`ring`,`cluster`,`line`].includes(t.landingPattern)?t.landingPattern:n.landingPattern,a=[`uniform`,`waves`,`crescendo`].includes(t.timingMode)?t.timingMode:n.timingMode,o=t.fallOrder===`random`?`random`:`inside-out`,s=Array.isArray(t.targetCenter)&&t.targetCenter.length>=3?[b(t.targetCenter[0],-1e4,1e4,0),b(t.targetCenter[1],-1e4,1e4,0),b(t.targetCenter[2],-1e4,1e4,0)]:[...n.targetCenter],c=b(t.areaRadius,5,100,n.areaRadius),l=b(t.innerRadius,0,c*.85,n.innerRadius);return{size:b(t.size,.25,3,n.size),speed:b(t.speed,.15,3,n.speed),skyHeight:b(t.skyHeight,12,120,n.skyHeight),swordScale:b(t.swordScale,.3,2.2,n.swordScale),intensity:b(t.intensity,.45,1.85,n.intensity),trailLength:b(t.trailLength,.35,2.5,n.trailLength),dissolveDrift:b(t.dissolveDrift,.35,2.5,n.dissolveDrift),density:b(t.density,.25,1,n.density),glowIntensity:b(t.glowIntensity,0,2,n.glowIntensity),summonDuration:b(t.summonDuration,.5,6,n.summonDuration),rainDuration:b(t.rainDuration,1,15,n.rainDuration),outroDuration:b(t.outroDuration,.5,5,n.outroDuration),fallDuration:b(t.fallDuration,.16,.9,n.fallDuration),timingMode:a,fallOrder:o,swordCount:Math.round(b(t.swordCount,40,360,n.swordCount)),targetCenter:s,areaRadius:c,innerRadius:l,landingPattern:i,groundY:b(t.groundY,-50,50,n.groundY),colorCore:x(t.colorCore,n.colorCore),colorPrimary:x(t.colorPrimary??t.color,n.colorPrimary),colorAccent:x(t.colorAccent,n.colorAccent),colorSteel:x(t.colorSteel,n.colorSteel),colorDeep:x(t.colorDeep,n.colorDeep),colorCloud:x(t.colorCloud,n.colorCloud),colorSpark:x(t.colorSpark,n.colorSpark),seed:Math.floor(b(t.seed,1,0x7fffffff,n.seed)),quality:r}}function w(e,t,n,r,i,a,o,s){let c=Math.cos(a),l=Math.sin(a),u=t*16;e[u]=c*o,e[u+1]=0,e[u+2]=-l*o,e[u+3]=0,e[u+4]=-l*s,e[u+5]=0,e[u+6]=-c*s,e[u+7]=0,e[u+8]=0,e[u+9]=1,e[u+10]=0,e[u+11]=0,e[u+12]=n,e[u+13]=r,e[u+14]=i,e[u+15]=1}function T(e,t,n,r,i,a,o,s,c,l,u){let d=Math.cos(a),f=Math.sin(a),p=Math.cos(o),m=Math.sin(o),h=Math.cos(s),g=Math.sin(s),_=h*d-g*m*f,v=-g*p,y=h*f+g*m*d,b=g*d+h*m*f,x=h*p,S=g*f-h*m*d,C=-p*f,w=m,T=p*d,E=t*16;e[E]=_*c,e[E+1]=b*c,e[E+2]=C*c,e[E+3]=0,e[E+4]=v*l,e[E+5]=x*l,e[E+6]=w*l,e[E+7]=0,e[E+8]=y*u,e[E+9]=S*u,e[E+10]=T*u,e[E+11]=0,e[E+12]=n,e[E+13]=r,e[E+14]=i,e[E+15]=1}function E(e,t,n,r,i,a,o,s,c){let l=Math.cos(a),u=Math.sin(a),d=t*16;e[d]=l*o,e[d+1]=0,e[d+2]=-u*o,e[d+3]=0,e[d+4]=0,e[d+5]=s,e[d+6]=0,e[d+7]=0,e[d+8]=u*c,e[d+9]=0,e[d+10]=l*c,e[d+11]=0,e[d+12]=n,e[d+13]=r,e[d+14]=i,e[d+15]=1}function ee(e,t,n,r,i,a,o,s,c,l,u){let d=Math.hypot(a,o,s)||1,f=a/d,p=o/d,m=s/d,h=0,g=1,_=0;Math.abs(p)>.92&&(h=1,_=g=0);let v=g*m-_*p,y=_*f-h*m,b=h*p-g*f,x=Math.hypot(v,y,b)||1;v/=x,y/=x,b/=x;let S=y*m-b*p,C=b*f-v*m,w=v*p-y*f,T=t*16;e[T]=v*c,e[T+1]=y*c,e[T+2]=b*c,e[T+3]=0,e[T+4]=f*l,e[T+5]=p*l,e[T+6]=m*l,e[T+7]=0,e[T+8]=S*u,e[T+9]=C*u,e[T+10]=w*u,e[T+11]=0,e[T+12]=n,e[T+13]=r,e[T+14]=i,e[T+15]=1}function te(e,t,n,r){let i=t*16;e[i]=n[r],e[i+1]=n[r+1],e[i+2]=n[r+2],e[i+3]=n[r+3],e[i+4]=n[r+4],e[i+5]=n[r+5],e[i+6]=n[r+6],e[i+7]=n[r+7],e[i+8]=n[r+8],e[i+9]=n[r+9],e[i+10]=n[r+10],e[i+11]=n[r+11],e[i+12]=n[r+12],e[i+13]=n[r+13],e[i+14]=n[r+14],e[i+15]=n[r+15]}function ne(e,t,n,r,i,a,o,s,c,l){let u=t*16;e[u]=a[o]*s,e[u+1]=a[o+1]*s,e[u+2]=a[o+2]*s,e[u+3]=0,e[u+4]=a[o+3]*c,e[u+5]=a[o+4]*c,e[u+6]=a[o+5]*c,e[u+7]=0,e[u+8]=a[o+6]*l,e[u+9]=a[o+7]*l,e[u+10]=a[o+8]*l,e[u+11]=0,e[u+12]=n,e[u+13]=r,e[u+14]=i,e[u+15]=1}let D=new WeakMap;function O(e,t){if(e.needsUpdate=!0,e.updateRanges){if(t>0){let n=D.get(e);n||(n={start:0,count:0},D.set(e,n)),n.start=0,n.count=t,e.updateRanges.length=0,e.updateRanges.push(n)}else e.updateRanges.length=0}else e.updateRange&&(e.updateRange.offset=0,e.updateRange.count=t>0?t:-1)}function k(e,t,n,r=null,i=1){e.count=t,e.visible=t>0,t>0&&(O(e.instanceMatrix,t*16),n&&O(n,t*n.itemSize),r&&O(r,t*i))}function A(e,n){let r=new t.InstancedBufferGeometry,i=e.getIndex();i&&r.setIndex(i);let a=Object.keys(e.attributes);for(let t=0;t<a.length;t++){let n=a[t];r.setAttribute(n,e.attributes[n])}r._sharedAttrNames=a;for(let[e,i]of Object.entries(n))i.setUsage(t.DynamicDrawUsage),r.setAttribute(e,i);return e.boundingSphere&&(r.boundingSphere=e.boundingSphere.clone()),r}function j(e){if(e.setIndex(null),e._sharedAttrNames){for(let t=0;t<e._sharedAttrNames.length;t++)e.deleteAttribute(e._sharedAttrNames[t]);e._sharedAttrNames=null}e.dispose()}var M=class{constructor(){this.pos=[],this.norm=[],this.uv=[],this.bladeT=[],this.partId=[],this.indices=[]}_addVert(e,t,n,r,i,a,o,s,c,l){let u=this.pos.length/3;return this.pos.push(e,t,n),this.norm.push(r,i,a),this.uv.push(o,s),this.bladeT.push(c),this.partId.push(l),u}addFacetedTriOutward(e,t,n,r,i,a,o,s,c){let l=t[0]-e[0],u=t[1]-e[1],d=t[2]-e[2],p=n[0]-e[0],m=n[1]-e[1],h=n[2]-e[2],g=u*h-d*m,_=d*p-l*h,v=l*m-u*p,y=Math.hypot(g,_,v);if(y<1e-8)return;g/=y,_/=y,v/=y;let b=(e[0]+t[0]+n[0])/3-o[0],x=(e[1]+t[1]+n[1])/3-o[1],S=(e[2]+t[2]+n[2])/3-o[2],C=t,w=n,T=i,E=a;g*b+_*x+v*S<0&&(g=-g,_=-_,v=-v,C=n,w=t,T=a,E=i);let ee=this._addVert(e[0],e[1],e[2],g,_,v,r,f(e[1]/c,0,1),f(e[1]/c,0,1),s),te=this._addVert(C[0],C[1],C[2],g,_,v,T,f(C[1]/c,0,1),f(C[1]/c,0,1),s),ne=this._addVert(w[0],w[1],w[2],g,_,v,E,f(w[1]/c,0,1),f(w[1]/c,0,1),s);this.indices.push(ee,te,ne)}addFacetedLoft(e,t,n=1,r=null,i=!1,a=!1){let o=e[0].length;for(let i=0;i<e.length-1;i++){let a=e[i],s=e[i+1],c=0,l=0,u=0;for(let e=0;e<o;e++)c+=a[e][0]+s[e][0],l+=a[e][1]+s[e][1],u+=a[e][2]+s[e][2];let d=[c/(2*o),l/(2*o),u/(2*o)];for(let e=0;e<o;e++){let i=(e+1)%o,c=r?r[e]:n;this.addFacetedTriOutward(a[e],a[i],s[i],e/o,i/o,i/o,d,c,t),this.addFacetedTriOutward(a[e],s[i],s[e],e/o,i/o,e/o,d,c,t)}}if(i){let r=e[0],i=0,a=0,s=0;for(let e=0;e<o;e++)i+=r[e][0],a+=r[e][1],s+=r[e][2];let c=[i/o,a/o,s/o],l=[c[0],c[1]+.1,c[2]];for(let e=0;e<o;e++)this.addFacetedTriOutward(c,r[e],r[(e+1)%o],.5,.5,.5,l,n,t)}if(a){let r=e[e.length-1],i=0,a=0,s=0;for(let e=0;e<o;e++)i+=r[e][0],a+=r[e][1],s+=r[e][2];let c=[i/o,a/o,s/o],l=[c[0],c[1]-.1,c[2]];for(let e=0;e<o;e++)this.addFacetedTriOutward(c,r[e],r[(e+1)%o],.5,.5,.5,l,n,t)}}addBeveledWing(e,t,n=1,r=!1){let i=e.map(e=>[[e.cx,e.cy+e.hw,e.cz],[e.cx,e.cy+e.hw*.25,e.cz+e.ht],[e.cx,e.cy-e.hw,e.cz],[e.cx,e.cy+e.hw*.25,e.cz-e.ht]]);this.addFacetedLoft(i,t,n,null,r,!0)}addFacetedGem(e,t,n,r,i,a,o,s,c=4){let l=[e,t,n],u=[e,t+i,n],d=[e,t-i,n],f=[];for(let i=0;i<c;i++){let o=i/c*Math.PI*2;f.push([e+Math.cos(o)*r,t,n+Math.sin(o)*a])}for(let e=0;e<c;e++){let t=(e+1)%c;this.addFacetedTriOutward(u,f[e],f[t],0,1,1,l,s,o),this.addFacetedTriOutward(d,f[t],f[e],0,1,1,l,s,o)}}toGeometry(e=!0){let n=new t.BufferGeometry;return n.setAttribute(`position`,new t.Float32BufferAttribute(this.pos,3)),n.setAttribute(`normal`,new t.Float32BufferAttribute(this.norm,3)),e&&(n.setAttribute(`uv`,new t.Float32BufferAttribute(this.uv,2)),n.setAttribute(`aBladeT`,new t.Float32BufferAttribute(this.bladeT,1)),n.setAttribute(`aPartId`,new t.Float32BufferAttribute(this.partId,1))),n.setIndex(this.indices),n.computeBoundingSphere(),n}};function N(){let e=new M,t=3.74,n=5.02,r=n,i=[[0,.002,.002],[.2,.072,.02],[.72,.126,.035],[1,.158,.044]],a=[1,0,1,0],o=i.map(([e,n,r])=>{let i=e*t;return[[n,i,0],[0,i,r],[-n,i,0],[0,i,-r]]});for(let t=0;t<o.length-1;t++){let n=o[t],i=o[t+1],s=[0,(n[0][1]+i[0][1])*.5,0];for(let t=0;t<4;t++){let o=(t+1)%4;e.addFacetedTriOutward(n[t],n[o],i[o],a[t],a[o],a[o],s,0,r),e.addFacetedTriOutward(n[t],i[o],i[t],a[t],a[o],a[t],s,0,r)}}let s=[[t*.82,.056,.046],[3.72,.186,.062],[3.98,.106,.048],[4.08,.068,.04]].map(([e,t,n])=>[[t,e,0],[t*.5,e,n*.92],[-t*.5,e,n*.92],[-t,e,0],[-t*.5,e,-n*.92],[t*.5,e,-n*.92]]);e.addFacetedLoft(s,r,1,[1,2,1,1,2,1],!0,!0);for(let t of[-1,1])e.addBeveledWing([{cx:t*.13,cy:3.7800000000000002,cz:0,hw:.096,ht:.046},{cx:t*.36,cy:3.73,cz:0,hw:.064,ht:.032},{cx:t*.62,cy:3.92,cz:0,hw:.012,ht:.006}],r,1,!1),e.addBeveledWing([{cx:t*.14,cy:3.66,cz:0,hw:.052,ht:.034},{cx:t*.22,cy:3.5,cz:0,hw:.03,ht:.02},{cx:t*.18,cy:3.38,cz:0,hw:.01,ht:.008}],r,2,!1);let c=3.7600000000000002;e.addFacetedGem(0,c,.062,.048,.1,.028,r,3,4),e.addFacetedGem(0,c,-.062,.048,.1,.028,r,3,4);let l=[[4.06,.06,.038],[4.68,.066,.042]].map(([e,t,n])=>[[t,e,0],[0,e,n],[-t,e,0],[0,e,-n]]);e.addFacetedLoft(l,r,4,null,!1,!1);let u=[[4.67,.07,.046],[4.79,.096,.064],[n,.008,.008]].map(([e,t,n])=>[[t,e,0],[t*.5,e,n*.92],[-t*.5,e,n*.92],[-t,e,0],[-t*.5,e,-n*.92],[t*.5,e,-n*.92]]);return e.addFacetedLoft(u,r,1,[1,2,1,1,2,1],!0,!0),e.toGeometry(!0)}function P(){let e=new M;return e.addFacetedLoft([[[.24,-.32,.14],[-.16,-.34,.24],[-.26,-.3,-.12],[.12,-.32,-.24]],[[.48,.08,.22],[-.18,.14,.44],[-.46,.04,-.2],[.24,.1,-.42]],[[.09,.64,.06],[-.07,.68,.09],[-.09,.6,-.05],[.06,.64,-.07]]],1.05,0,null,!0,!0),e.toGeometry(!1)}function F(){let e=[0,0,0],n=[.5,.5],r=[],i=.5/Math.cos(Math.PI/8);for(let t=0;t<8;t++){let r=(t+.5)*(Math.PI/4),a=Math.cos(r)*i,o=Math.sin(r)*i;e.push(a,o,0),n.push(a+.5,o+.5)}for(let e=0;e<8;e++)r.push(0,e+1,(e+1)%8+1);let a=new t.BufferGeometry;return a.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),a.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),a.setIndex(r),a.computeBoundingSphere(),a}function I(){let e=[],n=[],r=[],i=0;for(let t of[{r0:.34,r1:1.84,hBase:1.12,flareExp:.56,spikeFreq1:9,spikeFreq2:19,phase:0},{r0:.2,r1:1.2,hBase:2.55,flareExp:.72,spikeFreq1:7,spikeFreq2:15,phase:1.3},{r0:.1,r1:.54,hBase:3.35,flareExp:.85,spikeFreq1:5,spikeFreq2:11,phase:2.4}]){for(let r=0;r<=4;r++){let i=r/4,a=p(t.r0,t.r1,i**+t.flareExp);for(let r=0;r<=24;r++){let o=r/24,s=o*Math.PI*2,c=(.5+.5*Math.sin(s*t.spikeFreq1+t.phase))**1.75,l=.5+.5*Math.cos(s*t.spikeFreq2-t.phase*1.9),u=.36+.88*(c*.7+l*.3),d=a*(.86+.28*l*i),f=i**.82*t.hBase*p(1,u,i);e.push(Math.cos(s)*d,f,Math.sin(s)*d),n.push(o,i)}}for(let e=0;e<4;e++)for(let t=0;t<24;t++){let n=i+e*25+t;r.push(n,n+1,n+25+1,n,n+25+1,n+25)}i+=125}let a=new t.BufferGeometry;return a.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),a.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),a.setIndex(r),a.computeBoundingSphere(),a}function L(){let e=[],n=[],r=[],i=Math.PI*.84;for(let t=0;t<=16;t++){let r=t/16,a=r*i,o=.54+(1-Math.sin(r**.66*Math.PI))*.42,s=Math.sin(r*Math.PI)*.32,c=Math.cos(a),l=Math.sin(a);e.push(c*o,s*.28,l*o),n.push(r,0),e.push(+c,s,+l),n.push(r,1)}for(let e=0;e<16;e++){let t=e*2;r.push(t,t+1,t+3,t,t+3,t+2)}let a=new t.BufferGeometry;return a.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),a.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),a.setIndex(r),a.computeBoundingSphere(),a}function re(){let e=[],n=[],r=[],i=0,a=y(77319);function o(t,a){for(let o of[[0,1,0],[0,0,1]]){for(let r=0;r<t.length;r++){let i=r/(t.length-1),s=a*(.2+.8*Math.sin(i*Math.PI)),c=t[r];e.push(c[0]-o[0]*s,c[1]-o[1]*s,c[2]-o[2]*s),n.push(i,0),e.push(c[0]+o[0]*s,c[1]+o[1]*s,c[2]+o[2]*s),n.push(i,1)}for(let e=0;e<t.length-1;e++){let t=i+e*2;r.push(t,t+1,t+3,t,t+3,t+2)}i+=t.length*2}}let s=[],c=0,l=0;for(let e=0;e<=24;e++){let t=e/24,n=Math.sin(t*Math.PI),r=Math.sin(t*9.5)*.14*n;c=c*.58+(a()-.5)*.18*n,l=l*.58+(a()-.5)*.16*n,s.push([(t-.5)*2,(c+r)*n,l*n])}o(s,.025);for(let e of[6,12,18]){let t=s[e],n=(e%4==0?-1:1)*(.48+a()*.35),r=(a()-.5)*.52,i=[t],c=t[0],l=t[1],u=t[2];for(let e=1;e<=7;e++)c+=.085+a()*.04,l+=n*.082+(a()-.5)*.06,u+=r*.082+(a()-.5)*.06,i.push([c,l,u]);o(i,.014)}let u=new t.BufferGeometry;return u.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),u.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),u.setIndex(r),u.computeBoundingSphere(),u}function ie(){let e=[],n=[],r=[],i=[],a=0;for(let t of[{rBot:6.5,rTop:12.5},{rBot:11.5,rTop:18.8}]){for(let i=0;i<=2;i++){let a=i/2,o=p(t.rBot,t.rTop,a**1.15);for(let t=0;t<=24;t++){let i=t/24,s=i*Math.PI*2,c=Math.cos(s),l=Math.sin(s);e.push(c*o,a,l*o),n.push(c,0,l),r.push(i,a)}}for(let e=0;e<2;e++)for(let t=0;t<24;t++){let n=a+e*25+t;i.push(n,n+1,n+25+1,n,n+25+1,n+25)}a+=75}let o=new t.BufferGeometry;return o.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),o.setAttribute(`normal`,new t.Float32BufferAttribute(n,3)),o.setAttribute(`uv`,new t.Float32BufferAttribute(r,2)),o.setIndex(i),o.computeBoundingSphere(),o}function ae(e,n,r=0,i=2){let a=[],o=[],s=[],c=0;for(let t=0;t<i;t++){let l=t/i*Math.PI,u=e*.5*Math.cos(l),d=e*.5*Math.sin(l);a.push(-u,r,-d,u,r,d,u,r+n,d,-u,r+n,-d),o.push(0,0,1,0,1,1,0,1),s.push(c,c+1,c+2,c,c+2,c+3),c+=4}let l=new t.BufferGeometry;return l.setAttribute(`position`,new t.Float32BufferAttribute(a,3)),l.setAttribute(`uv`,new t.Float32BufferAttribute(o,2)),l.setIndex(s),l.computeBoundingSphere(),l}function R(){let e=[],n=[],r=[],i=0;function a(t,a,o,s,c){for(let r=0;r<=s;r++){let i=r/s,l=i*Math.PI*2,u=Math.cos(l),d=Math.sin(l);e.push(u*t,o,d*t),n.push(i,c),e.push(u*a,o,d*a),n.push(i,c+.48)}for(let e=0;e<s;e++){let t=i+e*2;r.push(t,t+1,t+3,t,t+3,t+2)}i+=(s+1)*2}a(.976,.992,.96,56,0),a(.844,.858,.96,56,0),a(.764,.782,-.78,56,0),a(.448,.466,-1.55,44,0);for(let t=0;t<12;t++){let a=t/12*Math.PI*2,o=Math.cos(a),s=Math.sin(a),c=-s*.0085,l=o*.0085,u=t%2==0?.85:.458,d=t%2==0?-.75:-1.55,f=t%2==0?.96:.1,p=o*u,m=s*u;e.push(p-c,d,m-l,p+c,d,m+l,p+c,f,m+l,p-c,f,m-l),n.push(t/12,.52,t/12,.52,t/12,.96,t/12,.96),r.push(i,i+1,i+2,i,i+2,i+3),i+=4}let o=new t.BufferGeometry;return o.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),o.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),o.setIndex(r),o.computeBoundingSphere(),o}function z(){let e=[],n=[],r=[],i=0;for(let t of[{rMax:2.5,yCenter:1.15,yRim:-3.2},{rMax:1.98,yCenter:-.25,yRim:-4.1}]){for(let r=0;r<=6;r++){let i=r/6,a=p(.1,t.rMax,i),o=p(t.yCenter,t.yRim,i**1.45);for(let r=0;r<=36;r++){let s=r/36*Math.PI*2,c=Math.cos(s)*a,l=Math.sin(s)*a,u=Math.sin(s*3+i*4.2)*.28*i;e.push(c,o+u,l),n.push(c/t.rMax,l/t.rMax)}}for(let e=0;e<6;e++)for(let t=0;t<36;t++){let n=i+e*37+t;r.push(n,n+37,n+1,n+1,n+37,n+37+1)}i+=259}let a=new t.BufferGeometry;return a.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),a.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),a.setIndex(r),a.computeBoundingSphere(),a}function B(){let e=[],n=[],r=[],i=[],a=[],o=0;for(let t of[{rIn:.78,rOut:3.4,yIn:.22,yOut:2.7,wave:.4,upper:0},{rIn:.68,rOut:2.55,yIn:-1.1,yOut:-4.4,wave:.32,upper:1}]){for(let a=0;a<=5;a++){let o=a/5,s=p(t.rIn,t.rOut,o),c=p(t.yIn,t.yOut,o**1.3);for(let a=0;a<=36;a++){let l=a/36*Math.PI*2,u=Math.cos(l),d=Math.sin(l),f=u*s,p=d*s,m=(Math.sin(l*3+o*4)*.6+Math.cos(l*5-o*3)*.4)*t.wave*Math.sin(o*Math.PI);e.push(f,c+m,p),t.upper>.5?n.push(-u*.2,-.98,-d*.2):n.push(u*.14,.99,d*.14),r.push(f/t.rOut,p/t.rOut),i.push(o,t.upper)}}for(let e=0;e<5;e++)for(let t=0;t<36;t++){let n=o+e*37+t;a.push(n,n+37,n+1,n+1,n+37,n+37+1)}o+=222}let s=new t.BufferGeometry;return s.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),s.setAttribute(`normal`,new t.Float32BufferAttribute(n,3)),s.setAttribute(`uv`,new t.Float32BufferAttribute(r,2)),s.setAttribute(`aCloudMeta`,new t.Float32BufferAttribute(i,2)),s.setIndex(a),s.computeBoundingSphere(),s}function oe(e,t){if(typeof document<`u`&&typeof document.createElement==`function`){let n=document.createElement(`canvas`);return n.width=e,n.height=t,n}return null}function V(e,n=!1){if(!e){let e=new Uint8Array([255,255,255,255]),n=new t.DataTexture(e,1,1,t.RGBAFormat);return n.needsUpdate=!0,n}let r=new t.CanvasTexture(e);return r.wrapS=n?t.RepeatWrapping:t.ClampToEdgeWrapping,r.wrapT=n?t.RepeatWrapping:t.ClampToEdgeWrapping,r.minFilter=t.LinearMipmapLinearFilter,r.magFilter=t.LinearFilter,r.generateMipmaps=!0,r.anisotropy=4,r.needsUpdate=!0,r}function se(e,t,n,r,i){e.save(),e.translate(t,n);let a=r*.45;e.beginPath();let o=i%6;o===0?(e.moveTo(-a,-a),e.lineTo(a,-a),e.moveTo(0,-a),e.lineTo(0,a),e.moveTo(-a*.75,0),e.lineTo(a*.75,0),e.moveTo(-a*.85,a),e.lineTo(a*.85,a)):o===1?(e.moveTo(0,-a),e.lineTo(a*.8,0),e.lineTo(0,a),e.lineTo(-a*.8,0),e.closePath(),e.moveTo(0,-a*.55),e.lineTo(0,a*.55)):o===2?(e.moveTo(-a*.7,-a),e.lineTo(-a*.7,a),e.moveTo(a*.7,-a),e.lineTo(a*.7,a),e.moveTo(-a*.7,-a*.35),e.lineTo(a*.7,-a*.35),e.moveTo(-a*.7,a*.35),e.lineTo(a*.7,a*.35)):o===3?(e.moveTo(0,-a),e.lineTo(-a*.85,a*.85),e.moveTo(0,-a),e.lineTo(a*.85,a*.85),e.moveTo(-a*.55,a*.15),e.lineTo(a*.55,a*.15),e.moveTo(0,-a*.35),e.lineTo(0,a)):o===4?(e.arc(0,0,a*.68,0,Math.PI*2),e.moveTo(-a,0),e.lineTo(a,0),e.moveTo(0,-a),e.lineTo(0,a)):(e.moveTo(-a*.85,-a*.75),e.lineTo(a*.85,-a*.75),e.moveTo(-a*.55,0),e.lineTo(a*.55,0),e.moveTo(-a*.85,a*.75),e.lineTo(a*.85,a*.75),e.moveTo(-a*.3,-a*.75),e.lineTo(-a*.3,a*.75),e.moveTo(a*.3,-a*.75),e.lineTo(a*.3,a*.75)),e.stroke(),e.restore()}function H(){let e=1024,t=oe(e,e);if(!t)return V(null);let n=t.getContext(`2d`);if(!n)return V(null);n.clearRect(0,0,e,e);let r=n.createRadialGradient(512,512,8,512,512,118);r.addColorStop(0,`rgba(255,255,255,0.28)`),r.addColorStop(.5,`rgba(130,230,255,0.10)`),r.addColorStop(1,`rgba(0,0,0,0.00)`),n.fillStyle=r,n.fillRect(0,0,e,e),n.lineCap=`round`,n.lineJoin=`round`;let i=(e,t,r,i=1,a=.28)=>{n.save(),n.strokeStyle=`rgba(95, 215, 255, ${a})`,n.lineWidth=r,n.beginPath(),e(),n.stroke(),n.strokeStyle=`rgba(255, 255, 255, ${i})`,n.lineWidth=t,n.beginPath(),e(),n.stroke(),n.restore()},a=[492,476,422,410,356,268,256,140,92],o=[5.8,2.6,5,2.2,2,4,2,3.4,2.6];for(let e=0;e<a.length;e++)i(()=>n.arc(512,512,a[e],0,Math.PI*2),o[e],o[e]*2.4,.96,.26);i(()=>{for(let e=0;e<48;e++){let t=e/48*Math.PI*2,r=(e+.5)/48*Math.PI*2,i=(e+1)/48*Math.PI*2;n.moveTo(512+Math.cos(t)*476,512+Math.sin(t)*476),n.quadraticCurveTo(512+Math.cos(r)*498,512+Math.sin(r)*498,512+Math.cos(i)*476,512+Math.sin(i)*476)}},2.2,5.2,.9,.22),n.save();for(let e=0;e<2;e++){n.strokeStyle=e===0?`rgba(70, 205, 255, 0.36)`:`rgba(235, 252, 255, 0.96)`,n.lineWidth=e===0?6.4:2.8;for(let e=0;e<32;e++){let t=e/32*Math.PI*2;n.save(),n.translate(512+Math.cos(t)*449,512+Math.sin(t)*449),n.rotate(t+Math.PI*.5),se(n,0,0,24,e),n.restore()}}n.restore();let s=(e,t,r)=>{for(let i=0;i<t;i++){let a=r+i/t*Math.PI*2,o=512+Math.cos(a)*e,s=512+Math.sin(a)*e;i===0?n.moveTo(o,s):n.lineTo(o,s)}n.closePath()};i(()=>{s(408,3,-Math.PI*.5),s(408,3,Math.PI*.5)},6,14.8,1,.34),i(()=>{s(382,3,-Math.PI*.5),s(382,3,Math.PI*.5)},2.6,7,.82,.22),i(()=>{s(408,6,0),s(408,6,Math.PI/6)},2.2,6,.6,.16);let c=[[1,1,1],[0,0,0],[0,1,0],[1,0,1],[0,0,1],[1,1,0],[1,0,0],[0,1,1]];i(()=>{for(let e=0;e<8;e++){let t=e/8*Math.PI*2,r=Math.cos(t),i=Math.sin(t),a=-i,o=r;for(let t=0;t<3;t++){let s=304+t*15,l=512+r*s,u=512+i*s;c[e][t]===1?(n.moveTo(l-a*28,u-o*28),n.lineTo(l+a*28,u+o*28)):(n.moveTo(l-a*28,u-o*28),n.lineTo(l-a*6,u-o*6),n.moveTo(l+a*6,u+o*6),n.lineTo(l+a*28,u+o*28))}}},4.4,10.5,.95,.26),i(()=>{for(let e=0;e<16;e++){let t=e/16*Math.PI*2;n.moveTo(512+Math.cos(t)*140,512+Math.sin(t)*140),n.lineTo(512+Math.cos(t)*256,512+Math.sin(t)*256)}},2.2,6,.72,.18);for(let e=0;e<6;e++){let t=-Math.PI*.5+e/6*Math.PI*2,r=512+Math.cos(t)*408,i=512+Math.sin(t)*408,a=n.createRadialGradient(r,i,2,r,i,28);a.addColorStop(0,`rgba(255,255,255,1.0)`),a.addColorStop(.32,`rgba(120,230,255,0.82)`),a.addColorStop(1,`rgba(50,175,255,0.0)`),n.fillStyle=a,n.beginPath(),n.arc(r,i,28,0,Math.PI*2),n.fill()}return i(()=>{for(let e=0;e<8;e++){let t=e/8*Math.PI*2,r=(e+.5)/8*Math.PI*2,i=(e+1)/8*Math.PI*2;n.moveTo(512+Math.cos(t)*58,512+Math.sin(t)*58),n.lineTo(512+Math.cos(r)*136,512+Math.sin(r)*136),n.lineTo(512+Math.cos(i)*58,512+Math.sin(i)*58),n.moveTo(512+Math.cos(r)*42,512+Math.sin(r)*42),n.lineTo(512+Math.cos(r)*136,512+Math.sin(r)*136)}},2.6,6.8,.94,.24),V(t,!1)}function ce(){let e=oe(512,512);if(!e)return V(null);let t=e.getContext(`2d`);if(!t)return V(null);t.clearRect(0,0,512,512);let n=(e,n)=>{t.strokeStyle=`rgba(75,210,255,0.34)`,t.lineWidth=n*2.4,t.beginPath(),e(),t.stroke(),t.strokeStyle=`rgba(255,255,255,0.94)`,t.lineWidth=n,t.beginPath(),e(),t.stroke()};return n(()=>t.arc(256,256,238,0,Math.PI*2),4),n(()=>t.arc(256,256,214,0,Math.PI*2),2.2),n(()=>t.arc(256,256,148,0,Math.PI*2),3),n(()=>t.arc(256,256,86,0,Math.PI*2),2.2),n(()=>{for(let e=0;e<3;e++){let n=Math.PI/6*e;for(let e=0;e<4;e++){let r=n+e/4*Math.PI*2,i=256+Math.cos(r)*212,a=256+Math.sin(r)*212;e===0?t.moveTo(i,a):t.lineTo(i,a)}t.closePath()}},3),n(()=>{for(let e=0;e<24;e++){let n=e/24*Math.PI*2,r=e%2==0?148:214;t.moveTo(256+Math.cos(n)*r,256+Math.sin(n)*r),t.lineTo(256+Math.cos(n)*238,256+Math.sin(n)*238)}},2),V(e,!1)}function le(){let e=1024,t=oe(e,e);if(!t)return V(null);let n=t.getContext(`2d`);if(!n)return V(null);n.clearRect(0,0,e,e);let r=[44209,81923,15731,63409];function i(e,t,r,i,a=0,o=0,s=null){if(e.length<2)return;let c=[],l=[],u=e.length;for(let n=0;n<u;n++){let i=n/(u-1),d=e[Math.max(0,n-1)],f=e[Math.min(u-1,n+1)],p=f[0]-d[0],m=f[1]-d[1],h=Math.hypot(p,m)||1,g=-m/h,_=p/h,v=(1-i)**1.38,y=s?.68+s()*.64:1,b=(r+(t-r)*v)*.5*(n===u-1?0:y);c.push([e[n][0]+a+g*b,e[n][1]+o+_*b]),l.push([e[n][0]+a-g*b,e[n][1]+o-_*b])}n.fillStyle=i,n.beginPath(),n.moveTo(c[0][0],c[0][1]);for(let e=1;e<u;e++)n.lineTo(c[e][0],c[e][1]);for(let e=u-2;e>=0;e--)n.lineTo(l[e][0],l[e][1]);n.closePath(),n.fill()}for(let e=0;e<4;e++){let t=e%2*512,a=Math.floor(e/2)*512,o=t+256,s=a+256,c=y(r[e]);n.save(),n.beginPath(),n.rect(t+2,a+2,508,508),n.clip();let l=n.createRadialGradient(o,s,2,o,s,170);l.addColorStop(0,`rgba(255, 255, 65, 0.98)`),l.addColorStop(.11,`rgba(170, 255, 42, 0.94)`),l.addColorStop(.24,`rgba(32,  240, 24, 0.80)`),l.addColorStop(.48,`rgba(6,   170, 12, 0.44)`),l.addColorStop(.76,`rgba(2,   90,  4,  0.16)`),l.addColorStop(1,`rgba(0,   0,   0,  0.00)`),n.fillStyle=l,n.fillRect(t,a,512,512);let u=8+e%3,d=[],m=[];for(let e=0;e<u;e++)d.push(e/u*Math.PI*2+(c()-.5)*.34);d.sort((e,t)=>e-t);for(let e=0;e<u;e++){let t=d[e],n=o,r=s,i=145+c()*98,a=[[n,r]];for(let e=1;e<=18;e++){t+=(c()-.5)*.68;let e=10+c()*14;if(n+=Math.cos(t)*e,r+=Math.sin(t)*e,Math.hypot(n-o,r-s)>i)break;a.push([n,r])}m.push(a)}for(let e=0;e<u;e++){let t=m[e],r=m[(e+1)%u];for(let e of[{k0:1,k1:3,shadeG:235,litB:165,op:.72},{k0:3,k1:6,shadeG:215,litB:130,op:.58},{k0:6,k1:9,shadeG:185,litB:90,op:.36}]){if(t.length<=e.k1||r.length<=e.k1)continue;let i=t[e.k0],a=t[e.k1],l=r[e.k1],u=r[e.k0],d=(a[0]+l[0])*.5+(c()-.5)*16,m=(a[1]+l[1])*.5+(c()-.5)*16,h=(i[0]+u[0])*.5+(c()-.5)*9,g=(i[1]+u[1])*.5+(c()-.5)*9,_=(i[0]+a[0]+l[0]+u[0])*.25,v=(i[1]+a[1]+l[1]+u[1])*.25,y=[i,a,[d,m],l,u,[h,g]].map(e=>[p(e[0],_,.14),p(e[1],v,.14)]),b=((_-o)*-.7+(v-s)*-.7)/(Math.hypot(_-o,v-s)+1),x=Math.round(f(e.litB*(.45+.55*(.5+.5*b)),22,235));n.fillStyle=`rgba(6, ${e.shadeG}, ${x}, ${e.op.toFixed(2)})`,n.beginPath(),n.moveTo(y[0][0],y[0][1]);for(let e=1;e<y.length;e++)n.lineTo(y[e][0],y[e][1]);n.closePath(),n.fill(),n.strokeStyle=`rgba(14, 155, ${Math.min(255,x+75)}, ${(e.op*.85).toFixed(2)})`,n.lineWidth=1.4,n.beginPath(),n.moveTo(y[0][0],y[0][1]),n.lineTo(y[1][0],y[1][1]),n.lineTo(y[2][0],y[2][1]),n.stroke()}}for(let e=0;e<u;e++){let t=m[e],n=m[(e+1)%u];for(let e of[2,4,6]){if(c()>.62||t.length<=e||n.length<=e)continue;let r=t[e],a=n[Math.min(n.length-1,e+ +(c()>.5))],o=[r,[p(r[0],a[0],.35)+(c()-.5)*13,p(r[1],a[1],.35)+(c()-.5)*13],[p(r[0],a[0],.68)+(c()-.5)*13,p(r[1],a[1],.68)+(c()-.5)*13],a],s=f(1-e*.13,.15,.92);i(o,6.5*s+1.6,1.2,`rgba(8, 255, 0, 0.90)`,0,0,c),i(o,2.2*s+.7,.4,`rgba(18, 120, 255, 0.82)`,1.9,1.9,null),s>.28&&i(o,2.6*s,.35,`rgba(${Math.round(235*s)}, 250, 50, ${(.88*s).toFixed(2)})`,0,0,null)}}for(let e=0;e<u;e++){let t=m[e];i(t,15.2,.9,`rgba(10, 255, 0, 0.96)`,0,0,c),i(t,3.4,.5,`rgba(16, 135, 255, 0.90)`,2.6,2.6,null);let n=Math.max(3,Math.floor(t.length*.82));i(t.slice(0,n),6,.4,`rgba(255, 255, 75, 0.96)`,0,0,null),i(t.slice(0,Math.max(2,Math.floor(t.length*.45))),3.2,.3,`rgba(255, 255, 160, 0.98)`,0,0,null);for(let e=1;e<t.length-1;e++){let n=t[e],r=Math.atan2(t[Math.min(t.length-1,e+1)][1]-n[1],t[Math.min(t.length-1,e+1)][0]-n[0]),a=e<5?2:1;for(let l=0;l<a;l++){if(c()>.78)continue;let a=r+(l%2==0?1:-1)*(c()>.5?1:-1)*(.48+c()*.58),u=[n],d=n[0],p=n[1],m=4+Math.floor(c()*5);for(let e=0;e<m&&(a+=(c()-.5)*.72,d+=Math.cos(a)*(8+c()*12),p+=Math.sin(a)*(8+c()*12),!(Math.hypot(d-o,p-s)>244));e++)u.push([d,p]);if(u.length>2){let n=f(1-e/t.length*1.15,0,1);i(u,5.4*(.45+.55*n),.4,`rgba(8, 245, 0, 0.88)`,0,0,c),i(u,1.6,.3,`rgba(18, 125, 248, 0.76)`,1.4,1.4,null),n>.16&&i(u.slice(0,Math.max(2,Math.ceil(u.length*.7))),2.1*n+.4,.25,`rgba(${Math.round(240*n)}, 248, 55, ${(.88*n).toFixed(2)})`,0,0,null)}}}}for(let e=0;e<28;e++){let t=e/28*Math.PI*2+(c()-.5)*.18,n=o,r=s,a=[[n,r]],l=3+Math.floor(c()*4);for(let e=0;e<l;e++)t+=(c()-.5)*.55,n+=Math.cos(t)*(8+c()*13),r+=Math.sin(t)*(8+c()*13),a.push([n,r]);i(a,3.2,.25,`rgba(12, 240, 0, 0.86)`,0,0,null),i(a,1.2,.2,`rgba(22, 140, 255, 0.78)`,1.1,1.1,null),i(a.slice(0,3),1.6,.2,`rgba(235, 252, 90, 0.88)`,0,0,null)}n.restore()}return V(t,!1)}function U(){let e=new Uint8Array(65536);function n(e,t,n,r){let i=(e%n+n)%n,a=(t%n+n)%n,o=Math.imul(i,374761393)+Math.imul(a,668265263)+Math.imul(r,0x55fdc781);return(((o=Math.imul(o^o>>>13,0x4bf19f61))^o>>>16)>>>0)/0xffffffff}function r(e,t,r,i){let a=e*r,o=t*r,s=Math.floor(a),c=Math.floor(o),l=a-s,u=o-c,d=l*l*(3-2*l),f=u*u*(3-2*u);return p(p(n(s,c,r,i),n(s+1,c,r,i),d),p(n(s,c+1,r,i),n(s+1,c+1,r,i),d),f)}for(let t=0;t<128;t++)for(let n=0;n<128;n++){let i=n/128,a=t/128,o=r(i,a,4,11)*.56+r(i,a,8,23)*.3+r(i,a,16,47)*.14,s=r(i,a,6,71)*.55+r(i,a,12,89)*.3+r(i,a,24,103)*.15,c=r(i,a,12,131)*.55+r(i,a,24,173)*.45,l=(t*128+n)*4;e[l]=Math.round(f(o,0,1)*255),e[l+1]=Math.round(f(s,0,1)*255),e[l+2]=Math.round(f(c,0,1)*255),e[l+3]=255}let i=new t.DataTexture(e,128,128,t.RGBAFormat);return i.wrapS=t.RepeatWrapping,i.wrapT=t.RepeatWrapping,i.minFilter=t.LinearFilter,i.magFilter=t.LinearFilter,i.needsUpdate=!0,i}let W=null,ue=!1;function G(){if(!W)return!1;for(let e of Object.keys(W))e!==`refCount`&&W[e]&&typeof W[e].dispose==`function`&&W[e].dispose();return W=null,!0}function de(){return W||={refCount:0,skyArrayTex:H(),innerMandalaTex:ce(),tectonicCrackTex:le(),noiseTex:U(),rainSwordGeo:N(),rockShardGeo:P(),shockCrown3DGeo:I(),slashArcGeo:L(),lightningBoltGeo:re(),pressureVeilGeo:ie(),skyDepthRingsGeo:R(),stormVortexGeo:z(),cloudSeaGeo:B(),swordAuraGeo:ae(.72,3.88,-.05,2),flightStreakGeo:ae(.86,1,0,2),impactFlashGeo:ae(1,1,-.5,3),octDiscGeo:F(),sparkNeedleGeo:ae(.11,1,0,2),moteDiamondGeo:new t.PlaneGeometry(1,1)},W.refCount++,W}function et(){W&&(W.refCount=Math.max(0,W.refCount-1),W.refCount<=0&&!ue&&G())}let tt=`
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`,nt=`
uniform sampler2D uMap;
uniform sampler2D uNoiseTex;
uniform float uTime;
uniform float uRotSign;
uniform float uOpenProgress;
uniform float uWipeProgress;
uniform float uOpacity;
uniform float uIntensity;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorAccent;
varying vec2 vUv;

void main() {
  if (uOpacity <= 0.002 || uWipeProgress >= 0.998) discard;
  vec2 centered = vUv * 2.0 - 1.0;
  float r = length(centered);
  if (r > 1.0) discard;

  float ang = atan(centered.y, centered.x);
  // Single-fetch radial branch skips duplicate uMap sample on ~90% of sky array area!
  vec4 tex;
  if (r >= 0.56) {
    float rotOuter = uTime * 0.18 * uRotSign;
    float cO = cos(rotOuter), sO = sin(rotOuter);
    tex = texture2D(uMap, vec2(centered.x * cO - centered.y * sO, centered.x * sO + centered.y * cO) * 0.5 + 0.5);
  } else if (r <= 0.50) {
    float rotInner = -uTime * 0.28 * uRotSign;
    float cI = cos(rotInner), sI = sin(rotInner);
    tex = texture2D(uMap, vec2(centered.x * cI - centered.y * sI, centered.x * sI + centered.y * cI) * 0.5 + 0.5);
  } else {
    float rotOuter = uTime * 0.18 * uRotSign;
    float rotInner = -uTime * 0.28 * uRotSign;
    float cO = cos(rotOuter), sO = sin(rotOuter);
    float cI = cos(rotInner), sI = sin(rotInner);
    vec2 uvOuter = vec2(centered.x * cO - centered.y * sO, centered.x * sO + centered.y * cO) * 0.5 + 0.5;
    vec2 uvInner = vec2(centered.x * cI - centered.y * sI, centered.x * sI + centered.y * cI) * 0.5 + 0.5;
    tex = mix(texture2D(uMap, uvOuter), texture2D(uMap, uvInner), 1.0 - smoothstep(0.50, 0.56, r));
  }
  float patternAlpha = tex.a;
  if (patternAlpha <= 0.008) discard;

  float openMask = (uOpenProgress < 0.995) ? smoothstep(r - 0.14, r + 0.02, uOpenProgress * 1.16) : 1.0;
  float openRingGlow = (uOpenProgress < 0.995)
    ? (1.0 - smoothstep(0.0, 0.10, abs(r - uOpenProgress * 1.05))) * (1.0 - smoothstep(0.82, 1.0, uOpenProgress))
    : 0.0;

  // Skip 2 wipe noise fetches & swirl trig completely during Act 1 & Act 2 (82% of animation)!
  float wipeMask = 1.0;
  float wipeLineFlare = 0.0;
  if (uWipeProgress > 0.001) {
    float swA = r * 3.6 - uTime * 0.40;
    float cS = cos(swA), sS = sin(swA);
    vec2 rotP = vec2(centered.x * cS - centered.y * sS, centered.x * sS + centered.y * cS);
    float n1 = texture2D(uNoiseTex, rotP * 1.05 + vec2(0.5, 0.5)).r;
    float n2 = texture2D(uNoiseTex, centered * 2.1 - vec2(uTime * 0.07, -uTime * 0.05)).g;
    float fbm = n1 * 0.65 + n2 * 0.35;
    float spiralWave = 0.5 + 0.5 * sin(ang * 2.0 + r * 4.5 - uTime * 1.4);
    float eraseField = (1.0 - r) * 0.48 + fbm * 0.38 + spiralWave * 0.16;
    float wipeCut = uWipeProgress * 1.24 - 0.10;
    wipeMask = smoothstep(wipeCut - 0.14, wipeCut + 0.14, eraseField);
    wipeLineFlare = smoothstep(0.14, 0.0, abs(eraseField - wipeCut)) * (1.0 - smoothstep(0.85, 1.0, uWipeProgress));
  }

  float wave = 0.80 + 0.22 * sin(ang * 6.0 - uTime * 3.2 + r * 7.0);
  float coreBright = smoothstep(0.55, 0.96, tex.r * patternAlpha);

  vec3 col = mix(uColorPrimary, uColorAccent, 0.38 + 0.30 * sin(r * 9.0 - uTime * 2.0));
  col = mix(col, uColorCore, coreBright * 0.74);
  col *= wave * uIntensity * 1.02;
  float inkMask = smoothstep(0.05, 0.35, patternAlpha);
  col += uColorCore * (openRingGlow * 0.62 + wipeLineFlare * 0.72) * inkMask * uIntensity;

  float alpha = clamp(patternAlpha * (0.94 + wipeLineFlare * 0.20) * openMask * wipeMask * uOpacity, 0.0, 1.0);
  if (alpha <= 0.004) discard;
  gl_FragColor = vec4(col, alpha);
  #include <colorspace_fragment>
}
`,rt=`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;function it(e,n=640){let r=new t.BufferGeometry;r.setAttribute(`position`,new t.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3)),r.setAttribute(`uv`,new t.Float32BufferAttribute([0,0,2,0,0,2],2));let i=new t.Scene,a=new t.OrthographicCamera(-1,1,1,-1,0,1),o=new t.ShaderMaterial({vertexShader:rt,fragmentShader:`
uniform sampler2D tInput; uniform vec2 uTexelSize; varying vec2 vUv;
vec3 san(vec3 c){ return vec3((c.r>=0.0&&c.r<=64.0)?c.r:0.0, (c.g>=0.0&&c.g<=64.0)?c.g:0.0, (c.b>=0.0&&c.b<=64.0)?c.b:0.0); }
vec3 ex(vec3 r){ vec3 c=san(r); float p=max(c.r,max(c.g,c.b)); return (c/(1.0+max(0.0,p-0.96)*0.86))*smoothstep(0.30,0.88,p); }
void main(){ vec2 h=uTexelSize*0.5; gl_FragColor=vec4((ex(texture2D(tInput,vUv+vec2(-h.x,-h.y)).rgb)+ex(texture2D(tInput,vUv+vec2(h.x,-h.y)).rgb)+ex(texture2D(tInput,vUv+vec2(-h.x,h.y)).rgb)+ex(texture2D(tInput,vUv+vec2(h.x,h.y)).rgb))*0.25,1.0); }`,uniforms:{tInput:{value:null},uTexelSize:{value:new t.Vector2(1/1280,1/720)}},depthTest:!1,depthWrite:!1,fog:!1,toneMapped:!1}),s=new t.ShaderMaterial({vertexShader:rt,fragmentShader:`
uniform sampler2D tInput; uniform vec2 uOffset; varying vec2 vUv;
void main(){ vec3 s=texture2D(tInput,vUv).rgb*0.28; s+=texture2D(tInput,vUv+vec2(-uOffset.x,-uOffset.y)).rgb*0.18; s+=texture2D(tInput,vUv+vec2(uOffset.x,-uOffset.y)).rgb*0.18; s+=texture2D(tInput,vUv+vec2(-uOffset.x,uOffset.y)).rgb*0.18; s+=texture2D(tInput,vUv+vec2(uOffset.x,uOffset.y)).rgb*0.18; gl_FragColor=vec4(s,1.0); }`,uniforms:{tInput:{value:null},uOffset:{value:new t.Vector2(1/640,1/360)}},depthTest:!1,depthWrite:!1,fog:!1,toneMapped:!1}),c=new t.ShaderMaterial({vertexShader:rt,fragmentShader:`
uniform sampler2D tBase; uniform sampler2D tTight; uniform sampler2D tMid; uniform sampler2D tWide; uniform float uGlowStrength; uniform float uLightBgScale; uniform float uOutputSrgb; varying vec2 vUv;
vec3 san(vec3 c){ return vec3((c.r>=0.0&&c.r<=64.0)?c.r:0.0, (c.g>=0.0&&c.g<=64.0)?c.g:0.0, (c.b>=0.0&&c.b<=64.0)?c.b:0.0); }
void main(){ vec4 b=texture2D(tBase,vUv); vec3 col=san(b.rgb); vec3 glow=vec3(0.0); if(uGlowStrength>0.001){ glow=(texture2D(tTight,vUv).rgb*0.44+texture2D(tMid,vUv).rgb*0.22+texture2D(tWide,vUv).rgb*0.075)*(uGlowStrength*uLightBgScale); col+=glow; } float m=max(col.r,max(col.g,col.b)); if(m>0.86){ col*=(0.86+(m-0.86)/(1.0+(m-0.86)*1.22))/m; } col=clamp(col,0.0,1.0); float outA=clamp(max(b.a,max(glow.r,max(glow.g,glow.b))),0.0,1.0); vec3 srgb=mix(col*12.92,1.055*pow(max(col,vec3(1e-5)),vec3(1.0/2.4))-0.055,step(vec3(0.0031308),col)); gl_FragColor=vec4(uOutputSrgb>0.5?srgb:col,outA); }`,uniforms:{tBase:{value:null},tTight:{value:null},tMid:{value:null},tWide:{value:null},uGlowStrength:{value:1},uLightBgScale:{value:1},uOutputSrgb:{value:1}},depthTest:!1,depthWrite:!1,fog:!1,toneMapped:!1}),l=new t.Mesh(r,o);l.frustumCulled=!1,i.add(l);let u=e&&typeof e.getContext==`function`?e.getContext():null,d=!!e?.capabilities?.isWebGL2,f=u&&(d?u.getExtension(`EXT_color_buffer_float`)||u.getExtension(`EXT_color_buffer_half_float`):u.getExtension(`OES_texture_half_float`)&&u.getExtension(`EXT_color_buffer_half_float`)&&u.getExtension(`OES_texture_half_float_linear`))?t.HalfFloatType:t.UnsignedByteType,p=(e,n,r)=>new t.WebGLRenderTarget(Math.max(2,e),Math.max(2,n),{type:f,format:t.RGBAFormat,minFilter:t.LinearFilter,magFilter:t.LinearFilter,depthBuffer:r,stencilBuffer:!1}),m=null,h=0,g=0,_=n,v=new t.Vector4,y=new t.Vector4,b=new t.Color,x=[],S=[];function C(e,t,n){let r=Math.max(128,n||_);if(m&&h===e&&g===t&&_===r)return;m&&Object.values(m).forEach(e=>e&&typeof e.dispose==`function`&&e.dispose()),h=e,g=t,_=r;let i=Math.max(2,e>>1),a=Math.max(2,t>>1),o=Math.max(i,a);if(o>_){let e=_/o;i=Math.max(2,Math.floor(i*e)),a=Math.max(2,Math.floor(a*e))}let s=Math.max(2,i>>1),c=Math.max(2,a>>1),l=Math.max(2,s>>1),u=Math.max(2,c>>1);m={base:p(e,t,!0),vfxOnly:null,t1a:p(i,a,!1),t1b:p(i,a,!1),t2:p(s,c,!1),t3:p(l,u,!1),s:[[i,a],[s,c],[l,u]]}}return{async prewarmShaders(){let t=[o,s,c];for(let n=0;n<t.length;n++)l.material=t[n],typeof e.compileAsync==`function`?await e.compileAsync(i,a):typeof e.compile==`function`&&e.compile(i,a)},render(n,r,u,d,f,_,w,T,E,ee,te={}){C(Math.max(2,Math.floor(f)),Math.max(2,Math.floor(_)),w);let ne=e.autoClear,D=e.getScissorTest(),O=e.toneMapping,k=e.shadowMap?e.shadowMap.autoUpdate:void 0,A=e.xr?e.xr.enabled:void 0;e.getViewport(v),e.getScissor(y),e.getClearColor(b);let j=e.getClearAlpha();e.autoClear=!0,e.setScissorTest(!1),e.toneMapping=t.NoToneMapping,e.xr&&(e.xr.enabled=!1);try{e.setRenderTarget(m.base),e.clear(!0,!0,!1),e.render(n,r);let f=m.base.texture,_=h,C=g,w=n.background,ne=!!(w&&w.isColor&&Math.max(w.r,w.g,w.b)>.25),O=te.isolateVfx===void 0?ne:!!te.isolateVfx;if(O){m.vfxOnly||(m.vfxOnly=p(m.s[0][0],m.s[0][1],!0));let t=te.backdropObjects;if(!t){S.length=0;let e=u;for(;e&&e.parent;){let t=e.parent.children;for(let n=0;n<t.length;n++)t[n]!==e&&S.push(t[n]);e=e.parent}t=S}x.length=t.length;for(let e=0;e<t.length;e++)x[e]=t[e].visible,t[e].visible=!1;let i=n.background;n.background=null,e.shadowMap&&(e.shadowMap.autoUpdate=!1);try{e.setClearColor(0,0),e.setRenderTarget(m.vfxOnly),e.clear(!0,!0,!1),e.render(n,r)}finally{n.background=i,e.shadowMap&&k!==void 0&&(e.shadowMap.autoUpdate=k);for(let e=0;e<t.length;e++)t[e].visible=x[e];e.setClearColor(b,j)}f=m.vfxOnly.texture,_=m.vfxOnly.width,C=m.vfxOnly.height}let[A,M]=m.s[0],[N,P]=m.s[1];o.uniforms.tInput.value=f,o.uniforms.uTexelSize.value.set(1/_,1/C),l.material=o,e.setRenderTarget(m.t1a),e.render(i,a),s.uniforms.tInput.value=m.t1a.texture,s.uniforms.uOffset.value.set(1.25/A,1.25/M),l.material=s,e.setRenderTarget(m.t1b),e.render(i,a),s.uniforms.tInput.value=m.t1b.texture,s.uniforms.uOffset.value.set(1.85/A,1.85/M),e.setRenderTarget(m.t2),e.render(i,a),s.uniforms.tInput.value=m.t2.texture,s.uniforms.uOffset.value.set(1.85/N,1.85/P),e.setRenderTarget(m.t3),e.render(i,a);let F=!T&&(!e.outputColorSpace||e.outputColorSpace===t.SRGBColorSpace);c.uniforms.tBase.value=m.base.texture,c.uniforms.tTight.value=m.t1b.texture,c.uniforms.tMid.value=m.t2.texture,c.uniforms.tWide.value=m.t3.texture,c.uniforms.uGlowStrength.value=d,c.uniforms.uLightBgScale.value=O?.58:1,c.uniforms.uOutputSrgb.value=+!!F,l.material=c,T?e.setRenderTarget(T,E,ee):e.setRenderTarget(null),e.setViewport(v),e.setScissor(y),e.setScissorTest(D),e.render(i,a)}finally{T?e.setRenderTarget(T,E,ee):e.setRenderTarget(null),e.setViewport(v),e.setScissor(y),e.setScissorTest(D),e.setClearColor(b,j),e.autoClear=ne,e.toneMapping=O,e.shadowMap&&k!==void 0&&(e.shadowMap.autoUpdate=k),e.xr&&A!==void 0&&(e.xr.enabled=A)}},dispose(){m&&Object.values(m).forEach(e=>e&&typeof e.dispose==`function`&&e.dispose()),r.dispose(),o.dispose(),s.dispose(),c.dispose()}}}let at=new WeakMap;function ot(e,t,n){let r=at.get(e);return r||(r={pipeline:it(e,n),owners:new Map,renderer:e},at.set(e,r)),r.owners.set(t,n),r}function st(e,t){let n=t;if(e&&e.owners)for(let t of e.owners.values())t>n&&(n=t);return n}function ct(e,t){e&&(e.owners.delete(t),e.owners.size===0&&(e.pipeline.dispose(),at.delete(e.renderer)))}let lt=Object.keys(d);function ut(e){if(!Array.isArray(e)||e.length===0)return null;let t=[];for(let n=0;n<e.length&&t.length<360;n++){let r=e[n];r&&typeof r==`object`&&t.push({x:typeof r.x==`number`&&Number.isFinite(r.x)?f(r.x,-1e4,1e4):null,y:typeof r.y==`number`&&Number.isFinite(r.y)?f(r.y,-1e4,1e4):null,z:typeof r.z==`number`&&Number.isFinite(r.z)?f(r.z,-1e4,1e4):null,impactTime:typeof r.impactTime==`number`&&Number.isFinite(r.impactTime)?r.impactTime:null,scale:typeof r.scale==`number`&&Number.isFinite(r.scale)?f(r.scale,.45,2):null,tag:r.tag===void 0?null:r.tag})}return t.length>0?t:null}function K(e={},n){let r=!!(e&&typeof e==`object`),i=r&&`id`in e&&(`category`in e||`duration`in e||e.id===`xianxia-sword-rain`)&&!lt.some(t=>t in e),a=n!==void 0||i,o=a&&r?e:{id:`xianxia-sword-rain`,seed:l.seed},s=a?n&&typeof n==`object`?n:{}:r?e:{},c=C(s.seed===void 0&&typeof o.seed==`number`&&Number.isFinite(o.seed)?{...s,seed:o.seed}:s),u=de(),d=S(),x={},D=new Set,M=new t.Vector2,N=[],P=[],F=e=>(N.push(e),e),I=e=>(P.push(e),e),L=!1,re=ut(s.strikes),ie=typeof s.groundHeightFn==`function`?s.groundHeightFn:null,ae=new Set,R=new Set;typeof s.onSwordImpact==`function`&&ae.add(s.onSwordImpact),typeof s.onPhaseChange==`function`&&R.add(s.onPhaseChange);let z=new t.Group;z.name=`XianxiaSwordRainVFX`;let B=new t.Group;z.add(B);function oe(){for(let e of D)ct(e,x);D.clear();for(let e=0;e<N.length;e++)N[e]&&typeof N[e].dispose==`function`&&N[e].dispose();N.length=0;for(let e=0;e<P.length;e++)j(P[e]);P.length=0,z.parent&&z.parent.remove(z),et()}try{let e=new t.Color(c.colorCore),n=new t.Color(c.colorPrimary),r=new t.Color(c.colorAccent),i=new t.Color(c.colorSteel),a=new t.Color(c.colorDeep),o=new t.Color(c.colorCloud),s=new t.Color(c.colorSpark),l={uTime:{value:0},uIntensity:{value:c.intensity},uColorCore:{value:e},uColorPrimary:{value:n},uColorAccent:{value:r},uColorSteel:{value:i},uColorDeep:{value:a},uColorCloud:{value:o},uColorSpark:{value:s}},S=new t.Sphere(new t.Vector3(0,20,0),80),j=(e,n,r,i)=>{let a=new t.InstancedMesh(e,n,r);return a.instanceMatrix.setUsage(t.DynamicDrawUsage),a.renderOrder=i,a.frustumCulled=!1,B.add(a),N.push(a),a},P=F(new t.ShaderMaterial({vertexShader:tt,fragmentShader:nt,uniforms:{...l,uMap:{value:u.skyArrayTex},uNoiseTex:{value:u.noiseTex},uRotSign:{value:1},uOpenProgress:{value:0},uWipeProgress:{value:0},uOpacity:{value:0}},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide})),V=new t.Mesh(u.octDiscGeo,P);V.rotation.x=-Math.PI*.5,V.renderOrder=22,V.frustumCulled=!1,B.add(V);let se=F(new t.ShaderMaterial({vertexShader:tt,fragmentShader:nt,uniforms:{...l,uMap:{value:u.innerMandalaTex},uNoiseTex:{value:u.noiseTex},uRotSign:{value:-1.4},uOpenProgress:{value:0},uWipeProgress:{value:0},uOpacity:{value:0}},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide})),H=new t.Mesh(u.octDiscGeo,se);H.rotation.x=-Math.PI*.5,H.renderOrder=21,H.frustumCulled=!1,B.add(H);let ce=F(new t.ShaderMaterial({vertexShader:tt,fragmentShader:`
uniform sampler2D uNoiseTex;
uniform float uTime;
uniform float uWipeProgress;
uniform float uOpacity;
uniform float uIntensity;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorAccent;
varying vec2 vUv;

void main() {
  if (uOpacity <= 0.002 || uWipeProgress >= 0.998) discard;
  float isVerticalVeil = step(0.5, vUv.y);
  float vLocal = clamp(fract(vUv.y * 2.0) / 0.96, 0.0, 1.0);

  float railMask;
  if (isVerticalVeil > 0.5) {
    float vFade = sin(vLocal * 3.14159265);
    railMask = vFade * 0.58;
  } else {
    float edgeDist = abs(vLocal - 0.5) * 2.0;
    float crispEdge = (1.0 - smoothstep(0.32, 1.0, edgeDist));
    float scrollShimmer = 0.76 + 0.24 * sin(vUv.x * 6.2831853 * 16.0 + uTime * 1.8);
    railMask = crispEdge * scrollShimmer * 0.72;
  }

  float wipeMask = 1.0;
  if (uWipeProgress > 0.001) {
    float ang = vUv.x * 6.2831853;
    vec2 cPos = vec2(cos(ang), sin(ang));
    float nVal = texture2D(uNoiseTex, cPos * 1.0 + vec2(0.5, 0.5)).r;
    float eraseField = 0.25 + nVal * 0.55 + (0.5 + 0.5 * sin(ang * 2.0 - uTime * 1.4)) * 0.20;
    float wipeCut = uWipeProgress * 1.24 - 0.10;
    wipeMask = smoothstep(wipeCut - 0.14, wipeCut + 0.14, eraseField);
  }

  vec3 col = mix(uColorPrimary, uColorAccent, 0.45 + 0.35 * (1.0 - isVerticalVeil));
  col = mix(col, uColorCore, (1.0 - isVerticalVeil) * 0.44);
  float alpha = clamp(railMask * wipeMask * uOpacity, 0.0, 0.85);
  if (alpha <= 0.003) discard;
  gl_FragColor = vec4(col * uIntensity, alpha);
  #include <colorspace_fragment>
}
`,uniforms:{...l,uNoiseTex:{value:u.noiseTex},uWipeProgress:{value:0},uOpacity:{value:0}},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide})),le=new t.Mesh(u.skyDepthRingsGeo,ce);le.renderOrder=23,le.frustumCulled=!1,B.add(le);let U=F(new t.ShaderMaterial({vertexShader:tt,fragmentShader:`
uniform sampler2D uNoiseTex;
uniform float uTime;
uniform float uOpacity;
uniform float uIntensity;
uniform vec3 uColorCloud;
uniform vec3 uColorPrimary;
uniform vec3 uColorAccent;
uniform vec3 uColorDeep;
varying vec2 vUv;

void main() {
  if (uOpacity <= 0.002) discard;
  vec2 p = vUv;
  float r = length(p);
  if (r > 0.88) discard;

  float ang1 = 2.25 / (r + 0.30) - uTime * 0.14;
  float c1 = cos(ang1), s1 = sin(ang1);
  vec2 rp1 = vec2(p.x * c1 - p.y * s1, p.x * s1 + p.y * c1);
  float a1 = texture2D(uNoiseTex, rp1 * 0.68 + vec2(0.37, 0.19)).r;
  float b1 = texture2D(uNoiseTex, rp1 * 1.40 - vec2(uTime * 0.025, -uTime * 0.02)).g;
  float f1 = a1 * 0.64 + b1 * 0.36;
  float f2 = texture2D(uNoiseTex, p * 1.32 - vec2(-uTime * 0.04, uTime * 0.03)).b;
  float cloud = f1 * 0.62 + f2 * 0.38;

  float rWarped = r + (f1 - 0.5) * 0.36 + (f2 - 0.5) * 0.14;
  float outerFalloff = 1.0 - smoothstep(0.22, 0.68, rWarped);
  if (outerFalloff <= 0.003) discard;
  float innerEye = smoothstep(0.16, 0.44, rWarped);
  float stormDensity = smoothstep(0.24, 0.78, cloud) * innerEye * outerFalloff;
  float ringBackCushion = (1.0 - smoothstep(0.28, 0.52, rWarped)) * smoothstep(0.05, 0.20, r) * 0.36;
  float innerRim = (1.0 - smoothstep(0.18, 0.52, rWarped)) * smoothstep(0.34, 0.80, cloud) * outerFalloff;

  vec3 inkCharcoal = mix(uColorCloud * 0.34, vec3(0.015, 0.024, 0.052), 0.52);
  vec3 stormIndigo = mix(uColorCloud * 0.88, uColorDeep * 0.78, 0.58);
  vec3 rimGlow = mix(uColorPrimary, uColorAccent, 0.58) * (1.12 * uIntensity);

  vec3 col = mix(inkCharcoal, stormIndigo, cloud);
  col = mix(col, rimGlow, innerRim * 0.92);

  float alpha = clamp(max(stormDensity * 0.90, ringBackCushion) * uOpacity, 0.0, 0.90);
  if (alpha <= 0.004) discard;
  gl_FragColor = vec4(col, alpha);
  #include <colorspace_fragment>
}
`,uniforms:{...l,uNoiseTex:{value:u.noiseTex},uOpacity:{value:0}},transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.DoubleSide})),W=new t.Mesh(u.stormVortexGeo,U);W.renderOrder=14,W.frustumCulled=!1,B.add(W);let ue=F(new t.ShaderMaterial({vertexShader:`
attribute vec2 aCloudMeta;
uniform float uSkyHeight;
varying vec2 vCart;
varying vec2 vMeta;
varying vec3 vWorldNormal;
varying vec3 vViewDir;

void main() {
  vCart = uv;
  vMeta = aCloudMeta;
  vec3 pos = position;
  pos.y += aCloudMeta.y * uSkyHeight;
  vec4 wp = modelMatrix * vec4(pos, 1.0);
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  vViewDir = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,fragmentShader:`
uniform sampler2D uNoiseTex;
uniform float uTime;
uniform float uOpacity;
uniform vec3 uColorCloud;
uniform vec3 uColorSteel;
uniform vec3 uColorAccent;
uniform vec3 uColorDeep;

varying vec2 vCart;
varying vec2 vMeta;
varying vec3 vWorldNormal;
varying vec3 vViewDir;

void main() {
  if (uOpacity <= 0.002) discard;
  float rt = vMeta.x;
  float isUpper = vMeta.y;

  float r = length(vCart);
  float swAng = (isUpper > 0.5 ? 1.85 : 0.90) / (r + 0.45) - uTime * (isUpper > 0.5 ? 0.09 : 0.04);
  float c = cos(swAng), s = sin(swAng);
  vec2 rp = vec2(vCart.x * c - vCart.y * s, vCart.x * s + vCart.y * c);
  float f1 = texture2D(uNoiseTex, rp * 0.58 + vec2(0.18, 0.42)).r;
  float f2 = texture2D(uNoiseTex, rp * 1.18 - vec2(uTime * 0.018, -uTime * 0.014)).g;
  float fbm = f1 * 0.64 + f2 * 0.36;

  // Broken asymmetric drifting backlit ink-wash battle-cloud banks (ZERO flat gray toilet-seat donut ring!)
  float rtWarped = rt + (fbm - 0.5) * 0.44;
  float radialEnv = smoothstep(0.10, 0.48, rtWarped) * (1.0 - smoothstep(0.42, 0.82, rtWarped));
  if (radialEnv <= 0.003) discard;

  float ndv = abs(dot(normalize(vWorldNormal), normalize(vViewDir)));
  float angleFade = pow(max(ndv, 0.001), 0.90);
  float cloud = smoothstep(0.42, 0.84, fbm);

  vec3 darkTone = mix(uColorCloud * 0.58, uColorDeep * 0.72, 0.52);
  vec3 silverTone = mix(uColorSteel * 0.85, uColorAccent * 0.78, 0.38);
  vec3 col = mix(darkTone, silverTone, isUpper > 0.5 ? (0.30 + 0.44 * cloud) : (0.32 + 0.52 * cloud));

  float baseOp = isUpper > 0.5 ? 0.34 : 0.26;
  float alpha = clamp(cloud * radialEnv * angleFade * baseOp * uOpacity, 0.0, 0.36);
  if (alpha <= 0.004) discard;
  gl_FragColor = vec4(col, alpha);
  #include <colorspace_fragment>
}
`,uniforms:{...l,uNoiseTex:{value:u.noiseTex},uOpacity:{value:0},uSkyHeight:{value:c.skyHeight}},transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.DoubleSide})),G=new t.Mesh(u.cloudSeaGeo,ue);G.renderOrder=15,G.frustumCulled=!1,B.add(G);let de=F(new t.ShaderMaterial({vertexShader:`
varying vec2 vUv;
varying vec3 vWorldNormal;
varying vec3 vViewDir;
void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  vViewDir = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,fragmentShader:`
uniform sampler2D uNoiseTex;
uniform float uTime;
uniform float uOpacity;
uniform float uIntensity;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorAccent;
varying vec2 vUv;
varying vec3 vWorldNormal;
varying vec3 vViewDir;

void main() {
  if (uOpacity <= 0.002) discard;
  float ndv = abs(dot(normalize(vWorldNormal), normalize(vViewDir)));
  float edgeSoft = pow(max(ndv, 0.001), 2.1);

  float n1 = texture2D(uNoiseTex, vec2(vUv.x * 5.0 + uTime * 0.025, vUv.y * 0.70 + uTime * 0.95)).r;
  float n2 = texture2D(uNoiseTex, vec2(vUv.x * 11.0 - uTime * 0.04, vUv.y * 1.30 + uTime * 1.55)).g;
  float rays = smoothstep(0.40, 0.88, n1 * 0.58 + n2 * 0.42);
  float vFade = smoothstep(0.0, 0.22, vUv.y) * (1.0 - smoothstep(0.72, 1.0, vUv.y));

  vec3 col = mix(uColorPrimary, uColorAccent, rays * 0.65);
  col = mix(col, uColorCore, pow(max(rays, 0.001), 2.8) * 0.36);
  float alpha = rays * vFade * edgeSoft * uOpacity * 0.075;
  if (alpha <= 0.003) discard;
  gl_FragColor = vec4(col * uIntensity, alpha);
  #include <colorspace_fragment>
}
`,uniforms:{...l,uNoiseTex:{value:u.noiseTex},uOpacity:{value:0}},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide})),et=new t.Mesh(u.pressureVeilGeo,de);et.renderOrder=16,et.frustumCulled=!1,B.add(et);let rt=new Float32Array(112),it=new t.InstancedBufferAttribute(rt,4),at=j(I(A(u.lightningBoltGeo,{aBoltState:it})),F(new t.ShaderMaterial({vertexShader:`
attribute vec4 aBoltState; // x: alpha, y: flicker
varying vec2 vUv;
varying vec2 vState;
void main() {
  vUv = uv;
  vState = aBoltState.xy;
  vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,fragmentShader:`
uniform float uIntensity;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorAccent;
varying vec2 vUv;
varying vec2 vState;
void main() {
  if (vState.x <= 0.004) discard;
  float across = abs(vUv.y - 0.5) * 2.0;
  float along = smoothstep(0.0, 0.10, vUv.x) * (1.0 - smoothstep(0.88, 1.0, vUv.x));
  float core = exp(-across * across * 14.0);
  float halo = exp(-across * across * 2.8) * 0.44;
  vec3 col = mix(uColorPrimary, uColorAccent, 0.48);
  col = mix(col, uColorCore, clamp(core * 0.94, 0.0, 1.0));
  float alpha = clamp((core + halo) * along * vState.x * vState.y * 0.88, 0.0, 1.0);
  if (alpha <= 0.004) discard;
  gl_FragColor = vec4(col * uIntensity * 1.18, alpha);
  #include <colorspace_fragment>
}
`,uniforms:{...l},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide})),28,25),ct=new Float32Array(192),lt=new t.InstancedBufferAttribute(ct,4),K=new Float32Array(48);K.fill(-1e6);let dt=new t.InstancedBufferAttribute(K,1),en=I(A(u.rainSwordGeo,{aSwordState:lt,aGroundY:dt})),tn=F(new t.ShaderMaterial({vertexShader:`
attribute float aBladeT;
attribute float aPartId;
attribute vec4 aSwordState; // x: appear(0..1), y: dissolve(0..1 tail->tip), z: energyPulse(0..2), w: variantSeed
attribute float aGroundY;   // root-local ground elevation for this sword (-1e6 for aerial halo swords)

varying vec3 vWorldNormal;
varying vec3 vViewDir;
varying vec3 vLocalPos;
varying float vLocalY;
varying float vGroundY;
varying vec2 vUv;
varying float vBladeT;
varying float vPartId;
varying vec4 vState;

void main() {
  vBladeT = aBladeT;
  vPartId = aPartId;
  vLocalPos = position;
  vUv = uv;
  vState = aSwordState;
  vGroundY = aGroundY;

  vec4 lp = instanceMatrix * vec4(position, 1.0);
  vLocalY = lp.y;
  mat4 worldMat = modelMatrix * instanceMatrix;
  vec4 wp = modelMatrix * lp;
  vWorldNormal = normalize(mat3(worldMat) * normal + vec3(0.0, 1e-6, 0.0));
  vViewDir = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,fragmentShader:`
uniform sampler2D uNoiseTex;
uniform float uTime;
uniform float uIntensity;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorAccent;
uniform vec3 uColorSteel;
uniform vec3 uColorDeep;
uniform vec3 uColorSpark;

varying vec3 vWorldNormal;
varying vec3 vViewDir;
varying vec3 vLocalPos;
varying float vLocalY;
varying float vGroundY;
varying vec2 vUv;
varying float vBladeT;
varying float vPartId;
varying vec4 vState;

void main() {
  float appear = vState.x;
  float dissolve = vState.y;
  float energy = vState.z;
  float seed = vState.w;

  if (appear <= 0.002 || dissolve >= 0.998) discard;
  float clipY = vGroundY - 0.015;
  if (vLocalY < clipY) discard;

  // Skip both noise texture fetches completely during Act 2 when sword is fully materialized & not yet dissolving!
  float appearGlow = 0.0;
  float dissolveBurnOuter = 0.0;
  float dissolveBurnCore = 0.0;
  if (appear < 0.995 || dissolve > 0.001) {
    vec2 nUv1 = vec2((vLocalPos.x * 0.95 + vLocalPos.z * 0.95) + seed * 3.7, vBladeT * 1.55 - uTime * 0.55);
    vec2 nUv2 = vec2((vLocalPos.x * 1.85 - vLocalPos.z * 1.45) + 0.51,       vBladeT * 2.65 - uTime * 0.85);
    float nSmooth = texture2D(uNoiseTex, nUv1).r * 0.62 + texture2D(uNoiseTex, nUv2).g * 0.38;

    if (appear < 0.995) {
      float appearEdge = appear * 1.24 - 0.12;
      float appearMask = appearEdge + (nSmooth - 0.5) * 0.20 - vBladeT;
      if (appearMask < 0.0) discard;
      appearGlow = 1.0 - smoothstep(0.0, 0.08, appearMask);
    }

    if (dissolve > 0.001) {
      float cutLine = 1.15 - dissolve * 1.34;
      float dissolveDelta = cutLine + (nSmooth - 0.5) * 0.28 - vBladeT;
      if (dissolveDelta < 0.0) discard;
      dissolveBurnOuter = 1.0 - smoothstep(0.0, 0.11, dissolveDelta);
      dissolveBurnCore  = 1.0 - smoothstep(0.0, 0.036, dissolveDelta);
    }
  }

  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(vViewDir);
  vec3 L1 = normalize(vec3(0.55, 0.72, 0.42));
  vec3 L2 = normalize(vec3(-0.68, 0.25, -0.54));
  float ndl1 = max(dot(N, L1), 0.0);
  float ndl2 = max(dot(N, L2), 0.0);
  vec3 H1 = normalize(L1 + V);
  vec3 H2 = normalize(L2 + V);
  float spec = pow(max(dot(N, H1), 0.0001), 38.0) + pow(max(dot(N, H2), 0.0001), 24.0) * 0.48;
  float fresnel = pow(max(1.0 - abs(dot(N, V)), 0.0001), 2.4);

  float qiFlow = 0.5 + 0.5 * sin(vBladeT * 18.0 + uTime * 6.0 + seed * 12.0);
  float tipFocus = 1.0 - smoothstep(0.0, 0.24, vBladeT);

  vec3 col = vec3(0.0);

  if (vPartId < 0.5) {
    float crossX = clamp(vUv.x, 0.0, 1.0);
    vec3 steelDark = mix(uColorDeep * 0.52, vec3(0.10, 0.18, 0.34), 0.42);
    vec3 steelMid  = mix(uColorDeep * 0.70, uColorSteel * 0.98, 0.74);
    vec3 steelLit  = mix(uColorSteel, uColorCore, 0.55);
    float bevelLight = smoothstep(0.08, 0.42, ndl1) * 0.65 + smoothstep(0.52, 0.82, ndl1) * 0.35;
    col = mix(steelDark, steelMid, bevelLight) + steelLit * (spec * 0.95 + ndl2 * 0.32);

    float spineGlow = exp(-crossX * crossX * 15.0) * (0.68 + 0.24 * qiFlow + 0.26 * tipFocus);
    float edgeKiss  = smoothstep(0.75, 1.0, crossX) * (0.60 + 0.30 * tipFocus);
    float eClamp = min(energy, 1.32);
    vec3 qiCol = mix(uColorPrimary, uColorAccent, 0.46 + 0.34 * spineGlow);
    col = mix(col, qiCol * (0.98 + 0.24 * eClamp) * uIntensity, clamp(spineGlow * 0.65 + edgeKiss * 0.52, 0.0, 0.86));
    col += uColorCore * (spineGlow * 0.38 + tipFocus * 0.30) * uIntensity;
    col += uColorPrimary * fresnel * 0.46;
  } else if (vPartId < 1.5) {
    vec3 trimShadow = mix(uColorDeep * 0.48, uColorSteel * 0.58, 0.52);
    vec3 trimLit    = mix(uColorSteel, uColorCore, 0.64);
    float shade = smoothstep(0.05, 0.82, ndl1 * 0.75 + ndl2 * 0.35 + 0.16);
    col = mix(trimShadow, trimLit, shade) + uColorCore * (spec * 0.90) + uColorAccent * (fresnel * 0.50);
  } else if (vPartId < 2.5) {
    vec3 chasedDark = mix(uColorDeep * 0.34, vec3(0.05, 0.09, 0.20), 0.52);
    vec3 chasedLit  = mix(uColorDeep * 0.82, uColorSteel * 0.62, 0.48);
    col = mix(chasedDark, chasedLit, smoothstep(0.10, 0.75, ndl1 + ndl2 * 0.4)) + uColorPrimary * (fresnel * 0.54 + spec * 0.45);
  } else if (vPartId < 3.5) {
    vec3 gemDeep = uColorDeep * 0.60;
    vec3 gemGlow = mix(uColorPrimary, uColorAccent, 0.55);
    col = mix(gemDeep, gemGlow, 0.40 + 0.60 * fresnel) * (1.04 + 0.28 * min(energy, 1.2)) * uIntensity;
    col += uColorCore * (spec * 0.96);
  } else {
    float wrapStripe = 0.5 + 0.5 * sin(vBladeT * 120.0);
    vec3 gripDark = mix(uColorDeep * 0.28, vec3(0.04, 0.06, 0.14), 0.50);
    vec3 gripLit  = mix(uColorDeep * 0.78, uColorSteel * 0.48, 0.40);
    col = mix(gripDark, gripLit, (0.34 + 0.66 * ndl1) * (0.74 + 0.26 * wrapStripe)) + uColorPrimary * fresnel * 0.30;
  }

  // Subtle glowing fractured-earth qi collar where planted sword enters the shattered ground (local units!)
  float gd = max(vLocalY - clipY, 0.0) / 0.24;
  float groundKiss = exp(-(gd * gd)) * (1.0 - smoothstep(0.45, 0.90, dissolve));
  col += mix(uColorPrimary, uColorAccent, 0.55) * (groundKiss * 0.45 * uIntensity);

  vec3 burnOuter = mix(uColorPrimary, uColorSpark, 0.52) * (1.16 * uIntensity);
  vec3 burnInner = mix(uColorSpark, uColorCore, 0.72) * (1.30 * uIntensity);
  col = mix(col, burnOuter, clamp(dissolveBurnOuter * 0.90 + appearGlow * 0.65, 0.0, 0.94));
  col = mix(col, burnInner, clamp(dissolveBurnCore * 0.94 + appearGlow * 0.44, 0.0, 0.94));

  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`,uniforms:{...l,uNoiseTex:{value:u.noiseTex}},side:t.FrontSide,depthWrite:!0,depthTest:!0})),nn=j(en,tn,48,6),rn=new Float32Array(1440),an=new t.InstancedBufferAttribute(rn,4),on=j(I(A(u.octDiscGeo,{aPortalState:an})),F(new t.ShaderMaterial({vertexShader:`
attribute vec4 aPortalState; // x: alpha, y: rotAngle, z: launchPulse
varying vec2 vUv;
varying vec3 vState;
void main() {
  vUv = uv;
  vState = aPortalState.xyz;
  vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,fragmentShader:`
uniform sampler2D uMap;
uniform float uIntensity;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorAccent;
varying vec2 vUv;
varying vec3 vState;
void main() {
  if (vState.x <= 0.002) discard;
  vec2 c = vUv * 2.0 - 1.0;
  float r = length(c);
  if (r > 1.0) discard;
  float ca = cos(vState.y), sa = sin(vState.y);
  vec2 rUv = vec2(c.x * ca - c.y * sa, c.x * sa + c.y * ca) * 0.5 + 0.5;
  vec4 tex = texture2D(uMap, rUv);
  vec3 col = mix(uColorPrimary, uColorAccent, 0.42);
  col = mix(col, uColorCore, smoothstep(0.65, 0.96, tex.r * tex.a) * 0.70 + vState.z * 0.28);
  float alpha = clamp(tex.a * vState.x * 0.78, 0.0, 0.92);
  if (alpha <= 0.003) discard;
  gl_FragColor = vec4(col * uIntensity * (0.94 + vState.z * 0.36), alpha);
  #include <colorspace_fragment>
}
`,uniforms:{...l,uMap:{value:u.innerMandalaTex}},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide})),360,24),sn=new Float32Array(1440),cn=new t.InstancedBufferAttribute(sn,4),ln=new Float32Array(360),un=new t.InstancedBufferAttribute(ln,1),dn=j(I(A(u.rainSwordGeo,{aSwordState:cn,aGroundY:un})),tn,360,5),er=new Float32Array(1440),tr=new t.InstancedBufferAttribute(er,4),nr=new Float32Array(360),rr=new t.InstancedBufferAttribute(nr,1),ir=j(I(A(u.swordAuraGeo,{aAuraState:tr,aGroundY:rr})),F(new t.ShaderMaterial({vertexShader:`
attribute vec4 aAuraState; // x: alpha, y: dissolve, z: energy, w: seed
attribute float aGroundY;
varying vec2 vUv;
varying vec4 vState;
varying float vLocalY;
varying float vGroundY;
void main() {
  vUv = uv;
  vState = aAuraState;
  vGroundY = aGroundY;
  vec4 lp = instanceMatrix * vec4(position, 1.0);
  vLocalY = lp.y;
  vec4 wp = modelMatrix * lp;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,fragmentShader:`
uniform sampler2D uNoiseTex;
uniform float uTime;
uniform float uIntensity;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorAccent;
varying vec2 vUv;
varying vec4 vState;
varying float vLocalY;
varying float vGroundY;
void main() {
  if (vState.x <= 0.002 || vState.y >= 0.995) discard;
  if (vLocalY < vGroundY - 0.015) discard;

  float cut = 1.06 - vState.y * 1.18;
  float featherMask = 1.0 - smoothstep(cut - 0.08, cut + 0.10, vUv.y);
  if (featherMask <= 0.004) discard;
  float dv = (vUv.y - cut) / 0.09;
  float vaporCrest = (vState.y > 0.005) ? exp(-(dv * dv)) * 0.55 : 0.0;
  float dissolveAtten = 1.0 - smoothstep(0.75, 1.0, vState.y);

  float xDist = abs(vUv.x - 0.5) * 2.0;
  float widthProfile = mix(0.18, 0.78, smoothstep(0.0, 0.72, vUv.y)) * (1.0 - smoothstep(0.78, 1.0, vUv.y));
  float outerHalo = 1.0 - smoothstep(0.05, max(0.14, widthProfile), xDist);
  float dx = xDist / max(0.08, widthProfile * 0.42);
  float coreGlow  = exp(-(dx * dx)) * (1.0 - smoothstep(0.76, 1.0, vUv.y));
  float flow = texture2D(uNoiseTex, vec2(vUv.x * 1.4, vUv.y * 2.0 + uTime * 2.2 + vState.w)).r;

  vec3 col = mix(uColorPrimary, uColorAccent, coreGlow * 0.55 + vaporCrest * 0.45);
  col = mix(col, uColorCore, clamp(coreGlow * 0.34 + vaporCrest * 0.42, 0.0, 0.72));
  float alpha = clamp((outerHalo * 0.16 + coreGlow * 0.24 + vaporCrest * outerHalo * 0.34) * (0.76 + 0.30 * flow) * vState.x * featherMask * dissolveAtten, 0.0, 0.78);
  if (alpha <= 0.003) discard;
  gl_FragColor = vec4(col * uIntensity * (0.72 + 0.24 * min(vState.z, 1.2)), alpha);
  #include <colorspace_fragment>
}
`,uniforms:{...l,uNoiseTex:{value:u.noiseTex}},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide})),360,26),ar=new Float32Array(1600),or=new t.InstancedBufferAttribute(ar,4),sr=j(I(A(u.flightStreakGeo,{aStreakState:or})),F(new t.ShaderMaterial({vertexShader:`
attribute vec4 aStreakState; // x: alpha, y: localGroundY, z: energy, w: seed
varying vec2 vUv;
varying vec4 vState;
varying float vLocalY;
void main() {
  vUv = uv;
  vState = aStreakState;
  vec4 lp = instanceMatrix * vec4(position, 1.0);
  vLocalY = lp.y;
  vec4 wp = modelMatrix * lp;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,fragmentShader:`
uniform sampler2D uNoiseTex;
uniform float uTime;
uniform float uIntensity;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorAccent;
uniform vec3 uColorDeep;
varying vec2 vUv;
varying vec4 vState;
varying float vLocalY;

void main() {
  if (vState.x <= 0.002) discard;
  if (vLocalY < vState.y - 0.015) discard;

  float xDist = abs(vUv.x - 0.5) * 2.0;
  float yEnv = smoothstep(0.0, 0.06, vUv.y) * pow(max(1.0 - vUv.y, 0.0001), 1.65);
  float widthTaper = mix(0.28, 0.92, smoothstep(0.0, 0.12, vUv.y)) * (1.0 - smoothstep(0.22, 1.0, vUv.y) * 0.82);
  float xNorm = xDist / max(widthTaper, 0.07);
  float coreLine = exp(-xNorm * xNorm * 22.0) * (1.0 - smoothstep(0.15, 0.85, vUv.y) * 0.65);
  float outerRibbon = exp(-xNorm * xNorm * 4.2);
  float noise = texture2D(uNoiseTex, vec2(vUv.x * 1.9 + vState.w, vUv.y * 3.2 + uTime * 6.4)).r;

  vec3 tailCol = mix(uColorDeep * 1.35, uColorPrimary, 0.45 + 0.55 * (1.0 - vUv.y));
  vec3 col = mix(tailCol, uColorAccent, coreLine * 0.52 + noise * 0.22);
  col = mix(col, uColorCore, coreLine * 0.64 * (1.0 - vUv.y * 0.65));
  float alpha = clamp((coreLine * 0.62 + outerRibbon * (0.14 + 0.18 * noise)) * yEnv * vState.x, 0.0, 0.86);
  if (alpha <= 0.003) discard;
  gl_FragColor = vec4(col * uIntensity * (0.86 + 0.20 * min(vState.z, 1.2)), alpha);
  #include <colorspace_fragment>
}
`,uniforms:{...l,uNoiseTex:{value:u.noiseTex}},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide})),400,27),cr=new Float32Array(1440),lr=new t.InstancedBufferAttribute(cr,4),ur=j(I(A(u.impactFlashGeo,{aFlashState:lr})),F(new t.ShaderMaterial({vertexShader:`
attribute vec4 aFlashState; // x: alpha, y: localGroundY, z: unused, w: seed
varying vec2 vUv;
varying vec4 vState;
varying float vLocalY;
void main() {
  vUv = uv;
  vState = aFlashState;
  vec4 lp = instanceMatrix * vec4(position, 1.0);
  vLocalY = lp.y;
  vec4 wp = modelMatrix * lp;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,fragmentShader:`
uniform float uIntensity;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorAccent;
varying vec2 vUv;
varying vec4 vState;
varying float vLocalY;
void main() {
  if (vState.x <= 0.002 || vLocalY < vState.y - 0.015) discard;
  vec2 c = vUv * 2.0 - 1.0;
  float r = length(c);
  if (r > 1.0) discard;
  float ang = atan(c.y, c.x) + vState.w * 6.2831853;
  float rays8 = pow(max(abs(cos(ang * 4.0)), 0.0001), 9.0) * (1.0 - smoothstep(0.06, 0.96, r));
  float rays4 = pow(max(abs(cos(ang * 2.0)), 0.0001), 14.0) * (1.0 - smoothstep(0.04, 1.0, r));
  float core = exp(-r * r * 18.0);
  float halo = exp(-r * r * 4.2) * 0.24;
  float shape = clamp(core * 0.88 + rays8 * 0.56 + rays4 * 0.50 + halo, 0.0, 1.0);

  vec3 col = mix(uColorPrimary, uColorAccent, 0.45);
  col = mix(col, uColorCore, clamp(core * 0.78 + rays4 * 0.38, 0.0, 0.90));
  float alpha = clamp(shape * vState.x * 0.56, 0.0, 0.68);
  if (alpha <= 0.004) discard;
  gl_FragColor = vec4(col * uIntensity * 0.96, alpha);
  #include <colorspace_fragment>
}
`,uniforms:{...l},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide})),360,32),dr=new Float32Array(720),ei=new t.InstancedBufferAttribute(dr,4),ti=j(I(A(u.shockCrown3DGeo,{aCrownState:ei})),F(new t.ShaderMaterial({vertexShader:`
attribute vec4 aCrownState; // x: alpha, y: age01, z: unused, w: seed
varying vec2 vUv;
varying vec4 vState;
void main() {
  vUv = uv;
  vState = aCrownState;
  vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,fragmentShader:`
uniform sampler2D uNoiseTex;
uniform float uIntensity;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorAccent;
uniform vec3 uColorDeep;
varying vec2 vUv;
varying vec4 vState;

void main() {
  if (vState.x <= 0.003) discard;
  float age = vState.y;
  float ang = vUv.x * 6.2831853;
  vec2 ringP = vec2(cos(ang), sin(ang));

  float n1 = texture2D(uNoiseTex, ringP * 1.45 + vec2(vState.w, vUv.y * 0.85 - age * 1.6)).r;
  float n2 = texture2D(uNoiseTex, ringP * 3.10 + vec2(-vState.w * 1.7, vUv.y * 1.5 - age * 2.4)).g;
  float spears = smoothstep(0.20, 0.78, n1 * 0.55 + n2 * 0.45);

  float spearTop = clamp((0.92 - age * 0.38) * (0.48 + 0.68 * spears), 0.18, 0.94);
  float topMask = smoothstep(spearTop, max(0.06, spearTop - 0.28), vUv.y) * (1.0 - smoothstep(0.86, 0.97, vUv.y));
  float botFade = smoothstep(0.0, 0.08, vUv.y);

  float dl = (vUv.y - 0.12) / 0.085;
  float baseShockLip = exp(-(dl * dl));
  float razorCrest = smoothstep(0.20, 0.0, abs(vUv.y - spearTop * 0.86)) * topMask * (0.55 + 0.45 * spears);
  float bodyEnergy = (0.34 + 0.66 * spears) * (1.0 - vUv.y * 0.35);

  vec3 col = mix(uColorDeep * 1.35, uColorPrimary, clamp(0.42 + 0.58 * spears, 0.0, 1.0));
  col = mix(col, uColorAccent, clamp(baseShockLip * 0.65 + razorCrest * 0.72, 0.0, 1.0));
  col = mix(col, uColorCore, clamp(baseShockLip * 0.68 + razorCrest * 0.52, 0.0, 0.86));

  float alpha = clamp((bodyEnergy * 0.54 + baseShockLip * 0.74 + razorCrest * 0.52) * topMask * botFade * vState.x * 0.64, 0.0, 0.68);
  if (alpha <= 0.004) discard;
  gl_FragColor = vec4(col * uIntensity * 1.06, alpha);
  #include <colorspace_fragment>
}
`,uniforms:{...l,uNoiseTex:{value:u.noiseTex}},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide})),180,30),ni=new Float32Array(1440),ri=new t.InstancedBufferAttribute(ni,4),ii=j(I(A(u.octDiscGeo,{aRippleState:ri})),F(new t.ShaderMaterial({vertexShader:`
attribute vec4 aRippleState; // x: alpha, y: age01, z: unused, w: seed
varying vec2 vUv;
varying vec4 vState;
void main() {
  vUv = uv;
  vState = aRippleState;
  vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,fragmentShader:`
uniform sampler2D uNoiseTex;
uniform float uIntensity;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorAccent;
uniform vec3 uColorSteel;
uniform vec3 uColorDeep;
uniform vec3 uColorCloud;
varying vec2 vUv;
varying vec4 vState;

void main() {
  if (vState.x <= 0.002) discard;
  vec2 c = vUv * 2.0 - 1.0;
  float r = length(c);
  if (r > 1.0) discard;
  float age = vState.y;
  vec2 dir = c / max(r, 0.001);

  float nArc    = texture2D(uNoiseTex, dir * 1.15 + vec2(vState.w * 3.1, -age * 0.55)).r;
  float nStreak = texture2D(uNoiseTex, dir * 3.40 + vec2(-vState.w * 2.7, r * 0.65 - age * 1.75)).g;
  float nFine   = texture2D(uNoiseTex, c * 2.55 - vec2(age * 0.75, vState.w * 4.3)).b;

  // Part A: Dark Pressurized Blast Dust Collar (Normal-blended via Premultiplied Alpha channel)
  float dustFbm = nArc * 0.56 + nFine * 0.44;
  float rDust = r + (dustFbm - 0.5) * 0.14;
  float dustBand = smoothstep(0.30, 0.64, rDust) * (1.0 - smoothstep(0.78, 0.97, rDust));
  float shearClumps = smoothstep(0.24, 0.82, dustFbm);
  vec3 darkDust = mix(uColorCloud * 0.42, vec3(0.025, 0.042, 0.088), 0.48);
  vec3 rimDust  = mix(uColorDeep * 1.25, uColorSteel * 0.78, 0.45);
  vec3 dustCol  = mix(darkDust, rimDust, shearClumps * 0.72);
  float dustAlpha = clamp(dustBand * (0.45 + 0.55 * shearClumps) * vState.x * 0.64, 0.0, 0.68);

  // Part B: Broken Organic Sonic-Shear Plasma Wave (Pure Additive via Premultiplied RGB)
  float rWarp = r + (nArc - 0.5) * 0.095 + (nFine - 0.5) * 0.055;
  float arcBreakup = 0.24 + 0.76 * smoothstep(0.24, 0.74, nArc * 0.68 + nFine * 0.32);
  float dRazor = (rWarp - 0.87) / 0.022;
  float leadRazor = exp(-(dRazor * dRazor)) * arcBreakup;
  float dSweep = (rWarp - 0.80) / 0.088;
  float leadSweep = exp(-(dSweep * dSweep)) * (0.28 + 0.72 * nStreak) * arcBreakup;
  float windTears = pow(max(nStreak * 0.70 + nFine * 0.30, 0.0001), 2.6)
                  * smoothstep(0.26, 0.82, rWarp) * (1.0 - smoothstep(0.84, 0.95, rWarp)) * 1.45;
  float dInner = (r + (nFine - 0.5) * 0.09 - 0.58) / 0.036;
  float innerShear = exp(-(dInner * dInner)) * smoothstep(0.32, 0.78, nStreak) * 0.52;

  float energyMask = clamp(leadRazor * 1.20 + leadSweep * 0.62 + windTears * 0.82 + innerShear * 0.74, 0.0, 1.24);
  vec3 pCol = mix(uColorDeep * 1.30, uColorPrimary, clamp(leadSweep + windTears + innerShear, 0.0, 1.0));
  pCol = mix(pCol, uColorAccent, clamp(leadSweep * 0.78 + windTears * 0.72 + innerShear * 0.65, 0.0, 1.0));
  pCol = mix(pCol, uColorCore, clamp(leadRazor * 0.88 + innerShear * 0.36, 0.0, 0.90));
  float pAlpha = clamp(energyMask * vState.x * 0.82, 0.0, 0.84);

  if (dustAlpha <= 0.004 && pAlpha <= 0.004) discard;
  vec3 outRgb = dustCol * dustAlpha + pCol * (uIntensity * 1.08 * pAlpha);
  gl_FragColor = vec4(outRgb, dustAlpha);
  #include <colorspace_fragment>
}
`,uniforms:{...l,uNoiseTex:{value:u.noiseTex}},transparent:!0,depthWrite:!1,blending:t.CustomBlending,blendEquation:t.AddEquation,blendSrc:t.OneFactor,blendDst:t.OneMinusSrcAlphaFactor,blendEquationAlpha:t.AddEquation,blendSrcAlpha:t.OneFactor,blendDstAlpha:t.OneMinusSrcAlphaFactor,side:t.FrontSide})),360,20),ai=new Float32Array(720),oi=new t.InstancedBufferAttribute(ai,4),si=j(I(A(u.slashArcGeo,{aArcState:oi})),F(new t.ShaderMaterial({vertexShader:`
attribute vec4 aArcState; // x: alpha, y: age01, z: localGroundY, w: seed
varying vec2 vUv;
varying vec4 vState;
varying float vLocalY;
void main() {
  vUv = uv;
  vState = aArcState;
  vec4 lp = instanceMatrix * vec4(position, 1.0);
  vLocalY = lp.y;
  vec4 wp = modelMatrix * lp;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,fragmentShader:`
uniform sampler2D uNoiseTex;
uniform float uIntensity;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorAccent;
uniform vec3 uColorDeep;
varying vec2 vUv;
varying vec4 vState;
varying float vLocalY;

void main() {
  if (vState.x <= 0.003 || vLocalY < vState.z + 0.08) discard;
  float age = vState.y;
  float tailCut = 1.0 - age * 0.78;
  float alongMask = smoothstep(0.0, 0.07, vUv.x) * (1.0 - smoothstep(max(0.16, tailCut - 0.32), tailCut, vUv.x));
  if (alongMask <= 0.004) discard;

  float n = texture2D(uNoiseTex, vec2(vUv.x * 3.0 + vState.w, vUv.y * 1.8 - age * 2.4)).r;
  float dr = (vUv.y - 0.88) / 0.11;
  float outerRazor = exp(-(dr * dr));
  float bodyRibbon = smoothstep(0.04, 0.58, vUv.y) * (1.0 - smoothstep(0.88, 1.0, vUv.y)) * (0.58 + 0.42 * n);

  vec3 col = mix(uColorDeep * 1.2, uColorPrimary, 0.45 + 0.55 * bodyRibbon);
  col = mix(col, uColorAccent, 0.45 + 0.45 * outerRazor);
  col = mix(col, uColorCore, clamp(outerRazor * 0.88 * (1.0 - vUv.x * 0.52), 0.0, 0.92));
  float alpha = clamp((outerRazor * 0.88 + bodyRibbon * 0.54) * alongMask * vState.x * 0.72, 0.0, 0.76);
  if (alpha <= 0.004) discard;
  gl_FragColor = vec4(col * uIntensity * 1.12, alpha);
  #include <colorspace_fragment>
}
`,uniforms:{...l,uNoiseTex:{value:u.noiseTex}},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide})),180,29),ci=new Float32Array(1440),li=new t.InstancedBufferAttribute(ci,4),ui=I(A(u.octDiscGeo,{aCrackState:li})),di=F(new t.ShaderMaterial({vertexShader:`
attribute vec4 aCrackState; // x: alpha, y: thermalHeat(0..1), z: variantIdx(0..3), w: yaw
varying vec2 vUv;
varying vec4 vState;
varying vec2 vTileBase;
varying vec2 vParaLocal;
void main() {
  vUv = uv;
  vState = aCrackState;
  float vIdx = floor(aCrackState.z + 0.5);
  vTileBase = vec2(mod(vIdx, 2.0), floor(vIdx * 0.5)) * 0.5;

  // Matches right-handed writeMat4GroundFlat basis: ex = (c, 0, -s), ey = (-s, 0, -c)
  vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vec3 V = normalize(cameraPosition - wp.xyz);
  vec2 paraWorld = clamp(V.xz / max(abs(V.y), 0.42), vec2(-1.6), vec2(1.6)) * 0.015;
  float ca = cos(aCrackState.w), sa = sin(aCrackState.w);
  vParaLocal = vec2(paraWorld.x * ca - paraWorld.y * sa, -paraWorld.x * sa - paraWorld.y * ca);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,fragmentShader:`
uniform sampler2D uMap;
uniform sampler2D uNoiseTex;
uniform float uTime;
uniform float uIntensity;
uniform float uEnableParallax;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorAccent;
uniform vec3 uColorSteel;
uniform vec3 uColorDeep;
uniform vec3 uColorCloud;
varying vec2 vUv;
varying vec4 vState;
varying vec2 vTileBase;
varying vec2 vParaLocal;

void main() {
  if (vState.x <= 0.002) discard;
  vec2 c = vUv * 2.0 - 1.0;
  float r = length(c);
  if (r > 0.98) discard;

  vec2 rc = clamp(vUv, 0.01, 0.99);
  vec2 atlasUv = vTileBase + rc * 0.5;
  vec2 deepUv  = vTileBase + clamp(rc - vParaLocal, 0.01, 0.99) * 0.5;

  // Sample BOTH mipmapped textures strictly in uniform control flow (ZERO 2x2 derivative shimmer!)
  vec4 tex = texture2D(uMap, atlasUv);
  vec4 texDeep = (uEnableParallax > 0.5) ? texture2D(uMap, deepUv) : tex;
  if (tex.a <= 0.012) discard;

  float edgeFade = 1.0 - smoothstep(0.74, 0.98, r);
  float darkChasm   = tex.g * tex.a;
  float rockBevel   = tex.b * tex.a;
  float surfaceVein = tex.r * tex.a;

  float deepMagma = (uEnableParallax > 0.5) ? (texDeep.r * texDeep.a * smoothstep(0.18, 0.72, darkChasm)) : 0.0;
  float plasmaVein = max(surfaceVein, deepMagma * 0.92);
  float heat = vState.y;

  float alpha = clamp(max(darkChasm * 0.98, max(plasmaVein * (0.60 + 0.40 * heat), rockBevel * 0.88)) * edgeFade * vState.x, 0.0, 1.0);
  if (alpha <= 0.004) discard;

  vec3 obsidianDeep = mix(uColorCloud * 0.16, vec3(0.014, 0.022, 0.044), 0.65);
  vec3 slabBevel    = mix(uColorSteel * 0.48, uColorAccent * 0.56, 0.28);
  vec3 col = mix(obsidianDeep, slabBevel, smoothstep(0.18, 0.82, rockBevel) * 0.78);

  if (plasmaVein > 0.14) {
    float pulseWave = 0.82 + 0.22 * sin(r * 14.0 - uTime * 4.5 + vState.w * 3.0);
    float noiseFlow = texture2D(uNoiseTex, c * 1.8 - vec2(uTime * 0.14, uTime * 0.10)).r;
    vec3 cooledVein   = mix(uColorDeep * 1.45, uColorPrimary * 1.05, 0.48 + 0.38 * noiseFlow) * uIntensity;
    vec3 hotCyan      = mix(uColorPrimary, uColorAccent, 0.58) * (1.14 + 0.55 * heat) * pulseWave * uIntensity;
    vec3 hotWhiteCore = mix(hotCyan, uColorCore * (1.30 * uIntensity), smoothstep(0.50, 0.90, plasmaVein) * (0.35 + 0.65 * heat));
    vec3 veinCol      = mix(cooledVein, hotWhiteCore, smoothstep(0.06, 0.78, heat));
    col = mix(col, veinCol, smoothstep(0.14, 0.68, plasmaVein));
  }

  gl_FragColor = vec4(col, alpha);
  #include <colorspace_fragment>
}
`,uniforms:{...l,uMap:{value:u.tectonicCrackTex},uNoiseTex:{value:u.noiseTex},uEnableParallax:{value:c.quality===`low`?0:1}},transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.FrontSide})),ea=j(ui,di,360,17),ta=new Float32Array(3840),na=new t.InstancedBufferAttribute(ta,4),ra=j(I(A(u.rockShardGeo,{aDebrisState:na})),F(new t.ShaderMaterial({vertexShader:`
attribute vec4 aDebrisState; // x: activeScaleFlag, y: iceCrystalMix, z: rimHeat, w: unused
varying vec3 vWorldNormal;
varying vec3 vViewDir;
varying vec3 vState;
void main() {
  vState = aDebrisState.xyz;
  mat4 worldMat = modelMatrix * instanceMatrix;
  vec4 wp = worldMat * vec4(position, 1.0);
  // Exact inverse-transpose normal transform for orthogonal rotation * non-uniform scale (ZERO scale-tilt distortion!)
  vec3 c0 = worldMat[0].xyz;
  vec3 c1 = worldMat[1].xyz;
  vec3 c2 = worldMat[2].xyz;
  float invS0 = 1.0 / max(dot(c0, c0), 1e-6);
  float invS1 = 1.0 / max(dot(c1, c1), 1e-6);
  float invS2 = 1.0 / max(dot(c2, c2), 1e-6);
  vec3 nWorld = c0 * (normal.x * invS0) + c1 * (normal.y * invS1) + c2 * (normal.z * invS2);
  vWorldNormal = normalize(nWorld + vec3(0.0, 1e-6, 0.0));
  vViewDir = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,fragmentShader:`
uniform float uIntensity;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorAccent;
uniform vec3 uColorSteel;
uniform vec3 uColorDeep;
uniform vec3 uColorCloud;
varying vec3 vWorldNormal;
varying vec3 vViewDir;
varying vec3 vState;

void main() {
  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(vViewDir);
  vec3 Ltop = normalize(vec3(0.45, 0.82, 0.35));
  vec3 Lbot = vec3(0.0, -1.0, 0.0);
  float ndl = max(dot(N, Ltop), 0.0);
  float underBounce = pow(max(dot(N, Lbot), 0.0001), 2.2);
  float fresnel = pow(max(1.0 - abs(dot(N, V)), 0.0001), 3.0);

  vec3 obsidianDark = mix(uColorCloud * 0.20, vec3(0.025, 0.032, 0.056), 0.68);
  vec3 obsidianLit  = mix(uColorCloud * 0.56, uColorSteel * 0.34, 0.44);
  vec3 basalt = mix(obsidianDark, obsidianLit, smoothstep(0.14, 0.84, ndl));
  vec3 crystal = mix(uColorDeep * 0.90, uColorAccent * 0.94, 0.42 + 0.58 * fresnel) * uIntensity;
  vec3 col = mix(basalt, crystal, vState.y);

  col += uColorPrimary * (underBounce * (0.36 + 0.64 * vState.z) + fresnel * (0.14 + 0.24 * vState.z)) * uIntensity;
  col += uColorCore * (pow(max(dot(N, normalize(Ltop + V)), 0.0001), 28.0) * (0.14 + 0.48 * vState.y));

  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`,uniforms:{...l},transparent:!1,depthWrite:!0,side:t.FrontSide})),960,7),ia=new Float32Array(3040),aa=new t.InstancedBufferAttribute(ia,4),oa=j(I(A(u.sparkNeedleGeo,{aSparkState:aa})),F(new t.ShaderMaterial({vertexShader:`
attribute vec4 aSparkState; // x: alpha, y: heat
varying vec2 vUv;
varying vec2 vState;
void main() {
  vUv = uv;
  vState = aSparkState.xy;
  vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,fragmentShader:`
uniform float uIntensity;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorSpark;
varying vec2 vUv;
varying vec2 vState;
void main() {
  if (vState.x <= 0.002) discard;
  float xDist = abs(vUv.x - 0.5) * 2.0;
  float yShape = smoothstep(0.0, 0.85, vUv.y) * (1.0 - smoothstep(0.88, 1.0, vUv.y));
  float radial = 1.0 - smoothstep(0.0, 0.85, xDist);
  float shape = radial * yShape;
  vec3 col = mix(uColorPrimary, uColorSpark, 0.55);
  col = mix(col, uColorCore, clamp(vState.y * 0.55 + smoothstep(0.58, 0.95, vUv.y) * 0.50, 0.0, 1.0));
  float alpha = clamp(shape * vState.x * 0.82, 0.0, 0.95);
  if (alpha <= 0.004) discard;
  gl_FragColor = vec4(col * uIntensity * 1.24, alpha);
  #include <colorspace_fragment>
}
`,uniforms:{...l},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide})),760,31),sa=1400,q=new Float32Array(sa*4),J=new Float32Array(sa*4),ca=new t.InstancedBufferAttribute(q,4),la=new t.InstancedBufferAttribute(J,4),ua=I(A(u.moteDiamondGeo,{aMotePosSize:ca,aMoteState:la}));ua.instanceCount=0;let da=F(new t.ShaderMaterial({vertexShader:`
attribute vec4 aMotePosSize;
attribute vec4 aMoteState;
varying vec2 vUv;
varying vec4 vState;
void main() {
  vState = aMoteState;
  float isSliver = step(0.5, aMoteState.z);
  float ca = cos(aMoteState.w * (1.0 - isSliver * 0.85));
  float sa = sin(aMoteState.w * (1.0 - isSliver * 0.85));
  vec2 centered = uv - 0.5;
  vUv = vec2(centered.x * ca - centered.y * sa, centered.x * sa + centered.y * ca) + 0.5;

  vec4 worldCenter = modelMatrix * vec4(aMotePosSize.xyz, 1.0);
  float worldScale = length(vec3(modelMatrix[0][0], modelMatrix[0][1], modelMatrix[0][2]));
  float distToCam = max(1.0, length(cameraPosition - worldCenter.xyz));
  float maxAllowedSize = distToCam * 0.030;
  float sz = min(aMotePosSize.w * worldScale, maxAllowedSize);
  float sx = sz * (isSliver > 0.5 ? 0.52 : 1.0);
  float sy = sz * (isSliver > 0.5 ? 2.65 : 1.0);

  vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 camUp    = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vec3 wp = worldCenter.xyz + camRight * (position.x * sx) + camUp * (position.y * sy);
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}
`,fragmentShader:`
uniform float uIntensity;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorSpark;
varying vec2 vUv;
varying vec4 vState;
void main() {
  if (vState.x <= 0.002) discard;
  vec2 c = vUv * 2.0 - 1.0;
  float isSliver = step(0.5, vState.z);
  float core, halo;
  if (isSliver > 0.5) {
    float dSliver = abs(c.x) * 1.42 + abs(c.y) * 0.80;
    if (dSliver > 1.0) discard;
    core = 1.0 - smoothstep(0.0, 0.44, dSliver);
    halo = 1.0 - smoothstep(0.20, 1.0, dSliver);
  } else {
    float r = length(c);
    if (r > 1.0) discard;
    float sx = max(1.0 - abs(c.x), 0.0); sx *= sx; sx *= sx;
    float sy = max(1.0 - abs(c.y), 0.0); sy *= sy; sy *= sy;
    float star = sx * sy;
    core = exp(-r * r * 12.0) + star * 0.72;
    halo = exp(-r * r * 3.4) * 0.44;
  }
  vec3 col = mix(uColorPrimary, uColorSpark, 0.60 + 0.25 * vState.y);
  col = mix(col, uColorCore, clamp(core * 0.90, 0.0, 1.0));
  float alpha = clamp((core * 0.86 + halo * 0.34) * vState.x * (0.76 + 0.30 * vState.y), 0.0, 0.96);
  if (alpha <= 0.004) discard;
  gl_FragColor = vec4(col * uIntensity * 1.22, alpha);
  #include <colorspace_fragment>
}
`,uniforms:{...l},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide})),eo=new t.Mesh(ua,da);eo.renderOrder=33,eo.frustumCulled=!1,B.add(eo);let to={skyArrayMainDisc:V,skyArrayInnerMandala:H,skyArrayDepthRings:le,skyVortexClouds:W,skyCloudSea:G,skyPressureVeil:et,skyLightningArcs:at,skySummonRingSwords:nn,miniSummonPortals:on,rainSwords3D:dn,swordAuraBlades:ir,flightStreakBeams:sr,impactCoreFlashes:ur,impactShockCrowns3D:ti,groundShockRipples:ii,impactSlashArcs:si,groundImpactCracks:ea,impactDebrisRocks:ra,impactSparks:oa,dissolveSpiritMotes:eo},no=Object.values(to),ro=.18,io=.16,ao=.42,oo=.52,so=.4,co=[],lo=[],uo=[],es=[],ts=[],ns=[],rs=[],is=[],as=[],os=[],ss=999,cs=0,ls=0,us=0,ds=new Float32Array(5760),ec=new Float32Array(5760),tc=new Float32Array(5760),nc=new Float32Array(8640),rc=new t.Vector3;function ic(e,t){if(ie)try{let n=ie(e,t);if(typeof n==`number`&&Number.isFinite(n))return n}catch{}return c.groundY+c.targetCenter[1]}function ac(){let e=c.swordScale;for(let t=0;t<co.length;t++){let n=co[t],r=n.scale*e;T(ds,t,n.gx,n.gy-n.embedDepth*r,n.gz,n.yaw,n.landTiltX,n.landTiltZ,r,r,r),T(ec,t,n.gx,n.gy-n.embedDepth*r,n.gz,n.yaw,n.landTiltX,n.landTiltZ,r*.92,r,r*.92),n.crackBaseDiam=(5.2+n.seed*1.45)*r,w(tc,t,n.gx,n.crackY,n.gz,n.yaw,n.crackBaseDiam,n.crackBaseDiam),n.cachedSwordScale=e}}function oc(e){for(let t=0;t<lo.length;t++)os[t]=lo[t].impactTime<=e}function sc(){let e=y(c.seed),t=c.summonDuration,n=t+c.rainDuration,r=n+c.outroDuration,i=Math.min(c.fallDuration,Math.max(.14,t+c.rainDuration*.35-.16)),a=c.targetCenter[0],o=c.groundY+c.targetCenter[1],s=c.targetCenter[2],l=c.areaRadius,u=f(c.innerRadius,0,l*.85),d=o+c.skyHeight,m=Math.min(13.5,c.skyHeight*.28);co=[];let h=re?Math.min(re.length,360):c.swordCount,g=new Int32Array(h);for(let e=0;e<h;e++)g[e]=e;if(!re&&c.fallOrder===`random`){let e=y((c.seed^0x9e3779b9)>>>0);for(let t=h-1;t>0;t--){let n=Math.floor(e()*(t+1)),r=g[t];g[t]=g[n],g[n]=r}}let _=Math.max(t+.12,n-.12),v=Math.min(_,Math.max(t+Math.min(i*.58,.35),i+.2));for(let o=0;o<h;o++){let y,b,x,S,C,E;if(re){let t=re[o];y=t.x===null?a:t.x,x=t.z===null?s:t.z,b=t.y===null?ic(y,x):t.y;let r=p(v,_,o/Math.max(1,h-1));S=f(t.impactTime===null?r:t.impactTime,Math.max(.28,i+.16),Math.max(.32,n-.05)),C=t.scale===null?.88+e()*.24:t.scale,E=t.tag}else{let t=(o+.5)/h,n=g[o],r=(n+.5)/h,i=n*2.399963229728653+(e()-.5)*.22,d,m;if(c.landingPattern===`ring`)d=p(Math.max(u,l*.6),l,Math.sqrt(r)),m=i;else if(c.landingPattern===`cluster`)d=r**1.45*l*.72,m=i;else if(c.landingPattern===`line`){let t=c.fallOrder===`inside-out`?(n%2==0?1:-1)*r*l*.96:(r*2-1)*l*.96,i=(e()-.5)*l*.36;y=a+t,x=s+i,d=-1,m=0}else d=Math.sqrt(p(u/l*(u/l),1,r)),d=f(d*l+(e()-.5)*.75,u,l),m=i;if(d>=0&&(y=a+Math.cos(m)*d,x=s+Math.sin(m)*d),b=ic(y,x),c.timingMode===`uniform`)S=p(v,_,t);else if(c.timingMode===`crescendo`)S=p(v,_,1-(1-t)**1.6);else{let n=Math.min(8,Math.floor(t*9)),r=t*9-n,i=Math.max(.05,_-v),a=Math.min(i*.45,i/9*.96);S=f(p(v,Math.max(v,_-a),n/8)+r*a+(e()-.5)*.035,v,_)}C=.88+e()*.24,E=null}let ee=Math.min(i,Math.max(.12,S-.16)),te=S-ee,ne=Math.min(h,Math.max(Math.min(h,64),Math.floor(h*.52))),D=o<ne,O=f(D?p(.16,Math.max(.24,Math.min(t-.2,te-.12)),o/Math.max(1,ne)):te-(.65+e()*.55),.04,Math.max(.04,te-.1)),k=y-a,A=x-s,j=D?p(1,1.18,e()):p(.96,1.08,e()),M=a+k*j,N=s+A*j,P=Math.max(b+6,d-1.8-e()**.82*m),F=y-M,I=x-N,L=Math.max(6,P-b),ie=f(Math.atan2(F,L),-.15,.15),ae=f(-Math.atan2(I,L),-.15,.15),R=e()*Math.PI*2,z=.045+e()*.075,B=f(ae+Math.sin(R)*z,-.18,.18),oe=f(ie+Math.cos(R)*z,-.18,.18),V=n+e()*Math.min(.26,c.outroDuration*.19),se=r-.14-e()*.08,H=e()*Math.PI*2,ce=.78+e()*.52,le=e(),U=C*c.swordScale,W=o*16;T(ds,o,y,b-ce*U,x,H,B,oe,U,U,U),T(ec,o,y,b-ce*U,x,H,B,oe,U*.92,U,U*.92);let ue=(5.2+le*1.45)*U,G=b+.02+o%13*.0016;w(tc,o,y,G,x,H,ue,ue),co.push({index:o,matOff:W,gx:y,gy:b,gz:x,spawnX:M,spawnY:P,spawnZ:N,summonTime:O,launchTime:te,impactTime:S,dissolveStart:V,dissolveEnd:se,scale:C,yaw:H,tiltX:ae,tiltZ:ie,landTiltX:B,landTiltZ:oe,embedDepth:ce,crackVariant:o%4,seed:le,tag:E,crackBaseDiam:ue,crackY:G,cachedSwordScale:c.swordScale})}let b=[...co].sort((e,t)=>e.impactTime-t.impactTime);ss=b.length>0?b[0].impactTime:999,lo=b.map((e,t)=>Object.freeze({hitOrder:t,index:e.index,x:Number(e.gx.toFixed(3)),y:Number(e.gy.toFixed(3)),z:Number(e.gz.toFixed(3)),summonTime:Number(e.summonTime.toFixed(4)),launchTime:Number(e.launchTime.toFixed(4)),impactTime:Number(e.impactTime.toFixed(4)),dissolveStart:Number(e.dissolveStart.toFixed(4)),dissolveEnd:Number(e.dissolveEnd.toFixed(4)),scale:Number(e.scale.toFixed(3)),tag:e.tag})),os=Array(lo.length).fill(!1),as=[];for(let t=0;t<28;t++){let n=t>=18,r=t/(n?10:18)*Math.PI*2+e()*.35,i=n?.36+e()*.42:.2+e()*.56;as.push({isDownwardLash:n,ang:r,rFrac:i,yOff:n?-3.8-e()*2.2:-.5-e()*1.9,len:n?7.8+e()*4.4:8.5+e()*5.2,pitch:n?Math.PI*.44+(e()-.5)*.22:(e()-.5)*.38,period:.45+e()*.72,phase:e()*6.28,seed:e()})}if(uo=[],es=[],ts=[],ns=[],rs=[],is=[],cs=0,ls=0,b.length>0){let t=Math.min(580,Math.max(b.length,Math.round(b.length*2.65))),n=Math.min(380,Math.max(b.length,Math.round(b.length*1.75))),r=Math.min(760,Math.max(b.length*2,Math.round(b.length*3.45))),i=Math.min(1040,Math.max(b.length*3,Math.round(b.length*4.75))),a=new Float32Array(16);for(let n=0;n<t;n++){let t=b[n%b.length],r=e()*Math.PI*2,i=.42+e()*.94,a=8.4+e()*9.8,o=e()*.03,s=.6+e()*.46,c=t.impactTime+o,l=c+s;l>cs&&(cs=l),uo.push({src:t,startTime:c,endTime:l,vx:Math.cos(r)*Math.cos(i)*a,vy:Math.sin(i)*a*1.16,vz:Math.sin(r)*Math.cos(i)*a,rotSpeedX:(e()-.5)*14,rotSpeedY:(e()-.5)*14,rotSpeedZ:(e()-.5)*14,sx:.22+e()*.3,sy:.24+e()*.36,sz:.16+e()*.24,life:s,iceMix:e()>.9?.88:0})}uo.sort((e,t)=>e.startTime-t.startTime);for(let t=0;t<n;t++){let n=b[t%b.length],r=e()*Math.PI*2,i=.42+e()*.82;T(a,0,0,0,0,r,.46+e()*.52,0,1,1,1);let o=t*9;nc[o]=a[0],nc[o+1]=a[1],nc[o+2]=a[2],nc[o+3]=a[4],nc[o+4]=a[5],nc[o+5]=a[6],nc[o+6]=a[8],nc[o+7]=a[9],nc[o+8]=a[10],es.push({src:n,ox:Math.cos(r)*i,oz:Math.sin(r)*i,bOff:o,sx:.34+e()*.28,sy:.4+e()*.34,sz:.18+e()*.16,iceMix:e()>.92?.86:0})}es.sort((e,t)=>e.src.impactTime-t.src.impactTime);for(let t=0;t<r;t++){let n=b[t%b.length],r=e()*Math.PI*2,i=.35+e()*1.05,a=8+e()*10.2,o=e()*.035,s=.42+e()*.3,c=n.impactTime+o,l=c+s;l>ls&&(ls=l),ts.push({src:n,startTime:c,endTime:l,vx:Math.cos(r)*Math.cos(i)*a,vy:Math.sin(i)*a*1.24,vz:Math.sin(r)*Math.cos(i)*a,life:s,len:.88+e()*.66})}ts.sort((e,t)=>e.startTime-t.startTime);for(let t=0;t<i;t++){let n=co[t%co.length];ns.push({src:n,birthFrac:e(),swirlA:e()*Math.PI*2,radJitter:.14*(.15+e()*.85),riseSpeed:2.2+e()*4.2,driftRad:.4+e()*1.55,life:.48+e()*.62,size:.15+e()*.19,isSliver:+(e()>.36),twinkleFreq:6.5+e()*11,phase:e()*Math.PI*2})}}for(let t=0;t<220;t++)rs.push({ang:e()*Math.PI*2,rFrac:.2+Math.sqrt(e())*.82,birthFrac:e()*.72,riseSpeed:1.8+e()*3.2,driftRad:.9+e()*2.1,life:.52+e()*.62,size:.2+e()*.26,isSliver:+(e()>.44),twinkleFreq:5+e()*9,phase:e()*Math.PI*2});for(let t=0;t<140;t++){let t=e()*Math.PI*2,n=Math.sqrt(e())*l*1.32;is.push({x0:a+Math.cos(t)*n,z0:s+Math.sin(t)*n,y0:o+e()*c.skyHeight,riseSpeed:-.95-e()*1.65,swirlFreq:.8+e()*1.4,size:.13+e()*.16,isSliver:+(e()>.52),twinkleFreq:4.5+e()*7.5,phase:e()*Math.PI*2})}}sc();let Y=0,X=null,cc=`starting`,lc=`summon`,uc=!1,dc=-1,el=!0,Z=0,tl={get start(){return c.summonDuration},get end(){return c.outroDuration}};function nl(){let e=c.summonDuration+c.rainDuration;return X===null?e:Math.min(X,e)}function rl(){return nl()+c.outroDuration}function il(){return c.quality===`auto`?d:c.quality}function al(){e.set(c.colorCore),n.set(c.colorPrimary),r.set(c.colorAccent),i.set(c.colorSteel),a.set(c.colorDeep),o.set(c.colorCloud),s.set(c.colorSpark),l.uIntensity.value=c.intensity,di.uniforms.uEnableParallax.value=il()===`low`?0:1,B.scale.setScalar(c.size);let t=Math.max(c.areaRadius*1.55,16),u=c.skyHeight*.55;S.center.set(c.targetCenter[0]*c.size,(c.groundY+c.targetCenter[1]+u)*c.size,c.targetCenter[2]*c.size),S.radius=Math.hypot(t,u+8)*c.size,el=!0}al();function ol(e,t,n){if(e===cc)return!0;let r=[`starting`,`active`,`ending`,`finished`],i=r.indexOf(cc),a=r.indexOf(e);if(t&&a>i&&i>=0)for(let e=i+1;e<=a;e++){cc=r[e];let t=[...R];for(let e=0;e<t.length;e++){try{t[e](cc)}catch{}if(L||Z!==n)return!1}}else if(cc=e,t){let e=[...R];for(let t=0;t<e.length;t++){try{e[t](cc)}catch{}if(L||Z!==n)return!1}}return!L&&Z===n}function Q(e,t=!1){if(L)return;let n=Z,r=c.summonDuration,i=nl(),a=i+c.outroDuration,o=f(e,0,a);if(!t&&!el&&dc===o)return;dc=o,el=!1,l.uTime.value=o;let s=function(e){let t=c.summonDuration,n=nl();return e>=n+c.outroDuration?`finished`:e>=n?`ending`:e>=t?`active`:`starting`}(o);if(t&&cc===`starting`&&s!==`starting`&&o>=r&&X===null&&!ol(`active`,!0,n))return;if(t){let e=lo;for(let t=0;t<e.length;t++){if(os[t])continue;let r=e[t];if(!(X!==null&&r.launchTime>X)&&o>=r.impactTime){os[t]=!0,rc.set(r.x*c.size,r.y*c.size,r.z*c.size),z.localToWorld(rc);let i={...r,position:rc.clone(),totalSwords:e.length},a=[...ae];for(let e=0;e<a.length;e++){try{a[e](i)}catch{}if(L||Z!==n)return}}}}if(lc=function(e){let t=c.summonDuration,n=nl();return e>=n+c.outroDuration?`finished`:e>=n?`outro`:e>=t?`rain`:`summon`}(o),!ol(s,t,n))return;if(uc=o>=a){us=0,z.visible=!1;for(let e=0;e<no.length;e++)no[e].visible=!1;return}z.visible=!0;let u=c.targetCenter[0],d=c.targetCenter[1]+c.groundY,y=c.targetCenter[2],b=d+c.skyHeight,x=c.areaRadius,S=Math.max(6.5,x*1.32),C=f(c.skyHeight/40,.55,2.5),D=c.swordScale,A=il(),j=A===`low`?.42:A===`medium`?.68:1,M=c.density*j,N=h(f(o/.72,0,1)),F=f((o-i)/Math.max(.1,c.outroDuration),0,1),I=f(F/.88,0,1),re=1-m(.14,.94,F),ie=m(0,.55,o),R=I<.995&&o>.01;if(V.visible=R,H.visible=R,le.visible=R,R){let e=S*2*(.24+.76*v(f(o/.68,0,1))),t=m(0,.25,o)*(1-m(.84,.99,I));V.position.set(u,b,y),V.scale.set(e,e,1),P.uniforms.uOpenProgress.value=N,P.uniforms.uWipeProgress.value=I,P.uniforms.uOpacity.value=t;let n=e*.62;H.position.set(u,b-1.55*C,y),H.scale.set(n,n,1),se.uniforms.uOpenProgress.value=h(f((o-.14)/.65,0,1)),se.uniforms.uWipeProgress.value=I,se.uniforms.uOpacity.value=t*.86,le.position.set(u,b,y);let r=S*(.32+.68*N);le.scale.set(r,C,r),le.rotation.y=-o*.2,ce.uniforms.uWipeProgress.value=I,ce.uniforms.uOpacity.value=m(.08,.45,o)*(1-m(.78,.98,I))}let B=ie*re;if(W.visible=B>.005,W.visible){W.position.set(u,b+.55*C,y);let e=S*(.82+.18*N);W.scale.set(e,C,e),W.rotation.y=o*.045,U.uniforms.uOpacity.value=B}if(G.visible=B>.005&&M>.05,G.visible){G.position.set(u,d,y);let e=x*(.9+.1*N);G.scale.set(e,1,e),G.rotation.y=o*.02,ue.uniforms.uSkyHeight.value=c.skyHeight,ue.uniforms.uOpacity.value=B*(.55+.45*M)}let oe=m(.35,1.4,o)*(1-m(0,.55,F));if(et.visible=oe>.005,et.visible){et.position.set(u,d,y);let e=S/20.5;et.scale.set(e,c.skyHeight,e);let t=p(.55,.92,m(r-.18,r+.25,o));de.uniforms.uOpacity.value=oe*t}let tt=0;if(o>.14&&o<i+.35){let e=at.instanceMatrix.array,t=m(.14,.48,o)*(1-m(i-.12,i+.35,o)),n=f(S/39.6,.45,2.6)*1.45,r=Math.max(8,Math.round(28*(.45+.55*M)));for(let i=0;i<r;i++){let r=as[i],a=(o/r.period+r.phase)%1;if(a>.44)continue;let s=Math.sin(a/.44*Math.PI),c=.72+.28*Math.sin(o*52+r.phase*10),l=r.ang+o*.12,d=S*r.rFrac,f=u+Math.cos(l)*d,p=y+Math.sin(l)*d,m=b+r.yOff*C,h=r.len*.5*n;T(e,tt,f,m,p,l+.9,r.pitch,r.isDownwardLash?.35:.12,h,h*.9,h*.9);let g=tt*4;rt[g]=s*t*.95,rt[g+1]=c,tt++}}k(at,tt,it);let nt=0;if(o>.26&&I<.96){let e=nn.instanceMatrix.array;for(let t=0;t<48;t++){let n=t/48,r=.26+n*.88,i=m(r,r+.3,o);if(i<=.004)continue;let a=f((I*1.3-n*.36)/.64,0,1);if(a>=.995)continue;let s=n*Math.PI*2+o*.18,c=S*.8,l=u+Math.cos(s)*c,d=y+Math.sin(s)*c,p=b-.35+Math.sin(o*2.2+t)*.18,h=-Math.cos(s)*.94,g=-Math.sin(s)*.94,_=1.05*D*(.55+.45*i);ee(e,nt,l,p,d,h,.34,g,_,_,_);let v=nt*4;ct[v]=i,ct[v+1]=a,ct[v+2]=1.15,ct[v+3]=n,nt++}}k(nn,nt,lt);let ot=0,st=0,ut=0,K=0,dt=0,en=0,tn=0,ui=0,di=0,da=dn.instanceMatrix.array,to=on.instanceMatrix.array,ic=ir.instanceMatrix.array,ac=sr.instanceMatrix.array,oc=ur.instanceMatrix.array,sc=ti.instanceMatrix.array,Y=ii.instanceMatrix.array,tl=si.instanceMatrix.array,rl=ea.instanceMatrix.array;for(let e=0;e<co.length;e++){let t=co[e];if(X!==null&&t.summonTime>X||o<t.summonTime-.14)continue;let n=X!==null&&t.launchTime>X,r=X===null?t.dissolveStart:i+t.seed*Math.min(.24,c.outroDuration*.18),s=X===null?t.dissolveEnd:a-.12-t.seed*.08,l=n?i+.18:t.launchTime+.22,u=Math.max(.18,l-(t.summonTime-.12)),d=o-(t.summonTime-.12);if(d>=0&&d<=u&&st<360){let e=m(0,.16,d),r=e*(1-m(u-.22,u,d))*.78;if(r>.01){let i=(2.25+.55*e)*t.scale*D;w(to,st,t.spawnX,t.spawnY+3.9*t.scale*D,t.spawnZ,0,i,i);let a=st*4;rn[a]=r,rn[a+1]=o*2.2+t.seed*6.28,rn[a+2]=n?0:f(1-Math.abs(o-t.launchTime)*6.5,0,1),st++}}if(o<t.summonTime)continue;let v=f((o-r)/Math.max(.1,s-r),0,1);if(v>=.998)continue;let y=h(f((o-t.summonTime)/.3,0,1)),b=t.scale*D,x,S,C,ee=t.tiltX,ne=t.tiltZ,O=.65,k=-1,A=!1;if(n||o<t.launchTime){let e=Math.sin(o*3.6+t.seed*20)*.18,r=n?0:m(t.launchTime-.12,t.launchTime,o)*.9;x=t.spawnX,S=t.spawnY+e+r,C=t.spawnZ,O=.65+(n?0:m(t.launchTime-.2,t.launchTime,o)*.78)}else if(o<t.impactTime){let e=f((o-t.launchTime)/Math.max(.05,t.impactTime-t.launchTime),0,1),n=p(e,_(e),.56);if(k=e,x=p(t.spawnX,t.gx,n),S=p(t.spawnY+.9,t.gy-t.embedDepth*b,n),C=p(t.spawnZ,t.gz,n),ee=p(t.tiltX,t.landTiltX,e),ne=p(t.tiltZ,t.landTiltZ,e),O=1.38,K<400){let n=(4.2+e*6.6)*c.trailLength*b,r=(.56+(1-e)*.22)*b;T(ac,K,x,S+1*b,C,t.yaw,ee,ne,r,n,r);let i=K*4;ar[i]=.42+.46*m(0,.18,e),ar[i+1]=t.gy,ar[i+2]=.92,ar[i+3]=t.seed,K++}}else{let e=o-t.impactTime;if(e>.35&&t.cachedSwordScale===D)A=!0,O=e<2.2?.54+Math.exp(-e*3.8)*.9:.54;else{let n=e<.35?Math.exp(-e*20)*Math.sin(e*74)*.042:0;ee=t.landTiltX+n*.6,ne=t.landTiltZ+n,x=t.gx,S=t.gy-t.embedDepth*b,C=t.gz,O=.54+Math.exp(-e*3.8)*.9}if(e<.52){if(e<ro&&K<400){let n=(1-e/ro)**1.55,r=(7.2*n+2)*c.trailLength*b,i=(.72*n+.16)*b;T(ac,K,t.gx,t.gy+.05,t.gz,t.yaw,t.landTiltX*.3,t.landTiltZ*.3,i,r,i);let a=K*4;ar[a]=n*.78,ar[a+1]=t.gy,ar[a+2]=.9,ar[a+3]=t.seed,K++}if(e<io&&dt<360){let n=e/io,r=(1-n)**1.75,i=(2.25+n*3.25)*b;E(oc,dt,t.gx,t.gy+.48*b,t.gz,t.yaw,i,i*1.45,i);let a=dt*4;cr[a]=r,cr[a+1]=t.gy,cr[a+2]=0,cr[a+3]=t.seed,dt++}if(e<ao&&en<180){let n=e/ao,r=g(n),i=(.78+r*2.75)*b,a=(1.15+r*2.65)*b,o=(1-n)**1.32*.82;E(sc,en,t.gx,t.gy+.02,t.gz,t.yaw+n*1.35,i,a,i);let s=en*4;dr[s]=o,dr[s+1]=n,dr[s+2]=0,dr[s+3]=t.seed,en++}if(e<oo&&tn<360){let n=e/oo,r=(5.2+t.seed*1.55)*b,i=.65*b+g(n)*r,a=(1-m(.16,1,n))*.8;w(Y,tn,t.gx,t.gy+.056+t.index%7*.004,t.gz,t.yaw,i,i);let o=tn*4;ni[o]=a,ni[o+1]=n,ni[o+2]=0,ni[o+3]=t.seed,tn++}if(e<so&&ui<180){let n=e/so,r=(1.1+h(n)*3.15)*b,i=t.index%2==0?1:-1,a=t.yaw+n*i*6.4,o=(t.seed-.5)*.24,s=(t.seed*1.7%1-.5)*.22,c=t.gy+(.58+n*.62)*b;T(tl,ui,t.gx,c,t.gz,a,o,s,r,r*.82,r);let l=ui*4;ai[l]=(1-m(.18,1,n))*.84,ai[l+1]=n,ai[l+2]=t.gy,ai[l+3]=t.seed,ui++}}if(di<360){let n=1-m(0,.64,v);if(n>.005){if(e>=.1)te(rl,di,tc,t.matOff);else{let n=t.crackBaseDiam*(.45+.55*h(e/.1));w(rl,di,t.gx,t.crackY,t.gz,t.yaw,n,n)}let r=(.24+.76*Math.exp(-e*2))*(1-m(0,.44,v)),i=di*4;ci[i]=n*.94,ci[i+1]=r,ci[i+2]=t.crackVariant,ci[i+3]=t.yaw,di++}}}A?te(da,ot,ds,t.matOff):T(da,ot,x,S,C,t.yaw,ee,ne,b,b,b);let j=ot*4;if(sn[j]=y,sn[j+1]=v,sn[j+2]=O,sn[j+3]=t.seed,ln[ot]=t.gy,ot++,ut<360&&v<.96){let e=y*(k>=0?.76:.42);A?te(ic,ut,ec,t.matOff):T(ic,ut,x,S,C,t.yaw,ee,ne,b*.92,b,b*.92);let n=ut*4;er[n]=e,er[n+1]=v,er[n+2]=k>=0?1:.36,er[n+3]=t.seed,nr[ut]=t.gy,ut++}}k(dn,ot,cn,un,1),k(on,st,an),k(ir,ut,tr,rr,1),k(sr,K,or),k(ur,dt,lr),k(ti,en,ei),k(ii,tn,ri),k(si,ui,oi),k(ea,di,li);let al=0;if(o>=ss){let e=ra.instanceMatrix.array,t=.45+.55*M,n=Math.min(uo.length,Math.round(uo.length*t)),r=Math.min(es.length,Math.round(es.length*t));if(o<=cs)for(let t=0;t<n&&al<960;t++){let n=uo[t];if(n.startTime>o)break;if(o>n.endTime)continue;let r=n.src;if(X!==null&&r.launchTime>X)continue;let i=o-n.startTime,a=r.gy+.16+n.vy*i-13.75*i*i;if(a<r.gy-.15)continue;let s=i/n.life,c=(1-m(.68,1,s))*r.scale*D;if(c<=.02)continue;T(e,al,r.gx+n.vx*i,a,r.gz+n.vz*i,n.rotSpeedY*i,n.rotSpeedX*i,n.rotSpeedZ*i,n.sx*c,n.sy*c,n.sz*c);let l=al*4;ta[l]=1,ta[l+1]=n.iceMix,ta[l+2]=1-s,al++}for(let t=0;t<r&&al<960;t++){let n=es[t],r=n.src;if(r.impactTime>o)break;if(X!==null&&r.launchTime>X)continue;let s=o-r.impactTime,l=X===null?r.dissolveStart:i+r.seed*Math.min(.24,c.outroDuration*.18),u=X===null?r.dissolveEnd:a-.12-r.seed*.08,d=f((o-l)/Math.max(.1,u-l),0,1);if(d>=.82)continue;let p=s<.1?v(s/.1):1,h=d>.25?1-m(.25,.82,d):1,g=r.scale*D,_=p*h*g;if(_<=.02)continue;ne(e,al,r.gx+n.ox*g,r.gy+.06*_,r.gz+n.oz*g,nc,n.bOff,n.sx*_,n.sy*_,n.sz*_);let y=al*4;ta[y]=1,ta[y+1]=n.iceMix,ta[y+2]=s<2.2?Math.exp(-s*2.5):0,al++}}k(ra,al,na);let Q=0;if(o>=ss&&o<=ls){let e=oa.instanceMatrix.array,t=Math.min(ts.length,Math.round(ts.length*(.45+.55*M))),n=21.5;for(let r=0;r<t&&Q<760;r++){let t=ts[r];if(t.startTime>o)break;if(o>t.endTime)continue;let i=t.src;if(X!==null&&i.launchTime>X)continue;let a=o-t.startTime,s=i.gy+.14+t.vy*a-.5*n*a*a;if(s<i.gy-.05)continue;let c=a/t.life,l=t.vy-n*a,u=i.scale*D,d=t.len*(.55+.65*u)*(1-c*.5),f=(.72+.42*u)*(1-c*.4);ee(e,Q,i.gx+t.vx*a,s,i.gz+t.vz*a,t.vx,l,t.vz,f,d,f);let p=Q*4;ia[p]=(1-c)**1.35,ia[p+1]=1-c,Q++}}k(oa,Q,aa);let $=0,sl=.42+.58*M,cl=c.dissolveDrift,ll=o>=i,ul=ll?1-m(a-.22,a-.01,o):1;if(ll&&ul>.005){let e=Math.min(ns.length,Math.round(ns.length*sl));for(let t=0;t<e&&$<sa;t++){let e=ns[t],n=e.src;if(!n||X!==null&&n.summonTime>X)continue;let r=X===null?n.dissolveStart:i+n.seed*Math.min(.24,c.outroDuration*.18),s=X===null?n.dissolveEnd:a-.12-n.seed*.08,l=Math.max(.1,s-r),u=o-(r+e.birthFrac*l*.9);if(u<0||u>e.life)continue;let d=u/e.life,f=n.scale*D,p=X!==null&&n.launchTime>X,m=p?n.spawnX:n.gx,g=p?n.spawnZ:n.gz,_=p?n.spawnY+(1-e.birthFrac)*5.02*f:Math.max(n.gy+.08,n.gy-n.embedDepth*f+(1-e.birthFrac)*5.02*f),v=e.swirlA+u*2.5,y=e.radJitter+h(d)*e.driftRad*cl,b=$*4;q[b]=m+Math.cos(v)*y,q[b+1]=_+u*e.riseSpeed*cl,q[b+2]=g+Math.sin(v)*y,q[b+3]=e.size*(.65+.58*Math.sin(d*Math.PI)),J[b]=Math.sin(d*Math.PI)*ul*.96,J[b+1]=.5+.5*Math.sin(o*e.twinkleFreq+e.phase),J[b+2]=e.isSliver,J[b+3]=e.phase+u*1.6,$++}let t=Math.min(rs.length,Math.round(rs.length*sl));for(let e=0;e<t&&$<sa;e++){let t=rs[e],n=o-(i+t.birthFrac*c.outroDuration*.85);if(n<0||n>t.life)continue;let r=n/t.life,a=t.rFrac*S+r*t.driftRad*cl,s=t.ang+n*.42,l=$*4;q[l]=u+Math.cos(s)*a,q[l+1]=b-.35+n*t.riseSpeed*cl,q[l+2]=y+Math.sin(s)*a,q[l+3]=t.size*(.6+.55*Math.sin(r*Math.PI)),J[l]=Math.sin(r*Math.PI)*ul*.88,J[l+1]=.5+.5*Math.sin(o*t.twinkleFreq+t.phase),J[l+2]=t.isSliver,J[l+3]=t.phase+n*1.4,$++}}let dl=m(.15,.8,o)*(1-m(i-.1,a-.25,o));if(dl>.005){let e=c.skyHeight+1,t=Math.min(is.length,Math.round(is.length*sl));for(let n=0;n<t&&$<sa;n++){let t=is[n],r=d+((t.y0-d+o*t.riseSpeed)%e+e)%e,i=$*4;q[i]=t.x0+Math.sin(o*t.swirlFreq+t.phase)*1.1,q[i+1]=r,q[i+2]=t.z0+Math.cos(o*t.swirlFreq*.9+t.phase)*1.1,q[i+3]=t.size,J[i]=dl*.62,J[i+1]=.5+.5*Math.sin(o*t.twinkleFreq+t.phase),J[i+2]=t.isSliver,J[i+3]=t.phase+o*.8,$++}}ua.instanceCount=$,eo.visible=$>0,$>0&&(O(ca,$*4),O(la,$*4)),us=al+Q+$}Q(0,!1);let $={group:z,layers:to,lifecycle:tl,settings:c,get duration(){return rl()},get elapsed(){return Y},get phase(){return cc},get stage(){return lc},get finished(){return uc},get boundingSphere(){return S},getActiveParticleCount(){return us},getImpactSchedule(){return lo},setStrikes(e){return L||(Z++,re=ut(e),sc(),oc(Y),el=!0,Q(Y,!1)),$},setGroundHeightFn(e){return L||(Z++,ie=typeof e==`function`?e:null,sc(),oc(Y),el=!0,Q(Y,!1)),$},onImpact(e){return typeof e==`function`&&ae.add(e),()=>ae.delete(e)},onPhaseChange(e){return typeof e==`function`&&R.add(e),()=>R.delete(e)},setOptions(e={}){if(L)return $;Z++;let t=uc,n=e&&typeof e==`object`?e:{},r={...c,...n};n.colorPrimary===void 0&&n.color!==void 0&&(r.colorPrimary=n.color);let i=C(r),a=i.swordCount!==c.swordCount||i.areaRadius!==c.areaRadius||i.innerRadius!==c.innerRadius||i.landingPattern!==c.landingPattern||i.timingMode!==c.timingMode||i.fallOrder!==c.fallOrder||i.skyHeight!==c.skyHeight||i.groundY!==c.groundY||i.summonDuration!==c.summonDuration||i.rainDuration!==c.rainDuration||i.outroDuration!==c.outroDuration||i.fallDuration!==c.fallDuration||i.seed!==c.seed||i.targetCenter[0]!==c.targetCenter[0]||i.targetCenter[1]!==c.targetCenter[1]||i.targetCenter[2]!==c.targetCenter[2],o=!a&&i.swordScale!==c.swordScale;Object.assign(c,i),al(),a?(sc(),oc(Y)):o&&ac();let s=rl();return t?(Y=s,uc=!0):Y>s&&(Y=s),el=!0,Q(Y,!1),$},cancel(){if(L||uc)return $;let e=c.summonDuration+c.rainDuration;return X===null&&Y<e&&(Z++,X=Y,el=!0,Q(Y,!0)),$},seek(e){if(L||typeof e!=`number`||!Number.isFinite(e))return $;Z++,X=null;let t=f(e,0,rl());return oc(t),Y=t,el=!0,Q(Y,!1),$},setTime(e){return $.seek(e)},update(e){if(L||uc||typeof e!=`number`||!(e>0)||!Number.isFinite(e))return $;Z++;let t=rl(),n=Y+e*c.speed;return Y=n>=t?t:n,Q(Y,!0),$},reset(e){if(L)return $;if(Z++,X=null,e&&typeof e==`object`&&typeof e.variationSeed==`number`&&Number.isFinite(e.variationSeed)&&e.variationSeed>=1){let t=Math.floor(b(e.variationSeed,1,0x7fffffff,c.seed));t!==c.seed&&(c.seed=t,sc())}Y=0,uc=!1,cc=`starting`,lc=`summon`,el=!0;for(let e=0;e<os.length;e++)os[e]=!1;return Q(0,!1),$},replay(){return $.reset()},async prewarm(e,n,r){if(L||!e||!n)return!1;let i=!!(n.isScene&&r&&r.isCamera),a=i?r:n,o=i?n:r,s=Z,l=Y,u=z.visible,d=cc,p=lc,m=uc,h=null,g=null;try{let n=o||(h=new t.Scene,g=z.parent,h.add(z),h),r=async()=>{typeof e.compileAsync==`function`?await e.compileAsync(n,a):typeof e.compile==`function`&&e.compile(n,a)},i=rl(),s=lo.length>0?f(ss+.06,.1,Math.max(.1,i-.05)):Math.min(i*.4,3.4),l=f(nl()+c.outroDuration*.35,.1,Math.max(.1,i-.05));if(el=!0,Q(s,!1),await r(),L||(el=!0,Q(l,!1),await r(),L))return!1;if(c.glowIntensity>.001&&typeof e.getDrawingBufferSize==`function`){let t=il(),n=ot(e,x,t===`low`?360:t===`medium`?480:640);if(D.add(n),await n.pipeline.prewarmShaders(),L)return!1}return!0}finally{h&&(!L&&g?g.add(z):h.remove(z)),L||(el=!0,Z===s?(cc=d,lc=p,uc=m,Q(l,!1),z.visible=u):Q(Y,!1))}},render(e,t,n,r=null){if(L||!e||!t||!n)return!1;let i=r&&typeof r==`object`,a=i?r:{},o=b(typeof r==`number`?r:i&&r.glowIntensity!==void 0?r.glowIntensity:c.glowIntensity,0,2,c.glowIntensity),s=rl();if(!(z.visible&&!uc&&Y>.001&&Y<s)||o<=.001)return e.render(t,n),!1;let l=typeof e.getRenderTarget==`function`?e.getRenderTarget():null,u=typeof e.getActiveCubeFace==`function`?e.getActiveCubeFace():0,d=typeof e.getActiveMipmapLevel==`function`?e.getActiveMipmapLevel():0,f,p;if(l)f=l.width,p=l.height;else if(typeof e.getDrawingBufferSize==`function`)e.getDrawingBufferSize(M),f=M.x,p=M.y;else return e.render(t,n),!1;let m=il(),h=m===`low`?360:m===`medium`?480:640,g=ot(e,x,h);D.add(g);let _=st(g,h);return g.pipeline.render(t,n,z,o,f,p,_,l,u,d,a),!0},dispose(){L||(L=!0,uc=!0,cc=`finished`,lc=`finished`,us=0,z.visible=!1,ae.clear(),R.clear(),co=[],lo=[],uo=[],es=[],ts=[],ns=[],rs=[],is=[],as=[],os=[],re=null,ie=null,ds=null,ec=null,tc=null,nc=null,oe())}};return $}catch(e){throw L=!0,oe(),e}}return e.MAX_RAIN_SWORDS=360,e.XIANXIA_SWORD_RAIN=l,e.XIANXIA_SWORD_RAIN_DEFAULTS=d,e.XIANXIA_SWORD_RAIN_DURATION=u,e.clearXianxiaSwordRainCache=function(){return ue=!1,!W||W.refCount>0?!1:G()},e.createXianxiaSwordRainEffect=K,e.normalizeXianxiaSwordRainOptions=C,e.prewarmXianxiaSwordRainAssets=function(e=null,n=null){ue=!0;let r=de(),i=null,a=null;try{if(e&&typeof e.compile==`function`){a=new t.Scene;let r=n||new t.PerspectiveCamera(44,16/9,.1,560);i=K({...d}),a.add(i.group),i.setTime(3.4),e.compile(a,r),i.setTime(7.45),e.compile(a,r)}}finally{a&&i&&a.remove(i.group),i&&i.dispose(),et()}return!!r},e})({},e),n=t.MAX_RAIN_SWORDS,r=t.XIANXIA_SWORD_RAIN,i=t.XIANXIA_SWORD_RAIN_DEFAULTS,a=t.XIANXIA_SWORD_RAIN_DURATION,o=t.clearXianxiaSwordRainCache,s=t.createXianxiaSwordRainEffect,c=t.normalizeXianxiaSwordRainOptions,l=t.prewarmXianxiaSwordRainAssets,u={size:1,speed:1,skyHeight:40,swordScale:.72,intensity:1.04,trailLength:1.25,dissolveDrift:1.2,density:1,glowIntensity:1,summonDuration:2,rainDuration:5,outroDuration:1.5,fallDuration:.48,timingMode:`waves`,fallOrder:`inside-out`,swordCount:220,targetCenter:[0,0,0],areaRadius:30,innerRadius:0,landingPattern:`circle`,groundY:0,colorCore:`#f6feff`,colorPrimary:`#24b4ff`,colorAccent:`#82f0ff`,colorSteel:`#9fbde0`,colorDeep:`#0d2868`,colorCloud:`#0c1528`,colorSpark:`#b8f8ff`,seed:20261226,quality:`high`};function d(e={}){return s({id:`xianxia-sword-rain`,seed:20261226,lifecycle:{start:2,end:1.5}},{...u,...e})}export{n as MAX_RAIN_SWORDS,r as XIANXIA_SWORD_RAIN,i as XIANXIA_SWORD_RAIN_DEFAULTS,a as XIANXIA_SWORD_RAIN_DURATION,o as clearXianxiaSwordRainCache,d as default,u as defaultOptions,c as normalizeXianxiaSwordRainOptions,l as prewarmXianxiaSwordRainAssets};