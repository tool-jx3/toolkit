import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);function l(e,t,n,r){return typeof e==`number`&&Number.isFinite(e)?Math.min(n,Math.max(t,e)):r}let u=Object.freeze({duration:2.65,impact:.3127,start:.3127,end:.954});function d(e){let t=e|0;return()=>{t=t+0x6d2b79f5|0;let e=Math.imul(t^t>>>15,1|t);return(((e^=e+Math.imul(e^e>>>7,61|e))^e>>>14)>>>0)/4294967296}}function f(e){let n=[],r=[],i=[],a=0,o=new t.Vector3,s=new t.Vector3,c=new t.Vector3,l=new t.Vector3(0,1,0),u=new t.Vector3;for(let t of e){let{points:e,widthFn:d,bankFn:f,radialSegs:p=1,mode:m=`radial`}=t,h=e.length,g=p+1;for(let t=0;t<h;t++){let i=t/(h-1),a=e[t];t===0?o.subVectors(e[1],e[0]).normalize():t===h-1?o.subVectors(e[h-1],e[h-2]).normalize():o.subVectors(e[t+1],e[t-1]).normalize(),m===`radial`?(u.set(a.x,a.y*.25,a.z),u.lengthSq()<.01?u.set(1,0,0):u.normalize(),c.crossVectors(o,u),c.lengthSq()<.01&&c.crossVectors(o,l),c.normalize(),s.crossVectors(c,o).normalize()):m===`up`?(c.crossVectors(o,l),c.lengthSq()<.01?c.set(1,0,0):c.normalize(),s.crossVectors(c,o).normalize()):(c.crossVectors(o,l),c.lengthSq()<.01?c.set(1,0,0):c.normalize(),s.copy(l));let _=f?f(i):0,v=Math.cos(_),y=Math.sin(_),b=c.x*v+s.x*y,x=c.y*v+s.y*y,S=c.z*v+s.z*y,C=d(i);for(let e=0;e<g;e++){let t=e/p,o=(t-.5)*C;n.push(a.x+b*o,a.y+x*o,a.z+S*o),r.push(i,t)}}for(let e=0;e<h-1;e++)for(let t=0;t<p;t++){let n=a+e*g+t,r=a+(e+1)*g+t,o=a+(e+1)*g+(t+1),s=a+e*g+(t+1);i.push(n,r,s,r,o,s)}a+=h*g}let d=new t.BufferGeometry;return d.setAttribute(`position`,new t.Float32BufferAttribute(n,3)),d.setAttribute(`uv`,new t.Float32BufferAttribute(r,2)),d.setIndex(i),d.computeVertexNormals(),d}function p(){let e=new Uint8Array(65536),n=Math.PI*2,r=(e,t,n)=>Math.sin(e)*Math.cos(t)+Math.sin(t)*Math.cos(n)+Math.sin(n)*Math.cos(e);for(let t=0;t<128;t++){let i=t/128*n;for(let a=0;a<128;a++){let o=a/128*n,s=Math.sin(o+i)*.85,c=r(o,i,s),l=r(o*2+1.7,i*2+2.9,s*2+4.1),u=(.66*c+.34*l)*.44,d=Math.max(0,Math.min(255,Math.round((u*.5+.5)*255))),f=Math.abs(r(o*2,i*2,Math.cos(o-i)*1.15))*.66,p=Math.max(0,Math.min(255,Math.round(Math.min(1,f)*255))),m=r(o+.7,i*2+1.3,Math.cos(o*2)),h=r(o*2+2.4,i*4+.8,Math.sin(i*2)),g=(.66*m+.34*h)*.44,_=Math.max(0,Math.min(255,Math.round((g*.5+.5)*255))),v=(t*128+a)*4;e[v]=d,e[v+1]=p,e[v+2]=_,e[v+3]=255}}let i=new t.DataTexture(e,128,128,t.RGBAFormat);return i.wrapS=t.RepeatWrapping,i.wrapT=t.RepeatWrapping,i.minFilter=t.LinearFilter,i.magFilter=t.LinearFilter,i.generateMipmaps=!1,i.needsUpdate=!0,i}function m(){let e=()=>{if(typeof document<`u`&&typeof document.createElement==`function`){let e=document.createElement(`canvas`);return e.width=512,e.height=512,e}return typeof OffscreenCanvas<`u`?new OffscreenCanvas(512,512):null},n=e();if(!n){let e=new Uint8Array(16384);for(let t=0;t<64;t++)for(let n=0;n<64;n++){let r=n/64*2-1,i=t/64*2-1,a=Math.max(0,1-Math.hypot(r,i)),o=(t*64+n)*4;e[o]=Math.round(a*220),e[o+1]=Math.round(a*a*255),e[o+2]=Math.round(a*a*a*255),e[o+3]=255}let n=new t.DataTexture(e,64,64,t.RGBAFormat);return n.minFilter=t.LinearFilter,n.magFilter=t.LinearFilter,n.needsUpdate=!0,n}let r=133791,i=()=>((r=r*16807%0x7fffffff)-1)/0x7ffffffe,a=e(),o=e(),s={willReadFrequently:!0},c=n.getContext(`2d`,s),l=a.getContext(`2d`,s),u=o.getContext(`2d`,s),d=(e,t,n,r,i)=>{if(t.length<2)return;let a=t.length,o=new Float32Array(a),s=new Float32Array(a),c=new Float32Array(a),l=new Float32Array(a);for(let e=0;e<a;e++){let i=e/(a-1),u=(n*(1-i)**1.45+r*i)*.5,d,f;e===0?(d=t[1].x-t[0].x,f=t[1].y-t[0].y):e===a-1?(d=t[a-1].x-t[a-2].x,f=t[a-1].y-t[a-2].y):(d=t[e+1].x-t[e-1].x,f=t[e+1].y-t[e-1].y);let p=Math.hypot(d,f)||1,m=-f/p,h=d/p;o[e]=t[e].x+m*u,s[e]=t[e].y+h*u,c[e]=t[e].x-m*u,l[e]=t[e].y-h*u}e.fillStyle=i,e.beginPath(),e.moveTo(o[0],s[0]);for(let t=1;t<a;t++)e.lineTo(o[t],s[t]);e.lineTo(t[a-1].x,t[a-1].y);for(let t=a-2;t>=0;t--)e.lineTo(c[t],l[t]);e.closePath(),e.fill()},f=(e,t,n,r,a,o)=>{let s=[{x:e,y:t,ang:n}],c=e,l=t,u=n,d=r/a;for(let e=1;e<=a;e++){let t=e/a;u+=(i()-.5)*o*(1.15-t*.45);let n=d*(.72+i()*.56);c+=Math.cos(u)*n,l+=Math.sin(u)*n,s.push({x:c,y:l,ang:u})}return s},p=c.createRadialGradient(256,256,4,256,256,220);p.addColorStop(0,`rgba(255,255,255,0.96)`),p.addColorStop(.16,`rgba(255,255,255,0.78)`),p.addColorStop(.42,`rgba(255,255,255,0.34)`),p.addColorStop(.76,`rgba(255,255,255,0.08)`),p.addColorStop(1,`rgba(255,255,255,0.00)`),c.fillStyle=p,c.fillRect(0,0,512,512);for(let e=0;e<40;e++){let t=e/40*Math.PI*2+(i()-.5)*.14,n=85+i()*140,r=.024+i()*.052,a=c.createLinearGradient(256,256,256+Math.cos(t)*n,256+Math.sin(t)*n);a.addColorStop(0,`rgba(255,255,255,0.52)`),a.addColorStop(.5,`rgba(255,255,255,0.18)`),a.addColorStop(1,`rgba(255,255,255,0.00)`),c.fillStyle=a,c.beginPath(),c.moveTo(256,256),c.lineTo(256+Math.cos(t-r)*n,256+Math.sin(t-r)*n),c.lineTo(256+Math.cos(t+r)*n,256+Math.sin(t+r)*n),c.closePath(),c.fill()}let m=[];for(let e=0;e<22;e++){let t=e%3==0||i()>.58,n=e/22*Math.PI*2+(i()-.5)*.13,r=i()*5,a=256+Math.cos(n)*r,o=256+Math.sin(n)*r,s=t?145+i()*98:72+i()*82,p=t?9+Math.floor(i()*5):6+Math.floor(i()*4),h=t?3.5+i()*1.9:2+i()*1.3,g=f(a,o,n,s,p,.4);m.push({pts:g,ang:n,baseW:h,isHero:t}),d(c,g,h*3.8,.8,`rgba(255,255,255,0.38)`),d(c,g,h*2.1,.5,`rgba(255,255,255,0.75)`),d(l,g,h,0,`#ffffff`),d(u,g,h*.45,0,`#ffffff`);let _=t?2+Math.floor(i()*3):1+Math.floor(i()*2);for(let e=0;e<_;e++){let e=1+Math.floor(i()*Math.max(1,g.length-3)),t=g[e],r=e/(g.length-1),a=i()>.5?1:-1,o=(t.ang||n)+a*(.32+i()*.5),s=(28+i()*64)*(1.05-r*.45),p=Math.max(1,h*(1-r*.65)*(.42+i()*.25)),m=f(t.x,t.y,o,s,4+Math.floor(i()*3),.46);if(d(c,m,p*2.8,.4,`rgba(255,255,255,0.50)`),d(l,m,p,0,`#ffffff`),d(u,m,p*.44,0,`#ffffff`),i()>.42&&m.length>2){let e=m[1+Math.floor(i()*(m.length-2))],t=(e.ang||o)+(i()>.5?1:-1)*(.36+i()*.44),n=f(e.x,e.y,t,14+i()*26,3,.42);d(l,n,Math.max(.75,p*.52),0,`rgba(255,255,255,0.88)`),d(u,n,Math.max(.45,p*.25),0,`rgba(255,255,255,0.82)`)}}}for(let e=0;e<m.length;e++){let t=m[e].pts,n=m[(e+1)%m.length].pts;if(t.length>2&&n.length>2&&i()>.24){let e=t[1+Math.floor(i()*Math.min(2,t.length-2))],r=n[1+Math.floor(i()*Math.min(2,n.length-2))],a=[e,{x:(e.x+r.x)*.5+(i()-.5)*9,y:(e.y+r.y)*.5+(i()-.5)*9},r],o=1+i()*1;d(c,a,o*2.5,o*2,`rgba(255,255,255,0.55)`),d(l,a,o,o*.72,`rgba(255,255,255,0.92)`),d(u,a,o*.42,o*.35,`rgba(255,255,255,0.85)`)}if(t.length>4&&n.length>4&&i()>.56){let e=t[2+Math.floor(i()*Math.min(2,t.length-3))],r=n[2+Math.floor(i()*Math.min(2,n.length-3))],a=[e,{x:(e.x+r.x)*.5+(i()-.5)*12,y:(e.y+r.y)*.5+(i()-.5)*12},r],o=.75+i()*.75;d(l,a,o,o*.65,`rgba(255,255,255,0.78)`),d(u,a,o*.4,o*.3,`rgba(255,255,255,0.72)`)}}let h=(e,t,n,r)=>{e.fillStyle=r,e.beginPath();for(let r=0;r<n;r++){let a=r/n*Math.PI*2,o=+t*(.58+i()*.52),s=256+Math.cos(a)*o,c=256+Math.sin(a)*o;r===0?e.moveTo(s,c):e.lineTo(s,c)}e.closePath(),e.fill()};h(l,28,18,`rgba(255,255,255,0.48)`),h(l,21,16,`rgba(255,255,255,0.95)`),h(u,19,16,`rgba(255,255,255,0.58)`),h(u,13,14,`rgba(255,255,255,0.98)`);for(let e=0;e<14;e++){let t=e/14*Math.PI*2+(i()-.5)*.25,n=9+i()*14,r=256+Math.cos(t)*n,a=256+Math.sin(t)*n,o=2.6+i()*4.2,s=3+Math.floor(i()*3);l.fillStyle=`rgba(0,0,0,0.82)`,u.fillStyle=`rgba(0,0,0,0.92)`,l.beginPath(),u.beginPath();for(let e=0;e<s;e++){let n=t+e/s*Math.PI*2+i()*.5,c=o*(.65+i()*.55),d=r+Math.cos(n)*c,f=a+Math.sin(n)*c;e===0?(l.moveTo(d,f),u.moveTo(d,f)):(l.lineTo(d,f),u.lineTo(d,f))}l.closePath(),l.fill(),u.closePath(),u.fill()}for(let e=0;e<8;e++){let t=e/8*Math.PI+(i()-.5)*.3,n=18+i()*18,r=18+i()*18,a={x:256-Math.cos(t)*n,y:256-Math.sin(t)*n},o={x:256+(i()-.5)*7,y:256+(i()-.5)*7},s={x:256+Math.cos(t)*r,y:256+Math.sin(t)*r};d(l,[a,o,s],1.7,1.1,`#ffffff`),d(u,[a,o,s],.9,.6,`#ffffff`)}let g=c.getImageData(0,0,512,512).data,_=l.getImageData(0,0,512,512).data,v=u.getImageData(0,0,512,512).data,y=new Uint8Array(g.length);for(let e=0,t=g.length;e<t;e+=4)y[e]=g[e+3],y[e+1]=_[e+3],y[e+2]=v[e+3],y[e+3]=255;let b=new t.DataTexture(y,512,512,t.RGBAFormat);return b.flipY=!0,b.wrapS=t.ClampToEdgeWrapping,b.wrapT=t.ClampToEdgeWrapping,b.generateMipmaps=!0,b.minFilter=t.LinearMipmapLinearFilter,b.magFilter=t.LinearFilter,b.anisotropy=4,b.needsUpdate=!0,b}var h=class e{constructor(n={}){this.duration=n.duration||u.duration,this.quality=n.quality||`high`,this.progress=0,this._playing=!0,this.seed=n.seed||9127,this.params=Object.assign({scale:1,speed:1,billow:1.22,rim:1.22,particles:1,vibrance:1.2,colCore:`#fff199`,colFire:`#ff5a14`,colMagenta:`#e43bff`,colCyan:`#12f5e6`,colVoid:`#24053a`,colShadow:`#1d1656`},n),this.group=new t.Group,this.group.name=`ColorfulBigExplosionVFX`,this._mat4=new t.Matrix4,this._pos=new t.Vector3,this._quat=new t.Quaternion,this._scale=new t.Vector3,this._euler=new t.Euler,this._disposables=[],this._shared=e._acquireShared(this.quality),this.sharedUniforms={uTime:{value:0},uProgress:{value:0},uBillow:{value:this.params.billow},uRim:{value:this.params.rim},uVibrance:{value:this.params.vibrance},uNoiseTex:{value:this._shared.noiseTex},uColCore:{value:new t.Color(this.params.colCore)},uColFire:{value:new t.Color(this.params.colFire)},uColMagenta:{value:new t.Color(this.params.colMagenta)},uColCyan:{value:new t.Color(this.params.colCyan)},uColVoid:{value:new t.Color(this.params.colVoid)},uColShadow:{value:new t.Color(this.params.colShadow)}},this._rand=d(this.seed),this._buildAllLayers(),this.setProgress(0)}static _acquireShared(n){if(!e._shared){let r=n===`low`?8:n===`medium`?9:10,i=n===`low`?6:7,a=n===`low`?6:8,o=n===`low`?5:6,s=d(9127),c=[],l=e=>(c.push(e),e),u=l(new t.SphereGeometry(1,r,i)),h=l(new t.SphereGeometry(1,a,o)),g=l(p()),_=l(m()),v=new t.Vector3(-5.6,6.2,-.5),y=new t.Vector3(0,.14,0),b=new t.Vector3().subVectors(y,v).normalize(),x=new t.Vector3().crossVectors(b,new t.Vector3(0,1,0)).normalize(),S=new t.Vector3().crossVectors(x,b).normalize(),C=[];for(let e=0;e<3;e++){let n=[];for(let r=0;r<28;r++){let i=r/27,a=new t.Vector3().lerpVectors(v,y,i),o=e===2?.015:(.04+.17*Math.sin(i*Math.PI))*(1-i*.62),s=i*Math.PI*6.2+Math.PI*2/3*e;a.addScaledVector(x,Math.cos(s)*o),a.addScaledVector(S,Math.sin(s)*o),n.push(a)}C.push({points:n,widthFn:t=>e===2?.04+.07*t:.045+.12*Math.sin(t*Math.PI),bankFn:t=>t*3+e*1.2,radialSegs:1,mode:`radial`})}let w=l(f(C)),T=l(new t.CircleGeometry(5.7,28));T.rotateX(-Math.PI/2);let E=l(new t.RingGeometry(.76,1,36,1));E.rotateX(-Math.PI/2),E.setAttribute(`aRingIdx`,new t.InstancedBufferAttribute(new Float32Array([0,1,2]),1));let D=l(new t.SphereGeometry(1.48,20,10,0,Math.PI*2,0,Math.PI*.54)),O=l(new t.RingGeometry(.98,2.05,40,1)),k=[];for(let e=0;e<15;e++){let t=e/15*Math.PI*2+(s()-.5)*.18,n=1.16+s()*.52,r=.54+s()*.48;k.push([Math.cos(t)*n,r,Math.sin(t)*n,.58+s()*.26,t,.005+s()*.025,.76+s()*.05,3+e*3.7])}for(let e=0;e<14;e++){let t=e/14*Math.PI*2+.22+(s()-.5)*.18,n=.84+s()*.5,r=1.24+s()*.54;k.push([Math.cos(t)*n,r,Math.sin(t)*n,.6+s()*.26,t,.015+s()*.025,.77+s()*.05,65+e*4.1])}for(let e=0;e<11;e++){let t=e/11*Math.PI*2+(s()-.5)*.22,n=e<3?.2+s()*.24:.54+s()*.38,r=e<3?2.12+s()*.26:1.82+s()*.36;k.push([Math.cos(t)*n,r,Math.sin(t)*n,.56+s()*.24,t,.025+s()*.025,.78+s()*.04,130+e*4.9])}let A=l(h.clone()),j=new Float32Array(64),M=new Float32Array(64),N=new Float32Array(16);for(let e=0;e<16;e++){let t=e/16*Math.PI*2+(s()-.5)*.36,n=1.02+s()*.44,r=2.15+s()*.95,i=.14+s()*.32,a=.34+s()*.36,o=.24+s()*.3,c=s()*.06,l=.64+s()*.14;j[e*4]=t,j[e*4+1]=n,j[e*4+2]=r,j[e*4+3]=i,M[e*4]=a,M[e*4+1]=o,M[e*4+2]=c,M[e*4+3]=l,N[e]=200+e*7.3}A.setAttribute(`aPlumeA`,new t.InstancedBufferAttribute(j,4)),A.setAttribute(`aPlumeB`,new t.InstancedBufferAttribute(M,4)),A.setAttribute(`aSeed`,new t.InstancedBufferAttribute(N,1));let P=[];for(let e=0;e<10;e++){let n=e/10*Math.PI*2,r=[];for(let i=0;i<=10;i++){let a=i/10,o=n+a*(.85+e%3*.2)+(s()-.5)*.14,c=1.65+Math.sin(a*Math.PI)*(.68+e%2*.25)+(s()-.5)*.18,l=.28+Math.sin(a*Math.PI)*(2.15+e%3*.3)+(s()-.5)*.16;r.push(new t.Vector3(Math.cos(o)*c,Math.max(.12,l),Math.sin(o)*c))}P.push({points:r,widthFn:e=>.018+.052*Math.sin(e*Math.PI),bankFn:()=>e*.5,radialSegs:1,mode:`radial`})}let F=l(f(P)),I=[];for(let e=0;e<12;e++){let n=e/12*Math.PI*2+.12,r=[],i=e%2==0;for(let a=0;a<=16;a++){let o=a/16,s=n+o*(1.32+e%3*.14),c=(i?2.45:3.18)+Math.sin(o*Math.PI)*(i?.65:.78),l=(i?2.15:.95)+Math.sin(o*Math.PI)*(i?2.05:1.65);r.push(new t.Vector3(Math.cos(s)*c,l,Math.sin(s)*c))}I.push({points:r,widthFn:e=>.02+.44*Math.sin(e*Math.PI)**1.3,bankFn:e=>.35+e*.65,radialSegs:1,mode:`radial`})}let L=l(f(I)),R=[];for(let e=0;e<5;e++){let n=e/5*Math.PI*2+.35+(s()-.5)*.32,r=[],i=3.15+e%3*.45,a=.52+e%2*.35;for(let o=0;o<=14;o++){let s=o/14,c=n+Math.sin(s*Math.PI*1.65+e)*.58+s*.52,l=a+s*1.35+Math.sin(s*Math.PI*2+e*1.3)*.3,u=.08+s*i;r.push(new t.Vector3(Math.cos(c)*l,u,Math.sin(c)*l))}R.push({points:r,widthFn:e=>.46+Math.sin(e*Math.PI)*.82,bankFn:t=>e*.6+t*.8,radialSegs:1,mode:`radial`})}let z=l(f(R)),B=[],ee=[{tiltX:.42,tiltZ:.25,rad:1.05,yOff:.05,az0:0},{tiltX:-.52,tiltZ:.48,rad:1.18,yOff:.28,az0:2.1},{tiltX:.26,tiltZ:-.58,rad:.94,yOff:-.15,az0:4.2}],V=new t.Vector3,te=new t.Euler;for(let e of ee){te.set(e.tiltX,0,e.tiltZ);let t=[];for(let n=0;n<=12;n++){let r=n/12,i=e.az0+r*Math.PI*1.45;V.set(Math.cos(i)*e.rad,0,Math.sin(i)*e.rad).applyEuler(te),V.y+=e.yOff,t.push(V.clone())}B.push({points:t,widthFn:e=>.02+.11*Math.sin(e*Math.PI),bankFn:()=>.2,radialSegs:1,mode:`flat`})}let ne=l(f(B)),H=l(new t.CylinderGeometry(.007,.024,1,3,1,!0));H.translate(0,.5,0),H.rotateX(Math.PI/2);let U=new Float32Array(408),W=new Float32Array(408);for(let e=0;e<102;e++){let t=e/64*Math.PI*2+(s()-.5)*.22,n=.04+s()**1.25*1.28,r=Math.cos(t)*Math.cos(n),i=Math.sin(n),a=Math.sin(t)*Math.cos(n),o=1/(Math.hypot(r,i,a)||1);U[e*4]=r*o,U[e*4+1]=i*o,U[e*4+2]=a*o,U[e*4+3]=.95+s()*1.25,W[e*4]=2.4+s()*2.3,W[e*4+1]=s()*.06,W[e*4+2]=e%4}H.setAttribute(`aRayDir`,new t.InstancedBufferAttribute(U,4)),H.setAttribute(`aRayMeta`,new t.InstancedBufferAttribute(W,4));let G=l(new t.CylinderGeometry(.01,.028,.54,3,1,!0));G.rotateX(Math.PI/2);let K=new Float32Array(704),q=new Float32Array(704);for(let e=0;e<176;e++){let t=s()*Math.PI*2,n=.16+s()*1.08,r=3+s()*4.2;K[e*4]=Math.cos(t)*Math.cos(n)*r,K[e*4+1]=Math.sin(n)*r+1.3,K[e*4+2]=Math.sin(t)*Math.cos(n)*r,K[e*4+3]=.62+s()*1.05,q[e*4]=s()*.12,q[e*4+1]=.32+s()*.28,q[e*4+2]=e%4}G.setAttribute(`aVel`,new t.InstancedBufferAttribute(K,4)),G.setAttribute(`aMeta`,new t.InstancedBufferAttribute(q,4));let J=l(new t.OctahedronGeometry(.065,0)),Y=new Float32Array(460),X=new Float32Array(460),Z=new Float32Array(460);for(let e=0;e<115;e++){let t=s()*Math.PI*2,n=.22+s()*.96,r=2.6+s()*3.8;Y[e*4]=Math.cos(t)*Math.cos(n)*r,Y[e*4+1]=Math.sin(n)*r+1.5,Y[e*4+2]=Math.sin(t)*Math.cos(n)*r,Y[e*4+3]=(s()-.5)*14,X[e*4]=.5+s()*1.2,X[e*4+1]=.35+s()*.8,X[e*4+2]=.9+s()*1.5,X[e*4+3]=(s()-.5)*14,Z[e*4]=s()*.08,Z[e*4+1]=.28+s()*.18,Z[e*4+2]=e%4}J.setAttribute(`aVel`,new t.InstancedBufferAttribute(Y,4)),J.setAttribute(`aDebScale`,new t.InstancedBufferAttribute(X,4)),J.setAttribute(`aMeta`,new t.InstancedBufferAttribute(Z,4));let re=[];for(let e=0;e<8;e++){let n=e/8*Math.PI*2+.2,r=[];for(let e=0;e<=12;e++){let i=e/12,a=n+i*1.25,o=1.55+i*1.15;r.push(new t.Vector3(Math.cos(a)*o,.08+Math.sin(i*Math.PI)*.28,Math.sin(a)*o))}re.push({points:r,widthFn:e=>.045+.12*Math.sin(e*Math.PI),bankFn:()=>.45,radialSegs:1,mode:`flat`})}let ie=l(f(re)),Q=2.6,$=l(new t.BufferGeometry);$.setAttribute(`position`,new t.Float32BufferAttribute([-2.6,-2.6,0,Q,-2.6,0,Q,Q,0,-2.6,-2.6,0,Q,Q,0,-2.6,Q,0,0,-2.6,-2.6,0,-2.6,Q,0,Q,Q,0,-2.6,-2.6,0,Q,Q,0,Q,-2.6,-2.6,0,-2.6,Q,0,-2.6,Q,0,Q,-2.6,0,-2.6,Q,0,Q,-2.6,0,Q],3)),$.setAttribute(`uv`,new t.Float32BufferAttribute([0,0,1,0,1,1,0,0,1,1,0,1,0,0,1,0,1,1,0,0,1,1,0,1,0,0,1,0,1,1,0,0,1,1,0,1],2)),e._shared={unitSphere:u,lowSphere:h,noiseTex:g,crackTex:_,helixGeo:w,groundGeo:T,ringGeo:E,pillarGeo:D,accGeo:O,cloudDefs:k,basePlumeGeo:A,lightningGeo:F,crownGeo:L,auroraGeo:z,orbitalGeo:ne,rayGeo:H,rayBaseCount:64,rayMaxCount:102,streakGeo:G,streakBaseCount:110,streakMaxCount:176,debrisGeo:J,debrisBaseCount:72,debrisMaxCount:115,windArcsGeo:ie,flareGeo:$,disposables:c}}return e._shared}_track(e){return this._disposables.push(e),e}_additiveOpts(){return{transparent:!0,depthWrite:!1,blending:t.CustomBlending,blendEquation:t.AddEquation,blendSrc:t.SrcAlphaFactor,blendDst:t.OneFactor,blendEquationAlpha:t.AddEquation,blendSrcAlpha:t.ZeroFactor,blendDstAlpha:t.OneFactor}}_noiseGLSL(){return`
      float gyroid(vec3 p) { return dot(sin(p), cos(p.yzx)); }
      float fbm3Fast(vec3 p) {
        float f = 0.66 * gyroid(p);
        p = p * 2.06 + vec3(1.7, 2.9, 4.1);
        f += 0.34 * gyroid(p);
        return f * 0.44;
      }
      float ridgeFbm(vec3 p) {
        float g1 = 1.0 - abs(gyroid(p)) * 0.65;
        float g2 = 1.0 - abs(gyroid(p * 2.1 + vec3(2.1, 3.7, 1.3))) * 0.65;
        return (g1 * 0.65 + g2 * 0.35) - 0.55;
      }
      vec3 applyVibrance(vec3 c, float v) {
        float lum = dot(c, vec3(0.299, 0.587, 0.114));
        return mix(vec3(lum), c, v);
      }
    `}_buildAllLayers(){this._buildLayer1_ProjectileHead(),this._buildLayer2_ProjectileHelix(),this._buildLayer3_GroundCraterMagmaMandala(),this._buildLayer4_TripleShockRings(),this._buildLayer5_ToweringPlasmaPillar(),this._buildLayer6_VoidCoreAndAccretion(),this._buildLayer7_MoltenCoreBillows(),this._buildLayer8_PrismaticCumulusDome(),this._buildLayer9_TurbulentBasePlumes(),this._buildLayer10_BranchingPlasmaLightning(),this._buildLayer11_360CrownRibbons(),this._buildLayer13_TallSCurveAuroraVeils(),this._buildLayer14_FiveOrbitalSlashRings(),this._buildLayer15_BurstReleaseSpeedRays(),this._buildLayer16_VelocityFireStreaks(),this._buildLayer17_GlowingDebrisShards(),this._buildLayer19_GroundWindArcs(),this._buildLayer21_SupernovaCrossFlare()}_createSorterState(e,n,r,i,a={}){let o=new Int32Array(n),s=new Int32Array(n),c=new Float32Array(n),l=new Float32Array(n),u=new Float32Array(n),d=new Float32Array(n),f=new Float32Array(n),p=new Float32Array(n),m=new Float32Array(n),h=new Float32Array(n),g=new Float32Array(n),_=new Float32Array(n),v=new Float32Array(n),y=new Float32Array(r),b=e.geometry.getAttribute(`aSeed`),x=new t.Vector3,S=new t.Vector3,C=new t.Matrix4,w=new t.Matrix4,T=new Float32Array(n),E=new Float32Array(n),D=new Float32Array(n),O=[0,.5,-.5,0,0,1,-1,0,0,.707107,-.707107,.707107,-.707107],k=[0,0,0,.5,-.5,0,0,1,-1,.707107,.707107,-.707107,-.707107],A=(e,t,n,r,i,a,o)=>{if(o===0)return!1;for(let s=0;s<13;s++){let c=e+O[s]*n,l=t+k[s]*n,u=!1;for(let e=0;e<o;e++){let t=c-r[e],n=l-i[e];if(t*t+n*n<a[e]){u=!0;break}}if(!u)return!1}return!0},j={px:l,py:u,pz:d,rx:f,ry:p,rz:m,sx:h,sy:g,sz:_,lives:v,activeCount:0,opaqueCull:!1,occluderMesh:a.occluderMesh||null,occUx:T,occUy:E,occR2:D,occCount:0,dirty:!0,lastCx:1e9,lastCy:1e9,lastCz:1e9,lastVx:1e9,lastVy:1e9,lastVz:1e9},M=(t,r=!1)=>{let a=0,O=3.5,k=10,M=!1;t&&(e.updateWorldMatrix(!0,!1),x.copy(t.position).applyMatrix4(C.copy(e.matrixWorld).invert()),a=x.x,O=x.y,k=x.z,M=!!(t.isPerspectiveCamera&&t.matrixWorldInverse));let N=(a-j.lastCx)*(a-j.lastCx)+(O-j.lastCy)*(O-j.lastCy)+(k-j.lastCz)*(k-j.lastCz),P=0;if(M){let e=t.matrixWorldInverse.elements;P=(e[2]-j.lastVx)*(e[2]-j.lastVx)+(e[6]-j.lastVy)*(e[6]-j.lastVy)+(e[10]-j.lastVz)*(e[10]-j.lastVz)}if(!r&&!j.dirty&&N<4e-4&&P<1e-4)return;if(j.dirty=!1,j.lastCx=a,j.lastCy=O,j.lastCz=k,M){let e=t.matrixWorldInverse.elements;j.lastVx=e[2],j.lastVy=e[6],j.lastVz=e[10]}let F=0;for(let e=0;e<n;e++){if(v[e]<=5e-4||v[e]>=.9995)continue;o[F]=e;let t=l[e]-a,n=u[e]-O,r=d[e]-k;c[e]=t*t+n*n+r*r,F++}if(j.occCount=0,F===0){j.activeCount=0,e.count=0;return}for(let e=1;e<F;e++){let t=o[e],n=c[t],r=e-1;for(;r>=0&&c[o[r]]<n;)o[r+1]=o[r],r--;o[r+1]=t}let I=F,L=o,R=j.occluderMesh&&j.occluderMesh.visible?j.occluderMesh._sortState:null,z=j.opaqueCull&&M,B=!!(R&&R.opaqueCull&&R.occCount>0&&M);if(z||B){w.multiplyMatrices(t.matrixWorldInverse,e.matrixWorld);let n=w.elements,r=Math.hypot(n[0],n[1],n[2]),i=Math.hypot(n[4],n[5],n[6]),a=Math.hypot(n[8],n[9],n[10]),c=Math.min(r,i,a),f=Math.max(r,i,a),p=this.params.billow,m=.84*Math.max(.45,1-.24*p)*c,v=(1+.24*p)*f;if(z){let e=0,t=0;for(let n=F-1;n>=0;n--){let r=o[n];S.set(l[r],u[r],d[r]).applyMatrix4(w);let i=-S.z,a=Math.max(h[r],g[r],_[r])*v;if(i<=a+.15){s[t++]=r;continue}let c=S.x/i,f=S.y/i,p=a/Math.sqrt(i*i-a*a);if(A(c,f,p,T,E,D,e))continue;s[t++]=r;let y=Math.min(h[r],g[r],_[r])*m/i;T[e]=c,E[e]=f,D[e]=y*y,e++}j.occCount=e;for(let e=0,n=t-1;e<n;e++,n--){let t=s[e];s[e]=s[n],s[n]=t}I=t,L=s}else if(B){let e=0;for(let t=0;t<F;t++){let n=o[t];S.set(l[n],u[n],d[n]).applyMatrix4(w);let r=-S.z,i=Math.max(h[n],g[n],_[n])*v;if(r<=i+.15){s[e++]=n;continue}let a=S.x/r,c=S.y/r,f=i/Math.sqrt(r*r-i*i);A(a,c,f,R.occUx,R.occUy,R.occR2,R.occCount)||(s[e++]=n)}I=e,L=s}}if(j.activeCount=I,e.count=I,I===0)return;let ee=i.array,V=b.array;for(let t=0;t<I;t++){let n=L[t];this._pos.set(l[n],u[n],d[n]),this._euler.set(f[n],p[n],m[n]),this._quat.setFromEuler(this._euler),this._scale.set(h[n],g[n],_[n]),this._mat4.compose(this._pos,this._quat,this._scale),e.setMatrixAt(t,this._mat4),ee[t]=v[n],V[t]=y[n]}e.instanceMatrix.needsUpdate=!0,i.needsUpdate=!0,b.needsUpdate=!0};e._sortState=j,e._applySort=M,e.frustumCulled=!1,e.onBeforeRender=(e,t,n)=>{n&&(this._lastCamera=n,j.occluderMesh&&j.occluderMesh.visible&&j.occluderMesh._applySort&&j.occluderMesh._applySort(n),M(n))}}_buildLayer1_ProjectileHead(){let e=this._track(new t.ShaderMaterial({uniforms:{uColCore:this.sharedUniforms.uColCore,uColFire:this.sharedUniforms.uColFire,uColCyan:this.sharedUniforms.uColCyan,uAlpha:{value:1}},vertexShader:`varying vec3 vNormalV; varying vec3 vViewDir; varying float vLocalZ; void main(){ vLocalZ=position.z; vec4 mv=modelViewMatrix*vec4(position,1.0); vNormalV=normalize(normalMatrix*normal); vViewDir=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,fragmentShader:`
        uniform vec3 uColCore; uniform vec3 uColFire; uniform vec3 uColCyan; uniform float uAlpha;
        varying vec3 vNormalV; varying vec3 vViewDir; varying float vLocalZ;
        void main() {
          float ndv = clamp(dot(normalize(vNormalV), normalize(vViewDir)), 0.0, 1.0);
          float rim = pow(max(1.0 - ndv, 0.0001), 1.6);
          vec3 col = mix(uColCore * 1.48, uColFire * 1.3, smoothstep(0.18, 0.72, rim));
          col = mix(col, uColCyan * 1.25, smoothstep(0.4, 1.0, -vLocalZ) * 0.6);
          gl_FragColor = vec4(col, uAlpha);
        }
      `,transparent:!0,depthWrite:!1,side:t.FrontSide}));this.projectileHead=new t.Mesh(this._shared.lowSphere,e),this.group.add(this.projectileHead)}_buildLayer2_ProjectileHelix(){this._helixUniforms={uHead:{value:0},uTail:{value:0},uAlpha:{value:1},uColCore:this.sharedUniforms.uColCore,uColFire:this.sharedUniforms.uColFire,uColCyan:this.sharedUniforms.uColCyan,uColMagenta:this.sharedUniforms.uColMagenta};let e=this._track(new t.ShaderMaterial(Object.assign({uniforms:this._helixUniforms,vertexShader:`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        uniform float uHead; uniform float uTail; uniform float uAlpha;
        uniform vec3 uColCore; uniform vec3 uColFire; uniform vec3 uColCyan; uniform vec3 uColMagenta;
        varying vec2 vUv;
        void main() {
          float span = max(uHead - uTail, 0.001), localT = (vUv.x - uTail) / span;
          if (localT < 0.0 || localT > 1.0) discard;
          float edge = 1.0 - abs(vUv.y - 0.5) * 2.0;
          float fade = smoothstep(0.0, 0.3, edge) * smoothstep(0.0, 0.28, localT) * smoothstep(1.0, 0.88, localT);
          vec3 col = mix(uColCyan * 1.15, uColMagenta * 1.2, smoothstep(0.05, 0.35, localT));
          col = mix(col, uColFire * 1.3, smoothstep(0.32, 0.68, localT));
          col = mix(col, uColCore * 1.5, smoothstep(0.65, 0.98, localT) * edge);
          gl_FragColor = vec4(col, fade * uAlpha);
        }
      `,side:t.DoubleSide},this._additiveOpts())));this.helixMesh=new t.Mesh(this._shared.helixGeo,e),this.group.add(this.helixMesh)}_buildLayer3_GroundCraterMagmaMandala(){this._groundUniforms={uCrackTex:{value:this._shared.crackTex},uIntensity:{value:0},uExpand:{value:0},uCool:{value:0},uTime:this.sharedUniforms.uTime,uColCore:this.sharedUniforms.uColCore,uColFire:this.sharedUniforms.uColFire,uColMagenta:this.sharedUniforms.uColMagenta,uColCyan:this.sharedUniforms.uColCyan,uColShadow:this.sharedUniforms.uColShadow};let e=this._track(new t.ShaderMaterial({uniforms:this._groundUniforms,vertexShader:`
        varying vec2 vUv; varying vec2 vCentered;
        void main() {
          vUv = uv;
          vCentered = uv * 2.0 - 1.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        uniform sampler2D uCrackTex;
        uniform float uIntensity;
        uniform float uExpand;
        uniform float uCool;
        uniform float uTime;
        uniform vec3 uColCore;
        uniform vec3 uColFire;
        uniform vec3 uColMagenta;
        uniform vec3 uColCyan;
        uniform vec3 uColShadow;
        varying vec2 vUv; varying vec2 vCentered;

        void main() {
          vec3 data = texture2D(uCrackTex, vUv).rgb;
          float scorch = data.r;
          float crack  = data.g;
          float spine  = data.b;
          if (scorch * 0.72 + crack * 0.98 < 0.012) discard;

          float r2 = dot(vCentered, vCentered);
          float invR = inversesqrt(max(r2, 1e-6));
          float r = r2 * invR;
          vec2 dir = vCentered * invR;

          float ripMask = 1.0;
          if (uExpand < 0.995) {
            float ang = atan(vCentered.y, vCentered.x + 1e-6);
            float ripJitter = sin(ang * 7.0) * 0.045 + cos(ang * 13.0) * 0.025;
            ripMask = smoothstep(uExpand + 0.06 + ripJitter, max(0.0, uExpand - 0.10 + ripJitter), r);
            scorch *= ripMask;
            crack  *= ripMask;
            spine  *= ripMask;
          }

          float localCool = clamp(uCool * 1.08 + smoothstep(0.10, 0.85, r) * 0.55 * uCool, 0.0, 1.0);
          float phi = r * 5.2 - uTime * 0.45;
          float sinAngPhi = dir.y * cos(phi) + dir.x * sin(phi);
          float huePhase = 0.5 + 0.5 * sinAngPhi * smoothstep(0.03, 0.22, r);
          vec3 arcaneTint = mix(uColMagenta * 1.20, uColCyan * 1.24, smoothstep(0.22, 0.78, huePhase));

          vec3 charredBed = mix(vec3(0.020, 0.015, 0.032), uColShadow * 0.28, scorch * 0.65);
          vec3 crackFill = mix(uColFire * 1.32, arcaneTint, clamp(localCool * 0.72 + smoothstep(0.16, 0.78, r) * 0.52, 0.0, 0.88));
          vec3 hotSpine  = mix(uColCore * 1.62, mix(uColFire * 1.35, arcaneTint * 1.32, 0.48), localCool * 0.75);

          float centerHeat = exp(-r2 * 26.0) * (1.0 - localCool * 0.62) * ripMask;

          vec3 col = charredBed + mix(uColFire * 0.85, arcaneTint * 0.55, localCool) * (centerHeat * 0.65);
          col = mix(col, crackFill * (1.28 - localCool * 0.36), smoothstep(0.06, 0.62, crack));
          col = mix(col, hotSpine * (1.35 - localCool * 0.35), smoothstep(0.14, 0.80, spine));

          float alpha = clamp(scorch * 0.72 + crack * 0.98 + spine * 0.50, 0.0, 0.98) * uIntensity;
          gl_FragColor = vec4(col, alpha);
        }
      `,transparent:!0,depthWrite:!1}));this.groundGlow=new t.Mesh(this._shared.groundGeo,e),this.groundGlow.position.y=.016,this.groundGlow.renderOrder=0,this.group.add(this.groundGlow)}_buildLayer4_TripleShockRings(){let e=this._track(new t.ShaderMaterial(Object.assign({uniforms:{uProgress:this.sharedUniforms.uProgress,uColFire:this.sharedUniforms.uColFire,uColCore:this.sharedUniforms.uColCore,uColMagenta:this.sharedUniforms.uColMagenta,uColCyan:this.sharedUniforms.uColCyan},vertexShader:`
        attribute float aRingIdx;
        uniform float uProgress;
        varying vec2 vPos; varying float vProg; varying float vAlpha; varying float vIdx;
        void main() {
          float t = uProgress;
          float rt = aRingIdx < 0.5 ? (t - 0.118) / 0.12 : (aRingIdx < 1.5 ? (t - 0.155) / 0.30 : (t - 0.22) / 0.36);
          vIdx = aRingIdx;
          if (rt <= 0.0 || rt >= 1.0) {
            vAlpha = 0.0; vProg = 0.0; vPos = vec2(0.0);
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          float y = aRingIdx < 0.5 ? 0.03 : (aRingIdx < 1.5 ? 0.05 : 0.07);
          float sc0 = aRingIdx < 0.5 ? 0.30 : (aRingIdx < 1.5 ? 0.85 : 1.25);
          float scD = aRingIdx < 0.5 ? 2.85 : (aRingIdx < 1.5 ? 3.70 : 4.05);
          float pwr = aRingIdx < 0.5 ? 4.8 : (aRingIdx < 1.5 ? 3.8 : 3.2);
          float aMul = aRingIdx < 0.5 ? 1.00 : (aRingIdx < 1.5 ? 0.90 : 0.68);
          float sc = sc0 + (1.0 - pow(max(1.0 - rt, 0.0001), pwr)) * scD;
          vPos = position.xz;
          vProg = rt;
          vAlpha = sin(rt * 3.14159265) * aMul;
          vec3 p = vec3(position.x * sc, position.y + y, position.z * sc);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,fragmentShader:`
        uniform vec3 uColFire; uniform vec3 uColCore; uniform vec3 uColMagenta; uniform vec3 uColCyan;
        varying vec2 vPos; varying float vProg; varying float vAlpha; varying float vIdx;
        void main() {
          if (vAlpha < 0.01) discard;
          float r = length(vPos), ang = atan(vPos.y, vPos.x + 1e-6);
          float jag = sin(ang * 16.0 + vProg * 9.0) * 0.045 + cos(ang * 27.0 - vProg * 6.0) * 0.028;
          float band = smoothstep(0.78 + jag, 0.88, r) * smoothstep(1.0, 0.91 + jag, r);
          float hot = smoothstep(0.85, 0.92, r) * smoothstep(0.98, 0.92, r);
          vec3 colA = vIdx < 0.5 ? uColFire : (vIdx < 1.5 ? uColMagenta : uColCyan);
          vec3 colB = vIdx < 0.5 ? uColCore : (vIdx < 1.5 ? uColCyan : uColMagenta);
          vec3 col = mix(colA * 1.25, colB * 1.42, hot * 0.85 + 0.5 * sin(ang * 5.0 + vProg * 4.0) * 0.35);
          float a = (band * 0.88 + hot * 0.55) * vAlpha;
          if (a < 0.01) discard;
          gl_FragColor = vec4(col, a);
        }
      `,side:t.DoubleSide},this._additiveOpts())));this.impactRings=new t.InstancedMesh(this._shared.ringGeo,e,3),this.impactRings.frustumCulled=!1,this.group.add(this.impactRings)}_buildLayer5_ToweringPlasmaPillar(){this._pillarUniforms={uTime:this.sharedUniforms.uTime,uAlpha:{value:0},uColCore:this.sharedUniforms.uColCore,uColMagenta:this.sharedUniforms.uColMagenta,uColCyan:this.sharedUniforms.uColCyan};let e=this._track(new t.ShaderMaterial(Object.assign({uniforms:this._pillarUniforms,vertexShader:`
        uniform float uTime; varying vec2 vUv; varying vec3 vNormalV; varying vec3 vViewDir;
        void main() {
          vUv = uv; vec3 p = position;
          float ripple = sin(uv.y * 12.0 - uTime * 14.0) * 0.06;
          p += normalize(position) * ripple;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vNormalV = normalize(normalMatrix * normal); vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,fragmentShader:`
        uniform float uTime; uniform float uAlpha;
        uniform vec3 uColCore; uniform vec3 uColMagenta; uniform vec3 uColCyan;
        varying vec2 vUv; varying vec3 vNormalV; varying vec3 vViewDir;
        void main() {
          float ndv = abs(dot(normalize(vNormalV), normalize(vViewDir)));
          float fres = pow(max(1.0 - ndv, 0.0001), 2.5);
          float ang = vUv.x * 6.283185;
          float jagTop = 0.68 + 0.18 * sin(ang * 5.0 + uTime * 6.0) + 0.10 * cos(ang * 11.0 - uTime * 9.0);
          float topCut = smoothstep(jagTop, jagTop - 0.16, vUv.y);
          float band1 = smoothstep(0.42, 0.56, sin(vUv.y * 16.0 - uTime * 18.0 + sin(ang * 4.0) * 1.2) * 0.5 + 0.5);
          float celRim = smoothstep(0.28, 0.55, fres);
          float baseFade = smoothstep(0.0, 0.16, vUv.y) * topCut;
          vec3 col = mix(uColCore * 1.22, uColMagenta * 1.16, smoothstep(0.12, 0.58, vUv.y));
          col = mix(col, uColCyan * 1.24, celRim * 0.70);
          float a = (celRim * 0.62 + band1 * 0.36) * baseFade * uAlpha;
          if (a < 0.02) discard;
          gl_FragColor = vec4(col, a);
        }
      `,side:t.DoubleSide},this._additiveOpts())));this.eruptionPillar=new t.Mesh(this._shared.pillarGeo,e),this.eruptionPillar.renderOrder=3,this.group.add(this.eruptionPillar)}_buildLayer6_VoidCoreAndAccretion(){this.voidGroup=new t.Group,this._voidUniforms={uTime:this.sharedUniforms.uTime,uAlpha:{value:0},uNoiseTex:this.sharedUniforms.uNoiseTex,uColVoid:this.sharedUniforms.uColVoid,uColFire:this.sharedUniforms.uColFire,uColMagenta:this.sharedUniforms.uColMagenta,uColCyan:this.sharedUniforms.uColCyan};let e=this._track(new t.ShaderMaterial({uniforms:this._voidUniforms,vertexShader:`
        uniform float uTime; varying vec3 vNormalV; varying vec3 vViewDir; varying vec3 vLocal;
        ${this._noiseGLSL()}
        void main() {
          vec3 dir = normalize(position); vLocal = dir;
          float d = fbm3Fast(dir * 3.0 + vec3(uTime * 2.0, -uTime * 1.5, 0.5)) * 0.14;
          vec4 mv = modelViewMatrix * vec4(dir * (1.0 + d), 1.0);
          vNormalV = normalize(normalMatrix * dir); vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,fragmentShader:`
        uniform float uTime; uniform float uAlpha; uniform sampler2D uNoiseTex;
        uniform vec3 uColVoid; uniform vec3 uColFire; uniform vec3 uColMagenta; uniform vec3 uColCyan;
        varying vec3 vNormalV; varying vec3 vViewDir; varying vec3 vLocal;
        void main() {
          if (uAlpha < 0.01) discard;
          float ndv = clamp(dot(normalize(vNormalV), normalize(vViewDir)), 0.0, 1.0);
          float f1 = 1.0 - ndv;
          float fres = f1 * f1;
          float ang = atan(vLocal.y, vLocal.x + 1e-6), rad = length(vLocal.xy);
          float n = texture2D(uNoiseTex, vLocal.xy * 0.52 + vec2(uTime * 0.35 + vLocal.z * 0.25, vLocal.z * 0.45)).r;
          float spiral = sin(ang * 3.0 - rad * 11.0 + uTime * 9.0 + n * 2.4) * 0.5 + 0.5;
          float midRing = smoothstep(0.28, 0.46, ndv) * smoothstep(0.76, 0.50, ndv) * smoothstep(0.30, 0.75, spiral);
          vec3 col = uColVoid * 0.18;
          col = mix(col, mix(uColMagenta, uColFire, 0.35) * 1.32, midRing * 0.92 + fres * 0.85);
          col += mix(uColFire * 1.25, uColCyan * 1.15, 0.5 + 0.5 * sin(ang * 2.0)) * fres * fres * 1.18;
          gl_FragColor = vec4(col, uAlpha);
        }
      `,transparent:!0,depthWrite:!1,side:t.FrontSide}));this.voidCore=new t.Mesh(this._shared.unitSphere,e),this.voidCore.renderOrder=0;let n=this._track(new t.ShaderMaterial(Object.assign({uniforms:this._voidUniforms,vertexShader:`varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        uniform float uTime; uniform float uAlpha; uniform vec3 uColFire; uniform vec3 uColMagenta; uniform vec3 uColCyan;
        varying vec2 vP;
        void main() {
          float r = length(vP), ang = atan(vP.y, vP.x + 1e-6);
          float swirl = smoothstep(0.25, 0.85, sin(ang * 4.0 - r * 7.0 + uTime * 11.0) * 0.5 + 0.5);
          float band = smoothstep(0.98, 1.22, r) * smoothstep(2.05, 1.28, r);
          vec3 col = mix(uColFire * 1.18, mix(uColMagenta, uColCyan, 0.5 + 0.5 * sin(ang * 2.0 + uTime * 4.0)) * 1.15, 0.55);
          float a = band * (0.30 + swirl * 0.55) * uAlpha;
          if (a < 0.01) discard;
          gl_FragColor = vec4(col, a);
        }
      `,side:t.DoubleSide},this._additiveOpts())));this.voidAccretion=new t.Mesh(this._shared.accGeo,n),this.voidAccretion.rotation.x=Math.PI*.38,this.voidAccretion.renderOrder=0,this.voidGroup.add(this.voidCore,this.voidAccretion),this.group.add(this.voidGroup)}_buildLayer7_MoltenCoreBillows(){let e=[];for(let t=0;t<10;t++){let n=t/10*Math.PI*2+.2,r=.62+t%2*.34;e.push([Math.cos(n)*r,.38+t%3*.16,Math.sin(n)*r,.58+t%2*.14,.01+t%3*.015,.48,1.3+t*2.1,Math.cos(n)*.4,Math.sin(n)*.4])}for(let t=0;t<6;t++){let n=t/6*Math.PI*2+.55,r=.36+t%2*.18;e.push([Math.cos(n)*r,.86+t%2*.18,Math.sin(n)*r,.54+t%2*.1,.03+t%2*.02,.46,25+t*2.7,Math.cos(n)*.22,Math.sin(n)*.22])}this._coreBillowDefs=e;let n=e.length,r=this._track(this._shared.lowSphere.clone()),i=new Float32Array(n),a=new Float32Array(n);for(let t=0;t<n;t++)i[t]=e[t][6];r.setAttribute(`aSeed`,new t.InstancedBufferAttribute(i,1)),this._coreLifeAttr=new t.InstancedBufferAttribute(a,1),this._coreLifeAttr.setUsage(t.DynamicDrawUsage),r.setAttribute(`aLife`,this._coreLifeAttr);let o=this._track(new t.ShaderMaterial({uniforms:{uTime:this.sharedUniforms.uTime,uBillow:this.sharedUniforms.uBillow,uRim:this.sharedUniforms.uRim,uVibrance:this.sharedUniforms.uVibrance,uNoiseTex:this.sharedUniforms.uNoiseTex,uColCore:this.sharedUniforms.uColCore,uColFire:this.sharedUniforms.uColFire,uColMagenta:this.sharedUniforms.uColMagenta},vertexShader:`
        attribute float aSeed; attribute float aLife; uniform float uTime; uniform float uBillow; uniform float uVibrance;
        uniform vec3 uColCore; uniform vec3 uColFire; uniform vec3 uColMagenta;
        varying vec4 vDataA; // ndv, litBase, fadePow, rimW
        varying vec4 vDataB; // nU, nV, lifeFade, rimColMix
        varying vec3 vColBase;
        varying vec3 vColHot;
        ${this._noiseGLSL()}
        void main() {
          vec3 dir = normalize(position);
          vec3 np = dir * 2.25 + vec3(aSeed, -uTime * 1.45, aSeed * 0.7);
          float d0 = (fbm3Fast(np) * 0.65 + ridgeFbm(np * 1.1) * 0.35) * 0.32 * uBillow;
          mat4 mvMat = viewMatrix * modelMatrix * instanceMatrix;
          vec4 mv = mvMat * vec4(dir * (1.0 + d0), 1.0);
          vec3 normV = normalize(mat3(mvMat) * dir);
          vec3 viewDir = normalize(-mv.xyz);
          float ndv = clamp(dot(normV, viewDir), 0.0, 1.0);
          float lifeFade = 1.0 - smoothstep(0.54, 1.0, aLife);
          float litBase = ndv * 0.60 + (0.24 - dir.y * 0.28) + d0 * 0.95;
          vec2 nUv = dir.xy * 0.45 + dir.z * vec2(0.31, 0.59) + vec2(aSeed * 0.17, -uTime * 0.28);
          float f1 = 1.0 - ndv;
          float rimMix = smoothstep(0.44, 0.78, f1 * f1) * 0.62;
          vDataA = vec4(ndv, litBase, pow(max(lifeFade, 0.0001), 1.15), smoothstep(0.45, 0.92, aLife));
          vDataB = vec4(nUv, lifeFade, rimMix);
          vColBase = applyVibrance(mix(uColFire * 0.65, uColMagenta * 0.72, 0.38), uVibrance);
          vColHot  = applyVibrance(mix(uColFire * 0.82, uColMagenta * 0.85, 0.48), uVibrance);
          gl_Position = projectionMatrix * mv;
        }
      `,fragmentShader:`
        uniform float uVibrance; uniform sampler2D uNoiseTex;
        uniform vec3 uColCore; uniform vec3 uColFire;
        varying vec4 vDataA;
        varying vec4 vDataB;
        varying vec3 vColBase;
        varying vec3 vColHot;
        void main() {
          vec2 nz = texture2D(uNoiseTex, vDataB.xy).rg;
          float n = nz.r;
          float lifeFade = vDataB.z;
          float softMask = smoothstep(0.0, 0.45, n + lifeFade * 0.65 - 0.35) * vDataA.z;
          float rimFeather = mix(1.0, smoothstep(0.04, 0.52, vDataA.x), vDataA.w);
          float alpha = clamp(softMask * rimFeather, 0.0, 1.0);
          if (alpha < 0.015) discard;

          float vein = smoothstep(0.16, 0.0, nz.g);
          float lit = clamp(vDataA.y + (n - 0.5) * 0.28, 0.0, 1.15);
          float b1 = smoothstep(0.22, 0.32, lit), b2 = smoothstep(0.50, 0.60, lit), b3 = smoothstep(0.78, 0.88, lit);
          vec3 col = mix(vColBase, uColFire * 1.04, b1);
          col = mix(col, mix(uColFire, uColCore, 0.58) * 1.12, b2);
          col = mix(col, uColCore * 1.24, b3);
          col += uColCore * (vein * 0.38 * lifeFade);
          col = mix(col, vColHot, vDataB.w);
          gl_FragColor = vec4(col, alpha);
        }
      `,transparent:!0,side:t.FrontSide,depthWrite:!1}));this.coreFireBillows=new t.InstancedMesh(r,o,n),this.coreFireBillows.instanceMatrix.setUsage(t.DynamicDrawUsage),this.coreFireBillows.renderOrder=1,this._createSorterState(this.coreFireBillows,n,i,this._coreLifeAttr),this.group.add(this.coreFireBillows)}_buildLayer8_PrismaticCumulusDome(){let e=this._shared.cloudDefs;this._cloudDefs=e;let n=e.length,r=this._track(this._shared.unitSphere.clone()),i=new Float32Array(n),a=new Float32Array(n);for(let t=0;t<n;t++)i[t]=e[t][7];r.setAttribute(`aSeed`,new t.InstancedBufferAttribute(i,1)),this._cloudLifeAttr=new t.InstancedBufferAttribute(a,1),this._cloudLifeAttr.setUsage(t.DynamicDrawUsage),r.setAttribute(`aLife`,this._cloudLifeAttr);let o={uTime:this.sharedUniforms.uTime,uBillow:this.sharedUniforms.uBillow,uRim:this.sharedUniforms.uRim,uVibrance:this.sharedUniforms.uVibrance,uNoiseTex:this.sharedUniforms.uNoiseTex,uDomeBaseY:{value:0},uColCore:this.sharedUniforms.uColCore,uColFire:this.sharedUniforms.uColFire,uColMagenta:this.sharedUniforms.uColMagenta,uColCyan:this.sharedUniforms.uColCyan,uColShadow:this.sharedUniforms.uColShadow};this._cloudUniforms=o;let s=`
      attribute float aSeed; attribute float aLife;
      uniform float uTime; uniform float uBillow; uniform float uDomeBaseY; uniform float uRim; uniform float uVibrance;
      uniform vec3 uColCore; uniform vec3 uColFire; uniform vec3 uColMagenta; uniform vec3 uColCyan;
      varying vec4 vColDark;  // rgb + keyLitBase
      varying vec4 vColMid;   // rgb + fissAmt
      varying vec4 vColRim;   // rgb + rimFactor
      varying vec4 vUvLife;   // nU, nV, latePhase, easeFade
      varying float vNdv;
      const vec3 KEY_DIR = vec3(-0.29814, 0.77517, 0.54659);
      ${this._noiseGLSL()}
      void main() {
        vec3 dir = normalize(position);
        vec3 np = dir * 2.25 + vec3(aSeed * 0.37, -uTime * 1.10 - aLife * 1.35, aSeed * 0.21);
        float d0 = (fbm3Fast(np) * 0.62 + ridgeFbm(np * 1.1) * 0.38) * 0.36 * uBillow;
        vec3 p0 = dir * (1.0 + d0);
        mat4 instModel = modelMatrix * instanceMatrix;
        vec4 wp = instModel * vec4(p0, 1.0);
        vec3 WN = normalize(mat3(instModel) * dir);
        mat4 mvMat = viewMatrix * instModel;
        vec4 mv = mvMat * vec4(p0, 1.0);
        vec3 normV = normalize(mat3(mvMat) * dir);
        vec3 viewDir = normalize(-mv.xyz);

        float ndv = clamp(dot(normV, viewDir), 0.0, 1.0);
        float ndl = dot(normV, KEY_DIR);
        float f1 = 1.0 - ndv;
        float fres = f1 * f1;

        float latePhase = smoothstep(0.50, 1.0, aLife);
        float easeFade = pow(max(1.0 - latePhase, 0.0001), 1.45);
        float warp = fbm3Fast(wp.xyz * 1.12 + vec3(0.0, -uTime * 0.80, aSeed * 0.1));

        float relY = wp.y - uDomeBaseY;
        float relH = clamp((relY - 0.10) / 2.65, 0.0, 1.0);
        float az = atan(wp.z, wp.x + 1e-6);
        float hueSwirl = sin(az * 2.0 + relY * 1.05 + warp * 1.35) * 0.5 + 0.5;
        float mintSwirl = cos(az * 3.0 - relY * 0.85 + warp * 1.20) * 0.5 + 0.5;

        float swirlHint = clamp(0.5 + warp * 0.5, 0.0, 1.0);
        vec3 cGoldFire  = mix(uColFire * 1.12, uColCore * 1.20, smoothstep(0.30, 0.82, swirlHint));
        vec3 cPeachPink = mix(vec3(1.0, 0.54, 0.72), uColMagenta * 1.02, 0.42 + 0.24 * swirlHint);
        vec3 cLavender  = mix(vec3(0.58, 0.50, 0.98), cPeachPink, 0.38);
        vec3 cAquaSky   = mix(uColCyan * 0.96, vec3(0.52, 0.96, 0.98), 0.36);
        vec3 cLemonMint = vec3(0.86, 0.99, 0.58);

        float midBlend = smoothstep(0.20, 0.56, relH + (swirlHint - 0.5) * 0.18);
        float topBlend = smoothstep(0.54, 0.90, relH + (hueSwirl - 0.5) * 0.24);
        vec3 midTone = mix(cPeachPink, cLavender, smoothstep(0.25, 0.78, hueSwirl) * 0.62);
        vec3 zoneMid = mix(cGoldFire, midTone, clamp(midBlend + latePhase * 0.45, 0.0, 1.0));
        zoneMid = mix(zoneMid, cAquaSky, clamp(topBlend * 0.88 + hueSwirl * 0.18 * smoothstep(0.35, 0.75, relH), 0.0, 0.92));

        float mintMask = smoothstep(0.55, 0.92, mintSwirl) * smoothstep(0.35, 0.82, relH) * smoothstep(0.22, 0.75, fres + 0.15);
        zoneMid = mix(zoneMid, cLemonMint, mintMask * 0.42);

        vec3 shadowTint = mix(vec3(0.46, 0.24, 0.52), vec3(0.32, 0.38, 0.76), topBlend);
        vec3 zoneDark = mix(shadowTint, zoneMid * 0.66, 0.52);
        vec3 zoneRim  = mix(cGoldFire, mix(cPeachPink, cAquaSky, topBlend), 0.65) * 1.18;

        vec3 coreCenter = vec3(0.0, uDomeBaseY + 0.55, 0.0);
        vec3 deltaCore = coreCenter - wp.xyz;
        float distCore = length(deltaCore);
        vec3 toCore = deltaCore / max(distCore, 0.001);
        float coreLit = (0.40 + 0.60 * max(dot(WN, toCore), 0.0)) * smoothstep(2.95, 0.35, distCore) * (1.0 - latePhase * 0.58);
        vec3 warmBounce = mix(uColFire * 1.08, uColCore * 1.22, smoothstep(0.38, 0.84, coreLit));
        float bounceW = clamp(coreLit * 0.70, 0.0, 0.76);

        vec3 pastelMist = mix(vec3(0.76, 0.58, 0.92), vec3(0.58, 0.88, 0.96), topBlend);
        float mistW = latePhase * 0.55;
        zoneDark = applyVibrance(mix(mix(zoneDark, warmBounce, bounceW), pastelMist, mistW), uVibrance);
        zoneMid  = applyVibrance(mix(mix(zoneMid, warmBounce, bounceW), pastelMist, mistW), uVibrance);
        zoneRim  = applyVibrance(mix(zoneRim, pastelMist, mistW), uVibrance);

        float fissAmt = smoothstep(2.5, 0.4, distCore) * 0.54 * (1.0 - latePhase * 0.65);
        float rimFactor = smoothstep(0.34, 0.78, fres) * smoothstep(-0.18, 0.38, ndl) * 0.64 * uRim;
        vec2 nUv = dir.xy * 0.40 + dir.z * vec2(0.31, 0.59) + vec2(aSeed * 0.09 + warp * 0.16, -uTime * 0.18 + aLife * 0.20);

        vColDark = vec4(zoneDark, ndl * 0.50 + d0 * 0.98 + 0.26);
        vColMid  = vec4(zoneMid, fissAmt);
        vColRim  = vec4(zoneRim, rimFactor);
        vUvLife  = vec4(nUv, latePhase, easeFade);
        vNdv     = ndv;
        gl_Position = projectionMatrix * mv;
      }
    `,c=e=>`
      uniform sampler2D uNoiseTex;
      uniform vec3 uColCore; uniform vec3 uColFire;
      varying vec4 vColDark;
      varying vec4 vColMid;
      varying vec4 vColRim;
      varying vec4 vUvLife;
      varying float vNdv;
      void main() {
        vec2 nz = texture2D(uNoiseTex, vUvLife.xy).rg;
        float swirlN = nz.r;
        ${e?``:`
        float latePhase = vUvLife.z;
        float edgeSoft = mix(1.0, smoothstep(0.04, 0.64, vNdv), latePhase * 0.95);
        float cloudBody = smoothstep(latePhase * 0.35, latePhase * 0.35 + 0.46, swirlN + 0.28);
        float alpha = clamp(vUvLife.w * edgeSoft * mix(1.0, cloudBody, latePhase * 0.65), 0.0, 1.0);
        if (alpha < 0.015) discard;
        `}
        float keyLit = vColDark.w + (swirlN - 0.5) * 0.30;
        vec3 col = mix(vColDark.rgb, vColMid.rgb, smoothstep(0.22, 0.35, keyLit));
        vec3 zoneHi = mix(vColMid.rgb, vec3(1.0, 0.96, 0.99), 0.48);
        col = mix(col, zoneHi, smoothstep(0.60, 0.73, keyLit) * 0.85);
        col += mix(uColFire, uColCore, 0.55) * (smoothstep(0.14, 0.0, nz.g) * vColMid.w);
        col = mix(col, vColRim.rgb, vColRim.w);
        gl_FragColor = vec4(col, ${e?`1.0`:`alpha`});
      }
    `;this._cloudOpaqueMat=this._track(new t.ShaderMaterial({uniforms:o,vertexShader:s,fragmentShader:c(!0),transparent:!0,blending:t.NoBlending,side:t.FrontSide,depthWrite:!1})),this._cloudFadeMat=this._track(new t.ShaderMaterial({uniforms:o,vertexShader:s,fragmentShader:c(!1),transparent:!0,side:t.FrontSide,depthWrite:!1})),this.prismaticClouds=new t.InstancedMesh(r,this._cloudOpaqueMat,n),this.prismaticClouds.instanceMatrix.setUsage(t.DynamicDrawUsage),this.prismaticClouds.renderOrder=2,this._createSorterState(this.prismaticClouds,n,i,this._cloudLifeAttr),this.coreFireBillows&&this.coreFireBillows._sortState&&(this.coreFireBillows._sortState.occluderMesh=this.prismaticClouds),this.group.add(this.prismaticClouds)}_buildLayer9_TurbulentBasePlumes(){let e=this._track(new t.ShaderMaterial({uniforms:{uTime:this.sharedUniforms.uTime,uProgress:this.sharedUniforms.uProgress,uBillow:this.sharedUniforms.uBillow,uRim:this.sharedUniforms.uRim,uVibrance:this.sharedUniforms.uVibrance,uNoiseTex:this.sharedUniforms.uNoiseTex,uColCore:this.sharedUniforms.uColCore,uColFire:this.sharedUniforms.uColFire,uColMagenta:this.sharedUniforms.uColMagenta,uColCyan:this.sharedUniforms.uColCyan,uColShadow:this.sharedUniforms.uColShadow},vertexShader:`
        attribute vec4 aPlumeA; // ang, rad0, rad1, yOff
        attribute vec4 aPlumeB; // rx, ry, delay, span
        attribute float aSeed;
        uniform float uTime; uniform float uProgress; uniform float uBillow; uniform float uRim; uniform float uVibrance;
        uniform vec3 uColCore; uniform vec3 uColFire; uniform vec3 uColCyan; uniform vec3 uColMagenta; uniform vec3 uColShadow;
        varying vec4 vDarkLit;  // warmDark.rgb, litBase
        varying vec4 vLightFade;// litCol.rgb, fadeSoft
        varying vec4 vAddUv;    // addCol.rgb, nU
        varying float vNv;
        ${this._noiseGLSL()}
        void main() {
          float lt = (uProgress - 0.145 - aPlumeB.z * 0.6) / aPlumeB.w;
          if (lt <= 0.0 || lt >= 1.0) {
            vDarkLit = vec4(0.0); vLightFade = vec4(0.0); vAddUv = vec4(0.0); vNv = 0.0;
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          float ang = aPlumeA.x;
          float expT = 1.0 - pow(max(1.0 - lt, 0.0001), 3.6);
          float rad = mix(aPlumeA.y, aPlumeA.z, expT);
          float liftY = aPlumeA.w + (1.0 - pow(max(1.0 - lt, 0.0001), 3.2)) * 1.55;
          vec3 center = vec3(cos(ang) * rad, liftY, sin(ang) * rad);

          float sc = 0.48 + 0.85 * sin(min(1.0, lt * 1.8) * 1.5707963);
          vec3 scl = vec3(aPlumeB.x * sc * 1.2, aPlumeB.y * sc, aPlumeB.x * sc * 1.15);

          vec3 dir = normalize(position);
          float d = (fbm3Fast(dir * 2.4 + vec3(aSeed, -uTime * 1.4, 0.0)) * 0.55 + ridgeFbm(dir * 2.0 + vec3(aSeed)) * 0.45) * 0.38 * uBillow;
          vec3 p = dir * (1.0 + d) * scl;

          float yaw = -ang + lt * 1.4;
          float cy = cos(yaw), sy = sin(yaw);
          vec3 pr = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy) + center;
          vec3 nr = vec3(dir.x * cy + dir.z * sy, dir.y, -dir.x * sy + dir.z * cy);

          vec4 mv = modelViewMatrix * vec4(pr, 1.0);
          float ndv = clamp(dot(normalize(normalMatrix * nr), normalize(-mv.xyz)), 0.0, 1.0);
          float f1 = 1.0 - ndv;
          float fade = pow(max(1.0 - smoothstep(0.45, 1.0, lt), 0.0001), 1.45);
          vec3 prism = mix(uColCyan, uColMagenta, 0.5 + 0.5 * sin(ang * 2.5 + 0.8));
          vec3 warmDark = mix(uColShadow * 1.35, vec3(0.58, 0.22, 0.42), 0.45);
          vec3 litCol = mix(uColFire * 1.08, prism * 0.94, 0.42);
          float coreW = smoothstep(0.55, 0.95, ndv) * (1.0 - lt * 0.78) * 0.35;
          warmDark = applyVibrance(mix(warmDark, uColCore * 1.06, coreW), uVibrance);
          litCol   = applyVibrance(mix(litCol, uColCore * 1.06, coreW), uVibrance);
          vec3 addCol = applyVibrance(prism * (f1 * f1 * 0.48 * uRim * fade), uVibrance);

          vec2 nUv = dir.xy * 0.42 + dir.z * vec2(0.31, 0.59) + vec2(aSeed * 0.11, -uTime * 0.25 + lt * 0.22);
          vDarkLit   = vec4(warmDark, ndv + d * 0.65);
          vLightFade = vec4(litCol, fade * smoothstep(0.06, 0.52, ndv));
          vAddUv     = vec4(addCol, nUv.x);
          vNv        = nUv.y;
          gl_Position = projectionMatrix * mv;
        }
      `,fragmentShader:`
        uniform sampler2D uNoiseTex;
        varying vec4 vDarkLit;
        varying vec4 vLightFade;
        varying vec4 vAddUv;
        varying float vNv;
        void main() {
          float fadeSoft = vLightFade.w;
          if (fadeSoft < 0.015) discard;
          float n = texture2D(uNoiseTex, vec2(vAddUv.w, vNv)).r;
          float alpha = clamp(fadeSoft * (0.65 + 0.35 * n), 0.0, 0.92);
          float lit = smoothstep(0.24, 0.50, vDarkLit.w + (n - 0.5) * 0.32);
          vec3 col = mix(vDarkLit.rgb, vLightFade.rgb, lit) + vAddUv.rgb;
          gl_FragColor = vec4(col, alpha);
        }
      `,transparent:!0,side:t.FrontSide,depthWrite:!1}));this.basePlumes=new t.InstancedMesh(this._shared.basePlumeGeo,e,16),this.basePlumes.frustumCulled=!1,this.basePlumes.renderOrder=1,this.group.add(this.basePlumes)}_buildLayer10_BranchingPlasmaLightning(){this._lightningUniforms={uTime:this.sharedUniforms.uTime,uAlpha:{value:0},uColCore:this.sharedUniforms.uColCore,uColCyan:this.sharedUniforms.uColCyan,uColMagenta:this.sharedUniforms.uColMagenta};let e=this._track(new t.ShaderMaterial(Object.assign({uniforms:this._lightningUniforms,vertexShader:`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        uniform float uTime; uniform float uAlpha;
        uniform vec3 uColCore; uniform vec3 uColCyan; uniform vec3 uColMagenta;
        varying vec2 vUv;
        void main() {
          float edge = 1.0 - abs(vUv.y - 0.5) * 2.0;
          float pulse = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
          float crackle = 0.60 + 0.40 * sin(vUv.x * 34.0 - uTime * 26.0);
          vec3 col = mix(uColCyan * 1.15, uColMagenta * 1.15, vUv.x);
          col = mix(col, uColCore * 1.32, smoothstep(0.50, 0.95, edge));
          gl_FragColor = vec4(col, smoothstep(0.14, 0.48, edge) * pulse * crackle * uAlpha);
        }
      `,side:t.DoubleSide},this._additiveOpts())));this.plasmaLightning=new t.Mesh(this._shared.lightningGeo,e),this.plasmaLightning.renderOrder=5,this.group.add(this.plasmaLightning)}_buildLayer11_360CrownRibbons(){this._crownUniforms={uHead:{value:0},uTail:{value:0},uTime:this.sharedUniforms.uTime,uAlpha:{value:0},uColCore:this.sharedUniforms.uColCore,uColMagenta:this.sharedUniforms.uColMagenta,uColCyan:this.sharedUniforms.uColCyan};let e=this._track(new t.ShaderMaterial({uniforms:this._crownUniforms,vertexShader:`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        uniform float uHead; uniform float uTail; uniform float uAlpha;
        uniform vec3 uColCore; uniform vec3 uColMagenta; uniform vec3 uColCyan;
        varying vec2 vUv;
        void main() {
          float span = max(uHead - uTail, 0.001), t = (vUv.x - uTail) / span;
          if (t < 0.0 || t > 1.0) discard;
          float crescent = pow(max(sin(t * 3.14159), 0.0001), 1.35);
          float edge = 1.0 - abs(vUv.y - 0.5) * 2.0;
          float mask = smoothstep(0.14, 0.36, edge * crescent);
          if (mask < 0.02) discard;
          vec3 rimCol = mix(uColMagenta * 1.16, uColCyan * 1.22, smoothstep(0.22, 0.82, vUv.x));
          vec3 col = mix(rimCol, vec3(1.0, 0.94, 0.99), smoothstep(0.28, 0.68, edge * crescent) * 0.78);
          gl_FragColor = vec4(col, mask * uAlpha);
        }
      `,transparent:!0,depthWrite:!1,side:t.DoubleSide}));this.crownMesh=new t.Mesh(this._shared.crownGeo,e),this.crownMesh.renderOrder=5,this.group.add(this.crownMesh)}_buildLayer13_TallSCurveAuroraVeils(){this._auroraUniforms={uTime:this.sharedUniforms.uTime,uFade:{value:0},uNoiseTex:this.sharedUniforms.uNoiseTex,uColFire:this.sharedUniforms.uColFire,uColCyan:this.sharedUniforms.uColCyan,uColMagenta:this.sharedUniforms.uColMagenta,uColCore:this.sharedUniforms.uColCore};let e=this._track(new t.ShaderMaterial(Object.assign({uniforms:this._auroraUniforms,vertexShader:`
        uniform float uTime; varying vec2 vUv;
        void main() {
          vUv = uv; vec3 p = position;
          p.x += sin(uv.x * 5.0 - uTime * 2.2) * 0.26 * uv.x;
          p.z += cos(uv.x * 4.4 - uTime * 1.9) * 0.24 * uv.x;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,fragmentShader:`
        uniform float uTime; uniform float uFade; uniform sampler2D uNoiseTex;
        uniform vec3 uColFire; uniform vec3 uColCyan; uniform vec3 uColMagenta; uniform vec3 uColCore;
        varying vec2 vUv;
        void main() {
          float edge = 1.0 - abs(vUv.y - 0.5) * 2.0;
          float softEdge = pow(max(smoothstep(0.0, 0.72, edge), 0.0001), 1.35);
          float vFade = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.18, vUv.x);
          float silk = texture2D(uNoiseTex, vec2(vUv.x * 0.72 - uTime * 0.18, vUv.y * 0.45 + uTime * 0.06)).b;
          vec3 col = mix(uColFire * 0.95, uColMagenta * 0.92, smoothstep(0.05, 0.42, vUv.x));
          col = mix(col, uColCyan * 1.02, smoothstep(0.38, 0.85, vUv.x));
          col = mix(col, uColCore * 1.05, smoothstep(0.20, 0.0, vUv.x) * 0.42);
          float a = softEdge * vFade * (0.48 + 0.52 * silk) * uFade;
          if (a < 0.01) discard;
          gl_FragColor = vec4(col, a);
        }
      `,side:t.DoubleSide},this._additiveOpts())));this.auroraGroup=new t.Mesh(this._shared.auroraGeo,e),this.auroraGroup.renderOrder=5,this.group.add(this.auroraGroup)}_buildLayer14_FiveOrbitalSlashRings(){this._orbitalUniforms={uAlpha:{value:0},uColCore:this.sharedUniforms.uColCore,uColCyan:this.sharedUniforms.uColCyan,uColMagenta:this.sharedUniforms.uColMagenta};let e=this._track(new t.ShaderMaterial(Object.assign({uniforms:this._orbitalUniforms,vertexShader:`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        uniform float uAlpha;
        uniform vec3 uColCore; uniform vec3 uColCyan; uniform vec3 uColMagenta;
        varying vec2 vUv;
        void main() {
          float crescent = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.24, vUv.x);
          float edge = 1.0 - abs(vUv.y - 0.5) * 2.0;
          vec3 col = mix(uColMagenta * 1.12, uColCyan * 1.20, vUv.x);
          col = mix(col, uColCore * 1.30, smoothstep(0.50, 0.92, edge * crescent));
          float a = smoothstep(0.10, 0.52, edge) * crescent * uAlpha;
          if (a < 0.01) discard;
          gl_FragColor = vec4(col, a);
        }
      `,side:t.DoubleSide},this._additiveOpts())));this.orbitalGroup=new t.Mesh(this._shared.orbitalGeo,e),this.orbitalGroup.position.y=1.38,this.orbitalGroup.renderOrder=5,this.group.add(this.orbitalGroup)}_buildLayer15_BurstReleaseSpeedRays(){let e=this._track(new t.ShaderMaterial(Object.assign({uniforms:{uProgress:this.sharedUniforms.uProgress,uColCore:this.sharedUniforms.uColCore,uColFire:this.sharedUniforms.uColFire,uColMagenta:this.sharedUniforms.uColMagenta,uColCyan:this.sharedUniforms.uColCyan},vertexShader:`
        attribute vec4 aRayDir;  // dx, dy, dz, len
        attribute vec4 aRayMeta; // speed, delay, colIdx, 0
        uniform float uProgress;
        varying float vAlong; varying float vLife; varying float vColIdx;
        void main() {
          float rayT = (uProgress - 0.118) / 0.32;
          float lt = (rayT - aRayMeta.y * 0.7) / (1.0 - aRayMeta.y * 0.7);
          if (lt <= 0.0 || lt >= 1.0) {
            vAlong = 0.0; vLife = 0.0; vColIdx = 0.0;
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          vAlong = position.z; vLife = lt; vColIdx = aRayMeta.z;
          vec3 fwd = aRayDir.xyz;
          vec3 refUp = abs(fwd.y) > 0.98 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
          vec3 right = normalize(cross(refUp, fwd));
          vec3 up = cross(fwd, right);
          float dist = 0.35 + pow(max(lt, 0.0001), 0.54) * aRayMeta.x * 1.45;
          float stretchLen = aRayDir.w * (1.0 + pow(max(lt, 0.0001), 0.7) * 0.85);
          vec3 origin = vec3(fwd.x * dist, 0.40 + fwd.y * dist, fwd.z * dist);
          vec3 wp = origin + right * position.x + up * position.y + fwd * (position.z * stretchLen);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(wp, 1.0);
        }
      `,fragmentShader:`
        uniform vec3 uColCore; uniform vec3 uColFire; uniform vec3 uColMagenta; uniform vec3 uColCyan;
        varying float vAlong; varying float vLife; varying float vColIdx;
        void main() {
          if (vLife <= 0.001 || vLife >= 0.999) discard;
          float head = min(1.0, vLife * 4.5);
          float tail = smoothstep(0.18, 0.98, vLife);
          if (vAlong > head || vAlong < tail) discard;
          float localT = (vAlong - tail) / max(head - tail, 0.02);
          float streakAlpha = smoothstep(0.0, 0.45, localT) * smoothstep(1.0, 0.88, localT);
          float fadeOut = 1.0 - smoothstep(0.62, 1.0, vLife);
          vec3 baseCol = vColIdx < 0.5 ? uColCore : (vColIdx < 1.5 ? uColFire : (vColIdx < 2.5 ? uColMagenta : uColCyan));
          vec3 col = mix(baseCol * 1.08, uColCore * 1.28, smoothstep(0.55, 0.95, localT));
          float a = streakAlpha * fadeOut * 0.78;
          if (a < 0.01) discard;
          gl_FragColor = vec4(col, a);
        }
      `,side:t.DoubleSide},this._additiveOpts())));this.radialRays=new t.InstancedMesh(this._shared.rayGeo,e,this._shared.rayMaxCount),this.radialRays.count=this._shared.rayBaseCount,this.radialRays.frustumCulled=!1,this.group.add(this.radialRays)}_buildLayer16_VelocityFireStreaks(){let e=this._track(new t.ShaderMaterial(Object.assign({uniforms:{uProgress:this.sharedUniforms.uProgress,uColCore:this.sharedUniforms.uColCore,uColFire:this.sharedUniforms.uColFire,uColMagenta:this.sharedUniforms.uColMagenta,uColCyan:this.sharedUniforms.uColCyan},vertexShader:`
        attribute vec4 aVel;  // vx, vy, vz, scale
        attribute vec4 aMeta; // delay, span, colIdx, 0
        uniform float uProgress;
        uniform vec3 uColCore; uniform vec3 uColFire; uniform vec3 uColMagenta; uniform vec3 uColCyan;
        varying vec3 vColor;
        void main() {
          float lt = (uProgress - 0.12 - aMeta.x * 0.55) / (aMeta.y * 0.88);
          if (lt <= 0.0 || lt >= 1.0) {
            vColor = vec3(0.0);
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          float g = 6.2;
          float dtPhys = (1.0 - pow(max(1.0 - lt, 0.0001), 1.85)) * 0.82;
          vec3 origin = vec3(aVel.x * dtPhys, max(0.04, 0.28 + aVel.y * dtPhys - 0.5 * g * dtPhys * dtPhys), aVel.z * dtPhys);
          vec3 fwd = normalize(vec3(aVel.x, aVel.y - g * dtPhys, aVel.z));
          vec3 refUp = abs(fwd.y) > 0.98 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
          vec3 right = normalize(cross(refUp, fwd));
          vec3 up = cross(fwd, right);
          float fade = (1.0 - lt) * aVel.w;
          vec3 wp = origin + right * (position.x * fade) + up * (position.y * fade) + fwd * (position.z * fade * (1.35 + (1.0 - lt) * 1.15));
          vColor = aMeta.z < 0.5 ? uColCore : (aMeta.z < 1.5 ? uColFire : (aMeta.z < 2.5 ? uColMagenta : uColCyan));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(wp, 1.0);
        }
      `,fragmentShader:`
        varying vec3 vColor;
        void main() { gl_FragColor = vec4(vColor, 0.86); }
      `,side:t.FrontSide},this._additiveOpts())));this.velocityStreaks=new t.InstancedMesh(this._shared.streakGeo,e,this._shared.streakMaxCount),this.velocityStreaks.count=this._shared.streakBaseCount,this.velocityStreaks.frustumCulled=!1,this.group.add(this.velocityStreaks)}_buildLayer17_GlowingDebrisShards(){let e=this._track(new t.ShaderMaterial({uniforms:{uProgress:this.sharedUniforms.uProgress,uColCore:this.sharedUniforms.uColCore,uColFire:this.sharedUniforms.uColFire,uColMagenta:this.sharedUniforms.uColMagenta,uColCyan:this.sharedUniforms.uColCyan},vertexShader:`
        attribute vec4 aVel;      // vx, vy, vz, rx
        attribute vec4 aDebScale; // sx, sy, sz, ry
        attribute vec4 aMeta;     // delay, span, colIdx, 0
        uniform float uProgress;
        uniform vec3 uColCore; uniform vec3 uColFire; uniform vec3 uColMagenta; uniform vec3 uColCyan;
        varying vec3 vColor;
        void main() {
          float lt = (uProgress - 0.125 - aMeta.x * 0.55) / (aMeta.y * 0.85);
          if (lt <= 0.0 || lt >= 1.0) {
            vColor = vec3(0.0);
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          float g = 6.8;
          float dtPhys = (1.0 - pow(max(1.0 - lt, 0.0001), 1.75)) * 0.90;
          vec3 origin = vec3(aVel.x * dtPhys, max(0.05, 0.35 + aVel.y * dtPhys - 0.5 * g * dtPhys * dtPhys), aVel.z * dtPhys);
          float fade = sin(min(1.0, lt * 1.5) * 1.5707963) * (1.0 - lt);
          vec3 p = position * aDebScale.xyz * fade;
          float ax = aVel.w * dtPhys, ay = aDebScale.w * dtPhys;
          float cx = cos(ax), sx = sin(ax), cy = cos(ay), sy = sin(ay);
          // Fast tumble rotation (X then Y)
          vec3 p1 = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx);
          vec3 p2 = vec3(p1.x * cy + p1.z * sy, p1.y, -p1.x * sy + p1.z * cy);
          vColor = aMeta.z < 0.5 ? uColCore : (aMeta.z < 1.5 ? uColFire : (aMeta.z < 2.5 ? uColMagenta : uColCyan));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(origin + p2, 1.0);
        }
      `,fragmentShader:`
        varying vec3 vColor;
        void main() { gl_FragColor = vec4(vColor, 0.94); }
      `,transparent:!0,depthWrite:!1,side:t.FrontSide}));this.glowingDebris=new t.InstancedMesh(this._shared.debrisGeo,e,this._shared.debrisMaxCount),this.glowingDebris.count=this._shared.debrisBaseCount,this.glowingDebris.frustumCulled=!1,this.group.add(this.glowingDebris)}_buildLayer19_GroundWindArcs(){this._windArcUniforms={uAlpha:{value:0},uColCore:this.sharedUniforms.uColCore,uColCyan:this.sharedUniforms.uColCyan,uColMagenta:this.sharedUniforms.uColMagenta};let e=this._track(new t.ShaderMaterial(Object.assign({uniforms:this._windArcUniforms,vertexShader:`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        uniform float uAlpha; uniform vec3 uColCore; uniform vec3 uColCyan; uniform vec3 uColMagenta; varying vec2 vUv;
        void main() {
          float edge = 1.0 - abs(vUv.y - 0.5) * 2.0;
          float ends = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.72, vUv.x);
          vec3 col = mix(uColCyan * 1.15, uColMagenta * 1.15, vUv.x);
          col = mix(col, uColCore * 1.25, smoothstep(0.55, 0.95, vUv.x) * 0.55);
          gl_FragColor = vec4(col, edge * ends * uAlpha);
        }
      `,side:t.DoubleSide},this._additiveOpts())));this.windArcsMesh=new t.Mesh(this._shared.windArcsGeo,e),this.group.add(this.windArcsMesh)}_buildLayer21_SupernovaCrossFlare(){this._flareUniforms={uAlpha:{value:0},uColCore:this.sharedUniforms.uColCore,uColCyan:this.sharedUniforms.uColCyan,uColMagenta:this.sharedUniforms.uColMagenta};let e=this._track(new t.ShaderMaterial(Object.assign({uniforms:this._flareUniforms,vertexShader:`varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        uniform float uAlpha;
        uniform vec3 uColCore; uniform vec3 uColCyan; uniform vec3 uColMagenta;
        varying vec2 vUv;
        void main() {
          float r2 = dot(vUv, vUv); if (r2 > 1.0) discard;
          float r = sqrt(r2);
          float crossH = exp(-abs(vUv.y) * 28.0) * smoothstep(1.0, 0.0, abs(vUv.x));
          float crossV = exp(-abs(vUv.x) * 28.0) * smoothstep(1.0, 0.0, abs(vUv.y));
          float d1 = exp(-abs(vUv.x - vUv.y) * 24.0) * smoothstep(0.78, 0.0, r) * 0.45;
          float d2 = exp(-abs(vUv.x + vUv.y) * 24.0) * smoothstep(0.78, 0.0, r) * 0.45;
          float core = exp(-r2 * 18.0) * 0.72;
          vec3 col = mix(uColCyan * 1.15, uColMagenta * 1.15, 0.5 + 0.5 * sin(atan(vUv.y, vUv.x + 1e-6) * 2.0));
          col = mix(col, uColCore * 1.32, clamp(core + (crossH + crossV) * 0.45, 0.0, 1.0));
          float a = clamp((crossH + crossV + d1 + d2 + core) * uAlpha, 0.0, 0.85);
          if (a < 0.01) discard;
          gl_FragColor = vec4(col, a);
        }
      `,side:t.DoubleSide},this._additiveOpts())));this.flareGroup=new t.Mesh(this._shared.flareGeo,e),this.flareGroup.position.y=.68,this.flareGroup.renderOrder=6,this.group.add(this.flareGroup)}setParams(e){Object.assign(this.params,e),this.group.scale.setScalar(this.params.scale),this.sharedUniforms.uBillow.value=this.params.billow,this.sharedUniforms.uRim.value=this.params.rim,this.sharedUniforms.uVibrance.value=this.params.vibrance,this.sharedUniforms.uColCore.value.set(this.params.colCore),this.sharedUniforms.uColFire.value.set(this.params.colFire),this.sharedUniforms.uColMagenta.value.set(this.params.colMagenta),this.sharedUniforms.uColCyan.value.set(this.params.colCyan),this.sharedUniforms.uColVoid.value.set(this.params.colVoid),this.sharedUniforms.uColShadow.value.set(this.params.colShadow),this.setProgress(this.progress)}update(e){this.progress=(this.progress+e*this.params.speed/this.duration)%1,this.setProgress(this.progress)}setProgress(e){this.progress=Math.max(0,Math.min(1,e));let t=this.progress;this.sharedUniforms.uTime.value=t*this.duration,this.sharedUniforms.uProgress.value=t,this.group.scale.setScalar(this.params.scale);let n=Math.min(1,t/.12)**1.85,r=Math.min(1,Math.max(0,t/.032)),i=r*r*(3-2*r);if(this.projectileHead.visible=t>5e-4&&t<.135,this.projectileHead.visible){this.projectileHead.position.set(-5.6*(1-n),6.2*(1-n)+.14*n,-.5*(1-n)),this.projectileHead.lookAt(0,.14,0);let e=t<.115?1:Math.max(0,1-(t-.115)/.02),r=i*e,a=(.45+.55*i)*e;this.projectileHead.scale.set(.098*a,.098*a,.52*a),this.projectileHead.material.uniforms.uAlpha.value=r}if(this.helixMesh.visible=t>5e-4&&t<.165,this.helixMesh.visible){this._helixUniforms.uHead.value=n,this._helixUniforms.uTail.value=Math.max(0,(t-.048)/.112);let e=t<.128?1:Math.max(0,1-(t-.128)/.037);this._helixUniforms.uAlpha.value=i*e}let a=t>=.118;if(this.groundGlow.visible=a,a){let e=(t-.118)/.882,n=1-(1-Math.min(1,e/.065))**4,r=1-Math.max(0,(e-.6)/.4)**2.2;this._groundUniforms.uExpand.value=.24+n*.76,this._groundUniforms.uIntensity.value=Math.min(1,e*26)*r,this._groundUniforms.uCool.value=1-(1-e)**1.9}this.impactRings.visible=t>.118&&t<.58;let o=(t-.118)/.17;if(this.eruptionPillar.visible=o>0&&o<1,this.eruptionPillar.visible){let e=1-(1-Math.min(1,o*2.6))**4,t=1-Math.max(0,(o-.22)/.78)**1.6,n=.65+e*1.55;this.eruptionPillar.scale.set(n,.55+e*1.32,n),this._pillarUniforms.uAlpha.value=Math.min(1,o*8)*t*.5}let s=(t-.118)/.078;if(this.voidGroup.visible=s>0&&s<1,this.voidGroup.visible){let e=1-(1-Math.min(1,s*3.5))**3.5,t=1-Math.max(0,(s-.42)/.58)**2.2,n=.52*e*t;this.voidGroup.position.set(0,.56+s*.12,0),this.voidCore.scale.set(n*1.08,n*.94,n*1.08),this.voidCore.rotation.y=s*4.2,this.voidAccretion.scale.setScalar(.45+e*.55),this.voidAccretion.rotation.z=s*5.8,this._voidUniforms.uAlpha.value=Math.min(1,s*10)*t}let c=t>.135&&t<.64;if(this.coreFireBillows.visible=c,c){let e=Math.max(0,1-Math.max(0,t-.145)/.1),n=this.coreFireBillows._sortState;for(let r=0;r<this._coreBillowDefs.length;r++){let[i,a,o,s,c,l,,u,d]=this._coreBillowDefs[r],f=(t-.138-c*.65)/(l*.96);if(f<=0||f>=1){n.lives[r]=0;continue}n.lives[r]=f;let p=1-(1-Math.min(1,f*4.4))**4.2,m=Math.sin(Math.min(1,f*3.8)*Math.PI)*.12,h=1-Math.max(0,(f-.56)/.44)**1.8*.36,g=s*(.36+.92*p+m)*h,_=.5+.76*p+m*.45,v=(1-(1-f)**3)*.92;n.px[r]=i*_+u*e,n.py[r]=a*(.55+.58*p)+v,n.pz[r]=o*_+d*e,n.rx[r]=f*.45,n.ry[r]=r*.7+f*.55,n.rz[r]=f*.35,n.sx[r]=g*1.08,n.sy[r]=g*.95,n.sz[r]=g*1.08}n.dirty=!0,this.coreFireBillows._applySort(this._lastCamera)}let l=t>.135&&t<1;if(this.prismaticClouds.visible=l,l){let e=1-(1-Math.max(0,Math.min(1,(t-.145)/.84)))**3.6;this._cloudUniforms.uDomeBaseY.value=e*1.85;let n=this.prismaticClouds._sortState,r=0;for(let e=0;e<this._cloudDefs.length;e++){let[i,a,o,s,,c,l,u]=this._cloudDefs[e],d=(t-.138-c*.65)/(l*1.08);if(d<=0||d>=1){n.lives[e]=0;continue}n.lives[e]=d,d>r&&(r=d);let f=1-(1-Math.min(1,d*4.8))**4.2,p=Math.sin(Math.min(1,d*4)*Math.PI)*.13,m=1-(1-d)**3.6,h=.45+.92*f+p*.55+.2*m,g=m*1.85,_=Math.sin(m*3.4+u)*.3*m,v=Math.cos(m*3+u)*.3*m,y=a*(.46+.76*f+p*.25)+g,b=s*(.34+.92*f+p+.2*m);n.px[e]=i*h+_,n.py[e]=y,n.pz[e]=o*h+v,n.rx[e]=m*.34+e*.2,n.ry[e]=e*.55-m*.44,n.rz[e]=m*.22;let x=1+(1-f)*.22;n.sx[e]=b*1.06*x,n.sy[e]=b*(.98+m*.18),n.sz[e]=b*1.06*x}let i=r<=.5;n.opaqueCull=i;let a=i?this._cloudOpaqueMat:this._cloudFadeMat;this.prismaticClouds.material!==a&&(this.prismaticClouds.material=a),n.dirty=!0,this.prismaticClouds._applySort(this._lastCamera),c&&(this.coreFireBillows._sortState.dirty=!0,this.coreFireBillows._applySort(this._lastCamera))}this.basePlumes.visible=t>.145&&t<.88;let u=(t-.125)/.24;if(this.plasmaLightning.visible=u>0&&u<1,this.plasmaLightning.visible){let e=1-(1-u)**3.4;this.plasmaLightning.scale.setScalar(.72+e*.56),this.plasmaLightning.rotation.y=u*1.85,this._lightningUniforms.uAlpha.value=Math.sin(u*Math.PI)*.62}let d=(t-.18)/.4;if(this.crownMesh.visible=d>0&&d<1,this.crownMesh.visible){let e=1-(1-d)**1.8;this._crownUniforms.uHead.value=Math.min(1,e*1.65),this._crownUniforms.uTail.value=Math.max(0,(e-.34)*1.52),this._crownUniforms.uAlpha.value=Math.sin(d*Math.PI)*.94,this.crownMesh.scale.setScalar(.86+e*.32),this.crownMesh.rotation.y=e*.82}let f=(t-.44)/.56;if(this.auroraGroup.visible=f>0&&f<1,this.auroraGroup.visible){let e=Math.max(1-Math.max(0,(f-.45)/.55),1e-4)**1.35;this._auroraUniforms.uFade.value=Math.sin(f*Math.PI)*.92*e,this.auroraGroup.rotation.y=f*.85;let t=.86+f*.38;this.auroraGroup.scale.set(t,.84+f*.46,t),this.auroraGroup.position.y=(1-(1-f)**3.2)*.72}let p=(t-.135)/.36;if(this.orbitalGroup.visible=p>0&&p<1,this.orbitalGroup.visible){let e=1-(1-p)**3.6;this.orbitalGroup.scale.setScalar(1.42+e*1.85),this.orbitalGroup.rotation.y=p*4.4,this._orbitalUniforms.uAlpha.value=Math.sin(p*Math.PI)*.66}this.radialRays.visible=t>.118&&t<.438,this.radialRays.visible&&(this.radialRays.count=Math.min(this._shared.rayMaxCount,Math.max(1,Math.round(this._shared.rayBaseCount*this.params.particles)))),this.velocityStreaks.visible=t>.12&&t<.64,this.velocityStreaks.visible&&(this.velocityStreaks.count=Math.min(this._shared.streakMaxCount,Math.max(1,Math.round(this._shared.streakBaseCount*this.params.particles)))),this.glowingDebris.visible=t>.125&&t<.56,this.glowingDebris.visible&&(this.glowingDebris.count=Math.min(this._shared.debrisMaxCount,Math.max(1,Math.round(this._shared.debrisBaseCount*this.params.particles))));let m=(t-.145)/.34;if(this.windArcsMesh.visible=m>0&&m<1,this.windArcsMesh.visible){let e=.62+(1-(1-m)**3.6)*1.06;this.windArcsMesh.scale.set(e,1,e),this.windArcsMesh.rotation.y=m*1.85,this._windArcUniforms.uAlpha.value=Math.sin(m*Math.PI)*.78}let h=(t-.118)/.054;if(this.flareGroup.visible=h>0&&h<1,this.flareGroup.visible){let e=Math.sin(Math.min(1,h*2.8)*Math.PI*.5)*(1-h)**1.7,t=.52+(1-(1-h)**3.6)*1.38;this.flareGroup.scale.setScalar(t),this.flareGroup.rotation.y=h*1.8,this._flareUniforms.uAlpha.value=e*.76}}reset(){return this.progress=0,this._playing=!0,this.setProgress(0),this}play(){return this._playing=!0,this}get isFinished(){return this.progress>=1}static disposeSharedAssets(){if(e._shared){for(let t of e._shared.disposables)t&&typeof t.dispose==`function`&&t.dispose();e._shared=null}}dispose(){for(let e of this._disposables)e&&typeof e.dispose==`function`&&e.dispose();this._disposables.length=0}};let g=0;function _(e={}){return{size:l(e.size,.25,2,1),speed:l(e.speed,.25,2,1)}}return e.COLORFUL_BIG_EXPLOSION=u,e.ColorfulBigExplosionVFX=h,e.createColorfulBigExplosionEffect=function(e,n={}){let{duration:r,start:i,end:a}=u,o={start:i,end:a,...e.lifecycle},s=p(n),c=0,l=!1,d=null,f=new t.Group;f.name=e.id,f.scale.setScalar(s.size);function p(e){return{color:`#ff5a14`,density:1,detail:1,..._(e)}}function m(e){!l&&Number.isFinite(e)&&(c=t.MathUtils.clamp(e,0,r),f.visible=c<r,c>0&&f.visible&&!d&&(d=new h({scale:1,duration:r}),f.add(d.group),g++),f.visible&&d&&d.setProgress(c/r))}return{group:f,lifecycle:o,duration:r,get settings(){return s},get elapsed(){return c},get finished(){return l||c>=r},get phase(){return this.finished?`finished`:c<o.start?`starting`:c>=r-o.end?`ending`:`active`},seek:m,reset(){m(0)},update(e){!this.finished&&Number.isFinite(e)&&e>0&&m(c+e*s.speed)},setOptions(e={}){l||(s=p({...s,...e}),f.scale.setScalar(s.size),!this.finished&&d&&d.setProgress(c/r))},dispose(){l||(l=!0,f.visible=!1,f.removeFromParent(),d&&(d.dispose(),d=null,--g===0&&h.disposeSharedAssets()))}}},e.normalizeColorfulBigExplosionOptions=_,e})({},e);t.COLORFUL_BIG_EXPLOSION,t.ColorfulBigExplosionVFX;var n=t.createColorfulBigExplosionEffect;t.normalizeColorfulBigExplosionOptions;var r={size:1,speed:1};function i(e={}){return n({id:`colorful-big-explosion`,lifecycle:{start:.3127,end:.954}},{...r,...e})}export{i as default,r as defaultOptions};