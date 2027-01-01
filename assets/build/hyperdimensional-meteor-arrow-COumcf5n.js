import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);function l(e,t,n,r){return typeof e==`number`&&Number.isFinite(e)?Math.min(n,Math.max(t,e)):r}let[u,d,f,p]=[{key:`quantity`,label:`流星箭數量`,min:12,max:60,step:1,default:60,meaning:`Number of arrows and corresponding impacts, spread across the original cast.`},{key:`arrowSize`,label:`流星箭大小`,min:.5,max:1.75,step:.05,default:1,meaning:`Scale of the arrow and its trail; does not move the landing point.`},{key:`blastSize`,label:`爆炸大小`,min:.5,max:1.5,step:.05,default:1,meaning:`Size and spread of the effects around each landing point.`},{key:`blastGlow`,label:`爆炸光暈`,min:0,max:2,step:.05,default:1,meaning:`Brightness of the outer impact glow and shock rings; the central flash remains.`}];function m(e={}){let t=t=>l(e[t.key],t.min,t.max,t.default);return{quantity:Math.round(t(u)),arrowSize:t(d),blastSize:t(f),blastGlow:t(p)}}let h=Object.freeze({duration:7.5,seed:9187,color:`#ff7b14`,maxParticles:1155});var g=class{constructor(){this.duration=h.duration,this.time=0,this._lastEvalTime=-1,this._dirty=!0,this.arrowSize=this.blastSize=this.blastGlow=1,this.quantity=60,this.selectedMeteors=null,this.params={portalColor:`#1b3dff`,portalAccent:`#d946ef`,meteorColor:`#ff7b14`,explosionColor:`#a855f7`,portalCount:7,dissolveGlow:1.4,seed:h.seed},this.root=new t.Group,this.root.name=`HyperDimensionalMeteorShowerVFX`,this._v1=new t.Vector3,this._v2=new t.Vector3,this._v3=new t.Vector3,this._v4=new t.Vector3,this._q1=new t.Quaternion,this._q2=new t.Quaternion,this._m1=new t.Matrix4,this._euler=new t.Euler,this._up=new t.Vector3(0,1,0),this._fwd=new t.Vector3(0,0,1),this._col1=new t.Color,this._col2=new t.Color,this._col3=new t.Color,this._colSpikeBlueRef=new t.Color(1920728),this._colSpikeMagRef=new t.Color(0xe879f9),this._colWhite=new t.Color(0xffffff),this._textures={},this._geometries={},this._materials={},this._createProceduralTextures(),this._createGeometries(),this._buildSchedule(),this._buildAllLayers(),this.setTime(0)}_mulberry32(e){let t=e>>>0;return function(){t|=0,t=t+0x6d2b79f5|0;let e=Math.imul(t^t>>>15,1|t);return(((e=e+Math.imul(e^e>>>7,61|e)^e)^e>>>14)>>>0)/4294967296}}_clamp01(e){return e<0?0:e>1?1:e}_smoothstep(e,t,n){let r=this._clamp01((n-e)/(t-e));return r*r*(3-2*r)}_easeOutBack(e){let t=this._clamp01(e)-1;return 1+2.70158*t*t*t+1.70158*t*t}_initInstanceColor(e,n){e.instanceColor=new t.InstancedBufferAttribute(new Float32Array(n*3),3),e.instanceColor.setUsage(t.DynamicDrawUsage),e.userData.maxCap=n}_commitInst(e,t,n){let r=e.userData.maxCap||e.instanceMatrix.array.length/16,i=t>r?r:t<0?0:t;e.count=i,e.visible=i>0,i>0&&(this._commitAttr(e.instanceMatrix,i,16),n&&e.instanceColor&&this._commitAttr(e.instanceColor,i,3))}_commitAttr(e,t,n){t>0&&(e.clearUpdateRanges(),e.addUpdateRange(0,t*n),e.needsUpdate=!0)}_createProceduralTextures(){let e=document.createElement(`canvas`);e.width=256,e.height=256;let n=e.getContext(`2d`),r=n.createImageData(256,256),i=r.data,a=(e,t)=>{let n=Math.sin(e*127.1+t*311.7)*43758.5453123;return n-Math.floor(n)},o=(e,t,n)=>{let r=Math.floor(e),i=Math.floor(t),o=e-r,s=t-i,c=o*o*(3-2*o),l=s*s*(3-2*s),u=(r%n+n)%n,d=(u+1)%n,f=(i%n+n)%n,p=(f+1)%n,m=a(u,f),h=a(d,f),g=a(u,p),_=a(d,p);return m+(h-m)*c+(g-m)*l+(m-h-g+_)*c*l};for(let e=0;e<256;e++)for(let t=0;t<256;t++){let n=t/256,r=e/256,a=0,s=.5,c=4;for(let e=0;e<4;e++)a+=s*o(n*c,r*c,c),c*=2,s*=.5;let l=o(n*10+a*1.6,r*3,10),u=(n-.5)*2,d=(r-.5)*2,f=this._clamp01(Math.sqrt(u*u+d*d)),p=(e*256+t)*4;i[p]=Math.floor(this._clamp01(a)*255),i[p+1]=Math.floor(this._clamp01(l)*255),i[p+2]=Math.floor(f*255),i[p+3]=255}n.putImageData(r,0,0);let s=new t.CanvasTexture(e);s.wrapS=t.RepeatWrapping,s.wrapT=t.RepeatWrapping,s.generateMipmaps=!1,s.minFilter=t.LinearFilter,this._textures.dissolve=s;let c=document.createElement(`canvas`);c.width=512,c.height=512;let l=c.getContext(`2d`);l.fillStyle=`#000000`,l.fillRect(0,0,512,512);let u=this._mulberry32(4242);l.fillStyle=`#00e800`;for(let e=0;e<220;e++){let e=u()*512,t=u()*512,n=1+u()*2.1;l.globalAlpha=.45+u()*.55,l.beginPath(),l.arc(e,t,n,0,Math.PI*2),l.fill()}l.strokeStyle=`#0000ff`,l.fillStyle=`#0000ff`;for(let e=0;e<28;e++){let e=24+u()*464,t=24+u()*464,n=10+u()*22;l.globalAlpha=.85+u()*.15,l.lineWidth=2.2,l.beginPath(),l.moveTo(e-n,t),l.lineTo(e+n,t),l.moveTo(e,t-n),l.lineTo(e,t+n);let r=n*.48;l.moveTo(e-r,t-r),l.lineTo(e+r,t+r),l.moveTo(e-r,t+r),l.lineTo(e+r,t-r),l.stroke(),l.beginPath(),l.arc(e,t,3.2,0,Math.PI*2),l.fill()}let d=new t.CanvasTexture(c);d.wrapS=t.RepeatWrapping,d.wrapT=t.RepeatWrapping,d.generateMipmaps=!1,d.minFilter=t.LinearFilter,this._textures.stars=d;let f=document.createElement(`canvas`);f.width=192,f.height=192;let p=f.getContext(`2d`);p.clearRect(0,0,192,192),p.translate(96,96);for(let e=0;e<2;e++){let t=e===0?70:81;p.beginPath();for(let n=0;n<=64;n++){let r=n/64*Math.PI*2,i=t+(Math.sin(r*5+.7)*6.5+Math.cos(r*11-.4)*3.8+Math.sin(r*17)*2.2)*(e===0?1:1.35),a=Math.cos(r)*i,o=Math.sin(r)*i;n===0?p.moveTo(a,o):p.lineTo(a,o)}p.closePath(),p.strokeStyle=e===0?`rgba(255,255,255,0.95)`:`rgba(200,225,255,0.55)`,p.lineWidth=e===0?8.5:3.5,p.stroke()}for(let e=0;e<18;e++){let t=e/18*Math.PI*2+Math.sin(e*4.3)*.16,n=42+e%3*9,r=81+e*7%13;p.strokeStyle=`rgba(255,255,255,0.72)`,p.lineWidth=e%3==0?2.8:1.4,p.beginPath(),p.moveTo(Math.cos(t)*n,Math.sin(t)*n),p.lineTo(Math.cos(t)*r,Math.sin(t)*r),p.stroke()}let m=new t.CanvasTexture(f);m.generateMipmaps=!1,m.minFilter=t.LinearFilter,this._textures.shockRing=m;let h=document.createElement(`canvas`);h.width=512,h.height=512;let g=h.getContext(`2d`);g.fillStyle=`#000000`,g.fillRect(0,0,512,512),g.translate(256,256);let _=g.createRadialGradient(0,0,4,0,0,238);_.addColorStop(0,`rgba(0,0,255,0.95)`),_.addColorStop(.32,`rgba(0,0,255,0.60)`),_.addColorStop(.72,`rgba(0,0,255,0.18)`),_.addColorStop(1,`rgba(0,0,0,0)`),g.fillStyle=_,g.beginPath(),g.arc(0,0,238,0,Math.PI*2),g.fill();let v=this._mulberry32(7331),y=(e,t,n,r,i,a,o,s)=>{let c=e,l=t,u=n,d=r/a;g.lineCap=`round`;for(let e=0;e<a;e++){let t=e/a,n=Math.max(.45,i*(1-t)**1.35);u+=(v()-.5)*(.42+t*.25);let f=d*(.75+v()*.55),p=c+Math.cos(u)*f,m=l+Math.sin(u)*f;if(p*p+m*m>60516)break;if(g.strokeStyle=o,g.lineWidth=n,g.beginPath(),g.moveTo(c,l),g.lineTo(p,m),g.stroke(),s>0&&e>0&&e<a-1&&v()<(s===2?.55:.42)){let e=v()<.5?1:-1,t=u+e*(.38+v()*.52);y(p,m,t,r*(.42+v()*.25),n*.72,Math.max(3,a-2),s===2?`rgba(255,140,0,0.92)`:`rgba(0,255,0,0.88)`,s-1)}c=p,l=m}};g.globalCompositeOperation=`lighter`;for(let e=0;e<18;e++){let t=e/18*Math.PI*2+(v()-.5)*.22,n=140+v()*105;y(Math.cos(t)*4,Math.sin(t)*4,t,n,2.5+v()*.9,9,`rgba(255,90,0,0.98)`,2)}for(let e=0;e<26;e++){let e=v()*Math.PI*2,t=14+v()*55;y(Math.cos(e)*t,Math.sin(e)*t,e+(v()-.5)*.7,55+v()*90,1.25,6,`rgba(0,255,0,0.82)`,1)}g.strokeStyle=`rgba(0,220,0,0.55)`;for(let e=0;e<3;e++){let t=38+e*44;for(let n=0;n<10;n++){if(v()<.35)continue;let r=n/10*Math.PI*2+v()*.2;g.lineWidth=.95-e*.15,g.beginPath();for(let e=0;e<=5;e++){let n=r+e*.085,i=t+(v()-.5)*7.5;e===0?g.moveTo(Math.cos(n)*i,Math.sin(n)*i):g.lineTo(Math.cos(n)*i,Math.sin(n)*i)}g.stroke()}}g.globalCompositeOperation=`source-over`;let b=new t.CanvasTexture(h);b.generateMipmaps=!1,b.minFilter=t.LinearFilter,this._textures.scorch=b}_createGeometries(){let e=()=>{let e=[0,0,0],n=[.5,.5],r=[];for(let t=0;t<=28;t++){let r=t/28*Math.PI*2,i=Math.cos(r),a=Math.sin(r),o=Math.abs(i)**.68*Math.sign(i),s=1+.1*Math.sin(r*7+.5)+.065*Math.cos(r*13-.3),c=o*1.85*s,l=a*.64*(1+.22*Math.sin(r*3+.4))*(1-.35*Math.abs(i));e.push(c,l,0),n.push(.5+c/4.1,.5+l/1.65)}for(let e=1;e<=28;e++)r.push(0,e,e+1);let i=new t.BufferGeometry;return i.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),i.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),i.setIndex(r),i.computeVertexNormals(),i},n=()=>{let e=[],n=[],r=[];for(let t=0;t<=30;t++){let r=t/30*Math.PI*2,i=Math.cos(r),a=Math.sin(r),o=Math.abs(i)**.68*Math.sign(i),s=1+.08*Math.sin(r*7+.5),c=1+.2*Math.sin(r*7+.5)+.13*Math.cos(r*13-.3),l=(1+.22*Math.sin(r*3+.4))*(1-.35*Math.abs(i)),u=o*1.66*s,d=a*.57*l,f=o*2.26*c,p=a*.8*l;e.push(u,d,0,f,p,0),n.push(t/30,0,t/30,1)}for(let e=0;e<30;e++){let t=e*2;r.push(t,t+1,t+2,t+2,t+1,t+3)}let i=new t.BufferGeometry;return i.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),i.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),i.setIndex(r),i.computeVertexNormals(),i};this._geometries.portalCore=e(),this._geometries.portalBorder=n(),this._geometries.portalSlit=new t.PlaneGeometry(5,.4,1,1),this._geometries.portalRing=new t.RingGeometry(1.04,1.18,24);let r=[new t.Vector2(.001,1.2),new t.Vector2(.085,.45),new t.Vector2(.095,-.35),new t.Vector2(.075,-1.35),new t.Vector2(.035,-2.05),new t.Vector2(.001,-2.25)],i=new t.LatheGeometry(r,8);i.rotateX(Math.PI/2),i.computeVertexNormals(),this._geometries.meteorCore=i;let a=()=>{let e=[],n=[],r=[];e.push(0,0,1.72),n.push(0,1);for(let t=0;t<8;t++){let r=t/8*Math.PI*2,i=t%2==0,a=i?.25:.13;e.push(Math.cos(r)*a,Math.sin(r)*a,i?.66:.74),n.push(i?.72:.35,.68)}for(let t=0;t<8;t++){let r=t/8*Math.PI*2,i=t%2==0,a=i?.56:.15,o=i?-.68:-.14;e.push(Math.cos(r)*a,Math.sin(r)*a,o),n.push(i?1:.32,i?.02:.28)}e.push(0,0,-.04),n.push(0,.32);for(let e=0;e<8;e++){let t=(e+1)%8,n=1+e,i=1+t,a=9+e,o=9+t;r.push(0,n,i),r.push(n,a,i),r.push(i,a,o),r.push(a,17,o)}let i=new t.BufferGeometry;return i.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),i.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),i.setIndex(r),i.computeVertexNormals(),i};this._geometries.meteorSheath=a();let o=()=>{let e=new t.BufferGeometry,n=.38,r=.14,i=[-.38,0,0,n,0,0,-.14,0,-1,r,0,-1,0,-.38,0,0,n,0,0,-.14,-1,0,r,-1];return e.setAttribute(`position`,new t.Float32BufferAttribute(i,3)),e.setAttribute(`uv`,new t.Float32BufferAttribute([0,1,1,1,0,0,1,0,0,1,1,1,0,0,1,0],2)),e.setIndex([0,2,1,1,2,3,4,6,5,5,6,7]),e.computeVertexNormals(),e};this._geometries.meteorTrail=o(),this._geometries.cloudSphere=new t.SphereGeometry(1,14,10),this._geometries.smokeSphere=new t.SphereGeometry(1,10,8);let s=[new t.Vector2(.001,0),new t.Vector2(.28,.04),new t.Vector2(.21,.18),new t.Vector2(.13,.42),new t.Vector2(.065,.72),new t.Vector2(.001,1)],c=new t.LatheGeometry(s,7);c.computeVertexNormals(),this._geometries.burstSpike=c;let l=new t.SphereGeometry(.24,5,4),u=l.attributes.position;for(let e=0;e<u.count;e++){let t=u.getX(e),n=u.getY(e),r=u.getZ(e),i=Math.sqrt(t*t+n*n+r*r)||1,a=t/i,o=n/i,s=r/i,c=.72+.42*Math.abs(Math.sin(a*3.7+o*5.1+s*4.3));u.setXYZ(e,t*c*1.28,n*c*.72,r*c)}l.computeVertexNormals(),this._geometries.rock=l;let d=new t.ConeGeometry(.055,1,4,1);d.rotateX(Math.PI/2),this._geometries.spark=d;let f=new t.PlaneGeometry(2,2);f.rotateX(-Math.PI/2),this._geometries.disc=f;let p=()=>{let e=[],n=[],r=[],i=0,a=[[0,0,0],[0,Math.PI/2,0],[Math.PI/2,0,Math.PI/4]],o=new t.Quaternion,s=new t.Euler,c=new t.Vector3,l=[[-1,-1,0,0,0],[1,-1,0,1,0],[-1,1,0,0,1],[1,1,0,1,1]];for(let t of a){o.setFromEuler(s.set(t[0],t[1],t[2]));for(let t of l)c.set(t[0],t[1],t[2]).applyQuaternion(o),e.push(c.x,c.y,c.z),n.push(t[3],t[4]);r.push(i,i+1,i+2,i+2,i+1,i+3),i+=4}let u=new t.BufferGeometry;return u.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),u.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),u.setIndex(r),u};this._geometries.impactFlash=p(),this._geometries.energyArc=new t.RingGeometry(.93,1,24);let m=new t.ConeGeometry(.036,1,4,1);m.translate(0,.5,0),this._geometries.energyStreak=m;let h=new t.SphereGeometry(.14,4,2);h.scale(.68,1.85,.68),h.computeVertexNormals(),this._geometries.dimShard=h}_buildSchedule(){let e=this._mulberry32(this.params.seed);this.targetCenter=new t.Vector3(1.2,.05,1.8),this.portalSlots=[{pos:new t.Vector3(-3.4,7.8,-3.6),roll:.22,scale:1.12,ax:1.12,ay:1.24,openAt:.06,closeAt:5.62},{pos:new t.Vector3(.9,9.2,-4.1),roll:-.12,scale:1.22,ax:1.16,ay:1.26,openAt:.2,closeAt:5.72},{pos:new t.Vector3(-5.6,6.4,-2.4),roll:.28,scale:.92,ax:.98,ay:1.18,openAt:.35,closeAt:5.58},{pos:new t.Vector3(3.9,9.6,-3.1),roll:-.22,scale:.98,ax:1.06,ay:1.2,openAt:.5,closeAt:5.82},{pos:new t.Vector3(-1.2,7,-2.4),roll:.14,scale:.96,ax:1.02,ay:1.24,openAt:.66,closeAt:5.7},{pos:new t.Vector3(2.2,7.5,-2.5),roll:-.16,scale:.9,ax:1.04,ay:1.22,openAt:.82,closeAt:5.88},{pos:new t.Vector3(-4.2,9.5,-4.7),roll:.24,scale:1.02,ax:.98,ay:1.22,openAt:.98,closeAt:5.78},{pos:new t.Vector3(-.3,10.6,-4.9),roll:-.08,scale:1.08,ax:1.14,ay:1.22,openAt:1.1,closeAt:5.92},{pos:new t.Vector3(4.6,7.8,-2.5),roll:-.24,scale:.86,ax:.98,ay:1.18,openAt:1.2,closeAt:5.96}];let n=new t.Vector3,r=new t.Vector3,i=new t.Matrix4,a=new t.Quaternion,o=new t.Vector3(0,1,0);for(let s=0;s<this.portalSlots.length;s++){let c=this.portalSlots[s];c.aimDir=new t.Vector3(this.targetCenter.x+(e()-.5)*1.4,this.targetCenter.y,this.targetCenter.z+(e()-.5)).sub(c.pos).normalize(),n.crossVectors(o,c.aimDir).normalize(),r.crossVectors(c.aimDir,n).normalize(),i.makeBasis(n,r,c.aimDir),c.quat=new t.Quaternion().setFromRotationMatrix(i),a.setFromAxisAngle(c.aimDir,c.roll),c.quat.premultiply(a),c.localRight=new t.Vector3(1,0,0).applyQuaternion(c.quat),c.localUp=new t.Vector3(0,1,0).applyQuaternion(c.quat),c.backOffset=c.pos.clone().addScaledVector(c.aimDir,-.04),c.frontSlitPos=c.pos.clone().addScaledVector(c.aimDir,.06),c.frontRingPos=c.pos.clone().addScaledVector(c.aimDir,.22)}this.maxMeteors=60,this.meteors=[];for(let n=0;n<this.maxMeteors;n++){let r=n%this.portalSlots.length,i=1.5+n/this.maxMeteors*3.88+(e()-.5)*.06,a=.36+e()*.14,o=this.portalSlots[r],s=o.aimDir.x*.14,c=o.aimDir.y*.14,l=o.aimDir.z*.14,u=new t.Vector3(o.pos.x+s,o.pos.y+c,o.pos.z+l),d=e()*Math.PI*2,f=Math.sqrt(e())*3.7,p=new t.Vector3(this.targetCenter.x+Math.cos(d)*f*1.18,.05,this.targetCenter.z+Math.sin(d)*f*.86),m=.86+e()*.44,h=i+a;this.meteors.push({id:n,portalIdx:r,launchTime:i,flightDur:a,invFlightDur:1/a,impactTime:h,localU:0,localV:0,ox:s,oy:c,oz:l,start:u,target:p,scale:m})}this.explosions=[];let s=new t.Vector3(0,1,0);for(let n=0;n<this.maxMeteors;n++){let r=this.meteors[n],i=n%3==0,a=[],o=i?4:2;for(let t=0;t<o;t++){let n=t/o*Math.PI*2+e()*.9,r=t===0?.08:.62+e()*.88;a.push({ox:Math.cos(n)*r,oy:t===0?.78:.3+e()*1.05,oz:Math.sin(n)*r,r:t===0?i?1.42+e()*.28:1.02+e()*.22:.56+e()*.54,delay:t*.022,rotY:e()*Math.PI*2})}let c=[],l=i?9:4;for(let n=0;n<l;n++){let r=n/l*Math.PI*2+(e()-.5)*.38,a=i&&n<3,o=a?.14+e()*.42:.48+e()*.85,u=new t.Vector3(Math.cos(r)*Math.cos(o),Math.sin(o),Math.sin(r)*Math.cos(o)).normalize(),d=new t.Quaternion().setFromUnitVectors(s,u);c.push({dir:u,quat:d,len:(a?4.2:i?2.5:1.75)+e()*(a?1.8:1.3),width:(a?.95:.68)+e()*.45,tint:e()})}let u=[],d=i?2:0;for(let n=0;n<d;n++){let r=new t.Quaternion().setFromEuler(new t.Euler(Math.PI*.5+(e()-.5)*.44,e()*Math.PI*2,(e()-.5)*.4));u.push({quat:r,maxR:(n===0?2.15:1.72)+e()*.52,yOff:1.05+n*.48+e()*.28,dirSign:n%2==0?1:-1,phase:e()*6.28})}let f=[],p=i?7:3;for(let n=0;n<p;n++){let r=n/p*Math.PI*2+(e()-.5)*.45,a=.12+e()*1.08,o=new t.Vector3(Math.cos(r)*Math.cos(a),Math.sin(a),Math.sin(r)*Math.cos(a)).normalize(),c=new t.Quaternion().setFromUnitVectors(s,o);f.push({dir:o,quat:c,len:(i?2.8:1.8)+e()*2.2,spd:4.5+e()*4.2,tint:e()})}let m=[],h=i?4:2;for(let t=0;t<h;t++){let n=e()*Math.PI*2,r=3.8+e()*6.2;m.push({vx:Math.cos(n)*r,vy:5.8+e()*6.8,vz:Math.sin(n)*r,rx:(e()-.5)*13,ry:(e()-.5)*13,scale:t===0&&i?1.15+e()*.35:.42+e()*.55})}let g=[],_=i?3:1;for(let t=0;t<_;t++){let t=e()*Math.PI*2,n=3.2+e()*5.2;g.push({vx:Math.cos(t)*n,vy:5.2+e()*6.2,vz:Math.sin(t)*n,rx:(e()-.5)*14,ry:(e()-.5)*14,scale:(i?.95:.68)+e()*.85,tint:e()})}let v=[],y=i?5:2;for(let t=0;t<y;t++){let t=e()*Math.PI*2,n=.25+e()*1.9;v.push({ox:Math.cos(t)*n,oz:Math.sin(t)*n,spdY:1.2+e()*2.2,driftX:(e()-.5)*.6,driftZ:(e()-.5)*.6,scale:.45+e()*.55,delay:.05+e()*.35,tint:e()})}this.explosions.push({meteorIdx:n,pos:r.target.clone(),time:r.impactTime,scale:r.scale*(i?1.22:.84),crackRot:e()*Math.PI*2,isMajor:i,puffs:a,spikes:c,arcs:u,streaks:f,rocks:m,shards:g,crackSparks:v})}this.suctionMotes=[];for(let t=0;t<84;t++)this.suctionMotes.push({portalIdx:t%this.portalSlots.length,ang:e()*Math.PI*2,dist:1.8+e()*2.7,elev:(e()-.5)*1.5,phase:e(),speed:.82+e()*.75,size:.62+e()*.58});this.impactOrder=this.meteors.slice().sort((e,t)=>e.impactTime-t.impactTime),this.impactTimes=Object.freeze(this.impactOrder.map(e=>e.impactTime)),this.trailSparks=[];for(let t=0;t<140;t++)this.trailSparks.push({meteorIdx:t%this.maxMeteors,lag:.03+e()*.25,spreadX:(e()-.5)*.62,spreadY:(e()-.5)*.62,spreadZ:(e()-.5)*.62,scale:.5+e()*.6})}_buildAllLayers(){this._uniforms={uTime:{value:0},uPortalCol:{value:new t.Color(this.params.portalColor)},uPortalAccent:{value:new t.Color(this.params.portalAccent)},uMeteorCol:{value:new t.Color(this.params.meteorColor)},uExplosionCol:{value:new t.Color(this.params.explosionColor)},uDissolveTex:{value:this._textures.dissolve},uStarTex:{value:this._textures.stars},uDissolveGlow:{value:this.params.dissolveGlow}};let e=this.portalSlots.length,n=this._geometries.portalCore.clone(),r=new t.InstancedBufferAttribute(new Float32Array(e*3),3);r.setUsage(t.DynamicDrawUsage),n.setAttribute(`aPortalState`,r),this._geometries.portalCoreInst=n;let i=new t.ShaderMaterial({transparent:!0,depthWrite:!0,side:t.DoubleSide,uniforms:{uTime:this._uniforms.uTime,uDissolveGlow:this._uniforms.uDissolveGlow,uPortalCol:this._uniforms.uPortalCol,uPortalAccent:this._uniforms.uPortalAccent,uDissolveTex:this._uniforms.uDissolveTex,uStarTex:this._uniforms.uStarTex},vertexShader:`
        attribute vec3 aPortalState;
        varying vec2 vUv;
        varying vec3 vState;
        void main() {
          vUv = uv; vState = aPortalState;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uDissolveGlow;
        uniform vec3 uPortalCol;
        uniform vec3 uPortalAccent;
        uniform sampler2D uDissolveTex;
        uniform sampler2D uStarTex;
        varying vec2 vUv;
        varying vec3 vState;

        void main() {
          float uDissolve = vState.x;
          float uOpenProgress = vState.y;
          float uSeed = vState.z;
          if (uOpenProgress < 0.01) discard;

          vec2 centered = (vUv - 0.5) * 2.0;
          float r = length(centered);
          float ang = atan(centered.y, centered.x);

          // Polar vortex UV for animated inward-swirling dimensional tunnel
          float spin = uTime * 2.4 + uSeed * 6.283;
          float spiralCoord = ang * 3.0 + r * 5.2 - spin;
          vec3 nTex = texture2D(uDissolveTex, vUv * 1.45 + vec2(uTime * 0.06 + uSeed, -uTime * 0.04)).rgb;
          vec2 vortexTex = vec2(nTex.r, nTex.g);

          // Texture-based dissolve erosion (5.6s-7.35s)
          float dissolveMap = mix(nTex.r, nTex.g, 0.45) * 0.78 + (1.0 - nTex.b) * 0.22;
          if (dissolveMap < uDissolve) discard;
          float edgeBand = smoothstep(uDissolve + 0.18, uDissolve + 0.01, dissolveMap) * smoothstep(0.0, 0.05, uDissolve);

          // Stepped anime cel-shaded swirling nebula arms (unified with explosion cel style!)
          float armWave = sin(spiralCoord + vortexTex.r * 3.2) * 0.5 + 0.5;
          float armBand1 = smoothstep(0.32, 0.48, armWave * (1.0 - r * 0.25));
          float armBand2 = smoothstep(0.62, 0.76, armWave * vortexTex.g + (1.0 - r) * 0.28);

          vec3 deepVoid = vec3(0.03, 0.02, 0.14);
          vec3 cobaltBand = mix(deepVoid, uPortalCol * 0.92, smoothstep(0.12, 0.78, nTex.r * 0.7 + armBand1 * 0.55));
          vec3 nebula = mix(cobaltBand, uPortalAccent * 0.95, armBand2 * 0.85);

          // Animated radial energy ripples pulsing outward from portal center
          float ripple = smoothstep(0.72, 0.96, sin(r * 16.0 - uTime * 8.5 + uSeed * 9.0) * 0.5 + 0.5);
          float rippleMask = ripple * smoothstep(0.88, 0.12, r) * smoothstep(0.05, 0.22, r);

          // Aspect-corrected rotating 4-point + 8-point anime star singularity core (zero horizontal stretching!)
          float corePulse = 0.86 + 0.14 * sin(uTime * 9.0 + uSeed * 14.0);
          vec2 starP = vec2(centered.x * 2.15, centered.y);
          float starR = length(starP);
          float ca = cos(-uTime * 1.55 + uSeed * 5.0), sa = sin(-uTime * 1.55 + uSeed * 5.0);
          vec2 rotC = mat2(ca, -sa, sa, ca) * starP;
          float coreCross = max(
            smoothstep(0.085, 0.0, abs(rotC.x)) * smoothstep(0.76 * corePulse, 0.0, abs(rotC.y)),
            smoothstep(0.085, 0.0, abs(rotC.y)) * smoothstep(0.76 * corePulse, 0.0, abs(rotC.x))
          );
          vec2 rotD = vec2(rotC.x + rotC.y, rotC.x - rotC.y) * 0.7071;
          float coreDiag = max(
            smoothstep(0.055, 0.0, abs(rotD.x)) * smoothstep(0.48 * corePulse, 0.0, abs(rotD.y)),
            smoothstep(0.055, 0.0, abs(rotD.y)) * smoothstep(0.48 * corePulse, 0.0, abs(rotD.x))
          );
          float coreOrb = smoothstep(0.40 * corePulse, 0.08, starR);
          float coreRing = smoothstep(0.055, 0.0, abs(starR - 0.50 * corePulse)) * (0.65 + 0.35 * sin(ang * 6.0 + uTime * 5.0));

          // Rotating parallax baked 512x512 galactic starfield
          float cs = cos(uTime * 0.22), ss = sin(uTime * 0.22);
          vec2 starUv = (mat2(cs, -ss, ss, cs) * centered) * vec2(0.70, 0.42) + vec2(0.5 + uSeed * 1.7, 0.5 + uSeed);
          vec3 stars = texture2D(uStarTex, starUv).rgb;
          float twinkle = 0.72 + 0.28 * sin(uTime * 5.8 + vUv.x * 18.0 + uSeed * 12.0);

          // Crisp anime cyan-magenta inner rim + dark-indigo outer ink border
          float innerRim = smoothstep(0.74, 0.92, r) * smoothstep(1.01, 0.89, r);
          float outerInk = smoothstep(0.89, 0.98, r);

          vec3 cyanHot = vec3(0.76, 0.96, 1.0);
          vec3 col = nebula;
          col += mix(uPortalCol * 1.15, cyanHot, 0.65) * rippleMask * 0.55;
          col += vec3(0.95, 0.99, 1.0) * (stars.b * 1.35 * twinkle + stars.g * 0.78);
          col += mix(uPortalAccent * 1.25, cyanHot, 0.72) * (coreOrb * 0.95 + coreCross * 1.15 + coreDiag * 0.75 + coreRing * 0.85);
          col += mix(vec3(0.38, 0.86, 1.0), uPortalAccent * 1.25, 0.55) * innerRim * 0.98;
          col = mix(col, vec3(0.04, 0.02, 0.14), outerInk * 0.82);
          col += mix(vec3(0.42, 0.96, 1.0), uPortalAccent * 1.45, 0.52) * edgeBand * uDissolveGlow * 1.45;

          float alpha = smoothstep(1.02, 0.86, r) * uOpenProgress;
          alpha = max(alpha, edgeBand * 0.95);
          if (alpha < 0.02) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `});this._materials.portalCore=i,this.portalCoreInst=new t.InstancedMesh(n,i,e),this.portalCoreInst.instanceMatrix.setUsage(t.DynamicDrawUsage),this.portalCoreInst.frustumCulled=!1,this.portalCoreInst.renderOrder=3,this.root.add(this.portalCoreInst);let a=this._geometries.portalBorder.clone(),o=new t.InstancedBufferAttribute(new Float32Array(e*3),3);o.setUsage(t.DynamicDrawUsage),a.setAttribute(`aPortalState`,o),this._geometries.portalBorderInst=a;let s=new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,uniforms:{uTime:this._uniforms.uTime,uDissolveGlow:this._uniforms.uDissolveGlow,uPortalCol:this._uniforms.uPortalCol,uPortalAccent:this._uniforms.uPortalAccent,uDissolveTex:this._uniforms.uDissolveTex},vertexShader:`
        attribute vec3 aPortalState;
        varying vec2 vUv; varying vec3 vState;
        void main() {
          vUv = uv; vState = aPortalState;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        uniform float uTime; uniform float uDissolveGlow;
        uniform vec3 uPortalCol; uniform vec3 uPortalAccent; uniform sampler2D uDissolveTex;
        varying vec2 vUv; varying vec3 vState;
        void main() {
          float uDissolve = vState.x;
          float uOpenProgress = vState.y;
          if (uOpenProgress < 0.01) discard;
          vec3 n = texture2D(uDissolveTex, vec2(vUv.x * 3.0 + vState.z, vUv.y * 1.2 + uTime * 0.08)).rgb;
          float dissolveMap = mix(n.r, n.g, 0.48);
          if (dissolveMap < uDissolve) discard;

          float ringFade = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.65, vUv.y);
          float edgeBand = smoothstep(uDissolve + 0.14, uDissolve + 0.01, dissolveMap) * smoothstep(0.0, 0.05, uDissolve);
          vec3 inkCol = mix(vec3(0.02, 0.01, 0.07), uPortalAccent * 0.72, smoothstep(0.55, 0.88, n.g));
          inkCol += mix(uPortalCol, uPortalAccent, 0.5) * edgeBand * uDissolveGlow * 1.25;
          float a = ringFade * 0.96 * uOpenProgress;
          if (a < 0.02) discard;
          gl_FragColor = vec4(inkCol, a);
        }
      `});this._materials.portalBorder=s,this.portalBorderInst=new t.InstancedMesh(a,s,e),this.portalBorderInst.instanceMatrix.setUsage(t.DynamicDrawUsage),this.portalBorderInst.frustumCulled=!1,this.portalBorderInst.renderOrder=2,this.root.add(this.portalBorderInst);let c=this._geometries.portalSlit.clone(),l=new t.InstancedBufferAttribute(new Float32Array(e),1);l.setUsage(t.DynamicDrawUsage),c.setAttribute(`aAlpha`,l),this._geometries.portalSlitInst=c;let u=new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,uniforms:{uColor:this._uniforms.uPortalAccent},vertexShader:`
        attribute float aAlpha; varying vec2 vUv; varying float vAlpha;
        void main() { vUv = uv; vAlpha = aAlpha; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }
      `,fragmentShader:`
        uniform vec3 uColor; varying vec2 vUv; varying float vAlpha;
        void main() {
          vec2 c = (vUv - 0.5) * 2.0;
          float beam = exp(-abs(c.y) * 5.5) * smoothstep(1.0, 0.10, abs(c.x));
          vec3 col = mix(uColor, vec3(0.95, 0.98, 1.0), smoothstep(0.4, 0.95, beam));
          gl_FragColor = vec4(col * 1.30, beam * vAlpha);
        }
      `});this._materials.portalSlit=u,this.portalSlitInst=new t.InstancedMesh(c,u,e),this.portalSlitInst.instanceMatrix.setUsage(t.DynamicDrawUsage),this.portalSlitInst.frustumCulled=!1,this.portalSlitInst.renderOrder=4,this.root.add(this.portalSlitInst);let d=this._geometries.portalRing.clone(),f=new t.InstancedBufferAttribute(new Float32Array(e*2),2);f.setUsage(t.DynamicDrawUsage),d.setAttribute(`aRingState`,f),this._geometries.portalRingInst=d;let p=new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,uniforms:{uTime:this._uniforms.uTime,uCol1:this._uniforms.uPortalCol,uCol2:this._uniforms.uPortalAccent},vertexShader:`
        attribute vec2 aRingState; varying vec2 vUv; varying vec2 vRingState;
        void main() { vUv = uv; vRingState = aRingState; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }
      `,fragmentShader:`
        uniform float uTime; uniform vec3 uCol1; uniform vec3 uCol2;
        varying vec2 vUv; varying vec2 vRingState;
        void main() {
          float vAlpha = vRingState.x;
          float dirSign = sign(vRingState.y);
          float phase = abs(vRingState.y);
          vec2 c = (vUv - 0.5) * 2.0;
          float ang = atan(c.y, c.x);
          // Pure shader-space polar rotation -> elliptical contour stays 100% locked to portal silhouette!
          float majorArc = smoothstep(0.18, 0.30, sin(ang * 4.0 + uTime * 3.4 * dirSign + phase));
          float fineTicks = smoothstep(0.68, 0.82, sin(ang * 16.0 - uTime * 4.8 * dirSign + phase * 2.0));
          float mask = max(majorArc * 0.72, fineTicks * 0.48);
          vec3 col = mix(uCol1 * 1.25, uCol2 * 1.30, smoothstep(-0.3, 0.3, sin(ang * 2.0 - uTime * 2.2 * dirSign + phase)));
          col = mix(col, vec3(0.82, 0.97, 1.0), fineTicks * 0.65);
          gl_FragColor = vec4(col, mask * 0.74 * vAlpha);
        }
      `});this._materials.portalRing=p,this.portalRingInst=new t.InstancedMesh(d,p,e),this.portalRingInst.instanceMatrix.setUsage(t.DynamicDrawUsage),this.portalRingInst.frustumCulled=!1,this.portalRingInst.renderOrder=3,this.root.add(this.portalRingInst);let m=new t.MeshBasicMaterial({color:0xffffff,transparent:!0,opacity:.94,blending:t.AdditiveBlending,depthWrite:!1});this._materials.mote=m,this.moteInst=new t.InstancedMesh(this._geometries.spark,m,this.suctionMotes.length),this.moteInst.instanceMatrix.setUsage(t.DynamicDrawUsage),this._initInstanceColor(this.moteInst,this.suctionMotes.length),this.moteInst.frustumCulled=!1,this.moteInst.renderOrder=5,this.root.add(this.moteInst);let h=new t.MeshBasicMaterial({map:this._textures.shockRing,color:0xffffff,transparent:!0,opacity:.92,side:t.DoubleSide,blending:t.AdditiveBlending,depthWrite:!1});this._materials.muzzle=h,this.muzzleInst=new t.InstancedMesh(this._geometries.disc,h,20),this.muzzleInst.instanceMatrix.setUsage(t.DynamicDrawUsage),this._initInstanceColor(this.muzzleInst,20),this.muzzleInst.frustumCulled=!1,this.muzzleInst.renderOrder=6,this.root.add(this.muzzleInst);let g=this._geometries.meteorCore.clone(),_=new t.InstancedBufferAttribute(new Float32Array(144),4);_.setUsage(t.DynamicDrawUsage),g.setAttribute(`aClipPlane`,_);let v=new t.InstancedBufferAttribute(new Float32Array(36),1);v.setUsage(t.DynamicDrawUsage),g.setAttribute(`aDissolve`,v),this._geometries.meteorCoreInst=g;let y=new t.ShaderMaterial({side:t.FrontSide,uniforms:{uMeteorCol:this._uniforms.uMeteorCol,uPortalAccent:this._uniforms.uPortalAccent,uDissolveTex:this._uniforms.uDissolveTex},vertexShader:`
        attribute vec4 aClipPlane;
        attribute float aDissolve;
        varying vec2 vUv;
        varying float vClipDist;
        varying float vWorldY;
        varying float vDissolve;
        varying float vFresnel;
        void main() {
          vUv = uv; vDissolve = aDissolve;
          // The scheduled emission plane and instanced arrow use the same local coordinates.
          vec4 localPos = instanceMatrix * vec4(position, 1.0);
          vClipDist = dot(localPos.xyz, aClipPlane.xyz) + aClipPlane.w;
          vec4 wp = modelMatrix * localPos;
          vWorldY = wp.y;
          vec4 mv = viewMatrix * wp;
          vec3 N = normalize(normalMatrix * (mat3(instanceMatrix) * normal));
          vFresnel = pow(1.0 - clamp(dot(N, normalize(-mv.xyz)), 0.0, 1.0), 1.6);
          gl_Position = projectionMatrix * mv;
        }
      `,fragmentShader:`
        uniform vec3 uMeteorCol; uniform vec3 uPortalAccent; uniform sampler2D uDissolveTex;
        varying vec2 vUv; varying float vClipDist; varying float vWorldY; varying float vDissolve; varying float vFresnel;
        void main() {
          if (vClipDist < 0.0 || vWorldY < 0.01) discard;
          float disEdge = 0.0;
          if (vDissolve > 0.001) {
            float dn = texture2D(uDissolveTex, vUv * 2.4).r;
            float dMap = dn * 0.72 + (1.0 - vUv.y) * 0.28;
            if (dMap < vDissolve) discard;
            disEdge = smoothstep(vDissolve + 0.18, vDissolve + 0.01, dMap) * smoothstep(0.0, 0.06, vDissolve);
          }
          float portalRim = smoothstep(0.26, 0.0, vClipDist);
          vec3 col = mix(vec3(1.0, 0.98, 0.84), uMeteorCol * 1.15, vFresnel * 0.72);
          col = mix(col, mix(vec3(0.55, 0.96, 1.0), uPortalAccent * 1.35, 0.5), portalRim * 0.85);
          col += mix(vec3(0.60, 0.96, 1.0), uMeteorCol * 1.5, 0.5) * disEdge * 1.35;
          gl_FragColor = vec4(col, 1.0);
        }
      `});this._materials.meteorCore=y,this.meteorCoreInst=new t.InstancedMesh(g,y,36),this.meteorCoreInst.instanceMatrix.setUsage(t.DynamicDrawUsage),this.meteorCoreInst.frustumCulled=!1,this.meteorCoreInst.renderOrder=8,this.root.add(this.meteorCoreInst);let b=this._geometries.meteorSheath.clone(),x=new t.InstancedBufferAttribute(new Float32Array(144),4);x.setUsage(t.DynamicDrawUsage),b.setAttribute(`aClipPlane`,x);let S=new t.InstancedBufferAttribute(new Float32Array(36),1);S.setUsage(t.DynamicDrawUsage),b.setAttribute(`aDissolve`,S),this._geometries.meteorSheathInst=b;let C=new t.ShaderMaterial({transparent:!1,depthWrite:!0,side:t.FrontSide,uniforms:{uTime:this._uniforms.uTime,uMeteorCol:this._uniforms.uMeteorCol,uPortalAccent:this._uniforms.uPortalAccent,uDissolveTex:this._uniforms.uDissolveTex},vertexShader:`
        attribute vec4 aClipPlane;
        attribute float aDissolve;
        varying vec2 vUv;
        varying float vClipDist;
        varying float vWorldY;
        varying float vDissolve;
        varying float vNdotV;
        varying float vNdotL;
        void main() {
          vUv = uv; vDissolve = aDissolve;
          // The scheduled emission plane and instanced arrow use the same local coordinates.
          vec4 localPos = instanceMatrix * vec4(position, 1.0);
          vClipDist = dot(localPos.xyz, aClipPlane.xyz) + aClipPlane.w;
          vec4 wp = modelMatrix * localPos;
          vWorldY = wp.y;
          vec4 mv = viewMatrix * wp;
          vec3 N = normalize(normalMatrix * (mat3(instanceMatrix) * normal));
          vec3 WN = normalize(mat3(modelMatrix) * (mat3(instanceMatrix) * normal));
          vNdotV = clamp(dot(N, normalize(-mv.xyz)), 0.0, 1.0);
          vNdotL = dot(WN, normalize(vec3(-0.35, 0.80, 0.45))) * 0.5 + 0.5;
          gl_Position = projectionMatrix * mv;
        }
      `,fragmentShader:`
        uniform float uTime; uniform vec3 uMeteorCol; uniform vec3 uPortalAccent; uniform sampler2D uDissolveTex;
        varying vec2 vUv; varying float vClipDist; varying float vWorldY; varying float vDissolve; varying float vNdotV; varying float vNdotL;
        void main() {
          if (vClipDist < 0.0 || vWorldY < 0.01) discard;

          float n = texture2D(uDissolveTex, vec2(vUv.x * 2.0, vUv.y * 2.2 - uTime * 4.2)).r;
          // Impact Texture Dissolve: arrow burns & disintegrates smoothly with glowing cyan/gold rift edge!
          float dMap = n * 0.72 + (1.0 - vUv.y) * 0.28;
          if (vDissolve > 0.001 && dMap < vDissolve) discard;
          float disEdge = smoothstep(vDissolve + 0.20, vDissolve + 0.01, dMap) * smoothstep(0.0, 0.06, vDissolve);

          float fresnel = pow(1.0 - vNdotV, 1.45);
          vec3 whiteGold = vec3(1.0, 0.98, 0.78);
          vec3 gold = vec3(1.0, 0.90, 0.34);
          vec3 fieryOrange = uMeteorCol * 1.12;
          vec3 crimsonEdge = vec3(0.92, 0.11, 0.08);
          vec3 darkCrimsonInk = vec3(0.32, 0.02, 0.06);

          float barbMask = smoothstep(0.45, 0.92, vUv.x + (1.0 - vUv.y) * 0.25 + (n - 0.5) * 0.18);
          vec3 col = mix(gold, fieryOrange, smoothstep(0.25, 0.65, barbMask));
          col = mix(col, crimsonEdge, smoothstep(0.55, 0.88, barbMask));
          float bevelLit = smoothstep(0.52, 0.68, vNdotL * 0.55 + vNdotV * 0.45) * smoothstep(0.75, 0.15, vUv.x);
          col = mix(col, whiteGold, bevelLit * 0.88);
          col = mix(col, darkCrimsonInk, smoothstep(0.72, 0.90, fresnel) * 0.65);

          float portalSlice = smoothstep(0.28, 0.0, vClipDist);
          col = mix(col, mix(vec3(0.65, 0.96, 1.0), uPortalAccent * 1.35, 0.45), portalSlice * 0.88);
          col += mix(vec3(0.55, 0.96, 1.0), uPortalAccent * 1.45, 0.45) * disEdge * 1.45;

          gl_FragColor = vec4(col, 1.0);
        }
      `});this._materials.meteorSheath=C,this.meteorSheathInst=new t.InstancedMesh(b,C,36),this.meteorSheathInst.instanceMatrix.setUsage(t.DynamicDrawUsage),this.meteorSheathInst.frustumCulled=!1,this.meteorSheathInst.renderOrder=9,this.root.add(this.meteorSheathInst);let w=this._geometries.meteorTrail.clone(),T=new t.InstancedBufferAttribute(new Float32Array(144),4);T.setUsage(t.DynamicDrawUsage),w.setAttribute(`aClipPlane`,T);let E=new t.InstancedBufferAttribute(new Float32Array(36),1);E.setUsage(t.DynamicDrawUsage),w.setAttribute(`aDissolve`,E),this._geometries.meteorTrailInst=w;let D=new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,uniforms:{uTime:this._uniforms.uTime,uMeteorCol:this._uniforms.uMeteorCol,uPortalCol:this._uniforms.uPortalCol,uPortalAccent:this._uniforms.uPortalAccent,uDissolveTex:this._uniforms.uDissolveTex},vertexShader:`
        attribute vec4 aClipPlane;
        attribute float aDissolve;
        varying vec2 vUv;
        varying float vClipDist;
        varying float vWorldY;
        varying float vDissolve;
        void main() {
          vUv = uv; vDissolve = aDissolve;
          // The scheduled emission plane and instanced arrow use the same local coordinates.
          vec4 localPos = instanceMatrix * vec4(position, 1.0);
          vClipDist = dot(localPos.xyz, aClipPlane.xyz) + aClipPlane.w;
          vec4 wp = modelMatrix * localPos;
          vWorldY = wp.y;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,fragmentShader:`
        uniform float uTime; uniform vec3 uMeteorCol; uniform vec3 uPortalCol; uniform vec3 uPortalAccent; uniform sampler2D uDissolveTex;
        varying vec2 vUv; varying float vClipDist; varying float vWorldY; varying float vDissolve;
        void main() {
          if (vClipDist < 0.0 || vWorldY < 0.01) discard;
          float disEdge = 0.0;
          if (vDissolve > 0.001) {
            float dn = texture2D(uDissolveTex, vec2(vUv.x * 2.0, vUv.y * 3.2 - uTime * 2.0)).r;
            float dMap = dn * 0.65 + vUv.y * 0.35;
            if (dMap < vDissolve) discard;
            disEdge = smoothstep(vDissolve + 0.16, vDissolve + 0.01, dMap) * smoothstep(0.0, 0.05, vDissolve);
          }
          float across = 1.0 - abs(vUv.x - 0.5) * 2.0;
          float spine = smoothstep(0.56, 0.90, across);
          float along = smoothstep(0.0, 0.18, vUv.y);
          float pulse = 0.88 + 0.12 * sin(vUv.y * 22.0 - uTime * 26.0);
          vec3 outerCol = mix(uPortalCol * 1.15, uPortalAccent * 1.28, smoothstep(0.15, 0.70, vUv.y));
          outerCol = mix(outerCol, uMeteorCol * 1.22, smoothstep(0.78, 0.98, vUv.y));
          vec3 col = mix(outerCol, vec3(0.98, 0.99, 1.0), spine);
          col += vec3(0.75, 0.96, 1.0) * disEdge * 1.15;
          float alpha = smoothstep(0.03, 0.34, across) * along * pulse * 0.96 * (1.0 - vDissolve * 0.45);
          if (alpha < 0.03) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `});this._materials.meteorTrail=D,this.meteorTrailInst=new t.InstancedMesh(w,D,36),this.meteorTrailInst.instanceMatrix.setUsage(t.DynamicDrawUsage),this.meteorTrailInst.frustumCulled=!1,this.meteorTrailInst.renderOrder=7,this.root.add(this.meteorTrailInst);let O=new t.MeshBasicMaterial({color:0xffffff,transparent:!0,opacity:.95,blending:t.AdditiveBlending,depthWrite:!1});this._materials.spark=O,this.sparkInst=new t.InstancedMesh(this._geometries.spark,O,this.trailSparks.length),this.sparkInst.instanceMatrix.setUsage(t.DynamicDrawUsage),this._initInstanceColor(this.sparkInst,this.trailSparks.length),this.sparkInst.frustumCulled=!1,this.sparkInst.renderOrder=10,this.root.add(this.sparkInst);let k=new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,uniforms:{uTime:this._uniforms.uTime,uIntensity:{value:0},uDissolve:{value:0},uScorchTex:{value:this._textures.scorch},uDissolveTex:this._uniforms.uDissolveTex,uPortalCol:this._uniforms.uPortalCol,uExplosionCol:this._uniforms.uExplosionCol},vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        uniform float uTime; uniform float uIntensity; uniform float uDissolve;
        uniform sampler2D uScorchTex; uniform sampler2D uDissolveTex;
        uniform vec3 uPortalCol; uniform vec3 uExplosionCol;
        varying vec2 vUv;
        void main() {
          vec3 sc = texture2D(uScorchTex, vUv).rgb; // R=razor main cracks, G=hairline spiderweb, B=crater soot
          float dn = texture2D(uDissolveTex, vUv * 2.4).r;
          if (dn < uDissolve) discard;
          float rDist = length((vUv - 0.5) * 2.0);
          // Animated energy pulse racing outward along the razor-thin fractures!
          float energyPulse = 0.68 + 0.32 * sin(rDist * 14.0 - uTime * 7.5);
          float thinMain = smoothstep(0.14, 0.65, sc.r);
          float hairline = smoothstep(0.16, 0.60, sc.g);
          float crackMask = max(thinMain, hairline * 0.72);
          if (crackMask < 0.02) discard;
          vec3 col = mix(uPortalCol * 1.15, uExplosionCol * 1.35, hairline * 0.8 + rDist * 0.4);
          col = mix(col, vec3(0.88, 0.98, 1.0), smoothstep(0.45, 0.92, sc.r) * energyPulse);
          float a = crackMask * uIntensity * 0.88;
          gl_FragColor = vec4(col * (0.85 + 0.35 * energyPulse), a);
        }
      `});this._materials.scorch=k,this.scorchMesh=new t.Mesh(this._geometries.disc,k),this.scorchMesh.position.set(1.2,.032,1.8),this.scorchMesh.scale.set(5.4,1,4.4),this.scorchMesh.renderOrder=2,this.root.add(this.scorchMesh);let A=this._geometries.disc.clone(),j=new t.InstancedBufferAttribute(new Float32Array(48),2);j.setUsage(t.DynamicDrawUsage),A.setAttribute(`aCrackState`,j),this._geometries.crackGlowInst=A;let M=new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,uniforms:{uTime:this._uniforms.uTime,uScorchTex:{value:this._textures.scorch},uDissolveTex:this._uniforms.uDissolveTex,uMeteorCol:this._uniforms.uMeteorCol,uPortalCol:this._uniforms.uPortalCol,uExplosionCol:this._uniforms.uExplosionCol},vertexShader:`
        attribute vec2 aCrackState; varying vec2 vUv; varying vec2 vState;
        void main() { vUv = uv; vState = aCrackState; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }
      `,fragmentShader:`
        uniform float uTime; uniform sampler2D uScorchTex; uniform sampler2D uDissolveTex;
        uniform vec3 uMeteorCol; uniform vec3 uPortalCol; uniform vec3 uExplosionCol;
        varying vec2 vUv; varying vec2 vState;
        void main() {
          float age = vState.x;
          if (age > 0.44) {
            float dn = texture2D(uDissolveTex, vUv * 2.4 + vec2(vState.y)).r;
            if (dn < smoothstep(0.45, 1.0, age)) discard;
          }
          vec3 sc = texture2D(uScorchTex, vUv).rgb;
          float soot = sc.b * 0.58;
          float thinMain = smoothstep(0.16, 0.70, sc.r);
          float hairline = smoothstep(0.18, 0.65, sc.g);
          float crackMask = max(thinMain, hairline * 0.78);
          float fadeOut = 1.0 - smoothstep(0.65, 1.0, age);
          float alpha = max(soot * 0.82, crackMask * 0.98) * fadeOut;
          if (alpha < 0.02) discard;

          float rDist = length((vUv - 0.5) * 2.0);
          float heat = 1.0 - smoothstep(0.0, 0.28, age);
          vec3 darkCrater = vec3(0.03, 0.02, 0.09);
          vec3 coolCol = mix(uPortalCol * 1.22, uExplosionCol * 1.38, rDist * 0.8 + hairline * 0.4);
          vec3 glowCol = mix(coolCol, mix(uMeteorCol * 1.35, vec3(1.0, 0.96, 0.75), 0.55), heat * (1.0 - rDist * 0.45));
          glowCol = mix(glowCol, vec3(0.92, 0.99, 1.0), smoothstep(0.55, 0.95, sc.r) * (0.65 + 0.35 * heat));
          float pulse = 0.80 + 0.20 * sin(rDist * 18.0 - uTime * 11.0 + vState.y * 8.0);
          vec3 col = mix(darkCrater, glowCol * pulse * 1.18, smoothstep(0.08, 0.45, crackMask));
          gl_FragColor = vec4(col, alpha);
        }
      `});this._materials.crackGlow=M,this.crackGlowInst=new t.InstancedMesh(A,M,24),this.crackGlowInst.instanceMatrix.setUsage(t.DynamicDrawUsage),this.crackGlowInst.frustumCulled=!1,this.crackGlowInst.renderOrder=2,this.root.add(this.crackGlowInst);let N=new t.MeshBasicMaterial({color:0xffffff,transparent:!0,opacity:.94,blending:t.AdditiveBlending,depthWrite:!1});this._materials.crackSpark=N,this.crackSparkInst=new t.InstancedMesh(this._geometries.spark,N,72),this.crackSparkInst.instanceMatrix.setUsage(t.DynamicDrawUsage),this._initInstanceColor(this.crackSparkInst,72),this.crackSparkInst.frustumCulled=!1,this.crackSparkInst.renderOrder=11,this.root.add(this.crackSparkInst);let P=this._geometries.cloudSphere.clone(),F=new t.InstancedBufferAttribute(new Float32Array(192),2);F.setUsage(t.DynamicDrawUsage),P.setAttribute(`aLife`,F),this._geometries.cloudInstGeo=P;let I=new t.ShaderMaterial({transparent:!1,depthWrite:!0,side:t.FrontSide,uniforms:{uTime:this._uniforms.uTime,uPortalCol:this._uniforms.uPortalCol,uExplosionCol:this._uniforms.uExplosionCol,uMeteorCol:this._uniforms.uMeteorCol,uDissolveTex:this._uniforms.uDissolveTex},vertexShader:`
        uniform float uTime;
        attribute vec2 aLife;
        varying vec3 vNormal;
        varying vec3 vWorldNormal;
        varying vec3 vViewDir;
        varying vec2 vUv;
        varying vec2 vLife;

        void main() {
          vUv = uv; vLife = aLife;
          vec3 dir = normalize(position);
          // Fast vectorized watertight 3D billow strictly by unit direction (zero seam cracks!)
          vec3 s1 = sin(dir * 3.8 + vec3(aLife.y + uTime * 2.1, -uTime * 1.7, aLife.y));
          float disp = (s1.x * s1.y * s1.z * 0.30 + sin(dot(dir, vec3(7.1, 6.5, 7.3)) + aLife.y) * 0.08) * (0.72 + 0.50 * aLife.x);
          vec3 displaced = position + dir * disp;

          vec4 worldPos = modelMatrix * instanceMatrix * vec4(displaced, 1.0);
          vec4 mvPos = viewMatrix * worldPos;
          mat3 instN = mat3(instanceMatrix);
          vec3 nObj = normalize(dir + vec3(disp * 0.55));
          vWorldNormal = normalize(mat3(modelMatrix) * (instN * nObj));
          vNormal = normalize(normalMatrix * (instN * nObj));
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,fragmentShader:`
        uniform vec3 uPortalCol;
        uniform vec3 uExplosionCol;
        uniform vec3 uMeteorCol;
        uniform sampler2D uDissolveTex;
        varying vec3 vNormal;
        varying vec3 vWorldNormal;
        varying vec3 vViewDir;
        varying vec2 vUv;
        varying vec2 vLife;

        void main() {
          float age = vLife.x;
          float erodeRim = 0.0;
          if (age > 0.44) {
            float n = texture2D(uDissolveTex, vUv * 2.2 + vec2(vLife.y * 0.37, age * 0.35)).r;
            float erodeCut = smoothstep(0.45, 0.98, age);
            if (n < erodeCut) discard;
            erodeRim = smoothstep(erodeCut + 0.11, erodeCut + 0.01, n) * smoothstep(0.44, 0.54, age);
          }

          vec3 N = normalize(vNormal);
          vec3 WN = normalize(vWorldNormal);
          vec3 V = normalize(vViewDir);
          float ndotv = clamp(dot(N, V), 0.0, 1.0);
          float fresnel = pow(1.0 - ndotv, 1.50);

          float ndotl = dot(WN, normalize(vec3(-0.42, 0.78, 0.46))) * 0.5 + 0.5;
          float celTerm = ndotl * 0.62 + ndotv * 0.38;

          // Warm-to-cool causal energy transition: rich amber-gold heat at impact onset -> crisp cyan-white/cobalt/magenta cel cloud!
          float onsetHeat = (1.0 - smoothstep(0.0, 0.24, age)) * smoothstep(0.28, 0.80, ndotv);
          vec3 warmAmber = mix(uMeteorCol * 1.05, vec3(0.96, 0.72, 0.22), 0.42);
          vec3 litCyanWhite = mix(vec3(0.84, 0.96, 1.0), warmAmber * 1.12, onsetHeat * 0.82);
          vec3 electricBlue = mix(uPortalCol, vec3(0.12, 0.46, 0.98), 0.52);
          vec3 deepIndigoShadow = mix(vec3(0.08, 0.04, 0.32), uExplosionCol * 0.45, 0.38);
          vec3 hotMagentaRim = mix(uExplosionCol * 1.22, vec3(0.94, 0.22, 1.0), 0.48);

          float litBand = smoothstep(0.56, 0.64, celTerm) * (1.0 - smoothstep(0.42, 0.90, age));
          float midBand = smoothstep(0.36, 0.44, celTerm);
          float rimBand = smoothstep(0.46, 0.64, fresnel);
          float darkInkOutline = smoothstep(0.76, 0.89, fresnel);

          vec3 col = mix(deepIndigoShadow, electricBlue, midBand);
          col = mix(col, litCyanWhite, litBand);
          col = mix(col, hotMagentaRim, rimBand * (1.0 - age * 0.28));
          col = mix(col, vec3(0.05, 0.02, 0.16), darkInkOutline * 0.88);

          // Crisp glowing cyan-magenta comic erosion edge during cloud dissipation
          col += mix(vec3(0.50, 0.96, 1.0), hotMagentaRim * 1.25, 0.55) * erodeRim * 1.15;
          col *= mix(0.98, 0.65, smoothstep(0.4, 0.95, age));
          gl_FragColor = vec4(col, 1.0);
        }
      `});this._materials.cloud=I,this.cloudInst=new t.InstancedMesh(P,I,96),this.cloudInst.instanceMatrix.setUsage(t.DynamicDrawUsage),this.cloudInst.frustumCulled=!1,this.cloudInst.renderOrder=11,this.root.add(this.cloudInst);let L=this._geometries.burstSpike.clone(),R=new t.InstancedBufferAttribute(new Float32Array(192),1);R.setUsage(t.DynamicDrawUsage),L.setAttribute(`aTint`,R),this._geometries.spikeInstGeo=L;let z=new t.ShaderMaterial({transparent:!1,depthWrite:!0,side:t.FrontSide,uniforms:{uPortalCol:this._uniforms.uPortalCol,uExplosionCol:this._uniforms.uExplosionCol},vertexShader:`
        attribute float aTint;
        varying vec2 vUv; varying float vTint;
        varying vec3 vNormal; varying vec3 vWorldNormal; varying vec3 vViewDir;
        void main() {
          vUv = uv; vTint = aTint;
          vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vec4 mv = viewMatrix * wp;
          mat3 instN = mat3(instanceMatrix);
          vWorldNormal = normalize(mat3(modelMatrix) * (instN * normal));
          vNormal = normalize(normalMatrix * (instN * normal));
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,fragmentShader:`
        uniform vec3 uPortalCol; uniform vec3 uExplosionCol;
        varying vec2 vUv; varying float vTint;
        varying vec3 vNormal; varying vec3 vWorldNormal; varying vec3 vViewDir;
        void main() {
          vec3 N = normalize(vNormal);
          vec3 WN = normalize(vWorldNormal);
          vec3 V = normalize(vViewDir);
          float ndotv = clamp(dot(N, V), 0.0, 1.0);
          float fresnel = pow(1.0 - ndotv, 1.40);

          // IDENTICAL directional Toon lighting & 4-band palette as Layer 12 cloudMat -> seamless anime fusion!
          float ndotl = dot(WN, normalize(vec3(-0.42, 0.78, 0.46))) * 0.5 + 0.5;
          float celTerm = ndotl * 0.52 + ndotv * 0.48;

          vec3 rootCyanWhite = vec3(0.74, 0.91, 0.98);
          vec3 electricBlue = mix(uPortalCol, vec3(0.12, 0.46, 0.98), 0.52);
          vec3 deepIndigo = mix(vec3(0.08, 0.04, 0.34), uExplosionCol * 0.50, 0.38);
          vec3 hotMagentaRim = mix(uExplosionCol * 1.22, vec3(0.94, 0.22, 1.0), 0.48);

          // Root smoothly matches cloud cyan-white body, transitioning along shaft into cobalt/magenta cel-bands!
          float rootBlend = 1.0 - smoothstep(0.0, 0.34, vUv.y);
          float litBand = smoothstep(0.50, 0.62, celTerm) * (1.0 - smoothstep(0.32, 0.85, vUv.y));
          float midBand = smoothstep(0.28, 0.40, celTerm);
          vec3 shaftTint = mix(electricBlue, hotMagentaRim * 0.88, vTint * 0.65 * smoothstep(0.25, 0.85, vUv.y));

          vec3 col = mix(deepIndigo, shaftTint, midBand);
          col = mix(col, rootCyanWhite, max(litBand * 0.85, rootBlend * 0.88));
          // Vibrant hot-magenta anime Fresnel rim + crisp dark-indigo ink outline matching explosion clouds!
          col = mix(col, hotMagentaRim, smoothstep(0.42, 0.64, fresnel) * 0.88);
          col = mix(col, vec3(0.05, 0.02, 0.16), smoothstep(0.70, 0.86, fresnel) * 0.90);

          gl_FragColor = vec4(col, 1.0);
        }
      `});this._materials.spike=z,this.spikeInst=new t.InstancedMesh(L,z,192),this.spikeInst.instanceMatrix.setUsage(t.DynamicDrawUsage),this.spikeInst.frustumCulled=!1,this.spikeInst.renderOrder=12,this.root.add(this.spikeInst);let B=new t.MeshBasicMaterial({map:this._textures.shockRing,color:0xffffff,transparent:!0,opacity:.88,side:t.DoubleSide,blending:t.AdditiveBlending,depthWrite:!1});this._materials.shock=B,this.shockInst=new t.InstancedMesh(this._geometries.disc,B,24),this.shockInst.instanceMatrix.setUsage(t.DynamicDrawUsage),this._initInstanceColor(this.shockInst,24),this.shockInst.frustumCulled=!1,this.shockInst.renderOrder=6,this.root.add(this.shockInst);let V=new t.ShaderMaterial({side:t.FrontSide,uniforms:{uExplosionCol:this._uniforms.uExplosionCol},vertexShader:`
        varying float vLit; varying float vRim;
        void main() {
          vec4 mv = viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
          vec3 N = normalize(normalMatrix * (mat3(instanceMatrix) * normal));
          vLit = dot(N, normalize(vec3(0.4, 0.8, 0.45))) * 0.5 + 0.5;
          vRim = pow(1.0 - clamp(dot(N, normalize(-mv.xyz)), 0.0, 1.0), 2.2);
          gl_Position = projectionMatrix * mv;
        }
      `,fragmentShader:`
        uniform vec3 uExplosionCol; varying float vLit; varying float vRim;
        void main() {
          vec3 col = mix(vec3(0.16, 0.13, 0.22), vec3(0.68, 0.60, 0.52), smoothstep(0.42, 0.58, vLit));
          col += uExplosionCol * vRim * 0.42;
          gl_FragColor = vec4(col, 1.0);
        }
      `});this._materials.rock=V,this.rockInst=new t.InstancedMesh(this._geometries.rock,V,84),this.rockInst.instanceMatrix.setUsage(t.DynamicDrawUsage),this.rockInst.frustumCulled=!1,this.rockInst.renderOrder=13,this.root.add(this.rockInst);let H=this._geometries.smokeSphere.clone(),U=new t.InstancedBufferAttribute(new Float32Array(96),2);U.setUsage(t.DynamicDrawUsage),H.setAttribute(`aLife`,U),this._geometries.smokeInstGeo=H;let W=new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.FrontSide,uniforms:{uPortalCol:this._uniforms.uPortalCol,uExplosionCol:this._uniforms.uExplosionCol,uDissolveTex:this._uniforms.uDissolveTex},vertexShader:`
        attribute vec2 aLife; varying float vFresnel; varying vec2 vUv; varying vec2 vLife;
        void main() {
          vUv = uv; vLife = aLife;
          vec3 dir = normalize(position);
          vec3 s1 = sin(dir * 3.5 + vec3(aLife.y * 4.0, aLife.x * 2.8, aLife.y * 2.5));
          float disp = (s1.x * s1.y * s1.z * 0.28 + sin(dot(dir, vec3(6.2, 5.8, 6.4)) + aLife.y * 3.0) * 0.09);
          vec3 displaced = position + dir * disp;
          vec4 mv = viewMatrix * modelMatrix * instanceMatrix * vec4(displaced, 1.0);
          vec3 N = normalize(normalMatrix * (mat3(instanceMatrix) * normalize(dir + vec3(disp * 0.5))));
          vFresnel = pow(1.0 - clamp(dot(N, normalize(-mv.xyz)), 0.0, 1.0), 1.8);
          gl_Position = projectionMatrix * mv;
        }
      `,fragmentShader:`
        uniform vec3 uPortalCol; uniform vec3 uExplosionCol; uniform sampler2D uDissolveTex;
        varying float vFresnel; varying vec2 vUv; varying vec2 vLife;
        void main() {
          float age = vLife.x;
          float n = texture2D(uDissolveTex, vUv * 1.8 + vec2(vLife.y, -age * 0.45)).r;
          float cut = smoothstep(0.28, 0.98, age);
          if (n < cut) discard;
          vec3 baseCol = mix(vec3(0.12, 0.10, 0.26), uPortalCol * 0.48, 0.35);
          vec3 col = mix(baseCol, uExplosionCol * 0.85, vFresnel * 0.72);
          gl_FragColor = vec4(col, smoothstep(cut, cut + 0.16, n) * (1.0 - age) * 0.56);
        }
      `});this._materials.smoke=W,this.smokeInst=new t.InstancedMesh(H,W,48),this.smokeInst.instanceMatrix.setUsage(t.DynamicDrawUsage),this.smokeInst.frustumCulled=!1,this.smokeInst.renderOrder=10,this.root.add(this.smokeInst);let G=this._geometries.impactFlash.clone(),K=new t.InstancedBufferAttribute(new Float32Array(18),1);K.setUsage(t.DynamicDrawUsage),G.setAttribute(`aAge`,K),this._geometries.flashInstGeo=G;let q=new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,uniforms:{uMeteorCol:this._uniforms.uMeteorCol,uPortalAccent:this._uniforms.uPortalAccent,uBlastGlow:{value:1}},vertexShader:`
        attribute float aAge; varying vec2 vUv; varying float vAge;
        void main() { vUv = uv; vAge = aAge; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }
      `,fragmentShader:`
        uniform vec3 uMeteorCol; uniform vec3 uPortalAccent; uniform float uBlastGlow;
        varying vec2 vUv; varying float vAge;
        void main() {
          vec2 c = (vUv - 0.5) * 2.0;
          float r = length(c);
          float crossRay = max(
            smoothstep(0.075, 0.0, abs(c.x)) * smoothstep(1.0, 0.0, abs(c.y)),
            smoothstep(0.075, 0.0, abs(c.y)) * smoothstep(1.0, 0.0, abs(c.x))
          );
          float core = smoothstep(0.28, 0.0, r);
          float mask = max(crossRay * 0.92, core * 0.85);
          float fade = 1.0 - smoothstep(0.0, 1.0, vAge);
          vec3 col = mix(mix(uMeteorCol, uPortalAccent, vAge), vec3(0.92, 0.97, 1.0), smoothstep(0.38, 0.92, mask));
          float a = mask * fade * 0.84;
          // Adjust the soft colored fringe while keeping the bright impact core intact.
          if (uBlastGlow != 1.0) {
            float fringe = (1.0 - smoothstep(0.12, 0.48, mask)) * smoothstep(0.18, 0.36, r);
            if (uBlastGlow < 1.0) a *= mix(1.0, uBlastGlow, fringe);
            else a += fringe * (1.0 - smoothstep(0.15, 0.85, r)) * 0.32 * (uBlastGlow - 1.0) * fade;
          }
          if (a < 0.02) discard;
          gl_FragColor = vec4(col * 1.12, a);
        }
      `});this._materials.impactFlash=q,this.impactFlashInst=new t.InstancedMesh(G,q,18),this.impactFlashInst.instanceMatrix.setUsage(t.DynamicDrawUsage),this.impactFlashInst.frustumCulled=!1,this.impactFlashInst.renderOrder=14,this.root.add(this.impactFlashInst);let J=this._geometries.energyArc.clone(),Y=new t.InstancedBufferAttribute(new Float32Array(96),3);Y.setUsage(t.DynamicDrawUsage),J.setAttribute(`aArcState`,Y),this._geometries.arcInstGeo=J;let X=new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,uniforms:{uPortalCol:this._uniforms.uPortalCol,uExplosionCol:this._uniforms.uExplosionCol},vertexShader:`
        attribute vec3 aArcState; varying vec2 vUv; varying vec3 vArc;
        void main() { vUv = uv; vArc = aArcState; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }
      `,fragmentShader:`
        uniform vec3 uPortalCol; uniform vec3 uExplosionCol;
        varying vec2 vUv; varying vec3 vArc;
        void main() {
          float age = vArc.x;
          float dirSign = sign(vArc.y);
          float phase = abs(vArc.y);
          vec2 c = (vUv - 0.5) * 2.0;
          float rNorm = clamp((length(c) - 0.93) / 0.07, 0.0, 1.0);
          // Visible high-speed angular rotation + progressive dual-end sharp taper erosion!
          float ang = atan(c.y, c.x) + age * 6.4 * dirSign + phase;
          float arc1 = sin(ang * 2.0) * 0.5 + 0.5;
          float arc2 = sin(ang * 3.0 + 1.7) * 0.5 + 0.5;
          float trim = mix(0.38, 0.94, age);
          float arcEnv = smoothstep(trim, trim + 0.22, max(arc1, arc2 * 0.82));
          // Taper radial thickness smoothly to needle tips at both ends of each broken arc!
          float radialEdge = 1.0 - abs(rNorm - 0.5) * 2.0;
          float mask = smoothstep(0.10, 0.55, radialEdge * arcEnv);
          if (mask < 0.04) discard;
          vec3 col = mix(uPortalCol * 1.05, uExplosionCol * 1.15, sin(ang) * 0.5 + 0.5);
          col = mix(col, vec3(0.55, 0.92, 1.0), smoothstep(0.70, 0.98, mask) * 0.28);
          float alpha = mask * (1.0 - smoothstep(0.55, 1.0, age)) * 0.85;
          gl_FragColor = vec4(col * 1.08, alpha);
        }
      `});this._materials.energyArc=X,this.energyArcInst=new t.InstancedMesh(J,X,32),this.energyArcInst.instanceMatrix.setUsage(t.DynamicDrawUsage),this.energyArcInst.frustumCulled=!1,this.energyArcInst.renderOrder=13,this.root.add(this.energyArcInst);let Z=new t.MeshBasicMaterial({color:0xffffff,transparent:!0,opacity:.92,blending:t.AdditiveBlending,depthWrite:!1});this._materials.energyStreak=Z,this.streakInst=new t.InstancedMesh(this._geometries.energyStreak,Z,120),this.streakInst.instanceMatrix.setUsage(t.DynamicDrawUsage),this._initInstanceColor(this.streakInst,120),this.streakInst.frustumCulled=!1,this.streakInst.renderOrder=13,this.root.add(this.streakInst);let Q=this._geometries.dimShard.clone(),$=new t.InstancedBufferAttribute(new Float32Array(56),1);$.setUsage(t.DynamicDrawUsage),Q.setAttribute(`aTint`,$),this._geometries.shardInstGeo=Q;let ee=new t.ShaderMaterial({side:t.FrontSide,uniforms:{uPortalCol:this._uniforms.uPortalCol,uExplosionCol:this._uniforms.uExplosionCol},vertexShader:`
        attribute float aTint; varying float vTint; varying float vFacet;
        void main() {
          vTint = aTint;
          vec4 mv = viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
          vec3 N = normalize(normalMatrix * (mat3(instanceMatrix) * normal));
          vFacet = clamp(dot(N, normalize(-mv.xyz)), 0.0, 1.0);
          gl_Position = projectionMatrix * mv;
        }
      `,fragmentShader:`
        uniform vec3 uPortalCol; uniform vec3 uExplosionCol;
        varying float vTint; varying float vFacet;
        void main() {
          vec3 base = mix(vec3(0.28, 0.85, 1.0), uExplosionCol * 1.25, vTint);
          vec3 col = mix(uPortalCol * 0.55, base, smoothstep(0.18, 0.65, vFacet));
          col = mix(col, vec3(0.95, 0.99, 1.0), smoothstep(0.74, 0.94, vFacet));
          gl_FragColor = vec4(col, 1.0);
        }
      `});this._materials.dimShard=ee,this.shardInst=new t.InstancedMesh(Q,ee,56),this.shardInst.instanceMatrix.setUsage(t.DynamicDrawUsage),this.shardInst.frustumCulled=!1,this.shardInst.renderOrder=14,this.root.add(this.shardInst)}setVisualOptions({quantity:e,arrowSize:t,blastSize:n,blastGlow:r}){if(e===this.quantity&&t===this.arrowSize&&n===this.blastSize&&r===this.blastGlow)return!1;if(e!==this.quantity){if(this.quantity=e,this.selectedMeteors=e===this.maxMeteors?null:new Uint8Array(this.maxMeteors),this.selectedMeteors){let t=this.impactOrder,n=Array.from({length:e},(n,r)=>t[Math.round(r*(t.length-1)/(e-1))].id),r=this.explosions.findIndex(e=>e.isMajor);if(!n.includes(r)){let e=1;for(let t=2;t<n.length-1;t++)Math.abs(this.meteors[n[t]].impactTime-this.meteors[r].impactTime)<Math.abs(this.meteors[n[e]].impactTime-this.meteors[r].impactTime)&&(e=t);n[e]=r}for(let e of n)this.selectedMeteors[e]=1}this.impactTimes=Object.freeze(this.impactOrder.filter(e=>!this.selectedMeteors||this.selectedMeteors[e.id]).map(e=>e.impactTime))}return this.arrowSize=t,this.blastSize=n,this.blastGlow=r,this._materials.impactFlash.uniforms.uBlastGlow.value=r,this._dirty=!0,!0}setTime(e){let t=Math.max(0,Math.min(this.duration,e));if(!this._dirty&&Math.abs(t-this._lastEvalTime)<1e-6)return;this._dirty=!1,this._lastEvalTime=t,this.time=t,this._uniforms.uTime.value=this.time;let n=Math.min(this.portalSlots.length,Math.max(1,Math.round(this.params.portalCount))),r=this.maxMeteors,i=this.selectedMeteors,a=this._geometries.portalCoreInst.attributes.aPortalState,o=this._geometries.portalBorderInst.attributes.aPortalState,s=this._geometries.portalSlitInst.attributes.aAlpha,c=this._geometries.portalRingInst.attributes.aRingState,l=0,u=0,d=0;for(let e=0;e<n;e++){let t=this.portalSlots[e],n=this.time-t.openAt;if(n<0)continue;let r=this.time-t.closeAt;if(r>=1.45)continue;let i=this._clamp01(n/.34),f=this._easeOutBack(i),p=t.scale*t.ax*(.25+.75*f),m=t.scale*t.ay*(.06+.94*this._smoothstep(.08,1,i)),h=this.time>=1.5&&this.time<=5.5?1+.035*Math.sin(this.time*18+e*2.1):1,g=r>0?this._clamp01(r/1.45):0,_=g>0?g**1.08*1.02:(1-this._smoothstep(0,.25,i))*.45,v=1-.14*g,y=this._smoothstep(0,.18,i);if(this._v3.set(p*h*v,m*h*v,1),this._m1.compose(t.pos,t.quat,this._v3),this.portalCoreInst.setMatrixAt(l,this._m1),a.setXYZ(l,_,y,e*.37),this._m1.compose(t.backOffset,t.quat,this._v3),this.portalBorderInst.setMatrixAt(l,this._m1),o.setXYZ(l,_,this._smoothstep(0,.22,i),e*.37+.11),l++,n<.3){let e=Math.sin(n/.3*Math.PI)*1.15;e>.01&&(this._v3.set(t.scale*(.4+.9*i),t.scale*(1.2-.8*i),1),this._m1.compose(t.frontSlitPos,t.quat,this._v3),this.portalSlitInst.setMatrixAt(u,this._m1),s.setX(u,e),u++)}let b=this._smoothstep(.1,.4,i)*(1-this._smoothstep(0,.72,g));b>.02&&(this._v3.set(1.62*p,.58*m,1),this._m1.compose(t.frontRingPos,t.quat,this._v3),this.portalRingInst.setMatrixAt(d,this._m1),c.setXY(d,b,(e%2==0?1:-1)*(1+e*.85)),d++)}this._commitInst(this.portalCoreInst,l,!1),this._commitAttr(a,l,3),this._commitInst(this.portalBorderInst,l,!1),this._commitAttr(o,l,3),this._commitInst(this.portalSlitInst,u,!1),this._commitAttr(s,u,1),this._commitInst(this.portalRingInst,d,!1),this._commitAttr(c,d,2);let f=0;if(this.time<1.85){let e=1-this._smoothstep(1.35,1.85,this.time);this._col1.set(this.params.portalColor).lerp(this._colWhite,.55),this._col2.set(this.params.portalAccent).lerp(this._colWhite,.45);for(let t=0;t<this.suctionMotes.length;t++){let r=this.suctionMotes[t],i=this.portalSlots[r.portalIdx%n];if(this.time<i.openAt+.04)continue;let a=(this.time*r.speed+r.phase)%1,o=r.dist*(1-a),s=r.ang+a*2.2;this._v1.set(i.pos.x+Math.cos(s)*o,i.pos.y+r.elev*(1-a)+Math.sin(s)*o*.4,i.pos.z+Math.sin(s)*o*.7),this._v2.copy(i.pos).sub(this._v1).normalize(),this._q1.setFromUnitVectors(this._fwd,this._v2);let c=r.size*Math.sin(a*Math.PI)*e;c<=.01||(this._v3.set(c*.65,c*.65,c*1.9),this._m1.compose(this._v1,this._q1,this._v3),this.moteInst.setMatrixAt(f,this._m1),this.moteInst.setColorAt(f,t%2==0?this._col1:this._col2),f++)}}if(this._commitInst(this.moteInst,f,!0),this.time<1.32){this._commitInst(this.muzzleInst,0,!0),this._commitInst(this.meteorCoreInst,0,!1),this._commitInst(this.meteorSheathInst,0,!1),this._commitInst(this.meteorTrailInst,0,!1),this._commitInst(this.sparkInst,0,!0),this._commitInst(this.shockInst,0,!0),this._commitInst(this.cloudInst,0,!1),this._commitInst(this.spikeInst,0,!1),this._commitInst(this.rockInst,0,!1),this._commitInst(this.smokeInst,0,!1),this._commitInst(this.impactFlashInst,0,!1),this._commitInst(this.energyArcInst,0,!1),this._commitInst(this.streakInst,0,!0),this._commitInst(this.shardInst,0,!1),this._commitInst(this.crackGlowInst,0,!1),this._commitInst(this.crackSparkInst,0,!0),this.scorchMesh.visible=!1;return}let p=0,m=0,h=this._geometries.meteorCoreInst.attributes.aClipPlane,g=this._geometries.meteorSheathInst.attributes.aClipPlane,_=this._geometries.meteorTrailInst.attributes.aClipPlane,v=this._geometries.meteorCoreInst.attributes.aDissolve,y=this._geometries.meteorSheathInst.attributes.aDissolve,b=this._geometries.meteorTrailInst.attributes.aDissolve;if(this.time>=1.32&&this.time<6.35){this._col1.set(this.params.meteorColor).lerp(this._colWhite,.5);let e=.14,t=.24;for(let a=0;a<r;a++){if(i&&!i[a])continue;let r=this.meteors[a],o=this.time-r.launchTime;if(o<-.14||o>r.flightDur+t)continue;let s=this.portalSlots[r.portalIdx%n];this._v4.copy(s.pos),this._v2.copy(r.target).sub(this._v4).normalize();let c=o+e*.55;if(c>=0&&c<.26&&p<20){let e=c/.26,t=(.45+e*1.45)*r.scale;this._q1.setFromUnitVectors(this._up,s.aimDir),this._v3.set(t,1,t),this._m1.compose(this._v4,this._q1,this._v3),this.muzzleInst.setMatrixAt(p,this._m1),this._col3.copy(this._col1).multiplyScalar((1-e)*.95),this.muzzleInst.setColorAt(p,this._col3),p++}if(m<36){let n=r.scale*this.arrowSize,i=1.95*n,a=0;if(o<0){let t=(o+e)/e,n=-i+(i+.15)*(t*t*(3-2*t));this._v1.copy(this._v4).addScaledVector(this._v2,n)}else if(o<=r.flightDur){let e=o*r.invFlightDur,t=e*(.76+.24*e);this._v1.lerpVectors(this._v4,r.target,t),this._v1.addScaledVector(this._v2,.15*(1-t))}else a=((o-r.flightDur)/t)**.85*1.04,this._v1.copy(r.target).addScaledVector(this._v2,.22);this._q1.setFromUnitVectors(this._fwd,this._v2);let c=-s.aimDir.dot(s.pos);this._v3.set(n*.95,n*.95,n*1.05),this._m1.compose(this._v1,this._q1,this._v3),this.meteorCoreInst.setMatrixAt(m,this._m1),h.setXYZW(m,s.aimDir.x,s.aimDir.y,s.aimDir.z,c),v.setX(m,a),this._v3.set(n*1.08,n*1.08,n*1.12),this._m1.compose(this._v1,this._q1,this._v3),this.meteorSheathInst.setMatrixAt(m,this._m1),g.setXYZW(m,s.aimDir.x,s.aimDir.y,s.aimDir.z,c),y.setX(m,a);let l=8.8*n;this._v3.set(n*.9,n*.9,l),this._m1.compose(this._v1,this._q1,this._v3),this.meteorTrailInst.setMatrixAt(m,this._m1),_.setXYZW(m,s.aimDir.x,s.aimDir.y,s.aimDir.z,c),b.setX(m,a),m++}}}this._commitInst(this.muzzleInst,p,!0),this._commitInst(this.meteorCoreInst,m,!1),this._commitAttr(h,m,4),this._commitAttr(v,m,1),this._commitInst(this.meteorSheathInst,m,!1),this._commitAttr(g,m,4),this._commitAttr(y,m,1),this._commitInst(this.meteorTrailInst,m,!1),this._commitAttr(_,m,4),this._commitAttr(b,m,1);let x=0;if(this.time<6.2){this._col1.set(this.params.meteorColor).lerp(this._colWhite,.45),this._col2.set(this.params.portalAccent).lerp(this._colWhite,.45);for(let e=0;e<this.trailSparks.length;e++){let t=this.trailSparks[e];if(i&&!i[t.meteorIdx])continue;let r=this.meteors[t.meteorIdx],a=this.time-(r.launchTime+t.lag);if(a<0||a>r.flightDur+.18)continue;let o=this._clamp01(a*r.invFlightDur),s=this.portalSlots[r.portalIdx%n];this._v4.copy(s.pos).addScaledVector(s.aimDir,.14),this._v1.lerpVectors(this._v4,r.target,o*(.76+.24*o)),this._v1.x+=t.spreadX*(.35+o),this._v1.y+=t.spreadY*(.35+o),this._v1.z+=t.spreadZ*(.35+o),this._v2.copy(r.target).sub(this._v4).normalize(),this._q1.setFromUnitVectors(this._fwd,this._v2);let c=t.scale*(1-this._smoothstep(r.flightDur-.05,r.flightDur+.18,a));c<=.02||(this._v3.set(c*.65,c*.65,c*2.1),this._m1.compose(this._v1,this._q1,this._v3),this.sparkInst.setMatrixAt(x,this._m1),this.sparkInst.setColorAt(x,e%3==0?this._col2:this._col1),x++)}}this._commitInst(this.sparkInst,x,!0);let S=this._smoothstep(1.85,2.75,this.time),C=this._smoothstep(5.85,7.35,this.time);this._materials.scorch.uniforms.uIntensity.value=S*(1-C*.85),this._materials.scorch.uniforms.uDissolve.value=C,this.scorchMesh.visible=S>.01&&C<.99;let w=0,T=0,E=0,D=0,O=0,k=0,A=0,j=0,M=0,N=0,P=0,F=this._geometries.cloudInstGeo.attributes.aLife,I=this._geometries.smokeInstGeo.attributes.aLife,L=this._geometries.spikeInstGeo.attributes.aTint,R=this._geometries.flashInstGeo.attributes.aAge,z=this._geometries.arcInstGeo.attributes.aArcState,B=this._geometries.shardInstGeo.attributes.aTint,V=this._geometries.crackGlowInst.attributes.aCrackState;this._col1.set(this.params.portalColor).lerp(this._colSpikeBlueRef,.35),this._col2.set(this.params.explosionColor).lerp(this._colSpikeMagRef,.35);let H=this.blastSize;for(let e=0;e<r;e++){if(i&&!i[e])continue;let t=this.explosions[e],n=this.time-t.time;if(n<0||n>1.95)continue;let r=t.scale*H;if(n<.1&&k<18){let i=n/.1,a=(t.isMajor?1.45:.9)*r*(1-i*.45);this._v1.set(t.pos.x,.48*r,t.pos.z),this._q1.setFromAxisAngle(this._up,e*1.7+i*.9),this._v3.set(a,a,a),this._m1.compose(this._v1,this._q1,this._v3),this.impactFlashInst.setMatrixAt(k,this._m1),R.setX(k,i),k++}if(n<1.85&&N<24&&(t.isMajor||e%2==0)){let i=n/1.85,a=.35+.65*this._smoothstep(0,.08,n)**.45,o=(t.isMajor?2.55:1.55)*r*a;this._q1.setFromAxisAngle(this._up,t.crackRot),this._v3.set(o,1,o),this._v1.set(t.pos.x,.026+N%5*.002,t.pos.z),this._m1.compose(this._v1,this._q1,this._v3),this.crackGlowInst.setMatrixAt(N,this._m1),V.setXY(N,i,e*.27),N++}if(n>.05&&n<1.55&&P<72)for(let e=0;e<t.crackSparks.length&&!(P>=72);e++){let i=t.crackSparks[e],a=n-i.delay;if(a<=0||a>1.05)continue;let o=a/1.05,s=i.scale*r*Math.sin(o*Math.PI);s<.02||(this._v1.set(t.pos.x+i.ox*r+i.driftX*a*H,.08+i.spdY*a*H,t.pos.z+i.oz*r+i.driftZ*a*H),this._q1.setFromUnitVectors(this._fwd,this._up),this._v3.set(s*.35,s*.35,s*1.45),this._m1.compose(this._v1,this._q1,this._v3),this.crackSparkInst.setMatrixAt(P,this._m1),this._col3.copy(i.tint>.55?this._col2:this._col1).lerp(this._colWhite,.45),this.crackSparkInst.setColorAt(P,this._col3),P++)}if(n<.44&&E<24){let i=n/.44,a=(.85+i**.48*3.65)*r;this._v1.set(t.pos.x,.09+i*.05,t.pos.z),this._q1.setFromAxisAngle(this._up,e*1.37),this._v3.set(a,1,a),this._m1.compose(this._v1,this._q1,this._v3),this.shockInst.setMatrixAt(E,this._m1),this._col3.copy(this._col1).lerp(this._col2,i).multiplyScalar(this.params.lightBackground?.85*(1-i*.55):(1-i)*.95),this.shockInst.setColorAt(E,this._col3.multiplyScalar(this.blastGlow)),E++}if(t.arcs.length>0&&n>.03&&n<.62&&A<32){let e=(n-.03)/.59,i=this._smoothstep(0,.45,e)**.55*(.72+.38*e);for(let n=0;n<t.arcs.length&&!(A>=32);n++){let a=t.arcs[n],o=a.maxR*r*i;this._v1.set(t.pos.x,a.yOff*r+e*.45*H,t.pos.z),this._v3.set(o,o,1),this._m1.compose(this._v1,a.quat,this._v3),this.energyArcInst.setMatrixAt(A,this._m1),z.setXYZ(A,e,a.dirSign*(a.phase+.5),n),A++}}let a=t.isMajor?.92:.64;if(n<a&&w<96)for(let i=0;i<t.puffs.length&&!(w>=96);i++){let o=t.puffs[i],s=n-o.delay;if(s<=0||s>=a)continue;let c=s/a,l=(.48+.52*this._smoothstep(0,.16,c)**.45)*(.88+.36*c),u=o.r*r*l;this._v1.set(t.pos.x+o.ox*r*(.68+.52*c),t.pos.y+o.oy*r*(.55+.7*c),t.pos.z+o.oz*r*(.68+.52*c)),this._q1.setFromAxisAngle(this._up,o.rotY+c*.45),this._v3.set(u,u*(.94+.14*(1-c)),u),this._m1.compose(this._v1,this._q1,this._v3),this.cloudInst.setMatrixAt(w,this._m1),F.setXY(w,c,e*.19+i*.73),w++}let o=t.isMajor?.52:.36;if(n<o&&T<192){let e=n/o,i=.62+.38*this._smoothstep(0,.14,e)**.4,a=1-this._smoothstep(.28,1,e);for(let n=0;n<t.spikes.length&&!(T>=192);n++){let o=t.spikes[n],s=o.len*r*i*(.5+.5*a),c=o.width*r*a*1.42;if(s<.05||c<.025)continue;let l=(.1+e**1.15*.85)*r;this._v1.set(t.pos.x,t.pos.y+.58*r,t.pos.z).addScaledVector(o.dir,l),this._v3.set(c,s,c),this._m1.compose(this._v1,o.quat,this._v3),this.spikeInst.setMatrixAt(T,this._m1),L.setX(T,o.tint),T++}}let s=t.isMajor?.42:.3;if(n<s&&j<120){let e=n/s,i=1-this._smoothstep(.3,1,e);for(let n=0;n<t.streaks.length&&!(j>=120);n++){let a=t.streaks[n],o=(.45+e**.65*a.spd*s)*r,c=a.len*r*(.55+.45*i),l=(.85+.45*i)*r*i;if(l<.04)continue;this._v1.set(t.pos.x,t.pos.y+.42*r,t.pos.z).addScaledVector(a.dir,o),this._v3.set(l,c,l),this._m1.compose(this._v1,a.quat,this._v3),this.streakInst.setMatrixAt(j,this._m1);let u=this._smoothstep(.38,.95,e)*.85+a.tint*.22;this._col3.set(this.params.meteorColor).lerp(this._col2,this._clamp01(u)),a.tint>.75&&this._col3.lerp(this._colWhite,.35),this._col3.multiplyScalar(this.params.lightBackground?.85:.55+.45*i),this.streakInst.setColorAt(j,this._col3),j++}}if(n<1.28&&D<84){let e=n/1.28,i=1-this._smoothstep(.75,1,e);for(let e=0;e<t.rocks.length&&!(D>=84);e++){let a=t.rocks[e],o=.22+a.vy*n-7.75*n*n;o<.14&&(o=.14+Math.abs(o-.14)*.28),this._v1.set(t.pos.x+a.vx*n*H,o*H,t.pos.z+a.vz*n*H),this._euler.set(a.rx*n,a.ry*n,(a.rx+a.ry)*.5*n),this._q1.setFromEuler(this._euler);let s=a.scale*r*i;this._v3.set(s,s,s),this._m1.compose(this._v1,this._q1,this._v3),this.rockInst.setMatrixAt(D,this._m1),D++}}if(n<1.05&&M<56){let e=n/1.05,i=1-this._smoothstep(.62,1,e);for(let e=0;e<t.shards.length&&!(M>=56);e++){let a=t.shards[e],o=.28+a.vy*n-6*n*n;o<.12&&(o=.12),this._v1.set(t.pos.x+a.vx*n*H,o*H,t.pos.z+a.vz*n*H),this._euler.set(a.rx*n,a.ry*n,a.rx*.6*n),this._q1.setFromEuler(this._euler);let s=a.scale*r*i;this._v3.set(s,s,s),this._m1.compose(this._v1,this._q1,this._v3),this.shardInst.setMatrixAt(M,this._m1),B.setX(M,a.tint),M++}}if(t.isMajor&&n>.24&&n<1.46&&O<48){let i=(n-.24)/1.22;this._v1.set(t.pos.x+Math.sin(e*2.3)*.52*i*H,.74+i*2.85*r,t.pos.z+Math.cos(e*1.9)*.52*i*H);let a=(.82+i*1.15)*r;this._q1.setFromAxisAngle(this._up,e+i),this._v3.set(a,a*.88,a),this._m1.compose(this._v1,this._q1,this._v3),this.smokeInst.setMatrixAt(O,this._m1),I.setXY(O,i,e*.41),O++}}this._commitInst(this.impactFlashInst,k,!1),this._commitAttr(R,k,1),this._commitInst(this.shockInst,E,!0),this._commitInst(this.energyArcInst,A,!1),this._commitAttr(z,A,3),this._commitInst(this.cloudInst,w,!1),this._commitAttr(F,w,2),this._commitInst(this.spikeInst,T,!1),this._commitAttr(L,T,1),this._commitInst(this.streakInst,j,!0),this._commitInst(this.rockInst,D,!1),this._commitInst(this.shardInst,M,!1),this._commitAttr(B,M,1),this._commitInst(this.smokeInst,O,!1),this._commitAttr(I,O,2),this._commitInst(this.crackGlowInst,N,!1),this._commitAttr(V,N,2),this._commitInst(this.crackSparkInst,P,!0)}dispose(){for(let e of this.root.children)e.isInstancedMesh&&e.dispose();this.root.removeFromParent(),this.root.clear(),Object.values(this._textures).forEach(e=>e&&e.dispose()),Object.values(this._geometries).forEach(e=>e&&e.dispose()),Object.values(this._materials).forEach(e=>e&&e.dispose())}};let _=Object.freeze([`Galaxy portal`,`Fractured portal rim`,`Portal light slit`,`Portal rune rim`,`Portal suction motes`,`Launch flash`,`Arrow core`,`Sculpted arrowhead`,`Crossed arrow trail`,`Trail sparks`,`Scorch field`,`Ground fractures`,`Ground sparks`,`Blast clouds`,`Blast spikes`,`Shock rings`,`Flying rocks`,`Rising smoke`,`White-hot impact flash`,`Broken energy rings`,`Radial streaks`,`Dimensional shards`]);function v(e={}){return{size:l(e.size,.25,2,1),speed:l(e.speed,.25,2,1),...m(e)}}return e.HYPERDIMENSIONAL_METEOR_ARROW=h,e.createHyperdimensionalMeteorArrowEffect=function(e,n={}){let{duration:r,maxParticles:i}=h,a={start:1.5,end:1.65,...e.lifecycle},o=new t.Group;o.name=e.id,o.userData.layerNames=_;let s=e=>({color:h.color,density:1,detail:1,...v(e)}),c=s(n),l=null,u=0,d=!1;o.scale.setScalar(c.size);function f(e){!d&&Number.isFinite(e)&&(u=t.MathUtils.clamp(e,0,r),o.visible=u<r,u>0&&u<r&&!l&&(l=new g,l.setVisualOptions(c),o.userData.primaryImpactTime=l.explosions.find(e=>e.isMajor).time,o.userData.impactTimes=l.impactTimes,l.root.children.forEach((e,t)=>{e.name=_[t]}),o.add(l.root)),l?.setTime(u))}return{group:o,lifecycle:a,duration:r,maxParticles:i,get settings(){return c},get elapsed(){return u},get particleCount(){return l?.root.children.reduce((e,t)=>e+(t.visible?t.count??1:0),0)??0},get finished(){return d||u>=r},get phase(){return this.finished?`finished`:u<a.start?`starting`:u>=r-a.end?`ending`:`active`},seek:f,update(e){!this.finished&&Number.isFinite(e)&&e>0&&f(u+e*c.speed)},reset(){f(0)},setOptions(e={}){d||(c=s({...c,...e}),o.scale.setScalar(c.size),l?.setVisualOptions(c)&&(o.userData.impactTimes=l.impactTimes,l.setTime(u)))},dispose(){d||(d=!0,o.visible=!1,o.removeFromParent(),l?.dispose(),l=null)}}},e.normalizeHyperdimensionalMeteorArrowOptions=v,e})({},e);t.HYPERDIMENSIONAL_METEOR_ARROW;var n=t.createHyperdimensionalMeteorArrowEffect;t.normalizeHyperdimensionalMeteorArrowOptions;var r={size:1,speed:1,quantity:60,arrowSize:1,blastSize:1,blastGlow:1};function i(e={}){return n({id:`hyperdimensional-meteor-arrow`,lifecycle:{start:1.5,end:1.65}},{...r,...e})}export{i as default,r as defaultOptions};