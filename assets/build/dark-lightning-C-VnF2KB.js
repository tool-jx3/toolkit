import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);function l(e,t,n,r){return typeof e==`number`&&Number.isFinite(e)?Math.min(n,Math.max(t,e)):r}let u=Object.freeze({duration:4.85,strikeTime:1.5,impactTime:1.52,fadeTime:4.01});function d(e,t){let n={crimson:{recolor:0,primary:`#ff1a08`,secondary:`#ff7a14`,core:`#fff4d6`,cloud:`#1c1426`},violet:{recolor:1,primary:`#b829ff`,secondary:`#ff38d4`,core:`#f6e8ff`,cloud:`#1b1129`},cyan:{recolor:1,primary:`#00aaff`,secondary:`#38f0ff`,core:`#ebfcff`,cloud:`#0e1d2c`},gold:{recolor:1,primary:`#ff9d00`,secondary:`#ffe247`,core:`#fffbe6`,cloud:`#261e12`},emerald:{recolor:1,primary:`#10f048`,secondary:`#a8ff1c`,core:`#edffd9`,cloud:`#102418`},void:{recolor:1,primary:`#a8c6ff`,secondary:`#dceaff`,core:`#ffffff`,cloud:`#181b22`}},r=t||{},i=n[r.theme]||n.crimson,a=Object.assign({scale:1,boltThickness:1,density:1,cloudScale:1,flickerSpeed:1,theme:`crimson`,primaryColor:i.primary,secondaryColor:i.secondary,coreColor:i.core,cloudColor:i.cloud,quality:`high`,seed:0,pixelRatio:1},r),o={scale:a.scale,boltThickness:a.boltThickness,density:a.density,cloudScale:a.cloudScale,flickerSpeed:a.flickerSpeed,theme:a.theme,primaryColor:a.primaryColor,secondaryColor:a.secondaryColor,coreColor:a.coreColor,cloudColor:a.cloudColor},s=a.quality===`low`?0:a.quality===`medium`?1:2,c=(a.seed|0)*1009,{duration:l,strikeTime:d,impactTime:f}=u,p=new e.Group;p.scale.setScalar(o.scale);let m={uRecolor:{value:0},uPrimaryCol:{value:new e.Color(o.primaryColor)},uSecondaryCol:{value:new e.Color(o.secondaryColor)},uCoreCol:{value:new e.Color(o.coreColor)},uCloudCol:{value:new e.Color(o.cloudColor)}};function h(){let e=n[o.theme],t=o.theme===`crimson`&&o.primaryColor.toLowerCase()===`#ff1a08`&&o.secondaryColor.toLowerCase()===`#ff7a14`&&o.coreColor.toLowerCase()===`#fff4d6`;m.uRecolor.value=+!t,m.uPrimaryCol.value.set(o.primaryColor),m.uSecondaryCol.value.set(o.secondaryColor),m.uCoreCol.value.set(o.coreColor),m.uCloudCol.value.set(o.cloudColor||(e?e.cloud:`#1c1426`))}h();function g(e){let t=e+c^0x9e3779b9;return t=Math.imul(t^t>>>16,0x85ebca6b),(((t=Math.imul(t^t>>>13,0xc2b2ae35))^t>>>16)>>>0)/4294967296}function _(e){return g(e)*2-1}function v(e){return e<0?0:e>1?1:e}function y(e,t,n){let r=v((n-e)/(t-e));return r*r*(3-2*r)}function b(e){return e>=1?1:1-2**(-10*v(e))}function ee(e){let t=1-v(e);return 1-t*t*t}let x=[d,1.565,1.645,1.715,1.805,1.875,1.945,2.035,2.105,2.18,2.265,2.335,2.415,2.495,2.575,2.66,2.745,2.82,2.9,2.975,3.055,3.13,3.21,3.285,3.365,3.445,3.525,3.605,3.685,3.765,3.845,3.925,4.005,4.08],S={idx:0,local:0,pop:0};function te(e){if(e<=x[0])return S.idx=0,S.local=0,S.pop=0,S;if(Math.abs(o.flickerSpeed-1)>.01){let t=(e-x[0])*o.flickerSpeed,n=.078,r=Math.floor(t/n),i=(t-r*n)/n;return S.idx=r,S.local=i,S.pop=(1-v(i/.38))**1.6,S}for(let t=0;t<x.length-1;t++)if(e<x[t+1]){let n=x[t+1]-x[t],r=(e-x[t])/n;return S.idx=t,S.local=r,S.pop=(1-v(r/.38))**1.6,S}return S.idx=x.length-2,S.local=1,S.pop=0,S}let C=[];function w(e){return C.push(e),e}function T(e){return e&&e.isShaderMaterial&&e.fragmentShader&&(e.uniforms=Object.assign({},e.uniforms||{},m),e.fragmentShader=`
    uniform float uRecolor;
    uniform vec3 uPrimaryCol;
    uniform vec3 uSecondaryCol;
    uniform vec3 uCoreCol;
    uniform vec3 uCloudCol;
    vec3 vfxTint(vec3 c) {
      if (uRecolor < 0.01) return c;
      float hi = max(c.r, max(c.g, c.b));
      if (hi < 0.0001) return c;
      float lo = min(c.r, min(c.g, c.b));
      float sat = (hi - lo) / hi;
      float warm = smoothstep(0.08, 0.58, c.g / hi);
      float whiteCore = smoothstep(0.45, 0.92, lo / hi);
      vec3 mapped = mix(uPrimaryCol, uSecondaryCol, warm);
      mapped = mix(mapped, uCoreCol, whiteCore);
      float neutralDark = (1.0 - smoothstep(0.18, 0.55, sat)) * (1.0 - smoothstep(0.15, 0.45, hi));
      vec3 tinted = mix(mapped * hi, uCloudCol * (hi * 2.4), neutralDark);
      return mix(c, tinted, uRecolor);
    }
  
`+e.fragmentShader.replace(/gl_FragColor\s*=\s*([^;]+);/g,`vec4 _vfxOut = $1; gl_FragColor = vec4(vfxTint(_vfxOut.rgb), _vfxOut.a);`)),C.push(e),e}let E=new e.Matrix4,D=new e.Vector3,O=new e.Quaternion,k=new e.Vector3,A=new e.Euler,ne=new e.Vector3(0,1,0),j=new e.Vector3,M=new e.Vector3,N=new e.Vector3,P=new e.Vector3,F=new e.Vector3,I=new e.Vector3,L=`
    float hash21(vec2 p) {
      p = fract(p * vec2(234.34, 435.345));
      p += dot(p, p + 34.23);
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
      for (int i = 0; i < 3; i++) {
        v += amp * vnoise(p);
        p *= 2.07;
        amp *= 0.5;
      }
      return v;
    }
  `;function R(t){let n=0,r=0;for(let e=0;e<t.length;e++)n+=t[e].attributes.position.count,r+=t[e].index.count;let i=new Float32Array(n*3),a=new Float32Array(n*2),o=new Uint32Array(r),s=0,c=0;for(let e=0;e<t.length;e++){let n=t[e],r=n.attributes.position.array,l=n.attributes.uv.array,u=n.index.array;i.set(r,s*3),a.set(l,s*2);for(let e=0;e<u.length;e++)o[c+e]=u[e]+s;s+=n.attributes.position.count,c+=u.length,n.dispose()}let l=new e.BufferGeometry;return l.setAttribute(`position`,new e.BufferAttribute(i,3)),l.setAttribute(`uv`,new e.BufferAttribute(a,2)),l.setIndex(new e.BufferAttribute(o,1)),w(l)}function z(t,n){let r=new e.CircleGeometry(t*.5,n||16);return r.rotateX(-Math.PI/2),w(r)}function re(t,n,r,i){let a=[],o=[];for(let s=0;s<t.length-1;s++){let c=t[s],l=t[s+1],u=n[s],d=n[s+1];for(let t=0;t<r;t++){let n=t/r,f=new e.Vector3().lerpVectors(c,l,n);if(t>0){let e=i+s*37+t*13;f.x+=_(e)*.065,f.z+=_(e+7)*.065}a.push(f),o.push(e.MathUtils.lerp(u,d,n)*(t>0?.94+g(i+s*29+t)*.14:1))}}return a.push(t[t.length-1].clone()),o.push(n[n.length-1]),{pts:a,rads:o}}function ie(t,n,r,i,a){let o=t.length,s=r+1,c=o*s,l=new Float32Array(c*3),u=new Float32Array(c*3),d=new Float32Array(c*2),f=[],p=new e.Vector3(0,0,1),m=a===void 0?.24:a;for(let e=0;e<o;e++){let a=t[e];e===0?M.subVectors(t[1],t[0]).normalize():e===o-1?M.subVectors(t[e],t[e-1]).normalize():M.subVectors(t[e+1],t[e-1]).normalize(),N.copy(p).addScaledVector(M,-p.dot(M)),N.lengthSq()<1e-4&&N.set(1,0,0).addScaledVector(M,-M.x),N.normalize(),p.copy(N),P.crossVectors(M,N).normalize();let c=n[e],f=e/(o-1),h=(i||0)*f;for(let t=0;t<=r;t++){let n=t/r,i=n*Math.PI*2+h,o=1+m*Math.sin(i*3+f*12)+m*.58*Math.cos(i*5-f*16),p=Math.cos(i),g=Math.sin(i),_=p*N.x+g*P.x,v=p*N.y+g*P.y,y=p*N.z+g*P.z,b=e*s+t;l[b*3]=a.x+_*c*o,l[b*3+1]=a.y+v*c*o,l[b*3+2]=a.z+y*c*o,u[b*3]=_,u[b*3+1]=v,u[b*3+2]=y,d[b*2]=n,d[b*2+1]=f}}for(let e=0;e<o-1;e++)for(let t=0;t<r;t++){let n=e*s+t,r=(e+1)*s+t,i=(e+1)*s+(t+1),a=e*s+(t+1);f.push(n,a,r,a,i,r)}let h=new e.BufferGeometry;return h.setAttribute(`position`,new e.BufferAttribute(l,3)),h.setAttribute(`normal`,new e.BufferAttribute(u,3)),h.setAttribute(`uv`,new e.BufferAttribute(d,2)),h.setIndex(f),w(h)}function ae(t,n){let r=t.length,i=new Float32Array(r*2*3),a=new Float32Array(r*2*2),o=[];for(let e=0;e<r;e++){let o=t[e];e===0?M.subVectors(t[1],t[0]).normalize():e===r-1?M.subVectors(t[e],t[e-1]).normalize():M.subVectors(t[e+1],t[e-1]).normalize(),N.set(o.x,0,o.z),N.lengthSq()<1e-4&&N.set(1,0,0),N.normalize(),P.crossVectors(M,N).normalize();let s=n[e],c=e/(r-1),l=e*2;i[l*3]=o.x-P.x*s,i[l*3+1]=o.y-P.y*s,i[l*3+2]=o.z-P.z*s,i[(l+1)*3]=o.x+P.x*s,i[(l+1)*3+1]=o.y+P.y*s,i[(l+1)*3+2]=o.z+P.z*s,a[l*2]=0,a[l*2+1]=c,a[(l+1)*2]=1,a[(l+1)*2+1]=c}for(let e=0;e<r-1;e++){let t=e*2,n=t+1,r=t+2,i=t+3;o.push(t,n,r,n,i,r)}let s=new e.BufferGeometry;return s.setAttribute(`position`,new e.BufferAttribute(i,3)),s.setAttribute(`uv`,new e.BufferAttribute(a,2)),s.setIndex(o),s}function oe(t,n,r,i){let a=(n+1)*4,o=t*a,s=new Float32Array(o*3),c=new Float32Array(o*2),l=[];for(let e=0;e<t;e++){let t=e*a;for(let e=0;e<=n;e++){let r=e/n;for(let n=0;n<2;n++){let i=t+e*4+n*2;c[i*2]=0,c[i*2+1]=r,c[(i+1)*2]=1,c[(i+1)*2+1]=r}}for(let e=0;e<n;e++)for(let n=0;n<2;n++){let r=t+e*4+n*2,i=r+1,a=t+(e+1)*4+n*2,o=a+1;l.push(r,i,a,i,o,a)}}let u=new e.BufferGeometry;u.setAttribute(`position`,new e.BufferAttribute(s,3)),u.setAttribute(`uv`,new e.BufferAttribute(c,2)),u.setIndex(l),w(u);let d=new e.Mesh(u,r);d.frustumCulled=!1,d.renderOrder=i||4,p.add(d);let f=[];for(let t=0;t<=n;t++)f.push(new e.Vector3);return{mesh:d,maxBolts:t,segments:n,vertsPerBolt:a,scratchPts:f,hideSlot(e){let t=u.attributes.position.array,n=e*a*3,r=n+a*3;for(let e=n;e<r;e++)t[e]=0},writeSlot(e,t,n,r){let i=u.attributes.position.array,o=t.length,s=e*a*3;for(let e=0;e<o;e++){let a=t[e];e===0?M.subVectors(t[1],t[0]).normalize():e===o-1?M.subVectors(t[e],t[e-1]).normalize():M.subVectors(t[e+1],t[e-1]).normalize(),Math.abs(M.y)<.92?N.crossVectors(M,ne).normalize():N.set(1,0,0).cross(M).normalize(),P.crossVectors(M,N).normalize();let c=e/(o-1),l=n*(r?Math.sin(c*Math.PI)*.72+.28*(1-c*.5):1-c*.28),u=s+e*12;i[u]=a.x-N.x*l,i[u+1]=a.y-N.y*l,i[u+2]=a.z-N.z*l,i[u+3]=a.x+N.x*l,i[u+4]=a.y+N.y*l,i[u+5]=a.z+N.z*l,i[u+6]=a.x-P.x*l,i[u+7]=a.y-P.y*l,i[u+8]=a.z-P.z*l,i[u+9]=a.x+P.x*l,i[u+10]=a.y+P.y*l,i[u+11]=a.z+P.z*l}},commit(){u.attributes.position.needsUpdate=!0}}}function se(e,t,n,r,i,a){let o=e.length-1;e[0].copy(t),e[o].copy(n);let s=o,c=r,l=a|0;for(;s>1;){let t=s>>1;for(let n=0;n<o;n+=s){let a=e[n],o=e[n+s],u=e[n+t];l=l+7919|0,u.set((a.x+o.x)*.5+_(l)*c,Math.max(.03,(a.y+o.y)*.5+_(l+131)*c*.45+c/r*i),(a.z+o.z)*.5+_(l+263)*c)}s=t,c*=.56}}let ce=T(new e.ShaderMaterial({transparent:!0,depthWrite:!1,blending:e.AdditiveBlending,uniforms:{uTime:{value:0},uIntensity:{value:0},uRamp:{value:0}},vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,fragmentShader:`
      varying vec2 vUv;
      uniform float uTime;
      uniform float uIntensity;
      uniform float uRamp;
      ${L}
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float ang = atan(p.y, p.x);
        float n1 = fbm(p * 3.2 + vec2(uTime * 0.6, -uTime * 0.9));
        float n2 = fbm(vec2(ang * 2.5, r * 5.0 - uTime * 3.4));
        float pool = pow(clamp(1.0 - r * (0.92 + (n1 - 0.5) * 0.25), 0.0, 1.0), 1.85);
        float veins = smoothstep(0.60, 0.88, n2) * (1.0 - smoothstep(0.15, 0.95, r)) * (0.45 + 0.55 * uRamp);
        float alpha = (pool * 0.86 + veins * 0.52) * uIntensity * (1.0 - smoothstep(0.65, 1.0, r));
        vec3 col = mix(vec3(0.72, 0.02, 0.04), vec3(1.0, 0.12, 0.03), pool * 0.85 + uRamp * 0.3);
        col = mix(col, vec3(1.0, 0.42, 0.08), clamp(veins * 0.82 + pow(pool, 3.0) * 0.42 * uRamp, 0.0, 1.0));
        gl_FragColor = vec4(col * alpha, alpha);
      }
    `})),le=new e.Mesh(z(7.8,20),ce);le.position.y=.012,p.add(le);let ue=T(new e.ShaderMaterial({transparent:!0,depthWrite:!1,side:e.DoubleSide,blending:e.AdditiveBlending,uniforms:{uOpacity:{value:0},uHotness:{value:.9}},vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,fragmentShader:`
      varying vec2 vUv;
      uniform float uOpacity;
      uniform float uHotness;
      void main() {
        float edge = abs(vUv.x - 0.5) * 2.0;
        float core = (1.0 - smoothstep(0.0, 0.24, edge));
        float innerGlow = pow(clamp(1.0 - edge, 0.0, 1.0), 1.85);
        float outerAura = pow(clamp(1.0 - edge, 0.0, 1.0), 3.1) * 0.95;
        float ends = smoothstep(0.0, 0.10, vUv.y) * (1.0 - smoothstep(0.90, 1.0, vUv.y));
        vec3 col = vec3(1.0, 0.08, 0.02) * outerAura * 1.95;
        col += vec3(1.0, 0.42, 0.05) * innerGlow * 1.45;
        col = mix(col, vec3(0.95, 0.98, 1.0) * 2.2, core * uHotness);
        gl_FragColor = vec4(col, clamp(innerGlow + outerAura, 0.0, 1.0) * ends * uOpacity);
      }
    `})),de=s===0?10:16,et=s===0?4:6,tt=s===0?8:s===1?12:16,B=oe(de+et+tt,8,ue,5),nt=s===0?14:24,rt=w(new e.PlaneGeometry(.2,1.05));rt.rotateX(-Math.PI/2);let it=T(new e.ShaderMaterial({transparent:!0,depthWrite:!1,side:e.DoubleSide,blending:e.AdditiveBlending,uniforms:{uTime:{value:0},uOpacity:{value:0}},vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0); }`,fragmentShader:`
      varying vec2 vUv;
      uniform float uTime;
      uniform float uOpacity;
      ${L}
      void main() {
        float bend = sin(vUv.y * 4.5 - uTime * 7.5) * 0.18;
        float xDist = abs(vUv.x - 0.5 + bend);
        float n = vnoise(vec2(vUv.x * 4.0, vUv.y * 5.0 - uTime * 3.5));
        float xMask = (1.0 - smoothstep(0.0, 0.40 * (1.0 - vUv.y * 0.45), xDist));
        float yMask = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.20, 1.0, vUv.y));
        vec3 col = mix(vec3(0.65, 0.02, 0.04), vec3(1.0, 0.24, 0.05), yMask * xMask);
        gl_FragColor = vec4(col * 1.15, xMask * yMask * (0.65 + 0.35 * n) * uOpacity);
      }
    `})),at=new e.InstancedMesh(rt,it,nt);at.frustumCulled=!1,p.add(at);let ot=[];for(let e=0;e<nt;e++)ot.push({angle:g(103+e*17)*Math.PI*2,rStart:2.35+g(104+e*19)*1.85,speed:.78+g(105+e*23)*.52,phase:g(106+e*29),len:.65+g(107+e*31)*.65});let V=new e.Vector3(3.4,11.04,-.82),st=s===0?18:s===1?26:36,ct=w(new e.SphereGeometry(1,s===0?8:10,s===0?6:7));{let e=ct.attributes.position;for(let t=0;t<e.count;t++){let n=e.getX(t),r=e.getY(t),i=e.getZ(t),a=1+.22*Math.sin(n*3.5+i*2.5)+.14*Math.cos(r*4.2-n*2.8),o=r<0?r*.46:r*.85;e.setXYZ(t,n*a*1.45,o*a,i*a*1.25)}ct.computeVertexNormals()}let lt=T(new e.ShaderMaterial({transparent:!0,depthWrite:!0,side:e.FrontSide,uniforms:{uTime:{value:0},uOpacity:{value:0},uFlash:{value:0},uCharge:{value:0}},vertexShader:`
      varying vec3 vGroupPos;
      varying vec3 vNormalGroup;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        // Group-local coordinates so spawning/moving/rotating vfx.group works anywhere in a 3D game!
        vec4 gp = instanceMatrix * vec4(position, 1.0);
        vGroupPos = gp.xyz;
        vNormalGroup = normalize(mat3(instanceMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * gp;
      }
    `,fragmentShader:`
      varying vec3 vGroupPos;
      varying vec3 vNormalGroup;
      varying vec3 vLocalPos;
      uniform float uTime;
      uniform float uOpacity;
      uniform float uFlash;
      uniform float uCharge;
      ${L}
      void main() {
        vec3 N = normalize(vNormalGroup);
        float n = fbm(vLocalPos.xz * 1.6 + vec2(uTime * 0.55, -uTime * 0.4));
        vec3 eyePos = vec3(3.40, 10.6, -0.82);
        vec3 toEye = normalize(eyePos - vGroupPos);
        float distEye = length(vGroupPos.xz - eyePos.xz);
        float underLight = (1.0 - smoothstep(-0.75, 0.35, N.y)) * (1.0 - smoothstep(1.25, 9.5, distEye));
        float eyeRim = pow(max(dot(N, toEye), 0.0), 1.6) * (1.0 - smoothstep(1.1, 8.0, distEye));

        vec3 darkAsh = vec3(0.032, 0.026, 0.046);
        vec3 bruiseGrey = vec3(0.085, 0.068, 0.105);
        vec3 bloodBrimstone = vec3(0.72, 0.12, 0.04);
        vec3 hellAmber = vec3(1.0, 0.42, 0.09) * (1.25 + uFlash * 0.85);

        float topStep = smoothstep(0.25, 0.72, N.y * 0.5 + 0.5 + (n - 0.5) * 0.35);
        vec3 col = mix(darkAsh, bruiseGrey, topStep * 0.75);
        col = mix(col, bloodBrimstone, clamp(underLight * (0.55 + uCharge * 0.45) + eyeRim * 0.45, 0.0, 1.0));
        col += hellAmber * clamp(pow(underLight * eyeRim, 1.4) * (0.6 + uFlash * 1.2) + smoothstep(0.74, 0.92, n) * eyeRim * (0.4 + uFlash * 0.9), 0.0, 1.0);
        gl_FragColor = vec4(col, uOpacity);
      }
    `})),H=new e.InstancedMesh(ct,lt,st);H.frustumCulled=!1,H.renderOrder=2,p.add(H);let ut=[];for(let e=0;e<st;e++){let t=e<st/3?0:e<st*2/3?1:2,n=Math.max(1,Math.floor(st/3)),r=e%n/n*Math.PI*2+t*.38+_(601+e*7)*.18,i=t===0?1.6+g(602+e*11)*1.1:t===1?3.4+g(602+e*11)*1.7:5.75+g(602+e*11)*2.5;ut.push({ang:r,rad:i,yOff:t*.42+_(603+e*13)*.32,sx:(t===0?1.12:t===1?1.68:2.34)*(.82+g(604+e*17)*.45),sy:(t===0?.95:t===1?1.25:1.6)*(.85+g(605+e*19)*.35),sz:(t===0?1:t===1?1.5:2.1)*(.82+g(606+e*23)*.45),spin:(t===0?.95:t===1?.58:.34)*(.88+g(607+e*29)*.25)})}let dt=s===0?14:26,en=w(new e.OctahedronGeometry(.13,0));en.scale(1.15,.78,.85);let tn=T(new e.ShaderMaterial({transparent:!0,uniforms:{uOpacity:{value:1},uCharge:{value:0}},vertexShader:`
      varying vec3 vNormView;
      varying vec3 vViewPos;
      void main() {
        vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormView = normalize(normalMatrix * mat3(instanceMatrix) * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,fragmentShader:`
      varying vec3 vNormView;
      varying vec3 vViewPos;
      uniform float uOpacity;
      uniform float uCharge;
      void main() {
        float rim = pow(1.0 - abs(dot(normalize(vNormView), normalize(vViewPos))), 1.65);
        vec3 base = vec3(0.045, 0.012, 0.022);
        vec3 rimCol = mix(vec3(0.95, 0.10, 0.02), vec3(1.0, 0.65, 0.18), uCharge * 0.65) * (1.2 + uCharge * 0.6);
        gl_FragColor = vec4(mix(base, rimCol, smoothstep(0.30, 0.78, rim)), uOpacity);
      }
    `})),nn=new e.InstancedMesh(en,tn,dt);nn.frustumCulled=!1,p.add(nn);let rn=[];for(let e=0;e<dt;e++)rn.push({ang:g(310+e*11)*Math.PI*2,rad:.55+g(311+e*13)*2.55,maxLift:.45+g(312+e*17)*1.45,scale:.55+g(313+e*19)*1.15,rotSpd:_(314+e*23)*4.5,blastSpd:3.5+g(315+e*29)*4.8});let U=new e.Group;U.position.set(V.x,V.y+.15,V.z);let an=w(new e.CylinderGeometry(5.8,1.15,2.45,s===0?24:36,4,!0)),on=T(new e.ShaderMaterial({transparent:!0,depthWrite:!1,side:e.DoubleSide,uniforms:{uTime:{value:0},uIntensity:{value:0},uPop:{value:0},uCharge:{value:0}},vertexShader:`
      varying vec2 vUv;
      uniform float uTime;
      void main() {
        vUv = uv;
        float ang = uv.x * 6.283185;
        float gust = sin(ang * 5.0 - uTime * 3.8 + uv.y * 6.0) * 0.42 + cos(ang * 9.0 + uTime * 2.5) * 0.22;
        vec3 p = position;
        p.xz *= (1.0 + gust * 0.08 * uv.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,fragmentShader:`
      varying vec2 vUv;
      uniform float uTime;
      uniform float uIntensity;
      uniform float uPop;
      uniform float uCharge;
      ${L}
      void main() {
        float swirlX = vUv.x * 6.0 - uTime * (1.2 + uCharge * 1.1) + vUv.y * 2.4;
        float n1 = fbm(vec2(swirlX, vUv.y * 3.8 + uTime * 1.6));
        float n2 = fbm(vec2(swirlX * 2.1, vUv.y * 6.5 - uTime * 2.8));
        float verticalMask = smoothstep(0.0, 0.22, vUv.y) * (1.0 - smoothstep(0.18, 1.0, vUv.y));
        float cloudCut = smoothstep(0.18, 0.72, n1);
        float brimstoneVein = smoothstep(0.68, 0.90, n2) * (1.0 - smoothstep(0.05, 0.85, vUv.y)) * (0.55 + uCharge * 0.45 + uPop * 0.85);
        float throatFire = (1.0 - smoothstep(0.02, 0.32, vUv.y)) * (0.45 + uCharge * 0.45 + uPop * 0.65);

        vec3 voidCloud = vec3(0.020, 0.015, 0.032);
        vec3 crimsonAsh = vec3(0.55, 0.06, 0.03);
        vec3 emberGlow = vec3(1.0, 0.28, 0.05) * (1.25 + uPop * 0.55);
        vec3 goldSpark = vec3(1.0, 0.80, 0.34) * 1.6;

        vec3 col = mix(voidCloud, crimsonAsh, cloudCut * 0.65);
        col = mix(col, emberGlow, clamp(throatFire * 0.85 + brimstoneVein * 0.9, 0.0, 1.0));
        col = mix(col, goldSpark, pow(brimstoneVein, 2.4) * 0.75);
        float alpha = clamp(verticalMask * (0.45 + 0.55 * cloudCut) + brimstoneVein * 0.35, 0.0, 0.94) * uIntensity;
        gl_FragColor = vec4(col, alpha);
      }
    `})),sn=new e.Mesh(an,on);sn.position.y=1.25,sn.renderOrder=3,U.add(sn);let cn=T(new e.ShaderMaterial({transparent:!0,depthWrite:!1,side:e.DoubleSide,uniforms:{uTime:{value:0},uIntensity:{value:0},uPop:{value:0}},vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,fragmentShader:`
      varying vec2 vUv;
      uniform float uTime;
      uniform float uIntensity;
      uniform float uPop;
      ${L}
      void main() {
        float n = fbm(vec2(vUv.x * 2.5, vUv.y * 8.0 - uTime * 7.5));
        float edge = abs(vUv.x - 0.5) * 2.0;
        float ribbon = (1.0 - smoothstep(0.18, 1.0, edge)) * smoothstep(0.0, 0.14, vUv.y) * (1.0 - smoothstep(0.72, 1.0, vUv.y));
        float windStreak = smoothstep(0.26, 0.76, n);
        float rimGlow = smoothstep(0.55, 0.92, edge) * windStreak;
        vec3 darkWind = vec3(0.055, 0.042, 0.072);
        vec3 rustWind = vec3(0.85, 0.16, 0.04) * (1.15 + uPop * 0.55);
        vec3 amberEdge = vec3(1.0, 0.62, 0.18) * (1.45 + uPop * 0.5);
        vec3 col = mix(darkWind, rustWind, clamp(windStreak * 0.72, 0.0, 1.0));
        col = mix(col, amberEdge, clamp(rimGlow * 0.85, 0.0, 1.0));
        gl_FragColor = vec4(col, ribbon * (0.35 + 0.65 * windStreak) * uIntensity);
      }
    `})),ln=[],un=s===0?6:10;for(let t=0;t<un;t++){let n=s===0?22:28,r=[],i=[],a=t%3,o=7.4-a*1.5+_(501+t*13)*.9,c=1.15+a*.55,l=t/un*Math.PI*2,u=Math.PI*(1.35+g(502+t*17)*.85),d=2-a*.55+_(503+t*19)*.4,f=-.2+a*.28;for(let s=0;s<=n;s++){let p=s/n,m=e.MathUtils.lerp(o,c,ee(p)),h=l+p*u,g=e.MathUtils.lerp(d,f,p)+Math.sin(p*Math.PI*2+t)*.28;r.push(new e.Vector3(Math.cos(h)*m,g,Math.sin(h)*m)),i.push((.55+a*.18)*Math.sin(p*Math.PI)+.06)}ln.push(ae(r,i))}let dn=new e.Mesh(R(ln),cn);dn.renderOrder=4,U.add(dn),p.add(U);let er=[[[3.4,11.04,-.82],[2.65,9.72,-.58],[1.85,8.35,-.24],[.65,7,.22],[-.68,5.88,.42],[.28,4.75,.26],[1.32,3.75,-.1],[.72,2.72,.12],[.38,1.68,.08],[.16,.76,.03],[0,.04,0]],[[3.4,11.04,-.82],[2.95,9.64,-.3],[1.55,8.24,.22],[1.25,6.88,-.32],[-.18,5.64,-.14],[-1.02,4.48,.34],[.32,3.48,.38],[.96,2.48,-.16],[-.24,1.56,.06],[.12,.72,-.03],[0,.04,0]],[[3.4,11.04,-.82],[2.42,9.7,-.6],[1.18,8.32,-.08],[-.82,6.96,.35],[-.1,5.72,-.26],[1.38,4.56,-.36],[.48,3.52,.28],[-.58,2.52,.24],[.52,1.6,-.1],[.15,.76,.04],[0,.04,0]],[[3.4,11.04,-.82],[2.25,9.68,.06],[2.65,8.28,-.48],[.88,6.92,-.18],[.16,5.68,.48],[-.74,4.52,.16],[.58,3.44,-.32],[1.18,2.44,.14],[.24,1.48,.16],[-.12,.68,-.05],[0,.04,0]],[[3.4,11.04,-.82],[2.9,9.6,-.44],[1.6,8.2,-.36],[.14,6.84,.32],[1.02,5.6,.42],[-.56,4.44,-.18],[-.86,3.36,.2],[.64,2.36,.32],[.72,1.48,-.12],[.09,.68,.03],[0,.04,0]],[[3.4,11.04,-.82],[2.56,9.68,-.26],[1.36,8.32,.32],[-.42,6.92,-.2],[-.96,5.76,.26],[.5,4.6,.36],[1.16,3.56,-.26],[.12,2.56,-.28],[-.36,1.6,.12],[.2,.72,.06],[0,.04,0]]],tr=[[.52,.78,.72,.6,.5,.44,.38,.32,.25,.16,.09],[.48,.72,.64,.68,.46,.52,.34,.36,.22,.15,.09],[.54,.78,.66,.58,.44,.52,.36,.31,.26,.17,.09],[.48,.74,.72,.56,.58,.43,.44,.29,.22,.15,.09],[.5,.8,.62,.58,.5,.4,.46,.32,.24,.16,.09],[.5,.75,.68,.6,.48,.54,.36,.31,.25,.16,.09]],W=T(new e.ShaderMaterial({transparent:!0,depthWrite:!0,side:e.FrontSide,uniforms:{uTime:{value:0},uReveal:{value:1},uErode:{value:0},uOpacity:{value:1},uRimBoost:{value:1},uBeatSalt:{value:0}},vertexShader:`
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      uniform float uTime;
      uniform float uBeatSalt;
      void main() {
        vUv = uv;
        float crackle = sin(uv.y * 34.0 - uTime * 38.0 + uBeatSalt) * cos(uv.x * 12.566 + uBeatSalt * 1.7);
        vec3 displaced = position + normal * (crackle * 0.036 * (1.0 - uv.y * 0.42));
        vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,fragmentShader:`
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      uniform float uTime;
      uniform float uReveal;
      uniform float uErode;
      uniform float uOpacity;
      uniform float uRimBoost;
      uniform float uBeatSalt;
      ${L}
      void main() {
        if (vUv.y > uReveal) discard;
        vec3 V = normalize(vViewPos);
        vec3 N = normalize(vNormalView);
        float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);

        float n = fbm(vec2(vUv.x * 5.2 + uBeatSalt * 0.37, vUv.y * 10.0 - uTime * 5.4));
        float nDeep = fbm(vec2(vUv.x * 3.8 + V.x * 0.4, vUv.y * 7.5 - uTime * 3.2));
        float topTatter = smoothstep(0.0, 0.15, vUv.y) * 0.42 + 0.58;
        float erodeMask = n * topTatter - uErode * 0.96;
        if (erodeMask < 0.08) discard;

        float rim = pow(1.0 - ndv, 2.45);
        float sharpRim = smoothstep(0.36, 0.66, rim + (n - 0.5) * 0.20);
        float hotRim = smoothstep(0.76, 0.95, rim + (n - 0.5) * 0.14);

        float erodeActive = smoothstep(0.02, 0.12, uErode);
        float erodeCrimson = (1.0 - smoothstep(0.08, 0.155, erodeMask)) * erodeActive;
        float erodeHotTip = (1.0 - smoothstep(0.08, 0.105, erodeMask)) * erodeActive;

        float innerVein = smoothstep(0.72, 0.90, n) * (1.0 - sharpRim) * 0.32;
        vec3 voidDepth = mix(vec3(0.018, 0.002, 0.006), vec3(0.085, 0.012, 0.115), smoothstep(0.45, 0.85, nDeep) * 0.65);
        vec3 coreCol = voidDepth + vec3(0.50, 0.018, 0.022) * innerVein;
        vec3 rimCol = vec3(1.0, 0.09, 0.02) * (1.50 * uRimBoost);
        vec3 hotCol = vec3(1.0, 0.80, 0.28) * (1.72 * uRimBoost);

        vec3 col = mix(coreCol, rimCol, clamp(sharpRim + erodeCrimson * 1.15, 0.0, 1.0));
        col = mix(col, hotCol, clamp(hotRim * 0.72 + erodeHotTip * 0.85, 0.0, 1.0));
        float tipHeat = smoothstep(0.80, 1.0, vUv.y);
        col = mix(col, vec3(1.0, 0.68, 0.18) * 1.48, tipHeat * 0.65);

        float throatFade = smoothstep(0.0, 0.07, vUv.y);
        gl_FragColor = vec4(col, uOpacity * throatFade);
      }
    `})),nr=T(new e.ShaderMaterial({transparent:!0,depthWrite:!1,side:e.DoubleSide,uniforms:{uTime:{value:0},uOpacity:{value:1},uErode:{value:0},uSegStart:{value:.1},uSegLen:{value:.5}},vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,fragmentShader:`
      varying vec2 vUv;
      uniform float uTime;
      uniform float uOpacity;
      uniform float uErode;
      uniform float uSegStart;
      uniform float uSegLen;
      ${L}
      void main() {
        float d = fract(vUv.y - uSegStart);
        float segMask = smoothstep(0.0, 0.07, d) * (1.0 - smoothstep(uSegLen - 0.09, uSegLen, d));
        if (segMask < 0.02) discard;
        float n = fbm(vec2(vUv.x * 2.5, vUv.y * 11.0 - uTime * 7.5));
        float edge = abs(vUv.x - 0.5) * 2.0;
        float cut = n - uErode * 0.98;
        if (cut < 0.14) discard;
        float rim = smoothstep(0.45, 0.88, edge);
        float burn = (1.0 - smoothstep(0.14, 0.22, cut)) * smoothstep(0.02, 0.15, uErode);
        vec3 col = mix(vec3(0.03, 0.003, 0.008), vec3(1.0, 0.11, 0.02) * 1.55, clamp(rim + burn, 0.0, 1.0));
        col += vec3(1.0, 0.72, 0.22) * burn * 0.75;
        gl_FragColor = vec4(col, (1.0 - smoothstep(0.75, 1.0, edge)) * segMask * uOpacity);
      }
    `})),rr=er.length,ir=[],ar=[],or=[];for(let t=0;t<rr;t++){let n=re(er[t].map(t=>new e.Vector3(t[0],t[1],t[2])),tr[t],s===0?2:3,1200+t*97),r=ie(n.pts,n.rads,s===0?10:12,2.4+t*.5,.26),i=new e.Mesh(r,W);i.renderOrder=2,i.visible=!1,p.add(i),ir.push(i);let a=[];for(let t=0;t<=16;t++){let r=t/16*(n.pts.length-1),i=Math.floor(r),o=Math.min(n.pts.length-1,i+1);a.push(new e.Vector3().lerpVectors(n.pts[i],n.pts[o],r-i))}or.push(a);let o=[],c=[];for(let r=0;r<n.pts.length;r++){let i=r/(n.pts.length-1),a=n.pts[r],s=i*Math.PI*3.8+t*1.4,l=n.rads[r]*1.18+.08;o.push(new e.Vector3(a.x+Math.cos(s)*l,a.y,a.z+Math.sin(s)*l)),c.push(.11*Math.sin(i*Math.PI)+.025)}let l=new e.Mesh(w(ae(o,c)),nr);l.renderOrder=3,l.visible=!1,p.add(l),ar.push(l)}let sr=T(new e.ShaderMaterial({transparent:!0,depthWrite:!1,side:e.DoubleSide,blending:e.AdditiveBlending,uniforms:{uOpacity:{value:1},uReveal:{value:1},uBoost:{value:1}},vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,fragmentShader:`
      varying vec2 vUv;
      uniform float uOpacity;
      uniform float uReveal;
      uniform float uBoost;
      void main() {
        if (vUv.y > uReveal) discard;
        float edge = abs(vUv.x - 0.5) * 2.0;
        float coldIgnition = (1.0 - smoothstep(0.0, 0.10, edge));
        float whiteCore = (1.0 - smoothstep(0.02, 0.25, edge));
        float orangeMid = (1.0 - smoothstep(0.12, 0.56, edge));
        float redAura = pow(clamp(1.0 - edge, 0.0, 1.0), 1.95);
        vec3 col = vec3(1.0, 0.08, 0.02) * redAura * 2.15;
        col = mix(col, vec3(1.0, 0.52, 0.05) * 1.75, orangeMid);
        col = mix(col, vec3(1.0, 0.96, 0.80) * 2.2, whiteCore);
        col = mix(col, vec3(0.92, 0.98, 1.0) * 2.5, coldIgnition * 0.75);
        gl_FragColor = vec4(col * uBoost, clamp(redAura * 1.15, 0.0, 1.0) * uOpacity);
      }
    `})),cr=s===0?3:4,lr=[.36,.23,.165,.13],ur=oe(cr,16,sr,4),dr=T(new e.ShaderMaterial({transparent:!0,depthWrite:!1,side:e.DoubleSide,blending:e.AdditiveBlending,uniforms:{uOpacity:{value:1}},vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,fragmentShader:`
      varying vec2 vUv;
      uniform float uOpacity;
      void main() {
        float edge = abs(vUv.x - 0.5) * 2.0;
        float core = (1.0 - smoothstep(0.02, 0.24, edge));
        float mid = (1.0 - smoothstep(0.14, 0.58, edge));
        float aura = pow(clamp(1.0 - edge, 0.0, 1.0), 1.9);
        float ends = smoothstep(0.0, 0.04, vUv.y) * (1.0 - smoothstep(0.96, 1.0, vUv.y));
        vec3 col = vec3(1.0, 0.09, 0.02) * aura * 2.15;
        col = mix(col, vec3(1.0, 0.50, 0.06) * 1.75, mid);
        col = mix(col, vec3(0.96, 0.98, 1.0) * 2.2, core);
        gl_FragColor = vec4(col, clamp(aura * 1.15, 0.0, 1.0) * ends * uOpacity);
      }
    `})),ei=s===0?6:10,ti=[{start:1.57,end:3.61,top:new e.Vector3(1.25,10.85,-2.05),ground:new e.Vector3(-3.15,.04,-.95),seed:8101},{start:1.63,end:3.67,top:new e.Vector3(5.65,10.82,.65),ground:new e.Vector3(3.15,.04,1.25),seed:8209}],G=oe(ei+ti.length,8,dr,4),ni=T(new e.ShaderMaterial({transparent:!0,depthWrite:!1,side:e.DoubleSide,blending:e.AdditiveBlending,uniforms:{uOpacity:{value:0}},vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0); }`,fragmentShader:`
      varying vec2 vUv;
      uniform float uOpacity;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float ang = atan(p.y, p.x);
        float star = 0.55 + 0.45 * pow(abs(sin(ang * 4.0)), 1.6);
        float g = pow(clamp(1.0 - r / (0.68 + 0.32 * star), 0.0, 1.0), 1.9);
        float c = pow(clamp(1.0 - r * 2.6, 0.0, 1.0), 2.2);
        vec3 col = mix(vec3(1.0, 0.10, 0.02), vec3(1.0, 0.58, 0.08), g) * 1.5;
        col = mix(col, vec3(1.0, 0.95, 0.72) * 1.85, c);
        gl_FragColor = vec4(col, g * uOpacity);
      }
    `})),K=new e.InstancedMesh(z(2.3,14),ni,ti.length);K.frustumCulled=!1,K.renderOrder=3,p.add(K);let ri=w(new e.CylinderGeometry(1.42,.82,.52,s===0?24:36,2,!0)),ii=T(new e.ShaderMaterial({transparent:!0,depthWrite:!1,side:e.DoubleSide,uniforms:{uTime:{value:0},uProgress:{value:0},uOpacity:{value:0}},vertexShader:`
      varying vec2 vUv;
      uniform float uTime;
      void main() {
        vUv = uv;
        float ang = uv.x * 6.283185;
        float teeth = (abs(sin(ang * 7.0 + 0.5)) * 0.34 + abs(cos(ang * 11.0 - 0.9)) * 0.22) * uv.y;
        vec3 p = position;
        p.xz *= (1.0 + teeth);
        p.y += teeth * 0.45;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,fragmentShader:`
      varying vec2 vUv;
      uniform float uTime;
      uniform float uProgress;
      uniform float uOpacity;
      ${L}
      void main() {
        float n = fbm(vec2(vUv.x * 9.0, vUv.y * 3.5 - uTime * 6.0));
        float cut = n * (1.0 - vUv.y * 0.35) - uProgress * 0.72;
        if (cut < 0.08) discard;
        float topRim = smoothstep(0.62, 0.96, vUv.y + (n - 0.5) * 0.22);
        float erodeCrimson = (1.0 - smoothstep(0.08, 0.14, cut));
        float hotEdge = (1.0 - smoothstep(0.08, 0.098, cut));
        vec3 col = mix(vec3(0.022, 0.002, 0.008), vec3(1.0, 0.09, 0.02) * 1.55, clamp(topRim + erodeCrimson * 1.15, 0.0, 1.0));
        col += vec3(1.0, 0.72, 0.20) * hotEdge * 0.85;
        gl_FragColor = vec4(col, smoothstep(0.0, 0.22, vUv.y) * uOpacity);
      }
    `})),q=new e.Mesh(ri,ii);q.position.y=.2,q.renderOrder=3,p.add(q);let ai=s===0?10:14,oi=w(new e.ConeGeometry(.28,.56,4,1));oi.scale(1.35,1,.42);let si=T(new e.ShaderMaterial({transparent:!1,uniforms:{uHeat:{value:1}},vertexShader:`
      varying vec2 vUv;
      varying vec3 vNormView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormView = normalize(normalMatrix * mat3(instanceMatrix) * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,fragmentShader:`
      varying vec2 vUv;
      varying vec3 vNormView;
      varying vec3 vViewPos;
      uniform float uHeat;
      void main() {
        float rim = pow(1.0 - abs(dot(normalize(vNormView), normalize(vViewPos))), 2.1);
        float baseFissure = (1.0 - smoothstep(0.0, 0.24, vUv.y)) * uHeat;
        vec3 rock = vec3(0.038, 0.012, 0.018);
        vec3 lava = vec3(1.0, 0.14, 0.02) * 1.4;
        gl_FragColor = vec4(mix(rock, lava, clamp(baseFissure * 0.85 + smoothstep(0.68, 0.94, rim) * uHeat * 0.55, 0.0, 1.0)), 1.0);
      }
    `})),J=new e.InstancedMesh(oi,si,ai);J.frustumCulled=!1,J.renderOrder=2,p.add(J);let ci=[],Y=[.45,2.05,3.65,5.15];for(let e=0;e<ai;e++){let t=Y[e%Y.length];ci.push({ang:t+_(710+e*7)*.42,r:1.55+g(711+e*11)*.95,sx:.65+g(712+e*13)*1.05,sy:.45+g(713+e*17)*.95,sz:.55+g(714+e*19)*.75,tiltOut:.52+g(715+e*23)*.48})}let li=s===0?22:42,X=w(new e.OctahedronGeometry(.11,0));X.scale(.42,2.1,.42);let ui=T(new e.ShaderMaterial({transparent:!0,uniforms:{uOpacity:{value:0}},vertexShader:`
      varying vec3 vNormView;
      varying vec3 vViewPos;
      void main() {
        vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormView = normalize(normalMatrix * mat3(instanceMatrix) * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,fragmentShader:`
      varying vec3 vNormView;
      varying vec3 vViewPos;
      uniform float uOpacity;
      void main() {
        float rim = pow(1.0 - abs(dot(normalize(vNormView), normalize(vViewPos))), 1.5);
        gl_FragColor = vec4(mix(vec3(0.04, 0.005, 0.015), vec3(1.0, 0.35, 0.06) * 1.65, smoothstep(0.28, 0.75, rim)), uOpacity);
      }
    `})),di=new e.InstancedMesh(X,ui,li);di.frustumCulled=!1,p.add(di);let ea=[];for(let e=0;e<li;e++){let t=g(910+e*7),n=g(911+e*11)*Math.PI*2,r=1.1+g(912+e*13)*2.6;ea.push({spineIdx:Math.min(16,Math.floor(t*16)),vx:Math.cos(n)*r,vy:.4+g(913+e*17)*1.4,vz:Math.sin(n)*r,rx:_(914+e*19)*8,ry:_(915+e*23)*8,scale:.55+g(916+e*29)*.95,delay:t*.22})}let ta=function(){let t=new Float32Array([0,0,.085,-.44,.13,-.015,.44,.13,-.015,0,.44,.062,0,1,0,0,0,-.085,0,.44,-.062]),n=new Float32Array([0,0,1,.14,1,.14,0,.46,1,1,0,0,0,.46]),r=[0,2,3,0,3,1,3,2,4,1,3,4,5,6,2,5,1,6,6,4,2,1,4,6],i=new e.BufferGeometry;return i.setAttribute(`position`,new e.BufferAttribute(t,3)),i.setAttribute(`uv`,new e.BufferAttribute(n,2)),i.setIndex(r),i.computeVertexNormals(),w(i)}(),na=T(new e.ShaderMaterial({transparent:!0,depthWrite:!0,side:e.DoubleSide,uniforms:{uTime:{value:0},uErode:{value:0},uOpacity:{value:1},uRimBoost:{value:1}},vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0); }`,fragmentShader:`
      varying vec2 vUv;
      uniform float uTime;
      uniform float uErode;
      uniform float uOpacity;
      uniform float uRimBoost;
      ${L}
      void main() {
        float n = fbm(vec2(vUv.x * 4.2, vUv.y * 5.8 - uTime * 2.8));
        float cut = (1.0 - vUv.y * 0.56) + (n - 0.5) * 0.58 - uErode * 1.12;
        if (cut < 0.0) discard;
        float rim = smoothstep(0.66, 0.92, vUv.x + (n - 0.5) * 0.14);
        float innerCrack = smoothstep(0.76, 0.90, n) * (1.0 - vUv.x) * (1.0 - smoothstep(0.12, 0.85, vUv.y)) * 0.65;
        float tipGlow = smoothstep(0.76, 0.99, vUv.y);
        float baseHeat = (1.0 - smoothstep(0.0, 0.28, vUv.y));
        float erodeActive = smoothstep(0.02, 0.12, uErode);
        float erodeCrimson = (1.0 - smoothstep(0.0, 0.18, cut)) * erodeActive;
        float erodeHot = (1.0 - smoothstep(0.0, 0.06, cut)) * erodeActive;
        vec3 col = mix(vec3(0.022, 0.002, 0.008), vec3(1.0, 0.10, 0.02) * (1.58 * uRimBoost), clamp(rim + innerCrack + tipGlow * 0.8 + erodeCrimson * 1.15, 0.0, 1.0));
        col = mix(col, vec3(1.0, 0.52, 0.05) * 1.55, baseHeat * 0.82);
        col = mix(col, vec3(1.0, 0.94, 0.58) * 1.75, clamp(baseHeat * (1.0 - vUv.x) * 0.55 + erodeHot * 0.85, 0.0, 1.0));
        gl_FragColor = vec4(col, uOpacity);
      }
    `})),ra=s===0?14:20,Z=new e.InstancedMesh(ta,na,ra);Z.frustumCulled=!1,Z.renderOrder=3,p.add(Z);let ia=[[{angle:2.75,tilt:1.06,len:4.55,width:.56,rOff:.34},{angle:.32,tilt:1.24,len:4.35,width:.54,rOff:.36},{angle:5.55,tilt:1.12,len:3.9,width:.5,rOff:.34}],[{angle:2.15,tilt:1.22,len:4.65,width:.58,rOff:.34},{angle:5.95,tilt:.98,len:4.4,width:.52,rOff:.36},{angle:3.85,tilt:1.16,len:3.75,width:.48,rOff:.34}],[{angle:.85,tilt:1.18,len:4.7,width:.58,rOff:.36},{angle:3.25,tilt:1.02,len:4.25,width:.54,rOff:.34},{angle:4.85,tilt:1.25,len:3.95,width:.5,rOff:.34}],[{angle:1.55,tilt:1.14,len:4.5,width:.56,rOff:.35},{angle:4.3,tilt:1.2,len:4.3,width:.52,rOff:.36},{angle:6.1,tilt:.94,len:3.85,width:.48,rOff:.34}]],aa=T(new e.ShaderMaterial({transparent:!0,depthWrite:!1,side:e.DoubleSide,blending:e.AdditiveBlending,uniforms:{uTime:{value:0},uIntensity:{value:0}},vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,fragmentShader:`
      varying vec2 vUv;
      uniform float uTime;
      uniform float uIntensity;
      ${L}
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float n = fbm(p * 3.0 + uTime * 2.0);
        float outerRed = pow(clamp(1.0 - r, 0.0, 1.0), 1.65) * (0.85 + 0.15 * n);
        float innerOrange = pow(clamp(1.0 - r * 2.05, 0.0, 1.0), 1.8);
        float whiteHot = pow(clamp(1.0 - r * 4.2, 0.0, 1.0), 2.2);
        vec3 col = vec3(0.95, 0.07, 0.02) * outerRed * 0.95 + vec3(1.0, 0.44, 0.04) * innerOrange * 1.18 + vec3(1.0, 0.94, 0.65) * whiteHot * 1.12;
        gl_FragColor = vec4(col, clamp(outerRed * 0.85 + innerOrange * 0.5, 0.0, 1.0) * uIntensity);
      }
    `})),oa=new e.Mesh(z(8.2,20),aa);oa.position.y=.022,oa.renderOrder=2,p.add(oa);let sa=T(new e.ShaderMaterial({transparent:!0,depthWrite:!1,depthTest:!1,side:e.DoubleSide,blending:e.AdditiveBlending,uniforms:{uTime:{value:0},uIntensity:{value:0}},vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,fragmentShader:`
      varying vec2 vUv;
      uniform float uTime;
      uniform float uIntensity;
      ${L}
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float ang = atan(p.y, p.x);
        float star = 0.60 + 0.40 * pow(abs(sin(ang * 5.0 + uTime * 7.0)), 1.6) * (0.7 + 0.3 * cos(ang * 9.0 - uTime * 10.0));
        float n = fbm(p * 3.8 + uTime * 3.2);
        float hot = pow(clamp(1.0 - r / (0.72 + 0.28 * star), 0.0, 1.0), 1.85);
        float whiteCenter = pow(clamp(1.0 - r * 2.35, 0.0, 1.0), 2.2);
        vec3 col = mix(vec3(1.0, 0.16, 0.02), vec3(1.0, 0.56, 0.06), hot);
        col = mix(col, vec3(0.98, 0.98, 0.88), whiteCenter);
        gl_FragColor = vec4(col * 1.2, hot * (0.78 + 0.22 * n) * uIntensity);
      }
    `})),ca=[];{let t=new e.PlaneGeometry(3.2,3.2);t.rotateX(-Math.PI/2),t.translate(0,.08,0),ca.push(t);for(let t=0;t<3;t++){let n=new e.PlaneGeometry(2.2,1.85);n.rotateY(Math.PI/3*t+.2),n.translate(0,.58,0),ca.push(n)}}let la=new e.Mesh(R(ca),sa);la.renderOrder=6,p.add(la);let ua=s===0?8:12,da=T(new e.ShaderMaterial({transparent:!0,depthWrite:!1,side:e.DoubleSide,blending:e.AdditiveBlending,uniforms:{uOpacity:{value:0}},vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0); }`,fragmentShader:`
      varying vec2 vUv;
      uniform float uOpacity;
      void main() {
        float core = (1.0 - vUv.x) * (1.0 - vUv.y * 0.65);
        float tip = (1.0 - smoothstep(0.15, 1.0, vUv.y));
        vec3 col = mix(vec3(1.0, 0.26, 0.03), vec3(1.0, 0.96, 0.68), clamp(core * 1.28, 0.0, 1.0));
        gl_FragColor = vec4(col * 1.32, tip * uOpacity);
      }
    `})),eo=new e.InstancedMesh(ta,da,ua);eo.frustumCulled=!1,eo.renderOrder=5,p.add(eo);let to=T(new e.ShaderMaterial({transparent:!0,depthWrite:!1,uniforms:{uTime:{value:0},uHeat:{value:0},uOpacity:{value:0}},vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,fragmentShader:`
      varying vec2 vUv;
      uniform float uTime;
      uniform float uHeat;
      uniform float uOpacity;
      ${L}
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float ang = atan(p.y, p.x);
        float streak = 0.68 + 0.32 * sin(ang * 11.0 + 0.5) * cos(ang * 7.0 - 1.2);
        float n = fbm(p * 4.8);
        float shadow = (1.0 - smoothstep(0.10, max(0.1001, 0.95 * streak), r + (n - 0.5) * 0.25));
        float crackWave = abs(sin(ang * 8.0 + n * 4.5));
        float crack = (1.0 - smoothstep(0.0, 0.11, crackWave)) * (1.0 - smoothstep(0.08, 0.88, r));
        vec3 col = mix(vec3(0.02, 0.005, 0.008), vec3(1.0, 0.22, 0.04) * 1.45, crack * uHeat);
        col += vec3(1.0, 0.78, 0.25) * crack * (1.0 - smoothstep(0.0, 0.45, r)) * uHeat * 0.9;
        gl_FragColor = vec4(col, clamp(shadow * 0.80 + crack * uHeat, 0.0, 0.92) * uOpacity);
      }
    `})),no=new e.Mesh(z(8,20),to);no.position.y=.008,no.renderOrder=1,p.add(no);let ro=T(new e.ShaderMaterial({transparent:!0,depthWrite:!1,side:e.DoubleSide,blending:e.AdditiveBlending,uniforms:{uProgress:{value:0},uOpacity:{value:0}},vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,fragmentShader:`
      varying vec2 vUv;
      uniform float uProgress;
      uniform float uOpacity;
      ${L}
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float ang = atan(p.y, p.x);
        float teeth = abs(sin(ang * 7.0 + 0.4)) * 0.08 + abs(cos(ang * 13.0 - 0.8)) * 0.05;
        float n = vnoise(vec2(ang * 6.0, r * 7.0));
        float rad = mix(0.24, 0.94, uProgress) + teeth * (1.0 - uProgress * 0.3);
        float thickness = mix(0.055, 0.018, uProgress);
        float dist = abs(r - rad);
        float sharpRing = (1.0 - smoothstep(thickness * 0.15, thickness, dist));
        float breakup = smoothstep(uProgress * 0.72, uProgress * 0.72 + 0.08, n);
        vec3 col = mix(vec3(1.0, 0.06, 0.02) * 1.5, vec3(1.0, 0.45, 0.05) * 1.55, (1.0 - smoothstep(0.0, thickness * 0.55, dist)));
        gl_FragColor = vec4(col, sharpRing * breakup * uOpacity);
      }
    `})),io=new e.Mesh(z(8.4,24),ro);io.position.y=.025,p.add(io);let ao=T(new e.ShaderMaterial({transparent:!0,depthWrite:!1,side:e.DoubleSide,blending:e.AdditiveBlending,uniforms:{uOpacity:{value:1}},vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,fragmentShader:`
      varying vec2 vUv;
      uniform float uOpacity;
      void main() {
        float edge = abs(vUv.x - 0.5) * 2.0;
        float core = (1.0 - smoothstep(0.02, 0.22, edge));
        float midOrange = (1.0 - smoothstep(0.12, 0.55, edge));
        float outerRed = pow(clamp(1.0 - edge, 0.0, 1.0), 1.9);
        float taper = (1.0 - smoothstep(0.65, 1.0, vUv.y));
        vec3 col = vec3(1.0, 0.08, 0.02) * outerRed * 2.15;
        col = mix(col, vec3(1.0, 0.48, 0.05) * 1.75, midOrange);
        col = mix(col, vec3(0.96, 0.98, 1.0) * 2.25, core);
        gl_FragColor = vec4(col, clamp(outerRed * 1.15, 0.0, 1.0) * taper * uOpacity);
      }
    `})),oo=s===0?10:16,so=s===0?8:12,Q=oe(Math.max(oo,so),8,ao,5),co=[{start:4.05,end:4.105,seed:3011},{start:4.13,end:4.195,seed:3019},{start:4.26,end:4.335,seed:3027},{start:4.36,end:4.415,seed:3035},{start:4.49,end:4.575,seed:3043},{start:4.68,end:4.775,seed:3051}],lo=s===0?20:38,uo=w(new e.OctahedronGeometry(.14,0));uo.scale(.52,1.9,.44);let es=T(new e.ShaderMaterial({transparent:!0,uniforms:{uOpacity:{value:1}},vertexShader:`
      varying vec3 vNormView;
      varying vec3 vViewPos;
      void main() {
        vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormView = normalize(normalMatrix * mat3(instanceMatrix) * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,fragmentShader:`
      varying vec3 vNormView;
      varying vec3 vViewPos;
      uniform float uOpacity;
      void main() {
        float rim = pow(1.0 - abs(dot(normalize(vNormView), normalize(vViewPos))), 1.7);
        gl_FragColor = vec4(mix(vec3(0.04, 0.006, 0.012), vec3(1.0, 0.22, 0.04) * 1.45, smoothstep(0.32, 0.76, rim)), uOpacity);
      }
    `})),ts=new e.InstancedMesh(uo,es,lo);ts.frustumCulled=!1,p.add(ts);let ns=[];for(let e=0;e<lo;e++){let t=g(882+e*7)*Math.PI*2,n=2+g(883+e*11)*3.8;ns.push({vx:Math.cos(t)*n,vy:3.8+g(884+e*13)*5.2,vz:Math.sin(t)*n,rx:_(885+e*17)*9,ry:_(886+e*19)*9,rz:_(887+e*23)*9,scale:.45+g(888+e*29)*.92,delay:g(889+e*31)*.25,life:.65+g(890+e*37)*.65})}let rs=s===0?28:52,is=w(new e.PlaneGeometry(.055,.78)),as=T(new e.ShaderMaterial({transparent:!0,depthWrite:!1,side:e.DoubleSide,blending:e.AdditiveBlending,uniforms:{uOpacity:{value:1}},vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0); }`,fragmentShader:`
      varying vec2 vUv;
      uniform float uOpacity;
      void main() {
        float x = (1.0 - smoothstep(0.0, 0.5, abs(vUv.x - 0.5)));
        float head = smoothstep(0.0, 0.85, vUv.y);
        float tail = (1.0 - smoothstep(0.75, 1.0, vUv.y));
        gl_FragColor = vec4(mix(vec3(1.0, 0.18, 0.03), vec3(1.0, 0.94, 0.62), head * x) * 1.48, x * head * tail * uOpacity);
      }
    `})),os=new e.InstancedMesh(is,as,rs);os.frustumCulled=!1,p.add(os);let ss=[];for(let e=0;e<rs;e++){let t=g(551+e*7)*Math.PI*2,n=.25+g(552+e*11)*1.05,r=4.2+g(553+e*13)*6.5;ss.push({vx:Math.cos(t)*Math.cos(n)*r,vy:Math.sin(n)*r+1.2,vz:Math.sin(t)*Math.cos(n)*r,delay:g(554+e*17)*.16,life:.38+g(555+e*19)*.45,len:.55+g(556+e*23)*.95})}let cs=s===0?36:72,ls=new Float32Array(cs*3),$=new Float32Array(cs),us=new Float32Array(cs),ds=[];for(let e=0;e<cs;e++){let t=g(990+e*7)*Math.PI*2,n=.2+g(991+e*11)*2.9;ds.push({x0:Math.cos(t)*n,z0:Math.sin(t)*n,vy:.8+g(992+e*13)*1.65,swirl:_(993+e*17)*1.9,delay:g(994+e*19)*.35,life:.95+g(995+e*23)*.85}),$[e]=11+g(996+e*29)*19,us[e]=+(g(997+e*31)>.32)}let ec=w(new e.BufferGeometry);ec.setAttribute(`position`,new e.BufferAttribute(ls,3)),ec.setAttribute(`aSize`,new e.BufferAttribute($,1)),ec.setAttribute(`aKind`,new e.BufferAttribute(us,1));let tc=T(new e.ShaderMaterial({transparent:!0,depthWrite:!1,uniforms:{uOpacity:{value:0},uPixelRatio:{value:a.pixelRatio}},vertexShader:`
      attribute float aSize;
      attribute float aKind;
      varying float vKind;
      uniform float uPixelRatio;
      void main() {
        vKind = aKind;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * uPixelRatio * (5.6 / max(-mvPos.z, 1.0)), 2.0, 48.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,fragmentShader:`
      varying float vKind;
      uniform float uOpacity;
      void main() {
        vec2 c = gl_PointCoord * 2.0 - 1.0;
        float r = length(c);
        if (r > 1.0) discard;
        float soft = pow(1.0 - r, 2.0);
        vec3 col = vKind > 0.5 ? mix(vec3(1.0, 0.16, 0.03), vec3(1.0, 0.88, 0.45), pow(1.0 - r, 2.8)) : vec3(0.05, 0.01, 0.018);
        gl_FragColor = vec4(col, soft * uOpacity * (vKind > 0.5 ? 0.95 : 0.58));
      }
    `})),nc=new e.Points(ec,tc);return nc.frustumCulled=!1,p.add(nc),{group:p,setConfig:function(e){if(e){if(e.theme&&n[e.theme]){let t=n[e.theme];o.theme=e.theme,e.primaryColor===void 0&&(o.primaryColor=t.primary),e.secondaryColor===void 0&&(o.secondaryColor=t.secondary),e.coreColor===void 0&&(o.coreColor=t.core),e.cloudColor===void 0&&(o.cloudColor=t.cloud)}e.primaryColor!==void 0&&(o.primaryColor=e.primaryColor),e.secondaryColor!==void 0&&(o.secondaryColor=e.secondaryColor),e.coreColor!==void 0&&(o.coreColor=e.coreColor),e.cloudColor!==void 0&&(o.cloudColor=e.cloudColor),e.scale!==void 0&&(o.scale=e.scale,p.scale.setScalar(o.scale)),e.boltThickness!==void 0&&(o.boltThickness=e.boltThickness),e.density!==void 0&&(o.density=e.density),e.cloudScale!==void 0&&(o.cloudScale=e.cloudScale),e.flickerSpeed!==void 0&&(o.flickerSpeed=e.flickerSpeed),h()}},update:function(t){let n=Math.max(0,Math.min(l,t)),r=n>.001&&n<l-.001;if(p.visible=r,!r)return;let i=te(n),a=i.idx,s=i.pop,c=o.boltThickness,u=o.density,m=v(u),h=Math.max(0,u-1)*.48,x=o.cloudScale,S=o.flickerSpeed,C=y(0,.32,n),w=y(0,d,n),T=1-y(d,d+.25,n),M=n<d?C*(.48+.56*w+.12*Math.sin(n*24)):T*.65;ce.uniforms.uTime.value=n,ce.uniforms.uIntensity.value=M,ce.uniforms.uRamp.value=n<d?w:1,le.visible=M>.01;let N=n-d,P=N>=0&&n<=4.01,L=v(N/.055),R=y(3.35,3.99,n),z=n>=.12&&n<d,re=n>=.72&&n<d,ie=n>=.4&&n<=3.9;if(B.mesh.visible=z||re||ie,B.mesh.visible){let t=Math.floor(n*17*S),r=n*17*S-t<.76?1:.22;ue.uniforms.uOpacity.value=(z?y(.12,.38,n):1-y(3.5,3.9,n))*r;let i=0,a=Math.max(1,Math.round(de*m));for(let e=0;e<de;e++,i++){if(!z||e>=a){B.hideSlot(i);continue}let n=7e3+t*131+e*29;if(g(n)>=Math.min(.99,.45+.5*w+h)){B.hideSlot(i);continue}let r=g(n+1)*Math.PI*2,o=.2+g(n+2)*2.25*(1-w*.25),s=r+_(n+3)*1.35,l=.1+g(n+4)*1.65,u=.12+g(n+5)*(.36+w*.6);F.set(Math.cos(r)*o,.04,Math.sin(r)*o),I.set(Math.cos(s)*l,.04+u*.4,Math.sin(s)*l),se(B.scratchPts,F,I,.36,u*.55,n+11),B.writeSlot(i,B.scratchPts,(.046+w*.026)*c,!0)}let o=y(.72,d-.02,n),l=Math.floor(n*15*S),u=Math.max(1,Math.round(et*m));for(let t=0;t<et;t++,i++){if(!re||t>=u){B.hideSlot(i);continue}let n=7400+l*97+t*31;if(g(n)>=Math.min(.99,.48+o*.5+h)){B.hideSlot(i);continue}let r=g(n+1)*Math.PI*2,a=.18+g(n+2)*1.25,s=Math.min(V.y-.25,(2.2+o*7.8)*(.78+g(n+3)*.32));F.set(Math.cos(r)*a,.05,Math.sin(r)*a),I.set(e.MathUtils.lerp(F.x,V.x,o*.72)+_(n+4)*.65,s,e.MathUtils.lerp(F.z,V.z,o*.72)+_(n+5)*.65),se(B.scratchPts,F,I,.45,0,n+11),B.writeSlot(i,B.scratchPts,(.05+o*.036)*c,!0)}let f=Math.floor(n*14*S),p=n<d?y(.4,d,n):1-R*.65,v=Math.max(1,Math.round(tt*m));for(let e=0;e<tt;e++,i++){if(!ie||e>=v){B.hideSlot(i);continue}let t=8600+f*83+e*29;if(g(t)>=Math.min(.99,.52+p*.45+h)){B.hideSlot(i);continue}let n=e/tt*Math.PI*2+_(t+1)*.48,r=(1.1+g(t+2)*1.2)*x,a=(3.4+g(t+3)*4.4*(.55+.45*p))*x;F.set(V.x+Math.cos(n)*r,V.y+.15,V.z+Math.sin(n)*r),I.set(V.x+Math.cos(n+_(t+4)*.42)*a,V.y+.55+_(t+5)*.85,V.z+Math.sin(n+_(t+4)*.42)*a),se(B.scratchPts,F,I,1.05,-.35,t+11),B.writeSlot(i,B.scratchPts,(.095+p*.085)*(.9+s*.38)*c,!0)}B.commit()}let ae=n<d+.02?y(.08,.35,n)*(1-y(d-.06,d+.02,n))*.85:0;if(it.uniforms.uTime.value=n,it.uniforms.uOpacity.value=ae,at.visible=ae>.01,at.visible){for(let t=0;t<nt;t++){let r=ot[t],i=(n*r.speed+r.phase)%1,a=e.MathUtils.lerp(r.rStart,.32,ee(i)),o=r.angle+i*1.15;D.set(Math.cos(o)*a,.05+(1-i)*.18,Math.sin(o)*a),A.set(0,-o+Math.PI*.5+.52,0),O.setFromEuler(A);let s=Math.sin(i*Math.PI)*y(.32,.72,a);k.set(.85*s,1,r.len*(.45+.75*s)),E.compose(D,O,k),at.setMatrixAt(t,E)}at.instanceMatrix.needsUpdate=!0}let oe=n>=.18&&n<=2.35;if(nn.visible=oe,oe){tn.uniforms.uCharge.value=n<d?w:1,tn.uniforms.uOpacity.value=y(.18,.45,n)*(1-y(1.95,2.35,n));for(let e=0;e<dt;e++){let t=rn[e];if(n<d){let r=ee(w)*t.maxLift*1.25,i=w*.055,a=t.rad*(1-w*.18);D.set(Math.cos(t.ang+w*.65)*a+Math.sin(n*52+e*3.1)*i,.06+r,Math.sin(t.ang+w*.65)*a+Math.cos(n*48+e*2.7)*i),A.set(n*t.rotSpd,n*t.rotSpd*.7,e),k.setScalar(t.scale*y(.18,.48,n))}else{let r=n-d,i=t.rad*.82+t.blastSpd*r;D.set(Math.cos(t.ang+.65)*i,Math.max(.05,.06+t.maxLift*1.25+1.8*r-5.2*r*r),Math.sin(t.ang+.65)*i),A.set(n*t.rotSpd*2.2,n*t.rotSpd*1.6,e),k.setScalar(t.scale*(1-y(.45,.85,r)))}O.setFromEuler(A),E.compose(D,O,k),nn.setMatrixAt(e,E)}nn.instanceMatrix.needsUpdate=!0}let rt=a<=1?0:(a*5+1)%rr,ct=or[rt],en=ee(v(n/1.2)),an=1-y(3.9,4.73,n),ln=y(0,.4,n)*an;if(H.visible=ln>.01,H.visible){lt.uniforms.uTime.value=n,lt.uniforms.uOpacity.value=ln*.96,lt.uniforms.uCharge.value=n<d?w:1,lt.uniforms.uFlash.value=P?.45+s*.95:w*.35;let e=.55+.45*en,t=en*(.45+.55*an);for(let r=0;r<st;r++){let i=ut[r],a=i.ang+n*i.spin,o=i.rad*e*x,s=.45+.55*x,c=.55+.45*x;D.set(V.x+Math.cos(a)*o,V.y+.75+i.yOff+Math.sin(n*2.4+r*1.3)*.25,V.z+Math.sin(a)*o),A.set(.08*Math.sin(n+r),-a,.08*Math.cos(n+r)),O.setFromEuler(A),k.set(i.sx*t*s,i.sy*t*c,i.sz*t*s),E.compose(D,O,k),H.setMatrixAt(r,E)}H.instanceMatrix.needsUpdate=!0}let un=y(.08,.65,n)*(1-y(3.7,4.45,n));if(U.visible=un>.01,U.visible){on.uniforms.uTime.value=n,on.uniforms.uIntensity.value=un,on.uniforms.uCharge.value=n<d?w:1,on.uniforms.uPop.value=P?s:w*.45,cn.uniforms.uTime.value=n,cn.uniforms.uIntensity.value=un*(.78+(P?s*.35:w*.25)),cn.uniforms.uPop.value=P?s:w*.45;let e=(.45+.58*en)*(.5+.5*an);U.scale.set(e*x,e,e*x),dn.rotation.y=n*(2.2+(n<d?w*1.6:1.8)),sn.rotation.y=n*.85}if(P&&R<.99){W.uniforms.uTime.value=n,W.uniforms.uReveal.value=b(L),W.uniforms.uErode.value=R,W.uniforms.uOpacity.value=1-y(3.89,4.01,n),W.uniforms.uRimBoost.value=.94+s*.42,W.uniforms.uBeatSalt.value=a*3.7;let e=(.94+s*.2)*(1-R*.14)*c;nr.uniforms.uTime.value=n,nr.uniforms.uErode.value=R,nr.uniforms.uOpacity.value=y(1.5,1.58,n)*(1-y(3.73,3.97,n)),nr.uniforms.uSegStart.value=g(7700+a*23),nr.uniforms.uSegLen.value=.44+g(7701+a*29)*.26;for(let t=0;t<rr;t++){let n=t===rt;ir[t].visible=n,ar[t].visible=n&&R<.96,n&&ir[t].scale.set(e,1,e)}}else for(let e=0;e<rr;e++)ir[e].visible=!1,ar[e].visible=!1;let er=P?1-y(3.63,3.99,n):0;if(ur.mesh.visible=er>.01,ur.mesh.visible){sr.uniforms.uOpacity.value=er,sr.uniforms.uReveal.value=b(L),sr.uniforms.uBoost.value=.88+s*.44;let e=Math.floor(n*22*S),t=ur.scratchPts;for(let n=0;n<cr;n++){let r=g(2025+a*43+n*19);if(n>0&&r<=Math.max(.02,.26+R*.28-h)){ur.hideSlot(n);continue}let i=3100+a*197+e*(n>0?31:0)+n*53,o=n===0?.42:.5+n*.12,l=n===1?-.38:n===2?.36:_(i+3)*.26;for(let e=0;e<=16;e++){let r=ct[e];if(e===0||e===16){t[e].copy(r);continue}let a=e/16,s=Math.sin(a*Math.PI);t[e].set(r.x+_(i+e*17)*o*s+l*s*(1-a*.4),Math.max(.03,r.y+_(i+e*11)*.2*s),r.z+_(i+e*23)*o*s+(n===0?.28*s:0))}ur.writeSlot(n,t,lr[n]*(.84+s*.44)*(1-R*.48)*c,!1)}ur.commit()}let tr=P&&n>=1.54?1-y(3.55,3.93,n):0;G.mesh.visible=tr>.01;let ri=!1;if(G.mesh.visible){dr.uniforms.uOpacity.value=tr*(.78+s*.32);let e=G.scratchPts,t=0,r=Math.max(1,Math.round(ei*m));for(let n=0;n<ei;n++,t++){let i=6400+a*89+n*37;if(n>=r||g(i)<=Math.max(.02,.3-h)){G.hideSlot(t);continue}let o=ct[3+Math.floor(g(i+1)*10)],l=g(i+2)*Math.PI*2,u=1.45+g(i+3)*2.1,d=-(.75+g(i+4)*1.85);F.copy(o),I.set(o.x+Math.cos(l)*u,Math.max(.15,o.y+d),o.z+Math.sin(l)*u),se(e,F,I,.56,0,i+11),G.writeSlot(t,e,(.095+g(i+5)*.068)*(.88+s*.35)*c,!0)}for(let r=0;r<ti.length;r++,t++){let i=ti[r];n>=i.start&&n<=i.end&&g(i.seed+a*31)>.3?(ri=!0,se(e,i.top,i.ground,.72,0,i.seed+a*67),G.writeSlot(t,e,.155*(.86+s*.35)*c,!1),D.set(i.ground.x,.03,i.ground.z),O.identity(),k.setScalar(.95+s*.45),E.compose(D,O,k),K.setMatrixAt(r,E)):(G.hideSlot(t),E.makeScale(0,0,0),K.setMatrixAt(r,E))}G.commit(),K.visible=ri,ri&&(ni.uniforms.uOpacity.value=tr*(.82+s*.3),K.instanceMatrix.needsUpdate=!0)}else K.visible=!1;let oi=(n-1.53)/.32;if(q.visible=oi>0&&oi<1,q.visible){let e=ee(oi);ii.uniforms.uTime.value=n,ii.uniforms.uProgress.value=e,ii.uniforms.uOpacity.value=(1-oi)*.95,q.scale.set(.75+e*2.15,.75+(1-e)*.75,.75+e*2.15),q.rotation.y=n*2.2}let Y=n>=1.52?b(v((n-1.52)/.12))*(1-y(4.4,4.83,n)):0;if(J.visible=Y>.02,J.visible){si.uniforms.uHeat.value=v(1-y(3.3,4.6,n)+(P?s*.2:0));for(let e=0;e<ai;e++){let t=ci[e];D.set(Math.cos(t.ang)*t.r,.04*Y,Math.sin(t.ang)*t.r),j.set(Math.cos(t.ang)*Math.sin(t.tiltOut),Math.cos(t.tiltOut),Math.sin(t.ang)*Math.sin(t.tiltOut)).normalize(),O.setFromUnitVectors(ne,j),k.set(t.sx*(.4+.6*Y),t.sy*Y,t.sz*(.4+.6*Y)),E.compose(D,O,k),J.setMatrixAt(e,E)}J.instanceMatrix.needsUpdate=!0}let X=n-3.41;if(di.visible=X>0&&X<.88,di.visible){ui.uniforms.uOpacity.value=y(0,.12,X)*(1-y(.52,.86,X));for(let e=0;e<li;e++){let t=ea[e],n=X-t.delay;if(n<=0){E.makeScale(0,0,0),di.setMatrixAt(e,E);continue}let r=ct[t.spineIdx],i=Math.max(0,n-.1);D.set(r.x+t.vx*i,Math.max(.08,r.y+t.vy*i-1.8*i*i),r.z+t.vz*i),A.set(t.rx*n,t.ry*n,e),O.setFromEuler(A),k.setScalar(t.scale*(1-y(.45,.8,n))),E.compose(D,O,k),di.setMatrixAt(e,E)}di.instanceMatrix.needsUpdate=!0}let ta=n>=1.52&&n<=4.01;if(Z.visible=ta,ta){let e=y(3.35,3.99,n);na.uniforms.uTime.value=n,na.uniforms.uErode.value=e,na.uniforms.uOpacity.value=1-y(3.87,4.01,n),na.uniforms.uRimBoost.value=.94+s*.42;let t=ia[a<=1?0:(a*3+1)%ia.length];for(let r=0;r<ra;r++){let i=r<3?.005+r*.005:g(427+r*29)*.038,o=n-1.52-i;if(o<=0){E.makeScale(0,0,0),Z.setMatrixAt(r,E);continue}let l=b(v(o/.1)),u=1-e*.28,d,f,p,m,h,y;if(r<3){let e=t[r],n=5100+a*53+r*19;d=e.angle+(a>1?_(n)*.22:0),f=e.tilt+(a>1?_(n+1)*.08:0),p=e.len*(a>1?.86+g(n+2)*.28:1),m=e.width,h=e.rOff,y=.9+s*.2}else{let e=5200+a*79+r*23;if(a>1&&g(e)<.22){E.makeScale(0,0,0),Z.setMatrixAt(r,E);continue}let t=r<10;d=a<=1?(r-3)/(ra-3)*Math.PI*2+_(421+r*7)*.22:g(e+1)*Math.PI*2,f=t?.76+g(e+2)*.48:.4+g(e+2)*.8,p=t?2.65+g(e+3)*1.45:1.35+g(e+3)*1.15,m=t?.36+g(e+4)*.2:.24+g(e+4)*.16,h=t?.34:.3,y=.86+s*.26}D.set(Math.cos(d)*h,.02,Math.sin(d)*h),j.set(Math.cos(d)*Math.sin(f),Math.cos(f),Math.sin(d)*Math.sin(f)).normalize(),O.setFromUnitVectors(ne,j),k.set(m*l*u*c,p*l*y*u,m*l*u*c),E.compose(D,O,k),Z.setMatrixAt(r,E)}Z.instanceMatrix.needsUpdate=!0}let ca=n>=1.51&&n<=4.4?b(v((n-1.51)/.05))*(1-y(3.3,4.4,n))*(.9+s*.24):0;oa.visible=ca>.01,oa.visible&&(aa.uniforms.uTime.value=n,aa.uniforms.uIntensity.value=ca);let uo=n>=f?1-y(f,f+.095,n):0,is=n>=f&&n<=3.93?Math.max(uo*1.65,b(v((n-f)/.05))*(.84+s*.32))*(1-y(3.33,3.93,n)):0;la.visible=is>.01,la.visible&&(sa.uniforms.uTime.value=n,sa.uniforms.uIntensity.value=is,la.scale.setScalar(.88+s*.26),la.rotation.y=a*1.15);let ls=n>=1.52&&n<=3.83?b(v((n-1.52)/.08))*(1-y(3.29,3.83,n)):0;if(eo.visible=ls>.01,eo.visible){da.uniforms.uOpacity.value=ls*(.82+s*.28);for(let e=0;e<ua;e++){let t=6140+a*47+e*17,n=e/ua*Math.PI*2+_(t)*.42,r=.32+g(t+1)*.72,i=(.85+g(t+2)*.92)*(.88+s*.28),o=.24+g(t+3)*.18;D.set(Math.cos(n)*.08,.04,Math.sin(n)*.08),j.set(Math.cos(n)*Math.sin(r),Math.cos(r),Math.sin(n)*Math.sin(r)).normalize(),O.setFromUnitVectors(ne,j),k.set(o*ls,i*ls,o*ls),E.compose(D,O,k),eo.setMatrixAt(e,E)}eo.instanceMatrix.needsUpdate=!0}let $=null,us=0;for(let e=0;e<co.length;e++)if(n>=co[e].start&&n<=co[e].end){$=co[e],us=Math.sin((n-$.start)/($.end-$.start)*Math.PI);break}let rc=n>=1.52?y(1.52,1.58,n)*(1-y(4.6,4.85,n)):0;no.visible=rc>.01,no.visible&&(to.uniforms.uTime.value=n,to.uniforms.uOpacity.value=rc,to.uniforms.uHeat.value=v(1-y(3.2,4.6,n)+us*.48+(P?s*.18:0)));let ic=(n-f)/.36;io.visible=ic>0&&ic<1,io.visible&&(ro.uniforms.uProgress.value=ee(ic),ro.uniforms.uOpacity.value=(1-ic)*.95);let ac=n>=1.53&&n<=3.93;if(Q.mesh.visible=ac||!!$,ac){let e=b(v((n-1.53)/.13))*(1-y(3.47,3.93,n)*.42);ao.uniforms.uOpacity.value=(1-y(3.61,3.93,n))*(.82+s*.25);let t=Math.max(1,Math.round(oo*m));for(let r=0;r<Q.maxBolts;r++){if(r>=t){Q.hideSlot(r);continue}let i=4100+a*83+r*29;if(g(i)<=Math.max(.02,.22-h)){Q.hideSlot(r);continue}let o=r/oo*Math.PI*2+_(i+1)*.55,s=(1.9+g(i+2)*1.95)*e;F.set(Math.cos(o)*.22,.06,Math.sin(o)*.22),I.set(Math.cos(o+_(i+3)*.35)*s,.06,Math.sin(o+_(i+3)*.35)*s),se(Q.scratchPts,F,I,.58,.14,i+11),Q.writeSlot(r,Q.scratchPts,(.088+g(i+4)*.038)*(1-y(3.47,3.93,n)*.45)*c,!0)}Q.commit()}else if($){ao.uniforms.uOpacity.value=us*.98;let e=Math.max(1,Math.min(so,Math.round((8+Math.floor(g($.seed)*4))*u)));for(let t=0;t<Q.maxBolts;t++){if(t>=e){Q.hideSlot(t);continue}let n=$.seed+t*41,r=t<4,i=g(n+1)*Math.PI*2,a=r?.12+g(n+2)*.65:.15+g(n+2)*1.55,o=i+_(n+3)*1.35,s=r?.25+g(n+4)*.95:.35+g(n+4)*1.9,l=r?1.05+g(n+5)*.95:.18+g(n+5)*.28;F.set(Math.cos(i)*a,.05,Math.sin(i)*a),I.set(Math.cos(o)*s,.05+(r?l*.75:.06),Math.sin(o)*s),se(Q.scratchPts,F,I,r?.48:.36,r?.35:.14,n+11),Q.writeSlot(t,Q.scratchPts,(r?.074:.058)*c,!0)}Q.commit()}let oc=n-1.53;if(ts.visible=oc>0&&oc<1.38,ts.visible){es.uniforms.uOpacity.value=1-y(.88,1.35,oc);let e=Math.max(2,Math.round(lo*m));for(let t=0;t<lo;t++){let n=ns[t],r=oc-n.delay,i=r/n.life;t>=e||r<=0||i>=1?(E.makeScale(0,0,0),ts.setMatrixAt(t,E)):(D.set(n.vx*r,Math.max(.05,n.vy*r-5.4*r*r),n.vz*r),A.set(n.rx*r,n.ry*r,n.rz*r),O.setFromEuler(A),k.setScalar(n.scale*(1-i*i)),E.compose(D,O,k),ts.setMatrixAt(t,E))}ts.instanceMatrix.needsUpdate=!0}let sc=n-1.52;if(os.visible=sc>0&&sc<1.02,os.visible){as.uniforms.uOpacity.value=1-y(.62,.98,sc);let e=Math.max(2,Math.round(rs*m));for(let t=0;t<rs;t++){let n=ss[t],r=sc-n.delay;if(t>=e||r<=0||r>=n.life){E.makeScale(0,0,0),os.setMatrixAt(t,E);continue}let i=r/n.life,a=1-.45*i;D.set(n.vx*r*a,Math.max(.05,n.vy*r*a-2.4*r*r),n.vz*r*a),j.set(n.vx*a,n.vy*a-4.8*r,n.vz*a).normalize(),O.setFromUnitVectors(ne,j),k.set(1-i*.5,n.len*(1.2-i*.9),1),E.compose(D,O,k),os.setMatrixAt(t,E)}os.instanceMatrix.needsUpdate=!0}let cc=n-1.62,lc=cc>0&&n<4.75?y(0,.25,cc)*(1-y(3.95,4.75,n)):0;if(nc.visible=lc>.01,nc.visible){tc.uniforms.uOpacity.value=lc;let e=ec.attributes.position.array;for(let t=0;t<cs;t++){let n=ds[t],r=Math.max(0,cc-n.delay),i=r*n.swirl,a=Math.cos(i),o=Math.sin(i);e[t*3]=n.x0*a-n.z0*o,e[t*3+1]=.08+n.vy*r,e[t*3+2]=n.x0*o+n.z0*a}ec.attributes.position.needsUpdate=!0}},dispose:function(){for(let e=0;e<C.length;e++)C[e]&&C[e].dispose&&C[e].dispose()}}}function f(e={}){return{size:l(e.size,.25,2,1),speed:l(e.speed,.25,2,1)}}return e.DARK_LIGHTNING=u,e.createDarkLightningEffect=function(e,n={}){let r=f(n),i=0,a=!1,{duration:o,impactTime:s,fadeTime:c}=u,l={start:s,end:o-c},p=d(t,{scale:r.size,seed:e.seed}),{group:m}=p;function h(e){!a&&Number.isFinite(e)&&(i=Math.max(0,Math.min(o,e)),p.update(i))}return h(0),{group:m,lifecycle:l,duration:o,prewarm:async function(e,t,n=m.parent?.isScene?m.parent:void 0){return a||!e?.isWebGLRenderer||!t?.isCamera||e.getRenderTarget()!==null||e.xr.isPresenting||e.getContext().isContextLost()?!1:(await e.compileAsync(m,t,n),!a&&!e.getContext().isContextLost())},get settings(){return r},get elapsed(){return i},get finished(){return a||i>=o},get phase(){return this.finished?`finished`:i<s?`starting`:i<c?`active`:`ending`},seek:h,update(e){!this.finished&&Number.isFinite(e)&&e>0&&h(i+e*r.speed)},reset(){h(0)},setOptions(e={}){a||(r=f({...r,...e}),p.setConfig({scale:r.size}))},dispose(){a||(a=!0,m.visible=!1,m.removeFromParent(),p.dispose())}}},e.normalizeDarkLightningOptions=f,e})({},e);t.DARK_LIGHTNING;var n=t.createDarkLightningEffect;t.normalizeDarkLightningOptions;var r={seed:0},i={size:1,speed:1};function a(e={}){return n(r,{...i,...e})}export{a as default,i as defaultOptions};