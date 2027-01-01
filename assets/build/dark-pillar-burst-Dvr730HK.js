import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);let l=Object.freeze({duration:17.84,ignition:1.15,formationEnd:1.8,holdDuration:14.5,firstEcho:5.8,secondEcho:11.8,release:16.3,seed:9187,maxParticles:176});function u(e){if(typeof document<`u`){let t=document.createElement(`canvas`);t.width=t.height=e;let n=t.getContext(`2d`);if(n)return{canvas:t,context:n}}if(typeof OffscreenCanvas<`u`){let t=new OffscreenCanvas(e,e),n=t.getContext(`2d`);if(n)return{canvas:t,context:n}}return null}function d(){let e=new t.DataTexture(new Uint8Array(4),1,1);return e.needsUpdate=!0,e}var f=class{constructor(e={},n=.45){this.duration=Number.isFinite(e.duration)&&e.duration>0?e.duration:l.duration,this.scale=Number.isFinite(e.scale)&&e.scale>0?e.scale:1,this.group=new t.Group,this.group.name=`DarkPillarBurstVFX`,this.group.scale.setScalar(this.scale),this._disposables={geometries:[],materials:[],textures:[]},this._dummy=new t.Object3D,this._seed=Number.isSafeInteger(e.seed)?e.seed>>>0:l.seed,this._noiseTex=this._createSeamlessNoiseTexture(256),this._runeRingTex=this._createRuneRingTexture(1024),this._groundCircleTex=this._createGroundCircleTexture(1024),this._lastU=-1,this._footBlend={value:0},this._buildLayer01_GroundMagicCircle(),this._buildLayer02_DarkCorePillar(),this._buildLayer03_CoreLightningVeins(),this._buildLayer04_OuterEnergySheath(),this._buildLayer05_RisingEnergyPlumes(),this._buildLayer06_FloatingRuneRings(),this._buildLayer07_RuneRingInnerHalo();for(let e=0;e<160;e++)this._rand();this._buildLayer09_BaseGroundShockwave(),this._buildLayer10_SkyStormVortex(),this._buildLayer11_VerticalLightStreaks(),this._buildFootSurges(),this._buildImpactFan(),this._buildLayer12_DebrisRockShards(),this._buildLayer13_EmberSparks(),this._buildLayer14_DarkSmokeBillows(),this._buildLayer15_OrbitingVoidWisps(),this._buildLayer16_GroundScorchCrater(),this.circleShape=new t.Group,this.columnShape=new t.Group,this.circleShape.name=`ground-circle-shape`,this.columnShape.name=`column-shape`,this.circleShape.add(this.groundCircle),this.columnShape.add(this._buildStormScript()),this.riftMantle=this._buildRiftMantle(),this.travelingFault=this._buildTravelingFault(),this.columnShape.add(this.riftMantle,this.travelingFault),this.footPlasma=this._buildFootPlasma(),this.columnShape.add(this.footPlasma),this.columnShape.add(this.darkCore,this.coreVeins,this.outerSheath,this.plumeMesh,this.streaksMesh,this.voidWisps,...this.runeRings.map(e=>e.mesh),...this.ringHalos.map(e=>e.mesh)),this.group.add(this.circleShape,this.columnShape),this.vortexBaseY=this.skyVortex.position.y,this.setShape(e),this.setNormalizedTime(n)}_rand(){let e=this._seed+=0x6d2b79f5;return e=Math.imul(e^e>>>15,e|1),(((e^=e+Math.imul(e^e>>>7,e|61))^e>>>14)>>>0)/4294967296}_trackGeo(e){return this._disposables.geometries.push(e),e}_trackMat(e){return this._disposables.materials.push(e),e}_trackTex(e){return this._disposables.textures.push(e),e}_clamp01(e){return e<0?0:e>1?1:e}_smoothstep(e,t,n){let r=this._clamp01((n-e)/(t-e));return r*r*(3-2*r)}_easeOutCubic(e){return 1-(1-this._clamp01(e))**3}_easeOutBack(e){let t=this._clamp01(e)-1;return 1+2.35*t*t*t+1.35*t*t}_mergeIndexedGeometries(e){let n=0,r=0;for(let t=0;t<e.length;t++)n+=e[t].attributes.position.count,r+=e[t].index.count;let i=new Float32Array(n*3),a=new Float32Array(n*3),o=new Float32Array(n*2),s=new Uint32Array(r),c=0,l=0;for(let t=0;t<e.length;t++){let n=e[t],r=n.attributes.position.array,u=n.attributes.normal.array,d=n.attributes.uv.array,f=n.index.array;i.set(r,c*3),a.set(u,c*3),o.set(d,c*2);for(let e=0;e<f.length;e++)s[l+e]=f[e]+c;c+=n.attributes.position.count,l+=f.length,n.dispose()}let u=new t.BufferGeometry;return u.setAttribute(`position`,new t.BufferAttribute(i,3)),u.setAttribute(`normal`,new t.BufferAttribute(a,3)),u.setAttribute(`uv`,new t.BufferAttribute(o,2)),u.setIndex(new t.BufferAttribute(s,1)),this._trackGeo(u)}_createSeamlessNoiseTexture(e){let n=new Uint8Array(e*e*4),r=(e,t,n)=>{let r=(e%n+n)%n,i=(t%n+n)%n,a=Math.imul(r,374761393)+Math.imul(i,668265263);return(((a=Math.imul(a^a>>>13,0x4bf19f61))^a>>>16)>>>0)/4294967296},i=t=>{let n=t+1,i=new Float64Array(n*n);for(let e=0;e<=t;e++)for(let a=0;a<=t;a++)i[e*n+a]=r(a,e,t);let a=new Uint32Array(e),o=new Float64Array(e);for(let n=0;n<e;n++){let r=n/e*t,i=Math.floor(r),s=r-i;a[n]=i,o[n]=s*s*(3-2*s)}return(e,t)=>{let r=a[t]*n+a[e],s=o[e],c=i[r],l=i[r+1],u=i[r+n],d=i[r+n+1],f=c+(l-c)*s;return f+(u+(d-u)*s-f)*o[t]}},a=i(8),o=i(16),s=i(32),c=0;for(let t=0;t<e;t++)for(let r=0;r<e;r++){let e=a(r,t),i=o(r,t),l=s(r,t),u=e*.55+i*.3+l*.15,d=1-Math.abs(i*2-1);n[c++]=Math.min(255,Math.max(0,Math.round(u*255))),n[c++]=Math.min(255,Math.max(0,Math.round(d*255))),n[c++]=Math.min(255,Math.max(0,Math.round(e*255))),n[c++]=255}let l=new t.DataTexture(n,e,e,t.RGBAFormat);return l.wrapS=t.RepeatWrapping,l.wrapT=t.RepeatWrapping,l.minFilter=t.LinearFilter,l.magFilter=t.LinearFilter,l.needsUpdate=!0,this._trackTex(l)}_createRuneRingTexture(e){let n=u(e);if(!n)return this._trackTex(d());let{canvas:r,context:i}=n,a=e*.5,o=e*.5,s=e*.472,c=e*.342,l=(s+c)*.5,f=s-c;i.clearRect(0,0,e,e),i.save(),i.beginPath(),i.arc(a,o,s,0,Math.PI*2),i.arc(a,o,c,0,Math.PI*2,!0),i.fillStyle=`rgba(13, 16, 28, 0.88)`,i.fill(),i.restore(),i.save(),i.shadowColor=`rgba(235, 244, 255, 1.0)`,i.shadowBlur=e*.02,i.strokeStyle=`#ffffff`,i.lineWidth=e*.0155,i.beginPath(),i.arc(a,o,s,0,Math.PI*2),i.stroke(),i.lineWidth=e*.0115,i.beginPath(),i.arc(a,o,c,0,Math.PI*2),i.stroke(),i.restore(),i.strokeStyle=`rgba(225, 236, 255, 0.72)`,i.lineWidth=e*.0028,i.beginPath(),i.arc(a,o,s-f*.13,0,Math.PI*2),i.stroke(),i.beginPath(),i.arc(a,o,c+f*.13,0,Math.PI*2),i.stroke(),i.strokeStyle=`#ffffff`,i.fillStyle=`#ffffff`,i.lineCap=`round`,i.lineJoin=`round`;for(let t=0;t<24;t++){let n=t/24*Math.PI*2;i.save(),i.translate(a+Math.cos(n)*l,o+Math.sin(n)*l),i.rotate(n+Math.PI*.5);let r=f*.34;i.lineWidth=e*.0044,t%3==0?(i.beginPath(),i.arc(0,0,r*.85,0,Math.PI*2),i.stroke(),i.beginPath(),i.arc(0,0,r*.38,0,Math.PI*2),i.fill(),i.beginPath(),i.moveTo(-r*1.55,0),i.lineTo(-r*.92,0),i.moveTo(r*.92,0),i.lineTo(r*1.55,0),i.stroke()):t%3==1?(i.beginPath(),i.moveTo(-r*.72,-r*.72),i.lineTo(0,r*.78),i.lineTo(r*.72,-r*.72),i.moveTo(-r*.58,0),i.lineTo(r*.58,0),i.moveTo(0,-r*.88),i.lineTo(0,r*.88),i.stroke()):(i.beginPath(),i.arc(0,0,r*.68,-Math.PI*.75,Math.PI*.75),i.stroke(),i.beginPath(),i.moveTo(-r*.82,0),i.lineTo(r*.88,0),i.moveTo(r*.35,-r*.58),i.lineTo(r*.35,r*.58),i.stroke()),i.restore()}let p=new t.CanvasTexture(r);return p.anisotropy=4,p.needsUpdate=!0,this._trackTex(p)}_createGroundCircleTexture(e){let n=u(e);if(!n)return this._trackTex(d());let{canvas:r,context:i}=n,a=e*.5,o=e*.5;i.clearRect(0,0,e,e),i.strokeStyle=`#e8f0ff`,i.fillStyle=`#e8f0ff`,i.shadowColor=`rgba(210, 228, 255, 0.85)`,i.shadowBlur=e*.01;let s=[.47,.435,.365,.34,.255],c=[.007,.003,.0055,.0025,.004];s.forEach((t,n)=>{i.lineWidth=e*c[n],i.beginPath(),i.arc(a,o,e*t,0,Math.PI*2),i.stroke()}),i.lineWidth=e*.0024;for(let t=0;t<48;t++){let n=t/48*Math.PI*2,r=e*(t%4==0?.365:.435),s=e*.47;i.beginPath(),i.moveTo(a+Math.cos(n)*r,o+Math.sin(n)*r),i.lineTo(a+Math.cos(n)*s,o+Math.sin(n)*s),i.stroke()}for(let t=0;t<8;t++){let n=t/8*Math.PI*2,r=e*.4;i.beginPath(),i.arc(a+Math.cos(n)*r,o+Math.sin(n)*r,e*.013,0,Math.PI*2),i.stroke(),i.beginPath(),i.arc(a+Math.cos(n)*r,o+Math.sin(n)*r,e*.0045,0,Math.PI*2),i.fill()}let l=new t.CanvasTexture(r);return l.anisotropy=4,l.needsUpdate=!0,this._trackTex(l)}_glslNoise(){return`
      uniform sampler2D uNoise;
      float vnoise(vec2 p) {
        return texture2D(uNoise, p * 0.125).b;
      }
      float pnoiseX(vec2 p, float period) {
        return texture2D(uNoise, vec2(p.x / period, p.y * 0.125)).b;
      }
      float fbm(vec2 p) {
        return texture2D(uNoise, p * 0.125).r;
      }
      float fbmCyl(vec2 p, float period) {
        return texture2D(uNoise, vec2(p.x / period, p.y * 0.125)).r;
      }
    `}_createWeldedRockGeometry(e=.21){let n=new t.SphereGeometry(e,6,5),r=n.attributes.position,i=new Map,a=new t.Vector3;for(let t=0;t<r.count;t++){a.fromBufferAttribute(r,t);let n=`${Math.round(a.x*1e3)},${Math.round(a.y*1e3)},${Math.round(a.z*1e3)}`,o=i.get(n);if(o===void 0){let e=a.clone().normalize(),t=Math.sin(e.x*5.2+1.1)*Math.cos(e.y*4.7-.8)*Math.sin(e.z*6.1+2.3);o=.7+Math.abs(t)*.58,i.set(n,o)}let s=a.y/e,c=1-.58*Math.max(0,s);r.setXYZ(t,a.x*o*c+s*.12*e,a.y*o*1.25,a.z*o*c)}return n.computeVertexNormals(),this._trackGeo(n)}setShape(e={}){if(!this._disposables||!e)return;let t=this._shape,n=e.pillarWidth===void 0&&t?t.width:p(e.pillarWidth,4,2),r=e.pillarHeight===void 0&&t?t.height:p(e.pillarHeight),i=e.circleDiameter===void 0&&t?t.diameter:p(e.circleDiameter,2,2);t&&n===t.width&&r===t.height&&i===t.diameter||(this._shape={width:n,height:r,diameter:i},this.circleShape.scale.set(i,1,i),this.columnShape.scale.set(n,r,n),this.skyVortex.position.y=this.vortexBaseY*r,this.footSurges.scale.set(n,Math.min(n,r*1.7),n),this.impactFan.scale.copy(this.footSurges.scale),this._lastU>=0&&n!==t?.width&&this.debrisMesh.visible&&this._updateFlyingShards(this._shardAge,this._shardFade))}_buildLayer01_GroundMagicCircle(){let e=this._trackGeo(new t.PlaneGeometry(9.4,9.4));e.rotateX(-Math.PI*.5);let n=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uNoise:{value:this._noiseTex},uMap:{value:this._groundCircleTex},uTime:{value:0},uOpacity:{value:1},uReveal:{value:1},uDissolve:{value:0}},vertexShader:`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        uniform sampler2D uMap;
        uniform float uTime;
        uniform float uOpacity;
        uniform float uReveal;
        uniform float uDissolve;
        varying vec2 vUv;
        ${this._glslNoise()}
        void main() {
          vec2 p = vUv - 0.5;
          float r = length(p) * 2.0;
          vec4 tex = texture2D(uMap, vUv);
          float revealMask = (1.0 - smoothstep(uReveal - 0.08, uReveal + 0.08, r));
          float n = fbm(vUv * 8.0 + vec2(uTime * 0.45, -uTime * 0.28));
          float dissolveMask = smoothstep(uDissolve - 0.15, uDissolve + 0.15, n);
          float pulse = 0.88 + 0.12 * sin(uTime * 4.5 - r * 7.0);
          float alpha = tex.a * revealMask * dissolveMask * uOpacity * pulse * 0.68;
          if (alpha < 0.01) discard;
          vec3 col = mix(vec3(0.68, 0.78, 0.96), vec3(0.92, 0.96, 1.0), tex.r);
          gl_FragColor = vec4(col * 0.88, alpha);
        }
      `}));this.groundCircle=new t.Mesh(e,n),this.groundCircle.position.y=.035,this.groundCircle.renderOrder=2,this.group.add(this.groundCircle)}_buildLayer02_DarkCorePillar(){let e=this._trackGeo(new t.CylinderGeometry(1.3,1.46,15.8,32,20,!0));e.translate(0,7.9,0);let n=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!0,side:t.FrontSide,uniforms:{uNoise:{value:this._noiseTex},uFootBlend:this._footBlend,uTime:{value:0},uOpacity:{value:1},uErode:{value:0},uIgnitionWhite:{value:0}},vertexShader:`
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec3 pos = position;
          float angle = atan(pos.z, pos.x);
          float ripple = sin(pos.y * 1.15 - uTime * 9.0 + angle * 3.0) * 0.045
                       + cos(pos.y * 2.3 - uTime * 12.0 - angle * 2.0) * 0.025;
          float taper = smoothstep(0.0, 0.12, uv.y) * (1.0 - smoothstep(0.88, 1.0, uv.y));
          pos.xz += normalize(pos.xz) * ripple * taper;
          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
          vNormalView = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uOpacity,uFootBlend;
        uniform float uErode,uIgnitionWhite;
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        ${this._glslNoise()}
        void main() {
          float fresnel = 1.0 - max(dot(normalize(vNormalView), normalize(vViewDir)), 0.0);
          vec2 flowUv = vec2(vUv.x * 6.0, vUv.y * 6.0 - uTime * 3.0);
          float n1 = fbmCyl(flowUv, 6.0);
          float n2 = fbmCyl(vec2(vUv.x * 12.0, vUv.y * 10.0 - uTime * 4.8), 12.0);
          float wisp = smoothstep(0.35, 0.80, n1 * 0.65 + n2 * 0.45);

          vec3 voidCol = vec3(0.014, 0.016, 0.026);
          vec3 swirlCol = vec3(0.075, 0.088, 0.135);
          vec3 rimCol = vec3(0.95, 0.98, 1.0);

          vec3 col = mix(voidCol, swirlCol, wisp * 0.72);
          float rim = pow(fresnel, 2.55) * (0.78 + 0.32 * n2);
          col = mix(col, rimCol, smoothstep(0.40, 0.82, rim));
          float footHeat=1.-smoothstep(.035,.08+.19*n1+.10*n2,vUv.y);
          float tongues=smoothstep(.21,.78,n1*.65+n2*.50);
          col+=vec3(.95,.98,1.)*footHeat*(.88+.69*tongues);

          // The strike lights the shaft in one frame. Broken ink slits keep it
          // directional without drawing broad parallel stripes. Skip this
          // work completely in the sustained material.
          if(uIgnitionWhite>0.){
            float a=vUv.x*6.283185;
            float bend=1.72*sin(vUv.y*8.2+3.*a)+.81*sin(vUv.y*19.4-2.*a)+3.1*(n2-.5);
            float peak=.5+.5*cos(a*9.+bend);
            float slit=smoothstep(.68,.95,peak)*smoothstep(.23,.67,n1+.22*vUv.y);
            float hot=uIgnitionWhite*mix(.985,.23,slit*(1.-.68*footHeat));
            col=mix(col,vec3(1.,.985,1.),hot);
          }

          float erodeNoise = fbmCyl(vec2(vUv.x * 6.0, vUv.y * 4.5 - uTime * 2.0), 6.0);
          float erodeMask = smoothstep(uErode - 0.18, uErode + 0.12, erodeNoise + vUv.y * 0.35);
          float foot=smoothstep(.002+.012*n2,.043+.035*n1,vUv.y);
          float alpha = uOpacity * erodeMask * mix(1.,foot,uFootBlend);
          if (alpha < 0.02) discard;

          gl_FragColor = vec4(col, alpha);
        }
      `}));this.darkCore=new t.Mesh(e,n),this.darkCore.renderOrder=3,this.group.add(this.darkCore)}_buildLayer03_CoreLightningVeins(){let e=this._trackGeo(new t.CylinderGeometry(1.35,1.51,15.8,32,1,!0));e.translate(0,7.9,0);let n=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.FrontSide,uniforms:{uNoise:{value:this._noiseTex},uFootBlend:this._footBlend,uTime:{value:0},uOpacity:{value:1}},vertexShader:`
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormalView = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uOpacity,uFootBlend;
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        ${this._glslNoise()}
        void main() {
          float warp = fbmCyl(vec2(vUv.x * 6.0, vUv.y * 3.1 - uTime * 1.45), 6.0) * .62;
          float r1 = 1.0 - abs(pnoiseX(vec2(vUv.x * 8.0 + warp, vUv.y * 1.35 - uTime * 1.12), 8.0) * 2.0 - 1.0);
          float r2 = 1.0 - abs(pnoiseX(vec2(vUv.x * 16.0 - warp * 0.8, vUv.y * 2.3 - uTime * 1.65), 16.0) * 2.0 - 1.0);

          float veins = clamp(pow(r1, 16.0) + pow(r2, 18.0) * 0.72, 0.0, 1.0);
          float fresnel = 1.0 - max(dot(normalize(vNormalView), normalize(vViewDir)), 0.0);
          float edgeBoost = 0.35 + 1.05 * pow(fresnel, 1.25);
          float topFade = (1.0 - smoothstep(0.92, 1.0, vUv.y));
          float foot=smoothstep(.005,.068+.021*warp,vUv.y);
          float alpha = veins * (.35+.65*edgeBoost) * topFade * uOpacity * .44 * mix(1.,foot,uFootBlend);
          if (alpha < 0.015) discard;

          vec3 col = mix(vec3(0.76, 0.87, 1.0), vec3(1.0), clamp(veins * 1.8, 0.0, 1.0));
          gl_FragColor = vec4(col * 1.4, alpha);
        }
      `}));this.coreVeins=new t.Mesh(e,n),this.coreVeins.renderOrder=4,this.group.add(this.coreVeins)}_buildLayer04_OuterEnergySheath(){let e=this._trackGeo(new t.CylinderGeometry(1.86,2.08,15.8,32,18,!0));e.translate(0,7.9,0);let n=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uNoise:{value:this._noiseTex},uFootBlend:this._footBlend,uTime:{value:0},uOpacity:{value:1},uErode:{value:0}},vertexShader:`
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec3 pos = position;
          float ang = atan(pos.z, pos.x);
          float wave = sin(pos.y * 1.5 - uTime * 10.5 + ang * 4.0) * 0.08;
          pos.xz += normalize(pos.xz) * wave;
          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
          vNormalView = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uOpacity,uFootBlend;
        uniform float uErode;
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        ${this._glslNoise()}
        void main() {
          // Strong silhouette rim band: transparent across center front so black core stays pitch-black!
          float ndotv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
          float rimBand = (1.0 - smoothstep(0.16, 0.60, ndotv)) * smoothstep(0.0, 0.12, ndotv);

          float f1 = fbmCyl(vec2(vUv.x * 8.0, vUv.y * 4.2 - uTime * 4.4), 8.0);
          float f2 = fbmCyl(vec2(vUv.x * 16.0, vUv.y * 7.8 - uTime * 6.8), 16.0);
          float streaks = smoothstep(0.22, 0.76, f1 * 0.62 + f2 * 0.58);

          float erode = smoothstep(uErode - 0.15, uErode + 0.15, f1 + vUv.y * 0.25);
          float baseBoost = 1.0 + (1.0 - smoothstep(0.0, 0.22, vUv.y)) * 0.65;
          float foot=smoothstep(.006+.012*f2,.055+.034*f1,vUv.y);
          float alpha = rimBand * (0.52 + 0.88 * streaks) * erode * baseBoost * uOpacity * mix(1.,foot,uFootBlend);
          if (alpha < 0.01) discard;

          vec3 col = mix(vec3(0.75, 0.85, 1.0), vec3(1.0), smoothstep(0.32, 0.82, streaks));
          gl_FragColor = vec4(col * 1.42, clamp(alpha, 0.0, 1.0));
        }
      `}));this.outerSheath=new t.Mesh(e,n),this.outerSheath.renderOrder=5,this.group.add(this.outerSheath)}_buildLayer05_RisingEnergyPlumes(){let e=[];for(let n=0;n<10;n++){let r=12+n%3*2.2,i=n/10*Math.PI*2,a=1.72+n%2*.24,o=(n%2==0?1:-1)*(.28+n%3*.12),s=.42+n%3*.1,c=[],l=[],u=[];for(let e=0;e<=16;e++){let t=e/16,n=t*r,d=i+t*o,f=a+Math.sin(t*Math.PI)*.24-t*.14,p=s*(1-t*.68)*(.72+.28*Math.sin(t*Math.PI)),m=Math.cos(d)*f,h=Math.sin(d)*f,g=-Math.sin(d),_=Math.cos(d);if(c.push(m-g*p,n,h-_*p),c.push(m+g*p,n,h+_*p),l.push(0,t,1,t),e<16){let t=e*2;u.push(t,t+1,t+2,t+1,t+3,t+2)}}let d=new t.BufferGeometry;d.setAttribute(`position`,new t.Float32BufferAttribute(c,3)),d.setAttribute(`uv`,new t.Float32BufferAttribute(l,2)),d.setIndex(u),d.computeVertexNormals(),e.push(d)}let n=this._mergeIndexedGeometries(e);this.plumeMat=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uNoise:{value:this._noiseTex},uTime:{value:0},uOpacity:{value:1}},vertexShader:`
        varying vec2 vUv;
        varying vec3 vRadialView;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec3 radial = normalize(vec3(position.x, 0.0, position.z));
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vRadialView = normalize((modelViewMatrix * vec4(radial, 0.0)).xyz);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uOpacity;
        varying vec2 vUv;
        varying vec3 vRadialView;
        varying vec3 vViewDir;
        ${this._glslNoise()}
        void main() {
          // Attenuate ribbons crossing directly in front of the black core center; blaze on left/right flanks!
          float frontAlign = abs(dot(normalize(vRadialView), normalize(vViewDir)));
          float flankMask = (1.0 - smoothstep(0.28, 0.86, frontAlign));

          float center = 1.0 - abs(vUv.x * 2.0 - 1.0);
          float n = fbm(vec2(vUv.x * 3.5, vUv.y * 5.2 - uTime * 5.4));
          float n2 = fbm(vec2(vUv.x * 7.0 + 2.0, vUv.y * 9.0 - uTime * 8.0));
          float shape = center * (0.55 + 0.78 * n) - (1.0 - n2) * 0.22;
          float mask = smoothstep(0.18, 0.54, shape);
          float vFade = smoothstep(0.0, 0.10, vUv.y) * (1.0 - smoothstep(0.72, 1.0, vUv.y));
          float alpha = mask * vFade * flankMask * uOpacity * 0.92;
          if (alpha < 0.015) discard;
          vec3 col = mix(vec3(0.75, 0.86, 1.0), vec3(1.0), smoothstep(0.45, 0.85, shape));
          gl_FragColor = vec4(col * 1.35, alpha);
        }
      `})),this.plumeMesh=new t.Mesh(n,this.plumeMat),this.plumeMesh.renderOrder=6,this.group.add(this.plumeMesh)}_buildLayer06_FloatingRuneRings(){let e=[{y:11.4,radius:4.55,speed:.34,delay:.08},{y:7,radius:4.2,speed:-.44,delay:.04},{y:2.8,radius:5.35,speed:.28,delay:0}];this.runeRings=[],e.forEach(e=>{let n=this._trackGeo(new t.PlaneGeometry(e.radius*2,e.radius*2));n.rotateX(-Math.PI*.5);let r=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,uniforms:{uNoise:{value:this._noiseTex},uMap:{value:this._runeRingTex},uTime:{value:0},uOpacity:{value:1},uDissolve:{value:0}},vertexShader:`
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,fragmentShader:`
          uniform sampler2D uMap;
          uniform float uTime;
          uniform float uOpacity;
          uniform float uDissolve;
          varying vec2 vUv;
          ${this._glslNoise()}
          void main() {
            vec4 tex = texture2D(uMap, vUv);
            if (tex.a < 0.02) discard;
            float n = fbm(vUv * 9.0 + vec2(uTime * 0.38, -uTime * 0.28));
            float diss = smoothstep(uDissolve - 0.15, uDissolve + 0.15, n);
            float shimmer = 0.94 + 0.10 * sin(uTime * 5.5 + atan(vUv.y - 0.5, vUv.x - 0.5) * 6.0);
            float lum = max(tex.r, max(tex.g, tex.b));
            vec3 col = mix(tex.rgb, tex.rgb * 1.55 * shimmer, smoothstep(0.30, 0.82, lum));
            float alpha = tex.a * diss * uOpacity;
            if (alpha < 0.01) discard;
            gl_FragColor = vec4(col, alpha);
          }
        `})),i=new t.Mesh(n,r);i.position.y=e.y,i.renderOrder=7,this.group.add(i),this.runeRings.push({mesh:i,mat:r,cfg:e})})}_buildLayer07_RuneRingInnerHalo(){this.ringHalos=[],[{y:11.38,innerR:2.4,outerR:4.9,delay:.08},{y:6.98,innerR:2.2,outerR:4.55,delay:.04},{y:2.78,innerR:2.7,outerR:5.75,delay:0}].forEach(e=>{let n=this._trackGeo(new t.RingGeometry(e.innerR,e.outerR,44,1));n.rotateX(-Math.PI*.5);let r=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uTime:{value:0},uOpacity:{value:1},uInnerR:{value:e.innerR},uOuterR:{value:e.outerR}},vertexShader:`
          varying vec3 vPos;
          void main() {
            vPos = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,fragmentShader:`
          uniform float uTime;
          uniform float uOpacity;
          uniform float uInnerR;
          uniform float uOuterR;
          varying vec3 vPos;
          void main() {
            float r = length(vPos.xz);
            float t = clamp((r - uInnerR) / (uOuterR - uInnerR), 0.0, 1.0);
            float band = exp(-pow((t - 0.78) * 5.0, 2.0));
            float ang = atan(vPos.z, vPos.x);
            float pulse = 0.84 + 0.16 * sin(ang * 4.0 + uTime * 3.0);
            float alpha = band * pulse * uOpacity * 0.40;
            if (alpha < 0.005) discard;
            gl_FragColor = vec4(vec3(0.84, 0.91, 1.0), alpha);
          }
        `})),i=new t.Mesh(n,r);i.position.y=e.y,i.renderOrder=6,this.group.add(i),this.ringHalos.push({mesh:i,mat:r,cfg:e})})}_buildLayer09_BaseGroundShockwave(){this.shockwaves=[];for(let e=0;e<3;e++){let n=this._trackGeo(new t.RingGeometry(.55,1,44,1));n.rotateX(-Math.PI*.5);let r=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uOpacity:{value:0},uSoftness:{value:.2}},vertexShader:`
          varying vec3 vPos;
          void main() {
            vPos = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,fragmentShader:`
          uniform float uOpacity;
          uniform float uSoftness;
          varying vec3 vPos;
          void main() {
            float r = length(vPos.xz);
            float t = clamp((r - 0.55) / 0.45, 0.0, 1.0);
            float ring = smoothstep(0.0, 0.35 + uSoftness, t) * (1.0 - smoothstep(0.72 - uSoftness * 0.3, 1.0, t));
            float alpha = ring * uOpacity;
            if (alpha < 0.005) discard;
            vec3 col = mix(vec3(0.72, 0.84, 1.0), vec3(1.0), smoothstep(0.5, 0.9, t));
            gl_FragColor = vec4(col * 1.2, alpha);
          }
        `})),i=new t.Mesh(n,r);i.position.y=.05+e*.015,i.renderOrder=5,this.group.add(i),this.shockwaves.push({mesh:i,mat:r,offset:e*.14})}}_buildLayer10_SkyStormVortex(){let e=new t.PlaneGeometry(30,30,12,12);e.rotateX(Math.PI*.5);let n=e.attributes.position;for(let e=0;e<n.count;e++){let t=n.getX(e),r=n.getZ(e),i=Math.sqrt(t*t+r*r)/15;n.setY(e,-(i**1.6)*2.8)}e.computeVertexNormals(),this._trackGeo(e);let r=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,uniforms:{uNoise:{value:this._noiseTex},uTime:{value:0},uOpacity:{value:1}},vertexShader:`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uOpacity;
        varying vec2 vUv;
        ${this._glslNoise()}
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float ang = atan(p.y, p.x);

          float swirl = ang + 4.2 * exp(-r * 1.7) - uTime * 1.2;
          vec2 sp = vec2(cos(swirl), sin(swirl)) * r;
          float n1 = fbm(sp * 4.0 + vec2(uTime * 0.22, -uTime * 0.18));
          float n2 = fbm(vec2(swirl * 2.5, r * 7.5 - uTime * 1.5));

          float cloud = smoothstep(0.14, 0.84, n1 * 0.52 + n2 * 0.58);
          float outerFade = (1.0 - smoothstep(0.32, 1.0, r));
          float innerGlow = (1.0 - smoothstep(0.10, 0.46, r));
          float spiralRim = (1.0 - smoothstep(0.20, 0.75, r)) * smoothstep(0.35, 0.78, n2) * 0.45;

          vec3 darkCloud = vec3(0.075, 0.088, 0.14);
          vec3 stormHighlight = vec3(0.36, 0.40, 0.52);
          vec3 silverCore = vec3(0.92, 0.96, 1.0);

          vec3 col = mix(darkCloud, stormHighlight, cloud * 0.65 + spiralRim);
          col = mix(col, silverCore, clamp(innerGlow * 0.92 + cloud * innerGlow * 0.55, 0.0, 1.0));

          float alpha = (cloud * 0.85 + innerGlow * 0.65) * outerFade * uOpacity;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col * 1.18, clamp(alpha, 0.0, 0.96));
        }
      `}));this.skyVortex=new t.Mesh(e,r),this.skyVortex.position.y=16,this.skyVortex.renderOrder=2,this.group.add(this.skyVortex)}_buildLayer11_VerticalLightStreaks(){let e=this._trackGeo(new t.PlaneGeometry(.15,3)),n=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uOpacity:{value:1}},vertexShader:`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float dx = 1.0 - abs(vUv.x * 2.0 - 1.0);
          float dy = smoothstep(0.0, 0.35, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
          float alpha = pow(dx, 1.8) * dy * uOpacity;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(vec3(0.92, 0.96, 1.0) * 1.35, alpha);
        }
      `}));this.streaksMesh=new t.InstancedMesh(e,n,48),this.streaksMesh.frustumCulled=!1,this.streaksMesh.renderOrder=8,this.streakData=[];for(let e=0;e<48;e++)this.streakData.push({angle:this._rand()*Math.PI*2,radius:1.75+this._rand()*1.65,speed:7+this._rand()*9.5,phase:this._rand(),lenScale:.7+this._rand()*1.35,widthScale:.65+this._rand()*1.15});this.group.add(this.streaksMesh)}_buildFootSurges(){let e=[],n=[],r=[],i=[],a=[];for(let t=0;t<6;t++){let o=e.length/3;for(let s=0;s<=52;s++)for(let c=0;c<=4;c++){let l=s/52,u=c/4;if(e.push(l,u,0),n.push(l,u),r.push(Math.floor(t/2)),i.push(t),s&&c){let e=o+s*5+c,t=e-1,n=e-4-1,r=n-1;a.push(r,n,e,r,e,t)}}}let o=this._trackGeo(new t.BufferGeometry);for(let[a,s,c]of[[`position`,e,3],[`uv`,n,2],[`role`,r,1],[`slot`,i,1]])o.setAttribute(a,new t.Float32BufferAttribute(s,c));o.setIndex(a),o.boundingSphere=new t.Sphere(new t.Vector3,7),this._strokeStates=Array.from({length:6},()=>new t.Vector4);let s=this._trackMat(new t.ShaderMaterial({side:t.DoubleSide,depthTest:!0,depthWrite:!0,alphaToCoverage:!0,uniforms:{strokes:{value:this._strokeStates},noiseLut:{value:this._noiseTex}},vertexShader:`
        attribute float role,slot;
        uniform vec4 strokes[6];
        varying vec2 brush;varying vec3 phase;
        void main(){
          vec4 state=strokes[int(slot+.5)];
          float head=state.x,tail=state.y,body=state.z,seed=state.w;
          float u=mix(tail,head,uv.x),v=uv.y;
          float start=role<.5?2.84:(role<1.5?.47:4.62);
          float span=role<.5?1.90:(role<1.5?1.42:1.17);
          float ang=start-span*u+.14*sin(seed+u*6.)+.09*sin(seed*1.7);
          float belly=pow(max(0.,sin(3.14159265*uv.x)),.72);
          float flip=smoothstep(.55,1.,u);
          float torn=sin(17.*u+seed)*.06+sin(33.*u+seed)*.025;
          float breadth=(role<.5?.55:.40)*belly*body*(1.+torn);
          float radius=1.25+.64*u+1.27*flip+.27*sin(3.14159*u)+breadth*(v-.23);
          float lift=(role<.5?1.48:(role<1.5?2.24:1.08))*pow(flip,1.62)*body;
          float h=.08+.19*belly+lift+breadth*(v*(.25+.75*flip)+.19*sin(3.14159*v));
          brush=uv;phase=vec3(seed,body,u);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(radius*cos(ang),h,radius*sin(ang),1.);
        }`,fragmentShader:`
        uniform sampler2D noiseLut;
        varying vec2 brush;varying vec3 phase;
        void main(){
          float u=brush.x,v=brush.y,seed=phase.x,body=phase.y;
          vec2 noise=texture2D(noiseLut,vec2(phase.z*.63+seed*.18,v*.58+seed*.12)).rb;
          float edge=v+(noise.x-.5)*.23+.035*sin(u*24.+seed);
          float taper=sin(3.14159*u);
          float limit=max(.0,taper)*body;
          float silhouette=min(edge-.08,.95-edge)*limit-(1.-limit)*.064;
          silhouette-=.20*(1.-smoothstep(.25,.62,phase.z));
          // Elongated gaps run with the flow and open progressively towards the tail.
          float rake=abs(sin(edge*19.+noise.y*2.9+sin(u*8.+seed)*.75));
          float slit=rake+.40*(1.-smoothstep(.33,.96,u))-.31*noise.x-.23*(1.-body);
          float mask=min(silhouette,slit);
          if(body<.008||mask<=0.)discard;
          float coverage=smoothstep(0.,max(.0005,fwidth(mask)),mask);
          float fleck=smoothstep(.48,.76,noise.x+.08*sin(u*13.+seed));
          float reflected=(1.-smoothstep(.07,.27,edge))*fleck*(1.-smoothstep(.40,.87,phase.z));
          vec3 ink=mix(vec3(.007,.009,.014),vec3(.063,.073,.095),noise.y*.72+.16*v);
          gl_FragColor=vec4(ink+vec3(.28,.32,.39)*reflected,coverage);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`}));this.footSurges=new t.Mesh(o,s),this.footSurges.name=`dark-pillar-foot-surges`,this.group.add(this.footSurges)}_buildIgnitionBurst(){let e=new t.Group;e.name=`dark-pillar-ignition`;let n={age:{value:0},white:{value:0},grain:{value:this._noiseTex}};this._ignition=n;let r=[],i=[],a=[],o=[];for(let e=0;e<11;e++){let t=r.length/3;for(let n=0;n<=10;n++)for(let s=0;s<4;s++){let c=n/10,l=s/3;if(r.push(c,l,0),i.push(c,l),a.push(e),n&&s){let e=t+n*4+s;o.push(e-5,e-4,e,e-5,e,e-1)}}}let s=this._trackGeo(new t.BufferGeometry);s.setIndex(o);for(let[e,n,o]of[[`position`,r,3],[`uv`,i,2],[`patchId`,a,1]])s.setAttribute(e,new t.Float32BufferAttribute(n,o));s.boundingSphere=new t.Sphere(new t.Vector3,8);let c=this._trackMat(new t.ShaderMaterial({uniforms:n,transparent:!0,depthWrite:!1,forceSinglePass:!0,blending:t.AdditiveBlending,side:t.DoubleSide,vertexShader:`attribute float patchId;uniform float age;varying vec2 st;varying float seed;
        void main(){float id=patchId;seed=fract(id*.618034+.23);float u=uv.x,v=uv.y;
          float a=id*2.399963+(u-.5)*(.33+.48*seed);
          float arc=pow(max(0.,sin(3.14159*u)),.67);
          float travel=1.-pow(1.-clamp(age/(.33+.075*seed),0.,1.),2.);
          float front=1.58+(.58+.42*seed)*4.74*travel+.32*arc+.21*sin(3.*u+id);
          float r=front-(1.-v)*(.23+.95*arc);
          float y=.07+arc*(.25+.65*seed+1.35*sin(3.14159*travel))*(.30+.70*v)+.29*u*seed;
          st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(r*cos(a),y,r*sin(a),1.);}`,fragmentShader:`uniform float age;uniform sampler2D grain;varying vec2 st;varying float seed;
        void main(){float u=st.x,v=st.y,n=texture2D(grain,vec2(u*.73+seed,v*.37-age*.29)).r;
          float ends=smoothstep(.025,.24,u)*(1.-smoothstep(.75,.97,u));
          float stripe=1.-smoothstep(.035,.33,abs(v-.64-.23*(n-.5)));
          float life=smoothstep(.025,.083,age)*(1.-smoothstep(.12,.42,age));
          float alpha=ends*stripe*life*smoothstep(.19,.48,n+seed*.17);
          if(alpha<.009)discard;
          gl_FragColor=vec4(mix(vec3(.21,.13,.82),vec3(.80,.91,1.),stripe*n),alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`})),l=new t.Mesh(s,c);l.renderOrder=10,e.add(l);let u=this._trackGeo(new t.PlaneGeometry(2,2));u.boundingSphere=new t.Sphere(new t.Vector3,9);let d=this._trackMat(new t.ShaderMaterial({uniforms:n,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,vertexShader:`varying vec2 st;
        void main(){st=position.xy;
          vec4 c=modelViewMatrix*vec4(0.,.62,0.,1.);
          float w=length(modelMatrix[0].xyz),h=length(modelMatrix[1].xyz);
          c.z+=min(1.59*w,-c.z*.27);
          c.xy+=vec2(position.x*6.6*w,position.y*(position.y<0.?2.00:3.20)*h);
          gl_Position=projectionMatrix*c;}`,fragmentShader:`uniform float age,white;varying vec2 st;
        void main(){float r=length(st),heat=exp(-r*r*15.5),atmos=exp(-r*r*4.1);
          float edge=1.-smoothstep(.76,.995,r);
          float fade=1.-smoothstep(.018,.164,age);
          float core=heat*white;
          vec3 c=mix(vec3(.28,.23,.91),vec3(.50,.69,1.),smoothstep(.10,.66,atmos));
          c=mix(c,vec3(1.),smoothstep(.04,.57,core));
          float alpha=(1.10*heat+.54*atmos)*fade*edge;
          if(alpha<.003)discard;gl_FragColor=vec4(c,min(1.,alpha));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`}));this.ignitionHalo=new t.Mesh(u,d),this.ignitionHalo.renderOrder=12,e.add(this.ignitionHalo);let f=[],p=[],m=[],h=[];for(let e=0;e<30;e++){let t=e*2.399963,n=Math.sin(e*7.14)*.5+.5,r=Math.cos(t),i=Math.sin(t),a=1.65+n*2.4,o=.38+1.9*(.5+.5*Math.cos(e*3.11+.7))+(e%6==0?1.05:0),s=f.length/3;for(let t=0;t<5;t++)for(let c=0;c<2;c++){let l=t/4,u=c*2-1,d=(.12+.22*n)*(1-l)*(.73+.5*Math.sin(Math.PI*l)),g=.94+a*l;if(f.push(r*g-i*u*d,.06+o*l+.3*Math.sin(Math.PI*l),i*g+r*u*d),p.push(l,u),m.push(e,n),t&&c){let e=s+t*2;h.push(e-2,e-1,e,e,e-1,e+1)}}}let g=this._trackGeo(new t.BufferGeometry);g.setIndex(h);for(let[e,n,r]of[[`position`,f,3],[`stroke`,p,2],[`ray`,m,2]])g.setAttribute(e,new t.Float32BufferAttribute(n,r));g.boundingSphere=new t.Sphere(new t.Vector3,9);let _=this._trackMat(new t.ShaderMaterial({uniforms:n,transparent:!0,forceSinglePass:!0,side:t.DoubleSide,depthWrite:!1,blending:t.AdditiveBlending,vertexShader:`attribute vec2 ray,stroke;uniform float age;varying vec2 st;varying float seed;
        void main(){st=stroke;seed=ray.y;float flight=1.-pow(1.-clamp(age/(.20+.14*seed),0.,1.),2.);
          vec3 p=position;float a=ray.x*2.399963;
          p.xz*=.82+.26*flight;p.xz+=vec2(cos(a),sin(a))*flight*(.7+1.8*seed);
          p.y*=.72+.44*flight;p.y+=sin(3.14159*flight)*(.24+.42*seed);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,fragmentShader:`uniform float age,white;varying vec2 st;varying float seed;
        void main(){float left=1.-smoothstep(.085+.03*seed,.22+.14*seed,age);
          float edge=1.-smoothstep(.20,1.,abs(st.y));float tail=smoothstep(-.06,.05+age*.85,st.x);
          float a=left*tail*(.34+.66*edge);if(a<.01)discard;
          gl_FragColor=vec4(mix(vec3(.30,.32,1.),vec3(1.),clamp(white*.89+.57*edge,0.,1.)),a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`})),v=new t.Mesh(g,_);return v.renderOrder=11,e.add(v),this.ignitionFront=l,this.ignitionTongues=v,e}_buildRuptureAftershock(){let e=new t.Group;e.name=`dark-pillar-rupture-aftershock`;let n={age:this._ignition.age},r=e=>{let t=Math.sin(e*127.1+19.7)*43758.5453;return t-Math.floor(t)},i=(e,t,n)=>[e*Math.cos(t),n,e*Math.sin(t)],a=[],o=[],s=[],c=[],l=[],u=(e,t,n,r,i,u=0,d=1)=>{let f=a.length/3;for(let p=0;p<e.length;p++){let m=e[p],h=e[Math.max(0,p-1)],g=e[Math.min(p+1,e.length-1)];for(let l=0;l<2;l++)a.push(...m),o.push(g[0]-h[0],g[1]-h[1],g[2]-h[2]),s.push(t,n,r,i),c.push(u+(d-u)*p/(e.length-1),l*2-1);if(p){let e=f+p*2;l.push(e-2,e-1,e,e,e-1,e+1)}}},d=(e,t)=>Array.from({length:e+1},(n,r)=>t(r/e,r)),f=[.22,2.68,4.64];for(let e=0;e<15;e++){let t=r(e+1),n=f[e%3]+(r(e+29)-.5)*1.05,a=3.75+2.55*t+(e%5==0?1.1:0),o=.025+r(e+13)*.073,s=d(11,(t,o)=>i(1.05+a*t,n+(r(e*37+o)-.5)*.29*Math.sin(Math.PI*t),.095+(e%4==0?1.2:.34)*Math.sin(Math.PI*t)+.24*r(e*21+o)*t));u(s,0,t,o,.13+.1*t);for(let i of[4,7]){let a=s[i],c=n+(i===4?-.64:.69),l=1.2+1*r(e+i);u(d(4,(e,t)=>[a[0]+l*e*Math.cos(c)-.22*Math.sin(c)*Math.sin(t*2),a[1]+.23*Math.sin(Math.PI*e),a[2]+l*e*Math.sin(c)+.22*Math.cos(c)*Math.sin(t*2)]),0,t,o,.085,i/11,i/11+.27)}}for(let e=0;e<10;e++){let t=r(e+70),n=e*2.39996,a=.38+.76*t,o=e%2,s=.085+o*.145+.07*t;u(d(32,r=>i((o?6.05:4.55)+.9*t+.24*Math.sin(r*7+e),n+a*(r-.5),.17+(.48+1.1*t)*Math.sin(Math.PI*r)**.8+r*.6)),1,t,s,.18+.22*t)}for(let e=0;e<38;e++){let t=r(e+120),n=f[e%3]+(r(e+170)-.5)*1.38,a=2.6+t*3.7,o=.9+3.6*r(e+201),s=.035+r(e+240)*.22;u(d(15,t=>i(1.05+a*t,n+.15*Math.sin(Math.PI*t)*Math.sin(e),.15+.55*t+o*4*t*(1-t))),2,t,s,.054+.115*t)}for(let e=0;e<23;e++){let t=r(e+280),n=e*2.39996+.22*t,a=3.9+3.05*t,o=.24+2.4*r(e+320);u([i(1.05,n,.21),i(1.4+a*.32,n,.28+o*.32),i(a,n+.018*t,o)],3,t,0,.09+.14*t)}let p=this._trackGeo(new t.BufferGeometry);for(let[e,n,r]of[[`position`,a,3],[`pathTangent`,o,3],[`style`,s,4],[`uv`,c,2]])p.setAttribute(e,new t.Float32BufferAttribute(n,r));p.setIndex(l),p.boundingSphere=new t.Sphere(new t.Vector3(0,2,0),13);let m=this._trackMat(new t.ShaderMaterial({uniforms:n,transparent:!0,depthWrite:!1,side:t.DoubleSide,forceSinglePass:!0,blending:t.AdditiveBlending,vertexShader:`attribute vec3 pathTangent;attribute vec4 style;uniform float age;
        varying vec4 data;varying vec2 stroke;
        void main(){
          float kind=style.x,s=style.y,t=age-style.z,u=uv.x,extent=1.,rotation=0.;
          // Before its launch a ribbon's fragment shader discards every pixel.
          if(t<0.){stroke=vec2(0.);data=vec4(0.);gl_Position=vec4(2.,0.,0.,1.);return;}
          vec3 p=position,dir=pathTangent;
          if(kind>.5&&kind<1.5){
            float k=clamp(t/(.70+.18*s),0.,1.);extent=.43+.65*(1.-pow(1.-k,2.));
            rotation=(s>.5?1.:-1.)*(.05+1.04*k);p.y+=.44*sin(k*3.14159);
          }else if(kind>2.5){extent=1.+1.6*min(.22,max(t,0.));}
          mat2 spin=mat2(cos(rotation),sin(rotation),-sin(rotation),cos(rotation));
          p.xz=spin*p.xz*extent;dir.xz=spin*dir.xz*extent;
          vec4 mv=modelViewMatrix*vec4(p,1.);vec3 d=mat3(modelViewMatrix)*dir;
          vec2 v=d.xy-d.z*mv.xy/min(-.01,mv.z);vec2 normal=vec2(-v.y,v.x)/max(length(v),.0001);
          float taper=kind>2.5?mix(1.,.04,u):kind>.5&&kind<1.5?(.06+.94*sin(3.14159*u)):.74;
          float scale=sqrt(length(modelMatrix[0].xyz)*length(modelMatrix[1].xyz));
          mv.xy+=normal*uv.y*style.w*taper*scale;
          stroke=uv;data=vec4(kind,s,t,age);gl_Position=projectionMatrix*mv;
        }`,fragmentShader:`varying vec4 data;varying vec2 stroke;
        void main(){
          float kind=data.x,s=data.y,t=data.z,u=stroke.x,v=abs(stroke.y);
          if(t<0.)discard;
          float k,fade,head,core=1.-smoothstep(.03,.28,v),bloom=pow(max(0.,1.-v),1.45);
          vec3 color=mix(vec3(.20,.085,.90),vec3(.075,.52,1.),s);
          if(kind<.5){head=clamp(t/(.10+.12*s),0.,1.);
            fade=smoothstep(-.009,.025,head-u)*(1.-smoothstep(.12+u*.12,.48+u*.24,t));
            color=mix(color,vec3(.84,.91,1.),.80*core);
          }else if(kind<1.5){k=t/(.70+.18*s);
            fade=smoothstep(0.,.14,k)*(1.-smoothstep(.36,1.,k))*smoothstep(.005,.19,u)*(1.-smoothstep(.72,1.,u));
            float seam=1.-smoothstep(.025,.19,abs(v-.56));color+=seam*vec3(.31,.45,.64);
          }else if(kind<2.5){head=t/(.49+.35*s);float tail=head-u;
            fade=smoothstep(-.016,.009,tail)*(1.-smoothstep(.021,.19,tail))*(1.-smoothstep(.77,1.13,head));
            color=mix(color,vec3(.86,.81,1.),core*(1.-smoothstep(.008,.11,tail)));
          }else{fade=(1.-smoothstep(.025,.18+.055*s,t))*smoothstep(.12+t*1.9,.46+t*1.9,u)*(1.-smoothstep(.85,1.,u));
            color=mix(color,vec3(.92,.93,1.),.90*core);}
          float alpha=fade*(bloom+.44*core);if(alpha<.008)discard;
          gl_FragColor=vec4(color,min(1.,alpha));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`})),h=new t.Mesh(p,m);h.name=`dark-pillar-rupture-light`,h.renderOrder=9,e.add(h);let g=[],_=[],v=[],y=[],b=1/0,x=0;for(let e=0;e<53;e++){let t=r(e+384),n=f[e%3]+(r(e+402)-.5)*1.53,i=e<11,a=(i?.16:.048)+(i?.17:.095)*t,o=a*(1.5+2.1*r(e+413)),s=3.5+6.1*r(e+431),c=(i?5.8:3.5)+5.8*r(e+457),l=.012+.18*r(e+489);b=Math.min(b,l),x=Math.max(x,l+1.2);let u=[[0,o,0],[0,-.75*o,0],[-a,-.1*o,.15*a],[a*.24,-.17*o,a*.77],[a,.16*o,-.12*a],[-.16*a,.1*o,-a*.71]];for(let r=0;r<4;r++)for(let i=0;i<2;i++){let a=2+r,o=2+(r+1)%4,d=i?[1,a,o]:[0,o,a];for(let a of d)g.push(...u[a]),_.push(r+i*.48),v.push(n,s,c,l),y.push(t,e)}}let S=this._trackGeo(new t.BufferGeometry);for(let[e,n,r]of[[`position`,g,3],[`face`,_,1],[`launch`,v,4],[`piece`,y,2]])S.setAttribute(e,new t.Float32BufferAttribute(n,r));S.boundingSphere=new t.Sphere(new t.Vector3(0,3,0),15);let C=this._trackMat(new t.ShaderMaterial({uniforms:n,side:t.DoubleSide,vertexShader:`attribute float face;attribute vec4 launch;attribute vec2 piece;uniform float age;
        varying vec4 facets;
        void main(){float t=max(0.,age-launch.w),s=piece.x,id=piece.y,a=launch.x;
          // These triangles would otherwise all collapse to a single point.
          if(age<=launch.w||t>=1.20){facets=vec4(0.);gl_Position=vec4(2.,0.,0.,1.);return;}
          float r=1.13+.67*s+launch.y*t/(1.+.66*t),y=.22+t*(launch.z-8.35*t);
          float shrink=(1.-smoothstep(.72,1.20,t))*smoothstep(0.,.022,age-launch.w);
          vec3 p=position*shrink;float turn=id+t*(4.2+4.9*s),tilt=.38+1.12*s+t*(1.54+s);
          p.xy=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*p.xy;
          p.xz=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*p.xz;
          p+=vec3(cos(a)*r,y,sin(a)*r);facets=vec4(face,t,id,p.y);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,fragmentShader:`varying vec4 facets;
        void main(){if(facets.w<.035)discard;float facet=facets.x,t=facets.y,id=facets.z;
          float edge=.5+.5*cos(facet*1.57+id*.54+t*5.);
          vec3 dark=mix(vec3(.013,.012,.031),vec3(.105,.082,.17),edge);
          vec3 light=mix(vec3(.39,.22,.83),vec3(.65,.86,1.),edge);
          gl_FragColor=vec4(mix(dark,light,pow(edge,6.)*(1.-.72*smoothstep(.23,.84,t))),1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`})),w=new t.Mesh(S,C);return w.name=`dark-pillar-obsidian-ejecta`,this._ruptureFragments={mesh:w,firstLaunch:b,lastExpiry:x},e.add(w),e}_buildFootGales(){let e=[],n=[],r=[],i=[],a=e=>{let t=Math.sin(e*121.79+27.59)*43758.5453;return t-Math.floor(t)};for(let t=0;t<53;t++){let o=t<12?0:t<39?1:t<47?2:3,s=a(t),c=t*.61803398875%1,l=t*2.399963+.32*a(t+64),u=e.length/3;for(let t=0;t<=24;t++)for(let a=0;a<3;a++){let d=t/24,f=a*.5;if(e.push(d,f,0),n.push(d,f),r.push(l,c,s,o),t&&a){let e=u+3*t+a;i.push(e-4,e-3,e,e-4,e,e-1)}}}let o=this._trackGeo(new t.BufferGeometry);for(let[i,a,s]of[[`position`,e,3],[`uv`,n,2],[`lane`,r,4]])o.setAttribute(i,new t.Float32BufferAttribute(a,s));o.setIndex(i),o.boundingSphere=new t.Sphere(new t.Vector3(0,2.2,0),16),this._galeUniforms={age:{value:0},energy:{value:0},grain:{value:this._noiseTex}};let s=this._trackMat(new t.ShaderMaterial({uniforms:this._galeUniforms,depthWrite:!1,transparent:!0,side:t.DoubleSide,forceSinglePass:!0,blending:t.AdditiveBlending,vertexShader:`attribute vec4 lane;
        uniform float age;
        varying vec2 st;
        varying vec4 flow;
        void main(){
          float id=lane.z,kind=lane.w,u=uv.x,v=uv.y;
          float speed=mix(.72,1.15,id)*(kind<.5?1.:kind<1.5?1.80:kind<2.5?.83:.93);
          float phase=fract(age*speed+lane.y);
          float impulse=1.-.30*pow(.5+.5*cos(age*4.6+lane.x*1.7),4.);
          float distance=1.-pow(1.-phase,1.48);
          float d;
          float a,r,y;
          if(kind>2.5){
            // Release each arc at the contact point; it grows wider as it runs across the ground.
            d=distance;
            a=lane.x+(u-.5)*mix(.65,1.57,id)+.16*distance;
            r=1.50+mix(6.9,10.9,id)*distance+(v-.5)*mix(.28,1.10,distance);
            y=.075+.13*distance+.23*sin(3.14159*u)*v;
          }else{
            float span=kind<.5?.74:kind<1.5?.60:.65;
            float head=(1.+span*.47)*distance,tail=max(0.,head-span);
            d=mix(tail,head,u);
            float turn=(lane.y<.45?-1.:1.)*(.38+.75*id);
            a=lane.x+turn*d+(.19*sin(age*2.3+lane.x*2.)+.12*sin(10.*d+lane.x))*d;
            float reach=kind<.5?5.1+2.3*id:kind<1.5?6.4+2.5*id:4.5+2.5*id;
            r=1.25+id*.44+reach*d*impulse;
            float lift=kind<.5?1.50+2.85*id:kind<1.5?.37+2.2*id:.44+1.4*id;
            float curl=pow(clamp(d,0.,1.27),2.50);
            float belly=pow(max(0.,sin(3.14159265*u)),.69);
            float w=(kind<.5?1.12+1.53*id:kind<1.5?.16+.46*id:1.4+1.30*id)*belly;
            r+=(v-.5)*w*(.65+.52*id);
            a+=(v-.5)*w*(.065+.10*sin(d*4.6+lane.x));
            y=.065+lift*curl+(v-.1)*w*(kind<.5?1.16:.53)+.18*d*sin(5.1*d+id*6.28);
          }
          st=uv;flow=vec4(phase,id,kind,d);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(r*cos(a),y,r*sin(a),1.);
        }`,fragmentShader:`uniform float age,energy;uniform sampler2D grain;
        varying vec2 st;varying vec4 flow;
        void main(){
          float u=st.x,v=st.y,phase=flow.x,id=flow.y,kind=flow.z,d=flow.w;
          float life=smoothstep(.005,.11,phase)*(1.-smoothstep(.61,.998,phase));
          float ends=smoothstep(.005,.23,u)*(1.-smoothstep(.73,.995,u));
          vec2 n=texture2D(grain,vec2(u*2.25-.65*age+id,v*.79+id*.62)).rb;
          float airy=smoothstep(.13,.76,n.x+.24*sin(20.*u+id*15.7));
          float centre=.67+(n.y-.5)*.27;
          float lip=1.-smoothstep(.018,.12,abs(v-centre));
          float inner=1.-smoothstep(.02,.11,abs(v-centre+.31+.09*sin(14.*u+id*4.)));
          float wake=smoothstep(.01,.22,v)*(1.-smoothstep(.78,.99,v));
          float a;
          if(kind>2.5){
            float rim=1.-smoothstep(.025,.15,abs(v-(.76+(n.y-.5)*.15)));
            a=energy*life*ends*(.67*rim+.33*wake*airy)*smoothstep(.06,.18,d);
            lip=.65*rim;
          }else{
            float filament=kind<.5?.92*lip+.38*inner:kind<1.5?.96*lip:.24*lip+.20*inner;
            float body=kind<.5?.64:kind<1.5?.27:.66;
            a=energy*life*ends*(filament*(.57+.43*airy)+wake*body*airy);
            a*=smoothstep(.045,.18,d)*(1.-smoothstep(1.06,1.35,d));
          }
          if(a<.009)discard;
          vec3 cool=mix(vec3(.13,.42,.84),vec3(.32,.77,.99),id);
          vec3 silver=mix(vec3(.47,.76,1.),vec3(.81,.97,1.),id);
          gl_FragColor=vec4(mix(cool,silver,lip*.92),min(a,.92));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`})),c=new t.Mesh(o,s);return c.name=`dark-pillar-foot-gales`,c.renderOrder=7,c}_buildFootPlasma(){let e=[],n=[],r=[];for(let t=0;t<2;t++){let i=n.length/3;for(let a=0;a<=10;a++)for(let o=0;o<=64;o++)if(e.push(o/64,a/10),n.push(0,0,t),o&&a){let e=i+a*65+o;r.push(e-64-2,e-64-1,e,e-64-2,e,e-1)}}let i=this._trackGeo(new t.BufferGeometry);i.setAttribute(`position`,new t.Float32BufferAttribute(n,3)),i.setAttribute(`uv`,new t.Float32BufferAttribute(e,2)),i.setIndex(r),i.boundingSphere=new t.Sphere(new t.Vector3(0,.85,0),4.7),this._footPlasmaUniforms={age:{value:0},energy:{value:0},grain:{value:this._noiseTex}};let a=this._trackMat(new t.ShaderMaterial({uniforms:this._footPlasmaUniforms,transparent:!0,depthWrite:!1,side:t.DoubleSide,forceSinglePass:!0,blending:t.AdditiveBlending,vertexShader:`uniform float age;varying vec3 sheet;
        void main(){
          float a=uv.x*6.2831853,v=uv.y,band=position.z;
          float swell=.58*sin(a*5.-age*4.7)+.29*sin(a*9.+age*7.1)+.13*cos(a*16.-age*9.4);
          float bend=sin(3.14159*v),r,y;
          if(band<.5){
            r=mix(4.13,.58,v)+.28*bend*swell;
            y=mix(.043,.44,v)+.24*bend*(.55+.45*swell);
          }else{
            r=mix(3.40,1.34,v)+bend*(.34+.37*swell);
            y=.064+v*(1.60+.70*swell)+.29*bend;
          }
          sheet=vec3(uv,band);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(cos(a)*r,y,sin(a)*r,1.);
        }`,fragmentShader:`uniform float age,energy;uniform sampler2D grain;varying vec3 sheet;
        void main(){
          float u=sheet.x,a=u*6.2831853,v=sheet.y,band=sheet.z;
          vec2 g=texture2D(grain,vec2(u*3.+.13*age,v*.72-age*.47)).rg;
          vec2 n=texture2D(grain,vec2(u*7.-.17*age+.10*g.y,v*1.34-age*.71)).rb;
          float broken=smoothstep(.17,.79,g.r*.95+n.r*.39);
          float shape=smoothstep(.015,.22+.10*n.r,v)*(1.-smoothstep(.61,.98,v));
          if(band>.5)shape*=1.-smoothstep(.62,.97,v-.20*g.r);
          // White knots flash out of phase over a continuous blue base.
          float knots=.5+.5*cos(13.*a+6.5*v-19.*age+6.8*g.y);
          float sparks=pow(knots,6.)*smoothstep(.38,.83,n.r+.25*g.r);
          float curl=pow(.5+.5*cos(v*16.-3.*a-10.*age+8.*g.r),4.);
          float filaments=smoothstep(.29,.85,n.y)*curl;
          float body=band<.5?.32:.49;
          float alpha=energy*shape*(body*(.34+.66*broken)+.74*sparks+.29*filaments);
          if(band>.5&&gl_FrontFacing)alpha*=.48;
          if(alpha<.008)discard;
          vec3 cold=mix(vec3(.13,.23,.56),vec3(.24,.56,.94),broken);
          vec3 hot=vec3(.90,.96,1.);
          float white=min(1.,.14*broken+.93*sparks+.27*filaments);
          gl_FragColor=vec4(mix(cold,hot,white),min(alpha,.94));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`})),o=new t.Mesh(i,a);return o.name=`dark-pillar-foot-plasma`,o.renderOrder=6,o}_buildImpactFan(){this.impactFan=new t.Group,this.impactFan.name=`dark-pillar-contact-fan`,this._fanUniforms={age:{value:0},energy:{value:0},pressure:{value:0},noiseLut:{value:this._noiseTex}};let e=this._trackGeo(new t.PlaneGeometry(8.4,8.4));e.rotateX(-Math.PI/2);let n=this._trackMat(new t.ShaderMaterial({uniforms:this._fanUniforms,transparent:!0,blending:t.AdditiveBlending,depthWrite:!1,vertexShader:`varying vec2 st;void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 st;uniform float age,energy,pressure;uniform sampler2D noiseLut;
        void main(){float r=length(st);vec2 n=texture2D(noiseLut,st*1.24+vec2(.06,-.11)*age).rb;
          float fog=exp(-r*r*4.8)*(.49+.78*n.x);
          float rays=pow(.5+.5*cos(atan(st.y,st.x+.00001)*17.+2.*n.y),6.)*(1.-smoothstep(.32,.83,r));
          float light=(fog+(.46+.43*n.y)*rays)*(1.-smoothstep(.75,.99,r));
          gl_FragColor=vec4(mix(vec3(.56,.66,1.),vec3(1.,.97,1.),pressure),light*(energy+pressure*.95));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`})),r=new t.Mesh(e,n);r.position.y=.058,r.renderOrder=2,this.ignitionBurst=this._buildIgnitionBurst(),this.ruptureAftershock=this._buildRuptureAftershock(),this.footGales=this._buildFootGales(),this.impactFan.add(r,this.ignitionBurst,this.ruptureAftershock,this.footGales),this.group.add(this.impactFan)}_buildStormScript(){let e={time:{value:0},pillarTime:{value:0},sinceIgnition:{value:0},releaseAge:{value:-16.3},riseFront:{value:0},mantleOpen:{value:0},charge:{value:0},sustain:{value:0},afterglow:{value:0},beatAge:{value:0},beatGain:{value:0}};this._storm=e;let n=this._trackMat(new t.ShaderMaterial({uniforms:e,transparent:!0,depthWrite:!1,side:t.DoubleSide,forceSinglePass:!0,blending:t.AdditiveBlending,vertexShader:`
        attribute vec3 pathTangent;attribute vec4 style;
        uniform float time,pillarTime,sinceIgnition,releaseAge,charge,sustain,afterglow,beatAge,beatGain,riseFront;
        varying vec4 brush;varying vec2 stroke;
        vec3 turn(vec3 p,float a){float s=sin(a),c=cos(a);return vec3(p.x*c-p.z*s,p.y,p.x*s+p.z*c);}
        void main(){
          float u=uv.x,v=uv.y*2.-1.,kind=style.x,id=style.y,seed=fract(id*.618034);
          float travel;float power;float width=style.z;float a=0.;float heightScale=1.;
          if(kind<.5){ // A few long silver threads coil inwards from the seal.
            travel=fract(time*(.77+.14*seed)+seed);
            power=charge*(.45+.55*seed);a=time*(.32+.11*seed);
          }else if(kind<1.5){ // Main bolts propagate upward; signal reaches the canopy last.
            travel=fract((sinceIgnition+(pillarTime-time))*(.64+.08*seed)+seed);
            power=sustain*(.40+.60*pow(.5+.5*cos(6.283*(travel-.23)),2.));
            a=.12*sin(.98*time+id); 
          }else if(kind<2.5){ // Broad calligraphic streamers follow the black column.
            travel=fract((sinceIgnition+(pillarTime-time))*(.40+.055*seed)+seed);
            power=sustain;a=.30*time+.19*sin(time*.83+id);
          }else if(kind<3.5){ // The sky opens into unequal crescent blades.
            travel=fract(sinceIgnition*.41+seed);
            power=sustain*smoothstep(.05,.35,sinceIgnition);a=-.33*time;
          }else if(kind<4.5){ // Ejecta are sweeping ballistic strokes, not an expanding flat circle.
            travel=clamp((beatAge-.11*seed)/(.61+.31*seed),0.,1.);
            a=(1.-beatGain)*4.6;power=beatGain*smoothstep(0.,.08,travel)*(1.-smoothstep(.70,1.,travel));
            heightScale=.84+.16*beatGain;
          }else{ // Finish a cast with sparks drifting out of the upper split.
            travel=fract(sinceIgnition*(.27+.09*seed)+seed);
            power=(sustain+afterglow)*(.40+.50*seed);a=-.21*time;
          }
          // Illuminate the forks from the bottom up, instead of revealing the
          // entire canopy when the floor first erupts.
          if(kind>.5 && (kind<3.5||kind>4.5))
            power*=smoothstep(position.y/17.-.09,position.y/17.+.04,riseFront);
          vec3 pos=position;
          if(kind>4.5){float fall=clamp(releaseAge,0.,1.5);pos.y-=fall*fall*(2.7+2.2*seed);pos.xz*=1.+fall*.095;}
          pos.y*=heightScale;pos=turn(pos,a);
          vec3 tangent=turn(pathTangent*vec3(1.,heightScale,1.),a);
          vec4 mv=modelViewMatrix*vec4(pos,1.);
          vec3 dir=mat3(modelViewMatrix)*tangent;
          // The projected tangent remains correct for tilted cameras and perspective.
          vec2 along=dir.xy-dir.z*mv.xy/min(-.01,mv.z);
          vec2 across=vec2(-along.y,along.x)/max(length(along),.00001);
          float span=sqrt(clamp(length(modelMatrix[0].xyz)*length(modelMatrix[1].xyz),.01,1e4));
          float feather=pow(max(0.,sin(3.141593*u)),kind>2.5?.48:.65);
          mv.xy+=across*v*width*span*feather;
          stroke=vec2(u,v);brush=vec4(kind,travel,power,style.w);
          gl_Position=projectionMatrix*mv;
        }`,fragmentShader:`
        varying vec2 stroke; varying vec4 brush;
        void main(){
          float u=stroke.x,v=abs(stroke.y),kind=brush.x,head=brush.y,power=brush.z,tone=brush.w;
          float d=head-u,leader=exp(-d*d*280.);
          // A short, fast head with a longer tail. Wrap is dark at each geometric endpoint.
          float ink=smoothstep(-.085,-.003,d)*(1.-smoothstep(.06,.51,d));
          float envelope;float filament;
          if(kind<.5){envelope=.11+1.35*ink;filament=.20;}
          else if(kind<1.5){envelope=.42+.85*ink;filament=.26;}
          else if(kind<2.5){envelope=.14+.99*ink;filament=.32;}
          else if(kind<3.5){envelope=.29+.71*ink;filament=.45;}
          else if(kind<4.5){envelope=ink*1.48;filament=.30;}
          else {envelope=leader;filament=.20;}
          float tip=smoothstep(0.,.05,u)*(1.-smoothstep(.93,1.,u));
          float core=1.-smoothstep(.02,filament,v);
          float skirt=pow(max(0.,1.-v),2.6);
          vec3 spectral=mix(vec3(.055,.29,.95),vec3(.48,.085,.91),tone);
          vec3 col=mix(spectral,vec3(.90,.96,1.),core*(.61+.37*leader));
          if(kind<.5)col=mix(vec3(.65,.78,1.),vec3(1.),core);
          float alpha=power*envelope*tip*(.67*core+.45*skirt);
          if(alpha<.007)discard;
          gl_FragColor=vec4(col,alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`})),r=new t.Group;r.name=`dark-pillar-tempest`;let i=(e,t,n)=>[e*Math.cos(t),n,e*Math.sin(t)],a=e=>{let t=Math.sin(e*91.73+.41)*43758.54;return t-Math.floor(t)},o=(e,i)=>{let a=[],o=[],s=[],c=[],l=[];i((e,t,n,r,i,u)=>{let d=Array.from({length:i+1},(e,t)=>u(t/i,t)),f=a.length/3;for(let u=0;u<=i;u++){let p=d[u],m=d[Math.max(0,u-1)],h=d[Math.min(i,u+1)];for(let l=0;l<2;l++)a.push(...p),o.push(h[0]-m[0],h[1]-m[1],h[2]-m[2]),s.push(u/i,l),c.push(e,t,n,r);if(u){let e=f+u*2;l.push(e-2,e-1,e,e,e-1,e+1)}}});let u=this._trackGeo(new t.BufferGeometry);u.setIndex(l);for(let[e,n,r]of[[`position`,a,3],[`pathTangent`,o,3],[`uv`,s,2],[`style`,c,4]])u.setAttribute(e,new t.Float32BufferAttribute(n,r));u.computeBoundingSphere(),u.boundingSphere.radius+=Math.hypot(u.boundingSphere.center.x,u.boundingSphere.center.z)+1,u.boundingSphere.center.x=u.boundingSphere.center.z=0;let d=new t.Mesh(u,n);return d.name=e,d.renderOrder=8,r.add(d),d};return this.infall=o(`dark-pillar-infall`,e=>{for(let t=0;t<9;t++)e(0,t,.09+.04*a(t),0,36,e=>i(4.9-3.82*e,t*2.4+1.63*e,.12+e*e*(1.6+2.2*a(t))))}),this.stormArcs=o(`dark-pillar-sky-fracture`,e=>{for(let t=0;t<5;t++){let n=[];for(let e=0;e<=15;e++){let r=e/15,o=t*2.4+.41+1.09*r+.2*(a(t*49+e)-.5),s=1.64+Math.sin(Math.PI*r)*(.72+.81*a(t*28+e))+r*r*1.39;n.push(i(s,o,.3+14.95*r))}e(1,t,.25+.08*a(t),a(t+4),15,(e,t)=>n[t]);for(let r=0;r<2;r++){let o=n[5+r*5];e(1,t,.125,.25+.65*a(t+4),6,(e,n)=>{let s=i(3.75+e*.72,t*2.4+1.12+e*(r?.46:-.69),o[1]+e*(2+1.1*r));return o.map((i,o)=>i*(1-e)+s[o]*e+(o===1?0:(a(n+t*13+r*42+o)-.5)*.33*Math.sin(Math.PI*e)))})}}for(let t=0;t<3;t++)e(2,t+12,.35+.1*t,a(t),62,e=>i(2.2+.95*Math.sin(Math.PI*e)+.34*Math.sin(8*e+t),t*2.13+e*(3.8+.36*t),.22+e*(12.9+.77*t)));for(let t=0;t<7;t++)e(3,t+3,.34+.38*a(t+2),a(8+t),36,e=>i(1.21+(3.2+1.28*a(t))*e,t*2.4+e*(1.95+.51*a(t)),14.88+.52*Math.sin(Math.PI*e)-e*e*(1+1.7*a(t+2))));for(let t=0;t<20;t++)e(5,t+23,.1+.1*a(t+9),a(t),7,e=>i(2.06+e*(1.9+1.7*a(t)),t*2.4+e*.7,13.65+1.95*a(t+6)+e*(1.1+1*a(t))))}),this.blastJets=o(`dark-pillar-outward-lances`,e=>{for(let t=0;t<27;t++){let n=t*2.4,r=3.4+2.4*a(t+1),o=1+3.5*a(t+11);e(4,t+20,.18+.3*a(t+9),a(t),22,e=>i(.95+r*e,n+e*(.16+.52*a(t+4)),.12+o*4*e*(1-e)+e*.26))}}),r}_buildRiftMantle(){let e={...this._storm,grain:{value:this._noiseTex}},n=[],r=[],i=[],a=[];for(let e=0;e<5;e++)for(let t=0;t<=56;t++)for(let o=0;o<=6;o++){let s=t/56,c=o/6,l=n.length/3;n.push(s,c,0),r.push(s,c),i.push(e),t&&o&&a.push(l-8,l-7,l,l-8,l,l-1)}let o=this._trackGeo(new t.BufferGeometry);o.setIndex(a);for(let[e,a,s]of[[`position`,n,3],[`uv`,r,2],[`fold`,i,1]])o.setAttribute(e,new t.Float32BufferAttribute(a,s));o.boundingSphere=new t.Sphere(new t.Vector3(0,7.6,0),13);let s=this._trackMat(new t.ShaderMaterial({uniforms:e,transparent:!0,forceSinglePass:!0,depthWrite:!1,side:t.DoubleSide,vertexShader:`
        attribute float fold;uniform float time,pillarTime,releaseAge,sustain,beatAge,beatGain;varying vec2 st;varying vec2 info;
        void main(){
          float id=fold,u=uv.x,v=uv.y,seed=fract(id*.618+.31);
          float b=sin(3.141593*u),curl=.16*sin(u*7.2+id+pillarTime*1.65)*b;
          float kick=beatGain*exp(-4.*abs(beatAge-u*.66));
          float a=id*2.400+time*(.38+.05*seed)+u*(2.11+1.36*seed)+curl;
          float gesture=.5+.5*sin(9.8*u-pillarTime*2.8+id*3.6);
          float belly=pow(max(0.,b),.68)*(.65+.35*sin(u*4.1+id))*
                       (.38+.72*gesture)*(.62+.64*seed);
          a+=(v-.45)*belly*(.39+.18*seed);
          float r=1.48+.53*u+(1.57+.64*seed+kick*.92)*b+
                  belly*(v*.92+sin(v*3.14)*.37)+.18*sin(14.*u+id+pillarTime)*b;
          float y=.17+u*(13.0+2.28*seed)+belly*((v-.4)*2.85+.42*sin(v*5.2+u*7.+id));
          float release=smoothstep(0.,1.04,releaseAge);
          r=mix(r,r*.64,release*u);y+=release*(.6+1.2*u);
          st=uv;info=vec2(id,kick);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(r*cos(a),y,r*sin(a),1.);
        }`,fragmentShader:`
        varying vec2 st,info;uniform float pillarTime,sustain,mantleOpen;uniform sampler2D grain;
        void main(){
          float u=st.x,v=st.y,id=info.x;
          vec2 n=texture2D(grain,vec2(u*1.72-pillarTime*.26+id*.17,v*.51+id*.31)).rb;
          float motion=.5+.5*sin(u*12.2-pillarTime*3.6+id*1.91);
          float feather=.028+.21*n.x*n.x+.072*sin(24.*u+id+3.1*n.y);
          float mask=min(v,1.-v)-feather;
          float vein=v-.53-.145*sin(7.*u+id+3.*n.y);
          float split=abs(vein)-.020-.052*smoothstep(.42,.93,u)*n.x;
          float cut=min(mask,split+.19*(1.-smoothstep(.32,.75,u)));
          float ends=smoothstep(0.,.095,u)*(1.-smoothstep(.84,1.,u));
          // Long tears expose the column through the fold. Taper the travelling
          // ends on both sides instead of outlining the full helix as a tube.
          float cutout=(.39-v)*.72+motion*.37+n.x*.29-.22;
          float a=smoothstep(-.014,.030,min(cut,cutout))*ends*sustain*mantleOpen;
          if(a<.008)discard;
          float lip=(1.-smoothstep(.008,.14,min(abs(mask),abs(vein)+.028)))*(.26+.74*motion);
          float facet=smoothstep(.42,.49,n.x*.45+v*.55+.12*sin(6.*u+id));
          vec3 face=mix(vec3(.012,.009,.045),vec3(.066,.045,.17),facet);
          float flow=pow(.5+.5*cos(u*13.-pillarTime*5.4+id),2.);
          vec3 edge=mix(vec3(.22,.48,.97),vec3(.64,.26,.96),.5+.5*sin(id*1.7+u*3.));
          vec3 col=mix(face,edge,lip*(.47+.53*flow))+
                   vec3(.68,.77,.99)*pow(lip,8.)*(.15+.63*flow+.45*info.y);
          gl_FragColor=vec4(col,a*(.62+.35*lip));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`})),c=new t.Mesh(o,s);return c.name=`dark-pillar-ink-mantle`,c.renderOrder=6,c}_buildTravelingFault(){let e=this._trackGeo(new t.PlaneGeometry(14.8,14.8));e.rotateX(-Math.PI/2);let n=this._trackMat(new t.ShaderMaterial({uniforms:this._storm,transparent:!0,depthWrite:!1,side:t.DoubleSide,forceSinglePass:!0,blending:t.AdditiveBlending,vertexShader:`varying vec2 st;void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`
        varying vec2 st;uniform float beatAge,beatGain;
        void main(){
          float t=clamp(beatAge/1.04,0.,1.),a=atan(st.y,st.x+.000001),r=length(st);
          float sector=.5+.5*sin(7.*a+beatGain*10.+.85*sin(5.*a));
          float tooth=pow(.5+.5*cos(27.*a+2.*sin(9.*a)),4.);
          float front=.18+(.60+.12*sector+.085*tooth)*(1.-pow(1.-t,2.));
          float d=front-r,segment=smoothstep(.12,.65,sector);
          float ridge=exp(-abs(d)*80.);
          float wake=smoothstep(-.006,.018,d)*exp(-max(0.,d)*(12.+19.*(1.-tooth)));
          float slit=pow(.5+.5*cos(33.*a+sin(a*10.)+d*7.),9.);
          float strength=(ridge*(.17+.83*segment)+wake*(.21+.58*slit)*sector)*
                         beatGain*(1.-smoothstep(.24,1.,t));
          if(strength<.006)discard;
          vec3 c=mix(vec3(.28,.11,.79),vec3(.72,.84,1.),ridge);
          gl_FragColor=vec4(c,strength);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`})),r=new t.Mesh(e,n);return r.name=`dark-pillar-traveling-fault`,r.position.y=.074,r.renderOrder=3,r}_sampleFootSurges(e,t){for(let n=0;n<6;n++){let r=Math.floor(n/2),i=1.04+r*.19,a=i*1.62,o=e-r*.075-n%2*i,s=Math.floor(o/(2*i)),c=o-s*2*i,l=o>=0&&c<a,u=l?this._easeOutCubic(Math.min(1,c/.39)):0,d=l?this._smoothstep(a*.5,a,c):0,f=l?this._smoothstep(0,.14,c)*(1-this._smoothstep(a*.66,a,c))*t:0,p=r*1.73+n%2*2.19+s*.77;this._strokeStates[n].set(u,d,f,p+.14*c)}}_updateFlyingShards(e,t){let n=this.columnShape.scale.x,r=this._smoothstep(0,.14,e);for(let i=0;i<this.debrisData.length;i++){let a=this.debrisData[i],o=.75+.07*a.vy,s=i%5==0,c=Math.max(0,(s?this._storm.beatAge.value:e)-a.delay*1.4)/o,l=s?Math.min(1,c):c-Math.floor(c),u=i%3*2.12+.47+.38*Math.sin(a.angle+Math.floor(c)),d=n*1.48+l*(1.4+(.43+(s?.2:0))*a.vy)*Math.sqrt(n),f=.2+4*l*(1-l)*(.9+(s?.48:.25)*a.vy),p=(.4+.23*a.scale)*Math.sqrt(n)*r*t*Math.sin(Math.PI*l)**.6;this._dummy.position.set(Math.cos(u)*d,f*t,Math.sin(u)*d),this._dummy.rotation.set(.42+l*a.rotSpeedX,Math.PI/2-u,l*a.rotSpeedY,`YXZ`),this._dummy.scale.set(p*1.55,p*2.4,p),this._dummy.updateMatrix(),this.debrisMesh.setMatrixAt(i,this._dummy.matrix)}this.debrisMesh.instanceMatrix.needsUpdate=!0}_buildLayer12_DebrisRockShards(){let e=this._createWeldedRockGeometry(.21),n=this._trackMat(new t.MeshStandardMaterial({color:6581630,flatShading:!0,roughness:.88,metalness:.12,emissive:592916,emissiveIntensity:.3}));this.debrisMesh=new t.InstancedMesh(e,n,24),this.debrisMesh.name=`dark-pillar-debris`,this.debrisMesh.frustumCulled=!1,this.debrisMesh.renderOrder=9,this.debrisData=[];for(let e=0;e<24;e++){let e=this._rand()*Math.PI*2,t=2+this._rand()*4.5,n=4.8+this._rand()*7.2;this.debrisData.push({angle:e,r0:1.2+this._rand()*1,vx:Math.cos(e)*t,vy:n,vz:Math.sin(e)*t,rotSpeedX:(this._rand()-.5)*9,rotSpeedY:(this._rand()-.5)*9,scale:.5+this._rand()*1.3,delay:this._rand()*.12})}this.group.add(this.debrisMesh)}_buildLayer13_EmberSparks(){let e=this._trackGeo(new t.PlaneGeometry(.11,.56)),n=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uOpacity:{value:1}},vertexShader:`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          // Keep the spark upright in local space while facing the viewer.
          vec4 center = modelViewMatrix * instanceMatrix[3];
          vec3 up = modelViewMatrix[1].xyz;
          vec3 toward = projectionMatrix[3][3] == 0.0 ? -center.xyz : vec3(0.0, 0.0, 1.0);
          vec3 right = cross(normalize(up), toward);
          float len = length(right);
          right = len > 0.00001 ? right / len : normalize(modelViewMatrix[0].xyz);
          center.xyz += right * length(modelViewMatrix[0].xyz) * instanceMatrix[0][0] * position.x
                      + up * instanceMatrix[1][1] * position.y;
          gl_Position = projectionMatrix * center;
        }
      `,fragmentShader:`
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float dx = 1.0 - abs(vUv.x * 2.0 - 1.0);
          float head = smoothstep(0.0, 0.8, vUv.y) * (1.0 - smoothstep(0.78, 1.0, vUv.y));
          float alpha = pow(dx, 1.6) * head * uOpacity;
          if (alpha < 0.01) discard;
          vec3 col = mix(vec3(0.68, 0.80, 1.0), vec3(1.0), vUv.y);
          gl_FragColor = vec4(col * 1.5, alpha);
        }
      `}));this.sparksMesh=new t.InstancedMesh(e,n,80),this.sparksMesh.frustumCulled=!1,this.sparksMesh.renderOrder=9,this.sparkData=[];for(let e=0;e<80;e++){let e=this._rand()*Math.PI*2;this.sparkData.push({angle:e,r0:1.3+this._rand()*3.8,radialSpeed:.8+this._rand()*3,upSpeed:3.5+this._rand()*8.2,swirlSpeed:(this._rand()-.5)*1.8,phase:this._rand(),scale:.55+this._rand()*1.15})}this.group.add(this.sparksMesh)}_buildLayer14_DarkSmokeBillows(){let e=this._trackGeo(new t.PlaneGeometry(2.6,2.6)),n=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,uniforms:{uNoise:{value:this._noiseTex},uTime:{value:0},uOpacity:{value:1}},vertexShader:`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          // Face the active camera even when the host rotates or scales the group.
          vec4 center = modelViewMatrix * instanceMatrix[3];
          center.xy += position.xy * vec2(length(modelViewMatrix[0].xyz) * instanceMatrix[0][0],
                                          length(modelViewMatrix[1].xyz) * instanceMatrix[1][1]);
          gl_Position = projectionMatrix * center;
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uOpacity;
        varying vec2 vUv;
        ${this._glslNoise()}
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float n = fbm(vUv * 4.2 + vec2(0.0, -uTime * 0.42));
          float soft = (1.0 - smoothstep(0.22, 1.0, r)) * smoothstep(0.2, 0.72, n);
          float alpha = soft * uOpacity * 0.52;
          if (alpha < 0.01) discard;
          vec3 col = mix(vec3(0.04, 0.045, 0.075), vec3(0.16, 0.18, 0.25), n);
          gl_FragColor = vec4(col, alpha);
        }
      `}));this.smokeMesh=new t.InstancedMesh(e,n,24),this.smokeMesh.frustumCulled=!1,this.smokeMesh.renderOrder=4,this.smokeData=[];for(let e=0;e<24;e++)this.smokeData.push({angle:e/24*Math.PI*2+(this._rand()-.5)*.3,r0:1.7+this._rand()*1.5,outSpeed:1.2+this._rand()*1.8,upSpeed:.6+this._rand()*1.2,phase:this._rand(),scale:.78+this._rand()*1.15});this.group.add(this.smokeMesh)}_buildLayer15_OrbitingVoidWisps(){let e=this._trackGeo(new t.CylinderGeometry(2.18,2.5,15,28,1,!0));e.translate(0,7.5,0);let n=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,uniforms:{uNoise:{value:this._noiseTex},uTime:{value:0},uOpacity:{value:1}},vertexShader:`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uOpacity;
        varying vec2 vUv;
        ${this._glslNoise()}
        void main() {
          float spiral = fract(vUv.x * 3.0 + vUv.y * 2.2 - uTime * 0.85);
          float n = fbmCyl(vec2(vUv.x * 6.0, vUv.y * 5.0 - uTime * 2.4), 6.0);
          float band = smoothstep(0.18, 0.34, spiral) * (1.0 - smoothstep(0.44, 0.68, spiral));
          float mask = band * smoothstep(0.28, 0.72, n);
          float vFade = smoothstep(0.0, 0.14, vUv.y) * (1.0 - smoothstep(0.82, 1.0, vUv.y));
          float alpha = mask * vFade * uOpacity * 0.62;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(vec3(0.03, 0.035, 0.06), alpha);
        }
      `}));this.voidWisps=new t.Mesh(e,n),this.voidWisps.renderOrder=6,this.group.add(this.voidWisps)}_buildLayer16_GroundScorchCrater(){let e=this._trackGeo(new t.PlaneGeometry(8.2,8.2));e.rotateX(-Math.PI*.5);let n=this._trackMat(new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,uniforms:{uNoise:{value:this._noiseTex},uOpacity:{value:1},uHeat:{value:1}},vertexShader:`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        uniform float uOpacity;
        uniform float uHeat;
        varying vec2 vUv;
        ${this._glslNoise()}
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float ang = atan(p.y, p.x);
          float crackNoise = 1.0 - abs(vnoise(vec2(ang * 4.5, r * 5.5)) * 2.0 - 1.0);
          float cracks = pow(crackNoise, 10.0) * (1.0 - smoothstep(0.18, 0.95, r));
          float scorch = (1.0 - smoothstep(0.15, 1.0, r)) * 0.84;
          vec3 col = mix(vec3(0.02, 0.025, 0.04), vec3(0.85, 0.92, 1.0) * 1.35, cracks * uHeat);
          float alpha = clamp(scorch + cracks * uHeat, 0.0, 0.92) * uOpacity;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `}));this.groundScorch=new t.Mesh(e,n),this.groundScorch.position.y=.018,this.groundScorch.renderOrder=1,this.group.add(this.groundScorch)}setTime(e){if(!Number.isFinite(e)||!this._disposables)return;let t=e%this.duration;this.setNormalizedTime((t<0?t+this.duration:t)/this.duration)}setNormalizedTime(e){if(!Number.isFinite(e)||!this._disposables)return;let t=this._clamp01(e);if(t===this._lastU)return;this._lastU=t;let{duration:n,ignition:r,formationEnd:i,firstEcho:a,secondEcho:o,release:s}=l,c=t*n,u=c-r,d=c-s,f=u>=0,p=f?r+u*4:c,m=f?u<.1?.15+.11*u/.1:c<i?.26+.42*(u-.1)/(i-r-.1):.68+.32*Math.max(0,d)/(n-s):.135*c/r,h=c>=o?o:c>=a?a:r,g=h===r?1:h===a?.7:.84,_=c-h,v=f?1-this._smoothstep(.067,.145,u):0;this.ignitionBurst.visible=f&&u<.43,this.ruptureAftershock.visible=f&&u<1.4;let y=this._ruptureFragments;y.mesh.visible=u>=y.firstLaunch-1e-5&&u<=y.lastExpiry+1e-5,this._ignition.age.value=Math.max(0,u),this._ignition.white.value=v,this.ignitionHalo.visible=f&&u<.164,this.ignitionFront.visible=u>=.025&&u<.42,this.ignitionTongues.visible=f&&u<.36;let b=this._storm;b.time.value=c,b.pillarTime.value=p,b.sinceIgnition.value=u,b.releaseAge.value=d,b.charge.value=this._smoothstep(.08,.86,c)*(1-this._smoothstep(-.04,.09,u)),b.sustain.value=this._smoothstep(.045,.2,u)*(1-this._smoothstep(.01,1.07,d)),b.riseFront.value=this._smoothstep(.045,.34,u)*1.12,b.mantleOpen.value=this._smoothstep(.16,i-r,u),b.afterglow.value=this._smoothstep(0,.62,d)*(1-this._smoothstep(.88,1.34,d))*.85,b.beatAge.value=_,b.beatGain.value=f?g:0,this.infall.visible=b.charge.value>.001,this.stormArcs.visible=b.sustain.value>.001||b.afterglow.value>.001,this.blastJets.visible=_>=0&&_<1.05,this.riftMantle.visible=b.sustain.value*b.mantleOpen.value>.001,this.travelingFault.visible=this.blastJets.visible;let x=f?g*Math.exp(-Math.max(0,_)*6.5):0,S=this._smoothstep(0,.14,m),C=1-this._smoothstep(.82,.99,m),w=this._easeOutCubic((m-.15)/.11),T=1-this._smoothstep(.7,.88,m),E=this._smoothstep(.68,.88,m),D=f?1+.12*Math.sin(Math.PI*this._clamp01(u/.16))*(1-this._smoothstep(.06,.16,u)):.15,O=f?D*(1-.55*E):0,k=this._smoothstep(.145,.32,u),A=k*(1-this._smoothstep(.82,.982,m));if(this._footBlend.value=k,this.footPlasma.visible=A>.008,this.footPlasma.visible){let e=Math.max(.75,O);this.footPlasma.scale.set(e,1,e),this._footPlasmaUniforms.age.value=u,this._footPlasmaUniforms.energy.value=A}this.groundCircle.material.uniforms.uTime.value=c,this.groundCircle.material.uniforms.uReveal.value=.15+.95*S,this.groundCircle.material.uniforms.uDissolve.value=this._smoothstep(.8,.99,m),this.groundCircle.material.uniforms.uOpacity.value=S*C*(1-.55*w*T),this.groundCircle.rotation.y=c*.32;let j=f&&T>.005;this.darkCore.visible=j,this.darkCore.material.uniforms.uIgnitionWhite.value=v,j&&(this.darkCore.scale.set(O,1,O),this.darkCore.material.uniforms.uTime.value=p,this.darkCore.material.uniforms.uOpacity.value=T,this.darkCore.material.uniforms.uErode.value=E),this.coreVeins.visible=j,j&&(this.coreVeins.scale.set(O,1,O),this.coreVeins.material.uniforms.uTime.value=p,this.coreVeins.material.uniforms.uOpacity.value=this._smoothstep(.14,.22,m)*T);let M=1-this._smoothstep(.72,.9,m);this.outerSheath.visible=f&&M>.005,this.outerSheath.visible&&(this.outerSheath.scale.set(O*1.02,1,O*1.02),this.outerSheath.material.uniforms.uTime.value=p,this.outerSheath.material.uniforms.uOpacity.value=this._smoothstep(.06,.2,m)*M,this.outerSheath.material.uniforms.uErode.value=this._smoothstep(.7,.9,m));let N=this._smoothstep(.16,.26,m),P=1-this._smoothstep(.72,.89,m);this.plumeMesh.visible=N*P>.005,this.plumeMesh.visible&&(this.plumeMat.uniforms.uTime.value=p,this.plumeMat.uniforms.uOpacity.value=N*P,this.plumeMesh.rotation.y=c*.45,this.plumeMesh.scale.set(O,1,O)),this.runeRings.forEach((e,t)=>{let n=.16+e.cfg.delay,r=.74+(2-t)*.03,i=this._easeOutBack((m-n)/.13),a=1-this._smoothstep(r,r+.14,m),o=.1+(2-t)*.095,s=this._smoothstep(o,o+.28,u),l=m>=n&&s>0&&a>.005;e.mesh.visible=l;let d=this.ringHalos[t];if(d.mesh.visible=l,l){let o=Math.max(.01,i*(.85+.15*a));e.mesh.scale.set(o,1,o),e.mesh.rotation.y=c*e.cfg.speed,e.mat.uniforms.uTime.value=c,e.mat.uniforms.uOpacity.value=s*(t===2?.085:.42)*this._smoothstep(n,n+.05,m)*a,e.mat.uniforms.uDissolve.value=this._smoothstep(r,r+.14,m),d.mesh.scale.set(o,1,o),d.mat.uniforms.uTime.value=c,d.mat.uniforms.uOpacity.value=s*(t===2?.055:.26)*this._smoothstep(n,n+.06,m)*a}}),this.shockwaves.forEach(e=>{let t=(u-.035-e.offset*2.4)/1.2;if(t<=0||t>=1)e.mesh.visible=!1;else{e.mesh.visible=!0;let n=1.3+this._easeOutCubic(t)*8;e.mesh.scale.set(n,1,n),e.mat.uniforms.uOpacity.value=(1-t)*(1-t)*.85,e.mat.uniforms.uSoftness.value=t*.45}});let F=this._smoothstep(.02,.24,m),I=1-this._smoothstep(.76,.98,m);if(this.skyVortex.visible=F*I>.005,this.skyVortex.visible){let e=.72+.28*F;this.skyVortex.scale.set(e,1,e),this.skyVortex.material.uniforms.uTime.value=c,this.skyVortex.material.uniforms.uOpacity.value=F*I}let L=this._smoothstep(0,.08,c)*(1-this._smoothstep(.72,.9,m));if(this.streaksMesh.material.uniforms.uOpacity.value=L*.85,this.streaksMesh.visible=L>.005,this.streaksMesh.count=f?this.streakData.length:Math.min(this.streakData.length,2+Math.floor((this.streakData.length-2)*(c/r)**1.25)),this.streaksMesh.visible){let e=this.streaksMesh.instanceMatrix.array;for(let t=0;t<this.streaksMesh.count;t++){let n=this.streakData[t],r=(n.phase+p*n.speed*.072)%1*14.4,i=n.angle+c*.2,a=Math.cos(i),o=Math.sin(i),s=t*16;e[s]=o*n.widthScale,e[s+1]=0,e[s+2]=-a*n.widthScale,e[s+3]=0,e[s+4]=0,e[s+5]=n.lenScale,e[s+6]=0,e[s+7]=0,e[s+8]=a,e[s+9]=0,e[s+10]=o,e[s+11]=0,e[s+12]=a*n.radius,e[s+13]=r,e[s+14]=o*n.radius,e[s+15]=1}this.streaksMesh.instanceMatrix.needsUpdate=!0}let R=Math.max(0,u),z=f?1-this._smoothstep(.76,.96,m):0;this._sampleFootSurges(R,z),this.footSurges.visible=z>0&&this._strokeStates.some(e=>e.z>=.00799),this.impactFan.visible=z>0;let B=this._smoothstep(.16,.62,R)*z;this.footGales.visible=B>.009,this._galeUniforms.age.value=R*2,this._galeUniforms.energy.value=B,this._fanUniforms.age.value=R,this._fanUniforms.energy.value=this._smoothstep(0,.11,R)*z,this._fanUniforms.pressure.value=x;let V=f&&m<.97;if(!V&&this.debrisMesh.visible){this._dummy.matrix.identity();for(let e=0;e<this.debrisMesh.count;e++)this.debrisMesh.setMatrixAt(e,this._dummy.matrix);this.debrisMesh.instanceMatrix.needsUpdate=!0}this.debrisMesh.visible=V,this.debrisMesh.visible&&(this._shardAge=R,this._shardFade=1-this._smoothstep(.78,.97,m),this._updateFlyingShards(this._shardAge,this._shardFade));let H=this._smoothstep(.14,.24,m)*(1-this._smoothstep(.76,.97,m));if(this.sparksMesh.material.uniforms.uOpacity.value=H,this.sparksMesh.visible=H>.005,this.sparksMesh.visible){let e=this.sparksMesh.instanceMatrix.array;for(let t=0;t<this.sparkData.length;t++){let n=this.sparkData[t],r=(n.phase+c*.4)%1,i=n.r0+r*n.radialSpeed*1.4,a=n.angle+r*n.swirlSpeed,o=.2+r*n.upSpeed*1.85,s=Math.sin(r*Math.PI),l=n.scale*s,u=n.scale*(.7+.9*s),d=t*16;e[d]=l,e[d+5]=u,e[d+12]=Math.cos(a)*i,e[d+13]=o,e[d+14]=Math.sin(a)*i,e[d+15]=1}this.sparksMesh.instanceMatrix.needsUpdate=!0}let U=this._smoothstep(.18,.34,m)*(1-this._smoothstep(.76,.99,m));if(this.smokeMesh.material.uniforms.uTime.value=c,this.smokeMesh.material.uniforms.uOpacity.value=U,this.smokeMesh.visible=U>.005,this.smokeMesh.visible){let e=this.smokeMesh.instanceMatrix.array;for(let t=0;t<this.smokeData.length;t++){let n=this.smokeData[t],r=(n.phase+c*.25)%1,i=n.r0+this._easeOutCubic(r)*n.outSpeed*2.2,a=.65+r*n.upSpeed*2.1,o=Math.max(1e-4,n.scale*(.65+r*1.15)*Math.sin(r*Math.PI)),s=t*16;e[s]=o,e[s+5]=o,e[s+12]=Math.cos(n.angle)*i,e[s+13]=a,e[s+14]=Math.sin(n.angle)*i,e[s+15]=1}this.smokeMesh.instanceMatrix.needsUpdate=!0}let W=this._smoothstep(.18,.32,m)*(1-this._smoothstep(.72,.91,m));this.voidWisps.visible=W>.005,this.voidWisps.visible&&(this.voidWisps.scale.set(O,1,O),this.voidWisps.material.uniforms.uTime.value=p,this.voidWisps.material.uniforms.uOpacity.value=W);let G=this._smoothstep(.1,.24,m),K=1-this._smoothstep(.84,1,m);this.groundScorch.visible=G*K>.005,this.groundScorch.visible&&(this.groundScorch.material.uniforms.uOpacity.value=G*K,this.groundScorch.material.uniforms.uHeat.value=(1-this._smoothstep(.66,.92,m))*this._smoothstep(.14,.26,m))}dispose(){this._disposables&&=(this.group.removeFromParent(),this.group.traverse(e=>{e.isInstancedMesh&&e.dispose()}),this.group.clear(),this._disposables.geometries.forEach(e=>e.dispose()),this._disposables.materials.forEach(e=>e.dispose()),this._disposables.textures.forEach(e=>e.dispose()),null)}};let p=(e,n=2,r=1)=>typeof e==`number`&&Number.isFinite(e)?t.MathUtils.clamp(e,.25,n):r;function m(e={}){return{size:p(e.size),speed:p(e.speed),circleDiameter:p(e.circleDiameter,2,2),pillarHeight:p(e.pillarHeight),pillarWidth:p(e.pillarWidth,4,2)}}return e.DARK_PILLAR_BURST=l,e.DarkPillarBurstVFX=f,e.createDarkPillarBurstEffect=function(e,n={}){let r=new t.Group;r.name=e.id;let{duration:i,seed:a,maxParticles:o}=l,s={start:l.ignition,end:i-l.release,...e.lifecycle},c=Object.freeze(m(n)),u=null,d=0,p=!1;r.scale.setScalar(c.size);function h(e){if(p||!Number.isFinite(e))return;let n=t.MathUtils.clamp(e,0,i),o=n>0&&n<i;if(o){let e=n/i;u?u.setNormalizedTime(e):(u=new f({duration:i,seed:a,...c},e),r.add(u.group))}d=n,r.visible=o}return h(0),{group:r,lifecycle:s,duration:i,particleCount:o,get settings(){return c},get elapsed(){return d},get phase(){return p||d>=i?`finished`:d<s.start?`starting`:d>=i-s.end?`ending`:`active`},get finished(){return p||d>=i},seek:h,update(e){p||d>=i||!Number.isFinite(e)||e<=0||h(Math.min(i,d+e*c.speed))},reset(){h(0)},setOptions(e={}){p||(c=Object.freeze(m({...c,...e})),r.scale.setScalar(c.size),u?.setShape(c))},dispose(){p||(p=!0,r.visible=!1,r.removeFromParent(),u?.dispose(),u=null)}}},e.normalizeDarkPillarBurstOptions=m,e})({},e);t.DARK_PILLAR_BURST;var n=t.DarkPillarBurstVFX,r=t.createDarkPillarBurstEffect;t.normalizeDarkPillarBurstOptions;var i={size:1,speed:1,circleDiameter:2,pillarHeight:1,pillarWidth:2};function a(e={}){return r({id:`dark-pillar-burst`,lifecycle:{start:1.15,end:1.5399999999999991}},{...i,...e})}export{n as DarkPillarBurstVFX,a as default,i as defaultOptions};