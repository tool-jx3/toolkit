import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);function l(e,t,n,r){return typeof e==`number`&&Number.isFinite(e)?Math.min(n,Math.max(t,e)):r}function u(e,t){return typeof e==`string`&&/^#[0-9a-f]{6}$/i.test(e)?e:t}let d=Object.freeze({duration:10,start:.56,end:1.26,finale:8.74,color:`#ffca28`,seed:91211}),f={uniforms:{tDiffuse:{value:null},uCenter:{value:new t.Vector2(.5,.5)},uAspect:{value:16/9},uHorizonRadius:{value:.075},uWarpRadius:{value:2.65},uTime:{value:0},uWarpStrength:{value:.95},uChromaticStrength:{value:.45},uOverdrive:{value:0},uIgnite:{value:1},uPinch:{value:0},uShockWave:{value:0},uShockRadius:{value:0},uColorCyan:{value:new t.Color(`#00e5ff`)},uColorMagenta:{value:new t.Color(`#ff0099`)},uColorGold:{value:new t.Color(`#ffca28`)}},vertexShader:`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,fragmentShader:`
    uniform sampler2D tDiffuse;
    uniform vec2 uCenter;
    uniform float uAspect;
    uniform float uHorizonRadius;
    uniform float uWarpRadius;
    uniform float uTime;
    uniform float uWarpStrength;
    uniform float uChromaticStrength;
    uniform float uOverdrive;
    uniform float uIgnite;
    uniform float uPinch;
    uniform float uShockWave;
    uniform float uShockRadius;
    uniform vec3 uColorCyan;
    uniform vec3 uColorMagenta;
    uniform vec3 uColorGold;
    varying vec2 vUv;

    void main() {
      vec2 delta = vUv - uCenter;
      vec2 aspectDelta = vec2(delta.x * uAspect, delta.y);
      float dist = length(aspectDelta);
      float R = max(uHorizonRadius, 0.022);
      float wellMaxR = R * max(uWarpRadius, 1.25);
      float shockOuterR = max(wellMaxR, R * (uShockRadius + 1.15));

      bool hasWell = ((uIgnite > 0.001 && dist > R * 0.92) || (uPinch > 0.001 && dist > R * 0.16)) && dist < wellMaxR;
      bool hasShock = uShockWave > 0.002 && dist < shockOuterR && dist > R * 0.18;

      if (uWarpStrength <= 0.001 || (!hasWell && !hasShock)) {
        gl_FragColor = texture2D(tDiffuse, vUv);
        return;
      }

      vec2 dir = dist > 1e-5 ? (aspectDelta / dist) : vec2(1.0, 0.0);
      vec2 warpedAspect = aspectDelta;
      float dispMask = 0.0;
      float rimGlint = 0.0;

      // 1. Steady + Collapse Gravitational Well (Einstein radial bend + Kerr frame dragging)
      if (hasWell) {
        float innerEnv = smoothstep(R * 0.96, R * 1.28, dist);
        float outerEnv = 1.0 - smoothstep(R * 1.32, wellMaxR, dist);
        float localMask = innerEnv * outerEnv * outerEnv * uIgnite;
        float normR = clamp((dist - R) / max(wellMaxR - R, 0.01), 0.0, 1.0);

        float pull = uWarpStrength * (1.0 + 0.52 * uOverdrive) * 0.088 * pow(1.0 - normR, 1.55) * localMask;
        float swirlAng = uWarpStrength * (0.14 + 0.12 * uOverdrive) * pow(1.0 - normR, 1.75) * localMask;
        float cs = cos(swirlAng);
        float sn = sin(swirlAng);
        vec2 twisted = vec2(
          aspectDelta.x * cs - aspectDelta.y * sn,
          aspectDelta.x * sn + aspectDelta.y * cs
        );

        // Act 1A inward vacuum compression pinch
        float pinchEnv = smoothstep(R * 0.18, R * 0.95, dist) * (1.0 - smoothstep(R * 0.95, wellMaxR * 0.95, dist));
        float pinchPull = -uPinch * uWarpStrength * 0.075 * pinchEnv;

        warpedAspect = twisted + dir * (pull + pinchPull);
        dispMask = max(dispMask, localMask * (1.0 + 0.65 * uOverdrive) + pinchEnv * uPinch * 0.85);
      }

      // 2. Dynamic Expanding Relativistic Shockwave Ripple (Act 1B rupture, tidal pulses, Act 4 supernova)
      if (hasShock) {
        float sRad = R * uShockRadius;
        float bandW = max(R * 0.78, 0.052);
        float dShock = (dist - sRad) / bandW;
        float ring = exp(-dShock * dShock * 1.45) * uShockWave;
        float wavePush = ring * uWarpStrength * 0.048;
        warpedAspect += dir * wavePush;
        dispMask = max(dispMask, ring * 1.85);
        rimGlint = ring;
      }

      vec2 baseUv = uCenter + vec2(warpedAspect.x / uAspect, warpedAspect.y);
      float caMag = uChromaticStrength * 0.0052 * dispMask;
      vec2 caOff = vec2(dir.x / uAspect, dir.y) * caMag;

      float rCh = texture2D(tDiffuse, clamp(baseUv + caOff, 0.001, 0.999)).r;
      float gCh = texture2D(tDiffuse, clamp(baseUv, 0.001, 0.999)).g;
      float bCh = texture2D(tDiffuse, clamp(baseUv - caOff, 0.001, 0.999)).b;
      vec3 col = vec3(rCh, gCh, bCh);

      if (rimGlint > 0.004) {
        float angle = atan(aspectDelta.y, aspectDelta.x);
        vec3 prism = mix(uColorCyan, uColorMagenta, 0.5 + 0.5 * sin(angle * 3.0 + uTime * 5.2));
        prism = mix(prism, uColorGold, 0.32 * (0.5 + 0.5 * cos(angle * 5.0 - uTime * 3.8)));
        col += prism * rimGlint * 0.24 * uWarpStrength;
      }

      gl_FragColor = vec4(col, 1.0);
    }
  `};var p=class e{constructor(n={}){this.group=new t.Group,this.group.name=`RainbowBlackHoleVFX`,this.duration=n.duration??10,this.time=3.5,this.quality=n.quality??`high`,this.params={speed:n.speed??1,tiltDeg:n.tiltDeg??32,coreScale:n.coreScale??1,jetIntensity:n.jetIntensity??1,ribbonIntensity:n.ribbonIntensity??1.1,splashIntensity:n.splashIntensity??1.1,flareIntensity:n.flareIntensity??1.2,finaleIntensity:n.finaleIntensity??1,warpStrength:n.warpStrength??.95,warpRadius:n.warpRadius??2.25,chromaticStrength:n.chromaticStrength??.45,colors:{gold:new t.Color(n.colors?.gold??`#ffca28`),magenta:new t.Color(n.colors?.magenta??`#ff0099`),cyan:new t.Color(n.colors?.cyan??`#00e5ff`),lime:new t.Color(n.colors?.lime??`#a2ff00`),violet:new t.Color(n.colors?.violet??`#5c12ff`),orange:new t.Color(n.colors?.orange??`#ff5500`)}},this._disposables=[],this._shaderMaterials=[],this._tmpVec3=new t.Vector3,this._tmpVec3B=new t.Vector3,this._tmpScale=new t.Vector3(1,1,1),this._tmpCamDir=new t.Vector3,this._tmpLocalCam=new t.Vector3,this._tmpQuat=new t.Quaternion,this._tmpInvQuat=new t.Quaternion,this._tmpTiltedInvQuat=new t.Quaternion,this._lastEinsteinAzimuth=0,this._brushTex=e._acquireSharedBrushTexture(),this.tiltedGroup=new t.Group,this.tiltedGroup.rotation.order=`ZYX`,this.tiltedGroup.rotation.x=.27,this.tiltedGroup.rotation.z=t.MathUtils.degToRad(this.params.tiltDeg),this.group.add(this.tiltedGroup),this.einsteinGroup=new t.Group,this.tiltedGroup.add(this.einsteinGroup),this.coreGroup=new t.Group,this.group.add(this.coreGroup),this._buildEventHorizonCore(),this._buildVoidAbsorptionAura(),this._buildPhotonRingAndGlow(),this._buildHorizonProminences(),this._buildPrimary3DAccretionDisk(),this._buildRelativisticEinsteinArches(),this._buildPolarJetCores(),this._buildPolarJetHelices(),this._buildPolarJetMachRings(),this._buildInwardTidalRibbons(),this._buildSpacetimeCracks(),this._buildPrismaticCrystalShards(),this._buildInfallingFilaments(),this._buildInstantWhiteHotFlash(),this._buildRotatingBrokenArcs(),this._buildRainbowPrismFan(),this._buildJewelStarFlares(),this._buildSingularityRiftAndNova(),this._buildSupernovaStardust()}_track(e){return this._disposables.push(e),e}_regMat(e){return this._track(e),e.uniforms&&this._shaderMaterials.push(e),e}static _acquireSharedBrushTexture(){return e._sharedBrushTex||(e._sharedBrushTex=e._createPainterlyNoiseTexture(256,256),e._sharedBrushRefCount=0),e._sharedBrushRefCount++,e._sharedBrushTex}static _releaseSharedBrushTexture(){e._sharedBrushRefCount>0&&(e._sharedBrushRefCount--,e._sharedBrushRefCount===0&&e._sharedBrushTex&&(e._sharedBrushTex.dispose(),e._sharedBrushTex=null))}static _createPainterlyNoiseTexture(e,n){let r=new Uint8Array(e*n*4),i=(e,t,n,r,i)=>{let a=(e%n+n)%n,o=(t%r+r)%r,s=Math.imul(a,374761393)+Math.imul(o,668265263)+Math.imul(i,0x55fdc781);return s=(s^s>>>13)>>>0,(((s=Math.imul(s,0x4bf19f61)>>>0)^s>>>16)>>>0)*23283064365386963e-26},a=(e,t,n,r,a)=>{let o=e*n,s=t*r,c=o|0,l=s|0,u=o-c,d=s-l,f=u*u*(3-2*u),p=d*d*(3-2*d),m=i(c,l,n,r,a),h=i(c+1,l,n,r,a),g=i(c,l+1,n,r,a),_=i(c+1,l+1,n,r,a);return(m*(1-f)+h*f)*(1-p)+(g*(1-f)+_*f)*p},o=(e,t,n,r,i)=>{let o=0,s=.52,c=1;for(let l=0;l<4;l++)o+=s*a(e,t,n*c,r*c,i+l*17),c<<=1,s*=.5;return o};for(let t=0;t<n;t++){let i=t/n;for(let n=0;n<e;n++){let a=n/e,s=o(a,i,4,24,13),c=o(a,i,10,40,79),l=o(a,i,8,8,194),u=(1-Math.abs(o(a,i,6,18,311)*2-1))**1.55,d=(t*e+n)*4;r[d]=s>=1?255:s<=0?0:s*255|0,r[d+1]=c>=1?255:c<=0?0:c*255|0,r[d+2]=l>=1?255:l<=0?0:l*255|0,r[d+3]=u>=1?255:u<=0?0:u*255|0}}let s=new t.DataTexture(r,e,n,t.RGBAFormat);return s.wrapS=t.RepeatWrapping,s.wrapT=t.RepeatWrapping,s.minFilter=t.LinearMipmapLinearFilter,s.magFilter=t.LinearFilter,s.generateMipmaps=!0,s.needsUpdate=!0,s}_buildEventHorizonCore(){let e=this._track(new t.SphereGeometry(1.36,44,30)),n=this._regMat(new t.ShaderMaterial({side:t.FrontSide,depthWrite:!0,depthTest:!0,uniforms:{uOverdrive:{value:0},uColViolet:{value:this.params.colors.violet},uColGold:{value:this.params.colors.gold}},vertexShader:`
        varying vec3 vViewNormal;
        varying vec3 vViewPos;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          vViewNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mv;
        }
      `,fragmentShader:`
        uniform float uOverdrive;
        uniform vec3 uColViolet;
        uniform vec3 uColGold;
        varying vec3 vViewNormal;
        varying vec3 vViewPos;
        void main() {
          float ndv = clamp(dot(normalize(vViewNormal), normalize(vViewPos)), 0.0, 1.0);
          float rim = pow(1.0 - ndv, 7.5);
          // Pitch-black center with razor gravitational horizon edge sheen
          vec3 edgeCol = mix(uColViolet * 0.25, uColGold * 0.55, smoothstep(0.55, 0.98, rim));
          gl_FragColor = vec4(edgeCol * rim * (0.35 + 0.55 * uOverdrive), 1.0);
        }
      `}));this.coreMesh=new t.Mesh(e,n),this.coreMesh.renderOrder=10,this.coreGroup.add(this.coreMesh)}_buildVoidAbsorptionAura(){let e=this._track(new t.PlaneGeometry(13,13,1,1)),n=this._regMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,blending:t.NormalBlending,side:t.DoubleSide,uniforms:{uTime:{value:0},uIgnite:{value:1},uCollapse:{value:0},uPulse:{value:0},uBrush:{value:this._brushTex},uColViolet:{value:this.params.colors.violet}},vertexShader:`
        varying vec2 vLocal;
        void main() {
          vLocal = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uIgnite;
        uniform float uCollapse;
        uniform float uPulse;
        uniform sampler2D uBrush;
        uniform vec3 uColViolet;
        varying vec2 vLocal;
        void main() {
          float r = length(vLocal);
          if (r > 6.4 || uIgnite < 0.01) discard;
          float ang = atan(vLocal.y, vLocal.x);
          float u = fract(ang / 6.2831853 + 0.5);
          float logR = log(max(r, 0.4));
          float swirl = texture2D(uBrush, vec2(fract(u * 2.0 + logR * 0.45 - uTime * 0.42), fract(r * 0.14 + uTime * 0.25))).r;
          float outerR = (5.4 + 0.65 * swirl + 0.45 * uPulse) * (1.0 - 0.55 * uCollapse);
          float halo = (1.0 - smoothstep(1.36, outerR, r)) * smoothstep(1.05, 1.42, r);
          float tendril = smoothstep(0.28, 0.85, swirl) * (1.0 - smoothstep(2.2, outerR, r));
          float alpha = clamp((halo * 0.72 + tendril * 0.28) * uIgnite * (1.0 - smoothstep(0.75, 0.99, uCollapse)), 0.0, 0.82);
          if (alpha < 0.01) discard;
          vec3 voidCol = mix(vec3(0.010, 0.003, 0.028), uColViolet * 0.08, smoothstep(1.6, 4.4, r));
          gl_FragColor = vec4(voidCol, alpha);
        }
      `}));this.voidAuraMesh=new t.Mesh(e,n),this.voidAuraMesh.renderOrder=4,this.coreGroup.add(this.voidAuraMesh)}_buildPhotonRingAndGlow(){let e=this._track(new t.PlaneGeometry(11.6,11.6,1,1)),n=this._regMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uTime:{value:0},uIgnite:{value:1},uOverdrive:{value:0},uPulse:{value:0},uFlareIntensity:{value:this.params.flareIntensity},uBrush:{value:this._brushTex},uColGold:{value:this.params.colors.gold},uColOrange:{value:this.params.colors.orange},uColMagenta:{value:this.params.colors.magenta},uColCyan:{value:this.params.colors.cyan}},vertexShader:`
        varying vec2 vLocal;
        void main() {
          vLocal = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uIgnite;
        uniform float uOverdrive;
        uniform float uPulse;
        uniform float uFlareIntensity;
        uniform sampler2D uBrush;
        uniform vec3 uColGold;
        uniform vec3 uColOrange;
        uniform vec3 uColMagenta;
        uniform vec3 uColCyan;
        varying vec2 vLocal;
        void main() {
          float r = length(vLocal);
          if (r < 1.30 || r > 5.75 || uIgnite < 0.01) discard;
          float ang = atan(vLocal.y, vLocal.x);
          float u = fract(ang / 6.2831853 + 0.5);

          // Kerr Doppler relativistic beaming: brighter on approaching lower-left quadrant
          float doppler = 0.86 + 0.34 * cos(ang + 2.35);
          float shimmer = 0.88 + 0.16 * sin(ang * 3.0 + uTime * 7.2) + 0.10 * cos(ang * 7.0 - uTime * 11.4);
          float nSoft = texture2D(uBrush, vec2(fract(u * 2.0 - uTime * 0.45), clamp((r - 1.36) * 0.22, 0.0, 1.0))).b;

          float innerCut = smoothstep(1.315, 1.365, r);
          float outerCut = 1.0 - smoothstep(4.2, 5.72, r);
          float dr = max(r - 1.385, 0.0);

          // Tier 1: Razor incandescent white-hot event-horizon photon hairline
          float hairline = exp(-pow((r - 1.395) / 0.032, 2.0)) * 1.55 * shimmer;
          // Tier 2: Warm-gold inner molten corona
          float tightGlow = exp(-dr * 3.6) * (0.78 + 0.22 * nSoft) * innerCut;
          // Tier 3: Level-2 calibrated wide smooth outer prismatic bloom
          float midGlow = exp(-dr * 1.38) * 0.38 * innerCut;
          float wideGlow = exp(-dr * 0.62) * 0.165 * innerCut * outerCut;

          vec3 whiteHot = vec3(1.0, 0.97, 0.89);
          vec3 warmMid = mix(uColGold, uColOrange, smoothstep(0.08, 0.82, dr));
          vec3 prismOuter = mix(uColMagenta, uColCyan, 0.5 + 0.5 * sin(ang * 2.0 - uTime * 1.4 + dr * 0.65));
          prismOuter = mix(warmMid, prismOuter, smoothstep(0.40, 2.10, dr));

          vec3 col = whiteHot * hairline
                   + mix(whiteHot, warmMid, 0.50) * tightGlow
                   + prismOuter * (midGlow + wideGlow);

          float energy = doppler * (1.0 + 0.38 * uOverdrive + 0.42 * uPulse) * clamp(uFlareIntensity * 0.90, 0.0, 2.0) * uIgnite;
          float alpha = clamp((hairline + tightGlow + midGlow + wideGlow) * energy, 0.0, 1.0);
          if (alpha < 0.008) discard;
          gl_FragColor = vec4(col * energy, alpha);
        }
      `}));this.photonRing=new t.Mesh(e,n),this.photonRing.renderOrder=12,this.coreGroup.add(this.photonRing)}_buildHorizonProminences(){let e=this._track(new t.RingGeometry(1.34,2.75,72,1)),n=this._regMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uTime:{value:0},uPhaseTime:{value:0},uIgniteHalo:{value:1},uOverdrive:{value:0},uCollapse:{value:0},uPulse:{value:0},uBrush:{value:this._brushTex},uColGold:{value:this.params.colors.gold},uColOrange:{value:this.params.colors.orange},uColMagenta:{value:this.params.colors.magenta},uColCyan:{value:this.params.colors.cyan}},vertexShader:`
        varying vec2 vLocal;
        void main() {
          vLocal = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uPhaseTime;
        uniform float uIgniteHalo;
        uniform float uOverdrive;
        uniform float uCollapse;
        uniform float uPulse;
        uniform sampler2D uBrush;
        uniform vec3 uColGold;
        uniform vec3 uColOrange;
        uniform vec3 uColMagenta;
        uniform vec3 uColCyan;
        varying vec2 vLocal;
        void main() {
          if (uIgniteHalo < 0.01) discard;
          float r = length(vLocal);
          float ang = atan(vLocal.y, vLocal.x);
          float u = fract(ang / 6.2831853 + 0.5);
          float dr = r - 1.36;
          if (dr < 0.0) discard;

          float pt = uPhaseTime;
          float swirl = dr * 0.42;
          float n1 = texture2D(uBrush, vec2(fract(u * 3.0 - pt * 0.92 + swirl), clamp(dr * 0.72, 0.0, 1.0))).r;
          float ridge = texture2D(uBrush, vec2(fract(u * 5.0 + pt * 1.25 - swirl * 1.4), clamp(dr * 0.95 - pt * 0.4, 0.0, 1.0))).a;

          float reach = (0.48 + 0.52 * ridge + 0.28 * sin(ang * 4.0 + pt * 5.0) * 0.5)
                      * (1.0 + 0.45 * uOverdrive + 0.35 * uPulse) * (1.0 - 0.62 * uCollapse);
          float t = clamp(dr / max(reach, 0.16), 0.0, 1.0);
          float tongue = smoothstep(0.32 + t * 0.48, 0.72 + t * 0.20, ridge * 0.68 + n1 * 0.52);
          float env = smoothstep(0.0, 0.08, dr) * (1.0 - smoothstep(0.55, 1.0, t));

          vec3 col = mix(vec3(1.0, 0.96, 0.78), uColGold * 1.15, smoothstep(0.05, 0.30, t));
          col = mix(col, uColOrange * 1.15, smoothstep(0.28, 0.58, t));
          col = mix(col, mix(uColMagenta, uColCyan, smoothstep(0.45, 0.92, ridge)), smoothstep(0.54, 0.92, t));

          float alpha = tongue * env * 0.88 * uIgniteHalo * (1.0 - smoothstep(0.84, 1.0, uCollapse));
          if (alpha < 0.015) discard;
          gl_FragColor = vec4(col * (1.05 + 0.45 * uOverdrive + 0.35 * uPulse + 0.30 * uCollapse), clamp(alpha, 0.0, 0.95));
        }
      `}));this.prominencesMesh=new t.Mesh(e,n),this.prominencesMesh.renderOrder=13,this.coreGroup.add(this.prominencesMesh)}_buildPrimary3DAccretionDisk(){let e=this.quality===`low`?60:96,n=[],r=[],i=[];for(let i=0;i<=28;i++){let a=i/28,o=1.54+a**1.16*5.41,s=-Math.exp(-a*5.2)*.06;for(let i=0;i<=e;i++){let c=i/e,l=c*Math.PI*2,u=(Math.sin(l*2+a*3.6)*.08+Math.cos(l*3-a*3)*.04)*t.MathUtils.smoothstep(a,.22,.72);n.push(Math.cos(l)*o,s+u,Math.sin(l)*o),r.push(c,a)}}let a=e+1;for(let t=0;t<28;t++)for(let n=0;n<e;n++){let e=t*a+n,r=e+1,o=e+a,s=o+1;i.push(e,o,r,r,o,s)}let o=this._track(new t.BufferGeometry);o.setAttribute(`position`,new t.Float32BufferAttribute(n,3)),o.setAttribute(`uv`,new t.Float32BufferAttribute(r,2)),o.setIndex(new t.BufferAttribute(new Uint16Array(i),1));let s=this._regMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,blending:t.NormalBlending,side:t.DoubleSide,uniforms:{uTime:{value:0},uPhaseTime:{value:0},uIgniteDisk:{value:1},uOverdrive:{value:0},uCollapse:{value:0},uPulse:{value:0},uRibbonIntensity:{value:this.params.ribbonIntensity},uBrush:{value:this._brushTex},uColGold:{value:this.params.colors.gold},uColOrange:{value:this.params.colors.orange},uColMagenta:{value:this.params.colors.magenta},uColViolet:{value:this.params.colors.violet},uColCyan:{value:this.params.colors.cyan},uColLime:{value:this.params.colors.lime}},vertexShader:`
        uniform float uTime;
        uniform float uCollapse;
        varying vec2 vUv;
        varying float vFrontness;
        void main() {
          vUv = uv;
          vec3 p = position;
          float shrink = 1.0 - 0.78 * uCollapse;
          p.xz *= shrink;
          p.y *= (1.0 - 0.55 * uCollapse);
          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          vec3 mvOrigin = (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          vFrontness = clamp((mvPos.z - mvOrigin.z) * 0.42, -1.0, 1.0);
          gl_Position = projectionMatrix * mvPos;
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uPhaseTime;
        uniform float uIgniteDisk;
        uniform float uOverdrive;
        uniform float uCollapse;
        uniform float uPulse;
        uniform float uRibbonIntensity;
        uniform sampler2D uBrush;
        uniform vec3 uColGold;
        uniform vec3 uColOrange;
        uniform vec3 uColMagenta;
        uniform vec3 uColViolet;
        uniform vec3 uColCyan;
        uniform vec3 uColLime;
        varying vec2 vUv;
        varying float vFrontness;

        void main() {
          if (uIgniteDisk < 0.01 || uCollapse > 0.995) discard;
          float v = vUv.y;
          float maxReach = mix(0.08, 1.0, smoothstep(0.0, 0.95, uIgniteDisk)) * (1.0 - 0.42 * uCollapse);
          if (v > maxReach) discard;

          // Monotonic integrated phase time: accelerates smoothly into collapse with zero jitter or reversal!
          float logV = log(v + 0.14);
          float pt = uPhaseTime;
          float inwardAdv = pt * 0.28;
          float sp1 = fract(vUv.x * 2.0 - logV * 0.62 - pt * 0.78);
          float sp2 = fract(vUv.x * 4.0 - logV * 1.05 - pt * 1.04);
          float sp3 = fract(vUv.x * 3.0 - logV * 0.82 - pt * 0.72);

          float f1 = texture2D(uBrush, vec2(sp1, fract(v * 1.25 + inwardAdv))).r;
          float f2 = texture2D(uBrush, vec2(sp2, fract(v * 1.95 + inwardAdv * 1.35))).g;
          float ridge = texture2D(uBrush, vec2(sp3, fract(v * 1.65 + inwardAdv * 1.1))).a;

          float arms = 0.56 + 0.44 * sin((vUv.x * 3.0 - logV * 0.85) * 6.2831853 - pt * 2.5);
          float plasmaField = f1 * 0.48 + f2 * 0.28 + ridge * 0.46;
          float cutout = smoothstep(0.20 + v * 0.38, 0.56 + v * 0.22, plasmaField);
          float innerCoreBand = smoothstep(0.02, 0.14, v) * (1.0 - smoothstep(0.14, 0.30, v));
          float innerFade = smoothstep(0.0, 0.18, v);
          float outerFade = 1.0 - smoothstep(maxReach * 0.44, maxReach, v);

          // Crisp temperature-ordered rainbow accretion spectrum
          vec3 whiteHot = vec3(1.0, 0.97, 0.85);
          vec3 col = mix(whiteHot, uColGold * 1.22, smoothstep(0.02, 0.16, v));
          col = mix(col, uColOrange * 1.18, smoothstep(0.14, 0.34, v));
          col = mix(col, uColMagenta * 1.18, smoothstep(0.32, 0.54, v));
          col = mix(col, uColViolet * 1.15, smoothstep(0.50, 0.72, v));
          col = mix(col, uColCyan * 1.24, smoothstep(0.66, 0.88, v));
          float limeTip = smoothstep(0.70, 0.96, v) * smoothstep(0.54, 0.84, ridge);
          col = mix(col, uColLime * 1.18, limeTip * 0.75);

          float hotVein = smoothstep(0.64, 0.86, ridge) * (1.0 - smoothstep(0.20, 0.72, v));
          col = mix(col, whiteHot, hotVein * 0.82);

          // Sculpted cosmic ink grooves for crisp anime material layering
          float inkSlit = smoothstep(0.70, 0.90, 1.0 - f2) * smoothstep(0.14, 0.32, v) * (1.0 - smoothstep(0.78, 0.96, v));
          col = mix(col, vec3(0.018, 0.006, 0.048), inkSlit * 0.88);

          float pulseWave = exp(-pow(fract(v - pt * 0.55) - 0.5, 2.0) * 18.0) * uPulse;
          float evapFront = smoothstep(maxReach - 0.22, maxReach, v) * uCollapse;
          col += whiteHot * (pulseWave * 0.58 + evapFront * 0.95 + uCollapse * 0.35);

          float doppler = 0.86 + 0.30 * sin(vUv.x * 6.2831853 + 0.9);
          float bridgeBoost = mix(0.86, 1.32, smoothstep(-0.15, 0.55, vFrontness));

          float ribNorm = uRibbonIntensity / 1.1;
          float alpha = innerFade * outerFade * max(cutout * (0.50 + 0.50 * arms), innerCoreBand * 0.96)
                      * uIgniteDisk * (1.0 - smoothstep(0.88, 1.0, uCollapse))
                      * clamp(ribNorm * 0.99, 0.0, 1.15);
          alpha *= (1.0 - inkSlit * 0.26);
          if (alpha < 0.02) discard;

          float ribLum = mix(0.45, 1.55, clamp(ribNorm * 0.5, 0.0, 1.0));
          float lum = doppler * bridgeBoost * (1.10 + 0.38 * uOverdrive + 0.32 * uPulse + 0.45 * uCollapse) * ribLum * (1.0 - inkSlit * 0.55);
          gl_FragColor = vec4(col * lum, clamp(alpha, 0.0, 0.97));
        }
      `}));this.accretionDisk=new t.Mesh(o,s),this.accretionDisk.renderOrder=16,this.tiltedGroup.add(this.accretionDisk)}_buildRelativisticEinsteinArches(){let e=(e,t,n,r)=>{let i=[],a=[],o=[],s=[];for(let s=0;s<=40;s++){let c=s/40,l=(c-.5)*Math.PI*1.18,u=Math.cos(l*.82);for(let s=0;s<=6;s++){let d=s/6,f=t+d**1.15*n*(.58+.42*u),p=Math.sin(l)*f*1.08,m=Math.cos(l*.9)*f*e,h=-Math.cos(l)*(r+d*.65);i.push(p,m,h),a.push(c,d),o.push(e)}}for(let e=0;e<40;e++)for(let t=0;t<6;t++){let n=e*7+t,r=n+1,i=n+7,a=i+1;s.push(n,r,i,r,a,i)}return{pos:i,uvs:a,signs:o,idx:s}},n=[e(1,1.4,2.65,.62),e(-1,1.38,1.92,.5)],r=n.reduce((e,t)=>e+t.pos.length/3,0),i=n.reduce((e,t)=>e+t.idx.length,0),a=new Float32Array(r*3),o=new Float32Array(r*2),s=new Float32Array(r),c=new Uint16Array(i),l=0,u=0;for(let e of n){a.set(e.pos,l*3),o.set(e.uvs,l*2),s.set(e.signs,l);for(let t=0;t<e.idx.length;t++)c[u+t]=e.idx[t]+l;l+=e.pos.length/3,u+=e.idx.length}let d=this._track(new t.BufferGeometry);d.setAttribute(`position`,new t.BufferAttribute(a,3)),d.setAttribute(`uv`,new t.BufferAttribute(o,2)),d.setAttribute(`aSign`,new t.BufferAttribute(s,1)),d.setIndex(new t.BufferAttribute(c,1));let f=this._regMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uTime:{value:0},uPhaseTime:{value:0},uIgniteHalo:{value:1},uOverdrive:{value:0},uCollapse:{value:0},uPulse:{value:0},uPoleFade:{value:1},uBrush:{value:this._brushTex},uColGold:{value:this.params.colors.gold},uColOrange:{value:this.params.colors.orange},uColMagenta:{value:this.params.colors.magenta},uColCyan:{value:this.params.colors.cyan},uColViolet:{value:this.params.colors.violet}},vertexShader:`
        attribute float aSign;
        uniform float uCollapse;
        varying vec2 vUv;
        varying float vSign;
        void main() {
          vUv = uv;
          vSign = aSign;
          vec3 p = position * (1.0 - 0.72 * uCollapse);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uPhaseTime;
        uniform float uIgniteHalo;
        uniform float uOverdrive;
        uniform float uCollapse;
        uniform float uPulse;
        uniform float uPoleFade;
        uniform sampler2D uBrush;
        uniform vec3 uColGold;
        uniform vec3 uColOrange;
        uniform vec3 uColMagenta;
        uniform vec3 uColCyan;
        uniform vec3 uColViolet;
        varying vec2 vUv;
        varying float vSign;
        void main() {
          if (uIgniteHalo < 0.01 || uPoleFade < 0.02) discard;
          float endFade = smoothstep(0.0, 0.18, vUv.x) * (1.0 - smoothstep(0.82, 1.0, vUv.x));
          float innerCore = exp(-vUv.y * 8.5);
          float radFade = smoothstep(0.0, 0.08, vUv.y) * (1.0 - smoothstep(0.32, 1.0, vUv.y));

          float flow1 = texture2D(uBrush, vec2(fract(vUv.x * 2.5 - uPhaseTime * 1.25 * vSign), vUv.y * 1.4)).r;
          float flow2 = texture2D(uBrush, vec2(fract(vUv.x * 5.0 - uPhaseTime * 1.85 * vSign), vUv.y * 2.2)).a;

          vec3 col = mix(vec3(1.0, 0.97, 0.85), uColGold * 1.15, smoothstep(0.04, 0.24, vUv.y));
          col = mix(col, uColOrange * 1.15, smoothstep(0.20, 0.48, vUv.y));
          col = mix(col, uColMagenta * 1.18, smoothstep(0.42, 0.72, vUv.y));
          col = mix(col, mix(uColViolet, uColCyan, flow2), smoothstep(0.68, 0.98, vUv.y));

          float archWeight = vSign > 0.0 ? 1.08 : 0.88;
          float body = (innerCore * 1.15 + radFade * (0.34 + 0.72 * flow1) * (0.50 + 0.55 * flow2));
          float alpha = endFade * body * archWeight * (0.86 + 0.38 * uOverdrive + 0.42 * uPulse)
                      * uIgniteHalo * uPoleFade * (1.0 - smoothstep(0.84, 1.0, uCollapse));
          if (alpha < 0.012) discard;
          gl_FragColor = vec4(col * (1.24 + 0.35 * uOverdrive + 0.38 * uPulse + 0.35 * uCollapse), clamp(alpha, 0.0, 0.96));
        }
      `}));this.bentArchesMesh=new t.Mesh(d,f),this.bentArchesMesh.renderOrder=15,this.einsteinGroup.add(this.bentArchesMesh)}_buildPolarJetCores(){let e=(e,t)=>{let n=[],r=[],i=[],a=[],o=Math.cos(t),s=Math.sin(t);for(let t=0;t<=20;t++){let a=t/20,c=(1.32+a**1.06*8.129999999999999)*e,l=.14+.62*Math.sin(a**.55*Math.PI)*(1-.34*a);for(let t=0;t<=2;t++){let u=t/2,d=(u-.5)*2*l;n.push(d*o,c,d*s),r.push(u,a),i.push(e)}}for(let e=0;e<20;e++)for(let t=0;t<2;t++){let n=e*3+t,r=n+1,i=n+3,o=i+1;a.push(n,r,i,r,o,i)}return{pos:n,uvs:r,signs:i,idx:a}},n=[];for(let t of[1,-1])for(let r=0;r<3;r++)n.push(e(t,r*Math.PI/3));let r=n.reduce((e,t)=>e+t.pos.length/3,0),i=n.reduce((e,t)=>e+t.idx.length,0),a=new Float32Array(r*3),o=new Float32Array(r*2),s=new Float32Array(r),c=new Uint16Array(i),l=0,u=0;for(let e of n){a.set(e.pos,l*3),o.set(e.uvs,l*2),s.set(e.signs,l);for(let t=0;t<e.idx.length;t++)c[u+t]=e.idx[t]+l;l+=e.pos.length/3,u+=e.idx.length}let d=this._track(new t.BufferGeometry);d.setAttribute(`position`,new t.BufferAttribute(a,3)),d.setAttribute(`uv`,new t.BufferAttribute(o,2)),d.setAttribute(`aSign`,new t.BufferAttribute(s,1)),d.setIndex(new t.BufferAttribute(c,1));let f=this._regMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uTime:{value:0},uPhaseTime:{value:0},uIgniteJet:{value:1},uOverdrive:{value:0},uCollapse:{value:0},uPulse:{value:0},uJetIntensity:{value:this.params.jetIntensity},uBrush:{value:this._brushTex},uColGold:{value:this.params.colors.gold},uColCyan:{value:this.params.colors.cyan},uColMagenta:{value:this.params.colors.magenta},uColViolet:{value:this.params.colors.violet}},vertexShader:`
        attribute float aSign;
        uniform float uIgniteJet;
        uniform float uOverdrive;
        uniform float uCollapse;
        uniform float uPulse;
        varying vec2 vUv;
        varying float vSign;
        void main() {
          vUv = uv;
          vSign = aSign;
          vec3 p = position;
          // Rapid lance-like extension on Act 1B rupture & accelerating inward retraction in Act 3
          float extend = smoothstep(0.0, 1.0, uIgniteJet) * (1.0 - 0.88 * uCollapse);
          float nozzle = 1.32 * aSign * (1.0 - 0.65 * uCollapse);
          p.y = nozzle + (p.y - 1.32 * aSign) * extend;
          float radialScale = (0.85 + 0.35 * uOverdrive + 0.28 * uPulse) * (1.0 - 0.55 * uCollapse);
          p.xz *= radialScale;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uPhaseTime;
        uniform float uIgniteJet;
        uniform float uOverdrive;
        uniform float uCollapse;
        uniform float uPulse;
        uniform float uJetIntensity;
        uniform sampler2D uBrush;
        uniform vec3 uColGold;
        uniform vec3 uColCyan;
        uniform vec3 uColMagenta;
        uniform vec3 uColViolet;
        varying vec2 vUv;
        varying float vSign;
        void main() {
          if (uIgniteJet < 0.01 || uCollapse > 0.995 || uJetIntensity < 0.005) discard;
          float across = abs(vUv.x - 0.5) * 2.0;
          float along = vUv.y;

          // High-speed outward-shooting relativistic plasma knots
          float flow1 = texture2D(uBrush, vec2(vUv.x * 1.4, fract(along * 1.85 - uPhaseTime * 2.95))).r;
          float flow2 = texture2D(uBrush, vec2(vUv.x * 2.2 + 0.3, fract(along * 3.4 - uPhaseTime * 4.4))).a;

          float spine = exp(-across * across * 28.0);
          float sheath = exp(-across * across * 3.8) * (0.42 + 0.58 * flow1);
          float baseHot = exp(-along * 8.0);
          float lengthEnv = smoothstep(0.0, 0.045, along) * (1.0 - smoothstep(0.45, 1.0, along));

          vec3 whiteHot = vec3(1.0, 0.98, 0.92);
          vec3 edgePrism = mix(uColCyan, uColMagenta, smoothstep(0.12, 0.74, along + (flow2 - 0.5) * 0.28));
          edgePrism = mix(edgePrism, uColViolet, smoothstep(0.60, 1.0, along));
          vec3 nozzleCol = mix(whiteHot, uColGold, 0.45);

          vec3 col = whiteHot * spine * (1.25 + 0.50 * flow2)
                   + mix(nozzleCol, edgePrism * 1.15, smoothstep(0.04, 0.28, along)) * sheath * 1.05
                   + nozzleCol * baseHot * exp(-across * across * 5.5) * 1.35;

          float jetLum = mix(0.65, 1.35, clamp(uJetIntensity * 0.5, 0.0, 1.0));
          float alpha = (spine * 0.96 + sheath * 0.68 + baseHot * 0.65) * lengthEnv
                      * uIgniteJet * (1.0 - smoothstep(0.84, 1.0, uCollapse))
                      * clamp(uJetIntensity * 1.02, 0.0, 1.85);
          if (alpha < 0.012) discard;
          gl_FragColor = vec4(col * (0.78 + 0.35 * uOverdrive + 0.32 * uPulse + 0.35 * uCollapse) * jetLum, clamp(alpha, 0.0, 0.96));
        }
      `}));this.polarJetsMesh=new t.Mesh(d,f),this.polarJetsMesh.renderOrder=14,this.tiltedGroup.add(this.polarJetsMesh)}_buildPolarJetHelices(){let e=this.quality===`low`?24:38,n=(e+1)*2,r=e*2,i=new Float32Array(6*n*3),a=new Float32Array(6*n*3),o=new Float32Array(6*n),s=new Float32Array(6*n*2),c=new Float32Array(6*n*3),l=new Uint16Array(6*r*3),u=0,d=0;for(let t=0;t<6;t++){let n=t<3?1:-1,r=t%3,f=r/3*Math.PI*2+(n>0?0:1.05),p=r===1?-1:1,m=u,h=Array(e+1);for(let t=0;t<=e;t++){let r=t/e,i=(1.42+r**1.04*6.9)*n,a=(.2+.52*r**.78)*(1-.48*r**1.8),o=f+r*Math.PI*5*p;h[t]=[Math.cos(o)*a,i,Math.sin(o)*a]}for(let t=0;t<=e;t++){let l=t/e,d=h[Math.max(0,t-1)],f=h[Math.min(e,t+1)],m=f[0]-d[0],g=f[1]-d[1],_=f[2]-d[2],v=Math.hypot(m,g,_)||1;m/=v,g/=v,_/=v;let y=(.022+.048*Math.sin(l**.68*Math.PI))*(r===0?1.15:.85);for(let e=0;e<2;e++){let d=e;i[u*3]=h[t][0],i[u*3+1]=h[t][1],i[u*3+2]=h[t][2],a[u*3]=m,a[u*3+1]=g,a[u*3+2]=_,o[u]=(d-.5)*2*y,s[u*2]=l,s[u*2+1]=d,c[u*3]=r,c[u*3+1]=n,c[u*3+2]=p,u++}}for(let t=0;t<e;t++){let e=m+t*2,n=e+1,r=e+2,i=e+3;l[d++]=e,l[d++]=n,l[d++]=r,l[d++]=n,l[d++]=i,l[d++]=r}}let f=this._track(new t.BufferGeometry);f.setAttribute(`position`,new t.BufferAttribute(i,3)),f.setAttribute(`aTangent`,new t.BufferAttribute(a,3)),f.setAttribute(`aWidthOff`,new t.BufferAttribute(o,1)),f.setAttribute(`uv`,new t.BufferAttribute(s,2)),f.setAttribute(`aMeta`,new t.BufferAttribute(c,3)),f.setIndex(new t.BufferAttribute(l,1));let p=this._regMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uTime:{value:0},uPhaseTime:{value:0},uIgniteJet:{value:1},uOverdrive:{value:0},uCollapse:{value:0},uPulse:{value:0},uJetIntensity:{value:this.params.jetIntensity},uRibbonIntensity:{value:this.params.ribbonIntensity},uBrush:{value:this._brushTex},uColGold:{value:this.params.colors.gold},uColCyan:{value:this.params.colors.cyan},uColMagenta:{value:this.params.colors.magenta},uColLime:{value:this.params.colors.lime}},vertexShader:`
        attribute vec3 aTangent;
        attribute float aWidthOff;
        attribute vec3 aMeta;
        uniform float uTime;
        uniform float uPhaseTime;
        uniform float uIgniteJet;
        uniform float uOverdrive;
        uniform float uCollapse;
        varying vec2 vUv;
        varying vec3 vMeta;
        void main() {
          vUv = uv;
          vMeta = aMeta;
          float spin = uPhaseTime * 2.6 * aMeta.z;
          float cs = cos(spin), sn = sin(spin);
          vec3 p = position;
          p.xz = mat2(cs, -sn, sn, cs) * p.xz;
          vec3 tLocal = aTangent;
          tLocal.xz = mat2(cs, -sn, sn, cs) * tLocal.xz;

          float extend = smoothstep(0.0, 1.0, uIgniteJet) * (1.0 - 0.88 * uCollapse);
          float nozzle = 1.24 * aMeta.y;
          p.y = nozzle + (p.y - nozzle) * extend;
          p.xz *= (1.0 - 0.55 * uCollapse);

          float modelScale = max(length(modelMatrix[0].xyz), 0.0001);
          vec3 worldCenter = (modelMatrix * vec4(p, 1.0)).xyz;
          vec3 worldTan = normalize((modelMatrix * vec4(tLocal, 0.0)).xyz);
          vec3 viewDir = normalize(cameraPosition - worldCenter);
          vec3 sideDir = cross(worldTan, viewDir);
          float sl = length(sideDir);
          sideDir = sl > 0.002 ? (sideDir / sl) : normalize(cross(worldTan, vec3(1.0, 0.0, 0.0)));

          vec3 worldPos = worldCenter + sideDir * (aWidthOff * modelScale);
          gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uPhaseTime;
        uniform float uIgniteJet;
        uniform float uOverdrive;
        uniform float uCollapse;
        uniform float uPulse;
        uniform float uJetIntensity;
        uniform float uRibbonIntensity;
        uniform sampler2D uBrush;
        uniform vec3 uColGold;
        uniform vec3 uColCyan;
        uniform vec3 uColMagenta;
        uniform vec3 uColLime;
        varying vec2 vUv;
        varying vec3 vMeta;
        void main() {
          if (uIgniteJet < 0.01 || uCollapse > 0.995 || uJetIntensity < 0.005) discard;
          float edge = 1.0 - abs(vUv.y - 0.5) * 2.0;
          float core = smoothstep(0.0, 0.65, edge);
          float tipFade = smoothstep(0.0, 0.10, vUv.x) * (1.0 - smoothstep(0.75, 1.0, vUv.x));
          float n = texture2D(uBrush, vec2(fract(vUv.x * 3.0 - uPhaseTime * 2.8), vUv.y)).r;
          float surge = exp(-pow(fract(vUv.x - uPhaseTime * 1.45 + vMeta.x * 0.33) - 0.5, 2.0) * 18.0);

          vec3 col = uColCyan * 1.15;
          if (vMeta.x > 1.5) col = uColMagenta * 1.18;
          else if (vMeta.x > 0.5) col = mix(uColGold, uColLime, smoothstep(0.25, 0.85, vUv.x)) * 1.12;
          col = mix(col, vec3(1.0, 0.97, 0.88), clamp(surge * 0.52 + pow(edge, 3.2) * 0.32, 0.0, 0.78));

          float jetLum = mix(0.70, 1.30, clamp(uJetIntensity * 0.5, 0.0, 1.0));
          float alpha = core * tipFade * (0.36 + 0.62 * n + 0.38 * surge) * 0.72
                      * uIgniteJet * (1.0 - smoothstep(0.82, 1.0, uCollapse))
                      * clamp(uRibbonIntensity * 0.80, 0.25, 1.20) * clamp(uJetIntensity, 0.0, 1.65);
          if (alpha < 0.015) discard;
          gl_FragColor = vec4(col * (0.85 + 0.30 * uOverdrive + 0.30 * uPulse + 0.30 * uCollapse) * jetLum, clamp(alpha, 0.0, 0.92));
        }
      `}));this.jetHelicesMesh=new t.Mesh(f,p),this.jetHelicesMesh.renderOrder=17,this.tiltedGroup.add(this.jetHelicesMesh)}_buildPolarJetMachRings(){let e=this._track(new t.RingGeometry(.68,1,44,1));e.rotateX(Math.PI/2);let n=new Float32Array(40);for(let e=0;e<10;e++){let t=e<5?1:-1,r=e%5;n[e*4]=t,n[e*4+1]=r/5,n[e*4+2]=.52+r%3*.16,n[e*4+3]=e%3}e.setAttribute(`aRing`,new t.InstancedBufferAttribute(n,4));let r=this._regMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uTime:{value:0},uPhaseTime:{value:0},uIgniteJet:{value:1},uOverdrive:{value:0},uCollapse:{value:0},uPulse:{value:0},uJetIntensity:{value:this.params.jetIntensity},uBrush:{value:this._brushTex},uColGold:{value:this.params.colors.gold},uColCyan:{value:this.params.colors.cyan},uColMagenta:{value:this.params.colors.magenta}},vertexShader:`
        attribute vec4 aRing;
        uniform float uTime;
        uniform float uPhaseTime;
        uniform float uIgniteJet;
        uniform float uOverdrive;
        uniform float uCollapse;
        varying vec2 vLocal;
        varying float vLife;
        varying float vPal;
        void main() {
          vLocal = position.xz;
          vPal = aRing.w;
          float life = fract(aRing.y + uPhaseTime * 0.68);
          vLife = life;
          float yDist = mix(1.68, 6.60, pow(life, 0.85)) * uIgniteJet * (1.0 - 0.82 * uCollapse);
          float radScale = aRing.z * mix(0.46, 1.25, pow(life, 0.65)) * (1.0 + 0.22 * uOverdrive);
          vec3 p = position * radScale;
          p.y += yDist * aRing.x;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,fragmentShader:`
        uniform float uIgniteJet;
        uniform float uOverdrive;
        uniform float uCollapse;
        uniform float uPulse;
        uniform float uJetIntensity;
        uniform sampler2D uBrush;
        uniform vec3 uColGold;
        uniform vec3 uColCyan;
        uniform vec3 uColMagenta;
        varying vec2 vLocal;
        varying float vLife;
        varying float vPal;
        void main() {
          if (uIgniteJet < 0.02 || uCollapse > 0.99 || uJetIntensity < 0.005) discard;
          float r = length(vLocal);
          float ang = atan(vLocal.y, vLocal.x);
          float u = fract(ang / 6.2831853 + 0.5);
          float n = texture2D(uBrush, vec2(fract(u * 3.0 + vLife * 0.8), vLife)).g;
          float ringLine = exp(-pow((r - 0.86) / 0.085, 2.0));
          float crispEdge = exp(-pow((r - 0.84) / 0.028, 2.0));
          float env = smoothstep(0.0, 0.12, vLife) * (1.0 - smoothstep(0.50, 1.0, vLife));

          vec3 base = vPal < 0.5 ? uColCyan : (vPal < 1.5 ? uColMagenta : uColGold);
          vec3 col = mix(base, vec3(1.0, 0.98, 0.90), crispEdge * 0.82);
          float jetLum = mix(0.70, 1.30, clamp(uJetIntensity * 0.5, 0.0, 1.0));
          float alpha = (ringLine * (0.38 + 0.55 * n) + crispEdge * 0.78) * env * 0.82
                      * uIgniteJet * (1.0 - smoothstep(0.78, 0.99, uCollapse)) * clamp(uJetIntensity, 0.0, 1.65);
          if (alpha < 0.015) discard;
          gl_FragColor = vec4(col * (1.0 + 0.35 * uOverdrive + 0.35 * uPulse) * jetLum, clamp(alpha, 0.0, 0.95));
        }
      `})),i=new t.InstancedMesh(e,r,10),a=new t.Matrix4;for(let e=0;e<10;e++)i.setMatrixAt(e,a);i.frustumCulled=!1,i.renderOrder=18,this.jetMachRingsMesh=i,this.tiltedGroup.add(i)}_buildInwardTidalRibbons(){let e=[],n=this.quality===`low`?22:this.quality===`medium`?32:42,r=202611,i=()=>((r=r*16807%0x7fffffff)-1)/0x7ffffffe;for(let t=0;t<n;t++){let n=t<18,r=t%3,a=t%3*2.0943951+(n?.25:1.15)+(i()-.5)*.95,o=-(2.25+i()*1.45),s=n?5.9+i()*2.2:4.9+i()*2.3,c=2.45+i()*.95,l=n?.105+i()*.085:.058+i()*.058,u=(i()-.5)*(n?.14:.24),d=(i()-.5)*(n?.14:.22),f=(i()-.5)*(n?.42:.72);e.push({startAng:a,arcLen:o,rStart:s,rEnd:c,width:l,planeTiltX:u,planeTiltZ:d,yLift:f,pal:r+t%2*3,seed:i(),spd:.75+i()*.65})}let a=this.quality===`low`?20:28,o=(a+1)*2,s=a*2,c=e.length*o,l=e.length*s*3,u=new Float32Array(c*3),d=new Float32Array(c*3),f=new Float32Array(c),p=new Float32Array(c*2),m=new Float32Array(c*3),h=new Uint16Array(l),g=0,_=0;for(let n=0;n<e.length;n++){let r=e[n],i=g,o=Math.cos(r.planeTiltX),s=Math.sin(r.planeTiltX),c=Math.cos(r.planeTiltZ),l=Math.sin(r.planeTiltZ),v=Array(a+1);for(let e=0;e<=a;e++){let n=e/a,i=r.startAng+n**1.15*r.arcLen,u=t.MathUtils.lerp(r.rStart,r.rEnd,n**.82),d=Math.cos(i)*u,f=Math.sin(i)*u,p=r.yLift*(1-n)**1.35+Math.sin(n*Math.PI*2)*.25*(1-n),m=p*o-f*s,h=p*s+f*o,g=d*c-m*l,_=d*l+m*c;v[e]=[g,_,h]}for(let e=0;e<=a;e++){let t=e/a,n=Math.sin(t**.68*Math.PI)*(1-.38*t),i=r.width*(.1+.9*n),o=v[Math.max(0,e-1)],s=v[Math.min(a,e+1)],c=s[0]-o[0],l=s[1]-o[1],h=s[2]-o[2],_=Math.hypot(c,l,h)||1;c/=_,l/=_,h/=_;for(let n=0;n<2;n++)u[g*3]=v[e][0],u[g*3+1]=v[e][1],u[g*3+2]=v[e][2],d[g*3]=c,d[g*3+1]=l,d[g*3+2]=h,f[g]=(n-.5)*2*i,p[g*2]=t,p[g*2+1]=n,m[g*3]=r.pal,m[g*3+1]=r.seed,m[g*3+2]=r.spd,g++}for(let e=0;e<a;e++){let t=i+e*2,n=t+1,r=t+2,a=t+3;h[_++]=t,h[_++]=n,h[_++]=r,h[_++]=n,h[_++]=a,h[_++]=r}}let v=this._track(new t.BufferGeometry);v.setAttribute(`position`,new t.BufferAttribute(u,3)),v.setAttribute(`aTangent`,new t.BufferAttribute(d,3)),v.setAttribute(`aWidthOff`,new t.BufferAttribute(f,1)),v.setAttribute(`uv`,new t.BufferAttribute(p,2)),v.setAttribute(`aPalette`,new t.BufferAttribute(m,3)),v.setIndex(new t.BufferAttribute(h,1));let y=this._regMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,blending:t.NormalBlending,side:t.DoubleSide,uniforms:{uTime:{value:0},uPhaseTime:{value:0},uIgniteArc:{value:1},uOverdrive:{value:0},uCollapse:{value:0},uPulse:{value:0},uRibbonIntensity:{value:this.params.ribbonIntensity},uBrush:{value:this._brushTex},uColGold:{value:this.params.colors.gold},uColMagenta:{value:this.params.colors.magenta},uColCyan:{value:this.params.colors.cyan},uColLime:{value:this.params.colors.lime},uColViolet:{value:this.params.colors.violet},uColOrange:{value:this.params.colors.orange}},vertexShader:`
        attribute vec3 aPalette;
        attribute vec3 aTangent;
        attribute float aWidthOff;
        uniform float uTime;
        uniform float uPhaseTime;
        uniform float uIgniteArc;
        uniform float uOverdrive;
        uniform float uCollapse;
        varying vec2 vUv;
        varying vec3 vPal;
        void main() {
          vUv = uv;
          vPal = aPalette;

          // Strictly monotonic orbital spin + whipping tidal turbulence (zero phase reversal!)
          float spin = -uPhaseTime * (0.48 + 0.36 * aPalette.z);
          float c = cos(spin), s = sin(spin);
          mat2 rotY = mat2(c, -s, s, c);

          vec3 p = position;
          float waveEnv = sin(uv.x * 3.1415926);
          float whip = sin(uv.x * 6.5 - uPhaseTime * 4.5 + aPalette.y * 6.283) * 0.22 * waveEnv;
          p.y += whip;
          p.xz = rotY * p.xz;

          vec3 tLocal = aTangent;
          tLocal.xz = rotY * tLocal.xz;

          // Pull violently inward into the collapsing singularity in Act 3
          float introScale = mix(1.22, 1.0, smoothstep(0.0, 1.0, uIgniteArc));
          float collapsePull = mix(1.0, 0.10, uCollapse);
          float scaleAll = introScale * collapsePull;
          p *= scaleAll;

          float modelScale = max(length(modelMatrix[0].xyz), 0.0001);
          vec3 worldCenter = (modelMatrix * vec4(p, 1.0)).xyz;
          vec3 worldTan = normalize((modelMatrix * vec4(tLocal, 0.0)).xyz);
          vec3 viewDir = normalize(cameraPosition - worldCenter);
          vec3 sideDir = cross(worldTan, viewDir);
          float sl = length(sideDir);
          sideDir = sl > 0.002 ? (sideDir / sl) : normalize(cross(worldTan, vec3(0.0, 1.0, 0.0)));

          vec3 worldPos = worldCenter + sideDir * (aWidthOff * scaleAll * modelScale);
          gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uPhaseTime;
        uniform float uIgniteArc;
        uniform float uOverdrive;
        uniform float uCollapse;
        uniform float uPulse;
        uniform float uRibbonIntensity;
        uniform sampler2D uBrush;
        uniform vec3 uColGold;
        uniform vec3 uColMagenta;
        uniform vec3 uColCyan;
        uniform vec3 uColLime;
        uniform vec3 uColViolet;
        uniform vec3 uColOrange;
        varying vec2 vUv;
        varying vec3 vPal;

        void main() {
          if (uIgniteArc < 0.01 || uCollapse > 0.995) discard;

          // Act 1B whips ribbons INWARD (0 -> 1); Act 3 swallows them from outer tail (0 -> 1) into the core!
          float wipeCut = clamp(uIgniteArc * 1.25 - vPal.y * 0.22, 0.0, 1.0);
          float wipeMask = 1.0 - smoothstep(max(wipeCut - 0.16, 0.0), max(wipeCut, 0.01), vUv.x);
          if (wipeMask < 0.02) discard;

          float swallowCut = clamp(uCollapse * 1.12 - vPal.y * 0.16, 0.0, 1.0);
          float swallowMask = smoothstep(swallowCut - 0.14, swallowCut + 0.04, vUv.x);
          if (swallowMask < 0.02) discard;
          float swallowFlash = exp(-pow((vUv.x - swallowCut) / 0.07, 2.0)) * smoothstep(0.04, 0.24, uCollapse);

          // INWARD plasma flow strictly from outer space (u=0) -> horizon plunge (u=1)
          float flow = uPhaseTime * (1.45 + 0.85 * vPal.z);
          float n1 = texture2D(uBrush, vec2(fract(vUv.x * 2.2 - flow + vPal.y), vUv.y)).r;
          float n2 = texture2D(uBrush, vec2(fract(vUv.x * 4.5 - flow * 1.55 + vPal.y * 1.9), vUv.y * 1.7)).g;
          float ridge = texture2D(uBrush, vec2(fract(vUv.x * 3.0 - flow * 1.2 + vPal.y), vUv.y)).a;

          float edgeDist = abs(vUv.y - 0.5) * 2.0;
          float bristle = smoothstep(0.94 - n2 * 0.52, 0.28, edgeDist);
          float tipFade = smoothstep(0.0, 0.12, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x));
          float dryBrush = smoothstep(0.22, 0.66, n1 * 0.52 + n2 * 0.48 + ridge * 0.22);

          // Cool outer rainbow spectrum heating into molten magenta/gold/white-hot as it plunges inward!
          int pIdx = int(floor(vPal.x + 0.5));
          vec3 outerCol = uColCyan;
          vec3 midCol = uColViolet;
          if (pIdx == 1) { outerCol = vec3(0.08, 0.34, 1.0); midCol = uColMagenta; }
          else if (pIdx == 2) { outerCol = uColLime; midCol = uColCyan; }
          else if (pIdx == 3) { outerCol = uColViolet; midCol = uColMagenta; }
          else if (pIdx == 4) { outerCol = uColCyan; midCol = uColOrange; }
          else if (pIdx == 5) { outerCol = uColMagenta; midCol = uColGold; }

          vec3 col = mix(outerCol, midCol, smoothstep(0.18, 0.64, vUv.x + (n1 - 0.5) * 0.18));
          // Gravitational tidal heating right before entering the event horizon!
          col = mix(col, mix(uColOrange, uColGold, smoothstep(0.68, 0.92, vUv.x)), smoothstep(0.55, 0.88, vUv.x));
          col = mix(col, vec3(1.0, 0.97, 0.85), smoothstep(0.80, 0.98, vUv.x) * 0.72);

          // Crisp anime ink-crevice borders along ribbon margins
          float inkCrevice = smoothstep(0.72, 0.90, 1.0 - n2) * smoothstep(0.36, 0.90, edgeDist) * (1.0 - smoothstep(0.72, 0.94, vUv.x));
          col = mix(col, vec3(0.018, 0.008, 0.045), inkCrevice * 0.85);

          // Inward-racing energy pulses
          float surge = exp(-pow(fract(vUv.x - uPhaseTime * 0.95 + vPal.y) - 0.5, 2.0) * 26.0);
          col = mix(col, vec3(1.0, 0.97, 0.86), clamp(surge * (0.36 + 0.45 * uPulse + 0.45 * uOverdrive) + swallowFlash * 0.85, 0.0, 0.92));

          float ribNorm = uRibbonIntensity / 1.1;
          float ribLum = mix(0.45, 1.55, clamp(ribNorm * 0.5, 0.0, 1.0));
          float lum = (0.98 + 0.28 * uOverdrive + 0.32 * uPulse + 0.48 * swallowFlash + 0.30 * uCollapse) * ribLum * (1.0 - inkCrevice * 0.55);
          float alpha = bristle * tipFade * (0.30 + 0.82 * dryBrush) * wipeMask * swallowMask
                      * clamp(ribNorm * 0.946, 0.0, 1.15);
          if (alpha < 0.025) discard;
          gl_FragColor = vec4(col * lum, clamp(alpha, 0.0, 0.95));
        }
      `}));this.allRibbonsMesh=new t.Mesh(v,y),this.allRibbonsMesh.renderOrder=15,this.tiltedGroup.add(this.allRibbonsMesh)}_buildSpacetimeCracks(){let e=new Float32Array(1404),n=new Float32Array(1404),r=new Float32Array(468),i=new Float32Array(936),a=new Float32Array(1404),o=new Uint16Array(1296),s=88421,c=()=>((s=s*16807%0x7fffffff)-1)/0x7ffffffe,l=0,u=0;for(let s=0;s<18;s++){let d=l,f=s/18*Math.PI*2+(c()-.5)*.28,p=1.48+c()*.65,m=3.8+c()*3.1,h=(c()-.5)*2.2,g=.045+c()*.045,_=c(),v=s%3,y=Array(13),b=0;for(let e=0;e<=12;e++){let n=e/12,r=t.MathUtils.lerp(p,m,n);e>0&&e<12&&(b+=(c()-.5)*.55),b*=.72;let i=f+b*.16,a=Math.cos(i)*r,o=Math.sin(i)*r,s=h*n+(c()-.5)*.25*n;y[e]=[a,o,s]}for(let t=0;t<=12;t++){let o=t/12,c=y[Math.max(0,t-1)],u=y[Math.min(12,t+1)],d=u[0]-c[0],f=u[1]-c[1],p=u[2]-c[2],m=Math.hypot(d,f,p)||1;d/=m,f/=m,p/=m;let h=g*(1-o**1.35)*(.35+.65*Math.sin(o*Math.PI));for(let c=0;c<2;c++)e[l*3]=y[t][0],e[l*3+1]=y[t][1],e[l*3+2]=y[t][2],n[l*3]=d,n[l*3+1]=f,n[l*3+2]=p,r[l]=(c-.5)*2*h,i[l*2]=o,i[l*2+1]=c,a[l*3]=_,a[l*3+1]=v,a[l*3+2]=+(s<6),l++}for(let e=0;e<12;e++){let t=d+e*2,n=t+1,r=t+2,i=t+3;o[u++]=t,o[u++]=n,o[u++]=r,o[u++]=n,o[u++]=i,o[u++]=r}}let d=this._track(new t.BufferGeometry);d.setAttribute(`position`,new t.BufferAttribute(e,3)),d.setAttribute(`aTangent`,new t.BufferAttribute(n,3)),d.setAttribute(`aWidthOff`,new t.BufferAttribute(r,1)),d.setAttribute(`uv`,new t.BufferAttribute(i,2)),d.setAttribute(`aMeta`,new t.BufferAttribute(a,3)),d.setIndex(new t.BufferAttribute(o,1));let f=this._regMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uTime:{value:0},uIntroRift:{value:0},uIgnite:{value:1},uOverdrive:{value:0},uCollapse:{value:0},uPulse:{value:0},uColCyan:{value:this.params.colors.cyan},uColMagenta:{value:this.params.colors.magenta},uColGold:{value:this.params.colors.gold}},vertexShader:`
        attribute vec3 aTangent;
        attribute float aWidthOff;
        attribute vec3 aMeta;
        uniform float uTime;
        uniform float uOverdrive;
        uniform float uCollapse;
        varying vec2 vUv;
        varying vec3 vMeta;
        void main() {
          vUv = uv;
          vMeta = aMeta;
          // Subtle dimensional tremor during overdrive & collapse
          float jitter = (uOverdrive * 0.08 + uCollapse * 0.14) * sin(uTime * 38.0 + aMeta.x * 45.0 + uv.x * 12.0);
          vec3 p = position * (1.0 - 0.52 * uCollapse);
          p.xy += vec2(jitter, -jitter * 0.7);

          float modelScale = max(length(modelMatrix[0].xyz), 0.0001);
          vec3 worldCenter = (modelMatrix * vec4(p, 1.0)).xyz;
          vec3 worldTan = normalize((modelMatrix * vec4(aTangent, 0.0)).xyz);
          vec3 viewDir = normalize(cameraPosition - worldCenter);
          vec3 sideDir = cross(worldTan, viewDir);
          float sl = length(sideDir);
          sideDir = sl > 0.002 ? (sideDir / sl) : vec3(0.0, 1.0, 0.0);

          vec3 worldPos = worldCenter + sideDir * (aWidthOff * (1.0 + 0.55 * uOverdrive) * modelScale);
          gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uIntroRift;
        uniform float uIgnite;
        uniform float uOverdrive;
        uniform float uCollapse;
        uniform float uPulse;
        uniform vec3 uColCyan;
        uniform vec3 uColMagenta;
        uniform vec3 uColGold;
        varying vec2 vUv;
        varying vec3 vMeta;
        void main() {
          float crackVis = max(uIntroRift * vMeta.z, uIgnite * (0.58 + 0.42 * uPulse + 0.65 * uOverdrive + 0.55 * uCollapse));
          if (crackVis < 0.02) discard;

          float grow = clamp(crackVis * 1.45 - vMeta.x * 0.35, 0.0, 1.0);
          if (vUv.x > grow) discard;

          float across = abs(vUv.y - 0.5) * 2.0;
          float razorCore = exp(-across * across * 24.0);
          float glowEdge = exp(-across * across * 3.5);
          float flicker = 0.68 + 0.32 * sin(uTime * 19.0 + vMeta.x * 40.0 + vUv.x * 14.0);

          vec3 edgeCol = vMeta.y < 0.5 ? uColCyan : (vMeta.y < 1.5 ? uColMagenta : uColGold);
          vec3 col = vec3(1.0, 0.99, 0.95) * razorCore * 1.35 + edgeCol * glowEdge * 1.10;
          float tip = (1.0 - smoothstep(max(grow - 0.14, 0.0), grow, vUv.x)) * smoothstep(0.0, 0.06, vUv.x);
          float alpha = (razorCore + glowEdge * 0.65) * tip * flicker * crackVis * (1.0 - smoothstep(0.88, 1.0, uCollapse));
          if (alpha < 0.015) discard;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.96));
        }
      `}));this.spacetimeCracksMesh=new t.Mesh(d,f),this.spacetimeCracksMesh.renderOrder=13,this.group.add(this.spacetimeCracksMesh)}_buildPrismaticCrystalShards(){let e=this._track(new t.OctahedronGeometry(.16,0));e.scale(.42,2.25,.42),e.computeVertexNormals();let n=this.quality===`low`?36:this.quality===`medium`?54:72,r=new Float32Array(n*4),i=new Float32Array(n*4),a=41927,o=()=>((a=a*16807%0x7fffffff)-1)/0x7ffffffe;for(let e=0;e<n;e++)r[e*4]=4.8+o()*3,r[e*4+1]=o()*Math.PI*2,r[e*4+2]=.24+o()*.36,r[e*4+3]=(o()-.5)*2.6,i[e*4]=.65+o()*1.1,i[e*4+1]=e%6,i[e*4+2]=o(),i[e*4+3]=2+o()*4.5;e.setAttribute(`aOrbit`,new t.InstancedBufferAttribute(r,4)),e.setAttribute(`aMeta`,new t.InstancedBufferAttribute(i,4));let s=this._regMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,blending:t.NormalBlending,side:t.FrontSide,uniforms:{uTime:{value:0},uPhaseTime:{value:0},uIgniteArc:{value:1},uOverdrive:{value:0},uCollapse:{value:0},uColCyan:{value:this.params.colors.cyan},uColMagenta:{value:this.params.colors.magenta},uColGold:{value:this.params.colors.gold},uColLime:{value:this.params.colors.lime},uColViolet:{value:this.params.colors.violet},uColOrange:{value:this.params.colors.orange}},vertexShader:`
        attribute vec4 aOrbit;
        attribute vec4 aMeta;
        uniform float uTime;
        uniform float uPhaseTime;
        uniform float uOverdrive;
        uniform float uCollapse;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        varying float vHeat;
        varying float vFade;
        varying float vPal;

        void main() {
          vPal = aMeta.y;
          float cycle = fract(aMeta.z + uPhaseTime * aOrbit.z);
          float r = mix(aOrbit.x, 1.25, pow(cycle, 1.28)) * (1.0 - 0.62 * uCollapse);
          float ang = aOrbit.y - cycle * 3.85 - uPhaseTime * 0.42;
          float yPos = aOrbit.w * pow(1.0 - cycle, 1.25);

          vec3 center = vec3(cos(ang) * r, yPos, sin(ang) * r);
          // Tangent velocity vector pointing inward along the spiral plunge
          vec3 vel = normalize(vec3(sin(ang) * 0.88 - cos(ang) * 0.48, -aOrbit.w * 0.25, -cos(ang) * 0.88 - sin(ang) * 0.48));
          vec3 upRef = abs(vel.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
          vec3 right = normalize(cross(upRef, vel));
          vec3 fwd = cross(vel, right);

          // 3D tumbling spin around velocity axis + tidal spaghettification stretch near horizon!
          float spin = uPhaseTime * aMeta.w + aMeta.z * 6.283;
          float cs = cos(spin), sn = sin(spin);
          float stretch = 1.0 + 1.85 * pow(cycle, 2.2) + 0.55 * uOverdrive + 0.45 * uCollapse;
          float pinch = mix(1.0, 0.45, pow(cycle, 2.0));

          vec3 p = position * aMeta.x;
          p.xz = mat2(cs, -sn, sn, cs) * p.xz * pinch;
          p.y *= stretch;

          vec3 nLocal = normal;
          nLocal.xz = mat2(cs, -sn, sn, cs) * nLocal.xz;

          vec3 worldOff = right * p.x + vel * p.y + fwd * p.z;
          vec3 nRot = normalize(right * nLocal.x + vel * nLocal.y + fwd * nLocal.z);

          vHeat = smoothstep(0.58, 0.96, cycle);
          vFade = smoothstep(0.0, 0.14, cycle) * (1.0 - smoothstep(0.86, 1.0, cycle));

          vec4 mvPos = modelViewMatrix * vec4(center + worldOff, 1.0);
          vNormalView = normalize(normalMatrix * nRot);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,fragmentShader:`
        uniform float uIgniteArc;
        uniform float uOverdrive;
        uniform float uCollapse;
        uniform vec3 uColCyan;
        uniform vec3 uColMagenta;
        uniform vec3 uColGold;
        uniform vec3 uColLime;
        uniform vec3 uColViolet;
        uniform vec3 uColOrange;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        varying float vHeat;
        varying float vFade;
        varying float vPal;

        void main() {
          if (uIgniteArc < 0.02 || vFade < 0.02) discard;
          vec3 N = normalize(vNormalView);
          vec3 V = normalize(vViewDir);
          float ndv = abs(dot(N, V));
          float fresnel = pow(1.0 - ndv, 2.2);
          float facetLight = 0.45 + 0.55 * max(dot(N, normalize(vec3(0.4, 0.7, 0.6))), 0.0);

          int idx = int(floor(vPal + 0.5));
          vec3 base = uColCyan;
          if (idx == 1) base = uColMagenta;
          else if (idx == 2) base = uColViolet;
          else if (idx == 3) base = uColLime;
          else if (idx == 4) base = uColGold;
          else if (idx == 5) base = uColOrange;

          // Deep space-obsidian glass interior with razor blazing prismatic fresnel edges
          vec3 col = mix(vec3(0.025, 0.012, 0.065), base * 1.35, pow(fresnel, 1.35) * 0.92 + facetLight * 0.28);
          col += vec3(1.0, 0.98, 0.92) * pow(fresnel, 2.8) * 1.15;
          col = mix(col, vec3(1.0, 0.95, 0.78) * 1.55, vHeat * 0.88);

          float alpha = vFade * uIgniteArc * (1.0 - smoothstep(0.84, 1.0, uCollapse));
          if (alpha < 0.02) discard;
          gl_FragColor = vec4(col * (1.0 + 0.35 * uOverdrive + 0.30 * uCollapse), clamp(alpha, 0.0, 0.96));
        }
      `})),c=new t.InstancedMesh(e,s,n),l=new t.Matrix4;for(let e=0;e<n;e++)c.setMatrixAt(e,l);c.frustumCulled=!1,c.renderOrder=19,this.crystalShardsMesh=c,this.tiltedGroup.add(c)}_buildInfallingFilaments(){let e=new t.PlaneGeometry(.032,.92),n=new t.PlaneGeometry(.032,.92);n.rotateY(Math.PI/2);let r=new Float32Array(e.attributes.position.array.length*2),i=new Float32Array(e.attributes.uv.array.length*2),a=new Uint16Array(e.index.array.length*2);r.set(e.attributes.position.array,0),r.set(n.attributes.position.array,e.attributes.position.array.length),i.set(e.attributes.uv.array,0),i.set(n.attributes.uv.array,e.attributes.uv.array.length),a.set(e.index.array,0);let o=e.attributes.position.count;for(let t=0;t<n.index.count;t++)a[e.index.count+t]=n.index.array[t]+o;e.dispose(),n.dispose();let s=this._track(new t.BufferGeometry);s.setAttribute(`position`,new t.BufferAttribute(r,3)),s.setAttribute(`uv`,new t.BufferAttribute(i,2)),s.setIndex(new t.BufferAttribute(a,1));let c=this.quality===`low`?120:this.quality===`medium`?180:240,l=new Float32Array(c*4),u=new Float32Array(c*3),d=5519,f=()=>((d=d*16807%0x7fffffff)-1)/0x7ffffffe;for(let e=0;e<c;e++)l[e*4]=4.6+f()*5.2,l[e*4+1]=f()*Math.PI*2,l[e*4+2]=.42+f()*.72,l[e*4+3]=(f()-.5)*4.2,u[e*3]=.55+f()*1.15,u[e*3+1]=e%6,u[e*3+2]=f();s.setAttribute(`aStreak`,new t.InstancedBufferAttribute(l,4)),s.setAttribute(`aMeta`,new t.InstancedBufferAttribute(u,3));let p=this._regMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uTime:{value:0},uPhaseTime:{value:0},uIntroRift:{value:0},uIgniteArc:{value:1},uOverdrive:{value:0},uCollapse:{value:0},uColCyan:{value:this.params.colors.cyan},uColMagenta:{value:this.params.colors.magenta},uColLime:{value:this.params.colors.lime},uColGold:{value:this.params.colors.gold},uColOrange:{value:this.params.colors.orange},uColViolet:{value:this.params.colors.violet}},vertexShader:`
        attribute vec4 aStreak;
        attribute vec3 aMeta;
        uniform float uTime;
        uniform float uPhaseTime;
        uniform float uIntroRift;
        uniform float uOverdrive;
        uniform float uCollapse;
        varying vec2 vUv;
        varying float vColIdx;
        varying float vFade;
        void main() {
          vUv = uv;
          vColIdx = aMeta.y;
          float cycle = fract(aMeta.z + uPhaseTime * (0.52 + 0.48 * aStreak.z));
          float targetR = mix(1.38, 0.16, max(uIntroRift, uCollapse));
          float r = mix(aStreak.x * (1.0 - 0.35 * uCollapse), targetR, pow(cycle, 1.32));
          float ang = aStreak.y - cycle * 2.8 - uPhaseTime * 0.58;
          vFade = smoothstep(0.0, 0.16, cycle) * (1.0 - smoothstep(0.80, 1.0, cycle));

          vec3 center = vec3(cos(ang) * r, aStreak.w * pow(1.0 - cycle, 1.15) * (1.0 - 0.40 * uCollapse), sin(ang) * r);
          vec3 vel = normalize(vec3(sin(ang) * 0.78 - cos(ang) * 0.62, -aStreak.w * 0.22, -cos(ang) * 0.78 - sin(ang) * 0.62));
          vec3 up = abs(vel.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
          vec3 right = normalize(cross(up, vel));
          vec3 fwd = cross(vel, right);

          float lenStretch = aMeta.x * (0.85 + 1.15 * cycle + 0.45 * uOverdrive + 0.65 * uCollapse + 0.60 * uIntroRift);
          vec3 local = right * position.x + vel * (position.y * lenStretch) + fwd * position.z;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(center + local, 1.0);
        }
      `,fragmentShader:`
        uniform float uIntroRift;
        uniform float uIgniteArc;
        uniform float uOverdrive;
        uniform float uCollapse;
        uniform vec3 uColCyan;
        uniform vec3 uColMagenta;
        uniform vec3 uColLime;
        uniform vec3 uColGold;
        uniform vec3 uColOrange;
        uniform vec3 uColViolet;
        varying vec2 vUv;
        varying float vColIdx;
        varying float vFade;
        void main() {
          float vis = max(uIgniteArc, max(uIntroRift * 0.95, uCollapse * 0.85));
          if (vis < 0.01) discard;
          // Bright head at vUv.y -> 1 (inward), smooth tapering tail at vUv.y -> 0
          float head = smoothstep(0.55, 0.96, vUv.y) * (1.0 - smoothstep(0.95, 1.0, vUv.y));
          float tail = smoothstep(0.0, 0.82, vUv.y) * (1.0 - smoothstep(0.88, 1.0, vUv.y));
          int idx = int(floor(vColIdx + 0.5));
          vec3 c = uColCyan;
          if (idx == 1) c = uColMagenta;
          else if (idx == 2) c = uColLime;
          else if (idx == 3) c = uColGold;
          else if (idx == 4) c = uColOrange;
          else if (idx == 5) c = uColViolet;
          vec3 col = mix(c, vec3(1.0, 0.98, 0.90), head * 0.78);
          float alpha = (tail * 0.78 + head * 0.65) * vFade * (0.72 + 0.42 * uOverdrive + 0.35 * uCollapse) * vis * (1.0 - smoothstep(0.86, 1.0, uCollapse));
          if (alpha < 0.012) discard;
          gl_FragColor = vec4(col * 1.08, clamp(alpha, 0.0, 0.95));
        }
      `})),m=new t.InstancedMesh(s,p,c),h=new t.Matrix4;for(let e=0;e<c;e++)m.setMatrixAt(e,h);m.frustumCulled=!1,m.renderOrder=21,this.microStreaksMesh=m,this.tiltedGroup.add(m)}_buildInstantWhiteHotFlash(){let e=this._track(new t.PlaneGeometry(21,21,1,1)),n=this._regMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!1,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uTime:{value:0},uFlashT:{value:-1},uFlashStrength:{value:0},uTiltRad:{value:t.MathUtils.degToRad(this.params.tiltDeg)},uFlareIntensity:{value:this.params.flareIntensity},uColGold:{value:this.params.colors.gold},uColCyan:{value:this.params.colors.cyan},uColMagenta:{value:this.params.colors.magenta}},vertexShader:`
        varying vec2 vLocal;
        void main() {
          vLocal = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        uniform float uFlashT;
        uniform float uFlashStrength;
        uniform float uTiltRad;
        uniform float uFlareIntensity;
        uniform vec3 uColGold;
        uniform vec3 uColCyan;
        uniform vec3 uColMagenta;
        varying vec2 vLocal;

        void main() {
          if (uFlashT < 0.0 || uFlashT >= 1.0 || uFlashStrength < 0.005) discard;
          float t = clamp(uFlashT, 0.0, 1.0);
          float r = length(vLocal);
          float ang = atan(vLocal.y, vLocal.x);

          // Rotate aligned to black hole's diagonal tilt axis
          float ca = cos(uTiltRad), sa = sin(uTiltRad);
          vec2 rp = vec2(vLocal.x * ca + vLocal.y * sa, -vLocal.x * sa + vLocal.y * ca);

          // Soft radial boundary so quad edges are 100% invisible at any aspect ratio
          float quadEnv = 1.0 - smoothstep(5.4, 9.8, r);
          if (quadEnv < 0.004) discard;

          // Instant peak at t=0 (zero ramp!), smooth cubic ease-out growth & punchy decay
          float easeOut = 1.0 - pow(1.0 - t, 2.3);
          float coreEnv = exp(-t * 8.8);
          float rayEnv = exp(-t * 4.9) * (1.0 - smoothstep(0.66, 1.0, t));
          float bloomEnv = exp(-t * 4.1) * (1.0 - smoothstep(0.74, 1.0, t));

          // Expanding white-hot core + soft Level-2 prismatic outer bloom
          float coreR = mix(1.72, 0.30, easeOut);
          float hotCore = exp(-(r * r) / max(coreR * coreR, 0.04)) * 2.15 * coreEnv;
          float outerBloom = exp(-r * mix(0.42, 0.68, t)) * 0.76 * bloomEnv * quadEnv;

          // Razor-sharp asymmetric starlight needle spikes with prismatic rainbow shoulders!
          float rayGrowth = mix(0.72, 1.50, easeOut);
          float aRel = ang - uTiltRad;
          float s1 = pow(abs(cos(aRel * 4.0)), 38.0);
          float s2 = pow(abs(cos(aRel * 7.0 + 0.65)), 48.0) * 0.88;
          float s3 = pow(abs(cos(aRel * 11.0 - 0.90)), 58.0) * 0.72;
          float s4 = pow(abs(cos(aRel * 15.0 + 0.32)), 64.0) * 0.52;
          float rayMask = s1 * exp(-r / (6.8 * rayGrowth))
                        + s2 * exp(-r / (5.2 * rayGrowth))
                        + s3 * exp(-r / (3.9 * rayGrowth))
                        + s4 * exp(-r / (3.1 * rayGrowth));
          float rays = rayMask * smoothstep(0.16, 0.72, r) * 2.05 * rayEnv * quadEnv;

          // Crisp anamorphic cosmic cross-spears (diagonal disk slash + polar flare)
          float spearH = exp(-abs(rp.y) * mix(10.5, 38.0, t)) * exp(-abs(rp.x) / (7.8 * rayGrowth)) * 1.95 * rayEnv * quadEnv;
          float spearV = exp(-abs(rp.x) * mix(12.0, 42.0, t)) * exp(-abs(rp.y) / (6.5 * rayGrowth)) * 1.50 * rayEnv * quadEnv;

          vec3 whiteHot = vec3(1.0, 0.99, 0.96);
          vec3 rayPrism = mix(uColCyan, uColMagenta, 0.5 + 0.5 * sin(aRel * 3.0 + 0.8));
          rayPrism = mix(rayPrism, uColGold, 0.35 * (0.5 + 0.5 * cos(aRel * 5.0)));
          vec3 col = whiteHot * (hotCore + (spearH + spearV) * 0.92 + rays * 0.82);
          col += mix(uColGold, mix(uColMagenta, uColCyan, 0.5 + 0.5 * sin(aRel * 2.0)), smoothstep(1.0, 4.8, r)) * outerBloom * 1.05;
          col += rayPrism * rays * smoothstep(0.8, 4.2, r) * 0.95;
          col += uColCyan * exp(-abs(rp.y) * mix(6.5, 24.0, t)) * exp(-abs(rp.x - 1.8 * rayGrowth) * 0.45) * 1.45 * rayEnv * quadEnv;
          col += uColMagenta * exp(-abs(rp.y) * mix(6.5, 24.0, t)) * exp(-abs(rp.x + 1.8 * rayGrowth) * 0.45) * 1.45 * rayEnv * quadEnv;

          float alpha = clamp((hotCore + outerBloom + rays + spearH + spearV) * uFlashStrength * clamp(uFlareIntensity * 0.92, 0.0, 2.0), 0.0, 1.0);
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col * uFlashStrength * mix(0.55, 1.45, clamp((uFlareIntensity / 1.2) * 0.5, 0.0, 1.0)), alpha);
        }
      `}));this.instantFlashMesh=new t.Mesh(e,n),this.instantFlashMesh.renderOrder=36,this.group.add(this.instantFlashMesh)}_buildRotatingBrokenArcs(){let e=new Float32Array(2100),n=new Float32Array(1400),r=new Float32Array(2800),i=new Uint16Array(2016),a=73319,o=()=>((a=a*16807%0x7fffffff)-1)/0x7ffffffe,s=0,c=0;for(let t=0;t<14;t++){let a=s,l=o()*Math.PI*2,u=.95+o()*1.45,d=2.1+o()*2.6,f=.075+o()*.125,p=(o()-.5)*1.65,m=(o()-.5)*1.65,h=Math.cos(p),g=Math.sin(p),_=Math.cos(m),v=Math.sin(m),y=(t%2==0?1:-1)*(2.8+o()*2.2),b=1.45+o()*1.25,x=o()*.18,S=t%4;for(let t=0;t<=24;t++){let i=t/24,a=l+i*u,o=Math.sin(i**.72*Math.PI);for(let t=0;t<2;t++){let c=t,l=d+(c-.5)*2*f*(.15+.85*o),u=Math.cos(a)*l,p=Math.sin(a)*l,m=p*h-0*g,C=p*g+0*h,w=u*_+C*v,T=-u*v+C*_;e[s*3]=w,e[s*3+1]=m,e[s*3+2]=T,n[s*2]=i,n[s*2+1]=c,r[s*4]=y,r[s*4+1]=b,r[s*4+2]=x,r[s*4+3]=S,s++}}for(let e=0;e<24;e++){let t=a+e*2,n=t+1,r=t+2,o=t+3;i[c++]=t,i[c++]=n,i[c++]=r,i[c++]=n,i[c++]=o,i[c++]=r}}let l=this._track(new t.BufferGeometry);l.setAttribute(`position`,new t.BufferAttribute(e,3)),l.setAttribute(`uv`,new t.BufferAttribute(n,2)),l.setAttribute(`aMeta`,new t.BufferAttribute(r,4)),l.setIndex(new t.BufferAttribute(i,1));let u=this._regMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uArcT:{value:-1},uArcIntensity:{value:0},uArcExpand:{value:1},uBrush:{value:this._brushTex},uColGold:{value:this.params.colors.gold},uColCyan:{value:this.params.colors.cyan},uColMagenta:{value:this.params.colors.magenta},uColLime:{value:this.params.colors.lime}},vertexShader:`
        attribute vec4 aMeta;
        uniform float uArcT;
        uniform float uArcExpand;
        varying vec2 vUv;
        varying float vLocalT;
        varying float vPal;
        void main() {
          vUv = uv;
          vPal = aMeta.w;
          float lt = clamp((uArcT - aMeta.z) / max(1.0 - aMeta.z, 0.1), 0.0, 1.0);
          vLocalT = lt;
          // Smooth cubic ease-out burst: explosive launch velocity + silky continuous deceleration!
          float easeOut = 1.0 - pow(1.0 - lt, 2.6);
          float spin = easeOut * aMeta.x * (1.0 + 0.38 * max(uArcExpand - 1.0, 0.0));
          float cs = cos(spin), sn = sin(spin);
          float expand = mix(0.46, aMeta.y * uArcExpand, easeOut);
          vec3 p = position * expand;
          p.xy = mat2(cs, -sn, sn, cs) * p.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,fragmentShader:`
        uniform float uArcT;
        uniform float uArcIntensity;
        uniform sampler2D uBrush;
        uniform vec3 uColGold;
        uniform vec3 uColCyan;
        uniform vec3 uColMagenta;
        uniform vec3 uColLime;
        varying vec2 vUv;
        varying float vLocalT;
        varying float vPal;
        void main() {
          if (uArcT < 0.0 || uArcT >= 1.0 || uArcIntensity < 0.01 || vLocalT <= 0.001 || vLocalT >= 0.99) discard;
          // Trailing tail visibly shortens & erodes forward toward the leading edge (u -> 1)
          float tailCut = smoothstep(0.14, 0.95, vLocalT) * 0.92;
          if (vUv.x < tailCut) discard;
          float tailMask = smoothstep(tailCut, min(tailCut + 0.20, 0.99), vUv.x);
          float headMask = 1.0 - smoothstep(0.88, 1.0, vUv.x);
          float n = texture2D(uBrush, vec2(fract(vUv.x * 3.0 - vLocalT * 2.2), vUv.y * 1.4)).g;
          float ridge = texture2D(uBrush, vec2(fract(vUv.x * 4.0 - vLocalT * 2.8), vUv.y)).a;

          // Asymmetric razor-sharp anime slash profile (blazing leading edge + fibrous trailing plasma)
          float bladeCore = exp(-pow((vUv.y - 0.32) / 0.14, 2.0));
          float bladeTrail = smoothstep(0.05, 0.32, vUv.y) * (1.0 - smoothstep(0.32, 0.98, vUv.y)) * (0.28 + 0.85 * ridge);
          float erode = smoothstep(0.15 + vLocalT * 0.55, 0.68 + vLocalT * 0.25, n * 0.55 + ridge * 0.65);

          vec3 base = uColCyan;
          if (vPal > 2.5) base = uColLime;
          else if (vPal > 1.5) base = uColGold;
          else if (vPal > 0.5) base = uColMagenta;

          float headHot = smoothstep(0.58, 0.96, vUv.x);
          vec3 col = mix(base * 1.25, vec3(1.0, 0.99, 0.92), clamp(bladeCore * 0.82 + headHot * 0.55, 0.0, 0.95));

          float env = smoothstep(0.0, 0.025, vLocalT) * (1.0 - smoothstep(0.55, 1.0, vLocalT));
          float alpha = (bladeCore * 0.95 + bladeTrail * erode * 0.85) * tailMask * headMask * env * uArcIntensity;
          if (alpha < 0.015) discard;
          gl_FragColor = vec4(col * 1.42, clamp(alpha, 0.0, 0.98));
        }
      `}));this.brokenArcsMesh=new t.Mesh(l,u),this.brokenArcsMesh.renderOrder=26,this.tiltedGroup.add(this.brokenArcsMesh)}_buildRainbowPrismFan(){let e=this._track(new t.RingGeometry(1.55,5.85,72,1)),n=this._regMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uTime:{value:0},uIgniteArc:{value:1},uOverdrive:{value:0},uCollapse:{value:0},uPulse:{value:0},uTiltRad:{value:t.MathUtils.degToRad(this.params.tiltDeg)},uFlareIntensity:{value:this.params.flareIntensity},uColGold:{value:this.params.colors.gold},uColCyan:{value:this.params.colors.cyan},uColMagenta:{value:this.params.colors.magenta},uColLime:{value:this.params.colors.lime},uColViolet:{value:this.params.colors.violet},uColOrange:{value:this.params.colors.orange}},vertexShader:`
        varying vec2 vLocal;
        void main() {
          vLocal = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uIgniteArc;
        uniform float uOverdrive;
        uniform float uCollapse;
        uniform float uPulse;
        uniform float uTiltRad;
        uniform float uFlareIntensity;
        uniform vec3 uColGold;
        uniform vec3 uColCyan;
        uniform vec3 uColMagenta;
        uniform vec3 uColLime;
        uniform vec3 uColViolet;
        uniform vec3 uColOrange;
        varying vec2 vLocal;
        void main() {
          if (uIgniteArc < 0.02) discard;
          float r = length(vLocal);
          float ang = atan(vLocal.y, vLocal.x) - uTiltRad;

          // Silky organic prismatic optical diffraction rays (zero cogwheel sawtooth!)
          float fan1 = exp(-pow(sin((ang - 0.12) * 0.5), 2.0) * 6.5);
          float fan2 = exp(-pow(sin((ang - 3.26) * 0.5), 2.0) * 6.5);
          float fans = fan1 + fan2 * 0.92;
          float rayA = pow(0.5 + 0.5 * sin(ang * 13.0 + uTime * 1.1), 2.2);
          float rayB = pow(0.5 + 0.5 * sin(ang * 23.0 - uTime * 1.7 + 1.4), 2.6);
          float rayC = pow(0.5 + 0.5 * cos(ang * 7.0 + uTime * 0.6), 1.6);
          float fineRays = 0.18 + 0.52 * rayA + 0.42 * rayB;
          float rMax = 3.45 + 1.65 * rayC + 0.75 * rayA;
          float radialEnv = smoothstep(1.60, 2.35, r) * (1.0 - smoothstep(2.45, rMax, r));

          float spec = fract(ang * 0.65 + (r - 1.55) * 0.10 + uTime * 0.18);
          vec3 rainbow = mix(uColOrange, uColGold, smoothstep(0.0, 0.18, spec));
          rainbow = mix(rainbow, uColLime, smoothstep(0.18, 0.36, spec));
          rainbow = mix(rainbow, uColCyan, smoothstep(0.36, 0.58, spec));
          rainbow = mix(rainbow, uColViolet, smoothstep(0.58, 0.78, spec));
          rainbow = mix(rainbow, uColMagenta, smoothstep(0.78, 1.0, spec));

          float alpha = fans * fineRays * radialEnv * 0.36 * clamp(uFlareIntensity * 0.85, 0.0, 2.0)
                      * (1.0 + 0.65 * uOverdrive + 0.50 * uPulse) * uIgniteArc * (1.0 - smoothstep(0.72, 0.99, uCollapse));
          if (alpha < 0.008) discard;
          gl_FragColor = vec4(rainbow * 1.15, clamp(alpha, 0.0, 0.88));
        }
      `}));this.prismFanMesh=new t.Mesh(e,n),this.prismFanMesh.renderOrder=9,this.coreGroup.add(this.prismFanMesh)}_buildJewelStarFlares(){let e=this._track(new t.PlaneGeometry(1,1)),n=new Float32Array(128),r=new Float32Array(96),i=[[2.55,1.65,.55,3.65],[-2.65,-1.68,.55,3.1],[3.85,2.45,.42,2.45],[-1.75,4.35,.6,2.85],[1.85,-4.15,.6,2.35],[-4.1,.45,.48,2.15]],a=9103,o=()=>((a=a*16807%0x7fffffff)-1)/0x7ffffffe;for(let e=0;e<32;e++){if(e<i.length)n[e*4]=i[e][0],n[e*4+1]=i[e][1],n[e*4+2]=i[e][2],n[e*4+3]=i[e][3];else{let t=o()*Math.PI*2,r=2.6+o()*5.2;n[e*4]=Math.cos(t)*r,n[e*4+1]=Math.sin(t)*r,n[e*4+2]=(o()-.5)*2.2,n[e*4+3]=e<16?1.15+o()*.85:.55+o()*.65}r[e*3]=o()*Math.PI*2,r[e*3+1]=e<6?.558:(o()-.5)*.7,r[e*3+2]=e%4}e.setAttribute(`aFlare`,new t.InstancedBufferAttribute(n,4)),e.setAttribute(`aMeta`,new t.InstancedBufferAttribute(r,3));let s=this._regMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uTime:{value:0},uPhaseTime:{value:0},uIgniteDisk:{value:1},uOverdrive:{value:0},uCollapse:{value:0},uPulse:{value:0},uFlareIntensity:{value:this.params.flareIntensity},uColCyan:{value:this.params.colors.cyan},uColMagenta:{value:this.params.colors.magenta},uColGold:{value:this.params.colors.gold}},vertexShader:`
        attribute vec4 aFlare;
        attribute vec3 aMeta;
        uniform float uTime;
        uniform float uPhaseTime;
        uniform float uOverdrive;
        uniform float uCollapse;
        uniform float uPulse;
        varying vec2 vUv;
        varying float vTwinkle;
        varying float vRot;
        void main() {
          vUv = uv;
          float fAng = -uPhaseTime * (0.14 + 0.20 * fract(aMeta.x * 1.7));
          float fc = cos(fAng), fs = sin(fAng);
          vec3 fPos = aFlare.xyz * (1.0 - 0.52 * uCollapse);
          fPos.xy = mat2(fc, -fs, fs, fc) * fPos.xy;
          fPos.z += sin(uTime * 2.4 + aMeta.x) * 0.28;

          vRot = aMeta.y + sin(uTime * 2.6 + aMeta.x) * 0.18;
          vTwinkle = 0.64 + 0.46 * sin(uTime * 6.5 + aMeta.x);
          vec4 mvCenter = modelViewMatrix * vec4(fPos, 1.0);
          float modelScale = max(length(modelMatrix[0].xyz), 0.0001);
          float sc = aFlare.w * (1.0 + 0.55 * uOverdrive + 0.35 * uPulse) * (0.86 + 0.22 * sin(uTime * 4.8 + aMeta.x)) * modelScale;
          vec3 mvFO = (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          vTwinkle *= smoothstep(1.18, 1.52, length(mvCenter.xy - mvFO.xy) / modelScale);
          mvCenter.xy += position.xy * sc;
          gl_Position = projectionMatrix * mvCenter;
        }
      `,fragmentShader:`
        uniform float uIgniteDisk;
        uniform float uOverdrive;
        uniform float uCollapse;
        uniform float uFlareIntensity;
        uniform vec3 uColCyan;
        uniform vec3 uColMagenta;
        uniform vec3 uColGold;
        varying vec2 vUv;
        varying float vTwinkle;
        varying float vRot;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float c = cos(vRot), s = sin(vRot);
          vec2 rp = mat2(c, -s, s, c) * p;
          float d = length(p);
          if (d > 1.0) discard;

          float edgeEnv = 1.0 - smoothstep(0.62, 0.96, d);
          float spikeH = exp(-abs(rp.y) * 40.0) * exp(-abs(rp.x) * 1.45) * edgeEnv;
          float spikeV = exp(-abs(rp.x) * 38.0) * exp(-abs(rp.y) * 2.85) * edgeEnv;
          float diag1 = exp(-abs(rp.x + rp.y) * 34.0) * exp(-abs(rp.x - rp.y) * 5.2) * 0.48 * edgeEnv;
          float diag2 = exp(-abs(rp.x - rp.y) * 34.0) * exp(-abs(rp.x + rp.y) * 5.2) * 0.48 * edgeEnv;
          float core = exp(-d * d * 38.0) * 1.05;

          vec3 col = vec3(1.0, 0.99, 0.95) * (core + (spikeH + spikeV) * 0.78);
          col += uColCyan * exp(-abs(rp.y) * 24.0) * exp(-abs(rp.x - 0.28) * 3.0) * 1.08 * edgeEnv;
          col += uColMagenta * exp(-abs(rp.y) * 24.0) * exp(-abs(rp.x + 0.28) * 3.0) * 1.08 * edgeEnv;
          col += uColGold * (diag1 + diag2) * 0.95;

          float mask = clamp(core + spikeH + spikeV + diag1 + diag2, 0.0, 1.0);
          float alpha = mask * vTwinkle * clamp(uFlareIntensity * 0.90, 0.0, 2.0)
                      * (0.95 + 0.50 * uOverdrive) * uIgniteDisk * (1.0 - smoothstep(0.80, 1.0, uCollapse));
          if (alpha < 0.012) discard;
          gl_FragColor = vec4(col * min(alpha, 1.3), clamp(alpha, 0.0, 0.98));
        }
      `})),c=new t.InstancedMesh(e,s,32),l=new t.Matrix4;for(let e=0;e<32;e++)c.setMatrixAt(e,l);c.frustumCulled=!1,c.renderOrder=30,this.starFlaresMesh=c,this.group.add(c)}_buildSingularityRiftAndNova(){let e=this._track(new t.PlaneGeometry(23,23,1,1)),n=this._regMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!1,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uTime:{value:0},uIntroRift:{value:0},uPinch:{value:0},uIntroBurst:{value:0},uCollapse:{value:0},uFinale:{value:0},uFinaleIntensity:{value:this.params.finaleIntensity},uTiltRad:{value:t.MathUtils.degToRad(this.params.tiltDeg)},uBrush:{value:this._brushTex},uColGold:{value:this.params.colors.gold},uColCyan:{value:this.params.colors.cyan},uColMagenta:{value:this.params.colors.magenta},uColLime:{value:this.params.colors.lime},uColViolet:{value:this.params.colors.violet}},vertexShader:`
        varying vec2 vLocal;
        void main() {
          vLocal = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uIntroRift;
        uniform float uPinch;
        uniform float uIntroBurst;
        uniform float uCollapse;
        uniform float uFinale;
        uniform float uFinaleIntensity;
        uniform float uTiltRad;
        uniform sampler2D uBrush;
        uniform vec3 uColGold;
        uniform vec3 uColCyan;
        uniform vec3 uColMagenta;
        uniform vec3 uColLime;
        uniform vec3 uColViolet;
        varying vec2 vLocal;

        void main() {
          if (uIntroRift < 0.005 && uIntroBurst < 0.005 && uCollapse < 0.15 && uFinale < 0.005) discard;

          vec2 p = vLocal;
          float r = length(p);
          float ang = atan(p.y, p.x);
          float u = fract(ang / 6.2831853 + 0.5);

          float ca = cos(uTiltRad), sa = sin(uTiltRad);
          vec2 rp = vec2(p.x * ca + p.y * sa, -p.x * sa + p.y * ca);

          float logR = log(max(r, 0.06));
          float spiralU = fract(u * 2.0 + logR * 0.48 - uTime * 0.65);
          float b1 = texture2D(uBrush, vec2(fract(u * 3.0 - uTime * 0.65), fract(r * 0.22))).r;
          float b2 = texture2D(uBrush, vec2(spiralU, fract(r * 0.34))).g;
          float ridge = texture2D(uBrush, vec2(fract(u * 4.0 + logR * 0.58 - uTime * 0.85), fract(r * 0.26))).a;
          float dryArc = smoothstep(0.20, 0.72, b1 * 0.48 + b2 * 0.56);

          vec3 col = vec3(0.0);
          float totalA = 0.0;

          // Act 1A: Dimensional Rift Tear + Violent Inward Suction + 0.12s Vacuum Compression Pinch!
          if (uIntroRift > 0.005) {
            float env = smoothstep(0.0, 0.10, uIntroRift) * (1.0 - smoothstep(0.96, 1.0, uIntroRift));
            float compress = mix(1.0, 0.22, uPinch);
            float riftLen = mix(0.65, 6.2, smoothstep(0.04, 0.72, uIntroRift)) * compress;
            float riftMain = exp(-abs(rp.y) * mix(22.0, 42.0, uPinch)) * exp(-abs(rp.x) / max(riftLen, 0.15));
            float riftCross = exp(-abs(rp.x) * mix(24.0, 42.0, uPinch)) * exp(-abs(rp.y) / (riftLen * 0.42)) * 0.65;
            // Blinding compressed singularity speck during vacuum hit-stop!
            float pinpoint = exp(-r * r * mix(14.0, 1.8, uIntroRift)) * (1.25 + 1.15 * uPinch);

            float inR = mix(7.2, 0.18, pow(uIntroRift, 1.35));
            float inRing = exp(-pow((r - inR) / 0.22, 2.0)) * (0.28 + 0.95 * dryArc);
            float spiralStreams = smoothstep(0.45, 0.85, ridge) * pow(0.5 + 0.5 * sin((ang + logR * 2.8) * 6.0 - uTime * 8.5), 2.2);
            float streamEnv = smoothstep(inR + 3.0, inR * 0.55, r) * smoothstep(0.14, 0.85, r) * (1.0 - 0.65 * uPinch);

            vec3 riftCol = mix(uColGold, vec3(1.0, 0.99, 0.92), smoothstep(0.0, 0.45, riftMain + pinpoint));
            riftCol += uColCyan * exp(-abs(rp.y) * 16.0) * exp(-abs(rp.x - 1.4 * compress) * 0.55) * 0.95;
            riftCol += uColMagenta * exp(-abs(rp.y) * 16.0) * exp(-abs(rp.x + 1.4 * compress) * 0.55) * 0.95;

            vec3 swirlCol = mix(uColCyan, uColMagenta, 0.5 + 0.5 * sin(ang * 2.0 + logR * 3.0 - uTime * 5.5));
            swirlCol = mix(swirlCol, uColGold, 0.35 * smoothstep(0.55, 0.90, b2));

            col += riftCol * (riftMain + riftCross + pinpoint) * env * 1.25;
            col += swirlCol * (inRing * 1.05 + spiralStreams * streamEnv * 0.95) * env;
            totalA += (riftMain + riftCross + pinpoint + inRing + spiralStreams * streamEnv * 0.78) * env;
          }

          // Act 1B: Sweeping Relativistic Rupture Shockwave
          if (uIntroBurst > 0.005) {
            float tB = clamp(uIntroBurst, 0.0, 1.0);
            float fadeB = (1.0 - smoothstep(0.48, 1.0, tB));
            float burstR = mix(1.20, 8.6, pow(tB, 0.62)) + (b1 - 0.5) * 0.48;
            float dB = r - burstR;
            float sweepArc = smoothstep(0.16, 0.68, b1 * 0.48 + ridge * 0.62);
            float shock = exp(-pow(dB / (dB > 0.0 ? 0.10 : 0.56), 2.0)) * sweepArc * smoothstep(1.18, 1.40, r);

            float specB = fract(u * 2.0 + tB * 0.6);
            vec3 burstCol = mix(uColGold * 1.18, uColCyan * 1.20, smoothstep(0.0, 0.42, specB));
            burstCol = mix(burstCol, uColMagenta * 1.22, smoothstep(0.42, 0.80, specB));
            burstCol = mix(burstCol, uColLime * 1.10, smoothstep(0.80, 1.0, specB));

            col += burstCol * shock * fadeB * 1.45;
            totalA += shock * fadeB;
          }

          // Act 3: Accelerating Implosion Ring + Razor Diamond Singularity Pinch right into detonation
          if (uCollapse > 0.14 && uFinale < 0.015) {
            float cEnv = smoothstep(0.14, 0.82, uCollapse) * (1.0 - smoothstep(0.0, 0.015, uFinale));
            float inR = mix(3.9, 0.14, uCollapse);
            float inRing = exp(-pow((r - inR) / mix(0.46, 0.18, uCollapse), 2.0)) * (0.52 + 0.58 * dryArc);
            // Razor-tight blinding diamond pinpoint (never a flat marshmallow circle!)
            float pinchCore = exp(-r * r * mix(6.5, 16.0, uPinch)) * (smoothstep(0.50, 1.0, uCollapse) * 1.45 + uPinch * 1.85);
            float pinchHalo = exp(-r * 1.85) * (smoothstep(0.55, 1.0, uCollapse) * 0.65 + uPinch * 0.85);
            float pinchBladeH = exp(-abs(rp.y) * 26.0) * exp(-abs(rp.x) / (1.8 + 3.4 * uPinch)) * uPinch;
            float pinchBladeV = exp(-abs(rp.x) * 28.0) * exp(-abs(rp.y) / (1.2 + 2.4 * uPinch)) * uPinch;
            vec3 hawkingCol = mix(uColGold, mix(uColCyan, uColMagenta, 0.5 + 0.5 * sin(ang * 3.0 + uTime * 8.0)), 0.55);
            col += hawkingCol * (inRing * cEnv * 1.40 + pinchHalo * 1.35)
                 + vec3(1.0, 0.99, 0.94) * (pinchCore + (pinchBladeH + pinchBladeV) * 1.45)
                 + uColCyan * exp(-abs(rp.y) * 14.0) * exp(-abs(rp.x - 1.2) * 0.6) * uPinch * 1.10
                 + uColMagenta * exp(-abs(rp.y) * 14.0) * exp(-abs(rp.x + 1.2) * 0.6) * uPinch * 1.10;
            totalA += inRing * cEnv * 0.92 + pinchCore + pinchHalo * 0.72 + (pinchBladeH + pinchBladeV) * 0.90;
          }

          // Act 4: Dual Staggered Supernova Shockwaves + Radial Blast Speedlines (smooth cubic ease-out, spotless by 9.95s)
          if (uFinale > 0.002 && uFinale < 0.96 && uFinaleIntensity > 0.005) {
            float finScale = clamp(uFinaleIntensity, 0.0, 2.0);
            float quadEnv = 1.0 - smoothstep(8.4, 11.2, r);
            float organicWobble1 = sin(ang * 5.0 + uFinale * 4.0) * 0.14 + cos(ang * 9.0 - uFinale * 3.0) * 0.07;
            float organicWobble2 = cos(ang * 6.0 - uFinale * 5.0) * 0.12 + sin(ang * 10.0 + uFinale * 2.5) * 0.06;

            // Primary blazing white-gold -> rainbow supernova shockwave (alias-free smooth crest!)
            float t1 = clamp(uFinale / 0.72, 0.0, 1.0);
            float e1 = 1.0 - pow(1.0 - t1, 2.6);
            float fade1 = (1.0 - smoothstep(0.46, 0.98, t1)) * quadEnv * finScale;
            float r1 = mix(0.35, 10.2, e1) + organicWobble1;
            float d1 = r - r1;
            float wave1 = exp(-pow(d1 / (d1 > 0.0 ? 0.20 : 0.84), 2.0)) * (0.48 + 0.78 * dryArc);
            float crest1 = exp(-pow(d1 / 0.14, 2.0)) * 1.15;

            float spec1 = fract(u * 2.0 + r * 0.12 - t1 * 0.85);
            vec3 col1 = mix(uColGold * 1.25, uColCyan * 1.28, smoothstep(0.0, 0.34, spec1));
            col1 = mix(col1, uColMagenta * 1.28, smoothstep(0.34, 0.68, spec1));
            col1 = mix(col1, uColLime * 1.18, smoothstep(0.68, 1.0, spec1));
            col1 = mix(col1, vec3(1.0, 0.99, 0.94), clamp(crest1 * 0.78, 0.0, 0.92));

            col += col1 * (wave1 * 1.55 + crest1 * 0.85) * fade1;
            totalA += (wave1 + crest1 * 0.65) * fade1;

            // Secondary harmonic aftershock ring (0.085s behind primary for double-punch anime weight!)
            if (uFinale > 0.065) {
              float t2 = clamp((uFinale - 0.065) / 0.78, 0.0, 1.0);
              float e2 = 1.0 - pow(1.0 - t2, 2.4);
              float fade2 = smoothstep(0.0, 0.05, t2) * (1.0 - smoothstep(0.44, 0.96, t2)) * quadEnv * finScale;
              float r2 = mix(0.24, 8.6, e2) + organicWobble2;
              float d2 = r - r2;
              float wave2 = exp(-pow(d2 / (d2 > 0.0 ? 0.17 : 0.66), 2.0)) * (0.44 + 0.72 * ridge);
              vec3 col2 = mix(uColViolet * 1.25, uColCyan * 1.25, 0.5 + 0.5 * sin(ang * 3.0 - t2 * 5.0));
              col2 = mix(col2, uColGold * 1.22, smoothstep(0.55, 0.92, ridge));
              col += col2 * wave2 * fade2 * 1.38;
              totalA += wave2 * fade2 * 0.85;
            }

            // Blazing 360-degree radial impact burst rays at initial detonation (0..0.44s)
            if (uFinale < 0.38) {
              float tR = clamp(uFinale / 0.38, 0.0, 1.0);
              float eR = 1.0 - pow(1.0 - tR, 2.4);
              float raySpan = mix(1.4, 9.6, eR);
              float rayInner = mix(0.15, 3.8, tR);
              float rayRadEnv = smoothstep(rayInner, rayInner + 1.4, r) * (1.0 - smoothstep(raySpan * 0.55, raySpan, r)) * quadEnv;
              float burstPattern = pow(0.5 + 0.5 * sin(ang * 24.0 + 0.7), 6.0) * 0.75
                                 + pow(0.5 + 0.5 * sin(ang * 37.0 - 1.3), 8.0) * 0.65;
              float rayFade = (1.0 - smoothstep(0.18, 1.0, tR)) * finScale;
              vec3 rayCol = mix(vec3(1.0, 0.99, 0.92), mix(uColCyan, uColMagenta, 0.5 + 0.5 * sin(ang * 4.0)), smoothstep(1.5, 6.5, r));
              float rayVal = burstPattern * rayRadEnv * rayFade * 1.45;
              col += rayCol * rayVal;
              totalA += rayVal * 0.78;
            }

            // Smooth central white-hot afterglow dissolving cleanly
            float tailStar = exp(-r * r * mix(1.4, 12.0, clamp(uFinale / 0.45, 0.0, 1.0)))
                           * (1.0 - smoothstep(0.04, 0.42, uFinale)) * 1.15 * finScale;
            col += vec3(1.0, 0.98, 0.92) * tailStar;
            totalA += tailStar;
          }

          if (totalA < 0.01) discard;
          gl_FragColor = vec4(min(col, vec3(2.2)), clamp(totalA, 0.0, 0.98));
        }
      `}));this.eventRingMesh=new t.Mesh(e,n),this.eventRingMesh.renderOrder=32,this.group.add(this.eventRingMesh)}_buildSupernovaStardust(){let e=this._track(new t.PlaneGeometry(1,1)),n=this.quality===`low`?120:this.quality===`medium`?180:240,r=Math.floor(n*.42),i=new Float32Array(n*4),a=new Float32Array(n*4),o=new Float32Array(n),s=61209,c=()=>((s=s*16807%0x7fffffff)-1)/0x7ffffffe;for(let e=0;e<n;e++){let t=e<r,n=c()*Math.PI*2,s=Math.acos(2*c()-1),l=Math.sin(s)*Math.cos(n),u=Math.cos(s)*(t?.78:.85),d=Math.sin(s)*Math.sin(n),f=Math.hypot(l,u,d)||1;i[e*4]=l/f,i[e*4+1]=u/f,i[e*4+2]=d/f,i[e*4+3]=t?4.8+c()*6.8:2.8+c()*7.6,a[e*4]=t?.34+c()*.46:.24+c()*.74,a[e*4+1]=e%6,a[e*4+2]=c()*Math.PI*2,a[e*4+3]=t?.48+c()*.26:.72+c()*.24,o[e]=+!!t}e.setAttribute(`aDir`,new t.InstancedBufferAttribute(i,4)),e.setAttribute(`aMeta`,new t.InstancedBufferAttribute(a,4)),e.setAttribute(`aKind`,new t.InstancedBufferAttribute(o,1));let l=this._regMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!0,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uTime:{value:0},uFinale:{value:0},uFinaleIntensity:{value:this.params.finaleIntensity},uColCyan:{value:this.params.colors.cyan},uColMagenta:{value:this.params.colors.magenta},uColGold:{value:this.params.colors.gold},uColLime:{value:this.params.colors.lime},uColViolet:{value:this.params.colors.violet},uColOrange:{value:this.params.colors.orange}},vertexShader:`
        attribute vec4 aDir;
        attribute vec4 aMeta;
        attribute float aKind;
        uniform float uTime;
        uniform float uFinale;
        varying vec2 vUv;
        varying float vAlpha;
        varying float vPal;
        varying float vKind;
        void main() {
          vUv = uv;
          vPal = aMeta.y;
          vKind = aKind;
          float lt = clamp(uFinale / max(aMeta.w, 0.2), 0.0, 1.0);
          float modelScale = max(length(modelMatrix[0].xyz), 0.0001);

          if (aKind > 0.5) {
            // High-velocity radial blast lances with smooth exponential cosmic drag (zero stall!)
            float dragCurve = (1.0 - exp(-4.2 * lt)) / 0.985004;
            float dist = aDir.w * dragCurve;
            vec3 center = aDir.xyz * dist;
            float speedFactor = exp(-3.2 * lt);
            vAlpha = smoothstep(0.0, 0.03, lt) * (1.0 - smoothstep(0.42, 0.96, lt));

            vec4 mvCenter = modelViewMatrix * vec4(center, 1.0);
            vec3 mvDir = (modelViewMatrix * vec4(aDir.xyz, 0.0)).xyz;
            float xyLen = length(mvDir.xy);
            vec2 rad2D = xyLen > 0.001 ? (mvDir.xy / xyLen) : vec2(1.0, 0.0);
            vec2 perp2D = vec2(-rad2D.y, rad2D.x);
            float foreshorten = clamp(xyLen, 0.25, 1.0);

            float lenSc = aMeta.x * (1.2 + 5.2 * speedFactor * foreshorten) * mix(1.0, 0.32, lt) * modelScale;
            float widSc = aMeta.x * (0.28 + 0.16 * speedFactor) * mix(1.0, 0.45, lt) * modelScale;
            mvCenter.xy += rad2D * (position.x * lenSc) + perp2D * (position.y * widSc);
            gl_Position = projectionMatrix * mvCenter;
          } else {
            // Twinkling 3D diamond stardust embers with silky cubic ease-out deceleration
            float easeOut = 1.0 - pow(1.0 - lt, 2.4);
            float dist = aDir.w * easeOut;
            vec3 center = aDir.xyz * dist;
            float drift = 0.48 * (1.0 - pow(1.0 - lt, 1.8));
            center.xy += vec2(-aDir.y, aDir.x) * drift;

            float twinkle = 0.58 + 0.42 * sin(uTime * 12.0 + aMeta.z);
            vAlpha = smoothstep(0.0, 0.05, lt) * (1.0 - smoothstep(0.48, 0.96, lt)) * twinkle;

            vec4 mvCenter = modelViewMatrix * vec4(center, 1.0);
            float sc = aMeta.x * mix(1.25, 0.34, lt) * modelScale;
            mvCenter.xy += position.xy * sc;
            gl_Position = projectionMatrix * mvCenter;
          }
        }
      `,fragmentShader:`
        uniform float uFinaleIntensity;
        uniform vec3 uColCyan;
        uniform vec3 uColMagenta;
        uniform vec3 uColGold;
        uniform vec3 uColLime;
        uniform vec3 uColViolet;
        uniform vec3 uColOrange;
        varying vec2 vUv;
        varying float vAlpha;
        varying float vPal;
        varying float vKind;
        void main() {
          if (vAlpha < 0.015 || uFinaleIntensity < 0.005) discard;
          float finScale = clamp(uFinaleIntensity, 0.0, 2.0);
          float finLum = mix(0.65, 1.35, clamp(finScale * 0.5, 0.0, 1.0));
          int idx = int(floor(vPal + 0.5));
          vec3 c = uColCyan;
          if (idx == 1) c = uColMagenta;
          else if (idx == 2) c = uColGold;
          else if (idx == 3) c = uColLime;
          else if (idx == 4) c = uColViolet;
          else if (idx == 5) c = uColOrange;

          if (vKind > 0.5) {
            float across = abs(vUv.y - 0.5) * 2.0;
            float spine = exp(-across * across * 16.0);
            float glow = exp(-across * across * 3.8) * 0.65;
            float along = smoothstep(0.0, 0.72, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x));
            float headHot = smoothstep(0.58, 0.92, vUv.x) * exp(-across * across * 10.0);
            vec3 col = mix(c * 1.35, vec3(1.0, 0.99, 0.93) * 1.65, clamp(headHot * 0.92 + spine * 0.45, 0.0, 1.0));
            float alpha = clamp((spine + glow) * along * vAlpha * finScale, 0.0, 0.98);
            if (alpha < 0.012) discard;
            gl_FragColor = vec4(col * finLum, alpha);
            return;
          }

          vec2 p = (vUv - 0.5) * 2.0;
          float d = length(p);
          if (d > 1.0) discard;

          float core = exp(-d * d * 18.0);
          float crossSpark = exp(-abs(p.y) * 22.0) * exp(-abs(p.x) * 2.4) + exp(-abs(p.x) * 22.0) * exp(-abs(p.y) * 2.4);
          float softBokeh = exp(-d * d * 3.8) * 0.45;

          vec3 col = vec3(1.0, 0.99, 0.95) * (core + crossSpark * 0.55) + c * (softBokeh + crossSpark * 0.55);
          float alpha = clamp((core + crossSpark * 0.55 + softBokeh) * vAlpha * finScale, 0.0, 0.96);
          if (alpha < 0.012) discard;
          gl_FragColor = vec4(col * 1.28 * finLum, alpha);
        }
      `})),u=new t.InstancedMesh(e,l,n),d=new t.Matrix4;for(let e=0;e<n;e++)u.setMatrixAt(e,d);u.frustumCulled=!1,u.renderOrder=34,this.stardustMesh=u,this.group.add(u)}getPhaseInfo(e=this.time){let t=(e%this.duration+this.duration)%this.duration;return t<.56?{phase:1,label:`Act 1A · 次元裂縫與真空壓縮`}:t<1.85?{phase:1,label:`Act 1B · 奇點白熱爆開與雙極噴流`}:t<7.2?{phase:2,label:`Act 2 · 3D七彩吸積盤與潮汐脈動`}:t<8.74?{phase:3,label:`Act 3 · 空間裂解過載與終極坍縮`}:{phase:4,label:`Act 4 · 反向超新星與星塵餘韻`}}setParam(e,n){if(e in this.params){if(this.params[e]=n,e===`tiltDeg`){let e=t.MathUtils.degToRad(n);this.tiltedGroup.rotation.z=e;for(let t of this._shaderMaterials)t.uniforms.uTiltRad&&(t.uniforms.uTiltRad.value=e)}else if(e===`coreScale`)this.coreGroup.scale.setScalar(n);else if(e===`ribbonIntensity`)for(let e of this._shaderMaterials)e.uniforms.uRibbonIntensity&&(e.uniforms.uRibbonIntensity.value=n);else if(e===`splashIntensity`)for(let e of this._shaderMaterials)e.uniforms.uSplashIntensity&&(e.uniforms.uSplashIntensity.value=n);else if(e===`flareIntensity`)for(let e of this._shaderMaterials)e.uniforms.uFlareIntensity&&(e.uniforms.uFlareIntensity.value=n);else if(e===`jetIntensity`)for(let e of this._shaderMaterials)e.uniforms.uJetIntensity&&(e.uniforms.uJetIntensity.value=n);else if(e===`finaleIntensity`)for(let e of this._shaderMaterials)e.uniforms.uFinaleIntensity&&(e.uniforms.uFinaleIntensity.value=n)}}setColor(e,t){this.params.colors[e]&&this.params.colors[e].set(t)}_computeTimelineState(e){let n=1.54,r=e;if(e>7.2&&e<=8.74){let t=(e-7.2)/n;r=e+2.6*n/3*t*t*t}else e>8.74&&(r=e+2.6*n/3+2.6*(e-8.74));let i=e<.58?t.MathUtils.clamp(e/.56,0,1):0,a=e>=.4&&e<.57?Math.sin(t.MathUtils.clamp((e-.4)/.16,0,1)*Math.PI*.85):0,o=e>=.56&&e<1.48?t.MathUtils.clamp((e-.56)/.92,0,1):0,s=0,c=-1;if(e>=2.25&&e<7.2){let n=(e-2.25)%1.8,r=n/1.8;if(n<.85){let e=n/.85;s=Math.exp(-e*4.2)*t.MathUtils.smoothstep(e,0,.08),c=e}s=Math.max(s,.22*Math.sin(r*Math.PI))}let l=e>7.2&&e<8.74?t.MathUtils.smoothstep(e,7.2,8.1):0,u=t.MathUtils.clamp((e-8.12)/.618,0,1),d=e<8.74?u*u:1,f=e>=8.54&&e<8.74?t.MathUtils.clamp((e-8.54)/.195,0,1)**2:0,p=Math.max(a,f),m=e>=8.74?t.MathUtils.clamp((e-8.74)/1.22,0,1):0,h=this.params.finaleIntensity,g=-1,_=0;e>=.56&&e<.96?(g=(e-.56)/.4,_=1.08):e>=8.74&&e<9.2&&(g=(e-8.74)/.46,_=1.68*h);let v=-1,y=0,b=1;e>=.56&&e<1.46?(v=(e-.56)/.9,b=y=1):e>=8.74&&e<9.58?(v=(e-8.74)/.84,y=1.48*h,b=1.38):c>=0&&c<1&&(v=c,y=.45,b=1);let x=.001;if(e<.56)x=.001;else if(e<.72)x=1.22*(1-(1-(e-.56)/.16)**3);else if(e<1.14){let n=(e-.72)/.42;x=1.22-.22*t.MathUtils.smoothstep(n,0,1)}else e<7.2?x=1:e<8.12?x=1+.08*t.MathUtils.smoothstep(e,7.2,8.12):e<8.74&&(x=Math.max(.001,1.08*(1-u*u)));let S=t.MathUtils.smoothstep(e,.55,.76),C=t.MathUtils.smoothstep(e,.56,.82),w=t.MathUtils.smoothstep(e,.57,1.08),T=t.MathUtils.smoothstep(e,.62,1.28),E=t.MathUtils.smoothstep(e,.64,1.58);return{phaseTime:r,introRift:i,pinch:p,introBurst:o,tidalPulse:s,overdrive:l,collapse:d,finale:m,flashT:g,flashStrength:_,arcT:v,arcIntensity:y,arcExpand:b,coreScaleMult:x,igniteCore:S,igniteJet:C,igniteDisk:w,igniteHalo:T,igniteArc:E}}syncLensingPass(e,n,r){if(!e||!n)return;let i=e.uniforms;this.group.updateWorldMatrix(!0,!1),this.group.getWorldPosition(this._tmpVec3);let a=Math.max(n.position.distanceTo(this._tmpVec3),2.5);this._tmpVec3B.copy(this._tmpVec3).project(n),i.uCenter.value.set(this._tmpVec3B.x*.5+.5,this._tmpVec3B.y*.5+.5),i.uAspect.value=r,this.group.getWorldScale(this._tmpScale);let o=t.MathUtils.degToRad(n.fov||44),s=Math.tan(o*.5)*a,c=1.36*this.params.coreScale*Math.max(this._tmpScale.x,.001);i.uHorizonRadius.value=t.MathUtils.clamp(c/s*.5,.022,.35);let l=(this.time%this.duration+this.duration)%this.duration,u=this._computeTimelineState(l),d=1-t.MathUtils.smoothstep(l,8.7,8.75),f=1-t.MathUtils.smoothstep(l,8.95,9.72),p=0,m=1.2;if(u.introBurst>.005){let e=1-(1-u.introBurst)**2.2;p=Math.sin(u.introBurst*Math.PI)*(1-u.introBurst*.35),m=t.MathUtils.lerp(1.15,4.4,e)}else if(l>=8.74&&l<9.66){let e=t.MathUtils.clamp((l-8.74)/.92,0,1),n=1-(1-e)**2.5;p=Math.sin(Math.min(e*5,1)*Math.PI*.5)*(1-e)**1.25*1.55*this.params.finaleIntensity,m=t.MathUtils.lerp(.85,5.8,n)}else if(u.tidalPulse>.08){let e=(l-2.25)%1.8,n=t.MathUtils.clamp(e/.85,0,1);p=(1-n)*.55,m=t.MathUtils.lerp(1.25,3.6,1-(1-n)**2)}i.uTime.value=this.time*this.params.speed,i.uWarpStrength.value=this.params.warpStrength*(1+.55*u.collapse*d)*f,i.uWarpRadius.value=this.params.warpRadius*(1.18-.25*u.collapse),i.uChromaticStrength.value=this.params.chromaticStrength*(1.15+.72*u.collapse*d+.35*u.tidalPulse+.55*p),i.uIgnite.value=u.igniteCore*d,i.uOverdrive.value=Math.max(u.overdrive,u.collapse*.95,u.tidalPulse*.45)*d,i.uPinch&&(i.uPinch.value=l>8?u.pinch*.35:u.pinch),i.uShockWave&&(i.uShockWave.value=p*f),i.uShockRadius&&(i.uShockRadius.value=m),i.uColorCyan.value.copy(this.params.colors.cyan),i.uColorMagenta.value.copy(this.params.colors.magenta),i.uColorGold.value.copy(this.params.colors.gold)}setTime(e,n){this.time=(e%this.duration+this.duration)%this.duration;let r=this.time,i=this._computeTimelineState(r),a=r*this.params.speed,o=i.phaseTime*this.params.speed,s=i.igniteCore*(1-t.MathUtils.smoothstep(r,8.7,8.75));for(let e=0;e<this._shaderMaterials.length;e++){let t=this._shaderMaterials[e].uniforms;t.uTime&&(t.uTime.value=a),t.uPhaseTime&&(t.uPhaseTime.value=o),t.uIgnite&&(t.uIgnite.value=s),t.uIgniteJet&&(t.uIgniteJet.value=i.igniteJet),t.uIgniteDisk&&(t.uIgniteDisk.value=i.igniteDisk),t.uIgniteHalo&&(t.uIgniteHalo.value=i.igniteHalo),t.uIgniteArc&&(t.uIgniteArc.value=i.igniteArc),t.uOverdrive&&(t.uOverdrive.value=i.overdrive),t.uCollapse&&(t.uCollapse.value=i.collapse),t.uPulse&&(t.uPulse.value=i.tidalPulse),t.uIntroRift&&(t.uIntroRift.value=i.introRift),t.uPinch&&(t.uPinch.value=i.pinch),t.uIntroBurst&&(t.uIntroBurst.value=i.introBurst),t.uFinale&&(t.uFinale.value=i.finale),t.uFlashT&&(t.uFlashT.value=i.flashT),t.uFlashStrength&&(t.uFlashStrength.value=i.flashStrength),t.uArcT&&(t.uArcT.value=i.arcT),t.uArcIntensity&&(t.uArcIntensity.value=i.arcIntensity),t.uArcExpand&&(t.uArcExpand.value=i.arcExpand)}let c=this.params.coreScale*i.coreScaleMult*(1+.032*i.overdrive*(1-i.collapse)*Math.sin(o*7.5)+.035*i.tidalPulse);this.coreGroup.scale.setScalar(c);let l=i.coreScaleMult>.005;this.coreGroup.visible=l;let u=i.finale<.005,d=this.params.jetIntensity>.005,f=this.params.ribbonIntensity>.005,p=this.params.flareIntensity>.005,m=this.params.finaleIntensity>.005;if(this.voidAuraMesh.visible=l&&u,this.photonRing.visible=l&&u&&p,this.prominencesMesh.visible=l&&i.igniteHalo>.005&&i.collapse<.995&&u,this.accretionDisk.visible=i.igniteDisk>.005&&i.collapse<.995&&u&&f,this.bentArchesMesh.visible=i.igniteHalo>.005&&i.collapse<.995&&u,this.polarJetsMesh.visible=i.igniteJet>.005&&i.collapse<.995&&u&&d,this.jetHelicesMesh.visible=i.igniteJet>.005&&i.collapse<.995&&u&&d,this.jetMachRingsMesh.visible=i.igniteJet>.02&&i.collapse<.99&&u&&d,this.allRibbonsMesh.visible=i.igniteArc>.005&&i.collapse<.995&&u&&f,this.spacetimeCracksMesh.visible=(i.introRift>.005||l&&i.collapse<.995)&&u,this.crystalShardsMesh.visible=i.igniteArc>.015&&i.collapse<.995&&u,this.microStreaksMesh.visible=(i.introRift>.005||i.igniteArc>.005||i.collapse>.01)&&i.collapse<.995&&u,this.instantFlashMesh.visible=i.flashT>=0&&i.flashT<1&&i.flashStrength>.005&&p,this.brokenArcsMesh.visible=i.arcT>=0&&i.arcT<1&&i.arcIntensity>.01,this.prismFanMesh.visible=l&&i.igniteArc>.015&&i.collapse<.99&&u&&p,this.starFlaresMesh.visible=i.igniteDisk>.005&&i.collapse<.995&&u&&p,this.eventRingMesh.visible=i.introRift>.005||i.introBurst>.005||i.collapse>.14&&i.finale<.015||i.finale>.002&&i.finale<.96&&m,this.stardustMesh.visible=i.finale>.001&&i.finale<.97&&m,n){this.group.updateWorldMatrix(!0,!1),this.group.getWorldQuaternion(this._tmpInvQuat).invert(),this._tmpQuat.copy(n.quaternion).premultiply(this._tmpInvQuat),this.voidAuraMesh.quaternion.copy(this._tmpQuat),this.photonRing.quaternion.copy(this._tmpQuat),this.prominencesMesh.quaternion.copy(this._tmpQuat),this.prismFanMesh.quaternion.copy(this._tmpQuat),this.eventRingMesh.quaternion.copy(this._tmpQuat),this.instantFlashMesh.quaternion.copy(this._tmpQuat),this.group.getWorldPosition(this._tmpVec3),this._tmpCamDir.subVectors(n.position,this._tmpVec3).applyQuaternion(this._tmpInvQuat).normalize(),this.voidAuraMesh.position.copy(this._tmpCamDir).multiplyScalar(-.65),this.prismFanMesh.position.copy(this._tmpCamDir).multiplyScalar(-.48),this.photonRing.position.copy(this._tmpCamDir).multiplyScalar(.02),this.prominencesMesh.position.copy(this._tmpCamDir).multiplyScalar(.04),this.eventRingMesh.position.copy(this._tmpCamDir).multiplyScalar(.18),this.instantFlashMesh.position.copy(this._tmpCamDir).multiplyScalar(.3),this.tiltedGroup.updateWorldMatrix(!0,!1),this.tiltedGroup.getWorldQuaternion(this._tmpTiltedInvQuat).invert(),this._tmpLocalCam.subVectors(n.position,this._tmpVec3).applyQuaternion(this._tmpTiltedInvQuat).normalize();let e=Math.hypot(this._tmpLocalCam.x,this._tmpLocalCam.z);e>.06&&(this._lastEinsteinAzimuth=Math.atan2(this._tmpLocalCam.x,this._tmpLocalCam.z)),this.einsteinGroup.rotation.y=this._lastEinsteinAzimuth;let r=t.MathUtils.smoothstep(e,.14,.48);this.bentArchesMesh.material.uniforms.uPoleFade&&(this.bentArchesMesh.material.uniforms.uPoleFade.value=r)}}reset(e){this.setTime(0,e)}update(e,t){let n=e>.05?.05:e<0?0:e;this.setTime(this.time+n,t)}dispose(){for(let e of this._disposables)e&&typeof e.dispose==`function`&&e.dispose();this._disposables.length=0,this._shaderMaterials.length=0,this._brushTex&&=(e._releaseSharedBrushTexture(),null)}},m=class{constructor(e,n,r){this.renderer=e,this.postScene=new t.Scene,this.postCam=new t.OrthographicCamera(-1,1,1,-1,0,1),this.quadGeo=new t.PlaneGeometry(2,2);let i={minFilter:t.LinearFilter,magFilter:t.LinearFilter,format:t.RGBAFormat,type:e.extensions.has(`EXT_color_buffer_float`)?t.HalfFloatType:t.UnsignedByteType,depthBuffer:!0,stencilBuffer:!1};this.rtScene=new t.WebGLRenderTarget(Math.max(1,n),Math.max(1,r),i);let a=f.fragmentShader.replace(`gl_FragColor = texture2D(tDiffuse, vUv);
        return;`,`gl_FragColor = texture2D(tDiffuse, vUv);
        #include <colorspace_fragment>
        return;`).replace(`gl_FragColor = vec4(col, 1.0);`,`gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>`);this.lensingMat=new t.ShaderMaterial({depthTest:!1,depthWrite:!1,toneMapped:!1,uniforms:t.UniformsUtils.clone(f.uniforms),vertexShader:f.vertexShader,fragmentShader:a}),this.quad=new t.Mesh(this.quadGeo,this.lensingMat),this.quad.frustumCulled=!1,this.postScene.add(this.quad)}setSize(e,t){this.rtScene.setSize(Math.max(1,e),Math.max(1,t))}render(e,t,n,r,i,a,o,s){let c=this.renderer;c.setRenderTarget(this.rtScene),c.clear(),c.render(e,t),this.lensingMat.uniforms.tDiffuse.value=this.rtScene.texture,n.syncLensingPass(this.lensingMat,t,r/Math.max(1,i)),c.setRenderTarget(a,o,s),c.render(this.postScene,this.postCam)}dispose(){this.rtScene.dispose(),this.quadGeo.dispose(),this.lensingMat.dispose()}};function h(e={}){let t=e.quality===`low`||e.quality===`medium`?e.quality:`high`;return{size:l(e.size,.25,2,1),speed:l(e.speed,.25,2,1),tiltDeg:l(e.tiltDeg,-90,90,32),coreScale:l(e.coreScale,.5,1.8,1),jetIntensity:l(e.jetIntensity,0,2,1),ribbonIntensity:l(e.ribbonIntensity,0,2,1.1),flareIntensity:l(e.flareIntensity,0,2,1.2),finaleIntensity:l(e.finaleIntensity,0,2,1),warpStrength:l(e.warpStrength,0,2,.95),warpRadius:l(e.warpRadius,1.35,3.5,2.25),chromaticStrength:l(e.chromaticStrength,0,1.5,.45),gold:u(e.gold,`#ffca28`),magenta:u(e.magenta,`#ff0099`),cyan:u(e.cyan,`#00e5ff`),lime:u(e.lime,`#a2ff00`),violet:u(e.violet,`#5c12ff`),orange:u(e.orange,`#ff5500`),quality:t}}return e.LocalGravitationalLensingShader=f,e.RAINBOW_BLACK_HOLE=d,e.RainbowBlackHoleVFX=p,e.createRainbowBlackHoleEffect=function(e,n={}){let{duration:r,start:i,end:a}=d,o={start:i,end:a,...e.lifecycle},s=new t.Group;s.name=e.id;let c=h(n),l=0,u=!1,f=null,g=null,_=null,v=new t.Vector2,y=new t.Vector4,b=new t.Vector4,x=null,S=e=>{x&&(s.remove(x.group),x.dispose()),x=new p({duration:r,quality:e.quality,speed:1,tiltDeg:e.tiltDeg,coreScale:e.coreScale,jetIntensity:e.jetIntensity,ribbonIntensity:e.ribbonIntensity,flareIntensity:e.flareIntensity,finaleIntensity:e.finaleIntensity,warpStrength:e.warpStrength,warpRadius:e.warpRadius,chromaticStrength:e.chromaticStrength,colors:{gold:e.gold,magenta:e.magenta,cyan:e.cyan,lime:e.lime,violet:e.violet,orange:e.orange}}),s.add(x.group),s.scale.setScalar(e.size)};S(c);let C=()=>{let e=Math.min(l,r);w.elapsed=e,w.finished=l>=r,w.phase=w.finished?`finished`:e<o.start?`starting`:e>=r-o.end?`ending`:`active`;let t=!w.finished;s.visible=t,t&&x&&x.setTime(e,f)},w={group:s,settings:c,lifecycle:o,duration:r,elapsed:0,phase:`starting`,finished:!1,update(e,t){u||(t&&(f=t),e>0&&Number.isFinite(e)&&(l=Math.min(r,l+e*c.speed),C()))},seek(e,t){u||(t&&(f=t),l=Math.max(0,Math.min(r,Number.isFinite(e)?e:0)),C())},reset(){u||(l=0,C())},setOptions(e={}){if(u)return;let t=h({...c,...e}),n=t.quality!==c.quality;c=t,w.settings=c,s.scale.setScalar(c.size),n?S(c):x&&(x.setParam(`tiltDeg`,c.tiltDeg),x.setParam(`coreScale`,c.coreScale),x.setParam(`jetIntensity`,c.jetIntensity),x.setParam(`ribbonIntensity`,c.ribbonIntensity),x.setParam(`flareIntensity`,c.flareIntensity),x.setParam(`finaleIntensity`,c.finaleIntensity),x.setParam(`warpStrength`,c.warpStrength),x.setParam(`warpRadius`,c.warpRadius),x.setParam(`chromaticStrength`,c.chromaticStrength),x.setColor(`gold`,c.gold),x.setColor(`magenta`,c.magenta),x.setColor(`cyan`,c.cyan),x.setColor(`lime`,c.lime),x.setColor(`violet`,c.violet),x.setColor(`orange`,c.orange)),C()},render(e,t,n){if(f=n,u||!x||!s.visible||w.finished||c.warpStrength<=.001)return!u&&x&&s.visible&&!w.finished&&x.setTime(Math.min(l,r),n),e.render(t,n),!1;x.setTime(Math.min(l,r),n);let i=e.getRenderTarget(),a=e.getActiveCubeFace(),o=e.getActiveMipmapLevel(),d=e.getScissorTest(),p,h;e.getViewport(y),e.getScissor(b),i?(p=i.width,h=i.height):(e.getDrawingBufferSize(v),p=v.x,h=v.y),!_||g!==e?(_?.dispose(),_=new m(e,p,h),g=e):(_.rtScene.width!==p||_.rtScene.height!==h)&&_.setSize(p,h),e.setScissorTest(!1);try{_.render(t,n,x,p,h,i,a,o)}finally{e.setRenderTarget(i,a,o),e.setViewport(y),e.setScissor(b),e.setScissorTest(d)}return!0},dispose(){u||(u=!0,w.finished=!0,w.phase=`finished`,s.visible=!1,s.removeFromParent(),_?.dispose(),_=null,g=null,x&&=(s.remove(x.group),x.dispose(),null))}};return C(),w},e.normalizeRainbowBlackHoleOptions=h,e})({},e),n=t.LocalGravitationalLensingShader;t.RAINBOW_BLACK_HOLE;var r=t.RainbowBlackHoleVFX,i=t.createRainbowBlackHoleEffect;t.normalizeRainbowBlackHoleOptions;var a={size:1,speed:1,tiltDeg:32,coreScale:1,jetIntensity:1,ribbonIntensity:1.1,flareIntensity:1.2,finaleIntensity:1,warpStrength:.95,warpRadius:2.25,chromaticStrength:.45,gold:`#ffca28`,magenta:`#ff0099`,cyan:`#00e5ff`,lime:`#a2ff00`,violet:`#5c12ff`,orange:`#ff5500`,quality:`high`};function o(e={}){return i({id:`rainbow-black-hole`,seed:91211,lifecycle:{start:.56,end:1.26}},{...a,...e})}export{n as LocalGravitationalLensingShader,r as RainbowBlackHoleVFX,o as default,a as defaultOptions};