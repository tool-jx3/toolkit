import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);function l(e,t,n,r){return typeof e==`number`&&Number.isFinite(e)?Math.min(n,Math.max(t,e)):r}function u(e,t){return typeof e==`string`&&/^#[0-9a-f]{6}$/i.test(e)?e:t}let d=Object.freeze({duration:10,start:1.5,end:2.5,firstStrike:3.02,color:`#28b8ff`,seed:7741}),f=e=>g(e*.82,.25,1),p=.12;function m(e={}){return{color:u(e.color,d.color),secondaryColor:u(e.secondaryColor,`#a855f7`),cloudColor:u(e.cloudColor,`#324260`),sparkColor:u(e.sparkColor,`#ff8528`),size:l(e.size,.25,2,1),speed:l(e.speed,.25,2,1),bloomIntensity:l(e.bloomIntensity,0,2,0),strikeDensity:l(e.strikeDensity,.25,1.22,1),boltThickness:l(e.boltThickness,.25,2,1),swirlSpeed:l(e.swirlSpeed,.25,2,1),rainIntensity:l(e.rainIntensity,0,2,1),erosionSharpness:l(e.erosionSharpness,.25,2,1),cloudHeight:l(e.cloudHeight,1,3,2),quality:e.quality===`mobile`?`mobile`:`high`}}function h(e){let t=e>>>0||1337;return function(){t=t+0x6d2b79f5>>>0;let e=Math.imul(t^t>>>15,1|t);return(((e=e+Math.imul(e^e>>>7,61|e)^e)^e>>>14)>>>0)/4294967296}}function g(e,t,n){return e<t?t:e>n?n:e}function _(e,t){return t<e?0:1}function v(e,t,n){let r=g((n-e)/(t-e),0,1);return r*r*(3-2*r)}function y(e,t){let n=Math.imul(e,374761393)+Math.imul(t,668265263);return n=(n^n>>>13)>>>0,(((n=Math.imul(n,0x4bf19f61)>>>0)^n>>>16)>>>0)/0xffffffff}function b(e,t){let n=Math.floor(e),r=Math.floor(t),i=e-n,a=t-r,o=i*i*(3-2*i),s=a*a*(3-2*a),c=y(n,r),l=y(n+1,r),u=y(n,r+1),d=y(n+1,r+1);return c+(l-c)*o+(u-c)*s+(c-l-u+d)*o*s}function x(e,t){return b(e,t)*.52+b(e*2.03+17.3,t*2.03-9.1)*.28+b(e*4.11-5.4,t*4.11+21.7)*.2}function S(e){let n=new Uint8Array(e*e*4);function r(e,t,n){let r=(e%n+n)%n,i=(t%n+n)%n,a=Math.imul(r,374761393)+Math.imul(i,668265263)+Math.imul(n,0x55fdc781);return a=(a^a>>>13)>>>0,(((a=Math.imul(a,0x4bf19f61)>>>0)^a>>>16)>>>0)/0xffffffff}function i(e,t,n){let i=e*n,a=t*n,o=Math.floor(i),s=Math.floor(a),c=i-o,l=a-s,u=c*c*(3-2*c),d=l*l*(3-2*l),f=r(o,s,n),p=r(o+1,s,n),m=r(o,s+1,n),h=r(o+1,s+1,n);return f+(p-f)*u+(m-f)*d+(f-p-m+h)*u*d}function a(e,t,n){let i=e*n,a=t*n,o=Math.floor(i),s=Math.floor(a),c=9;for(let e=-1;e<=1;e++)for(let t=-1;t<=1;t++){let l=o+t,u=s+e,d=l+r(l,u,n)*.85,f=u+r(l+31,u+17,n)*.85,p=Math.hypot(i-d,a-f);p<c&&(c=p)}return g(1-c,0,1)}for(let t=0;t<e;t++)for(let r=0;r<e;r++){let o=r/e,s=t/e,c=i(o,s,4)*.48+i(o,s,8)*.28+i(o,s,16)*.15+i(o,s,32)*.09,l=i(o+.37,s+.19,8)*.58+i(o+.11,s+.63,18)*.42,u=1-Math.abs(c*2-1),d=a(o,s,4)*.65+a(o+.23,s+.41,8)*.35,f=(t*e+r)*4;n[f]=Math.floor(g(c,0,1)*255),n[f+1]=Math.floor(g(l,0,1)*255),n[f+2]=Math.floor(g(u*u,0,1)*255),n[f+3]=Math.floor(g(d,0,1)*255)}let o=new t.DataTexture(n,e,e,t.RGBAFormat);return o.flipY=!0,o.generateMipmaps=!0,o.minFilter=t.LinearMipmapLinearFilter,o.magFilter=t.LinearFilter,o.wrapS=t.RepeatWrapping,o.wrapT=t.RepeatWrapping,o.needsUpdate=!0,o}function C(e=256){let n=new Float32Array(e*e),r=[{cx:.5,cy:.52,rx:.3,ry:.28,w:1},{cx:.31,cy:.48,rx:.23,ry:.22,w:.86},{cx:.69,cy:.49,rx:.23,ry:.22,w:.86},{cx:.4,cy:.67,rx:.22,ry:.21,w:.88},{cx:.61,cy:.66,rx:.22,ry:.2,w:.84},{cx:.5,cy:.72,rx:.2,ry:.19,w:.9},{cx:.38,cy:.35,rx:.21,ry:.18,w:.76},{cx:.63,cy:.35,rx:.21,ry:.18,w:.76}];for(let t=0;t<e;t++){let i=t/(e-1);for(let a=0;a<e;a++){let o=a/(e-1),s=0;for(let e=0;e<r.length;e++){let t=r[e],n=(o-t.cx)/t.rx,a=(i-t.cy)/t.ry,c=n*n+a*a;if(c<1){let e=Math.sqrt(1-c)*t.w,n=.14,r=Math.max(n-Math.abs(s-e),0)/n;s=Math.max(s,e)+r*r*n*.25}}let c=x(o*5,i*5,4,17),l=x(o*11,i*11,3,53),u=(c-.48)*.34+(l-.5)*.16,d=Math.min(o,1-o)*7.5,f=Math.min(i,1-i)*7.5,p=g(Math.min(d,f),0,1);n[t*e+a]=Math.max(0,(s+u*Math.min(1,s*2.2))*p)}}let i=new Uint8Array(e*e*4);for(let t=0;t<e;t++){let r=Math.max(0,t-1),a=Math.min(e-1,t+1);for(let o=0;o<e;o++){let s=Math.max(0,o-1),c=Math.min(e-1,o+1),l=n[t*e+o],u=(n[t*e+c]-n[t*e+s])*18,d=(n[a*e+o]-n[r*e+o])*18,f=Math.sqrt(u*u+d*d+1),p=-u/f,m=-d/f,h=(t*e+o)*4;i[h]=Math.floor(g(p*.5+.5,0,1)*255),i[h+1]=Math.floor(g(m*.5+.5,0,1)*255),i[h+2]=Math.floor(g(l*.92,0,1)*255),i[h+3]=Math.floor(g(v(.06,.42,l),0,1)*255)}}let a=new t.DataTexture(i,e,e,t.RGBAFormat);return a.wrapS=t.ClampToEdgeWrapping,a.wrapT=t.ClampToEdgeWrapping,a.magFilter=t.LinearFilter,a.minFilter=t.LinearMipmapLinearFilter,a.generateMipmaps=!0,a.needsUpdate=!0,a}function w(e,n,r,i,a,o){let s=[e.clone(),n.clone()],c=new t.Vector3().subVectors(n,e),l=c.length();l<1e-4?c.set(0,-1,0):c.divideScalar(l);let u=Math.abs(c.y)<.9?new t.Vector3(0,1,0):new t.Vector3(1,0,0),d=new t.Vector3().crossVectors(c,u).normalize(),f=new t.Vector3().crossVectors(c,d).normalize(),p=Math.min(i,l*.24);for(let e=0;e<r;e++){let e=[s[0]];for(let n=0;n<s.length-1;n++){let r=s[n],i=s[n+1],o=r.distanceTo(i),c=Math.min(p,o*.32),l=new t.Vector3().lerpVectors(r,i,.5);l.addScaledVector(d,(a()-.5)*2*c),l.addScaledVector(f,(a()-.5)*2*c),e.push(l,i)}s=e,p*=.55}if(o){let e=s.length-1;for(let t=1;t<e;t++){let n=Math.sin(t/e*Math.PI);s[t].addScaledVector(d,o.x*n),s[t].addScaledVector(f,o.z*n)}}return s}var T=class{constructor(e,n,r){this.maxSegments=Math.min(e,16383);let i=this.maxSegments*4,a=this.maxSegments*6;this.posArr=new Float32Array(i*3),this.tanArr=new Float32Array(i*3),this.sideArr=new Float32Array(i),this.uvArr=new Float32Array(i*2),this.styleArr=new Float32Array(i*4);let o=new Uint16Array(a);for(let e=0;e<this.maxSegments;e++){let t=e*4,n=e*6;o[n]=t,o[n+1]=t+1,o[n+2]=t+2,o[n+3]=t+1,o[n+4]=t+3,o[n+5]=t+2,this.sideArr[t]=-1,this.sideArr[t+1]=1,this.sideArr[t+2]=-1,this.sideArr[t+3]=1,this.uvArr[t*2]=0,this.uvArr[(t+1)*2]=1,this.uvArr[(t+2)*2]=0,this.uvArr[(t+3)*2]=1}let s=new t.BufferAttribute(this.posArr,3),c=new t.BufferAttribute(this.tanArr,3),l=new t.BufferAttribute(this.sideArr,1),u=new t.BufferAttribute(this.uvArr,2),d=new t.BufferAttribute(this.styleArr,4);t.DynamicDrawUsage!==void 0&&(s.setUsage(t.DynamicDrawUsage),c.setUsage(t.DynamicDrawUsage),u.setUsage(t.DynamicDrawUsage),d.setUsage(t.DynamicDrawUsage)),this.geo=new t.BufferGeometry,this.geo.setAttribute(`position`,s),this.geo.setAttribute(`aTangent`,c),this.geo.setAttribute(`aSide`,l),this.geo.setAttribute(`uv`,u),this.geo.setAttribute(`aStyle`,d),this.geo.setIndex(new t.BufferAttribute(o,1)),this.geo.setDrawRange(0,0),this.mat=new t.ShaderMaterial({uniforms:{uTime:{value:0},uPrimary:{value:new t.Color(n)},uSecondary:{value:new t.Color(r)}},vertexShader:`
          attribute vec3 aTangent;
          attribute float aSide;
          attribute vec4 aStyle;
          varying vec2 vUv;
          varying vec4 vStyle;
          void main() {
            vUv = uv;
            vStyle = aStyle;
            vec4 worldPos = modelMatrix * vec4(position, 1.0);
            float rawW = length(aTangent);
            vec3 tanDir = rawW > 0.0001 ? (mat3(modelMatrix) * (aTangent / rawW)) : vec3(0.0, -1.0, 0.0);
            vec3 toCam = cameraPosition - worldPos.xyz;
            float dist = length(toCam);
            vec3 viewDir = toCam / max(dist, 0.001);
            vec3 right = cross(viewDir, normalize(tanDir));
            float rLen = length(right);
            right = rLen > 0.0001 ? (right / rLen) : vec3(1.0, 0.0, 0.0);
            // Screen-space minimum pixel width clamping -> ZERO broken dotted capillary lines at any distance!
            float minWorldW = dist * 0.0026;
            float finalW = max(rawW, minWorldW);
            worldPos.xyz += right * (aSide * finalW);
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `,fragmentShader:`
          uniform float uTime;
          uniform vec3 uPrimary;
          uniform vec3 uSecondary;
          varying vec2 vUv;
          varying vec4 vStyle;
          void main() {
            float opacity = vStyle.y;
            float reveal  = vStyle.z;
            if (opacity < 0.01 || vUv.y > reveal) discard;
            float pulseWave = 0.88 + 0.12 * sin(vUv.y * 34.0 - uTime * 42.0);
            float wobble = sin(vUv.y * 26.0 + uTime * 28.0) * 0.04;
            float d = abs((vUv.x + wobble) * 2.0 - 1.0);
            float core   = exp(-d * d * 64.0);
            float sheath = exp(-d * d * 10.5) * pulseWave;
            float aura   = exp(-d * d * 2.1);
            float endFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
            float headBoost = smoothstep(reveal - 0.14, reveal, vUv.y) * step(reveal, 0.98) * 0.45;
            vec3 midTint  = mix(uPrimary, uSecondary, vStyle.x);
            vec3 auraTint = mix(mix(uPrimary, uSecondary, 0.62), uSecondary, vStyle.x * 0.72);
            vec3 col = auraTint * aura * 0.44 + midTint * sheath * 1.12 + vec3(0.99, 0.996, 1.0) * core * 1.72;
            col *= (vStyle.w + headBoost) * opacity * endFade;
            float alpha = clamp((aura * 0.38 + sheath * 0.86 + core) * opacity * endFade, 0.0, 1.0);
            gl_FragColor = vec4(col, alpha);
          }
        `,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.mesh=new t.Mesh(this.geo,this.mat),this.mesh.frustumCulled=!1,this.segCursor=0,this._tans=[]}reset(){this.segCursor=0}addRibbon(e,n,r,i,a,o,s,c){let l=c===void 0?e.length:c;if(l<2||a<.01)return;let u=l-1;if(this.segCursor+u>this.maxSegments)return;for(;this._tans.length<l;)this._tans.push(new t.Vector3);for(let t=0;t<l;t++){let n=this._tans[t];t===0?n.subVectors(e[1],e[0]):t===l-1?n.subVectors(e[l-1],e[l-2]):n.subVectors(e[t+1],e[t-1]),n.lengthSq()<1e-7?n.set(0,-1,0):n.normalize()}let d=this.posArr,f=this.tanArr,p=this.sideArr,m=this.uvArr,h=this.styleArr;for(let t=0;t<u;t++){let c=e[t],l=e[t+1],g=this._tans[t],_=this._tans[t+1],v=r*(n?n[t]:1),y=r*(n?n[t+1]:1),b=t/u,x=(t+1)/u,S=this.segCursor*4;d[S*3]=c.x,d[S*3+1]=c.y,d[S*3+2]=c.z,f[S*3]=g.x*v,f[S*3+1]=g.y*v,f[S*3+2]=g.z*v,p[S]=-1,m[S*2]=0,m[S*2+1]=b,h[S*4]=i,h[S*4+1]=a,h[S*4+2]=o,h[S*4+3]=s,S++,d[S*3]=c.x,d[S*3+1]=c.y,d[S*3+2]=c.z,f[S*3]=g.x*v,f[S*3+1]=g.y*v,f[S*3+2]=g.z*v,p[S]=1,m[S*2]=1,m[S*2+1]=b,h[S*4]=i,h[S*4+1]=a,h[S*4+2]=o,h[S*4+3]=s,S++,d[S*3]=l.x,d[S*3+1]=l.y,d[S*3+2]=l.z,f[S*3]=_.x*y,f[S*3+1]=_.y*y,f[S*3+2]=_.z*y,p[S]=-1,m[S*2]=0,m[S*2+1]=x,h[S*4]=i,h[S*4+1]=a,h[S*4+2]=o,h[S*4+3]=s,S++,d[S*3]=l.x,d[S*3+1]=l.y,d[S*3+2]=l.z,f[S*3]=_.x*y,f[S*3+1]=_.y*y,f[S*3+2]=_.z*y,p[S]=1,m[S*2]=1,m[S*2+1]=x,h[S*4]=i,h[S*4+1]=a,h[S*4+2]=o,h[S*4+3]=s,this.segCursor++}}_uploadPartial(e,t){typeof e.clearUpdateRanges==`function`?(e.clearUpdateRanges(),e.addUpdateRange(0,t)):e.updateRange&&(e.updateRange.offset=0,e.updateRange.count=t),e.needsUpdate=!0}commit(){let e=this.segCursor*4;this.geo.setDrawRange(0,this.segCursor*6),this.segCursor>0&&(this._uploadPartial(this.geo.attributes.position,e*3),this._uploadPartial(this.geo.attributes.aTangent,e*3),this._uploadPartial(this.geo.attributes.uv,e*2),this._uploadPartial(this.geo.attributes.aStyle,e*4)),this.mesh.visible=this.segCursor>0}dispose(){this.geo.dispose(),this.mat.dispose()}},E=class{constructor(e){this.duration=10,this.quality=e.quality,this.time=0,this.seed=e&&e.seed||7741,this.activeBoltCount=0,this.params=e,this.root=new t.Group,this.noiseTex=S(128),this.cloudNormalTex=C(128),this.strikeLights=[];for(let e=0;e<6;e++)this.strikeLights.push(new t.Vector4(0,0,0,0));this.disposables=[this.noiseTex,this.cloudNormalTex],this.dummy=new t.Object3D,this.ribbonBatch=new T(4800,this.params.primaryColor,this.params.secondaryColor),this.ribbonBatch.mesh.renderOrder=5,this.root.add(this.ribbonBatch.mesh),this._buildVolumetricClouds(),this._buildCloudInternalGlow(),this._buildIonVortexFunnel(),this._buildGodRays(),this._buildRainCurtain(),this._buildGroundGlowDecals(),this._buildPlasmaFlameWaves(),this._buildShockwaveRings(),this._buildBallisticDebris(),this._buildGroundMist(),this._buildSparksAndIons(),this.reseed(this.seed),this.applyParams(),this.setTime(0)}_buildVolumetricClouds(){let e=new t.CircleGeometry(.58,6);this.puffCount=76,this.puffMeta=[];let n=new Float32Array(304),r=h(515);for(let e=0;e<76;e++){let t,i,a,o,s,c;if(e<16)c=0,t=e/16*Math.PI*2+r()*.35,i=1.5+r()*4.4,a=0+r()*1.1,o=5+r()*2,s=.78+r()*.21;else if(e<42)c=1,t=(e-16)/26*Math.PI*2+r()*.38,i=4.2+r()*6.8,a=1+r()*2.2,o=5.6+r()*2.4,s=.44+r()*.36;else if(e<64){c=2,t=(e-42)/22*Math.PI*2+r()*.48,i=r()*9.6;let n=Math.max(0,1-i/10.6)**.8;a=2+n*3.4+r()*1.1,o=6+r()*2.8,s=.52+n*.44}else c=3,t=(e-64)/12*Math.PI*2+r()*.28,i=8.8+r()*4.6,a=.6+r()*1.8,o=6.4+r()*2.4,s=.04+r()*.34;let l=i*1.75+6.5+r()*4,u=t-(1.05+r()*.55),d=(c===2?.14:.26)*(.75+r()*.5)*(1/(.7+i*.06));this.puffMeta.push({angle:t,radius:i,yOffset:a,size:o,dissolveOrder:s,zone:c,startRadius:l,startAngle:u,swirlRate:d,startYBias:(r()-.3)*2.8,aspect:1.12+r()*.36,roll:(r()-.5)*.85,bobPhase:r()*6.28,gatherDelay:g(i/20*.24+r()*.14,0,.38),xStretch:1.06}),n[e*4]=r()*100,n[e*4+1]=s,n[e*4+2]=c/3,n[e*4+3]=.68+r()*.64}this.puffBaseSeeds=n,this.puffSortedSeeds=new Float32Array(304),this.puffSeedAttr=new t.InstancedBufferAttribute(this.puffSortedSeeds,4),e.setAttribute(`aPuff`,this.puffSeedAttr),this.puffSortItems=Array.from({length:76},(e,t)=>({idx:t,x:0,y:0,z:0,sf:1,distSq:0})),this.puffMat=new t.ShaderMaterial({uniforms:{uTime:{value:0},uGather:{value:0},uCharge:{value:0},uStrikeEnergy:{value:0},uDissolve:{value:0},uErosionSharp:{value:1},uCloudHeight:{value:this.params.cloudHeight},uCloudColor:{value:new t.Color(this.params.cloudColor)},uPrimary:{value:new t.Color(this.params.primaryColor)},uSecondary:{value:new t.Color(this.params.secondaryColor)},uStrikeLights:{value:this.strikeLights},uCloudNormalTex:{value:this.cloudNormalTex},uNoiseTex:{value:this.noiseTex}},vertexShader:`
          attribute vec4 aPuff;
          uniform float uTime;
          uniform float uGather;
          uniform float uCharge;
          uniform float uStrikeEnergy;
          uniform float uDissolve;
          uniform float uErosionSharp;
          uniform float uCloudHeight;
          uniform vec3 uPrimary;
          uniform vec3 uSecondary;
          uniform vec4 uStrikeLights[6];

          varying vec2 vUv;
          varying vec2 vNoiseUv;
          varying vec4 vCloudCut;   // baseCut, feather, heightGrad, alphaMul
          varying vec3 vBellyGlow;  // precomputed per-vertex storm-eye glow
          varying vec3 vCleftGlow;  // precomputed per-vertex violet subsurface + 3-strike bounce!
          varying vec2 vZoneInfo;   // bellyWeight, crownWeight

          void main() {
            vUv = uv;
            vNoiseUv = uv * 1.25 + vec2(aPuff.x * 0.073 + uTime * 0.014, aPuff.x * 0.041 - uTime * 0.011);
            vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
            vec3 worldPos = wp.xyz;

            float baseCut = 0.14;
            if (uGather < 0.99) baseCut += (1.0 - smoothstep(0.0, 0.72, uGather)) * 0.48;
            if (uDissolve > 0.001) {
              float outerBias = (1.0 - aPuff.y) * 0.38;
              float bottomBias = smoothstep(18.0, 11.0, worldPos.y) * 0.16;
              baseCut += uDissolve * 0.96 + (outerBias + bottomBias) * smoothstep(0.0, 0.45, uDissolve);
            }
            float feather = (0.14 + 0.18 * uDissolve) / max(uErosionSharp, 0.45);
            float hBase = 17.2 + (uCloudHeight - 2.0) * 3.5;
            float hTop = hBase + 5.8 * (0.65 + 0.35 * uCloudHeight);
            float heightGrad = smoothstep(hBase, hTop, worldPos.y);
            float alphaMul = (1.0 - smoothstep(0.84, 1.0, uDissolve)) * (aPuff.z > 0.85 ? 0.82 : 1.0);
            vCloudCut = vec4(baseCut, feather, heightGrad, alphaMul);

            // Hoist all smooth volumetric subsurface & 3-strike lighting to vertex shader (saves ~55% cloud fragment ALU!)
            float radial = length(worldPos.xz * vec2(0.88, 0.88));
            float bellyY = smoothstep(hBase + 4.5, hBase, worldPos.y);
            float midCrownY = smoothstep(hBase + 0.8, hBase + 4.8, worldPos.y) * smoothstep(hTop + 2.0, hBase + 4.5, worldPos.y);
            float flicker = 0.70 + 0.30 * sin(uTime * 19.0 + aPuff.x * 2.7) * cos(uTime * 12.1 + aPuff.x);
            float sheetGather = smoothstep(0.28, 1.35, uTime) * (1.0 - smoothstep(1.35, 1.75, uTime)) * (0.38 + 0.32 * sin(uTime * 12.0 + aPuff.x));
            float residualDissolve = smoothstep(0.55, 0.0, uDissolve) * 0.28 * step(0.001, uDissolve);
            float internalPower = max(sheetGather, max(residualDissolve, max(uCharge * (0.65 + 0.35 * flicker) * 1.18,
                                      uStrikeEnergy * (0.80 + 0.20 * flicker) * 1.35) * (1.0 - uDissolve)));

            vBellyGlow = mix(uPrimary, vec3(0.90, 0.98, 1.0), 0.32) * exp(-radial * 0.12) * internalPower * 1.15;

            float violetPulse = 0.58 + 0.42 * sin(uTime * 13.0 + worldPos.x * 0.32 + aPuff.x);
            vec3 innerCol = mix(uPrimary, uSecondary, smoothstep(hBase + 0.8, hBase + 5.2, worldPos.y) * 0.82 + smoothstep(2.0, 9.0, radial) * 0.18);
            vec3 cleftAcc = innerCol * (midCrownY * 1.25 + bellyY * 0.42) * exp(-radial * 0.085) * internalPower * violetPulse * 1.40;

            float invDis = 1.0 - uDissolve;
            vec3 sCol = mix(uPrimary, uSecondary, smoothstep(hBase + 1.4, hBase + 6.5, worldPos.y) * 0.76);
            for (int i = 0; i < 3; i++) {
              vec4 sl = uStrikeLights[i];
              if (sl.w > 0.02) {
                vec3 dVec = vec3(sl.x, hBase + 0.8, sl.z) - worldPos;
                float att = sl.w / (1.0 + dot(dVec, dVec) * 0.09);
                cleftAcc += sCol * att * invDis;
              }
            }
            vCleftGlow = cleftAcc;
            vZoneInfo = vec2(bellyY, 0.45 + 0.55 * aPuff.w);

            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,fragmentShader:`
          uniform float uDissolve;
          uniform vec3 uCloudColor;
          uniform vec3 uPrimary;
          uniform vec3 uSecondary;
          uniform sampler2D uCloudNormalTex;
          uniform sampler2D uNoiseTex;

          varying vec2 vUv;
          varying vec2 vNoiseUv;
          varying vec4 vCloudCut;
          varying vec3 vBellyGlow;
          varying vec3 vCleftGlow;
          varying vec2 vZoneInfo;

          void main() {
            vec4 nTex = texture2D(uNoiseTex, vNoiseUv);
            vec2 warpedUv = vUv + (nTex.rg - 0.5) * 0.15 + (nTex.ba - 0.5) * 0.045;
            vec4 atlas = texture2D(uCloudNormalTex, clamp(warpedUv, 0.0, 1.0));
            if (atlas.a < 0.03) discard;

            float fbmErode = (1.0 - nTex.r) * 0.38 + (1.0 - nTex.b) * 0.24;
            float density = atlas.a - fbmErode * (1.0 - atlas.b * 0.65);
            float alpha = smoothstep(vCloudCut.x - vCloudCut.y, vCloudCut.x + vCloudCut.y, density);
            float finalAlpha = alpha * vCloudCut.w;
            if (finalAlpha < 0.03) discard;

            vec2 nXY = atlas.rg * 2.0 - 1.0;
            float nZ = sqrt(max(0.04, 1.0 - dot(nXY, nXY)));
            vec3 N = normalize(vec3(nXY * 1.15, nZ));
            float thickness = atlas.b;

            float topLit = clamp(dot(N, vec3(-0.241, 0.884, 0.402)) * 0.5 + 0.5, 0.0, 1.0);
            float rimTop = smoothstep(0.56, 0.92, topLit) * smoothstep(0.35, 0.85, thickness);
            float heightGrad = vCloudCut.z;
            float billowShade = clamp(topLit * 0.58 + heightGrad * 0.30 + (thickness - 0.45) * 0.34, 0.0, 1.0);

            vec3 deepCharcoal = uCloudColor * vec3(0.32, 0.38, 0.54);
            vec3 stormSlate   = uCloudColor * vec3(0.95, 1.08, 1.28);
            vec3 crownSilver  = mix(uCloudColor * 1.75, vec3(0.68, 0.78, 0.92), 0.54);

            vec3 col = mix(deepCharcoal, stormSlate, smoothstep(0.20, 0.62, billowShade));
            col = mix(col, crownSilver, smoothstep(0.60, 0.92, billowShade) * vZoneInfo.y);
            col += vec3(0.22, 0.30, 0.44) * rimTop * (0.30 + 0.70 * heightGrad) * (1.0 - uDissolve * 0.65);

            float bellyZone = vZoneInfo.x * smoothstep(0.35, -0.85, N.y);
            float underLit = clamp(dot(N, vec3(0.0, -0.924, 0.382)) * 0.5 + 0.5, 0.0, 1.0);
            col += vBellyGlow * (bellyZone * 0.80 + underLit * 0.45);

            float cleftMask = smoothstep(0.76, 0.18, thickness) * (0.45 + 0.55 * nTex.b);
            col += vCleftGlow * (0.29 + 0.80 * cleftMask);

            if (uDissolve > 0.01) {
              float edgeLine = smoothstep(0.02, 0.25, alpha) * (1.0 - smoothstep(0.25, 0.62, alpha));
              col += mix(uPrimary, uSecondary, 0.55) * edgeLine * (1.0 - uDissolve) * 0.65;
            }

            gl_FragColor = vec4(col, clamp(finalAlpha, 0.0, 1.0));
          }
        `,transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.FrontSide}),this.puffInstanced=new t.InstancedMesh(e,this.puffMat,76),this.puffInstanced.renderOrder=2,this.puffInstanced.frustumCulled=!1,this.root.add(this.puffInstanced),this.disposables.push(e,this.puffMat)}_buildIonVortexFunnel(){let e=new t.CylinderGeometry(3.4,.5,15.2,18,8,!0);e.translate(0,-7.6,0),this.funnelMat=new t.ShaderMaterial({uniforms:{uTime:{value:0},uPrimary:{value:new t.Color(this.params.primaryColor)},uSecondary:{value:new t.Color(this.params.secondaryColor)},uIntensity:{value:0},uNoiseTex:{value:this.noiseTex}},vertexShader:`
          uniform float uTime;
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            vUv = uv;
            vec3 p = position;
            float sway = (1.0 - uv.y) * 0.45;
            p.x += sin(uv.y * 5.0 - uTime * 6.0) * sway;
            p.z += cos(uv.y * 5.0 - uTime * 6.0) * sway;
            vec4 wp = modelMatrix * vec4(p, 1.0);
            vNormal = normalize(mat3(modelMatrix) * normal);
            vViewDir = normalize(cameraPosition - wp.xyz);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,fragmentShader:`
          uniform float uTime;
          uniform vec3 uPrimary;
          uniform vec3 uSecondary;
          uniform float uIntensity;
          uniform sampler2D uNoiseTex;
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            if (uIntensity < 0.01) discard;
            float edge = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 1.4);
            float vertFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
            vec2 spiralUv = vec2(vUv.x * 3.0 + vUv.y * 2.2 - uTime * 1.1, vUv.y * 1.6 + uTime * 0.85);
            vec4 n = texture2D(uNoiseTex, spiralUv);
            float bands = smoothstep(0.32, 0.82, n.r * 0.65 + n.b * 0.45);
            float alpha = edge * vertFade * bands * uIntensity * 0.55;
            if (alpha < 0.01) discard;
            vec3 col = mix(uSecondary, uPrimary, vUv.y * 0.6 + n.r * 0.4);
            col = mix(col, vec3(0.95, 0.99, 1.0), smoothstep(0.72, 0.96, bands) * 0.55);
            gl_FragColor = vec4(col * alpha * 1.6, alpha);
          }
        `,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.funnelMesh=new t.Mesh(e,this.funnelMat),this.funnelMesh.position.set(0,18.2,.4),this.funnelMesh.renderOrder=3,this.funnelMesh.frustumCulled=!1,this.root.add(this.funnelMesh),this.disposables.push(e,this.funnelMat)}_buildBallisticDebris(){let e=new t.OctahedronGeometry(.24,0);e.computeVertexNormals(),this.debrisCount=88,this.debrisData=[];let n=h(2121);for(let e=0;e<88;e++)this.debrisData.push({angle:n()*Math.PI*2,radius:1.5+n()*11.5,speed:.7+n()*1.1,phase:n(),vx:(n()-.5)*11,vy:5.5+n()*8.5,vz:(n()-.5)*9,rx:n()*6.28,ry:n()*6.28,scale:.22+n()*.52});this.debrisMat=new t.ShaderMaterial({uniforms:{uPrimary:{value:new t.Color(this.params.primaryColor)},uSparkColor:{value:new t.Color(this.params.sparkColor)}},vertexShader:`
          varying vec3 vNormal;
          varying vec3 vViewDir;
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            vNormal = normalize(mat3(modelMatrix) * (mat3(instanceMatrix) * normal));
            vViewDir = normalize(cameraPosition - wp.xyz);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,fragmentShader:`
          uniform vec3 uPrimary;
          uniform vec3 uSparkColor;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          varying vec3 vWorldPos;
          void main() {
            vec3 N = normalize(vNormal);
            vec3 V = normalize(vViewDir);
            float fres = pow(1.0 - max(dot(N, V), 0.0), 2.0);
            float toStorm = max(dot(N, normalize(vec3(0.0, 3.0, 0.0) - vWorldPos)), 0.0);
            vec3 col = vec3(0.14, 0.15, 0.20) + uPrimary * (fres * 1.15 + toStorm * 0.65) + uSparkColor * smoothstep(2.8, 0.3, vWorldPos.y) * 0.48;
            gl_FragColor = vec4(col, 1.0);
          }
        `,side:t.FrontSide}),this.debrisMesh=new t.InstancedMesh(e,this.debrisMat,88),this.debrisMesh.frustumCulled=!1,this.root.add(this.debrisMesh),this.disposables.push(e,this.debrisMat)}_buildCloudInternalGlow(){let e=new t.CircleGeometry(.58,6);this.innerGlowData=[];let n=h(303),r=new Float32Array(12);for(let e=0;e<12;e++){let t=e<3,i=e>=6,a=e/12*Math.PI*2+n()*.45,o=t?n()*2:i?3.2+n()*6.8:3.6+n()*6.4,s=t?17.2+n()*.8:i?19.6+n()*2.8:17.8+n()*1.8,c=t?11.2+n()*2.8:9.2+n()*3.8;r[e]=t?.12:i?.92:.48,this.innerGlowData.push({angle:a,rad:o,y:s,size:c,isEye:t,isVioletCrown:i,phase:n()*6.28})}e.setAttribute(`aTint`,new t.InstancedBufferAttribute(r,1)),this.innerGlowMat=new t.ShaderMaterial({precision:`mediump`,uniforms:{uTime:{value:0},uPrimary:{value:new t.Color(this.params.primaryColor)},uSecondary:{value:new t.Color(this.params.secondaryColor)},uIntensity:{value:0},uNoiseTex:{value:this.noiseTex}},vertexShader:`
          attribute float aTint;
          varying vec2 vUv;
          varying float vTint;
          void main(){ vUv=uv; vTint=aTint; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0); }
        `,fragmentShader:`
          uniform float uTime;
          uniform vec3 uPrimary;
          uniform vec3 uSecondary;
          uniform float uIntensity;
          uniform sampler2D uNoiseTex;
          varying vec2 vUv;
          varying float vTint;
          void main() {
            vec2 p = vUv * 2.0 - 1.0;
            float r = length(p);
            if (r > 1.0) discard;
            float n = texture2D(uNoiseTex, vUv * 1.1 + vec2(uTime * 0.06, -uTime * 0.05)).r;
            float radial = pow(max(0.0, 1.0 - r), 1.85) * (0.42 + 0.58 * n);
            vec3 tint = mix(uPrimary, uSecondary, vTint);
            gl_FragColor = vec4(tint * radial * uIntensity * 0.38, radial * uIntensity * 0.30);
          }
        `,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.innerGlowInstanced=new t.InstancedMesh(e,this.innerGlowMat,12),this.innerGlowInstanced.frustumCulled=!1,this.root.add(this.innerGlowInstanced),this.disposables.push(e,this.innerGlowMat)}_buildGodRays(){let e=new t.CylinderGeometry(.42,2.55,18.8,10,1,!0);e.translate(0,-9.4,0),this.godRayMat=new t.ShaderMaterial({precision:`mediump`,uniforms:{uTime:{value:0},uPrimary:{value:new t.Color(this.params.primaryColor)},uOpacity:{value:0},uNoiseTex:{value:this.noiseTex}},vertexShader:`
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            vUv = uv;
            vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
            vNormal = normalize(mat3(modelMatrix) * (mat3(instanceMatrix) * normal));
            vViewDir = normalize(cameraPosition - wp.xyz);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,fragmentShader:`
          uniform float uTime;
          uniform vec3 uPrimary;
          uniform float uOpacity;
          uniform sampler2D uNoiseTex;
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            if (uOpacity < 0.005) discard;
            float edge = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 2.5);
            float vertFade = smoothstep(0.0, 0.30, vUv.y) * smoothstep(1.0, 0.62, vUv.y);
            float cloudOcclude = texture2D(uNoiseTex, vec2(vUv.x * 3.0 + uTime * 0.04, vUv.y * 0.45 + uTime * 0.16)).r;
            float rainStreak = texture2D(uNoiseTex, vec2(vUv.x * 7.0, vUv.y * 0.65 + uTime * 0.32)).g;
            float shaft = smoothstep(0.24, 0.78, cloudOcclude * 0.6 + rainStreak * 0.4);
            float topFade = smoothstep(0.16, 0.52, 1.0 - abs(normalize(vViewDir).y));
            float alpha = edge * vertFade * topFade * (0.34 + 0.66 * shaft) * uOpacity * 0.50;
            vec3 col = mix(uPrimary, vec3(0.88, 0.97, 1.0), 0.45);
            gl_FragColor = vec4(col * alpha * 1.48, alpha);
          }
        `,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide});let n=h(808),r=[];for(let e=0;e<8;e++){let t=e/8*Math.PI*2+(n()-.5)*.28,i=5.4+e%2*3.6+n()*2.2,a=.14+i/12*.14;r.push({x:Math.cos(t)*i,y:17.9+n()*.4,z:Math.sin(t)*i,rx:-Math.sin(t)*a,rz:Math.cos(t)*a,sx:.85+n()*.48,sy:1.04+n()*.05})}this.godRayMesh=new t.InstancedMesh(e,this.godRayMat,r.length),this.godRayMesh.frustumCulled=!1;for(let e=0;e<r.length;e++){let t=r[e];this.dummy.position.set(t.x,t.y,t.z),this.dummy.rotation.set(t.rx,0,t.rz),this.dummy.scale.set(t.sx,t.sy,t.sx),this.dummy.updateMatrix(),this.godRayMesh.setMatrixAt(e,this.dummy.matrix)}this.godRayMesh.instanceMatrix.needsUpdate=!0,this.root.add(this.godRayMesh),this.disposables.push(e,this.godRayMat)}_buildRainCurtain(){let e=new t.PlaneGeometry(.018,1.5),n=this.quality===`mobile`?360:640;this.rainCount=n;let r=new Float32Array(n*3),i=new Float32Array(n*3),a=h(909);for(let e=0;e<n;e++){let t=a()*Math.PI*2,n=Math.sqrt(a())*17;r[e*3]=Math.cos(t)*n,r[e*3+1]=Math.sin(t)*n,r[e*3+2]=a(),i[e*3]=17.5+a()*9.5,i[e*3+1]=.6+a()*.95,i[e*3+2]=0}e.setAttribute(`aRainPos`,new t.InstancedBufferAttribute(r,3)),e.setAttribute(`aRainParam`,new t.InstancedBufferAttribute(i,3)),this.rainMat=new t.ShaderMaterial({precision:`mediump`,uniforms:{uTime:{value:0},uPrimary:{value:new t.Color(this.params.primaryColor)},uOpacity:{value:0},uStormLight:{value:0}},vertexShader:`
          attribute vec3 aRainPos;
          attribute vec3 aRainParam;
          uniform float uTime;
          varying vec2 vUv;
          varying vec3 vWorldPos;
          void main(){
            vUv = uv;
            float fall = fract(aRainPos.z + uTime * aRainParam.x * 0.12);
            vec3 center = vec3(aRainPos.x, 18.0 * (1.0 - fall), aRainPos.y);
            // Cylindrical Y-axis camera billboarding directly on GPU, strictly vertical along world -Y fall direction
            vec3 toCam = vec3(cameraPosition.x - center.x, 0.0, cameraPosition.z - center.z);
            float len = max(length(toCam), 0.001);
            vec3 fwd = toCam / len;
            vec3 right = vec3(fwd.z, 0.0, -fwd.x);
            vec4 wp = modelMatrix * vec4(center + right * position.x + vec3(0.0, position.y * aRainParam.y, 0.0), 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,fragmentShader:`
          uniform vec3 uPrimary;
          uniform float uOpacity;
          uniform float uStormLight;
          varying vec2 vUv;
          varying vec3 vWorldPos;
          void main() {
            if (uOpacity < 0.01) discard;
            float r = length(vWorldPos.xz * vec2(0.78, 1.0));
            float litFalloff = exp(-r * 0.12) * (0.44 + 0.82 * uStormLight) + 0.06;
            float streakFade = smoothstep(0.0, 0.38, vUv.y) * smoothstep(1.0, 0.52, vUv.y);
            float alpha = streakFade * litFalloff * uOpacity * 0.28;
            if (alpha < 0.008) discard;
            vec3 col = mix(vec3(0.74, 0.88, 1.0), uPrimary, 0.36);
            gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.48));
          }
        `,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.rainMesh=new t.InstancedMesh(e,this.rainMat,n),this.rainMesh.frustumCulled=!1,this.root.add(this.rainMesh),this.disposables.push(e,this.rainMat)}_buildGroundGlowDecals(){let e=new t.PlaneGeometry(1,1);e.rotateX(-Math.PI/2),this.decalMax=16,this.decalProgAttr=new t.InstancedBufferAttribute(new Float32Array(this.decalMax),1),e.setAttribute(`aProg`,this.decalProgAttr),this.decalMat=new t.ShaderMaterial({uniforms:{uPrimary:{value:new t.Color(this.params.primaryColor)},uSecondary:{value:new t.Color(this.params.secondaryColor)},uNoiseTex:{value:this.noiseTex}},vertexShader:`
          attribute float aProg;
          varying vec2 vUv;
          varying float vProg;
          void main() {
            vUv = uv; vProg = aProg;
            gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          }
        `,fragmentShader:`
          uniform vec3 uPrimary;
          uniform vec3 uSecondary;
          uniform sampler2D uNoiseTex;
          varying vec2 vUv;
          varying float vProg;
          void main() {
            float life = sin(clamp(vProg, 0.0, 1.0) * 3.14159);
            if (life < 0.01) discard;
            vec2 p = vUv * 2.0 - 1.0;
            float r = length(p);
            if (r > 1.0) discard;
            vec4 n1 = texture2D(uNoiseTex, vUv * 2.4);
            vec4 n2 = texture2D(uNoiseTex, vUv * 5.2 + vec2(0.31, 0.17));
            // Branching scorched-earth fissure veins (ZERO radial star-gear artifact!)
            float vein = 1.0 - abs(n1.r * 2.0 - 1.0);
            float fissure = pow(clamp(vein, 0.0, 1.0), 4.5) * (0.5 + 0.5 * n2.b);
            float radialMask = smoothstep(1.0, 0.12, r + (n1.g - 0.5) * 0.32);
            float flashPhase = 1.0 - smoothstep(0.06, 0.34, vProg);
            float coolPhase  = smoothstep(0.18, 0.96, vProg);
            // Warm/Cool Contrast: Cyan-white impact flash -> Incandescent gold -> Molten ember orange-red!
            vec3 electricCol = mix(uPrimary, vec3(0.95, 0.99, 1.0), exp(-r * r * 12.0));
            vec3 moltenCol   = mix(vec3(1.0, 0.72, 0.22), vec3(1.0, 0.24, 0.05), coolPhase) * 1.35;
            vec3 col = mix(moltenCol * (0.65 + 1.85 * fissure), electricCol * (0.85 + 0.9 * fissure), flashPhase);
            float core = exp(-r * r * 14.0) * (0.45 + 0.75 * flashPhase);
            float alpha = clamp((radialMask * (0.28 + 0.92 * fissure) + core) * life * 0.78, 0.0, 0.92);
            gl_FragColor = vec4(col * (radialMask * 0.88 + core) * life * 1.05, alpha);
          }
        `,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.decalInstanced=new t.InstancedMesh(e,this.decalMat,this.decalMax),this.decalInstanced.frustumCulled=!1,this.root.add(this.decalInstanced),this.disposables.push(e,this.decalMat)}_buildPlasmaFlameWaves(){let e=new t.PlaneGeometry(1,1,2,5);e.translate(0,.5,0);let n=e.attributes.position;for(let e=0;e<n.count;e++){let t=n.getX(e),r=n.getY(e),i=(1-r**1.35*.78)*(.55+.45*Math.sin(r*Math.PI)),a=r**1.45*.85,o=Math.sin(r*4.2)*.14;n.setXYZ(e,t*i+o,r**.86,a)}e.computeVertexNormals(),this.flameMax=96,this.flameAttr=new t.InstancedBufferAttribute(new Float32Array(this.flameMax*2),2),e.setAttribute(`aFlame`,this.flameAttr),this.flameMat=new t.ShaderMaterial({uniforms:{uTime:{value:0},uPrimary:{value:new t.Color(this.params.primaryColor)},uSecondary:{value:new t.Color(this.params.secondaryColor)},uNoiseTex:{value:this.noiseTex}},vertexShader:`
          attribute vec2 aFlame;
          varying vec2 vUv;
          varying vec2 vFlame;
          void main() {
            vUv = uv; vFlame = aFlame;
            gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          }
        `,fragmentShader:`
          uniform float uTime;
          uniform vec3 uPrimary;
          uniform vec3 uSecondary;
          uniform sampler2D uNoiseTex;
          varying vec2 vUv;
          varying vec2 vFlame;
          void main() {
            float prog = vFlame.x;
            float seed = vFlame.y;
            float life = sin(clamp(prog, 0.0, 1.0) * 3.14159);
            if (life < 0.01) discard;
            float xEdge = 1.0 - abs(vUv.x * 2.0 - 1.0);
            float shape = smoothstep(0.0, 0.32, xEdge) * smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.14, vUv.y);
            vec4 n = texture2D(uNoiseTex, vec2(vUv.x * 1.25 + seed, vUv.y * 1.45 - prog * 1.7 - uTime * 0.42));
            float wisp = smoothstep(0.18 + vUv.y * 0.44, 0.80, n.b * 0.55 + n.r * 0.52);
            float intensity = shape * wisp * life;
            if (intensity < 0.015) discard;
            vec3 col = mix(uSecondary, uPrimary, smoothstep(0.08, 0.60, wisp));
            col = mix(col, vec3(0.95, 0.99, 1.0), smoothstep(0.60, 0.94, wisp) * (1.0 - vUv.y * 0.65));
            gl_FragColor = vec4(col * intensity * 1.12, clamp(intensity * 0.72, 0.0, 0.84));
          }
        `,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.flameInstanced=new t.InstancedMesh(e,this.flameMat,this.flameMax),this.flameInstanced.frustumCulled=!1,this.root.add(this.flameInstanced),this.disposables.push(e,this.flameMat)}_buildShockwaveRings(){let e=new t.SphereGeometry(.5,16,6,0,Math.PI*2,0,Math.PI*.46);this.ringMax=12,this.ringProgAttr=new t.InstancedBufferAttribute(new Float32Array(this.ringMax),1),e.setAttribute(`aProg`,this.ringProgAttr),this.ringMat=new t.ShaderMaterial({uniforms:{uPrimary:{value:new t.Color(this.params.primaryColor)},uNoiseTex:{value:this.noiseTex}},vertexShader:`
          attribute float aProg;
          varying vec2 vUv;
          varying float vProg;
          void main() {
            vUv = uv; vProg = aProg;
            gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          }
        `,fragmentShader:`
          uniform vec3 uPrimary;
          uniform sampler2D uNoiseTex;
          varying vec2 vUv;
          varying float vProg;
          void main() {
            if (vProg <= 0.001 || vProg >= 0.999) discard;
            vec2 p = vUv * 2.0 - 1.0;
            float r = length(p);
            if (r > 1.0) discard;
            float ang = atan(p.y, p.x) / 6.28318 + 0.5;
            vec4 n = texture2D(uNoiseTex, vec2(ang * 5.0, r * 1.8 - vProg));
            float ringPos = 0.16 + vProg * 0.76;
            float dist = abs(r - ringPos + (n.b - 0.5) * 0.22);
            float gap = smoothstep(0.32, 0.68, n.r);
            float ring = smoothstep(0.07, 0.01, dist) * gap;
            float fade = (1.0 - vProg) * (1.0 - vProg);
            float alpha = ring * fade * 0.65;
            if (alpha < 0.01) discard;
            vec3 col = mix(uPrimary, vec3(0.96, 0.99, 1.0), ring * 0.48);
            gl_FragColor = vec4(col * alpha * 0.88, alpha);
          }
        `,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.ringInstanced=new t.InstancedMesh(e,this.ringMat,this.ringMax),this.ringInstanced.frustumCulled=!1,this.root.add(this.ringInstanced),this.disposables.push(e,this.ringMat)}_buildGroundMist(){let e=new t.PlaneGeometry(14.5,5);this.mistData=[];let n=h(1313);for(let e=0;e<18;e++){let t=e/18*Math.PI*2+n()*.3,r=10.5+n()*9;this.mistData.push({angle:t,radius:r,y:1+n()*1.1})}this.mistMat=new t.ShaderMaterial({precision:`mediump`,uniforms:{uTime:{value:0},uPrimary:{value:new t.Color(this.params.primaryColor)},uOpacity:{value:0},uNoiseTex:{value:this.noiseTex}},vertexShader:`
          varying vec2 vUv;
          varying vec3 vViewDir;
          void main(){
            vUv = uv;
            vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
            vViewDir = normalize(cameraPosition - wp.xyz);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,fragmentShader:`
          uniform float uTime;
          uniform vec3 uPrimary;
          uniform float uOpacity;
          uniform sampler2D uNoiseTex;
          varying vec2 vUv;
          varying vec3 vViewDir;
          void main() {
            if (uOpacity < 0.01) discard;
            float topFade = smoothstep(0.24, 0.62, 1.0 - abs(normalize(vViewDir).y));
            vec2 p = vUv * 2.0 - 1.0;
            float mask = smoothstep(1.0, 0.16, length(p * vec2(1.0, 1.25)));
            float n = texture2D(uNoiseTex, vUv * vec2(1.6, 1.0) + vec2(uTime * 0.055, -uTime * 0.02)).r;
            float alpha = mask * topFade * smoothstep(0.28, 0.78, n) * uOpacity * 0.26;
            vec3 col = mix(vec3(0.24, 0.32, 0.46), uPrimary, 0.26);
            gl_FragColor = vec4(col, alpha);
          }
        `,transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.DoubleSide}),this.mistInstanced=new t.InstancedMesh(e,this.mistMat,18),this.mistInstanced.frustumCulled=!1,this.root.add(this.mistInstanced),this.disposables.push(e,this.mistMat)}_buildSparksAndIons(){let e=new t.PlaneGeometry(.13,.56);this.sparkCount=280,this.sparkData=[];let n=h(1414),r=new Float32Array(280);for(let e=0;e<280;e++){let t=e>=72;r[e]=+!!t,this.sparkData.push({isWarm:t,angle:n()*Math.PI*2,radius:t?2.2+n()*16.5:1.2+n()*8.5,speed:t?4.8+n()*7.2:3.6+n()*4.5,phase:n(),vx:(n()-.5)*12,vy:4.5+n()*8.2,vz:(n()-.5)*12,scale:n()<.2?1.05+n()*.85:.42+n()*.52})}e.setAttribute(`aColorType`,new t.InstancedBufferAttribute(r,1)),this.sparkMat=new t.ShaderMaterial({precision:`mediump`,uniforms:{uPrimary:{value:new t.Color(this.params.primaryColor)},uSparkColor:{value:new t.Color(this.params.sparkColor)},uOpacity:{value:1}},vertexShader:`
          attribute float aColorType;
          varying vec2 vUv;
          varying float vType;
          void main() {
            vUv = uv; vType = aColorType;
            gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          }
        `,fragmentShader:`
          uniform vec3 uPrimary;
          uniform vec3 uSparkColor;
          uniform float uOpacity;
          varying vec2 vUv;
          varying float vType;
          void main() {
            vec2 p = vUv * 2.0 - 1.0;
            float d = length(vec2(p.x * 1.30, p.y));
            if (d > 1.0) discard;
            float halo = exp(-d * d * 3.4);
            float hot = exp(-d * d * 15.0);
            vec3 baseCol = mix(uPrimary, uSparkColor, vType);
            vec3 col = baseCol * halo * 1.75 + vec3(1.0, 0.96, 0.80) * hot * 1.45;
            gl_FragColor = vec4(col * uOpacity, clamp(halo * uOpacity, 0.0, 1.0));
          }
        `,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.sparkMesh=new t.InstancedMesh(e,this.sparkMat,280),this.sparkMesh.frustumCulled=!1,this.root.add(this.sparkMesh),this.disposables.push(e,this.sparkMat)}reseed(e){this.seed=e>>>0;let n=h(this.seed);this.strikeEvents=[];for(let e=0;e<138;e++){let r,i=!1,a=0;e<5?r=d.firstStrike+e*.04:e<126?r=g(3.1+(e-5)/121*4.35+(n()-.5)*.2,3.05,7.48):(i=!0,a=(e-126)/11,r=7.52+a**1.48*1.62+(n()-.5)*.06);let o=n(),s,c,l,u,f,p,m,h,_,v,y,b,x;if(!i&&(e%7==0||o<.16))s=`hero`,c=.66+n()*.2,l=.44+n()*.22,u=2.05+n()*.5,f=n()*.12,p=!0,m=!0,h=!0,x=6,_=(n()-.5)*4.2,v=(n()-.5)*4,y=_*.45+(n()-.5)*1.6,b=v*.45+(n()-.5)*1.6;else if(o<.56){s=`medium`,c=.22+n()*.13,l=.34+n()*.18,u=1.95+n()*.6,f=.36+n()*.58,p=!0,m=n()<.4,h=!0,x=5;let e=n()*Math.PI*2,t=4.6+n()*8.4;_=Math.cos(e)*t,v=Math.sin(e)*t,y=_*(.48+n()*.2)+(n()-.5)*1.8,b=v*(.48+n()*.2)+(n()-.5)*1.8}else if(o<.8){s=`thin`,c=.08+n()*.06,l=.19+n()*.14,u=2+n()*.7,f=.25+n()*.72,p=!1,m=!1,h=!1,x=4;let e=n()*Math.PI*2,t=Math.sqrt(n())*13.2;_=Math.cos(e)*t,v=Math.sin(e)*t,y=_*.54+(n()-.5)*2,b=v*.54+(n()-.5)*2}else{s=`side`,c=.19+n()*.11,l=.3+n()*.18,u=1.8+n()*.55,f=.45+n()*.52,p=!0,m=!1,h=!0,x=4;let e=n()*Math.PI*2,t=9.5+n()*5.2;_=Math.cos(e)*t,v=Math.sin(e)*t,y=Math.cos(e)*(6.2+n()*3.4),b=Math.sin(e)*(6.2+n()*3.4)}if(i){let e=1-a*.52;c*=e,l*=.85+.35*(1-a),a>.55&&(m=!1,h=n()<.35)}let S=.05,C=18.4+n()*2,T=Math.atan2(v,_),E=.8+n()*1.9,D=new t.Vector3(Math.cos(T)*E,0,Math.sin(T)*E),O=new t.Vector3(y,C,b),k=new t.Vector3(_,S,v),A=w(O,k,x,u,n,D),j=A.map((t,n)=>{let r=n/(A.length-1);return(1.24-r*.42)*(.85+.28*Math.sin(r*17+e))}),M=s===`hero`?3:s===`medium`?n()<.85?2:1:+(n()<.38),N=[];for(let e=0;e<M;e++){let e=A[Math.floor(A.length*(.2+n()*.5))].clone(),r=Math.atan2(v,_)+(n()-.5)*2.6,i=3.2+n()*4.8,a=e.x+Math.cos(r)*i,o=e.z+Math.sin(r)*i,s=w(e,new t.Vector3(a,Math.max(.4,e.y-(2.6+n()*4.2)),o),3,u*.5,n,null),c=s.map((e,t)=>1-t/(s.length-1)*.8);N.push({pts:s,widths:c})}let P=[],F=[];if(s===`hero`||s===`medium`||s===`side`){let e=s===`hero`?5:2;for(let r=0;r<e;r++){let i=s===`hero`,a=r/e*Math.PI*2+(n()-.5)*.52,o=(i?8.8:4.6)+n()*4.2,c=_+Math.cos(a)*o,l=v+Math.sin(a)*o,u=w(new t.Vector3(_,.19,v),new t.Vector3(c,.14,l),4,1.15,n,null);for(let e of u)e.y=.18+Math.abs(Math.sin(e.x*.65+e.z*.55))*.18;let d=u.map((e,t)=>1-t/(u.length-1)*.78);P.push({pts:u,widths:d,isMain:i})}let r=s===`hero`?6:3;for(let e=0;e<r;e++){let i=e/r*Math.PI*2+n()*.55,a=(s===`hero`?3.5:2)+n()*1.9,o=(s===`hero`?3.5:1.9)+n()*1.6,c=w(new t.Vector3(_,.13,v),new t.Vector3(_+Math.cos(i)*a,S+o,v+Math.sin(i)*a),3,.58,n,null),l=c.map((e,t)=>1-t/(c.length-1)*.84);F.push({pts:c,widths:l})}}let I=[];if(h){let e=s===`hero`?10:5;for(let t=0;t<e;t++)I.push({angle:t/e*Math.PI*2+(n()-.5)*.45,rad:(s===`hero`?.9:.55)+n()*(s===`hero`?2.5:1.4),w:(s===`hero`?2.1:1.25)+n()*1,h:(s===`hero`?3.1:1.85)+n()*1.6,tilt:.16+n()*.34,seed:n()*10})}let L=null,R=null;s===`hero`&&(L=A.map((n,r)=>{let i=r/(A.length-1),a=Math.sin(i*Math.PI),o=i*Math.PI*5+e*1.7,s=(.65+.85*a)*(1-i*.25);return new t.Vector3(n.x+Math.cos(o)*s,n.y,n.z+Math.sin(o)*s)}),R=A.map((e,t)=>.85-t/(A.length-1)*.45)),this.strikeEvents.push({id:e,startTime:r,duration:l,archetype:s,width:c,colorMix:f,hasDecal:p,hasRing:m,hasFlames:h,decalScale:s===`hero`?7.4+n()*2.4:3.8+n()*1.8,ringScale:s===`hero`?8.2+n()*2.6:4.2+n()*1.8,groundPos:k,pts:A,widths:j,helixPts:L,helixWidths:R,forks:N,groundArcs:P,splashArcs:F,flamePetals:I,densityRank:n()})}this.strikeEvents.sort((e,t)=>e.startTime-t.startTime),this.intraEvents=[];for(let e=0;e<126;e++){let r=e/126,i=(r<.88?1.48+r/.88*6.42:7.9+((r-.88)/.12)**1.4*1.35)+(n()-.5)*.1,a=.28+n()*.32,o=n()*Math.PI*2,s=o+(n()<.5?-1:1)*(.42+n()*.58),c=5.4+n()*6.4,l=5.2+n()*6.6,u=Math.cos(o)*c,d=Math.sin(o)*c,f=Math.cos(s)*l,p=Math.sin(s)*l,m=17.8+n()*6.2,h=17.6+n()*6.4,g=w(new t.Vector3(u,m,d),new t.Vector3(f,h,p),4,1.35,n,null),_=g.map((e,t)=>Math.sin(t/(g.length-1)*Math.PI)*.96+.24),v=null;if(n()<.58){let e=g[Math.floor(g.length*(.3+n()*.4))].clone(),r=w(e,e.clone().add(new t.Vector3((n()-.5)*5.5,(n()-.35)*3.6,(n()-.5)*2.5)),3,.85,n,null);v={pts:r,widths:r.map((e,t)=>1-t/(r.length-1)*.82)}}this.intraEvents.push({id:e,startTime:i,duration:a,width:.15+n()*.14,colorMix:n()<.68?.56+n()*.42:n()*.24,pts:g,widths:_,branch:v})}this.skyEvents=[];for(let e=0;e<82;e++){let r=e/82,i=(r<.88?1.55+r/.88*6.3:7.85+((r-.88)/.12)**1.4*1.3)+(n()-.5)*.1,a=.32+n()*.3,o=n()*Math.PI*2,s=n()<.42,c,l,u,d,f,p;if(s){let e=2+n()*5.2,t=e+5.8+n()*7.5;c=Math.cos(o)*e,l=22+n()*4,u=Math.sin(o)*e,d=Math.cos(o+(n()-.5)*.4)*t,f=l+(2.6+n()*4),p=Math.sin(o+(n()-.5)*.4)*t}else{let e=6.8+n()*4.6,t=e+6.5+n()*7.8;c=Math.cos(o)*e,l=18+n()*4.6,u=Math.sin(o)*e,d=Math.cos(o+(n()-.5)*.35)*t,f=l+(1.4+n()*4.2),p=Math.sin(o+(n()-.5)*.35)*t}let m=w(new t.Vector3(c,l,u),new t.Vector3(d,f,p),4,1.55,n,null),h=m.map((e,t)=>1-t/(m.length-1)*.76),g=m[Math.floor(m.length*(.28+n()*.36))].clone(),_=w(g,g.clone().add(new t.Vector3(Math.cos(o)*(2.5+n()*4),(n()-.3)*3.6,Math.sin(o)*(2.5+n()*4))),3,.9,n,null),v=_.map((e,t)=>1-t/(_.length-1)*.82);this.skyEvents.push({id:e,startTime:i,duration:a,width:.19+n()*.14,colorMix:n()<.58?.52+n()*.44:n()*.24,pts:m,widths:h,branch:{pts:_,widths:v}})}}applyParams(){let e=this.params,n=new t.Color(e.primaryColor),r=new t.Color(e.secondaryColor),i=new t.Color(e.cloudColor),a=new t.Color(e.sparkColor);this.root.scale.setScalar(e.scale),this.puffMat.uniforms.uCloudColor.value.copy(i),this.puffMat.uniforms.uPrimary.value.copy(n),this.puffMat.uniforms.uSecondary.value.copy(r),this.puffMat.uniforms.uErosionSharp.value=e.erosionSharpness,this.puffMat.uniforms.uCloudHeight.value=e.cloudHeight,this.funnelMat.uniforms.uPrimary.value.copy(n),this.funnelMat.uniforms.uSecondary.value.copy(r),this.debrisMat&&this.debrisMat.uniforms&&(this.debrisMat.uniforms.uPrimary.value.copy(n),this.debrisMat.uniforms.uSparkColor.value.copy(a)),this.innerGlowMat.uniforms.uPrimary.value.copy(n),this.innerGlowMat.uniforms.uSecondary.value.copy(r),this.godRayMat.uniforms.uPrimary.value.copy(n),this.rainMat.uniforms.uPrimary.value.copy(n),this.decalMat.uniforms.uPrimary.value.copy(n),this.decalMat.uniforms.uSecondary.value.copy(r),this.flameMat.uniforms.uPrimary.value.copy(n),this.flameMat.uniforms.uSecondary.value.copy(r),this.ringMat.uniforms.uPrimary.value.copy(n),this.mistMat.uniforms.uPrimary.value.copy(n),this.sparkMat.uniforms.uPrimary.value.copy(n),this.sparkMat.uniforms.uSparkColor.value.copy(a),this.ribbonBatch.mat.uniforms.uPrimary.value.copy(n),this.ribbonBatch.mat.uniforms.uSecondary.value.copy(r)}setTime(e,n){this.time=g(e,0,this.duration);let r=this.time,i=this.params,a=v(0,1.5,r),o=v(1.38,1.72,r)*(1-v(2.9,3.25,r)),s=g((r-1.5)/1.5,0,1),c=v(2.92,3.1,r)*(1-v(7.45,9.35,r)),l=v(8,10,r);for(let e=0;e<6;e++)this.strikeLights[e].set(0,0,0,0);this.ribbonBatch.reset();let u=i.swirlSpeed,d=l<.995;this.ribbonBatch.mat.uniforms.uTime.value=r;let m=i.cloudHeight;this.puffMat.uniforms.uTime.value=r,this.puffMat.uniforms.uGather.value=a,this.puffMat.uniforms.uCharge.value=o*(.55+.45*s),this.puffMat.uniforms.uStrikeEnergy.value=c,this.puffMat.uniforms.uDissolve.value=l,this.puffMat.uniforms.uCloudHeight.value=m,this.puffInstanced.visible=d;let y=e=>e>20?e:Math.log(1+Math.exp(e)),b=(r+.32*((y((r-1.5)*1.6)-y((r-8)*1.6))/1.6-(y(-1.5*1.6)-y(-12.8))/1.6))*u,x=l*l*(3-2*l);if(d&&n){let e=n.position.x,t=n.position.y,i=n.position.z;for(let n=0;n<this.puffCount;n++){let a=this.puffMeta[n],o=1-(1-g((r-a.gatherDelay)/Math.max(.4,1.75-a.gatherDelay),0,1))**2.2,s=a.startRadius+(a.radius-a.startRadius)*o+x*3.8,c=a.startAngle+(a.angle-a.startAngle)*o+b*a.swirlRate,l=17.6+(m-2)*3.5+a.yOffset*(.85+.25*m),u=l+a.startYBias,d=Math.cos(c)*s*a.xStretch,f=u+(l-u)*o+Math.sin(r*.65+a.bobPhase)*.28+x*2.4,p=Math.sin(c)*s,h=(.28+.72*o)*(1+x*.28),_=d-e,v=f-t,y=p-i,S=this.puffSortItems[n];S.idx=n,S.x=d,S.y=f,S.z=p,S.sf=h,S.distSq=_*_+v*v+y*y}let a=this.puffSortItems;for(let e=1;e<a.length;e++){let t=a[e],n=t.distSq,r=e-1;for(;r>=0&&a[r].distSq<n;)a[r+1]=a[r],r--;a[r+1]=t}let o=this.puffBaseSeeds,s=this.puffSortedSeeds;for(let e=0;e<this.puffCount;e++){let t=this.puffSortItems[e],i=t.idx,a=this.puffMeta[i];this.dummy.position.set(t.x,t.y,t.z),this.dummy.quaternion.copy(n.quaternion),this.dummy.rotateZ(a.roll+r*.06*(i%2==0?1:-1)),this.dummy.scale.set(a.size*a.aspect*t.sf,a.size*t.sf,1),this.dummy.updateMatrix(),this.puffInstanced.setMatrixAt(e,this.dummy.matrix);let c=i*4,l=e*4;s[l]=o[c],s[l+1]=o[c+1],s[l+2]=o[c+2],s[l+3]=o[c+3]}this.puffInstanced.instanceMatrix.needsUpdate=!0,this.puffSeedAttr.needsUpdate=!0}let S=v(.42,1.42,r)*(1-v(1.42,1.72,r))*.46+v(9.3,8,r)*_(8,r)*.24+(o*(.62+.76*s)+c*1.15)*(1-l);if(this.innerGlowMat.uniforms.uTime.value=r,this.innerGlowMat.uniforms.uIntensity.value=S,this.innerGlowInstanced.visible=S>.01,this.innerGlowInstanced.visible&&n){for(let e=0;e<this.innerGlowData.length;e++){let t=this.innerGlowData[e],i=t.angle+b*.22;this.dummy.position.set(Math.cos(i)*t.rad*1.05,t.y,Math.sin(i)*t.rad*1.05),this.dummy.quaternion.copy(n.quaternion);let a=.82+.28*Math.sin(r*11+t.phase);this.dummy.scale.set(t.size*a,t.size*.74*a,1),this.dummy.updateMatrix(),this.innerGlowInstanced.setMatrixAt(e,this.dummy.matrix)}this.innerGlowInstanced.instanceMatrix.needsUpdate=!0}this._chargeScratch||(this._chargeScratch=Array.from({length:24},()=>new t.Vector3),this._chargeWidths=new Float32Array(24));let C=o*(.35+.75*s);if(this.funnelMat.uniforms.uTime.value=r,this.funnelMat.uniforms.uIntensity.value=C,this.funnelMesh.visible=C>.01,this.funnelMesh.visible&&(this.funnelMesh.rotation.y=r*1.8*u,this.funnelMesh.scale.set(1-s*.18,.55+s*.52,1-s*.18)),r>=1.42&&r<=3.18){let e=1-s*.34;for(let t=0;t<7;t++){let n=h(Math.floor(r*11)+t*43+this.seed),a=t/7*Math.PI*2+r*(2.2+s*2)*u,c=18.2+t%3*1.6;for(let t=0;t<=20;t++){let r=t/20,i=a+r*2.1,o=(10.8-r*9)*e,l=Math.cos(i)*o*1.2,u=Math.sin(i)*o*.76+1.6,d=c-r*(c-17.6)+Math.sin(r*Math.PI)*1,f=(.38+.46*s)*Math.sin(r*Math.PI);this._chargeScratch[t].set(l+(n()-.5)*f,d+(n()-.5)*f*.7,u+(n()-.5)*f),this._chargeWidths[t]=(.28+.85*Math.sin(r*Math.PI))*(.75+.45*r)}let l=.7+.3*Math.sin(r*32+t*2.7),d=(.16+.17*s)*i.boltThickness,f=o*(.55+.6*s)*l;this.ribbonBatch.addRibbon(this._chargeScratch,this._chargeWidths,d,t%2==0?.14:.86,f,1,1.92,21)}for(let t=0;t<3;t++){let n=h(Math.floor(r*10)+t*97+this.seed),a=t/3*Math.PI*2+r*1.5,c=(1+n()*2.4)*e,l=5.2+s*8.4+n()*2;for(let e=0;e<=16;e++){let r=e/16,i=Math.cos(a)*(c+r*2.2)+Math.sin(r*7+t)*.85,o=Math.sin(a)*(c+r*1.5)+.8,u=(.5+.4*s)*Math.sin(r*Math.PI);this._chargeScratch[e].set(i+(n()-.5)*u,18.2-r*l,o+(n()-.5)*u),this._chargeWidths[e]=Math.max(.14,1.15-r*.96)}let u=o*(.45+.65*s)*(.75+.25*Math.sin(r*40+t*4.1));this.ribbonBatch.addRibbon(this._chargeScratch,this._chargeWidths,(.2+.14*s)*i.boltThickness,t===0?.1:.76,u,1,2.05,17)}}let w=1-v(8.15,9.65,r);for(let e of this.intraEvents){let t=r-e.startTime;if(t>=0&&t<=e.duration&&r<9.7){let n=t/e.duration,a=Math.sin(n*Math.PI)*(.74+.26*Math.sin(r*48+e.id*7.3))*(.25+.75*w)*w,o=v(0,.2,n);this.ribbonBatch.addRibbon(e.pts,e.widths,e.width*i.boltThickness,e.colorMix,a,o,1.85),e.branch&&n>.08&&this.ribbonBatch.addRibbon(e.branch.pts,e.branch.widths,e.width*.52*i.boltThickness,g(e.colorMix+.2,0,1),a*.82,v(.08,.28,n),1.65)}}for(let e of this.skyEvents){let t=r-e.startTime;if(t>=0&&t<=e.duration&&r<9.65){let n=t/e.duration,a=Math.sin(n*Math.PI)*(.76+.24*Math.sin(r*52+e.id*5.9))*(.25+.75*w)*w,o=v(0,.18,n);this.ribbonBatch.addRibbon(e.pts,e.widths,e.width*i.boltThickness,e.colorMix,a,o,1.92),e.branch&&n>.08&&this.ribbonBatch.addRibbon(e.branch.pts,e.branch.widths,e.width*.5*i.boltThickness,g(e.colorMix+.22,0,1),a*.8,v(.08,.26,n),1.68)}}let T=0,E=0,D=0,O=0,k=0,A=f(i.strikeDensity);for(let e=0;e<this.strikeEvents.length;e++){let t=this.strikeEvents[e];if(t.startTime>r+.09)break;if(t.densityRank>A)continue;let n=r-t.startTime;if(n>-.09&&n<0&&k<6&&(t.archetype===`hero`||t.archetype===`medium`)){let e=v(-.09,-.01,n)*1.15;this.strikeLights[k++].set(t.groundPos.x*.5,18.2,t.groundPos.z*.5,e)}let a=n>=0&&n<=t.duration&&r<=9.75,o=t.duration*2.25,s=t.hasDecal&&n>=.022&&n<=o&&r<=9.85,c=t.duration*1.45,l=t.hasFlames&&n>=.02&&n<=c&&r<=9.75,u=t.duration*1.85,d=t.hasRing&&n>=.02&&n<=u&&r<=9.8,f=t.duration*1.5,m=t.groundArcs.length>0&&n>=.025&&n<=f&&r<=9.75;if(a){T++;let e=n/t.duration,a=v(0,p,e),o=.65+.55*v(.08,.16,e)*(1-v(.28,.48,e)),s=g((1-v(.36,1,e))*(.78+.22*Math.sin(r*58+t.id*11.7))*o*(.3+.7*w),0,1),c=(t.archetype===`hero`?2.25:t.archetype===`thin`?1.45:1.78)*o,l=e<.12?.45+e/.12*.55:1-e*.22;this.ribbonBatch.addRibbon(t.pts,t.widths,t.width*i.boltThickness*l,e<.11?.75:t.colorMix,s,a,c),t.helixPts&&e>.08&&this.ribbonBatch.addRibbon(t.helixPts,t.helixWidths,t.width*.44*i.boltThickness*l,.78,s*.88,v(.08,.22,e),c*.92);for(let n=0;n<t.forks.length;n++)e>.05&&this.ribbonBatch.addRibbon(t.forks[n].pts,t.forks[n].widths,t.width*.42*i.boltThickness,g(t.colorMix+.34,0,1),s*.86,v(.05,.24,e),1.6);if(k<6&&t.archetype!==`thin`){let e=(t.archetype===`hero`?2.2:1.3)*s;this.strikeLights[k++].set(t.groundPos.x,t.groundPos.y,t.groundPos.z,e)}}if(s&&E<this.decalMax){let e=(n-.022)/(o-.022),r=.68+.54*v(0,.35,e);this.dummy.position.set(t.groundPos.x,t.groundPos.y+.08,t.groundPos.z),this.dummy.rotation.set(0,t.id*1.37,0),this.dummy.scale.setScalar(t.decalScale*r),this.dummy.updateMatrix(),this.decalInstanced.setMatrixAt(E,this.dummy.matrix),this.decalProgAttr.setX(E,e),E++;let a=Math.sin(g(e,0,1)*Math.PI)*.88,s=v(0,.26,e),c=(t.archetype===`hero`?.17:.11)*i.boltThickness;for(let e of t.splashArcs)this.ribbonBatch.addRibbon(e.pts,e.widths,c,t.colorMix*.45,a,s,1.65)}if(l){let e=(n-.02)/(c-.02),r=.58+.68*v(0,.42,e);for(let n of t.flamePetals){if(D>=this.flameMax)break;let i=t.groundPos.x+Math.cos(n.angle)*n.rad*(.65+.55*e),a=t.groundPos.z+Math.sin(n.angle)*n.rad*(.65+.55*e);this.dummy.position.set(i,.04,a),this.dummy.rotation.set(n.tilt,-n.angle+Math.PI*.5,0),this.dummy.scale.set(n.w*r,n.h*r,n.w*r),this.dummy.updateMatrix(),this.flameInstanced.setMatrixAt(D,this.dummy.matrix),this.flameAttr.setXY(D,e,n.seed),D++}}if(d&&O<this.ringMax){let e=(n-.02)/(u-.02);this.dummy.position.set(t.groundPos.x,t.groundPos.y+.12,t.groundPos.z),this.dummy.rotation.set(0,t.id*2.1,0),this.dummy.scale.setScalar(t.ringScale),this.dummy.updateMatrix(),this.ringInstanced.setMatrixAt(O,this.dummy.matrix),this.ringProgAttr.setX(O,e),O++}if(m){let e=(n-.025)/(f-.025),r=(1-v(.28,1,e))*.96,a=v(0,.24,e);for(let e of t.groundArcs){let n=(e.isMain?.24:t.archetype===`hero`?.16:.11)*i.boltThickness;this.ribbonBatch.addRibbon(e.pts,e.widths,n,e.isMain?.28:t.colorMix*.55,r,a,1.8)}}}this.activeBoltCount=T,this.ribbonBatch.commit(),this.decalInstanced.count=E,this.decalInstanced.visible=E>0,E>0&&(this.decalInstanced.instanceMatrix.needsUpdate=!0,this.decalProgAttr.needsUpdate=!0),this.flameMat.uniforms.uTime.value=r,this.flameInstanced.count=D,this.flameInstanced.visible=D>0,D>0&&(this.flameInstanced.instanceMatrix.needsUpdate=!0,this.flameAttr.needsUpdate=!0),this.ringInstanced.count=O,this.ringInstanced.visible=O>0,O>0&&(this.ringInstanced.instanceMatrix.needsUpdate=!0,this.ringProgAttr.needsUpdate=!0);let j=(o*.45*s+c*(.76+.24*Math.min(T/5,1)))*(1-l),M=(o*.38*s+c*.96)*(1-v(8.2,9.6,r))*i.rainIntensity;this.godRayMat.uniforms.uTime.value=r,this.godRayMat.uniforms.uOpacity.value=M,this.godRayMesh.visible=M>.01;let N=v(.85,2,r)*(1-v(8.15,9.55,r))*i.rainIntensity;this.rainMat.uniforms.uTime.value=r,this.rainMat.uniforms.uOpacity.value=N,this.rainMat.uniforms.uStormLight.value=j,this.rainMesh.visible=N>.01;let P=v(.55,2,r)*(1-v(8.4,9.85,r))*i.rainIntensity;if(this.mistMat.uniforms.uTime.value=r,this.mistMat.uniforms.uOpacity.value=P,this.mistInstanced.visible=P>.01,this.mistInstanced.visible){let e=n?Math.atan2(n.position.x,n.position.z):0;for(let t=0;t<this.mistData.length;t++){let n=this.mistData[t],i=n.angle+r*.08*u;this.dummy.position.set(Math.cos(i)*n.radius,n.y,Math.sin(i)*n.radius),this.dummy.rotation.set(0,e,0),this.dummy.scale.set(1,1,1),this.dummy.updateMatrix(),this.mistInstanced.setMatrixAt(t,this.dummy.matrix)}this.mistInstanced.instanceMatrix.needsUpdate=!0}let F=r>=1.3&&r<=9.1;if(this.sparkMesh.visible=F,F){let e=n?Math.atan2(n.position.x,n.position.z):0;for(let t=0;t<this.sparkCount;t++){let n=this.sparkData[t];if(n.isWarm){let t=(c+(1-v(8,9.05,r))*.42*_(8,r))*(1-v(8,9.05,r));if(t<.04)this.dummy.scale.setScalar(1e-4);else{let i=g(((r-3)*.92+n.phase*4)%1.35/1.35,0,1),a=Math.cos(n.angle)*n.radius*.88+n.vx*i,o=Math.sin(n.angle)*n.radius*.88+n.vz*i,s=Math.max(.3,.6+n.vy*i-4.2*i*i);this.dummy.position.set(a,s,o),this.dummy.rotation.set(0,e,Math.atan2(n.vx,n.vy-8.4*i));let c=n.scale*(1-i*.85)*t;this.dummy.scale.set(c*.95,c*1.35,1)}}else{let t=(o*1.15+c*.65)*(1-l);if(t<.05)this.dummy.scale.setScalar(1e-4);else{let i=(n.phase+r*n.speed*.14)%1,a=n.radius*(1-i*.72),o=n.angle+i*4.5+r*1.1;this.dummy.position.set(Math.cos(o)*a,.5+i*16.8,Math.sin(o)*a),this.dummy.rotation.set(0,e,-Math.cos(o)*.25);let s=n.scale*Math.sin(i*Math.PI)*t*.65;this.dummy.scale.set(s*.45,s*2.4,1)}}this.dummy.updateMatrix(),this.sparkMesh.setMatrixAt(t,this.dummy.matrix)}this.sparkMesh.instanceMatrix.needsUpdate=!0}let I=r>=1.45&&r<=8.85;if(this.debrisMesh.visible=I,I){for(let e=0;e<this.debrisCount;e++){let t=this.debrisData[e];if(r<3){let e=(t.phase+(r-1.45)*t.speed*.28)%1,n=t.radius*(1-e*.62),i=t.angle+e*3.8+r*.9,a=.25+e**1.35*15.2,s=t.scale*Math.sin(e*Math.PI)*o;this.dummy.position.set(Math.cos(i)*n,a,Math.sin(i)*n),this.dummy.rotation.set(t.rx+r*2.5,t.ry+r*1.9,0),this.dummy.scale.setScalar(Math.max(1e-4,s))}else{let e=((r-3)*.85+t.phase*3.5)%1.5/1.5,n=Math.cos(t.angle)*(3.2+t.radius*.55)+t.vx*e,i=Math.sin(t.angle)*(3.2+t.radius*.55)+t.vz*e,a=.14,o=Math.max(a,a+t.vy*e-9.8*e*e),s=t.scale*(1-v(.65,1,e))*(c+(1-v(8,8.85,r))*.35*_(8,r));this.dummy.position.set(n,o,i),this.dummy.rotation.set(t.rx+e*8,t.ry+e*6.5,0),this.dummy.scale.setScalar(Math.max(1e-4,s))}this.dummy.updateMatrix(),this.debrisMesh.setMatrixAt(e,this.dummy.matrix)}this.debrisMesh.instanceMatrix.needsUpdate=!0}}dispose(){this.root.removeFromParent();for(let e of this.root.children)e.isInstancedMesh&&e.dispose();this.root.clear(),this.ribbonBatch.dispose();for(let e of this.disposables)e&&typeof e.dispose==`function`&&e.dispose();this.disposables.length=0}},D=class{constructor(e,n,r){this.renderer=e,this.postScene=new t.Scene,this.postCam=new t.OrthographicCamera(-1,1,1,-1,0,1),this.quadGeo=new t.PlaneGeometry(2,2);let i={minFilter:t.LinearFilter,magFilter:t.LinearFilter,format:t.RGBAFormat,type:e.extensions.has(`EXT_color_buffer_float`)?t.HalfFloatType:t.UnsignedByteType,depthBuffer:!0,stencilBuffer:!1},a={minFilter:t.LinearFilter,magFilter:t.LinearFilter,format:t.RGBAFormat,depthBuffer:!1,stencilBuffer:!1};this.rtScene=new t.WebGLRenderTarget(n,r,i),this.rtQuarterA=new t.WebGLRenderTarget(Math.max(1,n>>2),Math.max(1,r>>2),a),this.rtQuarterB=new t.WebGLRenderTarget(Math.max(1,n>>2),Math.max(1,r>>2),a),this.rtEighthA=new t.WebGLRenderTarget(Math.max(1,n>>3),Math.max(1,r>>3),a),this.brightMat=new t.ShaderMaterial({precision:`mediump`,depthTest:!1,depthWrite:!1,uniforms:{tDiffuse:{value:null},uTexel:{value:new t.Vector2(1/Math.max(1,n),1/Math.max(1,r))},uThreshold:{value:.85},uKnee:{value:.24}},vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }`,fragmentShader:`
          uniform sampler2D tDiffuse;
          uniform vec2 uTexel;
          uniform float uThreshold;
          uniform float uKnee;
          varying vec2 vUv;
          void main() {
            vec2 o = uTexel * 1.5;
            vec3 c = (texture2D(tDiffuse, vUv + vec2(-o.x, -o.y)).rgb
                    + texture2D(tDiffuse, vUv + vec2( o.x, -o.y)).rgb
                    + texture2D(tDiffuse, vUv + vec2(-o.x,  o.y)).rgb
                    + texture2D(tDiffuse, vUv + vec2( o.x,  o.y)).rgb) * 0.25;
            float lum = max(max(c.r, c.g), c.b);
            float soft = clamp((lum - uThreshold + uKnee) / (2.0 * uKnee), 0.0, 1.0);
            float weight = max(smoothstep(uThreshold, uThreshold + 0.28, lum), soft * soft * 0.38);
            gl_FragColor = vec4(min(c * weight, vec3(1.26)), 1.0);
          }
        `}),this.kawaseMat=new t.ShaderMaterial({precision:`mediump`,depthTest:!1,depthWrite:!1,uniforms:{tDiffuse:{value:null},uOffset:{value:new t.Vector2(1/Math.max(1,n>>2),1/Math.max(1,r>>2))}},vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }`,fragmentShader:`
          uniform sampler2D tDiffuse;
          uniform vec2 uOffset;
          varying vec2 vUv;
          void main() {
            vec3 sum = texture2D(tDiffuse, vUv + vec2(-uOffset.x, -uOffset.y)).rgb
                     + texture2D(tDiffuse, vUv + vec2( uOffset.x, -uOffset.y)).rgb
                     + texture2D(tDiffuse, vUv + vec2(-uOffset.x,  uOffset.y)).rgb
                     + texture2D(tDiffuse, vUv + vec2( uOffset.x,  uOffset.y)).rgb;
            gl_FragColor = vec4(sum * 0.25, 1.0);
          }
        `}),this.compMat=new t.ShaderMaterial({precision:`mediump`,depthTest:!1,depthWrite:!1,uniforms:{tScene:{value:this.rtScene.texture},tBloomNear:{value:this.rtQuarterB.texture},tBloomFar:{value:this.rtEighthA.texture},uBloomIntensity:{value:0}},vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }`,fragmentShader:`
          uniform sampler2D tScene;
          uniform sampler2D tBloomNear;
          uniform sampler2D tBloomFar;
          uniform float uBloomIntensity;
          varying vec2 vUv;
          vec3 acesToneMap(vec3 x) {
            const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
            return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
          }
          void main() {
            vec3 bNear = texture2D(tBloomNear, vUv).rgb;
            vec3 bFar  = texture2D(tBloomFar, vUv).rgb;
            float plasmaHeat = clamp((bNear.r + bNear.g + bNear.b) * 0.33, 0.0, 1.0);
            vec3 base;
            // Skip 2 redundant full-res chromatic texture fetches on 80%+ non-plasma pixels!
            if (plasmaHeat > 0.025) {
              vec2 radDir = (vUv - 0.5) * (0.0022 * plasmaHeat);
              base.r = texture2D(tScene, vUv + radDir).r;
              base.g = texture2D(tScene, vUv).g;
              base.b = texture2D(tScene, vUv - radDir).b;
            } else {
              base = texture2D(tScene, vUv).rgb;
            }

            // Rich dual-tier cyan-cobalt optical halo preserving pure white plasma cores!
            vec3 bloomSum = (bNear * vec3(0.88, 0.98, 1.08) * 0.72 + bFar * vec3(0.72, 0.92, 1.18) * 0.62) * uBloomIntensity;
            vec3 col = acesToneMap((base + bloomSum) * 1.08);
            float vig = smoothstep(1.18, 0.35, length((vUv - 0.5) * vec2(1.25, 1.0)));
            col *= (0.86 + 0.14 * vig);
            gl_FragColor = vec4(col, 1.0);
            #include <colorspace_fragment>
          }
        `}),this.quad=new t.Mesh(this.quadGeo,this.compMat),this.quad.frustumCulled=!1,this.postScene.add(this.quad)}setSize(e,t){this.rtScene.setSize(e,t),this.rtQuarterA.setSize(Math.max(1,e>>2),Math.max(1,t>>2)),this.rtQuarterB.setSize(Math.max(1,e>>2),Math.max(1,t>>2)),this.rtEighthA.setSize(Math.max(1,e>>3),Math.max(1,t>>3)),this.brightMat.uniforms.uTexel.value.set(1/Math.max(1,e),1/Math.max(1,t))}render(e,t,n,r,i,a){let o=this.renderer;o.setRenderTarget(this.rtScene),o.clear(),o.render(e,t),this.quad.material=this.brightMat,this.brightMat.uniforms.tDiffuse.value=this.rtScene.texture,o.setRenderTarget(this.rtQuarterA),o.render(this.postScene,this.postCam),this.quad.material=this.kawaseMat,this.kawaseMat.uniforms.tDiffuse.value=this.rtQuarterA.texture,this.kawaseMat.uniforms.uOffset.value.set(1.5/this.rtQuarterA.width,1.5/this.rtQuarterA.height),o.setRenderTarget(this.rtQuarterB),o.render(this.postScene,this.postCam),this.kawaseMat.uniforms.tDiffuse.value=this.rtQuarterB.texture,this.kawaseMat.uniforms.uOffset.value.set(2.2/this.rtEighthA.width,2.2/this.rtEighthA.height),o.setRenderTarget(this.rtEighthA),o.render(this.postScene,this.postCam),this.quad.material=this.compMat,this.compMat.uniforms.uBloomIntensity.value=n,o.setRenderTarget(r,i,a),o.render(this.postScene,this.postCam)}dispose(){this.rtScene.dispose(),this.rtQuarterA.dispose(),this.rtQuarterB.dispose(),this.rtEighthA.dispose(),this.quadGeo.dispose(),this.brightMat.dispose(),this.kawaseMat.dispose(),this.compMat.dispose()}};return e.THUNDERSTORM=d,e.createThunderstormEffect=function(e,n={}){let r=e.lifecycle??{start:d.start,end:d.end},i=d.duration,a=e.seed??d.seed,o=0,s=!1,c=!1,u=null,h=null,g=m(n),_=()=>({...g,primaryColor:g.color,scale:g.size,seed:a}),v=new E(_()),y=v.root,b=new t.PerspectiveCamera,x=new t.Vector3(5,10,48),S=new t.Quaternion,C=new t.Quaternion,w=new t.Vector2,T=new t.Vector4,O=new t.Vector4;b.position.copy(x),b.lookAt(0,10,0),S.copy(b.quaternion);let k=-1,A=!0;function j(e){s||c||(e&&(y.updateWorldMatrix(!0,!1),e.getWorldPosition(b.position),y.worldToLocal(b.position),y.getWorldQuaternion(C).invert(),e.getWorldQuaternion(b.quaternion).premultiply(C),A||=!x.equals(b.position)||1-Math.abs(S.dot(b.quaternion))>1e-10,x.copy(b.position),S.copy(b.quaternion)),(A||k!==o)&&(v.setTime(o,b),k=o,A=!1))}function M(e){c||(o=l(e,0,i,0),s=o>=i,y.visible=!s,j())}let N,P;return M(0),{group:y,settings:g,lifecycle:r,duration:i,get impactTimes(){if(N!==g.strikeDensity){N=g.strikeDensity;let e=f(N);P=Object.freeze(v.strikeEvents.filter(t=>t.hasDecal&&t.densityRank<=e).map(e=>e.startTime+e.duration*p).sort((e,t)=>e-t))}return P},get elapsed(){return o},get finished(){return s},get phase(){return s?`finished`:o>=i-r.end?`ending`:o<r.start?`starting`:`active`},update(e,t){!s&&e>0&&(o=Math.min(i,o+e*g.speed),s=o>=i,y.visible=!s,j(t))},seek:M,reset(){A=!0,M(0)},setOptions(e){c||(Object.assign(g,m({...g,...e,quality:g.quality})),Object.assign(v.params,_()),v.applyParams(),A=!0,j())},render:function(e,t,n){if(s||c||!y.visible||(j(n),!g.bloomIntensity)){e.render(t,n);return}let r=e.getRenderTarget(),i=e.getActiveCubeFace(),a=e.getActiveMipmapLevel(),o=r?r.width:e.getDrawingBufferSize(w).x,l=r?r.height:w.y;e===u?(h.rtScene.width!==o||h.rtScene.height!==l)&&h.setSize(o,l):(h?.dispose(),h=new D(e,o,l),u=e),e.getViewport(T),e.getScissor(O);let d=e.getScissorTest();try{h.render(t,n,g.bloomIntensity,r,i,a)}finally{e.setRenderTarget(r,i,a),r||(e.setViewport(T),e.setScissor(O),e.setScissorTest(d))}},dispose(){c||(c=!0,y.visible=!1,v.dispose(),h?.dispose(),h=null,u=null)}}},e.normalizeThunderstormOptions=m,e})({},e);t.THUNDERSTORM;var n=t.createThunderstormEffect;t.normalizeThunderstormOptions;var r={color:`#28b8ff`,secondaryColor:`#a855f7`,cloudColor:`#324260`,sparkColor:`#ff8528`,size:1,speed:1,bloomIntensity:0,strikeDensity:1,boltThickness:1,swirlSpeed:1,rainIntensity:1,erosionSharpness:1,cloudHeight:2,quality:`high`};function i(e={}){return n({id:`thunderstorm`,seed:7741,lifecycle:{start:1.5,end:2.5}},{...r,...e})}export{i as default,r as defaultOptions};