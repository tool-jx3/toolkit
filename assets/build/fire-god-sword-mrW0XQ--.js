import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);function l(e,t,n,r){return typeof e==`number`&&Number.isFinite(e)?Math.min(n,Math.max(t,e)):r}let u=Object.freeze({duration:12.45,landing:6.25,detonation:8.25,seed:133791,maxParticles:1047}),d=Object.freeze({coreColor:`#fff5c4`,flameColor:`#ff7a14`,deepColor:`#9c1224`,cloudColor:`#1c141d`});var f=class{constructor(e,n={}){this.scene=e,this.duration=u.duration,this.time=0,this.config=Object.assign({...d,glowIntensity:1,scale:1,turbulence:1,blastScale:1},n),this.root=new t.Group,this.root.name=`FireGodSwordVFX_Root`,this.scene.add(this.root),this._dummy=new t.Object3D,this._vecA=new t.Vector3,this._vecB=new t.Vector3,this._colCore=new t.Color(this.config.coreColor),this._colFlame=new t.Color(this.config.flameColor),this._colDeep=new t.Color(this.config.deepColor),this._colCloud=new t.Color(this.config.cloudColor),this._geometries=[],this._materials=[],this._textures=[],this._shaderMaterials=[],this._bladeMeshes=[],this._seed=u.seed,this._texNoise=this._createSeamlessNoiseTexture(),this._texSoftGlow=this._createSoftGlowTexture(),this.vfxLight=new t.PointLight(0xff8c24,0,210,1.35),this.vfxLight.position.set(0,26,0),this.root.add(this.vfxLight),this._buildLayer1_DarkCloudVortex(),this._buildLayer2_CelestialSkyRift(),this._buildLayer3_GodRayShafts(),this._buildLayer4_FullLengthFireSword(),this._buildLayer5_SwordFlameWings(),this._buildLayer7_ConvergingFilaments(),this._buildLayer8_MachConeAndTrail(),this._buildLayer9_ShockwaveRings(),this._buildLayer10_GroundFissures(),this._buildLayer11_PrimaryImpactPillar(),this._buildLayer12_BallisticDebris(),this._buildLayer13_SwordFractureShards(),this._buildLayer14_GiantEnergyFirePillar(),this._buildLayer15_RadialStarburstRays(),this._buildLayer16_BillowingSmokeAndEmbers(),this._buildLayer17_ThreeLayerBaseWindSystem(),this._buildLayer18_UltimateSplendorLayers(),this.applyColors(),this.setTime(0)}_rand(){let e=this._seed+=0x6d2b79f5;return e=Math.imul(e^e>>>15,e|1),(((e^=e+Math.imul(e^e>>>7,e|61))^e>>>14)>>>0)/4294967296}_clamp(e,t,n){return e<t?t:e>n?n:e}_clamp01(e){return e<0?0:e>1?1:e}_smoothstep(e,t,n){let r=this._clamp01((n-e)/(t-e));return r*r*(3-2*r)}_easeOutCubic(e){let t=1-this._clamp01(e);return 1-t*t*t}_easeOutQuart(e){let t=1-this._clamp01(e);return 1-t*t*t*t}_easeOutExpo(e){return(e=this._clamp01(e))>=1?1:1-2**(-10*e)}_easeInCubic(e){return(e=this._clamp01(e))*e*e}_trackGeo(e){return this._geometries.push(e),e}_trackMat(e){return this._materials.push(e),e}_trackTex(e){return this._textures.push(e),e}_glslVertexNoiseChunk(){return`
      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }
      float vnoise(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        float n000 = hash31(i + vec3(0,0,0));
        float n100 = hash31(i + vec3(1,0,0));
        float n010 = hash31(i + vec3(0,1,0));
        float n110 = hash31(i + vec3(1,1,0));
        float n001 = hash31(i + vec3(0,0,1));
        float n101 = hash31(i + vec3(1,0,1));
        float n011 = hash31(i + vec3(0,1,1));
        float n111 = hash31(i + vec3(1,1,1));
        return mix(
          mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
          mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
          f.z
        );
      }
      float fbm2(vec3 p) {
        return 0.64 * vnoise(p) + 0.36 * vnoise(p * 2.07 + vec3(9.1, 4.3, 6.2));
      }
    `}_createSeamlessNoiseTexture(){let e=new Uint8Array(262144),n=(e,t,n)=>{let r=(e%n+n)%n,i=(t%n+n)%n,a=Math.imul(r*374761393+i*668265263,0x4bf19f61);return(((a=(a^a>>>13)*0x4bf19f61)^a>>>16)>>>0)/4294967296},r=(e,t,r)=>{let i=e*r,a=t*r,o=Math.floor(i),s=Math.floor(a),c=i-o,l=a-s,u=c*c*(3-2*c),d=l*l*(3-2*l),f=n(o,s,r),p=n(o+1,s,r),m=n(o,s+1,r),h=n(o+1,s+1,r);return(f+(p-f)*u)*(1-d)+(m+(h-m)*u)*d};for(let t=0;t<256;t++){let n=t/256;for(let i=0;i<256;i++){let a=i/256,o=r(a,n,4)*.55+r(a,n,8)*.3+r(a,n,16)*.15,s=r(a,n,8)*.45+r(a,n,16)*.35+r(a,n,32)*.2,c=1-Math.abs(s*2-1),l=(t*256+i)*4;e[l+0]=Math.min(255,Math.max(0,Math.floor(o*255))),e[l+1]=Math.min(255,Math.max(0,Math.floor(s*255))),e[l+2]=Math.min(255,Math.max(0,Math.floor(c*255))),e[l+3]=255}}let i=new t.DataTexture(e,256,256,t.RGBAFormat);return i.wrapS=i.wrapT=t.RepeatWrapping,i.magFilter=t.LinearFilter,i.minFilter=t.LinearMipmapLinearFilter,i.generateMipmaps=!0,i.needsUpdate=!0,this._trackTex(i)}_createSoftGlowTexture(){let e=document.createElement(`canvas`);e.width=e.height=128;let n=e.getContext(`2d`),r=n.createRadialGradient(64,64,0,64,64,64);return r.addColorStop(0,`rgba(255,255,255,0.92)`),r.addColorStop(.24,`rgba(255,235,180,0.60)`),r.addColorStop(.54,`rgba(255,145,45,0.20)`),r.addColorStop(.84,`rgba(190,45,10,0.04)`),r.addColorStop(1,`rgba(0,0,0,0.0)`),n.fillStyle=r,n.fillRect(0,0,128,128),this._trackTex(new t.CanvasTexture(e))}_createCrossFlareTexture(){let e=document.createElement(`canvas`);e.width=e.height=256;let n=e.getContext(`2d`);n.clearRect(0,0,256,256);let r=n.createRadialGradient(128,128,8,128,128,58);r.addColorStop(0,`rgba(255,248,200,0.98)`),r.addColorStop(.4,`rgba(255,182,22,0.92)`),r.addColorStop(.66,`rgba(255,105,8,0.42)`),r.addColorStop(1,`rgba(255,50,0,0.0)`),n.fillStyle=r,n.beginPath(),n.arc(128,128,58,0,Math.PI*2),n.fill();let i=n.createRadialGradient(128,128,0,128,128,30);i.addColorStop(0,`rgba(255,255,255,1.0)`),i.addColorStop(.38,`rgba(255,244,175,0.98)`),i.addColorStop(.8,`rgba(255,172,18,0.96)`),i.addColorStop(1,`rgba(255,120,10,0.0)`),n.fillStyle=i,n.beginPath(),n.arc(128,128,30,0,Math.PI*2),n.fill();let a=n.createLinearGradient(128,2,128,254);a.addColorStop(0,`rgba(255,110,15,0.0)`),a.addColorStop(.3,`rgba(255,175,55,0.48)`),a.addColorStop(.5,`rgba(255,245,205,0.90)`),a.addColorStop(.7,`rgba(255,175,55,0.48)`),a.addColorStop(1,`rgba(255,110,15,0.0)`),n.fillStyle=a,n.fillRect(123,2,10,252);let o=n.createLinearGradient(128,6,128,250);o.addColorStop(0,`rgba(255,220,140,0.0)`),o.addColorStop(.35,`rgba(255,250,220,0.80)`),o.addColorStop(.5,`rgba(255,255,255,1.0)`),o.addColorStop(.65,`rgba(255,250,220,0.80)`),o.addColorStop(1,`rgba(255,220,140,0.0)`),n.fillStyle=o,n.fillRect(126.2,6,3.6,244);let s=n.createLinearGradient(14,128,242,128);s.addColorStop(0,`rgba(255,110,15,0.0)`),s.addColorStop(.3,`rgba(255,175,55,0.45)`),s.addColorStop(.5,`rgba(255,245,205,0.86)`),s.addColorStop(.7,`rgba(255,175,55,0.45)`),s.addColorStop(1,`rgba(255,110,15,0.0)`),n.fillStyle=s,n.fillRect(14,123.5,228,9);let c=n.createLinearGradient(20,128,236,128);return c.addColorStop(0,`rgba(255,220,140,0.0)`),c.addColorStop(.35,`rgba(255,250,220,0.78)`),c.addColorStop(.5,`rgba(255,255,255,1.0)`),c.addColorStop(.65,`rgba(255,250,220,0.78)`),c.addColorStop(1,`rgba(255,220,140,0.0)`),n.fillStyle=c,n.fillRect(20,126.4,216,3.2),this._trackTex(new t.CanvasTexture(e))}_buildLayer1_DarkCloudVortex(){let e=this._trackGeo(new t.PlaneGeometry(156,156,24,24));e.rotateX(Math.PI/2);let n=e.attributes.position;for(let e=0;e<n.count;e++){let t=n.getX(e),r=n.getZ(e),i=Math.hypot(t,r);n.setY(e,-i*i*.0014)}e.computeVertexNormals();let r=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,uniforms:{uNoise:{value:this._texNoise},uTime:{value:0},uGather:{value:0},uLit:{value:0},uAlpha:{value:1},uCloudColor:{value:this._colCloud.clone()},uFlameColor:{value:this._colFlame.clone()},uDeepColor:{value:this._colDeep.clone()},uTurb:{value:1}},vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,fragmentShader:`
        varying vec2 vUv;
        uniform sampler2D uNoise;
        uniform float uTime;
        uniform float uGather;
        uniform float uLit;
        uniform float uAlpha;
        uniform vec3 uCloudColor;
        uniform vec3 uFlameColor;
        uniform vec3 uDeepColor;
        uniform float uTurb;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float ang = atan(p.y, p.x);
          float swirl = ang + (1.35 - r) * 2.7 - uTime * 0.48;
          vec2 sp = vec2(cos(swirl), sin(swirl)) * r;

          float n1 = texture2D(uNoise, sp * 0.9 * uTurb + vec2(uTime * 0.04, -uTime * 0.03)).r;
          float n2 = texture2D(uNoise, sp * 2.2 - vec2(uTime * 0.07, uTime * 0.05)).g;
          float ridge = texture2D(uNoise, sp * 3.0 + vec2(0.0, uTime * 0.09)).b;
          float cloud = smoothstep(0.20, 0.78, n1 * 0.68 + n2 * 0.44);

          float innerEye = smoothstep(0.05, 0.25, r);
          float outerFade = 1.0 - smoothstep(0.42 + 0.48 * uGather, 1.0, r);
          float gatherMask = smoothstep(1.06 - uGather * 0.96, 0.14, r);
          float density = cloud * outerFade * mix(0.45, 1.0, gatherMask) * mix(1.0, innerEye, uLit * 0.85);

          // Branching crimson-gold cloud lightning veins + ominous vortex eye (0 extra draw calls!)
          float eyeGlow = (1.0 - smoothstep(0.03, 0.56, r)) * (0.58 * uGather + 0.98 * uLit);
          float boltPulse = 0.5 + 0.5 * sin(uTime * 3.2 + ang * 2.0);
          float stormVein = smoothstep(0.72, 0.92, ridge) * (1.0 - smoothstep(0.06, 0.60, r)) * uGather;
          float branchArc = smoothstep(0.86, 0.97, texture2D(uNoise, sp * 3.8 + vec2(uTime * 0.12, -uTime * 0.09)).b)
                          * (0.35 + 0.65 * boltPulse) * (1.0 - smoothstep(0.10, 0.72, r)) * uGather;
          vec3 col = mix(uCloudColor * 0.28, uCloudColor * 1.78 + vec3(0.09, 0.04, 0.13), n2);
          col = mix(col, uDeepColor * 1.40, eyeGlow * (0.50 + 0.50 * n2));
          col += uFlameColor * (eyeGlow * smoothstep(0.40, 0.80, n2) * (0.48 + 0.82 * uLit) + stormVein * 0.85);
          col += vec3(1.0, 0.92, 0.75) * branchArc * 0.95;

          float alpha = clamp(density * 0.95 * uAlpha, 0.0, 0.96);
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `}));this._shaderMaterials.push(r),this.cloudDisc=new t.Mesh(e,r),this.cloudDisc.position.set(0,54.5,0),this.cloudDisc.renderOrder=1,this.root.add(this.cloudDisc);let i=this._trackGeo(new t.PlaneGeometry(1,1)),a=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,uniforms:{uNoise:{value:this._texNoise},uTime:{value:0},uCloudColor:{value:this._colCloud.clone()},uFlameColor:{value:this._colFlame.clone()},uDeepColor:{value:this._colDeep.clone()},uLit:{value:0},uGather:{value:0},uAlpha:{value:1}},vertexShader:`
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying float vSeed;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vSeed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying float vSeed;
        uniform sampler2D uNoise;
        uniform float uTime;
        uniform vec3 uCloudColor;
        uniform vec3 uFlameColor;
        uniform vec3 uDeepColor;
        uniform float uLit;
        uniform float uGather;
        uniform float uAlpha;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float n = texture2D(uNoise, vUv * 1.45 + vec2(vSeed, uTime * 0.04)).r;
          float nHi = texture2D(uNoise, vUv * 3.1 - vec2(uTime * 0.06, vSeed)).g;
          float mask = smoothstep(0.28, 0.72, (1.0 - r * r) * (0.55 + 0.85 * n) + nHi * 0.14);
          if (mask < 0.04) discard;

          float dist = length(vWorldPos.xz);
          float nearCenter = 1.0 - smoothstep(6.0, 46.0, dist);
          float bottomLit = 1.0 - smoothstep(0.12, 0.85, vUv.y);
          vec3 col = mix(uCloudColor * 0.32, uCloudColor * 1.6 + vec3(0.09, 0.05, 0.12), nHi * 0.6 + vUv.y * 0.4);
          col = mix(col, uDeepColor * 1.35, nearCenter * bottomLit * (0.45 * uGather + 0.88 * uLit));
          col += uFlameColor * nearCenter * pow(bottomLit, 2.0) * smoothstep(0.4, 0.85, nHi) * (0.38 * uGather + 0.95 * uLit);
          gl_FragColor = vec4(col, mask * 0.84 * uAlpha);
        }
      `}));this._shaderMaterials.push(a),this.cloudCount=58,this.cloudInst=new t.InstancedMesh(i,a,this.cloudCount),this.cloudInst.renderOrder=2,this.cloudData=[];for(let e=0;e<this.cloudCount;e++){let t=e/this.cloudCount*Math.PI*2+this._rand()*.35,n=.22+this._rand()*.78;this.cloudData.push({baseAngle:t,startRadius:42+n*36,endRadius:9+n*36,y:47+(this._rand()-.5)*9.5,sx:16+this._rand()*14,sy:7.5+this._rand()*6.5,speed:(.24+this._rand()*.32)*(n<.55?1.2:.75),phase:this._rand()*Math.PI*2})}this.root.add(this.cloudInst)}_buildLayer2_CelestialSkyRift(){let e=this._trackGeo(new t.PlaneGeometry(46,46));e.rotateX(-Math.PI/2);let n=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uNoise:{value:this._texNoise},uTime:{value:0},uIntensity:{value:0},uCoreColor:{value:this._colCore.clone()},uFlameColor:{value:this._colFlame.clone()},uDeepColor:{value:this._colDeep.clone()}},vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,fragmentShader:`
        varying vec2 vUv;
        uniform sampler2D uNoise;
        uniform float uTime;
        uniform float uIntensity;
        uniform vec3 uCoreColor;
        uniform vec3 uFlameColor;
        uniform vec3 uDeepColor;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float n1 = texture2D(uNoise, vec2(vUv.x * 2.2 - uTime * 0.08, vUv.y * 1.8 + uTime * 0.06)).r;
          float n2 = texture2D(uNoise, vec2(vUv.x * 4.4 + uTime * 0.12, vUv.y * 3.2 - uTime * 0.1)).g;
          vec2 warped = vec2(p.x * 0.92, p.y * 1.45 + (n1 - 0.5) * 0.45);
          float r = length(warped);
          if (r > 1.05) discard;
          float slit = exp(-p.y * p.y * 7.5) * exp(-p.x * p.x * 1.9);
          float core = exp(-r * r * 9.0);
          float mist = exp(-r * 2.4) * (0.48 + 0.65 * n2);
          vec3 col = uDeepColor * mist * 0.85 + uFlameColor * (slit * 0.95 + exp(-r * 3.5) * 0.65) + uCoreColor * (core * 1.15 + slit * 0.45);
          float a = clamp((mist + slit + core) * uIntensity * 0.88, 0.0, 0.92) * (1.0 - smoothstep(0.65, 1.05, r));
          gl_FragColor = vec4(col * uIntensity, a);
        }
      `}));this._shaderMaterials.push(n),this.skyRift=new t.Mesh(e,n),this.skyRift.position.set(0,49.8,0),this.skyRift.renderOrder=3,this.root.add(this.skyRift)}_buildLayer3_GodRayShafts(){let e=this._trackGeo(new t.PlaneGeometry(2.6,44,1,1));e.translate(0,-22,0);let n=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uIntensity:{value:0},uFlameColor:{value:this._colFlame.clone()},uCoreColor:{value:this._colCore.clone()}},vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0); }`,fragmentShader:`
        varying vec2 vUv;
        uniform float uIntensity;
        uniform vec3 uFlameColor;
        uniform vec3 uCoreColor;
        void main() {
          float edge = pow(max(sin(vUv.x * 3.14159265), 0.0), 2.0);
          float vert = smoothstep(0.0, 0.65, vUv.y) * (1.0 - smoothstep(0.85, 1.0, vUv.y));
          vec3 col = mix(uFlameColor, uCoreColor, vUv.y * 0.6);
          gl_FragColor = vec4(col * uIntensity * 0.34, edge * vert * uIntensity * 0.34);
        }
      `}));this._shaderMaterials.push(n),this.rayCount=14,this.godRays=new t.InstancedMesh(e,n,this.rayCount),this.godRays.renderOrder=3,this.rayData=[];for(let e=0;e<this.rayCount;e++)this.rayData.push({angle:e/this.rayCount*Math.PI*2+this._rand()*.2,tilt:.25+this._rand()*.55,width:.75+this._rand()*1.1,length:.75+this._rand()*.5,phase:this._rand()*Math.PI*2});this.root.add(this.godRays)}_createIndexedProfileGeometry(e){let n=[],r=[],i=[],a=e.length-2;n.push(0,e[0].y,0),r.push(.5,0);for(let t=1;t<=a;t++){let{y:i,w:a,t:o}=e[t],s=t/(e.length-1);n.push(a,i,0),r.push(1,s),n.push(0,i,-o),r.push(.5,s),n.push(-a,i,0),r.push(0,s),n.push(0,i,o),r.push(.5,s)}let o=1+a*4;n.push(0,e[e.length-1].y,0),r.push(.5,1);for(let e=0;e<4;e++){let t=(e+1)%4;i.push(0,1+t,1+e)}for(let e=0;e<a-1;e++){let t=1+e*4,n=1+(e+1)*4;for(let e=0;e<4;e++){let r=(e+1)%4;i.push(t+e,n+r,n+e),i.push(t+e,t+r,n+r)}}let s=1+(a-1)*4;for(let e=0;e<4;e++){let t=(e+1)%4;i.push(o,s+e,s+t)}let c=new t.BufferGeometry;return c.setAttribute(`position`,new t.Float32BufferAttribute(n,3)),c.setAttribute(`uv`,new t.Float32BufferAttribute(r,2)),c.setIndex(i),c.computeVertexNormals(),this._trackGeo(c)}_buildLayer4_FullLengthFireSword(){this.swordGroup=new t.Group,this.root.add(this.swordGroup);let e=(e,n,r)=>{let i=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!e,blending:e?t.AdditiveBlending:t.NormalBlending,side:e?t.DoubleSide:t.FrontSide,uniforms:{uNoise:{value:this._texNoise},uTime:{value:0},uReveal:{value:1},uSpawnAlpha:{value:0},uOverload:{value:0},uFracture:{value:0},uDropDim:{value:1},uGlow:{value:1},uTurb:{value:1},uCoreColor:{value:this._colCore.clone()},uFlameColor:{value:this._colFlame.clone()},uDeepColor:{value:this._colDeep.clone()}},vertexShader:`
          varying vec3 vNormal;
          varying vec3 vViewDir;
          varying vec3 vLocalPos;
          varying vec2 vUv;
          varying float vWorldY;
          uniform float uTime;
          uniform float uOverload;
          void main() {
            vUv = uv;
            vec3 p = position;
            if (uOverload > 0.01) {
              p.x += sin(p.y * 2.2 + uTime * 22.0) * 0.035 * uOverload;
              p.z += cos(p.y * 2.0 - uTime * 19.0) * 0.035 * uOverload;
            }
            vLocalPos = p;
            vec4 wp = modelMatrix * vec4(p, 1.0);
            vWorldY = wp.y;
            vNormal = normalize(mat3(modelMatrix) * normal);
            vViewDir = normalize(cameraPosition - wp.xyz);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,fragmentShader:`
          varying vec3 vNormal;
          varying vec3 vViewDir;
          varying vec3 vLocalPos;
          varying vec2 vUv;
          varying float vWorldY;
          uniform sampler2D uNoise;
          uniform float uTime;
          uniform float uReveal;
          uniform float uSpawnAlpha;
          uniform float uOverload;
          uniform float uFracture;
          uniform float uDropDim;
          uniform float uGlow;
          uniform float uTurb;
          uniform vec3 uCoreColor;
          uniform vec3 uFlameColor;
          uniform vec3 uDeepColor;
          void main() {
            if (uSpawnAlpha < 0.005) discard;
            vec2 flowUv = vec2(vLocalPos.x * 0.12, vLocalPos.y * 0.075 - uTime * 0.35) * uTurb;
            float n = texture2D(uNoise, flowUv).r;
            float nHi = texture2D(uNoise, flowUv * 2.3 + vec2(0.0, -uTime * 0.25)).g;

            // Break from the impact point upward. Cut-out fragments must not write depth.
            if (uFracture > 0.0) {
              float fractureField = 0.66 * clamp(vWorldY / 52.0, 0.0, 1.0) + 0.34 * nHi;
              if (fractureField < uFracture) discard;
            }

            // Smoothly emerge from inside the storm cloud canopy (NEVER pokes above cloud deck y=52.2!)
            float cloudCap = 1.0 - smoothstep(46.0, 52.2, vWorldY + (nHi - 0.5) * 3.6);
            // Organic molten-forging noise dissolve during the initial portal emergence (0% -> 100% smooth!)
            float forgeMask = smoothstep(1.0 - uSpawnAlpha * 1.28, 1.0 - uSpawnAlpha * 1.28 + 0.28, (0.45 + 0.65 * n));
            float topDissolve = (${r>0?`smoothstep(1.0, ${r.toFixed(2)}, vUv.y + (nHi - 0.45) * 0.18)`:`1.0`}) * cloudCap * forgeMask * uSpawnAlpha;
            if (topDissolve < 0.03) discard;

            vec3 N = normalize(vNormal);
            vec3 V = normalize(vViewDir);
            float ndv = max(dot(N, V), 0.0);
            float fresnel = pow(1.0 - ndv, 2.5);

            // FIXED P1 #6: Rich crimson-molten inner blade facets + crisp razor-bright gold edges & tip!
            float facetShade = dot(N, normalize(vec3(0.6, 0.35, 0.72))) * 0.5 + 0.5;
            float tipHeat = 1.0 - smoothstep(0.0, 11.5, vLocalPos.y);
            float edgeBlade = pow(abs(vUv.x - 0.5) * 2.0, 3.2);
            float centerSpine = pow(1.0 - abs(vUv.x - 0.5) * 2.0, 7.5);
            float troughDark = (1.0 - edgeBlade) * (1.0 - centerSpine) * smoothstep(0.10, 0.88, vUv.y);

            float magma = smoothstep(0.26, 0.76, n * 0.65 + nHi * 0.42);
            // Flowing molten divine rune chevrons & crackling spine arc along the 2x greatsword!
            float runeWave = sin(vLocalPos.y * 0.85 - uTime * 5.2 + abs(vLocalPos.x) * 1.2);
            float runeMask = smoothstep(0.84, 0.96, runeWave) * smoothstep(0.55, 0.85, nHi) * (1.0 - edgeBlade) * 0.85;
            vec3 innerBase = mix(vec3(0.18, 0.012, 0.025), uDeepColor * (0.50 + 0.52 * facetShade), 1.0 - troughDark * 0.70);
            vec3 col = mix(innerBase, uFlameColor * 0.98, magma * 0.70 + ${n});
            col = mix(col, uCoreColor * 1.06, clamp(tipHeat * 0.92 + edgeBlade * 0.90 + centerSpine * 0.82 + runeMask * 0.72 + fresnel * 0.38, 0.0, 0.98));

            if (uOverload > 0.01) {
              float crack = texture2D(uNoise, vLocalPos.xy * 0.25 + vec2(0.0, uTime * 0.15)).b;
              float cracks = smoothstep(0.76 - uOverload * 0.10, 0.94, crack);
              col = mix(col, vec3(1.0, 0.98, 0.90) * (1.2 + uGlow * 0.25), cracks * uOverload * 0.72);
            }

            // Forging ignition glow: newly emerged blade transitions from blinding celestial plasma -> faceted molten steel!
            float forgeFlash = (1.0 - uReveal) * 0.85;
            float forgeWave = exp(-pow((vLocalPos.y - uReveal * 42.0) * 0.18, 2.0)) * (1.0 - smoothstep(0.85, 1.0, uReveal));
            col = mix(col, mix(vec3(1.0, 0.98, 0.90), uCoreColor, 0.35) * 1.25, clamp(forgeFlash * 0.65 + forgeWave * 0.85, 0.0, 0.92));

            ${e?`float alpha = clamp((fresnel * 0.65 + edgeBlade * 0.42 + tipHeat * 0.24) * 0.28 * uGlow * uDropDim * topDissolve, 0.0, 0.38);
                 gl_FragColor = vec4(col * (0.78 + 0.18 * uGlow), alpha);`:`gl_FragColor = vec4(col * (0.86 + 0.14 * uGlow), 0.99 * topDissolve);`}
          }
        `}));return this._shaderMaterials.push(i),i},n=[{y:0,w:0,t:0},{y:8.5,w:4.2,t:1.44},{y:16.5,w:6.8,t:2.36},{y:26,w:6.5,t:2.28},{y:36,w:6.24,t:2.2},{y:48,w:6,t:2.12},{y:59,w:5.76,t:2.04},{y:68.5,w:5.5,t:1.96},{y:70,w:0,t:0}];this.swordLowerCore=new t.Mesh(this._createIndexedProfileGeometry(n),e(!1,`0.0`,0)),this.swordLowerCore.renderOrder=6,this.swordGroup.add(this.swordLowerCore);let r=n.map(e=>({y:e.y===0?-.3:e.y,w:e.w*1.1,t:e.t*1.2}));this.swordLowerAura=new t.Mesh(this._createIndexedProfileGeometry(r),e(!0,`0.05`,0)),this.swordLowerAura.renderOrder=7,this.swordGroup.add(this.swordLowerAura),this._bladeMeshes=[this.swordLowerCore,this.swordLowerAura];let i=this._trackMat(new t.SpriteMaterial({map:this._texSoftGlow,color:this._colFlame.clone(),transparent:!0,blending:t.AdditiveBlending,depthWrite:!1,opacity:.34}));this.swordTipHalo=new t.Sprite(i),this.swordTipHalo.position.set(0,8,-.8),this.swordTipHalo.scale.set(16,22,1),this.swordTipHalo.renderOrder=5,this.swordGroup.add(this.swordTipHalo)}_buildLayer5_SwordFlameWings(){let e=this._trackGeo(new t.PlaneGeometry(1,1)),n=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,blending:t.NormalBlending,side:t.DoubleSide,uniforms:{uNoise:{value:this._texNoise},uTime:{value:0},uIntensity:{value:0},uTurb:{value:1},uCoreColor:{value:this._colCore.clone()},uFlameColor:{value:this._colFlame.clone()},uDeepColor:{value:this._colDeep.clone()}},vertexShader:`
        attribute float aSeed;
        varying vec2 vUv;
        varying float vSeed;
        varying float vWorldY;
        void main() {
          vUv = uv;
          vSeed = aSeed;
          vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vWorldY = wp.y;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying float vSeed;
        varying float vWorldY;
        uniform sampler2D uNoise;
        uniform float uTime;
        uniform float uIntensity;
        uniform float uTurb;
        uniform vec3 uCoreColor;
        uniform vec3 uFlameColor;
        uniform vec3 uDeepColor;
        void main() {
          if (uIntensity < 0.01) discard;
          // Strictly stay below cloud deck & celestial rune rings (ZERO poking above rings!)
          float cloudClip = 1.0 - smoothstep(43.5, 48.2, vWorldY);
          if (cloudClip < 0.02) discard;

          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;

          // Billowing rising thermal heat shimmer & incandescent steam wisps
          vec2 uv1 = vec2(vUv.x * 1.8 + vSeed * 2.3, vUv.y * 1.4 - uTime * 0.55) * uTurb;
          vec2 uv2 = vec2(vUv.x * 3.4 - vSeed * 1.7, vUv.y * 2.6 - uTime * 0.92);
          float n1 = texture2D(uNoise, uv1).r;
          float n2 = texture2D(uNoise, uv2).g;
          float wisp = (1.0 - r * r) * (0.42 + 0.85 * n1) * (0.65 + 0.45 * n2);
          float mask = smoothstep(0.24, 0.72, wisp) * cloudClip;
          if (mask < 0.02) discard;

          // Soft warm amber-crimson radiant heat haze (subtle & atmospheric, never blocky!)
          vec3 hazeCol = mix(uDeepColor * 0.85, uFlameColor * 1.08, smoothstep(0.18, 0.68, wisp));
          hazeCol = mix(hazeCol, uCoreColor * 1.05, smoothstep(0.68, 0.95, wisp) * 0.55);
          gl_FragColor = vec4(hazeCol, mask * uIntensity * 0.34);
        }
      `}));this._shaderMaterials.push(n),this.heatVaporCount=28;let r=new Float32Array(this.heatVaporCount);this.heatVaporData=[];for(let e=0;e<this.heatVaporCount;e++)r[e]=this._rand(),this.heatVaporData.push({angle:e/this.heatVaporCount*Math.PI*2+(this._rand()-.5)*.35,phase:this._rand(),speed:.42+this._rand()*.38,yLocal:3+this._rand()*20,startR:3.8+this._rand()*2.4,driftR:8.5+this._rand()*8,riseY:6.5+this._rand()*7.5,size:7.5+this._rand()*6.5});e.setAttribute(`aSeed`,new t.InstancedBufferAttribute(r,1)),this.wingInst=new t.InstancedMesh(e,n,this.heatVaporCount),this.wingInst.renderOrder=5,this.root.add(this.wingInst),this.wingMat=n}_buildLayer7_ConvergingFilaments(){this.filamentCount=44;let e=this._trackGeo(new t.CylinderGeometry(.04,.16,6.2,5,1,!0));e.rotateX(Math.PI/2);let n=this._trackMat(new t.MeshBasicMaterial({color:0xffbb55,transparent:!0,opacity:.72,blending:t.AdditiveBlending,depthWrite:!1,side:t.DoubleSide}));this.filamentInst=new t.InstancedMesh(e,n,this.filamentCount),this.filamentInst.renderOrder=8,this.root.add(this.filamentInst),this.filamentData=[];for(let e=0;e<this.filamentCount;e++){let e=this._rand()*Math.PI*2,n=(this._rand()-.35)*1.05;this.filamentData.push({dir:new t.Vector3(Math.cos(e)*Math.cos(n),Math.sin(n)+.2,Math.sin(e)*Math.cos(n)).normalize(),startR:26+this._rand()*22,cycleOffset:this._rand(),speed:.65+this._rand()*.55,thickness:.6+this._rand()*.9})}}_buildLayer8_MachConeAndTrail(){let e=[];for(let n=0;n<=26;n++){let r=n/26,i=.55+r**.54*36.2,a=-1.2+r**1.82*26.5;e.push(new t.Vector2(i,a))}let n=this._trackGeo(new t.LatheGeometry(e,48)),r=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,blending:t.NormalBlending,side:t.DoubleSide,extensions:{derivatives:!0},uniforms:{uNoise:{value:this._texNoise},uTime:{value:0},uAlpha:{value:0},uImpactProg:{value:0},uGlow:{value:1},uCoreColor:{value:this._colCore.clone()},uFlameColor:{value:this._colFlame.clone()},uDeepColor:{value:this._colDeep.clone()}},vertexShader:`
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying float vGroundSquash;
        uniform float uTime;
        void main() {
          vUv = uv;
          vec3 p = position;
          float wave = sin(uv.x * 25.1327 + uTime * 13.0) * 0.55 + cos(uv.x * 37.699 - uTime * 10.0) * 0.30;
          p.xz *= 1.0 + wave * 0.022 * smoothstep(0.15, 1.0, uv.y);
          p.y += wave * 0.35 * smoothstep(0.25, 1.0, uv.y);

          vec4 wp = modelMatrix * vec4(p, 1.0);
          // Dynamic ground-arrival upward-curling blast lip (ZERO underground clipping!)
          float under = max(0.0, 0.45 - wp.y);
          vGroundSquash = clamp(under * 0.16, 0.0, 1.0);
          if (wp.y < 0.45) {
            float radLen = max(length(wp.xz), 0.001);
            wp.xz += (wp.xz / radLen) * under * 1.25;
            float lipCurl = 0.55 + 0.45 * sin(uv.x * 18.8495 + uTime * 7.5);
            float rimLift = pow(clamp(under * 0.18, 0.0, 1.0), 1.35) * (2.4 + lipCurl * 2.2) * smoothstep(0.15, 0.75, uv.y);
            wp.y = 0.45 + rimLift;
          }
          vNormal = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying float vGroundSquash;
        uniform sampler2D uNoise;
        uniform float uTime;
        uniform float uAlpha;
        uniform float uImpactProg;
        uniform float uGlow;
        uniform vec3 uCoreColor;
        uniform vec3 uFlameColor;
        uniform vec3 uDeepColor;

        float hash11(float p) {
          p = fract(p * 0.1031);
          p *= p + 33.33;
          p *= p + p;
          return fract(p);
        }

        // Screen-space AA hairline anime ink speed lines
        float aaFineSpeedLines(vec2 uv, float cols, float tSpeed, float widthFrac, float density) {
          float xScaled = uv.x * cols;
          float id = floor(xScaled);
          float fx = fract(xScaled) - 0.5;
          float rnd = hash11(id + cols * 0.37);
          if (rnd < density) return 0.0;
          float rnd2 = hash11(id * 1.73 + 11.4);
          float yFlow = fract(uv.y * (0.82 + rnd2 * 0.55) - uTime * (tSpeed + rnd2 * 1.1) + rnd * 5.0);
          float yTaper = smoothstep(0.0, 0.18, yFlow) * (1.0 - smoothstep(0.68, 1.0, yFlow));
          float halfW = widthFrac * (0.58 + 0.55 * rnd2) * yTaper;
          float fw = max(fwidth(xScaled), 0.015);
          float aaW = max(halfW, fw * 0.72);
          float cov = clamp(halfW / fw, 0.0, 1.0);
          return (1.0 - smoothstep(aaW - fw, aaW + fw, abs(fx))) * cov * yTaper;
        }

        void main() {
          if (uAlpha < 0.01) discard;
          float faceMult = gl_FrontFacing ? 1.0 : 0.18;
          float ndv = abs(dot(normalize(vNormal), normalize(vViewDir)));
          float rim = pow(1.0 - ndv, 1.25);

          // Vertically-stretched luminous flame curtain streaks (matches brave_Vp3wlwRFqr.jpg!)
          float st1 = texture2D(uNoise, vec2(vUv.x * 16.0, vUv.y * 0.55 - uTime * 3.2)).r;
          float st2 = texture2D(uNoise, vec2(vUv.x * 30.0 + 0.37, vUv.y * 0.95 - uTime * 4.8)).g;
          float st3 = texture2D(uNoise, vec2(vUv.x * 7.0 - 0.21, vUv.y * 1.4 - uTime * 2.4)).b;
          float vertStreaks = st1 * 0.50 + st2 * 0.38 + st3 * 0.28;

          float groundErode = uImpactProg * 0.62 + vGroundSquash * 0.30;
          float touchFade = (1.0 - smoothstep(0.04, 0.38, vGroundSquash)) * (1.0 - uImpactProg);

          // Organic warped vertical coordinate
          float wy = vUv.y + (st3 - 0.5) * 0.08 + (st1 - 0.5) * 0.04;

          // 1) Bold Jagged Pitch-Black Leading-Edge Ink Contour (iconic bottom rim of brave_Vp3wlwRFqr.jpg!)
          float leadEdgeInk = smoothstep(0.015, 0.045, wy) * (1.0 - smoothstep(0.065, 0.115, wy)) * touchFade;

          // 2) Bold Jagged Pitch-Black Radial Energy Veins sweeping up the dome (6 jagged ink lightning ribs!)
          float veinWarp = (texture2D(uNoise, vec2(vUv.x * 8.0, vUv.y * 4.2 - uTime * 3.0)).r - 0.5) * 0.24
                         + (texture2D(uNoise, vec2(vUv.x * 18.0, vUv.y * 8.5 - uTime * 5.2)).g - 0.5) * 0.11;
          float veinPhase = abs(fract(vUv.x * 6.0 + veinWarp) - 0.5) * 2.0;
          float veinThick = 0.065 + (1.0 - vUv.y) * 0.035;
          float jaggedVeins = (1.0 - smoothstep(veinThick * 0.45, veinThick, veinPhase))
                            * smoothstep(0.03, 0.14, vUv.y) * (1.0 - smoothstep(0.76, 0.98, vUv.y)) * touchFade;

          // 3) Ultra-fine AA hairline pitch-black speed lines layered over the fiery streaks
          float slZone = smoothstep(0.18, 0.30, vUv.y) * (1.0 - smoothstep(0.76, 0.98, vUv.y));
          float fineBlack = aaFineSpeedLines(vUv, 82.0, 2.8, 0.080, 0.58) * slZone * touchFade;

          float allInk = clamp(max(max(leadEdgeInk * 0.95, jaggedVeins * 0.92), fineBlack * 0.85), 0.0, 1.0);

          // 4) Luminous Streaky Fire Curtain Body (deep crimson outer -> blazing orange mid -> hot gold-white vertical flares!)
          float bodyFade = smoothstep(0.03, 0.12, wy) * (1.0 - smoothstep(0.56, 0.98, wy + (st3 - 0.5) * 0.22));
          float bodyMask = smoothstep(0.24 + groundErode * 0.55, 0.48 + groundErode * 0.55, vertStreaks + (1.0 - wy) * 0.28 + rim * 0.18) * bodyFade;

          float totalMask = max(bodyMask * 0.88, allInk * 0.96);
          if (totalMask < 0.04) discard;

          // Fire-palette equivalent of brave_Vp3wlwRFqr.jpg's indigo -> violet -> blazing white-magenta!
          vec3 deepEmber = vec3(0.28, 0.015, 0.025);
          vec3 richCrimson = uDeepColor * 1.35;
          vec3 blazingOrange = uFlameColor * 1.28;
          vec3 hotSolarCore = mix(uCoreColor, vec3(1.0, 0.98, 0.90), 0.52) * 1.22;

          // Upper/mid vertical plasma flare intensity (brightest in glowing vertical streaks!)
          float flareHot = clamp(pow(vertStreaks, 1.45) * 1.35 * smoothstep(0.10, 0.42, wy) + rim * 0.25, 0.0, 1.0);
          vec3 col = mix(deepEmber, richCrimson, smoothstep(0.08, 0.34, vertStreaks + wy * 0.35));
          col = mix(col, blazingOrange, smoothstep(0.36, 0.62, vertStreaks + flareHot * 0.42));
          col = mix(col, hotSolarCore, smoothstep(0.66, 0.88, flareHot + pow(st1 * st2, 0.8) * 0.55));

          // Crackling white-gold plasma lightning threads dancing beside the jagged ink veins!
          float boltEdge = smoothstep(veinThick * 0.9, veinThick * 2.1, veinPhase) * (1.0 - smoothstep(veinThick * 2.1, veinThick * 3.4, veinPhase));
          float boltSpark = boltEdge * smoothstep(0.55, 0.82, st2) * smoothstep(0.08, 0.25, vUv.y) * touchFade;
          col += hotSolarCore * boltSpark * 0.85;

          // Carve crisp pitch-black ink contour, jagged veins & hairline speed lines directly into the flame dome!
          vec3 inkBlack = vec3(0.012, 0.006, 0.016);
          col = mix(col * (0.94 + 0.18 * uGlow), inkBlack, clamp(allInk * 0.97, 0.0, 1.0));

          float alpha = clamp(totalMask * faceMult, 0.0, 0.95) * uAlpha;
          gl_FragColor = vec4(col, alpha);
        }
      `}));this._shaderMaterials.push(r),this.machCone=new t.Mesh(n,r),this.machCone.renderOrder=9,this.swordGroup.add(this.machCone);let i=[];for(let e=0;e<=26;e++){let n=e/26,r=1.6+n**.5*40.8,a=-1.6+n**1.88*23;i.push(new t.Vector2(r,a))}let a=this._trackGeo(new t.LatheGeometry(i,48)),o=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,blending:t.NormalBlending,side:t.FrontSide,extensions:{derivatives:!0},uniforms:{uNoise:{value:this._texNoise},uTime:{value:0},uAlpha:{value:0},uImpactProg:{value:0},uCoreColor:{value:this._colCore.clone()},uFlameColor:{value:this._colFlame.clone()},uDeepColor:{value:this._colDeep.clone()}},vertexShader:`
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying float vGroundSquash;
        uniform float uTime;
        void main() {
          vUv = uv;
          vec3 p = position;
          float wave = sin(uv.x * 18.849 - uTime * 11.0) * 0.50;
          p.xz *= 1.0 + wave * 0.020 * uv.y;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          float under = max(0.0, 0.50 - wp.y);
          vGroundSquash = clamp(under * 0.16, 0.0, 1.0);
          if (wp.y < 0.50) {
            float radLen = max(length(wp.xz), 0.001);
            wp.xz += (wp.xz / radLen) * under * 1.35;
            float lipCurl = 0.5 + 0.5 * cos(uv.x * 12.566 - uTime * 8.0);
            wp.y = 0.50 + pow(clamp(under * 0.18, 0.0, 1.0), 1.3) * (2.6 + lipCurl * 2.4) * smoothstep(0.15, 0.75, uv.y);
          }
          vNormal = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying float vGroundSquash;
        uniform sampler2D uNoise;
        uniform float uTime;
        uniform float uAlpha;
        uniform float uImpactProg;
        uniform vec3 uCoreColor;
        uniform vec3 uFlameColor;
        uniform vec3 uDeepColor;

        void main() {
          if (uAlpha < 0.01) discard;
          float ndv = abs(dot(normalize(vNormal), normalize(vViewDir)));
          float flank = pow(1.0 - ndv, 1.35) * smoothstep(0.04, 0.42, ndv) * 1.65;

          float st1 = texture2D(uNoise, vec2(vUv.x * 14.0 + 0.17, vUv.y * 0.65 - uTime * 3.6)).r;
          float st2 = texture2D(uNoise, vec2(vUv.x * 24.0 - 0.23, vUv.y * 1.2 - uTime * 5.0)).g;
          float streaks = st1 * 0.6 + st2 * 0.4;
          float groundErode = uImpactProg * 0.58 + vGroundSquash * 0.28;

          float band = smoothstep(0.06, 0.22, vUv.y) * (1.0 - smoothstep(0.48, 0.96, vUv.y + (st1 - 0.5) * 0.26));
          float glowVeil = smoothstep(0.36 + groundErode * 0.45, 0.64 + groundErode * 0.45, streaks + flank * 0.35) * band;
          if (glowVeil < 0.04) discard;

          vec3 col = mix(uDeepColor * 1.15, uFlameColor * 1.22, smoothstep(0.35, 0.72, streaks));
          col = mix(col, uCoreColor * 1.08, smoothstep(0.74, 0.94, streaks) * 0.65);
          gl_FragColor = vec4(col, glowVeil * (0.34 + flank * 0.36) * uAlpha);
        }
      `}));this._shaderMaterials.push(o),this.outerBowShock=new t.Mesh(a,o),this.outerBowShock.renderOrder=10,this.swordGroup.add(this.outerBowShock)}_buildLayer9_ShockwaveRings(){let e=()=>{let e=this._trackGeo(new t.RingGeometry(.68,1,56,1));e.rotateX(-Math.PI/2);let n=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uNoise:{value:this._texNoise},uAlpha:{value:0},uTime:{value:0},uCoreColor:{value:this._colCore.clone()},uFlameColor:{value:this._colFlame.clone()}},vertexShader:`varying vec3 vPos; void main(){ vPos=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,fragmentShader:`
          varying vec3 vPos;
          uniform sampler2D uNoise;
          uniform float uAlpha;
          uniform float uTime;
          uniform vec3 uCoreColor;
          uniform vec3 uFlameColor;
          void main() {
            float r = length(vPos.xz);
            float t = clamp((r - 0.68) / 0.32, 0.0, 1.0);
            vec2 dir = vPos.xz / max(r, 0.001);
            float n1 = texture2D(uNoise, dir * 1.15 + vec2(uTime * 0.22, -uTime * 0.16)).r;
            float n2 = texture2D(uNoise, dir * 2.6 - vec2(uTime * 0.42)).g;
            float radialPerturb = clamp(t + (n1 - 0.5) * 0.26, 0.0, 1.0);
            float sharpFront = smoothstep(0.08, 0.72, radialPerturb) * (1.0 - smoothstep(0.78, 1.0, radialPerturb));
            float tornTrail = smoothstep(0.24, 0.84, n2 + radialPerturb * 0.38);
            vec3 col = mix(uFlameColor, uCoreColor, pow(radialPerturb, 1.8) * 0.75);
            gl_FragColor = vec4(col * 0.92, sharpFront * tornTrail * uAlpha);
          }
        `}));this._shaderMaterials.push(n);let r=new t.Mesh(e,n);return r.position.y=.18,r.renderOrder=4,this.root.add(r),r};this.shockRing1A=e(),this.shockRing1B=e(),this.shockRing2A=e(),this.shockRing2B=e()}_updateShockRing(e,t,n,r,i,a,o){let s=this.time-t;if(s<0||s>n){e.visible=!1;return}let c=s/n,l=2.4+this._easeOutExpo(c)*r*o,u=(1-this._smoothstep(.12,1,c))*i*a;e.visible=u>.01,e.scale.set(l,1,l),e.material.uniforms.uAlpha.value=u,e.material.uniforms.uTime.value=this.time}_buildLayer10_GroundFissures(){this.fissureGroup=new t.Group,this.root.add(this.fissureGroup);let e=this._trackGeo(new t.PlaneGeometry(124,124));e.rotateX(-Math.PI/2);let n=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,blending:t.NormalBlending,uniforms:{uNoise:{value:this._texNoise},uTime:{value:0},uSpread:{value:0},uHeat:{value:0},uCoolProg:{value:0},uDissolve:{value:0},uGlow:{value:1},uCoreColor:{value:this._colCore.clone()},uFlameColor:{value:this._colFlame.clone()},uDeepColor:{value:this._colDeep.clone()}},vertexShader:`
        varying vec2 vUv;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying vec3 vWorldPos;
        uniform sampler2D uNoise;
        uniform float uTime;
        uniform float uSpread;
        uniform float uHeat;
        uniform float uCoolProg;
        uniform float uDissolve;
        uniform float uGlow;
        uniform vec3 uCoreColor;
        uniform vec3 uFlameColor;
        uniform vec3 uDeepColor;

        vec2 hash22(vec2 p) {
          p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
          return fract(sin(p) * 43758.5453);
        }

        // True Voronoi edge distance (returns distance to nearest tectonic fracture border!)
        float voronoiEdge(vec2 x) {
          vec2 n = floor(x);
          vec2 f = fract(x);
          vec2 mg, mr;
          float md = 8.0;
          for (int j = -1; j <= 1; j++) {
            for (int i = -1; i <= 1; i++) {
              vec2 g = vec2(float(i), float(j));
              vec2 o = hash22(n + g);
              vec2 r = g + (0.15 + 0.70 * o) - f;
              float d = dot(r, r);
              if (d < md) { md = d; mr = r; mg = g; }
            }
          }
          md = 8.0;
          for (int j = -1; j <= 1; j++) {
            for (int i = -1; i <= 1; i++) {
              vec2 g = mg + vec2(float(i), float(j));
              vec2 o = hash22(n + g);
              vec2 r = g + (0.15 + 0.70 * o) - f;
              if (dot(mr - r, mr - r) > 0.0001) {
                md = min(md, dot(0.5 * (mr + r), normalize(r - mr)));
              }
            }
          }
          return md;
        }

        // Evaluates multi-tier fracture mask at a given world-plane coord (for parallax layers!)
        void evalCracks(vec2 p, float spread, out float primaryCanyon, out float secondaryVein, out float microWeb) {
          float r = length(p);
          float ang = atan(p.y, p.x);
          vec2 warp = (texture2D(uNoise, p * 0.65 + 0.5).rg - 0.5) * 0.28;
          vec2 wp = p + warp;

          // Tier 1: Wide dramatic radial tectonic rifts + coarse Voronoi plates
          float radSpokes = abs(sin((ang + warp.x * 1.45) * 4.5));
          float v1 = voronoiEdge(wp * 4.2);
          float radialCut = 1.0 - smoothstep(0.0, 0.145 * (1.0 - r * 0.42), radSpokes);
          float voroCut1 = 1.0 - smoothstep(0.0, 0.095 * (1.0 - r * 0.35), v1);
          float fade1 = 1.0 - smoothstep(spread * 0.35, spread * 0.96, r);
          primaryCanyon = clamp(max(radialCut * 0.95, voroCut1 * 0.92) * fade1, 0.0, 1.0);

          // Tier 2: Branching secondary Voronoi magma veins
          float v2 = voronoiEdge(wp * 9.5 + vec2(3.7, 1.9));
          float fade2 = 1.0 - smoothstep(spread * 0.42, spread * 1.0, r);
          secondaryVein = (1.0 - smoothstep(0.0, 0.072, v2)) * fade2;

          // Tier 3: Fine glowing spiderweb micro-fractures near center & mid zones
          float v3 = voronoiEdge(wp * 18.0 + vec2(-2.4, 5.1));
          float fade3 = 1.0 - smoothstep(spread * 0.25, spread * 0.82, r);
          microWeb = (1.0 - smoothstep(0.0, 0.052, v3)) * fade3;
        }

        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > uSpread + 0.08 || uHeat <= 0.005) discard;

          // Compute camera view parallax offset on XZ ground plane for genuine 3D abyssal canyon depth!
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec2 parDir = V.xz / max(V.y, 0.28);

          float c1, c2, c3;
          evalCracks(p, uSpread, c1, c2, c3);

          // Optimized single-tier parallax sampling for Tier 1 abyssal canyons (55% faster GPU fragment cost, identical 3D depth!)
          vec2 p1 = p - parDir * 0.022;
          vec2 p2 = p - parDir * 0.048;
          vec2 w1 = (texture2D(uNoise, p1 * 0.65 + 0.5).rg - 0.5) * 0.28;
          vec2 w2 = (texture2D(uNoise, p2 * 0.65 + 0.5).rg - 0.5) * 0.28;
          float f1 = 1.0 - smoothstep(uSpread * 0.35, uSpread * 0.96, length(p1));
          float f2 = 1.0 - smoothstep(uSpread * 0.35, uSpread * 0.96, length(p2));
          float d1a = (1.0 - smoothstep(0.0, 0.095, voronoiEdge((p1 + w1) * 4.2))) * f1;
          float d2a = (1.0 - smoothstep(0.0, 0.095, voronoiEdge((p2 + w2) * 4.2))) * f2;

          // Scorched basalt outer crack lip (dark charred crater rim framing every fissure!)
          float lip1 = smoothstep(0.02, 0.26, c1) * (1.0 - smoothstep(0.45, 0.85, c1));
          float lip2 = smoothstep(0.04, 0.30, c2) * (1.0 - smoothstep(0.55, 0.90, c2));
          float scorchField = exp(-r * r * 3.8) * (1.0 - smoothstep(uSpread * 0.35, uSpread * 0.98, r));

          // Flowing incandescent magma texture inside the recessed cracks
          float flow1 = texture2D(uNoise, p * 2.4 + vec2(uTime * 0.14, -uTime * 0.18)).r;
          float flow2 = texture2D(uNoise, p * 5.2 - vec2(uTime * 0.22, uTime * 0.16)).g;
          float magmaFlow = flow1 * 0.60 + flow2 * 0.45;

          // Faint burned concentric arcane impact ring etched into the shattered earth!
          float ang = atan(p.y, p.x);
          float runeRing1 = smoothstep(0.028, 0.0, abs(r - uSpread * 0.46)) * smoothstep(0.32, 0.65, sin(ang * 16.0 + flow1 * 2.2));
          float runeRing2 = smoothstep(0.018, 0.0, abs(r - uSpread * 0.72)) * smoothstep(0.42, 0.75, cos(ang * 24.0 - flow2 * 2.0));
          float arcaneBurn = (runeRing1 * 0.85 + runeRing2 * 0.65) * (1.0 - uCoolProg * 0.45);

          // Combine recessed parallax lava depth + surface cracks + molten crater center
          float abyssFloor = clamp(d2a * 0.95 + d1a * 0.55, 0.0, 1.0);
          float lavaMask = clamp(max(max(c1, c2 * 0.85), max(c3 * 0.68, arcaneBurn * 0.75)), 0.0, 1.0);
          float craterCore = exp(-r * r * 11.0) * (0.72 + 0.35 * magmaFlow) * (1.0 - uCoolProg * 0.72);
          float hotGlow = clamp(lavaMask + craterCore * 0.88, 0.0, 1.0);

          // Procedural noise texture dissolve at finale end (erodes cracks cleanly from edges inward with glowing ember rim!)
          float dissolveNoise = magmaFlow * 0.72 + (1.0 - clamp(r / max(uSpread, 0.05), 0.0, 1.0)) * 0.36;
          float dCut = uDissolve * 1.18 - 0.08;
          float dissolveMask = 1.0 - smoothstep(dCut, dCut + 0.14, dissolveNoise);
          float keepMask = smoothstep(dCut, dCut + 0.14, dissolveNoise);
          if (keepMask < 0.02 || uDissolve > 0.99) discard;

          // Total visible footprint (charred basalt halo + glowing canyons)
          float charAlpha = clamp((scorchField * 0.62 + lip1 * 0.82 + lip2 * 0.48), 0.0, 0.88);
          float finalAlpha = clamp(max(charAlpha * (0.65 + 0.35 * uHeat), hotGlow * clamp(uHeat * 1.25, 0.0, 1.0)), 0.0, 0.98) * keepMask;
          if (finalAlpha < 0.02) discard;

          // Cooling crust transition (uCoolProg: 0 = blazing incandescent white-gold, 1 = rich glowing molten crimson-gold!)
          vec3 basaltBlack = vec3(0.024, 0.012, 0.018);
          vec3 deepCrimson = uDeepColor * 1.48;
          vec3 moltenOrange = uFlameColor * 1.38;
          vec3 whiteGold = mix(uFlameColor * 1.25, mix(uCoreColor, vec3(1.0, 0.96, 0.84), 0.45) * 1.32, 1.0 - uCoolProg * 0.55);

          // Charred obsidian rim -> deep crimson canyon walls -> blazing orange magma -> recessed incandescent abyss!
          vec3 col = basaltBlack;
          float wallHeat = clamp(hotGlow * (0.76 + 0.44 * magmaFlow), 0.0, 1.0);
          col = mix(col, deepCrimson, smoothstep(0.10, 0.38, wallHeat));
          col = mix(col, moltenOrange, smoothstep(0.36, 0.68, wallHeat + d1a * 0.28));
          // Prevent flat craterCore washout during cooling by modulating caldera center with magmaFlow crust!
          float crustBreak = mix(1.0, smoothstep(0.28, 0.76, magmaFlow), uCoolProg * 0.85);
          col = mix(col, whiteGold, smoothstep(0.66, 0.94, wallHeat * 0.72 + abyssFloor * 0.52 * magmaFlow + craterCore * 0.48 * crustBreak));

          // Warm glowing ember rim right along the dissolving texture boundary
          float dissolveRim = (1.0 - smoothstep(0.0, 0.16, dissolveNoise - dCut)) * smoothstep(0.05, 0.25, uDissolve);
          col = mix(col, uFlameColor * 1.35 + uCoreColor * 0.40, dissolveRim * 0.80);

          col *= (0.90 + 0.34 * uHeat * uGlow);
          gl_FragColor = vec4(col, finalAlpha);
        }
      `}));this._shaderMaterials.push(n),this.groundFissures=new t.Mesh(e,n),this.groundFissures.position.y=.06,this.groundFissures.renderOrder=3,this.fissureGroup.add(this.groundFissures);let r=this._trackGeo(new t.CylinderGeometry(.18,1.05,1.15,5,1));r.translate(0,.38,0);let i=r.attributes.position;for(let e=0;e<i.count;e++){let t=i.getX(e),n=i.getY(e),r=i.getZ(e),a=1+Math.sin(t*5.7+r*4.9)*.24;i.setXYZ(e,t*a,n,r*.52*a)}r.computeVertexNormals();let a=this._trackMat(new t.ShaderMaterial({transparent:!1,depthWrite:!0,depthTest:!0,uniforms:{uHeat:{value:1},uFlameColor:{value:this._colFlame.clone()},uDeepColor:{value:this._colDeep.clone()}},vertexShader:`
        varying vec3 vNormal;
        varying vec3 vLocalPos;
        void main() {
          vNormal = normalize(mat3(modelMatrix * instanceMatrix) * normal);
          vLocalPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        varying vec3 vNormal;
        varying vec3 vLocalPos;
        uniform float uHeat;
        uniform vec3 uFlameColor;
        uniform vec3 uDeepColor;
        void main() {
          // Jet-black charred basalt top + blazing molten magma underglow on underside & fractured edges!
          float underGlow = clamp(1.0 - smoothstep(-0.18, 0.10, vLocalPos.y), 0.0, 1.0);
          float rimGlow = clamp(1.0 - abs(vNormal.y), 0.0, 1.0) * 0.65;
          vec3 col = vec3(0.036, 0.018, 0.025);
          col += uDeepColor * (underGlow * 0.85 + rimGlow * 0.55) * uHeat;
          col += uFlameColor * pow(underGlow, 1.8) * 0.95 * uHeat;
          gl_FragColor = vec4(col, 1.0);
        }
      `}));this._shaderMaterials.push(a),this.tectonicSlabCount=56,this.tectonicSlabInst=new t.InstancedMesh(r,a,this.tectonicSlabCount),this.tectonicSlabInst.renderOrder=2,this.fissureGroup.add(this.tectonicSlabInst),this.tectonicSlabData=[];let o=[.18,1.05,2.28,3.42,4.75,5.62];for(let e=0;e<this.tectonicSlabCount;e++){let e=this._rand()<.78,t=o[Math.floor(this._rand()*o.length)],n=e?t+(this._rand()-.5)*(.45+this._rand()*.55):this._rand()*Math.PI*2,r=9.5+this._rand()**1.35*42,i=this._rand(),a,s,c;i<.16?(a=3.6+this._rand()*2.8,s=2+this._rand()*1.8,c=3.2+this._rand()*2.6):i<.52?(a=1.6+this._rand()*1.8,s=.85+this._rand()*1.1,c=1.5+this._rand()*1.9):(a=.65+this._rand()*1.05,s=.42+this._rand()*.65,c=.65+this._rand()*1.15),this.tectonicSlabData.push({angle:n,dist:r,normDist:r/54,sx:a,sy:s,sz:c,yawJitter:(this._rand()-.5)*1.35,tiltMax:.18+this._rand()*.72,roll:(this._rand()-.5)*.85,popDelay:this._rand()*.14})}let s=this._trackGeo(new t.PlaneGeometry(1,1));s.translate(0,.5,0);let c=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uNoise:{value:this._texNoise},uTime:{value:0},uAlpha:{value:0},uCoreColor:{value:this._colCore.clone()},uFlameColor:{value:this._colFlame.clone()},uDeepColor:{value:this._colDeep.clone()}},vertexShader:`
        attribute float aPhase;
        varying vec2 vUv;
        varying float vPhase;
        void main() {
          vUv = uv;
          vPhase = aPhase;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying float vPhase;
        uniform sampler2D uNoise;
        uniform float uTime;
        uniform float uAlpha;
        uniform vec3 uCoreColor;
        uniform vec3 uFlameColor;
        uniform vec3 uDeepColor;
        void main() {
          if (uAlpha < 0.01) discard;
          float n1 = texture2D(uNoise, vec2(vUv.x * 2.2 + vPhase, vUv.y * 1.4 - uTime * 2.6)).r;
          float n2 = texture2D(uNoise, vec2(vUv.x * 4.5 - vPhase, vUv.y * 2.8 - uTime * 3.8)).g;
          float xShape = 1.0 - abs(vUv.x - 0.5) * 2.0;
          float taper = pow(max(xShape, 0.0), 1.35) * (1.0 - smoothstep(0.15, 1.0, vUv.y));
          float flame = smoothstep(0.28, 0.44, taper * (0.65 + n1 * 0.72 + n2 * 0.35));
          float baseFade = smoothstep(0.0, 0.14, vUv.y);
          float mask = flame * baseFade;
          if (mask < 0.04) discard;
          vec3 col = mix(uDeepColor * 1.25, uFlameColor * 1.18, smoothstep(0.15, 0.55, taper + n1 * 0.3));
          col = mix(col, uCoreColor * 1.12, smoothstep(0.58, 0.90, taper * (1.0 - vUv.y * 0.5)));
          gl_FragColor = vec4(col, mask * uAlpha * 0.78);
        }
      `}));this._shaderMaterials.push(c),this.fissureGeyserCount=44;let l=new Float32Array(this.fissureGeyserCount);this.fissureGeyserData=[];for(let e=0;e<this.fissureGeyserCount;e++){l[e]=this._rand()*10;let t=e%9/9*Math.PI*2+(this._rand()-.5)*.18,n=11.5+this._rand()*30;this.fissureGeyserData.push({angle:t,dist:n,normDist:n/46,width:1.8+this._rand()*2.4,height:4.5+this._rand()*7.5,speed:1.6+this._rand()*1.8,phase:this._rand()*Math.PI*2})}s.setAttribute(`aPhase`,new t.InstancedBufferAttribute(l,1)),this.fissureGeyserInst=new t.InstancedMesh(s,c,this.fissureGeyserCount),this.fissureGeyserInst.renderOrder=8,this.fissureGroup.add(this.fissureGeyserInst)}_buildLayer11_PrimaryImpactPillar(){this.impactGroup=new t.Group,this.root.add(this.impactGroup);let e=e=>{let n=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,uniforms:{uNoise:{value:this._texNoise},uTime:{value:0},uAlpha:{value:0},uTurb:{value:1},uGlow:{value:1},uCoreColor:{value:this._colCore.clone()},uFlameColor:{value:this._colFlame.clone()},uDeepColor:{value:this._colDeep.clone()}},vertexShader:`
          varying vec3 vNormal;
          varying vec3 vViewDir;
          varying vec2 vUv;
          varying float vDisp;
          uniform float uTime;
          uniform float uTurb;
          ${this._glslVertexNoiseChunk()}
          void main() {
            vUv = uv;
            float n = fbm2(position * 0.48 * uTurb + vec3(0.0, -uTime * 3.4, 0.0));
            vDisp = n;
            vec3 displaced = position + normal * (n - 0.46) * 1.15 * uTurb;
            vec4 wp = modelMatrix * vec4(displaced, 1.0);
            vNormal = normalize(mat3(modelMatrix) * normal);
            vViewDir = normalize(cameraPosition - wp.xyz);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,fragmentShader:`
          varying vec3 vNormal;
          varying vec3 vViewDir;
          varying vec2 vUv;
          varying float vDisp;
          uniform sampler2D uNoise;
          uniform float uTime;
          uniform float uAlpha;
          uniform float uGlow;
          uniform vec3 uCoreColor;
          uniform vec3 uFlameColor;
          uniform vec3 uDeepColor;
          void main() {
            float detail = texture2D(uNoise, vec2(vUv.x * 3.0, vUv.y * 1.8 - uTime * 0.85)).g;
            float topTaper = smoothstep(1.0, 0.30, vUv.y);
            float baseTaper = smoothstep(0.0, 0.14, vUv.y);
            float silhouetteCut = smoothstep(0.24, 0.56, (detail * 0.78 + vDisp * 0.40) * topTaper * baseTaper);
            if (silhouetteCut < 0.04) discard;

            vec3 N = normalize(vNormal);
            vec3 V = normalize(vViewDir);
            float fresnel = pow(1.0 - abs(dot(N, V)), 1.9);

            float heat = clamp(detail * 1.1 + vDisp * 0.35 - fresnel * 0.38, 0.0, 1.0);
            vec3 col = mix(vec3(0.14, 0.02, 0.03), uDeepColor * 1.25, smoothstep(0.12, 0.42, heat));
            col = mix(col, uFlameColor * 1.08, smoothstep(0.40, 0.68, heat));
            col = mix(col, uCoreColor, smoothstep(0.72, 0.96, heat));
            col += uFlameColor * fresnel * 0.50 * uGlow;

            gl_FragColor = vec4(col * (0.86 + 0.16 * uGlow), silhouetteCut * uAlpha * ${e?`0.66`:`0.72`});
          }
        `}));return this._shaderMaterials.push(n),n};this.impactDomeMat=e(!1),this.impactPillarMat=e(!0);let n=this._trackGeo(new t.CylinderGeometry(11.5,5.2,6.2,32,8,!0));n.translate(0,3.1,0),this.impactDome=new t.Mesh(n,this.impactDomeMat),this.impactDome.renderOrder=7,this.impactGroup.add(this.impactDome);let r=this._trackGeo(new t.CylinderGeometry(4.2,6.4,17.5,24,12,!0));r.translate(0,8.75,0),this.impactPillar=new t.Mesh(r,this.impactPillarMat),this.impactPillar.renderOrder=6.5,this.impactGroup.add(this.impactPillar)}_buildLayer12_BallisticDebris(){this.debrisCount=84;let e=this._trackGeo(new t.DodecahedronGeometry(.58,0)),n=this._trackMat(new t.MeshStandardMaterial({color:2233880,emissive:0xff5a12,emissiveIntensity:1.05,roughness:.82,metalness:.15}));this.debrisInst=new t.InstancedMesh(e,n,this.debrisCount),this.debrisInst.renderOrder=10,this.root.add(this.debrisInst),this.debrisData=[];let r=[.35,1.45,2.75,4.1,5.3];for(let e=0;e<this.debrisCount;e++){let t=e<44?1:2,n=this._rand()<.72,i=r[Math.floor(this._rand()*r.length)],a=n?i+(this._rand()-.5)*.75:this._rand()*Math.PI*2,o=(t===1?2.5:5.5)+this._rand()**1.2*(t===1?10.5:14),s=this._rand(),c,l,u,d;s<.16?(c=1.45+this._rand()*1.25,l=.58+this._rand()*.25,u=3.5,d=1.25):s<.5?(c=.65+this._rand()*.65,l=.85+this._rand()*.35,u=7.5,d=1):(c=.22+this._rand()*.34,l=1.1+this._rand()*.55,u=13.5,d=.85);let f=(t===1?10+this._rand()*19:14+this._rand()*24)*l,p=(t===1?12+this._rand()*20:22+this._rand()*36)*l,m=t===1?this._rand()**1.6*.65:this._rand()**1.8*.35;this.debrisData.push({wave:t,delay:m,spawnX:Math.cos(a)*o,spawnZ:Math.sin(a)*o,vx:Math.cos(a)*f,vy:p,vz:Math.sin(a)*f,sx:c*(.65+this._rand()*.75),sy:c*(.45+this._rand()*.65),sz:c*(.65+this._rand()*.75),rx:(this._rand()-.5)*u,ry:(this._rand()-.5)*u,rz:(this._rand()-.5)*u,gravMult:d,life:1.7+this._rand()*1.9})}}_buildLayer13_SwordFractureShards(){this.shardCount=68;let e=this._trackGeo(new t.ConeGeometry(.36,2.8,4,1)),n=this._trackMat(new t.MeshBasicMaterial({color:0xffe08a,transparent:!0,opacity:.92,blending:t.AdditiveBlending,depthWrite:!1}));this.shardInst=new t.InstancedMesh(e,n,this.shardCount),this.shardInst.renderOrder=11,this.root.add(this.shardInst),this.shardData=[];for(let e=0;e<this.shardCount;e++){let e=1.5+this._rand()*22,n=this._rand()*Math.PI*2,r=.6+this._rand()*3,i=16+this._rand()*26;this.shardData.push({startPos:new t.Vector3(Math.cos(n)*r,e,Math.sin(n)*r),vel:new t.Vector3(Math.cos(n)*i,12+this._rand()*26,Math.sin(n)*i),rotSpd:new t.Vector3((this._rand()-.5)*14,(this._rand()-.5)*14,(this._rand()-.5)*14),scale:.55+this._rand()*1.35,life:1.55+this._rand()*1.25})}}_buildLayer14_GiantEnergyFirePillar(){this.pillarFinaleGroup=new t.Group,this.root.add(this.pillarFinaleGroup);let e=this._trackGeo(new t.CylinderGeometry(2.1,3.2,68,28,18,!0));e.translate(0,34,0);let n=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,blending:t.NormalBlending,side:t.FrontSide,uniforms:{uNoise:{value:this._texNoise},uTime:{value:0},uAlpha:{value:0},uErode:{value:0},uTurb:{value:1},uGlow:{value:1},uCoreColor:{value:this._colCore.clone()},uFlameColor:{value:this._colFlame.clone()}},vertexShader:`
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        uniform float uTime;
        uniform float uTurb;
        void main() {
          vUv = uv;
          vec3 p = position;
          // Sinuous serpentine sway along vertical flame core (matches image_7429f7.png!)
          p.x += sin(uv.y * 9.0 - uTime * 9.5) * 0.72 * uTurb;
          p.z += cos(uv.y * 8.2 - uTime * 8.8) * 0.72 * uTurb;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vNormal = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        uniform sampler2D uNoise;
        uniform float uTime;
        uniform float uAlpha;
        uniform float uErode;
        uniform float uGlow;
        uniform vec3 uCoreColor;
        uniform vec3 uFlameColor;
        void main() {
          float n1 = texture2D(uNoise, vec2(vUv.x * 2.4 + vUv.y * 0.15, vUv.y * 1.4 - uTime * 1.75)).r;
          float n2 = texture2D(uNoise, vec2(vUv.x * 5.0 - vUv.y * 0.12, vUv.y * 2.8 - uTime * 2.5)).g;
          float ndv = max(dot(normalize(vNormal), normalize(vViewDir)), 0.0);
          // Pure noise-dominated silhouette (ndv weight 0.26 -> dissolves cleanly with zero neon-stick residue!)
          float coreShape = ndv * 0.26 + n1 * 0.62 + n2 * 0.36;
          float cut = 0.42 + uErode * 0.96;
          float celMask = smoothstep(cut, cut + 0.06, coreShape);
          float baseSoft = smoothstep(0.0, 0.045, vUv.y);
          float topFade = 1.0 - smoothstep(0.86, 1.0, vUv.y);
          if (celMask < 0.04 || uAlpha < 0.01) discard;

          vec3 col = mix(uFlameColor * 1.15, uCoreColor * 1.08, smoothstep(cut, cut + 0.20, coreShape));
          gl_FragColor = vec4(col * (0.94 + 0.14 * uGlow), celMask * baseSoft * topFade * uAlpha * 0.94);
        }
      `}));this._shaderMaterials.push(n),this.finaleInnerBeam=new t.Mesh(e,n),this.finaleInnerBeam.renderOrder=8,this.pillarFinaleGroup.add(this.finaleInnerBeam);let r=this._trackGeo(new t.CylinderGeometry(5.8,8.8,68,40,22,!0));r.translate(0,34,0);let i=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,side:t.FrontSide,uniforms:{uNoise:{value:this._texNoise},uTime:{value:0},uAlpha:{value:0},uErode:{value:0},uTurb:{value:1},uGlow:{value:1},uCoreColor:{value:this._colCore.clone()},uFlameColor:{value:this._colFlame.clone()},uDeepColor:{value:this._colDeep.clone()}},vertexShader:`
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        uniform float uTime;
        uniform float uTurb;
        void main() {
          vUv = uv;
          vec3 p = position;
          float swell = sin(uv.y * 8.0 - uTime * 11.0) * 0.42 + cos(uv.x * 18.84 - uTime * 7.5) * 0.28;
          p.xz *= 1.0 + swell * 0.055 * uTurb;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vNormal = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        uniform sampler2D uNoise;
        uniform float uTime;
        uniform float uAlpha;
        uniform float uErode;
        uniform float uGlow;
        uniform vec3 uCoreColor;
        uniform vec3 uFlameColor;
        uniform vec3 uDeepColor;
        void main() {
          vec2 flowA = vec2(vUv.x * 2.5 + vUv.y * 0.20, vUv.y * 1.45 - uTime * 1.35);
          vec2 flowB = vec2(vUv.x * 4.8 - vUv.y * 0.16, vUv.y * 2.7 - uTime * 2.15);
          float n1 = texture2D(uNoise, flowA).r;
          float n2 = texture2D(uNoise, flowB).g;
          float ridge = texture2D(uNoise, flowB * 1.3).b;
          float flameVal = n1 * 0.58 + n2 * 0.48;

          float cut = 0.14 + uErode * 0.96;
          float mask = smoothstep(cut, cut + 0.11, flameVal);
          float baseSoft = smoothstep(0.0, 0.04, vUv.y);
          float topFade = 1.0 - smoothstep(0.84, 1.0, vUv.y);
          if (mask < 0.03 || uAlpha < 0.01) discard;

          vec3 N = normalize(vNormal);
          vec3 V = normalize(vViewDir);
          float ndv = max(dot(N, V), 0.0);
          float fresnel = pow(1.0 - ndv, 2.1);

          // Sharp 3-band Toon cel contrast (Ref 2) + warm ember dissolve (ZERO black blotches!)
          vec3 plumShadow = vec3(0.18, 0.015, 0.13);
          vec3 darkPocket = mix(plumShadow, uDeepColor * 1.25, smoothstep(0.15, 0.55, uErode));
          vec3 col = mix(darkPocket, uDeepColor * 1.38, smoothstep(0.27, 0.32, flameVal));
          col = mix(col, uFlameColor * 1.18, smoothstep(0.43, 0.48, flameVal));
          col = mix(col, uCoreColor * 1.08, smoothstep(0.70, 0.75, flameVal));

          // Bright incandescent ember rim along dissolving edges
          float dissolveRim = (1.0 - smoothstep(0.0, 0.14, flameVal - cut)) * smoothstep(0.12, 0.35, uErode);
          col = mix(col, uFlameColor * 1.25 + uCoreColor * 0.45, dissolveRim * 0.85);

          // Vivid orange outer rim + crisp electric violet-white lightning streaks on silhouette (matches Reference 2!)
          col += uFlameColor * fresnel * 0.90 * uGlow;
          float sparkEdge = smoothstep(0.80, 0.95, ridge) * pow(fresnel, 1.4);
          col += vec3(0.78, 0.88, 1.35) * sparkEdge * 1.05 * uGlow;

          gl_FragColor = vec4(col * (0.90 + 0.16 * uGlow), mask * baseSoft * topFade * uAlpha * 0.90);
        }
      `}));this._shaderMaterials.push(i),this.finaleOuterColumn=new t.Mesh(r,i),this.finaleOuterColumn.renderOrder=7,this.pillarFinaleGroup.add(this.finaleOuterColumn);let a=[],o=[],s=[],c=Math.PI*1.38;for(let e=0;e<=44;e++){let t=e/44,n=t*c,r=.5*Math.sin(t*Math.PI)**.65,i=(t-.5)*.52,s=Math.cos(n),l=Math.sin(n);a.push(s,i-r,l),o.push(t,0),a.push(s,i+r,l),o.push(t,1)}for(let e=0;e<44;e++){let t=e*2;s.push(t,t+1,t+3,t,t+3,t+2)}let l=this._trackGeo(new t.BufferGeometry);l.setAttribute(`position`,new t.Float32BufferAttribute(a,3)),l.setAttribute(`uv`,new t.Float32BufferAttribute(o,2)),l.setIndex(s),this.ribbonConfigs=[{r:17.2,h:5.2,y:46.5,speed:2.2,tiltX:.11,tiltZ:.08,warm:.55},{r:14.5,h:2.4,y:34.5,speed:3.1,tiltX:-.08,tiltZ:.09,warm:.65},{r:12.8,h:2.2,y:22,speed:3.6,tiltX:.07,tiltZ:-.08,warm:.18},{r:14.4,h:2.6,y:11.5,speed:3.3,tiltX:-.05,tiltZ:.07,warm:.24}];let u=new Float32Array(this.ribbonConfigs.map(e=>e.warm));l.setAttribute(`aWarm`,new t.InstancedBufferAttribute(u,1));let d=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,side:t.DoubleSide,uniforms:{uNoise:{value:this._texNoise},uTime:{value:0},uAlpha:{value:0},uShrink:{value:0},uCoreColor:{value:this._colCore.clone()},uFlameColor:{value:this._colFlame.clone()}},vertexShader:`
        attribute float aWarm;
        varying vec2 vUv;
        varying float vWarm;
        void main() {
          vUv = uv;
          vWarm = aWarm;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying float vWarm;
        uniform sampler2D uNoise;
        uniform float uTime;
        uniform float uAlpha;
        uniform float uShrink;
        uniform vec3 uCoreColor;
        uniform vec3 uFlameColor;
        void main() {
          float n = texture2D(uNoise, vec2(vUv.x * 3.5 - uTime * 0.9, vUv.y * 1.5)).g;
          float endMask = smoothstep(uShrink * 0.46, uShrink * 0.46 + 0.10, vUv.x)
                        * (1.0 - smoothstep(1.0 - uShrink * 0.46 - 0.10, 1.0 - uShrink * 0.46, vUv.x));
          float edgeCut = smoothstep(0.14, 0.24, sin(vUv.y * 3.14159265) + (n - 0.5) * 0.32);
          float mask = endMask * edgeCut;
          if (mask < 0.05 || uAlpha < 0.01) discard;

          vec3 baseWhite = vec3(0.86, 0.84, 0.88);
          vec3 warmLit = mix(uCoreColor, uFlameColor, 0.35);
          vec3 col = mix(baseWhite, warmLit, clamp(vWarm + (1.0 - vUv.y) * 0.55, 0.0, 1.0));
          gl_FragColor = vec4(col, mask * uAlpha * 0.86);
        }
      `}));this._shaderMaterials.push(d),this.vortexRibbonInst=new t.InstancedMesh(l,d,this.ribbonConfigs.length),this.vortexRibbonInst.renderOrder=11,this.pillarFinaleGroup.add(this.vortexRibbonInst);let f=this._trackGeo(new t.CylinderGeometry(9.5,11.2,2,44,2,!0));f.translate(0,1,0);let p=f.attributes.position;for(let e=0;e<p.count;e++){let t=p.getX(e),n=p.getY(e),r=p.getZ(e);if(n>1.2){let i=Math.atan2(r,t),a=Math.sin(i*11)*.28+Math.cos(i*19+1.2)*.18;p.setY(e,n+a)}}f.computeVertexNormals();let m=this._trackMat(new t.ShaderMaterial({transparent:!1,depthWrite:!0,depthTest:!0,side:t.DoubleSide,uniforms:{uFlameColor:{value:this._colFlame.clone()},uDeepColor:{value:this._colDeep.clone()}},vertexShader:`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        uniform vec3 uFlameColor;
        uniform vec3 uDeepColor;
        void main() {
          // Jet-black obsidian silhouette with razor-thin magma glow strictly at ground contact
          float groundSeam = pow(1.0 - smoothstep(0.0, 0.14, vUv.y), 2.5);
          vec3 col = vec3(0.032, 0.014, 0.020) + uDeepColor * groundSeam * 0.55 + uFlameColor * pow(groundSeam, 2.2) * 0.50;
          gl_FragColor = vec4(col, 1.0);
        }
      `}));this._shaderMaterials.push(m),this.baseCraterWall=new t.Mesh(f,m),this.baseCraterWall.renderOrder=2,this.pillarFinaleGroup.add(this.baseCraterWall),this.crownSpikeCount=48;let h=this._trackGeo(new t.ConeGeometry(1.75,6.2,4,1));h.translate(0,2.6,0);let g=this._trackMat(new t.ShaderMaterial({transparent:!1,depthWrite:!0,depthTest:!0,uniforms:{uFlameColor:{value:this._colFlame.clone()},uDeepColor:{value:this._colDeep.clone()}},vertexShader:`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        uniform vec3 uFlameColor;
        uniform vec3 uDeepColor;
        void main() {
          float baseGlow = pow(1.0 - smoothstep(0.0, 0.14, vUv.y), 2.6);
          vec3 col = vec3(0.032, 0.014, 0.020) + uDeepColor * baseGlow * 0.52 + uFlameColor * pow(baseGlow, 2.4) * 0.45;
          gl_FragColor = vec4(col, 1.0);
        }
      `}));this._shaderMaterials.push(g),this.crownSpikeInst=new t.InstancedMesh(h,g,this.crownSpikeCount),this.crownSpikeInst.renderOrder=2,this.pillarFinaleGroup.add(this.crownSpikeInst),this.crownSpikeData=[];for(let e=0;e<this.crownSpikeCount;e++){let t=e>=26,n=t?22:26,r=(t?e-26:e)/n*Math.PI*2+(t?.14:0)+(this._rand()-.5)*.1;this.crownSpikeData.push({angle:r,radius:t?10.6+this._rand()*1.5:9.1+this._rand()*.9,tilt:t?.44+this._rand()*.34:.18+this._rand()*.28,sx:(t?.88:.78)+this._rand()*.68,sy:(t?.62:.88)+this._rand()*1.15})}let _=this._trackGeo(new t.TorusGeometry(8.8,2.2,14,48));_.rotateX(Math.PI/2);let v=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,blending:t.AdditiveBlending,uniforms:{uNoise:{value:this._texNoise},uTime:{value:0},uAlpha:{value:0},uErode:{value:0},uGlow:{value:1},uCoreColor:{value:this._colCore.clone()},uFlameColor:{value:this._colFlame.clone()},uDeepColor:{value:this._colDeep.clone()}},vertexShader:`
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        uniform float uTime;
        void main() {
          vUv = uv;
          vec3 p = position;
          p.y = max(0.05, p.y + 1.2 + sin(uv.x * 37.68 - uTime * 10.0) * 0.35);
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vNormal = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        uniform sampler2D uNoise;
        uniform float uTime;
        uniform float uAlpha;
        uniform float uErode;
        uniform float uGlow;
        uniform vec3 uCoreColor;
        uniform vec3 uFlameColor;
        uniform vec3 uDeepColor;
        void main() {
          float n = texture2D(uNoise, vec2(vUv.x * 5.0 - uTime * 0.7, vUv.y * 2.0 - uTime * 1.1)).g;
          float ndv = abs(dot(normalize(vNormal), normalize(vViewDir)));
          float cut = 0.22 + uErode * 0.80;
          float mask = smoothstep(cut, cut + 0.24, n * 0.8 + ndv * 0.35);
          if (mask < 0.02 || uAlpha < 0.01) discard;
          vec3 col = mix(uDeepColor, uFlameColor, smoothstep(0.15, 0.65, n));
          col = mix(col, uCoreColor, smoothstep(0.68, 0.95, n * ndv));
          gl_FragColor = vec4(col * (0.85 + 0.18 * uGlow), mask * uAlpha * 0.65);
        }
      `}));this._shaderMaterials.push(v),this.baseLavaCollar=new t.Mesh(_,v),this.baseLavaCollar.renderOrder=8,this.pillarFinaleGroup.add(this.baseLavaCollar),this.baseSmokeCount=26;let y=this._trackGeo(new t.PlaneGeometry(1,1)),b=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,side:t.DoubleSide,uniforms:{uNoise:{value:this._texNoise},uTime:{value:0},uAlpha:{value:0},uCloudColor:{value:this._colCloud.clone()},uDeepColor:{value:this._colDeep.clone()},uFlameColor:{value:this._colFlame.clone()}},vertexShader:`
        varying vec2 vUv;
        varying float vSeed;
        void main() {
          vUv = uv;
          vSeed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying float vSeed;
        uniform sampler2D uNoise;
        uniform float uTime;
        uniform float uAlpha;
        uniform vec3 uCloudColor;
        uniform vec3 uDeepColor;
        uniform vec3 uFlameColor;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float n1 = texture2D(uNoise, vUv * 1.7 + vec2(vSeed, -uTime * 0.28)).r;
          float n2 = texture2D(uNoise, vUv * 3.2 - vec2(uTime * 0.35, vSeed)).g;
          float mask = smoothstep(0.32, 0.76, (1.0 - r * r) * (0.45 + 0.92 * n1) + n2 * 0.16);
          if (mask < 0.03) discard;
          float under = 1.0 - smoothstep(0.08, 0.72, vUv.y);
          vec3 col = mix(uCloudColor * 0.32, uCloudColor * 1.05, vUv.y);
          col += uDeepColor * under * 0.85 + uFlameColor * pow(under, 2.4) * 0.55;
          gl_FragColor = vec4(col, mask * uAlpha * 0.24);
        }
      `}));this._shaderMaterials.push(b),this.baseSmokeCollarInst=new t.InstancedMesh(y,b,this.baseSmokeCount),this.baseSmokeCollarInst.renderOrder=9,this.pillarFinaleGroup.add(this.baseSmokeCollarInst),this.baseSmokeData=[];for(let e=0;e<this.baseSmokeCount;e++)this.baseSmokeData.push({angle:e/this.baseSmokeCount*Math.PI*2+(this._rand()-.5)*.16,rMult:1+this._rand()*.22,yBase:.95+this._rand()*1.15,size:4.8+this._rand()*3,phase:this._rand()*Math.PI*2})}_buildLayer15_RadialStarburstRays(){this.raySparkCount=88;let e=this._trackGeo(new t.ConeGeometry(.12,7.6,4,1));e.translate(0,3.8,0),e.rotateX(Math.PI/2);let n=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,uniforms:{uCoreColor:{value:this._colCore.clone()},uFlameColor:{value:this._colFlame.clone()}},vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0); }`,fragmentShader:`
        varying vec2 vUv;
        uniform vec3 uCoreColor;
        uniform vec3 uFlameColor;
        void main() {
          float headToTail = smoothstep(0.0, 0.75, vUv.y);
          vec3 col = mix(uFlameColor, uCoreColor, headToTail);
          gl_FragColor = vec4(col * 1.15, headToTail * 0.92);
        }
      `}));this._shaderMaterials.push(n),this.starburstInst=new t.InstancedMesh(e,n,this.raySparkCount),this.starburstInst.renderOrder=11,this.root.add(this.starburstInst),this.starburstData=[];for(let e=0;e<this.raySparkCount;e++){let n=e<32?1:2,r=this._rand()*Math.PI*2,i=n===1?.08+this._rand()*1.1:.55+this._rand()*.92,a=this._rand()**1.5;this.starburstData.push({wave:n,dir:new t.Vector3(Math.cos(r)*Math.cos(i),Math.sin(i),Math.sin(r)*Math.cos(i)).normalize(),len:(n===1?.75:1.1)+a*(n===1?1.9:3.2),thick:.65+(1-a)*.85,speed:(n===1?28:48)+this._rand()*34,life:(n===1?.65:1.25)+this._rand()*.55})}}_buildLayer16_BillowingSmokeAndEmbers(){this.smokeCount=44;let e=this._trackGeo(new t.PlaneGeometry(1,1)),n=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,uniforms:{uNoise:{value:this._texNoise},uTime:{value:0},uAlpha:{value:0},uGlowWarmth:{value:0},uCloudColor:{value:this._colCloud.clone()},uDeepColor:{value:this._colDeep.clone()},uFlameColor:{value:this._colFlame.clone()}},vertexShader:`
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying float vSeed;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vSeed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying float vSeed;
        uniform sampler2D uNoise;
        uniform float uTime;
        uniform float uAlpha;
        uniform float uGlowWarmth;
        uniform vec3 uCloudColor;
        uniform vec3 uDeepColor;
        uniform vec3 uFlameColor;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float n1 = texture2D(uNoise, vUv * 1.55 + vec2(vSeed, -uTime * 0.14)).r;
          float n2 = texture2D(uNoise, vUv * 3.1 - vec2(uTime * 0.18, vSeed)).g;
          float wisp = (1.0 - r * r) * (0.42 + 0.92 * n1) + n2 * 0.16;
          float mask = smoothstep(0.30, 0.78, wisp);
          if (mask < 0.03) discard;

          float nearCore = 1.0 - smoothstep(3.0, 28.0, length(vWorldPos.xz));
          float underLit = 1.0 - smoothstep(0.1, 0.85, vUv.y);
          vec3 col = mix(uCloudColor * 0.32, uCloudColor * 1.1 + vec3(0.06, 0.05, 0.07), n2 * 0.5 + vUv.y * 0.5);
          col += uDeepColor * nearCore * underLit * uGlowWarmth * 0.65;
          col += uFlameColor * nearCore * pow(underLit, 2.8) * uGlowWarmth * 0.35;
          gl_FragColor = vec4(col, mask * 0.52 * uAlpha);
        }
      `}));this._shaderMaterials.push(n),this.smokeInst=new t.InstancedMesh(e,n,this.smokeCount),this.smokeInst.renderOrder=5,this.root.add(this.smokeInst),this.smokeData=[];for(let e=0;e<this.smokeCount;e++){let e=this._rand()*Math.PI*2;this.smokeData.push({ang:e,dist:4.5+this._rand()*20,riseSpeed:3.8+this._rand()*5.8,spreadSpeed:3.2+this._rand()*5.2,baseScale:8+this._rand()*9,delay:this._rand()*.65})}this.emberCount=280;let r=new Float32Array(this.emberCount*3),i=new Float32Array(this.emberCount),a=new Float32Array(this.emberCount*4);for(let e=0;e<this.emberCount;e++)a[e*4+0]=this._rand()*Math.PI*2,a[e*4+1]=2+this._rand()*36,a[e*4+2]=this._rand(),a[e*4+3]=.5+this._rand()*1.3,i[e]=.72+this._rand()**1.8*1.35;let o=this._trackGeo(new t.BufferGeometry);o.setAttribute(`position`,new t.BufferAttribute(r,3)),o.setAttribute(`aSize`,new t.BufferAttribute(i,1)),o.setAttribute(`aSeed`,new t.BufferAttribute(a,4));let s=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,uniforms:{uTime:{value:0},uIntensity:{value:1},uCoreColor:{value:this._colCore.clone()},uFlameColor:{value:this._colFlame.clone()},uPixelRatio:{value:Math.min(window.devicePixelRatio||1,2)}},vertexShader:`
        attribute float aSize;
        attribute vec4 aSeed;
        varying float vHeat;
        varying float vAlpha;
        uniform float uTime;
        uniform float uIntensity;
        uniform float uPixelRatio;
        void main() {
          float ang = aSeed.x + uTime * (0.32 + aSeed.w * 0.25);
          float r = aSeed.y;
          float h = mod(aSeed.z * 52.0 + uTime * (6.2 + aSeed.w * 5.0), 56.0);
          vec3 pos = vec3(cos(ang) * r, h, sin(ang) * r);
          vHeat = aSeed.z;
          float twinkle = 0.65 + 0.35 * sin(uTime * 11.0 + aSeed.x * 9.0);
          vAlpha = smoothstep(0.0, 3.5, h) * (1.0 - smoothstep(42.0, 56.0, h)) * uIntensity * twinkle;
          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
          gl_PointSize = clamp(aSize * uPixelRatio * (128.0 / max(-mvPos.z, 1.0)), 2.0, 12.0);
          gl_Position = projectionMatrix * mvPos;
        }
      `,fragmentShader:`
        varying float vHeat;
        varying float vAlpha;
        uniform vec3 uCoreColor;
        uniform vec3 uFlameColor;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float d = length(c);
          if (d > 0.5) discard;
          float core = exp(-d * d * 28.0);
          float halo = exp(-d * d * 8.5) * 0.58;
          vec3 col = mix(uFlameColor, uCoreColor, clamp(core * 0.92 + vHeat * 0.28, 0.0, 1.0));
          gl_FragColor = vec4(col * 1.35, (core + halo) * vAlpha);
        }
      `}));this._shaderMaterials.push(s),this.embers=new t.Points(o,s),this.embers.frustumCulled=!1,this.embers.renderOrder=11,this.root.add(this.embers)}_buildLayer17_ThreeLayerBaseWindSystem(){this.baseWindGroup=new t.Group,this.root.add(this.baseWindGroup);let e=this._trackGeo(new t.RingGeometry(.76,1,18,1,-.52,1.04));e.rotateX(-Math.PI/2);let n=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,side:t.DoubleSide,uniforms:{uNoise:{value:this._texNoise},uTime:{value:0},uAlpha:{value:0},uCoreColor:{value:this._colCore.clone()},uFlameColor:{value:this._colFlame.clone()}},vertexShader:`
        varying vec3 vLocalPos;
        void main() {
          vLocalPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        varying vec3 vLocalPos;
        uniform sampler2D uNoise;
        uniform float uTime;
        uniform float uAlpha;
        uniform vec3 uCoreColor;
        uniform vec3 uFlameColor;
        void main() {
          float r = length(vLocalPos.xz);
          float rad = clamp((r - 0.76) / 0.24, 0.0, 1.0);
          float ang = atan(vLocalPos.z, vLocalPos.x);
          float angFade = pow(max(1.0 - abs(ang) / 0.52, 0.0), 1.4);
          float n = texture2D(uNoise, vec2(ang * 3.5, rad * 1.4 - uTime * 1.6)).g;
          float leadingEdge = smoothstep(0.55, 0.88, rad) * (1.0 - smoothstep(0.88, 1.0, rad));
          float trail = smoothstep(0.05, 0.65, rad) * (0.45 + 0.75 * n);
          float mask = smoothstep(0.16, 0.34, (leadingEdge * 1.3 + trail * 0.65) * angFade);
          if (mask < 0.03 || uAlpha < 0.01) discard;
          // Distinct silver-white leading wind edge + warm dusty wake
          vec3 wakeCol = vec3(0.55, 0.50, 0.56);
          vec3 edgeCol = mix(vec3(0.95, 0.93, 0.98), mix(uCoreColor, uFlameColor, 0.3), 0.45);
          vec3 col = mix(wakeCol, edgeCol, smoothstep(0.35, 0.85, rad));
          gl_FragColor = vec4(col, mask * uAlpha * 0.80);
        }
      `}));this._shaderMaterials.push(n),this.wind1Count=24,this.wind1Inst=new t.InstancedMesh(e,n,this.wind1Count),this.wind1Inst.renderOrder=10,this.baseWindGroup.add(this.wind1Inst),this.wind1Data=[];for(let e=0;e<this.wind1Count;e++)this.wind1Data.push({angle:e/this.wind1Count*Math.PI*2+this._rand()*.3,phase:this._rand(),speed:.95+this._rand()*.75,yHeight:.45+this._rand()*1.85,tilt:(this._rand()-.5)*.14,maxReach:24+this._rand()*20});let r=this._trackGeo(new t.CylinderGeometry(19,10.6,26,36,12,!0));r.translate(0,13,0);let i=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,side:t.DoubleSide,uniforms:{uNoise:{value:this._texNoise},uTime:{value:0},uAlpha:{value:0},uCoreColor:{value:this._colCore.clone()},uFlameColor:{value:this._colFlame.clone()}},vertexShader:`
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        uniform float uTime;
        void main() {
          vUv = uv;
          vec3 p = position;
          float bell = pow(uv.y, 1.3);
          float flutter = sin(uv.x * 25.13 + uTime * 14.0) * 0.55 * bell;
          p.xz *= 1.0 + bell * 0.14 + flutter * 0.035;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vNormal = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        uniform sampler2D uNoise;
        uniform float uTime;
        uniform float uAlpha;
        uniform vec3 uCoreColor;
        uniform vec3 uFlameColor;
        void main() {
          float ndv = abs(dot(normalize(vNormal), normalize(vViewDir)));
          // Flank-only Fresnel: keeps front-center pillar & obsidian base 100% razor-sharp!
          float flankMask = clamp(pow(1.0 - ndv, 1.25) * smoothstep(0.05, 0.36, ndv) * 1.45, 0.0, 1.0);
          // High negative-space crisp cel wind shear lines (ZERO misty haze!)
          vec2 uvA = vec2(vUv.x * 6.0 + vUv.y * 0.55, vUv.y * 1.5 - uTime * 3.1);
          vec2 uvB = vec2(vUv.x * 11.0 - vUv.y * 0.35, vUv.y * 2.8 - uTime * 4.4);
          float n1 = texture2D(uNoise, uvA).r;
          float n2 = texture2D(uNoise, uvB).g;
          float streak = n1 * 0.58 + n2 * 0.50;
          // Lift bottom fade so y=0..4.5 obsidian crater is completely uncovered
          float vertMask = smoothstep(0.16, 0.36, vUv.y) * (1.0 - smoothstep(0.50, 1.0, vUv.y));
          float celWind = smoothstep(0.60, 0.70, streak) * vertMask * flankMask;
          if (celWind < 0.03 || uAlpha < 0.01) discard;

          vec3 col = mix(vec3(0.92, 0.93, 0.98), mix(uCoreColor, uFlameColor, 0.34), (1.0 - vUv.y) * 0.55);
          gl_FragColor = vec4(col, celWind * uAlpha * 0.38);
        }
      `}));this._shaderMaterials.push(i),this.wind2Funnel=new t.Mesh(r,i),this.wind2Funnel.renderOrder=10,this.baseWindGroup.add(this.wind2Funnel);let a=[],o=[],s=[],c=Math.PI*1.18;for(let e=0;e<=32;e++){let t=e/32,n=t*c,r=1.025*Math.sin(t*Math.PI)**.72,i=t*18,s=1+t*.18,l=Math.cos(n),u=Math.sin(n);a.push(l*s,i-r,u*s),o.push(t,0),a.push(l*s,i+r,u*s),o.push(t,1)}for(let e=0;e<32;e++){let t=e*2;s.push(t,t+1,t+3,t,t+3,t+2)}let l=this._trackGeo(new t.BufferGeometry);l.setAttribute(`position`,new t.Float32BufferAttribute(a,3)),l.setAttribute(`uv`,new t.Float32BufferAttribute(o,2)),l.setIndex(s);let u=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,side:t.DoubleSide,uniforms:{uNoise:{value:this._texNoise},uTime:{value:0},uAlpha:{value:0},uCoreColor:{value:this._colCore.clone()},uFlameColor:{value:this._colFlame.clone()}},vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0); }`,fragmentShader:`
        varying vec2 vUv;
        uniform sampler2D uNoise;
        uniform float uTime;
        uniform float uAlpha;
        uniform vec3 uCoreColor;
        uniform vec3 uFlameColor;
        void main() {
          float n = texture2D(uNoise, vec2(vUv.x * 3.8 - uTime * 2.2, vUv.y * 1.4)).g;
          float across = pow(max(sin(vUv.y * 3.14159265), 0.0), 1.2);
          float along = smoothstep(0.0, 0.22, vUv.x) * (1.0 - smoothstep(0.62, 1.0, vUv.x));
          float mask = smoothstep(0.20, 0.34, across * along * (0.65 + 0.65 * n));
          if (mask < 0.03 || uAlpha < 0.01) discard;
          vec3 col = mix(vec3(0.92, 0.91, 0.96), mix(uCoreColor, uFlameColor, 0.28), (1.0 - vUv.x) * 0.50);
          gl_FragColor = vec4(col, mask * uAlpha * 0.74);
        }
      `}));this._shaderMaterials.push(u),this.wind3Count=7,this.wind3Inst=new t.InstancedMesh(l,u,this.wind3Count),this.wind3Inst.renderOrder=11,this.baseWindGroup.add(this.wind3Inst),this.wind3Data=[];for(let e=0;e<this.wind3Count;e++)this.wind3Data.push({baseAngle:e/this.wind3Count*Math.PI*2+this._rand()*.25,phase:e/this.wind3Count+this._rand()*.08,speed:.52+this._rand()*.3,spinDir:1,spinRate:2.2+this._rand()*1.4,rMult:1.18+this._rand()*.26,yScale:.85+this._rand()*.55})}_buildLayer18_UltimateSplendorLayers(){let e=(e,n,r,i)=>{let a=this._trackGeo(new t.RingGeometry(e,n,64,1));a.rotateX(-Math.PI/2);let o=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uNoise:{value:this._texNoise},uTime:{value:0},uAlpha:{value:0},uGlow:{value:1},uCoreColor:{value:this._colCore.clone()},uFlameColor:{value:this._colFlame.clone()},uDeepColor:{value:this._colDeep.clone()}},vertexShader:`varying vec2 vUv; varying vec3 vPos; void main(){ vUv=uv; vPos=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,fragmentShader:`
          varying vec2 vUv;
          varying vec3 vPos;
          uniform sampler2D uNoise;
          uniform float uTime;
          uniform float uAlpha;
          uniform float uGlow;
          uniform vec3 uCoreColor;
          uniform vec3 uFlameColor;
          uniform vec3 uDeepColor;
          void main() {
            if (uAlpha < 0.01) discard;
            float r = length(vPos.xz);
            float radNorm = clamp((r - ${e.toFixed(1)}) / ${(n-e).toFixed(1)}, 0.0, 1.0);
            float ang = atan(vPos.z, vPos.x) + uTime * ${(.48*i).toFixed(2)};
            float n = texture2D(uNoise, vec2(ang * 0.45, radNorm * 1.5 - uTime * 0.35)).r;

            // Crisp twin geometric circles + segmented arcane rune glyphs (high negative space!)
            float outerRim = smoothstep(0.08, 0.0, abs(radNorm - 0.92));
            float innerRim = smoothstep(0.08, 0.0, abs(radNorm - 0.10));
            float glyphBands = smoothstep(0.18, 0.26, sin(ang * ${r.toFixed(1)}) * sin(ang * ${(r*.5).toFixed(1)} + 0.8));
            float glyphZone = smoothstep(0.20, 0.28, radNorm) * (1.0 - smoothstep(0.74, 0.84, radNorm));
            float ticks = smoothstep(0.86, 0.94, cos(ang * ${(r*2).toFixed(1)})) * glyphZone;
            float mask = clamp(max(max(outerRim, innerRim), max(glyphBands * glyphZone * 0.88, ticks * 0.72)), 0.0, 1.0);
            mask *= (0.75 + 0.35 * n);
            if (mask < 0.05) discard;

            vec3 col = mix(uFlameColor * 1.15, uCoreColor * 1.18, smoothstep(0.35, 0.85, outerRim + innerRim + ticks));
            gl_FragColor = vec4(col * (0.85 + 0.20 * uGlow), mask * uAlpha * 0.82);
          }
        `}));return this._shaderMaterials.push(o),new t.Mesh(a,o)};this.celestialRingInner=e(10.5,16.5,16,1),this.celestialRingInner.position.set(0,49,0),this.celestialRingInner.renderOrder=4,this.root.add(this.celestialRingInner),this.celestialRingOuter=e(18.5,25.5,24,-1),this.celestialRingOuter.position.set(0,50.6,0),this.celestialRingOuter.renderOrder=4,this.root.add(this.celestialRingOuter);let n=this._trackGeo(new t.RingGeometry(6,48,56,3));n.rotateX(-Math.PI/2);let r=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,blending:t.NormalBlending,side:t.DoubleSide,uniforms:{uNoise:{value:this._texNoise},uTime:{value:0},uAlpha:{value:0},uGlow:{value:1},uCoreColor:{value:this._colCore.clone()},uFlameColor:{value:this._colFlame.clone()},uDeepColor:{value:this._colDeep.clone()}},vertexShader:`
        varying vec2 vUv;
        varying vec3 vPos;
        uniform float uTime;
        void main() {
          vUv = uv;
          vPos = position;
          vec3 p = position;
          float r = length(p.xz);
          p.y += sin(r * 0.25 - uTime * 6.0) * 1.1;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying vec3 vPos;
        uniform sampler2D uNoise;
        uniform float uTime;
        uniform float uAlpha;
        uniform float uGlow;
        uniform vec3 uCoreColor;
        uniform vec3 uFlameColor;
        uniform vec3 uDeepColor;
        void main() {
          if (uAlpha < 0.01) discard;
          float r = clamp((length(vPos.xz) - 6.0) / 42.0, 0.0, 1.0);
          float ang = atan(vPos.z, vPos.x);
          float n1 = texture2D(uNoise, vec2(ang * 0.95 + uTime * 0.18, r * 2.2 - uTime * 1.15)).r;
          float n2 = texture2D(uNoise, vec2(ang * 1.9 - uTime * 0.25, r * 4.0 - uTime * 1.75)).g;
          float wave = n1 * 0.62 + n2 * 0.45;

          // High negative-space torn fiery cloud-pierce vortex ring (ZERO solid yellow pancake!)
          float ringEnv = smoothstep(0.08, 0.26, r) * (1.0 - smoothstep(0.46, 0.96, r + (wave - 0.5) * 0.34));
          float celMask = smoothstep(0.46, 0.62, ringEnv * (0.55 + wave * 0.82));
          if (celMask < 0.04) discard;

          vec3 col = mix(vec3(0.18, 0.02, 0.06), uDeepColor * 1.32, smoothstep(0.20, 0.52, wave));
          col = mix(col, uFlameColor * 1.18, smoothstep(0.54, 0.78, wave + (1.0 - r) * 0.28));
          col = mix(col, uCoreColor * 1.08, smoothstep(0.80, 0.96, (1.0 - r) * wave * 1.25));
          gl_FragColor = vec4(col * (0.86 + 0.14 * uGlow), celMask * uAlpha * 0.62);
        }
      `}));this._shaderMaterials.push(r),this.skyCloudHalo=new t.Mesh(n,r),this.skyCloudHalo.position.set(0,51.8,0),this.skyCloudHalo.renderOrder=5,this.root.add(this.skyCloudHalo);let i=this._trackGeo(new t.OctahedronGeometry(1,0)),a=i.attributes.position;for(let e=0;e<a.count;e++){let t=a.getX(e),n=a.getY(e),r=a.getZ(e),i=.75+.42*Math.sin(t*5.2+n*3.7-r*4.1);a.setXYZ(e,t*i,n*i*.82,r*i)}i.computeVertexNormals();let o=this._trackMat(new t.ShaderMaterial({transparent:!1,depthWrite:!0,depthTest:!0,uniforms:{uFlameColor:{value:this._colFlame.clone()},uDeepColor:{value:this._colDeep.clone()}},vertexShader:`
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(mat3(modelMatrix * instanceMatrix) * normal);
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        varying vec3 vNormal;
        uniform vec3 uFlameColor;
        uniform vec3 uDeepColor;
        void main() {
          float rim = clamp(0.5 - vNormal.y * 0.5, 0.0, 1.0);
          vec3 col = vec3(0.04, 0.02, 0.028) + uDeepColor * rim * 0.65 + uFlameColor * pow(rim, 2.2) * 0.55;
          gl_FragColor = vec4(col, 1.0);
        }
      `}));this._shaderMaterials.push(o),this.orbitRockCount=44,this.orbitRockInst=new t.InstancedMesh(i,o,this.orbitRockCount),this.orbitRockInst.renderOrder=3,this.root.add(this.orbitRockInst),this.orbitRockData=[];for(let e=0;e<this.orbitRockCount;e++)this.orbitRockData.push({baseAngle:e/this.orbitRockCount*Math.PI*2+this._rand()*.4,phase:this._rand(),speed:.42+this._rand()*.45,spinRate:1.8+this._rand()*2.2,rExtra:14+this._rand()*14,maxY:14+this._rand()*34,scale:.35+this._rand()*.72,rx:(this._rand()-.5)*6,ry:(this._rand()-.5)*6});let s=this._trackGeo(new t.PlaneGeometry(1,1)),c=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uAlpha:{value:0},uCoreColor:{value:this._colCore.clone()},uFlameColor:{value:this._colFlame.clone()}},vertexShader:`
        attribute float aWarm;
        varying vec2 vUv;
        varying float vWarm;
        void main() {
          vUv = uv;
          vWarm = aWarm;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying float vWarm;
        uniform float uAlpha;
        uniform vec3 uCoreColor;
        uniform vec3 uFlameColor;
        void main() {
          if (uAlpha < 0.01) discard;
          vec2 p = (vUv - 0.5) * 2.0;
          // Sleek diamond/feather spark silhouette
          float shape = 1.0 - smoothstep(0.15, 1.0, abs(p.x) * 1.45 + abs(p.y) * 0.85);
          if (shape < 0.05) discard;
          vec3 col = mix(uFlameColor * 1.25, mix(vec3(1.0, 0.98, 0.88), uCoreColor, 0.4) * 1.35, vWarm * 0.6 + shape * 0.5);
          gl_FragColor = vec4(col, shape * uAlpha * 0.92);
        }
      `}));this._shaderMaterials.push(c),this.featherEmberCount=90;let l=new Float32Array(this.featherEmberCount);this.featherEmberData=[];for(let e=0;e<this.featherEmberCount;e++)l[e]=this._rand(),this.featherEmberData.push({baseAngle:this._rand()*Math.PI*2,phase:this._rand(),speed:.32+this._rand()*.42,spinRate:1.1+this._rand()*1.6,radius:6+this._rand()*28,maxY:22+this._rand()*44,sx:.28+this._rand()*.55,sy:.75+this._rand()*1.55,tilt:(this._rand()-.5)*.8});s.setAttribute(`aWarm`,new t.InstancedBufferAttribute(l,1)),this.featherEmberInst=new t.InstancedMesh(s,c,this.featherEmberCount),this.featherEmberInst.renderOrder=13,this.root.add(this.featherEmberInst)}setConfig(e,t=null){Object.assign(this.config,e),this.applyColors(),this.setTime(this.time,t)}applyColors(){this._colCore.set(this.config.coreColor),this._colFlame.set(this.config.flameColor),this._colDeep.set(this.config.deepColor),this._colCloud.set(this.config.cloudColor);for(let e of this._shaderMaterials)e.uniforms.uCoreColor&&e.uniforms.uCoreColor.value.copy(this._colCore),e.uniforms.uFlameColor&&e.uniforms.uFlameColor.value.copy(this._colFlame),e.uniforms.uDeepColor&&e.uniforms.uDeepColor.value.copy(this._colDeep),e.uniforms.uCloudColor&&e.uniforms.uCloudColor.value.copy(this._colCloud),e.uniforms.uGlow&&(e.uniforms.uGlow.value=this.config.glowIntensity),e.uniforms.uTurb&&(e.uniforms.uTurb.value=this.config.turbulence);this.swordTipHalo.material.color.copy(this._colFlame),this.filamentInst.material.color.copy(this._colFlame).lerp(this._colCore,.4),this.shardInst.material.color.copy(this._colCore).lerp(this._colFlame,.35),this.debrisInst.material.emissive.copy(this._colFlame),this.vfxLight.color.copy(this._colFlame),this.root.scale.setScalar(this.config.scale)}getPhaseLabel(e=this.time){return e<2?`階段 1：黑雲聚集 (0.0s - 2.0s)`:e<3?`階段 2A：天穹裂隙巨劍成形 (2.0s - 3.0s)`:e<3.5?`階段 2B：威壓懸停蓄勢 0.5 秒 (3.0s - 3.5s)`:e<6.25?`階段 3：巨型隕石墜落 (3.5s - 6.25s)`:e<8.25?`階段 4：觸地逐漸減速深插與蓄壓 (6.25s - 8.25s)`:e<11.45?`階段 5：1.5x 超巨能量火柱＋2x 擴張＋三層強風 (8.25s - 11.45s)`:`階段 6：熔岩地裂結痂與餘燼收尾 (11.45s - 12.45s)`}update(e,t=!0,n=null){this.time+=e,t&&this.time>this.duration?this.time%=this.duration:!t&&this.time>this.duration&&(this.time=this.duration),this.setTime(this.time,n)}replay(e=null){this.setTime(0,e)}setTime(e,n=null){this.time=Math.max(0,Math.min(this.duration,e));let r=this._dummy,i=this.config.glowIntensity,a=this.config.blastScale,o=n?n.quaternion:null,s=this._smoothstep(0,2,this.time),c=this._smoothstep(1.8,3,this.time)*(1-this._smoothstep(10.45,12.15,this.time)),l=this._smoothstep(0,.55,this.time)*(1-this._smoothstep(11.05,12.45,this.time));if(this.cloudDisc.material.uniforms.uTime.value=this.time,this.cloudDisc.material.uniforms.uGather.value=s,this.cloudDisc.material.uniforms.uLit.value=c,this.cloudDisc.material.uniforms.uAlpha.value=l,this.cloudDisc.visible=l>.01,this.cloudInst.material.uniforms.uTime.value=this.time,this.cloudInst.material.uniforms.uLit.value=c,this.cloudInst.material.uniforms.uGather.value=s,this.cloudInst.material.uniforms.uAlpha.value=l,this.cloudInst.visible=l>.01,this.cloudInst.visible){let e=this._smoothstep(8.25,10.45,this.time)*26;for(let n=0;n<this.cloudCount;n++){let i=this.cloudData[n],a=i.baseAngle+this.time*i.speed,c=t.MathUtils.lerp(i.startRadius,i.endRadius,this._easeOutCubic(s))+e,l=(.52+.48*s)*(1-this._smoothstep(11.05,12.45,this.time)*.4);r.position.set(Math.cos(a)*c,i.y+Math.sin(this.time*1.1+i.phase)*.85,Math.sin(a)*c),o?r.quaternion.copy(o):r.rotation.set(0,0,0),r.scale.set(i.sx*l,i.sy*l,1),r.updateMatrix(),this.cloudInst.setMatrixAt(n,r.matrix)}this.cloudInst.instanceMatrix.needsUpdate=!0}let d=this._smoothstep(1.65,2.65,this.time)*(1-this._smoothstep(5.65,6.45,this.time))*i;this.skyRift.material.uniforms.uTime.value=this.time,this.skyRift.material.uniforms.uIntensity.value=d,this.skyRift.visible=d>.01,this.skyRift.visible&&(this.skyRift.rotation.y=this.time*.18);let f=this._smoothstep(1.85,2.95,this.time)*(1-this._smoothstep(5.45,6.25,this.time))*i;if(this.godRays.material.uniforms.uIntensity.value=f,this.godRays.visible=f>.01,this.godRays.visible){for(let e=0;e<this.rayCount;e++){let t=this.rayData[e],n=.8+.22*Math.sin(this.time*3+t.phase);r.position.set(0,52,0),r.rotation.set(0,t.angle+this.time*.08,0),r.rotateX(t.tilt),r.scale.set(t.width*n,t.length*(.65+.35*this._smoothstep(2,3.8,this.time)),1),r.updateMatrix(),this.godRays.setMatrixAt(e,r.matrix)}this.godRays.instanceMatrix.needsUpdate=!0}let p=this._clamp01((this.time-u.detonation)/.065),m=this.time>=1.95&&p<1;this.swordGroup.visible=m;let h=this.time<1.95?50.5:26.5;if(m){let e=this._smoothstep(1.95,2.38,this.time),n=this._clamp01((this.time-1.95)/1.05),r=this._smoothstep(2,3,this.time),a=this._clamp01((this.time-3.5)/2.75),o=this._clamp01((this.time-6.25)/2),s=this._smoothstep(7.25,8.25,this.time),c=1-.34*this._smoothstep(3.5,4.05,this.time)*(1-this._smoothstep(6.15,6.6,this.time));if(this.time<3)h=t.MathUtils.lerp(50.5,26.5,this._easeOutCubic(n));else if(this.time<3.5)h=26.5;else if(this.time<6.25)h=26.5*(1-(a<.25?2*a*a:a-.125)/.875);else{let e=1-o;h=-11*(1-e*e)}this.swordGroup.position.set(0,h,0);let l=.68+.32*this._easeOutCubic(n);this.swordGroup.rotation.set(0,0,0),this.swordGroup.scale.set(l,1,l);for(let t=0;t<this._bladeMeshes.length;t++){let n=this._bladeMeshes[t].material.uniforms;n.uTime.value=this.time,n.uReveal.value=r,n.uSpawnAlpha.value=e,n.uOverload.value=s,n.uFracture.value=p,n.uDropDim.value=c}this.swordTipHalo.material.opacity=this._clamp((.32+s*.24)*e*i*c,0,.6)*(1-p);let u=12+4.5*this._easeOutCubic(n)+s*7;this.swordTipHalo.scale.set(u,u*1.35,1)}let g=this._smoothstep(2.05,2.55,this.time)*(1-this._smoothstep(7.9,8.3,this.time))*i;if(this.wingInst.visible=g>.01,this.wingInst.visible){this.wingMat.uniforms.uTime.value=this.time,this.wingMat.uniforms.uIntensity.value=g;let e=Math.max(0,this.time-2);for(let t=0;t<this.heatVaporCount;t++){let n=this.heatVaporData[t],i=(e*n.speed+n.phase)%1,a=Math.sin(i*Math.PI),s=n.startR+this._easeOutCubic(i)*n.driftR,c=Math.max(1.5,h+n.yLocal+i*n.riseY),l=n.angle+e*.22,u=n.size*(.65+i*.75)*a;r.position.set(Math.cos(l)*s,c,Math.sin(l)*s),o?r.quaternion.copy(o):r.rotation.set(0,0,0),r.scale.set(u,u*.85,1),r.updateMatrix(),this.wingInst.setMatrixAt(t,r.matrix)}this.wingInst.instanceMatrix.needsUpdate=!0}let _=this._smoothstep(1.55,2.2,this.time)*(1-this._smoothstep(3.4,3.85,this.time));if(this.filamentInst.visible=_>.01,this.filamentInst.visible){this.filamentInst.material.opacity=_*.68*i;let e=Math.min(49.5,h+10);for(let n=0;n<this.filamentCount;n++){let i=this.filamentData[n],a=(this.time*i.speed+i.cycleOffset)%1,o=t.MathUtils.lerp(i.startR,2.2,a*a);r.position.set(i.dir.x*o,e+i.dir.y*o,i.dir.z*o),r.lookAt(0,e,0);let s=Math.sin(a*Math.PI)*i.thickness;r.scale.set(s,s,s*(.7+a*.8)),r.updateMatrix(),this.filamentInst.setMatrixAt(n,r.matrix)}this.filamentInst.instanceMatrix.needsUpdate=!0}let v=this._smoothstep(3.55,3.95,this.time)*(1-this._smoothstep(6.35,6.95,this.time)),y=v>.01&&m;if(this.machCone.visible=y,this.outerBowShock.visible=y,y){let e=this._clamp01((this.time-3.5)/2.75),t=this._clamp01((this.time-6.2)/.65),n=this._easeOutCubic(t),r=(.76+this._easeOutCubic(e)*.34+n*.36)*a,i=(.94+this._easeOutCubic(e)*.14)*(1-n*.3);this.machCone.material.uniforms.uTime.value=this.time,this.machCone.material.uniforms.uAlpha.value=v,this.machCone.material.uniforms.uImpactProg.value=t,this.machCone.scale.set(r,i,r),this.outerBowShock.material.uniforms.uTime.value=this.time,this.outerBowShock.material.uniforms.uAlpha.value=v,this.outerBowShock.material.uniforms.uImpactProg.value=t,this.outerBowShock.scale.set(r*1.05,i*.96,r*1.05)}if(this._updateShockRing(this.shockRing1A,6.25,1.3,34,.68,i,a),this._updateShockRing(this.shockRing1B,6.45,1.45,26,.45,i,a),this._updateShockRing(this.shockRing2A,8.25,1.4,74,.72,i,a),this._updateShockRing(this.shockRing2B,8.45,1.6,62,.48,i,a),this.time>=6.25){let e=this._easeOutCubic((this.time-6.25)/1.15),t=this._easeOutCubic(Math.max(0,this.time-8.25)/.75),o=.44*e+.56*t,s=this._smoothstep(10.25,12.25,this.time),c=(1-this._smoothstep(10.85,12.45,this.time)*.52)*(.9+.32*this._smoothstep(8.2,8.4,this.time)*(1-this._smoothstep(9.45,10.85,this.time))),l=Math.max(c,.48*(1-this._smoothstep(11.85,12.45,this.time)));this.fissureGroup.visible=l>.01,this.groundFissures.visible=l>.01,this.groundFissures.material.uniforms.uTime.value=this.time;let u=this._smoothstep(10.85,12.42,this.time);this.groundFissures.visible=l>.01&&u<.99,this.groundFissures.material.uniforms.uSpread.value=o,this.groundFissures.material.uniforms.uHeat.value=l*i,this.groundFissures.material.uniforms.uCoolProg.value=s,this.groundFissures.material.uniforms.uDissolve.value=u;let d=1-this._smoothstep(11.55,12.45,this.time);if(this.tectonicSlabInst.visible=d>.02,this.tectonicSlabInst.visible){this.tectonicSlabInst.material.uniforms.uHeat.value=l*i;for(let e=0;e<this.tectonicSlabCount;e++){let t=this.tectonicSlabData[e],n=this._easeOutCubic(this._clamp01((o-t.normDist*.76-t.popDelay)/.22))*d;if(n<.02){r.scale.set(0,0,0),r.updateMatrix(),this.tectonicSlabInst.setMatrixAt(e,r.matrix);continue}let i=t.dist*a;r.position.set(Math.cos(t.angle)*i,-.48+n*.44,Math.sin(t.angle)*i),r.rotation.set(0,-t.angle+t.yawJitter,0),r.rotateZ(-(.18+t.tiltMax*.72)*n),r.rotateX(t.roll*.7),r.scale.set(t.sx*.78*n*a,t.sy*1.05*n,t.sz*.78*n*a),r.updateMatrix(),this.tectonicSlabInst.setMatrixAt(e,r.matrix)}this.tectonicSlabInst.instanceMatrix.needsUpdate=!0}let f=this._smoothstep(6.3,6.63,this.time)*(1-this._smoothstep(10.65,12.15,this.time))*i;if(this.fissureGeyserInst.visible=f>.01,this.fissureGeyserInst.visible){this.fissureGeyserInst.material.uniforms.uTime.value=this.time,this.fissureGeyserInst.material.uniforms.uAlpha.value=f;let e=n?Math.atan2(n.position.x,n.position.z):0;for(let t=0;t<this.fissureGeyserCount;t++){let n=this.fissureGeyserData[t],i=this._smoothstep(n.normDist*.78,n.normDist*.78+.16,o);if(i<.02){r.scale.set(0,0,0),r.updateMatrix(),this.fissureGeyserInst.setMatrixAt(t,r.matrix);continue}let s=.38+.62*(.5+.5*Math.sin(this.time*n.speed*3.4+n.phase))**1.6,c=.72+.55*this._smoothstep(8.25,8.6,this.time)*(1-this._smoothstep(9.65,11.05,this.time)),l=n.dist*a;r.position.set(Math.cos(n.angle)*l,.05,Math.sin(n.angle)*l),r.rotation.set(0,e,Math.cos(n.angle)*.26),r.scale.set(n.width*1.15*i*a,n.height*.72*i*s*c*a,1),r.updateMatrix(),this.fissureGeyserInst.setMatrixAt(t,r.matrix)}this.fissureGeyserInst.instanceMatrix.needsUpdate=!0}}else this.fissureGroup.visible=!1;let b=this.time-6.25;if(this.impactGroup.visible=b>=0&&b<2.05,this.impactGroup.visible){let e=b/2.05,t=this._easeOutExpo(b/.48),n=1-this._smoothstep(.55,1,e);this.impactDomeMat.uniforms.uTime.value=this.time,this.impactDomeMat.uniforms.uAlpha.value=n,this.impactPillarMat.uniforms.uTime.value=this.time,this.impactPillarMat.uniforms.uAlpha.value=n;let r=(.72+t*1.15)*a;this.impactDome.scale.set(r*1.15,r*.78,r*1.15),this.impactDome.position.y=0;let i=(.55+t*.75)*a,o=(.45+t*1.15)*a;this.impactPillar.scale.set(i,o,i)}let x=this.time>=6.25&&this.time<12.15;if(this.debrisInst.visible=x,x){for(let e=0;e<this.debrisCount;e++){let t=this.debrisData[e],n=(t.wave===1?6.25:8.25)+t.delay,i=this.time-n;if(i<0||i>t.life){r.scale.set(0,0,0),r.updateMatrix(),this.debrisInst.setMatrixAt(e,r.matrix);continue}let o=1/(1+i*.4),s=(t.spawnX+t.vx*i*o)*a,c=(t.spawnZ+t.vz*i*o)*a,l=(t.wave===2?13.5:28)*t.gravMult,u=Math.max(.22,.5+t.vy*i*o-.5*l*i*i),d=1-this._smoothstep(t.life*.68,t.life,i);r.position.set(s,u,c),r.rotation.set(t.rx*i,t.ry*i,t.rz*i),r.scale.set(t.sx*d,t.sy*d,t.sz*d),r.updateMatrix(),this.debrisInst.setMatrixAt(e,r.matrix)}this.debrisInst.instanceMatrix.needsUpdate=!0}let S=this.time-8.25;if(this.shardInst.visible=S>=0&&S<2.8,this.shardInst.visible){for(let e=0;e<this.shardCount;e++){let t=this.shardData[e];if(S>t.life){r.scale.set(0,0,0),r.updateMatrix(),this.shardInst.setMatrixAt(e,r.matrix);continue}let n=1/(1+S*.72),i=t.startPos.x+t.vel.x*S*n*a,o=Math.max(.4,t.startPos.y+t.vel.y*S*n-8*S*S),s=t.startPos.z+t.vel.z*S*n*a,c=1-this._smoothstep(t.life*.45,t.life,S);r.position.set(i,o,s),r.rotation.set(t.rotSpd.x*S,t.rotSpd.y*S,t.rotSpd.z*S),r.scale.setScalar(t.scale*c),r.updateMatrix(),this.shardInst.setMatrixAt(e,r.matrix)}this.shardInst.instanceMatrix.needsUpdate=!0}let C=this.time-8.25,w=3.6;this.pillarFinaleGroup.visible=C>=0&&C<w;let T=1.5;if(this.pillarFinaleGroup.visible){let e=C/w,t=this._easeOutExpo(C/.3);T=(.9+this._easeOutCubic(this._clamp01(C/1.65))*1.15)*1.5*a;let n=this._smoothstep(.42,.96,e),i=this._smoothstep(0,.045,C)*(1-this._smoothstep(.86,1,e));this.finaleInnerBeam.visible=i>.01&&n<.98,this.finaleInnerBeam.scale.set(T,Math.max(.05,t),T),this.finaleInnerBeam.material.uniforms.uTime.value=this.time,this.finaleInnerBeam.material.uniforms.uAlpha.value=i,this.finaleInnerBeam.material.uniforms.uErode.value=n,this.finaleOuterColumn.visible=i>.01&&n<.98,this.finaleOuterColumn.scale.set(T,Math.max(.05,t),T),this.finaleOuterColumn.material.uniforms.uTime.value=this.time,this.finaleOuterColumn.material.uniforms.uAlpha.value=i,this.finaleOuterColumn.material.uniforms.uErode.value=n;let s=this._smoothstep(.02,.16,C)*(1-this._smoothstep(.44,.84,e));if(this.vortexRibbonInst.visible=s>.01,this.vortexRibbonInst.visible){let n=(.82+this._easeOutCubic(this._clamp01(C/1.65))*1.04)*1.5*a;this.vortexRibbonInst.material.uniforms.uTime.value=this.time,this.vortexRibbonInst.material.uniforms.uAlpha.value=s,this.vortexRibbonInst.material.uniforms.uShrink.value=this._smoothstep(.32,.84,e);for(let e=0;e<this.ribbonConfigs.length;e++){let i=this.ribbonConfigs[e];r.position.set(0,i.y*(.82+.24*t)+C*1.6,0),r.rotation.set(i.tiltX,C*i.speed,i.tiltZ),r.scale.set(i.r*n,i.h*(.88+n*.14),i.r*n),r.updateMatrix(),this.vortexRibbonInst.setMatrixAt(e,r.matrix)}this.vortexRibbonInst.instanceMatrix.needsUpdate=!0}let c=this._easeOutExpo(C/.22)*(1-this._smoothstep(.54,.88,e)),l=c>.02;if(this.baseCraterWall.visible=l,this.crownSpikeInst.visible=l,l){let e=-2.4*(1-c);this.baseCraterWall.position.y=e,this.baseCraterWall.scale.set(T*.98,c*a,T*.98);for(let e=0;e<this.crownSpikeCount;e++){let t=this.crownSpikeData[e],n=t.radius*T*.96;r.position.set(Math.cos(t.angle)*n,-2*(1-c),Math.sin(t.angle)*n),r.rotation.set(0,-t.angle,0),r.rotateZ(-t.tilt);let i=t.sx*c*T*.96;r.scale.set(i*.9,t.sy*1.32*c*a,i*.9),r.updateMatrix(),this.crownSpikeInst.setMatrixAt(e,r.matrix)}this.crownSpikeInst.instanceMatrix.needsUpdate=!0}this.baseLavaCollar.visible=i>.01&&n<.96,this.baseLavaCollar.scale.set(T*.98,.85+T*.22,T*.98),this.baseLavaCollar.material.uniforms.uTime.value=this.time,this.baseLavaCollar.material.uniforms.uAlpha.value=i,this.baseLavaCollar.material.uniforms.uErode.value=n;let u=this._smoothstep(.05,.28,C)*(1-this._smoothstep(.48,.86,e));if(this.baseSmokeCollarInst.visible=u>.01,this.baseSmokeCollarInst.material.uniforms.uTime.value=this.time,this.baseSmokeCollarInst.material.uniforms.uAlpha.value=u,this.baseSmokeCollarInst.visible){let e=16.5*T;for(let t=0;t<this.baseSmokeCount;t++){let n=this.baseSmokeData[t],i=n.angle+C*.35,a=e*n.rMult+Math.sin(C*2.5+n.phase)*1,s=n.size*(.75+T*.28);r.position.set(Math.cos(i)*a,n.yBase+Math.sin(C*3+n.phase)*.45,Math.sin(i)*a),o?r.quaternion.copy(o):r.rotation.set(0,0,0),r.scale.set(s*1.25,s*.78,1),r.updateMatrix(),this.baseSmokeCollarInst.setMatrixAt(t,r.matrix)}this.baseSmokeCollarInst.instanceMatrix.needsUpdate=!0}}let E=C>=0&&C<w;if(this.baseWindGroup.visible=E,E){let e=C/w,t=this._smoothstep(0,.14,C)*(1-this._smoothstep(.42,.82,e)),n=11.4*T;if(this.wind1Inst.visible=t>.01,this.wind1Inst.material.uniforms.uTime.value=this.time,this.wind1Inst.material.uniforms.uAlpha.value=t,this.wind1Inst.visible){for(let e=0;e<this.wind1Count;e++){let t=this.wind1Data[e],i=(C*t.speed+t.phase)%1,o=n+this._easeOutCubic(i)*t.maxReach*a,s=(.55+i*1.45)*Math.sin(i*Math.PI);r.position.set(0,t.yHeight+i*1.1,0),r.rotation.set(t.tilt,t.angle+i*.35,0),r.scale.set(o,1,o*(.85+s*.2)),r.updateMatrix(),this.wind1Inst.setMatrixAt(e,r.matrix)}this.wind1Inst.instanceMatrix.needsUpdate=!0}this.wind2Funnel.visible=t>.01;let i=T*1.18;if(this.wind2Funnel.scale.set(i,.85+this._easeOutCubic(this._clamp01(C/.8))*.45,i),this.wind2Funnel.material.uniforms.uTime.value=this.time,this.wind2Funnel.material.uniforms.uAlpha.value=t,this.wind3Inst.visible=t>.01,this.wind3Inst.material.uniforms.uTime.value=this.time,this.wind3Inst.material.uniforms.uAlpha.value=t,this.wind3Inst.visible){for(let e=0;e<this.wind3Count;e++){let t=this.wind3Data[e],n=(C*t.speed+t.phase)%1,i=10.5*T*t.rMult+n*5,a=n*42,o=Math.sin(n*Math.PI);r.position.set(0,a,0),r.rotation.set(0,t.baseAngle+n*t.spinRate*t.spinDir,0),r.scale.set(i*+(o>.02),t.yScale*(.7+.5*o),i*t.spinDir*+(o>.02)),r.updateMatrix(),this.wind3Inst.setMatrixAt(e,r.matrix)}this.wind3Inst.instanceMatrix.needsUpdate=!0}}let D=this.time>=6.25&&this.time<10.45;if(this.starburstInst.visible=D,D){for(let e=0;e<this.raySparkCount;e++){let t=this.starburstData[e],n=t.wave===1?6.25:8.25,i=this.time-n;if(i<0||i>t.life){r.scale.set(0,0,0),r.updateMatrix(),this.starburstInst.setMatrixAt(e,r.matrix);continue}let o=i/t.life,s=t.wave===1?1.8:4.5,c=(t.wave===1?3.2:5.5)+this._easeOutCubic(o)*t.speed*t.life*.55*a;r.position.set(t.dir.x*c,s+t.dir.y*c,t.dir.z*c),r.lookAt(r.position.x+t.dir.x,r.position.y+t.dir.y,r.position.z+t.dir.z);let l=1-this._smoothstep(.15,1,o);r.scale.set(l*t.thick,l*t.thick,t.len*(.45+.85*l)*a),r.updateMatrix(),this.starburstInst.setMatrixAt(e,r.matrix)}this.starburstInst.instanceMatrix.needsUpdate=!0}let O=this.time-6.4;if(this.smokeInst.visible=O>=0&&this.time<12.45,this.smokeInst.visible){let e=this._smoothstep(0,.75,O)*(1-this._smoothstep(4.2,6.05,O)),t=(1-this._smoothstep(2,4.4,O))*i;this.smokeInst.material.uniforms.uTime.value=this.time,this.smokeInst.material.uniforms.uAlpha.value=e,this.smokeInst.material.uniforms.uGlowWarmth.value=t;for(let e=0;e<this.smokeCount;e++){let t=this.smokeData[e],n=Math.max(0,O-t.delay),i=this._smoothstep(8.25,9.15,this.time)*18,s=t.dist+n*t.spreadSpeed*.55+i,c=2.5+n*t.riseSpeed,l=t.baseScale*(.58+n*.4)*a;r.position.set(Math.cos(t.ang)*s,c,Math.sin(t.ang)*s),o?r.quaternion.copy(o):r.rotation.set(0,0,0),r.scale.set(l,l*.85,1),r.updateMatrix(),this.smokeInst.setMatrixAt(e,r.matrix)}this.smokeInst.instanceMatrix.needsUpdate=!0}let k=.55+.7*this._smoothstep(6.1,6.6,this.time),A=this._smoothstep(1.85,2.9,this.time)*(1-this._smoothstep(11.75,12.45,this.time))*k*i;this.embers.visible=A>.01,this.embers.material.uniforms.uTime.value=this.time,this.embers.material.uniforms.uIntensity.value=A;let j=this._smoothstep(1.85,2.55,this.time)*(1-this._smoothstep(5.25,6,this.time)),M=.55+.45*this._easeOutCubic(this._clamp01((this.time-1.85)/1.1));this.celestialRingInner.visible=j>.01,this.celestialRingOuter.visible=j>.01,j>.01&&(this.celestialRingInner.scale.setScalar(M),this.celestialRingInner.material.uniforms.uTime.value=this.time,this.celestialRingInner.material.uniforms.uAlpha.value=j,this.celestialRingOuter.scale.setScalar(M*1.04),this.celestialRingOuter.material.uniforms.uTime.value=this.time,this.celestialRingOuter.material.uniforms.uAlpha.value=j*.86);let N=this._smoothstep(3.55,3.95,this.time)*(1-this._smoothstep(5.85,6.55,this.time)),P=this._smoothstep(8.28,8.57,this.time)*(1-this._smoothstep(10.3,11.7,this.time)),F=Math.max(N*.85,P);if(this.skyCloudHalo.visible=F>.01,this.skyCloudHalo.visible){let e=P>N?(.98+this._easeOutCubic(this._clamp01((this.time-8.28)/1.9))*.98)*a:(.5+this._easeOutCubic(this._clamp01((this.time-3.55)/2.5))*.5)*a;this.skyCloudHalo.scale.set(e,1,e),this.skyCloudHalo.material.uniforms.uTime.value=this.time,this.skyCloudHalo.material.uniforms.uAlpha.value=F}let I=this._smoothstep(8.28,8.6,this.time)*(1-this._smoothstep(10.3,11.6,this.time));if(this.orbitRockInst.visible=I>.02,this.orbitRockInst.visible){let e=Math.max(0,this.time-8.25);for(let t=0;t<this.orbitRockCount;t++){let n=this.orbitRockData[t],i=(e*n.speed+n.phase)%1,o=Math.sin(i*Math.PI)*I,s=n.baseAngle+e*n.spinRate,c=13.8*T+n.rExtra*(.45+i*.85),l=1.6+this._easeOutCubic(i)*n.maxY;r.position.set(Math.cos(s)*c,l,Math.sin(s)*c),r.rotation.set(e*n.rx,e*n.ry,s),r.scale.setScalar(n.scale*o*a),r.updateMatrix(),this.orbitRockInst.setMatrixAt(t,r.matrix)}this.orbitRockInst.instanceMatrix.needsUpdate=!0}let L=this._smoothstep(8.25,8.6,this.time)*(1-this._smoothstep(11.5,12.43,this.time))*i;if(this.featherEmberInst.visible=L>.01,this.featherEmberInst.visible){this.featherEmberInst.material.uniforms.uAlpha.value=L;let e=Math.max(0,this.time-8.25);for(let t=0;t<this.featherEmberCount;t++){let n=this.featherEmberData[t],i=(e*n.speed+n.phase)%1,s=Math.sin(i*Math.PI),c=n.baseAngle+e*n.spinRate,l=n.radius*(.65+T*.45)+i*10,u=1.5+i*n.maxY;r.position.set(Math.cos(c)*l,u,Math.sin(c)*l),o?r.quaternion.copy(o):r.rotation.set(0,0,0),r.rotateZ(n.tilt+Math.sin(e*3+n.phase*6.28)*.35),r.scale.set(n.sx*s*a,n.sy*s*a,1),r.updateMatrix(),this.featherEmberInst.setMatrixAt(t,r.matrix)}this.featherEmberInst.instanceMatrix.needsUpdate=!0}let R=0;R=this.time<2?+s:this.time<6.25?1+this._smoothstep(2,2.6,this.time)*1.8+this._smoothstep(2,5.5,this.time)*2.4:this.time<8.25?5.4+Math.exp(-(this.time-6.25)*2.2)*3.8:(Math.exp(-(this.time-8.25)*.95)*13+1.6)*(1-this._smoothstep(10.95,12.45,this.time)),this.vfxLight.intensity=R*i,this.vfxLight.position.y=m?Math.max(6,h+12):18}dispose(){this.root.removeFromParent(),this.root.traverse(e=>{e.isInstancedMesh&&e.dispose()}),this._geometries.forEach(e=>e.dispose()),this._materials.forEach(e=>e.dispose()),this._textures.forEach(e=>e.dispose())}};function p(e={}){return{...Object.fromEntries(Object.entries(d).map(([t,n])=>[t,/^#[0-9a-f]{6}$/i.test(e[t]??``)?e[t]:n])),size:l(e.size,.25,2,1),speed:l(e.speed,.25,2,1),glowIntensity:l(e.glowIntensity,0,3,1),turbulence:l(e.turbulence,0,3,1),blastScale:l(e.blastScale,.5,2,1)}}return e.FIRE_GOD_SWORD=u,e.createFireGodSwordEffect=function(e,n={}){let{duration:r,maxParticles:i}=u,a={start:2,end:1,...e.lifecycle},o=new t.Group;o.name=e.id;let s={position:new t.Vector3(70,80,140),quaternion:new t.Quaternion};s.quaternion.setFromRotationMatrix(new t.Matrix4().lookAt(s.position,new t.Vector3(0,44,0),new t.Vector3(0,1,0)));let c=new t.Vector3,l=new t.Quaternion,d=new t.Quaternion,m=v(n),h=0,g=null,_=!1;function v(e){let t=p(e);return{...t,color:t.flameColor,density:1,detail:1}}o.scale.setScalar(m.size);function y(e){!_&&Number.isFinite(e)&&(h=t.MathUtils.clamp(e,0,r),o.visible=h<r,h>0&&h<r&&(g??=new f(o,m)),h<r&&g?.setTime(h,s))}return{group:o,lifecycle:a,duration:r,maxParticles:i,get settings(){return m},get elapsed(){return h},get finished(){return _||h>=r},get phase(){return this.finished?`finished`:h<a.start?`starting`:h>=r-a.end?`ending`:`active`},seek:y,reset(){y(0)},update(e){!this.finished&&Number.isFinite(e)&&e>0&&y(h+e*m.speed)},setOptions(e={}){_||(m=v({...m,...e}),o.scale.setScalar(m.size),h<r&&g?.setConfig(m,s))},render(e,t,n){if(!_&&h<r){let{position:e,quaternion:t}=s;o.worldToLocal(n.getWorldPosition(c)),o.getWorldQuaternion(d).invert(),n.getWorldQuaternion(l).premultiply(d);let r=1-Math.abs(t.dot(l))>1e-10,i=Math.abs(Math.atan2(e.x,e.z)-Math.atan2(c.x,c.z))>1e-4;e.copy(c),t.copy(l),(r||i)&&g?.setTime(h,s)}e.render(t,n)},dispose(){_||(_=!0,o.visible=!1,o.removeFromParent(),g?.dispose(),g=null)}}},e.normalizeFireGodSwordOptions=p,e})({},e);t.FIRE_GOD_SWORD;var n=t.createFireGodSwordEffect;t.normalizeFireGodSwordOptions;var r={coreColor:`#fff5c4`,flameColor:`#ff7a14`,deepColor:`#9c1224`,cloudColor:`#1c141d`,size:1,speed:1,glowIntensity:1,turbulence:1,blastScale:1};function i(e={}){return n({id:`fire-god-sword`,lifecycle:{start:2,end:1}},{...r,...e})}export{i as default,r as defaultOptions};