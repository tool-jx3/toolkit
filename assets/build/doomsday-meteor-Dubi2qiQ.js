import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);function l(e,t,n,r){return typeof e==`number`&&Number.isFinite(e)?Math.min(n,Math.max(t,e)):r}let u=Object.freeze({duration:20.5,landing:5.2,detonation:8.5,color:`#ff5e14`,seed:1,maxParticles:690});var d=class e{constructor(n,r={}){this.scene=n,this.duration=u.duration,this.time=0,this.config=Object.assign({coreColor:`#fff4c4`,midColor:`#ff5e14`,deepColor:`#a80b14`,windColor:`#ffffff`,cloudColor:`#1e223d`,magmaColor:`#ff3b0a`,windIntensity:1.35,flameIntensity:1.25,glowIntensity:1,meteorScale:1,quality:`high`,enableDynamicLights:!0,getTerrainHeight:null},r),this._origin=new t.Vector3,this._qualityScaleMul=1,this.root=new t.Group,this.root.name=`DoomsdayMeteorVFX_Root`,this.scene.add(this.root),this._dummy=new t.Object3D,this._vecA=new t.Vector3,this._quat=new t.Quaternion,this._up=new t.Vector3(0,1,0),this._colorA=new t.Color,this._colorB=new t.Color,this._colorC=new t.Color,this._disposables=[],e._texCache||={noiseTex:this._createTileableNoiseTexture(128,!1),cloudTex:this._createCumulonimbusTexture(192,!1),refs:0},e._texCache.refs++,this.noiseTex=e._texCache.noiseTex,this.cloudTex=e._texCache.cloudTex,this._buildMeteorGroup(),this._buildStormClouds(),this._buildWindSystem(),this._buildGroundImpactSystem(),this._buildOverheatSystem(),this._buildExplosionSystem(),this._buildEmbersAndDebris(),this._buildPostBlastHeatSteam(),this._buildDynamicLights(),this.config.quality&&this.config.quality!==`high`&&this.setQuality(this.config.quality),this.applyConfig(),this.setTime(0)}_mulberry32(e){let t=e>>>0;return function(){t|=0,t=t+0x6d2b79f5|0;let e=Math.imul(t^t>>>15,1|t);return(((e=e+Math.imul(e^e>>>7,61|e)^e)^e>>>14)>>>0)/4294967296}}_smoothstep(e,t,n){let r=Math.max(0,Math.min(1,(n-e)/(t-e)));return r*r*(3-2*r)}_clamp(e,t,n){return Math.max(t,Math.min(n,e))}_lerp(e,t,n){return e+(t-e)*n}_hash2Tile(e,t,n,r){let i=(e%n+n)%n,a=(t%n+n)%n,o=Math.sin(i*127.1+a*311.7+r*74.7)*43758.5453123;return o-Math.floor(o)}_tileNoise2(e,t,n,r){let i=e*n,a=t*n,o=Math.floor(i),s=Math.floor(a),c=i-o,l=a-s,u=c*c*(3-2*c),d=l*l*(3-2*l),f=this._hash2Tile(o,s,n,r),p=this._hash2Tile(o+1,s,n,r),m=this._hash2Tile(o,s+1,n,r),h=this._hash2Tile(o+1,s+1,n,r);return this._lerp(this._lerp(f,p,u),this._lerp(m,h,u),d)}_tileFbm(e,t,n,r,i=4){let a=0,o=.5,s=n;for(let n=0;n<i;n++)a+=o*this._tileNoise2(e,t,s,r+n*13.7),s*=2,o*=.5;return a}_createTileableNoiseTexture(e,n=!0){let r=new Uint8Array(e*e*4);for(let t=0;t<e;t++){let n=t/e;for(let i=0;i<e;i++){let a=i/e,o=this._tileFbm(a,n,4,1.3,4),s=1-Math.abs(this._tileFbm(a,n,5,7.9,3)*2-1),c=this._tileFbm(a,n,12,19.4,3),l=this._tileFbm(a*2,n*.5,6,31.1,3),u=(t*e+i)*4;r[u]=Math.min(255,Math.max(0,Math.round(o*255))),r[u+1]=Math.min(255,Math.max(0,Math.round(s**3.4*255))),r[u+2]=Math.min(255,Math.max(0,Math.round(c*255))),r[u+3]=Math.min(255,Math.max(0,Math.round(l*255)))}}let i=new t.DataTexture(r,e,e,t.RGBAFormat);return i.wrapS=t.RepeatWrapping,i.wrapT=t.RepeatWrapping,i.magFilter=t.LinearFilter,i.minFilter=t.LinearFilter,i.needsUpdate=!0,n&&this._disposables.push(i),i}_createCumulonimbusTexture(e=192,n=!0){let r=new Float32Array(e*e),i=new Float32Array(e*e),a=[{x:0,y:-.08,r:.48},{x:.02,y:.34,r:.34},{x:-.24,y:.18,r:.3},{x:.26,y:.14,r:.31},{x:-.44,y:-.1,r:.3},{x:.46,y:-.12,r:.3},{x:-.16,y:.42,r:.22},{x:.18,y:.38,r:.23},{x:-.58,y:-.24,r:.22},{x:.58,y:-.22,r:.22},{x:0,y:-.32,r:.42}];for(let t=0;t<e;t++){let n=t/(e-1)*2-1;for(let o=0;o<e;o++){let s=o/(e-1)*2-1,c=0;for(let e=0;e<a.length;e++){let t=a[e],r=Math.hypot((s-t.x)/t.r,(n-t.y)/t.r);if(r<1){let e=1-r*r;c+=e*e*e}}let l=1-Math.exp(-c*1.95),u=s*.5+.5,d=n*.5+.5,f=this._tileFbm(u,d,5,307,4),p=this._tileFbm(u+.31,d+.17,11,613,3),m=this._tileFbm(u+.67,d+.43,23,919,2),h=1-Math.abs(f*2-1),g=1-Math.abs(p*2-1),_=1-Math.abs(m*2-1),v=h*.5+g*.32+_*.18,y=l*1.18+(v-.52)*.56-Math.max(0,Math.hypot(s,n)-.72)*1.45,b=this._smoothstep(.04,.24,y),x=this._clamp(l*.62+h*.28+g*.18+_*.1,0,1)*b;r[t*e+o]=x,i[t*e+o]=b}}let o=new Float32Array(e*e);for(let t=0;t<2;t++){let n=t===0?r:o,i=t===0?o:r;for(let t=0;t<e;t++){let r=Math.max(0,t-1),a=Math.min(e-1,t+1);for(let o=0;o<e;o++){let s=Math.max(0,o-1),c=Math.min(e-1,o+1);i[t*e+o]=(n[r*e+s]+n[r*e+o]*2+n[r*e+c]+n[t*e+s]*2+n[t*e+o]*4+n[t*e+c]*2+n[a*e+s]+n[a*e+o]*2+n[a*e+c])/16}}}let s=new Uint8Array(e*e*4);for(let t=0;t<e;t++){let n=Math.max(0,t-1),a=Math.min(e-1,t+1);for(let o=0;o<e;o++){let c=Math.max(0,o-1),l=Math.min(e-1,o+1),u=r[t*e+c],d=r[t*e+l],f=r[n*e+o],p=r[a*e+o],m=(u-d)*3.6,h=(f-p)*3.6,g=Math.hypot(m,h,1)||1,_=(t*e+o)*4;s[_]=Math.round(r[t*e+o]*255),s[_+1]=Math.round((m/g*.5+.5)*255),s[_+2]=Math.round((h/g*.5+.5)*255),s[_+3]=Math.round(i[t*e+o]*255)}}let c=new t.DataTexture(s,e,e,t.RGBAFormat);return c.wrapS=c.wrapT=t.ClampToEdgeWrapping,c.minFilter=t.LinearMipmapLinearFilter,c.magFilter=t.LinearFilter,c.generateMipmaps=!0,c.needsUpdate=!0,n&&this._disposables.push(c),c}_hash3(e,t,n){let r=Math.sin(e*127.1+t*311.7+n*74.7)*43758.5453123;return r-Math.floor(r)}_noise3(e,t,n){let r=Math.floor(e),i=Math.floor(t),a=Math.floor(n),o=e-r,s=t-i,c=n-a,l=o*o*(3-2*o),u=s*s*(3-2*s),d=c*c*(3-2*c),f=this._hash3(r,i,a),p=this._hash3(r+1,i,a),m=this._hash3(r,i+1,a),h=this._hash3(r+1,i+1,a),g=this._hash3(r,i,a+1),_=this._hash3(r+1,i,a+1),v=this._hash3(r,i+1,a+1),y=this._hash3(r+1,i+1,a+1);return this._lerp(this._lerp(this._lerp(f,p,l),this._lerp(m,h,l),u),this._lerp(this._lerp(g,_,l),this._lerp(v,y,l),u),d)}_fbm3(e,t,n,r=3){let i=0,a=.5,o=1;for(let s=0;s<r;s++)i+=a*this._noise3(e*o,t*o,n*o),o*=2.03,a*=.5;return i}_createSeamlessRockGeo(e,n,r,i,a,o=0){let s=new t.SphereGeometry(e,n,r),c=s.attributes.position,l=new t.Vector3;for(let t=0;t<c.count;t++){l.fromBufferAttribute(c,t).normalize();let n=this._fbm3(l.x*2.5+a,l.y*2.5,l.z*2.5,3),r=1-Math.abs(n*2-1),s=this._noise3(l.x*4.2-a,l.y*4.2,l.z*4.2)**3,u=o>0?Math.max(0,l.y-.05):0,d=r**1.6,f=u*o*(.35+.85*d),p=o>0&&l.y<-.1?.4:1,m=1+((n-.5)*i+(r-.5)*i*.55-s*i*.42)*p+f;c.setXYZ(t,l.x*e*m,l.y*e*m,l.z*e*m)}return c.needsUpdate=!0,s.computeVertexNormals(),this._disposables.push(s),s}_buildMeteorGroup(){this.meteorGroup=new t.Group,this.root.add(this.meteorGroup);let e=this._createSeamlessRockGeo(11.1,34,24,.32,3.7,.46);e.scale(1.12,.96,1.12),this.meteorRockMat=new t.ShaderMaterial({uniforms:{uNoiseTex:{value:this.noiseTex},uTime:{value:0},uOverheat:{value:0},uEntryHeat:{value:1},uImpactBounce:{value:0},uCoreColor:{value:new t.Color(this.config.coreColor)},uMidColor:{value:new t.Color(this.config.midColor)},uDeepColor:{value:new t.Color(this.config.deepColor)},uMagmaColor:{value:new t.Color(this.config.magmaColor)}},vertexShader:`
        varying vec3 vNormalL;
        varying vec3 vNormalW;
        varying vec3 vPosL;
        varying vec3 vWorldPos;
        void main() {
          vPosL = position;
          vNormalL = normalize(normal);
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vNormalW = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,fragmentShader:`
        uniform sampler2D uNoiseTex;
        uniform float uTime;
        uniform float uOverheat;
        uniform float uEntryHeat;
        uniform float uImpactBounce;
        uniform vec3 uCoreColor;
        uniform vec3 uMidColor;
        uniform vec3 uDeepColor;
        uniform vec3 uMagmaColor;
        varying vec3 vNormalL;
        varying vec3 vNormalW;
        varying vec3 vPosL;
        varying vec3 vWorldPos;

        vec4 sampleTriplanar(vec3 p, vec3 n) {
          vec3 w = pow(max(abs(n), vec3(0.0001)), vec3(4.0));
          w /= max(w.x + w.y + w.z, 0.0001);
          return texture2D(uNoiseTex, p.yz) * w.x
               + texture2D(uNoiseTex, p.xz) * w.y
               + texture2D(uNoiseTex, p.xy) * w.z;
        }

        void main() {
          vec3 N = normalize(vNormalW);
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 dir = normalize(vPosL);

          vec4 t1 = sampleTriplanar(vPosL * 0.068, vNormalL);
          vec4 t2 = sampleTriplanar(vPosL * 0.132 + vec3(0.17, 0.31, 0.09), vNormalL);

          // Razor-sharp magma fissures leaving large sculpted dark obsidian armor plates!
          float vein = max(t1.g, t2.g * 0.80);
          float crackHalo = smoothstep(0.54 - uOverheat * 0.07, 0.72, vein);
          float crackCore = smoothstep(0.73 - uOverheat * 0.05, 0.89, vein);
          float belly = smoothstep(-0.02, -0.80, dir.y) * uEntryHeat;

          // Pitch-dark volcanic charcoal-obsidian crown with vertical scorch striations
          vec3 keyLight = normalize(vec3(0.35, -0.85, 0.45));
          float ndl = dot(N, keyLight) * 0.5 + 0.5;
          float toonLight = smoothstep(0.36, 0.46, ndl) * 0.55 + smoothstep(0.72, 0.80, ndl) * 0.45;

          float crownMask = smoothstep(-0.08, 0.30, dir.y);
          float stria = texture2D(uNoiseTex, vec2(atan(dir.z, dir.x) * 1.4, dir.y * 1.6)).a;
          vec3 obsidian = vec3(0.018, 0.012, 0.024) * (0.55 + 0.65 * t1.r + 0.25 * stria);
          vec3 warmRock = vec3(0.13, 0.042, 0.040) * toonLight;
          vec3 col = mix(obsidian, warmRock, (0.36 - crownMask * 0.26) * (1.0 - uOverheat * 0.82));

          // Incandescent entry belly
          vec3 bellyCol = mix(uDeepColor, uMidColor, smoothstep(0.1, 0.62, belly));
          bellyCol = mix(bellyCol, uCoreColor, smoothstep(0.70, 0.95, belly));
          col = mix(col, bellyCol * 1.06, belly * 0.84 * (1.0 - uOverheat));

          // 6.25s Impact ground-flash reflection lighting up the meteor's lower hemisphere
          float underBounce = smoothstep(0.20, -0.78, N.y) * uImpactBounce;
          col += mix(uMidColor * 1.15, uCoreColor * 1.1, underBounce * 0.55) * underBounce * (0.65 + 0.45 * t1.r);

          // Act 4: Sculpted pitch-black obsidian armor split by razor-sharp crimson & white-gold fissures!
          float pulse = 0.86 + 0.14 * sin(uTime * 11.0 + t1.r * 5.0);
          vec3 bloodRed = vec3(0.95, 0.04, 0.02);
          col = mix(col, bloodRed * 1.35 * pulse, crackHalo * (0.10 + 0.86 * uOverheat));
          vec3 moltenCore = mix(uMagmaColor * 1.48, uCoreColor * 1.46, uOverheat * 0.94);
          col = mix(col, moltenCore * pulse, crackCore * (0.14 + 0.86 * uOverheat));

          // Subtle fiery under-rim on dark crown
          float fresnel = pow(max(1.0 - clamp(dot(N, V), 0.0, 1.0), 0.0001), 3.0);
          vec3 rimCol = mix(uMidColor * 0.65, vec3(1.0, 0.16, 0.05), uOverheat);
          col += rimCol * fresnel * (0.48 + 0.98 * uOverheat);

          gl_FragColor = vec4(col, 1.0);
        }
      `,side:t.FrontSide}),this.meteorRockMesh=new t.Mesh(e,this.meteorRockMat),this.meteorGroup.add(this.meteorRockMesh),this._disposables.push(this.meteorRockMat),this.flameShells=[],[{rBase:14,rFlare:16.6,heightMul:1.1,yOff:-.85,speed:.72,alphaMul:.99,add:!1},{rBase:14.6,rFlare:17.6,heightMul:1.15,yOff:-.55,speed:1.05,alphaMul:.46,add:!0}].forEach((e,n)=>{let r=[];for(let n=0;n<=20;n++){let i=n/20,a=-Math.PI*.5+Math.PI*.52*i,o=e.rBase+i**2.2*(e.rFlare-e.rBase),s=Math.max(0,Math.cos(a))*o*1.14,c=Math.sin(a)*e.rBase*e.heightMul+i**2.3*3.1+e.yOff;r.push(new t.Vector2(s,c))}let i=new t.LatheGeometry(r,44);i.computeVertexNormals();let a=new t.ShaderMaterial({uniforms:{uNoiseTex:{value:this.noiseTex},uTime:{value:0},uOpacity:{value:1},uFlameInt:{value:1.25},uGlow:{value:1},uSeed:{value:n*.37},uSpeed:{value:e.speed},uCoreColor:{value:new t.Color(this.config.coreColor)},uMidColor:{value:new t.Color(this.config.midColor)},uDeepColor:{value:new t.Color(this.config.deepColor)}},vertexShader:`
          uniform float uTime;
          uniform float uSeed;
          uniform float uFlameInt;
          varying vec2 vUv;
          void main() {
            vUv = uv;
            vec3 p = position;
            float ang = atan(p.z, p.x);
            float wave = sin(ang * 9.0 + uSeed * 15.0 + uTime * 4.2 - uv.y * 6.0) * 0.65
                       + cos(ang * 17.0 - uTime * 5.8 - uv.y * 8.0) * 0.34;
            float flare = smoothstep(0.24, 0.96, uv.y) * (0.45 + 0.55 * uFlameInt);
            p += normal * wave * flare;
            p.y += wave * 1.35 * smoothstep(0.32, 1.0, uv.y);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `,fragmentShader:`
          uniform sampler2D uNoiseTex;
          uniform float uTime;
          uniform float uOpacity;
          uniform float uFlameInt;
          uniform float uGlow;
          uniform float uSeed;
          uniform float uSpeed;
          uniform vec3 uCoreColor;
          uniform vec3 uMidColor;
          uniform vec3 uDeepColor;
          varying vec2 vUv;
          void main() {
            vec2 uv1 = vec2(vUv.x * 5.0 + uSeed, vUv.y * 1.25 - uTime * uSpeed);
            vec4 warp = texture2D(uNoiseTex, uv1);
            vec2 uv2 = vec2(vUv.x * 9.0 + (warp.r - 0.5) * 0.42, vUv.y * 1.7 - uTime * (uSpeed * 1.45));
            vec4 tongues = texture2D(uNoiseTex, uv2);
            vec4 tendrils = texture2D(uNoiseTex, vec2(vUv.x * 14.0 - warp.g * 0.32, vUv.y * 2.2 - uTime * (uSpeed * 1.8)));

            // Solid unbroken stagnation bottom belly (eliminates lower-left dark geometric hole!)
            float bellySolid = smoothstep(0.50, 0.02, vUv.y) * 0.72;
            // Vivid bright golden-yellow upward anime flame ribbons streaming up through orange-red!
            float goldRibbon = smoothstep(0.28, 0.72, tendrils.a) * (1.0 - vUv.y * 0.62) * 0.58;
            float heat = (1.0 - vUv.y) * 0.86 + tongues.r * 0.56 + goldRibbon + bellySolid - 0.36;
            float alphaMask = smoothstep(0.22, 0.30, heat) * smoothstep(1.0, 0.45, vUv.y);
            if (alphaMask < 0.04) discard;

            // High-contrast 5-stop painterly anime fire: deep crimson -> vivid orange -> bright golden-yellow -> white-hot base!
            float b1 = smoothstep(0.24, 0.32, heat);
            float b2 = smoothstep(0.42, 0.52, heat);
            float b3 = smoothstep(0.60, 0.72, heat);
            float b4 = smoothstep(0.84, 0.96, heat);

            vec3 darkSootRed = vec3(0.22, 0.015, 0.02);
            vec3 brightGold = vec3(1.0, 0.82, 0.26);
            vec3 col = mix(darkSootRed, uDeepColor * 1.26, b1);
            col = mix(col, uMidColor * 1.34, b2);
            col = mix(col, brightGold * 1.26, b3);
            col = mix(col, uCoreColor * (1.10 + 0.14 * uGlow), b4);

            float alpha = alphaMask * ${e.alphaMul.toFixed(2)} * uOpacity * clamp(uFlameInt, 0.5, 1.4);
            gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.98));
          }
        `,transparent:!0,depthWrite:!1,blending:e.add?t.AdditiveBlending:t.NormalBlending,side:t.FrontSide}),o=new t.Mesh(i,a);this.meteorGroup.add(o),this.flameShells.push({mesh:o,mat:a}),this._disposables.push(i,a)});let n=this._mulberry32(4409);this.smokePuffCount=40;let r=new t.SphereGeometry(1,10,8);this.smokeCrownMat=new t.ShaderMaterial({uniforms:{uNoiseTex:{value:this.noiseTex},uTime:{value:0},uDissolve:{value:0},uCloudColor:{value:new t.Color(this.config.cloudColor)},uMidColor:{value:new t.Color(this.config.midColor)},uDeepColor:{value:new t.Color(this.config.deepColor)}},vertexShader:`
        uniform float uTime;
        attribute float aLife;
        attribute float aSeed;
        varying vec3 vPosL;
        varying vec3 vNormalL;
        varying vec3 vNormalW;
        varying vec3 vWorldPos;
        varying float vLife;
        varying float vSeed;

        void main() {
          vLife = aLife;
          vSeed = aSeed;
          vec3 nrm = normalize(normal);
          // Smooth multi-frequency 3D organic churning displacement (eliminates smooth sphere & low-poly look!)
          float t = uTime * 1.35 + aSeed * 12.0;
          float b1 = sin(position.x * 3.2 + t) * cos(position.y * 3.4 - t * 0.85) * sin(position.z * 3.1 + t * 0.7);
          float b2 = sin(position.x * 6.5 - t * 1.4 + position.z * 5.2) * cos(position.y * 6.0 + t);
          vec3 displaced = position + nrm * (b1 * 0.24 + b2 * 0.09);

          vPosL = displaced;
          vNormalL = normalize(nrm + vec3(b2 * 0.28, b1 * 0.22, -b2 * 0.28));
          vec4 wp = modelMatrix * instanceMatrix * vec4(displaced, 1.0);
          vWorldPos = wp.xyz;
          vNormalW = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * vNormalL);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,fragmentShader:`
        uniform sampler2D uNoiseTex;
        uniform float uTime;
        uniform float uDissolve;
        uniform vec3 uCloudColor;
        uniform vec3 uMidColor;
        uniform vec3 uDeepColor;
        varying vec3 vPosL;
        varying vec3 vNormalL;
        varying vec3 vNormalW;
        varying vec3 vWorldPos;
        varying float vLife;
        varying float vSeed;

        float triNoise(vec3 p, vec3 n) {
          vec3 w = pow(max(abs(n), vec3(0.0001)), vec3(4.0));
          w /= max(w.x + w.y + w.z, 0.0001);
          return texture2D(uNoiseTex, p.yz).r * w.x
               + texture2D(uNoiseTex, p.xz).r * w.y
               + texture2D(uNoiseTex, p.xy).r * w.z;
        }

        void main() {
          vec3 N = normalize(vNormalW);
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 scroll = vec3(vSeed * 0.37, -uTime * 0.42, vSeed * 0.23);

          // 3-octave triplanar FBM for rich fluffy billowing smoke texture
          float n1 = triNoise(vPosL * 0.85 + scroll, vNormalL);
          float n2 = triNoise(vPosL * 1.85 + scroll * 1.4 + vec3(0.31, 0.17, 0.43), vNormalL);
          float n3 = triNoise(vPosL * 3.60 - scroll * 0.9, vNormalL);
          float fbm = n1 * 0.54 + n2 * 0.30 + n3 * 0.16;

          // Fluffy wispy rim breakup + smooth life-based texture dissolve
          float ndv = max(dot(N, V), 0.0);
          float rimBreak = smoothstep(0.06, 0.42, ndv + (fbm - 0.45) * 0.65);
          float lifeErode = smoothstep(0.50, 1.0, vLife) * 0.95 + uDissolve * 1.1;
          if (fbm * rimBreak - lifeErode < 0.05) discard;

          // Multi-tone painterly volcanic smoke shading with billowing crevices & fiery under-bounce
          float billowShade = smoothstep(0.24, 0.78, N.y * 0.45 + fbm * 0.75);
          float crevice = smoothstep(0.55, 0.18, fbm);
          float underLit = smoothstep(0.35, -0.75, N.y) * (1.0 - smoothstep(0.0, 0.68, vLife));

          vec3 sootCore = vec3(0.025, 0.022, 0.036);
          vec3 sootMid  = vec3(0.095, 0.088, 0.125);
          vec3 sootRim  = vec3(0.20, 0.19, 0.25);
          vec3 col = mix(sootCore, sootMid, billowShade);
          col = mix(col, sootRim, pow(max(1.0 - ndv, 0.0001), 2.5) * 0.45 * (0.5 + 0.5 * fbm));
          col *= (1.0 - crevice * 0.42);
          // Warm fiery glow illuminating the lower smoke billows from the meteor below
          col += mix(uDeepColor * 0.95, uMidColor * 1.25, underLit * fbm) * underLit * (0.55 + 0.65 * n2);

          gl_FragColor = vec4(col, 1.0);
        }
      `,transparent:!1,depthWrite:!0,side:t.FrontSide}),this.smokeLifeAttr=new t.InstancedBufferAttribute(new Float32Array(this.smokePuffCount),1),this.smokeSeedAttr=new t.InstancedBufferAttribute(new Float32Array(this.smokePuffCount),1),r.setAttribute(`aLife`,this.smokeLifeAttr),r.setAttribute(`aSeed`,this.smokeSeedAttr),this.smokeCrownMesh=new t.InstancedMesh(r,this.smokeCrownMat,this.smokePuffCount),this.smokeCrownMesh.frustumCulled=!1,this.meteorGroup.add(this.smokeCrownMesh),this._disposables.push(r,this.smokeCrownMat),this.smokePuffData=[];let i=this.smokeCrownMesh.count;for(let e=0;e<i;e++){let t=n();this.smokeSeedAttr.array[e]=t;let r=e*2.399963%(Math.PI*2),i=Math.sqrt(e%9/8);this.smokePuffData.push({angle:r,phase:e/this.smokePuffCount,rStart:.8+i*8.6,rSpread:2.8+n()*3.6,height:24+n()*12,size:5.2+n()*3,wobbleAmp:.55+n()*.85,seed:t})}this.smokeSeedAttr.needsUpdate=!0;let a=new t.SphereGeometry(19.5,28,20);this.meteorHaloMat=new t.ShaderMaterial({uniforms:{uOpacity:{value:.32},uGlow:{value:1},uMidColor:{value:new t.Color(this.config.midColor)},uCoreColor:{value:new t.Color(this.config.coreColor)}},vertexShader:`
        varying vec3 vNormalW;
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vNormalW = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,fragmentShader:`
        uniform float uOpacity;
        uniform float uGlow;
        uniform vec3 uMidColor;
        uniform vec3 uCoreColor;
        varying vec3 vNormalW;
        varying vec3 vWorldPos;
        void main() {
          vec3 N = normalize(vNormalW);
          vec3 V = normalize(cameraPosition - vWorldPos);
          float ndv = max(dot(N, V), 0.0);
          float soft = pow(max(ndv, 0.0001), 4.8);
          vec3 col = mix(uMidColor, uCoreColor, pow(max(ndv, 0.0001), 3.0) * 0.45);
          gl_FragColor = vec4(col, soft * uOpacity * 0.34 * uGlow);
        }
      `,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.FrontSide}),this.meteorHaloMesh=new t.Mesh(a,this.meteorHaloMat),this.meteorGroup.add(this.meteorHaloMesh),this._disposables.push(a,this.meteorHaloMat)}_buildStormClouds(){let e=this._mulberry32(4607);this.cloudCount=168;let n=new t.PlaneGeometry(1,1),r=new Float32Array(this.cloudCount);for(let e=0;e<this.cloudCount;e++)r[e]=e%2==0?1:-1;this.cloudFlipAttr=new t.InstancedBufferAttribute(r,1),n.setAttribute(`aFlip`,this.cloudFlipAttr),this._disposables.push(n),this.cloudMat=new t.ShaderMaterial({uniforms:{uOrigin:{value:new t.Vector3},uCloudTex:{value:this.cloudTex},uNoiseTex:{value:this.noiseTex},uTime:{value:0},uMeteorPos:{value:new t.Vector3(0,26,0)},uMeteorGlow:{value:0},uPreHeat:{value:0},uOverheat:{value:0},uOpacity:{value:1},uCloudColor:{value:new t.Color(this.config.cloudColor)},uMidColor:{value:new t.Color(this.config.midColor)}},vertexShader:`
        attribute float aFlip;
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying vec3 vCamRight;
        varying vec3 vCamUp;
        varying vec3 vCamFwd;
        void main() {
          vUv = vec2(aFlip > 0.0 ? uv.x : (1.0 - uv.x), uv.y);
          // Extract instance world center & scale from instanceMatrix
          vec3 center = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          float sx = length(vec3(instanceMatrix[0][0], instanceMatrix[0][1], instanceMatrix[0][2]));
          float sy = length(vec3(instanceMatrix[1][0], instanceMatrix[1][1], instanceMatrix[1][2]));

          // True camera-facing billboarding right in vertex shader (zero JS per-frame lookAt cost!)
          vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
          vec3 camUp    = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
          vec3 camFwd   = normalize(cameraPosition - center);

          vec3 wp = center + camRight * (position.x * sx) + camUp * (position.y * sy);
          vWorldPos = wp;
          vCamRight = camRight;
          vCamUp    = camUp;
          vCamFwd   = camFwd;
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,fragmentShader:`
        uniform vec3 uOrigin;
        uniform sampler2D uCloudTex;
        uniform sampler2D uNoiseTex;
        uniform float uTime;
        uniform vec3 uMeteorPos;
        uniform float uMeteorGlow;
        uniform float uPreHeat;
        uniform float uOverheat;
        uniform float uOpacity;
        uniform vec3 uCloudColor;
        uniform vec3 uMidColor;
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying vec3 vCamRight;
        varying vec3 vCamUp;
        varying vec3 vCamFwd;

        void main() {
          // Subtle slow billowing UV drift on fine detail while preserving crisp cauliflower silhouette
          vec4 cTex = texture2D(uCloudTex, vUv);
          float micro = texture2D(uNoiseTex, vUv * 2.8 + vec2(uTime * 0.015, -uTime * 0.012)).r;

          // Crisp scalloped photographic cumulonimbus alpha + dissolve on fade-in/out (solid opaque cotton core!)
          float dissolveCut = (1.0 - uOpacity) * 0.88;
          float alphaMask = smoothstep(0.10 + dissolveCut, 0.36 + dissolveCut, cTex.a + (micro - 0.5) * 0.16);
          if (alphaMask < 0.42) discard;

          // Reconstruct rich 3D cauliflower puff normal from baked height-gradient normal map!
          vec2 nXY = cTex.gb * 2.0 - 1.0;
          float nZ = sqrt(max(1.0 - dot(nXY, nXY), 0.05));
          vec3 N = normalize(vCamRight * nXY.x + vCamUp * nXY.y + vCamFwd * nZ);
          float height = cTex.r;

          // Velvety photographic cumulonimbus lighting (multi-scattering softness + crisp bright sunlit cotton crests!)
          vec3 sunDir = normalize(vec3(-0.22, 0.90, 0.30));
          float ndlSun = dot(N, sunDir) * 0.5 + 0.5;
          // Combine baked cauliflower height + directional puff normal + vertical gradient for authentic '入道雲' depth!
          float lightVal = clamp(ndlSun * 0.62 + height * 0.34 + vUv.y * 0.24 + (micro - 0.5) * 0.14 - 0.12, 0.0, 1.0);
          float softMid   = smoothstep(0.14, 0.66, lightVal);
          float crispTop  = smoothstep(0.52, 0.90, lightVal);

          // Preserve original storm-cloud colors untouched!
          vec3 deepBelly = uCloudColor * 0.46 + vec3(0.04, 0.045, 0.12);
          vec3 midCloud  = mix(uCloudColor * 1.15, vec3(0.64, 0.68, 0.82), 0.58);
          vec3 brightTop = vec3(0.95, 0.96, 1.00);

          vec3 base = mix(deepBelly, midCloud, softMid);
          base = mix(base, brightTop, crispTop * 0.92);

          // Photographic backlit silver-lining right along the crisp scalloped cauliflower edge!
          float outerRim = smoothstep(0.68, 0.16, cTex.a) * smoothstep(0.25, 0.85, vUv.y + ndlSun * 0.35);
          base += brightTop * outerRim * 0.28;

          // Pre-entry ominous red glow at storm eye
          float eyeDist = length((vWorldPos - uOrigin).xz);
          float eyeGlow = smoothstep(26.0, 4.0, eyeDist) * uPreHeat;
          base += vec3(0.92, 0.24, 0.08) * eyeGlow * (0.35 + 0.65 * (1.0 - softMid));

          // Meteor fiery bounce light illuminating inner cauliflower puffs
          vec3 toMeteor = uMeteorPos - vWorldPos;
          float dist = length(toMeteor);
          vec3 L = toMeteor / max(dist, 0.001);
          float ndlFire = dot(N, L) * 0.5 + 0.5;
          float fireWrap = smoothstep(0.22, 0.86, ndlFire + (height - 0.4) * 0.35);
          float atten = 1.0 / (1.0 + dist * dist * 0.00042);

          vec3 scatterCol = mix(uMidColor * 0.98, vec3(1.0, 0.88, 0.70), 0.42);
          scatterCol = mix(scatterCol, vec3(0.78, 0.16, 0.10), uOverheat * 0.78);
          vec3 fireLight = scatterCol * (fireWrap + outerRim * 0.45) * atten * uMeteorGlow;

          vec3 finalCol = mix(base, base * vec3(0.45, 0.38, 0.48), uOverheat * 0.65) + fireLight;
          gl_FragColor = vec4(finalCol, 1.0);
        }
      `,transparent:!1,depthWrite:!0,side:t.FrontSide}),this.cloudMesh=new t.InstancedMesh(n,this.cloudMat,this.cloudCount),this.cloudMesh.frustumCulled=!1,this._cloudX=new Float32Array(this.cloudCount),this._cloudY=new Float32Array(this.cloudCount),this._cloudZ=new Float32Array(this.cloudCount),this._cloudSX=new Float32Array(this.cloudCount),this._cloudSY=new Float32Array(this.cloudCount),this._cloudBaseFlip=new Float32Array(this.cloudCount),this._cloudDistSq=new Float32Array(this.cloudCount),this._cloudOrder=new Int16Array(this.cloudCount);for(let e=0;e<this.cloudCount;e++)this._cloudBaseFlip[e]=e%2==0?1:-1,this._cloudOrder[e]=e;this._camPos=new t.Vector3(0,10,36),this.cloudMesh.onBeforeRender=(e,t,n)=>{n.getWorldPosition(this._camPos)},this.root.add(this.cloudMesh),this._disposables.push(this.cloudMat);let i=[[],[],[]];for(let t=0;t<this.cloudCount;t++){let n=t<72?0:t<132?1:2,r=n===0?t:n===1?t-72:t-132,a=n===0?72:n===1?60:36,o=n===2?.24:.12,s=r/a*Math.PI*2+(e()-.5)*o,c=n===0?32+e()*14:n===1?42+e()*16:36+e()*20,l=n===0?6+e()*12:n===1?20+e()*16:28+e()*20,u=n===0?27+e()*10:n===1?37+e()*14:34+e()*18,d=n===0?43+(e()-.5)*11:n===1?57+(e()-.5)*13:21+e()*15;i[n].push({angle:s,startR:c,gatheredR:l,partedR:u,yBase:d,sx:n===2?17.5+e()*12:21+e()*11.5,sy:n===2?12+e()*8:18+e()*10.5,sz:1,spin:.06*(n%2==0?1:-1),phase:e()*Math.PI*2,tier:n})}this.cloudData=[];let a=e=>{let t=[];for(let n=0;n<2;n++)for(let r=n;r<e;r+=2)t.push(r);return t},o=i.map(e=>a(e.length)),s=[0,0,0];for(;this.cloudData.length<this.cloudCount;)for(let e=0;e<3;e++)s[e]<o[e].length&&this.cloudData.push(i[e][o[e][s[e]++]])}_buildWindSystem(){this.windGroup=new t.Group,this.root.add(this.windGroup),this.machArcs=[];let e=[{r:14.3,y:-5.4,tube:.88,arcLen:Math.PI*2,tiltX:.1,tiltZ:0,baseY:0,speed:1.4},{r:14.9,y:-2,tube:1.02,arcLen:Math.PI*2,tiltX:.12,tiltZ:0,baseY:1.57,speed:-1.2},{r:15.3,y:1.4,tube:.92,arcLen:Math.PI*2,tiltX:.1,tiltZ:0,baseY:3.14,speed:1.6},{r:15.5,y:4.4,tube:.76,arcLen:Math.PI*2,tiltX:.08,tiltZ:0,baseY:4.71,speed:-1.3}];this.machArcMat=new t.ShaderMaterial({uniforms:{uNoiseTex:{value:this.noiseTex},uTime:{value:0},uOpacity:{value:1},uWindColor:{value:new t.Color(this.config.windColor)}},vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        uniform sampler2D uNoiseTex;
        uniform float uTime;
        uniform float uOpacity;
        uniform vec3 uWindColor;
        varying vec2 vUv;
        void main() {
          float n1 = texture2D(uNoiseTex, vec2(vUv.x * 3.2 - uTime * 0.85, vUv.y * 1.4)).r;
          float n2 = texture2D(uNoiseTex, vec2(vUv.x * 6.5 - uTime * 1.2, vUv.y * 2.0)).a;
          float lenFade = 0.55 + 0.45 * sin(vUv.x * 12.5663706 + uTime * 1.4);
          float core = pow(max(1.0 - abs(vUv.y - 0.5) * 2.0, 0.0001), 1.45);
          float wisp = smoothstep(0.18, 0.74, n1 * 0.65 + n2 * 0.35 + core * 0.42);
          float a = lenFade * core * wisp * uOpacity;
          if (a < 0.015) discard;
          vec3 col = mix(vec3(1.0, 0.90, 0.78), uWindColor, smoothstep(0.2, 0.8, core));
          gl_FragColor = vec4(col, a * 0.68);
        }
      `,transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.DoubleSide}),this._disposables.push(this.machArcMat),e.forEach((e,n)=>{let r=new t.BufferGeometry,i=[],a=[],o=[];for(let t=0;t<=44;t++){let r=t/44,s=r*e.arcLen,c=.78+.22*Math.sin(r*Math.PI*4+n),l=e.tube*c,u=Math.cos(s)*e.r,d=Math.sin(s)*e.r,f=Math.sin(r*Math.PI*4+n*1.57)*.26;if(i.push(u,e.y+f-l,d),i.push(u*1.03,e.y+f+l,d*1.03),a.push(r,0,r,1),t<44){let e=t*2;o.push(e,e+1,e+2,e+1,e+3,e+2)}}r.setAttribute(`position`,new t.Float32BufferAttribute(i,3)),r.setAttribute(`uv`,new t.Float32BufferAttribute(a,2)),r.setIndex(o);let s=new t.Mesh(r,this.machArcMat);s.rotation.set(e.tiltX,e.baseY,e.tiltZ),this.meteorGroup.add(s),this.machArcs.push({mesh:s,spec:e,baseRotY:e.baseY}),this._disposables.push(r)});let n=[];for(let e=0;e<=18;e++){let r=e/18,i=13.8+Math.sin(r*Math.PI*.75)*4.8+r**1.6*5.2;n.push(new t.Vector2(i,-4+r*32))}let r=new t.LatheGeometry(n,48);this.galeFunnelMat=new t.ShaderMaterial({uniforms:{uNoiseTex:{value:this.noiseTex},uTime:{value:0},uOpacity:{value:0},uWindColor:{value:new t.Color(this.config.windColor)}},vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        uniform sampler2D uNoiseTex;
        uniform float uTime;
        uniform float uOpacity;
        uniform vec3 uWindColor;
        varying vec2 vUv;
        void main() {
          vec2 uv1 = vec2(vUv.x * 6.0, vUv.y * 1.8 - uTime * 2.6);
          vec2 uv2 = vec2(vUv.x * 11.0 + 0.31, vUv.y * 2.8 - uTime * 3.8);
          float s1 = texture2D(uNoiseTex, uv1).a;
          float s2 = texture2D(uNoiseTex, uv2).a;
          float streaks = smoothstep(0.46, 0.82, s1 * 0.58 + s2 * 0.42);
          float vFade = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.28, vUv.y);
          float a = streaks * vFade * uOpacity;
          if (a < 0.02) discard;
          gl_FragColor = vec4(uWindColor, a * 0.38);
        }
      `,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.galeFunnelMesh=new t.Mesh(r,this.galeFunnelMat),this.meteorGroup.add(this.galeFunnelMesh),this._disposables.push(r,this.galeFunnelMat);let i=new t.CircleGeometry(48,64);i.rotateX(-Math.PI/2),this.windStreakMat=new t.ShaderMaterial({uniforms:{uNoiseTex:{value:this.noiseTex},uTime:{value:0},uOpacity:{value:0},uWindColor:{value:new t.Color(this.config.windColor)},uMidColor:{value:new t.Color(this.config.midColor)}},vertexShader:`varying vec2 vLocal; void main() { vLocal = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        uniform sampler2D uNoiseTex;
        uniform float uTime;
        uniform float uOpacity;
        uniform vec3 uWindColor;
        uniform vec3 uMidColor;
        varying vec2 vLocal;
        void main() {
          float r = length(vLocal) / 48.0;
          if (r < 0.04 || r > 0.98 || uOpacity < 0.01) discard;
          float swirlAng = -uTime * 1.6 + r * 3.8;
          float cs = cos(swirlAng), sn = sin(swirlAng);
          vec2 rotP = vec2(vLocal.x * cs - vLocal.y * sn, vLocal.x * sn + vLocal.y * cs) * 0.032;

          float n1 = texture2D(uNoiseTex, rotP - vec2(uTime * 0.22, uTime * 0.14)).r;
          float n2 = texture2D(uNoiseTex, rotP * 1.9 + vec2(n1 * 0.25, -uTime * 0.35)).a;
          float wave = sin(r * 22.0 - uTime * 9.5 + n1 * 4.5) * 0.5 + 0.5;
          float gusts = smoothstep(0.45, 0.85, wave * 0.55 + n2 * 0.65);

          float radialFade = smoothstep(0.05, 0.22, r) * smoothstep(0.98, 0.35, r);
          float a = gusts * radialFade * uOpacity * 0.40;
          if (a < 0.01) discard;
          vec3 col = mix(uWindColor, mix(uWindColor, uMidColor, 0.4), smoothstep(0.5, 0.08, r));
          gl_FragColor = vec4(col, a);
        }
      `,transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.FrontSide}),this.windStreakMesh=new t.Mesh(i,this.windStreakMat),this.windStreakMesh.position.y=.65,this.windGroup.add(this.windStreakMesh),this._disposables.push(i,this.windStreakMat)}_buildGroundImpactSystem(){this.groundGroup=new t.Group,this.root.add(this.groundGroup);let e=new t.PlaneGeometry(176,176,60,60);e.rotateX(-Math.PI/2);let n=e.attributes.position,r=typeof this.config.getTerrainHeight==`function`?this.config.getTerrainHeight:null,i=(e,t)=>Math.sin(e*.045+Math.cos(t*.038)*1.4)*Math.cos(t*.048-Math.sin(e*.035)*1.2)*.5+.5;for(let e=0;e<n.count;e++){let t=n.getX(e),a=n.getZ(e),o=0;if(r)o=r(t,a);else{let e=Math.hypot(t,a),n=Math.min(1,Math.max(0,(e-10.5)/11.5)),r=i(t,a),s=i(t*2.15+19.3,a*2.15-11.7),c=i(t*4.6-7.1,a*4.6+23.4),l=r*.58+s*.28+c*.14,u=Math.floor(l*4)/4+(l*4%1)**2.2/4;o=((l*.52+u*.48)*7.8-2.9+Math.sin(t*.22+a*.17)*Math.cos(a*.25-t*.13)*.38)*n-e*e*52e-5}n.setY(e,o+.28)}e.computeVertexNormals(),this.crackMat=new t.ShaderMaterial({uniforms:{uNoiseTex:{value:this.noiseTex},uTime:{value:0},uSpread:{value:0},uIntensity:{value:0},uOverheat:{value:0},uMagmaColor:{value:new t.Color(this.config.magmaColor)},uCoreColor:{value:new t.Color(this.config.coreColor)}},vertexShader:`
        varying vec2 vLocal;
        void main() {
          vLocal = position.xz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        uniform sampler2D uNoiseTex;
        uniform float uTime;
        uniform float uSpread;
        uniform float uIntensity;
        uniform float uOverheat;
        uniform vec3 uMagmaColor;
        uniform vec3 uCoreColor;
        varying vec2 vLocal;

        void main() {
          float dist = length(vLocal);
          float r = dist / 84.0; // massive 84-unit radius (spanning whole canyon!)
          if (r > uSpread + 0.06 || uIntensity <= 0.005) discard;

          float ang = atan(vLocal.y, vLocal.x);

          // Multi-octave jagged domain warp for realistic lightning-like tectonic fracture paths
          vec4 w1 = texture2D(uNoiseTex, vLocal * 0.012 + 0.5);
          vec4 w2 = texture2D(uNoiseTex, vLocal * 0.036 - vec2(0.17, 0.31));
          vec4 w3 = texture2D(uNoiseTex, vLocal * 0.088 + vec2(0.43, 0.11));
          float jag = (w1.r - 0.5) * 0.72 + (w2.r - 0.5) * 0.32 + (w3.b - 0.5) * 0.12;

          // Tier 1: 10 Primary Deep Tectonic Fault Chasms radiating across the entire valley
          float pWave = abs(sin((ang + jag * 0.85) * 5.0));
          float pWidth = (0.145 - r * 0.095) * (0.75 + 0.5 * w2.r);
          float primaryLava = smoothstep(pWidth, pWidth * 0.16, pWave);
          float primaryTrench = smoothstep(pWidth * 2.35, pWidth * 0.65, pWave);

          // Tier 2: 22 Jagged Forking Secondary Branches
          float sWave = abs(sin((ang - jag * 1.35 + r * 1.4) * 11.0 + 0.8));
          float sWidth = (0.078 - r * 0.048) * smoothstep(0.06, 0.22, r);
          float branchLava = smoothstep(sWidth, sWidth * 0.14, sWave) * 0.82;
          float branchTrench = smoothstep(sWidth * 2.2, sWidth * 0.55, sWave) * 0.85;

          // Tier 3: Concentric Seismic Ring-Faults (caldera shatter rings)
          float ringWave = abs(sin((r * 9.5 + jag * 0.85) * 3.14159265));
          float ringMask = smoothstep(0.10, 0.22, r) * smoothstep(0.92, 0.35, r);
          float ringLava = smoothstep(0.10, 0.018, ringWave) * ringMask * 0.78;
          float ringTrench = smoothstep(0.24, 0.06, ringWave) * ringMask * 0.75;

          // Tier 4: Fine High-Detail Shattered Plate Micro-Veins (criss-crossing basalt spiderweb!)
          float microVein = max(w2.g, w3.g * 0.85);
          float webLava = smoothstep(0.64, 0.86, microVein) * smoothstep(0.88, 0.12, r) * 0.72;
          float webTrench = smoothstep(0.48, 0.72, microVein) * smoothstep(0.90, 0.14, r) * 0.68;

          // Central blazing molten impact caldera pit
          float caldera = smoothstep(0.20, 0.06, r);
          float calderaScorch = smoothstep(0.32, 0.10, r);

          float lavaMask = clamp(primaryLava + branchLava + ringLava + webLava + caldera, 0.0, 1.0);
          float trenchMask = clamp(primaryTrench + branchTrench + ringTrench + webTrench + calderaScorch, 0.0, 1.0);

          // Jagged progressive crack propagation front (bright tip as fractures race outward!)
          float jaggedFront = uSpread + (w1.r - 0.5) * 0.10 + (w2.r - 0.5) * 0.04;
          float outerCut = smoothstep(jaggedFront + 0.03, max(0.0, jaggedFront - 0.12), r);
          float alpha = trenchMask * outerCut * clamp(uIntensity, 0.0, 1.0);
          if (alpha < 0.02) discard;

          // Scorched pitch-black shattered basalt trench borders + blazing molten crimson/gold magma interior!
          float pulse = 0.88 + 0.12 * sin(uTime * 6.5 - r * 14.0 + w2.r * 3.0);
          float heat = clamp(lavaMask * (1.26 - r * 0.55 + uOverheat * 0.35), 0.0, 1.0);
          vec3 charredRock = vec3(0.035, 0.018, 0.025);
          vec3 deepCrimson = vec3(0.72, 0.05, 0.02);
          vec3 col = mix(charredRock, deepCrimson, smoothstep(0.08, 0.35, heat));
          col = mix(col, uMagmaColor * 1.48, smoothstep(0.30, 0.65, heat));
          col = mix(col, uCoreColor * 1.45, smoothstep(0.66, 0.94, heat));

          gl_FragColor = vec4(col * pulse, clamp(alpha * 0.96, 0.0, 0.98));
        }
      `,transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.FrontSide}),this.crackMesh=new t.Mesh(e,this.crackMat),this.crackMesh.position.y=0,this.groundGroup.add(this.crackMesh),this._disposables.push(e,this.crackMat);let a=this._mulberry32(3141);this.slabCount=42;let o=this._createSeamlessRockGeo(1.25,8,6,.52,5.2);o.scale(1.15,.62,1.45),this.slabMat=new t.ShaderMaterial({uniforms:{uOrigin:{value:new t.Vector3},uNoiseTex:{value:this.noiseTex},uMagmaGlow:{value:.45},uMagmaColor:{value:new t.Color(this.config.magmaColor)},uMidColor:{value:new t.Color(this.config.midColor)}},vertexShader:`
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vLocalPos;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vLocalPos = position;
          vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vNormalW = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,fragmentShader:`
        uniform vec3 uOrigin;
        uniform sampler2D uNoiseTex;
        uniform float uMagmaGlow;
        uniform vec3 uMagmaColor;
        uniform vec3 uMidColor;
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vLocalPos;
        varying vec3 vWorldPos;
        void main() {
          vec3 N = normalize(vNormalW);
          float n = texture2D(uNoiseTex, vUv * 2.0).r;

          float skyNdl = dot(N, normalize(vec3(0.25, 0.85, 0.4))) * 0.5 + 0.5;
          float toonSky = smoothstep(0.32, 0.58, skyNdl);

          vec3 toCenter = normalize((uOrigin + vec3(0.0, 5.5, 0.0)) - vWorldPos);
          float centerNdl = max(dot(N, toCenter), 0.0);
          float fireRim = smoothstep(0.28, 0.62, centerNdl);

          vec3 rockBase = mix(vec3(0.055, 0.035, 0.045), vec3(0.20, 0.11, 0.09), toonSky) * (0.78 + 0.42 * n);
          vec3 coreBounce = mix(uMidColor, uMagmaColor, 0.35) * fireRim * (0.65 + 0.55 * uMagmaGlow);
          float bottomGlow = smoothstep(0.0, -0.55, vLocalPos.y);

          gl_FragColor = vec4(rockBase + coreBounce + uMagmaColor * bottomGlow * uMagmaGlow * 0.45, 1.0);
        }
      `,side:t.FrontSide}),this.slabMesh=new t.InstancedMesh(o,this.slabMat,this.slabCount),this.slabMesh.frustumCulled=!1,this.groundGroup.add(this.slabMesh),this._disposables.push(this.slabMat),this.slabData=[];let s=this.slabMesh.count;for(let e=0;e<s;e++){let t=e<16?0:e<30?1:2,n=(t===0?e:t===1?e-16:e-30)/(t===0?16:t===1?14:this.slabCount-30)*Math.PI*2+(a()-.5)*.14,r=t===0?10.5+a()*5:t===1?15.5+a()*8:21.5+a()*9,i=t===0?.95+a()*.95:t===1?.65+a()*.75:.35+a()*.55;this.slabData.push({angle:n,baseR:r,tier:t,delay:t*.22+a()*.3,tiltMax:.35+a()*.95,liftMax:(t===0?2.2:1.2)+a()*1.4,yaw:a()*Math.PI*2,sx:i*(.75+a()*.65),sy:i*(.65+a()*.85),sz:i*(.75+a()*.75),blastSpeed:20+a()*20,blastY:8+a()*13,spinX:(a()-.5)*6,spinZ:(a()-.5)*6})}let c=new t.RingGeometry(.35,1,64);c.rotateX(-Math.PI/2),this.contactFlashMat=new t.ShaderMaterial({uniforms:{uNoiseTex:{value:this.noiseTex},uTime:{value:0},uOpacity:{value:0},uDissolve:{value:0},uOrigin:{value:new t.Vector3},uCoreColor:{value:new t.Color(this.config.coreColor)},uMidColor:{value:new t.Color(this.config.midColor)}},vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        uniform sampler2D uNoiseTex;
        uniform float uTime;
        uniform float uOpacity;
        uniform float uDissolve;
        uniform vec3 uCoreColor;
        uniform vec3 uMidColor;
        varying vec2 vUv;
        void main() {
          float d = length(vUv - 0.5) * 2.0;
          float n = texture2D(uNoiseTex, vUv * 3.0 - vec2(uTime * 0.4, 0.0)).r;
          float band = smoothstep(0.35, 0.65, d) * smoothstep(1.0, 0.70, d);
          vec3 col = mix(uMidColor * 1.55, uCoreColor * 1.65, smoothstep(0.85, 0.48, d));
          gl_FragColor = vec4(col, band * (0.68 + 0.5 * n) * uOpacity);
        }
      `,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.contactFlashMesh=new t.Mesh(c,this.contactFlashMat),this.contactFlashMesh.position.y=.55,this.groundGroup.add(this.contactFlashMesh),this._disposables.push(c,this.contactFlashMat),this.dustPuffCount=32;let l=this._createSeamlessRockGeo(1,8,6,.34,17.6);this.impactDustMat=new t.ShaderMaterial({uniforms:{uOrigin:{value:new t.Vector3},uNoiseTex:{value:this.noiseTex},uOpacity:{value:0},uMidColor:{value:new t.Color(this.config.midColor)}},vertexShader:`
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vNormalW = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,fragmentShader:`
        uniform vec3 uOrigin;
        uniform sampler2D uNoiseTex;
        uniform float uOpacity;
        uniform vec3 uMidColor;
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vWorldPos;
        void main() {
          vec3 N = normalize(vNormalW);
          vec3 V = normalize(cameraPosition - vWorldPos);
          float n = texture2D(uNoiseTex, vUv * 2.0).r;
          float top = smoothstep(-0.3, 0.75, N.y + (n - 0.5) * 0.25);
          vec3 dustCol = mix(vec3(0.16, 0.07, 0.06), vec3(0.42, 0.22, 0.16), top);
          float innerGlow = smoothstep(0.0, 0.75, max(dot(N, normalize(uOrigin - vWorldPos)), 0.0)) * 0.85;
          vec3 col = mix(dustCol, uMidColor * 1.28, innerGlow);
          float edge = pow(max(dot(N, V), 0.0001), 1.8) * smoothstep(0.14, 0.72, n + 0.25);
          float a = edge * uOpacity * 0.76;
          if (a < 0.02) discard;
          gl_FragColor = vec4(col, a);
        }
      `,transparent:!0,depthWrite:!1,side:t.FrontSide}),this.impactDustMesh=new t.InstancedMesh(l,this.impactDustMat,this.dustPuffCount),this.impactDustMesh.frustumCulled=!1,this.groundGroup.add(this.impactDustMesh),this._disposables.push(this.impactDustMat),this.dustPuffData=[];let u=this.impactDustMesh.count;for(let e=0;e<u;e++)this.dustPuffData.push({angle:e/this.dustPuffCount*Math.PI*2+(a()-.5)*.2,scale:2.1+a()*2,yOff:.8+a()*1.6,spin:(a()-.5)*2})}_buildOverheatSystem(){this.overheatGroup=new t.Group,this.root.add(this.overheatGroup);let e=new t.SphereGeometry(14,32,22);this.overheatMat=new t.ShaderMaterial({uniforms:{uNoiseTex:{value:this.noiseTex},uTime:{value:0},uCharge:{value:0},uDeepColor:{value:new t.Color(this.config.deepColor)}},vertexShader:`
        uniform float uTime;
        uniform float uCharge;
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          float w = sin(position.x * 2.4 + uTime * 10.0) * cos(position.z * 2.4 - uTime * 9.0);
          vec3 p = position + normal * w * 0.55 * uCharge;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorldPos = wp.xyz;
          vNormalW = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,fragmentShader:`
        uniform sampler2D uNoiseTex;
        uniform float uTime;
        uniform float uCharge;
        uniform vec3 uDeepColor;
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vWorldPos;
        void main() {
          if (uCharge <= 0.01) discard;
          vec3 N = normalize(vNormalW);
          vec3 V = normalize(cameraPosition - vWorldPos);
          float fres = pow(max(1.0 - clamp(dot(N, V), 0.0, 1.0), 0.0001), 3.6);
          float n = texture2D(uNoiseTex, vUv * 3.0 - vec2(0.0, uTime * 0.9)).r;
          float pulse = 0.72 + 0.28 * sin(uTime * 18.0);
          vec3 col = mix(uDeepColor * 1.5, vec3(1.0, 0.14, 0.06), n * 0.6 + uCharge * 0.4);
          float a = fres * (0.45 + 0.55 * n) * uCharge * pulse * 0.88;
          gl_FragColor = vec4(col, a);
        }
      `,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.FrontSide}),this.overheatMesh=new t.Mesh(e,this.overheatMat),this.overheatGroup.add(this.overheatMesh),this._disposables.push(e,this.overheatMat),this.chargeRings=[];let n=new t.RingGeometry(.84,1,64);n.rotateX(-Math.PI/2),this.chargeRingMat=new t.ShaderMaterial({uniforms:{uNoiseTex:{value:this.noiseTex},uTime:{value:0},uOpacity:{value:0}},vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        uniform sampler2D uNoiseTex;
        uniform float uTime;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float d = length(vUv - 0.5) * 2.0;
          float n = texture2D(uNoiseTex, vUv * 3.0 + vec2(uTime * 0.4, -uTime * 0.3)).r;
          float ring = smoothstep(0.82, 0.92, d) * smoothstep(1.0, 0.94, d);
          float a = ring * (0.45 + 0.65 * n) * uOpacity;
          if (a < 0.02) discard;
          gl_FragColor = vec4(vec3(1.0, 0.18, 0.08), a * 0.85);
        }
      `,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this._disposables.push(n,this.chargeRingMat);for(let e=0;e<3;e++){let r=new t.Mesh(n,this.chargeRingMat);r.position.y=1.2+e*1.6,this.overheatGroup.add(r),this.chargeRings.push(r)}this.suctionArcs=[],this.suctionMat=new t.ShaderMaterial({uniforms:{uNoiseTex:{value:this.noiseTex},uTime:{value:0},uOpacity:{value:0}},vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        uniform sampler2D uNoiseTex;
        uniform float uTime;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float n = texture2D(uNoiseTex, vec2(vUv.x * 3.0 - uTime * 1.6, vUv.y)).r;
          float lenFade = pow(max(sin(vUv.x * 3.14159265), 0.0001), 0.9);
          float edge = pow(max(1.0 - abs(vUv.y - 0.5) * 2.0, 0.0001), 1.8);
          float a = lenFade * edge * (0.45 + 0.65 * n) * uOpacity;
          if (a < 0.02) discard;
          vec3 col = mix(vec3(0.95, 0.08, 0.05), vec3(1.0, 0.55, 0.22), vUv.x);
          gl_FragColor = vec4(col * 1.25, a * 0.85);
        }
      `,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this._disposables.push(this.suctionMat);for(let e=0;e<6;e++){let n=new t.BufferGeometry,r=[],i=[],a=[];for(let e=0;e<=32;e++){let t=e/32,n=t*Math.PI*1.35,o=1-t*.42,s=(.5-t)*.45,c=.045*Math.sin(t*Math.PI),l=Math.cos(n)*o,u=Math.sin(n)*o;if(r.push(l,s-c,u,l*1.04,s+c,u*1.04),i.push(t,0,t,1),e<32){let t=e*2;a.push(t,t+1,t+2,t+1,t+3,t+2)}}n.setAttribute(`position`,new t.Float32BufferAttribute(r,3)),n.setAttribute(`uv`,new t.Float32BufferAttribute(i,2)),n.setIndex(a);let o=new t.Mesh(n,this.suctionMat);this.overheatGroup.add(o),this.suctionArcs.push({mesh:o,tiltX:(e-2.5)*.38,tiltZ:e%2==0?.32:-.32,phase:e/6,speed:(e%2==0?1:-1)*(2.6+e*.35)}),this._disposables.push(n)}}_buildExplosionSystem(){this.explosionGroup=new t.Group,this.root.add(this.explosionGroup);let e=this._createSeamlessRockGeo(1,28,20,.24,22.4);this.fireballMat=new t.ShaderMaterial({uniforms:{uOrigin:{value:new t.Vector3},uNoiseTex:{value:this.noiseTex},uTime:{value:0},uProgress:{value:0},uDissolve:{value:0},uGlow:{value:1},uCoreColor:{value:new t.Color(this.config.coreColor)},uMidColor:{value:new t.Color(this.config.midColor)},uDeepColor:{value:new t.Color(this.config.deepColor)}},vertexShader:`
        uniform float uTime;
        uniform float uProgress;
        varying vec3 vPosL;
        varying vec3 vNormalL;
        varying vec3 vNormalW;
        varying vec3 vWorldPos;
        void main() {
          vPosL = position;
          vNormalL = normalize(normal);
          float w = sin(position.x * 5.0 + uTime * 4.0) * cos(position.y * 5.0 - uTime * 3.0);
          vec3 p = position + normal * w * (0.09 + 0.14 * uProgress);
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorldPos = wp.xyz;
          vNormalW = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,fragmentShader:`
        uniform vec3 uOrigin;
        uniform sampler2D uNoiseTex;
        uniform float uTime;
        uniform float uProgress;
        uniform float uDissolve;
        uniform float uGlow;
        uniform vec3 uCoreColor;
        uniform vec3 uMidColor;
        uniform vec3 uDeepColor;
        varying vec3 vPosL;
        varying vec3 vNormalL;
        varying vec3 vNormalW;
        varying vec3 vWorldPos;

        vec4 tri(vec3 p, vec3 n) {
          vec3 w = pow(max(abs(n), vec3(0.0001)), vec3(4.0));
          w /= max(w.x + w.y + w.z, 0.0001);
          return texture2D(uNoiseTex, p.yz) * w.x + texture2D(uNoiseTex, p.xz) * w.y + texture2D(uNoiseTex, p.xy) * w.z;
        }

        void main() {
          vec3 N = normalize(vNormalW);
          vec3 V = normalize(cameraPosition - vWorldPos);
          float ndv = max(dot(N, V), 0.0);

          vec4 n1 = tri(vPosL * 1.25 - vec3(0.0, uTime * 0.45, 0.0), vNormalL);
          vec4 n2 = tri(vPosL * 2.4 + vec3(0.1, -uTime * 0.7, 0.2), vNormalL);

          float heat = ndv * 0.52 + n1.r * 0.46 + n2.r * 0.26 - uProgress * 0.55;
          float dNoise = n1.r * 0.64 + n2.r * 0.36;
          float cut = dNoise - uDissolve * 1.08;
          if (cut < 0.0 || (vWorldPos.y - uOrigin.y) < -0.1) discard;

          // Controlled painterly detonation gradient + crisp ember dissolve edge (ZERO ghostly alpha fade!)
          vec3 solarGold = vec3(1.0, 0.56, 0.14);
          vec3 warmCore  = vec3(1.0, 0.88, 0.54);
          vec3 col = mix(uDeepColor * 1.15, uMidColor * 1.32, smoothstep(0.12, 0.40, heat));
          col = mix(col, solarGold * 1.28, smoothstep(0.44, 0.70, heat));
          col = mix(col, mix(warmCore, uCoreColor, 0.45) * (1.14 + 0.12 * uGlow), smoothstep(0.74, 0.96, heat) * (1.0 - uProgress * 0.45));
          float edgeGlow = smoothstep(0.14, 0.0, cut) * step(0.01, uDissolve);
          col += uMidColor * 1.25 * edgeGlow;
          // Soft Fresnel edge fade so inner fireball blends seamlessly into the mushroom lobes (ZERO hard Z-buffer cut!)
          float softEdge = pow(max(ndv, 0.0001), 1.45) * smoothstep(0.0, 0.16, cut);
          gl_FragColor = vec4(col, clamp(softEdge * 0.96, 0.0, 1.0));
        }
      `,transparent:!0,depthWrite:!1,side:t.FrontSide}),this.fireballMesh=new t.Mesh(e,this.fireballMat),this.explosionGroup.add(this.fireballMesh),this._disposables.push(this.fireballMat);let n=this._mulberry32(5510);this.lobeCount=52;let r=new t.SphereGeometry(1,12,9);this.lobeMat=new t.ShaderMaterial({uniforms:{uNoiseTex:{value:this.noiseTex},uTime:{value:0},uProgress:{value:0},uDissolve:{value:0},uOrigin:{value:new t.Vector3},uCoreColor:{value:new t.Color(this.config.coreColor)},uMidColor:{value:new t.Color(this.config.midColor)},uDeepColor:{value:new t.Color(this.config.deepColor)}},vertexShader:`
        uniform float uTime;
        uniform float uProgress;
        varying vec3 vPosL;
        varying vec3 vNormalL;
        varying vec3 vNormalW;
        varying vec3 vWorldPos;
        void main() {
          vec3 nrm = normalize(normal);
          vec4 wp0 = modelMatrix * instanceMatrix * vec4(position, 1.0);
          // Smooth world-space 3D billowing turbulence so adjacent lobes merge organically!
          float t = uTime * 1.1;
          float b1 = sin(wp0.x * 0.18 + t) * cos(wp0.y * 0.18 - t * 0.8) * sin(wp0.z * 0.18 + t * 0.6);
          float b2 = sin(wp0.x * 0.36 - wp0.z * 0.32 + t * 1.4) * cos(wp0.y * 0.34 - t);
          vec3 p = position + nrm * (b1 * 0.18 + b2 * 0.07);

          vPosL = p;
          vNormalL = nrm;
          vec4 wp = modelMatrix * instanceMatrix * vec4(p, 1.0);
          vWorldPos = wp.xyz;
          vNormalW = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * nrm);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,fragmentShader:`
        uniform sampler2D uNoiseTex;
        uniform float uTime;
        uniform float uProgress;
        uniform float uDissolve;
        uniform vec3 uOrigin;
        uniform vec3 uCoreColor;
        uniform vec3 uMidColor;
        uniform vec3 uDeepColor;
        varying vec3 vPosL;
        varying vec3 vNormalL;
        varying vec3 vNormalW;
        varying vec3 vWorldPos;

        vec4 triW(vec3 p, vec3 n) {
          vec3 w = pow(max(abs(n), vec3(0.0001)), vec3(4.0));
          w /= max(w.x + w.y + w.z, 0.0001);
          return texture2D(uNoiseTex, p.yz) * w.x + texture2D(uNoiseTex, p.xz) * w.y + texture2D(uNoiseTex, p.xy) * w.z;
        }

        void main() {
          vec3 N = normalize(vNormalW);
          vec3 V = normalize(cameraPosition - vWorldPos);

          // Sample continuous WORLD-SPACE 3D noise so overlapping lobes share seamless fire/smoke patterns across seams!
          vec3 wScroll = vec3(0.0, -uTime * 2.2, 0.0);
          vec4 n1 = triW((vWorldPos + wScroll) * 0.028, N);
          vec4 n2 = triW((vWorldPos + wScroll * 1.3) * 0.068 + vec3(0.27, 0.13, 0.41), N);

          // Pure noise-texture dissolve ending (ZERO ghostly alpha fade-out!)
          float dNoise = n1.r * 0.62 + n2.r * 0.38;
          float cut = dNoise - uDissolve * 1.08;
          if (cut < 0.0) discard;

          // Unified world-space nuclear fire-to-smoke field radiating from blast heart at (0, 10, 0)
          float radialDist = length(vWorldPos - (uOrigin + vec3(0.0, 18.0, 0.0)));
          float coreField = smoothstep(78.0, 14.0, radialDist);
          vec3 toHeart = normalize((uOrigin + vec3(0.0, 18.0, 0.0)) - vWorldPos);
          float heartNdl = max(dot(N, toHeart), 0.0);
          float underGlow = smoothstep(0.65, -0.55, N.y);
          float capCool = smoothstep(32.0, 82.0, vWorldPos.y - uOrigin.y) * (0.32 + 0.50 * uProgress);

          float h = coreField * 0.62 + heartNdl * 0.34 + underGlow * 0.28 + n1.r * 0.36 + n2.g * 0.16 - capCool - uProgress * 0.42;

          vec3 darkAsh = vec3(0.14, 0.065, 0.075);
          vec3 deepCrimson = vec3(0.54, 0.11, 0.06);
          vec3 col = mix(darkAsh, deepCrimson, smoothstep(0.06, 0.34, h));
          col = mix(col, uMidColor * 1.38, smoothstep(0.32, 0.64, h));
          col = mix(col, vec3(1.0, 0.78, 0.28) * 1.26, smoothstep(0.62, 0.88, h));
          col = mix(col, uCoreColor * 1.20, smoothstep(0.86, 1.08, h));

          float fres = pow(max(1.0 - clamp(dot(N, V), 0.0, 1.0), 0.0001), 2.4);
          col += mix(uMidColor, vec3(1.0, 0.78, 0.28), 0.45) * fres * 0.45 * (1.0 - uProgress * 0.55);

          float edgeGlow = smoothstep(0.13, 0.0, cut) * step(0.01, uDissolve);
          col += mix(uDeepColor, uMidColor, 0.5) * 1.15 * edgeGlow;
          gl_FragColor = vec4(col, 1.0);
        }
      `,transparent:!1,depthWrite:!0,side:t.FrontSide}),this.lobeMesh=new t.InstancedMesh(r,this.lobeMat,this.lobeCount),this.lobeMesh.frustumCulled=!1,this.explosionGroup.add(this.lobeMesh),this._disposables.push(r,this.lobeMat);let i=[[],[],[],[],[]],a=this.lobeMesh.count;for(let e=0;e<a;e++){let t=e<12?0:e<20?1:e<34?2:e<46?3:4,r=t===0?e:t===1?e-12:t===2?e-20:t===3?e-34:e-46,a=r/(t===0?12:t===1?8:t===2?14:t===3?12:6)*Math.PI*2+t*.22+(n()-.5)*.04;i[t].push({tier:t,th:a,radBase:t===0?15.8+r%2*2+n()*1.2:t===1?6.8+n()*1.4:t===2?16.5+n()*1.6:t===3?11.5+n()*1.5:4.8+n()*1.2,yBase:t===0?3.4+r%2*1.6+n()*.8:t===1?10.5+r%2*3.8+n()*1:t===2?18.8+n()*1.2:t===3?24.8+n()*1.4:29+n()*1.2,scale:(t===0?7.3:t===1?7.1:t===2?8.4:t===3?8.2:7.8)+n()*.8})}this.lobeData=[];let o=i.map(e=>{let t=[];for(let n=0;n<2;n++)for(let r=n;r<e.length;r+=2)t.push(r);return t}),s=[0,0,0,0,0];for(;this.lobeData.length<this.lobeCount;)for(let e=0;e<5;e++)s[e]<o[e].length&&this.lobeData.push(i[e][o[e][s[e]++]]);let c=[];for(let e=0;e<=20;e++){let n=e/20,r=8.2-Math.sin(n*Math.PI)*2.2+n**2.2*5.5;c.push(new t.Vector2(Math.max(.2,r),n*29))}let l=new t.LatheGeometry(c,28);this.plumeMat=new t.ShaderMaterial({uniforms:{uNoiseTex:{value:this.noiseTex},uTime:{value:0},uDissolve:{value:0},uOpacity:{value:0},uCoreColor:{value:new t.Color(this.config.coreColor)},uMidColor:{value:new t.Color(this.config.midColor)},uDeepColor:{value:new t.Color(this.config.deepColor)}},vertexShader:`
        uniform float uTime;
        uniform float uDissolve;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          float ang = atan(p.z, p.x);
          p += normal * sin(ang * 5.0 + uv.y * 6.0 - uTime * 2.0) * 1.3;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,fragmentShader:`
        uniform sampler2D uNoiseTex;
        uniform float uTime;
        uniform float uDissolve;
        uniform float uOpacity;
        uniform vec3 uCoreColor;
        uniform vec3 uMidColor;
        uniform vec3 uDeepColor;
        varying vec2 vUv;
        void main() {
          float n1 = texture2D(uNoiseTex, vec2(vUv.x * 5.0, vUv.y * 2.6 - uTime * 0.95)).r;
          float n2 = texture2D(uNoiseTex, vec2(vUv.x * 8.0, vUv.y * 3.5 - uTime * 1.35)).a;
          float stemHeat = smoothstep(0.95, 0.05, vUv.y) * 0.72 + n1 * 0.38 + n2 * 0.25;
          vec3 col = mix(uDeepColor * 1.15, uMidColor * 1.45, smoothstep(0.18, 0.52, stemHeat));
          col = mix(col, vec3(1.0, 0.78, 0.26) * 1.32, smoothstep(0.50, 0.78, stemHeat));
          col = mix(col, uCoreColor * 1.28, smoothstep(0.76, 0.98, stemHeat));
          float dNoise = n1 * 0.6 + n2 * 0.4;
          float cut = dNoise - uDissolve * 1.08;
          if (cut < 0.0 || uOpacity < 0.02) discard;
          float a = smoothstep(0.0, 0.20, vUv.y) * smoothstep(1.0, 0.45, vUv.y) * smoothstep(0.0, 0.25, cut) * uOpacity * 0.42;
          if (a < 0.02) discard;
          gl_FragColor = vec4(col, a);
        }
      `,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.FrontSide}),this.plumeMesh=new t.Mesh(l,this.plumeMat),this.explosionGroup.add(this.plumeMesh),this._disposables.push(l,this.plumeMat);let u=new t.SphereGeometry(1,28,16,0,Math.PI*2,0,Math.PI*.52);this.shockCollarMat=new t.ShaderMaterial({uniforms:{uNoiseTex:{value:this.noiseTex},uTime:{value:0},uOpacity:{value:0},uWindColor:{value:new t.Color(this.config.windColor)},uMidColor:{value:new t.Color(this.config.midColor)}},vertexShader:`
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vNormalW = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,fragmentShader:`
        uniform sampler2D uNoiseTex;
        uniform float uTime;
        uniform float uOpacity;
        uniform vec3 uWindColor;
        uniform vec3 uMidColor;
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vWorldPos;
        void main() {
          vec3 N = normalize(vNormalW);
          vec3 V = normalize(cameraPosition - vWorldPos);
          float fres = pow(max(1.0 - clamp(abs(dot(N, V)), 0.0, 1.0), 0.0001), 2.4);
          float n = texture2D(uNoiseTex, vec2(vUv.x * 6.0, vUv.y * 3.0 - uTime * 0.8)).r;
          float groundBand = smoothstep(0.45, 0.04, vUv.y) * 0.55;
          float a = (fres * 0.88 + groundBand) * (0.65 + 0.45 * n) * uOpacity;
          if (a < 0.015) discard;
          vec3 col = mix(uMidColor * 1.25, uWindColor * 1.32, smoothstep(0.25, 0.85, fres));
          gl_FragColor = vec4(col, a * 0.72);
        }
      `,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.shockCollarMesh=new t.Mesh(u,this.shockCollarMat),this.explosionGroup.add(this.shockCollarMesh),this._disposables.push(u,this.shockCollarMat);let d=new t.RingGeometry(.66,1,44);d.rotateX(-Math.PI/2),this.shockRingMat=new t.ShaderMaterial({uniforms:{uNoiseTex:{value:this.noiseTex},uOpacity:{value:0},uWindColor:{value:new t.Color(this.config.windColor)},uCoreColor:{value:new t.Color(this.config.coreColor)},uMidColor:{value:new t.Color(this.config.midColor)}},vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        uniform sampler2D uNoiseTex;
        uniform float uOpacity;
        uniform vec3 uWindColor;
        uniform vec3 uCoreColor;
        uniform vec3 uMidColor;
        varying vec2 vUv;
        void main() {
          float d = length(vUv - 0.5) * 2.0;
          float n = texture2D(uNoiseTex, vUv * 3.5).r;
          float outerR = smoothstep(0.86, 0.94, d) * smoothstep(1.0, 0.95, d);
          float innerR = smoothstep(0.66, 0.76, d) * smoothstep(0.84, 0.77, d) * 0.85;
          float ring = (outerR + innerR) * (0.65 + 0.5 * n);
          vec3 col = mix(uMidColor * 1.4, uCoreColor * 1.48, smoothstep(0.68, 0.92, d));
          gl_FragColor = vec4(col, ring * uOpacity);
        }
      `,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide}),this.shockRingMesh=new t.Mesh(d,this.shockRingMat),this.shockRingMesh.position.y=.42,this.explosionGroup.add(this.shockRingMesh),this._disposables.push(d,this.shockRingMat);let f=new t.TorusGeometry(1,.065,10,44);f.rotateX(Math.PI/2),this.wilsonMat=new t.ShaderMaterial({uniforms:{uNoiseTex:{value:this.noiseTex},uTime:{value:0},uOpacity:{value:0},uWindColor:{value:new t.Color(this.config.windColor)},uMidColor:{value:new t.Color(this.config.midColor)}},vertexShader:`
        varying vec2 vUv;
        varying vec3 vNormalW;
        void main() {
          vUv = uv;
          vNormalW = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        uniform sampler2D uNoiseTex;
        uniform float uTime;
        uniform float uOpacity;
        uniform vec3 uWindColor;
        uniform vec3 uMidColor;
        varying vec2 vUv;
        varying vec3 vNormalW;
        void main() {
          float n = texture2D(uNoiseTex, vec2(vUv.x * 7.0 - uTime * 0.4, vUv.y * 2.0)).r;
          float under = smoothstep(0.45, -0.65, vNormalW.y);
          float softRing = pow(max(sin(vUv.y * 3.14159265), 0.0001), 2.8);
          vec3 col = mix(uWindColor * 0.96, uMidColor * 1.28, under * 0.78);
          float cut = n - (1.0 - uOpacity) * 0.98;
          if (cut < 0.05) discard;
          float a = smoothstep(0.05, 0.42, cut) * softRing * 0.42;
          gl_FragColor = vec4(col, a);
        }
      `,transparent:!0,depthWrite:!1,side:t.FrontSide}),this.wilsonMesh=new t.Mesh(f,this.wilsonMat),this.explosionGroup.add(this.wilsonMesh),this._disposables.push(f,this.wilsonMat),this.expArcs=[];for(let e=0;e<3;e++){let n=new t.TorusGeometry(1,.042,10,56,Math.PI*2);n.rotateX(Math.PI/2);let r=new t.MeshBasicMaterial({color:e===0?0xfff0b8:0xff7728,transparent:!0,opacity:0,blending:t.AdditiveBlending,depthWrite:!1}),i=new t.Mesh(n,r);i.position.y=8,this.explosionGroup.add(i),this.expArcs.push({mesh:i,mat:r,tilt:(e-1)*.55,speed:(e%2==0?1:-1)*(3.2+e)}),this._disposables.push(n,r)}let p=new t.SphereGeometry(1,24,18);this.expHaloMat=new t.ShaderMaterial({uniforms:{uOpacity:{value:0},uGlow:{value:1},uCoreColor:{value:new t.Color(this.config.coreColor)},uMidColor:{value:new t.Color(this.config.midColor)}},vertexShader:`
        varying vec3 vNormalW;
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vNormalW = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,fragmentShader:`
        uniform float uOpacity;
        uniform float uGlow;
        uniform vec3 uCoreColor;
        uniform vec3 uMidColor;
        varying vec3 vNormalW;
        varying vec3 vWorldPos;
        void main() {
          vec3 N = normalize(vNormalW);
          vec3 V = normalize(cameraPosition - vWorldPos);
          float ndv = max(dot(N, V), 0.0);
          float soft = pow(max(ndv, 0.0001), 3.8);
          vec3 col = mix(uMidColor, uCoreColor, pow(max(ndv, 0.0001), 2.2));
          gl_FragColor = vec4(col, soft * uOpacity * 0.26 * uGlow);
        }
      `,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.FrontSide}),this.expHaloMesh=new t.Mesh(p,this.expHaloMat),this.explosionGroup.add(this.expHaloMesh),this._disposables.push(p,this.expHaloMat)}_buildEmbersAndDebris(){let e=this._mulberry32(7712);this.emberCount=180;let n=new t.OctahedronGeometry(.18,0);n.scale(.6,2.6,.6),this.emberMat=new t.MeshBasicMaterial({color:0xffa038,transparent:!0,opacity:.92,blending:t.AdditiveBlending,depthWrite:!1}),this.emberMesh=new t.InstancedMesh(n,this.emberMat,this.emberCount),this.emberMesh.frustumCulled=!1,this.root.add(this.emberMesh),this._disposables.push(n,this.emberMat),this.emberData=[];let r=this.emberMesh.count;for(let n=0;n<r;n++){let n=e()*Math.PI*2,r=.12+e()*.85;this.emberData.push({angle:n,radius:10.5+e()*5,phase:e(),speed:.55+e()*1.1,size:.45+e()*1.25,blastDir:new t.Vector3(Math.cos(n)*Math.cos(r),Math.sin(r),Math.sin(n)*Math.cos(r)).normalize(),blastSpeed:28+e()*44})}this.debrisCount=64;let i=this._createSeamlessRockGeo(.65,6,5,.48,14.3);this.debrisMat=new t.ShaderMaterial({uniforms:{uOrigin:{value:new t.Vector3},uMagmaColor:{value:new t.Color(this.config.magmaColor)},uMidColor:{value:new t.Color(this.config.midColor)}},vertexShader:`
        varying vec3 vNormalW;
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vNormalW = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,fragmentShader:`
        uniform vec3 uOrigin;
        uniform vec3 uMagmaColor;
        uniform vec3 uMidColor;
        varying vec3 vNormalW;
        varying vec3 vWorldPos;
        void main() {
          vec3 N = normalize(vNormalW);
          float ndl = dot(N, normalize(vec3(0.3, 0.8, 0.4))) * 0.5 + 0.5;
          float toon = smoothstep(0.32, 0.58, ndl);
          vec3 toCenter = normalize((uOrigin + vec3(0.0, 5.5, 0.0)) - vWorldPos);
          float fireSide = smoothstep(0.25, 0.65, max(dot(N, toCenter), 0.0));
          float coreDist = length(vWorldPos - (uOrigin + vec3(0.0, 9.0, 0.0)));
          float coreBloom = smoothstep(26.0, 7.0, coreDist);
          vec3 rock = mix(vec3(0.07, 0.04, 0.05), vec3(0.24, 0.13, 0.10), toon);
          vec3 glow = mix(uMidColor, uMagmaColor, 0.35) * (fireSide * 0.95 + coreBloom * 1.15);
          gl_FragColor = vec4(rock + glow, 1.0);
        }
      `,side:t.FrontSide}),this.debrisMesh=new t.InstancedMesh(i,this.debrisMat,this.debrisCount),this.debrisMesh.frustumCulled=!1,this.root.add(this.debrisMesh),this._disposables.push(this.debrisMat),this.debrisData=[];let a=this.debrisMesh.count;for(let n=0;n<a;n++){let r=n<24,i=(r?n:n-24)/(r?24:this.debrisCount-24)*Math.PI*2+(e()-.5)*.12,a=r?.35+e()*.65:.15+e()*.85,o=r?14+e()*18:26+e()*38;this.debrisData.push({isImpactChunk:r,dir:new t.Vector3(Math.cos(i)*Math.cos(a),Math.sin(a),Math.sin(i)*Math.cos(a)).normalize(),speed:o,scale:(r?.65:.45)+e()*1.3,delay:e()*(r?.55:.14),spin:new t.Vector3((e()-.5)*9,(e()-.5)*9,(e()-.5)*9),spawnR:8+e()*8,theta:i})}}_buildPostBlastHeatSteam(){let e=this._mulberry32(9045);this.heatSteamCount=112;let n=new t.PlaneGeometry(1,1);this.heatSteamLifeAttr=new t.InstancedBufferAttribute(new Float32Array(this.heatSteamCount),1),this.heatSteamSeedAttr=new t.InstancedBufferAttribute(new Float32Array(this.heatSteamCount),1),n.setAttribute(`aLife`,this.heatSteamLifeAttr),n.setAttribute(`aSeed`,this.heatSteamSeedAttr),this.heatSteamMat=new t.ShaderMaterial({uniforms:{uOrigin:{value:new t.Vector3},uCloudTex:{value:this.cloudTex},uNoiseTex:{value:this.noiseTex},uTime:{value:0},uIntensity:{value:0},uCoreColor:{value:new t.Color(this.config.coreColor)},uMidColor:{value:new t.Color(this.config.midColor)},uDeepColor:{value:new t.Color(this.config.deepColor)},uMagmaColor:{value:new t.Color(this.config.magmaColor)}},vertexShader:`
        uniform float uTime;
        attribute float aLife;
        attribute float aSeed;
        varying vec2 vUv;
        varying float vLife;
        varying float vSeed;
        varying float vRelY;
        uniform vec3 uOrigin;
        void main() {
          vUv = vec2(aSeed > 0.5 ? uv.x : (1.0 - uv.x), uv.y);
          vLife = aLife;
          vSeed = aSeed;
          // Camera-facing organic billowing vapor puff anchored seamlessly from ground up!
          vec3 center = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          float sx = length(vec3(instanceMatrix[0][0], instanceMatrix[0][1], instanceMatrix[0][2]));
          float sy = length(vec3(instanceMatrix[1][0], instanceMatrix[1][1], instanceMatrix[1][2]));
          vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
          vec3 camUp    = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);

          // Subtle organic rotation & gentle upward heat-wave sway
          float rot = (aSeed - 0.5) * 1.4 + aLife * (aSeed > 0.5 ? 0.55 : -0.55);
          float cs = cos(rot), sn = sin(rot);
          vec2 rp = vec2(position.x * cs - position.y * sn, position.x * sn + position.y * cs);

          vec3 wp = center + camRight * (rp.x * sx) + camUp * (rp.y * sy);
          vRelY = wp.y - uOrigin.y;
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,fragmentShader:`
        uniform vec3 uOrigin;
        uniform sampler2D uCloudTex;
        uniform sampler2D uNoiseTex;
        uniform float uTime;
        uniform float uIntensity;
        uniform vec3 uCoreColor;
        uniform vec3 uMidColor;
        uniform vec3 uDeepColor;
        uniform vec3 uMagmaColor;
        varying vec2 vUv;
        varying float vLife;
        varying float vSeed;
        varying float vRelY;

        void main() {
          if (uIntensity <= 0.005 || vRelY < -0.5) discard;
          // Organic heat-wave UV shimmer distorting the billowing vapor puff (ZERO vertical barcode/aurora streaks!)
          vec2 nUv1 = vUv * 2.1 + vec2(vSeed * 1.7, -uTime * 0.32);
          vec2 nUv2 = vUv * 3.8 - vec2(vSeed * 1.1, uTime * 0.48);
          float n1 = texture2D(uNoiseTex, nUv1).r;
          float n2 = texture2D(uNoiseTex, nUv2).b;
          vec2 warp = vec2(n1 - 0.5, n2 - 0.5) * (0.14 + 0.16 * vLife);

          vec4 cTex = texture2D(uCloudTex, clamp(vUv + warp, 0.0, 1.0));
          float radialSoft = smoothstep(0.06, 0.52, cTex.a + (n1 - 0.5) * 0.24);

          // Smooth emergence right at ground -> billows high -> dissolves via noise texture into air!
          float lifeIn  = smoothstep(0.0, 0.16, vLife);
          float lifeOut = smoothstep(1.0, 0.35, vLife);
          float erode   = smoothstep(vLife * 0.72, vLife * 0.72 + 0.32, n1 * 0.65 + n2 * 0.35 + cTex.r * 0.35);
          float gFade   = smoothstep(-0.4, 2.2, vRelY);

          float alpha = radialSoft * lifeIn * lifeOut * erode * gFade * uIntensity;
          if (alpha < 0.015) discard;

          // Exact meteor-explosion fiery palette: glowing molten orange-gold near ground -> fiery orange-red -> deep crimson volcanic heat haze aloft!
          float heightNorm = clamp(vRelY / 52.0, 0.0, 1.0);
          float heat = clamp((1.0 - heightNorm) * 0.82 + cTex.r * 0.28 + (1.0 - vLife) * 0.22 - 0.14, 0.0, 1.0);

          vec3 emberHaze = mix(vec3(0.16, 0.04, 0.045), uDeepColor * 0.75, 0.55);
          vec3 col = mix(emberHaze, uDeepColor * 1.18, smoothstep(0.06, 0.38, heat));
          col = mix(col, uMidColor * 1.32, smoothstep(0.34, 0.72, heat));
          col = mix(col, mix(uMidColor * 1.28, uCoreColor * 1.18, 0.48), smoothstep(0.70, 0.98, heat));
          col += uMagmaColor * smoothstep(10.0, 0.0, vRelY) * 0.38;

          gl_FragColor = vec4(col, clamp(alpha * 0.56, 0.0, 0.76));
        }
      `,transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.FrontSide}),this.heatSteamMesh=new t.InstancedMesh(n,this.heatSteamMat,this.heatSteamCount),this.heatSteamMesh.frustumCulled=!1,this.heatSteamMesh.visible=!1,this.root.add(this.heatSteamMesh),this._disposables.push(n,this.heatSteamMat),this.heatSteamData=[];for(let t=0;t<this.heatSteamCount;t++){let n=(t+.5)/this.heatSteamCount,r=1.5+Math.sqrt(n)*60,i=t*2.399963+(e()-.5)*.16,a=e();this.heatSteamSeedAttr.array[t]=a,this.heatSteamData.push({x:Math.cos(i)*r,z:Math.sin(i)*r,phase:(t/this.heatSteamCount+e()*.15)%1,speed:.18+e()*.14,size:(11+e()*10)*(1.22-n*.35),riseHeight:(38+e()*28)*(1.2-n*.32),driftX:(e()-.5)*7,driftZ:(e()-.5)*7,seed:a})}this.heatSteamSeedAttr.needsUpdate=!0}_buildDynamicLights(){this.meteorLight=new t.PointLight(0xff6b28,0,175,1.8),this.explosionLight=new t.PointLight(0xff9b42,0,150,2),this.explosionLight.position.set(0,12,0),this.config.enableDynamicLights&&(this.root.add(this.meteorLight),this.root.add(this.explosionLight))}applyConfig(){let e=this.config;this._colorA.set(e.coreColor),this._colorB.set(e.midColor),this._colorC.set(e.deepColor),this.meteorRockMat.uniforms.uCoreColor.value.copy(this._colorA),this.meteorRockMat.uniforms.uMidColor.value.copy(this._colorB),this.meteorRockMat.uniforms.uDeepColor.value.copy(this._colorC),this.meteorRockMat.uniforms.uMagmaColor.value.set(e.magmaColor),this.flameShells.forEach(t=>{t.mat.uniforms.uCoreColor.value.copy(this._colorA),t.mat.uniforms.uMidColor.value.copy(this._colorB),t.mat.uniforms.uDeepColor.value.copy(this._colorC),t.mat.uniforms.uFlameInt.value=e.flameIntensity,t.mat.uniforms.uGlow.value=e.glowIntensity}),this.smokeCrownMat.uniforms.uCloudColor.value.set(e.cloudColor),this.smokeCrownMat.uniforms.uDeepColor.value.copy(this._colorC),this.smokeCrownMat.uniforms.uMidColor.value.copy(this._colorB),this.meteorHaloMat.uniforms.uMidColor.value.copy(this._colorB),this.meteorHaloMat.uniforms.uCoreColor.value.copy(this._colorA),this.meteorHaloMat.uniforms.uGlow.value=e.glowIntensity,this.cloudMat.uniforms.uCloudColor.value.set(e.cloudColor),this.cloudMat.uniforms.uMidColor.value.copy(this._colorB),this.machArcMat.uniforms.uWindColor.value.set(e.windColor),this.galeFunnelMat.uniforms.uWindColor.value.set(e.windColor),this.windStreakMat.uniforms.uWindColor.value.set(e.windColor),this.windStreakMat.uniforms.uMidColor.value.copy(this._colorB),this.crackMat.uniforms.uMagmaColor.value.set(e.magmaColor),this.crackMat.uniforms.uCoreColor.value.copy(this._colorA),this.slabMat.uniforms.uMagmaColor.value.set(e.magmaColor),this.slabMat.uniforms.uMidColor.value.copy(this._colorB),this.contactFlashMat.uniforms.uCoreColor.value.copy(this._colorA),this.contactFlashMat.uniforms.uMidColor.value.copy(this._colorB),this.impactDustMat.uniforms.uMidColor.value.copy(this._colorB),this.overheatMat.uniforms.uDeepColor.value.copy(this._colorC),this.fireballMat.uniforms.uCoreColor.value.copy(this._colorA),this.fireballMat.uniforms.uMidColor.value.copy(this._colorB),this.fireballMat.uniforms.uDeepColor.value.copy(this._colorC),this.fireballMat.uniforms.uGlow.value=e.glowIntensity,this.lobeMat.uniforms.uCoreColor.value.copy(this._colorA),this.lobeMat.uniforms.uMidColor.value.copy(this._colorB),this.lobeMat.uniforms.uDeepColor.value.copy(this._colorC),this.plumeMat.uniforms.uCoreColor.value.copy(this._colorA),this.plumeMat.uniforms.uMidColor.value.copy(this._colorB),this.plumeMat.uniforms.uDeepColor.value.copy(this._colorC),this.shockCollarMat.uniforms.uWindColor.value.set(e.windColor),this.shockCollarMat.uniforms.uMidColor.value.copy(this._colorB),this.shockRingMat.uniforms.uWindColor.value.set(e.windColor),this.shockRingMat.uniforms.uCoreColor.value.copy(this._colorA),this.shockRingMat.uniforms.uMidColor.value.copy(this._colorB),this.wilsonMat.uniforms.uWindColor.value.set(e.windColor),this.wilsonMat.uniforms.uMidColor.value.copy(this._colorB),this.expHaloMat.uniforms.uCoreColor.value.copy(this._colorA),this.expHaloMat.uniforms.uMidColor.value.copy(this._colorB),this.expHaloMat.uniforms.uGlow.value=e.glowIntensity,this.emberMat.color.copy(this._colorB).lerp(this._colorA,.24),this.debrisMat.uniforms.uMagmaColor.value.set(e.magmaColor),this.debrisMat.uniforms.uMidColor.value.copy(this._colorB),this.heatSteamMat.uniforms.uCoreColor.value.copy(this._colorA),this.heatSteamMat.uniforms.uMidColor.value.copy(this._colorB),this.heatSteamMat.uniforms.uDeepColor.value.copy(this._colorC),this.heatSteamMat.uniforms.uMagmaColor.value.set(e.magmaColor),this.meteorLight.color.copy(this._colorB),this.explosionLight.color.copy(this._colorA).lerp(this._colorB,.5),e.enableDynamicLights?(this.meteorLight.parent||this.root.add(this.meteorLight),this.explosionLight.parent||this.root.add(this.explosionLight)):(this.meteorLight.parent&&this.root.remove(this.meteorLight),this.explosionLight.parent&&this.root.remove(this.explosionLight))}setQuality(e){this.config.quality=e;let t=e===`low`?.5:e===`medium`?.75:1;this._qualityScaleMul=e===`low`?1.18:e===`medium`?1.08:1,this.cloudMesh.count=Math.max(24,Math.floor(this.cloudCount*t)),this.smokeCrownMesh.count=Math.max(18,Math.floor(this.smokePuffCount*t)),this.slabMesh.count=Math.max(18,Math.floor(this.slabCount*t)),this.impactDustMesh.count=Math.max(14,Math.floor(this.dustPuffCount*t)),this.lobeMesh.count=Math.max(28,Math.floor(this.lobeCount*t)),this.emberMesh.count=Math.max(60,Math.floor(this.emberCount*t)),this.debrisMesh.count=Math.max(24,Math.floor(this.debrisCount*t)),this.heatSteamMesh.count=Math.max(28,Math.floor(this.heatSteamCount*t)),this.setTime(this.time)}setConfig(e){Object.assign(this.config,e),e.quality&&this.setQuality(e.quality),this.applyConfig(),this.setTime(this.time)}sortClouds(e){if(!this.cloudMesh||!this.cloudMesh.visible)return;let t=this.cloudMesh.count;if(t<=0)return;e&&e.getWorldPosition(this._camPos);let n=this._camPos.x-this._origin.x,r=this._camPos.y-this._origin.y,i=this._camPos.z-this._origin.z,a=this._cloudX,o=this._cloudY,s=this._cloudZ,c=this._cloudDistSq,l=this._cloudOrder;if(this._lastSortedCloudCount!==t){for(let e=0;e<t;e++)l[e]=e;this._lastSortedCloudCount=t}for(let e=0;e<t;e++){let t=a[e]-n,l=o[e]-r,u=s[e]-i;c[e]=t*t+l*l+u*u}for(let e=1;e<t;e++){let t=l[e],n=c[t],r=e-1;for(;r>=0&&c[l[r]]<n;)l[r+1]=l[r],r--;l[r+1]=t}let u=this.cloudMesh.instanceMatrix.array,d=this.cloudFlipAttr.array,f=this._cloudSX,p=this._cloudSY,m=this._cloudBaseFlip;for(let e=0;e<t;e++){let t=l[e],n=e*16;u[n]=f[t],u[n+1]=0,u[n+2]=0,u[n+3]=0,u[n+4]=0,u[n+5]=p[t],u[n+6]=0,u[n+7]=0,u[n+8]=0,u[n+9]=0,u[n+10]=1,u[n+11]=0,u[n+12]=a[t],u[n+13]=o[t],u[n+14]=s[t],u[n+15]=1,d[e]=m[t]}this.cloudMesh.instanceMatrix.needsUpdate=!0,this.cloudFlipAttr.needsUpdate=!0}setTime(e){this.time=this._clamp(e,0,this.duration);let t=this.config,n=t.meteorScale;this.root.getWorldPosition(this._origin),this.lobeMat.uniforms.uOrigin.value.copy(this._origin),this.cloudMat.uniforms.uOrigin.value.copy(this._origin),this.slabMat.uniforms.uOrigin.value.copy(this._origin),this.impactDustMat.uniforms.uOrigin.value.copy(this._origin),this.fireballMat.uniforms.uOrigin.value.copy(this._origin),this.debrisMat.uniforms.uOrigin.value.copy(this._origin),this.heatSteamMat.uniforms.uOrigin.value.copy(this._origin);let r=this._smoothstep(1.48,1.66,this.time),i=this.time>=8.52,a=76;if(this.time>=1.5&&this.time<5.2){let e=(this.time-1.5)/3.7;a=this._lerp(56,11.2*n,e**.82)}else if(this.time>=5.2&&this.time<7){let e=(this.time-5.2)/1.8;a=this._lerp(11.2*n,6.4*n,1-(1-e)**2)}else if(this.time>=7&&this.time<8.55){let e=(this.time-7)/1.5;a=6.4*n-e*.4}let o=this._smoothstep(7,8.48,this.time),s=this._smoothstep(1.48,1.9,this.time)*(1-this._smoothstep(6,7.3,this.time)*.92);if(this.meteorGroup.visible=this.time>=1.46&&!i,this.meteorGroup.visible){let e=o*.18,i=this._smoothstep(8.25,8.5,this.time),c=1+o*.08-i*.14;this.meteorGroup.position.set(Math.sin(this.time*52)*e,a,Math.cos(this.time*47)*e),this.meteorGroup.scale.setScalar(n*r*c),this.meteorGroup.rotation.set(0,0,0),this.meteorRockMesh.rotation.set(this.time*.06,this.time*.12,.12),this.meteorRockMat.uniforms.uTime.value=this.time,this.meteorRockMat.uniforms.uOverheat.value=o,this.meteorRockMat.uniforms.uEntryHeat.value=s,this.meteorRockMat.uniforms.uImpactBounce.value=this._smoothstep(5.15,5.55,this.time)*(1-this._smoothstep(6.75,7.25,this.time));let l=this._smoothstep(1.48,1.75,this.time)*(1-this._smoothstep(5.35,6.15,this.time));for(let e=0;e<this.flameShells.length;e++){let t=this.flameShells[e];t.mesh.visible=l>.01,t.mat.uniforms.uTime.value=this.time,t.mat.uniforms.uOpacity.value=l}let u=this._smoothstep(1.48,1.75,this.time)*(1-this._smoothstep(8.42,8.52,this.time)),d=this._smoothstep(5.2,6.4,this.time),f=this.time<=5.2?this.time*.58:3.016+(this.time-5.2)*.2+Math.min(this.time-5.2,1.2)*.14*(1-.5*Math.min((this.time-5.2)/1.2,1)),p=1-d*.62,m=1-d*.38,h=1-d*.36;if(this.smokeCrownMesh.visible=u>.01,this.smokeCrownMesh.visible){this.smokeCrownMat.uniforms.uTime.value=this.time*(1-d*.45),this.smokeCrownMat.uniforms.uDissolve.value=1-u;let e=this.smokeLifeAttr.array,t=this.smokeCrownMesh.count;for(let n=0;n<t;n++){let t=this.smokePuffData[n],r=(f+t.phase)%1;e[n]=r;let i=t.rStart*(1-d*.12)+r**.92*t.rSpread*m,a=Math.sin(r*4.5+t.seed*10)*t.wobbleAmp*r,o=Math.cos(r*4+t.seed*13)*t.wobbleAmp*r,s=.8+d*6.8+r*t.height*p,c=t.size*h*(.58+Math.sin(Math.min(r*1.6,1)*Math.PI*.5)*.72)*(1+r*.45);this._dummy.position.set(Math.cos(t.angle)*i+a,s,Math.sin(t.angle)*i+o),this._dummy.rotation.set(t.seed*3.1,t.angle,t.seed*2.1),this._dummy.scale.setScalar(c),this._dummy.updateMatrix(),this.smokeCrownMesh.setMatrixAt(n,this._dummy.matrix)}this.smokeCrownMesh.instanceMatrix.needsUpdate=!0,this.smokeLifeAttr.needsUpdate=!0}this.meteorHaloMat.uniforms.uOpacity.value=(.3+o*.22)*r;let g=this._smoothstep(1.52,2,this.time)*(1-this._smoothstep(5.3,6.1,this.time))*this._clamp(t.windIntensity,.4,2.2);this.machArcMat.uniforms.uTime.value=this.time,this.machArcMat.uniforms.uOpacity.value=this._clamp(g*.95,0,1);for(let e=0;e<this.machArcs.length;e++){let n=this.machArcs[e];n.mesh.visible=g>.01,n.mesh.rotation.y=n.baseRotY+Math.sin(this.time*n.spec.speed*.45)*.45;let r=.94+.08*t.windIntensity;n.mesh.scale.set(r,1,r)}let _=this._smoothstep(1.48,1.72,this.time)*(1-this._smoothstep(5.2,6,this.time))*this._clamp(t.windIntensity,.4,2.2)*.92;this.galeFunnelMesh.visible=_>.01,this.galeFunnelMesh.visible&&(this.galeFunnelMat.uniforms.uTime.value=this.time,this.galeFunnelMat.uniforms.uOpacity.value=this._clamp(_,0,1))}let c=this._smoothstep(0,1.46,this.time),l=1-(1-this._clamp((this.time-1.48)/.42,0,1))**4.5+this._clamp((this.time-1.48)/3.8,0,1)*.22,u=1-(1-this._clamp((this.time-8.5)/3.2,0,1))**2.2,d=this._smoothstep(0,.35,this.time)*(1-this._smoothstep(8.65,12.05,this.time));if(this.cloudMesh.visible=d>.01,this.cloudMesh.visible){this.cloudMat.uniforms.uTime.value=this.time,this.cloudMat.uniforms.uMeteorPos.value.set(this._origin.x,this._origin.y+(i?10:a),this._origin.z);let e=i?(1-this._smoothstep(8.5,12,this.time))*2.4:this._smoothstep(1.45,2.1,this.time)*(1.55+o*.8);this.cloudMat.uniforms.uMeteorGlow.value=e*t.glowIntensity,this.cloudMat.uniforms.uPreHeat.value=this._smoothstep(.25,1.45,this.time)*(1-this._smoothstep(1.5,2.2,this.time)),this.cloudMat.uniforms.uOverheat.value=o,this.cloudMat.uniforms.uOpacity.value=d;let r=this.cloudMesh.count;for(let e=0;e<r;e++){let t=this.cloudData[e],r=this._lerp(t.startR,t.gatheredR,c);r=this._lerp(r,t.partedR*(.95+.2*n),l),r+=u*(26+t.tier*12);let i=t.angle+this.time*(.14+t.spin)+l*.25,a=Math.cos(i),o=Math.sin(i),s=Math.max(0,o),d=l*s*(t.tier===2?7:20),f=l*s*13.5,p=t.yBase-c*2.8+Math.sin(this.time*.9+t.phase)*.8+d+u*18,m=a*(r+f),h=o*(r+f),g=(.45+.55*c)*(1+l*.14),_=this._qualityScaleMul;this._cloudX[e]=m,this._cloudY[e]=p,this._cloudZ[e]=h,this._cloudSX[e]=t.sx*g*_,this._cloudSY[e]=t.sy*g*_}this.sortClouds()}let f=this._smoothstep(1.5,2.2,this.time)*(1-this._smoothstep(5.4,6.4,this.time)),p=this._smoothstep(8.5,8.65,this.time)*(1-this._smoothstep(9.1,10.5,this.time)),m=Math.max(f*.92,p*.85)*this._clamp(t.windIntensity,.4,2.2);this.windStreakMesh.visible=m>.01,this.windStreakMesh.visible&&(this.windStreakMat.uniforms.uTime.value=this.time,this.windStreakMat.uniforms.uOpacity.value=this._clamp(m,0,1),this.windStreakMesh.scale.setScalar(.85+.22*t.windIntensity));let h=this._smoothstep(5.18,7.05,this.time)*.86+this._smoothstep(8.5,9.2,this.time)*.14,g=this._smoothstep(5.15,5.5,this.time)*(1-this._smoothstep(18.5,20.5,this.time));this.crackMesh.visible=g>.005,this.crackMesh.visible&&(this.crackMat.uniforms.uTime.value=this.time,this.crackMat.uniforms.uSpread.value=h,this.crackMat.uniforms.uIntensity.value=g*(1+o*.55),this.crackMat.uniforms.uOverheat.value=o);let _=this._smoothstep(5.15,5.45,this.time)*(1-this._smoothstep(6.6,7.2,this.time));if(this.contactFlashMesh.visible=_>.01,this.contactFlashMesh.visible){let e=this._smoothstep(5.2,7,this.time);this.contactFlashMesh.scale.setScalar((14+e*15)*n),this.contactFlashMat.uniforms.uTime.value=this.time,this.contactFlashMat.uniforms.uOpacity.value=_*.98}let v=this.time>=5.15&&this.time<15.2;if(this.slabMesh.visible=v,v){let e=Math.max(0,this.time-8.5);this.slabMat.uniforms.uMagmaGlow.value=.45+o*1.05+(e>0?Math.max(0,1-e*.4):0);let n=this.slabMesh.count;for(let r=0;r<n;r++){let n=this.slabData[r],i=this._smoothstep(5.2+n.delay,6.75+n.delay*.5,this.time);if(i<=.001){this._dummy.scale.setScalar(1e-4),this._dummy.updateMatrix(),this.slabMesh.setMatrixAt(r,this._dummy.matrix);continue}let a=n.baseR+i*1.8,o=-.35+i*n.liftMax,s=i*n.tiltMax,c=0,l=n.angle;e>0&&(Math.sin(l)>.55&&Math.abs(Math.cos(l))<.55&&(l+=(Math.cos(l)>=0?-.55:.55)*Math.min(1,e*2.2)),a+=n.blastSpeed*e,o+=n.blastY*e-7*e*e,s+=n.spinX*e,c+=n.spinZ*e);let u=o<-2?1e-4:1-this._smoothstep(13.5,15.2,this.time),d=Math.cos(l)*a,f=Math.sin(l)*a,p=typeof t.getTerrainHeight==`function`?t.getTerrainHeight(d+this._origin.x,f+this._origin.z)-this._origin.y:0;this._dummy.position.set(d,o+p,f),this._dummy.rotation.set(s,n.yaw,c),this._dummy.scale.set(n.sx*u,n.sy*u,n.sz*u),this._dummy.updateMatrix(),this.slabMesh.setMatrixAt(r,this._dummy.matrix)}this.slabMesh.instanceMatrix.needsUpdate=!0}let y=this._smoothstep(5.2,7.6,this.time),b=this._smoothstep(8.5,14.8,this.time),x=this._smoothstep(5.15,5.45,this.time)*(1-this._smoothstep(7.2,8.4,this.time))*.94+this._smoothstep(8.55,8.85,this.time)*(1-this._smoothstep(10.6,13,this.time))*.72;if(this.impactDustMesh.visible=x>.01,this.impactDustMesh.visible){this.impactDustMat.uniforms.uOpacity.value=x;let e=this.time<8.5?this._lerp(11.5,27,y):this._lerp(28,56,b),n=this.time<8.5?this._lerp(1.9,3.6,y):this._lerp(2.8,4.8,b),r=this.impactDustMesh.count;for(let i=0;i<r;i++){let r=this.dustPuffData[i],a=r.angle+this.time*.12,o=Math.cos(a)*e,s=Math.sin(a)*e,c=typeof t.getTerrainHeight==`function`?t.getTerrainHeight(o+this._origin.x,s+this._origin.z)-this._origin.y:0;this._dummy.position.set(o,c+r.yOff*n*.72,s),this._dummy.rotation.set(this.time*r.spin,a,0),this._dummy.scale.setScalar(r.scale*n),this._dummy.updateMatrix(),this.impactDustMesh.setMatrixAt(i,this._dummy.matrix)}this.impactDustMesh.instanceMatrix.needsUpdate=!0}if(this.overheatGroup.visible=o>.01&&!i,this.overheatGroup.visible){this.overheatMesh.position.set(0,a,0),this.overheatMesh.scale.setScalar(n*(.95+o*.18)),this.overheatMat.uniforms.uTime.value=this.time,this.overheatMat.uniforms.uCharge.value=o,this.chargeRingMat.uniforms.uTime.value=this.time,this.chargeRingMat.uniforms.uOpacity.value=o*.9;for(let e=0;e<this.chargeRings.length;e++){let t=this.chargeRings[e],r=(this.time*1.65+e*.33)%1;t.scale.setScalar(this._lerp(30,11,r)*n),t.position.y=1+e*1.6}this.suctionMat.uniforms.uTime.value=this.time,this.suctionMat.uniforms.uOpacity.value=o*.95;for(let e=0;e<this.suctionArcs.length;e++){let t=this.suctionArcs[e],r=(this.time*1.35+t.phase)%1,i=this._lerp(26,12.2,r)*n;t.mesh.position.set(0,a,0),t.mesh.scale.setScalar(i),t.mesh.rotation.set(t.tiltX,this.time*t.speed,t.tiltZ)}}if(this.explosionGroup.visible=this.time>=8.5&&this.time<15.6,this.explosionGroup.visible){let e=this.time-8.5,t=this._clamp(e/7,0,1),r=1-(1-Math.min(e/.85,1))**3,i=e*.34,a=1.68,o=this._smoothstep(3.6,6.95,e),s=(12+14.5*r+i*10.5)*a*.78*n;this.fireballMesh.position.set(0,9.5+r*4.5+e*2.8,0),this.fireballMesh.scale.set(s,s*(.94+t*.22),s),this.fireballMat.uniforms.uTime.value=this.time,this.fireballMat.uniforms.uProgress.value=t,this.fireballMat.uniforms.uDissolve.value=o,this.expHaloMesh.position.copy(this.fireballMesh.position),this.expHaloMesh.scale.setScalar(s*1.85),this.expHaloMat.uniforms.uOpacity.value=(1-o)*(1.12-t*.35),this.lobeMat.uniforms.uTime.value=this.time,this.lobeMat.uniforms.uProgress.value=t,this.lobeMat.uniforms.uDissolve.value=o;let c=this.lobeMesh.count;for(let t=0;t<c;t++){let o=this.lobeData[t],s=o.radBase*(.68+.72*r+i*.58)*a*n,c=o.yBase*(.56+.62*r+i*.5)*a*n;this._dummy.position.set(Math.cos(o.th)*s,c,Math.sin(o.th)*s);let l=o.scale*(.66+.6*r+i*.44)*a*n*this._qualityScaleMul;this._dummy.scale.setScalar(l),this._dummy.rotation.set(e*.2,o.th,e*.12),this._dummy.updateMatrix(),this.lobeMesh.setMatrixAt(t,this._dummy.matrix)}this.lobeMesh.instanceMatrix.needsUpdate=!0;let l=this._smoothstep(.05,.3,e);this.plumeMesh.visible=l>.01&&o<.99;let u=(.95+r*.55+i*.45)*a,d=(.62+r*.72+i*.56)*a;this.plumeMesh.scale.set(u,d,u),this.plumeMat.uniforms.uTime.value=this.time,this.plumeMat.uniforms.uOpacity.value=l,this.plumeMat.uniforms.uDissolve.value=o;let f=this._clamp(e/3.4,0,1),p=(1-f**1.35)*.96;this.shockCollarMesh.visible=p>.01;let m=(18+72*(1-(1-f)**2.8)+e*18)*n;this.shockCollarMesh.scale.set(m,m*.74,m),this.shockCollarMat.uniforms.uTime.value=this.time,this.shockCollarMat.uniforms.uOpacity.value=p;let h=this._clamp(e/3.8,0,1),g=(1-h**1.25)*.98;this.shockRingMesh.visible=g>.01,this.shockRingMesh.scale.setScalar((20+82*(1-(1-h)**2.4)+e*18)*n),this.shockRingMat.uniforms.uOpacity.value=g;let _=this._smoothstep(.08,.32,e)*(1-this._smoothstep(3.4,6.4,e));this.wilsonMesh.visible=_>.01,this.wilsonMesh.position.set(0,(22+e*5.6)*n,0),this.wilsonMesh.scale.setScalar((32+e*10.5)*n),this.wilsonMat.uniforms.uTime.value=this.time,this.wilsonMat.uniforms.uOpacity.value=_;for(let t=0;t<this.expArcs.length;t++){let r=this.expArcs[t],i=this._clamp(e/(2.6+t*.7),0,1),a=(1-i**1.2)*.84;r.mesh.visible=a>.01,r.mat.opacity=a,r.mesh.position.y=4+t*10.5+e*(3.2+t*1.5),r.mesh.scale.setScalar((22+i*(74+t*16)+e*12)*n),r.mesh.rotation.set(0,e*r.speed*.5,0)}}let S=this.time>=5.18&&this.time<7.15,C=this.time>=15.2,w=this.time>=1.5&&this.time<7.15||this.time>=8.5;if(this.emberMesh.visible=w,w){let e=this.time<5.18?this._smoothstep(1.5,1.8,this.time):S?1-this._smoothstep(6.65,7.15,this.time):C?this._smoothstep(15.2,15.9,this.time)*(1-this._smoothstep(18.5,20.5,this.time))*.85:1-this._smoothstep(13.8,15.3,this.time);this.emberMat.opacity=e*.94;let r=this.emberMesh.count;for(let e=0;e<r;e++){let i=this.emberData[e];if(this.time<5.18){let e=(this.time*i.speed+i.phase)%1,t=i.angle+e*1.6,r=(i.radius*.92+e*1.8)*n;this._dummy.position.set(Math.cos(t)*r,a-5.5*n+e*12,Math.sin(t)*r),this._dummy.rotation.set(.85,-t,.72);let o=i.size*Math.sin(e*Math.PI)*.62;this._dummy.scale.set(o,o*1.15,o)}else if(S){let e=((this.time-5.18)*(.85+i.speed*.65)+i.phase)%1,t=18+i.blastSpeed*.42,r=10.5*n+t*e*.82,a=.6+(11+i.blastDir.y*14)*e-9.5*e*e;this._dummy.position.set(Math.cos(i.angle)*r,Math.max(.15,a),Math.sin(i.angle)*r),this._vecA.set(Math.cos(i.angle)*t*.82,11+i.blastDir.y*14-19*e,Math.sin(i.angle)*t*.82).normalize(),this._quat.setFromUnitVectors(this._up,this._vecA),this._dummy.quaternion.copy(this._quat);let o=i.size*Math.sin(e*Math.PI)*.95;this._dummy.scale.set(o,o*2.2,o)}else if(C){let n=((this.time-15.2)*(.22+i.speed*.14)+i.phase)%1,a=4+e/r*58,o=i.angle+Math.sin(this.time*.8+e)*.12,s=Math.cos(o)*a,c=Math.sin(o)*a,l=typeof t.getTerrainHeight==`function`?t.getTerrainHeight(s+this._origin.x,c+this._origin.z)-this._origin.y:0;this._dummy.position.set(s,l+.5+n*54,c),this._dummy.rotation.set(0,o,0);let u=i.size*Math.sin(n*Math.PI)*.72;this._dummy.scale.set(u,u*1.4,u)}else{let e=this.time-8.5,t=i.blastSpeed*e;this._dummy.position.set(i.blastDir.x*t,Math.max(.1,6+i.blastDir.y*t-4.25*e*e),i.blastDir.z*t),this._vecA.set(i.blastDir.x*i.blastSpeed,i.blastDir.y*i.blastSpeed-8.5*e,i.blastDir.z*i.blastSpeed).normalize(),this._quat.setFromUnitVectors(this._up,this._vecA),this._dummy.quaternion.copy(this._quat);let n=i.size*(1-this._smoothstep(3.8,6.8,e));this._dummy.scale.set(n,n*2,n)}this._dummy.updateMatrix(),this.emberMesh.setMatrixAt(e,this._dummy.matrix)}this.emberMesh.instanceMatrix.needsUpdate=!0}let T=this.time>=5.2;if(this.debrisMesh.visible=T,T){let e=this.debrisMesh.count;for(let t=0;t<e;t++){let e=this.debrisData[t],n=e.isImpactChunk?5.22+e.delay:8.5+e.delay,r=this.time-n;if(r<=0){this._dummy.scale.setScalar(1e-4),this._dummy.updateMatrix(),this.debrisMesh.setMatrixAt(t,this._dummy.matrix);continue}let i=Math.cos(e.theta)*e.spawnR+e.dir.x*e.speed*r,a=1.2+e.dir.y*e.speed*r-9*r*r,o=Math.sin(e.theta)*e.spawnR+e.dir.z*e.speed*r,s=1-this._smoothstep(4.2,6.2,r);a<-1.5||s<=.01?this._dummy.scale.setScalar(1e-4):(this._dummy.position.set(i,a,o),this._dummy.rotation.set(e.spin.x*r,e.spin.y*r,e.spin.z*r),this._dummy.scale.setScalar(e.scale*s)),this._dummy.updateMatrix(),this.debrisMesh.setMatrixAt(t,this._dummy.matrix)}this.debrisMesh.instanceMatrix.needsUpdate=!0}let E=this._smoothstep(12.4,14.8,this.time)*(1-this._smoothstep(18.5,20.5,this.time));if(this.heatSteamMesh.visible=E>.005,this.heatSteamMesh.visible){this.heatSteamMat.uniforms.uTime.value=this.time,this.heatSteamMat.uniforms.uIntensity.value=E;let e=this.heatSteamMesh.count,n=this.heatSteamLifeAttr.array,r=this._qualityScaleMul,i=1-this._smoothstep(18.5,20.5,this.time)*.25;for(let a=0;a<e;a++){let e=this.heatSteamData[a],o=(this.time*e.speed+e.phase)%1;n[a]=o;let s=e.x+e.driftX*o+Math.sin(this.time*.9+e.seed*12)*1.4*o,c=e.z+e.driftZ*o+Math.cos(this.time*.8+e.seed*15)*1.4*o,l=(typeof t.getTerrainHeight==`function`?t.getTerrainHeight(s+this._origin.x,c+this._origin.z)-this._origin.y:0)+1.5+o**.9*e.riseHeight,u=e.size*(.62+o*.88)*r*i,d=e.size*(.72+o*1.05)*r*i;this._dummy.position.set(s,l,c),this._dummy.rotation.set(0,0,0),this._dummy.scale.set(u,d,1),this._dummy.updateMatrix(),this.heatSteamMesh.setMatrixAt(a,this._dummy.matrix)}this.heatSteamMesh.instanceMatrix.needsUpdate=!0,this.heatSteamLifeAttr.needsUpdate=!0}if(t.enableDynamicLights){if(!i)this.meteorLight.position.set(0,Math.max(4.5,a-4),0),this.meteorLight.intensity=this._smoothstep(1.45,2,this.time)*(2.2+o*1.1)*t.glowIntensity,this.explosionLight.intensity=0;else{let e=this.time-8.5;this.meteorLight.intensity=0;let n=this._smoothstep(14.5,15.5,this.time)*(1-this._smoothstep(18.5,20.5,this.time))*1.4;this.explosionLight.intensity=(Math.max(0,6.4*Math.exp(-e*.42))+n)*t.glowIntensity}}}dispose(){this.scene.remove(this.root);let t=[this.cloudMesh,this.smokeCrownMesh,this.slabMesh,this.impactDustMesh,this.lobeMesh,this.emberMesh,this.debrisMesh,this.heatSteamMesh];for(let e=0;e<t.length;e++)t[e]&&typeof t[e].dispose==`function`&&t[e].dispose();for(let e=0;e<this._disposables.length;e++){let t=this._disposables[e];t&&typeof t.dispose==`function`&&t.dispose()}this._disposables.length=0,e._texCache&&(e._texCache.refs--,e._texCache.refs<=0&&(e._texCache.noiseTex.dispose(),e._texCache.cloudTex.dispose(),e._texCache=null))}};function f(e={}){return{size:l(e.size,.25,2,1),speed:l(e.speed,.25,2,1)}}return e.DOOMSDAY_METEOR=u,e.createDoomsdayMeteorEffect=function(e,n={}){let{duration:r,color:i}=u,a={start:1.5,end:5,...e.lifecycle},o=new t.Group;o.name=e.id;let s=m(n),c=0,l=null,p=!1;function m(e){return{color:i,density:1,detail:1,...f(e)}}o.scale.setScalar(s.size);function h(e){!p&&Number.isFinite(e)&&(c=t.MathUtils.clamp(e,0,r),o.visible=c<r,c>0&&c<r&&(l??=new d(o)),c<r&&l?.setTime(c))}return{group:o,lifecycle:a,duration:r,maxParticles:u.maxParticles,get settings(){return s},get elapsed(){return c},get finished(){return p||c>=r},get phase(){return this.finished?`finished`:c<a.start?`starting`:c>=r-a.end?`ending`:`active`},seek:h,update(e){!this.finished&&Number.isFinite(e)&&e>0&&h(c+e*s.speed)},reset(){h(0)},setOptions(e={}){p||(s=m({...s,...e}),o.scale.setScalar(s.size),c<r&&l?.setTime(c))},dispose(){p||(p=!0,o.visible=!1,o.removeFromParent(),l?.dispose(),l=null)}}},e.normalizeDoomsdayMeteorOptions=f,e})({},e);t.DOOMSDAY_METEOR;var n=t.createDoomsdayMeteorEffect;t.normalizeDoomsdayMeteorOptions;var r={size:1,speed:1};function i(e={}){return n({id:`doomsday-meteor`,lifecycle:{start:1.5,end:5}},{...r,...e})}export{i as default,r as defaultOptions};