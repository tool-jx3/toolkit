import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);function l(e,t,n,r){return typeof e==`number`&&Number.isFinite(e)?Math.min(n,Math.max(t,e)):r}let u=Object.freeze({duration:5.5,impact:4.07,start:1.21,end:.55});var d=class e{constructor(e,n){this.duration=u.duration,this.config=Object.assign({primaryColor:`#8828f0`,rimColor:`#ff1fd4`,coreColor:`#f8ecff`,coolColor:`#5e1aff`,warmColor:`#ff1464`,voidColor:`#040108`,scale:1,gravityPower:1,glowIntensity:1,debrisDensity:1,impactPower:1,inkIntensity:1,qualityMode:`cinema`,enableSkyVortex:!0},e),this.group=n,this.sphereHeight=8.36,this.baseRadius=3.96,this.progress=0,this._dummy=new t.Object3D,this._vA=new t.Vector3,this._vB=new t.Vector3,this._vTangent=new t.Vector3,this._vSide=new t.Vector3,this._vCamLocal=new t.Vector3,this._defaultCamPos=new t.Vector3(0,5,13),this._invMat=new t.Matrix4,this._cPrimary=new t.Color(this.config.primaryColor),this._cRim=new t.Color(this.config.rimColor),this._cCore=new t.Color(this.config.coreColor),this._cCool=new t.Color(this.config.coolColor),this._cWarm=new t.Color(this.config.warmColor),this._cVoid=new t.Color(this.config.voidColor),this._lodScale=1,this._uniformSets=[],this._disposables=[],this._initProceduralTextures(),this._buildAllLayers(),this.applyConfig(),this.setProgress(0)}_mulberry32(e){let t=e>>>0;return function(){t|=0,t=t+0x6d2b79f5|0;let e=Math.imul(t^t>>>15,1|t);return(((e=e+Math.imul(e^e>>>7,61|e)^e)^e>>>14)>>>0)/4294967296}}_smoothstep(e,t,n){let r=Math.max(0,Math.min(1,(n-e)/(t-e)));return r*r*(3-2*r)}_easeOutCubic(e){return 1-(1-Math.max(0,Math.min(1,e)))**3}_easeInCubic(e){let t=Math.max(0,Math.min(1,e));return t*t*t}_easeOutBack(e){let t=Math.max(0,Math.min(1,e));return 1+2.45*(t-1)**3+1.45*(t-1)**2}_initProceduralTextures(){if(!e._shared){let n={disposables:[],geos:{}};n.softGlowTex=(e=>{let r=document.createElement(`canvas`);r.width=128,r.height=128;let i=r.getContext(`2d`),a=i.createRadialGradient(64,64,0,64,64,64);e.forEach(([e,t])=>a.addColorStop(e,t)),i.fillStyle=a,i.fillRect(0,0,128,128);let o=new t.CanvasTexture(r);return o.needsUpdate=!0,n.disposables.push(o),o})([[0,`rgba(255,255,255,1.0)`],[.2,`rgba(255,255,255,0.78)`],[.52,`rgba(255,255,255,0.22)`],[1,`rgba(255,255,255,0.0)`]]);let r=document.createElement(`canvas`);r.width=128,r.height=128;let i=r.getContext(`2d`),a=this._mulberry32(90210);for(let e=0;e<16;e++){let e=42+a()*44,t=42+a()*44,n=20+a()*24,r=i.createRadialGradient(e,t,2,e,t,n);r.addColorStop(0,`rgba(210,198,184,0.42)`),r.addColorStop(.55,`rgba(150,138,128,0.22)`),r.addColorStop(1,`rgba(90,82,78,0.0)`),i.fillStyle=r,i.beginPath(),i.arc(e,t,n,0,Math.PI*2),i.fill()}n.dustTex=new t.CanvasTexture(r),n.dustTex.generateMipmaps=!1,n.dustTex.minFilter=t.LinearFilter,n.dustTex.needsUpdate=!0,n.disposables.push(n.dustTex);let o=document.createElement(`canvas`);o.width=256,o.height=256;let s=o.getContext(`2d`),c=s.createImageData(256,256),l=c.data,u=new Float32Array(256),d=new Float32Array(256),f=this._mulberry32(44100);for(let e=0;e<256;e++)u[e]=f(),d[e]=f();let p=(e,t,n,r)=>{let i=(t*r%16+16)%16,a=(n*r%16+16)%16,o=Math.floor(i),s=Math.floor(a),c=(o+1)%16,l=(s+1)%16,u=i-o,d=a-s,f=u*u*(3-2*u),p=d*d*(3-2*d),m=e[s*16+o],h=e[s*16+c],g=e[l*16+o],_=e[l*16+c];return m+(h-m)*f+(g+(_-g)*f-(m+(h-m)*f))*p};for(let e=0;e<256;e++){let t=e/256;for(let n=0;n<256;n++){let r=n/256,i=(e*256+n)*4,a=p(u,r,t,4)*.65+p(u,r,t,8)*.35,o=p(d,r,t,8)*.6+p(d,r,t,16)*.4,s=p(u,r,t,16);l[i]=Math.round(a*255),l[i+1]=Math.round(o*255),l[i+2]=Math.round(s*255),l[i+3]=255}}s.putImageData(c,0,0),n.noiseTex=new t.CanvasTexture(o),n.noiseTex.wrapS=n.noiseTex.wrapT=t.RepeatWrapping,n.noiseTex.generateMipmaps=!1,n.noiseTex.minFilter=t.LinearFilter,n.noiseTex.needsUpdate=!0,n.disposables.push(n.noiseTex);let m=new t.SphereGeometry(1,5,3),h=m.attributes.position,g=new t.Vector3;for(let e=0;e<h.count;e++){g.fromBufferAttribute(h,e);let t=g.x,n=g.y,r=g.z,i=.76+.28*(Math.sin(t*3.9+n*2.5)*Math.cos(r*4.3-t*2.1));h.setXYZ(e,t*i*1.18,n*i*.72,r*i*.94)}m.computeVertexNormals(),n.rockGeo=m,n.disposables.push(m);let _=new t.SphereGeometry(1,5,3),v=_.attributes.position;for(let e=0;e<v.count;e++){g.fromBufferAttribute(v,e);let t=g.x,n=g.y,r=g.z,i=Math.sin(t*4.1+r*3.3)*.22;v.setXYZ(e,t*(1.45+i),n*.42,r*(.95+i*.8))}_.computeVertexNormals(),n.monolithGeo=_,n.disposables.push(_),e._shared=n}this._softGlowTex=e._shared.softGlowTex,this._dustTex=e._shared.dustTex,this._noiseTex=e._shared.noiseTex}_createWeldedRockGeometry(){return e._shared.rockGeo}_sharedGeo(t,n){let r=e._shared.geos;if(!r[t]){let i=n();r[t]=i,e._shared.disposables.push(i)}return r[t]}_createStylizedRockMaterial(e,n){let r={uBase:{value:new t.Color(e)},uEmissive:{value:this._cPrimary.clone()},uEmissiveStrength:{value:n}},i=new t.ShaderMaterial({uniforms:r,vertexShader:`
        varying vec3 vN;
        void main() {
          vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,fragmentShader:`
        varying vec3 vN;
        uniform vec3 uBase, uEmissive;
        uniform float uEmissiveStrength;
        void main() {
          vec3 N = normalize(vN);
          float key = clamp(dot(N, normalize(vec3(0.42, 0.86, 0.45))), 0.0, 1.0);
          float fill = clamp(dot(N, normalize(vec3(-0.55, 0.25, -0.45))), 0.0, 1.0);
          float rim = 1.0 - abs(N.y);
          vec3 col = uBase * (0.34 + 0.72 * key + 0.26 * fill) + uEmissive * (uEmissiveStrength * (0.65 + 0.55 * rim));
          gl_FragColor = vec4(col, 1.0);
        }
      `});return i.emissive=r.uEmissive.value,i}_buildAllLayers(){this._buildLayer01_MagicCircle(),this._buildLayer02_ChannelingTendrils(),this._buildLayer03_DarkVoidCore(),this._buildLayer04_FresnelEventHorizonRim(),this._buildLayer05_InternalPlasmaLightning(),this._buildLayer08_InwardGravityStreaks(),this._buildLayer09_RisingGroundVortexDust(),this._buildLayer10_LevitatingOrbitalRocks(),this._buildLayer13_GroundShatterFissures(),this._buildLayer14_SpatialShockwaveRingAndDome(),this._buildLayer15_ExplosiveRubbleDebris(),this._buildLayer16_ShockwaveDustAndEmbers(),this._buildLayer17_DarkAccretionVortexCanopy(),this._buildLayer18_VoidEclipseSkyVortex(),this._buildLayer19_FloatingArcaneRingAndPillar(),this._buildLayer20_SpatialRiftAndAccretionDisks(),this._buildLayer21_LevitatingMonolithSlabs(),this._buildLayer22_ExternalGroundingLightning(),this._buildLayer23_CataclysmSecondWave(),this._buildLayer24_ShatteredDimensionShards(),this._buildLayer26_CosmicStardustVortex(),this._buildLayer28_PerimeterArcanePylons(),this._buildLayer29_GroundPressureRipples(),this._buildLayer30_ThreeStageCataclysmFinale(),this._buildLayer31_MultiStageInkSpeedlines();let e=this._sharedGeo(`groundGlow24`,()=>{let e=new t.PlaneGeometry(24,24);return e.rotateX(-Math.PI/2),e}),n=new t.MeshBasicMaterial({map:this._softGlowTex,color:this._cRim.clone(),transparent:!0,opacity:0,depthWrite:!1,blending:t.AdditiveBlending});this._groundGlowDecal=new t.Mesh(e,n),this._groundGlowDecal.position.y=.02,this._groundGlowDecal.renderOrder=1,this.group.add(this._groundGlowDecal),this._disposables.push(e,n)}_buildLayer01_MagicCircle(){let e=this._sharedGeo(`magicCircle19.6`,()=>{let e=new t.PlaneGeometry(19.6,19.6,1,1);return e.rotateX(-Math.PI/2),e}),n={uNoiseTex:{value:this._noiseTex},uTime:{value:0},uDraw:{value:0},uIntensity:{value:1},uFade:{value:1},uGlow:{value:1},uPrimary:{value:this._cPrimary.clone()},uRim:{value:this._cRim.clone()},uCore:{value:this._cCore.clone()},uCool:{value:this._cCool.clone()},uWarm:{value:this._cWarm.clone()}},r=new t.ShaderMaterial({uniforms:n,transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.FrontSide,vertexShader:`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        uniform sampler2D uNoiseTex;
        uniform float uTime, uDraw, uIntensity, uFade, uGlow;
        uniform vec3 uPrimary, uRim, uCore, uCool, uWarm;

        mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

        float ringSweep(float normA, float prog) {
          if (prog <= 0.001) return 0.0;
          if (prog >= 0.999) return 1.0;
          return smoothstep(prog + 0.025, prog - 0.035, normA);
        }
        float ringTip(float normA, float prog) {
          if (prog <= 0.01 || prog >= 0.99) return 0.0;
          float d = abs(normA - prog);
          d = min(d, 1.0 - d) * 28.0;
          return exp(-(d * d));
        }

        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 0.99 || uDraw < 0.002) discard;

          vec2 p1 = rot(uTime * 0.30) * p;
          vec2 p2 = rot(-uTime * 0.46) * p;
          float a2 = atan(p2.y, p2.x);
          float cwA1 = fract((atan(p1.x, -p1.y) + 3.14159265) * 0.15915494);
          float cwA2 = fract((atan(p2.x, -p2.y) + 3.14159265) * 0.15915494);
          float ccwA2 = fract(1.0 - cwA2);

          float penBoost = 0.0;

          float pInner = clamp(uDraw * 4.1667, 0.0, 1.0);
          float innerRing = smoothstep(0.020, 0.005, abs(r - 0.31)) * ringSweep(cwA2, pInner);
          penBoost += ringTip(cwA2, pInner) * smoothstep(0.055, 0.0, abs(r - 0.31)) * 1.4;

          float pStar = clamp((uDraw - 0.16) * 3.125, 0.0, 1.0);
          float star = 0.0;
          if (pStar > 0.001 && r < 0.74) {
            float pStar6 = pStar * 6.0;
            vec2 axes[6];
            axes[0] = vec2( 1.0,  0.0);
            axes[1] = vec2( 0.5,  0.8660254);
            axes[2] = vec2(-0.5,  0.8660254);
            axes[3] = vec2(-1.0,  0.0);
            axes[4] = vec2(-0.5, -0.8660254);
            axes[5] = vec2( 0.5, -0.8660254);
            for (int i = 0; i < 6; i++) {
              float segProg = clamp(pStar6 - float(i), 0.0, 1.0);
              if (segProg > 0.001) {
                vec2 ax = axes[i];
                vec2 rp = vec2(ax.x * p2.x - ax.y * p2.y, ax.y * p2.x + ax.x * p2.y);
                float dy = abs(rp.y - 0.27);
                if (dy < 0.055) {
                  float xNorm = (rp.x + 0.48) * 1.0416667;
                  float inStroke = step(0.0, xNorm) * smoothstep(segProg + 0.04, segProg - 0.04, xNorm);
                  star = max(star, smoothstep(0.016, 0.004, dy) * inStroke);
                  if (segProg < 0.99) {
                    float td = (xNorm - segProg) * 14.0;
                    penBoost += exp(-(td * td)) * smoothstep(0.05, 0.0, dy) * 1.45;
                  }
                }
              }
            }
            star *= smoothstep(0.74, 0.68, r);
          }

          float pMid2 = clamp((uDraw - 0.38) * 5.5556, 0.0, 1.0);
          float midRing2 = smoothstep(0.018, 0.005, abs(r - 0.55)) * ringSweep(ccwA2, pMid2);
          penBoost += ringTip(ccwA2, pMid2) * smoothstep(0.05, 0.0, abs(r - 0.55)) * 1.3;

          float pMid1 = clamp((uDraw - 0.48) * 5.5556, 0.0, 1.0);
          float midRing1 = smoothstep(0.022, 0.006, abs(r - 0.74)) * ringSweep(cwA1, pMid1);
          penBoost += ringTip(cwA1, pMid1) * smoothstep(0.055, 0.0, abs(r - 0.74)) * 1.3;

          float spokes = 0.0;
          if (r > 0.53 && r < 0.76 && uDraw > 0.54) {
            float pSpoke = clamp((uDraw - 0.54) * 5.0, 0.0, 1.0);
            float spokeIdx = floor(cwA2 * 12.0);
            float thisSpokeProg = clamp(pSpoke * 12.0 - spokeIdx, 0.0, 1.0);
            float spokeRadTip = mix(0.55, 0.74, thisSpokeProg);
            spokes = smoothstep(0.075, 0.02, abs(sin(a2 * 6.0)))
              * smoothstep(0.54, 0.56, r)
              * smoothstep(spokeRadTip + 0.015, spokeRadTip - 0.015, r)
              * step(0.01, thisSpokeProg);
          }

          float glyph = 0.0;
          if (r > 0.745 && r < 0.885 && uDraw > 0.64) {
            float pRunes = clamp((uDraw - 0.64) * 4.1667, 0.0, 1.0);
            float runeBand = smoothstep(0.75, 0.77, r) * (1.0 - smoothstep(0.86, 0.88, r));
            float seg = floor(cwA1 * 24.0);
            float segU = fract(cwA1 * 24.0);
            float segV = (r - 0.75) * 7.6923;
            float glyphAppear = clamp(pRunes * 24.0 - seg, 0.0, 1.0);
            float glyphFlash = sin(glyphAppear * 3.14159) * step(0.01, glyphAppear) * step(glyphAppear, 0.99);
            vec2 rHash = texture2D(uNoiseTex, vec2(seg * 0.04167 + 0.02, 0.25)).rg;
            glyph = step(0.20, segU) * step(segU, 0.80) * (
              smoothstep(0.11, 0.04, abs(segU - 0.5)) * step(0.15, segV) * step(segV, 0.85) +
              smoothstep(0.13, 0.04, abs(segV - (0.34 + 0.32 * rHash.r))) +
              smoothstep(0.09, 0.03, abs(segU - segV * 0.65 - 0.18)) * step(0.42, rHash.g)
            );
            glyph = clamp(glyph, 0.0, 1.0) * runeBand * smoothstep(0.0, 0.55, glyphAppear);
            penBoost += glyph * glyphFlash * 1.35;
          }

          float pOuter = clamp((uDraw - 0.78) * 4.5455, 0.0, 1.0);
          float outerSweep = ringSweep(cwA1, pOuter);
          float outerRim = smoothstep(0.034, 0.008, abs(r - 0.90)) * outerSweep;
          float ogd = (r - 0.90) * 14.0;
          float outerGlow = exp(-(ogd * ogd)) * 0.62 * outerSweep;
          penBoost += ringTip(cwA1, pOuter) * smoothstep(0.08, 0.0, abs(r - 0.90)) * 1.65;

          float mistProg = smoothstep(0.70, 1.0, uDraw);
          float n = texture2D(uNoiseTex, p1 * 0.55 + vec2(uTime * 0.042, -uTime * 0.034)).r;
          float swirl = smoothstep(0.38, 0.85, n) * (1.0 - smoothstep(0.62, 0.90, r)) * 0.42 * mistProg;
          float darkBase = (1.0 - smoothstep(0.78, 0.94, r)) * mistProg * 0.44;

          float lineMask = clamp(outerRim + midRing1 * 0.9 + midRing2 * 0.78 + innerRing * 0.88 + glyph * 0.92 + star * 0.85 + spokes * 0.72, 0.0, 1.30);
          float drawn = lineMask + outerGlow + swirl;

          // Wide analogous hue gradient: cool electric indigo-blue outer aura -> royal violet runes -> hot crimson-magenta inner star!
          vec3 radialBase = mix(uWarm, uPrimary, smoothstep(0.25, 0.72, r));
          radialBase = mix(radialBase, uCool, smoothstep(0.68, 0.96, r) * 0.85);
          vec3 col = mix(radialBase, uRim, clamp(outerRim * 0.55 + glyph * 0.55 + star * 0.55, 0.0, 1.0));
          col = mix(col, uWarm, clamp(innerRing * 0.85 + star * 0.45, 0.0, 1.0));
          col = mix(col, uCore, clamp((lineMask - 0.80) * 0.92 + penBoost * 0.75, 0.0, 0.95));
          col *= (0.90 + 0.48 * uGlow) * uIntensity;

          vec3 finalCol = mix(vec3(0.03, 0.01, 0.05), col, clamp(drawn * 1.15 + penBoost, 0.0, 1.0));
          float alpha = clamp(max(darkBase, drawn * 0.95 + penBoost), 0.0, 0.96) * uFade;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(finalCol, alpha);
        }
      `}),i=new t.Mesh(e,r);i.position.y=.03,i.renderOrder=2,this.group.add(i),this._magicCircle={mesh:i,uniforms:n},this._uniformSets.push(n),this._disposables.push(e,r)}_buildLayer02_ChannelingTendrils(){let e=new t.Group,n={uTime:{value:0},uOpacity:{value:0},uGlow:{value:1},uPrimary:{value:this._cPrimary.clone()},uRim:{value:this._cRim.clone()}},r=new t.ShaderMaterial({uniforms:n,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide,vertexShader:`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        uniform float uTime, uOpacity, uGlow;
        uniform vec3 uPrimary, uRim;
        void main() {
          float flow = fract(vUv.x * 2.2 - uTime * 1.9);
          float pulse = smoothstep(0.0, 0.28, flow) * (1.0 - smoothstep(0.55, 1.0, flow));
          float edge = sin(vUv.y * 3.14159265);
          float endFade = smoothstep(0.0, 0.18, vUv.x) * (1.0 - smoothstep(0.82, 1.0, vUv.x));
          float alpha = edge * (0.24 + 0.76 * pulse) * endFade * uOpacity * (0.68 + 0.42 * uGlow);
          vec3 col = mix(uPrimary, uRim, pulse * 0.72 + vUv.x * 0.25);
          gl_FragColor = vec4(col * (1.05 + 0.45 * uGlow), alpha);
        }
      `}),i=[],a=[],o=[],s=0;for(let e=0;e<6;e++){let n=[],r=e/6*Math.PI*2;for(let e=0;e<=18;e++){let i=e/18,a=t.MathUtils.lerp(6.8,1.1,i**.85),o=r+i*2.35;n.push(new t.Vector3(Math.cos(o)*a,.08+i*(this.sphereHeight-.15),Math.sin(o)*a))}let c=new t.CatmullRomCurve3(n),l=new t.TubeGeometry(c,20,.044,5,!1),u=l.attributes.position,d=l.attributes.uv,f=l.index;for(let e=0;e<u.count;e++)i.push(u.getX(e),u.getY(e),u.getZ(e)),a.push(d.getX(e),d.getY(e));for(let e=0;e<f.count;e++)o.push(f.getX(e)+s);s+=u.count,l.dispose()}let c=new t.BufferGeometry;c.setAttribute(`position`,new t.Float32BufferAttribute(i,3)),c.setAttribute(`uv`,new t.Float32BufferAttribute(a,2)),c.setIndex(o);let l=new t.Mesh(c,r);l.renderOrder=4,e.add(l),this._disposables.push(c),this.group.add(e),this._tendrils={group:e,uniforms:n},this._uniformSets.push(n),this._disposables.push(r)}_buildLayer03_DarkVoidCore(){let e=this._sharedGeo(`voidCore_`+this.baseRadius,()=>new t.SphereGeometry(this.baseRadius,24,18)),n={uNoiseTex:{value:this._noiseTex},uTime:{value:0},uOpacity:{value:0},uGlow:{value:1},uPulse:{value:0},uVoid:{value:this._cVoid.clone()},uPrimary:{value:this._cPrimary.clone()},uRim:{value:this._cRim.clone()},uCool:{value:this._cCool.clone()},uWarm:{value:this._cWarm.clone()}},r=new t.ShaderMaterial({uniforms:n,transparent:!0,depthWrite:!0,blending:t.NormalBlending,side:t.FrontSide,vertexShader:`
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        varying vec3 vLocalPos;
        uniform float uTime, uPulse;
        void main() {
          vLocalPos = normalize(position);
          float ripple = sin(vLocalPos.x * 5.2 + uTime * 4.4) * cos(vLocalPos.y * 5.2 - uTime * 3.8) * sin(vLocalPos.z * 5.2 + uTime * 3.2);
          vec3 displaced = position * (1.0 + ripple * 0.022 * (0.45 + uPulse));
          vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
          vNormalView = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,fragmentShader:`
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        varying vec3 vLocalPos;
        uniform float uTime, uOpacity, uGlow, uPulse;
        uniform vec3 uVoid, uPrimary, uRim, uCool, uWarm;

        uniform sampler2D uNoiseTex;

        void main() {
          float ndv = clamp(dot(normalize(vNormalView), normalize(vViewDir)), 0.0, 1.0);

          // Fast dual-plane 256x256 Noise LUT sampling (replaces expensive 3D procedural noise3!)
          vec2 uvA = vLocalPos.xy * 0.55 + vec2(uTime * 0.14, -uTime * 0.11);
          vec2 uvB = vLocalPos.zy * 0.85 - vec2(uTime * 0.18, uTime * 0.12);
          float turb = texture2D(uNoiseTex, uvA).r * 0.62 + texture2D(uNoiseTex, uvB).g * 0.38;

          // Organic rim modulation so event horizon undulates like living dark plasma flames
          float warpedNdv = clamp(ndv + (turb - 0.5) * 0.18, 0.0, 1.0);
          // Thicker deep crimson-violet inner ring matching reference image's black -> deep wine-crimson -> glowing magenta gradient
          float crimsonBand = pow(1.0 - warpedNdv, 1.85) * smoothstep(0.08, 0.46, 1.0 - warpedNdv);
          float tightRim = pow(1.0 - warpedNdv, 4.2) * (0.78 + 0.52 * turb);

          float lowerTealMask = smoothstep(0.35, -0.75, vLocalPos.y);
          vec3 tealSheen = mix(vec3(0.04, 0.34, 0.48), mix(uCool, vec3(0.08, 0.75, 0.85), 0.55), 0.65);

          vec3 col = uVoid;
          col += mix(tealSheen, uPrimary, 0.35) * smoothstep(0.60, 0.92, turb) * (0.14 + 0.08 * uPulse) * smoothstep(0.18, 0.85, ndv);
          col += tealSheen * pow(1.0 - warpedNdv, 1.95) * lowerTealMask * (1.45 + 0.38 * uGlow);
          col += mix(uWarm, uRim, 0.58) * tightRim * (0.68 + 0.48 * (1.0 - lowerTealMask)) * (1.35 + 0.52 * uGlow);

          gl_FragColor = vec4(col, uOpacity);
        }
      `}),i=new t.Mesh(e,r);i.position.y=this.sphereHeight,i.renderOrder=5,this.group.add(i),this._voidCore={mesh:i,uniforms:n},this._uniformSets.push(n),this._disposables.push(e,r)}_buildLayer04_FresnelEventHorizonRim(){let e=this._sharedGeo(`voidRim_`+this.baseRadius,()=>new t.SphereGeometry(this.baseRadius*1.17,24,16)),n={uNoiseTex:{value:this._noiseTex},uTime:{value:0},uOpacity:{value:0},uGlow:{value:1},uPrimary:{value:this._cPrimary.clone()},uRim:{value:this._cRim.clone()},uCool:{value:this._cCool.clone()}},r=new t.ShaderMaterial({uniforms:n,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.FrontSide,vertexShader:`
        varying vec3 vN, vV, vLocal;
        void main() {
          vLocal = normalize(position);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,fragmentShader:`
        varying vec3 vN, vV, vLocal;
        uniform float uTime, uOpacity, uGlow;
        uniform vec3 uPrimary, uRim, uCool;

        uniform sampler2D uNoiseTex;

        void main() {
          float ndv = clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0);
          float n = texture2D(uNoiseTex, vLocal.xy * 0.65 + vec2(uTime * 0.18, -uTime * 0.14)).r;
          float ring = smoothstep(0.04, 0.34, ndv) * (1.0 - smoothstep(0.34, 0.74, ndv));
          float flame = 0.65 + 0.65 * n;
          vec3 col = mix(uCool, uRim, smoothstep(0.14, 0.46, ndv) * 0.85 + n * 0.15);
          float alpha = ring * flame * 0.52 * uOpacity * (0.62 + 0.48 * uGlow);
          gl_FragColor = vec4(col * (1.05 + 0.42 * uGlow), alpha);
        }
      `}),i=new t.Mesh(e,r);i.position.y=this.sphereHeight,i.renderOrder=7,this.group.add(i),this._rimHalo={mesh:i,uniforms:n},this._uniformSets.push(n),this._disposables.push(e,r)}_buildLayer05_InternalPlasmaLightning(){let e=new t.Group;e.position.y=this.sphereHeight;let n=new t.SpriteMaterial({map:this._softGlowTex,color:this._cCore.clone(),transparent:!0,depthWrite:!1,depthTest:!1,blending:t.AdditiveBlending,opacity:0}),r=new t.Sprite(n);r.position.set(0,0,0),r.renderOrder=10,e.add(r);let i=new t.SpriteMaterial({map:this._softGlowTex,color:this._cRim.clone(),transparent:!0,depthWrite:!1,depthTest:!1,blending:t.AdditiveBlending,opacity:0}),a=new t.Sprite(i);a.position.set(0,0,0),a.renderOrder=8,e.add(a),this._mulberry32(4242);let o=[],s=[new t.Vector3(.05,-.98,.18).normalize(),new t.Vector3(-.62,.72,.32).normalize(),new t.Vector3(.58,.76,.28).normalize(),new t.Vector3(.78,-.18,.6).normalize()];for(let e=0;e<s.length;e++){let n=s[e],r=new t.Vector3(-n.z,n.y*.25,n.x).normalize(),i=new t.Vector3().crossVectors(n,r).normalize();o.push({isFork:!1,parentIdx:-1,branchAt:0,segs:12,dir:n,perp1:r,perp2:i,width:.56+(e===0?.14:.08),len:.94,seed:e*19.3+4.1,freq:3.2+e*.45})}for(let e=0;e<4;e++){let n=o[e],r=n.dir.clone().addScaledVector(n.perp1,(e%2==0?1:-1)*.75).addScaledVector(n.perp2,.35).normalize(),i=new t.Vector3(-r.z,r.y*.2,r.x).normalize(),a=new t.Vector3().crossVectors(r,i).normalize();o.push({isFork:!0,parentIdx:e,branchAt:5+e%3,segs:5,dir:r,perp1:i,perp2:a,width:.3,len:.48,seed:e*31.7,freq:4.5})}let c=0,l=0;for(let e of o)e.vertOffset=c,c+=(e.segs+1)*2,l+=e.segs*6,e.pts=Array.from({length:e.segs+1},()=>new t.Vector3);let u=new Float32Array(c*3),d=new Float32Array(c*2),f=new Uint16Array(l),p=0;for(let e of o){for(let t=0;t<=e.segs;t++){let n=t/e.segs,r=e.vertOffset+t*2;d[r*2]=n,d[r*2+1]=0,d[(r+1)*2]=n,d[(r+1)*2+1]=1}for(let t=0;t<e.segs;t++){let n=e.vertOffset+t*2;f[p++]=n,f[p++]=n+1,f[p++]=n+2,f[p++]=n+1,f[p++]=n+3,f[p++]=n+2}}let m=new t.BufferGeometry;m.setAttribute(`position`,new t.BufferAttribute(u,3)),m.setAttribute(`uv`,new t.BufferAttribute(d,2)),m.setIndex(new t.BufferAttribute(f,1));let h={uOpacity:{value:0},uGlow:{value:1},uPrimary:{value:this._cPrimary.clone()},uRim:{value:this._cRim.clone()},uCore:{value:this._cCore.clone()},uCool:{value:this._cCool.clone()},uWarm:{value:this._cWarm.clone()}},g=new t.ShaderMaterial({uniforms:h,transparent:!0,depthWrite:!1,depthTest:!1,blending:t.AdditiveBlending,side:t.DoubleSide,vertexShader:`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        uniform float uOpacity, uGlow;
        uniform vec3 uPrimary, uRim, uCore, uCool, uWarm;
        void main() {
          float dist = abs(vUv.y - 0.5) * 2.0;
          float coreLine = smoothstep(0.42, 0.0, dist);
          float outerAura = exp(-dist * 3.4);
          float tipFade = smoothstep(1.0, 0.72, vUv.x);
          // Rich analogous lightning gradient: cool electric cyan-blue tips & outer halo -> hot crimson-magenta mid -> blazing starlight spine!
          vec3 baseHue = mix(uWarm, uCool, smoothstep(0.15, 0.88, vUv.x));
          vec3 col = mix(uPrimary, uRim, clamp(outerAura * 1.15, 0.0, 1.0));
          col = mix(col, mix(uRim, uCore, 0.72), coreLine * 0.78);
          float alpha = (outerAura * 0.78 + coreLine * 0.55) * tipFade * uOpacity * (0.72 + 0.35 * uGlow);
          gl_FragColor = vec4(col * (1.15 + 0.35 * uGlow), alpha);
        }
      `}),_=new t.Mesh(m,g);_.frustumCulled=!1,_.renderOrder=9,e.add(_),this.group.add(e),this._lightning={group:e,coreSprite:r,coreMat:n,haloSprite:a,haloMat:i,bolts:o,ribbonGeo:m,positions:u,ribbonUniforms:h},this._uniformSets.push(h),this._disposables.push(n,i,m,g)}_buildLayer08_InwardGravityStreaks(){let e=this._sharedGeo(`streakCone`,()=>new t.ConeGeometry(.026,.44,4));e.rotateX(Math.PI/2);let n={uOpacity:{value:0},uGlow:{value:1},uPrimary:{value:this._cPrimary.clone()},uRim:{value:this._cRim.clone()}},r=new t.ShaderMaterial({uniforms:n,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,vertexShader:`
        varying float vTip;
        void main() {
          // Cone tip is at +Z (+0.22), base at -Z (-0.22)
          vTip = clamp((position.z + 0.22) / 0.44, 0.0, 1.0);
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        varying float vTip;
        uniform float uOpacity, uGlow;
        uniform vec3 uPrimary, uRim;
        void main() {
          float fade = smoothstep(0.0, 0.72, vTip);
          vec3 col = mix(uPrimary, uRim, vTip * 0.85);
          gl_FragColor = vec4(col * (0.95 + 0.4 * uGlow), fade * uOpacity);
        }
      `}),i=new t.InstancedMesh(e,r,80);i.instanceMatrix.setUsage(t.DynamicDrawUsage),i.frustumCulled=!1,i.renderOrder=6;let a=this._mulberry32(1337),o=[];for(let e=0;e<80;e++){let e=a()*Math.PI*2,t=Math.acos(2*a()-1);o.push({theta:e,phi:.4+t*.72,phase:a(),speed:.9+a()*.7,startR:6.2+a()*4.2,lenScale:.65+a()*.65})}this.group.add(i),this._streaks={inst:i,uniforms:n,data:o,count:80},this._uniformSets.push(n),this._disposables.push(e,r)}_buildLayer09_RisingGroundVortexDust(){let e=new t.Group,n=this._sharedGeo(`vortexDisc14.4`,()=>{let e=new t.PlaneGeometry(14.4,14.4,1,1);return e.rotateX(-Math.PI/2),e}),r={uNoiseTex:{value:this._noiseTex},uTime:{value:0},uOpacity:{value:0}},i=new t.ShaderMaterial({uniforms:r,transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.DoubleSide,vertexShader:`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        uniform float uTime, uOpacity;
        uniform sampler2D uNoiseTex;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 0.98) discard;
          float ang = atan(p.y, p.x);
          float swirl = texture2D(uNoiseTex, vec2(ang * 0.32 + r * 0.55 - uTime * 0.18, r * 0.65 - uTime * 0.12)).r;
          float swirl2 = texture2D(uNoiseTex, p * 0.65 + vec2(uTime * 0.08, -uTime * 0.06)).g;
          float ring = smoothstep(0.08, 0.40, r) * (1.0 - smoothstep(0.55, 0.96, r));
          float density = smoothstep(0.24, 0.78, swirl * 0.6 + swirl2 * 0.5) * ring;
          vec3 dustCol = mix(vec3(0.34, 0.30, 0.26), vec3(0.58, 0.52, 0.46), swirl2);
          gl_FragColor = vec4(dustCol, density * 0.74 * uOpacity);
        }
      `}),a=new t.Mesh(n,i);a.position.y=.22,a.renderOrder=3,e.add(a);let o=this._sharedGeo(`dustQuad1.95`,()=>new t.PlaneGeometry(1.95,1.95)),s=new t.MeshBasicMaterial({map:this._dustTex,color:new t.Color(`#c2b29e`),transparent:!0,opacity:0,depthWrite:!1,side:t.DoubleSide}),c=new t.InstancedMesh(o,s,56);c.instanceMatrix.setUsage(t.DynamicDrawUsage),c.frustumCulled=!1,c.renderOrder=4;let l=this._mulberry32(7711),u=[];for(let e=0;e<56;e++)u.push({angle:l()*Math.PI*2,radius:5.2+l()*4.8,heightOffset:l(),speed:.5+l()*.65,scale:.85+l()*1.15,spin:(l()-.5)*1.8});e.add(c),this.group.add(e),this._vortexDust={group:e,discMesh:a,discUniforms:r,inst:c,mat:s,data:u,count:56},this._disposables.push(n,i,o,s)}_buildLayer10_LevitatingOrbitalRocks(){let e=this._createWeldedRockGeometry(),n=this._createStylizedRockMaterial(2104612,.05),r=new t.InstancedMesh(e,n,72);r.instanceMatrix.setUsage(t.DynamicDrawUsage),r.frustumCulled=!1;let i=this._mulberry32(2026),a=[];for(let e=0;e<72;e++)a.push({angle:i()*Math.PI*2,startR:.55+i()*2.8,orbitR:4.8+i()*3.6,targetY:1.2+i()*6.8,liftDelay:i()*.16,orbitSpeed:(.95+i()*1.25)*(i()>.2?1:-1),size:.075+i()**2.1*.2,rotSpeed:new t.Vector3(i()*3,i()*3,i()*3),flingDir:new t.Vector3(Math.cos(i()*Math.PI*2),.28+i()*.55,Math.sin(i()*Math.PI*2)).normalize(),flingSpeed:4.8+i()*5.2});this.group.add(r),this._levitatingRocks={inst:r,mat:n,data:a,count:72},this._disposables.push(n)}_buildLayer13_GroundShatterFissures(){if(!e._shared.crackTex){let n=360.96,r=document.createElement(`canvas`);r.width=r.height=768;let i=document.createElement(`canvas`);i.width=i.height=768;let a=r.getContext(`2d`),o=i.getContext(`2d`);a.lineCap=`round`,a.lineJoin=`miter`,o.lineCap=`round`,o.lineJoin=`miter`;let s=this._mulberry32(13139),c=a.createRadialGradient(384,384,12,384,384,n*.36);c.addColorStop(0,`rgba(255,255,255,0.98)`),c.addColorStop(.5,`rgba(255,255,255,0.82)`),c.addColorStop(.82,`rgba(255,255,255,0.28)`),c.addColorStop(1,`rgba(255,255,255,0.0)`),a.fillStyle=c,a.beginPath(),a.arc(384,384,n*.36,0,Math.PI*2),a.fill();let l=o.createRadialGradient(384,384,4,384,384,n*.16);l.addColorStop(0,`rgba(255,255,255,0.95)`),l.addColorStop(.55,`rgba(255,255,255,0.45)`),l.addColorStop(1,`rgba(255,255,255,0.0)`),o.fillStyle=l,o.beginPath(),o.arc(384,384,n*.16,0,Math.PI*2),o.fill();let u=(e,t,n,r,i,s,c)=>{a.strokeStyle=`rgba(255,255,255,0.98)`,a.lineWidth=i,a.beginPath(),a.moveTo(e,t),a.lineTo(n,r),a.stroke(),s>.5&&c>.05&&(o.strokeStyle=`rgba(255,255,255,${(c*.42).toFixed(3)})`,o.lineWidth=s*2.15,o.beginPath(),o.moveTo(e,t),a.lineTo&&o.lineTo(n,r),o.stroke(),o.strokeStyle=`rgba(255,255,255,${c.toFixed(3)})`,o.lineWidth=s,o.beginPath(),o.moveTo(e,t),o.lineTo(n,r),o.stroke())},d=(e,t,r,i,a,o,c)=>{let l=e,f=t,p=r,m=0,h=o===0?28:o===1?20:13;for(;m<i;){let e=h*(.62+s()*.78),t=m/i,r=l+Math.cos(p)*e,g=f+Math.sin(p)*e,_=Math.hypot(r-384,g-384)/n;if(_>.985)break;let v=Math.max(.05,1-t)**1.08,y=Math.max(1.6,a*v),b=Math.max(.9,y*(o===0?.5:.42)),x=(o===0?1:o===1?.85:.62)*(.4+.6*v);if(u(l,f,r,g,y,b,x),c&&o===0)for(let e of c)!e.pt&&_>=e.targetR&&(e.pt=[r,g]);if(o<2&&t>.14&&t<.86&&s()<(o===0?.52:.34)){let e=s()>.5?1:-1,t=p+e*(.4+s()*.56);d(r,g,t,(i-m)*(.42+s()*.38),y*.72,o+1,null)}p+=(s()-.5)*(o===0?.54:.66),l=r,f=g,m+=e}},f=[],p=[],m=[],h=[];for(let e=0;e<22;e++){let t=e/22*Math.PI*2+(s()-.5)*.28,r=e%3==0,i=n*(r?.84+s()*.15:.5+s()*.36),a=r?20.5+s()*5.5:12.5+s()*4.5,o=[{targetR:.15+s()*.04,pt:null},{targetR:.32+s()*.07,pt:null},{targetR:.52+s()*.08,pt:null},{targetR:.72+s()*.08,pt:null}],c=6+s()*14;d(384+Math.cos(t)*c,384+Math.sin(t)*c,t,i,a,0,o),o[0].pt&&f.push(o[0].pt),o[1].pt&&p.push(o[1].pt),o[2].pt&&m.push(o[2].pt),o[3].pt&&h.push(o[3].pt)}let g=(e,t,n,r)=>{for(let i=0;i<e.length;i++){if(s()>r)continue;let a=e[i],o=e[(i+1)%e.length],c=(a[0]+o[0])*.5+(s()-.5)*30,l=(a[1]+o[1])*.5+(s()-.5)*30;u(a[0],a[1],c,l,t,n,.92),u(c,l,o[0],o[1],t*.9,n*.9,.88)}};g(f,11.5,5,.96),g(p,7.8,3.4,.82),g(m,6,2.6,.72),g(h,4.2,1.8,.52);let _=document.createElement(`canvas`);_.width=_.height=768;let v=_.getContext(`2d`),y=a.getImageData(0,0,768,768).data,b=o.getImageData(0,0,768,768).data,x=v.createImageData(768,768),S=x.data;for(let e=0;e<768;e++){let t=(e-384)/n;for(let r=0;r<768;r++){let i=(r-384)/n,a=(e*768+r)*4,o=Math.min(1,Math.hypot(i,t));S[a]=b[a+3],S[a+1]=y[a+3],S[a+2]=Math.round(o*255),S[a+3]=255}}v.putImageData(x,0,0);let C=new t.CanvasTexture(_);C.anisotropy=4,C.needsUpdate=!0,e._shared.crackTex=C,e._shared.disposables.push(C)}let n=e._shared.crackTex,r=new t.Group,i=this._sharedGeo(`crackPlane38`,()=>{let e=new t.PlaneGeometry(38,38,1,1);return e.rotateX(-Math.PI/2),e}),a={uMap:{value:n},uNoiseTex:{value:this._noiseTex},uTime:{value:0},uCrackExpand:{value:0},uOpacity:{value:0},uGlow:{value:1},uPrimary:{value:this._cPrimary.clone()},uRim:{value:this._cRim.clone()},uCore:{value:this._cCore.clone()},uCool:{value:this._cCool.clone()},uWarm:{value:this._cWarm.clone()}},o=new t.ShaderMaterial({uniforms:a,transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.FrontSide,vertexShader:`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        uniform sampler2D uMap, uNoiseTex;
        uniform float uTime, uCrackExpand, uOpacity, uGlow;
        uniform vec3 uPrimary, uRim, uCore, uCool, uWarm;

        void main() {
          if (uOpacity < 0.01) discard;
          vec4 data = texture2D(uMap, vUv);
          float energy = data.r;
          float chasm = data.g;
          float dist = data.b;

          // Ripping outward fracture front with blazing leading tip spark!
          float reveal = 1.0 - smoothstep(uCrackExpand - 0.055, uCrackExpand + 0.01, dist);
          float mask = max(chasm, energy) * reveal;
          if (mask < 0.015) discard;

          // Surging arcane-magma energy wave pulsing outward through the shattered earth!
          float surge = 0.78 + 0.45 * sin(dist * 18.0 - uTime * 9.5) * texture2D(uNoiseTex, vUv * 3.5 + vec2(uTime * 0.12)).r;
          float tipSpark = exp(-pow((dist - (uCrackExpand - 0.02)) * 22.0, 2.0)) * step(uCrackExpand, 0.96);

          // Wide analogous molten-to-electric gradient: blinding starlight-gold & crimson crater -> neon magenta mid -> peacock-indigo outer fault tips!
          vec3 crackHue = mix(uWarm, uPrimary, smoothstep(0.10, 0.52, dist));
          crackHue = mix(crackHue, uCool, smoothstep(0.46, 0.90, dist));
          vec3 energyCol = mix(crackHue, uRim, smoothstep(0.22, 0.85, energy) * 0.48);
          energyCol = mix(energyCol, uCore, clamp(smoothstep(0.55, 1.0, energy) * (0.95 - dist * 0.25) + tipSpark * 0.7, 0.0, 1.0));
          energyCol *= (1.35 + 0.58 * uGlow) * (surge + tipSpark * 0.8);

          vec3 chasmCol = vec3(0.012, 0.005, 0.024);
          vec3 finalCol = mix(chasmCol, energyCol, smoothstep(0.08, 0.58, energy));
          float alpha = clamp(max(chasm * 0.96, energy * 1.0), 0.0, 0.99) * reveal * uOpacity;
          gl_FragColor = vec4(finalCol, alpha);
        }
      `}),s=new t.Mesh(i,o);s.position.y=.075,s.renderOrder=7,r.add(s);let c=this._createWeldedMonolithGeometry(),l={uNoiseTex:{value:this._noiseTex},uGlow:{value:1},uOpacity:{value:1},uPrimary:{value:this._cPrimary.clone()},uRim:{value:this._cRim.clone()},uCore:{value:this._cCore.clone()},uCool:{value:this._cCool.clone()},uWarm:{value:this._cWarm.clone()}},u=new t.ShaderMaterial({uniforms:l,transparent:!0,depthWrite:!0,vertexShader:`
        varying vec3 vN, vLocal, vWorld;
        void main() {
          vLocal = position;
          vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vWorld = wp.xyz;
          vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,fragmentShader:`
        varying vec3 vN, vLocal, vWorld;
        uniform sampler2D uNoiseTex;
        uniform float uGlow, uOpacity;
        uniform vec3 uPrimary, uRim, uCore, uCool, uWarm;
        void main() {
          vec3 N = normalize(vN);
          // Triplanar-style rock grain so fractured sides & undersides never stretch into stripes
          float n1 = texture2D(uNoiseTex, vWorld.xz * 0.24 + vec2(vWorld.y * 0.35)).r;
          float n2 = texture2D(uNoiseTex, vLocal.xy * 0.55 + vLocal.zy * 0.45).g;
          float grain = mix(n1, n2, 0.5);

          // Courtyard mossy-basalt top vs. rough dark subterranean fractured rock/soil on torn sides & underside
          float topMask = smoothstep(-0.04, 0.16, vLocal.y);
          float keyLight = clamp(dot(N, normalize(vec3(0.42, 0.88, 0.48))), 0.0, 1.0);
          float fillLight = clamp(dot(N, normalize(vec3(-0.5, 0.35, -0.4))), 0.0, 1.0);

          vec3 topStone = mix(vec3(0.11, 0.115, 0.13), vec3(0.26, 0.27, 0.24), keyLight * (0.65 + 0.35 * grain));
          vec3 underRock = mix(vec3(0.045, 0.042, 0.052), vec3(0.125, 0.115, 0.13), (0.30 + 0.70 * grain) * (0.45 + 0.55 * fillLight + 0.35 * keyLight));
          vec3 stoneCol = mix(underRock, topStone, topMask);

          // Subtle, physically grounded bounced light from the glowing crater fissure below (no neon fluorescent underside!)
          vec3 toCrater = normalize(vec3(-vWorld.x, -1.6 - vWorld.y * 0.4, -vWorld.z));
          float facingCrater = clamp(dot(N, toCrater), 0.0, 1.0);
          float dist = clamp(length(vWorld.xz) / 18.0, 0.0, 1.0);
          float radialFalloff = pow(1.0 - dist, 1.85);
          vec3 bounceHue = mix(uPrimary, uRim, 0.35);
          vec3 bounceLight = bounceHue * facingCrater * radialFalloff * (0.24 + 0.12 * clamp(uGlow, 0.0, 1.5)) * (0.65 + 0.35 * grain);

          gl_FragColor = vec4(stoneCol + bounceLight, uOpacity);
        }
      `}),d=new t.InstancedMesh(c,u,48);d.instanceMatrix.setUsage(t.DynamicDrawUsage),d.frustumCulled=!1,d.renderOrder=7;let f=this._mulberry32(1399),p=[];for(let e of[{count:12,rMin:4.4,rSpan:2.8,sx:[1.75,1.25],sy:[1.45,1.15],sz:[1.85,1.25],tilt:[.62,.45],lift:1.85,delay:0},{count:18,rMin:7.8,rSpan:4.6,sx:[1.55,1.15],sy:[1.05,.85],sz:[1.65,1.15],tilt:[.42,.38],lift:1.32,delay:.05},{count:18,rMin:12.6,rSpan:5.2,sx:[1.35,1],sy:[.75,.65],sz:[1.45,.95],tilt:[.24,.28],lift:.86,delay:.11}])for(let t=0;t<e.count;t++){let n=t/e.count*Math.PI*2+(f()-.5)*.24;p.push({ang:n,rad:e.rMin+f()*e.rSpan,sx:e.sx[0]+f()*e.sx[1],sy:e.sy[0]+f()*e.sy[1],sz:e.sz[0]+f()*e.sz[1],tilt:e.tilt[0]+f()*e.tilt[1],lift:e.lift*(.75+f()*.5),delay:e.delay+f()*.03,roll:(f()-.5)*.42})}r.add(d),this.group.add(r),this._fissures={group:r,mesh:s,uniforms:a,rimInst:d,rimUniforms:l,rimData:p,rimCount:48},this._uniformSets.push(a,l),this._disposables.push(i,o,u)}_buildLayer14_SpatialShockwaveRingAndDome(){let e=new t.Group,n=this._sharedGeo(`shockRing`,()=>{let e=new t.RingGeometry(.72,1,40,1);return e.rotateX(-Math.PI/2),e}),r={uNoiseTex:{value:this._noiseTex},uTime:{value:0},uOpacity:{value:0},uGlow:{value:1},uPrimary:{value:this._cPrimary.clone()},uRim:{value:this._cRim.clone()},uCore:{value:this._cCore.clone()}},i=new t.ShaderMaterial({uniforms:r,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide,vertexShader:`
        varying vec3 vPos;
        void main() {
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        varying vec3 vPos;
        uniform sampler2D uNoiseTex;
        uniform float uTime, uOpacity, uGlow;
        uniform vec3 uPrimary, uRim, uCore;
        void main() {
          float r = length(vPos.xz);
          vec2 dir = vPos.xz / max(0.0001, r);
          float tear1 = texture2D(uNoiseTex, dir * 1.85 + vec2(uTime * 0.25, -uTime * 0.21)).r;
          float tear2 = texture2D(uNoiseTex, dir * 3.90 - vec2(uTime * 0.40, uTime * 0.30)).g;
          float radSpike = (tear1 - 0.5) * 0.055 + (tear2 - 0.5) * 0.035;
          float rr = r + radSpike;

          float rfd = (rr - 0.945) * 58.0;
          float razorFront = exp(-(rfd * rfd));
          float innerWisps = smoothstep(0.73, 0.93, rr) * (1.0 - smoothstep(0.93, 0.97, rr)) * smoothstep(0.38, 0.86, tear1 * 0.55 + tear2 * 0.55);
          float mask = clamp(razorFront * 1.1 + innerWisps * 0.72, 0.0, 1.0);

          // Saturated deep violet -> electric magenta with minimal white core (<= 0.10)
          vec3 col = mix(uPrimary, uRim, smoothstep(0.76, 0.94, rr) * 0.85 + tear2 * 0.15);
          col = mix(col, uCore, razorFront * 0.10);
          float alpha = mask * uOpacity * (0.78 + 0.32 * uGlow);
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col * (1.05 + 0.38 * uGlow), alpha);
        }
      `}),a=new t.Mesh(n,i);a.position.y=.09,a.renderOrder=8,e.add(a);let o=this._mulberry32(9911),s=[],c=[],l=[],u=0;for(let e=0;e<14;e++){let t=e/14*Math.PI*2+(o()-.5)*.35,n=4.4+o()*4.2,r=2.4+o()*3.6,i=.095+o()*.045,a=Math.cos(t),d=Math.sin(t),f=-d,p=a;for(let e=0;e<=7;e++){let t=e/7,l=Math.sin(t*Math.PI)*(o()-.5)*.85,u=a*(.4+t*n)+f*l,m=.14+t**.72*r+(o()-.5)*.35*Math.sin(t*Math.PI),h=d*(.4+t*n)+p*l,g=i*(1-.78*t);s.push(u-f*g,m-g*.4,h-p*g),s.push(u+f*g,m+g*.4,h+p*g),c.push(t,0,t,1)}for(let e=0;e<7;e++){let t=u+e*2;l.push(t,t+1,t+2,t+1,t+3,t+2)}u+=16}let d=new t.BufferGeometry;d.setAttribute(`position`,new t.Float32BufferAttribute(s,3)),d.setAttribute(`uv`,new t.Float32BufferAttribute(c,2)),d.setIndex(l);let f={uOpacity:{value:0},uGlow:{value:1},uPrimary:{value:this._cPrimary.clone()},uRim:{value:this._cRim.clone()},uCore:{value:this._cCore.clone()}},p=new t.ShaderMaterial({uniforms:f,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide,vertexShader:`
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,fragmentShader:`
        varying vec2 vUv;
        uniform float uOpacity, uGlow;
        uniform vec3 uPrimary, uRim, uCore;
        void main() {
          float dist = abs(vUv.y - 0.5) * 2.0;
          float core = smoothstep(0.42, 0.0, dist);
          float aura = exp(-dist * 3.5);
          float fade = smoothstep(0.0, 0.12, vUv.x) * (1.0 - smoothstep(0.68, 1.0, vUv.x));
          vec3 col = mix(uPrimary, uRim, aura * 0.78);
          col = mix(col, uCore, core * 0.82);
          gl_FragColor = vec4(col * (1.1 + 0.35 * uGlow), (aura * 0.75 + core * 0.45) * fade * uOpacity);
        }
      `}),m=new t.Mesh(d,p);m.renderOrder=9,e.add(m),this.group.add(e),this._shockwave={group:e,ringMesh:a,ringUniforms:r,riftMesh:m,riftUniforms:f},this._uniformSets.push(r,f),this._disposables.push(n,i,d,p)}_buildLayer15_ExplosiveRubbleDebris(){let e=this._createWeldedRockGeometry(),n=this._createStylizedRockMaterial(2499115,.04),r=new t.InstancedMesh(e,n,105);r.instanceMatrix.setUsage(t.DynamicDrawUsage),r.frustumCulled=!1;let i=this._mulberry32(8848),a=[];for(let e=0;e<105;e++){let e=i()*Math.PI*2,n=.25+i()*2.1,r=4.2+i()*8.5,o=5.8+i()*8.6,s=.16+i()**1.8*.56;a.push({startX:Math.cos(e)*n,startZ:Math.sin(e)*n,vx:Math.cos(e)*r,vy:o,vz:Math.sin(e)*r,size:s,sx:.72+i()*.68,sy:.55+i()*.58,sz:.72+i()*.68,rot:new t.Vector3(i()*6,i()*6,i()*6),rotVel:new t.Vector3((i()-.5)*9,(i()-.5)*9,(i()-.5)*9),delay:i()*.035})}this.group.add(r),this._rubble={inst:r,mat:n,data:a,count:105},this._disposables.push(n)}_buildLayer16_ShockwaveDustAndEmbers(){let e=this._sharedGeo(`dustQuad2.25`,()=>new t.PlaneGeometry(2.25,2.25)),n=new t.MeshBasicMaterial({map:this._dustTex,color:new t.Color(`#4c4542`),transparent:!0,opacity:0,depthWrite:!1,side:t.DoubleSide}),r=new t.InstancedMesh(e,n,56);r.instanceMatrix.setUsage(t.DynamicDrawUsage),r.frustumCulled=!1,r.renderOrder=6;let i=this._mulberry32(5519),a=[];for(let e=0;e<56;e++){let t=e/56*Math.PI*2+(i()-.5)*.25;a.push({ang:t,speed:3.4+i()*4,lift:.45+i()*1.75,scale:.95+i()*1.25,spin:(i()-.5)*2.4})}this.group.add(r);let o=this._sharedGeo(`emberQuad0.16`,()=>new t.PlaneGeometry(.16,.16)),s=new t.MeshBasicMaterial({map:this._softGlowTex,color:this._cRim.clone(),transparent:!0,opacity:0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),c=new t.InstancedMesh(o,s,110);c.instanceMatrix.setUsage(t.DynamicDrawUsage),c.frustumCulled=!1,c.renderOrder=9;let l=[];for(let e=0;e<110;e++){let e=i()*Math.PI*2;l.push({ang:e,rad:.4+i()*4.2,speed:1.5+i()*4.5,vy:1.2+i()*3.5,swirl:(i()-.5)*2.4,scale:.5+i()*1.1,phase:i()})}this.group.add(c),this._aftermath={dustInst:r,dustMat:n,dustData:a,dustCount:56,emberInst:c,emberMat:s,emberData:l,emberCount:110},this._disposables.push(e,n,o,s)}_buildLayer17_DarkAccretionVortexCanopy(){let e=new t.Group;e.position.y=this.sphereHeight;let n=[],r=[],i=[];for(let e=0;e<=14;e++){let t=e/14,i=this.baseRadius*(.18+3.65*t**.84),a=-this.baseRadius*1.24+t**2.15*(this.baseRadius*2.55);for(let e=0;e<=32;e++){let o=e/32,s=o*Math.PI*2,c=1+.24*Math.abs(Math.cos(s))**1.6*t,l=Math.sin(s*5+t*4.5)*.075+Math.cos(s*3-t*3.2)*.085,u=i*c*(1+l*Math.sin(t*Math.PI)),d=Math.abs(Math.cos(s))**2*.65*t*t;n.push(Math.cos(s)*u,a+d,Math.sin(s)*u),r.push(o,t)}}for(let e=0;e<14;e++)for(let t=0;t<32;t++){let n=e*33+t,r=n+1,a=(e+1)*33+t,o=a+1;i.push(n,a,r,r,a,o)}let a=new t.BufferGeometry;a.setAttribute(`position`,new t.Float32BufferAttribute(n,3)),a.setAttribute(`uv`,new t.Float32BufferAttribute(r,2)),a.setIndex(i),a.computeVertexNormals();let o=`
      varying vec2 vUv;
      varying vec3 vN, vV, vWorldPos, vLocalPos;
      void main() {
        vUv = uv;
        vLocalPos = position;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        // Smooth ground-cushion flare: if falling wake approaches floor (y < 0.45), compress smoothly above y=0.12 and flare radially outward!
        if (worldPos.y < 0.45) {
          float press = clamp((0.45 - worldPos.y) / 0.45, 0.0, 1.5);
          worldPos.y = max(0.12, 0.12 + max(0.0, worldPos.y - 0.12) * 0.45);
          worldPos.xz *= (1.0 + press * 0.12);
        }
        vWorldPos = worldPos.xyz;
        vec4 mv = viewMatrix * worldPos;
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,s={uNoiseTex:{value:this._noiseTex},uTime:{value:0},uOpacity:{value:0},uGlow:{value:1},uPrimary:{value:this._cPrimary.clone()},uRim:{value:this._cRim.clone()},uCore:{value:this._cCore.clone()},uCool:{value:this._cCool.clone()},uWarm:{value:this._cWarm.clone()},uVoid:{value:this._cVoid.clone()}},c=new t.ShaderMaterial({uniforms:s,transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.DoubleSide,vertexShader:o,fragmentShader:`
        varying vec2 vUv;
        varying vec3 vN, vV, vWorldPos, vLocalPos;
        uniform float uTime, uOpacity, uGlow;
        uniform vec3 uPrimary, uRim, uCore, uCool, uWarm, uVoid;

        uniform sampler2D uNoiseTex;
        float pNoise(float ang, float v, float freqA, float freqV) {
          return texture2D(uNoiseTex, vec2(ang * 0.1591549 * max(1.0, floor(freqA * 0.5)), v * freqV * 0.14)).r;
        }

        void main() {
          float ang = vUv.x * 6.2831853;
          float v = vUv.y;
          float ndv = abs(dot(normalize(vN), normalize(vV)));
          // Soft grazing-angle fade prevents hard glowing glass-bowl rim at the bottom!
          float grazingSoft = smoothstep(0.02, 0.24, ndv);
          float flankWeight = mix(0.88, 0.34, pow(ndv, 1.15)) * grazingSoft;

          // Front-wall clearance: softly fade the near-camera front wall directly in front of the sphere silhouette (zero cross-bar in 3/4 low views!)
          vec2 toCam = normalize(cameraPosition.xz + vec2(0.0001));
          vec2 fragDir = normalize(vWorldPos.xz + vec2(0.0001));
          float frontFacing = smoothstep(0.45, 0.88, dot(fragDir, toCam));
          float midBand = smoothstep(-0.6, 0.6, vLocalPos.y) * (1.0 - smoothstep(1.2, 2.8, vLocalPos.y));
          float frontClear = 1.0 - frontFacing * midBand * 0.72;

          // Multi-scale turbulent upward slipstream (clumped storm plumes, NOT uniform stripes)
          float clump = pNoise(ang, v * 1.2 - uTime * 1.4, 2.2, 1.0);
          float n1 = pNoise(ang + clump * 0.4, v * 4.2 - uTime * 2.8, 3.0, 1.5);
          float n2 = pNoise(ang * 2.0 + 1.5, v * 8.2 - uTime * 4.5, 5.8, 2.0);
          float windStreak = pNoise(ang * 4.0, v * 1.8 - uTime * 4.2, 8.5, 1.1);
          float turb = n1 * 0.46 + n2 * 0.32 + windStreak * 0.22;

          // Ragged, organic outer cloud erosion (amplitude 0.44 breaks up any neat oval top rim!)
          float noseIn = smoothstep(0.03, 0.16, v);
          float wakeOut = 1.0 - smoothstep(0.46, 0.96, v + (clump - 0.5) * 0.34 + (turb - 0.5) * 0.24);
          float env = noseIn * wakeOut;
          if (env < 0.01) discard;

          // Heavy obsidian-violet pressure cushion & thick pitch-black outer storm wings (zero white washout!)
          float shockFront = exp(-pow((v - 0.22) * 5.4, 2.0)) * (0.65 + 0.35 * windStreak);
          float darkOuter = smoothstep(0.28, 0.72, v + (0.50 - turb) * 0.28);
          float brightWind = smoothstep(0.42, 0.82, windStreak * 0.65 + n2 * 0.45) * smoothstep(0.28, 0.72, clump) * (1.0 - darkOuter * 0.75);

          vec3 peacockTeal = mix(vec3(0.05, 0.38, 0.50), uCool, 0.38);
          vec3 inkBlack = vec3(0.012, 0.016, 0.028);
          // Stronger backlit peacock-teal inner wing glow so the jagged pitch-black outer ink silhouette pops with dramatic negative-space contrast!
          float tealRim = smoothstep(0.05, 0.52, v) * (1.0 - smoothstep(0.52, 0.88, v)) * (0.58 + 0.42 * brightWind);
          // Crisp electric-cyan & hot-magenta backlit rim edge outlining the colossal sweeping ink-black storm wings!
          vec3 col = mix(inkBlack, peacockTeal * (1.52 + 0.42 * uGlow), tealRim * 0.96);
          col = mix(col, mix(uWarm, uRim, 0.55) * (1.25 + 0.35 * uGlow), shockFront * 0.58 * (1.0 - darkOuter * 0.75));
          // Sharp electric-teal wet-ink silhouette outline on the far outer wing tips so black plumage pops vividly!
          float tipOutline = smoothstep(0.70, 0.86, v) * (1.0 - smoothstep(0.86, 0.96, v)) * brightWind;
          col = mix(col, inkBlack, smoothstep(0.36, 0.74, darkOuter) * 0.90);
          col += peacockTeal * tipOutline * 0.85;

          float alpha = env * flankWeight * frontClear * (0.76 + 0.24 * turb) * uOpacity;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));
        }
      `}),l=new t.Mesh(a,c);l.renderOrder=3,e.add(l);let u={uNoiseTex:{value:this._noiseTex},uTime:{value:0},uOpacity:{value:0},uGlow:{value:1},uPrimary:{value:this._cPrimary.clone()},uRim:{value:this._cRim.clone()},uCore:{value:this._cCore.clone()},uCool:{value:this._cCool.clone()},uWarm:{value:this._cWarm.clone()}},d=new t.ShaderMaterial({uniforms:u,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide,vertexShader:o,fragmentShader:`
        varying vec2 vUv;
        varying vec3 vN, vV, vWorldPos, vLocalPos;
        uniform float uTime, uOpacity, uGlow;
        uniform vec3 uPrimary, uRim, uCore, uCool, uWarm;

        uniform sampler2D uNoiseTex;
        float pNoise(float ang, float v, float freqA) {
          return texture2D(uNoiseTex, vec2(ang * 0.1591549 * max(1.0, floor(freqA * 0.35)), v * 0.18)).g;
        }

        void main() {
          float ang = vUv.x * 6.2831853;
          float v = vUv.y;
          float ndv = abs(dot(normalize(vN), normalize(vV)));
          // Soft grazing fade eliminates bright white glass-bowl bottom edge!
          float grazingSoft = smoothstep(0.04, 0.28, ndv);
          float flank = mix(0.85, 0.22, pow(ndv, 1.1)) * grazingSoft;

          // Front-wall clearance in front of dark gravity sphere silhouette
          vec2 toCam = normalize(cameraPosition.xz + vec2(0.0001));
          vec2 fragDir = normalize(vWorldPos.xz + vec2(0.0001));
          float frontFacing = smoothstep(0.42, 0.86, dot(fragDir, toCam));
          float midBand = smoothstep(-0.6, 0.6, vLocalPos.y) * (1.0 - smoothstep(1.2, 2.8, vLocalPos.y));
          float frontClear = 1.0 - frontFacing * midBand * 0.78;

          // Multi-scale clumped wind-shear bundles (3-5 organic main air currents instead of uniform fiber-optic brush!)
          float clumpMask = smoothstep(0.26, 0.76, pNoise(ang, v * 0.9 - uTime * 1.6, 2.6));
          float w1 = pNoise(ang * 3.0 + clumpMask * 0.5, v * 2.4 - uTime * 5.0, 6.2);
          float w2 = pNoise(ang * 6.0 + 1.1, v * 3.8 - uTime * 6.8, 12.0);
          float ribbons = smoothstep(0.46, 0.86, w1 * 0.55 + w2 * 0.55) * (0.28 + 0.72 * clumpMask);

          // Subtle upward-sweeping Mach pressure wave crests
          float waveBand = pow(0.5 + 0.5 * sin((v * 5.2 - uTime * 4.4) * 3.14159), 5.0) * 0.40 * clumpMask;

          // Ragged outer break-up
          float env = smoothstep(0.05, 0.18, v) * (1.0 - smoothstep(0.48, 0.92, v + (clumpMask - 0.5) * 0.36));
          // Restrained royal-violet & magenta palette (low uCore 0.18 -> sphere singularity stays the #1 brightest focal point!)
          vec3 windBandHue = mix(uWarm, uCool, smoothstep(0.12, 0.78, v)); vec3 col = mix(windBandHue, mix(uRim, uCore, 0.22), smoothstep(0.44, 0.88, ribbons + waveBand * 0.5));
          float alpha = env * flank * frontClear * (ribbons * 0.72 + waveBand * 0.35) * 0.48 * uOpacity * (0.62 + 0.35 * uGlow);
          if (alpha < 0.008) discard;
          gl_FragColor = vec4(col * (0.95 + 0.30 * uGlow), alpha);
        }
      `}),f=new t.Mesh(a,d);f.scale.set(.95,.98,.95),f.position.y=-.02,f.renderOrder=4,e.add(f);let p=this._sharedGeo(`fleckQuad`,()=>new t.PlaneGeometry(.58,.25,1,1)),m={uNoiseTex:{value:this._noiseTex},uOpacity:{value:0},uCool:{value:this._cCool.clone()}},h=new t.ShaderMaterial({uniforms:m,transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.DoubleSide,vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,fragmentShader:`
        varying vec2 vUv;
        uniform sampler2D uNoiseTex;
        uniform float uOpacity;
        uniform vec3 uCool;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float n = texture2D(uNoiseTex, vUv * 2.2).r;
          float d = length(vec2(p.x * 0.85, p.y * 1.15)) + (n - 0.5) * 0.55;
          float mask = smoothstep(0.95, 0.45, d);
          if (mask < 0.05) discard;
          float rim = smoothstep(0.75, 0.95, d);
          vec3 col = mix(vec3(0.012, 0.016, 0.026), mix(vec3(0.05, 0.36, 0.46), uCool, 0.35), rim * 0.55);
          gl_FragColor = vec4(col, mask * 0.94 * uOpacity);
        }
      `}),g=new t.InstancedMesh(p,h,110);g.instanceMatrix.setUsage(t.DynamicDrawUsage),g.frustumCulled=!1,g.renderOrder=6;let _=this._mulberry32(1717),v=Array.from({length:110},()=>({ang:_()*Math.PI*2,phase:_(),spd:.72+_()*.65,size:.45+_()**1.35*2.15,rot:(_()-.5)*3.14}));e.add(g),this.group.add(e),this._accretionCanopy={group:e,cloudMesh:l,streakMesh:f,cloudUniforms:s,streakUniforms:u,fleckInst:g,fleckUniforms:m,fleckData:v,fleckCount:110},this._uniformSets.push(s,u,m),this._disposables.push(a,c,d,p,h)}_createWeldedMonolithGeometry(){return e._shared.monolithGeo}_buildLayer18_VoidEclipseSkyVortex(){let e=this._sharedGeo(`skyVortex82`,()=>{let e=new t.PlaneGeometry(82,82,1,1);return e.rotateX(Math.PI/2),e}),n={uNoiseTex:{value:this._noiseTex},uTime:{value:0},uOpacity:{value:0},uGlow:{value:1},uPrimary:{value:this._cPrimary.clone()},uRim:{value:this._cRim.clone()},uVoid:{value:this._cVoid.clone()}},r=new t.ShaderMaterial({uniforms:n,transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.DoubleSide,vertexShader:`
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,fragmentShader:`
        varying vec2 vUv;
        uniform float uTime, uOpacity, uGlow;
        uniform vec3 uPrimary, uRim, uVoid;
        uniform sampler2D uNoiseTex;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 0.98) discard;
          float ang = atan(p.y, p.x);
          float spiral = ang + r * 4.2 - uTime * 0.45;
          float n1 = texture2D(uNoiseTex, vec2(spiral * 0.15915, r * 0.75)).r;
          float n2 = texture2D(uNoiseTex, p * 0.85 + vec2(uTime * 0.05, -uTime * 0.04)).g;
          float cloud = smoothstep(0.22, 0.82, n1 * 0.62 + n2 * 0.45);
          float eye = smoothstep(0.08, 0.26, r);
          float outerFade = 1.0 - smoothstep(0.45, 0.96, r);
          // Deep eclipse shadow cloud with luminous dark-violet vortex veins
          float vein = smoothstep(0.55, 0.88, n1) * (1.0 - smoothstep(0.22, 0.68, r));
          vec3 col = mix(uVoid * 0.8 + vec3(0.02, 0.005, 0.04), mix(uPrimary * 0.72, uRim * 0.8, vein * 0.5), vein * (0.75 + 0.3 * uGlow));
          float alpha = eye * outerFade * (0.42 + 0.50 * cloud) * uOpacity;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `}),i=new t.Mesh(e,r);i.position.y=22.5,i.renderOrder=1,this.group.add(i),this._skyVortex={mesh:i,uniforms:n},this._uniformSets.push(n),this._disposables.push(e,r)}_buildLayer19_FloatingArcaneRingAndPillar(){let e=new t.Group,n=this._sharedGeo(`arcaneRing`,()=>{let e=new t.RingGeometry(6.3,8.3,48,1);return e.rotateX(-Math.PI/2),e}),r={uTime:{value:0},uOpacity:{value:0},uGlow:{value:1},uPrimary:{value:this._cPrimary.clone()},uRim:{value:this._cRim.clone()},uCore:{value:this._cCore.clone()}},i=new t.ShaderMaterial({uniforms:r,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide,vertexShader:`varying vec3 vPos; void main() { vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        varying vec3 vPos;
        uniform float uTime, uOpacity, uGlow;
        uniform vec3 uPrimary, uRim, uCore;
        void main() {
          float r = length(vPos.xz);
          float ang = atan(vPos.z, vPos.x);
          float normR = (r - 6.30) / 2.00;
          float edge1 = smoothstep(0.08, 0.0, abs(normR - 0.12));
          float edge2 = smoothstep(0.08, 0.0, abs(normR - 0.88));
          float seg = fract((ang + 3.14159) / 6.28318 * 18.0);
          float rune = step(0.25, seg) * step(seg, 0.75) * smoothstep(0.20, 0.30, normR) * (1.0 - smoothstep(0.70, 0.80, normR));
          float mask = clamp(edge1 + edge2 + rune * 0.85, 0.0, 1.0);
          vec3 col = mix(uPrimary, uRim, edge1 + edge2 * 0.8);
          col = mix(col, uCore, (edge1 + edge2) * 0.35);
          gl_FragColor = vec4(col * (0.95 + 0.38 * uGlow), mask * uOpacity * 0.82);
        }
      `}),a=new t.Mesh(n,i);a.position.y=.65,a.renderOrder=3,e.add(a);let o=this._sharedGeo(`arcaneCyl`,()=>new t.CylinderGeometry(8.7,8.84,6.2,40,1,!0));o.translate(0,2.2,0);let s={uTime:{value:0},uOpacity:{value:0},uGlow:{value:1},uPrimary:{value:this._cPrimary.clone()},uRim:{value:this._cRim.clone()}},c=new t.ShaderMaterial({uniforms:s,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide,vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        varying vec2 vUv;
        uniform float uTime, uOpacity, uGlow;
        uniform vec3 uPrimary, uRim;
        void main() {
          float pillars = pow(0.5 + 0.5 * sin(vUv.x * 75.398 + uTime * 1.4), 3.0);
          float rise = fract(vUv.y * 1.5 - uTime * 1.1);
          float vFade = smoothstep(0.0, 0.14, vUv.y) * (1.0 - smoothstep(0.35, 1.0, vUv.y));
          float mask = vFade * (0.28 + 0.72 * pillars) * (0.55 + 0.45 * sin(rise * 3.14159));
          vec3 col = mix(uPrimary, uRim, pillars * 0.65 + (1.0 - vUv.y) * 0.3);
          gl_FragColor = vec4(col * (0.85 + 0.32 * uGlow), mask * uOpacity * 0.52);
        }
      `}),l=new t.Mesh(o,c);l.renderOrder=3,e.add(l),this.group.add(e),this._arcaneArray3D={group:e,floatRing:a,ringUniforms:r,barrierCyl:l,cylUniforms:s},this._uniformSets.push(r,s),this._disposables.push(n,i,o,c)}_buildLayer20_SpatialRiftAndAccretionDisks(){let e=new t.Group;e.position.y=this.sphereHeight;let n=this._sharedGeo(`riftQuad`,()=>new t.PlaneGeometry(4.6,1.8,1,1)),r={uOpen:{value:0},uOpacity:{value:0},uGlow:{value:1},uPrimary:{value:this._cPrimary.clone()},uRim:{value:this._cRim.clone()},uCore:{value:this._cCore.clone()}},i=new t.ShaderMaterial({uniforms:r,transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.DoubleSide,vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        varying vec2 vUv;
        uniform float uOpen, uOpacity, uGlow;
        uniform vec3 uPrimary, uRim, uCore;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float width = max(0.015, (1.0 - p.x * p.x) * (0.08 + 0.42 * uOpen));
          float d = abs(p.y) / width;
          if (d > 2.2) discard;
          float blackCore = 1.0 - smoothstep(0.55, 0.92, d);
          float rimGlow = exp(-pow((d - 0.95) * 3.8, 2.0));
          vec3 col = mix(vec3(0.01, 0.0, 0.03), mix(uRim, uCore, 0.55) * (1.2 + 0.4 * uGlow), smoothstep(0.25, 0.9, rimGlow));
          float alpha = clamp(max(blackCore, rimGlow), 0.0, 1.0) * smoothstep(1.0, 0.72, abs(p.x)) * uOpacity;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `}),a=new t.Mesh(n,i);a.rotation.z=.28,a.renderOrder=8,e.add(a);let o=this._sharedGeo(`accDisk_`+this.baseRadius,()=>{let e=new t.RingGeometry(this.baseRadius*1.18,this.baseRadius*2.48,40,1);return e.rotateX(-Math.PI/2),e}),s={uNoiseTex:{value:this._noiseTex},uTime:{value:0},uOpacity:{value:0},uGlow:{value:1},uPrimary:{value:this._cPrimary.clone()},uRim:{value:this._cRim.clone()},uCore:{value:this._cCore.clone()},uCool:{value:this._cCool.clone()},uWarm:{value:this._cWarm.clone()},uVoid:{value:this._cVoid.clone()}},c=new t.ShaderMaterial({uniforms:s,transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.DoubleSide,vertexShader:`varying vec3 vPos; void main() { vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        varying vec3 vPos;
        uniform sampler2D uNoiseTex;
        uniform float uTime, uOpacity, uGlow;
        uniform vec3 uPrimary, uRim, uCore, uCool, uWarm, uVoid;
        void main() {
          float r = length(vPos.xz);
          float nr = (r - 4.67) * 0.1941748;
          if (nr < 0.0 || nr > 1.0) discard;
          float ang = atan(vPos.z, vPos.x);
          float swirl = ang + nr * 4.5 - uTime * 3.4;
          float s1 = texture2D(uNoiseTex, vec2(cos(swirl) * 0.42 + 0.15, sin(swirl) * 0.42 + 0.51) + nr * 0.60).r;
          float s2 = texture2D(uNoiseTex, vec2(cos(swirl * 2.0) * 0.78, sin(swirl * 2.0) * 0.78) + nr * 1.08 - uTime * 0.24).g;
          float band = smoothstep(0.0, 0.16, nr) * (1.0 - smoothstep(0.55, 1.0, nr));
          float streak = smoothstep(0.32, 0.82, s1 * 0.58 + s2 * 0.52);
          float ihd = (nr - 0.16) * 10.0;
          float innerHot = exp(-(ihd * ihd));
          vec3 diskHue = mix(uWarm, uCool, smoothstep(0.10, 0.85, nr));
          vec3 col = mix(uVoid * 0.7 + vec3(0.03, 0.005, 0.06), mix(diskHue, uRim, 0.35), streak * 0.88);
          col = mix(col, uCore, innerHot * 0.45) * (0.95 + 0.38 * uGlow);
          float alpha = band * (0.35 + 0.65 * streak) * uOpacity * 0.56;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `}),l=new t.Mesh(o,c);l.rotation.set(.42,0,.32),l.renderOrder=6,e.add(l);let u=new t.Mesh(o,c);u.rotation.set(-.38,1.2,-.36),u.scale.setScalar(.86),u.renderOrder=6,e.add(u),this.group.add(e),this._accretionDisks={group:e,birthRift:a,riftUniforms:r,disk1:l,disk2:u,diskUniforms:s},this._uniformSets.push(r,s),this._disposables.push(n,i,o,c)}_buildLayer21_LevitatingMonolithSlabs(){let e=this._createWeldedMonolithGeometry(),n=this._createStylizedRockMaterial(2433579,.07),r=new t.InstancedMesh(e,n,18);r.instanceMatrix.setUsage(t.DynamicDrawUsage),r.frustumCulled=!1;let i=this._mulberry32(6060),a=[];for(let e=0;e<18;e++){let n=e/18*Math.PI*2+(i()-.5)*.22;a.push({ang:n,startR:3.4+i()*2.2,orbitR:6.2+i()*3.8,targetY:2.2+i()*6.4,liftDelay:i()*.14,orbitSpeed:(.45+i()*.55)*(e%2==0?1:-1),size:.19+i()*.18,tilt:new t.Vector3((i()-.5)*1.4,i()*6.28,(i()-.5)*1.4),rotSpeed:new t.Vector3((i()-.5)*1.2,(i()-.5)*1.4,(i()-.5)*1.2),blastSpeed:5.5+i()*5.5,blastUp:3.2+i()*4.2})}this.group.add(r),this._monoliths={inst:r,mat:n,data:a,count:18},this._disposables.push(n)}_buildLayer22_ExternalGroundingLightning(){let e=this._mulberry32(7331),n=[];for(let t=0;t<5;t++){let r=t/5*Math.PI*2+.35,i=.25+e()*1.25;n.push({isFork:!1,parentIdx:-1,branchAt:0,segs:12,ang:r,targetR:i,width:.48+e()*.14,seed:e()*100,freq:3.5+e()*2})}for(let t=0;t<5;t++){let r=t%5;n.push({isFork:!0,parentIdx:r,branchAt:3+t%4,segs:4,ang:n[r].ang+(e()-.5)*.9,targetR:n[r].targetR+(e()-.5)*1.8,width:.085+e()*.035,seed:e()*100,freq:8.5+e()*5})}let r=0,i=0;for(let e of n)e.vertOffset=r,r+=(e.segs+1)*2,i+=e.segs*6,e.pts=Array.from({length:e.segs+1},()=>new t.Vector3);let a=new Float32Array(r*3),o=new Float32Array(r*2),s=new Uint16Array(i),c=0;for(let e of n){for(let t=0;t<=e.segs;t++){let n=t/e.segs,r=e.vertOffset+t*2;o[r*2]=n,o[r*2+1]=0,o[(r+1)*2]=n,o[(r+1)*2+1]=1}for(let t=0;t<e.segs;t++){let n=e.vertOffset+t*2;s[c++]=n,s[c++]=n+1,s[c++]=n+2,s[c++]=n+1,s[c++]=n+3,s[c++]=n+2}}let l=new t.BufferGeometry;l.setAttribute(`position`,new t.BufferAttribute(a,3)),l.setAttribute(`uv`,new t.BufferAttribute(o,2)),l.setIndex(new t.BufferAttribute(s,1));let u={uOpacity:{value:0},uGlow:{value:1},uPrimary:{value:this._cPrimary.clone()},uRim:{value:this._cRim.clone()},uCore:{value:this._cCore.clone()}},d=new t.ShaderMaterial({uniforms:u,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide,vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        varying vec2 vUv;
        uniform float uOpacity, uGlow;
        uniform vec3 uPrimary, uRim, uCore;
        void main() {
          float dist = abs(vUv.y - 0.5) * 2.0;
          float core = smoothstep(0.40, 0.0, dist);
          float aura = exp(-dist * 3.2);
          float endFade = smoothstep(0.0, 0.08, vUv.x) * (1.0 - smoothstep(0.85, 1.0, vUv.x));
          vec3 col = mix(uPrimary, uRim, aura * 0.78);
          col = mix(col, mix(uRim, uCore, 0.72), core * 0.72);
          gl_FragColor = vec4(col * (1.15 + 0.38 * uGlow), (aura * 0.78 + core * 0.52) * endFade * uOpacity);
        }
      `}),f=new t.Mesh(l,d);f.frustumCulled=!1,f.renderOrder=9,this.group.add(f),this._groundArcs={mesh:f,geo:l,positions:a,bolts:n,uniforms:u},this._uniformSets.push(u),this._disposables.push(l,d)}_buildLayer23_CataclysmSecondWave(){let e=new t.Group,n=this._sharedGeo(`geyserPillar`,()=>{let e=new t.CylinderGeometry(.18,.56,7.6,8,1,!0);return e.translate(0,3.8,0),e}),r={uTime:{value:0},uOpacity:{value:0},uGlow:{value:1},uPrimary:{value:this._cPrimary.clone()},uRim:{value:this._cRim.clone()},uCore:{value:this._cCore.clone()}},i=new t.ShaderMaterial({uniforms:r,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide,vertexShader:`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        uniform float uTime, uOpacity, uGlow;
        uniform vec3 uPrimary, uRim, uCore;
        void main() {
          float streak = 0.45 + 0.55 * sin(vUv.x * 25.13 + uTime * 10.0) * sin(vUv.y * 10.0 - uTime * 18.0);
          float vFade = smoothstep(0.0, 0.12, vUv.y) * (1.0 - smoothstep(0.35, 1.0, vUv.y));
          vec3 col = mix(uPrimary, uRim, streak * 0.72);
          col = mix(col, uCore, smoothstep(0.80, 1.0, streak) * 0.35);
          gl_FragColor = vec4(col * (1.05 + 0.36 * uGlow), vFade * streak * uOpacity * 0.85);
        }
      `}),a=new t.InstancedMesh(n,i,10);a.instanceMatrix.setUsage(t.DynamicDrawUsage),a.frustumCulled=!1,a.renderOrder=8;let o=this._mulberry32(31415),s=[];for(let e=0;e<10;e++){let t=e/10*Math.PI*2+(o()-.5)*.35;s.push({x:Math.cos(t)*(3.9+o()*1.6),z:Math.sin(t)*(3.9+o()*1.6),tiltX:(o()-.5)*.28,tiltZ:(o()-.5)*.28,hScale:.75+o()*.75,delay:o()*.03})}e.add(a),this.group.add(e),this._cataclysm2={group:e,pInst:a,pUniforms:r,pData:s,pCount:10},this._uniformSets.push(r),this._disposables.push(n,i)}_buildLayer24_ShatteredDimensionShards(){let e=new t.BufferGeometry,n=new Float32Array([0,.55,0,-.24,.04,.05,.28,-.05,.04,.02,-.48,0,-.18,.06,-.06,.22,-.04,-.05]);e.setAttribute(`position`,new t.BufferAttribute(n,3)),e.setIndex([0,1,2,1,3,2,0,5,4,4,5,3,0,4,1,1,4,3,0,2,5,2,3,5]),e.computeVertexNormals();let r={uOpacity:{value:0},uGlow:{value:1},uPrimary:{value:this._cPrimary.clone()},uRim:{value:this._cRim.clone()},uCore:{value:this._cCore.clone()}},i=new t.ShaderMaterial({uniforms:r,transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.DoubleSide,vertexShader:`
        varying vec3 vN, vV;
        void main() {
          vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * mat3(instanceMatrix) * normal);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,fragmentShader:`
        varying vec3 vN, vV;
        uniform float uOpacity, uGlow;
        uniform vec3 uPrimary, uRim, uCore;
        void main() {
          float ndv = abs(dot(normalize(vN), normalize(vV)));
          float fres = pow(1.0 - ndv, 2.2);
          // Chromatic prism dispersion: obsidian mirror center -> iridescent cyan/magenta/violet prism rim!
          vec3 prism = mix(vec3(0.28, 0.85, 1.0), uRim, smoothstep(0.15, 0.85, fres));
          vec3 col = mix(vec3(0.03, 0.01, 0.07), prism * (1.25 + 0.45 * uGlow), clamp(fres * 1.25, 0.0, 1.0));
          col += uCore * pow(fres, 4.0) * 0.65;
          gl_FragColor = vec4(col, (0.58 + 0.40 * fres) * uOpacity);
        }
      `}),a=new t.InstancedMesh(e,i,48);a.instanceMatrix.setUsage(t.DynamicDrawUsage),a.frustumCulled=!1,a.renderOrder=8;let o=this._mulberry32(2424),s=[];for(let e=0;e<48;e++){let n=o()*Math.PI*2;s.push({ang:n,rad:2.2+o()*3.8,yOff:(o()-.42)*3.8,orbitSpd:(.4+o()*.7)*(e%2==0?1:-1),size:.35+o()*.58,rot:new t.Vector3(o()*6,o()*6,o()*6),rotSpd:new t.Vector3((o()-.5)*4,(o()-.5)*4,(o()-.5)*4),blastSpd:6.5+o()*7,blastY:2+o()*5})}this.group.add(a),this._dimensionShards={inst:a,uniforms:r,data:s,count:48},this._uniformSets.push(r),this._disposables.push(e,i)}_buildLayer26_CosmicStardustVortex(){let e=this._mulberry32(2626),n=new Float32Array(1080),r=new Float32Array(1440);for(let t=0;t<360;t++)r[t*4]=e()*Math.PI*2,r[t*4+1]=2+e()*9.5,r[t*4+2]=(e()-.45)*5.5,r[t*4+3]=e();let i=new t.BufferGeometry;i.setAttribute(`position`,new t.BufferAttribute(n,3)),i.setAttribute(`aSeed`,new t.BufferAttribute(r,4));let a={uTime:{value:0},uProgress:{value:0},uSphereY:{value:this.sphereHeight},uGrav:{value:1},uOpacity:{value:0},uGlow:{value:1},uPrimary:{value:this._cPrimary.clone()},uRim:{value:this._cRim.clone()},uCore:{value:this._cCore.clone()},uCool:{value:this._cCool.clone()},uWarm:{value:this._cWarm.clone()}},o=new t.ShaderMaterial({uniforms:a,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,vertexShader:`
        attribute vec4 aSeed;
        uniform float uTime, uProgress, uSphereY, uGrav;
        varying float vTwinkle;
        varying float vHue;
        void main() {
          float ang0 = aSeed.x;
          float rad0 = aSeed.y;
          float y0 = aSeed.z;
          float ph = aSeed.w;
          vHue = ph;
          vTwinkle = 0.55 + 0.45 * sin(uTime * (6.0 + ph * 8.0) + ph * 20.0);

          vec3 pos;
          if (uProgress < 0.74) {
            // Logarithmic galactic spiral being devoured into the black hole!
            float cyc = fract(uTime * (0.28 + ph * 0.25) * uGrav + ph);
            float r = mix(rad0, 1.1, cyc * cyc);
            float ang = ang0 + cyc * 4.2 + uTime * 0.55;
            float y = uSphereY + y0 * (1.0 - cyc * 0.75);
            pos = vec3(cos(ang) * r, max(0.2, y), sin(ang) * r);
          } else {
            // Gentle mythic starlight fallout snow drifting down after cataclysm
            float ft = (uProgress - 0.74) / 0.26;
            float ang = ang0 + ft * 1.4;
            float r = rad0 * (0.45 + 0.85 * pow(ft, 0.6));
            float y = max(0.15, (uSphereY + 2.8 + y0) - ft * (3.2 + ph * 2.5));
            pos = vec3(cos(ang) * r, y, sin(ang) * r);
          }
          vec4 mv = modelViewMatrix * vec4(pos, 1.0);
          gl_PointSize = clamp((16.0 + ph * 22.0) / max(-mv.z, 1.0), 2.0, 9.0);
          gl_Position = projectionMatrix * mv;
        }
      `,fragmentShader:`
        uniform float uOpacity, uGlow;
        uniform vec3 uPrimary, uRim, uCore, uCool, uWarm;
        varying float vTwinkle, vHue;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float d = length(c);
          if (d > 0.5) discard;
          float star = exp(-d * 7.5);
          vec3 col = vHue < 0.38 ? mix(uCool, uPrimary, vHue / 0.38) : (vHue < 0.72 ? mix(uPrimary, uRim, (vHue - 0.38) / 0.34) : mix(uRim, uWarm, (vHue - 0.72) / 0.28));
          col = mix(col, uCore, smoothstep(0.35, 0.95, star) * 0.85);
          gl_FragColor = vec4(col * (1.1 + 0.35 * uGlow), star * vTwinkle * uOpacity);
        }
      `}),s=new t.Points(i,o);s.frustumCulled=!1,s.renderOrder=8,this.group.add(s),this._stardust={pts:s,uniforms:a},this._uniformSets.push(a),this._disposables.push(i,o)}_buildLayer28_PerimeterArcanePylons(){let e=this._sharedGeo(`pylonObelisk`,()=>{let e=new t.CylinderGeometry(.06,.34,3.6,4,1);return e.translate(0,1.8,0),e}),n={uTime:{value:0},uOpacity:{value:0},uGlow:{value:1},uPrimary:{value:this._cPrimary.clone()},uRim:{value:this._cRim.clone()},uCore:{value:this._cCore.clone()}},r=new t.ShaderMaterial({uniforms:n,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide,vertexShader:`
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }
      `,fragmentShader:`
        varying vec2 vUv;
        uniform float uTime, uOpacity, uGlow;
        uniform vec3 uPrimary, uRim, uCore;
        void main() {
          float pulse = 0.5 + 0.5 * sin(vUv.y * 12.0 - uTime * 7.0);
          float edge = smoothstep(0.0, 0.14, vUv.y) * (1.0 - smoothstep(0.65, 1.0, vUv.y));
          vec3 col = mix(uPrimary, mix(uRim, uCore, 0.35), pulse * 0.7);
          gl_FragColor = vec4(col * (0.95 + 0.35 * uGlow), edge * (0.42 + 0.58 * pulse) * uOpacity * 0.68);
        }
      `}),i=new t.InstancedMesh(e,r,6);i.instanceMatrix.setUsage(t.DynamicDrawUsage),i.frustumCulled=!1,i.renderOrder=4,this.group.add(i),this._pylons={inst:i,uniforms:n,count:6},this._uniformSets.push(n),this._disposables.push(e,r)}_buildLayer29_GroundPressureRipples(){let e=this._sharedGeo(`pressureRing`,()=>{let e=new t.RingGeometry(.86,1,36,1);return e.rotateX(-Math.PI/2),e}),n={uNoiseTex:{value:this._noiseTex},uOpacity:{value:0},uGlow:{value:1},uPrimary:{value:this._cPrimary.clone()},uRim:{value:this._cRim.clone()}},r=new t.ShaderMaterial({uniforms:n,transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.DoubleSide,vertexShader:`
        varying vec3 vPos;
        void main() { vPos = position; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }
      `,fragmentShader:`
        varying vec3 vPos;
        uniform sampler2D uNoiseTex;
        uniform float uOpacity, uGlow;
        uniform vec3 uPrimary, uRim;
        void main() {
          float r = length(vPos.xz);
          float ang = atan(vPos.z, vPos.x);
          float n = texture2D(uNoiseTex, vec2(ang * 0.48 + 0.5, r * 2.2)).r;
          float band = smoothstep(0.86, 0.93, r) * (1.0 - smoothstep(0.93, 1.0, r)) * smoothstep(0.28, 0.78, n);
          if (band < 0.02) discard;
          vec3 col = mix(vec3(0.46, 0.40, 0.35), vec3(0.76, 0.68, 0.58), n);
          gl_FragColor = vec4(col, band * uOpacity * 0.42);
        }
      `}),i=new t.InstancedMesh(e,r,3);i.instanceMatrix.setUsage(t.DynamicDrawUsage),i.frustumCulled=!1,i.renderOrder=4,this.group.add(i),this._groundRipples={inst:i,uniforms:n,count:3},this._uniformSets.push(n),this._disposables.push(e,r)}_buildLayer30_ThreeStageCataclysmFinale(){let e=new t.Group,n=this._sharedGeo(`flareQuad`,()=>new t.PlaneGeometry(11.5,4.2,1,1)),r={uOpacity:{value:0},uGlow:{value:1},uRim:{value:this._cRim.clone()},uCore:{value:this._cCore.clone()}},i=new t.ShaderMaterial({uniforms:r,transparent:!0,depthWrite:!1,depthTest:!1,blending:t.AdditiveBlending,side:t.DoubleSide,vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        varying vec2 vUv;
        uniform float uOpacity, uGlow;
        uniform vec3 uRim, uCore;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float hBeam = exp(-abs(p.y) * 26.0) * (1.0 - smoothstep(0.1, 1.0, abs(p.x)));
          float vBeam = exp(-abs(p.x) * 22.0) * (1.0 - smoothstep(0.1, 1.0, abs(p.y)));
          float center = exp(-length(p * vec2(2.2, 1.4)) * 5.5);
          float m = clamp(hBeam + vBeam * 0.72 + center, 0.0, 1.0);
          vec3 col = mix(uRim, uCore, clamp(center + hBeam * 0.75, 0.0, 1.0));
          gl_FragColor = vec4(col * (1.2 + 0.35 * uGlow), m * uOpacity);
        }
      `}),a=new t.Mesh(n,i);a.renderOrder=11,e.add(a);let o=this._sharedGeo(`voidExpSphere`,()=>new t.SphereGeometry(1,28,18)),s={uNoiseTex:{value:this._noiseTex},uCrack:{value:0},uOpacity:{value:0},uGlow:{value:1},uPrimary:{value:this._cPrimary.clone()},uRim:{value:this._cRim.clone()},uCore:{value:this._cCore.clone()}},c=new t.ShaderMaterial({uniforms:s,transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.FrontSide,vertexShader:`
        varying vec3 vN, vV, vLocal;
        void main() {
          vLocal = normalize(position);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,fragmentShader:`
        varying vec3 vN, vV, vLocal;
        uniform float uCrack, uOpacity, uGlow;
        uniform vec3 uPrimary, uRim, uCore;
        uniform sampler2D uNoiseTex;
        void main() {
          float ndv = clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0);
          float fres = pow(1.0 - ndv, 2.4);
          float n = texture2D(uNoiseTex, vLocal.xz * 0.85 + vec2(0.5)).r * 0.62 + texture2D(uNoiseTex, vLocal.xy * 1.45 + vec2(0.5)).g * 0.38;
          // Fractal shell erosion as uCrack grows from 0 -> 1!
          if (n < uCrack * 0.92) discard;
          float crackEdge = smoothstep(uCrack * 0.92 + 0.14, uCrack * 0.92, n);
          vec3 edgeCol = mix(uRim, uCore, crackEdge * 0.65) * (1.15 + 0.4 * uGlow);
          vec3 col = mix(vec3(0.02, 0.005, 0.05), edgeCol, clamp(crackEdge + fres * 0.85, 0.0, 1.0));
          gl_FragColor = vec4(col, (0.76 + 0.22 * fres) * uOpacity);
        }
      `}),l=new t.Mesh(o,c);l.position.y=.65,l.renderOrder=7,e.add(l);let u=this._sharedGeo(`cataclysmBeam`,()=>{let e=new t.CylinderGeometry(1.45,2.15,16.5,20,1,!0);return e.translate(0,8.25,0),e}),d={uTime:{value:0},uOpacity:{value:0},uGlow:{value:1},uPrimary:{value:this._cPrimary.clone()},uRim:{value:this._cRim.clone()},uCore:{value:this._cCore.clone()}},f=new t.ShaderMaterial({uniforms:d,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide,vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        varying vec2 vUv;
        uniform float uTime, uOpacity, uGlow;
        uniform vec3 uPrimary, uRim, uCore;
        void main() {
          float bands = 0.45 + 0.55 * sin(vUv.x * 31.416 + uTime * 8.0) * sin(vUv.y * 12.0 - uTime * 16.0);
          float vFade = smoothstep(0.0, 0.08, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
          vec3 col = mix(uPrimary, uRim, bands * 0.72);
          col = mix(col, uCore, smoothstep(0.84, 1.0, bands) * 0.32);
          gl_FragColor = vec4(col * (0.95 + 0.35 * uGlow), vFade * bands * uOpacity * 0.62);
        }
      `}),p=new t.Mesh(u,f);p.renderOrder=7,e.add(p);let m=[],h=[],g=[];for(let e=0;e<=8;e++){let t=e/8,n=Math.sin(t**.7*Math.PI)*1.48,r=t*6.4,i=Math.sin(t*Math.PI*.85)*1.75+t*1.25;m.push(-n,i,r,n,i,r),h.push(0,t,1,t)}for(let e=0;e<8;e++){let t=e*2;g.push(t,t+1,t+2,t+1,t+3,t+2)}let _=new t.BufferGeometry;_.setAttribute(`position`,new t.Float32BufferAttribute(m,3)),_.setAttribute(`uv`,new t.Float32BufferAttribute(h,2)),_.setIndex(g);let v={uNoiseTex:{value:this._noiseTex},uTime:{value:0},uOpacity:{value:0},uGlow:{value:1},uPrimary:{value:this._cPrimary.clone()},uRim:{value:this._cRim.clone()},uCore:{value:this._cCore.clone()},uCool:{value:this._cCool.clone()},uWarm:{value:this._cWarm.clone()}},y=new t.ShaderMaterial({uniforms:v,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide,vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,fragmentShader:`
        varying vec2 vUv;
        uniform sampler2D uNoiseTex;
        uniform float uTime, uOpacity, uGlow;
        uniform vec3 uPrimary, uRim, uCore, uCool, uWarm;
        void main() {
          float dx = abs(vUv.x - 0.5) * 2.0;
          float n = texture2D(uNoiseTex, vec2(vUv.x * 0.72, vUv.y * 0.60 - uTime * 0.54)).r;
          float edge = smoothstep(0.95, 0.25, dx + (n - 0.5) * 0.45);
          float spine = exp(-dx * 4.2);
          float lenFade = smoothstep(0.0, 0.14, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
          vec3 petalHue = mix(uWarm, uCool, smoothstep(0.15, 0.88, vUv.y));
          vec3 col = mix(petalHue, uRim, smoothstep(0.35, 0.88, spine + n * 0.35) * 0.55);
          col = mix(col, uCore, spine * (1.0 - vUv.y * 0.7) * 0.20);
          float alpha = edge * lenFade * (0.45 + 0.55 * n) * uOpacity * 0.78;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col * (1.08 + 0.36 * uGlow), alpha);
        }
      `}),b=new t.InstancedMesh(_,y,16);b.instanceMatrix.setUsage(t.DynamicDrawUsage),b.frustumCulled=!1,b.renderOrder=8,e.add(b);let x=this._sharedGeo(`ring3DSupernova`,()=>new t.RingGeometry(.84,1,40,1)),S={uTime:{value:0},uOpacity:{value:0},uGlow:{value:1},uPrimary:{value:this._cPrimary.clone()},uRim:{value:this._cRim.clone()},uCore:{value:this._cCore.clone()}},C=new t.ShaderMaterial({uniforms:S,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide,vertexShader:`varying vec3 vPos; void main() { vPos = position; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,fragmentShader:`
        varying vec3 vPos;
        uniform float uTime, uOpacity, uGlow;
        uniform vec3 uPrimary, uRim, uCore;
        void main() {
          float r = length(vPos.xy);
          float ang = atan(vPos.y, vPos.x);
          float crest = exp(-pow((r - 0.935) * 32.0, 2.0));
          float streak = 0.55 + 0.45 * sin(ang * 14.0 + uTime * 9.0) * cos(ang * 6.0 - uTime * 5.0);
          vec3 col = mix(uPrimary, uRim, 0.78);
          col = mix(col, uCore, crest * 0.45);
          gl_FragColor = vec4(col * (1.1 + 0.4 * uGlow), crest * streak * uOpacity * 0.92);
        }
      `}),w=new t.InstancedMesh(x,C,3);w.instanceMatrix.setUsage(t.DynamicDrawUsage),w.frustumCulled=!1,w.renderOrder=9,e.add(w);let T=this._sharedGeo(`obsidianShell`,()=>new t.CylinderGeometry(.42,.52,.09,5,1)),E={uOpacity:{value:0},uGlow:{value:1},uRim:{value:this._cRim.clone()},uCore:{value:this._cCore.clone()}},D=new t.ShaderMaterial({uniforms:E,transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.DoubleSide,vertexShader:`
        varying vec3 vN, vV;
        void main() {
          vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * mat3(instanceMatrix) * normal);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,fragmentShader:`
        varying vec3 vN, vV;
        uniform float uOpacity, uGlow;
        uniform vec3 uRim, uCore;
        void main() {
          float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.7);
          vec3 edge = mix(uRim, uCore, f * 0.55) * (1.2 + 0.4 * uGlow);
          vec3 col = mix(vec3(0.02, 0.005, 0.05), edge, smoothstep(0.18, 0.85, f));
          gl_FragColor = vec4(col, (0.85 + 0.15 * f) * uOpacity);
        }
      `}),O=new t.InstancedMesh(T,D,64);O.instanceMatrix.setUsage(t.DynamicDrawUsage),O.frustumCulled=!1,O.renderOrder=8;let k=this._mulberry32(3030),A=[];for(let e=0;e<64;e++){let e=k()*Math.PI*2,n=.15+k()*1.15;A.push({dx:Math.cos(e)*Math.cos(n),dy:Math.sin(n),dz:Math.sin(e)*Math.cos(n),spd:5.8+k()*7.2,size:.58+k()*.95,rot:new t.Vector3(k()*6,k()*6,k()*6),rotV:new t.Vector3((k()-.5)*11,(k()-.5)*11,(k()-.5)*11)})}e.add(O);let j=this._sharedGeo(`sparkQuad`,()=>new t.PlaneGeometry(.11,1.35,1,1));j.rotateX(Math.PI/2);let M={uOpacity:{value:0},uGlow:{value:1},uRim:{value:this._cRim.clone()},uCore:{value:this._cCore.clone()}},N=new t.ShaderMaterial({uniforms:M,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide,vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,fragmentShader:`
        varying vec2 vUv;
        uniform float uOpacity, uGlow;
        uniform vec3 uRim, uCore;
        void main() {
          float dx = abs(vUv.x - 0.5) * 2.0;
          float core = exp(-dx * 4.0) * smoothstep(0.0, 0.35, vUv.y) * (1.0 - smoothstep(0.80, 1.0, vUv.y));
          vec3 col = mix(uRim, uCore, smoothstep(0.30, 0.95, vUv.y) * 0.85);
          gl_FragColor = vec4(col * (1.2 + 0.4 * uGlow), core * uOpacity);
        }
      `}),P=new t.InstancedMesh(j,N,240);P.instanceMatrix.setUsage(t.DynamicDrawUsage),P.frustumCulled=!1,P.renderOrder=10;let F=[];for(let e=0;e<240;e++){let e=k()*Math.PI*2,t=3.2+k()*9.5,n=4.5+k()*10.5;F.push({vx:Math.cos(e)*t,vy:n,vz:Math.sin(e)*t,delay:k()*.035,scale:.65+k()*1.1})}e.add(P),this.group.add(e),this._finale3Stage={group:e,crossFlare:a,flareUniforms:r,voidExpSphere:l,voidExpUniforms:s,skyBeam:p,beamUniforms:d,petalInst:b,petalUniforms:v,petalCount:16,ring3DInst:w,ring3DUniforms:S,shellInst:O,shUniforms:E,shellData:A,shellCount:64,spkInst:P,spkUniforms:M,spkData:F,spkCount:240},this._uniformSets.push(r,s,d,v,S,E,M),this._disposables.push(n,i,o,c,u,f,_,y,x,C,T,D,j,N)}_buildLayer31_MultiStageInkSpeedlines(){let e=new t.Group,n=(e=1.15)=>{let n={uGlow:{value:1},uInk:{value:1},uNoiseTex:{value:this._noiseTex},uPrimary:{value:this._cPrimary.clone()},uRim:{value:this._cRim.clone()},uCool:{value:this._cCool.clone()},uWarm:{value:this._cWarm.clone()},uVoid:{value:this._cVoid.clone()}},r=new t.ShaderMaterial({uniforms:n,transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.DoubleSide,vertexShader:`
          attribute float aAlpha;
          varying vec2 vUv;
          varying float vAlpha;
          void main() {
            vUv = uv;
            vAlpha = aAlpha;
            gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          }
        `,fragmentShader:`
          varying vec2 vUv;
          varying float vAlpha;
          uniform float uGlow, uInk;
          uniform vec3 uPrimary, uRim, uCool, uWarm, uVoid;
          uniform sampler2D uNoiseTex;
          void main() {
            if (vAlpha < 0.01) discard;
            float u = vUv.x;
            float v = abs(vUv.y - 0.5) * 2.0;
            float taper = smoothstep(0.0, 0.35, u) * (1.0 - smoothstep(0.62, 1.0, u));
            float bristle = texture2D(uNoiseTex, vec2(u * 1.4, vUv.y * 3.5)).g;
            float width = taper * (0.65 + 0.45 * bristle);
            float inkMask = smoothstep(width + 0.08, width * 0.45, v);
            float rimEdge = smoothstep(width + 0.20, width + 0.02, v) * (1.0 - inkMask);

            float alpha = clamp(inkMask * 0.96 + rimEdge * 0.65, 0.0, 1.0) * vAlpha * min(1.35, uInk);
            if (alpha < 0.02) discard;

            vec3 inkCol = vec3(0.010, 0.012, 0.022);
            vec3 edgeCol = mix(uCool, uPrimary, smoothstep(0.15, 0.85, u)) * (0.48 + 0.22 * uGlow);
            vec3 finalCol = mix(edgeCol, inkCol, smoothstep(0.15, 0.65, inkMask));
            gl_FragColor = vec4(finalCol, alpha);
          }
        `});return this._uniformSets.push(n),this._disposables.push(r),{mat:r,uniforms:n}},r=this._mulberry32(3131),i=this._sharedGeo(`inkStrokeQuad`,()=>new t.PlaneGeometry(.062,1.35,1,1));i.rotateX(Math.PI/2);let a=i.attributes.uv;for(let e=0;e<a.count;e++)a.setXY(e,a.getY(e),a.getX(e));let o=new Float32Array(164);i.setAttribute(`aAlpha`,new t.InstancedBufferAttribute(o,1));let s=n(1.18),c=new t.InstancedMesh(i,s.mat,164);c.instanceMatrix.setUsage(t.DynamicDrawUsage),c.frustumCulled=!1,c.renderOrder=9,e.add(c),this._disposables.push(i);let l=[],u=[],d=[];for(let e=0;e<=10;e++){let t=e/10,n=(t-.5)*1.15,r=.973,i=1.027;l.push(Math.cos(n)*r,0,Math.sin(n)*r,Math.cos(n)*i,0,Math.sin(n)*i),u.push(t,0,t,1)}for(let e=0;e<10;e++){let t=e*2;d.push(t,t+1,t+2,t+1,t+3,t+2)}let f=new t.BufferGeometry;f.setAttribute(`position`,new t.Float32BufferAttribute(l,3)),f.setAttribute(`uv`,new t.Float32BufferAttribute(u,2)),f.setIndex(d);let p=new Float32Array(32);f.setAttribute(`aAlpha`,new t.InstancedBufferAttribute(p,1));let m=n(1.16),h=new t.InstancedMesh(f,m.mat,32);h.instanceMatrix.setUsage(t.DynamicDrawUsage),h.frustumCulled=!1,h.renderOrder=8,e.add(h),this._disposables.push(f);let g=[],_=[],v=[];for(let e=0;e<=6;e++){let t=e/6,n=e===0||e===6?0:(e%2==0?1:-1)*.14,r=.025*(1-Math.abs(t-.5)*1.6);g.push(n-r,0,(t-.5)*1.5,n+r,0,(t-.5)*1.5),_.push(t,0,t,1)}for(let e=0;e<6;e++){let t=e*2;v.push(t,t+1,t+2,t+1,t+3,t+2)}let y=new t.BufferGeometry;y.setAttribute(`position`,new t.Float32BufferAttribute(g,3)),y.setAttribute(`uv`,new t.Float32BufferAttribute(_,2)),y.setIndex(v);let b=new Float32Array(28);y.setAttribute(`aAlpha`,new t.InstancedBufferAttribute(b,1));let x=n(1.35),S=new t.InstancedMesh(y,x.mat,28);S.instanceMatrix.setUsage(t.DynamicDrawUsage),S.frustumCulled=!1,S.renderOrder=10,e.add(S),this._disposables.push(y);let C=this._sharedGeo(`inkFocusQuad`,()=>new t.PlaneGeometry(10.5,10.5,1,1)),w={uNoiseTex:{value:this._noiseTex},uTime:{value:0},uOpacity:{value:0},uInk:{value:1},uRim:{value:this._cRim.clone()}},T=new t.ShaderMaterial({uniforms:w,transparent:!0,depthWrite:!1,depthTest:!1,blending:t.NormalBlending,side:t.DoubleSide,vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        varying vec2 vUv;
        uniform sampler2D uNoiseTex;
        uniform float uTime, uOpacity, uInk;
        uniform vec3 uRim;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r < 0.22 || r > 0.98) discard;
          float ang = atan(p.y, p.x);
          float angNorm = (ang + 3.14159265) * 10.185916;
          float seg = floor(angNorm);
          float segU = fract(angNorm);
          float tStep = floor(uTime * 20.0) * 0.173;
          vec2 h = texture2D(uNoiseTex, vec2(seg * 0.015625 + tStep, 0.37 + tStep * 0.31)).rg;
          float h1 = h.r;
          float h2 = h.g;
          if (h2 < 0.34) discard;
          float startR = 0.24 + h1 * 0.34;
          float endR = 0.68 + h2 * 0.30;
          if (r < startR || r > endR) discard;
          float lenT = (r - startR) / max(0.05, endR - startR);
          float needle = sin(lenT * 3.14159);
          float thick = (0.022 + 0.055 * h1) * needle;
          float d = abs(segU - (0.35 + h2 * 0.30));
          float line = smoothstep(thick + 0.015, thick * 0.25, d);
          float edge = smoothstep(thick + 0.045, thick + 0.008, d) * (1.0 - line);
          float alpha = clamp(line * 0.96 + edge * 0.78, 0.0, 1.0) * needle * uOpacity * min(1.35, uInk);
          if (alpha < 0.02) discard;
          vec3 col = mix(uRim * 1.15, vec3(0.01, 0.0, 0.02), smoothstep(0.15, 0.65, line));
          gl_FragColor = vec4(col, alpha);
        }
      `}),E=new t.Mesh(C,T);E.renderOrder=10,e.add(E),this._uniformSets.push(w),this._disposables.push(C,T);let D=Array.from({length:16},()=>({ang:r()*Math.PI*2,rad:3.4+r()*5.6,y:.14+r()*2.2,spd:1.8+r()*2.6,tilt:(r()-.5)*.35})),O=Array.from({length:36},()=>({theta:r()*Math.PI*2,phi:.35+Math.acos(2*r()-1)*.72,phase:r(),spd:1.1+r()*.9,startR:4.2+r()*4.5,wScale:.7+r()*.9,lScale:1+r()*1.3})),k=Array.from({length:34},()=>({ang:r()*Math.PI*2,phase:r(),spd:1+r()*.85,wScale:1+r()*1.1,lScale:1.4+r()*1.5})),A=Array.from({length:48},()=>{let e=r()*Math.PI*2,t=.08+r()**1.35*1.22;return{dx:Math.cos(e)*Math.cos(t),dy:Math.sin(t),dz:Math.sin(e)*Math.cos(t),spd:7+r()*11.5,delay:r()*.045,wScale:.95+r()*1.35,lScale:1.3+r()*2.1}}),j=Array.from({length:18},(e,t)=>({ang:t%6/6*Math.PI*2+.52+(r()-.5)*.24,rad:7.5+(r()-.5)*.9,phase:r(),spd:1.4+r()*1.1,wScale:.78+r()*.52,lScale:1.1+r()*1.2})),M=Array.from({length:16},(e,t)=>({diskIdx:t%2,ang:r()*Math.PI*2,rad:this.baseRadius*(1.28+r()*1.25),spd:(2.4+r()*2.2)*(t%2==0?1:-1)})),N=Array.from({length:28},()=>({theta:r()*Math.PI*2,phi:.35+r()*2.4,rad:this.baseRadius*(1.02+r()*.45),scale:.65+r()*.85,seed:r()*50}));this.group.add(e),this._inkLines={group:e,strokeBatch:c,strokeAlphas:o,totalStrokes:164,arcBatch:h,arcAlphas:p,totalArcs:32,boltInkInst:S,boltAlphas:b,boltInkData:N,boltInkCount:28,focusMesh:E,focusUniforms:w,swirlData:D,swirlCount:16,pullData:O,pullCount:36,windData:k,windCount:34,blastData:A,blastCount:48,pylonInkData:j,pylonInkCount:18,diskInkData:M,diskInkCount:16,rockInkCount:28}}applyConfig(e={}){Object.assign(this.config,e),this._cPrimary.set(this.config.primaryColor),this._cRim.set(this.config.rimColor),this._cCore.set(this.config.coreColor),this._cCool.set(this.config.coolColor),this._cWarm.set(this.config.warmColor),this._cVoid.set(this.config.voidColor),this.group.scale.setScalar(this.config.scale);for(let e of this._uniformSets)e.uPrimary&&e.uPrimary.value.copy(this._cPrimary),e.uRim&&e.uRim.value.copy(this._cRim),e.uCore&&e.uCore.value.copy(this._cCore),e.uCool&&e.uCool.value.copy(this._cCool),e.uWarm&&e.uWarm.value.copy(this._cWarm),e.uVoid&&e.uVoid.value.copy(this._cVoid),e.uGlow&&(e.uGlow.value=this.config.glowIntensity),e.uInk&&(e.uInk.value=this.config.inkIntensity);this._lightning.coreMat.color.copy(this._cCore),this._lightning.haloMat.color.copy(this._cRim),this._levitatingRocks.mat.emissive.copy(this._cPrimary),this._rubble.mat.emissive.copy(this._cPrimary),this._monoliths.mat.emissive.copy(this._cPrimary),this._aftermath.emberMat.color.copy(this._cRim),this._groundGlowDecal.material.color.copy(this._cRim)}setProgress(e,n){this.progress=Math.max(0,Math.min(1,e));let r=this.progress*this.duration,i=this.config.gravityPower,a=this.config.glowIntensity,o=this.config.impactPower,s=this.config.debrisDensity*this._lodScale,c=n?n.quaternion:null,l=Math.max(0,Math.min(1,this.progress/.22))**.92,u=1-.72*this._smoothstep(.735,.79,this.progress),d=(.85+.48*this._smoothstep(.22,.7,this.progress))*u,f=1-this._smoothstep(.8,.94,this.progress);this._magicCircle.uniforms.uTime.value=r*(1+.45*i),this._magicCircle.uniforms.uDraw.value=l,this._magicCircle.uniforms.uIntensity.value=d,this._magicCircle.uniforms.uFade.value=f,this._magicCircle.mesh.visible=f>.005&&l>.005;let p=this._smoothstep(.18,.3,this.progress)*(1-this._smoothstep(.69,.75,this.progress))*.72;this._tendrils.uniforms.uTime.value=r*(.9+.4*i),this._tendrils.uniforms.uOpacity.value=p,this._tendrils.group.rotation.y=r*.65*i,this._tendrils.group.visible=p>.01;let m=this._easeOutBack((this.progress-.22)/.14),h=1+.16*this._smoothstep(.36,.68,this.progress),g=(Math.exp(-(((this.progress-.54)*32)**2))+Math.exp(-(((this.progress-.64)*32)**2)))*i,_=Math.sin(r*7.5*i)*.032*this._smoothstep(.45,.68,this.progress)-g*.08,v=this._smoothstep(.675,.734,this.progress),y=1-.962*v**1.35,b=1-this._smoothstep(.74,.752,this.progress),x=this.progress<.22?1e-4:Math.max(1e-4,m*h*(1+_)*y*b),S=this._smoothstep(.22,.27,this.progress)*(1-this._smoothstep(.742,.754,this.progress)),C=this._easeOutCubic((this.progress-.655)/.057)*2.65,w=this.sphereHeight+2.65,T=this._easeInCubic((this.progress-.715)/.03)*(w-.85),E=Math.sin(r*2.2)*.12*(1-this._smoothstep(.65,.68,this.progress)),D=this.sphereHeight+E+C-T,O=this.sphereHeight+E-T;this._voidCore.mesh.position.y=D,this._voidCore.mesh.scale.setScalar(x),this._voidCore.mesh.visible=S>.01,this._voidCore.uniforms.uTime.value=r,this._voidCore.uniforms.uOpacity.value=S,this._voidCore.uniforms.uPulse.value=this._smoothstep(.45,.72,this.progress)*i,this._rimHalo.mesh.position.y=D,this._rimHalo.mesh.scale.setScalar(x*(1+.04*Math.sin(r*10))),this._rimHalo.mesh.visible=S>.01,this._rimHalo.uniforms.uTime.value=r,this._rimHalo.uniforms.uOpacity.value=S;let k=this._smoothstep(.26,.36,this.progress)*(1-this._smoothstep(.74,.77,this.progress));if(this._lightning.group.visible=k>.01,k>.01){this._lightning.group.position.y=D,this._lightning.group.scale.setScalar(x);let e=.88+.12*Math.sin(r*29);this._lightning.coreMat.opacity=Math.min(1,k*.98*e),this._lightning.haloMat.opacity=Math.min(.88,k*.68*(.65+.35*a));let t=(3.1+1*this._smoothstep(.42,.7,this.progress))*(.94+.08*Math.sin(r*19));this._lightning.coreSprite.scale.set(t,t,1),this._lightning.haloSprite.scale.set(t*2.1,t*2.1,1),this._lightning.ribbonUniforms.uOpacity.value=k*.96,this._lightning.group.updateMatrix(),n?(this._invMat.copy(this._lightning.group.matrix).invert(),this._vCamLocal.copy(n.position).applyMatrix4(this._invMat)):this._vCamLocal.set(0,1,10);let o=Math.floor(r*16)*1.37,s=this.baseRadius*.9,c=this._lightning.positions,l=this._lightning.bolts,u=.78+.22*this._smoothstep(.3,.68,this.progress);for(let e=0;e<l.length;e++){let t=l[e],n=t.segs,r=s*t.len*u,a=0,d=0,f=0;if(t.isFork){let e=l[t.parentIdx].pts[t.branchAt];a=e.x,d=e.y,f=e.z}for(let e=0;e<=n;e++){let c=e/n,l=Math.sin(c*Math.PI)*(t.isFork?.15:.26)*(.7+.38*i),u=Math.sin(c*t.freq+o+t.seed)*l,p=Math.cos(c*(t.freq*1.35)-o*1.2+t.seed*1.7)*l,m=a+t.dir.x*r*c+t.perp1.x*u+t.perp2.x*p,h=d+t.dir.y*r*c+t.perp1.y*u+t.perp2.y*p,g=f+t.dir.z*r*c+t.perp1.z*u+t.perp2.z*p,_=Math.sqrt(m*m+h*h+g*g);if(_>s){let e=s/_;m*=e,h*=e,g*=e}t.pts[e].set(m,h,g)}for(let e=0;e<=n;e++){let r=e/n,i=t.pts[e],a=t.pts[Math.max(0,e-1)],o=t.pts[Math.min(n,e+1)];this._vTangent.subVectors(o,a).normalize(),this._vA.subVectors(this._vCamLocal,i).normalize(),this._vSide.crossVectors(this._vTangent,this._vA).normalize();let s=t.width*(1-.72*r),l=(t.vertOffset+e*2)*3;c[l]=i.x-this._vSide.x*s,c[l+1]=i.y-this._vSide.y*s,c[l+2]=i.z-this._vSide.z*s,c[l+3]=i.x+this._vSide.x*s,c[l+4]=i.y+this._vSide.y*s,c[l+5]=i.z+this._vSide.z*s}}this._lightning.ribbonGeo.attributes.position.needsUpdate=!0}let A=this._smoothstep(.26,.42,this.progress)*(1-this._smoothstep(.74,.79,this.progress));if(this._accretionCanopy.group.visible=A>.01,A>.01){let e=.85+.32*this._smoothstep(.45,.74,this.progress),t=1+.38*this._smoothstep(.7,.75,this.progress);this._accretionCanopy.group.position.y=O;let n=1-.86*this._smoothstep(.69,.738,this.progress);this._accretionCanopy.group.scale.set(e*n,e*t*n,e*n),this._accretionCanopy.cloudUniforms.uTime.value=r*(1+.45*i),this._accretionCanopy.cloudUniforms.uOpacity.value=A,this._accretionCanopy.streakUniforms.uTime.value=r*(1.1+.5*i),this._accretionCanopy.streakUniforms.uOpacity.value=A;let a=this._accretionCanopy;a.fleckUniforms.uOpacity.value=A;let o=this.config.qualityMode===`performance`?Math.floor(a.fleckCount*.55):a.fleckCount;for(let e=0;e<a.fleckCount;e++){if(e>=o){this._dummy.scale.set(0,0,0),this._dummy.updateMatrix(),a.fleckInst.setMatrixAt(e,this._dummy.matrix);continue}let t=a.fleckData[e],n=(r*t.spd*(.85+.35*i)+t.phase)%1,s=.25+n*.85,l=1+.26*Math.abs(Math.cos(t.ang))**1.6*s,u=this.baseRadius*(.45+3.55*s**.84)*l,d=-this.baseRadius*1.08+s**2.05*(this.baseRadius*2.75)+Math.abs(Math.cos(t.ang))**2*.9*s,f=t.size*Math.sin(n*Math.PI);this._dummy.position.set(Math.cos(t.ang)*u,d,Math.sin(t.ang)*u),c&&this._dummy.quaternion.copy(c),this._dummy.rotateZ(t.rot+n*1.4),this._dummy.scale.set(f,f*.85,1),this._dummy.updateMatrix(),a.fleckInst.setMatrixAt(e,this._dummy.matrix)}a.fleckInst.instanceMatrix.needsUpdate=!0}let j=this._smoothstep(.25,.36,this.progress)*(1-this._smoothstep(.71,.75,this.progress));if(this._streaks.inst.visible=j>.01,j>.01){this._streaks.uniforms.uOpacity.value=.72*j;let e=Math.max(10,Math.floor(this._streaks.count*Math.min(1,.55+.45*i)));for(let n=0;n<this._streaks.count;n++){if(n>=e){this._dummy.scale.set(0,0,0),this._dummy.updateMatrix(),this._streaks.inst.setMatrixAt(n,this._dummy.matrix);continue}let a=this._streaks.data[n],o=(r*a.speed*.85*i+a.phase)%1,s=t.MathUtils.lerp(a.startR,this.baseRadius*.95,this._easeInCubic(o)),c=a.theta+o*1.15*i,l=Math.sin(a.phi)*Math.cos(c)*s,u=D+Math.cos(a.phi)*.72*s,d=Math.sin(a.phi)*Math.sin(c)*s,f=Math.max(1,s-.35),p=c+.16,m=Math.sin(a.phi)*Math.cos(p)*f,h=D+Math.cos(a.phi)*.72*f,g=Math.sin(a.phi)*Math.sin(p)*f,_=Math.sin(o*Math.PI)*a.lenScale;this._dummy.position.set(l,u,d),this._dummy.lookAt(m,h,g),this._dummy.scale.set(_*.85,_*.85,_*(.9+o*.8)),this._dummy.updateMatrix(),this._streaks.inst.setMatrixAt(n,this._dummy.matrix)}this._streaks.inst.instanceMatrix.needsUpdate=!0}let M=this._smoothstep(.3,.46,this.progress)*(1-this._smoothstep(.66,.715,this.progress));if(this._vortexDust.group.visible=M>.01,M>.01){this._vortexDust.discUniforms.uTime.value=r*(.9+.35*i),this._vortexDust.discUniforms.uOpacity.value=M,this._vortexDust.mat.opacity=.88*M;let e=Math.min(this._vortexDust.count,Math.floor(this._vortexDust.count*s));for(let n=0;n<this._vortexDust.count;n++){if(n>=e){this._dummy.scale.set(0,0,0),this._dummy.updateMatrix(),this._vortexDust.inst.setMatrixAt(n,this._dummy.matrix);continue}let a=this._vortexDust.data[n],o=(r*a.speed*.55*i+a.heightOffset)%1,s=a.angle+r*(1.1+o*1.4)*i,l=t.MathUtils.lerp(a.radius,a.radius*.42,o),u=.26+Math.sin(o*Math.PI)*.95,d=a.scale*Math.sin(o*Math.PI)*(.75+.65*o);this._dummy.position.set(Math.cos(s)*l,u,Math.sin(s)*l),c&&this._dummy.quaternion.copy(c),this._dummy.rotateZ(r*a.spin),this._dummy.scale.set(d*1.95,d*.62,d),this._dummy.updateMatrix(),this._vortexDust.inst.setMatrixAt(n,this._dummy.matrix)}this._vortexDust.inst.instanceMatrix.needsUpdate=!0}let N=this.progress>=.4&&this.progress<=.94;if(this._levitatingRocks.inst.visible=N,N){let e=Math.min(this._levitatingRocks.count,Math.floor(this._levitatingRocks.count*s)),t=0;for(let n=0;n<e;n++){let e=this._levitatingRocks.data[n],a=this._easeOutCubic((this.progress-.4-e.liftDelay*.4)/.24);if(a<=.001)continue;let s=e.angle+r*e.orbitSpeed*i,c=e.startR+(e.orbitR-e.startR)*a,l=Math.cos(s)*c,u=.06+(e.targetY-.06)*a,d=Math.sin(s)*c,f=e.size*Math.min(1,a*2.5);if(this.progress>.74){let t=(this.progress-.74)*this.duration,n=t*e.flingSpeed*o;l+=e.flingDir.x*n,u=Math.max(.06,u+e.flingDir.y*n-4.8*t*t),d+=e.flingDir.z*n,f*=1-this._smoothstep(.86,.94,this.progress)}f<=.002||(this.progress<.74&&d>.2&&Math.abs(l)<2.1&&u<D&&(l+=l>=0?2.1:-2.1),this._dummy.position.set(l,u,d),this._dummy.rotation.set(r*e.rotSpeed.x,r*e.rotSpeed.y,r*e.rotSpeed.z),this._dummy.scale.setScalar(f),this._dummy.updateMatrix(),this._levitatingRocks.inst.setMatrixAt(t++,this._dummy.matrix))}this._levitatingRocks.inst.count=t,this._levitatingRocks.inst.visible=t>0,t>0&&(this._levitatingRocks.inst.instanceMatrix.needsUpdate=!0)}let P=(this.progress-.74)/.26,F=P>0;if(this._fissures.group.visible=F,F){let e=this._easeOutCubic(Math.min(1,P/.24))*(.9+.12*o),t=this._smoothstep(0,.05,P)*(1-this._smoothstep(.72,1,P));this._fissures.uniforms.uTime.value=r,this._fissures.uniforms.uCrackExpand.value=e,this._fissures.uniforms.uOpacity.value=t,this._fissures.rimUniforms.uOpacity.value=1-this._smoothstep(.78,1,P);let n=1-this._smoothstep(.76,1,P),i=0;for(let e=0;e<this._fissures.rimCount;e++){let t=this._fissures.rimData[e],r=P-t.delay;if(r<=.001)continue;let a=this._easeOutBack(Math.min(1,r/.14))*n;if(a<=.002)continue;let s=t.rad*(.9+.12*o);this._dummy.position.set(Math.cos(t.ang)*s,-.55+a*t.lift,Math.sin(t.ang)*s),this._dummy.rotation.set(0,-t.ang+Math.PI*.5,0),this._dummy.rotateX(-t.tilt*a),this._dummy.rotateZ(t.roll),this._dummy.scale.set(t.sx*a,t.sy*a,t.sz*a),this._dummy.updateMatrix(),this._fissures.rimInst.setMatrixAt(i++,this._dummy.matrix)}this._fissures.rimInst.count=i,this._fissures.rimInst.visible=i>0,i>0&&(this._fissures.rimInst.instanceMatrix.needsUpdate=!0)}let I=(this.progress-.74)/.175,ee=I>0&&I<1;if(this._shockwave.group.visible=ee,ee){let e=this._easeOutCubic(I),n=t.MathUtils.lerp(1.2,10.8*o,e);this._shockwave.ringMesh.scale.setScalar(n),this._shockwave.ringUniforms.uTime.value=r,this._shockwave.ringUniforms.uOpacity.value=(1-I)**1.4*.88;let i=t.MathUtils.lerp(.45,1.28*o,this._easeOutCubic(Math.min(1,I*1.45)));this._shockwave.riftMesh.scale.setScalar(i),this._shockwave.riftMesh.rotation.y=Math.floor(r*14)*.85,this._shockwave.riftUniforms.uOpacity.value=(1-I)**1.35*.92}let te=this.progress>=.74;if(this._rubble.inst.visible=te,te){let e=Math.min(this._rubble.count,Math.floor(this._rubble.count*s)),t=1-this._smoothstep(.91,.995,this.progress),n=13.8;for(let r=0;r<this._rubble.count;r++){if(r>=e){this._dummy.scale.set(0,0,0),this._dummy.updateMatrix(),this._rubble.inst.setMatrixAt(r,this._dummy.matrix);continue}let i=this._rubble.data[r],a=Math.max(0,(this.progress-.74-i.delay)*this.duration);if(a<=1e-4){this._dummy.scale.set(0,0,0),this._dummy.updateMatrix(),this._rubble.inst.setMatrixAt(r,this._dummy.matrix);continue}let s=i.vx*o,c=i.vy*(.75+.35*o),l=i.vz*o,u=2*c/n,d,f,p;if(a<u)d=i.startX+s*a,f=Math.max(i.size*.5,c*a-.5*n*a*a),p=i.startZ+l*a;else{let e=a-u,t=c*.36;d=i.startX+s*u+s*.42*Math.min(e,.7),f=Math.max(i.size*.45,t*e-.5*n*e*e),p=i.startZ+l*u+l*.42*Math.min(e,.7)}let m=i.size*t;this._dummy.position.set(d,f,p),this._dummy.rotation.set(i.rot.x+i.rotVel.x*Math.min(a,u+.35),i.rot.y+i.rotVel.y*Math.min(a,u+.35),i.rot.z+i.rotVel.z*Math.min(a,u+.35)),this._dummy.scale.set(m*i.sx,m*i.sy,m*i.sz),this._dummy.updateMatrix(),this._rubble.inst.setMatrixAt(r,this._dummy.matrix)}this._rubble.inst.instanceMatrix.needsUpdate=!0}let L=(this.progress-.74)/.26,ne=L>0;if(this._aftermath.dustInst.visible=ne,this._aftermath.emberInst.visible=ne,ne){let e=L*(this.duration*.26);this._aftermath.dustMat.opacity=Math.sin(L**.52*Math.PI)*.72;let t=Math.min(this._aftermath.dustCount,Math.floor(this._aftermath.dustCount*s));for(let n=0;n<this._aftermath.dustCount;n++){if(n>=t){this._dummy.scale.set(0,0,0),this._dummy.updateMatrix(),this._aftermath.dustInst.setMatrixAt(n,this._dummy.matrix);continue}let r=this._aftermath.dustData[n],i=3.35+this._easeOutCubic(L)*r.speed*o*1.35,a=.48+this._easeOutCubic(L)*r.lift,s=r.scale*(.72+1.45*L);this._dummy.position.set(Math.cos(r.ang)*i,a,Math.sin(r.ang)*i),c&&this._dummy.quaternion.copy(c),this._dummy.rotateZ(e*r.spin),this._dummy.scale.setScalar(s),this._dummy.updateMatrix(),this._aftermath.dustInst.setMatrixAt(n,this._dummy.matrix)}this._aftermath.dustInst.instanceMatrix.needsUpdate=!0,this._aftermath.emberMat.opacity=(1-L)**1.1*.9*(.7+.35*a);for(let t=0;t<this._aftermath.emberCount;t++){let n=this._aftermath.emberData[t],i=n.ang+e*n.swirl,a=.6+this._easeOutCubic(L)*(n.rad+n.speed*.75*o),s=.15+e*n.vy*(1-.3*L),l=n.scale*(.5+.5*Math.sin(r*14+n.phase*10))*(1-L*.65);this._dummy.position.set(Math.cos(i)*a,s,Math.sin(i)*a),c&&this._dummy.quaternion.copy(c),this._dummy.scale.setScalar(Math.max(.001,l)),this._dummy.updateMatrix(),this._aftermath.emberInst.setMatrixAt(t,this._dummy.matrix)}this._aftermath.emberInst.instanceMatrix.needsUpdate=!0}let R=this.config.qualityMode===`performance`,re=s*(R?.62:1),z=(R||!this.config.enableSkyVortex?0:1)*this._smoothstep(.16,.36,this.progress)*(1-this._smoothstep(.8,.94,this.progress));this._skyVortex.mesh.visible=z>.01,z>.01&&(this._skyVortex.uniforms.uTime.value=r*(.9+.35*i),this._skyVortex.uniforms.uOpacity.value=z*.92);let ie=this._smoothstep(.05,.18,this.progress)*(1-this._smoothstep(.69,.745,this.progress)),ae=+!R*this._smoothstep(.06,.16,this.progress)*(1-this._smoothstep(.38,.52,this.progress));this._arcaneArray3D.group.visible=ie>.01||ae>.01,ie>.01?(this._arcaneArray3D.floatRing.visible=!0,this._arcaneArray3D.floatRing.position.y=.45+.65*this._easeOutCubic(this.progress/.35)+Math.sin(r*2.5)*.06,this._arcaneArray3D.floatRing.rotation.y=-r*(.75+.35*i),this._arcaneArray3D.floatRing.scale.setScalar(.85+.22*this._smoothstep(.1,.45,this.progress)),this._arcaneArray3D.ringUniforms.uTime.value=r,this._arcaneArray3D.ringUniforms.uOpacity.value=ie):this._arcaneArray3D.floatRing.visible=!1,ae>.01?(this._arcaneArray3D.barrierCyl.visible=!0,this._arcaneArray3D.barrierCyl.scale.set(1,.4+.75*this._easeOutCubic(this.progress/.26),1),this._arcaneArray3D.cylUniforms.uTime.value=r,this._arcaneArray3D.cylUniforms.uOpacity.value=ae):this._arcaneArray3D.barrierCyl.visible=!1;let B=(this.progress-.19)/.13,oe=B>0&&B<1,V=this._smoothstep(.26,.4,this.progress)*(1-this._smoothstep(.71,.75,this.progress));if(this._accretionDisks.group.visible=oe||V>.01,this._accretionDisks.group.position.y=D,this._accretionDisks.birthRift.visible=oe,oe&&(c&&this._accretionDisks.birthRift.quaternion.copy(c),this._accretionDisks.birthRift.rotateZ(.26),this._accretionDisks.riftUniforms.uOpen.value=Math.sin(B*Math.PI),this._accretionDisks.riftUniforms.uOpacity.value=Math.sin(B*Math.PI)),this._accretionDisks.disk1.visible=V>.01,this._accretionDisks.disk2.visible=V>.01,V>.01){let e=(.65+.42*this._smoothstep(.26,.66,this.progress))*(1-.94*v);this._accretionDisks.disk1.scale.setScalar(Math.max(.1,e)),this._accretionDisks.disk2.scale.setScalar(Math.max(.1,e*.86)),this._accretionDisks.disk1.rotation.y=r*(1.45+.55*i),this._accretionDisks.disk2.rotation.y=-r*(1.85+.65*i),this._accretionDisks.diskUniforms.uTime.value=r*(1+.4*i),this._accretionDisks.diskUniforms.uOpacity.value=V}let se=this.progress>=.42&&this.progress<=.99;if(this._monoliths.inst.visible=se,se){let e=Math.max(4,Math.floor(this._monoliths.count*re)),n=1-this._smoothstep(.92,.99,this.progress);for(let a=0;a<this._monoliths.count;a++){if(a>=e){this._dummy.scale.set(0,0,0),this._dummy.updateMatrix(),this._monoliths.inst.setMatrixAt(a,this._dummy.matrix);continue}let s=this._monoliths.data[a],c=this._easeOutCubic((this.progress-.42-s.liftDelay*.4)/.22);if(c<=.001){this._dummy.scale.set(0,0,0),this._dummy.updateMatrix(),this._monoliths.inst.setMatrixAt(a,this._dummy.matrix);continue}let l=s.ang+r*s.orbitSpeed*i,u=1-.26*v,d=Math.cos(l)*t.MathUtils.lerp(s.startR,s.orbitR,c)*u,f=t.MathUtils.lerp(.15,s.targetY,c)-g*.25,p=Math.sin(l)*t.MathUtils.lerp(s.startR,s.orbitR,c)*u,m=s.size*Math.min(1,c*2.2)*n;if(this.progress>.74){let e=(this.progress-.74)*this.duration,t=Math.cos(l),n=Math.sin(l);d+=t*e*s.blastSpeed*o,f=Math.max(.18,f+s.blastUp*e-6.8*e*e),p+=n*e*s.blastSpeed*o}this.progress<.74&&p>.2&&Math.abs(d)<2.8&&f<D+.4&&(d+=d>=0?2.6:-2.6),this._dummy.position.set(d,f,p),this._dummy.rotation.set(s.tilt.x+r*s.rotSpeed.x,s.tilt.y+r*s.rotSpeed.y,s.tilt.z+r*s.rotSpeed.z),this._dummy.scale.setScalar(m),this._dummy.updateMatrix(),this._monoliths.inst.setMatrixAt(a,this._dummy.matrix)}this._monoliths.inst.instanceMatrix.needsUpdate=!0}let H=this._smoothstep(.46,.52,this.progress)*(1-this._smoothstep(.72,.745,this.progress)),ce=.55+.45*Math.sin(r*15)+g*.65;if(this._groundArcs.mesh.visible=H>.01,H>.01){this._groundArcs.uniforms.uOpacity.value=Math.min(1,H*ce*.92);let e=Math.floor(r*14)*1.93,i=this._groundArcs.positions,a=this._groundArcs.bolts,o=n?n.position:this._defaultCamPos;for(let n=0;n<a.length;n++){let r=a[n],s=r.segs,c,l,u,d,f,p;if(r.isFork){let t=a[r.parentIdx].pts[r.branchAt];c=t.x,l=t.y,u=t.z,d=Math.cos(r.ang+e*.18)*(r.targetR+.8),f=Math.max(.12,l-1.4),p=Math.sin(r.ang+e*.18)*(r.targetR+.8)}else{let t=r.ang+e*.18;c=Math.cos(t)*(this.baseRadius*.82),l=D-this.baseRadius*.45,u=Math.sin(t)*(this.baseRadius*.82),d=Math.cos(t)*r.targetR,f=.08,p=Math.sin(t)*r.targetR}for(let n=0;n<=s;n++){let i=n/s,a=Math.sin(i*Math.PI)*(r.isFork?.55:1.25),o=Math.sin(i*r.freq+e+r.seed)*a,m=Math.cos(i*(r.freq*1.25)-e*1.3+r.seed)*a;r.pts[n].set(t.MathUtils.lerp(c,d,i)+o,t.MathUtils.lerp(l,f,i),t.MathUtils.lerp(u,p,i)+m)}for(let e=0;e<=s;e++){let t=e/s,n=r.pts[e],a=r.pts[Math.max(0,e-1)],c=r.pts[Math.min(s,e+1)];this._vTangent.subVectors(c,a).normalize(),this._vA.subVectors(o,n).normalize(),this._vSide.crossVectors(this._vTangent,this._vA).normalize();let l=r.width*(1-.65*t),u=(r.vertOffset+e*2)*3;i[u]=n.x-this._vSide.x*l,i[u+1]=n.y-this._vSide.y*l,i[u+2]=n.z-this._vSide.z*l,i[u+3]=n.x+this._vSide.x*l,i[u+4]=n.y+this._vSide.y*l,i[u+5]=n.z+this._vSide.z*l}}this._groundArcs.geo.attributes.position.needsUpdate=!0}let U=(this.progress-.76)/.2,le=U>0&&U<1;if(this._cataclysm2.group.visible=le,le){let e=!R;if(this._cataclysm2.pInst.visible=e,e){this._cataclysm2.pUniforms.uTime.value=r,this._cataclysm2.pUniforms.uOpacity.value=Math.sin(U**.55*Math.PI)*.48;for(let e=0;e<this._cataclysm2.pCount;e++){let t=this._cataclysm2.pData[e],n=Math.max(0,Math.min(1,(U-t.delay)/.85)),r=this._easeOutCubic(Math.min(1,n*2.2))*(1-.4*n)*t.hScale*o,i=(.75+.55*n)*(1-n*.65);this._dummy.position.set(t.x*o,.04,t.z*o),this._dummy.rotation.set(t.tiltX,e*.8,t.tiltZ),this._dummy.scale.set(i,Math.max(.001,r),i),this._dummy.updateMatrix(),this._cataclysm2.pInst.setMatrixAt(e,this._dummy.matrix)}this._cataclysm2.pInst.instanceMatrix.needsUpdate=!0}}let ue=!R&&this.progress>=.44&&this.progress<=.98;if(this._dimensionShards.inst.visible=ue,ue){let e=this._smoothstep(.44,.54,this.progress),t=1-this._smoothstep(.88,.98,this.progress);this._dimensionShards.uniforms.uOpacity.value=e*t;for(let n=0;n<this._dimensionShards.count;n++){let a=this._dimensionShards.data[n],s=a.ang+r*a.orbitSpd*i,c=1-.32*v,l=Math.cos(s)*a.rad*c,u=Math.max(.4,D+a.yOff*c),d=Math.sin(s)*a.rad*c;if(this.progress>.74){let e=(this.progress-.74)*this.duration;l+=Math.cos(s)*e*a.blastSpd*o,u=Math.max(.25,u+e*a.blastY-4.2*e*e),d+=Math.sin(s)*e*a.blastSpd*o}this._dummy.position.set(l,u,d),this._dummy.rotation.set(a.rot.x+r*a.rotSpd.x,a.rot.y+r*a.rotSpd.y,a.rot.z+r*a.rotSpd.z),this._dummy.scale.setScalar(a.size*e*t),this._dummy.updateMatrix(),this._dimensionShards.inst.setMatrixAt(n,this._dummy.matrix)}this._dimensionShards.inst.instanceMatrix.needsUpdate=!0}let W=this._smoothstep(.2,.38,this.progress)*(1-this._smoothstep(.92,1,this.progress));this._stardust.pts.visible=W>.01,W>.01&&(this._stardust.uniforms.uTime.value=r,this._stardust.uniforms.uProgress.value=this.progress,this._stardust.uniforms.uSphereY.value=D,this._stardust.uniforms.uGrav.value=i,this._stardust.uniforms.uOpacity.value=W*.92);let G=this._smoothstep(.12,.22,this.progress)*(1-this._smoothstep(.4,.52,this.progress));if(this._pylons.inst.visible=G>.01,G>.01){this._pylons.uniforms.uTime.value=r,this._pylons.uniforms.uOpacity.value=G;let e=this._easeOutCubic((this.progress-.12)/.14);for(let t=0;t<this._pylons.count;t++){let n=t/this._pylons.count*Math.PI*2+.52;this._dummy.position.set(Math.cos(n)*7.7,0,Math.sin(n)*7.7),this._dummy.rotation.set(0,-n+r*.4,0),this._dummy.scale.set(1,Math.max(.01,e),1),this._dummy.updateMatrix(),this._pylons.inst.setMatrixAt(t,this._dummy.matrix)}this._pylons.inst.instanceMatrix.needsUpdate=!0}let K=this._smoothstep(.44,.52,this.progress)*(1-this._smoothstep(.71,.745,this.progress));if(this._groundRipples.inst.visible=K>.01,K>.01){this._groundRipples.uniforms.uOpacity.value=K;for(let e=0;e<this._groundRipples.count;e++){let n=(r*1.15*i+e/this._groundRipples.count)%1,a=t.MathUtils.lerp(1.4,8.6,this._easeOutCubic(n));this._dummy.position.set(0,.14,0),this._dummy.rotation.set(0,0,0),this._dummy.scale.set(a,1,a),this._dummy.updateMatrix(),this._groundRipples.inst.setMatrixAt(e,this._dummy.matrix)}this._groundRipples.inst.instanceMatrix.needsUpdate=!0}let q=(this.progress-.695)/.055,de=q>0&&q<1;if(this._finale3Stage.crossFlare.visible=de,de){this._finale3Stage.crossFlare.position.y=D,c&&this._finale3Stage.crossFlare.quaternion.copy(c);let e=Math.sin(q**.72*Math.PI);this._finale3Stage.crossFlare.scale.set(.35+e*1.45,.3+e*1.05,1),this._finale3Stage.flareUniforms.uOpacity.value=e*.98}let J=(this.progress-.74)/.085,et=J>0&&J<1;if(this._finale3Stage.voidExpSphere.visible=et,et){let e=t.MathUtils.lerp(.15,6.2*o,this._easeOutCubic(J));this._finale3Stage.voidExpSphere.position.y=t.MathUtils.lerp(Math.max(.8,D),.75,Math.min(1,J*2.5)),this._finale3Stage.voidExpSphere.scale.setScalar(e),this._finale3Stage.voidExpUniforms.uCrack.value=J**.58,this._finale3Stage.voidExpUniforms.uOpacity.value=(1-J)**.8*.92}let Y=(this.progress-.742)/.078,tt=!R&&Y>0&&Y<1;if(this._finale3Stage.skyBeam.visible=tt,tt){let e=t.MathUtils.lerp(1.65,.32,this._easeOutCubic(Y))*(.85+.15*o);this._finale3Stage.skyBeam.scale.set(e,1,e),this._finale3Stage.beamUniforms.uTime.value=r,this._finale3Stage.beamUniforms.uOpacity.value=Math.sin(Y**.38*Math.PI)*.58}let X=(this.progress-.74)/.145,nt=X>0&&X<1;if(this._finale3Stage.petalInst.visible=nt,nt){let e=this._easeOutCubic(X);this._finale3Stage.petalUniforms.uTime.value=r,this._finale3Stage.petalUniforms.uOpacity.value=(1-X)**1.25*.68;for(let t=0;t<this._finale3Stage.petalCount;t++){let n=t/this._finale3Stage.petalCount*Math.PI*2+X*.45,r=(.35+e*1.45*o)*(.85+t%3*.25);this._dummy.position.set(0,.35,0),this._dummy.rotation.set(.18*(t%2==0?1:-1),n,.22*(t%3-1)),this._dummy.scale.set(r*.95,r*1.15,r*1.25),this._dummy.updateMatrix(),this._finale3Stage.petalInst.setMatrixAt(t,this._dummy.matrix)}this._finale3Stage.petalInst.instanceMatrix.needsUpdate=!0}let Z=(this.progress-.74)/.17,rt=Z>0&&Z<1;if(this._finale3Stage.ring3DInst.visible=rt,rt){let e=this._easeOutCubic(Z);this._finale3Stage.ring3DUniforms.uTime.value=r,this._finale3Stage.ring3DUniforms.uOpacity.value=(1-Z)**1.2*.95;let n=[[Math.PI*.5,0,0],[Math.PI*.5+.72,.55,.35],[Math.PI*.5-.72,-.55,-.35]];for(let r=0;r<3;r++){let i=t.MathUtils.lerp(.45,(11.8+r*1.8)*o,e);this._dummy.position.set(0,1.25+r*.35,0),this._dummy.rotation.set(n[r][0],n[r][1]+Z*.6,n[r][2]),this._dummy.scale.setScalar(i),this._dummy.updateMatrix(),this._finale3Stage.ring3DInst.setMatrixAt(r,this._dummy.matrix)}this._finale3Stage.ring3DInst.instanceMatrix.needsUpdate=!0}let Q=(this.progress-.748)/.212,it=!R&&Q>0&&Q<1;if(this._finale3Stage.shellInst.visible=it,it){let e=Q*(this.duration*.212);this._finale3Stage.shUniforms.uOpacity.value=(1-Q)**.95;for(let t=0;t<this._finale3Stage.shellCount;t++){let n=this._finale3Stage.shellData[t],r=1.2+this._easeOutCubic(Math.min(1,Q*1.35))*n.spd*o,i=n.dx*r,a=Math.max(.22,1.1+n.dy*r-4.8*e*e),s=n.dz*r;this._dummy.position.set(i,a,s),this._dummy.rotation.set(n.rot.x+n.rotV.x*e,n.rot.y+n.rotV.y*e,n.rot.z+n.rotV.z*e),this._dummy.scale.setScalar(n.size*(1-Q*.55)),this._dummy.updateMatrix(),this._finale3Stage.shellInst.setMatrixAt(t,this._dummy.matrix)}this._finale3Stage.shellInst.instanceMatrix.needsUpdate=!0}let $=(this.progress-.74)/.25,at=$>0&&$<1;if(this._finale3Stage.spkInst.visible=at,at){this._finale3Stage.spkUniforms.uOpacity.value=(1-$)**1.05*.95;let e=R?Math.floor(this._finale3Stage.spkCount*.55):this._finale3Stage.spkCount;for(let t=0;t<this._finale3Stage.spkCount;t++){if(t>=e){this._dummy.scale.set(0,0,0),this._dummy.updateMatrix(),this._finale3Stage.spkInst.setMatrixAt(t,this._dummy.matrix);continue}let n=this._finale3Stage.spkData[t],r=Math.max(0,(this.progress-.74-n.delay)*this.duration);if(r<=.001){this._dummy.scale.set(0,0,0),this._dummy.updateMatrix(),this._finale3Stage.spkInst.setMatrixAt(t,this._dummy.matrix);continue}let i=9.2,a=n.vx*o*r,s=Math.max(.15,.85+n.vy*(.85+.25*o)*r-.5*i*r*r),c=n.vz*o*r,l=n.vy*(.85+.25*o)-i*r;this._dummy.position.set(a,s,c),this._dummy.lookAt(a+n.vx*o,s+l,c+n.vz*o);let u=n.scale*(1-$*.55);this._dummy.scale.set(u,u,u*(1.35-$*.55)),this._dummy.updateMatrix(),this._finale3Stage.spkInst.setMatrixAt(t,this._dummy.matrix)}this._finale3Stage.spkInst.instanceMatrix.needsUpdate=!0}let ot=this.config.inkIntensity>.01;if(this._inkLines.group.visible=ot,ot){let e=this._inkLines,n=(e,t,n)=>{t[n]=0,this._dummy.scale.set(0,0,0),this._dummy.updateMatrix(),e.setMatrixAt(n,this._dummy.matrix)},a=0,s=this._smoothstep(.03,.12,this.progress)*(1-this._smoothstep(.34,.46,this.progress))*.55,l=this._smoothstep(.26,.38,this.progress)*(1-this._smoothstep(.68,.715,this.progress))*.48,u=s>.01||l>.01;if(e.arcBatch.visible=u,u){let t=R?Math.floor(e.swirlCount*.6):e.swirlCount;for(let i=0;i<e.swirlCount;i++,a++){if(s<=.01||i>=t){n(e.arcBatch,e.arcAlphas,a);continue}let o=e.swirlData[i],c=o.ang+r*o.spd,l=o.rad*(.85+.18*Math.sin(r*3+i));this._dummy.position.set(0,o.y*this._easeOutCubic(this.progress/.25),0),this._dummy.rotation.set(o.tilt,c,o.tilt*.5),this._dummy.scale.set(l,1,l),this._dummy.updateMatrix(),e.arcBatch.setMatrixAt(a,this._dummy.matrix),e.arcAlphas[a]=s}let o=(.68+.38*this._smoothstep(.26,.66,this.progress))*(1-.92*v);for(let t=0;t<e.diskInkCount;t++,a++){if(l<=.01||o<.05){n(e.arcBatch,e.arcAlphas,a);continue}let s=e.diskInkData[t],c=s.rad*o,u=s.ang+r*s.spd*(.9+.35*i);this._dummy.position.set(0,D,0),s.diskIdx===0?this._dummy.rotation.set(.42,u,.32):this._dummy.rotation.set(-.38,u,-.36),this._dummy.scale.set(c,1,c),this._dummy.updateMatrix(),e.arcBatch.setMatrixAt(a,this._dummy.matrix),e.arcAlphas[a]=l}e.arcBatch.instanceMatrix.needsUpdate=!0,e.arcBatch.geometry.attributes.aAlpha.needsUpdate=!0}let d=this._smoothstep(.22,.34,this.progress)*(1-this._smoothstep(.68,.715,this.progress)),f=this._smoothstep(.44,.52,this.progress)*(1-this._smoothstep(.68,.715,this.progress)),p=(this.progress-.74)/.22,m=p>0&&p<1?(1-p)**1.25*.96:0,h=this._smoothstep(.1,.18,this.progress)*(1-this._smoothstep(.38,.5,this.progress)),g=this.progress>.69&&this.progress<.742?0:this._smoothstep(.44,.54,this.progress)*(1-this._smoothstep(.86,.95,this.progress)),_=d>.01||f>.01||m>.01||h>.01||g>.01;if(e.strokeBatch.visible=_,_){let a=0,s=R?.55:1,c=Math.floor(e.pullCount*s);for(let o=0;o<e.pullCount;o++,a++){if(d<=.01||o>=c){n(e.strokeBatch,e.strokeAlphas,a);continue}let s=e.pullData[o],l=(r*s.spd*(.85+.4*i)+s.phase)%1,u=t.MathUtils.lerp(s.startR,1.45,this._easeInCubic(l)),f=s.theta+l*1.45*i,p=Math.sin(l*Math.PI);this._dummy.position.set(Math.sin(s.phi)*Math.cos(f)*u,Math.max(.25,D+Math.cos(s.phi)*.75*u),Math.sin(s.phi)*Math.sin(f)*u),this._dummy.lookAt(0,D,0),this._dummy.scale.set(s.wScale*p,1,s.lScale*(.65+l*1.1)*p),this._dummy.updateMatrix(),e.strokeBatch.setMatrixAt(a,this._dummy.matrix),e.strokeAlphas[a]=d}let l=Math.floor(e.windCount*s);for(let t=0;t<e.windCount;t++,a++){if(f<=.01||t>=l){n(e.strokeBatch,e.strokeAlphas,a);continue}let o=e.windData[t],s=(r*o.spd*(.9+.4*i)+o.phase)%1,c=s,u=Math.min(1,c+.08),d=this.baseRadius*(.35+6.2*c**.86),p=Math.max(.2,O-this.baseRadius*1.38+c**2.35*(this.baseRadius*3.55)),m=this.baseRadius*(.35+6.2*u**.86),h=Math.max(.22,O-this.baseRadius*1.38+u**2.35*(this.baseRadius*3.55)),g=o.ang+c*.35,_=o.ang+u*.35,v=Math.sin(s*Math.PI);this._dummy.position.set(Math.cos(g)*d,p,Math.sin(g)*d),this._dummy.lookAt(Math.cos(_)*m,h,Math.sin(_)*m),this._dummy.scale.set(o.wScale*v,1,o.lScale*(.8+c*.9)*v),this._dummy.updateMatrix(),e.strokeBatch.setMatrixAt(a,this._dummy.matrix),e.strokeAlphas[a]=f}let u=Math.floor(e.blastCount*s);for(let t=0;t<e.blastCount;t++,a++){if(m<=.01||t>=u){n(e.strokeBatch,e.strokeAlphas,a);continue}let r=e.blastData[t],i=Math.max(0,(this.progress-.74-r.delay)*this.duration);if(i<=.001){n(e.strokeBatch,e.strokeAlphas,a);continue}let s=.65+this._easeOutCubic(Math.min(1,i*1.45))*r.spd*o,c=r.dx*s,l=Math.max(.18,.25+r.dy*s),d=r.dz*s,f=Math.max(.01,1-p*.75);this._dummy.position.set(c,l,d),this._dummy.lookAt(c+r.dx*2,l+r.dy*2,d+r.dz*2),this._dummy.scale.set(r.wScale*f,1,r.lScale*(1.25-p*.65)*f),this._dummy.updateMatrix(),e.strokeBatch.setMatrixAt(a,this._dummy.matrix),e.strokeAlphas[a]=m}for(let t=0;t<e.pylonInkCount;t++,a++){if(h<=.01){n(e.strokeBatch,e.strokeAlphas,a);continue}let i=e.pylonInkData[t],o=(r*i.spd+i.phase)%1,s=Math.cos(i.ang)*i.rad,c=Math.sin(i.ang)*i.rad,l=.25+o*4.4,u=Math.sin(o*Math.PI);this._dummy.position.set(s,l,c),this._dummy.lookAt(s,l+2,c),this._dummy.scale.set(i.wScale*u,1,i.lScale*u),this._dummy.updateMatrix(),e.strokeBatch.setMatrixAt(a,this._dummy.matrix),e.strokeAlphas[a]=h}for(let t=0;t<e.rockInkCount;t++,a++)if(g<=.01)n(e.strokeBatch,e.strokeAlphas,a);else if(t<this._monoliths.count){let n=this._monoliths.data[t],s=n.ang+r*n.orbitSpeed*i,c=s-n.orbitSpeed*.22,l=1-.26*v,u=Math.cos(s)*n.orbitR*l,d=n.targetY,f=Math.sin(s)*n.orbitR*l,p=Math.cos(c)*n.orbitR*l,m=n.targetY,h=Math.sin(c)*n.orbitR*l;if(this.progress>.74){let e=(this.progress-.74)*this.duration,t=Math.cos(s),r=Math.sin(s);u+=t*e*n.blastSpeed*o,d=Math.max(.25,d+n.blastUp*e-6.8*e*e),f+=r*e*n.blastSpeed*o,p=u-t*1.4,m=d-.4,h=f-r*1.4}this._dummy.position.set((p+u)*.5,(m+d)*.5,(h+f)*.5),this._dummy.lookAt(u,d,f),this._dummy.scale.set(.95,1,1.35),this._dummy.updateMatrix(),e.strokeBatch.setMatrixAt(a,this._dummy.matrix),e.strokeAlphas[a]=g}else if(this.progress>=.74){let n=this._rubble.data[t*3%this._rubble.count],r=Math.max(.01,(this.progress-.74)*this.duration),i=n.startX+n.vx*o*r,s=Math.max(.25,n.vy*(.75+.35*o)*r-6.9*r*r),c=n.startZ+n.vz*o*r;this._dummy.position.set(i-n.vx*.08,s-.15,c-n.vz*.08),this._dummy.lookAt(i,s,c),this._dummy.scale.set(.75,1,1.15),this._dummy.updateMatrix(),e.strokeBatch.setMatrixAt(a,this._dummy.matrix),e.strokeAlphas[a]=g}else n(e.strokeBatch,e.strokeAlphas,a);e.strokeBatch.instanceMatrix.needsUpdate=!0,e.strokeBatch.geometry.attributes.aAlpha.needsUpdate=!0}let y=this._smoothstep(.28,.4,this.progress)*(1-this._smoothstep(.68,.715,this.progress));if(e.boltInkInst.visible=y>.01,y>.01){let t=Math.floor(r*16)*1.43;for(let n=0;n<e.boltInkCount;n++){let r=e.boltInkData[n],i=r.theta+t*.45+r.seed,a=r.phi+Math.sin(t+r.seed)*.3,o=r.rad*x;this._dummy.position.set(Math.sin(a)*Math.cos(i)*o,D+Math.cos(a)*o,Math.sin(a)*Math.sin(i)*o),this._dummy.lookAt(0,D,0),this._dummy.rotateX(Math.PI*.5),this._dummy.rotateY(t+n),this._dummy.scale.setScalar(r.scale*Math.max(.12,x)),this._dummy.updateMatrix(),e.boltInkInst.setMatrixAt(n,this._dummy.matrix),e.boltAlphas[n]=y}e.boltInkInst.instanceMatrix.needsUpdate=!0,e.boltInkInst.geometry.attributes.aAlpha.needsUpdate=!0}let b=(this.progress-.69)/.058,S=b>0&&b<1;e.focusMesh.visible=S,S&&(e.focusMesh.position.y=D,c&&e.focusMesh.quaternion.copy(c),e.focusMesh.scale.setScalar(t.MathUtils.lerp(1.25,.78,this._easeInCubic(b))),e.focusUniforms.uTime.value=r,e.focusUniforms.uOpacity.value=Math.sin(b*Math.PI)*.92)}let st=(l*f*.24+S*.28+Math.exp(-(((this.progress-.75)*16)**2))*.22*o)*a;this._groundGlowDecal.visible=st>.01,this._groundGlowDecal.material.opacity=Math.min(.68,st)}dispose(){this.group.traverse(e=>{e.isInstancedMesh&&e.dispose()});let t=e._shared?new Set(e._shared.disposables):null;for(let e of this._disposables)!e||typeof e.dispose!=`function`||t&&t.has(e)||e.dispose();this._disposables.length=0}static disposeShared(){if(e._shared){for(let t of e._shared.disposables)t&&typeof t.dispose==`function`&&t.dispose();e._shared=null}}};let f=0;function p(e={}){return{size:l(e.size,.25,2,1),speed:l(e.speed,.25,2,1)}}return e.DARK_GRAVITY_SPHERE=u,e.createDarkGravitySphereEffect=function(e,n={}){let{duration:r,start:i,end:a}=u,o={start:i,end:a,...e.lifecycle},s=b(n),c=0,l=!1,m=null,h=new t.Group;h.name=e.id,h.scale.setScalar(s.size);let g={position:new t.Vector3(7,11,26),quaternion:new t.Quaternion};g.quaternion.setFromRotationMatrix(new t.Matrix4().lookAt(g.position,new t.Vector3(0,6,0),new t.Vector3(0,1,0)));let _=new t.Vector3,v=new t.Quaternion,y=new t.Quaternion;function b(e){return{color:`#8828f0`,density:1,detail:1,...p(e)}}function x(e){!l&&Number.isFinite(e)&&(c=t.MathUtils.clamp(e,0,r),h.visible=c<r,c>0&&h.visible&&!m&&(m=new d({scale:s.size},h),f++),h.visible&&m?.setProgress(c/r,g))}function S(e){!l&&h.visible&&(h.worldToLocal(e.getWorldPosition(_)),h.getWorldQuaternion(y).invert(),e.getWorldQuaternion(v).premultiply(y),g.position.distanceToSquared(_)>1e-8||1-Math.abs(g.quaternion.dot(v))>1e-10)&&(g.position.copy(_),g.quaternion.copy(v),m?.setProgress(c/r,g))}return{group:h,lifecycle:o,duration:r,get settings(){return s},get elapsed(){return c},get finished(){return l||c>=r},get phase(){return this.finished?`finished`:c<o.start?`starting`:c>=r-o.end?`ending`:`active`},seek:x,setCamera:S,reset(){x(0)},update(e){!this.finished&&Number.isFinite(e)&&e>0&&x(c+e*s.speed)},setOptions(e={}){l||(s=b({...s,...e}),h.scale.setScalar(s.size),m?.applyConfig({scale:s.size}),this.finished||m?.setProgress(c/r,g))},render(e,t,n){S(n),e.render(t,n)},dispose(){l||(l=!0,h.visible=!1,h.removeFromParent(),m&&(m.dispose(),m=null,--f===0&&d.disposeShared()))}}},e.normalizeDarkGravitySphereOptions=p,e})({},e);t.DARK_GRAVITY_SPHERE;var n=t.createDarkGravitySphereEffect;t.normalizeDarkGravitySphereOptions;var r={size:1,speed:1};function i(e={}){return n({id:`dark-gravity-sphere`,lifecycle:{start:1.21,end:.55}},{...r,...e})}export{i as default,r as defaultOptions};