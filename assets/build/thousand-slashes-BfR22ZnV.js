import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);function l(e){let t=e>>>0;return function(){t|=0,t=t+0x6d2b79f5|0;let e=Math.imul(t^t>>>15,1|t);return(((e=e+Math.imul(e^e>>>7,61|e)^e)^e>>>14)>>>0)/4294967296}}function u(e){return e<0?0:e>1?1:e}function d(e,t,n){let r=u((n-e)/(t-e));return r*r*(3-2*r)}function f(e){let n=new t.Color(e),r={h:0,s:0,l:0};n.getHSL(r);let i=new t.Color().setHSL((r.h+.04)%1,Math.min(1,r.s*.45),.93),a=new t.Color().setHSL(r.h,Math.min(1,Math.max(.75,r.s)),Math.min(.62,Math.max(.45,r.l))),o=new t.Color().setHSL((r.h-.04+1)%1,Math.min(1,Math.max(.78,r.s)),.28),s=new t.Color().setHSL((r.h-.05+1)%1,Math.min(.85,r.s*.7),.045);return{core:`#`+i.getHexString(),mid:`#`+a.getHexString(),deep:`#`+o.getHexString(),ink:`#`+s.getHexString()}}function p(e){let n=e.radiusX||4.8,r=e.radiusZ||2.5,i=e.width||1.85,a=e.arcSpan||Math.PI*1.08,o=e.startAngle||-a*.5,s=e.camber===void 0?.3:e.camber,c=e.segU||60,l=e.segV||10,d=(c+1)*(l+1),f=new Float32Array(d*3),p=new Float32Array(d*3),m=new Float32Array(d*2),h=new Float32Array(d*2),g=[],_=0,v=0;for(let t=0;t<=c;t++){let d=t/c,g=o+d*a,y=Math.cos(g),b=Math.sin(g),x=Math.sin(Math.min(1,d*1.35)*Math.PI*.5)**.48,S=u(1-Math.max(0,(d-.14)/.86))**.82,C=i*x*(.1+.9*S),w=(d-.5)*(e.helix||.34);for(let e=0;e<=l;e++){let t=e/l,i=1-C/Math.max(n,r)*t,a=n*i,o=r*i,c=Math.sin(t*Math.PI)*s*(.3+.7*x)+w;f[_]=y*a,f[_+1]=c,f[_+2]=b*o,p[_]=y*.16,p[_+1]=.97,p[_+2]=b*.16,_+=3,m[v]=d,m[v+1]=t,h[v]=y*(a-n),h[v+1]=b*(o-r),v+=2}}for(let e=0;e<c;e++)for(let t=0;t<l;t++){let n=e*(l+1)+t,r=(e+1)*(l+1)+t,i=(e+1)*(l+1)+(t+1),a=e*(l+1)+(t+1);g.push(n,r,a,r,i,a)}let y=new t.BufferGeometry;return y.setAttribute(`position`,new t.BufferAttribute(f,3)),y.setAttribute(`normal`,new t.BufferAttribute(p,3)),y.setAttribute(`uv`,new t.BufferAttribute(m,2)),y.setAttribute(`aBladeInset`,new t.BufferAttribute(h,2)),y.setIndex(g),y.computeVertexNormals(),y}function m(e,n){let r=e*.5,i=n*.5,a=new Float32Array([-r,0,0,0,i,0,0,-i,0,0,0,i,0,0,-i,r,0,0]),o=new Float32Array([0,.5,.5,0,.5,1,.5,0,.5,1,1,.5]),s=[0,1,5,0,5,2,0,3,5,0,5,4],c=new t.BufferGeometry;return c.setAttribute(`position`,new t.BufferAttribute(a,3)),c.setAttribute(`uv`,new t.BufferAttribute(o,2)),c.setIndex(s),c.computeVertexNormals(),c}let h=`
    attribute float aPhase;
    attribute float aSeed;
    attribute vec2 aBladeInset;
    varying vec2 vUv;
    varying float vPhase;
    varying float vSeed;
    varying vec3 vNormalW;
    varying vec3 vViewDirW;
    uniform float uUseInstance;
    uniform float uPhase;
    uniform float uSeed;
    uniform float uThickness;

    void main() {
      vUv = uv;
      vPhase = mix(uPhase, aPhase, uUseInstance);
      vSeed = mix(uSeed, aSeed, uUseInstance);

      // Above the previous 2x limit, keep the cutting edge fixed and widen the actual ribbon.
      vec3 bladePosition = position;
      bladePosition.xz += aBladeInset * clamp((uThickness - 2.0) * 0.35, 0.0, 0.7);

      vec4 worldPos;
      vec3 worldNorm;
      #ifdef USE_INSTANCING
        worldPos = modelMatrix * instanceMatrix * vec4(bladePosition, 1.0);
        worldNorm = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
      #else
        worldPos = modelMatrix * vec4(bladePosition, 1.0);
        worldNorm = normalize(mat3(modelMatrix) * normal);
      #endif
      vNormalW = worldNorm;
      vViewDirW = normalize(cameraPosition - worldPos.xyz);
      gl_Position = projectionMatrix * viewMatrix * worldPos;
    }
  `,g=`
    precision highp float;
    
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
      float v = 0.0;
      float amp = 0.5;
      for (int i = 0; i < 4; i++) {
        v += amp * vnoise(p);
        p *= 2.04;
        amp *= 0.5;
      }
      return v;
    }
  
    varying vec2 vUv;
    uniform vec3 uColorCore;
    uniform vec3 uColorMid;
    uniform vec3 uColorDeep;
    uniform float uTime;
    uniform float uIntensity;
    uniform float uMode;

    void main() {
      if (uIntensity <= 0.005) discard;
      vec2 p = vUv * 2.0 - 1.0;
      float r = length(p);
      if (r > 1.0) discard;

      if (uMode < 0.5) {
        float ang = atan(p.y, p.x);
        float turb = fbm(vec2(ang * 2.0 + uTime * 1.5, r * 3.8 - uTime * 1.8));
        float g = exp(-r * r * 4.2) * (0.72 + 0.32 * turb);
        vec3 col = mix(uColorDeep, uColorMid, smoothstep(0.90, 0.22, r));
        col = mix(col, uColorCore * 0.95, exp(-r * r * 14.0) * 0.42);
        gl_FragColor = vec4(col * g * uIntensity, g * uIntensity);
      } else {
        float ang = atan(p.y, p.x);
        float scorch = fbm(vec2(ang * 3.0, r * 4.5));
        float pool = pow(1.0 - r, 1.9) * (0.78 + 0.32 * scorch);
        vec3 col = mix(uColorDeep, uColorMid, pow(1.0 - r, 1.35));
        col = mix(col, uColorCore, pow(1.0 - r, 4.0) * 0.38);
        gl_FragColor = vec4(col * pool * uIntensity, pool * uIntensity);
      }
    }
  `,_=`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,v=`
    attribute float aAlpha;
    varying vec2 vUv;
    varying float vAlpha;
    void main() {
      vUv = uv;
      vAlpha = aAlpha;
      gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    }
  `;var y=class{constructor(e={}){this.params={scale:e.scale===void 0?1:e.scale,thickness:e.thickness===void 0?b.detailRange.default:e.thickness,density:e.density===void 0?1:e.density,duration:e.duration===void 0?b.duration:e.duration,slashSpeed:e.slashSpeed===void 0?1:e.slashSpeed,sizeVariance:e.sizeVariance===void 0?1:e.sizeVariance,groundCrackWidth:e.groundCrackWidth===void 0?1:e.groundCrackWidth},this.duration=this.params.duration,this.group=new t.Group,this.group.name=`ThousandSlashesVFX`,this.seed=e.seed||202611,this.currentStormEnergy=0,this.colors={core:new t.Color(e.core||`#fff4cf`),mid:new t.Color(e.mid||`#ff5514`),deep:new t.Color(e.deep||`#9e090c`),ink:new t.Color(e.ink||`#140203`)},this._mat4=new t.Matrix4,this._pos=new t.Vector3,this._quat=new t.Quaternion,this._scale=new t.Vector3,this._euler=new t.Euler,this._camPos=new t.Vector3(0,6,22),this._geometries=[],this._materials=[],this._colorUniforms=[],this._thicknessUniforms=[],this._buildAllLayers(),this.setParams(this.params),this.setTime(0)}_regGeom(e){return this._geometries.push(e),e}_regMat(e){return this._materials.push(e),e.uniforms&&((e.uniforms.uColorCore||e.uniforms.uColorMid||e.uniforms.uColorDeep||e.uniforms.uColorInk)&&this._colorUniforms.push(e.uniforms),e.uniforms.uThickness&&this._thicknessUniforms.push(e.uniforms.uThickness)),e}_makeSlashMat(e={}){return this._regMat(new t.ShaderMaterial({vertexShader:h,fragmentShader:`
    precision highp float;
    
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
      float v = 0.0;
      float amp = 0.5;
      for (int i = 0; i < 4; i++) {
        v += amp * vnoise(p);
        p *= 2.04;
        amp *= 0.5;
      }
      return v;
    }
  
    varying vec2 vUv;
    varying float vPhase;
    varying float vSeed;
    varying vec3 vNormalW;
    varying vec3 vViewDirW;

    uniform vec3 uColorCore;
    uniform vec3 uColorMid;
    uniform vec3 uColorDeep;
    uniform vec3 uColorInk;
    uniform float uTime;
    uniform float uOpacity;
    uniform float uInkAmount;
    uniform float uGlowBoost;
    uniform float uErodeExtra;
    uniform float uThickness;

    void main() {
      if (vPhase <= 0.001 || vPhase >= 0.999) discard;

      float u = vUv.x;
      // Dynamically adjust slash blade thickness via UV remapping
      float v = vUv.y / max(0.35, uThickness);
      if (v > 1.0) discard;

      float headPos = smoothstep(0.0, 0.20, vPhase) * 1.12;
      float tailPos = smoothstep(0.32, 1.0, vPhase) * 1.12;
      float headMask = 1.0 - smoothstep(headPos - 0.10, headPos + 0.02, u);
      float tailMask = smoothstep(tailPos - 0.04, tailPos + 0.26, u);
      float arcAlive = headMask * tailMask;
      if (arcAlive < 0.01) discard;

      float flow = u * 4.4 - uTime * 2.3 + vSeed * 17.3;
      float streakA = fbm(vec2(flow, v * 12.0 + vSeed * 5.1));
      float streakB = fbm(vec2(u * 9.5 - uTime * 3.5 + vSeed * 9.7, v * 24.0));
      float brush = mix(streakA, streakB, 0.48);

      float edgeCore = exp(-v * 26.0) * (0.88 + 0.32 * streakB);
      float rimLine = smoothstep(0.055, 0.0, v) * (1.0 - smoothstep(0.90, 1.0, u));

      float midBand = smoothstep(0.42, 0.04, v) * (0.50 + 0.60 * streakA);
      float bodyVeil = smoothstep(1.0, 0.05, v) * (0.30 + 0.70 * brush);

      float fadeOut = 1.0 - smoothstep(0.54, 1.0, vPhase);
      float erodeThresh = clamp(mix(0.13, 0.80, 1.0 - fadeOut * arcAlive) + uErodeExtra, 0.0, 0.96);
      float shapeMask = smoothstep(erodeThresh, erodeThresh + 0.21, bodyVeil + edgeCore * 0.95);

      float veilAlpha = mix(0.94, 0.36, smoothstep(0.06, 0.78, v));
      float tipMask = smoothstep(0.0, 0.04, u) * smoothstep(1.0, 0.78, u);
      float alpha = clamp((shapeMask * veilAlpha + rimLine * 0.98) * tipMask * arcAlive * uOpacity, 0.0, 1.0);
      if (alpha < 0.015) discard;

      float inkNoise = fbm(vec2(u * 6.4 - uTime * 1.5 + vSeed * 13.0, v * 16.5));
      float inkSlashA = smoothstep(0.47, 0.62, inkNoise) * smoothstep(0.06, 0.16, v) * smoothstep(0.94, 0.30, v);
      float inkSlashB = smoothstep(0.58, 0.71, streakB) * smoothstep(0.08, 0.20, v) * smoothstep(0.90, 0.26, v);
      float inkMask = clamp((inkSlashA * 0.94 + inkSlashB * 0.95) * uInkAmount, 0.0, 0.96);

      vec3 col = mix(uColorDeep, uColorMid, clamp(midBand * 0.95, 0.0, 1.0));
      col += uColorMid * pow(clamp(1.0 - v, 0.0, 1.0), 4.6) * 0.34 * uGlowBoost;
      col = mix(col, uColorInk, inkMask * (1.0 - rimLine));
      alpha = clamp(alpha + inkMask * shapeMask * 0.35 * tipMask * arcAlive * uOpacity, 0.0, 1.0);

      float hotMix = clamp(edgeCore * 1.18 + rimLine * 0.96, 0.0, 1.0);
      col = mix(col, uColorCore * (1.34 * uGlowBoost), hotMix);

      float ndotv = abs(dot(normalize(vNormalW), normalize(vViewDirW)));
      col += uColorMid * pow(1.0 - ndotv, 2.4) * 0.20 * (1.0 - inkMask * 0.85);

      gl_FragColor = vec4(col, alpha);
    }
  `,uniforms:{uColorCore:{value:this.colors.core.clone()},uColorMid:{value:this.colors.mid.clone()},uColorDeep:{value:this.colors.deep.clone()},uColorInk:{value:this.colors.ink.clone()},uTime:{value:0},uPhase:{value:.5},uSeed:{value:e.seed||1},uUseInstance:{value:+!!e.instanced},uOpacity:{value:e.opacity===void 0?1:e.opacity},uInkAmount:{value:e.inkAmount===void 0?.94:e.inkAmount},uGlowBoost:{value:e.glowBoost===void 0?1.05:e.glowBoost},uErodeExtra:{value:0},uThickness:{value:this.params.thickness}},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:e.additive?t.AdditiveBlending:t.NormalBlending}))}_buildAllLayers(){let e=l(this.seed),n=[{rx:9.6,rz:3.75,w:3.65,span:Math.PI*1.16,camber:.56,helix:.62,pos:[-.3,2.05,.08],rot:[.24,-.4,.28],seed:1.1,offset:0,period:.21,dur:.195},{rx:4.65,rz:1.95,w:2.35,span:Math.PI*1.05,camber:.42,helix:-.32,pos:[.82,2.55,.62],rot:[1.38,.2,-1.52],seed:3.7,offset:.025,period:.225,dur:.205},{rx:5.02,rz:2.85,w:2.45,span:Math.PI*1.08,camber:.45,helix:.38,pos:[.22,2.95,-.48],rot:[-.74,.48,-.34],seed:6.4,offset:.05,period:.24,dur:.215}];this._heroes=[],n.forEach((e,n)=>{let r=this._regGeom(p({radiusX:e.rx,radiusZ:e.rz,width:e.w,arcSpan:e.span,camber:e.camber,helix:e.helix,segU:64,segV:12})),i=this._makeSlashMat({seed:e.seed,opacity:1,inkAmount:.96,glowBoost:1.08}),a=new t.Mesh(r,i);a.position.set(e.pos[0],e.pos[1],e.pos[2]),a.rotation.set(e.rot[0],e.rot[1],e.rot[2]),a.renderOrder=13+n,a.frustumCulled=!1,this.group.add(a),this._heroes.push({mesh:a,mat:i,cfg:e,baseRot:a.rotation.clone()})}),this._echoes=[],n.forEach((e,n)=>{let r=this._regGeom(p({radiusX:e.rx*1.05,radiusZ:e.rz*1.05,width:e.w*1.1,arcSpan:e.span*.94,camber:e.camber*.78,helix:e.helix,segU:38,segV:8})),i=this._makeSlashMat({seed:e.seed+20,opacity:.44,inkAmount:.68,glowBoost:.68}),a=new t.Mesh(r,i);a.position.set(e.pos[0],e.pos[1]-.04,e.pos[2]),a.rotation.set(e.rot[0],e.rot[1],e.rot[2]),a.renderOrder=9+n,a.frustumCulled=!1,this.group.add(a),this._echoes.push({mesh:a,mat:i,cfg:e,baseRot:a.rotation.clone()})});let r=this._regGeom(p({radiusX:6.15,radiusZ:3.38,width:2.25,arcSpan:Math.PI*.98,camber:.36,helix:.33,segU:36,segV:8}));this._flurryPhaseArr=new Float32Array(40);let i=new Float32Array(40);this._flurryData=[];for(let t=0;t<40;t++){i[t]=e()*50;let n=t<4?.005+t*.01:.04+(t-4)/36*.68,r=e()**1.15;this._flurryData.push({startT:n,life:(.46+e()*.26)/6,repeatPeriod:(1.55+e()*.65)/6,px:(e()-.5)*2.7,py:1.35+e()*2.25,pz:(e()-.5)*2.4,rx:(e()-.5)*Math.PI*1.45,ry:(e()-.5)*Math.PI*2,rz:(e()-.5)*Math.PI*1.45,sweepAngle:(e()>.5?1:-1)*(.45+e()*.45),randScale:r,randY:e(),randZ:e()})}this._flurryPhaseAttr=new t.InstancedBufferAttribute(this._flurryPhaseArr,1),r.setAttribute(`aPhase`,this._flurryPhaseAttr),r.setAttribute(`aSeed`,new t.InstancedBufferAttribute(i,1)),this._flurryMat=this._makeSlashMat({instanced:!0,opacity:.94,inkAmount:.9,glowBoost:1.02}),this._flurryMesh=new t.InstancedMesh(r,this._flurryMat,40),this._flurryMesh.renderOrder=12,this._flurryMesh.frustumCulled=!1,this.group.add(this._flurryMesh),this._needleMat=this._regMat(new t.ShaderMaterial({vertexShader:v,fragmentShader:`
    precision highp float;
    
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
      float v = 0.0;
      float amp = 0.5;
      for (int i = 0; i < 4; i++) {
        v += amp * vnoise(p);
        p *= 2.04;
        amp *= 0.5;
      }
      return v;
    }
  
    varying vec2 vUv;
    varying float vAlpha;
    uniform vec3 uColorCore;
    uniform vec3 uColorMid;
    uniform vec3 uColorDeep;
    void main() {
      if (vAlpha <= 0.01) discard;
      float along = pow(sin(vUv.x * 3.14159265), 0.72);
      float across = 1.0 - abs(vUv.y - 0.5) * 2.0;
      float n = fbm(vec2(vUv.x * 8.0, vUv.y * 6.0));
      float body = smoothstep(0.10, 0.85, across * along * (0.72 + 0.45 * n));
      float core = pow(clamp(across, 0.0, 1.0), 2.4) * along;
      vec3 col = mix(uColorDeep, uColorMid, smoothstep(0.15, 0.65, across));
      col = mix(col, uColorCore * 1.42, clamp(core * 1.2, 0.0, 1.0));
      gl_FragColor = vec4(col * (body * 0.75 + core * 0.85) * vAlpha, clamp((body * 0.8 + core) * vAlpha, 0.0, 1.0));
    }
  `,uniforms:{uColorCore:{value:this.colors.core.clone()},uColorMid:{value:this.colors.mid.clone()},uColorDeep:{value:this.colors.deep.clone()}},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending}));let a=this._regGeom(p({radiusX:8.25,radiusZ:3.45,width:1.45,arcSpan:Math.PI*1.06,camber:.39,helix:.45,segU:44,segV:6}));this._inkPhaseArr=new Float32Array(12);let o=new Float32Array(12);this._inkData=[];for(let t=0;t<12;t++)o[t]=12+t*6.7,this._inkData.push({offset:t*.2,px:(e()-.5)*1.2,py:1.75+t%3*.52,pz:(e()-.5)*1.05,rx:t===0?.24:.22+(t-3.5)*.4,ry:t===0?-.4:-.35+t*.56,rz:t===0?.28:.2+(t%2==0?.36:-.84),sweepAngle:(t%2==0?1:-1)*.38,randScale:t%4/3});this._inkPhaseAttr=new t.InstancedBufferAttribute(this._inkPhaseArr,1),a.setAttribute(`aPhase`,this._inkPhaseAttr),a.setAttribute(`aSeed`,new t.InstancedBufferAttribute(o,1)),this._inkMat=this._regMat(new t.ShaderMaterial({vertexShader:h,fragmentShader:`
    precision highp float;
    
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
      float v = 0.0;
      float amp = 0.5;
      for (int i = 0; i < 4; i++) {
        v += amp * vnoise(p);
        p *= 2.04;
        amp *= 0.5;
      }
      return v;
    }
  
    varying vec2 vUv;
    varying float vPhase;
    varying float vSeed;
    uniform vec3 uColorInk;
    uniform vec3 uColorDeep;
    uniform vec3 uColorMid;
    uniform float uTime;
    uniform float uOpacity;
    uniform float uThickness;

    void main() {
      if (vPhase <= 0.001 || vPhase >= 0.999) discard;
      float u = vUv.x;
      float v = vUv.y / max(0.35, uThickness);
      if (v > 1.0) discard;
      float head = 1.0 - smoothstep(smoothstep(0.0, 0.20, vPhase) - 0.08, smoothstep(0.0, 0.20, vPhase) + 0.02, u);
      float tail = smoothstep(smoothstep(0.30, 1.0, vPhase) - 0.04, smoothstep(0.30, 1.0, vPhase) + 0.24, u);
      float n = fbm(vec2(u * 8.2 - uTime * 2.0 + vSeed * 11.0, v * 14.0));
      float coreRibbon = smoothstep(0.26, 0.50, n * (1.0 - abs(v - 0.34) * 2.0));
      float fade = 1.0 - smoothstep(0.58, 1.0, vPhase);
      float alpha = coreRibbon * head * tail * fade * smoothstep(0.0, 0.05, u) * smoothstep(1.0, 0.78, u) * uOpacity;
      if (alpha < 0.02) discard;
      float rim = smoothstep(0.06, 0.0, v) * 0.42;
      vec3 col = mix(uColorInk * 0.65, uColorDeep * 0.50, smoothstep(0.52, 0.86, n) * 0.40);
      col = mix(col, uColorMid * 0.88, rim);
      gl_FragColor = vec4(col, clamp(alpha * 1.18, 0.0, 0.97));
    }
  `,uniforms:{uColorInk:{value:this.colors.ink.clone()},uColorDeep:{value:this.colors.deep.clone()},uColorMid:{value:this.colors.mid.clone()},uTime:{value:0},uPhase:{value:.5},uSeed:{value:1},uUseInstance:{value:1},uOpacity:{value:.98},uThickness:{value:this.params.thickness}},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending})),this._inkMesh=new t.InstancedMesh(a,this._inkMat,12),this._inkMesh.renderOrder=19,this._inkMesh.frustumCulled=!1,this.group.add(this._inkMesh);let s=this._regGeom(m(1,.42));this._xSlashAlphaArr=new Float32Array(6),this._xSlashAlphaAttr=new t.InstancedBufferAttribute(this._xSlashAlphaArr,1),s.setAttribute(`aAlpha`,this._xSlashAlphaAttr),this._xSlashMesh=new t.InstancedMesh(s,this._needleMat,6),this._xSlashMesh.renderOrder=17,this._xSlashMesh.frustumCulled=!1,this._xSlashData=[{startT:0,period:.21,life:.055,rx:.12,ry:-.35,rz:.62,len:9.2},{startT:.01,period:.21,life:.055,rx:-.18,ry:.25,rz:-.68,len:7.2},{startT:.09,period:.235,life:.06,rx:.25,ry:.72,rz:1.15,len:10.6},{startT:.105,period:.235,life:.06,rx:-.22,ry:-.65,rz:-1.1,len:6.4},{startT:-.5,period:99,life:.15,rx:.15,ry:-.32,rz:.48,len:12.2,isFinale:!0},{startT:-.48,period:99,life:.15,rx:-.15,ry:.38,rz:-.58,len:11.4,isFinale:!0}],this.group.add(this._xSlashMesh);let c=this._regGeom(new t.PlaneGeometry(1,1));this._coreGlowMat=this._regMat(new t.ShaderMaterial({vertexShader:_,fragmentShader:g,uniforms:{uColorCore:{value:this.colors.core.clone()},uColorMid:{value:this.colors.mid.clone()},uColorDeep:{value:this.colors.deep.clone()},uTime:{value:0},uIntensity:{value:0},uMode:{value:0}},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending})),this._coreGlowMesh=new t.Mesh(c,this._coreGlowMat),this._coreGlowMesh.position.set(.12,2.2,0),this._coreGlowMesh.scale.set(8,8,1),this._coreGlowMesh.renderOrder=10,this.group.add(this._coreGlowMesh),this._groundPoolMat=this._regMat(new t.ShaderMaterial({vertexShader:_,fragmentShader:g,uniforms:{uColorCore:{value:this.colors.core.clone()},uColorMid:{value:this.colors.mid.clone()},uColorDeep:{value:this.colors.deep.clone()},uTime:{value:0},uIntensity:{value:0},uMode:{value:1}},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending})),this._groundPoolMesh=new t.Mesh(c,this._groundPoolMat),this._groundPoolMesh.rotation.x=-Math.PI*.5,this._groundPoolMesh.position.set(0,.025,0),this._groundPoolMesh.scale.set(20.2,15.3,1),this._groundPoolMesh.renderOrder=2,this.group.add(this._groundPoolMesh);let u=this._regGeom(new t.PlaneGeometry(1,1));this._markAlphaArr=new Float32Array(32),this._markAlphaAttr=new t.InstancedBufferAttribute(this._markAlphaArr,1),u.setAttribute(`aAlpha`,this._markAlphaAttr),this._markMat=this._regMat(new t.ShaderMaterial({vertexShader:v,fragmentShader:`
    precision highp float;
    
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
      float v = 0.0;
      float amp = 0.5;
      for (int i = 0; i < 4; i++) {
        v += amp * vnoise(p);
        p *= 2.04;
        amp *= 0.5;
      }
      return v;
    }
  
    varying vec2 vUv;
    varying float vAlpha;
    uniform vec3 uColorInk;
    uniform vec3 uColorDeep;
    uniform vec3 uColorMid;
    uniform vec3 uColorCore;
    void main() {
      if (vAlpha <= 0.01) discard;
      float along = pow(sin(vUv.x * 3.14159265), 0.58);
      float n1 = fbm(vec2(vUv.x * 7.5, vUv.y * 4.2));
      float n2 = fbm(vec2(vUv.x * 16.0, vUv.y * 9.0));
      float across = 1.0 - abs(vUv.y - 0.5) * 2.0;
      float gouge = smoothstep(0.18, 0.60, across * along * (0.62 + 0.78 * n1));
      if (gouge < 0.02) discard;
      float seam = pow(clamp(across * along * (0.75 + 0.45 * n2), 0.0, 1.0), 3.2);
      float hotCore = pow(clamp(across * along, 0.0, 1.0), 7.0);
      vec3 col = mix(uColorInk * 0.65, uColorDeep * 0.92, smoothstep(0.25, 0.75, n1));
      col = mix(col, uColorMid * 1.25, seam * 0.82);
      col = mix(col, uColorCore * 1.25, hotCore * 0.78);
      gl_FragColor = vec4(col, gouge * vAlpha * 0.96);
    }
  `,uniforms:{uColorInk:{value:this.colors.ink.clone()},uColorDeep:{value:this.colors.deep.clone()},uColorMid:{value:this.colors.mid.clone()},uColorCore:{value:this.colors.core.clone()}},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending})),this._markMesh=new t.InstancedMesh(u,this._markMat,32),this._markMesh.renderOrder=3,this._markMesh.frustumCulled=!1,this._markData=[];for(let t=0;t<32;t++){let n=t/32*Math.PI*2+(e()-.5)*.35,r=(.6+e()*3.8)*1.5;this._markData.push({appearFrac:.005+t/32*.44,x:Math.cos(n)*r*1.25,z:Math.sin(n)*r*.85,rotY:e()*Math.PI*2,len:(2.6+e()*3.8)*1.5,wid:(.22+e()*.42)*3/5})}this.group.add(this._markMesh);let d=this._regGeom(new t.PlaneGeometry(1,1));this._fissureAlphaArr=new Float32Array(20),this._fissureAlphaAttr=new t.InstancedBufferAttribute(this._fissureAlphaArr,1),d.setAttribute(`aAlpha`,this._fissureAlphaAttr),this._fissureMat=this._regMat(new t.ShaderMaterial({vertexShader:v,fragmentShader:`
    precision highp float;
    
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
      float v = 0.0;
      float amp = 0.5;
      for (int i = 0; i < 4; i++) {
        v += amp * vnoise(p);
        p *= 2.04;
        amp *= 0.5;
      }
      return v;
    }
  
    varying vec2 vUv;
    varying float vAlpha;
    uniform vec3 uColorCore;
    uniform vec3 uColorMid;
    uniform vec3 uColorDeep;
    void main() {
      if (vAlpha <= 0.01) discard;
      float along = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.25, vUv.x);
      float across = 1.0 - abs(vUv.y - 0.5) * 2.0;
      float n = fbm(vec2(vUv.x * 10.0, vUv.y * 7.0));
      float crack = smoothstep(0.22, 0.74, across * along * (0.6 + 0.8 * n));
      if (crack < 0.02) discard;
      float hot = pow(clamp(across * along, 0.0, 1.0), 3.0);
      vec3 col = mix(uColorDeep, uColorMid * 1.2, crack);
      col = mix(col, uColorCore * 1.35, hot);
      gl_FragColor = vec4(col * crack * vAlpha, crack * vAlpha);
    }
  `,uniforms:{uColorCore:{value:this.colors.core.clone()},uColorMid:{value:this.colors.mid.clone()},uColorDeep:{value:this.colors.deep.clone()}},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending})),this._fissureMesh=new t.InstancedMesh(d,this._fissureMat,20),this._fissureMesh.renderOrder=4,this._fissureMesh.frustumCulled=!1,this._fissureData=[];for(let t=0;t<20;t++)this._fissureData.push({triggerT:t/20*.3,period:.31+t%3*.07,life:.12,ang:t/20*Math.PI*2+(e()-.5)*.35,maxLen:(5.8+e()*3.4)*1.5,wid:(.75+e()*.55)/5});this.group.add(this._fissureMesh)}setColors(e){e.core&&this.colors.core.set(e.core),e.mid&&this.colors.mid.set(e.mid),e.deep&&this.colors.deep.set(e.deep),e.ink&&this.colors.ink.set(e.ink);for(let e=0;e<this._colorUniforms.length;e++){let t=this._colorUniforms[e];t.uColorCore&&t.uColorCore.value.copy(this.colors.core),t.uColorMid&&t.uColorMid.value.copy(this.colors.mid),t.uColorDeep&&t.uColorDeep.value.copy(this.colors.deep),t.uColorInk&&t.uColorInk.value.copy(this.colors.ink)}}setBaseColor(e){let t=f(e);return this.setColors(t),t}setParams(e){Object.assign(this.params,e),this.duration=Math.max(.6,this.params.duration),this.group.scale.setScalar(this.params.scale);for(let e=0;e<this._thicknessUniforms.length;e++)this._thicknessUniforms[e].value=this.params.thickness}setCameraPosition(e){this._camPos.copy(e),this._coreGlowMesh.lookAt(this._camPos)}setTime(e){let t=this.duration,n=Math.max(0,Math.min(t,e)),r=Math.max(.15,this.params.slashSpeed),i=n*6*r,a=this.params.sizeVariance,o=this.params.thickness,s=this.params.density,c=this.params.groundCrackWidth,l=Math.max(.25,t-.36),f=d(0,.05,n),p=1-d(l,l+.22,n),m=1-d(l+.1,t-.04,n),h=Math.exp(-(((n-(l-.08))/.1)**2))*.35,g=u(f*p+h*m);this.currentStormEnergy=g;let _=d(l+.04,l+.28,n)*.88;for(let e=0;e<this._heroes.length;e++){let t=this._heroes[e],o=this._echoes[e],s=t.cfg.period/r,c=t.cfg.dur/r,f=t.cfg.offset/r,p=n-f,m=0,h=0;if(p>=0&&n<l+.26&&(h=Math.floor(p/s),f+h*s<=l+.02)){let e=p%s;e<=c&&(m=u(e/c))}let g=1-d(l+.06,l+.26,n),v=1+((h*37+e*19)%10/9-.45)*.52*a;t.mat.uniforms.uTime.value=i,t.mat.uniforms.uPhase.value=m,t.mat.uniforms.uOpacity.value=g,t.mat.uniforms.uErodeExtra.value=_;let y=(d(0,.35,m)-.35)*.38,b=(h%2==0?1:-1)*.18;t.mesh.rotation.set(t.baseRot.x+b*.5,t.baseRot.y+y,t.baseRot.z+b),t.mesh.scale.setScalar(v);let x=u(m-.1);o.mat.uniforms.uTime.value=i-.24,o.mat.uniforms.uPhase.value=m>.1?x:0,o.mat.uniforms.uOpacity.value=.42*g,o.mat.uniforms.uErodeExtra.value=_*.85,o.mesh.rotation.set(o.baseRot.x+b*.5,o.baseRot.y+y-.1,o.baseRot.z+b),o.mesh.scale.setScalar(v)}this._flurryMat.uniforms.uTime.value=i,this._flurryMat.uniforms.uErodeExtra.value=_;let v=1-d(l,l+.22,n),y=Math.min(this._flurryData.length,Math.max(2,Math.round(20*s)));for(let e=0;e<this._flurryData.length;e++){let t=this._flurryData[e],i=0;if(e<y&&v>.02){let e=t.startT/r,a=t.repeatPeriod/r,o=t.life/r;if(n>=e&&e+Math.floor((n-e)/a)*a<=l){let t=(n-e)%a;t<o&&(i=t/o)}}if(this._flurryPhaseArr[e]=i,i>.001){let e=t.startT/r,o=t.repeatPeriod/r,s=Math.floor((n-e)/o);this._pos.set(t.px,t.py,t.pz);let c=d(0,.45,i)*t.sweepAngle;this._euler.set(t.rx+s*.85,t.ry+c+s*1.25,t.rz),this._quat.setFromEuler(this._euler);let l=1+(t.randScale*1.52-.42)*a,u=(.78+.34*d(0,.3,i))*(.65+.35*v),f=1+(t.randY*1.1-.28)*a;this._scale.set(l*u,f*u,l*(.85+t.randZ*.3)*u)}else this._scale.set(0,0,0);this._mat4.compose(this._pos,this._quat,this._scale),this._flurryMesh.setMatrixAt(e,this._mat4)}this._flurryPhaseAttr.needsUpdate=!0,this._flurryMesh.instanceMatrix.needsUpdate=!0,this._inkMat.uniforms.uTime.value=i,this._inkMat.uniforms.uOpacity.value=.98*(1-d(l+.06,l+.28,n));let b=Math.min(this._inkData.length,Math.max(2,Math.round(8*s)));for(let e=0;e<this._inkData.length;e++){let t=this._inkData[e],i=t.offset/6/r,o=.245/r,s=.195/r,c=n-i,f=0,p=0;if(e<b&&c>=0&&n<l+.28&&(p=Math.floor(c/o),i+p*o<=l+.02&&(f=u(c%o/s))),this._inkPhaseArr[e]=f,f>.001){this._pos.set(t.px,t.py,t.pz);let e=d(0,.4,f)*t.sweepAngle;this._euler.set(t.rx+p*.3,t.ry+e+p*.6,t.rz),this._quat.setFromEuler(this._euler);let n=1+(t.randScale*1.14-.38)*a;this._scale.setScalar(n)}else this._scale.set(0,0,0);this._mat4.compose(this._pos,this._quat,this._scale),this._inkMesh.setMatrixAt(e,this._mat4)}this._inkPhaseAttr.needsUpdate=!0,this._inkMesh.instanceMatrix.needsUpdate=!0;let x=1-d(l+.02,l+.22,n);for(let e=0;e<this._xSlashData.length;e++){let t=this._xSlashData[e],i=0,a=t.isFinale?Math.max(.1,l-.12+(e-4)*.02):t.startT/r,s=t.isFinale?99:t.period/r,c=t.life/r;if(n>=a&&x>.02){let e=a+Math.floor((n-a)/s)*s,r=(n-a)%s;if((t.isFinale||e<=l)&&r<c){let e=r/c;i=Math.sin(e*Math.PI)*x,this._pos.set(.12,2.2,.08),this._euler.set(t.rx,t.ry,t.rz),this._quat.setFromEuler(this._euler),this._scale.set(t.len*(.45+.85*d(0,.35,e)),(1.25-.55*e)*o,o)}else this._scale.set(0,0,0)}else this._scale.set(0,0,0);this._xSlashAlphaArr[e]=i,this._mat4.compose(this._pos,this._quat,this._scale),this._xSlashMesh.setMatrixAt(e,this._mat4)}this._xSlashAlphaAttr.needsUpdate=!0,this._xSlashMesh.instanceMatrix.needsUpdate=!0,this._coreGlowMat.uniforms.uTime.value=i*.25,this._coreGlowMat.uniforms.uIntensity.value=g*(.58+.08*Math.sin(n*12)),this._coreGlowMesh.lookAt(this._camPos),this._groundPoolMat.uniforms.uTime.value=n,this._groundPoolMat.uniforms.uIntensity.value=g*.92;let S=Math.min(this._markData.length,Math.max(4,Math.round(18*s)));for(let e=0;e<this._markData.length;e++){let r=this._markData[e],i=0;if(e<S){let e=r.appearFrac*Math.min(t,5);i=d(e,e+.06,n)*(1-d(l+.1,t-.04,n))}this._markAlphaArr[e]=i,i>.01?(this._pos.set(r.x,.03+e%5*.002,r.z),this._euler.set(-Math.PI*.5,0,r.rotY),this._quat.setFromEuler(this._euler),this._scale.set(r.len,r.wid*c,1)):this._scale.set(0,0,0),this._mat4.compose(this._pos,this._quat,this._scale),this._markMesh.setMatrixAt(e,this._mat4)}this._markAlphaAttr.needsUpdate=!0,this._markMesh.instanceMatrix.needsUpdate=!0;let C=1-d(l,l+.24,n),w=Math.min(this._fissureData.length,Math.max(3,Math.round(12*s)));for(let e=0;e<this._fissureData.length;e++){let t=this._fissureData[e],i=t.triggerT/r,a=t.period/r,o=t.life/r,s=n-i,u=0;if(e<w&&s>=0&&C>.02){let n=Math.floor(s/a),r=i+n*a,f=s%a;if(r<=l+.02&&f<=o){let r=f/o,i=t.ang+n*.65,a=1.2+(1-(1-r)**2.8)*t.maxLen;u=(1-d(.28,1,r))*.92*C;let s=a*.45;this._pos.set(Math.cos(i)*s,.045+e%3*.003,Math.sin(i)*s),this._euler.set(-Math.PI*.5,0,-i),this._quat.setFromEuler(this._euler),this._scale.set(a,t.wid*c*(1.15-.35*r),1)}else this._scale.set(0,0,0)}else this._scale.set(0,0,0);this._fissureAlphaArr[e]=u,this._mat4.compose(this._pos,this._quat,this._scale),this._fissureMesh.setMatrixAt(e,this._mat4)}this._fissureAlphaAttr.needsUpdate=!0,this._fissureMesh.instanceMatrix.needsUpdate=!0}dispose(){this.group.removeFromParent();for(let e of this.group.children)e.isInstancedMesh&&e.dispose();this._geometries.forEach(e=>e.dispose()),this._materials.forEach(e=>e.dispose())}};let b=Object.freeze({duration:2.5,durationRange:Object.freeze({min:1,max:8}),detailRange:Object.freeze({min:.25,max:4,default:2}),seed:202611,color:`#ff5514`}),x=(e,n,r,i=1)=>Number.isFinite(e)?t.MathUtils.clamp(e,n,r):i;function S(e={}){let{detailRange:t,durationRange:n,duration:r}=b;return{color:typeof e.color==`string`&&/^#[0-9a-f]{6}$/i.test(e.color)?e.color.toLowerCase():b.color,size:x(e.size,.25,2),speed:x(e.speed,.25,2),detail:x(e.detail,t.min,t.max,t.default),density:x(e.density,.125,1),duration:x(e.duration,n.min,n.max,r)}}return e.THOUSAND_SLASHES=b,e.ThousandSlashesVFX=y,e.createThousandSlashesEffect=function(e,n={}){let r=Object.freeze({start:.05,end:.36,...e.lifecycle}),i={core:`#fff4cf`,mid:b.color,deep:`#9e090c`,ink:`#140203`},a=Object.freeze(S(n)),o=0,s=!1,c=new y({duration:a.duration,seed:e.seed,scale:a.size,thickness:a.detail,density:a.density}),{group:l}=c,u=new t.Vector3,d=new t.Vector3(1/0,1/0,1/0);l.name=e.id,a.color!==b.color&&c.setBaseColor(a.color);function f(e){if(s||!Number.isFinite(e))return;let{duration:n}=a;o=t.MathUtils.clamp(e,0,n),l.visible=o<n,l.visible&&c.setTime(o)}function p(e){!s&&e?.isVector3&&[e.x,e.y,e.z].every(Number.isFinite)&&(d.equals(e)||(d.copy(e),c.setCameraPosition(e)))}return{group:l,lifecycle:r,get duration(){return a.duration},get settings(){return a},get elapsed(){return o},get finished(){return s||o>=a.duration},get phase(){return this.finished?`finished`:o<r.start?`starting`:o<a.duration-r.end?`active`:`ending`},seek:f,setCameraPosition:p,render(e,t,n){p(n.getWorldPosition(u)),e.render(t,n)},update(e){!this.finished&&Number.isFinite(e)&&e>0&&f(o+Math.min(e,a.duration/a.speed)*a.speed)},reset(){f(0)},setOptions(e={}){if(s)return;let t=Object.freeze(S({...a,...e}));t.color!==a.color&&(t.color===b.color?c.setColors(i):c.setBaseColor(t.color)),c.setParams({scale:t.size,thickness:t.detail,density:t.density,duration:t.duration}),a=t,f(o)},dispose(){s||(s=!0,l.visible=!1,c.dispose())}}},e.derivePaletteFromBase=f,e.normalizeThousandSlashesOptions=S,e})({},e);t.THOUSAND_SLASHES;var n=t.ThousandSlashesVFX,r=t.createThousandSlashesEffect,i=t.derivePaletteFromBase;t.normalizeThousandSlashesOptions;var a={color:`#ff5514`,size:1,speed:1,detail:2,density:1,duration:2.5};function o(e={}){return r({id:`thousand-slashes`,seed:202611,lifecycle:{start:.05,end:.36}},{...a,...e})}export{n as ThousandSlashesVFX,o as default,a as defaultOptions,i as derivePaletteFromBase};