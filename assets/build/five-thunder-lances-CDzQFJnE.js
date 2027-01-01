import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);function l(e,t,n,r){return typeof e==`number`&&Number.isFinite(e)?Math.min(n,Math.max(t,e)):r}function u(e,t){return typeof e==`string`&&/^#[0-9a-f]{6}$/i.test(e)?e:t}let d=Object.freeze({launch:1.5,impacts:Object.freeze([1.84,2.04,2.24,2.44,2.75]),eruption:4.8,sustainEnd:7.25,duration:8.8}),f=Object.freeze({coreColor:`#fff8e2`,midColor:`#ffb829`,outerColor:`#c44205`});function p(e){let t=Math.sin(e*127.1+311.7)*43758.5453123;return t-Math.floor(t)}function m(e,t,n){return e<t?t:e>n?n:e}function h(e,t,n){return e+(t-e)*n}function g(e,t,n){let r=m((n-e)/(t-e),0,1);return r*r*(3-2*r)}function _(e){let t=1-m(e,0,1);return 1-t*t*t}function v(e){let t=m(e,0,1);return t*t}function y(e){let t=m(e,0,1);return t*t*t}function b(e){let t=m(e,0,1);return t===1?1:1-2**(-10*t)}let x=`
    attribute float aAlpha;
    varying vec2 vUv;
    varying float vAlpha;
    void main() {
      vUv = uv;
      vAlpha = aAlpha;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,S=`
    varying vec2 vUv;
    varying float vAlpha;
    uniform float uOpacity;
    uniform float uBoost;
    uniform float uCoreBias;
    uniform vec3 uCoreColor;
    uniform vec3 uMidColor;
    uniform vec3 uOuterColor;
    void main() {
      if (vAlpha < 0.01) discard;
      float d = abs(vUv.x - 0.5) * 2.0;
      float core = exp(-d * d * 15.0);
      float aura = exp(-d * d * 3.0);
      float endFade = smoothstep(0.0, 0.05, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
      vec3 col = mix(uOuterColor, uMidColor, smoothstep(0.08, 0.58, aura));
      col = mix(col, uCoreColor, smoothstep(0.40, 0.88, core * uCoreBias));
      float alpha = clamp((aura * 0.72 + core * 0.78) * endFade * uOpacity * vAlpha, 0.0, 0.98);
      if (alpha < 0.01) discard;
      gl_FragColor = vec4(col * uBoost, alpha);
    }
  `,C=`
    varying vec2 vUv;
    varying vec3 vNormalW;
    varying vec3 vViewDir;
    varying vec3 vLocalPos;
    void main() {
      vUv = uv;
      vLocalPos = position;
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vNormalW = normalize(mat3(modelMatrix) * normal);
      vViewDir = normalize(cameraPosition - wp.xyz);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,w=`
    attribute vec4 aInstParams;
    varying vec2 vUv;
    varying vec3 vNormalW;
    varying vec3 vViewDir;
    varying vec3 vParams;
    uniform float uTime;
    uniform float uJitter;
    void main() {
      vUv = uv;
      vParams = aInstParams.xyz;
      float seed = aInstParams.w;
      float qt = floor(uTime * 18.0 + seed * 3.7);
      float kinkX = sin(uv.y * 19.0 + qt * 3.7 + seed) * 0.23 + cos(uv.y * 41.0 - qt * 7.1) * 0.11;
      float kinkZ = cos(uv.y * 23.0 - qt * 5.3 - seed) * 0.23 + sin(uv.y * 47.0 + qt * 4.9) * 0.11;
      float wave1 = sin(uv.y * 34.0 - uTime * 42.0 + uv.x * 12.566 + seed) * 0.13;
      float baseFlare = exp(-uv.y * 5.8) * 0.52;
      float cY = aInstParams.z;
      float bulge = exp(-pow((uv.y - cY) * 9.5, 2.0)) * step(0.001, cY) * step(cY, 1.15) * 0.42;
      vec3 displaced = position + normal * (wave1 * uJitter + baseFlare * 0.20 + bulge);
      displaced.x += kinkX * uJitter * smoothstep(0.02, 0.18, uv.y);
      displaced.z += kinkZ * uJitter * smoothstep(0.02, 0.18, uv.y);
      vec4 wp = modelMatrix * instanceMatrix * vec4(displaced, 1.0);
      vNormalW = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
      vViewDir = normalize(cameraPosition - wp.xyz);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `;function T(e,n,r){let i=[new t.Vector2(.001,-e*.46),new t.Vector2(n*.22,-e*.32),new t.Vector2(n*.58,-e*.1),new t.Vector2(+n,e*.1),new t.Vector2(n*.78,e*.26),new t.Vector2(n*.28,e*.43),new t.Vector2(.001,e*.54)],a=new t.LatheGeometry(i,r||12);return a.computeVertexNormals(),a}function E(e){let n=e*.5,r=new Float32Array([-n,-n,0,n,-n,0,n,n,0,-n,n,0,0,-n,-n,0,-n,n,0,n,n,0,n,-n]),i=new Float32Array([0,0,1,0,1,1,0,1,0,0,1,0,1,1,0,1]),a=[0,1,2,0,2,3,4,5,6,4,6,7],o=new t.BufferGeometry;return o.setAttribute(`position`,new t.BufferAttribute(r,3)),o.setAttribute(`uv`,new t.BufferAttribute(i,2)),o.setIndex(a),o}function D(e,n,r,i){let a=new t.SphereGeometry(e||.18,r||5,i||4),o=a.attributes.position,s=new t.Vector3;for(let e=0;e<o.count;e++){s.fromBufferAttribute(o,e);let t=Math.round(s.x*100)*1.3+Math.round(s.y*100)*2.7+Math.round(s.z*100)*4.1;s.multiplyScalar(.72+p(t)*.56),s.y*=n||.65,o.setXYZ(e,s.x,s.y,s.z)}return a.computeVertexNormals(),a}function O(e,n,r){let i=[],a=[],o=[],s=[];for(let t=0;t<e;t++){let c=t/e*Math.PI*2,l=i.length/3,u=t%2==0?1:-1;for(let e=0;e<=r;e++){let t=e/r,d=t*n,f=1-.34*Math.exp(-(((t-.22)*4.5)**2)),p=(2.25+t*1.55+Math.exp(-t*6)*1.5)*f,m=(1.2+Math.sin(t*Math.PI)*1.1)*(1-t*.28),h=c+t*Math.PI*2*2.15*u,g=Math.cos(h),_=Math.sin(h),v=h-.26*u,y=Math.cos(v),b=Math.sin(v),x=p+m;if(i.push(g*p,d,_*p,y*x,Math.max(.05,d-m*.36),b*x),a.push(g,.18,_,y,-.18,b),o.push(0,t,1,t),e<r){let t=l+e*2;s.push(t,t+1,t+2,t+1,t+3,t+2)}}}let c=new t.BufferGeometry;return c.setAttribute(`position`,new t.Float32BufferAttribute(i,3)),c.setAttribute(`normal`,new t.Float32BufferAttribute(a,3)),c.setAttribute(`uv`,new t.Float32BufferAttribute(o,2)),c.setIndex(s),c.computeVertexNormals(),c}function k(e,n){let r=(n+1)*4,i=e*r,a=new Float32Array(i*3),o=new Float32Array(i*2),s=new Float32Array(i),c=[];for(let t=0;t<e;t++){let e=t*r;for(let t=0;t<=n;t++){let r=t/n,i=e+t*4;if(o[(i+0)*2]=0,o[(i+0)*2+1]=r,o[(i+1)*2]=1,o[(i+1)*2+1]=r,o[(i+2)*2]=0,o[(i+2)*2+1]=r,o[(i+3)*2]=1,o[(i+3)*2+1]=r,t<n){let n=e+(t+1)*4;c.push(i+0,i+1,n+0,i+1,n+1,n+0),c.push(i+2,i+3,n+2,i+3,n+3,n+2)}}}let l=new t.BufferGeometry,u=new t.BufferAttribute(a,3),d=new t.BufferAttribute(s,1);return t.DynamicDrawUsage!==void 0&&(u.setUsage(t.DynamicDrawUsage),d.setUsage(t.DynamicDrawUsage)),l.setAttribute(`position`,u),l.setAttribute(`uv`,new t.BufferAttribute(o,2)),l.setAttribute(`aAlpha`,d),l.setIndex(c),l}function A(e,t,n){let r=(n+1)*4,i=e.attributes.position.array,a=e.attributes.aAlpha.array,o=t*r;i.fill(0,o*3,(o+r)*3),a.fill(0,o,o+r)}let j=new t.Vector3,M=new t.Vector3,N=new t.Vector3,P=new t.Vector3,F=new t.Vector3,I=new t.Vector3(0,1,0),L=new t.Vector3(1,0,0),R=new t.Vector3,z=new t.Matrix4,B=new t.Quaternion,V=new t.Euler,H=new t.Vector3,U=new t.Vector3,W=new t.Matrix4;function G(e,t,n,r,i,a,o,s,c,l,u,d){let f=e.attributes.position.array,m=e.attributes.aAlpha.array,h=t*((n+1)*4);N.subVectors(i,r);let g=N.length();if(g<.001||d<=.005){A(e,t,n);return}N.divideScalar(g);let _=Math.abs(N.y)>.92?L:I;P.crossVectors(N,_).normalize(),F.crossVectors(N,P).normalize();let v=s*13.7+c*5.13,y=s*29.3+c*9.41,b=p(v)*6.283185,x=p(y)*6.283185,S=1/n;for(let e=0;e<=n;e++){let t=e*S;R.lerpVectors(r,i,t);let n=Math.sin(t*3.14159265),g=e>>1,_=Math.sin(t*6.283185+b)*.52,C=Math.cos(t*6.283185+x)*.52,w=(p(v+g*3.17)-.5)*1.15,T=(p(y+g*5.23)-.5)*1.15,E=(p(v+e*7.31)-.5)*.55,D=(p(y+e*8.19)-.5)*.55,O=l?n*l:0,k=((_+w+E)*o+O)*n,A=(C+T+D)*o*n,j=R.x+P.x*k+F.x*A,M=R.y+P.y*k+F.y*A,N=R.z+P.z*k+F.z*A,I=a*(u?1-t*.9:.18+.82*n)*(.72+.38*p(s*7.1+e*1.9+c)),L=h+e*4;m[L]=m[L+1]=m[L+2]=m[L+3]=d;let z=L*3,B=P.x*I,V=P.y*I,H=P.z*I,U=F.x*I,W=F.y*I,G=F.z*I;f[z+0]=j-B,f[z+1]=M-V,f[z+2]=N-H,f[z+3]=j+B,f[z+4]=M+V,f[z+5]=N+H,f[z+6]=j-U,f[z+7]=M-W,f[z+8]=N-G,f[z+9]=j+U,f[z+10]=M+W,f[z+11]=N+G}}var K=class{constructor(e,n={}){this.scene=e,this.duration=d.duration,this.group=new t.Group,e.add(this.group),this.quality=n.quality||`high`,this.colors={core:new t.Color(n.coreColor||`#fff8e2`),mid:new t.Color(n.midColor||`#ffb829`),outer:new t.Color(n.outerColor||`#c44205`)},this.jitterScale=l(n.jitterScale,0,4,2),this.energyIntensity=l(n.energyIntensity,.4,1.8,1),this.pillarHeight=l(n.pillarHeight,.4,2,1),this.pillarRadius=l(n.pillarRadius,.4,2,1),this.formationSpread=l(n.formationSpread,.5,1.8,1),this.spearScale=l(n.spearScale,.5,2,1),this.density=l(n.density,.25,1,1),this.burstDuration=l(n.burstDuration,1,6,d.sustainEnd-d.eruption),this._syncDuration(),this._sharedUniforms={uCoreColor:{value:this.colors.core},uMidColor:{value:this.colors.mid},uOuterColor:{value:this.colors.outer}},this._spearCenters=[];for(let e=0;e<5;e++)this._spearCenters.push(new t.Vector3);this._waveStarts=[4.8,5.18,5.62,6.15],this._ringSpecs=[{y:2.6,maxR:6.2,tiltX:Math.PI*.5+.04,tiltY:.03},{y:7.4,maxR:9.4,tiltX:Math.PI*.5+.22,tiltY:.12},{y:11.8,maxR:8.4,tiltX:Math.PI*.5-.25,tiltY:-.14},{y:16.4,maxR:11.2,tiltX:Math.PI*.5+.06,tiltY:-.05},{y:20.8,maxR:14,tiltX:Math.PI*.5-.03,tiltY:.02}],this._lastSpearArcKey=-1,this._lastChargeKey=-1,this._lastDetKey=-1,this._lastBranchKey=-1,this._lastParamSig=``,this._buildAllLayers(),this._applyFormation(),this.setQuality(this.quality)}_syncDuration(){let e=d.duration-d.sustainEnd;this.duration=d.eruption+this.burstDuration+e}_mapTimeline(e){let t=m(e,0,this.duration),n=d.sustainEnd-d.eruption;if(Math.abs(this.burstDuration-n)<1e-6)return m(t,0,d.duration);if(t<=d.eruption)return t;let r=d.eruption+this.burstDuration;return t<=r?d.eruption+(t-d.eruption)/this.burstDuration*n:m(d.sustainEnd+(t-r),0,d.duration)}_applyFormation(){let e=this.formationSpread,t=this.spearScale;for(let n=0;n<5;n++){let r=this.spearConfigs[n],i=this._baseTargets[n];n>0?r.targetPos.set(i.x*e,i.y,1.6+(i.z-1.6)*e):r.targetPos.copy(i),this._spearDirs[n].subVectors(r.targetPos,r.spawnPos).normalize(),this._spearPlantedPos[n].copy(r.targetPos).addScaledVector(this._spearDirs[n],-r.length*t*.22),this._spearQuats[n].setFromUnitVectors(I,this._spearDirs[n])}this.groundDecal&&this.groundDecal.scale.set(e,1,e),this._lastParamSig=``}_applyCounts(){let e=(this.quality===`low`?.55:this.quality===`medium`?.78:1)*this.density;this._activeClouds=Math.max(8,Math.round(this.cloudCount*e)),this._activeSparks=Math.max(36,Math.round(this.sparkCount*e)),this._activeDebris=Math.max(8,Math.round(this.debrisCount*e)),this._activeWisps=Math.max(6,Math.round(this.wispCount*e)),this.cloudInst.count=this._activeClouds,this.sparkInst.count=this._activeSparks,this.debrisInst.count=this._activeDebris,this.wispInst.count=this._activeWisps,this._lastParamSig=``}setQuality(e){this.quality=e,this._applyCounts()}setTunables(e){let t=!1,n=!1;e.energyIntensity!==this.energyIntensity&&(this.energyIntensity=e.energyIntensity),e.jitterScale!==this.jitterScale&&(this.jitterScale=e.jitterScale),e.pillarHeight!==this.pillarHeight&&(this.pillarHeight=e.pillarHeight),e.pillarRadius!==this.pillarRadius&&(this.pillarRadius=e.pillarRadius),e.formationSpread!==this.formationSpread&&(this.formationSpread=e.formationSpread,t=!0),e.spearScale!==this.spearScale&&(this.spearScale=e.spearScale,t=!0),e.density!==this.density&&(this.density=e.density,n=!0),e.burstDuration!==this.burstDuration&&(this.burstDuration=e.burstDuration,this._syncDuration()),t&&this._applyFormation(),n&&this._applyCounts(),this._lastParamSig=``}setColors(e,t,n){this.colors.core.set(e),this.colors.mid.set(t),this.colors.outer.set(n),this.sparkMat&&this.sparkMat.color.copy(this.colors.mid),this.debrisEmissiveMat&&this.debrisEmissiveMat.emissive.copy(this.colors.outer),this.pointLight&&this.pointLight.color.copy(this.colors.mid)}_buildAllLayers(){this.spearConfigs=[{isGreat:!0,length:9.8,radius:.175,spawnPos:new t.Vector3(0,16.5,-20.5),targetPos:new t.Vector3(0,0,1.6),formStart:0,formEnd:.85,launchStart:2.3,impactTime:d.impacts[4],haloScale:0},{isGreat:!1,length:5.8,radius:.086,spawnPos:new t.Vector3(-2.6,15.6,-20),targetPos:new t.Vector3(-.65,0,8.95),formStart:.72,formEnd:1.25,launchStart:1.5,impactTime:d.impacts[0],haloScale:1.52},{isGreat:!1,length:5.8,radius:.086,spawnPos:new t.Vector3(2.6,15.6,-20),targetPos:new t.Vector3(.65,0,-5.75),formStart:.82,formEnd:1.32,launchStart:1.7,impactTime:d.impacts[1],haloScale:1.52},{isGreat:!1,length:5.3,radius:.078,spawnPos:new t.Vector3(-4.6,14.2,-19.2),targetPos:new t.Vector3(-7.35,0,.95),formStart:.92,formEnd:1.42,launchStart:1.9,impactTime:d.impacts[2],haloScale:1.38},{isGreat:!1,length:5.3,radius:.078,spawnPos:new t.Vector3(4.6,14.2,-19.2),targetPos:new t.Vector3(7.35,0,2.25),formStart:1,formEnd:1.5,launchStart:2.1,impactTime:d.impacts[3],haloScale:1.38}],this._baseTargets=this.spearConfigs.map(e=>e.targetPos.clone()),this._spearDirs=this.spearConfigs.map(e=>new t.Vector3().subVectors(e.targetPos,e.spawnPos).normalize()),this._spearPlantedPos=this.spearConfigs.map((e,n)=>new t.Vector3().copy(e.targetPos).addScaledVector(this._spearDirs[n],-e.length*.22)),this._spearQuats=this._spearDirs.map(e=>new t.Quaternion().setFromUnitVectors(I,e));let e=T(1,1,12);this._spearOuterParams=new Float32Array(20),e.setAttribute(`aInstParams`,new t.InstancedBufferAttribute(this._spearOuterParams,4)),this.spearOuterMat=new t.ShaderMaterial({vertexShader:`
    attribute vec4 aInstParams;
    varying vec2 vUv;
    varying vec3 vNormalW;
    varying vec3 vViewDir;
    varying vec3 vParams;
    uniform float uTime;
    uniform float uJitter;
    void main() {
      vUv = uv;
      vParams = aInstParams.xyz;
      vec3 pos = position;
      float edgeMask = sin(uv.y * 3.14159);
      float pulse = sin(uv.y * 32.0 - uTime * 36.0) * 0.014 * uJitter * (0.45 + aInstParams.z * 0.9);
      pos.xz += normal.xz * pulse * edgeMask;
      vec4 wp = modelMatrix * instanceMatrix * vec4(pos, 1.0);
      vNormalW = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
      vViewDir = normalize(cameraPosition - wp.xyz);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,fragmentShader:`
    varying vec2 vUv;
    varying vec3 vNormalW;
    varying vec3 vViewDir;
    varying vec3 vParams;
    uniform float uTime;
    uniform vec3 uCoreColor;
    uniform vec3 uMidColor;
    uniform vec3 uOuterColor;
    
    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }
    float fbm(vec2 p) {
      float v = 0.57 * vnoise(p);
      p = p * 2.05 + vec2(17.1, 31.7);
      v += 0.285 * vnoise(p);
      p = p * 2.05 + vec2(17.1, 31.7);
      v += 0.145 * vnoise(p);
      return v;
    }
    float fbm2(vec2 p) {
      return 0.667 * vnoise(p) + 0.333 * vnoise(p * 2.07 + vec2(17.1, 31.7));
    }
  
    void main() {
      float uOpacity = vParams.x;
      if (uOpacity < 0.01) discard;
      float uDissolve = vParams.y;
      float uCharge = vParams.z;
      float ndv = abs(dot(normalize(vNormalW), normalize(vViewDir)));
      float fresnel = pow(1.0 - ndv, 2.0);
      float n1 = fbm2(vec2(vUv.x * 5.0, vUv.y * 10.0 - uTime * 8.0));
      float n2 = fbm2(vec2(vUv.x * 11.0 + 3.1, vUv.y * 18.0 - uTime * 14.5));
      float streak = smoothstep(0.30, 0.80, n1 * 0.62 + n2 * 0.52);

      float erode = smoothstep(uDissolve - 0.16, uDissolve + 0.08, n1 * 0.52 + vUv.y * 0.55);
      if (erode < 0.02) discard;

      float coreFactor = pow(ndv, 2.1) * (0.72 + 0.42 * streak) + smoothstep(0.80, 1.0, vUv.y) * 0.28;
      coreFactor += uCharge * 0.25 * (0.5 + 0.5 * sin(uTime * 28.0 + vUv.y * 14.0));

      vec3 col = mix(uOuterColor, uMidColor, smoothstep(0.08, 0.58, ndv + streak * 0.30));
      col = mix(col, uCoreColor, smoothstep(0.62, 1.15, coreFactor));
      col += uOuterColor * fresnel * (0.75 + streak * 0.45);

      float tipFade = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.96, vUv.y);
      float alpha = clamp((0.68 + 0.32 * coreFactor) * tipFade * erode * uOpacity, 0.0, 1.0);
      gl_FragColor = vec4(col * (0.98 + uCharge * 0.28), alpha);
    }
  `,uniforms:{uTime:{value:0},uJitter:{value:1},...this._sharedUniforms},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.spearOuterInst=new t.InstancedMesh(e,this.spearOuterMat,5),this.spearOuterInst.frustumCulled=!1,this.group.add(this.spearOuterInst);let n=T(.96,.34,10);this._spearCoreOps=new Float32Array(5),n.setAttribute(`aInstOpacity`,new t.InstancedBufferAttribute(this._spearCoreOps,1)),this.spearCoreMat=new t.ShaderMaterial({vertexShader:`
    attribute float aInstOpacity;
    varying float vOpacity;
    void main() {
      vOpacity = aInstOpacity;
      gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
    }
  `,fragmentShader:`
    varying float vOpacity;
    uniform vec3 uCoreColor;
    void main() {
      if (vOpacity < 0.01) discard;
      gl_FragColor = vec4(uCoreColor, vOpacity * 0.90);
    }
  `,uniforms:{...this._sharedUniforms},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending}),this.spearCoreInst=new t.InstancedMesh(n,this.spearCoreMat,5),this.spearCoreInst.frustumCulled=!1,this.group.add(this.spearCoreInst);let r=E(1);this._spearFlareOps=new Float32Array(5),r.setAttribute(`aInstOpacity`,new t.InstancedBufferAttribute(this._spearFlareOps,1)),this.spearFlareMat=new t.ShaderMaterial({vertexShader:`
    attribute float aInstOpacity;
    varying vec2 vUv;
    varying float vOpacity;
    void main() {
      vUv = uv;
      vOpacity = aInstOpacity;
      gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
    }
  `,fragmentShader:`
    varying vec2 vUv;
    varying float vOpacity;
    uniform vec3 uCoreColor;
    uniform vec3 uMidColor;
    uniform vec3 uOuterColor;
    void main() {
      if (vOpacity < 0.01) discard;
      vec2 p = vUv * 2.0 - 1.0;
      float r = length(p);
      if (r > 1.0) discard;
      float star = exp(-abs(p.x) * 18.0) * exp(-abs(p.y) * 2.8)
                 + exp(-abs(p.y) * 18.0) * exp(-abs(p.x) * 2.8)
                 + exp(-abs(p.x + p.y) * 14.0) * exp(-abs(p.x - p.y) * 4.5) * 0.45
                 + exp(-abs(p.x - p.y) * 14.0) * exp(-abs(p.x + p.y) * 4.5) * 0.45;
      float glow = exp(-r * r * 9.0);
      float v = (glow * 0.78 + star * 0.65) * smoothstep(1.0, 0.25, r);
      vec3 col = mix(uOuterColor, uMidColor, smoothstep(0.08, 0.45, v));
      col = mix(col, uCoreColor, smoothstep(0.55, 1.05, v));
      gl_FragColor = vec4(col * 1.05, clamp(v * vOpacity, 0.0, 0.92));
    }
  `,uniforms:{...this._sharedUniforms},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.spearFlareInst=new t.InstancedMesh(r,this.spearFlareMat,5),this.spearFlareInst.frustumCulled=!1,this.group.add(this.spearFlareInst);let i=new t.PlaneGeometry(2.1,2.1);this._spearHaloParams=new Float32Array(8),i.setAttribute(`aInstParams`,new t.InstancedBufferAttribute(this._spearHaloParams,2)),this.spearHaloMat=new t.ShaderMaterial({vertexShader:`
    attribute vec2 aInstParams;
    varying vec2 vUv;
    varying vec2 vParams;
    void main() {
      vUv = uv;
      vParams = aInstParams;
      gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
    }
  `,fragmentShader:`
    varying vec2 vUv;
    varying vec2 vParams;
    uniform float uTime;
    uniform vec3 uCoreColor;
    uniform vec3 uMidColor;
    uniform vec3 uOuterColor;
    
    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }
    float fbm(vec2 p) {
      float v = 0.57 * vnoise(p);
      p = p * 2.05 + vec2(17.1, 31.7);
      v += 0.285 * vnoise(p);
      p = p * 2.05 + vec2(17.1, 31.7);
      v += 0.145 * vnoise(p);
      return v;
    }
    float fbm2(vec2 p) {
      return 0.667 * vnoise(p) + 0.333 * vnoise(p * 2.07 + vec2(17.1, 31.7));
    }
  
    void main() {
      float uOpacity = vParams.x;
      if (uOpacity < 0.01) discard;
      float uSpin = vParams.y;
      vec2 p = vUv * 2.0 - 1.0;
      float r = length(p);
      if (r > 0.96 || r < 0.32) discard;
      float ang = atan(p.y, p.x);

      float w1 = sin(ang * 2.0 - uTime * uSpin) * 0.018;
      float w2 = cos(ang * 3.0 + uTime * (uSpin * 0.7)) * 0.015;
      float ring1 = exp(-pow((r - (0.64 + w1)) * 34.0, 2.0));
      float ring2 = exp(-pow((r - (0.50 + w2)) * 38.0, 2.0)) * 0.78;
      float ring3 = exp(-pow((r - (0.78 - w1)) * 28.0, 2.0)) * 0.52;

      float spiral1 = sin(ang * 3.0 - uTime * uSpin + r * 18.0) * 0.5 + 0.5;
      float spiral2 = fbm2(vec2(ang * 2.6 + uTime * (uSpin * 0.5), r * 9.5));
      float fineArc = smoothstep(0.58, 0.88, spiral2) * exp(-pow((r - 0.63) * 8.5, 2.0)) * 0.42;

      float energy = ring1 * (0.55 + 0.60 * spiral1)
                   + ring2 * (0.48 + 0.55 * spiral2)
                   + ring3 * (0.40 + 0.50 * (1.0 - spiral1))
                   + fineArc;

      float radialCut = smoothstep(0.96, 0.78, r) * smoothstep(0.32, 0.44, r);
      float intensity = energy * radialCut;
      if (intensity < 0.02) discard;

      vec3 col = mix(uOuterColor, uMidColor, smoothstep(0.08, 0.45, intensity));
      col = mix(col, uCoreColor, smoothstep(0.62, 1.08, intensity));
      gl_FragColor = vec4(col * 0.92, clamp(intensity * 1.15 * uOpacity, 0.0, 0.92));
    }
  `,uniforms:{uTime:{value:0},...this._sharedUniforms},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.spearHaloInst=new t.InstancedMesh(i,this.spearHaloMat,4),this.spearHaloInst.frustumCulled=!1,this.group.add(this.spearHaloInst);let a=new t.CylinderGeometry(.03,.24,4.6,10,1,!0);a.translate(0,-2.3,0),this._trailOps=new Float32Array(5),a.setAttribute(`aInstOpacity`,new t.InstancedBufferAttribute(this._trailOps,1)),this.trailMat=new t.ShaderMaterial({vertexShader:`
    attribute float aInstOpacity;
    varying vec2 vUv;
    varying vec3 vNormalW;
    varying vec3 vViewDir;
    varying float vOpacity;
    uniform float uTime;
    void main() {
      vUv = uv;
      vOpacity = aInstOpacity;
      vec3 pos = position;
      float pulse = sin(uv.y * 32.0 - uTime * 36.0) * 0.007 * sin(uv.y * 3.14159);
      pos.xz += normal.xz * pulse;
      vec4 wp = modelMatrix * instanceMatrix * vec4(pos, 1.0);
      vNormalW = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
      vViewDir = normalize(cameraPosition - wp.xyz);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,fragmentShader:`
    varying vec2 vUv;
    varying vec3 vNormalW;
    varying vec3 vViewDir;
    varying float vOpacity;
    uniform float uTime;
    uniform vec3 uCoreColor;
    uniform vec3 uMidColor;
    uniform vec3 uOuterColor;
    
    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }
    float fbm(vec2 p) {
      float v = 0.57 * vnoise(p);
      p = p * 2.05 + vec2(17.1, 31.7);
      v += 0.285 * vnoise(p);
      p = p * 2.05 + vec2(17.1, 31.7);
      v += 0.145 * vnoise(p);
      return v;
    }
    float fbm2(vec2 p) {
      return 0.667 * vnoise(p) + 0.333 * vnoise(p * 2.07 + vec2(17.1, 31.7));
    }
  
    void main() {
      if (vOpacity < 0.01) discard;
      float ndv = abs(dot(normalize(vNormalW), normalize(vViewDir)));
      float flow = fbm2(vec2(vUv.x * 6.0, vUv.y * 5.0 - uTime * 16.0));
      float streaks = smoothstep(0.28, 0.78, flow);
      float tailGrad = pow(vUv.y, 1.8) * smoothstep(1.0, 0.88, vUv.y);
      float val = streaks * tailGrad * (0.45 + 0.55 * ndv);
      if (val < 0.015) discard;
      vec3 col = mix(uOuterColor, uMidColor, smoothstep(0.1, 0.55, val));
      col = mix(col, uCoreColor, smoothstep(0.65, 1.0, val));
      gl_FragColor = vec4(col * 0.95, clamp(val * vOpacity * 0.85, 0.0, 0.85));
    }
  `,uniforms:{uTime:{value:0},...this._sharedUniforms},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.trailInst=new t.InstancedMesh(a,this.trailMat,5),this.trailInst.frustumCulled=!1,this.group.add(this.trailInst),this.spearArcs=[];for(let e=0;e<5;e++){let t=this.spearConfigs[e].isGreat?3:2;for(let n=0;n<t;n++)this.spearArcs.push({slotIdx:this.spearArcs.length,spearIdx:e,subIdx:n})}this.spearArcSegs=9,this.spearArcGeo=k(this.spearArcs.length,this.spearArcSegs),this.spearArcMat=new t.ShaderMaterial({vertexShader:x,fragmentShader:S,uniforms:{uOpacity:{value:1},uBoost:{value:1.32},uCoreBias:{value:.96},...this._sharedUniforms},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.spearArcMesh=new t.Mesh(this.spearArcGeo,this.spearArcMat),this.spearArcMesh.frustumCulled=!1,this.spearArcMesh.renderOrder=7,this.group.add(this.spearArcMesh);let o=new t.PlaneGeometry(28,28);o.rotateX(-Math.PI/2),this.groundMat=new t.ShaderMaterial({vertexShader:`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,fragmentShader:`
    varying vec2 vUv;
    uniform float uTime;
    uniform float uCrackIntensity;
    uniform float uChargeRing;
    uniform float uScorch;
    uniform vec3 uCoreColor;
    uniform vec3 uMidColor;
    uniform vec3 uOuterColor;
    
    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }
    float fbm(vec2 p) {
      float v = 0.57 * vnoise(p);
      p = p * 2.05 + vec2(17.1, 31.7);
      v += 0.285 * vnoise(p);
      p = p * 2.05 + vec2(17.1, 31.7);
      v += 0.145 * vnoise(p);
      return v;
    }
    float fbm2(vec2 p) {
      return 0.667 * vnoise(p) + 0.333 * vnoise(p * 2.07 + vec2(17.1, 31.7));
    }
  

    float sdSeg(vec2 p, vec2 a, vec2 b) {
      vec2 pa = p - a, ba = b - a;
      float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
      return length(pa - ba * h);
    }
    float crispStroke(float d, float w) {
      return 1.0 - smoothstep(w * 0.38, w, d);
    }
    mat2 rot2(float a) {
      float c = cos(a), s = sin(a);
      return mat2(c, -s, s, c);
    }

    void main() {
      // PlaneGeometry rotated by -PI/2 around X maps vUv.y=1 to -Z and vUv.y=0 to +Z; flip Y so p=(dx/14, +dz/14) aligns strictly with spearConfigs targetPos.
      vec2 p = vec2(vUv.x * 2.0 - 1.0, 1.0 - vUv.y * 2.0);
      float r = length(p);
      if (r > 1.0) discard;
      float ang = atan(p.y, p.x);

      float warp = fbm2(p * 7.0 + vec2(1.3, 2.7)) * 0.36;
      float spokes = abs(sin((ang + warp) * 9.0));
      float spokes2 = abs(sin((ang - warp * 1.4) * 19.0 + 1.1));
      float crackA = smoothstep(0.018, 0.004, spokes) * smoothstep(0.96, 0.10, r);
      float crackB = smoothstep(0.012, 0.0025, spokes2) * smoothstep(0.78, 0.08, r);
      float ringCrack = crispStroke(abs(r - (0.72 + warp * 0.08)), 0.0065) * 0.72;
      float pulse = 0.88 + 0.12 * sin(uTime * 14.0 - r * 14.0);
      float cracks = (crackA * 0.85 + crackB * 0.62 + ringCrack * uScorch) * uCrackIntensity * pulse;

      float circleVis = max(uChargeRing, uScorch);
      float sigil = 0.0;
      if (circleVis > 0.01) {
        // Align seal frame strictly to the 4 flanking satellite pillar axes (angle = 0.08815 rad)
        vec2 pa = rot2(0.08815) * p;
        vec2 aa = abs(pa);
        vec2 q4 = vec2(max(aa.x, aa.y), min(aa.x, aa.y)); // 8-fold octant symmetry (x >= y >= 0)
        vec2 pd = rot2(0.78539816) * pa;
        vec2 ad = abs(pd);

        // 1. Sovereign Outer Astrolabe Rings (crisp architectural double-bevel + outer hairline)
        float rOut0 = crispStroke(abs(r - 0.775), 0.0028) * 0.65;
        float rOutA = crispStroke(abs(r - 0.742), 0.0062) * 1.15;
        float rOutB = crispStroke(abs(r - 0.708), 0.0036) * 0.88;
        float rMidA = crispStroke(abs(r - 0.648), 0.0046) * 0.98;
        float rMidB = crispStroke(abs(r - 0.527), 0.0034) * 0.72; // Passes directly through 4 pillar sockets

        // 2. Counter-Rotating Celestial Graduation Band & Segmented Rune Arcs (r = 0.652..0.705)
        float bandMask = step(0.654, r) * step(r, 0.704);
        float aAst = ang + uTime * 0.22;
        float majorTicks = smoothstep(0.962, 0.988, cos(aAst * 16.0)) * bandMask * 0.95;
        float minorTicks = smoothstep(0.968, 0.992, cos(aAst * 64.0)) * step(0.676, r) * step(r, 0.702) * 0.62;
        float outerBrackets = crispStroke(abs(r - 0.678), 0.0038) * smoothstep(0.32, 0.40, cos((ang - uTime * 0.34) * 8.0)) * 0.78;

        // 3. Inscribed Sacred Rhombus + Nested Double Frame (binds all 4 flanking pillars, ZERO stars)
        float manh = aa.x + aa.y;
        float rhomOuter = crispStroke(abs(manh - 0.527), 0.0056) * 1.12;
        float rhomInner = crispStroke(abs(manh - 0.486), 0.0032) * 0.82;
        // 45-deg counter-rotated square brace forming a regal octagonal sanctuary lattice
        float sqBrace = crispStroke(abs(max(ad.x, ad.y) - 0.456), 0.0042) * 0.86;
        // Precision diamond nodes at the 4 diagonal vertices (45/135/225/315 deg)
        vec2 qd = vec2(max(ad.x, ad.y), min(ad.x, ad.y));
        vec2 diagNodeP = abs(qd - vec2(0.456, 0.0));
        float diagNodeDist = diagNodeP.x + diagNodeP.y;
        float diagNodes = (crispStroke(abs(diagNodeDist - 0.036), 0.0040) * 0.95 + (1.0 - smoothstep(0.010, 0.016, diagNodeDist)) * 1.05);

        // 4. Four Cardinal Twin-Rail Thunder Conduits (central sanctuary -> 4 flanking pillar sockets)
        float cSpine = crispStroke(sdSeg(q4, vec2(0.225, 0.0), vec2(0.392, 0.0)), 0.0048) * 1.05;
        float cRails = crispStroke(sdSeg(q4, vec2(0.242, 0.020), vec2(0.382, 0.020)), 0.0030) * 0.85;
        // Outward energy chevrons along the conduits
        float chev1 = crispStroke(sdSeg(q4, vec2(0.280, 0.036), vec2(0.315, 0.0)), 0.0036) * 0.92;
        float chev2 = crispStroke(sdSeg(q4, vec2(0.330, 0.036), vec2(0.365, 0.0)), 0.0036) * 0.92;
        // Outer cardinal spear-tail finials extending beyond the astrolabe rim
        float finialStem = crispStroke(sdSeg(q4, vec2(0.742, 0.0), vec2(0.875, 0.0)), 0.0052) * 1.08;
        float finialBarb = crispStroke(sdSeg(q4, vec2(0.742, 0.044), vec2(0.815, 0.0)), 0.0036) * 0.88;
        float diagNeedle = crispStroke(sdSeg(vec2(max(ad.x, ad.y), min(ad.x, ad.y)), vec2(0.742, 0.0), vec2(0.825, 0.0)), 0.0038) * 0.78;

        // 5. Central Sanctuary Core Seal (frames the Central Great Pillar)
        float rInA = crispStroke(abs(r - 0.232), 0.0054) * 1.10;
        float rInB = crispStroke(abs(r - 0.204), 0.0032) * 0.84;
        float rCore = crispStroke(abs(r - 0.122), 0.0042) * 0.95;
        float innerRuneArc = crispStroke(abs(r - 0.164), 0.0048) * smoothstep(0.25, 0.34, cos((ang - uTime * 0.75) * 12.0)) * 0.88;
        float coreCross = crispStroke(sdSeg(q4, vec2(0.055, 0.0), vec2(0.198, 0.0)), 0.0042) * 0.95;
        float coreDia = crispStroke(abs(manh - 0.145), 0.0034) * 0.85;

        // 6. Four Flanking Pillar Socket Sub-Seals (exact pillar anchor coordinates)
        float subSeals = 0.0;
        vec2 sPos0 = vec2(-0.0464,  0.5250);
        vec2 sPos1 = vec2( 0.0464, -0.5250);
        vec2 sPos2 = vec2(-0.5250, -0.0464);
        vec2 sPos3 = vec2( 0.5250,  0.0464);
        for (int s = 0; s < 4; s++) {
          vec2 sc = (s == 0) ? sPos0 : ((s == 1) ? sPos1 : ((s == 2) ? sPos2 : sPos3));
          vec2 dp = p - sc;
          float sr = length(dp);
          if (sr < 0.155) {
            vec2 dpa = abs(rot2(0.08815) * dp);
            float sang = atan(dp.y, dp.x);
            float sRingA = crispStroke(abs(sr - 0.138), 0.0054) * 1.15;
            float sRingB = crispStroke(abs(sr - 0.112), 0.0032) * 0.88;
            float sArc = crispStroke(abs(sr - 0.084), 0.0036) * smoothstep(0.20, 0.30, cos((sang + uTime * 0.9) * 8.0)) * 0.85;
            float sDiaLine = crispStroke(abs(dpa.x + dpa.y - 0.105), 0.0036) * 0.92;
            float sReticle = crispStroke(sdSeg(vec2(max(dpa.x, dpa.y), min(dpa.x, dpa.y)), vec2(0.045, 0.0), vec2(0.135, 0.0)), 0.0034) * 0.88;
            float sCore = (1.0 - smoothstep(0.014, 0.024, sr)) * 1.15;
            subSeals += sRingA + sRingB + sArc + sDiaLine + sReticle + sCore;
          }
        }
        sigil = (rOut0 + rOutA + rOutB + rMidA + rMidB + majorTicks + minorTicks + outerBrackets +
                 rhomOuter + rhomInner + sqBrace + diagNodes +
                 cSpine + cRails + chev1 + chev2 + finialStem + finialBarb + diagNeedle +
                 rInA + rInB + rCore + innerRuneArc + coreCross + coreDia + subSeals) * circleVis;
      }

      float total = cracks + sigil;
      if (total < 0.02) discard;

      vec3 col = mix(uOuterColor, uMidColor, smoothstep(0.15, 0.55, total));
      col = mix(col, uCoreColor, smoothstep(0.68, 1.12, total));
      float edgeFade = smoothstep(1.0, 0.84, r);
      gl_FragColor = vec4(col * 1.12, clamp(total * edgeFade * 0.96, 0.0, 0.98));
    }
  `,uniforms:{uTime:{value:0},uCrackIntensity:{value:0},uChargeRing:{value:0},uScorch:{value:0},...this._sharedUniforms},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.groundDecal=new t.Mesh(o,this.groundMat),this.groundDecal.position.set(0,.03,1.6),this.group.add(this.groundDecal),this.chargeArcCount=12,this.chargeArcSegs=9,this.chargeArcGeo=k(this.chargeArcCount,this.chargeArcSegs),this.chargeArcMat=new t.ShaderMaterial({vertexShader:x,fragmentShader:S,uniforms:{uOpacity:{value:1},uBoost:{value:1.3},uCoreBias:{value:.92},...this._sharedUniforms},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.chargeArcMesh=new t.Mesh(this.chargeArcGeo,this.chargeArcMat),this.chargeArcMesh.frustumCulled=!1,this.chargeArcMesh.renderOrder=7,this.group.add(this.chargeArcMesh),this.upwardLeaderCount=28,this.upwardLeaderSegs=8,this.upwardLeaderGeo=k(this.upwardLeaderCount,this.upwardLeaderSegs),this.upwardLeaderMat=new t.ShaderMaterial({vertexShader:x,fragmentShader:S,uniforms:{uOpacity:{value:1},uBoost:{value:1.52},uCoreBias:{value:.96},...this._sharedUniforms},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.upwardLeaderMesh=new t.Mesh(this.upwardLeaderGeo,this.upwardLeaderMat),this.upwardLeaderMesh.frustumCulled=!1,this.upwardLeaderMesh.renderOrder=8,this.group.add(this.upwardLeaderMesh),this._lastLeaderKey=-1;let s=[new t.Vector2(2.45,0),new t.Vector2(1.52,1.8),new t.Vector2(.98,4.4),new t.Vector2(1.18,9.8),new t.Vector2(1.52,16.8),new t.Vector2(2.05,25.8)],c=new t.LatheGeometry(s,12);c.computeVertexNormals(),this._pillarCoreParams=new Float32Array(20),c.setAttribute(`aInstParams`,new t.InstancedBufferAttribute(this._pillarCoreParams,4)),this.pillarCoreMat=new t.ShaderMaterial({vertexShader:w,fragmentShader:`
    varying vec2 vUv;
    varying vec3 vNormalW;
    varying vec3 vViewDir;
    varying vec3 vParams;
    uniform float uTime;
    uniform vec3 uCoreColor;
    uniform vec3 uMidColor;
    uniform vec3 uOuterColor;
    
    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }
    float fbm(vec2 p) {
      float v = 0.57 * vnoise(p);
      p = p * 2.05 + vec2(17.1, 31.7);
      v += 0.285 * vnoise(p);
      p = p * 2.05 + vec2(17.1, 31.7);
      v += 0.145 * vnoise(p);
      return v;
    }
    float fbm2(vec2 p) {
      return 0.667 * vnoise(p) + 0.333 * vnoise(p * 2.07 + vec2(17.1, 31.7));
    }
  
    void main() {
      float uOpacity = vParams.x;
      if (uOpacity < 0.01) discard;
      float uDissolve = vParams.y;
      float uCascadeY = vParams.z;
      float ndv = abs(dot(normalize(vNormalW), normalize(vViewDir)));
      float q1 = floor(uTime * 20.0);
      float q2 = floor(uTime * 13.0 + 3.7);
      float warpA = fbm(vec2(vUv.x * 6.0 + q1 * 1.37, vUv.y * 9.0 - uTime * 18.0)) * 2.4;
      float warpB = fbm2(vec2(vUv.x * 13.0 - q2 * 2.13, vUv.y * 18.0 - uTime * 26.0)) * 1.9;
      float vein1 = pow(clamp(1.0 - abs(sin((vUv.x * 5.0 + vUv.y * 1.4 + warpA) * 3.14159)), 0.0, 1.0), 7.5);
      float vein2 = pow(clamp(1.0 - abs(sin((vUv.x * 11.0 - vUv.y * 2.6 + warpB) * 3.14159)), 0.0, 1.0), 9.0);
      float vein3 = pow(clamp(1.0 - abs(sin((vUv.x * 19.0 + warpA * 1.3 - warpB) * 3.14159)), 0.0, 1.0), 10.0);
      float boltNetwork = vein1 * 1.15 + vein2 * 0.95 + vein3 * 0.72;

      float flicker = 0.74 + 0.26 * sin(q1 * 11.3 + vUv.y * 7.0);
      float erode = smoothstep(uDissolve - 0.12, uDissolve + 0.14, boltNetwork * 0.65 + ndv * 0.45 + (1.0 - vUv.y) * 0.10);
      if (erode < 0.02) discard;

      float vertFade = smoothstep(0.0, 0.03, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
      float spineCore = pow(ndv, 2.6) * 0.62 * flicker;
      float baseHot = exp(-vUv.y * 6.5) * 0.55;
      float cascadeWave = exp(-pow((vUv.y - uCascadeY) * 11.0, 2.0)) * step(0.001, uCascadeY) * step(uCascadeY, 1.15) * 0.80;
      float intensity = (spineCore + boltNetwork * (0.45 + 0.65 * ndv) + baseHot * ndv + cascadeWave) * vertFade * erode;
      if (intensity < 0.04) discard;

      float fRim = 1.0 - abs(dot(normalize(vNormalW), normalize(vViewDir)));
      float sheathRim = (fRim * fRim) * 0.24 * vertFade * erode;
      vec3 col = mix(uOuterColor, uMidColor, smoothstep(0.14, 0.48, intensity));
      col = mix(col, uCoreColor, smoothstep(0.55, 0.96, intensity)) + uMidColor * sheathRim;
      gl_FragColor = vec4(col * 1.26, clamp((intensity + sheathRim * 0.65) * uOpacity * 0.94, 0.0, 0.95));
    }
  `,uniforms:{uTime:{value:0},uJitter:{value:1},...this._sharedUniforms},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.pillarCoreInst=new t.InstancedMesh(c,this.pillarCoreMat,5),this.pillarCoreInst.frustumCulled=!1,this.pillarCoreInst.renderOrder=4,this.group.add(this.pillarCoreInst);let l=[new t.Vector2(2.85,.2),new t.Vector2(1.78,2.6),new t.Vector2(1.24,5.4),new t.Vector2(1.54,11.2),new t.Vector2(1.98,18.2),new t.Vector2(2.58,25.4)],u=new t.LatheGeometry(l,12);u.computeVertexNormals(),this._pillarDarkParams=new Float32Array(20),u.setAttribute(`aInstParams`,new t.InstancedBufferAttribute(this._pillarDarkParams,4)),this.pillarDarkMat=new t.ShaderMaterial({vertexShader:w,fragmentShader:`
    varying vec2 vUv;
    varying vec3 vNormalW;
    varying vec3 vViewDir;
    varying vec3 vParams;
    uniform float uTime;
    uniform vec3 uCoreColor;
    uniform vec3 uMidColor;
    uniform vec3 uOuterColor;
    
    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }
    float fbm(vec2 p) {
      float v = 0.57 * vnoise(p);
      p = p * 2.05 + vec2(17.1, 31.7);
      v += 0.285 * vnoise(p);
      p = p * 2.05 + vec2(17.1, 31.7);
      v += 0.145 * vnoise(p);
      return v;
    }
    float fbm2(vec2 p) {
      return 0.667 * vnoise(p) + 0.333 * vnoise(p * 2.07 + vec2(17.1, 31.7));
    }
  
    void main() {
      float uOpacity = vParams.x;
      if (uOpacity < 0.01) discard;
      float uDissolve = vParams.y;
      float ndv = abs(dot(normalize(vNormalW), normalize(vViewDir)));
      float spiralX = vUv.x * 7.0 + vUv.y * 5.6 - uTime * 3.4;
      float n1 = fbm(vec2(spiralX, vUv.y * 8.0 - uTime * 11.5));
      float n2 = fbm2(vec2(vUv.x * 15.0 - vUv.y * 4.5 + uTime * 2.8, vUv.y * 14.0 - uTime * 16.0));
      float field = n1 * 0.62 + n2 * 0.48;
      float darkBand = smoothstep(0.54 + uDissolve * 0.36, 0.68 + uDissolve * 0.32, field);
      float edgeHot  = smoothstep(0.47 + uDissolve * 0.36, 0.56 + uDissolve * 0.36, field) * (1.0 - darkBand);
      float vertFade = smoothstep(0.02, 0.12, vUv.y) * smoothstep(0.98, 0.78, vUv.y);
      float rimGate  = smoothstep(0.08, 0.34, ndv) * smoothstep(0.96, 0.42, ndv);
      float mask = (darkBand + edgeHot * 0.85) * vertFade * rimGate;
      if (mask < 0.03) discard;

      vec3 col = mix(mix(uOuterColor * 1.15, uMidColor * 1.25, edgeHot), vec3(0.018, 0.008, 0.016), smoothstep(0.15, 0.55, darkBand));
      gl_FragColor = vec4(col, clamp(mask * uOpacity * 0.86, 0.0, 0.88));
    }
  `,uniforms:{uTime:{value:0},uJitter:{value:1.1},...this._sharedUniforms},transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.FrontSide}),this.pillarDarkInst=new t.InstancedMesh(u,this.pillarDarkMat,5),this.pillarDarkInst.frustumCulled=!1,this.pillarDarkInst.renderOrder=6,this.group.add(this.pillarDarkInst);let f=O(2,25,22);this._bladeParams=new Float32Array(10),f.setAttribute(`aInstParams`,new t.InstancedBufferAttribute(this._bladeParams,2)),this.helicalBladeMat=new t.ShaderMaterial({vertexShader:`
    attribute vec2 aInstParams;
    varying vec2 vUv;
    varying vec2 vParams;
    uniform float uTime;
    uniform float uJitter;
    void main() {
      vUv = uv;
      vParams = aInstParams;
      float instSeed = instanceMatrix[3][0] * 0.41 + instanceMatrix[3][2] * 0.29;
      float ripple = sin(uv.y * 34.0 - uTime * 44.0 + uv.x * 6.283 + instSeed) * 0.11 * uJitter;
      vec3 p = position + normal * ripple;
      gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(p, 1.0);
    }
  `,fragmentShader:`
    varying vec2 vUv;
    varying vec2 vParams;
    uniform float uTime;
    uniform vec3 uCoreColor;
    uniform vec3 uMidColor;
    uniform vec3 uOuterColor;
    
    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }
    float fbm(vec2 p) {
      float v = 0.57 * vnoise(p);
      p = p * 2.05 + vec2(17.1, 31.7);
      v += 0.285 * vnoise(p);
      p = p * 2.05 + vec2(17.1, 31.7);
      v += 0.145 * vnoise(p);
      return v;
    }
    float fbm2(vec2 p) {
      return 0.667 * vnoise(p) + 0.333 * vnoise(p * 2.07 + vec2(17.1, 31.7));
    }
  
    void main() {
      float uOpacity = vParams.x;
      if (uOpacity < 0.01) discard;
      float uDissolve = vParams.y;
      float n1 = fbm2(vec2(vUv.x * 3.5, vUv.y * 14.0 - uTime * 16.5));
      float qt = floor(uTime * 19.0);
      float zigzag = fbm2(vec2(vUv.x * 5.0 + qt * 1.7, vUv.y * 22.0 - uTime * 28.0));
      float crackArc = pow(clamp(1.0 - abs(sin((vUv.x * 3.0 + zigzag * 2.2) * 3.14159)), 0.0, 1.0), 6.0);
      float edgeShape = smoothstep(0.0, 0.10, vUv.x) * smoothstep(1.0, 0.24 + n1 * 0.58, vUv.x);
      float dissolveCut = smoothstep(uDissolve - 0.10, uDissolve + 0.16, n1 * 0.82 + crackArc * 0.45);
      float tipFade = smoothstep(0.0, 0.07, vUv.y) * smoothstep(1.0, 0.84, vUv.y);
      float val = (edgeShape * 0.48 + crackArc * 1.05) * smoothstep(1.0, 0.08, vUv.x) * dissolveCut * tipFade;
      if (val < 0.05) discard;
      float leadingHot = exp(-pow((vUv.x - 0.12) * 9.0, 2.0)) + crackArc * 0.75;
      vec3 col = mix(uOuterColor, uMidColor, smoothstep(0.14, 0.52, val + leadingHot * 0.30));
      col = mix(col, uCoreColor, smoothstep(0.52, 0.92, leadingHot * 0.92 + val * 0.32));
      gl_FragColor = vec4(col * 1.20, clamp(val * uOpacity * 0.82, 0.0, 0.88));
    }
  `,uniforms:{uTime:{value:0},uJitter:{value:1},...this._sharedUniforms},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.helicalBladeInst=new t.InstancedMesh(f,this.helicalBladeMat,5),this.helicalBladeInst.frustumCulled=!1,this.helicalBladeInst.renderOrder=7,this.group.add(this.helicalBladeInst);let p=new t.PlaneGeometry(2,2);this._allHaloParams=new Float32Array(28),p.setAttribute(`aInstParams`,new t.InstancedBufferAttribute(this._allHaloParams,2)),this.allHaloMat=new t.ShaderMaterial({vertexShader:`
    attribute vec2 aInstParams;
    varying vec2 vUv;
    varying vec2 vParams;
    void main() {
      vUv = uv;
      vParams = aInstParams;
      gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
    }
  `,fragmentShader:`
    varying vec2 vUv;
    varying vec2 vParams;
    uniform float uTime;
    uniform vec3 uCoreColor;
    uniform vec3 uMidColor;
    uniform vec3 uOuterColor;
    
    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }
    float fbm(vec2 p) {
      float v = 0.57 * vnoise(p);
      p = p * 2.05 + vec2(17.1, 31.7);
      v += 0.285 * vnoise(p);
      p = p * 2.05 + vec2(17.1, 31.7);
      v += 0.145 * vnoise(p);
      return v;
    }
    float fbm2(vec2 p) {
      return 0.667 * vnoise(p) + 0.333 * vnoise(p * 2.07 + vec2(17.1, 31.7));
    }
  
    float crispBand(float d, float w) {
      return 1.0 - smoothstep(w * 0.35, w, d);
    }
    void main() {
      float uOpacity = vParams.x;
      if (uOpacity < 0.01) discard;
      float uPulse = vParams.y;
      vec2 p = vUv * 2.0 - 1.0;
      float r = length(p);
      if (r > 1.0 || r < 0.32) discard;
      float ang = atan(p.y, p.x);
      float swirl = fbm2(vec2(ang * 4.0 - uTime * 3.2, r * 10.0));

      float arcA = 0.55 + 0.45 * smoothstep(-0.15, 0.08, sin(ang * 2.0 - uTime * 3.0));
      float arcB = 0.50 + 0.50 * smoothstep(-0.12, 0.10, sin(ang * 3.0 + uTime * 3.8));
      float ringOuterA = crispBand(abs(r - 0.90), 0.011) * arcA;
      float ringOuterB = crispBand(abs(r - 0.855), 0.006) * 0.85;
      float ringMid    = crispBand(abs(r - 0.73), 0.010) * arcB * 0.95;
      float ringInner  = crispBand(abs(r - 0.57), 0.008) * (0.65 + 0.35 * swirl) * 0.80;

      float tickBand = step(0.75, r) * step(r, 0.84);
      float ticks = smoothstep(0.92, 0.97, cos(ang * 30.0 - uTime * 2.2)) * tickBand * 0.85;
      float notches = smoothstep(0.96, 0.99, cos(ang * 5.0 + uTime * 1.5)) * step(0.68, r) * step(r, 0.78) * 0.95;
      float tightGlow = exp(-pow((r - 0.89) * 34.0, 2.0)) * 0.22 + exp(-pow((r - 0.73) * 36.0, 2.0)) * 0.16;

      float val = (ringOuterA + ringOuterB + ringMid + ringInner + ticks + notches + tightGlow) * (1.0 + uPulse * 0.70);
      if (val < 0.025) discard;
      vec3 col = mix(uOuterColor, uMidColor, smoothstep(0.14, 0.52, val));
      col = mix(col, uCoreColor, smoothstep(0.64, 1.02, val));
      gl_FragColor = vec4(col * (1.02 + uPulse * 0.35), clamp(val * uOpacity * 0.82, 0.0, 0.88));
    }
  `,uniforms:{uTime:{value:0},...this._sharedUniforms},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.allHaloInst=new t.InstancedMesh(p,this.allHaloMat,14),this.allHaloInst.frustumCulled=!1,this.allHaloInst.renderOrder=7,this.group.add(this.allHaloInst),this.spikeCount=14;let m=T(1,.095,6);m.translate(0,.46,0),this.spikeMat=new t.ShaderMaterial({vertexShader:`
    varying vec2 vUv;
    varying vec3 vNormalW;
    varying vec3 vViewDir;
    void main() {
      vUv = uv;
      vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
      vNormalW = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
      vViewDir = normalize(cameraPosition - wp.xyz);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,fragmentShader:`
    varying vec2 vUv;
    varying vec3 vNormalW;
    varying vec3 vViewDir;
    uniform float uTime;
    uniform float uOpacity;
    uniform vec3 uCoreColor;
    uniform vec3 uMidColor;
    uniform vec3 uOuterColor;
    
    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }
    float fbm(vec2 p) {
      float v = 0.57 * vnoise(p);
      p = p * 2.05 + vec2(17.1, 31.7);
      v += 0.285 * vnoise(p);
      p = p * 2.05 + vec2(17.1, 31.7);
      v += 0.145 * vnoise(p);
      return v;
    }
    float fbm2(vec2 p) {
      return 0.667 * vnoise(p) + 0.333 * vnoise(p * 2.07 + vec2(17.1, 31.7));
    }
  
    void main() {
      float ndv = abs(dot(normalize(vNormalW), normalize(vViewDir)));
      float n = fbm2(vec2(vUv.x * 5.0, vUv.y * 8.0 - uTime * 15.0));
      float tip = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
      float val = pow(ndv, 1.8) * (0.6 + 0.5 * n) * tip;
      if (val < 0.02) discard;
      vec3 col = mix(uOuterColor, uMidColor, smoothstep(0.1, 0.55, val));
      col = mix(col, uCoreColor, smoothstep(0.60, 1.0, val));
      gl_FragColor = vec4(col * 1.32, clamp(val * uOpacity * 0.94, 0.0, 0.94));
    }
  `,uniforms:{uTime:{value:0},uOpacity:{value:0},...this._sharedUniforms},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.spikeInst=new t.InstancedMesh(m,this.spikeMat,this.spikeCount),this.spikeInst.frustumCulled=!1,this.spikeInst.renderOrder=5,this.group.add(this.spikeInst),this.cloudCount=38;let h=new t.SphereGeometry(1.16,7,5);this.cloudMat=new t.ShaderMaterial({vertexShader:`
    varying vec2 vUv;
    varying vec3 vNormalW;
    varying vec3 vViewDir;
    varying vec3 vWorldPos;
    uniform float uTime;
    void main() {
      vUv = uv;
      float d1 = sin(position.x * 3.7 + uTime * 1.7) * cos(position.y * 4.1 - uTime * 1.3);
      float d2 = sin(position.z * 5.2 + position.x * 2.9 - uTime * 2.2);
      vec3 displaced = position + normal * (d1 * 0.20 + d2 * 0.11);
      vec4 wp = modelMatrix * instanceMatrix * vec4(displaced, 1.0);
      vWorldPos = wp.xyz;
      vNormalW = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
      vViewDir = normalize(cameraPosition - wp.xyz);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,fragmentShader:`
    varying vec2 vUv;
    varying vec3 vNormalW;
    varying vec3 vViewDir;
    varying vec3 vWorldPos;
    uniform float uTime;
    uniform float uOpacity;
    uniform float uDissolve;
    uniform float uInnerFlash;
    uniform vec3 uCoreColor;
    uniform vec3 uMidColor;
    uniform vec3 uOuterColor;
    
    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }
    float fbm(vec2 p) {
      float v = 0.57 * vnoise(p);
      p = p * 2.05 + vec2(17.1, 31.7);
      v += 0.285 * vnoise(p);
      p = p * 2.05 + vec2(17.1, 31.7);
      v += 0.145 * vnoise(p);
      return v;
    }
    float fbm2(vec2 p) {
      return 0.667 * vnoise(p) + 0.333 * vnoise(p * 2.07 + vec2(17.1, 31.7));
    }
  
    void main() {
      vec3 N = normalize(vNormalW);
      vec3 V = normalize(vViewDir);
      float ndv = abs(dot(N, V));
      float n1 = fbm2(vec2(vUv.x * 5.0 + uTime * 0.45, vUv.y * 4.5 - uTime * 0.85));
      float erode = smoothstep(uDissolve - 0.12, uDissolve + 0.18, n1 * 0.72 + ndv * 0.35);
      if (erode < 0.04) discard;
      float n2 = fbm2(vec2(vUv.x * 11.0 - uTime * 0.9, vUv.y * 9.0 - uTime * 1.4));

      vec3 axisPt = vec3(0.0, clamp(vWorldPos.y, 1.2, 22.0), 1.6);
      float axisFacing = max(dot(N, normalize(axisPt - vWorldPos)), 0.0);
      float canopyMask = smoothstep(13.0, 18.5, vWorldPos.y);
      float baseUnderLit = smoothstep(7.2, 0.8, vWorldPos.y) * (0.28 + 0.72 * axisFacing);
      float canopyUnderLit = canopyMask * (max(-N.y, 0.0) * 0.65 + axisFacing * 0.55);
      float litFactor = clamp(baseUnderLit + canopyUnderLit, 0.0, 1.1);
      float crevice = smoothstep(0.60, 0.86, n1 * 0.55 + n2 * 0.55) * (0.25 + 0.75 * litFactor) * uInnerFlash;

      vec3 col = mix(vec3(0.020, 0.015, 0.024), vec3(0.062, 0.044, 0.046), smoothstep(0.26, 0.76, n1));
      col += uOuterColor * (litFactor * 0.40 + crevice * 0.78);
      col += uMidColor * (crevice * 0.72 + canopyUnderLit * 0.22 * uInnerFlash);
      col += uCoreColor * smoothstep(0.70, 0.96, crevice) * 0.58;

      float alpha = clamp(smoothstep(0.08, 0.54, ndv) * erode * uOpacity * 0.86, 0.0, 0.88);
      gl_FragColor = vec4(col, alpha);
    }
  `,uniforms:{uTime:{value:0},uOpacity:{value:0},uDissolve:{value:0},uInnerFlash:{value:.65},...this._sharedUniforms},transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.FrontSide}),this.cloudInst=new t.InstancedMesh(h,this.cloudMat,this.cloudCount),this.cloudInst.frustumCulled=!1,this.cloudInst.renderOrder=2,this.group.add(this.cloudInst);let g=[new t.Vector2(1.6,0),new t.Vector2(4.4,1.2),new t.Vector2(6.2,2.8),new t.Vector2(5.4,4.4),new t.Vector2(3.4,5.8),new t.Vector2(2.1,7.2)],_=new t.LatheGeometry(g,12);_.computeVertexNormals(),this.plumeMat=new t.ShaderMaterial({vertexShader:C,fragmentShader:`
    varying vec2 vUv;
    varying vec3 vNormalW;
    varying vec3 vViewDir;
    uniform float uTime;
    uniform float uOpacity;
    uniform float uDissolve;
    uniform vec3 uCoreColor;
    uniform vec3 uMidColor;
    uniform vec3 uOuterColor;
    
    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }
    float fbm(vec2 p) {
      float v = 0.57 * vnoise(p);
      p = p * 2.05 + vec2(17.1, 31.7);
      v += 0.285 * vnoise(p);
      p = p * 2.05 + vec2(17.1, 31.7);
      v += 0.145 * vnoise(p);
      return v;
    }
    float fbm2(vec2 p) {
      return 0.667 * vnoise(p) + 0.333 * vnoise(p * 2.07 + vec2(17.1, 31.7));
    }
  
    void main() {
      float ndv = abs(dot(normalize(vNormalW), normalize(vViewDir)));
      float flow = fbm2(vec2(vUv.x * 8.0 + sin(vUv.y * 5.0) * 0.6 - uTime * 2.6, vUv.y * 6.0 - uTime * 7.5));
      float fine = fbm2(vec2(vUv.x * 16.0 + uTime * 3.4, vUv.y * 12.0 - uTime * 11.0));
      float wisps = smoothstep(0.40 + uDissolve * 0.45, 0.82, flow * 0.62 + fine * 0.48);
      float vertFade = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.65, vUv.y);
      float rimFocus = smoothstep(0.95, 0.20, ndv) * smoothstep(0.02, 0.26, ndv);
      float val = wisps * vertFade * (0.28 + 0.72 * rimFocus);
      if (val < 0.02) discard;
      vec3 col = mix(uOuterColor * 0.95, uMidColor, smoothstep(0.18, 0.68, val));
      col = mix(col, uCoreColor, smoothstep(0.80, 1.15, val));
      gl_FragColor = vec4(col * 0.82, clamp(val * 0.32 * uOpacity, 0.0, 0.36));
    }
  `,uniforms:{uTime:{value:0},uOpacity:{value:0},uDissolve:{value:0},...this._sharedUniforms},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.plumeMesh=new t.Mesh(_,this.plumeMat),this.plumeMesh.position.set(0,.02,1.6),this.plumeMesh.renderOrder=4,this.group.add(this.plumeMesh),this.detonationBoltCount=38,this.detBoltSegs=9,this.detonationBoltGeo=k(this.detonationBoltCount,this.detBoltSegs),this.detonationBoltMat=new t.ShaderMaterial({vertexShader:x,fragmentShader:S,uniforms:{uOpacity:{value:1},uBoost:{value:1.9},uCoreBias:{value:1.18},...this._sharedUniforms},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.detonationBoltMesh=new t.Mesh(this.detonationBoltGeo,this.detonationBoltMat),this.detonationBoltMesh.frustumCulled=!1,this.detonationBoltMesh.renderOrder=8,this.group.add(this.detonationBoltMesh),this.branchArcCount=26,this.branchSegs=7,this.branchArcGeo=k(this.branchArcCount,this.branchSegs),this.branchArcMat=new t.ShaderMaterial({vertexShader:x,fragmentShader:S,uniforms:{uOpacity:{value:1},uBoost:{value:1.52},uCoreBias:{value:.98},...this._sharedUniforms},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.branchArcMesh=new t.Mesh(this.branchArcGeo,this.branchArcMat),this.branchArcMesh.frustumCulled=!1,this.branchArcMesh.renderOrder=8,this.group.add(this.branchArcMesh);let v=new t.SphereGeometry(1,16,8,0,Math.PI*2,0,Math.PI*.55);this.domeMat=new t.ShaderMaterial({vertexShader:C,fragmentShader:`
    varying vec2 vUv;
    varying vec3 vNormalW;
    varying vec3 vViewDir;
    varying vec3 vLocalPos;
    uniform float uTime;
    uniform float uOpacity;
    uniform float uErode;
    uniform vec3 uCoreColor;
    uniform vec3 uMidColor;
    uniform vec3 uOuterColor;
    
    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }
    float fbm(vec2 p) {
      float v = 0.57 * vnoise(p);
      p = p * 2.05 + vec2(17.1, 31.7);
      v += 0.285 * vnoise(p);
      p = p * 2.05 + vec2(17.1, 31.7);
      v += 0.145 * vnoise(p);
      return v;
    }
    float fbm2(vec2 p) {
      return 0.667 * vnoise(p) + 0.333 * vnoise(p * 2.07 + vec2(17.1, 31.7));
    }
  
    void main() {
      if (vLocalPos.y < -0.02) discard;
      float ndv = abs(dot(normalize(vNormalW), normalize(vViewDir)));
      float fresnel = pow(1.0 - ndv, 3.6);
      float n = fbm2(vec2(vUv.x * 13.0 + uTime * 1.1, vUv.y * 8.0 - uTime * 2.8));
      float hexRip = smoothstep(0.58, 0.88, n) * (0.12 + 0.88 * fresnel);
      float dissolve = smoothstep(uErode - 0.14, uErode + 0.16, n + fresnel * 0.45);
      float groundRim = exp(-pow(vLocalPos.y * 6.4, 2.0)) * 0.45;
      float intensity = (fresnel * 0.95 + hexRip * 0.42 + groundRim) * dissolve;
      if (intensity < 0.02) discard;
      vec3 col = mix(uOuterColor, uMidColor, smoothstep(0.16, 0.65, intensity));
      col = mix(col, uCoreColor, smoothstep(0.84, 1.40, intensity));
      gl_FragColor = vec4(col * 0.82, clamp(intensity * uOpacity * 0.26, 0.0, 0.38));
    }
  `,uniforms:{uTime:{value:0},uOpacity:{value:0},uErode:{value:0},...this._sharedUniforms},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.domeMesh=new t.Mesh(v,this.domeMat),this.domeMesh.position.set(0,.02,1.6),this.domeMesh.renderOrder=5,this.group.add(this.domeMesh);let y=new t.PlaneGeometry(2,2);y.rotateX(-Math.PI/2),this._waveOps=new Float32Array(4),y.setAttribute(`aInstOpacity`,new t.InstancedBufferAttribute(this._waveOps,1)),this.waveRingMat=new t.ShaderMaterial({vertexShader:`
    attribute float aInstOpacity;
    varying vec2 vUv;
    varying float vOpacity;
    void main() {
      vUv = uv;
      vOpacity = aInstOpacity;
      gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
    }
  `,fragmentShader:`
    varying vec2 vUv;
    varying float vOpacity;
    uniform float uTime;
    uniform vec3 uCoreColor;
    uniform vec3 uMidColor;
    uniform vec3 uOuterColor;
    
    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }
    float fbm(vec2 p) {
      float v = 0.57 * vnoise(p);
      p = p * 2.05 + vec2(17.1, 31.7);
      v += 0.285 * vnoise(p);
      p = p * 2.05 + vec2(17.1, 31.7);
      v += 0.145 * vnoise(p);
      return v;
    }
    float fbm2(vec2 p) {
      return 0.667 * vnoise(p) + 0.333 * vnoise(p * 2.07 + vec2(17.1, 31.7));
    }
  
    void main() {
      if (vOpacity < 0.01) discard;
      vec2 p = vUv * 2.0 - 1.0;
      float r = length(p);
      if (r > 1.0 || r < 0.48) discard;
      float ang = atan(p.y, p.x);
      float n = fbm2(vec2(ang * 4.5 + uTime * 1.8, r * 12.0));
      float ridge = exp(-pow((r - 0.87) * 24.0, 2.0));
      float trail = smoothstep(0.48, 0.87, r) * smoothstep(0.98, 0.87, r) * (0.35 + 0.65 * n);
      float val = ridge * 0.90 + trail * 0.42;
      vec3 col = mix(uOuterColor, uMidColor, smoothstep(0.15, 0.62, val));
      col = mix(col, uCoreColor, smoothstep(0.76, 1.14, val));
      gl_FragColor = vec4(col * 0.86, clamp(val * vOpacity * 0.52, 0.0, 0.54));
    }
  `,uniforms:{uTime:{value:0},...this._sharedUniforms},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.waveRingInst=new t.InstancedMesh(y,this.waveRingMat,4),this.waveRingInst.frustumCulled=!1,this.waveRingInst.renderOrder=6,this.group.add(this.waveRingInst),this.sparkCount=150;let b=new t.PlaneGeometry(.08,.86);this.sparkMat=new t.MeshBasicMaterial({color:this.colors.mid,transparent:!0,opacity:.92,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.sparkInst=new t.InstancedMesh(b,this.sparkMat,this.sparkCount),this.sparkInst.frustumCulled=!1,this.sparkInst.renderOrder=9,this.group.add(this.sparkInst),this.slabCount=12;let A=D(.74,.38,4,3);this.slabMat=new t.ShaderMaterial({vertexShader:`
    varying vec3 vNormalW;
    varying vec3 vWorldPos;
    varying vec3 vViewDir;
    void main() {
      vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      vNormalW = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
      vViewDir = normalize(cameraPosition - wp.xyz);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,fragmentShader:`
    varying vec3 vNormalW;
    varying vec3 vWorldPos;
    varying vec3 vViewDir;
    uniform float uGlow;
    uniform vec3 uMidColor;
    uniform vec3 uOuterColor;
    void main() {
      vec3 N = normalize(vNormalW);
      vec3 V = normalize(vViewDir);
      vec3 toCore = normalize(vec3(0.0, 2.2, 1.6) - vWorldPos);
      float coreDiff = max(dot(N, toCore), 0.0);
      float rim = pow(1.0 - abs(dot(N, V)), 2.6);
      vec3 basalt = vec3(0.032, 0.028, 0.036) + vec3(0.025, 0.022, 0.028) * max(N.y, 0.0);
      vec3 moltenEdge = uOuterColor * (coreDiff * 0.72 + rim * 0.55) + uMidColor * pow(coreDiff, 3.0) * 0.55;
      gl_FragColor = vec4(basalt + moltenEdge * uGlow, 1.0);
    }
  `,uniforms:{uGlow:{value:.85},...this._sharedUniforms}}),this.slabInst=new t.InstancedMesh(A,this.slabMat,this.slabCount),this.slabInst.frustumCulled=!1,this.slabInst.renderOrder=3,this.group.add(this.slabInst),this.debrisCount=22;let j=D(.28,.68,4,3);this.debrisEmissiveMat=new t.MeshStandardMaterial({color:723468,roughness:.94,metalness:.08,flatShading:!0,emissive:this.colors.outer,emissiveIntensity:.14}),this.debrisInst=new t.InstancedMesh(j,this.debrisEmissiveMat,this.debrisCount),this.debrisInst.frustumCulled=!1,this.group.add(this.debrisInst),this.wispCount=20;let M=new t.PlaneGeometry(2.2,2.2);this.wispMat=new t.ShaderMaterial({vertexShader:`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
    }
  `,fragmentShader:`
          varying vec2 vUv;
          uniform float uOpacity;
          uniform vec3 uOuterColor;
          uniform vec3 uMidColor;
          void main() {
            vec2 p = vUv * 2.0 - 1.0;
            float r2 = dot(p, p);
            if (r2 > 1.0) discard;
            float g = exp(-r2 * 4.8) * smoothstep(1.0, 0.25, sqrt(r2));
            gl_FragColor = vec4(mix(uOuterColor * 0.45, uMidColor * 0.55, g), g * uOpacity * 0.28);
          }
        `,uniforms:{uOpacity:{value:0},...this._sharedUniforms},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.wispInst=new t.InstancedMesh(M,this.wispMat,this.wispCount),this.wispInst.frustumCulled=!1,this.group.add(this.wispInst),this.pointLight=new t.PointLight(this.colors.mid,2.4,34,1.4),this.pointLight.position.set(0,3.6,1.6),this.group.add(this.pointLight)}getPhaseName(e){return e<.85?`① 大雷槍鑄形`:e<1.5?`② 五鳴列陣`:e<2.8?`③ 逐一疾射貫地`:e<4.42?`④ 蓄電聚力 (2.0s)`:e<4.8?`④ 引雷升騰蓄爆`:e<5.2?`⑤ 破界核爆初衝`:e<6.15?`⑤ 五重雷柱貫天`:e<6.8?`⑤ 五鳴逐環過載`:`⑥ 雷韻緩慢消散`}getCameraShake(e){let t=0;return e>=4.8&&e<5.55&&(t+=(1-(e-4.8)/.75)*.36),e>=6.15&&e<6.65&&(t+=(1-(e-6.15)/.5)*.22),t<=.001?0:t}update(e,t){let n=m(e,0,this.duration),r=this._mapTimeline(n),i=Math.floor(n*24),a=this.jitterScale,o=this.energyIntensity,s=this.pillarHeight,c=this.pillarRadius,l=this.formationSpread,u=this.spearScale,f=`${a.toFixed(2)}_${o.toFixed(2)}_${s.toFixed(2)}_${c.toFixed(2)}_${l.toFixed(2)}_${u.toFixed(2)}_${this.density.toFixed(2)}_${this.burstDuration.toFixed(2)}`,x=f!==this._lastParamSig;x&&(this._lastParamSig=f);let S=g(2.8,4.8,r),C=g(4.26,4.74,r)*(1-g(4.78,4.85,r)),w=g(4.78,4.9,r),T=w*(1-g(6.75,d.sustainEnd,r)),E=g(6.12,6.2,r)*(1-g(6.2,6.65,r)),D=g(6.8,8.75,r),O=!1,k=!1,P=!1;for(let e=0;e<5;e++){let t=this.spearConfigs[e],n=this._spearDirs[e],i=this._spearPlantedPos[e],o=this._spearQuats[e],s=g(t.formStart,t.formEnd,r),c=m((r-t.launchStart)/(t.impactTime-t.launchStart),0,1),l=r>=t.impactTime,d=t.isGreat?6.45:4.88,f=t.isGreat?7.45:5.45,p=r<t.formStart?0:s*(1-g(d,f,r));if(p<=.01)this._spearCenters[e].copy(r<t.launchStart?t.spawnPos:i),this._spearOuterParams[e*4]=0,this._spearCoreOps[e]=0,this._spearFlareOps[e]=0,z.makeScale(0,0,0),this.spearOuterInst.setMatrixAt(e,z),this.spearCoreInst.setMatrixAt(e,z),this.spearFlareInst.setMatrixAt(e,z);else{if(O=!0,r<t.launchStart){let i=g(t.launchStart-.22,t.launchStart,r);H.copy(t.spawnPos).addScaledVector(n,-i*.55),H.y+=Math.sin(r*4.2+e*1.4)*.06}else if(!l)H.lerpVectors(t.spawnPos,i,y(c));else if(H.copy(i),r>=2.8&&r<4.85){let t=(S*.05+C*.08)*a;H.x+=Math.sin(r*68+e*3.1)*t,H.z+=Math.cos(r*64+e*2.7)*t}this._spearCenters[e].copy(H);let m=t.length*u*h(.18,1,_(s))*(c>0&&!l?1+Math.sin(c*Math.PI)*.25:1),v=t.radius*u*h(.28,1,b(s))*(1+S*(r<6.8?.18:0));U.set(v,m,v),z.compose(H,o,U),this.spearOuterInst.setMatrixAt(e,z),this.spearCoreInst.setMatrixAt(e,z),this._spearOuterParams[e*4+0]=p,this._spearOuterParams[e*4+1]=g(d-.08,f,r),this._spearOuterParams[e*4+2]=l&&r<6.85?S*.85+T*.55:0,this._spearCoreOps[e]=p;let x=(t.isGreat?3.25:.86)*u*h(.28,1,b(s));R.copy(H).addScaledVector(n,m*.05),U.set(x,x,x),z.compose(R,o,U),this.spearFlareInst.setMatrixAt(e,z),this._spearFlareOps[e]=p*(t.isGreat?.95+S*.4:.55+S*.45)}if(!t.isGreat){let i=e-1,a=g(t.formStart+.06,t.formEnd,r),o=g(t.launchStart,t.launchStart+.48,r),s=r<t.formStart?0:a*(1-o);if(this._spearHaloParams[i*2+0]=s,this._spearHaloParams[i*2+1]=(e%2==0?1:-1)*4.8,s>.01){k=!0,R.copy(t.spawnPos).addScaledVector(n,-t.length*.22),W.lookAt(R,t.targetPos,I),B.setFromRotationMatrix(W);let e=t.haloScale*u*h(.35,1,_(a))*(1+o*.55);U.set(e,e,e),z.compose(R,B,U),this.spearHaloInst.setMatrixAt(i,z)}else z.makeScale(0,0,0),this.spearHaloInst.setMatrixAt(i,z)}let v=c>.01&&r<t.impactTime+.26?Math.sin(m(c,0,1)*Math.PI)*(1-g(t.impactTime,t.impactTime+.26,r))*.85:0;if(this._trailOps[e]=v,v>.01){P=!0;let n=(t.isGreat?1.45:.8)*1.12*u;U.set(n,1.65+c*1.55,n),z.compose(this._spearCenters[e],o,U),this.trailInst.setMatrixAt(e,z)}else z.makeScale(0,0,0),this.trailInst.setMatrixAt(e,z)}this.spearOuterInst.visible=O,this.spearCoreInst.visible=O,this.spearFlareInst.visible=O,O&&(this.spearOuterMat.uniforms.uTime.value=r,this.spearOuterMat.uniforms.uJitter.value=a,this.spearOuterInst.instanceMatrix.needsUpdate=!0,this.spearOuterInst.geometry.attributes.aInstParams.needsUpdate=!0,this.spearCoreInst.instanceMatrix.needsUpdate=!0,this.spearCoreInst.geometry.attributes.aInstOpacity.needsUpdate=!0,this.spearFlareInst.instanceMatrix.needsUpdate=!0,this.spearFlareInst.geometry.attributes.aInstOpacity.needsUpdate=!0),this.spearHaloInst.visible=k,k&&(this.spearHaloMat.uniforms.uTime.value=r,this.spearHaloInst.instanceMatrix.needsUpdate=!0,this.spearHaloInst.geometry.attributes.aInstParams.needsUpdate=!0),this.trailInst.visible=P,P&&(this.trailMat.uniforms.uTime.value=r,this.trailInst.instanceMatrix.needsUpdate=!0,this.trailInst.geometry.attributes.aInstOpacity.needsUpdate=!0);let F=r>=.08&&r<7.35;this.spearArcMesh.visible=F;let L=r>=1.48&&r<=2.78?Math.floor(r*60):i;if(F&&(L!==this._lastSpearArcKey||x)){this._lastSpearArcKey=L;let e=!1;for(let t=0;t<this.spearArcs.length;t++){let n=this.spearArcs[t],o=this.spearConfigs[n.spearIdx],s=o.isGreat?7.35:5.4;if(r<o.formStart+.08||r>=s){A(this.spearArcGeo,n.slotIdx,this.spearArcSegs);continue}e=!0;let c=g(o.formStart+.08,o.formEnd,r),l=1-g(s-.65,s,r),d=this._spearDirs[n.spearIdx],f=this._spearCenters[n.spearIdx],m=o.length*u*(o.isGreat?.56:.52);j.copy(f).addScaledVector(d,-m),M.copy(f).addScaledVector(d,m);let h=(o.isGreat?.115:.068)*(1+S*.3),_=(o.isGreat?.42:.24)*a*(1+S*.32),v=(n.subIdx-.5)*(o.isGreat?.24:.14),y=c*l*(.72+.28*p(i+t*7.7));G(this.spearArcGeo,n.slotIdx,this.spearArcSegs,j,M,h,_,t*19.3+1.1,i+n.subIdx*3,v,!1,y)}this.spearArcMesh.visible=e,e&&(this.spearArcGeo.attributes.position.needsUpdate=!0,this.spearArcGeo.attributes.aAlpha.needsUpdate=!0)}let K=0;for(let e=0;e<5;e++)K+=g(this.spearConfigs[e].impactTime,this.spearConfigs[e].impactTime+.12,r);let q=(K*.2*.5+S*.45+T*.95+E*.45)*(1-g(7.15,8.7,r))*o,ee=g(2.7,3.2,r)*(1-g(4.72,4.95,r))*(.5+S*.72),te=g(4.8,5.1,r)*(1-g(7.35,8.75,r));this.groundDecal.visible=q>.01||ee>.01||te>.01,this.groundDecal.visible&&(this.groundMat.uniforms.uTime.value=r,this.groundMat.uniforms.uCrackIntensity.value=q,this.groundMat.uniforms.uChargeRing.value=ee,this.groundMat.uniforms.uScorch.value=te);let ne=r>=2.75&&r<4.9;if(this.chargeArcMesh.visible=ne,ne&&(i!==this._lastChargeKey||x)){this._lastChargeKey=i;let e=this._spearCenters[0];for(let t=0;t<this.chargeArcCount;t++)if(t<4){let n=this._spearCenters[t+1];j.set(n.x,n.y+.9,n.z),M.set(e.x,e.y+1.5+t%2*.5,e.z);let s=g(2.75,3.15,r)*(1-g(4.78,4.9,r))*(.65+.35*p(i*2+t));G(this.chargeArcGeo,t,this.chargeArcSegs,j,M,(.068+S*.075)*o,(.38+S*.35)*a,100+t*11,i,.22,!1,s)}else{let e=t-4,n=e/8*Math.PI*2+r*(1.1+C*3.2),o=1-(r*(1.5+C*1.8)+e*.27)%1,s=h(.6,8.2*(1-C*.45),o);j.set(Math.cos(n)*s,.25+o*3.2,1.6+Math.sin(n)*s),M.set(0,1.9,1.6);let c=g(2.85,3.35,r)*(1-g(4.78,4.95,r))*Math.sin(o*Math.PI);G(this.chargeArcGeo,t,this.chargeArcSegs,j,M,.06*(.65+S*.65),.32*a,200+t*17,i,.3,!0,c*.85)}this.chargeArcGeo.attributes.position.needsUpdate=!0,this.chargeArcGeo.attributes.aAlpha.needsUpdate=!0}let re=r>=3.4&&r<4.9;if(this.upwardLeaderMesh.visible=re,re){let e=Math.floor(r*26);if(e!==this._lastLeaderKey||x){this._lastLeaderKey=e;let t=g(3.45,4.78,r),n=v(g(4.2,4.79,r)),i=1-g(4.79,4.9,r);for(let s=0;s<this.upwardLeaderCount;s++){let c=s<12?0:1+Math.floor((s-12)/4),l=this.spearConfigs[c],u=c===0,d=p(s*11.7+1.3),f=p(s*23.1+4.9),m=p(s*37.3+2.1),v=g(d*.44,d*.44+.2,t);if(v<=.01){j.set(0,-100,0),M.set(0,-100,0),G(this.upwardLeaderGeo,s,this.upwardLeaderSegs,j,M,0,0,1,e,0,!1,0);continue}let y=(r*((.72+f*.68)*(1+n*.85))+m)%1,b=(u?3.8+t*11.5+n*4.5:2.8+t*8.5+n*3.5)*(.78+f*.44),x=h(1.5,4.8+n*3.2,t)*(.72+d*.48),S=.35+_(y)*b,C=Math.max(.06,S-x),w=d*Math.PI*2+r*(.55+f*.75)*(s%2==0?1:-1),T=(u?.28+f*1.95:.22+f*1.25)*(1-n*.28),E=T*(.78+.32*Math.sin(y*Math.PI+m*6.28)),D=w+(.28+m*.45)*(s%2==0?1:-1);j.set(l.targetPos.x+Math.cos(w)*T,C,l.targetPos.z+Math.sin(w)*T),M.set(l.targetPos.x+Math.cos(D)*E,S,l.targetPos.z+Math.sin(D)*E);let O=Math.sin(y*Math.PI),k=.55+.45*p(e*3.1+s*7.7),A=v*O**.65*i*k*(.78+n*.42),N=(.03+m*.026+n*.024)*(u?1.12:.92)*o,P=(.28+t*.36)*a;G(this.upwardLeaderGeo,s,this.upwardLeaderSegs,j,M,N,P,420+s*19,e,.32,!0,A)}this.upwardLeaderGeo.attributes.position.needsUpdate=!0,this.upwardLeaderGeo.attributes.aAlpha.needsUpdate=!0}}let ie=g(d.eruption,4.87,r)*(1-g(7.15,8.38,r)),ae=g(4.86,4.98,r)*(1-g(6.95,7.85,r)),oe=g(4.86,4.98,r)*(1-g(6.8,7.45,r)),J=r>=6.03&&r<6.16?1-.24*Math.sin(m((r-6.03)/.13,0,1)*Math.PI):1,se=r>=6.14&&r<6.72?(r-6.14)/.46:-1,ce=r>=6.12&&r<6.62?(r-6.12)/.42:-1;if(this.pillarCoreInst.visible=ie>.01,this.pillarDarkInst.visible=ae>.01,this.helicalBladeInst.visible=oe>.01,this.pillarCoreInst.visible){let e=b(m((r-4.8)/.1,0,1)),t=b(m((r-4.86)/.18,0,1)),i=1-g(7.05,8.38,r)*.88,l=1+.07*Math.sin(r*30)*Math.cos(r*19)+E*.22,u=h(.24,1.16,t)*J*i*l*o*c,d=h(.12,1.06,e)*o*s;if(H.set(0,.02,1.6),V.set(0,r*2.5,0),B.setFromEuler(V),U.set(u,d,u),z.compose(H,B,U),this.pillarCoreInst.setMatrixAt(0,z),this._pillarCoreParams[0]=ie,this._pillarCoreParams[1]=g(7,8.38,r),this._pillarCoreParams[2]=se,this._pillarCoreParams[3]=0,V.set(0,-r*1.95,0),B.setFromEuler(V),U.set(u*1.05,d,u*1.05),z.compose(H,B,U),this.pillarDarkInst.setMatrixAt(0,z),this._pillarDarkParams[0]=ae*.88,this._pillarDarkParams[1]=g(6.9,7.85,r),this._pillarDarkParams[2]=se,this._pillarDarkParams[3]=0,this.helicalBladeInst.visible){let e=h(.45,1.08,b(m((r-4.86)/.24,0,1)))*J*(1+E*.16)*o*c;V.set(0,r*2.85,0),B.setFromEuler(V),U.set(e,d,e),z.compose(H,B,U),this.helicalBladeInst.setMatrixAt(0,z),this._bladeParams[0]=oe,this._bladeParams[1]=g(6.75,7.45,r)}let f=g(4.8,4.88,r)*(1-g(6.95,7.95,r)),p=g(4.86,5,r)*(1-g(6.75,7.35,r));for(let e=0;e<4;e++){let t=e+1,n=this.spearConfigs[t],i=4.8+e*.045,a=1-g(6.9+e*.06,7.75+e*.06,r)*.9;if(r<i||a<=.02||f<=.01){z.makeScale(0,0,0),this.pillarCoreInst.setMatrixAt(t,z),this.pillarDarkInst.setMatrixAt(t,z),this._pillarCoreParams[t*4]=0,this._pillarDarkParams[t*4]=0,this.helicalBladeInst.visible&&(this.helicalBladeInst.setMatrixAt(t,z),this._bladeParams[t*2]=0);continue}let l=b(m((r-i)/.12,0,1)),u=b(m((r-i-.05)/.18,0,1)),d=1+.08*Math.sin(r*33+e*1.7)+E*.24,_=h(.14,e<2?.62:.56,u)*J*a*d*o*c,v=h(.08,e<2?.82:.72,l)*o*s;H.set(n.targetPos.x,.02,n.targetPos.z),V.set(0,r*(e%2==0?2.6:-2.4)+e*1.2,0),B.setFromEuler(V),U.set(_,v,_),z.compose(H,B,U),this.pillarCoreInst.setMatrixAt(t,z),this._pillarCoreParams[t*4+0]=f*.96,this._pillarCoreParams[t*4+1]=g(6.85,7.95,r),this._pillarCoreParams[t*4+2]=ce,this._pillarCoreParams[t*4+3]=t*1.37,V.set(0,-r*(e%2==0?2.1:-1.9)+e*.8,0),B.setFromEuler(V),U.set(_*1.04,v,_*1.04),z.compose(H,B,U),this.pillarDarkInst.setMatrixAt(t,z),this._pillarDarkParams[t*4+0]=f*.85,this._pillarDarkParams[t*4+1]=g(6.8,7.65,r),this._pillarDarkParams[t*4+2]=ce,this._pillarDarkParams[t*4+3]=t*1.37,this.helicalBladeInst.visible&&(V.set(0,r*(e%2==0?3.2:-3)+e*1.5,0),B.setFromEuler(V),U.set(_*.92,v,_*.92),z.compose(H,B,U),this.helicalBladeInst.setMatrixAt(t,z),this._bladeParams[t*2+0]=p*.88,this._bladeParams[t*2+1]=g(6.7,7.35,r))}this.pillarCoreMat.uniforms.uTime.value=n,this.pillarCoreMat.uniforms.uJitter.value=a*(.95+E*.45),this.pillarCoreInst.instanceMatrix.needsUpdate=!0,this.pillarCoreInst.geometry.attributes.aInstParams.needsUpdate=!0,this.pillarDarkInst.visible&&(this.pillarDarkMat.uniforms.uTime.value=n,this.pillarDarkMat.uniforms.uJitter.value=a*1.1,this.pillarDarkInst.instanceMatrix.needsUpdate=!0,this.pillarDarkInst.geometry.attributes.aInstParams.needsUpdate=!0),this.helicalBladeInst.visible&&(this.helicalBladeMat.uniforms.uTime.value=n,this.helicalBladeMat.uniforms.uJitter.value=a*(1+E*.35),this.helicalBladeInst.instanceMatrix.needsUpdate=!0,this.helicalBladeInst.geometry.attributes.aInstParams.needsUpdate=!0)}let Y=!1;if(r>=4.8&&r<7.95){for(let e=0;e<5;e++){let t=this._ringSpecs[e],n=4.84+e*.06,i=7.18+e*.17,a=g(n,n+.18,r)*(1-g(i-.36,i,r))*.78,l=Math.exp(-(((r-(6.15+e*.07))/.14)**2));if(this._allHaloParams[e*2+0]=a,this._allHaloParams[e*2+1]=l,a>.01){Y=!0;let a=h(1.8,t.maxR,b(m((r-n)/.45,0,1)))*(1+l*.24)*J*o*c;H.set(0,(t.y+g(n,i,r)*1.4)*s,1.6),V.set(t.tiltX,t.tiltY,r*(e%2==0?2.3:-2)+e*.7),B.setFromEuler(V),U.set(a,a,a),z.compose(H,B,U),this.allHaloInst.setMatrixAt(e,z)}else z.makeScale(0,0,0),this.allHaloInst.setMatrixAt(e,z)}let e=m((r-4.8)/1.15,0,1),t=r>=4.8&&e<1?Math.sin(e**.4*Math.PI)*.68:0;if(this._allHaloParams[10]=t,this._allHaloParams[11]=0,t>.01){Y=!0;let t=h(1.5,13.2,b(e))*o;H.set(0,1.35,1.6),V.set(-Math.PI*.5,0,0),B.setFromEuler(V),U.set(t,t,t),z.compose(H,B,U),this.allHaloInst.setMatrixAt(5,z)}else z.makeScale(0,0,0),this.allHaloInst.setMatrixAt(5,z);let n=g(4.88,5.05,r)*(1-g(6.85,7.6,r))*.78;for(let e=0;e<4;e++){let t=this.spearConfigs[e+1],i=4.8+e*.045,a=h(.1,e<2?1.02:.9,b(m((r-i)/.12,0,1)))*o;for(let l=0;l<2;l++){let u=6+e*2+l;if(this._allHaloParams[u*2+0]=n,this._allHaloParams[u*2+1]=E,n>.01&&r>=i){Y=!0;let n=((l===0?5.2:12.6)*a+g(i,7.5,r)*1.1)*s,d=(l===0?3.8:4.9)*b(m((r-i)/.35,0,1))*(1+E*.22)*J*o*c;H.set(t.targetPos.x,n,t.targetPos.z),V.set(Math.PI*.5+(l===0?.14:-.16),e%2==0?.08:-.08,r*(l===0?2.4:-2.1)+e),B.setFromEuler(V),U.set(d,d,d),z.compose(H,B,U),this.allHaloInst.setMatrixAt(u,z)}else z.makeScale(0,0,0),this.allHaloInst.setMatrixAt(u,z)}}}this.allHaloInst.visible=Y,Y&&(this.allHaloMat.uniforms.uTime.value=r,this.allHaloInst.instanceMatrix.needsUpdate=!0,this.allHaloInst.geometry.attributes.aInstParams.needsUpdate=!0);let X=m((r-4.8)/1.45,0,1),le=r>=4.8&&X<1?Math.sin(X**.35*Math.PI)*(1+E*.35):0;if(this.spikeInst.visible=le>.01,this.spikeInst.visible){this.spikeMat.uniforms.uTime.value=r,this.spikeMat.uniforms.uOpacity.value=le;let e=b(X),t=b(m(X*2.2,0,1))*(1-X*.32)*o,n=(1-X*.55)*o;for(let r=0;r<this.spikeCount;r++){let i=p(r*2.17+.7),a=p(r*4.31+1.9),s=r/this.spikeCount*Math.PI*2+i*.25,c=.52+r%3*.34+a*.22,l=Math.cos(c),u=Math.cos(s)*l,d=Math.sin(c),f=Math.sin(s)*l;N.set(u,d,f).normalize();let m=h(1.4,3.2+i*2.2,e)*o;H.set(u*m,.4+d*m*.6,1.6+f*m),B.setFromUnitVectors(I,N),U.set((1.35+i*.85)*n,(6.5+a*6)*t,(1.35+i*.85)*n),z.compose(H,B,U),this.spikeInst.setMatrixAt(r,z)}this.spikeInst.instanceMatrix.needsUpdate=!0}let ue=g(4.82,5.12,r)*(1-g(6.75,8.25,r));if(this.cloudInst.visible=ue>.01,this.cloudInst.visible){this.cloudMat.uniforms.uTime.value=r,this.cloudMat.uniforms.uOpacity.value=ue,this.cloudMat.uniforms.uDissolve.value=g(6.55,8.25,r),this.cloudMat.uniforms.uInnerFlash.value=m(.28+T*.42+E*.25,0,.8);let e=Math.max(0,r-4.8),t=_(m(e/2.2,0,1)),n=this._activeClouds,i=Math.round(n*.42),a=Math.max(1,n-i);for(let r=0;r<n;r++){let n=p(r*3.31+.4),s=p(r*6.73+2.1),c=p(r*9.17+5.3),l=r*2.3999632+n*.65+e*(r%2==0?.15:-.12),u,d,f;if(r<i)u=h(3.4,6.8+s*4.2,t)*o,d=.7+c*2+e*.24,f=(1.68+s*1.48)*(.55+.58*t)*o;else{let l=(r-i)/a;u=h(4.2,(5.2+l*9.6)*(.82+s*.36),t)*o,d=h(16.8,17.8+l*5.2+c*1.8,t)+e*.2,f=(2.15+n*2.45)*(.52+.62*t)*o}H.set(Math.cos(l)*u,d,1.6+Math.sin(l)*u),V.set(n*6.28+e*.32,l,c*6.28),B.setFromEuler(V),U.set(f*1.18,f*.82,f),z.compose(H,B,U),this.cloudInst.setMatrixAt(r,z)}this.cloudInst.instanceMatrix.needsUpdate=!0}let de=w*(1-g(6.5,7.35,r));if(this.plumeMesh.visible=de>.01,this.plumeMesh.visible){let e=_(m((r-4.8)/2,0,1)),t=h(.5,1.48,e)*o;this.plumeMesh.scale.set(t,h(.45,1.28,e)*o,t),this.plumeMesh.rotation.y=r*1.5,this.plumeMat.uniforms.uTime.value=r,this.plumeMat.uniforms.uOpacity.value=de*.8,this.plumeMat.uniforms.uDissolve.value=g(6.4,7.35,r)}let et=w*(1-g(6.85,7.8,r));this.detonationBoltMesh.visible=et>.01;let Z=Math.floor(r*22);if(this.detonationBoltMesh.visible&&(Z!==this._lastDetKey||x)){this._lastDetKey=Z;let e=Math.floor(r*14),t=b(m((r-4.8)/.28,0,1)),n=1-g(6.9,7.8,r)*.7;for(let i=0;i<this.detonationBoltCount;i++){let s=et*(p(Z*1.73+i*11.37)>.24?.65+.55*p(Z*3.11+i*5.7):0)*(1+E*.35);if(s<.02)A(this.detonationBoltGeo,i,this.detBoltSegs);else if(i<14){let c=i%2==0?Z:e,l=i/14*Math.PI*2+r*(i%2==0?2.1:-1.8)+p(c+i*3.1)*1.4,u=l+(i%2==0?1.85:-1.85)+(p(c*2+i*5.3)-.5)*1.2,d=(.6+i%4*.85)*o,f=(1.5+i%4*1.05)*o,m=(i%3==0?.18:1.5+p(i*4.1+c)*6.5)*o;j.set(Math.cos(l)*d,m,1.6+Math.sin(l)*d),M.set(Math.cos(u)*f,(18.5+i%4*2.4)*t*o,1.6+Math.sin(u)*f),G(this.detonationBoltGeo,i,this.detBoltSegs,j,M,(i<6?.23:.14)*n*o,(i<6?2.35:1.85)*a,320+i*29,c,1.05,!1,s)}else if(i<30){let c=i-14,l=c%4+1,u=this.spearConfigs[l].targetPos,d=c>>2,f=d%2==0?Z:e,m=d*.25*Math.PI*2+r*(l%2==0?2.4:-2.2)+p(f+c*3.7)*1.5,h=m+(d%2==0?1.65:-1.65),g=(.45+d%2*.65)*o,_=(.95+d%3*.75)*o,v=(d===0?.16:1.2+p(c*5.1+f)*5.2)*o;j.set(u.x+Math.cos(m)*g,v,u.z+Math.sin(m)*g),M.set(u.x+Math.cos(h)*_,(15.5+d%3*2.2)*t*o,u.z+Math.sin(h)*_),G(this.detonationBoltGeo,i,this.detBoltSegs,j,M,(d<2?.17:.11)*n*o,1.65*a,420+i*31,f,.8,!1,s)}else if(i<38){let e=i-30,t=e%4+1,r=this.spearConfigs[t].targetPos,c=e<4?this.spearConfigs[0].targetPos:this.spearConfigs[t%4+1].targetPos;j.set(r.x,(3.2+p(Z+e*4.3)*13.5)*o,r.z),M.set(c.x,(3.8+p(Z*1.7+e*6.1)*14.5)*o,c.z),G(this.detonationBoltGeo,i,this.detBoltSegs,j,M,.175*n*o,1.85*a,490+i*33,Z,.9,!1,s)}else{let r=i-38,c=this.spearConfigs[r+1].targetPos,l=Math.atan2(c.z-1.6,c.x)+(p(e+r*6.1)-.5)*1.1,u=(13+p(e+r*2.9)*5.5)*t*o;j.set(c.x,(10+r%2*6.5)*o,c.z),M.set(Math.cos(l)*u,(.2+r%2*8.5)*o,1.6+Math.sin(l)*u),G(this.detonationBoltGeo,i,this.detBoltSegs,j,M,.17*n*o,2.15*a,520+i*37,Z,1.05,!0,s)}}this.detonationBoltGeo.attributes.position.needsUpdate=!0,this.detonationBoltGeo.attributes.aAlpha.needsUpdate=!0}let tt=r>=.22&&r<8.5,nt=r>=2.28&&r<=2.78?Math.floor(r*60):i;if(!tt)this.branchArcMesh.visible=!1;else if(nt!==this._lastBranchKey||x){this._lastBranchKey=nt;let e=!1,t=_(m((r-4.84)/2,0,1));for(let n=0;n<this.branchArcCount;n++)if(r<4.78){if(n>=12){A(this.branchArcGeo,n,this.branchSegs);continue}e=!0;let t=this.spearConfigs[0],o=this._spearDirs[0],s=this._spearCenters[0],c=g(.22,.85,r);if(n<6){j.copy(s).addScaledVector(o,(-.5+n/5*.28)*t.length);let e=.75+n%3*.42+p(n*4.7+i)*.45;M.copy(j).addScaledVector(o,-(2.4+p(n*6.1+i)*1.2)),M.x+=(n%2==0?1:-1)*e,M.y+=.55+p(n*3.1+i)*.75,G(this.branchArcGeo,n,this.branchSegs,j,M,.068,.32*a,500+n*13,i,.18,!0,c*(.68+.32*p(i*2+n*4.3)))}else{j.copy(s).addScaledVector(o,(-.18+(n-6)/5*.56)*t.length);let e=n/6*Math.PI*2+p(i+n*3.7)*.9,r=1.05*(.7+.6*p(n*5.1+i));M.copy(j).addScaledVector(o,.3),M.x+=Math.cos(e)*r,M.y+=Math.sin(e)*r*.85,M.z+=Math.sin(e+1.1)*r*.6,G(this.branchArcGeo,n,this.branchSegs,j,M,.048,.26*a,500+n*13,i,0,!0,c*(.5+.5*p(i*2+n*4.3)))}}else if(r<7.45){let s=g(4.84,4.98,r)*(1-g(6.85,7.45,r));if(s<=.02||p(i*2.17+n*7.91)<=.28){A(this.branchArcGeo,n,this.branchSegs);continue}if(e=!0,n<16){let e=n/16*Math.PI*2+p(i+n*3.7)*.9,r=(3.8+n%3*2.4)*o,c=(9.8+p(n*4.7+i)*6.5)*(.65+.4*t)*o;j.set(Math.cos(e)*r,(18.4+n%4*1.4)*o,1.6+Math.sin(e)*r),M.set(Math.cos(e+.32)*c,(6.8+p(n*6.3+i)*8.2)*o,1.6+Math.sin(e+.32)*c),G(this.branchArcGeo,n,this.branchSegs,j,M,.125*o,1.45*a,600+n*17,i,.55,!0,s*(.65+.45*p(i+n*5.9)+E*.3))}else{let e=n-16,t=e%5,c=this.spearConfigs[t].targetPos,l=e/20*Math.PI*2+r*2.2+p(i+e*4.3)*1.1,u=(1.6+e/20*(t===0?19.5:16)+(p(i+e*2.1)-.5)*2.2)*o,d=(t===0?1.5:.85)*o,f=(4.6+p(n*4.1+i)*4.4)*o;j.set(c.x+Math.cos(l)*d,u,c.z+Math.sin(l)*d),M.set(c.x+Math.cos(l+.42)*f,Math.max(.2,u+(p(n*2.9+i)-.45)*4.8),c.z+Math.sin(l+.42)*f),G(this.branchArcGeo,n,this.branchSegs,j,M,.092*o,1.28*a,650+n*19,i,.38,!0,s*(.62+.48*p(i+n*7.3)))}}else{let t=(1-g(7.25,8.5,r))*(n<8);if(t<=.02){A(this.branchArcGeo,n,this.branchSegs);continue}e=!0;let o=n/8*Math.PI*2+Math.floor(r*5)*.7,s=.8+p(n*3.1+i)*2.2,c=s+2+p(n*7.3+i)*2.4;j.set(Math.cos(o)*s,.14,1.6+Math.sin(o)*s),M.set(Math.cos(o+.45)*c,.18+p(n+i)*.42,1.6+Math.sin(o+.45)*c),G(this.branchArcGeo,n,this.branchSegs,j,M,.046,.24*a,700+n*19,i,.14,!0,t*(.4+.6*p(i*3+n)))}this.branchArcMesh.visible=e,e&&(this.branchArcGeo.attributes.position.needsUpdate=!0,this.branchArcGeo.attributes.aAlpha.needsUpdate=!0)}let Q=m((r-4.8)/.85,0,1),rt=r>=4.8&&r<5.65?Math.sin(Q*Math.PI):0;if(this.domeMesh.visible=rt>.01,this.domeMesh.visible){let e=h(1.2,10.6,b(Q))*o;this.domeMesh.scale.set(e,e*.58,e),this.domeMat.uniforms.uTime.value=r,this.domeMat.uniforms.uOpacity.value=rt*.52,this.domeMat.uniforms.uErode.value=g(.22,1,Q)}let $=!1;if(r>=4.8&&r<7.65)for(let e=0;e<4;e++){let t=this._waveStarts[e],n=m((r-t)/1.45,0,1),i=r>=t&&n<1?Math.sin(n*Math.PI)*(1-n*.32)*.56:0;if(this._waveOps[e]=i,i>.01){$=!0;let t=h(1.2,11.8+e*.9,_(n))*o;H.set(0,.08+e*.04,1.6),B.identity(),U.set(t,t,t),z.compose(H,B,U),this.waveRingInst.setMatrixAt(e,z)}else z.makeScale(0,0,0),this.waveRingInst.setMatrixAt(e,z)}this.waveRingInst.visible=$,$&&(this.waveRingMat.uniforms.uTime.value=r,this.waveRingInst.instanceMatrix.needsUpdate=!0,this.waveRingInst.geometry.attributes.aInstOpacity.needsUpdate=!0);let it=r>=1.84;if(this.sparkInst.visible=it,it){let e=this._activeSparks,t=Math.round(e*.22),n=Math.round(e*.42),i=Math.round(e*.8),a=g(4.82,5.02,r)*(1-g(6.85,8.35,r)),c=1-g(8.25,8.78,r);for(let l=0;l<e;l++){let e=p(l*1.13+.5),u=p(l*2.71+1.3),d=p(l*4.19+2.9),f=e*Math.PI*2,m=!1;if(l<t){let e=this.spearConfigs[l%5],t=r-e.impactTime;if(t>0&&t<.72){m=!0;let n=2.6+u*4.2,r=3+d*4,i=1-t/.72;H.set(e.targetPos.x+Math.cos(f)*n*t,Math.max(.05,r*t-4.9*t*t),e.targetPos.z+Math.sin(f)*n*t),U.set(.76*i,(1.05+u*1.15)*i,1),N.set(Math.cos(f)*n,r-9.8*t,Math.sin(f)*n).normalize(),B.setFromUnitVectors(I,N)}}else if(l<n){if(r>=2.75&&r<7.15){m=!0;let t=((r-2.75)*(.85+u*.65)+d)%1,n=f+t*4.8+r*1.8,i=h(4.8,.35,t)*(.6+e*.7)*(1-C*.45);H.set(Math.cos(n)*i,.12+t*6.8,1.6+Math.sin(n)*i);let a=Math.sin(t*Math.PI)*g(2.75,3.2,r)*(1-g(6.6,7.15,r));U.set(.66*a,(1+u*1)*a,1),N.set(-Math.sin(n),2.1,Math.cos(n)).normalize(),B.setFromUnitVectors(I,N)}}else if(l<i){let t=r-4.82;if(t>0&&a>.01){m=!0;let n=(t*(.55+u*.48)+d)%1,i=f+n*5.2+r*2.2,c=(2.4+e*5.2+n*2.6)*o;H.set(Math.cos(i)*c,.25+n*23.5*o*s,1.6+Math.sin(i)*c);let l=Math.sin(n*Math.PI)*a;U.set(.92*l,(1.9+u*2.5)*l,1),N.set(-Math.sin(i)*4.2,11.5,Math.cos(i)*4.2).normalize(),B.setFromUnitVectors(I,N)}}else{let t=r-4.8-d*1.8;if(t>0&&t<3.4){m=!0;let n=t/3.4,r=(3.6+u*6.8)*o,i=(4+e*6.5)*o,a=1-n*.55,s=f+t*.45;H.set(Math.cos(s)*r*t*a,Math.max(.08,i*t*.72-1.4*t*t+1.2*Math.sin(t*2.5+l)),1.6+Math.sin(s)*r*t*a);let d=(1-n)*c;U.set(.92*d,(1.3+u*1.6)*d,1),N.set(Math.cos(s)*2,2.8-1.6*t,Math.sin(s)*2).normalize(),B.setFromUnitVectors(I,N)}}m?z.compose(H,B,U):z.makeScale(0,0,0),this.sparkInst.setMatrixAt(l,z)}this.sparkInst.instanceMatrix.needsUpdate=!0}let at=r>=4.82&&r<8.75;if(this.slabInst.visible=at,at){for(let e=0;e<this.slabCount;e++){let t=p(e*4.13+2.7),n=p(e*6.37+.9),i=p(e*8.11+5.1),a=r-(4.82+i*.28);if(a>0&&a<3.7){let r=Math.min(a,2),s=Math.max(0,a-2),c=e/this.slabCount*Math.PI*2+t*.4+r*(.55+n*.45),l=(4.4+n*4.2+r*.65)*o,u=Math.max(.14,(1.6+i*10.5)*_(m(r/1.45,0,1))*o-4.2*s*s),d=(.82+n*.85)*g(0,.18,a)*(1-g(2.9,3.65,a))*o;H.set(Math.cos(c)*l,u,1.6+Math.sin(c)*l);let f=u<=.16?0:1;V.set(a*(.7+t*1.1)*f,c+a*.5*f,a*(.6+n*.9)*f),B.setFromEuler(V),U.set(d*1.32,d*.78,d),z.compose(H,B,U)}else z.makeScale(0,0,0);this.slabInst.setMatrixAt(e,z)}this.slabInst.instanceMatrix.needsUpdate=!0,this.slabMat.uniforms.uGlow.value=.9*(1-g(6.5,8,r))}let ot=r>=4.8&&r<8.05;if(this.debrisInst.visible=ot,ot){let e=this._activeDebris;for(let t=0;t<e;t++){let e=p(t*3.17+7.1),n=p(t*5.23+1.9),i=p(t*7.41+4.3),a=r-(4.8+i*.3);if(a>0&&a<2.95){let t=e*Math.PI*2,r=(3.4+n*6.5)*o,s=(5+i*6.4)*o;H.set(Math.cos(t)*r*a,Math.max(.1,s*a-6.2*a*a),1.6+Math.sin(t)*r*a);let c=(.54+n*.92)*(1-g(2.1,2.95,a));V.set(a*(3+e*5),a*(2+n*4),i*6),B.setFromEuler(V),U.set(c*1.35,c*.65,c),z.compose(H,B,U)}else z.makeScale(0,0,0);this.debrisInst.setMatrixAt(t,z)}this.debrisInst.instanceMatrix.needsUpdate=!0,this.debrisEmissiveMat.emissiveIntensity=.14*(1-g(6.7,7.8,r))}let st=g(4.85,5.3,r)*(1-g(7.35,8.75,r));this.wispInst.visible=st>.01,this.wispMat.uniforms.uOpacity.value=st,this.wispInst.visible&&this.orientWisps(r,t),this.pointLight.visible=!0,this.pointLight.intensity=(1.2+S*2.2+T*4+E*2)*(1-D)*o}orientWisps(e,t){if(this.wispInst.visible){let n=t?t.quaternion:B.identity(),r=Math.max(0,e-4.8),i=this._activeWisps;for(let t=0;t<i;t++){let i=p(t*6.13+.9),a=p(t*8.27+3.1),o=i*Math.PI*2+e*.25,s=1.5+a*5.8+r*.65,c=.45+(r*(.95+i*.85)+a*3)%7.5,l=(1.45+a*1.95)*(.7+r*.14);H.set(Math.cos(o)*s,c,1.6+Math.sin(o)*s),U.set(l,l,l),z.compose(H,n,U),this.wispInst.setMatrixAt(t,z)}this.wispInst.instanceMatrix.needsUpdate=!0}}reset(){this._lastSpearArcKey=-1,this._lastChargeKey=-1,this._lastLeaderKey=-1,this._lastDetKey=-1,this._lastBranchKey=-1,this._lastParamSig=``,this.group.traverse(e=>{e!==this.group&&(e.isMesh||e.isLight)&&(e.visible=!1)})}dispose(){this.group.traverse(e=>{e.geometry&&e.geometry.dispose(),e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e.dispose()):e.material.dispose())}),this.scene.remove(this.group)}};function q(e={}){let t=e.quality===`low`||e.quality===`medium`?e.quality:`high`;return{size:l(e.size,.25,2,1),speed:l(e.speed,.25,2,1),quality:t,coreColor:u(e.coreColor,f.coreColor),midColor:u(e.midColor,f.midColor),outerColor:u(e.outerColor,f.outerColor),energyIntensity:l(e.energyIntensity,.4,1.8,1),jitterScale:l(e.jitterScale,0,4,2),pillarHeight:l(e.pillarHeight,.4,2,1),pillarRadius:l(e.pillarRadius,.4,2,1),formationSpread:l(e.formationSpread,.5,1.8,1),spearScale:l(e.spearScale,.5,2,1),density:l(e.density,.25,1,1),burstDuration:l(e.burstDuration,1,6,d.sustainEnd-d.eruption)}}return e.FiveThunderSpearsVFX=K,e.LANCE_TIMING=d,e.createFiveThunderLancesEffect=function(e,n={}){let{launch:r,sustainEnd:i}=d,a={start:r,end:d.duration-i,...e.lifecycle},o=new t.Group;o.name=e.id;let s=q(n),c=0,l=!1,u=new K(o,s),f,p=new t.Quaternion;o.scale.setScalar(s.size);function h(e,t){if(l||!Number.isFinite(e))return;let n=m(e,0,u.duration);n<c&&u.reset(),c=n,o.visible=c<u.duration,t&&(f=t),o.visible&&(u.update(c,f),f&&p.copy(f.quaternion))}return h(0),{group:o,lifecycle:a,get duration(){return u.duration},get settings(){return s},get elapsed(){return c},get finished(){return l||c>=u.duration},get phase(){return this.finished?`finished`:c<a.start?`starting`:c>=u.duration-a.end?`ending`:`active`},seek:h,update(e,t){!this.finished&&Number.isFinite(e)&&e>0&&h(c+e*s.speed,t)},reset(){u.reset(),h(0)},setOptions(e={}){if(l)return;let t=q({...s,...e});t.quality!==s.quality&&u.setQuality(t.quality),(t.coreColor!==s.coreColor||t.midColor!==s.midColor||t.outerColor!==s.outerColor)&&u.setColors(t.coreColor,t.midColor,t.outerColor),u.setTunables(t),s=t,o.scale.setScalar(s.size),h(Math.min(c,u.duration))},render(e,t,n){f=n,!l&&c<u.duration&&u.wispInst.visible&&!p.equals(n.quaternion)&&(u.orientWisps(c,n),p.copy(n.quaternion)),e.render(t,n)},dispose(){l||(l=!0,o.visible=!1,u.dispose(),o.removeFromParent())}}},e.normalizeFiveThunderLancesOptions=q,e})({},e);t.FiveThunderSpearsVFX,t.LANCE_TIMING;var n=t.createFiveThunderLancesEffect;t.normalizeFiveThunderLancesOptions;var r={size:1,speed:1,quality:`high`,coreColor:`#fff8e2`,midColor:`#ffb829`,outerColor:`#c44205`,energyIntensity:1,jitterScale:2,pillarHeight:1,pillarRadius:1,formationSpread:1,spearScale:1,density:1,burstDuration:2.45};function i(e={}){return n({id:`five-thunder-lances`,lifecycle:{start:1.5,end:1.5500000000000007}},{...r,...e})}export{i as default,r as defaultOptions};