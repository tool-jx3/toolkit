import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);function l(e,t,n,r){return typeof e==`number`&&Number.isFinite(e)?Math.min(n,Math.max(t,e)):r}var u=class e{static get PALETTES(){return{inferno:{fireA:`#d91644`,fireB:`#ff8e1c`,bolt:`#1a6bff`,mix:0},abyssal:{fireA:`#7c12d9`,fireB:`#ff38b8`,bolt:`#00e5ff`,mix:1},celestial:{fireA:`#0b5cff`,fireB:`#26f7ff`,bolt:`#ffbe2e`,mix:1},toxic:{fireA:`#0a9e48`,fireB:`#9eff2e`,bolt:`#c83dff`,mix:1},solar:{fireA:`#ff5500`,fireB:`#ffe247`,bolt:`#ff2b8a`,mix:1},frost:{fireA:`#1d4ed8`,fireB:`#bae6fd`,bolt:`#a78bfa`,mix:1}}}constructor(n={}){this.duration=n.duration||15,this.scale=n.scale||1,this.thickness=n.thickness||1,this.density=n.density===void 0?1:n.density,this.lightningFreq=n.lightningFreq||1,this.intensityScale=n.intensityScale||1,this.palette=n.palette||`inferno`,this.loop=n.loop===void 0||n.loop,this.onComplete=typeof n.onComplete==`function`?n.onComplete:null,this.quality=n.quality||`high`,this.time=n.initialTime===void 0?this.duration*.16:n.initialTime,this._completed=!1,this.group=new t.Group,this._disposables=[],this._materials=[],this._tmpSpine={x:0,z:0};let r=e.PALETTES[this.palette]||e.PALETTES.inferno;this.uniforms={uTime:{value:this.time},uProgress:{value:this.time/this.duration},uIntensity:{value:1},uGrow:{value:1},uDissolve:{value:0},uBoltFreq:{value:this.lightningFreq},uFireColorA:{value:new t.Color(n.colors&&n.colors.fireA?n.colors.fireA:r.fireA)},uFireColorB:{value:new t.Color(n.colors&&n.colors.fireB?n.colors.fireB:r.fireB)},uBoltColor:{value:new t.Color(n.colors&&n.colors.bolt?n.colors.bolt:r.bolt)},uColorMix:{value:n.colors?1:r.mix}},this._initLayers(),this._injectColorRemap(),this._applyTransform(),this.setQuality(this.quality),this.setProgress(this.time/this.duration)}_injectColorRemap(){this._materials.forEach(e=>{e&&e.fragmentShader&&!e._colorRemapPatched&&(e.uniforms.uFireColorA=this.uniforms.uFireColorA,e.uniforms.uFireColorB=this.uniforms.uFireColorB,e.uniforms.uBoltColor=this.uniforms.uBoltColor,e.uniforms.uColorMix=this.uniforms.uColorMix,e.fragmentShader=`
      uniform vec3 uFireColorA;
      uniform vec3 uFireColorB;
      uniform vec3 uBoltColor;
      uniform float uColorMix;
      vec3 _applyVfxPalette(vec3 c) {
        if (uColorMix < 0.001) return c;
        float maxC = max(c.r, max(c.g, c.b));
        float minC = min(c.r, min(c.g, c.b));
        float sat = (maxC > 0.001) ? (maxC - minC) / maxC : 0.0;
        float isBolt = smoothstep(-0.06, 0.18, c.b - c.r);
        float warmMid = smoothstep(0.16, 0.92, c.g / max(c.r, 0.001));
        vec3 fireRemap = mix(uFireColorA, uFireColorB, warmMid);
        vec3 boltRemap = mix(uBoltColor, mix(uBoltColor, vec3(1.0), 0.55), smoothstep(0.32, 0.95, c.g / max(c.b, 0.001)));
        vec3 targetTint = mix(fireRemap, boltRemap, isBolt);
        vec3 remapped = mix(vec3(1.0), targetTint, clamp(sat * 1.15, 0.0, 1.0)) * maxC;
        return mix(c, remapped, uColorMix);
      }
    
`+e.fragmentShader.replace(/gl_FragColor\s*=\s*vec4\(([^;]+)\);/g,`{ vec4 _fc = vec4($1); gl_FragColor = vec4(_applyVfxPalette(_fc.rgb), _fc.a); }`),e._colorRemapPatched=!0,e.needsUpdate=!0)})}_applyTransform(){this.group.scale.set(this.scale*this.thickness,this.scale,this.scale*this.thickness)}_applyInstanceCounts(){let e=(this.quality===`low`?.45:this.quality===`medium`?.72:1)*Math.max(.125,Math.min(1,this.density));this._moteMesh&&(this._moteMesh.count=Math.max(60,Math.round(this._totalMotes*e))),this._streakMesh&&(this._streakMesh.count=Math.max(50,Math.round(this._totalStreaks*e))),this._debrisMesh&&(this._debrisMesh.count=Math.max(8,Math.round(this._totalDebris*e))),this._ambientBoltMesh&&(this._ambientBoltMesh.count=Math.max(10,Math.round(this._totalAmbientBolts*e))),this._flashNodeMesh&&(this._flashNodeMesh.count=Math.max(6,Math.round(this._totalFlashNodes*e)))}setQuality(e){this.quality=e===`low`?`low`:e===`medium`?`medium`:`high`,this._applyInstanceCounts()}applyPalette(t){let n=e.PALETTES[t];n&&(this.palette=t,this.uniforms.uFireColorA.value.set(n.fireA),this.uniforms.uFireColorB.value.set(n.fireB),this.uniforms.uBoltColor.value.set(n.bolt),this.uniforms.uColorMix.value=n.mix)}setColors({fireA:e,fireB:t,bolt:n}){this.palette=`custom`,e&&this.uniforms.uFireColorA.value.set(e),t&&this.uniforms.uFireColorB.value.set(t),n&&this.uniforms.uBoltColor.value.set(n),this.uniforms.uColorMix.value=1}setParams(e={}){if(e.scale!==void 0&&(this.scale=Math.max(.2,e.scale)),e.thickness!==void 0&&(this.thickness=Math.max(.3,e.thickness)),(e.scale!==void 0||e.thickness!==void 0)&&this._applyTransform(),e.density!==void 0&&(this.density=Math.max(.125,Math.min(1,e.density)),this._applyInstanceCounts()),e.lightningFreq!==void 0&&(this.lightningFreq=Math.max(.2,e.lightningFreq),this.uniforms.uBoltFreq.value=this.lightningFreq),e.duration!==void 0){let t=this.uniforms.uProgress.value;this.duration=Math.max(1.5,e.duration),this.setProgress(t)}e.intensityScale!==void 0&&(this.intensityScale=Math.max(.2,e.intensityScale),this.setProgress(this.uniforms.uProgress.value))}_rand(e){let t=Math.sin(e*127.1+311.7)*43758.5453123;return t-Math.floor(t)}_getSpine(e,t){let n=t||this._tmpSpine;return n.x=Math.sin(e*Math.PI*1.28+.15)*.34*e-.12*Math.sin(e*Math.PI),n.z=Math.cos(e*Math.PI*1.1-.25)*.16*e,n}_getRadius(e){let t=e**1.75*1.38,n=Math.sin(e**1.15*Math.PI)*.24,r=Math.max(0,(e-.42)/.58)**1.4*.68;return Math.max(.36,.42+t+n+r)}_createFunnelGeometry(e,n,r,i,a,o){let s=[],c=[],l=[],u=[],d={x:0,z:0};for(let t=0;t<=n;t++){let u=t/n,f=a+u*i,p=this._getRadius(u)*r;this._getSpine(u,d);let m=(this._getRadius(Math.min(1,u+.02))*r-p)/(i*.02+1e-4);for(let t=0;t<=e;t++){let n=t/e,r=n*Math.PI*2+o,i=Math.cos(r),a=Math.sin(r);s.push(d.x+i*p,f,d.z+a*p);let h=i,g=-m,_=a,v=1/Math.hypot(h,g,_);c.push(h*v,g*v,_*v),l.push(n,u)}}let f=e+1;for(let t=0;t<n;t++)for(let n=0;n<e;n++){let e=t*f+n,r=e+1,i=(t+1)*f+n,a=i+1;u.push(e,i,r),u.push(r,i,a)}let p=new t.BufferGeometry;return p.setAttribute(`position`,new t.Float32BufferAttribute(s,3)),p.setAttribute(`normal`,new t.Float32BufferAttribute(c,3)),p.setAttribute(`uv`,new t.Float32BufferAttribute(l,2)),p.setIndex(u),this._disposables.push(p),p}_createCloudTorusGeometry(e){let n=[],r=[],i=[],a=[],o=[],s=0;e.forEach((t,c)=>{let l=t.radSegs||56,u=t.tubeSegs||16,d=t.tiltX||0,f=t.tiltZ||0,p=Math.cos(d),m=Math.sin(d),h=Math.cos(f),g=Math.sin(f),_=c/Math.max(1,e.length),v=t.ecc||1.1;for(let e=0;e<=u;e++){let o=e/u,s=o*Math.PI*2,d=Math.cos(s),f=Math.sin(s);for(let e=0;e<=l;e++){let s=e/l,u=s*Math.PI*2,y=Math.cos(u),b=Math.sin(u),x=(t.majorR+d*t.tubeR)*v,S=t.majorR+d*t.tubeR,C=y*x,w=f*t.tubeY+Math.sin(u*2+c)*(t.waveY||.08),T=b*S,E=y*d,D=f*(t.tubeR/Math.max(.1,t.tubeY)),O=b*d,k=Math.hypot(E,D,O)||1;E/=k,D/=k,O/=k;let A=w*p-T*m,j=w*m+T*p,ee=C*h-A*g,M=C*g+A*h,N=D*p-O*m,P=D*m+O*p,te=E*h-N*g,F=E*g+N*h;n.push(ee,M+t.y,j),r.push(te,F,P),i.push(s,o),a.push(_)}}let y=l+1;for(let e=0;e<u;e++)for(let t=0;t<l;t++){let n=s+e*y+t,r=n+1,i=n+y,a=i+1;o.push(n,r,i,r,a,i)}s+=(u+1)*y});let c=new t.BufferGeometry;return c.setAttribute(`position`,new t.Float32BufferAttribute(n,3)),c.setAttribute(`normal`,new t.Float32BufferAttribute(r,3)),c.setAttribute(`uv`,new t.Float32BufferAttribute(i,2)),c.setAttribute(`aRingId`,new t.Float32BufferAttribute(a,1)),c.setIndex(o),this._disposables.push(c),c}_createMergedHelicalRibbons(e){let n=[],r=[],i=[],a=[],o=[],s={x:0,z:0},c=0;e.forEach((t,l)=>{let u=t.segs||36;for(let o=0;o<=u;o++){let c=o/u,d=t.vStart+(t.vEnd-t.vStart)*c,f=Math.min(1,Math.max(0,d)),p=.08+d*4.45;this._getSpine(f,s);let m=this._getRadius(f),h=t.flareOut?c**+(t.flarePow||1.4)*t.flareOut:0,g=m*t.radiusMult+(t.radiusOffset||0)+h,_=t.angleStart+c*t.turns*Math.PI*2,v=Math.cos(_),y=Math.sin(_),b=Math.sin(c*Math.PI)*(1-c*.45)**.5,x=t.width*b,S=t.tilt===void 0?.4:t.tilt,C=s.x+v*g,w=p,T=s.z+y*g,E=v*x*S,D=x*(1-S*.45),O=y*x*S;n.push(C-E,w-D,T-O),n.push(C+E,w+D,T+O),r.push(v,.15,y),r.push(v,.15,y),i.push(c,0),i.push(c,1);let k=l/Math.max(1,e.length);a.push(k,k)}for(let e=0;e<u;e++){let t=c+e*2,n=t+1,r=t+2,i=t+3;o.push(t,r,n),o.push(n,r,i)}c+=(u+1)*2});let l=new t.BufferGeometry;return l.setAttribute(`position`,new t.Float32BufferAttribute(n,3)),l.setAttribute(`normal`,new t.Float32BufferAttribute(r,3)),l.setAttribute(`uv`,new t.Float32BufferAttribute(i,2)),l.setAttribute(`aRibbonId`,new t.Float32BufferAttribute(a,1)),l.setIndex(o),this._disposables.push(l),l}_createLightningBoltSet(e){let n=[],r=[],i=[],a=[],o=[],s={x:0,z:0},c=0;e.forEach((e,t)=>{let l=e.segs||24,u=e.seed===void 0?t*13.7+1.3:e.seed;for(let t=0;t<=l;t++){let o=t/l,c=e.vStart+(e.vEnd-e.vStart)*o,d=Math.min(1,Math.max(0,c)),f=.08+c*4.55;this._getSpine(d,s);let p=e.fixedR===void 0?this._getRadius(d)*e.radiusMult+(e.radiusOffset||0):e.fixedR,m=e.angleStart+o*e.turns*Math.PI*2,h=Math.cos(m),g=Math.sin(m),_=s.x+h*p,v=f,y=s.z+g*p,b=Math.sin(o*Math.PI),x=e.crescent?e.width*b**1.3:e.width*(.22+.78*b),S=h*x*.42,C=x,w=g*x*.42;n.push(_-S,v-C,y-w),n.push(_+S,v+C,y+w),r.push(o,0),r.push(o,1);let T=e.jitter*b;i.push(h*T,T*.65,g*T),i.push(h*T,T*.65,g*T),a.push(u,u)}for(let e=0;e<l;e++){let t=c+e*2,n=t+2;o.push(t,n,t+1),o.push(t+1,n,n+1)}c+=(l+1)*2});let l=new t.BufferGeometry;return l.setAttribute(`position`,new t.Float32BufferAttribute(n,3)),l.setAttribute(`uv`,new t.Float32BufferAttribute(r,2)),l.setAttribute(`aJitter`,new t.Float32BufferAttribute(i,3)),l.setAttribute(`aSeed`,new t.Float32BufferAttribute(a,1)),l.setIndex(o),this._disposables.push(l),l}_noiseGLSL(){return`
      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float amp = 0.52;
        for (int i = 0; i < 3; i++) {
          v += amp * vnoise(p);
          p = p * 2.07 + vec2(13.4, 7.1);
          amp *= 0.5;
        }
        return v;
      }
      float fbm2(vec2 p) {
        return vnoise(p) * 0.67 + vnoise(p * 2.07 + vec2(13.4, 7.1)) * 0.33;
      }
      float vnoisePeriodic(vec2 p, float periodX) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float ix0 = mod(i.x, periodX);
        float ix1 = mod(i.x + 1.0, periodX);
        float a = hash21(vec2(ix0, i.y));
        float b = hash21(vec2(ix1, i.y));
        float c = hash21(vec2(ix0, i.y + 1.0));
        float d = hash21(vec2(ix1, i.y + 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }
      float fbmPeriodic(vec2 p, float periodX) {
        float v = 0.0;
        float amp = 0.52;
        float per = periodX;
        for (int i = 0; i < 3; i++) {
          v += amp * vnoisePeriodic(p, per);
          p = vec2(p.x * 2.0, p.y * 2.07 + 7.1);
          per *= 2.0;
          amp *= 0.5;
        }
        return v;
      }
    `}_vortexVertexGLSL(){return`
      uniform float uTime;
      uniform float uGrow;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying float vHeight;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float h = clamp(pos.y / 4.6, 0.0, 1.0);
        vHeight = h;

        // Sculpted helical muscle ridge displacement along funnel surface
        float ripple = sin(uv.x * 12.56637 - uv.y * 16.0 + uTime * 4.2) * 0.085
                     + sin(uv.x * 18.84956 - uv.y * 24.0 + uTime * 5.6) * 0.038;
        pos.xz += normalize(normal.xz + vec2(1e-4)) * ripple * smoothstep(0.05, 0.35, h);

        pos.x += sin(uTime * 2.5 + h * 4.0) * 0.07 * h;
        pos.z += cos(uTime * 2.1 + h * 3.6) * 0.06 * h;

        float growScale = smoothstep(0.0, 1.0, uGrow);
        pos.y *= mix(0.08, 1.0, growScale);
        float radScale = mix(0.30, 1.0, smoothstep(0.0, 0.85, uGrow));
        pos.x *= radScale;
        pos.z *= radScale;

        vec4 worldPos = modelMatrix * vec4(pos, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `}_initLayers(){let e=this._noiseGLSL(),n=this._vortexVertexGLSL(),r=this._createFunnelGeometry(48,36,1,4.45,.04,0),i=`
      uniform float uTime;
      uniform float uIntensity;
      uniform float uDissolve;
      uniform float uIsBack;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying float vHeight;
      ${e}
      void main() {
        // True Domain-Warped fluid cyclone turbulence (deep wine-black shadow troughs vs rich crimson streams!)
        float coarseWarp = fbmPeriodic(vec2(vUv.x * 2.0 - vUv.y * 3.0 + uTime * 1.4, vUv.y * 2.8 - uTime * 1.6), 2.0);
        float spiralU = vUv.x * 3.0 - vUv.y * 4.8 + uTime * 2.2 + (coarseWarp - 0.5) * 1.6;
        float fluid1 = fbmPeriodic(vec2(spiralU, vUv.y * 3.6 - uTime * 1.9 + coarseWarp * 0.8), 3.0);
        float fluid2 = fbmPeriodic(vec2(spiralU * 2.0 + fluid1 * 1.4, vUv.y * 5.6 - uTime * 2.8), 6.0);
        // Sculptural swirling fluid troughs (deep dark wine valleys create 3D cyclone mass!)
        float swirlBands = sin((vUv.x * 2.0 - vUv.y * 4.2 + uTime * 1.6) * 6.28318 + fluid1 * 3.4) * 0.5 + 0.5;
        float fluidDensity = mix(swirlBands, fluid1 * 0.65 + fluid2 * 0.35, 0.52);

        // Luminous, fluid white-gold diagonal core plasma stream carving through deep wine-black cyclone
        float heroPhase = vUv.x * 1.0 - vUv.y * 1.68 + uTime * 1.32;
        float heroWave = sin(heroPhase * 6.28318 + coarseWarp * 2.1 + (fluid1 - 0.5) * 1.1) * 0.5 + 0.5;
        float plasmaStream = smoothstep(0.30, 0.78, pow(max(0.0, heroWave), 2.4) * (0.72 + 0.48 * fluid1));

        float energy = clamp(plasmaStream * 1.28 + pow(max(0.0, fluidDensity), 1.55) * 0.62, 0.0, 1.38);

        // Solid muscular volumetric funnel body at peak + rapid broken-mist dissipation at t=0.91
        float ndv = abs(dot(normalize(vNormalW), normalize(vViewDir)));
        float edgeFeather = smoothstep(0.0, mix(0.32, 0.82, uDissolve), ndv);
        float topFade = smoothstep(0.96, 0.58 + coarseWarp * 0.12, vUv.y);
        float botEdge = smoothstep(0.0, 0.08, vUv.y);

        float tearNoise = fbmPeriodic(vec2(vUv.x * 6.0 - vUv.y * 8.0 + uTime * 2.2, vUv.y * 8.0), 6.0);
        float dissolveMask = 1.0 - smoothstep(0.0, 0.26, uDissolve * (1.48 + (1.0 - vUv.y) * 0.58) - (tearNoise * 0.82 + plasmaStream * 0.18));
        float alpha = edgeFeather * topFade * botEdge * mix(0.98, dissolveMask, smoothstep(0.02, 0.15, uDissolve));
        if (alpha < 0.01) discard;

        // Deep velvety wine-black shadows -> rich crimson-magenta -> fiery scarlet -> luminous white-gold stream
        vec3 cDeepWine   = vec3(0.038, 0.001, 0.014);
        vec3 cCrimson    = vec3(0.74, 0.03, 0.20);
        vec3 cFireScar   = vec3(1.00, 0.24, 0.10);
        vec3 cBlazeGold  = vec3(1.00, 0.76, 0.24);
        vec3 cWhiteHot   = vec3(1.00, 0.99, 0.92);

        float whiteCool = 1.0 - smoothstep(0.08, 0.42, uDissolve);
        vec3 col = mix(cDeepWine, cCrimson, smoothstep(0.24, 0.56, energy));
        col = mix(col, cFireScar,  smoothstep(0.56, 0.78, energy));
        col = mix(col, cBlazeGold, smoothstep(0.76, 0.94, energy));
        col = mix(col, cWhiteHot,  smoothstep(0.92, 1.12, energy) * whiteCool);

        float rim = pow(1.0 - ndv, 2.0);
        col += vec3(0.96, 0.12, 0.28) * rim * 0.22;
        float arcStep = floor(uTime * 14.0);
        float arcPulse = step(0.60, fract(sin(arcStep * 43.17 + vUv.y * 8.0) * 43758.5453)) * (1.0 - uDissolve);
        col += vec3(0.14, 0.48, 1.00) * rim * arcPulse * 0.34;

        // Early molten crimson ember cooling during dissipation (zero grey-white lingering band!)
        col *= mix(vec3(1.0), vec3(1.18, 0.22, 0.12), smoothstep(0.05, 0.45, uDissolve));

        if (uIsBack > 0.5) {
          col *= vec3(0.40, 0.06, 0.12);
          alpha *= 0.86;
        }
        gl_FragColor = vec4(col * uIntensity, alpha * uIntensity);
      }
    `,a=new t.ShaderMaterial({uniforms:{...this.uniforms,uIsBack:{value:1}},transparent:!0,depthWrite:!1,side:t.BackSide,blending:t.NormalBlending,vertexShader:n,fragmentShader:i}),o=new t.ShaderMaterial({uniforms:{...this.uniforms,uIsBack:{value:0}},transparent:!0,depthWrite:!1,side:t.FrontSide,blending:t.NormalBlending,vertexShader:n,fragmentShader:i}),s=new t.Mesh(r,a);s.renderOrder=16;let c=new t.Mesh(r,o);c.renderOrder=18,this.group.add(s,c),this._materials.push(a,o);let l=this._createFunnelGeometry(40,28,1.035,4.38,.08,.35),u=new t.ShaderMaterial({uniforms:{...this.uniforms},transparent:!0,depthWrite:!1,side:t.FrontSide,blending:t.AdditiveBlending,vertexShader:n,fragmentShader:`
        uniform float uTime;
        uniform float uIntensity;
        uniform float uDissolve;
        varying vec2 vUv;
        varying float vHeight;
        ${e}
        void main() {
          float warp = fbmPeriodic(vec2(vUv.x * 4.0 - vUv.y * 6.0 + uTime * 2.5, vUv.y * 5.0 - uTime * 2.0), 4.0);
          float band = sin((vUv.x * 1.0 - vUv.y * 1.95 + uTime * 1.45) * 6.28318 + warp * 2.6) * 0.5 + 0.5;
          float teeth = fbmPeriodic(vec2(vUv.x * 8.0 - vUv.y * 10.0 + uTime * 4.0, vUv.y * 12.0), 8.0);
          float sharp = pow(band, 6.2) * (0.65 + 0.65 * teeth);
          float ends = smoothstep(0.0, 0.10, vUv.y) * smoothstep(0.88, 0.66, vUv.y);
          float cut = 0.24 + uDissolve * 0.72;
          float a = smoothstep(cut, cut + 0.34, sharp * ends) * 0.68 * uIntensity;
          if (a < 0.01) discard;
          float whiteCool = 1.0 - smoothstep(0.08, 0.42, uDissolve);
          vec3 col = mix(vec3(1.0, 0.24, 0.12), vec3(1.0, 0.98, 0.88), smoothstep(0.42, 0.80, sharp) * whiteCool);
          col *= mix(vec3(1.0), vec3(1.15, 0.22, 0.10), smoothstep(0.05, 0.45, uDissolve));
          gl_FragColor = vec4(col * a * 1.15, a);
        }
      `}),d=new t.Mesh(l,u);d.renderOrder=22,this.group.add(d),this._materials.push(u);let f=this._createCloudTorusGeometry([{majorR:1.95,tubeR:.78,tubeY:.48,y:3.45,tiltX:.05,tiltZ:.14,ecc:1.1,waveY:.09,radSegs:40,tubeSegs:12},{majorR:2.55,tubeR:.95,tubeY:.56,y:3.95,tiltX:-.04,tiltZ:.17,ecc:1.14,waveY:.11,radSegs:44,tubeSegs:12},{majorR:3.1,tubeR:1.05,tubeY:.52,y:4.38,tiltX:.04,tiltZ:.15,ecc:1.16,waveY:.12,radSegs:48,tubeSegs:12}]),p=new t.ShaderMaterial({uniforms:{...this.uniforms},transparent:!0,depthWrite:!1,side:t.FrontSide,blending:t.NormalBlending,vertexShader:`
        attribute float aRingId;
        uniform float uTime;
        uniform float uGrow;
        varying vec2 vUv;
        varying float vId;
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vId = aRingId;
          vec3 pos = position;
          float speed = 1.35 + aRingId * 0.85;
          float ang = uTime * speed + aRingId * 6.28318;
          float c = cos(ang), s = sin(ang);
          pos.xz = vec2(pos.x * c - pos.z * s, pos.x * s + pos.z * c);

          // Gentle organic billowing displacement along cloud normal
          float billow = sin(uv.x * 12.56637 - uTime * 2.8 + uv.y * 6.28318) * 0.12;
          pos += normal * billow;

          float g = smoothstep(0.0, 1.0, uGrow);
          pos.y *= mix(0.10, 1.0, g);
          float rs = mix(0.24, 1.0, smoothstep(0.08, 0.92, uGrow));
          pos.xz *= rs;

          vec3 rotN = vec3(normal.x * c - normal.z * s, normal.y, normal.x * s + normal.z * c);
          vec4 wp = modelMatrix * vec4(pos, 1.0);
          vNormalW = normalize(mat3(modelMatrix) * rotN);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uIntensity;
        uniform float uDissolve;
        varying vec2 vUv;
        varying float vId;
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        ${e}
        void main() {
          // Bidirectional Fresnel soft-cloud dissolve: grazing silhouettes ALWAYS fade to 0.0 (ZERO sharp edges!)
          float ndv = abs(dot(normalize(vNormalW), normalize(vViewDir)));
          float fresnelSoft = pow(max(0.0, smoothstep(0.04, 0.72, ndv)), 1.65);

          // Domain-warped spiral hurricane cloud arms with rich dark negative-space breaks (no donut outline!)
          float uWrap = vUv.x * 4.0 - uTime * (1.4 + vId * 0.6) + vId * 8.0;
          float w = fbmPeriodic(vec2(uWrap, vUv.y * 3.0 + vId * 4.0), 4.0);
          float cloud = fbmPeriodic(vec2(uWrap * 2.0 + w * 1.6, vUv.y * 5.0 - uTime * 1.2), 8.0);
          float armBreak = sin((vUv.x * 2.0 + vId * 4.2 - uTime * 0.85) * 6.28318 + w * 3.2) * 0.5 + 0.5;
          float spiralArms = pow(armBreak, 1.32) * smoothstep(0.18, 0.74, cloud);
          float density = fresnelSoft * (0.20 + 0.92 * spiralArms) * (0.44 + 0.78 * cloud);

          // Broken-cloud organic erosion during dissipation
          float dissBreak = smoothstep(0.0, 0.34, cloud - uDissolve * 0.84);
          float cut = 0.10 + uDissolve * 0.66;
          float alpha = smoothstep(cut, cut + 0.36, density) * dissBreak * (1.0 - smoothstep(0.52, 0.95, uDissolve));
          if (alpha < 0.01) discard;

          vec3 cWine    = vec3(0.14, 0.005, 0.045);
          vec3 cCrimson = vec3(0.86, 0.04, 0.23);
          vec3 cGlow    = vec3(1.00, 0.26, 0.24);
          vec3 cSoftHi  = vec3(1.00, 0.76, 0.74);

          vec3 col = mix(cWine, cCrimson, smoothstep(0.14, 0.44, density));
          col = mix(col, cGlow,   smoothstep(0.46, 0.74, density));
          col = mix(col, cSoftHi, smoothstep(0.76, 0.96, density));
          col *= mix(vec3(1.0), vec3(1.08, 0.20, 0.12), smoothstep(0.18, 0.85, uDissolve));

          gl_FragColor = vec4(col * 0.98 * uIntensity, alpha * 0.78 * uIntensity);
        }
      `}),m=new t.Mesh(f,p);m.renderOrder=26,this.group.add(m),this._materials.push(p);let h=this._createFunnelGeometry(40,24,1.48,4.35,.12,.5),g=new t.ShaderMaterial({uniforms:{...this.uniforms},transparent:!0,depthWrite:!1,side:t.FrontSide,blending:t.NormalBlending,vertexShader:n,fragmentShader:`
        uniform float uTime;
        uniform float uIntensity;
        uniform float uDissolve;
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        varying float vHeight;
        ${e}
        void main() {
          // Pure volumetric outer airflow sheath hugging the core (ZERO floating Saturn rings!)
          float ndv = abs(dot(normalize(vNormalW), normalize(vViewDir)));
          float fresnelSoft = pow(smoothstep(0.05, 0.75, ndv), 1.6);
          float w = fbmPeriodic(vec2(vUv.x * 3.0 - vUv.y * 4.0 + uTime * 1.6, vUv.y * 3.5 - uTime * 1.4), 3.0);
          float mist = fbmPeriodic(vec2(vUv.x * 6.0 - vUv.y * 6.5 + uTime * 2.4 + w * 1.2, vUv.y * 4.5 - uTime * 2.0), 6.0);
          float bands = sin((vUv.x * 2.0 - vUv.y * 3.5 + uTime * 1.3) * 6.28318 + w * 3.0) * 0.5 + 0.5;
          float ends = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.65, vUv.y);
          float density = fresnelSoft * ends * (0.30 + 0.70 * bands) * (0.35 + 0.85 * mist);

          float dissBreak = smoothstep(0.0, 0.34, mist - uDissolve * 0.88);
          float cut = 0.08 + uDissolve * 0.74;
          float a = smoothstep(cut, cut + 0.38, density) * dissBreak * (1.0 - smoothstep(0.48, 0.92, uDissolve));
          if (a < 0.01) discard;

          vec3 col = mix(vec3(0.24, 0.01, 0.08), vec3(0.88, 0.08, 0.26), smoothstep(0.14, 0.54, density));
          col = mix(col, vec3(1.00, 0.66, 0.68), smoothstep(0.60, 0.92, density));
          gl_FragColor = vec4(col * uIntensity, a * 0.34 * uIntensity);
        }
      `}),_=new t.Mesh(h,g);_.renderOrder=22,this.group.add(_),this._materials.push(g);let v=new t.PlaneGeometry(8.6,8.6);v.rotateX(-Math.PI/2),this._disposables.push(v);let y=new t.ShaderMaterial({uniforms:{...this.uniforms},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,vertexShader:`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uProgress;
        uniform float uIntensity;
        uniform float uGrow;
        uniform float uDissolve;
        varying vec2 vUv;
        ${e}
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r = length(p);
          if (r > 0.98) discard;
          float ang = atan(p.y, p.x);
          float normAng = (ang / 6.2831853) + 0.5;

          // Pre-ignition inward pull -> high-speed spiraling peak rings
          float isIgnite = 1.0 - smoothstep(0.08, 0.16, uProgress);
          float dir = mix(1.0, -1.6, isIgnite);
          float n = fbmPeriodic(vec2(normAng * 6.0 - uTime * 1.4, r * 6.0 - uTime * 1.8 * dir), 6.0);

          // Domain-warped turbulent wind-plasma ground vortex (organic swirling airflow, not rigid coils!)
          float turb = fbmPeriodic(vec2(normAng * 4.0 + n * 1.2 - uTime * 1.1, r * 4.5 - uTime * 1.5 * dir), 4.0);
          float rNL = pow(max(0.0001, r), 0.74) + (turb - 0.5) * 0.095;
          float spiralPrimary = sin(rNL * 30.0 - ang * 2.0 - uTime * 7.2 * dir + n * 3.2) * 0.5 + 0.5;
          float spiralSub     = sin(rNL * 46.0 - ang * 1.0 - uTime * 8.8 * dir + turb * 3.8) * 0.5 + 0.5;
          float arcBreak = smoothstep(0.14, 0.58, sin(ang * 2.0 + r * 5.0 - uTime * 3.6 + turb * 3.6) * 0.5 + 0.5);
          // Silky, feathery glowing ground wind-plasma spirals (soft Gaussian edges!)
          float ringMain = smoothstep(0.42, 0.92, spiralPrimary) * (0.38 + 0.62 * arcBreak);
          float ringThin = smoothstep(0.58, 0.96, spiralSub) * 0.48 * arcBreak;
          float ringMask = clamp(ringMain + ringThin, 0.0, 1.0);

          float radialEnv = smoothstep(0.12, 0.24, r) * smoothstep(0.97, 0.62, r);
          float growRad = smoothstep(0.0, 0.45, uGrow);
          float fade = (1.0 - smoothstep(0.15, 0.95, uDissolve)) * growRad * uIntensity;
          float energy = ringMask * radialEnv * fade;
          if (energy < 0.03) discard;

          // Razor-sharp white-gold inner core rings -> blazing scarlet-crimson outer rings with dark gaps
          vec3 outerCrim  = vec3(1.00, 0.10, 0.22);
          vec3 midOrange  = vec3(1.00, 0.42, 0.10);
          vec3 innerWhite = vec3(1.00, 0.98, 0.86);

          vec3 col = mix(innerWhite, midOrange, smoothstep(0.24, 0.64, r));
          col = mix(col, outerCrim, smoothstep(0.58, 0.90, r));
          col = mix(col, innerWhite, smoothstep(0.80, 0.95, spiralPrimary) * (1.0 - r * 0.35));
          // Electric cyan pre-ignition glint
          col = mix(col, vec3(0.32, 0.72, 1.0), isIgnite * 0.25);

          gl_FragColor = vec4(col * energy * 1.35, clamp(energy, 0.0, 1.0));
        }
      `}),b=new t.Mesh(v,y);b.position.y=.028,b.renderOrder=24,this.group.add(b),this._materials.push(y);let x=new t.RingGeometry(.18,1.52,48,8);x.rotateX(-Math.PI/2);let S=x.attributes.position;for(let e=0;e<S.count;e++){let t=Math.hypot(S.getX(e),S.getZ(e)),n=Math.min(1,Math.max(0,(t-.18)/1.34));S.setY(e,3.65+n**.9*.45)}x.computeVertexNormals(),this._disposables.push(x);let C=new t.ShaderMaterial({uniforms:{...this.uniforms},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,vertexShader:`
        uniform float uTime;
        uniform float uGrow;
        varying vec2 vLocalXZ;
        void main() {
          vec3 pos = position;
          vLocalXZ = pos.xz;
          float ang = uTime * 2.5;
          float c = cos(ang), s = sin(ang);
          pos.xz = vec2(pos.x * c - pos.z * s, pos.x * s + pos.z * c);
          pos.x += sin(uTime * 2.5 + 3.6) * 0.07 - 0.08;
          pos.z += cos(uTime * 2.1 + 3.2) * 0.06 - 0.10;
          pos.y *= mix(0.08, 1.0, smoothstep(0.0, 1.0, uGrow));
          float rs = mix(0.28, 1.0, smoothstep(0.0, 0.85, uGrow));
          pos.xz *= rs;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uIntensity;
        uniform float uDissolve;
        varying vec2 vLocalXZ;
        ${e}
        void main() {
          float r = length(vLocalXZ);
          float normAng = (atan(vLocalXZ.y, vLocalXZ.x) / 6.2831853) + 0.5;
          float swirl = sin(atan(vLocalXZ.y, vLocalXZ.x) * 3.0 + r * 4.5 - uTime * 3.4) * 0.5 + 0.5;
          float n = fbmPeriodic(vec2(normAng * 6.0 + r * 2.0, r * 2.6 - uTime * 1.8), 6.0);
          float ring = smoothstep(0.18, 0.45, r) * smoothstep(1.52, 1.05, r);
          float v = (swirl * 0.62 + n * 0.38) * ring;
          float cut = 0.28 + uDissolve * 0.88;
          float a = smoothstep(cut, cut + 0.08, v);
          if (a < 0.02) discard;
          vec3 col = mix(vec3(0.22, 0.01, 0.06), vec3(0.88, 0.06, 0.24), smoothstep(0.24, 0.65, v));
          col = mix(col, vec3(1.0, 0.52, 0.58), smoothstep(0.78, 0.94, v) * (1.0 - uDissolve * 0.85));
          col *= mix(vec3(1.0), vec3(1.10, 0.22, 0.14), smoothstep(0.10, 0.65, uDissolve));
          gl_FragColor = vec4(col * 0.68 * uIntensity, a * 0.82 * uIntensity);
        }
      `}),w=new t.Mesh(x,C);w.renderOrder=14,this.group.add(w),this._materials.push(C);let T=this._createMergedHelicalRibbons([{vStart:.05,vEnd:.58,angleStart:.2,turns:.42,radiusMult:1.05,flareOut:.88,flarePow:1.5,width:.3,tilt:.68,segs:28},{vStart:.12,vEnd:.68,angleStart:1.5,turns:.45,radiusMult:1.06,flareOut:.95,flarePow:1.5,width:.28,tilt:.7,segs:28},{vStart:.04,vEnd:.52,angleStart:2.8,turns:.4,radiusMult:1.08,flareOut:.82,flarePow:1.6,width:.32,tilt:.66,segs:28},{vStart:.18,vEnd:.74,angleStart:4.1,turns:.42,radiusMult:1.05,flareOut:.92,flarePow:1.5,width:.26,tilt:.7,segs:28},{vStart:.42,vEnd:.86,angleStart:2.2,turns:.34,radiusMult:1.04,flareOut:.76,flarePow:1.7,width:.3,tilt:.74,segs:28},{vStart:.48,vEnd:.9,angleStart:5.2,turns:.32,radiusMult:1.04,flareOut:.82,flarePow:1.7,width:.28,tilt:.75,segs:28},{vStart:.02,vEnd:.34,angleStart:.7,turns:.36,radiusMult:1.08,flareOut:.65,flarePow:1.4,width:.26,tilt:.62,segs:22},{vStart:.03,vEnd:.38,angleStart:2.3,turns:.38,radiusMult:1.08,flareOut:.72,flarePow:1.4,width:.24,tilt:.64,segs:22},{vStart:.02,vEnd:.32,angleStart:3.9,turns:.35,radiusMult:1.08,flareOut:.62,flarePow:1.5,width:.28,tilt:.6,segs:22},{vStart:.04,vEnd:.42,angleStart:5.5,turns:.4,radiusMult:1.08,flareOut:.7,flarePow:1.4,width:.25,tilt:.65,segs:22}]),E=new t.ShaderMaterial({uniforms:{...this.uniforms},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,vertexShader:`
        attribute float aRibbonId;
        uniform float uTime;
        uniform float uGrow;
        varying vec2 vUv;
        varying float vId;
        varying float vH;
        void main() {
          vUv = uv;
          vId = aRibbonId;
          vec3 pos = position;
          float ang = uTime * 2.15 + aRibbonId * 6.28318;
          float c = cos(ang), s = sin(ang);
          pos = vec3(pos.x * c - pos.z * s, pos.y, pos.x * s + pos.z * c);

          float h = clamp(pos.y / 4.6, 0.0, 1.0);
          vH = h;
          pos.x += sin(uTime * 2.5 + h * 4.0) * 0.07 * h;
          pos.z += cos(uTime * 2.1 + h * 3.6) * 0.06 * h;
          pos.y *= mix(0.08, 1.0, smoothstep(0.0, 1.0, uGrow));
          float rs = mix(0.30, 1.0, smoothstep(0.0, 0.85, uGrow));
          pos.x *= rs; pos.z *= rs;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uIntensity;
        uniform float uDissolve;
        varying vec2 vUv;
        varying float vId;
        varying float vH;
        ${e}
        void main() {
          // Soft, feathery, billowing flame-vapor wisps swirling off the wind column (ZERO sharp blades!)
          float n = fbm(vec2(vUv.x * 2.8 - uTime * 2.6 + vId * 9.0, vUv.y * 2.4));
          float softY = pow(sin(vUv.y * 3.14159265), 2.4);
          float softX = pow(sin(vUv.x * 3.14159265), 1.8);
          float shape = softY * softX * (0.45 + 0.85 * n);

          float cut = 0.10 + uDissolve * (0.68 + (1.0 - vH) * 0.45);
          float a = smoothstep(cut, cut + 0.34, shape);
          if (a < 0.01) discard;

          vec3 col = mix(vec3(0.90, 0.06, 0.22), vec3(1.0, 0.52, 0.16), smoothstep(0.18, 0.54, shape));
          col = mix(col, vec3(1.0, 0.96, 0.84), smoothstep(0.56, 0.88, shape));
          col *= mix(vec3(1.0), vec3(1.12, 0.24, 0.12), smoothstep(0.15, 0.85, uDissolve));
          gl_FragColor = vec4(col * 1.05 * uIntensity, a * 0.62 * uIntensity);
        }
      `}),D=new t.Mesh(T,E);D.renderOrder=28,this.group.add(D),this._materials.push(E);let O=this._createMergedHelicalRibbons([{vStart:.02,vEnd:.52,angleStart:.35,turns:.55,radiusMult:1.5,flareOut:1.95,flarePow:.85,width:.64,tilt:.7,segs:36},{vStart:.04,vEnd:.46,angleStart:3.15,turns:.48,radiusMult:1.44,flareOut:1.75,flarePow:.9,width:.54,tilt:.68,segs:36},{vStart:.28,vEnd:.76,angleStart:1.9,turns:.58,radiusMult:1.32,flareOut:1.15,flarePow:1.05,width:.32,tilt:.56,segs:32},{vStart:.34,vEnd:.8,angleStart:4.95,turns:.54,radiusMult:1.28,flareOut:1.05,flarePow:1.1,width:.28,tilt:.54,segs:32}]),k=new t.ShaderMaterial({uniforms:{...this.uniforms},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,vertexShader:`
        attribute float aRibbonId;
        uniform float uTime;
        uniform float uGrow;
        varying vec2 vUv;
        varying float vId;
        void main() {
          vUv = uv;
          vId = aRibbonId;
          vec3 pos = position;
          float ang = uTime * 1.05 + aRibbonId * 6.28318;
          float c = cos(ang), s = sin(ang);
          pos = vec3(pos.x * c - pos.z * s, pos.y, pos.x * s + pos.z * c);
          pos.y *= mix(0.12, 1.0, smoothstep(0.0, 1.0, uGrow));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uIntensity;
        uniform float uDissolve;
        varying vec2 vUv;
        varying float vId;
        ${e}
        void main() {
          // Silky billowing dark-crimson storm-smoke clouds (ZERO sharp paper cutouts!)
          vec2 p = vec2(vUv.x * 3.2 - uTime * 1.45 + vId * 11.0, vUv.y * 2.2);
          float smoke = fbm(p) * 0.65 + fbm(p * 2.1 + vec2(3.2, -1.7)) * 0.35;
          float softEnv = pow(sin(vUv.y * 3.14159265), 2.2) * pow(sin(vUv.x * 3.14159265), 1.6);
          float density = softEnv * (0.40 + 0.85 * smoke);
          float cut = 0.12 + uDissolve * 0.55;
          float alpha = smoothstep(cut, cut + 0.36, density);
          if (alpha < 0.01) discard;

          vec3 col = mix(vec3(0.16, 0.04, 0.09), vec3(0.44, 0.16, 0.24), smoothstep(0.18, 0.68, density));
          gl_FragColor = vec4(col, alpha * 0.42 * uIntensity);
        }
      `}),A=new t.Mesh(O,k);A.renderOrder=30,this.group.add(A),this._materials.push(k);let j=[];for(let e=0;e<6;e++)j.push({vStart:.05+e%3*.08,vEnd:.58+e%3*.11,angleStart:e/6*Math.PI*2,turns:.85+e%2*.35,radiusMult:1.09+e%2*.06,radiusOffset:.06,width:.068+e%2*.018,jitter:.18,segs:28,seed:e*19.3+4.1});let ee=this._createLightningBoltSet(j),M=new t.ShaderMaterial({uniforms:{...this.uniforms,uRotSpeed:{value:1.85}},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,vertexShader:`
        attribute vec3 aJitter;
        attribute float aSeed;
        uniform float uTime;
        uniform float uGrow;
        uniform float uRotSpeed;
        varying vec2 vUv;
        varying float vSeed;
        varying float vStep;
        void main() {
          vUv = uv;
          vSeed = aSeed;
          vStep = uTime * 3.4;
          // Multi-harmonic fluid electric discharge (energetic crackle without harsh wire spikes!)
          float wave1 = sin(uv.x * 16.0 - uTime * 8.2 + aSeed) * 0.55
                      + (abs(sin(uv.x * 31.0 + uTime * 6.5 + aSeed * 1.7)) - 0.5) * 0.55;
          float wave2 = cos(uv.x * 14.0 - uTime * 7.0 + aSeed * 2.1) * 0.55
                      + (abs(cos(uv.x * 27.0 - uTime * 5.8)) - 0.5) * 0.50;
          vec3 pos = position + vec3(aJitter.x * wave1, aJitter.y * wave2, aJitter.z * wave1);

          float ang = uTime * uRotSpeed + vStep * 0.04;
          float c = cos(ang), s = sin(ang);
          pos = vec3(pos.x * c - pos.z * s, pos.y, pos.x * s + pos.z * c);

          float h = clamp(pos.y / 4.6, 0.0, 1.0);
          pos.x += sin(uTime * 2.5 + h * 4.0) * 0.07 * h;
          pos.z += cos(uTime * 2.1 + h * 3.6) * 0.06 * h;
          pos.y *= mix(0.08, 1.0, smoothstep(0.0, 1.0, uGrow));
          float rs = mix(0.30, 1.0, smoothstep(0.0, 0.85, uGrow));
          pos.x *= rs; pos.z *= rs;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uIntensity;
        uniform float uDissolve;
        varying vec2 vUv;
        varying float vSeed;
        varying float vStep;
        void main() {
          float segMask = smoothstep(0.12, 0.62, sin(vUv.x * 8.0 + vSeed - vStep * 2.2) * 0.5 + 0.5);
          float earlyOff = 1.0 - smoothstep(0.08, 0.42, uDissolve);
          float tip = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.80, vUv.x);
          float crossDist = abs(vUv.y * 2.0 - 1.0);
          float body = exp(-crossDist * crossDist * 3.4);
          float core = exp(-crossDist * crossDist * 26.0) * 0.92;
          float alpha = body * tip * segMask * earlyOff * 0.86 * uIntensity;
          if (alpha < 0.02) discard;

          vec3 cobaltBlue = vec3(0.06, 0.36, 1.00);
          vec3 electricCyan = vec3(0.32, 0.74, 1.00);
          vec3 whiteCore = vec3(0.94, 0.99, 1.00);
          vec3 col = mix(cobaltBlue, electricCyan, smoothstep(0.32, 0.76, body));
          col = mix(col, whiteCore, core);
          gl_FragColor = vec4(col * 1.18, clamp(alpha * 0.96, 0.0, 1.0));
        }
      `}),N=new t.Mesh(ee,M);N.renderOrder=42,this.group.add(N),this._materials.push(M);let P=[];for(let e=0;e<6;e++)P.push({vStart:.76+e%3*.08,vEnd:.98+e%2*.08,angleStart:e/6*Math.PI*2+.45,turns:.28+e%2*.1,fixedR:2.05+e%3*.55,width:.064+e%2*.018,jitter:.17,crescent:!0,segs:32,seed:e*27.1+101.7});let te=this._createLightningBoltSet(P),F=new t.ShaderMaterial({uniforms:{...this.uniforms},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,vertexShader:`
        attribute vec3 aJitter;
        attribute float aSeed;
        uniform float uTime;
        uniform float uGrow;
        varying vec2 vUv;
        varying float vPulse;
        void main() {
          vUv = uv;
          float tipDamp = smoothstep(0.0, 0.18, uv.x) * smoothstep(1.0, 0.82, uv.x);
          float j = (sin(uv.x * 14.0 - uTime * 7.4 + aSeed) * 0.52
                  + (abs(sin(uv.x * 29.0 + uTime * 6.2 + aSeed * 1.3)) - 0.5) * 0.54) * tipDamp;
          vec3 pos = position + aJitter * j;
          pos.y += sin(uv.x * 6.28318 + uTime * 6.0 + aSeed) * 0.08;

          float ang = -uTime * 1.25 + aSeed * 0.1;
          float c = cos(ang), s = sin(ang);
          pos = vec3(pos.x * c - pos.z * s, pos.y, pos.x * s + pos.z * c);

          pos.y *= mix(0.10, 1.0, smoothstep(0.0, 1.0, uGrow));
          float rs = mix(0.25, 1.0, smoothstep(0.05, 0.90, uGrow));
          pos.x *= rs; pos.z *= rs;

          vPulse = fract(uv.x - uTime * 1.7 + aSeed * 0.37);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,fragmentShader:`
        uniform float uIntensity;
        uniform float uDissolve;
        varying vec2 vUv;
        varying float vPulse;
        void main() {
          float packet = smoothstep(0.0, 0.16, vPulse) * smoothstep(0.90, 0.35, vPulse);
          float earlySnap = 1.0 - smoothstep(0.18, 0.52, uDissolve);
          float dissolveTrim = smoothstep(uDissolve * 0.95, uDissolve * 0.95 + 0.12, vUv.x) * earlySnap;
          float crossDist = abs(vUv.y * 2.0 - 1.0);
          float halo = exp(-crossDist * crossDist * 3.4);
          float core = exp(-crossDist * crossDist * 26.0) * 0.92;
          float alpha = halo * packet * dissolveTrim * 0.82 * uIntensity;
          if (alpha < 0.02) discard;

          vec3 deepArc = vec3(0.04, 0.30, 1.00);
          vec3 skyArc  = vec3(0.40, 0.80, 1.00);
          vec3 hotTip  = vec3(0.96, 0.99, 1.00);
          vec3 col = mix(deepArc, skyArc, smoothstep(0.25, 0.72, halo));
          col = mix(col, hotTip, core * smoothstep(0.2, 0.7, packet));
          gl_FragColor = vec4(col * alpha * 1.18, clamp(alpha, 0.0, 1.0));
        }
      `}),ne=new t.Mesh(te,F);ne.renderOrder=44,this.group.add(ne),this._materials.push(F);let re=[];for(let e=0;e<12;e++){let t=.14+e/12*.8;re.push({vStart:t,vEnd:Math.min(1.05,t+.12+e%3*.04),angleStart:e/12*Math.PI*2+.3,turns:(e%2==0?1:-1)*(.09+e%3*.04),radiusMult:1.15+e%2*.12,radiusOffset:.18+e%3*.12,width:.052+e%2*.015,jitter:.15,crescent:!0,segs:10,seed:e*41.9+307.1})}let ie=this._createLightningBoltSet(re),ae=new t.ShaderMaterial({uniforms:{...this.uniforms},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,vertexShader:`
        attribute vec3 aJitter;
        attribute float aSeed;
        uniform float uTime;
        uniform float uGrow;
        uniform float uBoltFreq;
        varying vec2 vUv;
        varying float vSeed;
        varying float vStep;
        void main() {
          vUv = uv;
          vSeed = aSeed;
          vStep = floor(uTime * 14.0 * uBoltFreq);
          float j1 = sin(uv.x * 12.0 - uTime * 7.6 + aSeed) * 0.55
                   + (abs(sin(uv.x * 26.0 + uTime * 6.0)) - 0.5) * 0.55;
          float j2 = cos(uv.x * 13.0 - uTime * 6.4 + aSeed * 1.4) * 0.60;
          vec3 pos = position + vec3(aJitter.x * j1, aJitter.y * j2, aJitter.z * j1);
          pos.xz *= (1.0 + uv.x * 0.20);

          float ang = uTime * 1.45 + vStep * 0.12;
          float c = cos(ang), s = sin(ang);
          pos = vec3(pos.x * c - pos.z * s, pos.y, pos.x * s + pos.z * c);

          float h = clamp(pos.y / 4.6, 0.0, 1.0);
          pos.x += sin(uTime * 2.5 + h * 4.0) * 0.07 * h;
          pos.z += cos(uTime * 2.1 + h * 3.6) * 0.06 * h;
          pos.y *= mix(0.08, 1.0, smoothstep(0.0, 1.0, uGrow));
          float rs = mix(0.30, 1.0, smoothstep(0.0, 0.85, uGrow));
          pos.x *= rs; pos.z *= rs;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,fragmentShader:`
        uniform float uIntensity;
        uniform float uDissolve;
        varying vec2 vUv;
        varying float vSeed;
        varying float vStep;
        float hash11(float p) {
          p = fract(p * 0.1031);
          p *= p + 33.33;
          p *= p + p;
          return fract(p);
        }
        void main() {
          float burst = step(0.40, hash11(vSeed * 2.3 + vStep * 0.87));
          float earlyOff = 1.0 - smoothstep(0.05, 0.48, uDissolve);
          float crossDist = abs(vUv.y * 2.0 - 1.0);
          float body = exp(-crossDist * crossDist * 3.6);
          float core = exp(-crossDist * crossDist * 26.0) * 0.90;
          float tip = smoothstep(0.0, 0.20, vUv.x) * smoothstep(1.0, 0.72, vUv.x);
          float alpha = body * tip * burst * earlyOff * 0.72 * uIntensity;
          if (alpha < 0.02) discard;
          vec3 col = mix(vec3(0.14, 0.46, 1.00), vec3(0.95, 0.99, 1.00), core);
          gl_FragColor = vec4(col * 1.28, clamp(alpha, 0.0, 1.0));
        }
      `}),oe=new t.Mesh(ie,ae);oe.renderOrder=46,this.group.add(oe),this._materials.push(ae);let I=new t.PlaneGeometry(1,1),L=new Float32Array(1688),R=new Float32Array(1688);for(let e=0;e<422;e++)if(e<42)L[e*4+0]=this._rand(e*17.9)*Math.PI*2,L[e*4+1]=this._rand(e*7.3)*Math.PI*2,L[e*4+2]=(this._rand(e*5.7)>.5?1:-1)*(.9+this._rand(e*9.1)*1.4),L[e*4+3]=.06+this._rand(e*3.1)*.96,R[e*4+0]=1.18+this._rand(e*11.3)*.55,R[e*4+1]=3.5+this._rand(e*23.1)*4.5,R[e*4+2]=.11+this._rand(e*13.7)*.13,R[e*4+3]=1;else{let t=e-42,n=this._rand(t*3.7+1.1)**1.9;L[e*4+0]=this._rand(t*6.3+2.7),L[e*4+1]=this._rand(t*11.1+.5)*Math.PI*2,L[e*4+2]=1.4+this._rand(t*14.9)*2.2,L[e*4+3]=.14+this._rand(t*17.3)*.24,R[e*4+0]=.55+this._rand(t*21.7)*3.15,R[e*4+1]=.5+n*4.1,R[e*4+2]=.048+this._rand(t*27.1)*.088,R[e*4+3]=-(6+this._rand(t*31.3)*9)}I.setAttribute(`aMoteP1`,new t.InstancedBufferAttribute(L,4)),I.setAttribute(`aMoteP2`,new t.InstancedBufferAttribute(R,4)),this._disposables.push(I);let se=new t.ShaderMaterial({uniforms:{...this.uniforms},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,vertexShader:`
        attribute vec4 aMoteP1;
        attribute vec4 aMoteP2;
        uniform float uTime;
        uniform float uGrow;
        uniform float uIntensity;
        uniform float uDissolve;
        varying vec2 vUv;
        varying float vIsOrb;
        varying float vAlpha;
        float funnelR(float v) {
          float stem = pow(max(0.0, v), 1.75) * 1.38;
          float waist = sin(pow(max(0.0, v), 1.15) * 3.14159) * 0.24;
          float flare = pow(max(0.0, (v - 0.42) / 0.58), 1.40) * 0.68;
          return max(0.36, 0.42 + stem + waist + flare);
        }
        void main() {
          vUv = uv;
          float growH = 0.08 + 0.92 * min(1.0, uGrow);
          float radScale = 0.30 + 0.70 * min(1.0, uGrow / 0.85);
          float vis = uIntensity * (1.0 - uDissolve * 0.92);
          float isOrb = step(0.5, aMoteP2.w);
          vIsOrb = isOrb;

          vec3 center;
          float sz;
          if (isOrb > 0.5) {
            float twinkle = max(0.0, sin(uTime * aMoteP2.y + aMoteP1.x));
            float pop = pow(twinkle, 2.4) * vis;
            float v = aMoteP1.w;
            float sx = sin(v * 3.14159 * 1.28 + 0.15) * 0.34 * v - 0.12 * sin(v * 3.14159);
            float szp = cos(v * 3.14159 * 1.10 - 0.25) * 0.16 * v;
            float r = funnelR(v) * aMoteP2.x * radScale;
            float ang = aMoteP1.y + uTime * aMoteP1.z;
            center = vec3(sx + cos(ang) * r, (0.14 + v * 4.65) * growH, szp + sin(ang) * r);
            sz = pop < 0.04 ? 0.0 : aMoteP2.z * (0.45 + 0.85 * pop);
            vAlpha = pop;
          } else {
            float life = fract(aMoteP1.x + uTime * aMoteP1.w);
            float tw = 0.45 + 0.55 * sin(uTime * (-aMoteP2.w) + aMoteP1.y * 5.0);
            float env = sin(life * 3.14159) * vis * tw;
            float r = (aMoteP2.x + life * 0.65) * radScale;
            float ang = aMoteP1.y + uTime * aMoteP1.z;
            center = vec3(cos(ang) * r, (0.06 + life * aMoteP2.y) * growH, sin(ang) * r);
            sz = env < 0.04 ? 0.0 : aMoteP2.z * (0.5 + 0.8 * env);
            vAlpha = env;
          }

          vec4 mvCenter = modelViewMatrix * vec4(center, 1.0);
          mvCenter.xy += position.xy * sz;
          gl_Position = projectionMatrix * mvCenter;
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying float vIsOrb;
        varying float vAlpha;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r2 = dot(p, p);
          if (r2 > 1.0) discard;
          if (vIsOrb > 0.5) {
            float halo = exp(-r2 * 6.5);
            float core = exp(-r2 * 24.0);
            float a = halo * vAlpha;
            if (a < 0.02) discard;
            vec3 col = mix(vec3(0.14, 0.44, 1.00), vec3(0.72, 0.88, 1.00), smoothstep(0.15, 0.75, halo));
            col = mix(col, vec3(1.0), core);
            gl_FragColor = vec4(col * 1.35 * a, a);
          } else {
            float dotGlow = exp(-r2 * 5.5);
            if (dotGlow < 0.04) discard;
            vec3 col = mix(vec3(1.0, 0.18, 0.28), vec3(1.0, 0.98, 0.86), smoothstep(0.28, 0.86, dotGlow));
            gl_FragColor = vec4(col * 1.90 * dotGlow * vAlpha, dotGlow * vAlpha);
          }
        }
      `});this._moteMesh=new t.InstancedMesh(I,se,422),this._moteMesh.renderOrder=53,this._moteMesh.frustumCulled=!1,this._totalMotes=422,this.group.add(this._moteMesh),this._materials.push(se);let z=new t.PlaneGeometry(.036,.36),B=new Float32Array(1140),V=new Float32Array(1140);for(let e=0;e<285;e++)if(e<90)B[e*4+0]=this._rand(e*4.3+2.1),B[e*4+1]=this._rand(e*8.9+1.4)*Math.PI*2,B[e*4+2]=2.3+this._rand(e*12.1)*2.5,B[e*4+3]=.28+this._rand(e*15.7)*.34,V[e*4+0]=1.15+this._rand(e*19.3)*.85,V[e*4+1]=4.85,V[e*4+2]=.55+this._rand(e*21.7)*.95,V[e*4+3]=0;else if(e<210){let t=e-90;B[e*4+0]=this._rand(t*29.1)*Math.PI*2,B[e*4+1]=this._rand(t*7.1+1.3)*Math.PI*2,B[e*4+2]=1.85+this._rand(t*11.7)*2.4,B[e*4+3]=.22,V[e*4+0]=1.65+this._rand(t*15.3)*2.25,V[e*4+1]=3.35+this._rand(t*19.9)*1.75,V[e*4+2]=.45+this._rand(t*23.7)*.95,V[e*4+3]=1}else{let t=e-90-120;B[e*4+0]=this._rand(t*3.9+5.1),B[e*4+1]=this._rand(t*8.3+2.7)*Math.PI*2,B[e*4+2]=3.6+this._rand(t*25.7)*2.8,B[e*4+3]=.62+this._rand(t*12.7)*.72,V[e*4+0]=1.65+this._rand(t*16.3)*1.45,V[e*4+1]=.85+this._rand(t*21.1)*1.15,V[e*4+2]=.45+this._rand(t*29.9)*.72,V[e*4+3]=2}z.setAttribute(`aStrP1`,new t.InstancedBufferAttribute(B,4)),z.setAttribute(`aStrP2`,new t.InstancedBufferAttribute(V,4)),this._disposables.push(z);let ce=new t.ShaderMaterial({uniforms:{...this.uniforms},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,vertexShader:`
        attribute vec4 aStrP1;
        attribute vec4 aStrP2;
        uniform float uTime;
        uniform float uGrow;
        uniform float uIntensity;
        uniform float uDissolve;
        varying vec2 vUv;
        varying float vMode;
        varying float vAlpha;
        float funnelR(float v) {
          float stem = pow(max(0.0, v), 1.75) * 1.38;
          float waist = sin(pow(max(0.0, v), 1.15) * 3.14159) * 0.24;
          float flare = pow(max(0.0, (v - 0.42) / 0.58), 1.40) * 0.68;
          return max(0.36, 0.42 + stem + waist + flare);
        }
        void main() {
          vUv = uv;
          float mode = aStrP2.w;
          vMode = mode;
          float growH = 0.08 + 0.92 * min(1.0, uGrow);
          float radScale = 0.30 + 0.70 * min(1.0, uGrow / 0.85);
          float vis = uIntensity * (1.0 - uDissolve * 0.92);

          vec3 center;
          vec3 dir;
          float scX = 0.0, scY = 0.0;

          if (mode < 0.5) {
            float life = fract(aStrP1.x + uTime * aStrP1.w);
            float env = sin(life * 3.14159) * vis;
            float sx = sin(life * 3.14159 * 1.28 + 0.15) * 0.34 * life - 0.12 * sin(life * 3.14159);
            float szp = cos(life * 3.14159 * 1.10 - 0.25) * 0.16 * life;
            float r = (funnelR(life) * aStrP2.x + life * 0.75) * radScale;
            float ang = aStrP1.y + uTime * aStrP1.z;
            float ca = cos(ang), sa = sin(ang);
            center = vec3(sx + ca * r, (0.10 + life * aStrP2.y) * growH, szp + sa * r);
            dir = normalize(vec3(-sa * r * aStrP1.z * 0.45, 2.2, ca * r * aStrP1.z * 0.45));
            scX = aStrP2.z * env;
            scY = scX * (0.9 + 0.6 * life);
            vAlpha = env;
          } else if (mode < 1.5) {
            float pulse = 0.35 + 0.65 * max(0.0, sin(uTime * 5.2 + aStrP1.x));
            float env = vis * pulse;
            float ang = aStrP1.y + uTime * aStrP1.z;
            float r = aStrP2.x * radScale;
            float ca = cos(ang), sa = sin(ang);
            float lx = ca * r * 1.18;
            float lz = sa * r;
            center = vec3(lx, (aStrP2.y + lx * aStrP1.w) * growH, lz);
            dir = normalize(vec3(-sa * 1.18, -sa * aStrP1.w, ca));
            scX = aStrP2.z * env;
            scY = scX * 1.35;
            vAlpha = env;
          } else {
            float life = fract(aStrP1.x + uTime * aStrP1.w);
            float env = sin(life * 3.14159) * vis * min(1.0, uGrow * 1.5);
            float r = (0.48 + pow(max(0.0, 1.0 - life), 1.55) * aStrP2.x) * radScale;
            float y = 0.04 + pow(max(0.0, life), 1.35) * aStrP2.y * growH;
            float ang = aStrP1.y + life * aStrP1.z + uTime * 2.2;
            float ca = cos(ang), sa = sin(ang);
            center = vec3(ca * r, y, sa * r);
            dir = normalize(vec3(-sa * r * aStrP1.z - ca * 0.65, aStrP2.y * 1.6, ca * r * aStrP1.z - sa * 0.65));
            scX = aStrP2.z * env;
            scY = scX * (0.85 + 0.65 * (1.0 - life));
            vAlpha = env;
          }

          // Camera-aligned velocity ribbon basis on GPU (zero CPU quaternions!)
          vec3 wpCenter = (modelMatrix * vec4(center, 1.0)).xyz;
          vec3 worldDir = normalize(mat3(modelMatrix) * dir);
          vec3 viewDir = normalize(cameraPosition - wpCenter);
          vec3 side = normalize(cross(viewDir, worldDir) + vec3(1e-4, 0.0, 0.0));
          vec3 worldPos = wpCenter + side * (position.x * scX) + worldDir * (position.y * scY);
          gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying float vMode;
        varying float vAlpha;
        void main() {
          float dx = abs(vUv.x * 2.0 - 1.0);
          float dy = abs(vUv.y * 2.0 - 1.0);
          float s = smoothstep(1.0, 0.08, dx) * smoothstep(1.0, 0.0, dy);
          if (s < 0.04) discard;
          vec3 cLow = vMode < 0.5 ? vec3(1.0, 0.22, 0.06) : (vMode < 1.5 ? vec3(1.0, 0.14, 0.34) : vec3(1.0, 0.16, 0.28));
          vec3 cHi  = vec3(1.0, 0.96, 0.84);
          vec3 col = mix(cLow, cHi, smoothstep(0.28, 0.92, vUv.y));
          gl_FragColor = vec4(col * 1.58 * s * vAlpha, s * vAlpha);
        }
      `});this._streakMesh=new t.InstancedMesh(z,ce,285),this._streakMesh.renderOrder=52,this._streakMesh.frustumCulled=!1,this._totalStreaks=285,this.group.add(this._streakMesh),this._materials.push(ce);let H=new t.PlaneGeometry(1.1,1.1),U=new Float32Array(136),W=new Float32Array(136);for(let e=0;e<34;e++)U[e*4+0]=this._rand(e*5.3+1.7),U[e*4+1]=this._rand(e*9.7+4.2)*Math.PI*2,U[e*4+2]=1.75+this._rand(e*13.1)*1.9,U[e*4+3]=.19+this._rand(e*17.3)*.22,W[e*4+0]=1.15+this._rand(e*21.1)*.45,W[e*4+1]=.95+this._rand(e*29.3)*.9,W[e*4+2]=this._rand(e*19.7+3.1)*40,W[e*4+3]=this._rand(e*27.3+5.7)*Math.PI*2;H.setAttribute(`aCloudP1`,new t.InstancedBufferAttribute(U,4)),H.setAttribute(`aCloudP2`,new t.InstancedBufferAttribute(W,4)),this._disposables.push(H);let le=new t.ShaderMaterial({uniforms:{...this.uniforms},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,vertexShader:`
        attribute vec4 aCloudP1;
        attribute vec4 aCloudP2;
        uniform float uTime;
        uniform float uGrow;
        uniform float uDissolve;
        varying vec2 vUv;
        varying float vSeed;
        float funnelR(float v) {
          float stem = pow(max(0.0, v), 1.75) * 1.38;
          float waist = sin(pow(max(0.0, v), 1.15) * 3.14159) * 0.24;
          float flare = pow(max(0.0, (v - 0.42) / 0.58), 1.40) * 0.68;
          return max(0.36, 0.42 + stem + waist + flare);
        }
        void main() {
          vUv = uv;
          vSeed = aCloudP2.z;
          float life = fract(aCloudP1.x + uTime * aCloudP1.w);
          float growH = 0.08 + 0.92 * min(1.0, uGrow);
          float radScale = 0.30 + 0.70 * min(1.0, uGrow / 0.85);
          float env = sin(life * 3.14159) * (1.0 - uDissolve * 0.75) * min(1.0, uGrow * 1.4);
          float sc = env < 0.03 ? 0.0 : aCloudP2.y * min(1.0, env * 1.6);

          float sx = sin(life * 3.14159 * 1.28 + 0.15) * 0.34 * life - 0.12 * sin(life * 3.14159);
          float szp = cos(life * 3.14159 * 1.10 - 0.25) * 0.16 * life;
          float r = (funnelR(life) * aCloudP2.x + life * life * 1.15) * radScale;
          float ang = aCloudP1.y + uTime * aCloudP1.z;
          vec3 center = vec3(sx + cos(ang) * r, (0.08 + pow(max(0.0, life), 0.85) * 4.10) * growH, szp + sin(ang) * r);

          float rot = aCloudP2.w + uTime * 0.55;
          float c = cos(rot), s = sin(rot);
          vec2 rotPos = vec2(position.x * c - position.y * s, position.x * s + position.y * c);
          vec4 mvCenter = modelViewMatrix * vec4(center, 1.0);
          mvCenter.xy += rotPos * vec2(sc * 1.15, sc * 0.85);
          gl_Position = projectionMatrix * mvCenter;
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uIntensity;
        uniform float uDissolve;
        varying vec2 vUv;
        varying float vSeed;
        ${e}
        void main() {
          vec2 p = (vUv * 2.0 - 1.0) * vec2(1.0, 1.12);
          float r2 = dot(p, p);
          if (r2 > 1.0) discard;
          float boxFade = smoothstep(1.0, 0.62, abs(vUv.x * 2.0 - 1.0))
                        * smoothstep(1.0, 0.62, abs(vUv.y * 2.0 - 1.0));
          vec2 seedOff = vec2(vSeed, vSeed * 0.63);
          float w = fbm2(vUv * 2.6 + seedOff + vec2(uTime * 0.5, -uTime * 0.4));
          float n = fbm2(vUv * 4.2 + seedOff * 1.4 + vec2(w * 1.3, -uTime * 0.8));
          float radial = pow(exp(-r2 * 2.9), 1.5) * boxFade;
          float cloudMask = radial * smoothstep(0.16, 0.78, n);
          float a = cloudMask * 0.40 * (1.0 - smoothstep(0.55, 1.0, uDissolve));
          if (a < 0.01) discard;
          vec3 smokeCol = mix(vec3(0.12, 0.01, 0.04), vec3(0.64, 0.07, 0.19), smoothstep(0.14, 0.72, cloudMask) * uIntensity);
          gl_FragColor = vec4(smokeCol, a);
        }
      `});this._debrisMesh=new t.InstancedMesh(H,le,34),this._debrisMesh.renderOrder=36,this._debrisMesh.frustumCulled=!1,this._totalDebris=34,this.group.add(this._debrisMesh),this._materials.push(le);let G=new t.PlaneGeometry(5.6,5.6);G.rotateX(-Math.PI/2),this._disposables.push(G);let ue=new t.ShaderMaterial({uniforms:{...this.uniforms},transparent:!0,depthWrite:!1,blending:t.NormalBlending,vertexShader:y.vertexShader,fragmentShader:`
        uniform float uGrow;
        uniform float uIntensity;
        uniform float uDissolve;
        varying vec2 vUv;
        ${e}
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          if (dot(p, p) > 0.90) discard;
          float r = length(p);
          float normAng = (atan(p.y, p.x) / 6.2831853) + 0.5;
          float n1 = vnoisePeriodic(vec2(normAng * 12.0, r * 4.5), 12.0);
          float n2 = vnoisePeriodic(vec2(normAng * 24.0 + n1 * 1.4, r * 9.0), 24.0);
          float sharpCrack = smoothstep(0.86, 0.96, 1.0 - abs(n2 * 2.0 - 1.0));
          float radMask = smoothstep(0.14, 0.30, r) * smoothstep(0.92, 0.36, r);
          float appear = smoothstep(0.10, 0.65, uGrow);
          float coolFade = 1.0 - smoothstep(0.55, 1.0, uDissolve);
          float a = sharpCrack * radMask * appear * coolFade * 0.85;
          if (a < 0.04) discard;
          vec3 col = mix(vec3(1.0, 0.42, 0.06), vec3(0.55, 0.04, 0.06), smoothstep(0.25, 0.85, r) * 0.65 + uDissolve * 0.7);
          gl_FragColor = vec4(col * (0.95 + 0.25 * uIntensity), a);
        }
      `}),K=new t.Mesh(G,ue);K.position.y=.011,K.renderOrder=5,this.group.add(K),this._materials.push(ue);let q=new t.PlaneGeometry(8.2,8.2);q.rotateX(-Math.PI/2),this._disposables.push(q);let de=new t.ShaderMaterial({uniforms:{...this.uniforms},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,vertexShader:y.vertexShader,fragmentShader:`
        uniform float uTime;
        uniform float uIntensity;
        uniform float uGrow;
        varying vec2 vUv;
        ${e}
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          if (dot(p, p) > 0.96) discard;
          float d = length(p);
          float normAng = (atan(p.y, p.x) / 6.2831853) + 0.5;
          float swirl = fbmPeriodic(vec2(normAng * 4.0 + d * 2.5 - uTime * 1.4, d * 3.0), 4.0);
          // Controlled deep crimson-orange floor pool (eliminates center white washout blob!)
          float core = exp(-d * d * 8.5);
          float wide = exp(-d * d * 2.0) * (0.76 + 0.24 * swirl);
          float growFade = smoothstep(0.0, 0.30, uGrow);
          float glow = (core * 0.22 + wide * 0.44) * growFade * uIntensity;
          if (glow < 0.01) discard;
          vec3 col = mix(vec3(0.88, 0.05, 0.16), vec3(1.00, 0.36, 0.08), clamp(core * 1.2, 0.0, 1.0));
          col = mix(col, vec3(1.00, 0.78, 0.40), smoothstep(0.78, 1.0, core));
          gl_FragColor = vec4(col * glow, clamp(glow, 0.0, 1.0));
        }
      `}),et=new t.Mesh(q,de);et.position.y=.018,et.renderOrder=6,this.group.add(et),this._materials.push(de);let tt=new t.PlaneGeometry(11.5,9.6);this._disposables.push(tt);let nt=new t.ShaderMaterial({uniforms:{...this.uniforms},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,vertexShader:`
        uniform float uGrow;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          float g = smoothstep(0.0, 1.0, uGrow);
          vec4 mvCenter = modelViewMatrix * vec4(0.0, mix(0.7, 2.75, g), 0.0, 1.0);
          mvCenter.xy += position.xy * vec2(mix(0.42, 1.0, g), mix(0.35, 1.0, g));
          gl_Position = projectionMatrix * mvCenter;
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uIntensity;
        uniform float uDissolve;
        varying vec2 vUv;
        ${e}
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float crownSpread = mix(1.38, 0.78, smoothstep(-0.65, 0.45, p.y));
          vec2 q = vec2(p.x * crownSpread, (p.y - 0.06) * 0.95);
          float halo = exp(-dot(q, q) * 2.45);
          float softMist = 0.88 + 0.12 * fbm2(vUv * 3.5 + vec2(uTime * 0.35, -uTime * 0.55));
          float a = halo * softMist * 0.48 * (1.0 - uDissolve * 0.88) * uIntensity;
          if (a < 0.004) discard;
          vec3 outerCrimson = vec3(0.68, 0.05, 0.12);
          vec3 innerFire    = vec3(1.00, 0.38, 0.06);
          vec3 col = mix(outerCrimson, innerFire, smoothstep(0.18, 0.85, halo));
          gl_FragColor = vec4(col * a, a);
        }
      `}),rt=new t.Mesh(tt,nt);rt.renderOrder=4,rt.frustumCulled=!1,this.group.add(rt),this._materials.push(nt);let it=this._createMergedHelicalRibbons([{vStart:.02,vEnd:.94,angleStart:.4,turns:1.25,radiusMult:1.06,flareOut:.45,flarePow:1.8,width:.56,tilt:.45,segs:44},{vStart:.02,vEnd:.96,angleStart:2.5,turns:1.3,radiusMult:1.08,flareOut:.52,flarePow:1.9,width:.52,tilt:.48,segs:44},{vStart:.02,vEnd:.92,angleStart:4.6,turns:1.2,radiusMult:1.05,flareOut:.4,flarePow:1.8,width:.54,tilt:.44,segs:44}]),at=new t.ShaderMaterial({uniforms:{...this.uniforms},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,vertexShader:E.vertexShader,fragmentShader:`
        uniform float uTime;
        uniform float uIntensity;
        uniform float uDissolve;
        varying vec2 vUv;
        varying float vId;
        varying float vH;
        ${e}
        void main() {
          // Traveling bright surge packets shooting upward from floor rings to canopy
          float pulse = fract(vUv.x * 1.6 - uTime * 1.45 + vId * 3.1);
          float packet = smoothstep(0.0, 0.22, pulse) * smoothstep(0.85, 0.30, pulse);
          float cloudN = fbm2(vec2(vUv.x * 5.0 - uTime * 2.2 + vId * 7.0, vUv.y * 3.0));
          float crossW = pow(sin(vUv.y * 3.14159265), 2.4);
          float core = smoothstep(0.45, 0.95, crossW);
          float ends = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.72, vUv.x);
          float earlyFade = 1.0 - smoothstep(0.15, 0.85, uDissolve);
          float a = crossW * (0.45 + 0.75 * cloudN) * packet * ends * earlyFade * 0.36 * uIntensity;
          if (a < 0.02) discard;
          vec3 col = mix(vec3(1.0, 0.16, 0.24), vec3(1.0, 0.72, 0.22), smoothstep(0.2, 0.7, crossW));
          col = mix(col, vec3(1.0, 0.98, 0.88), core * (1.0 - smoothstep(0.15, 0.55, uDissolve)));
          gl_FragColor = vec4(col * a * 1.25, a);
        }
      `}),ot=new t.Mesh(it,at);ot.renderOrder=32,this.group.add(ot),this._materials.push(at);let st=[];for(let e=0;e<6;e++)st.push({vStart:.005,vEnd:.035,angleStart:e/6*Math.PI*2+.2,turns:.24+e%2*.08,fixedR:2.05+e%3*.72,width:.058,jitter:.15,crescent:!0,segs:18,seed:e*37.3+512.7});let ct=this._createLightningBoltSet(st),lt=new t.ShaderMaterial({uniforms:{...this.uniforms},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,vertexShader:`
        attribute vec3 aJitter;
        attribute float aSeed;
        uniform float uTime;
        uniform float uGrow;
        varying vec2 vUv;
        varying float vSeed;
        varying float vStep;
        void main() {
          vUv = uv;
          vSeed = aSeed;
          vStep = floor(uTime * 10.0);
          float j = sin(uv.x * 13.0 - uTime * 6.8 + aSeed) * 0.55
                  + (abs(sin(uv.x * 27.0 + uTime * 5.2)) - 0.5) * 0.55;
          vec3 pos = position + vec3(aJitter.x * j, abs(aJitter.y * j) * 0.4, aJitter.z * j);
          pos.y = max(0.035, pos.y);
          float ang = uTime * 1.15 + vStep * 0.08;
          float c = cos(ang), s = sin(ang);
          pos.xz = vec2(pos.x * c - pos.z * s, pos.x * s + pos.z * c);
          float rs = mix(0.28, 1.0, smoothstep(0.05, 0.85, uGrow));
          pos.xz *= rs;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,fragmentShader:`
        uniform float uIntensity;
        uniform float uDissolve;
        varying vec2 vUv;
        varying float vSeed;
        varying float vStep;
        float hash11(float p) {
          p = fract(p * 0.1031);
          p *= p + 33.33;
          p *= p + p;
          return fract(p);
        }
        void main() {
          float burst = step(0.32, hash11(vSeed * 1.9 + vStep * 0.71));
          float earlyOff = 1.0 - smoothstep(0.12, 0.50, uDissolve);
          float crossDist = abs(vUv.y * 2.0 - 1.0);
          float body = exp(-crossDist * crossDist * 3.4);
          float core = exp(-crossDist * crossDist * 26.0) * 0.90;
          float tip = smoothstep(0.0, 0.10, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
          float a = body * tip * burst * earlyOff * uIntensity;
          if (a < 0.06) discard;
          vec3 col = mix(vec3(0.08, 0.42, 1.00), vec3(0.95, 0.99, 1.00), core);
          gl_FragColor = vec4(col * 1.28, clamp(a, 0.0, 1.0));
        }
      `}),ut=new t.Mesh(ct,lt);ut.renderOrder=40,this.group.add(ut),this._materials.push(lt);let dt=[],en=[],tn=[];for(let e=0;e<=10;e++){let t=e/10,n=.44+(1-t)**2.6*.92,r=.04+t**1.25*1.55;for(let e=0;e<=44;e++){let i=e/44,a=i*Math.PI*2;dt.push(Math.cos(a)*n,r,Math.sin(a)*n),en.push(i,t)}}for(let e=0;e<10;e++)for(let t=0;t<44;t++){let n=e*45+t,r=n+1,i=(e+1)*45+t,a=i+1;tn.push(n,i,r,r,i,a)}let J=new t.BufferGeometry;J.setAttribute(`position`,new t.Float32BufferAttribute(dt,3)),J.setAttribute(`uv`,new t.Float32BufferAttribute(en,2)),J.setIndex(tn),this._disposables.push(J);let nn=new t.ShaderMaterial({uniforms:{...this.uniforms},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,vertexShader:`
        uniform float uTime;
        uniform float uGrow;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 pos = position;
          // Fast swirling updraft rotation matching core tornado direction
          float ang = uTime * 2.8;
          float c = cos(ang), s = sin(ang);
          pos.xz = vec2(pos.x * c - pos.z * s, pos.x * s + pos.z * c);
          float g = smoothstep(0.0, 0.78, uGrow);
          pos.xz *= mix(0.30, 1.0, g);
          pos.y *= mix(0.15, 1.0, g);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uIntensity;
        uniform float uDissolve;
        varying vec2 vUv;
        ${e}
        void main() {
          // Tightly wound, razor-sharp helical cyclone suction ribbons (identical art language to core!)
          float spiral = vUv.x * 3.0 - vUv.y * 3.6 + uTime * 2.2;
          float n = fbmPeriodic(vec2(vUv.x * 6.0 - vUv.y * 7.2 + uTime * 4.4, vUv.y * 8.0 - uTime * 3.8), 6.0);
          float streakWave = sin(spiral * 6.28318 + n * 3.2) * 0.5 + 0.5;
          float thinRibbon = pow(streakWave, 4.5) * (0.58 + 0.62 * n);
          float env = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.45, vUv.y);
          float shape = thinRibbon * env;

          float cut = 0.08 + uDissolve * 0.72;
          float a = smoothstep(cut, cut + 0.36, shape) * 0.58;
          if (a < 0.02) discard;

          float whiteCool = 1.0 - smoothstep(0.10, 0.45, uDissolve);
          // Exact cohesive palette: Deep Wine -> Crimson-Magenta -> Fiery Scarlet -> White-Gold leading thread
          vec3 cWine   = vec3(0.22, 0.01, 0.06);
          vec3 cMag    = vec3(0.92, 0.05, 0.24);
          vec3 cScar   = vec3(1.00, 0.28, 0.12);
          vec3 cWhite  = vec3(1.00, 0.98, 0.88);
          vec3 col = mix(cWine, cMag, smoothstep(0.24, 0.48, shape));
          col = mix(col, cScar,  smoothstep(0.50, 0.72, shape));
          col = mix(col, cWhite, smoothstep(0.74, 0.92, shape) * whiteCool);
          col *= mix(vec3(1.0), vec3(1.15, 0.22, 0.12), smoothstep(0.05, 0.45, uDissolve));
          gl_FragColor = vec4(col * 1.08 * uIntensity, a * 0.88 * uIntensity);
        }
      `}),rn=new t.Mesh(J,nn);rn.renderOrder=20,this.group.add(rn),this._materials.push(nn);let an=[],on=[],sn=[];for(let e=0;e<=6;e++){let t=e/6,n=1.25+t*2.15,r=.04+(1-t)**1.6*.62;for(let e=0;e<=40;e++){let i=e/40,a=i*Math.PI*2;an.push(Math.cos(a)*n,r,Math.sin(a)*n),on.push(i,t)}}for(let e=0;e<6;e++)for(let t=0;t<40;t++){let n=e*41+t,r=n+1,i=(e+1)*41+t,a=i+1;sn.push(n,i,r,r,i,a)}let Y=new t.BufferGeometry;Y.setAttribute(`position`,new t.Float32BufferAttribute(an,3)),Y.setAttribute(`uv`,new t.Float32BufferAttribute(on,2)),Y.setIndex(sn),this._disposables.push(Y);let cn=new t.ShaderMaterial({uniforms:{...this.uniforms},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,vertexShader:`
        uniform float uTime;
        uniform float uGrow;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 pos = position;
          float ang = uTime * 1.75;
          float c = cos(ang), s = sin(ang);
          pos.xz = vec2(pos.x * c - pos.z * s, pos.x * s + pos.z * c);
          float g = smoothstep(0.05, 0.85, uGrow);
          pos.xz *= mix(0.35, 1.0, g);
          pos.y *= mix(0.20, 1.0, g);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uIntensity;
        uniform float uDissolve;
        varying vec2 vUv;
        ${e}
        void main() {
          float n = fbmPeriodic(vec2(vUv.x * 5.0 + vUv.y * 4.5 - uTime * 2.4, vUv.y * 4.0 + uTime * 1.8), 5.0);
          float arcs = sin((vUv.x * 3.0 + vUv.y * 2.8 - uTime * 1.4) * 6.28318 + n * 3.2) * 0.5 + 0.5;
          float radial = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
          float shear = pow(arcs, 2.0) * radial * (0.55 + 0.65 * n);
          float cut = 0.08 + uDissolve * 0.55;
          float a = smoothstep(cut, cut + 0.34, shear);
          if (a < 0.02) discard;

          vec3 darkWine = vec3(0.18, 0.015, 0.06);
          vec3 crimEdge = vec3(0.88, 0.08, 0.24);
          vec3 col = mix(darkWine, crimEdge, smoothstep(0.34, 0.72, shear) * uIntensity);
          gl_FragColor = vec4(col, a * 0.52 * (1.0 - uDissolve * 0.65));
        }
      `}),ln=new t.Mesh(Y,cn);ln.renderOrder=21,this.group.add(ln),this._materials.push(cn);let un=[],dn=[],er=[];for(let e=0;e<=14;e++){let t=e/14;un.push(t,-1,0,t,1,0),dn.push(t,0,t,1)}for(let e=0;e<14;e++){let t=e*2;er.push(t,t+2,t+1,t+1,t+2,t+3)}let X=new t.BufferGeometry;X.setAttribute(`position`,new t.Float32BufferAttribute(un,3)),X.setAttribute(`uv`,new t.Float32BufferAttribute(dn,2)),X.setIndex(er);let Z=new Float32Array(176),Q=new Float32Array(176);for(let e=0;e<44;e++){let t=e*23.71+7.13,n=e*4;Z[n]=t,Z[n+1]=6.5+this._rand(t+1)*8.5,Z[n+2]=e%3,Z[n+3]=e%5==0?2:e%2==0?0:1,Q[n]=this._rand(t+2),Q[n+1]=.72+this._rand(t+3)*.75,Q[n+2]=.032+this._rand(t+4)*.028,Q[n+3]=this._rand(t+5)}X.setAttribute(`aBoltP1`,new t.InstancedBufferAttribute(Z,4)),X.setAttribute(`aBoltP2`,new t.InstancedBufferAttribute(Q,4));let tr=new t.ShaderMaterial({uniforms:{...this.uniforms},transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,vertexShader:`
        attribute vec4 aBoltP1;
        attribute vec4 aBoltP2;
        uniform float uTime;
        uniform float uGrow;
        uniform float uDissolve;
        uniform float uBoltFreq;
        varying vec2 vUv;
        varying float vFlash;
        varying float vHue;

        float h11(float p) {
          p = fract(p * 0.1031);
          p *= p + 33.33;
          p *= p + p;
          return fract(p);
        }

        float funnelRad(float v) {
          float vc = clamp(v, 0.0, 1.0);
          float stem = pow(max(vc, 0.0001), 1.75) * 1.38;
          float midW = sin(pow(max(vc, 0.0001), 1.15) * 3.1415926) * 0.24;
          float flare = pow(max(0.0001, max(0.0, (vc - 0.42) / 0.58)), 1.40) * 0.68;
          return max(0.36, 0.42 + stem + midW + flare);
        }

        vec3 evalBoltPoint(float t, float cell, vec4 p1, vec4 p2) {
          float seed = p1.x;
          float band = p1.z;
          float style = p1.w;
          float hBias = p2.x;
          float lenS = p2.y;

          float r1 = h11(cell * 19.7 + seed * 3.1);
          float r2 = h11(cell * 37.3 + seed * 7.7);
          float r3 = h11(cell * 53.9 + seed * 11.3);
          float r4 = h11(cell * 71.1 + seed * 15.7);

          float az0 = r1 * 6.2831853 + uTime * (0.45 + band * 0.18);
          float vCenter = mix(0.08, 0.94, fract(hBias + r2 * 0.85));
          float vSpan = (style > 1.5) ? (0.06 + r3 * 0.10) : ((0.20 + r3 * 0.28) * lenS);
          float vStart = clamp(vCenter - vSpan * 0.5, 0.01, 0.92);
          float vEnd = clamp(vStart + vSpan, 0.08, 1.06);

          float v = mix(vStart, vEnd, t);
          float y = 0.06 + v * 4.65;

          float turnSpan = (style > 1.5)
            ? ((r4 > 0.5 ? 1.0 : -1.0) * (0.55 + r3 * 0.65))
            : ((r4 > 0.5 ? 1.0 : -1.0) * (0.14 + r3 * 0.34));
          float az = az0 + t * turnSpan;

          float baseMult = (band < 0.5) ? 1.24 : ((band < 1.5) ? 1.58 : 2.02);
          float rad = funnelRad(v) * (baseMult + r4 * 0.34) + (band > 1.5 ? 0.22 : 0.08);
          // Slight outward bow at mid-arc so peripheral bolts arch gracefully around the wind
          rad += sin(t * 3.1415926) * (0.14 + r2 * 0.22);

          float sx = sin(clamp(v, 0.0, 1.0) * 3.1415926 * 1.28 + 0.15) * 0.34 * clamp(v, 0.0, 1.0)
                   - 0.12 * sin(clamp(v, 0.0, 1.0) * 3.1415926);
          float sz = cos(clamp(v, 0.0, 1.0) * 3.1415926 * 1.10 - 0.25) * 0.16 * clamp(v, 0.0, 1.0);

          vec3 pos = vec3(sx + cos(az) * rad, y, sz + sin(az) * rad);

          // Piecewise-linear jagged electric zig-zag kinks (authentic branching bolt silhouette!)
          float segF = t * 6.0;
          float segI = floor(segF);
          float segFrac = fract(segF);
          float env = sin(t * 3.1415926);

          float k0x = h11(cell * 13.1 + seed * 2.3 + segI * 17.7) - 0.5;
          float k1x = h11(cell * 13.1 + seed * 2.3 + (segI + 1.0) * 17.7) - 0.5;
          float k0y = h11(cell * 29.3 + seed * 5.9 + segI * 23.1) - 0.5;
          float k1y = h11(cell * 29.3 + seed * 5.9 + (segI + 1.0) * 23.1) - 0.5;
          float k0z = h11(cell * 43.7 + seed * 8.3 + segI * 31.3) - 0.5;
          float k1z = h11(cell * 43.7 + seed * 8.3 + (segI + 1.0) * 31.3) - 0.5;

          vec3 kink = vec3(mix(k0x, k1x, segFrac), mix(k0y, k1y, segFrac) * 0.72, mix(k0z, k1z, segFrac));
          // High-frequency micro-crackle
          float micro = (h11(cell * 7.3 + floor(t * 14.0) * 41.1 + seed) - 0.5) * 0.16;
          pos += (kink * 0.62 + vec3(cos(az), 0.35, sin(az)) * micro) * env;

          float hNorm = clamp(pos.y / 4.65, 0.0, 1.0);
          pos.y *= mix(0.08, 1.0, smoothstep(0.0, 1.0, uGrow));
          float rs = mix(0.28, 1.0, smoothstep(0.0, 0.85, uGrow));
          pos.x *= rs; pos.z *= rs;
          pos.x += sin(uTime * 2.4 + hNorm * 3.8) * 0.06 * hNorm;
          pos.z += cos(uTime * 2.0 + hNorm * 3.4) * 0.05 * hNorm;
          return pos;
        }

        void main() {
          vUv = uv;
          vHue = aBoltP2.w;

          float seed = aBoltP1.x;
          float freq = aBoltP1.y;
          float phase = uTime * freq * uBoltFreq + seed * 1.93;
          float cell = floor(phase);
          float lt = fract(phase);

          // Staggered double-flicker electric strobe (~65% active bursts -> constant crackling!)
          float fireMask = step(0.35, h11(cell * 17.3 + seed * 5.7));
          float f1 = smoothstep(0.0, 0.04, lt) * (1.0 - smoothstep(0.11, 0.36, lt));
          float f2 = smoothstep(0.32, 0.36, lt) * (1.0 - smoothstep(0.44, 0.72, lt)) * 0.88;
          float flash = fireMask * max(f1, f2) * (1.0 - smoothstep(0.05, 0.48, uDissolve));
          vFlash = flash;

          if (flash < 0.015) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }

          float t = position.x;
          float sideSign = position.y;
          vec3 pCurr = evalBoltPoint(t, cell, aBoltP1, aBoltP2);
          vec3 pNext = evalBoltPoint(min(1.0, t + 0.05), cell, aBoltP1, aBoltP2);
          vec3 pPrev = evalBoltPoint(max(0.0, t - 0.05), cell, aBoltP1, aBoltP2);
          vec3 tangent = normalize(pNext - pPrev + vec3(0.0001, 0.0001, 0.0));

          vec4 worldCenter = modelMatrix * vec4(pCurr, 1.0);
          vec3 viewDir = normalize(cameraPosition - worldCenter.xyz);
          vec3 right = normalize(cross(tangent, viewDir) + vec3(0.0001, 0.0, 0.0001));

          float tipTaper = smoothstep(0.0, 0.16, t) * smoothstep(1.0, 0.84, t);
          float halfW = aBoltP2.z * (0.28 + 0.72 * tipTaper) * (0.85 + 0.35 * flash);
          vec3 finalPos = pCurr + right * (sideSign * halfW);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(finalPos, 1.0);
        }
      `,fragmentShader:`
        uniform float uIntensity;
        varying vec2 vUv;
        varying float vFlash;
        varying float vHue;
        void main() {
          if (vFlash < 0.015) discard;
          float tip = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
          float crossDist = abs(vUv.y * 2.0 - 1.0);
          float halo = exp(-crossDist * crossDist * 3.8);
          float core = exp(-crossDist * crossDist * 28.0);
          float alpha = halo * tip * vFlash * uIntensity * 0.92;
          if (alpha < 0.02) discard;

          vec3 cobalt = vec3(0.08, 0.38, 1.00);
          vec3 violetBlue = vec3(0.32, 0.34, 1.00);
          vec3 electricCyan = vec3(0.38, 0.84, 1.00);
          vec3 whiteHot = vec3(0.97, 0.99, 1.00);

          vec3 outerCol = mix(cobalt, violetBlue, vHue * 0.65);
          vec3 col = mix(outerCol, electricCyan, smoothstep(0.28, 0.72, halo));
          col = mix(col, whiteHot, core * 0.94);
          gl_FragColor = vec4(col * alpha * 1.28, clamp(alpha, 0.0, 1.0));
        }
      `});this._ambientBoltMesh=new t.InstancedMesh(X,tr,44),this._ambientBoltMesh.instanceMatrix.setUsage(t.StaticDrawUsage),this._ambientBoltMesh.frustumCulled=!1,this._ambientBoltMesh.renderOrder=47,this._totalAmbientBolts=44;let nr=new t.Matrix4;for(let e=0;e<44;e++)this._ambientBoltMesh.setMatrixAt(e,nr);this._ambientBoltMesh.instanceMatrix.needsUpdate=!0,this.group.add(this._ambientBoltMesh),this._disposables.push(X),this._materials.push(tr);let rr=new t.PlaneGeometry(1,1),$=new Float32Array(104);for(let e=0;e<26;e++){let t=e*31.17+19.4,n=e*4;$[n]=t,$[n+1]=7.5+this._rand(t+1)*8.5,$[n+2]=1.28+this._rand(t+2)*.95,$[n+3]=.24+this._rand(t+3)*.3}rr.setAttribute(`aFlashP1`,new t.InstancedBufferAttribute($,4));let ir=new t.ShaderMaterial({uniforms:{...this.uniforms},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,vertexShader:`
        attribute vec4 aFlashP1;
        uniform float uTime;
        uniform float uGrow;
        uniform float uDissolve;
        uniform float uBoltFreq;
        varying vec2 vUv;
        varying float vFlash;
        varying float vSeed;

        float h11(float p) {
          p = fract(p * 0.1031);
          p *= p + 33.33;
          p *= p + p;
          return fract(p);
        }

        float funnelRad(float v) {
          float vc = clamp(v, 0.0, 1.0);
          float stem = pow(max(vc, 0.0001), 1.75) * 1.38;
          float midW = sin(pow(max(vc, 0.0001), 1.15) * 3.1415926) * 0.24;
          float flare = pow(max(0.0001, max(0.0, (vc - 0.42) / 0.58)), 1.40) * 0.68;
          return max(0.36, 0.42 + stem + midW + flare);
        }

        void main() {
          vUv = uv;
          float seed = aFlashP1.x;
          float freq = aFlashP1.y;
          float phase = uTime * freq * uBoltFreq + seed * 2.13;
          float cell = floor(phase);
          float lt = fract(phase);
          vSeed = seed + cell * 0.37;

          float isLit = step(0.45, h11(cell * 23.1 + seed * 4.3));
          float burst = smoothstep(0.0, 0.05, lt) * (1.0 - smoothstep(0.10, 0.42, lt));
          float flash = isLit * burst * (1.0 - smoothstep(0.05, 0.45, uDissolve));
          vFlash = flash;

          if (flash < 0.02) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }

          float az = h11(cell * 41.3 + seed * 9.7) * 6.2831853 + uTime * 0.5;
          float v = 0.05 + h11(cell * 17.9 + seed * 6.1) * 0.92;
          float rad = funnelRad(v) * aFlashP1.z + 0.12;
          float y = (0.12 + v * 4.55) * mix(0.10, 1.0, smoothstep(0.0, 1.0, uGrow));
          float rs = mix(0.30, 1.0, smoothstep(0.0, 0.85, uGrow));

          vec3 center = vec3(cos(az) * rad * rs, y, sin(az) * rad * rs);
          float sz = aFlashP1.w * (0.65 + 0.55 * flash);
          vec4 mvCenter = modelViewMatrix * vec4(center, 1.0);
          mvCenter.xy += position.xy * sz;
          gl_Position = projectionMatrix * mvCenter;
        }
      `,fragmentShader:`
        uniform float uIntensity;
        varying vec2 vUv;
        varying float vFlash;
        varying float vSeed;
        void main() {
          if (vFlash < 0.02) discard;
          vec2 p = vUv * 2.0 - 1.0;
          float d2 = dot(p, p);
          if (d2 > 1.0) discard;
          float d = sqrt(d2);
          float core = exp(-d * d * 18.0);
          float glow = exp(-d * d * 4.2) * 0.55;
          // Crisp 4-point electric ionization cross-spark
          float ang = atan(p.y, p.x) + vSeed;
          float rays = pow(max(0.0, abs(cos(ang * 2.0))), 10.0) * exp(-d * 3.8) * 0.65;
          float alpha = (core + glow + rays) * vFlash * uIntensity * 0.82;
          if (alpha < 0.02) discard;

          vec3 col = mix(vec3(0.12, 0.52, 1.00), vec3(0.48, 0.88, 1.00), clamp(glow * 1.4, 0.0, 1.0));
          col = mix(col, vec3(0.97, 0.99, 1.00), clamp(core + rays * 0.6, 0.0, 1.0));
          gl_FragColor = vec4(col * alpha * 1.15, clamp(alpha, 0.0, 1.0));
        }
      `});this._flashNodeMesh=new t.InstancedMesh(rr,ir,26),this._flashNodeMesh.instanceMatrix.setUsage(t.StaticDrawUsage),this._flashNodeMesh.frustumCulled=!1,this._flashNodeMesh.renderOrder=48,this._totalFlashNodes=26;for(let e=0;e<26;e++)this._flashNodeMesh.setMatrixAt(e,nr);this._flashNodeMesh.instanceMatrix.needsUpdate=!0,this.group.add(this._flashNodeMesh),this._disposables.push(rr),this._materials.push(ir)}setProgress(e){let t=this.loop?(e%1+1)%1:Math.max(0,Math.min(1,e));this.time=t*this.duration;let n=1,r=1,i=0;if(t<.06){let e=t/.06;n=e**1.45,r=Math.min(1,.25+e*.95),i=(1-e)*.22}else if(t>.94){let e=(t-.94)/.06;n=1+e*.05,i=e**.78,r=Math.max(0,1-e**1.45)}this.group.visible=r>.002,this.uniforms.uTime.value=this.time,this.uniforms.uProgress.value=t,this.uniforms.uGrow.value=n,this.uniforms.uIntensity.value=r*this.intensityScale,this.uniforms.uDissolve.value=i}update(e){if(!this.loop&&this._completed)return;let t=(this.time+e)/this.duration;!this.loop&&t>=1?(this._completed=!0,this.setProgress(1),this.onComplete&&this.onComplete()):this.setProgress(t)}reset(){this._completed=!1,this.setProgress(0)}getPhaseLabel(){let e=this.uniforms.uProgress.value;return e<.06?`點燃`:e>.94?`消散`:`巔峰`}dispose(){this._disposed||(this._disposed=!0,this.group.removeFromParent(),this.group.traverse(e=>{e.isInstancedMesh&&e.dispose()}),this.group.clear(),this._disposables.forEach(e=>e.dispose()),this._materials.forEach(e=>e.dispose()))}};let d=Object.freeze({duration:15,fade:.9,maxParticles:811}),f=`#d91644`;function p(e={}){return{color:function(e,t){return typeof e==`string`&&/^#[0-9a-f]{6}$/i.test(e)?e:t}(e.color,f),size:l(e.size,.25,2,1),density:l(e.density,.125,1,1),detail:l(e.detail,.25,2,1),speed:l(e.speed,.25,2,1)}}return e.LIGHTNING_FIRE_TORNADO=d,e.LightningFireTornadoVFX=u,e.createLightningFireTornadoEffect=function(e,n={}){let{duration:r,fade:i}=d,a={start:i,end:i},o=Object.freeze(p(n)),s=new u({duration:r,loop:!1,initialTime:0,scale:o.size,density:o.density,intensityScale:o.detail}),{group:c}=s;c.name=e.id;let l=0,m=!1;function h(){s.applyPalette(`inferno`),o.color.toLowerCase()!==f&&s.setColors({fireA:o.color})}h();function g(e){!m&&Number.isFinite(e)&&(l=t.MathUtils.clamp(e,0,r),s.setProgress(l/r),c.visible=l<r)}return{group:c,lifecycle:a,duration:r,seek:g,get settings(){return o},get elapsed(){return l},get phase(){return m||l>=r?`finished`:l<i?`starting`:l>=r-i?`ending`:`active`},get finished(){return m||l>=r},get particleCount(){return s._moteMesh.count+s._streakMesh.count+s._debrisMesh.count+s._ambientBoltMesh.count+s._flashNodeMesh.count},update(e){Number.isFinite(e)&&e>0&&l<r&&g(l+e*o.speed)},reset(){g(0)},setOptions(e={}){if(m)return;let t=p({...o,...e}),n=t.color!==o.color;o=Object.freeze(t),s.setParams({scale:o.size,density:o.density,intensityScale:o.detail}),n&&h(),g(l)},dispose(){m||(m=!0,c.visible=!1,s.dispose())}}},e.normalizeLightningFireTornadoOptions=p,e})({},e);t.LIGHTNING_FIRE_TORNADO;var n=t.LightningFireTornadoVFX,r=t.createLightningFireTornadoEffect;t.normalizeLightningFireTornadoOptions;var i={color:`#d91644`,size:1,density:1,detail:1,speed:1};function a(e={}){return r({id:`lightning-fire-tornado`},{...i,...e})}export{n as LightningFireTornadoVFX,a as default,i as defaultOptions};