import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);function l(e,t,n,r){return typeof e==`number`&&Number.isFinite(e)?Math.min(n,Math.max(t,e)):r}var u=class e{static AUTHORED_SLASHES=8;static MAX_SLASHES=16;static GLSL_NOISE=`
    vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
    vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
    vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

    float snoise(vec2 v) {
      const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                         -0.577350269189626, 0.024390243902439);
      vec2 i  = floor(v + dot(v, C.yy));
      vec2 x0 = v - i + dot(i, C.xx);
      vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
      vec4 x12 = x0.xyxy + C.xxzz;
      x12.xy -= i1;
      i = mod289(i);
      vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
      vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
      m = m * m;
      m = m * m;
      vec3 x = 2.0 * fract(p * C.www) - 1.0;
      vec3 h = abs(x) - 0.5;
      vec3 ox = floor(x + 0.5);
      vec3 a0 = x - ox;
      m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
      vec3 g;
      g.x = a0.x * x0.x + h.x * x0.y;
      g.yz = a0.yz * x12.xz + h.yz * x12.yw;
      return 130.0 * dot(m, g);
    }

    float fbm(vec2 p) {
      float f = 0.0;
      f += 0.55 * snoise(p);
      f += 0.30 * snoise(p * 2.13 + vec2(13.7, 7.1));
      f += 0.15 * snoise(p * 4.31 + vec2(3.2, 19.4));
      return f;
    }
  `;static QUALITY_PROFILES={high:{particleScale:1,useAura:!0,burstPerHit:5,lights:!1},medium:{particleScale:.65,useAura:!1,burstPerHit:5,lights:!1},low:{particleScale:.4,useAura:!1,burstPerHit:3,lights:!1}};static _getSharedNoiseTexture(){if(e._sharedNoiseTex)return e._sharedNoiseTex;let n=new Uint8Array(262144),r=(e,t,n)=>{let r=(e%n+n)%n,i=(t%n+n)%n,a=Math.imul(r,374761393)+Math.imul(i,668265263)+Math.imul(n,0x55fdc781);return(((a=Math.imul(a^a>>>13,0x4bf19f61))^a>>>16)>>>0)/0xffffffff},i=(e,t,n)=>{let i=e*n,a=t*n,o=Math.floor(i),s=Math.floor(a),c=i-o,l=a-s;c=c*c*(3-2*c),l=l*l*(3-2*l);let u=r(o,s,n),d=r(o+1,s,n),f=r(o,s+1,n),p=r(o+1,s+1,n);return(u+(d-u)*c)*(1-l)+(f+(p-f)*c)*l};for(let e=0;e<256;e++){let t=e/256;for(let r=0;r<256;r++){let a=r/256,o=i(a,t,8)*.65+i(a,t,16)*.35,s=i(a,t,16)*.55+i(a,t,32)*.45,c=i(a,t,4)*.55+i(a,t,8)*.3+i(a,t,16)*.15,l=i(a,t,12)*.65+i(a,t,24)*.35,u=(e*256+r)*4;n[u]=Math.max(0,Math.min(255,Math.round(o*255))),n[u+1]=Math.max(0,Math.min(255,Math.round(s*255))),n[u+2]=Math.max(0,Math.min(255,Math.round(c*255))),n[u+3]=Math.max(0,Math.min(255,Math.round(l*255)))}}let a=new t.DataTexture(n,256,256,t.RGBAFormat);return a.wrapS=t.RepeatWrapping,a.wrapT=t.RepeatWrapping,a.minFilter=t.LinearFilter,a.magFilter=t.LinearFilter,a.generateMipmaps=!1,a.needsUpdate=!0,e._sharedNoiseTex=a,a}constructor(n={}){this.duration=n.duration||2.4,this.enableLights=n.enableLights!==void 0&&!!n.enableLights,this._noiseTex=e._getSharedNoiseTexture(),this.quality=e.QUALITY_PROFILES[n.quality]?n.quality:`high`,this._qProfile=e.QUALITY_PROFILES[this.quality],this.onComplete=typeof n.onComplete==`function`?n.onComplete:null,this.active=!1,this.elapsed=0,this.origin=(n.origin||new t.Vector3(...d.origin)).clone(),this.target=(n.target||new t.Vector3(...d.target)).clone(),this.flightDir=new t.Vector3().subVectors(this.target,this.origin).normalize(),this.flightDist=Math.max(.5,this.origin.distanceTo(this.target)),this.flightYaw=Math.atan2(this.flightDir.x,this.flightDir.z),this.params=Object.assign({slashCount:8,stagger:.05,primaryColor:`#0095ff`,coreColor:`#e6ffff`,wakeColor:`#0033cc`,impactColor:`#ffa933`,scale:1,glow:1.15,facetSharpness:1.1,shardDensity:1,wakeLength:1,impactForce:1},n.params||{}),this.root=new t.Group,this.root.name=`EnergyBladeFlyingSlashVFX`,this._dummy=new t.Object3D,this._mat4=new t.Matrix4,this._pos=new t.Vector3,this._scale=new t.Vector3,this._quat=new t.Quaternion,this._euler=new t.Euler,this._v1=new t.Vector3,this._v3=new t.Vector3,this._zero=new t.Vector3(0,0,0),this._mat4B=new t.Matrix4,this._quatB=new t.Quaternion,this._scaleB=new t.Vector3,this._cPrimary=new t.Color(this.params.primaryColor),this._cCore=new t.Color(this.params.coreColor),this._cDeep=new t.Color(this.params.wakeColor),this._cSpark=new t.Color(this.params.impactColor),this._cInk=new t.Color(527386),this._seed=202607,this._materials=[],this._geometries=[],this._slashUnits=[],this._explosionUnits=[],this._activeSlashes=[];for(let t=0;t<e.MAX_SLASHES;t++)this._activeSlashes.push({active:!1,z:0,fade:0,flyClamped:0,roll:0,xOff:0,yOff:0});this._buildAllLayers(),this.setParams(this.params),this.setProgress(.34)}_rand(){return this._seed=this._seed*16807%0x7fffffff,(this._seed-1)/0x7ffffffe}_clamp01(e){return e<0?0:e>1?1:e}_smoothstep(e,t,n){let r=this._clamp01((n-e)/(t-e));return r*r*(3-2*r)}_easeOutCubic(e){return 1-(1-this._clamp01(e))**3}_easeOutQuint(e){return 1-(1-this._clamp01(e))**5}_easeInCubic(e){let t=this._clamp01(e);return t*t*t}getTimingInfo(){return p(f(this.params.slashCount),this.params.stagger)}_unitIndex(t,n){return n>e.AUTHORED_SLASHES&&t>=7?t===n-1?7:t+1:t}_createWatertightRockGeometry(e=.16,n=.14,r=.15){let i=[0,n*1.15,0,e*1.08,n*.25,r*.15,e*.32,n*.35,r*1.05,-e*.92,n*.18,r*.72,-e*1.02,n*.22,-r*.58,e*.28,n*.3,-r*1.02,e*.75,-n*.45,r*.58,-e*.68,-n*.4,r*.64,-e*.62,-n*.48,-r*.6,e*.66,-n*.42,-r*.66,0,-n*1.05,0],a=[[0,2,1],[0,3,2],[0,4,3],[0,5,4],[0,1,5],[1,2,6],[2,3,7],[2,7,6],[3,4,8],[3,8,7],[4,5,9],[4,9,8],[5,1,6],[5,6,9],[10,6,7],[10,7,8],[10,8,9],[10,9,6]],o=[],s=new t.Vector3,c=new t.Vector3,l=new t.Vector3,u=new t.Vector3,d=new t.Vector3,f=new t.Vector3,p=new t.Vector3;for(let e=0;e<a.length;e++){let t=a[e];s.set(i[t[0]*3],i[t[0]*3+1],i[t[0]*3+2]),c.set(i[t[1]*3],i[t[1]*3+1],i[t[1]*3+2]),l.set(i[t[2]*3],i[t[2]*3+1],i[t[2]*3+2]),u.subVectors(c,s),d.subVectors(l,s),f.crossVectors(u,d),p.addVectors(s,c).add(l).multiplyScalar(1/3),f.dot(p)>=0?o.push(t[0],t[1],t[2]):o.push(t[0],t[2],t[1])}let m=new t.BufferGeometry;return m.setAttribute(`position`,new t.Float32BufferAttribute(i,3)),m.setIndex(o),m.computeVertexNormals(),this._geometries.push(m),m}_createVolumetricCrescentGeometry(e=16,n=4,r={}){let i=r.trailScale||1,a=r.radiusScale||1,o=r.flareWidth||.24,s=r.arcHalf===void 0?1.15:r.arcHalf,c=r.halfSpanY||2.45,l=r.zArch||2.65,u=!!r.singleShell,d=[],f=[],p=[],m=u?[0]:[-1,1],h=(e+1)*(n+1),g=Math.cos(s);for(let r=0;r<m.length;r++){let u=m[r];for(let r=0;r<=e;r++){let p=r/e,m=t.MathUtils.lerp(-s,s,p),h=Math.sin(p*Math.PI),_=Math.sin(m)/Math.max(.35,Math.sin(s))*c*a,v=(Math.cos(m)-g)/Math.max(.18,1-g)*l*a,y=.22+.78*h**.75,b=6.6*i*y;for(let e=0;e<=n;e++){let t=e/n,r=v-t*b,i=_*(1-t*.14),a=u*t**.75*o*(.28+.72*h);d.push(a,i,r),f.push(p,t)}}let _=r*h;for(let t=0;t<e;t++)for(let e=0;e<n;e++){let r=_+t*(n+1)+e,i=r+1,a=r+(n+1),o=a+1;u>0?p.push(r,i,o,r,o,a):p.push(r,o,i,r,a,o)}}let _=new t.BufferGeometry;return _.setAttribute(`position`,new t.Float32BufferAttribute(d,3)),_.setAttribute(`uv`,new t.Float32BufferAttribute(f,2)),_.setIndex(p),_.computeVertexNormals(),this._geometries.push(_),_}_buildAllLayers(){this.laneRoot=new t.Group,this.laneRoot.position.copy(this.origin),this.laneRoot.rotation.y=this.flightYaw,this.root.add(this.laneRoot),this.anticipationGroup=new t.Group,this.anticipationGroup.position.set(0,1.85,.2),this.laneRoot.add(this.anticipationGroup),this.impactGroup=new t.Group,this.impactGroup.position.set(0,1.55,this.flightDist),this.laneRoot.add(this.impactGroup),this.bladeLight=this.enableLights?new t.PointLight(this._cPrimary,4.2,24,1.5):null,this.bladeLight&&(this.bladeLight.position.set(0,2.2,1.8),this.laneRoot.add(this.bladeLight)),this.originLight=this.enableLights?new t.PointLight(this._cPrimary,3,14,1.8):null,this.originLight&&(this.originLight.position.set(0,1.2,.5),this.laneRoot.add(this.originLight)),this._buildAnticipationLayers(),this._buildSequentialSlashPool(),this._buildGroundSliceAndContact(),this._buildTailParticlePools(),this._buildPerHitExplosionPools()}_buildAnticipationLayers(){let e=new t.PlaneGeometry(.08,1.5,1,4);e.rotateX(Math.PI/2),this._geometries.push(e),this.vortexMat=new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,uniforms:{uColorA:{value:this._cPrimary.clone()},uColorB:{value:this._cCore.clone()},uAlpha:{value:0}},vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,fragmentShader:`
        uniform vec3 uColorA; uniform vec3 uColorB; uniform float uAlpha; varying vec2 vUv;
        void main() {
          float edge = sin(vUv.x * 3.14159);
          float len = smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.2, vUv.y);
          gl_FragColor = vec4(mix(uColorA, uColorB * 1.35, vUv.y) * 1.3, pow(edge, 1.9) * len * uAlpha);
        }
      `}),this._materials.push(this.vortexMat),this.vortexMesh=new t.InstancedMesh(e,this.vortexMat,26),this.vortexMesh.frustumCulled=!1,this.vortexData=[];for(let e=0;e<26;e++)this.vortexData.push({theta:e/26*Math.PI*2+(this._rand()-.5)*.25,phi:(this._rand()-.5)*Math.PI*.65,startR:1.8+this._rand()*2,delay:this._rand()*.16,spin:(e%2==0?1:-1)*(1.2+this._rand()*.9),len:.75+this._rand()*.85});this.anticipationGroup.add(this.vortexMesh);let n=new t.PlaneGeometry(5.2,5.2);n.rotateX(-Math.PI/2),this._geometries.push(n),this.groundRingMat=new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,uniforms:{uColor:{value:this._cPrimary.clone()},uCore:{value:this._cCore.clone()},uProgress:{value:0},uAlpha:{value:0}},vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        uniform vec3 uColor; uniform vec3 uCore; uniform float uProgress; uniform float uAlpha; varying vec2 vUv;
        void main() {
          vec2 p = vUv * 2.0 - 1.0; float r = length(p); float ang = atan(p.y, p.x);
          float ring1 = smoothstep(0.055, 0.0, abs(r - mix(0.88, 0.20, uProgress)));
          float ring2 = smoothstep(0.025, 0.0, abs(r - mix(0.96, 0.52, uProgress))) * (0.55 + 0.45 * sin(ang * 12.0 + uProgress * 8.0));
          float m = (ring1 * 1.2 + ring2 * 0.85) * smoothstep(1.0, 0.78, r);
          gl_FragColor = vec4(mix(uColor, uCore, ring1 * 0.8), m * uAlpha);
        }
      `}),this._materials.push(this.groundRingMat),this.groundRingMesh=new t.Mesh(n,this.groundRingMat),this.groundRingMesh.position.set(0,.03,.3),this.laneRoot.add(this.groundRingMesh);let r=new t.PlaneGeometry(5.2,5.2);this._geometries.push(r),this.telegraphMat=new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,uniforms:{uColor:{value:this._cPrimary.clone()},uCore:{value:this._cCore.clone()},uGlow:{value:1.15},uAlpha:{value:0},uPhase:{value:0}},vertexShader:`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec4 mvCenter = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          mvCenter.xy += position.xy;
          gl_Position = projectionMatrix * mvCenter;
        }
      `,fragmentShader:`
        uniform vec3 uColor; uniform vec3 uCore; uniform float uGlow; uniform float uAlpha; uniform float uPhase; varying vec2 vUv;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float c = cos(0.32 + uPhase * 0.35), s = sin(0.32 + uPhase * 0.35);
          p = mat2(c, -s, s, c) * p;
          float d = length(p);
          float hRay = exp(-abs(p.y) * 26.0) * exp(-abs(p.x) * 1.6);
          float vRay = exp(-abs(p.x) * 26.0) * exp(-abs(p.y) * 2.2);
          float core = exp(-d * 6.2);
          float halo = exp(-d * 2.5) * 0.42 * uGlow;
          float intensity = (hRay * 1.3 + vRay * 1.0 + core * 1.55 + halo);
          gl_FragColor = vec4(mix(uColor, uCore, clamp(core + hRay * 0.7, 0.0, 1.0)) * intensity, clamp(intensity, 0.0, 1.0) * uAlpha);
        }
      `}),this._materials.push(this.telegraphMat),this.telegraphMesh=new t.Mesh(r,this.telegraphMat),this.telegraphMesh.position.set(0,1.9,.8),this.telegraphMesh.renderOrder=6,this.laneRoot.add(this.telegraphMesh)}_buildSequentialSlashPool(){this.baseBladeMat=new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,uniforms:{uTime:{value:0},uFade:{value:1},uIntensity:{value:1.15},uSharp:{value:1.1},uNoiseTex:{value:this._noiseTex},uColorCore:{value:this._cCore.clone()},uColorMid:{value:this._cPrimary.clone()},uColorDeep:{value:this._cDeep.clone()}},vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        uniform float uTime; uniform float uFade; uniform float uIntensity; uniform float uSharp;
        uniform sampler2D uNoiseTex;
        uniform vec3 uColorCore; uniform vec3 uColorMid; uniform vec3 uColorDeep;
        varying vec2 vUv;
        void main() {
          float u = vUv.x, v = vUv.y;
          vec4 nA = texture2D(uNoiseTex, vec2(u * 1.65, v * 0.34 - uTime * 1.15));
          vec4 nB = texture2D(uNoiseTex, vec2(u * 3.10 + 0.37, v * 0.58 - uTime * 1.75));
          float streak1 = nA.r * 2.0 - 1.0;
          float streak2 = nB.g * 2.0 - 1.0;
          float wisps = nA.b * 2.0 - 1.0;

          float centerWeight = sin(u * 3.14159);
          float edgeThickness = mix(0.055, 0.13, centerWeight);
          float edgeDist = v + streak1 * 0.014;
          float hotCore = smoothstep(edgeThickness, 0.0, edgeDist);
          float crispRim = smoothstep(edgeThickness * 0.48, 0.0, edgeDist);
          float apexBoost = pow(centerWeight, 1.8) * smoothstep(0.45, 0.0, v) * 0.55;

          float tailFade = smoothstep(1.0, 0.08, v + wisps * 0.34);
          float lo = mix(-0.28, -0.05, clamp((uSharp - 0.4) * 0.5, 0.0, 1.0));
          float hi = mix(0.76, 0.52, clamp((uSharp - 0.4) * 0.5, 0.0, 1.0));
          float streakBands = smoothstep(lo, hi, streak1 * 0.65 + streak2 * 0.35);
          float bodyEnergy = tailFade * (0.40 + 0.75 * streakBands);
          float tipFeather = smoothstep(0.0, 0.09, u) * smoothstep(1.0, 0.91, u);

          vec3 col = mix(uColorDeep, uColorMid, clamp(bodyEnergy * 1.15 + hotCore * 0.6, 0.0, 1.0));
          col = mix(col, uColorCore * 1.55, clamp(hotCore * 0.92 + crispRim * 0.65 + apexBoost, 0.0, 1.0));
          col += uColorCore * smoothstep(0.50, 0.86, streak2) * smoothstep(0.85, 0.05, v) * 0.55;

          float alpha = clamp((hotCore * 1.15 + bodyEnergy * 0.80 + apexBoost * 0.6) * tipFeather, 0.0, 1.0) * uFade;
          if (alpha < 0.015) discard;
          gl_FragColor = vec4(col * uIntensity, alpha);
        }
      `}),this._materials.push(this.baseBladeMat),this.baseAuraMat=new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,uniforms:{uTime:{value:0},uFade:{value:1},uIntensity:{value:1.15},uNoiseTex:{value:this._noiseTex},uColorCore:{value:this._cCore.clone()},uColorMid:{value:this._cPrimary.clone()}},vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        uniform float uTime; uniform float uFade; uniform float uIntensity;
        uniform sampler2D uNoiseTex;
        uniform vec3 uColorCore; uniform vec3 uColorMid; varying vec2 vUv;
        void main() {
          float u = vUv.x, v = vUv.y;
          float n = texture2D(uNoiseTex, vec2(u * 0.85, v * 0.28 - uTime * 0.75)).b * 2.0 - 1.0;
          float centerW = sin(u * 3.14159);
          float edgeGlow = exp(-v * 4.2) * (0.55 + 0.45 * centerW);
          float softBody = smoothstep(0.95, 0.0, v + n * 0.25) * 0.22;
          float tipMask = smoothstep(0.0, 0.10, u) * smoothstep(1.0, 0.90, u);
          float alpha = (edgeGlow * 0.42 + softBody) * tipMask * uFade;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(mix(uColorMid, uColorCore, exp(-v * 9.0) * 0.7) * uIntensity, alpha);
        }
      `}),this._materials.push(this.baseAuraMat),this.baseInkMat=new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,uniforms:{uTime:{value:0},uFade:{value:1},uNoiseTex:{value:this._noiseTex},uColorInk:{value:this._cInk.clone()}},vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        uniform float uTime; uniform float uFade; uniform sampler2D uNoiseTex; uniform vec3 uColorInk; varying vec2 vUv;
        void main() {
          float u = vUv.x, v = vUv.y;
          float bandMask = smoothstep(0.11, 0.22, v) * smoothstep(0.86, 0.32, v);
          float arcMask = smoothstep(0.08, 0.22, u) * smoothstep(0.92, 0.78, u);
          float shape = texture2D(uNoiseTex, vec2(u * 1.25, v * 0.45 - uTime * 0.95)).a;
          float alpha = smoothstep(0.56, 0.65, shape) * bandMask * arcMask * 0.72 * uFade;
          if (alpha < 0.02) discard;
          gl_FragColor = vec4(uColorInk, alpha);
        }
      `}),this._materials.push(this.baseInkMat),this.baseRibbonMat=new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,uniforms:{uTime:{value:0},uFade:{value:1},uIntensity:{value:1.15},uColorCore:{value:this._cCore.clone()},uColorMid:{value:this._cPrimary.clone()}},vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        uniform float uTime; uniform float uFade; uniform float uIntensity;
        uniform vec3 uColorCore; uniform vec3 uColorMid; varying vec2 vUv;
        ${e.GLSL_NOISE}
        void main() {
          float t = vUv.x, w = abs(vUv.y - 0.5) * 2.0;
          float n = snoise(vec2(t * 5.0 - uTime * 8.5, vUv.y * 4.5));
          float alpha = smoothstep(1.0, 0.0, w + n * 0.38) * smoothstep(0.0, 0.12, t) * smoothstep(1.0, 0.15, t) * 0.50 * uFade;
          if (alpha < 0.015) discard;
          gl_FragColor = vec4(mix(uColorMid, uColorCore, smoothstep(0.65, 0.0, w) * 0.55) * uIntensity, alpha);
        }
      `}),this._materials.push(this.baseRibbonMat);let n=[{roll:.04,pitch:0,xOff:0,yOff:.15,scaleMul:.78,arcHalf:.92,halfSpanY:2.05,zArch:1.95,trailScale:.85,boomScale:.72,seed:0},{roll:-.68,pitch:-.04,xOff:.55,yOff:.35,scaleMul:1.04,arcHalf:1.32,halfSpanY:2.45,zArch:3.15,trailScale:1.06,boomScale:.82,seed:1.7},{roll:.56,pitch:.04,xOff:-.55,yOff:.45,scaleMul:.86,arcHalf:.84,halfSpanY:1.9,zArch:2.65,trailScale:.8,boomScale:.76,seed:3.1},{roll:-1.28,pitch:.05,xOff:.8,yOff:.65,scaleMul:1.14,arcHalf:1.42,halfSpanY:2.65,zArch:3.45,trailScale:1.15,boomScale:.88,seed:4.8},{roll:1.18,pitch:-.05,xOff:-.75,yOff:.55,scaleMul:.94,arcHalf:1.24,halfSpanY:2.55,zArch:2.25,trailScale:.96,boomScale:.8,seed:6.2},{roll:-.36,pitch:.03,xOff:.3,yOff:.25,scaleMul:.82,arcHalf:.76,halfSpanY:1.8,zArch:2.95,trailScale:.88,boomScale:.78,seed:7.9},{roll:.38,pitch:-.04,xOff:-.35,yOff:.35,scaleMul:1.08,arcHalf:1.28,halfSpanY:2.5,zArch:2.85,trailScale:1.08,boomScale:.86,seed:9.4},{roll:-.14,pitch:0,xOff:0,yOff:.25,scaleMul:1.24,arcHalf:1.38,halfSpanY:2.75,zArch:3.55,trailScale:1.22,boomScale:1.22,seed:11.2}];this._appendSlash=e=>{let r=n[e%n.length],i=e<n.length?r:{...r,roll:-r.roll+(e%2?-.16:.18),pitch:-r.pitch+.025,xOff:-r.xOff,scaleMul:r.scaleMul*(e===15?.82:.94),arcHalf:r.arcHalf*.93,zArch:r.zArch*1.08,seed:r.seed+13.7},a=this._createVolumetricCrescentGeometry(16,4,{trailScale:i.trailScale,radiusScale:1,flareWidth:.24,arcHalf:i.arcHalf,halfSpanY:i.halfSpanY,zArch:i.zArch}),o=this._createVolumetricCrescentGeometry(12,3,{singleShell:!0,trailScale:i.trailScale*1.1,radiusScale:1.045,flareWidth:.54,arcHalf:i.arcHalf,halfSpanY:i.halfSpanY,zArch:i.zArch}),s=this._createVolumetricCrescentGeometry(14,3,{singleShell:!0,trailScale:i.trailScale*.88,radiusScale:.96,flareWidth:.3,arcHalf:i.arcHalf,halfSpanY:i.halfSpanY,zArch:i.zArch}),c=new t.PlaneGeometry(1,1,20,4),l=c.attributes.position;for(let e=0;e<l.count;e++){let t=l.getX(e)+.5,n=l.getY(e),r=-.35-t*7.8*i.trailScale,a=i.halfSpanY*.88-t**1.35*.85+Math.sin(t*4.2+i.seed)*.2+n*(.95-t*.55),o=Math.sin(t*3.5+i.seed)*.24+n*.16;l.setXYZ(e,o,a,r)}c.computeVertexNormals(),this._geometries.push(c);let u=new t.Group,d=new t.Group,f=i.halfSpanY*1.05*Math.abs(Math.cos(i.roll))+.35,p=Math.max(1.85,f+.28)+i.yOff;d.position.set(i.xOff,p,0),d.rotation.set(i.pitch,0,i.roll);let m=this.baseBladeMat.clone(),h=this.baseAuraMat.clone(),g=this.baseInkMat.clone(),_=this.baseRibbonMat.clone();this._materials.push(m,h,g,_);let v=new t.Mesh(s,g);v.renderOrder=1;let y=new t.Mesh(a,m);y.renderOrder=2;let b=new t.Mesh(o,h);b.renderOrder=3;let x=new t.Mesh(c,_);x.renderOrder=3,d.add(v,y,b,x),u.add(d),u.visible=!1,this.laneRoot.add(u);let S=new t.Vector3().fromBufferAttribute(a.attributes.position,0).applyQuaternion(d.quaternion).add(d.position);this._slashUnits.push({group:u,pivot:d,pose:i,contact:S,auraM:b,bladeMat:m,auraMat:h,inkMat:g,ribMat:_})};for(let e=0;e<n.length;e++)this._appendSlash(e)}_buildGroundSliceAndContact(){let n=this.flightDist+6,r=new t.PlaneGeometry(8.4,n,1,1);r.rotateX(-Math.PI/2),r.translate(0,0,this.flightDist*.5),this._geometries.push(r),this.trenchMaterial=new t.ShaderMaterial({transparent:!0,depthWrite:!1,uniforms:{uTime:{value:0},uStartZ:{value:0},uBladeTipZ:{value:0},uContactX:{value:0},uFade:{value:1},uColorCore:{value:this._cCore.clone()},uColorMid:{value:this._cPrimary.clone()},uColorSpark:{value:this._cSpark.clone()}},vertexShader:`varying vec3 vLocal; void main() { vLocal = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        uniform float uTime; uniform float uStartZ; uniform float uBladeTipZ; uniform float uContactX; uniform float uFade;
        uniform vec3 uColorCore; uniform vec3 uColorMid; uniform vec3 uColorSpark; varying vec3 vLocal;
        ${e.GLSL_NOISE}
        void main() {
          float z = vLocal.z;
          if (z > uBladeTipZ || z < uStartZ - 0.5) discard;
          float distBehind = uBladeTipZ - z;
          float x = abs(vLocal.x - uContactX * (1.0 - smoothstep(0.0, 3.5, distBehind)));
          float startCap = smoothstep(uStartZ - 0.5, uStartZ + 0.7, z);
          float frontCap = smoothstep(uBladeTipZ, uBladeTipZ - 0.55, z);
          float edgeNoise = snoise(vec2(z * 0.75, 1.7)) * 0.34 + snoise(vec2(z * 2.1, 4.2)) * 0.14;
          float width = (1.15 + edgeNoise) * (0.14 + 0.86 * frontCap);
          float trenchMask = smoothstep(width, width * 0.12, x) * startCap * smoothstep(uBladeTipZ, uBladeTipZ - 0.18, z);
          if (trenchMask < 0.02) discard;
          float cracks = smoothstep(0.14, 0.02, abs(snoise(vec2(vLocal.x * 2.4, z * 1.45))));
          float recency = exp(-distBehind * 0.08);
          float thinFissure = smoothstep(0.055, 0.0, x) * recency * frontCap;
          vec3 col = vec3(0.03, 0.035, 0.05) + mix(uColorMid, uColorSpark, 0.35) * cracks * recency * 1.35 + mix(uColorMid, uColorCore, 0.65) * thinFissure * 0.95;
          gl_FragColor = vec4(col, clamp(trenchMask * 0.88 + thinFissure * 0.3, 0.0, 1.0) * uFade);
        }
      `}),this._materials.push(this.trenchMaterial),this.trenchMesh=new t.Mesh(r,this.trenchMaterial),this.trenchMesh.position.y=.02,this.laneRoot.add(this.trenchMesh),this.groundContactGroup=new t.Group,this.laneRoot.add(this.groundContactGroup);let i=new t.PlaneGeometry(.62,13.5,1,1);i.rotateX(-Math.PI/2),i.translate(0,.055,-6.75),this._geometries.push(i),this.seamMaterial=new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,uniforms:{uTime:{value:0},uFade:{value:1},uMaxTrailLen:{value:13.5},uIntensity:{value:1.15},uColorCore:{value:this._cCore.clone()},uColorMid:{value:this._cPrimary.clone()}},vertexShader:`varying vec2 vUv; varying float vLocalZ; void main() { vUv = uv; vLocalZ = position.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        uniform float uTime; uniform float uFade; uniform float uMaxTrailLen; uniform float uIntensity;
        uniform vec3 uColorCore; uniform vec3 uColorMid; varying vec2 vUv; varying float vLocalZ;
        ${e.GLSL_NOISE}
        void main() {
          float distBehind = -vLocalZ;
          if (distBehind < 0.0 || distBehind > uMaxTrailLen) discard;
          float tailToHead = clamp(1.0 - distBehind / uMaxTrailLen, 0.0, 1.0);
          float headToTail = 1.0 - tailToHead;
          float frontPinch = smoothstep(0.0, 0.035, headToTail);
          float needleProfile = pow(tailToHead, 1.85);
          float currentHalfWidth = max(0.012, needleProfile * (0.45 + 0.55 * frontPinch));
          float x = abs(vUv.x - 0.5) * 2.0;
          float flicker = snoise(vec2(distBehind * 2.2 - uTime * 16.0, 2.0)) * 0.08 * needleProfile;
          float nx = max(0.0, x - abs(flicker) * 0.2) / currentHalfWidth;
          float coreLine = smoothstep(0.40, 0.0, nx);
          float tightHalo = exp(-nx * 3.6) * 0.45;
          float tipFlare = exp(-length(vec2(x * 2.8, headToTail * 15.0)) * 2.5) * 0.9 * frontPinch;
          float frontFade = smoothstep(0.0, 0.33, distBehind);
          float alpha = clamp((coreLine + tightHalo) * smoothstep(0.0, 0.07, tailToHead) + tipFlare, 0.0, 1.0) * frontFade * uFade;
          if (alpha < 0.001) discard;
          gl_FragColor = vec4(mix(uColorMid, uColorCore * 1.55, clamp(coreLine * 0.92 + tipFlare * 0.5, 0.0, 1.0)) * uIntensity, alpha);
        }
      `}),this._materials.push(this.seamMaterial),this.seamMesh=new t.Mesh(i,this.seamMaterial),this.groundContactGroup.add(this.seamMesh);let a=new t.PlaneGeometry(3.8,4.8,1,1);a.rotateX(-Math.PI/2),a.translate(0,.075,-.81),this._geometries.push(a),this.headPlowMat=new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,uniforms:{uTime:{value:0},uFade:{value:1},uIntensity:{value:1.15},uColorCore:{value:this._cCore.clone()},uColorMid:{value:this._cPrimary.clone()},uColorSpark:{value:this._cSpark.clone()}},vertexShader:`varying vec3 vLocal; void main() { vLocal = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        uniform float uTime; uniform float uFade; uniform float uIntensity;
        uniform vec3 uColorCore; uniform vec3 uColorMid; uniform vec3 uColorSpark; varying vec3 vLocal;
        ${e.GLSL_NOISE}
        void main() {
          // Fade within the blade contact plane; the outer glow ends sooner than the center.
          float behindTip = -vLocal.z, ax = abs(vLocal.x);
          float inset = 0.27 * ax * ax;
          float frontFade = smoothstep(inset, inset + 0.47, behindTip);
          if (frontFade <= 0.0) discard;
          float dz = 0.12 + behindTip;
          float n1 = snoise(vec2(vLocal.x * 2.8, dz * 2.2 - uTime * 15.0));
          float n2 = snoise(vec2(vLocal.x * 6.2 + 3.1, dz * 4.0 - uTime * 22.0));
          float noseDist = length(vec2(ax * 1.45, (behindTip - 0.36) * 0.92));
          float nosePool = exp(-noseDist * (2.65 - n1 * 0.42));
          float noseHot = exp(-noseDist * 5.2);
          float wingActive = smoothstep(-0.32, 0.18, dz) * smoothstep(3.15, 0.45, dz);
          float bowWing = exp(-abs(ax - (0.14 + pow(max(0.0, dz + 0.12), 0.74) * 0.64) + n1 * 0.11) * 5.6) * wingActive * (0.65 + 0.45 * smoothstep(-0.3, 0.7, n2));
          float crackle = smoothstep(0.58, 0.90, n2) * exp(-noseDist * 2.0) * 0.45;
          float alpha = clamp(nosePool * 0.85 + bowWing * 0.72 + crackle, 0.0, 1.0) * smoothstep(1.88, 1.15, ax) * frontFade * smoothstep(3.25, 1.8, dz) * uFade;
          if (alpha < 0.001) discard;
          vec3 col = mix(uColorMid, uColorCore * 1.55, clamp(noseHot * 0.95 + bowWing * 0.45 + nosePool * 0.35, 0.0, 1.0)) + uColorSpark * crackle * 0.55;
          gl_FragColor = vec4(col * uIntensity, alpha);
        }
      `}),this._materials.push(this.headPlowMat),this.headPlowMesh=new t.Mesh(a,this.headPlowMat),this.headPlowMesh.renderOrder=4,this.groundContactGroup.add(this.headPlowMesh)}_buildTailParticlePools(){this.maxRocks=64;let n=this._createWatertightRockGeometry(.16,.14,.15);this.rockMat=new t.MeshStandardMaterial({color:3882826,roughness:.86,metalness:.14,flatShading:!0}),this._materials.push(this.rockMat),this.rocksMesh=new t.InstancedMesh(n,this.rockMat,this.maxRocks),this.rocksMesh.frustumCulled=!1,this.laneRoot.add(this.rocksMesh),this.rocksData=[];for(let n=0;n<this.maxRocks;n++){let r=n%2==0?1:-1;this.rocksData.push({slashSlot:n%e.AUTHORED_SLASHES,spawnP:this._rand()*.92,x0:r*(.28+this._rand()*.65),y0:.1+this._rand()*.18,zOffset:(this._rand()-.5)*.8,vx:r*(1.4+this._rand()*3),vy:3+this._rand()*4.5,vz:-(1.2+this._rand()*3.5),rot0:new t.Vector3(this._rand()*6,this._rand()*6,this._rand()*6),rotVel:new t.Vector3((this._rand()-.5)*14,(this._rand()-.5)*14,(this._rand()-.5)*14),scale:.45+this._rand()*1.1,life:.46+this._rand()*.34})}this.maxSparks=88;let r=new t.PlaneGeometry(.08,1.05);r.rotateX(Math.PI/2),this._geometries.push(r),this.sparkMat=new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,uniforms:{uColorSpark:{value:this._cSpark.clone()},uIntensity:{value:1.15}},vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,fragmentShader:`
        uniform vec3 uColorSpark; uniform float uIntensity; varying vec2 vUv;
        void main() {
          float core = smoothstep(1.0, 0.0, abs(vUv.x - 0.5) * 2.0) * smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.3, vUv.y);
          if (core < 0.05) discard;
          gl_FragColor = vec4(mix(uColorSpark, vec3(1.0, 0.98, 0.88), core * 0.72) * 1.55 * uIntensity, core);
        }
      `}),this._materials.push(this.sparkMat),this.sparksMesh=new t.InstancedMesh(r,this.sparkMat,this.maxSparks),this.sparksMesh.frustumCulled=!1,this.laneRoot.add(this.sparksMesh),this.sparksData=[];for(let t=0;t<this.maxSparks;t++)this.sparksData.push({slashSlot:t%e.AUTHORED_SLASHES,spawnP:this._rand()*.95,x0:(this._rand()-.5)*.85,y0:.1+this._rand()*.55,vx:(this._rand()-.5)*4.2,vy:1.6+this._rand()*4.4,vz:-(7+this._rand()*10),scale:.55+this._rand()*1.15,life:.16+this._rand()*.24});this.maxNeedles=64;let i=new t.PlaneGeometry(.065,3.6);i.rotateX(Math.PI/2),this._geometries.push(i),this.needleMat=new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,uniforms:{uColorCore:{value:this._cCore.clone()},uColorMid:{value:this._cPrimary.clone()},uIntensity:{value:1.15}},vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,fragmentShader:`
        uniform vec3 uColorCore; uniform vec3 uColorMid; uniform float uIntensity; varying vec2 vUv;
        void main() {
          float w = smoothstep(0.5, 0.0, abs(vUv.x - 0.5));
          float a = w * smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.2, vUv.y);
          if (a < 0.03) discard;
          gl_FragColor = vec4(mix(uColorMid, uColorCore * 1.5, w * 0.75) * uIntensity, a * 0.92);
        }
      `}),this._materials.push(this.needleMat),this.needlesMesh=new t.InstancedMesh(i,this.needleMat,this.maxNeedles),this.needlesMesh.frustumCulled=!1,this.laneRoot.add(this.needlesMesh),this.needlesData=[];for(let t=0;t<this.maxNeedles;t++)this.needlesData.push({slashSlot:t%e.AUTHORED_SLASHES,phase:this._rand(),x:(this._rand()-.5)*2.6,y:.4+this._rand()*4.2,zLag:-(.7+this._rand()*7.5),speed:4.5+this._rand()*7.5,lenScale:.55+this._rand()*1.35,roll:this._rand()*Math.PI});this.maxInkLines=112;let a=new t.PlaneGeometry(.28,6.2);a.rotateX(Math.PI/2),this._geometries.push(a),this.inkLineMat=new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,uniforms:{uColorInk:{value:this._cInk.clone()},uColorAccent:{value:this._cPrimary.clone()}},vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,fragmentShader:`
        uniform vec3 uColorInk; uniform vec3 uColorAccent; varying vec2 vUv;
        void main() {
          // 銳利筆觸收尖的動漫墨水速度線（深墨黑核心＋亮藍青輪廓描邊，在深色舞台上極具銳利辨識度）
          float taper = mix(0.18, 1.0, smoothstep(0.0, 0.72, vUv.y));
          float x = abs((vUv.x * 2.0 - 1.0) / taper);
          float coverage = (1.0 - smoothstep(0.74, 0.96, x)) * smoothstep(0.0, 0.14, vUv.y) * (1.0 - smoothstep(0.84, 1.0, vUv.y));
          float rim = smoothstep(0.32, 0.78, x);
          float a = coverage * mix(0.96, 0.85, rim);
          if (a < 0.05) discard;
          vec3 inkCore = uColorInk * 0.35;
          vec3 rimGlow = mix(vec3(0.55, 0.72, 0.92), uColorAccent * 1.25, 0.65);
          gl_FragColor = vec4(mix(inkCore, rimGlow, rim), a);
        }
      `}),this._materials.push(this.inkLineMat),this.inkLinesMesh=new t.InstancedMesh(a,this.inkLineMat,this.maxInkLines),this.inkLinesMesh.renderOrder=4,this.inkLinesMesh.frustumCulled=!1,this.laneRoot.add(this.inkLinesMesh),this.inkLinesData=[];for(let t=0;t<this.maxInkLines;t++){let n=t%e.AUTHORED_SLASHES,r=Math.floor(t/e.AUTHORED_SLASHES),i=r/13*2-1;this.inkLinesData.push({slashSlot:n,phase:this._rand(),arcPos:i*(.75+this._rand()*.35),sideOff:(r%2==0?1:-1)*(.28+this._rand()*.62),zLag:-(.8+this._rand()*7.2),speed:4+this._rand()*5.5,lenScale:.75+this._rand()*1.25,widthScale:.75+this._rand()*.85})}this.maxStars=48;let o=new t.PlaneGeometry(.68,.68);this._geometries.push(o),this.starMat=new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,uniforms:{uColorCore:{value:this._cCore.clone()},uColorMid:{value:this._cPrimary.clone()},uIntensity:{value:1.15}},vertexShader:`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          mat4 mv = modelViewMatrix * instanceMatrix;
          vec4 center = mv[3];
          center.xy += position.xy * vec2(length(mv[0].xyz), length(mv[1].xyz));
          gl_Position = projectionMatrix * center;
        }
      `,fragmentShader:`
        uniform vec3 uColorCore; uniform vec3 uColorMid; uniform float uIntensity; varying vec2 vUv;
        void main() {
          vec2 p = abs(vUv - 0.5) * 2.0;
          float rays = 0.055 / (p.x * p.y + 0.022) * smoothstep(1.0, 0.05, max(p.x, p.y));
          float core = smoothstep(0.32, 0.0, length(p));
          float alpha = clamp(rays * 0.38 + core, 0.0, 1.0);
          if (alpha < 0.04) discard;
          gl_FragColor = vec4(mix(uColorMid, uColorCore * 1.6, clamp(core + rays * 0.35, 0.0, 1.0)) * uIntensity, alpha);
        }
      `}),this._materials.push(this.starMat),this.starsMesh=new t.InstancedMesh(o,this.starMat,this.maxStars),this.starsMesh.renderOrder=5,this.starsMesh.frustumCulled=!1,this.laneRoot.add(this.starsMesh),this.starsData=[];for(let t=0;t<this.maxStars;t++)this.starsData.push({slashSlot:t%e.AUTHORED_SLASHES,x:(this._rand()-.5)*3.2,y:.4+this._rand()*4.4,zLag:-(.3+this._rand()*9.5),twinkleFreq:8+this._rand()*12,twinklePhase:this._rand()*Math.PI*2,scale:.35+this._rand()*1});let s=new Float32Array(960),c=new Float32Array(320),l=new Float32Array(320),u=new Float32Array(320);this.moteBase=[];for(let t=0;t<320;t++)this.moteBase.push({slashSlot:t%e.AUTHORED_SLASHES,x:(this._rand()-.5)*3,y:.25+this._rand()*4.2,zLag:-(.3+this._rand()*8.5),drift:.65+this._rand()*1.35,yDrift:(this._rand()-.4)*.85}),c[t]=t%3==0?4.5+this._rand()*5:1.8+this._rand()*3,l[t]=this._rand()*Math.PI*2,u[t]=0;let d=new t.BufferGeometry;d.setAttribute(`position`,new t.BufferAttribute(s,3)),d.setAttribute(`aSize`,new t.BufferAttribute(c,1)),d.setAttribute(`aPhase`,new t.BufferAttribute(l,1)),d.setAttribute(`aLife`,new t.BufferAttribute(u,1)),this._geometries.push(d),this.moteMat=new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,uniforms:{uCore:{value:this._cCore.clone()},uPrimary:{value:this._cPrimary.clone()},uTime:{value:0},uAlpha:{value:1}},vertexShader:`
        attribute float aSize; attribute float aPhase; attribute float aLife; uniform float uTime; varying float vTwinkle;
        void main() {
          vTwinkle = (0.48 + 0.52 * sin(uTime * 16.0 + aPhase)) * aLife;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(aSize * (16.5 / max(1.0, -mvPos.z)), 1.0, 48.0);
          gl_Position = projectionMatrix * mvPos;
        }
      `,fragmentShader:`
        uniform vec3 uCore; uniform vec3 uPrimary; uniform float uAlpha; varying float vTwinkle;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          if (d > 1.0 || vTwinkle < 0.01) discard;
          float core = exp(-d * 4.8);
          float halo = exp(-d * 2.1) * 0.45;
          gl_FragColor = vec4(mix(uPrimary * 1.15, uCore * 1.4, core), (core + halo) * vTwinkle * uAlpha);
        }
      `}),this._materials.push(this.moteMat),this.tailMotes=new t.Points(d,this.moteMat),this.tailMotes.renderOrder=5,this.tailMotes.frustumCulled=!1,this.laneRoot.add(this.tailMotes)}_buildPerHitExplosionPools(){let n=new t.PlaneGeometry(9.6,1.65),r=new Float32Array(e.MAX_SLASHES*2);this._scarInstAttr=new t.InstancedBufferAttribute(r,2),n.setAttribute(`aInstData`,this._scarInstAttr),this._geometries.push(n),this.instScarMat=new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,uniforms:{uPrimary:{value:this._cPrimary.clone()},uCore:{value:this._cCore.clone()},uGlow:{value:1.15}},vertexShader:`
        attribute vec2 aInstData;
        varying vec2 vUv; varying vec2 vInstData;
        void main() {
          vUv = uv; vInstData = aInstData;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        uniform vec3 uPrimary; uniform vec3 uCore; uniform float uGlow;
        varying vec2 vUv; varying vec2 vInstData;
        ${e.GLSL_NOISE}
        void main() {
          float uPhase = vInstData.x;
          float uAlpha = vInstData.y;
          if (uAlpha < 0.005) discard;
          vec2 p = vUv * 2.0 - 1.0;
          float spanMask = smoothstep(1.0, 0.12, abs(p.x));
          float n = snoise(vec2(p.x * 8.0, uPhase * 6.0)) * 0.05;
          float razorCore = exp(-abs(p.y + n) * mix(28.0, 14.0, uPhase)) * spanMask;
          float energyEdge = exp(-abs(p.y + n * 1.4) * mix(9.0, 5.0, uPhase)) * spanMask * 0.60;
          float centerFlash = exp(-length(vec2(p.x * 2.4, p.y * 5.2)) * 4.2) * (1.0 - uPhase * 0.78);
          float m = razorCore + energyEdge + centerFlash;
          vec3 col = mix(uPrimary * 1.15, uCore * (1.42 + 0.2 * uGlow), clamp(razorCore * 1.1 + centerFlash * 0.85, 0.0, 1.0));
          gl_FragColor = vec4(col * m, clamp(m, 0.0, 1.0) * uAlpha);
        }
      `}),this._materials.push(this.instScarMat),this.scarInstMesh=new t.InstancedMesh(n,this.instScarMat,e.MAX_SLASHES),this.scarInstMesh.frustumCulled=!1,this.scarInstMesh.renderOrder=6,this.impactGroup.add(this.scarInstMesh),this.instBurstBladeMat=new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,uniforms:{uTime:{value:0},uIntensity:{value:1.15},uSharp:{value:1.1},uNoiseTex:{value:this._noiseTex},uColorCore:{value:this._cCore.clone()},uColorMid:{value:this._cPrimary.clone()},uColorDeep:{value:this._cDeep.clone()}},vertexShader:`
        attribute vec2 aInstData;
        varying vec2 vUv; varying vec2 vInstData;
        void main() {
          vUv = uv; vInstData = aInstData;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        uniform float uTime; uniform float uIntensity; uniform float uSharp;
        uniform sampler2D uNoiseTex;
        uniform vec3 uColorCore; uniform vec3 uColorMid; uniform vec3 uColorDeep;
        varying vec2 vUv; varying vec2 vInstData;
        void main() {
          float uFade = vInstData.x;
          if (uFade < 0.008) discard;
          float tLoc = uTime + vInstData.y;
          float u = vUv.x, v = vUv.y;
          vec4 nA = texture2D(uNoiseTex, vec2(u * 1.65, v * 0.34 - tLoc * 1.15));
          vec4 nB = texture2D(uNoiseTex, vec2(u * 3.10 + 0.37, v * 0.58 - tLoc * 1.75));
          float streak1 = nA.r * 2.0 - 1.0;
          float streak2 = nB.g * 2.0 - 1.0;
          float wisps = nA.b * 2.0 - 1.0;

          float centerWeight = sin(u * 3.14159);
          float edgeThickness = mix(0.055, 0.13, centerWeight);
          float edgeDist = v + streak1 * 0.014;
          float hotCore = smoothstep(edgeThickness, 0.0, edgeDist);
          float crispRim = smoothstep(edgeThickness * 0.48, 0.0, edgeDist);
          float apexBoost = pow(centerWeight, 1.8) * smoothstep(0.45, 0.0, v) * 0.55;

          float tailFade = smoothstep(1.0, 0.08, v + wisps * 0.34);
          float lo = mix(-0.28, -0.05, clamp((uSharp - 0.4) * 0.5, 0.0, 1.0));
          float hi = mix(0.76, 0.52, clamp((uSharp - 0.4) * 0.5, 0.0, 1.0));
          float streakBands = smoothstep(lo, hi, streak1 * 0.65 + streak2 * 0.35);
          float bodyEnergy = tailFade * (0.40 + 0.75 * streakBands);
          float tipFeather = smoothstep(0.0, 0.09, u) * smoothstep(1.0, 0.91, u);

          vec3 col = mix(uColorDeep, uColorMid, clamp(bodyEnergy * 1.15 + hotCore * 0.6, 0.0, 1.0));
          col = mix(col, uColorCore * 1.55, clamp(hotCore * 0.92 + crispRim * 0.65 + apexBoost, 0.0, 1.0));
          col += uColorCore * smoothstep(0.50, 0.86, streak2) * smoothstep(0.85, 0.05, v) * 0.55;

          float alpha = clamp((hotCore * 1.15 + bodyEnergy * 0.80 + apexBoost * 0.6) * tipFeather, 0.0, 1.0) * uFade;
          if (alpha < 0.015) discard;
          gl_FragColor = vec4(col * uIntensity, alpha);
        }
      `}),this.instBurstInkMat=new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,uniforms:{uTime:{value:0},uNoiseTex:{value:this._noiseTex},uColorInk:{value:this._cInk.clone()}},vertexShader:`
        attribute vec2 aInstData;
        varying vec2 vUv; varying vec2 vInstData;
        void main() {
          vUv = uv; vInstData = aInstData;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        uniform float uTime; uniform sampler2D uNoiseTex; uniform vec3 uColorInk;
        varying vec2 vUv; varying vec2 vInstData;
        void main() {
          float uFade = vInstData.x;
          if (uFade < 0.01) discard;
          float tLoc = uTime + vInstData.y;
          float u = vUv.x, v = vUv.y;
          float bandMask = smoothstep(0.11, 0.22, v) * smoothstep(0.86, 0.32, v);
          float arcMask = smoothstep(0.08, 0.22, u) * smoothstep(0.92, 0.78, u);
          float shape = texture2D(uNoiseTex, vec2(u * 1.25, v * 0.45 - tLoc * 0.95)).a;
          float alpha = smoothstep(0.56, 0.65, shape) * bandMask * arcMask * 0.72 * uFade;
          if (alpha < 0.02) discard;
          gl_FragColor = vec4(uColorInk, alpha);
        }
      `}),this._materials.push(this.instBurstBladeMat,this.instBurstInkMat);let i=[{trailScale:.72,radiusScale:.96,flareWidth:.2,arcHalf:1.48,halfSpanY:1.55,zArch:1.35},{trailScale:.42,radiusScale:.92,flareWidth:.14,arcHalf:1.15,halfSpanY:1.35,zArch:1.85},{trailScale:.62,radiusScale:.95,flareWidth:.22,arcHalf:1.62,halfSpanY:1.15,zArch:1.65},{trailScale:.88,radiusScale:1,flareWidth:.24,arcHalf:1.32,halfSpanY:1.75,zArch:1.1},{trailScale:.5,radiusScale:.9,flareWidth:.16,arcHalf:1.05,halfSpanY:.98,zArch:1.45}];this._burstBuckets=i.map(n=>{let r=this._createVolumetricCrescentGeometry(12,3,Object.assign({singleShell:!0},n)),i=new t.InstancedBufferAttribute(new Float32Array(e.MAX_SLASHES*2),2);r.setAttribute(`aInstData`,i);let a=r.clone(),o=new t.InstancedBufferAttribute(new Float32Array(e.MAX_SLASHES*2),2);a.setAttribute(`aInstData`,o),this._geometries.push(a);let s=new t.InstancedMesh(r,this.instBurstBladeMat,e.MAX_SLASHES);s.frustumCulled=!1,s.renderOrder=6,s.visible=!1;let c=new t.InstancedMesh(a,this.instBurstInkMat,e.MAX_SLASHES);return c.frustumCulled=!1,c.renderOrder=4,c.visible=!1,this.impactGroup.add(c,s),{coreMesh:s,inkMesh:c,attrCore:i,attrInk:o,activeCount:0}});let a=[{yaw:-1.35,elev:.42,roll:.85,speed:9.2,scaleMul:.88,delay:0},{yaw:1.28,elev:.56,roll:-.92,speed:10.6,scaleMul:.78,delay:.02},{yaw:.12,elev:.88,roll:.22,speed:11.4,scaleMul:1.02,delay:.01},{yaw:-.68,elev:.22,roll:-1.38,speed:8.4,scaleMul:.68,delay:.04},{yaw:.76,elev:.26,roll:1.42,speed:9.8,scaleMul:.94,delay:.03}],o=new t.Object3D,s=new t.Quaternion,c=new t.Vector3(0,0,1);this._appendExplosion=e=>{let n=this._slashUnits[e].pose,r=new t.Vector3(n.xOff*.35,n.yOff*.3,e%2==0?-.18:.18),l=new t.Quaternion().setFromEuler(new t.Euler(.06,.1,n.roll+Math.PI*.5)),u=[],d=(e%4-1.5)*.32;for(let r=0;r<5;r++){let l=(e+r)%i.length,f=i[l],p=a[r],m=p.yaw+d+(this._rand()-.5)*.45,h=Math.max(.14,Math.min(1.08,p.elev+(this._rand()-.5)*.28)),g=new t.Vector3(Math.sin(m)*Math.cos(h),Math.sin(h),Math.cos(m)*Math.cos(h)).normalize();o.position.set(0,0,0),o.lookAt(g);let _=p.roll+n.roll*.45+(this._rand()-.5)*.5;s.setFromAxisAngle(c,_);let v=o.quaternion.clone().multiply(s);u.push({bucketIdx:l,instIdx:e,dir:g,quat:v,speed:p.speed*(.85+this._rand()*.35),scaleMul:p.scaleMul*(.82+this._rand()*.36),delay:p.delay,halfSpanY:f.halfSpanY})}this._explosionUnits.push({hitOffset:r,scarQuat:l,burstSlashes:u})};for(let t=0;t<e.AUTHORED_SLASHES;t++)this._appendExplosion(t);let l=new t.PlaneGeometry(.045,2.2);l.translate(0,1.1,0),l.rotateX(Math.PI/2),this._geometries.push(l),this.spikeMat=new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,uniforms:{uPrimary:{value:this._cPrimary.clone()},uCore:{value:this._cCore.clone()},uAlpha:{value:.96}},vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,fragmentShader:`
        uniform vec3 uPrimary; uniform vec3 uCore; uniform float uAlpha; varying vec2 vUv;
        void main() {
          float w = smoothstep(0.5, 0.0, abs(vUv.x - 0.5));
          float l = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.08, vUv.y);
          gl_FragColor = vec4(mix(uPrimary * 1.15, uCore * 1.45, w * 0.85), w * l * uAlpha);
        }
      `}),this._materials.push(this.spikeMat),this.piercingSpikes=new t.InstancedMesh(l,this.spikeMat,72),this.piercingSpikes.frustumCulled=!1,this.piercingSpikes.renderOrder=5,this.spikeData=[];for(let n=0;n<72;n++){let r=n%e.AUTHORED_SLASHES,i=this._explosionUnits[r].burstSlashes,a=i[Math.floor(n/e.AUTHORED_SLASHES)%i.length].dir.clone().add(new t.Vector3((this._rand()-.5)*.34,(this._rand()-.5)*.28,(this._rand()-.5)*.34)).normalize();this.spikeData.push({hitSlot:r,dir:a,len:.45+this._rand()*.7,width:.35+this._rand()*.48})}this.impactGroup.add(this.piercingSpikes);let u=new t.PlaneGeometry(.14,2.3);u.translate(0,1.15,0),u.rotateX(Math.PI/2),this._geometries.push(u),this.impactInkSpikes=new t.InstancedMesh(u,this.inkLineMat,48),this.impactInkSpikes.frustumCulled=!1,this.impactInkSpikes.renderOrder=4,this.impactInkData=[];for(let n=0;n<48;n++){let r=n%e.AUTHORED_SLASHES,i=this._explosionUnits[r].burstSlashes,a=i[Math.floor(n/e.AUTHORED_SLASHES)%i.length].dir.clone().add(new t.Vector3((this._rand()-.5)*.28,(this._rand()-.5)*.24,(this._rand()-.5)*.28)).normalize();this.impactInkData.push({hitSlot:r,dir:a,len:.45+this._rand()*.65,width:.36+this._rand()*.42})}this.impactGroup.add(this.impactInkSpikes),this.blastWaveGroup=new t.Group,this.blastWaves=[],this.impactGroup.add(this.blastWaveGroup);let d=this._createWatertightRockGeometry(.14,.12,.13);this.shatterDebris=new t.InstancedMesh(d,this.rockMat,96),this.shatterDebris.frustumCulled=!1,this.shatterData=[];for(let n=0;n<96;n++){let r=(this._rand()-.5)*Math.PI*1.95,i=-.05+this._rand()*1.25,a=4.2+this._rand()*11.2;this.shatterData.push({hitSlot:n%e.AUTHORED_SLASHES,vel:new t.Vector3(Math.sin(r)*Math.cos(i)*a,Math.sin(i)*a+2.4,Math.cos(r)*Math.cos(i)*a*1.15),scale:.4+this._rand()*.98,rotX:this._rand()*6.28,rotY:this._rand()*6.28,spinX:(this._rand()-.5)*16,spinY:(this._rand()-.5)*16})}this.impactGroup.add(this.shatterDebris);let f=new t.PlaneGeometry(3.4,3.4);this._geometries.push(f),this.mistMat=new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,uniforms:{uDeep:{value:this._cDeep.clone()},uPrimary:{value:this._cPrimary.clone()},uPhase:{value:0},uAlpha:{value:0}},vertexShader:`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          mvPos.xy += position.xy * length(vec3(instanceMatrix[0].xyz));
          gl_Position = projectionMatrix * mvPos;
        }
      `,fragmentShader:`
        uniform vec3 uDeep; uniform vec3 uPrimary; uniform float uPhase; uniform float uAlpha; varying vec2 vUv;
        ${e.GLSL_NOISE}
        void main() {
          float d = length(vUv * 2.0 - 1.0); if (d > 1.0) discard;
          float n = fbm(vUv * 4.0 + uPhase * 1.2) * 0.5 + 0.5;
          float soft = pow(1.0 - d, 1.8) * smoothstep(uPhase * 0.78, uPhase * 0.78 + 0.34, n);
          gl_FragColor = vec4(mix(uDeep * 0.8, uPrimary * 0.75, n * 0.55), soft * 0.46 * uAlpha);
        }
      `}),this._materials.push(this.mistMat),this.frostMist=new t.InstancedMesh(f,this.mistMat,32),this.frostMist.frustumCulled=!1,this.frostMist.renderOrder=1,this.mistData=[];for(let n=0;n<32;n++){let r=this._rand()*Math.PI*2,i=.45+this._rand()*3.4;this.mistData.push({hitSlot:n%e.AUTHORED_SLASHES,dir:new t.Vector3(Math.cos(r)*i,.4+this._rand()*2.2,Math.sin(r)*i+.9),scale:.8+this._rand()*1.3})}this.impactGroup.add(this.frostMist);let p=new Float32Array(384),m=new Float32Array(128),h=new Float32Array(128),g=new Float32Array(128);this.emberBase=[];for(let t=0;t<128;t++){let n=this._rand()*Math.PI*2,r=.3+this._rand()*4.6;this.emberBase.push({hitSlot:t%e.AUTHORED_SLASHES,x:Math.cos(n)*r,y:-.4+this._rand()*3,z:Math.sin(n)*r+.5,rise:.8+this._rand()*1.8,sway:(this._rand()-.5)*1.1}),m[t]=2.2+this._rand()*5,h[t]=this._rand()*6.28,g[t]=0}let _=new t.BufferGeometry;_.setAttribute(`position`,new t.BufferAttribute(p,3)),_.setAttribute(`aSize`,new t.BufferAttribute(m,1)),_.setAttribute(`aPhase`,new t.BufferAttribute(h,1)),_.setAttribute(`aLife`,new t.BufferAttribute(g,1)),this._geometries.push(_),this.postEmberMat=this.moteMat.clone(),this._materials.push(this.postEmberMat),this.postEmbers=new t.Points(_,this.postEmberMat),this.postEmbers.frustumCulled=!1,this.postEmbers.renderOrder=6,this.impactGroup.add(this.postEmbers)}setParams(e){Object.assign(this.params,e);let t=f(this.params.slashCount);if(t>this._slashUnits.length){let e=this._seed;this._seed=this._extraBurstSeed??20261123;for(let e=this._slashUnits.length;e<t;e++)this._appendSlash(e),this._appendExplosion(e);this._extraBurstSeed=this._seed,this._seed=e}this._cPrimary.set(this.params.primaryColor),this._cCore.set(this.params.coreColor),this._cDeep.set(this.params.wakeColor),this._cSpark.set(this.params.impactColor),this.bladeLight&&this.bladeLight.color.copy(this._cPrimary),this.originLight&&this.originLight.color.copy(this._cPrimary),this.vortexMat.uniforms.uColorA.value.copy(this._cPrimary),this.vortexMat.uniforms.uColorB.value.copy(this._cCore),this.groundRingMat.uniforms.uColor.value.copy(this._cPrimary),this.groundRingMat.uniforms.uCore.value.copy(this._cCore),this.telegraphMat.uniforms.uColor.value.copy(this._cPrimary),this.telegraphMat.uniforms.uCore.value.copy(this._cCore),this.telegraphMat.uniforms.uGlow.value=this.params.glow;for(let e=0;e<this._slashUnits.length;e++){let t=this._slashUnits[e];t.bladeMat.uniforms.uColorCore.value.copy(this._cCore),t.bladeMat.uniforms.uColorMid.value.copy(this._cPrimary),t.bladeMat.uniforms.uColorDeep.value.copy(this._cDeep),t.bladeMat.uniforms.uIntensity.value=this.params.glow,t.bladeMat.uniforms.uSharp.value=this.params.facetSharpness,t.auraMat.uniforms.uColorCore.value.copy(this._cCore),t.auraMat.uniforms.uColorMid.value.copy(this._cPrimary),t.auraMat.uniforms.uIntensity.value=this.params.glow,t.ribMat.uniforms.uColorCore.value.copy(this._cCore),t.ribMat.uniforms.uColorMid.value.copy(this._cPrimary),t.ribMat.uniforms.uIntensity.value=this.params.glow}this.instScarMat.uniforms.uPrimary.value.copy(this._cPrimary),this.instScarMat.uniforms.uCore.value.copy(this._cCore),this.instScarMat.uniforms.uGlow.value=this.params.glow,this.instBurstBladeMat.uniforms.uColorCore.value.copy(this._cCore),this.instBurstBladeMat.uniforms.uColorMid.value.copy(this._cPrimary),this.instBurstBladeMat.uniforms.uColorDeep.value.copy(this._cDeep),this.instBurstBladeMat.uniforms.uIntensity.value=this.params.glow,this.instBurstBladeMat.uniforms.uSharp.value=this.params.facetSharpness;for(let e=0;e<this.blastWaves.length;e++){let t=this.blastWaves[e].mat;t.uniforms.uColorCore.value.copy(this._cCore),t.uniforms.uColorMid.value.copy(this._cPrimary),t.uniforms.uColorDeep.value.copy(this._cDeep),t.uniforms.uIntensity.value=this.params.glow,t.uniforms.uSharp.value=this.params.facetSharpness}this.trenchMaterial.uniforms.uColorCore.value.copy(this._cCore),this.trenchMaterial.uniforms.uColorMid.value.copy(this._cPrimary),this.trenchMaterial.uniforms.uColorSpark.value.copy(this._cSpark),this.seamMaterial.uniforms.uColorCore.value.copy(this._cCore),this.seamMaterial.uniforms.uColorMid.value.copy(this._cPrimary),this.seamMaterial.uniforms.uIntensity.value=this.params.glow,this.headPlowMat.uniforms.uColorCore.value.copy(this._cCore),this.headPlowMat.uniforms.uColorMid.value.copy(this._cPrimary),this.headPlowMat.uniforms.uColorSpark.value.copy(this._cSpark),this.headPlowMat.uniforms.uIntensity.value=this.params.glow,this.sparkMat.uniforms.uColorSpark.value.copy(this._cSpark),this.sparkMat.uniforms.uIntensity.value=this.params.glow,this.needleMat.uniforms.uColorCore.value.copy(this._cCore),this.needleMat.uniforms.uColorMid.value.copy(this._cPrimary),this.needleMat.uniforms.uIntensity.value=this.params.glow,this.inkLineMat.uniforms.uColorAccent.value.copy(this._cPrimary),this.starMat.uniforms.uColorCore.value.copy(this._cCore),this.starMat.uniforms.uColorMid.value.copy(this._cPrimary),this.starMat.uniforms.uIntensity.value=this.params.glow,this.moteMat.uniforms.uCore.value.copy(this._cCore),this.moteMat.uniforms.uPrimary.value.copy(this._cPrimary),this.postEmberMat.uniforms.uCore.value.copy(this._cCore),this.postEmberMat.uniforms.uPrimary.value.copy(this._cPrimary),this.spikeMat.uniforms.uPrimary.value.copy(this._cPrimary),this.spikeMat.uniforms.uCore.value.copy(this._cCore),this.mistMat.uniforms.uDeep.value.copy(this._cDeep),this.mistMat.uniforms.uPrimary.value.copy(this._cPrimary)}setProgress(t){let n=this._clamp01(t),r=n*this.duration,i=this.params.scale,a=this.params.impactForce,o=r*1.45,{count:s,launchStart:c,flyDur:l,stagger:u,finalHitT:d}=this.getTimingInfo(),f=this._clamp01(n/c),p=+(n>.001)*(1-this._smoothstep(c-.005,c+.025,n));if(this.vortexMesh.visible=p>.005,this.vortexMesh.visible){this.vortexMat.uniforms.uAlpha.value=p*.95;for(let e=0;e<this.vortexData.length;e++){let t=this.vortexData[e],n=this._clamp01((f-t.delay)/(1-t.delay)),r=(.14+t.startR*(1-this._easeInCubic(n)))*i,a=t.theta+n*t.spin;this._v1.set(Math.cos(a)*Math.cos(t.phi)*r,Math.sin(t.phi)*r,Math.sin(a)*Math.cos(t.phi)*r),this._dummy.position.copy(this._v1),this._dummy.lookAt(this._zero);let o=(.55+.75*Math.sin(n*Math.PI))*i;this._dummy.scale.set(o,o,o*t.len),this._dummy.updateMatrix(),this.vortexMesh.setMatrixAt(e,this._dummy.matrix)}this.vortexMesh.instanceMatrix.needsUpdate=!0}this.groundRingMesh.visible=p>.005,this.groundRingMesh.visible&&(this.groundRingMat.uniforms.uProgress.value=f,this.groundRingMat.uniforms.uAlpha.value=p*.88,this.groundRingMesh.scale.setScalar(i));let m=-1/0,h=0,g=-1/0,_=0,v=0,y=0,b=0;for(let e=0;e<this._slashUnits.length;e++)this._slashUnits[e].group.visible=!1;for(let e=0;e<s;e++){let t=this._slashUnits[this._unitIndex(e,s)],r=this._activeSlashes[e],a=c+e*u,d=(n-a)/l,f=this._clamp01(d);if(n>=a-.012&&n<=a+.045){let e=1-Math.abs((n-(a+.006))/.038);y=Math.max(y,this._clamp01(e))}let p=a+l,x=+(n>=a)*(1-this._smoothstep(p,p+.048,n)),S=(d<=1?(.86*f+.14*this._easeOutCubic(f))*.94:.94+Math.min(.1,Math.min(n-p,.045)/l*.36))*this.flightDist-1,C=i*t.pose.scaleMul,w=C*this.params.wakeLength,T=S+t.contact.z*w,E=t.contact.x*C;if(n>=a&&T>m&&(m=T,h=E),x>.005){b++,t.group.visible=!0,t.auraM.visible=this._qProfile.useAura,t.group.position.set(0,0,S),t.group.scale.set(C,C,w);let e=o+t.pose.seed;t.bladeMat.uniforms.uTime.value=e,t.bladeMat.uniforms.uFade.value=x,t.auraMat.uniforms.uTime.value=e,t.auraMat.uniforms.uFade.value=x,t.inkMat.uniforms.uTime.value=e,t.inkMat.uniforms.uFade.value=x,t.ribMat.uniforms.uTime.value=e,t.ribMat.uniforms.uFade.value=x,r.active=!0,r.z=S,r.fade=x,r.flyClamped=f,r.roll=t.pose.roll,r.xOff=t.pose.xOff,r.yOff=t.pose.yOff,T>g&&(g=T,_=E,v=x)}else r.active=!1}this.telegraphMesh.visible=y>.01,this.telegraphMesh.visible&&(this.telegraphMesh.scale.setScalar((.65+.65*y)*i),this.telegraphMat.uniforms.uAlpha.value=y,this.telegraphMat.uniforms.uPhase.value=n*22);let x=this.enableLights&&this._qProfile.lights;this.originLight&&(this.originLight.intensity=x?(p*2.5+y*3.8)*this.params.glow:0),this.groundContactGroup.visible=v>.005,this.groundContactGroup.visible?(this.groundContactGroup.position.set(_,0,g),this.groundContactGroup.scale.set(i,i,i*this.params.wakeLength),this.bladeLight&&this.bladeLight.position.set(0,2.2,g+1.5),this.bladeLight&&(this.bladeLight.intensity=x?4.6*v*this.params.glow:0),this.seamMaterial.uniforms.uTime.value=o,this.seamMaterial.uniforms.uFade.value=v,this.seamMaterial.uniforms.uMaxTrailLen.value=Math.max(.45,Math.min(13.5,(g+.2)/Math.max(.5,i*this.params.wakeLength))),this.headPlowMat.uniforms.uTime.value=o,this.headPlowMat.uniforms.uFade.value=v):this.bladeLight&&(this.bladeLight.intensity=0);let S=+(n>=c)*(1-this._smoothstep(d+.16,.96,n));this.trenchMesh.visible=S>.005&&m>0,this.trenchMesh.visible&&(this.trenchMaterial.uniforms.uTime.value=o,this.trenchMaterial.uniforms.uBladeTipZ.value=m,this.trenchMaterial.uniforms.uContactX.value=h,this.trenchMaterial.uniforms.uFade.value=S),this._updateTailParticles(n,r,s,c,l,u,b>0,i);let C=c+l;if(this.impactGroup.visible=n>=C,this.impactGroup.visible){let t=this._qProfile.burstPerHit;this.instBurstBladeMat.uniforms.uTime.value=o,this.instBurstInkMat.uniforms.uTime.value=o;let d=0;for(let e=0;e<this._burstBuckets.length;e++)this._burstBuckets[e].activeCount=0;for(let e=0;e<s;e++){let r=this._explosionUnits[this._unitIndex(e,s)],o=e===s-1,f=c+e*u+l,p=o?Math.max(.36,1-f):.25,m=(n-f)/p;if(m<0||m>1)continue;let h=this._clamp01(m),g=(o?1.32:this._slashUnits[this._unitIndex(e,s)].pose.boomScale*1.04)*a*i,_=1-this._smoothstep(.08,.46,h);if(_>.005){let e=(.55+.85*this._easeOutQuint(h))*g,t=(1-.55*h)*g;this._pos.set(r.hitOffset.x,r.hitOffset.y+.12,r.hitOffset.z-.25),this._scale.set(e,t,1),this._mat4.compose(this._pos,r.scarQuat,this._scale),this.scarInstMesh.setMatrixAt(d,this._mat4),this._scarInstAttr.setXY(d,h,_*(o?.95:.82)),d++}let v=this._smoothstep(0,.05,h)*(1-this._smoothstep(.46,1,h));if(v>.005){let n=v*(o?1:.94),i=v*(o?.95:.88),a=e*2.13,s=Math.min(t,r.burstSlashes.length);for(let e=0;e<s;e++){let t=r.burstSlashes[e],o=this._clamp01((h-t.delay)/Math.max(.15,1-t.delay));if(o<=.001)continue;let s=this._burstBuckets[t.bucketIdx],c=s.activeCount++,l=this._easeOutCubic(o),u=(.35+l*t.speed)*g,d=t.scaleMul*g*(.78+.28*l),f=r.hitOffset.x+t.dir.x*u,p=r.hitOffset.z+t.dir.z*u,m=-1.42+t.halfSpanY*d*.55,_=Math.max(m,r.hitOffset.y+t.dir.y*u),v=d*(.95+.2*this.params.wakeLength);this._pos.set(f,_,p),this._scale.set(d,d,v),this._mat4.compose(this._pos,t.quat,this._scale),s.coreMesh.setMatrixAt(c,this._mat4),s.attrCore.setXY(c,n,a),this._scaleB.set(d*1.07,d*1.07,v*1.15),this._mat4B.compose(this._pos,t.quat,this._scaleB),s.inkMesh.setMatrixAt(c,this._mat4B),s.attrInk.setXY(c,i,a)}}}this.scarInstMesh.count=d,this.scarInstMesh.visible=d>0,d>0&&(this.scarInstMesh.instanceMatrix.needsUpdate=!0,this._scarInstAttr.needsUpdate=!0);for(let e=0;e<this._burstBuckets.length;e++){let t=this._burstBuckets[e],n=t.activeCount;t.coreMesh.count=n,t.inkMesh.count=n,t.coreMesh.visible=n>0,t.inkMesh.visible=n>0,n>0&&(t.coreMesh.instanceMatrix.needsUpdate=!0,t.inkMesh.instanceMatrix.needsUpdate=!0,t.attrCore.needsUpdate=!0,t.attrInk.needsUpdate=!0)}let f=0;for(let t=0;t<this.spikeData.length;t++){let r=this.spikeData[t],o=(s>e.AUTHORED_SLASHES?t:r.hitSlot)%s,d=o===s-1,p=c+o*u+l,m=d?.24:.14,h=(n-p)/m;if(h>=0&&h<=1){let e=1-this._smoothstep(.28,1,h),t=(d?1.24:this._slashUnits[this._unitIndex(o,s)].pose.boomScale)*a*i,n=this._easeOutQuint(h)*t,c=this._explosionUnits[this._unitIndex(o,s)].hitOffset;this._dummy.position.copy(r.dir).multiplyScalar(.2+n*.95).add(c),this._v3.copy(this._dummy.position).add(r.dir),this._dummy.lookAt(this._v3),this._dummy.scale.set(r.width*e*i,r.width*e*i,r.len*(.35+n*.75)),this._dummy.updateMatrix(),this.piercingSpikes.setMatrixAt(f++,this._dummy.matrix)}}this.piercingSpikes.count=f,this.piercingSpikes.visible=f>0,f>0&&(this.piercingSpikes.instanceMatrix.needsUpdate=!0);let p=-1.42,m=Math.floor(this.shatterData.length*this._clamp01(this.params.shardDensity/1.5)*this._qProfile.particleScale),h=0;for(let t=0;t<m;t++){let r=this.shatterData[t],o=(s>e.AUTHORED_SLASHES?t:r.hitSlot)%s,d=o===s-1,f=c+o*u+l,m=d?Math.max(.32,1-f):.28,g=(n-f)/m;if(g>=0&&g<=1){let e=(n-f)*this.duration,t=1-this._smoothstep(.55,1,g),c=(d?1.15:.85)*a,l=1-Math.min(.48,e*.36),u=this._explosionUnits[this._unitIndex(o,s)].hitOffset,m=u.x+r.vel.x*c*e*l,_=u.z+r.vel.z*c*e*l,v=u.y+r.vel.y*c*e-7.5*e*e;v<p&&(v=p+Math.min(.32,(p-v)*.26*Math.exp(-e*2.5))),this._dummy.position.set(m,v,_),this._dummy.rotation.set(r.rotX+e*r.spinX,r.rotY+e*r.spinY,r.rotX*.5),this._dummy.scale.setScalar(r.scale*t*i),this._dummy.updateMatrix(),this.shatterDebris.setMatrixAt(h++,this._dummy.matrix)}}this.shatterDebris.count=h,this.shatterDebris.visible=h>0,h>0&&(this.shatterDebris.instanceMatrix.needsUpdate=!0);let g=this._clamp01((n-C)/Math.max(.25,1-C)),_=this._smoothstep(0,.06,g)*(1-this._smoothstep(.62,1,g));if(this.frostMist.visible=!1,this.postEmbers.visible=_>.005,this.postEmbers.visible){this.postEmberMat.uniforms.uTime.value=r,this.postEmberMat.uniforms.uAlpha.value=.94;let t=this.postEmbers.geometry.attributes.position,i=this.postEmbers.geometry.attributes.aLife;for(let r=0;r<this.emberBase.length;r++){let o=this.emberBase[r],d=c+(s>e.AUTHORED_SLASHES?r:o.hitSlot)%s*u+l,f=(n-d)/Math.max(.24,1-d);if(f>=0&&f<=1){let e=this._easeOutCubic(f)*a;t.setXYZ(r,o.x*(.35+e*1.15)+Math.sin(f*6+r)*o.sway*.35,o.y+f*o.rise*1.9,o.z*(.35+e*1.15)),i.setX(r,this._smoothstep(0,.08,f)*(1-this._smoothstep(.55,1,f)))}else i.setX(r,0)}t.needsUpdate=!0,i.needsUpdate=!0}let v=0;for(let t=0;t<this.impactInkData.length;t++){let r=this.impactInkData[t],o=(s>e.AUTHORED_SLASHES?t:r.hitSlot)%s,d=o===s-1,f=c+o*u+l,p=d?.24:.14,m=(n-f)/p;if(m>=0&&m<=1){let e=1-this._smoothstep(.35,1,m),t=this._easeOutQuint(m)*(d?1.3:.95)*a*i,n=this._explosionUnits[this._unitIndex(o,s)].hitOffset;this._dummy.position.copy(r.dir).multiplyScalar(.25+t*1.05).add(n),this._v3.copy(this._dummy.position).add(r.dir),this._dummy.lookAt(this._v3),this._dummy.scale.set(r.width*e*i,r.width*e*i,r.len*(.35+t*.75)),this._dummy.updateMatrix(),this.impactInkSpikes.setMatrixAt(v++,this._dummy.matrix)}}this.impactInkSpikes.count=v,this.impactInkSpikes.visible=v>0,v>0&&(this.impactInkSpikes.instanceMatrix.needsUpdate=!0);for(let t=0;t<this.blastWaves.length;t++){let r=this.blastWaves[t],d=(s>e.AUTHORED_SLASHES?t:r.hitSlot)%s,f=d===s-1,p=c+d*u+l,m=f?Math.max(.22,(1-p)*.58):.18,h=(n-p)/m;if(h>=0&&h<=1){let e=1-this._smoothstep(.28,1,h),n=(f?1.25:.85)*a*i,c=this._easeOutQuint(h)*4.6*n,l=this._explosionUnits[this._unitIndex(d,s)].hitOffset;r.mesh.visible=!0,r.mesh.position.copy(r.dir).multiplyScalar(c).add(l),r.mesh.rotation.set(r.baseRot.x,r.baseRot.y+h*.45,r.baseRot.z),r.mesh.scale.setScalar((.68+.58*this._easeOutCubic(h))*n),r.mat.uniforms.uTime.value=o+t,r.mat.uniforms.uFade.value=e*.96}else r.mesh.visible=!1}}}_updateTailParticles(t,n,r,i,a,o,s,c){let l=this._clamp01(this.params.shardDensity/1.5)*this._qProfile.particleScale,u=Math.floor(this.maxRocks*l);for(let t=0;t<this.maxRocks;t++){let s=this.rocksData[t],l=n-(i+(r>e.AUTHORED_SLASHES?t:s.slashSlot)%r*o+s.spawnP*a)*this.duration;if(t<u&&l>0&&l<s.life){let e=(.86*s.spawnP+.14*this._easeOutCubic(s.spawnP))*.94*this.flightDist+1.2+s.zOffset,t=.09,n=Math.sqrt(s.vy*s.vy+44*Math.max(0,s.y0-t)),r=(s.vy+n)/22,i,a,o,u;if(l<=r)i=s.x0+s.vx*l,a=s.y0+s.vy*l-11*l*l,o=e+s.vz*l,u=l;else{let c=l-r,d=n*.36,f=2*d/22;if(c<=f)i=s.x0+s.vx*(r+c*.54),a=t+d*c-11*c*c,o=e+s.vz*(r+c*.54),u=r+c*.52;else{let n=c-f;i=s.x0+s.vx*(r+f*.54+n*.2),a=t,o=e+s.vz*(r+f*.54+n*.2),u=r+f*.52+n*.18}}let d=l/s.life,f=(1-this._smoothstep(.62,1,d))*this._smoothstep(0,.08,d);this._pos.set(i,a,o),this._euler.set(s.rot0.x+s.rotVel.x*u,s.rot0.y+s.rotVel.y*u,s.rot0.z+s.rotVel.z*u),this._quat.setFromEuler(this._euler),this._scale.setScalar(s.scale*f*c),this._mat4.compose(this._pos,this._quat,this._scale)}else this._mat4.makeScale(0,0,0);this.rocksMesh.setMatrixAt(t,this._mat4)}this.rocksMesh.instanceMatrix.needsUpdate=!0;let d=Math.floor(this.maxSparks*l);for(let t=0;t<this.maxSparks;t++){let s=this.sparksData[t],l=n-(i+(r>e.AUTHORED_SLASHES?t:s.slashSlot)%r*o+s.spawnP*a)*this.duration;if(t<d&&l>0&&l<s.life){let e=(.86*s.spawnP+.14*this._easeOutCubic(s.spawnP))*.94*this.flightDist+1.5,t=1-l/s.life;this._pos.set(s.x0+s.vx*l,Math.max(.06,s.y0+s.vy*l-5.5*l*l),e+s.vz*l),this._euler.set(.18,s.vx*.08,0),this._quat.setFromEuler(this._euler),this._scale.set(s.scale*t*c,1,s.scale*(.45+t*.95)*c),this._mat4.compose(this._pos,this._quat,this._scale)}else this._mat4.makeScale(0,0,0);this.sparksMesh.setMatrixAt(t,this._mat4)}this.sparksMesh.instanceMatrix.needsUpdate=!0;for(let t=0;t<this.maxNeedles;t++){let i=this.needlesData[t],a=this._activeSlashes[(r>e.AUTHORED_SLASHES?t:i.slashSlot)%r];if(a&&a.active){let e=(i.phase+n*i.speed*.35)%1,t=a.z+1+(i.zLag-e*3.8)*this.params.wakeLength,r=Math.sin(e*Math.PI)*a.fade;this._pos.set((i.x+a.xOff)*c,(i.y+a.yOff*.5)*c,t),this._euler.set(0,0,i.roll+a.roll),this._quat.setFromEuler(this._euler),this._scale.set(r*1.1*c,1,i.lenScale*(.6+r*.6)*c),this._mat4.compose(this._pos,this._quat,this._scale)}else this._mat4.makeScale(0,0,0);this.needlesMesh.setMatrixAt(t,this._mat4)}this.needlesMesh.instanceMatrix.needsUpdate=!0;for(let t=0;t<this.maxInkLines;t++){let i=this.inkLinesData[t],a=(r>e.AUTHORED_SLASHES?t:i.slashSlot)%r,o=this._activeSlashes[a];if(o&&o.active){let e=this._slashUnits[this._unitIndex(a,r)],t=c*e.pose.scaleMul,s=(i.phase+n*i.speed*.34)%1,l=e.pose.halfSpanY*i.arcPos,u=Math.cos(o.roll),d=Math.sin(o.roll),f=(-l*d+i.sideOff*u)*t+e.pivot.position.x*t,p=Math.max(.18,(l*u+i.sideOff*d)*t+e.pivot.position.y*t),m=o.z+(i.zLag-s*4.5)*this.params.wakeLength*t,h=Math.sin(s*Math.PI)*o.fade;this._pos.set(f,p,m),this._euler.set(0,0,o.roll),this._quat.setFromEuler(this._euler),this._scale.set(h*i.widthScale*t,1,i.lenScale*(.75+h*.55)*t),this._mat4.compose(this._pos,this._quat,this._scale)}else this._mat4.makeScale(0,0,0);this.inkLinesMesh.setMatrixAt(t,this._mat4)}this.inkLinesMesh.instanceMatrix.needsUpdate=!0,this._quat.identity();for(let e=0;e<this.maxStars;e++){let t=this.starsData[e],i=this._activeSlashes[t.slashSlot%r];if(i&&i.active){let e=.25+.75*(.5+.5*Math.sin(n*t.twinkleFreq+t.twinklePhase))**2;this._pos.set((t.x+i.xOff)*c,(t.y+i.yOff*.5)*c,i.z+.9+t.zLag*this.params.wakeLength),this._scale.setScalar(t.scale*e*i.fade*c),this._mat4.compose(this._pos,this._quat,this._scale)}else this._mat4.makeScale(0,0,0);this.starsMesh.setMatrixAt(e,this._mat4)}if(this.starsMesh.instanceMatrix.needsUpdate=!0,this.tailMotes.visible=s,s){this.moteMat.uniforms.uTime.value=n,this.moteMat.uniforms.uAlpha.value=.96;let t=this.tailMotes.geometry.attributes.position,i=this.tailMotes.geometry.attributes.aLife;for(let n=0;n<this.moteBase.length;n++){let a=this.moteBase[n],o=this._activeSlashes[(r>e.AUTHORED_SLASHES?n:a.slashSlot)%r];if(o&&o.active){let e=(o.flyClamped*2.5*a.drift+n*.031)%1;t.setXYZ(n,(a.x+o.xOff)*c,Math.max(.08,(a.y+o.yOff*.5+e*a.yDrift)*c),o.z+.5+(a.zLag*.4-e*6.5)*this.params.wakeLength),i.setX(n,Math.sin(e*Math.PI)*(1-e*.35)*o.fade)}else i.setX(n,0)}t.needsUpdate=!0,i.needsUpdate=!0}}setQuality(t){e.QUALITY_PROFILES[t]&&(this.quality=t,this._qProfile=e.QUALITY_PROFILES[t])}trigger(e,t){return e&&this.origin.copy(e),t&&this.target.copy(t),this.flightDir.subVectors(this.target,this.origin),this.flightDist=Math.max(.5,this.flightDir.length()),this.flightDir.divideScalar(this.flightDist),this.flightYaw=Math.atan2(this.flightDir.x,this.flightDir.z),this.laneRoot.position.copy(this.origin),this.laneRoot.rotation.set(0,this.flightYaw,0),this.impactGroup.position.set(0,1.5,this.flightDist),this.root.visible=!0,this.active=!0,this.elapsed=0,this.setProgress(0),this}update(e){if(!this.active)return!1;let t=Math.min(Math.max(e||0,0),.05);this.elapsed+=t;let n=this.elapsed/this.duration;return n>=1?(this.setProgress(1),this.stop(),this.onComplete&&this.onComplete(this),!1):(this.setProgress(n),!0)}stop(){this.active=!1,this.bladeLight&&(this.bladeLight.intensity=0),this.originLight&&(this.originLight.intensity=0),this.root.visible=!1}reset(){this.elapsed=0,this.active=!0,this.root.visible=!0,this.setProgress(0)}prewarm(e,t,n){if(!e||!t||!n)return;let r=this.root.visible;this.root.visible=!0,this.setProgress(.35),e.compile(t,n),this.root.visible=r}dispose(){this.stop(),this.root.parent&&this.root.parent.remove(this.root),this._geometries.forEach(e=>e.dispose()),this._materials.forEach(e=>e.dispose()),this._geometries.length=0,this._materials.length=0}};let d=Object.freeze({duration:2.4,quantity:8,maxQuantity:u.MAX_SLASHES,color:`#0095ff`,seed:202607,origin:Object.freeze([-9.2,0,-3.2]),target:Object.freeze([8.8,0,3])});function f(e){let{quantity:t,maxQuantity:n}=d;return Math.round(l(e,1,n,t))}function p(e,t){let n=.07,r=.145,i=Math.min(t,e>1?.365/(e-1):0),a=n+(e-1)*i;return{count:e,launchStart:n,flyDur:r,stagger:i,finalLaunchT:a,finalHitT:a+r}}function m(e={}){let{color:t}=d;return{color:typeof e.color==`string`&&/^#[0-9a-f]{6}$/i.test(e.color)?e.color:t,quantity:f(e.quantity),size:l(e.size,.25,2,1),speed:l(e.speed,.25,2,1),detail:l(e.detail,.25,2,1),density:l(e.density,.125,1,1)}}return e.ENERGY_BLADE_SLASH=d,e.EnergyBladeFlyingSlashVFX=u,e.bladeImpactTimes=function(e=d.quantity){let{count:t,launchStart:n,flyDur:r,stagger:i}=p(f(e),.05);return Array.from({length:t},(e,t)=>(n+t*i+r)*d.duration)},e.createEnergyBladeFlyingSlashEffect=function(e,n={}){let{duration:r}=d,i=new t.Group,a={...e.lifecycle};i.name=e.id;let o=m(n),s=0,c=!1,l=new u({duration:r,params:{slashCount:o.quantity}});i.add(l.root);function f(){l.root.scale.setScalar(o.size),l.setParams({slashCount:o.quantity,primaryColor:o.color,glow:1.15*o.detail,shardDensity:o.density})}function p(e){s=e,i.visible=s>0&&s<r,i.visible&&l.setProgress(s/r)}return f(),p(0),{group:i,duration:r,lifecycle:a,get settings(){return o},get elapsed(){return s},get finished(){return c||s>=r},get phase(){return this.finished?`finished`:s<a.start?`starting`:s>=r-a.end?`ending`:`active`},update(e){!this.finished&&Number.isFinite(e)&&e>0&&p(Math.min(r,s+e*o.speed))},seek(e){!c&&Number.isFinite(e)&&p(Math.min(r,Math.max(0,e)))},reset(){c||p(0)},setOptions(e={}){c||(o=m({...o,...e}),f(),p(s))},dispose(){c||(c=!0,i.visible=!1,i.removeFromParent(),l.dispose())}}},e.normalizeEnergyBladeFlyingSlashOptions=m,e})({},e);t.ENERGY_BLADE_SLASH;var n=t.EnergyBladeFlyingSlashVFX;t.bladeImpactTimes;var r=t.createEnergyBladeFlyingSlashEffect;t.normalizeEnergyBladeFlyingSlashOptions;var i={color:`#0095ff`,quantity:8,size:1,speed:1,detail:1,density:1};function a(e={}){return r({id:`energy-blade-flying-slash`,lifecycle:{start:.168,end:.43}},{...i,...e})}export{n as EnergyBladeFlyingSlashVFX,a as default,i as defaultOptions};