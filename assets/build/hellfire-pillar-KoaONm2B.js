import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);function l(e,t,n,r){return typeof e==`number`&&Number.isFinite(e)?Math.min(n,Math.max(t,e)):r}let u={STAGE1_END:.85,STAGE2_END:1.15,STAGE3_END:1.5,STAGE4_END:3.1,STAGE5_END:4.2,REST_END:5},d=1.05,f=.22,p=1.68,m={hellfire:{name:`獄炎紅蓮`,accent:`#eb4b10`,accentSoft:`rgba(235, 75, 16, 0.35)`,gradEnd:`#9e1218`,char:`#1c0408`,dark:`#9e1218`,mid:`#eb4b10`,highlight:`#ffb82e`,coreBody:`#ffd85a`,coreHot:[1.18,1.05,.78],smokeDark:`#231829`,smokeMid:`#3d2230`,smokeBounce:`#d94514`,lightning:[1.16,1.06,.76],circleBright:`#e06d24`,circleMid:`#a31b16`,crackHot:`#e86a1c`,crackCool:`#5c0c0a`,lightBase:`#ff5a1f`,lightMid:`#eb3d10`},abyssal:{name:`幽冥蒼焰`,accent:`#1888e0`,accentSoft:`rgba(24, 136, 224, 0.35)`,gradEnd:`#0b2d8a`,char:`#060c21`,dark:`#0e3694`,mid:`#1582db`,highlight:`#59d2f2`,coreBody:`#9beeff`,coreHot:[.85,1.12,1.22],smokeDark:`#161e30`,smokeMid:`#243554`,smokeBounce:`#1884d6`,lightning:[.88,1.12,1.2],circleBright:`#36b6e0`,circleMid:`#12469e`,crackHot:`#28a4e0`,crackCool:`#0b2459`,lightBase:`#209cff`,lightMid:`#1264db`},violet:{name:`業火紫雷`,accent:`#a62ce0`,accentSoft:`rgba(166, 44, 224, 0.35)`,gradEnd:`#4c0b87`,char:`#150424`,dark:`#570e96`,mid:`#a82be0`,highlight:`#e67cf2`,coreBody:`#f5b8ff`,coreHot:[1.16,.88,1.22],smokeDark:`#21162e`,smokeMid:`#38214f`,smokeBounce:`#a62cd9`,lightning:[1.14,.9,1.2],circleBright:`#cf68e3`,circleMid:`#6414a8`,crackHot:`#ba42e0`,crackCool:`#380a5e`,lightBase:`#c240ff`,lightMid:`#8a1ad9`},venom:{name:`煉獄毒炎`,accent:`#1eb84d`,accentSoft:`rgba(30, 184, 77, 0.35)`,gradEnd:`#0b5e2e`,char:`#051a0f`,dark:`#0d6b34`,mid:`#1eb84d`,highlight:`#9ee034`,coreBody:`#d4f77c`,coreHot:[1.04,1.18,.72],smokeDark:`#15241e`,smokeMid:`#223d31`,smokeBounce:`#1eb34b`,lightning:[1.02,1.16,.78],circleBright:`#6ed43b`,circleMid:`#127337`,crackHot:`#45cc41`,crackCool:`#0a401e`,lightBase:`#2ce05c`,lightMid:`#16a844`}},h={theme:`hellfire`,scale:1,speed:1,moveEnabled:!0,moveSpeed:1,particleMult:1,rotateCircle:!1,autoLoop:!1,useLights:!0,useSoftGlow:!1};function g(e){return Math.max(0,Math.min(1,e))}function _(e,t,n){return e+(t-e)*n}function v(e,t,n){let r=g((n-e)/(t-e));return r*r*(3-2*r)}function y(e){return e>=1?1:1-2**(-10*g(e))}function b(e){return 1-(1-g(e))**3}function x(e){let t=g(e);return t*t}function S(e,t=1.6){let n=g(e)-1;return 1+(t+1)*n*n*n+t*n*n}function C(e){let t=e>>>0;return function(){t|=0,t=t+0x6d2b79f5|0;let e=Math.imul(t^t>>>15,1|t);return(((e=e+Math.imul(e^e>>>7,61|e)^e)^e>>>14)>>>0)/4294967296}}let w=new t.Matrix4,T=new t.Vector3,E=new t.Quaternion,D=new t.Vector3,O=new t.Euler,k=new t.Color,A=new t.Vector3(0,1,0),j=new t.Vector3,M=new t.Vector3;function N(){let e=new Uint8Array(18432);for(let t=0;t<96;t++)for(let n=0;n<48;n++){let r=(n+.5)/48*2-1,i=(t+.5)/96,a=1-v(.08,1,Math.abs(r)/_(1,.62,i)),o=v(0,.16,i)*(1-v(.65,1,i)),s=(t*48+n)*4;e[s]=e[s+1]=e[s+2]=255,e[s+3]=Math.round(255*a*a*o)}let n=new t.DataTexture(e,48,96);return n.minFilter=n.magFilter=t.LinearFilter,n.needsUpdate=!0,n}function P(){let e=227.84,n=document.createElement(`canvas`),r=document.createElement(`canvas`);n.width=n.height=512,r.width=r.height=512;let i=n.getContext(`2d`),a=r.getContext(`2d`),o=(t,n)=>{t.save(),t.translate(256,256),t.strokeStyle=`#ffffff`,t.fillStyle=`#ffffff`,t.lineCap=`round`,t.lineJoin=`miter`;let r=[[e,3.8],[e*.92,2.2],[e*.77,3.4],[e*.51,2.6],[e*.23,2.4]];for(let e=0;e<r.length;e++)t.lineWidth=r[e][1]*n,t.beginPath(),t.arc(0,0,r[e][0],0,Math.PI*2),t.stroke();t.lineWidth=1.9*n;for(let n=0;n<36;n++){let r=n/36*Math.PI*2,i=n%3==0?e*.895:e*.93;t.beginPath(),t.moveTo(Math.cos(r)*i,Math.sin(r)*i),t.lineTo(Math.cos(r)*e,Math.sin(r)*e),t.stroke()}t.lineWidth=2.4*n;for(let e=0;e<18;e++){let n=e/18*Math.PI*2;t.save(),t.rotate(n),t.translate(192.5248,0),t.rotate(Math.PI*.5);let r=11.5,i=e%6;t.beginPath(),i===0?(t.moveTo(-11.5*.6,r*.7),t.lineTo(0,-11.5*.8),t.lineTo(r*.6,r*.7),t.moveTo(-6.325,.15*r),t.lineTo(r*.55,.15*r)):i===1?(t.moveTo(0,-9.775),t.lineTo(0,r*.85),t.moveTo(-11.5*.6,-11.5*.35),t.lineTo(r*.6,r*.35),t.moveTo(r*.6,-11.5*.35),t.lineTo(-11.5*.6,r*.35)):i===2?(t.moveTo(0,-9.775),t.lineTo(r*.65,0),t.lineTo(0,r*.85),t.lineTo(-11.5*.65,0),t.closePath()):i===3?(t.moveTo(-11.5*.6,-8.625),t.lineTo(r*.55,-8.625),t.lineTo(-6.325,r*.75),t.lineTo(r*.6,r*.75)):i===4?(t.moveTo(-5.75,-11.5*.8),t.lineTo(-5.75,r*.8),t.moveTo(-5.75,-11.5*.1),t.lineTo(r*.6,-8.625),t.moveTo(-5.75,.1),t.lineTo(r*.6,r*.75)):(t.moveTo(-11.5*.65,-6.325),t.lineTo(0,r*.8),t.lineTo(r*.65,-6.325),t.moveTo(0,-9.775),t.lineTo(0,r*.1)),t.stroke(),t.restore()}t.lineWidth=3.2*n;for(let n=0;n<2;n++){t.beginPath();for(let r=0;r<3;r++){let i=r/3*Math.PI*2+n*Math.PI/3-Math.PI*.5,a=Math.cos(i)*e*.765,o=Math.sin(i)*e*.765;r===0?t.moveTo(a,o):t.lineTo(a,o)}t.closePath(),t.stroke()}t.lineWidth=2.2*n,t.beginPath();for(let n=0;n<12;n++){let r=n/12*Math.PI*2-Math.PI*.5,i=n%2==0?e*.51:e*.25,a=Math.cos(r)*i,o=Math.sin(r)*i;n===0?t.moveTo(a,o):t.lineTo(a,o)}t.closePath(),t.stroke();for(let r=0;r<6;r++){let i=r/6*Math.PI*2-Math.PI*.5,a=Math.cos(i)*e*.635,o=Math.sin(i)*e*.635,s=e*.088;t.lineWidth=2.2*n,t.beginPath(),t.arc(a,o,s,0,Math.PI*2),t.stroke(),t.beginPath(),t.moveTo(a-s*.55,o),t.lineTo(a+s*.55,o),t.moveTo(a,o-s*.55),t.lineTo(a,o+s*.55),t.stroke()}t.lineWidth=2.8*n;let i=e*.14;t.beginPath(),t.moveTo(0,-31.897600000000004),t.lineTo(i*.85,0),t.lineTo(0,i),t.lineTo(-27.112960000000005,0),t.closePath(),t.stroke(),t.restore()};a.shadowColor=`#ffffff`,a.shadowBlur=6,o(a,2.5),o(i,1);let s=document.createElement(`canvas`);s.width=s.height=512;let c=s.getContext(`2d`),l=i.getImageData(0,0,512,512).data,u=a.getImageData(0,0,512,512).data,d=c.createImageData(512,512),f=d.data;for(let e=0;e<512;e++){let t=(e-256)/256;for(let n=0;n<512;n++){let r=(n-256)/256,i=1-v(.9,.96,Math.hypot(r,t)),a=(e*512+n)*4,o=l[a+3]*i,s=u[a+3]*i;f[a]=Math.min(255,Math.round(o)),f[a+1]=Math.min(255,Math.round(s)),f[a+2]=0,f[a+3]=Math.min(255,Math.round(Math.max(o,s)))}}c.putImageData(d,0,0);let p=new t.CanvasTexture(s);return p.anisotropy=4,p.needsUpdate=!0,p}function F(){let e=C(9311),n=[],r=(t,i,a,o,s,c)=>{let l=Math.max(4,Math.floor(o/18)),u=t,d=i,f=a;for(let t=0;t<l;t++){let i=t/l,a=o/l*(.8+e()*.4);f+=(e()-.5)*.52;let p=u+Math.cos(f)*a,m=d+Math.sin(f)*a,h=Math.max(.8,s*(1-i*.72));if(n.push({x1:u,y1:d,x2:p,y2:m,w:h}),c<2&&t>0&&t<l-1&&e()<.34){let t=e()>.5?1:-1;r(p,m,f+t*(.42+e()*.55),o*(.38+e()*.25),h*.72,c+1)}u=p,d=m}};for(let t=0;t<14;t++){let n=t/14*Math.PI*2+(e()-.5)*.22,i=12+e()*16;r(256+Math.cos(n)*i,256+Math.sin(n)*i,n,220.16*(.62+e()*.36),5.2+e()*3,0)}let i=document.createElement(`canvas`),a=document.createElement(`canvas`);i.width=i.height=512,a.width=a.height=512;let o=i.getContext(`2d`),s=a.getContext(`2d`),c=(e,t,r)=>{e.save(),e.strokeStyle=`#ffffff`,e.lineCap=`round`,e.lineJoin=`round`,e.shadowColor=`#ffffff`,e.shadowBlur=r,e.lineWidth=4.5*t,e.beginPath();for(let t=0;t<=20;t++){let n=t/20*Math.PI*2,r=34+Math.sin(t*3.7)*9+Math.cos(t*5.3)*6,i=256+Math.cos(n)*r,a=256+Math.sin(n)*r;t===0?e.moveTo(i,a):e.lineTo(i,a)}e.closePath(),e.stroke();for(let r=0;r<n.length;r++){let i=n[r];e.lineWidth=i.w*t,e.beginPath(),e.moveTo(i.x1,i.y1),e.lineTo(i.x2,i.y2),e.stroke()}e.restore()};c(s,2.6,7),c(o,1,2);let l=document.createElement(`canvas`);l.width=l.height=512;let u=l.getContext(`2d`),d=o.getImageData(0,0,512,512).data,f=s.getImageData(0,0,512,512).data,p=u.createImageData(512,512),m=p.data;for(let e=0;e<512;e++){let t=(e-256)/256;for(let n=0;n<512;n++){let r=(n-256)/256,i=1-v(.7,.88,Math.hypot(r,t)),a=(e*512+n)*4,o=d[a+3]*i,s=f[a+3]*i;m[a]=Math.min(255,Math.round(o)),m[a+1]=Math.min(255,Math.round(s)),m[a+2]=0,m[a+3]=Math.min(255,Math.round(Math.max(o,s)))}}u.putImageData(p,0,0);let h=new t.CanvasTexture(l);return h.anisotropy=4,h.needsUpdate=!0,h}function I(){let e=document.createElement(`canvas`);e.width=256,e.height=256;let n=e.getContext(`2d`),r=n.createImageData(256,256),i=r.data,a=(e,t)=>{let n=new Float64Array(e*t);for(let r=0;r<t;r++)for(let t=0;t<e;t++){let i=Math.sin(t*127.1+r*311.7)*43758.5453123;n[r*e+t]=i-Math.floor(i)}return{width:e,height:t,values:n}},o=(e,t,n)=>Array.from({length:n},(n,r)=>a(e<<r,t<<r)),s=o(4,4,3),c=o(7,3,4),l=o(5,5,4),u=o(12,4,3),d=(e,t,n)=>{let{width:r,height:i,values:a}=n,o=e*r,s=t*i,c=Math.floor(o),l=Math.floor(s),u=o-c,d=s-l,f=u*u*(3-2*u),p=d*d*(3-2*d),m=(c%r+r)%r,h=(l%i+i)%i,g=m+1===r?0:m+1,v=h*r,y=h+1===i?0:v+r;return _(_(a[v+m],a[v+g],f),_(a[y+m],a[y+g],f),p)},f=(e,t,n)=>{let r=0,i=.5,a=0;for(let o=0;o<n.length;o++)r+=d(e,t,n[o])*i,a+=i,i*=.5;return r/a};for(let e=0;e<256;e++){let t=e/256;for(let n=0;n<256;n++){let r=n/256,a=f(r+.17,t+.41,s)-.5,o=f(r+.63,t+.23,s)-.5,d=f(r+a*.16,t+o*.12,c),p=f(r+a*.22+.31,t+o*.2+.53,l),m=(1-Math.abs(f(r+a*.12,t,u)*2-1))**1.9,h=(e*256+n)*4;i[h]=Math.floor(g(d)*255),i[h+1]=Math.floor(g(p)*255),i[h+2]=Math.floor(g(m)*255),i[h+3]=255}}n.putImageData(r,0,0);let p=new t.CanvasTexture(e);return p.wrapS=p.wrapT=t.RepeatWrapping,p.anisotropy=4,p.needsUpdate=!0,p}function L(e){let n=m[e]||m.hellfire;return{char:new t.Color(n.char),dark:new t.Color(n.dark),mid:new t.Color(n.mid),highlight:new t.Color(n.highlight),coreBody:new t.Color(n.coreBody),coreHot:new t.Vector3(n.coreHot[0],n.coreHot[1],n.coreHot[2]),smokeDark:new t.Color(n.smokeDark),smokeMid:new t.Color(n.smokeMid),smokeBounce:new t.Color(n.smokeBounce),lightning:new t.Vector3(n.lightning[0],n.lightning[1],n.lightning[2]),circleBright:new t.Color(n.circleBright),circleMid:new t.Color(n.circleMid),crackHot:new t.Color(n.crackHot),crackCool:new t.Color(n.crackCool)}}function R(e,n,r){return new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.DoubleSide,uniforms:{uMap:{value:e},uNoise:{value:n},uTime:{value:0},uEngrave:{value:0},uHeat:{value:1},uOpacity:{value:1},uChar:{value:r.char},uCircleMid:{value:r.circleMid},uCircleBright:{value:r.circleBright}},vertexShader:`
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,fragmentShader:`
          uniform sampler2D uMap;
          uniform sampler2D uNoise;
          uniform float uTime;
          uniform float uEngrave;
          uniform float uHeat;
          uniform float uOpacity;
          uniform vec3 uChar;
          uniform vec3 uCircleMid;
          uniform vec3 uCircleBright;
          varying vec2 vUv;

          void main() {
            vec2 p = vUv - 0.5;
            float dist = length(p) * 2.0;
            if (dist > 0.96 || dist > uEngrave + 0.04) discard;

            vec4 tex = texture2D(uMap, vUv);
            float runeCore = tex.r;
            float darkBacking = tex.g;
            if (tex.a < 0.04) discard;

            float reveal = 1.0 - smoothstep(uEngrave - 0.08, uEngrave + 0.02, dist);
            float n = texture2D(uNoise, vUv * 2.5 - vec2(0.0, uTime * 0.25)).r;
            float dissolve = smoothstep(0.05, 0.20, uOpacity - (1.0 - uOpacity) * n * 0.75);
            float alpha = tex.a * reveal * dissolve;
            if (alpha < 0.05) discard;

            float pulse = sin(dist * 12.0 - uTime * 6.5) * 0.5 + 0.5;
            float lit = clamp(runeCore * (0.65 + 0.35 * pulse) * uHeat, 0.0, 1.0);

            vec3 col = mix(uChar * 0.6, uCircleMid, smoothstep(0.20, 0.35, runeCore));
            col = mix(col, uCircleBright, smoothstep(0.55, 0.70, lit));
            col = min(col, vec3(0.84));

            gl_FragColor = vec4(col, alpha * clamp(darkBacking * 0.85 + runeCore, 0.0, 1.0));
          }
        `})}function z(e,n,r){return new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.NormalBlending,uniforms:{uMap:{value:e},uNoise:{value:n},uTime:{value:0},uSpread:{value:0},uHeat:{value:1},uOpacity:{value:1},uChar:{value:r.char},uCrackCool:{value:r.crackCool},uCrackHot:{value:r.crackHot},uHighlight:{value:r.highlight}},vertexShader:`
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,fragmentShader:`
          uniform sampler2D uMap;
          uniform sampler2D uNoise;
          uniform float uTime;
          uniform float uSpread;
          uniform float uHeat;
          uniform float uOpacity;
          uniform vec3 uChar;
          uniform vec3 uCrackCool;
          uniform vec3 uCrackHot;
          uniform vec3 uHighlight;
          varying vec2 vUv;

          void main() {
            float dist = length(vUv - 0.5) * 2.0;
            if (dist > 0.90 || dist > uSpread + 0.03) discard;

            float circleMask = 1.0 - smoothstep(0.74, 0.90, dist);
            float spreadMask = 1.0 - smoothstep(uSpread - 0.14, uSpread + 0.02, dist);
            float mask = circleMask * spreadMask;
            if (mask < 0.02) discard;

            vec4 tex = texture2D(uMap, vUv);
            float lavaCore = tex.r;
            float charRim = tex.g;
            float alpha = tex.a * mask * uOpacity;
            if (alpha < 0.04) discard;

            float n = texture2D(uNoise, vUv * 3.0 + vec2(uTime * 0.08, -uTime * 0.18)).g;
            float pulse = 0.80 + 0.20 * sin(uTime * 7.0 - dist * 8.0 + n * 4.0);
            float temp = lavaCore * pulse * uHeat;

            vec3 col = uChar * 0.45;
            col = mix(col, uCrackCool, smoothstep(0.18, 0.30, lavaCore));
            col = mix(col, uCrackHot,  smoothstep(0.32, 0.45, temp));
            col = mix(col, uHighlight * 0.9, smoothstep(0.72, 0.84, temp));
            col = min(col, vec3(0.85));

            gl_FragColor = vec4(col, alpha * clamp(charRim * 0.8 + lavaCore, 0.0, 1.0));
          }
        `})}function B(e,n){return new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.NormalBlending,uniforms:{uNoise:{value:e},uTime:{value:0},uStartZ:{value:-13.8},uHeadZ:{value:-13.8},uTrailW:{value:2.95},uHeadR:{value:4.55},uGlobalCool:{value:0},uOpacity:{value:0},uChar:{value:n.char},uDark:{value:n.dark},uMid:{value:n.mid},uHighlight:{value:n.highlight},uCrackCool:{value:n.crackCool},uCrackHot:{value:n.crackHot}},vertexShader:`
          varying vec2 vLocalXZ;
          void main() {
            vLocalXZ = position.xz;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,fragmentShader:`
          uniform sampler2D uNoise;
          uniform float uTime;
          uniform float uStartZ;
          uniform float uHeadZ;
          uniform float uTrailW;
          uniform float uHeadR;
          uniform float uGlobalCool;
          uniform float uOpacity;
          uniform vec3 uChar;
          uniform vec3 uDark;
          uniform vec3 uMid;
          uniform vec3 uHighlight;
          uniform vec3 uCrackCool;
          uniform vec3 uCrackHot;
          varying vec2 vLocalXZ;

          void main() {
            if (uOpacity < 0.01) discard;

            float x = vLocalXZ.x;
            float z = vLocalXZ.y;

            // Analytical AABB early-out BEFORE any texture fetches (major GPU fillrate win!)
            float maxR = uHeadR + 1.85;
            if (abs(x) > maxR || z < (uStartZ - maxR) || z > (uHeadZ + maxR)) discard;

            float boundsMask = (1.0 - smoothstep(7.2, 8.6, abs(x)))
                             * (1.0 - smoothstep(34.5, 37.5, abs(z)));
            if (boundsMask < 0.02) discard;

            vec2 uvFlow1 = vec2(x * 0.14, z * 0.11 - uTime * 0.07);
            vec2 uvFlow2 = vec2(x * 0.30 + 0.37, z * 0.24 + uTime * 0.04);
            vec3 n1 = texture2D(uNoise, uvFlow1).rgb;
            vec3 n2 = texture2D(uNoise, uvFlow2).rgb;

            float segZ = clamp(z, uStartZ, uHeadZ);
            float meander = (n1.r - 0.5) * 0.65 + sin(z * 0.65) * 0.16;
            float distTrail = length(vec2(x + meander, z - segZ));
            float distHead = length(vec2(x + meander * 0.45, z - uHeadZ));

            float jagged = (n1.g - 0.5) * 0.88 + (n2.b - 0.5) * 0.54;
            float normTrail = (distTrail + jagged) / uTrailW;
            float normHead = (distHead + jagged * 1.1) / uHeadR;
            float normD = min(normTrail, normHead);

            float erode = uGlobalCool * (0.55 + 0.55 * n1.g);
            float outerAlpha = (1.0 - smoothstep(0.92 - erode * 0.6, 1.16 - erode * 0.6, normD)) * boundsMask * uOpacity;
            if (outerAlpha < 0.04) discard;

            float distBehind = max(0.0, uHeadZ - z);
            float trailCool = clamp(distBehind / 24.0, 0.0, 0.72);
            float cool = clamp(trailCool + uGlobalCool * 0.92, 0.0, 1.0);

            float veinRidge = pow(n2.b, 1.35);
            float magmaPool = n1.r * 0.55 + n2.g * 0.45;
            float centerBias = clamp(1.0 - normD * 0.92, 0.0, 1.0);
            float pulse = 0.88 + 0.12 * sin(uTime * 6.5 - z * 1.8 + n1.r * 5.0);

            float heatField = (centerBias * 0.85 + veinRidge * 0.62 + magmaPool * 0.28 - cool * 0.78) * pulse;
            float crustMask = smoothstep(0.84, 0.98, normD);

            vec3 col = uChar * 0.48;
            col = mix(col, uCrackCool, smoothstep(0.16, 0.26, heatField) * (1.0 - crustMask));
            col = mix(col, uDark,      smoothstep(0.32, 0.40, heatField) * (1.0 - crustMask));
            col = mix(col, uMid,       smoothstep(0.50, 0.58, heatField) * (1.0 - crustMask));
            col = mix(col, uCrackHot,  smoothstep(0.64, 0.72, heatField) * (1.0 - crustMask));
            col = mix(col, uHighlight * 0.92, smoothstep(0.76, 0.84, heatField) * (1.0 - crustMask));
            col = min(col, vec3(0.86));

            gl_FragColor = vec4(col, outerAlpha * 0.96);
          }
        `})}function V(e,n){return new t.ShaderMaterial({transparent:!1,depthWrite:!0,blending:t.NormalBlending,side:t.FrontSide,uniforms:{uNoise:{value:e},uTime:{value:0},uDissolve:{value:0},uMid:{value:n.mid},uCoreBody:{value:n.coreBody},uCoreHot:{value:n.coreHot}},vertexShader:`
          uniform float uTime;
          varying vec2 vUv;
          varying vec3 vNormalW;
          varying vec3 vViewDir;

          void main() {
            vUv = uv;
            vec3 pos = position;
            float wave = sin(uv.y * 14.0 - uTime * 22.0) * 0.06;
            pos.xz *= (1.0 + wave);
            vec4 wp = modelMatrix * vec4(pos, 1.0);
            vNormalW = normalize(mat3(modelMatrix) * normal);
            vViewDir = normalize(cameraPosition - wp.xyz);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,fragmentShader:`
          uniform sampler2D uNoise;
          uniform float uTime;
          uniform float uDissolve;
          uniform vec3 uMid;
          uniform vec3 uCoreBody;
          uniform vec3 uCoreHot;
          varying vec2 vUv;
          varying vec3 vNormalW;
          varying vec3 vViewDir;

          void main() {
            float ndv = abs(dot(normalize(vNormalW), normalize(vViewDir)));

            vec2 uv1 = vec2(vUv.x * 2.0, vUv.y * 1.4 - uTime * 3.4);
            vec2 uv2 = vec2(vUv.x * 3.0 + 0.4, vUv.y * 2.2 - uTime * 4.8);
            float n = texture2D(uNoise, uv1).r * 0.65 + texture2D(uNoise, uv2).b * 0.35;

            float topCut = 1.0 - smoothstep(0.84, 1.0, vUv.y + (n - 0.5) * 0.22);
            float shape = n * 0.6 + (1.0 - vUv.y * 0.25) * 0.55 - uDissolve * 1.35;
            if (shape < 0.24 || topCut < 0.15) discard;

            vec3 col = uMid * 0.92;
            col = mix(col, uCoreBody * 0.92, smoothstep(0.32, 0.40, ndv + n * 0.15));
            float hotAxis = smoothstep(0.72, 0.84, ndv + (n - 0.45) * 0.14) * (1.0 - uDissolve * 0.8);
            col = mix(col, uCoreHot, hotAxis);

            gl_FragColor = vec4(col, 1.0);
          }
        `})}function H(e,n,r=!1){return new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.DoubleSide,uniforms:{uNoise:{value:e},uTime:{value:0},uDissolve:{value:0},uIsOuter:{value:+!!r},uForwardDrag:{value:0},uChar:{value:n.char},uDark:{value:n.dark},uMid:{value:n.mid},uHighlight:{value:n.highlight}},vertexShader:`
          uniform sampler2D uNoise;
          uniform float uTime;
          uniform float uIsOuter;
          uniform float uForwardDrag;

          varying vec2 vUv;
          varying vec3 vNormalW;
          varying vec3 vViewDir;

          void main() {
            vUv = uv;
            vec3 pos = position;

            float ang = atan(pos.z, pos.x);
            float flutes = sin(ang * (uIsOuter > 0.5 ? 8.0 : 6.0) - uv.y * 4.5 + uTime * 4.2) * 0.16;
            vec2 dUv = vec2(uv.x * 2.0 + uv.y * 0.30, uv.y * 1.1 - uTime * (uIsOuter > 0.5 ? 2.2 : 1.85));
            float n = texture2D(uNoise, dUv).r;

            vec2 radial = normalize(pos.xz + vec2(0.0001));
            float dispAmt = (0.24 + uv.y * 0.48) * (uIsOuter > 0.5 ? 1.25 : 0.88);
            pos.xz += radial * ((n - 0.42) * dispAmt + flutes * (0.45 + uv.y * 0.6));
            pos.z -= pow(uv.y, 1.75) * uForwardDrag * (uIsOuter > 0.5 ? 2.15 : 1.45);

            vec4 wp = modelMatrix * vec4(pos, 1.0);
            vNormalW = normalize(mat3(modelMatrix) * normal);
            vViewDir = normalize(cameraPosition - wp.xyz);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,fragmentShader:`
          uniform sampler2D uNoise;
          uniform float uTime;
          uniform float uDissolve;
          uniform float uIsOuter;
          uniform vec3 uChar;
          uniform vec3 uDark;
          uniform vec3 uMid;
          uniform vec3 uHighlight;

          varying vec2 vUv;
          varying vec3 vNormalW;
          varying vec3 vViewDir;

          void main() {
            float ndv = abs(dot(normalize(vNormalW), normalize(vViewDir)));

            float twist = vUv.y * (uIsOuter > 0.5 ? -0.40 : 0.34);
            vec2 uv1 = vec2(vUv.x * 3.0 + twist, vUv.y * 1.35 - uTime * (uIsOuter > 0.5 ? 2.55 : 2.1));
            vec2 uv2 = vec2(vUv.x * 5.0 - twist * 1.1 + 0.37, vUv.y * 2.2 - uTime * (uIsOuter > 0.5 ? 3.4 : 2.9));

            vec3 n1 = texture2D(uNoise, uv1).rgb;
            vec3 n2 = texture2D(uNoise, uv2).rgb;
            float flameField = n1.r * 0.54 + n2.g * 0.28 + n2.b * 0.26;

            float heightGrad = mix(0.22, -0.36, pow(vUv.y, 1.15));
            float shellCut = uIsOuter > 0.5 ? -0.14 : -0.02;
            float dissolveSweep = uDissolve * 1.38;

            float shape = flameField + heightGrad + shellCut - dissolveSweep;

            float cutout = smoothstep(0.30, 0.335, shape);
            float topFade = 1.0 - smoothstep(0.90, 1.0, vUv.y);
            float alpha = cutout * topFade;
            if (alpha < 0.08) discard;

            float baseStreak = mix(0.10, 0.22, n2.b) * (1.0 - smoothstep(0.0, 0.16, vUv.y));
            float heat = shape + (1.0 - vUv.y) * 0.06 + baseStreak + ndv * 0.10 - uIsOuter * 0.10;
            float groundSeamWave = 0.018 + n1.r * 0.022;
            float groundSeamOutline = smoothstep(groundSeamWave * 0.55, groundSeamWave * 1.35, vUv.y);
            float outlineMask = smoothstep(0.33, 0.40, shape)
                              * smoothstep(0.14, 0.28, ndv)
                              * mix(0.38, 1.0, groundSeamOutline);

            vec3 col = uChar;
            col = mix(col, uDark,      smoothstep(0.36, 0.39, heat) * outlineMask);
            col = mix(col, uMid,       smoothstep(0.54, 0.575, heat) * outlineMask);
            col = mix(col, uHighlight, smoothstep(0.76, 0.795, heat) * outlineMask);
            col = min(col, vec3(0.86));

            gl_FragColor = vec4(col, alpha * (uIsOuter > 0.5 ? 0.90 : 0.95));
          }
        `})}function U(e,n){return new t.ShaderMaterial({transparent:!1,depthWrite:!0,blending:t.NormalBlending,side:t.DoubleSide,uniforms:{uNoise:{value:e},uTime:{value:0},uSpinTime:{value:0},uDissolve:{value:0},uChar:{value:n.char},uDark:{value:n.dark},uMid:{value:n.mid},uHighlight:{value:n.highlight}},vertexShader:`
          attribute vec3 aRibbonMeta; // x = spinSpeed, y = uvSpeed, z = uvOffset
          uniform float uSpinTime;
          varying vec2 vUv;
          varying vec2 vRibbonUv;

          void main() {
            vUv = uv;
            vRibbonUv = aRibbonMeta.yz;
            float a = uSpinTime * aRibbonMeta.x;
            float ca = cos(a);
            float sa = sin(a);
            vec3 p = position;
            p.x = position.x * ca + position.z * sa;
            p.z = -position.x * sa + position.z * ca;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `,fragmentShader:`
          uniform sampler2D uNoise;
          uniform float uTime;
          uniform float uDissolve;
          uniform vec3 uChar;
          uniform vec3 uDark;
          uniform vec3 uMid;
          uniform vec3 uHighlight;
          varying vec2 vUv;
          varying vec2 vRibbonUv;

          void main() {
            float across = 1.0 - abs(vUv.y * 2.0 - 1.0);
            float ends = smoothstep(0.0, 0.08, vUv.x) * (1.0 - smoothstep(0.78, 1.0, vUv.x));

            float spd = vRibbonUv.x;
            float off = vRibbonUv.y;
            vec2 uv1 = vec2(vUv.x * 3.0 - uTime * spd + off, vUv.y * 1.4);
            vec2 uv2 = vec2(vUv.x * 5.5 - uTime * (spd * 1.35) + off * 1.7, vUv.y * 2.0);
            float n = texture2D(uNoise, uv1).r * 0.62 + texture2D(uNoise, uv2).b * 0.38;

            float val = (0.35 + 0.78 * n) * across * ends;
            float thresh = 0.24 + uDissolve * 0.72;
            if (val < thresh) discard;

            float band = val - thresh;
            vec3 col = uChar;
            col = mix(col, uDark,      smoothstep(0.04, 0.065, band));
            col = mix(col, uMid,       smoothstep(0.14, 0.17, band));
            col = mix(col, uHighlight, smoothstep(0.30, 0.34, band));
            col = min(col, vec3(0.85));

            gl_FragColor = vec4(col, 1.0);
          }
        `})}function W(e,n){return new t.ShaderMaterial({transparent:!1,depthWrite:!0,blending:t.NormalBlending,uniforms:{uNoise:{value:e},uLightPower:{value:1},uPillarWorldPos:{value:new t.Vector3},uSmokeDark:{value:n.smokeDark},uSmokeMid:{value:n.smokeMid},uSmokeBounce:{value:n.smokeBounce},uHighlight:{value:n.highlight}},vertexShader:`
          varying vec3 vNormalW;
          varying vec3 vWorldPos;
          varying vec3 vViewDir;
          varying vec3 vLocalPos;
          varying vec3 vInstData;

          void main() {
            vLocalPos = position;
            vInstData = vec3(1.0);
            #ifdef USE_INSTANCING_COLOR
              vInstData = instanceColor;
            #endif

            mat4 instM = mat4(1.0);
            #ifdef USE_INSTANCING
              instM = instanceMatrix;
            #endif

            vec4 wp = modelMatrix * instM * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            vNormalW = normalize(mat3(modelMatrix) * mat3(instM) * normal);
            vViewDir = normalize(cameraPosition - wp.xyz);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,fragmentShader:`
          uniform sampler2D uNoise;
          uniform float uLightPower;
          uniform vec3 uPillarWorldPos;
          uniform vec3 uSmokeDark;
          uniform vec3 uSmokeMid;
          uniform vec3 uSmokeBounce;
          uniform vec3 uHighlight;

          varying vec3 vNormalW;
          varying vec3 vWorldPos;
          varying vec3 vViewDir;
          varying vec3 vLocalPos;
          varying vec3 vInstData;

          void main() {
            float dissolve = vInstData.r;
            float heat = vInstData.g;
            if (dissolve > 0.96) discard;

            float n = texture2D(uNoise, vLocalPos.xy * 0.7 + vLocalPos.zy * 0.7).g;
            if (n < dissolve) discard;

            vec3 N = normalize(vNormalW);
            vec3 V = normalize(vViewDir);
            float relY = clamp((vWorldPos.y - uPillarWorldPos.y) * 0.7 + 1.2, 0.8, 12.0);
            vec3 corePos = vec3(uPillarWorldPos.x, uPillarWorldPos.y + relY, uPillarWorldPos.z);
            vec3 L = normalize(corePos - vWorldPos);

            float facingCore = clamp(dot(N, L), 0.0, 1.0);
            float underSide = clamp(-N.y * 0.58 + facingCore * 0.85, 0.0, 1.0);
            float rim = pow(1.0 - max(dot(N, V), 0.0), 2.2);

            vec3 col = uSmokeDark;
            col = mix(col, uSmokeMid, smoothstep(0.15, 0.22, underSide + rim * 0.28));
            col = mix(col, uSmokeBounce * 0.94, smoothstep(0.42, 0.48, underSide + rim * 0.18 * facingCore) * uLightPower * heat);
            col = mix(col, uHighlight * 0.84, smoothstep(0.72, 0.78, underSide + rim * 0.38 * facingCore) * uLightPower * heat);

            col = min(col, vec3(0.82));
            gl_FragColor = vec4(col, 1.0);
          }
        `})}function G(e){return new t.ShaderMaterial({transparent:!1,depthWrite:!0,blending:t.NormalBlending,uniforms:{uLightPower:{value:1},uPillarWorldPos:{value:new t.Vector3},uChar:{value:e.char},uSmokeBounce:{value:e.smokeBounce},uHighlight:{value:e.highlight}},vertexShader:`
          varying vec3 vNormalW;
          varying vec3 vWorldPos;
          varying vec3 vLocalPos;
          varying vec3 vViewDir;

          void main() {
            vLocalPos = position;
            mat4 instM = mat4(1.0);
            #ifdef USE_INSTANCING
              instM = instanceMatrix;
            #endif
            vec4 wp = modelMatrix * instM * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            vNormalW = normalize(mat3(modelMatrix) * mat3(instM) * normal);
            vViewDir = normalize(cameraPosition - wp.xyz);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,fragmentShader:`
          uniform float uLightPower;
          uniform vec3 uPillarWorldPos;
          uniform vec3 uChar;
          uniform vec3 uSmokeBounce;
          uniform vec3 uHighlight;
          varying vec3 vNormalW;
          varying vec3 vWorldPos;
          varying vec3 vLocalPos;
          varying vec3 vViewDir;

          void main() {
            vec3 N = normalize(vNormalW);
            vec3 V = normalize(vViewDir);
            float relY = clamp(vWorldPos.y - uPillarWorldPos.y, 1.5, 10.0);
            vec3 L = normalize(vec3(uPillarWorldPos.x, uPillarWorldPos.y + relY, uPillarWorldPos.z) - vWorldPos);
            float cel = step(0.35, dot(N, L));
            float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0) * max(dot(N, L), 0.0);

            float veinPattern = abs(sin(vLocalPos.x * 16.0 + vLocalPos.y * 11.0) * cos(vLocalPos.z * 14.0 - vLocalPos.x * 8.0));
            float vein = smoothstep(0.84, 0.91, veinPattern);

            vec3 obsidian = mix(vec3(0.05, 0.04, 0.07), uChar, 0.45);
            vec3 col = mix(obsidian, obsidian + uSmokeBounce * 0.42, cel * uLightPower);
            col += uSmokeBounce * smoothstep(0.25, 0.45, rim) * 0.65 * uLightPower;
            col = mix(col, mix(uSmokeBounce, uHighlight, 0.65) * 0.96, vein * uLightPower);

            gl_FragColor = vec4(col, 1.0);
          }
        `})}function K(e,n){return new t.ShaderMaterial({depthWrite:!0,side:t.FrontSide,uniforms:{uNoise:{value:e},uAge:{value:0},uChar:{value:n.char},uDark:{value:n.dark},uMid:{value:n.mid},uHighlight:{value:n.highlight},uCoreHot:{value:n.coreHot},uSmokeDark:{value:n.smokeDark},uSmokeMid:{value:n.smokeMid}},vertexShader:`
          varying vec3 vShape;
          varying vec3 vNormal;
          varying vec3 vView;
          varying vec3 vOutside;
          varying float vSeed;

          void main() {
            vSeed = instanceColor.r;
            vShape = position;
            vec3 p = position * (1.0 + 0.13 * sin(position.y * 9.0 + position.x * 5.0 + vSeed * 7.0)
                                    + 0.10 * cos(position.z * 8.0 - position.y * 3.0 - vSeed * 9.0));
            vec4 mv = modelViewMatrix * instanceMatrix * vec4(p, 1.0);
            mat3 basis = mat3(instanceMatrix);
            vec3 invScaleSq = 1.0 / vec3(dot(basis[0], basis[0]), dot(basis[1], basis[1]), dot(basis[2], basis[2]));
            vNormal = normalize(normalMatrix * basis * (normal * invScaleSq));
            vec3 center = instanceMatrix[3].xyz;
            vOutside = normalize(mat3(modelViewMatrix) * vec3(center.x, 0.0, center.z));
            vView = -mv.xyz;
            gl_Position = projectionMatrix * mv;
          }
        `,fragmentShader:`
          uniform sampler2D uNoise;
          uniform float uAge;
          uniform vec3 uChar;
          uniform vec3 uDark;
          uniform vec3 uMid;
          uniform vec3 uHighlight;
          uniform vec3 uCoreHot;
          uniform vec3 uSmokeDark;
          uniform vec3 uSmokeMid;
          varying vec3 vShape;
          varying vec3 vNormal;
          varying vec3 vView;
          varying vec3 vOutside;
          varying float vSeed;

          void main() {
            vec3 n = normalize(vNormal);
            float rim = 1.0 - max(0.0, dot(n, normalize(vView)));
            float coarse = texture2D(uNoise, vShape.xy * 0.55 + vShape.z * 0.32 + vec2(vSeed, -uAge * 0.9)).r;
            float fine = texture2D(uNoise, vShape.zy * 1.20 + vec2(vSeed * 1.9, uAge * 0.5)).b;
            float field = coarse * 0.71 + fine * 0.29;
            // Erode the cooled skin along stable seams, leaving no invisible depth behind.
            float ashField = texture2D(uNoise, vShape.xy * 0.55 + vShape.zy * 0.26 + vec2(vSeed * 2.6, vSeed)).g;
            float erosion = smoothstep(0.26 + vSeed * 0.04, ${d.toFixed(2)}, uAge);
            if (ashField + (vShape.y + 1.0) * 0.065 - rim * 0.12 < -0.06 + erosion * 1.21) discard;

            float outer = smoothstep(0.10, 0.78, dot(n, normalize(vOutside)));
            float hot = field + n.y * 0.14 - vShape.y * 0.14 - uAge * 0.47 + outer * 0.10;
            vec3 col = mix(uChar, uDark, smoothstep(0.19, 0.25, hot));
            col = mix(col, uMid, smoothstep(0.28, 0.36, hot));
            col = mix(col, uHighlight, smoothstep(0.41, 0.48, hot));
            col = mix(col, uCoreHot, smoothstep(0.58, 0.68, hot) * (1.0 - smoothstep(0.02, 0.13, uAge)));
            float edge = rim * rim * (0.18 + outer * 0.26) * (1.0 - smoothstep(0.22, 0.48, uAge));
            col += uMid * edge;
            float cooling = smoothstep(0.17, 0.60, uAge);
            vec3 smokeTone = mix(uSmokeDark, uSmokeMid, smoothstep(0.25, 0.76, ashField));
            smokeTone = mix(smokeTone, vec3(0.115, 0.105, 0.11), 0.28 + 0.26 * rim + ashField * 0.14);
            col = mix(col, smokeTone, cooling);
            gl_FragColor = vec4(col, 1.0);
            #include <colorspace_fragment>
          }
        `})}function q(e,n){return new t.ShaderMaterial({transparent:!0,depthWrite:!1,uniforms:{uNoise:{value:e},uAge:{value:0},uSmokeDark:{value:n.smokeDark},uSmokeMid:{value:n.smokeMid},uSmokeBounce:{value:n.smokeBounce}},vertexShader:`
          varying vec2 vPuff;
          varying float vSeed;
          void main() {
            vPuff = position.xy;
            vSeed = instanceColor.r;
            vec4 mv = modelViewMatrix * instanceMatrix[3];
            mv.xy += position.xy * vec2(length(modelMatrix[0].xyz * instanceMatrix[0].x),
                                        length(modelMatrix[1].xyz * instanceMatrix[1].y));
            gl_Position = projectionMatrix * mv;
          }
        `,fragmentShader:`
          uniform sampler2D uNoise;
          uniform float uAge;
          uniform vec3 uSmokeDark;
          uniform vec3 uSmokeMid;
          uniform vec3 uSmokeBounce;
          varying vec2 vPuff;
          varying float vSeed;
          void main() {
            float age = clamp((uAge - vSeed * 0.11) / (0.89 + vSeed * 0.11), 0.0, 1.0);
            float fade = smoothstep(0.0, 0.13, age) * (1.0 - smoothstep(0.24 + vSeed * 0.23, 0.89 + vSeed * 0.11, age));
            vec2 uv = vPuff * vec2(0.30, 0.35) + vec2(vSeed * 4.0, -age * 0.14);
            vec2 noise = texture2D(uNoise, uv).rg;
            float swirl = texture2D(uNoise, uv * 1.67 + (noise - 0.5) * 0.18).g;
            float rim = length(vPuff) + (noise.r - 0.5) * 0.43;
            float edge = 1.0 - smoothstep(0.28, 0.89, rim);
            float gaps = smoothstep(0.29 + age * 0.08, 0.69, swirl);
            float alpha = edge * (0.38 + gaps * 0.62) * fade * 0.76;
            if (alpha < 0.004) discard;
            vec3 col = mix(uSmokeDark, uSmokeMid, 0.36 + gaps * 0.64);
            col = mix(col, vec3(0.115, 0.105, 0.11), 0.48 + gaps * 0.28);
            col += uSmokeBounce * (1.0 - smoothstep(0.0, 0.30, age)) * gaps * 0.14;
            gl_FragColor = vec4(col, alpha);
            #include <colorspace_fragment>
          }
        `})}function J(e){return new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,uniforms:{uAge:{value:0},uHighlight:{value:e.highlight},uCoreHot:{value:e.coreHot}},vertexShader:`
          varying vec2 vFlash;
          void main() {
            vFlash = position.xy;
            vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
            mv.xy += position.xy * vec2(length(modelViewMatrix[0].xyz), length(modelViewMatrix[1].xyz));
            gl_Position = projectionMatrix * mv;
          }
        `,fragmentShader:`
          uniform float uAge;
          uniform vec3 uHighlight;
          uniform vec3 uCoreHot;
          varying vec2 vFlash;
          void main() {
            float r = length(vFlash);
            float core = (1.0 - smoothstep(0.08, 0.43, r)) * (1.0 - smoothstep(0.0, 0.10, uAge));
            float halo = pow(max(0.0, 1.0 - r), 2.4) * (1.0 - smoothstep(0.0, 0.23, uAge));
            gl_FragColor = vec4(mix(uHighlight, uCoreHot, core), core * 0.64 + halo * 0.36);
            #include <colorspace_fragment>
          }
        `})}function Y(e,n){return new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.DoubleSide,uniforms:{uNoise:{value:e},uTime:{value:0},uDissolve:{value:0},uChar:{value:n.char},uDark:{value:n.dark},uMid:{value:n.mid},uHighlight:{value:n.highlight}},vertexShader:`
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,fragmentShader:`
          uniform sampler2D uNoise;
          uniform float uTime;
          uniform float uDissolve;
          uniform vec3 uChar;
          uniform vec3 uDark;
          uniform vec3 uMid;
          uniform vec3 uHighlight;
          varying vec2 vUv;

          void main() {
            vec2 uv1 = vec2(vUv.x * 6.0, vUv.y * 1.4 - uTime * 1.75);
            vec2 uv2 = vec2(vUv.x * 10.0 + 0.31, vUv.y * 2.2 - uTime * 2.4);
            vec3 n1 = texture2D(uNoise, uv1).rgb;
            vec3 n2 = texture2D(uNoise, uv2).rgb;

            float wave = n1.r * 0.58 + n2.b * 0.42;
            float radialBody = (1.0 - vUv.y) * 0.92 + wave * 0.56 - uDissolve * 1.25;
            float edge = smoothstep(0.36, 0.41, radialBody);
            if (edge < 0.05) discard;

            vec3 col = uChar;
            col = mix(col, uDark,      smoothstep(0.41, 0.45, radialBody));
            col = mix(col, uMid,       smoothstep(0.58, 0.62, radialBody));
            col = mix(col, uHighlight, smoothstep(0.80, 0.85, radialBody));
            col = min(col, vec3(0.85));

            gl_FragColor = vec4(col, edge * 0.95);
          }
        `})}function ee(e){return new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uOpacity:{value:0},uHighlight:{value:e.highlight},uCoreHot:{value:e.coreHot}},vertexShader:`
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,fragmentShader:`
          uniform float uOpacity;
          uniform vec3 uHighlight;
          uniform vec3 uCoreHot;
          varying vec2 vUv;
          void main() {
            float band = sin(vUv.y * 3.14159265);
            float edge = smoothstep(0.25, 0.65, band);
            vec3 col = mix(uHighlight * 0.85, uCoreHot * 0.96, smoothstep(0.55, 0.9, band));
            gl_FragColor = vec4(col, edge * uOpacity);
          }
        `})}function te(e){return new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uColor:{value:e.lightning},uOpacity:{value:0}},vertexShader:`
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,fragmentShader:`
          uniform vec3 uColor;
          uniform float uOpacity;
          varying vec2 vUv;
          void main() {
            float center = 1.0 - abs(vUv.y * 2.0 - 1.0);
            float ends = smoothstep(0.0, 0.10, vUv.x) * (1.0 - smoothstep(0.88, 1.0, vUv.x));
            float mask = smoothstep(0.18, 0.55, center) * ends;
            if (mask < 0.04) discard;
            gl_FragColor = vec4(uColor, mask * uOpacity);
          }
        `})}function ne(e){return new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.DoubleSide,uniforms:{uDark:{value:e.dark},uMid:{value:e.mid},uHighlight:{value:e.highlight},uCoreHot:{value:e.coreHot}},vertexShader:`
          varying vec2 vUv;
          varying vec3 vInstData;
          void main() {
            vUv = uv;
            vInstData = vec3(1.0);
            #ifdef USE_INSTANCING_COLOR
              vInstData = instanceColor;
            #endif
            mat4 instM = mat4(1.0);
            #ifdef USE_INSTANCING
              instM = instanceMatrix;
            #endif
            gl_Position = projectionMatrix * modelViewMatrix * instM * vec4(position, 1.0);
          }
        `,fragmentShader:`
          uniform vec3 uDark;
          uniform vec3 uMid;
          uniform vec3 uHighlight;
          uniform vec3 uCoreHot;
          varying vec2 vUv;
          varying vec3 vInstData;

          void main() {
            float heat = vInstData.r;
            float alpha = vInstData.g;
            if (alpha < 0.03) discard;

            vec2 p = abs(vUv - 0.5) * 2.0;
            float diamond = 1.0 - (p.x * 1.1 + p.y * 0.95);
            float mask = smoothstep(0.05, 0.22, diamond);
            if (mask < 0.04) discard;

            vec3 col = uDark;
            col = mix(col, uMid, smoothstep(0.20, 0.35, heat));
            col = mix(col, uHighlight, smoothstep(0.50, 0.65, heat));
            col = mix(col, uCoreHot, smoothstep(0.78, 0.92, heat * diamond * 1.25));

            gl_FragColor = vec4(col, mask * alpha);
          }
        `})}function X(e,n,r,i,a){let o=new t.CylinderGeometry(r,n,e,i,a,!0);o.translate(0,e/2,0);let s=o.attributes.position;for(let t=0;t<s.count;t++){let n=s.getX(t),r=s.getY(t),i=s.getZ(t),a=g(r/e),o=g(1-a*3.5)**2.2*.58,c=-Math.sin(Math.min(a*2.2,1)*Math.PI)*.08,l=a**2.2*.26,u=1+o+c+l;s.setXYZ(t,n*u,r,i*u)}return o.computeVertexNormals(),o}function re(){let e=[{height:18.8,turns:2.2,radBottom:2.5,radTop:3.35,widthBottom:1.25,widthTop:.34,phase:0,dir:1,spin:3.1,uvSpd:2.2},{height:17.6,turns:2.5,radBottom:2.85,radTop:3.75,widthBottom:1.1,widthTop:.3,phase:Math.PI*.68,dir:1,spin:3.7,uvSpd:2.6},{height:16,turns:2,radBottom:3.15,radTop:4.1,widthBottom:.95,widthTop:.26,phase:Math.PI*1.38,dir:-1,spin:-2.5,uvSpd:2.4}],n=[],r=[],i=[],a=[],o=0;for(let t=0;t<e.length;t++){let s=e[t],c=t*.33;for(let e=0;e<=72;e++){let t=e/72,l=s.phase+s.dir*t*s.turns*Math.PI*2,u=t*s.height,d=_(s.radBottom,s.radTop,t**.85)+Math.sin(t*Math.PI*2)*.28,f=_(s.widthBottom,s.widthTop,t)*Math.sin(Math.min(t*5,1)*Math.PI*.5),p=Math.cos(l)*d,m=Math.sin(l)*d,h=Math.cos(l)*f*.35,g=Math.sin(l)*f*.35;if(n.push(p-h,u-f*.88,m-g),n.push(p+h,u+f*.88,m+g),r.push(t,0,t,1),i.push(s.spin,s.uvSpd,c,s.spin,s.uvSpd,c),e<72){let t=o+e*2;a.push(t,t+1,t+2,t+1,t+3,t+2)}}o+=146}let s=new t.BufferGeometry;return s.setAttribute(`position`,new t.Float32BufferAttribute(n,3)),s.setAttribute(`uv`,new t.Float32BufferAttribute(r,2)),s.setAttribute(`aRibbonMeta`,new t.Float32BufferAttribute(i,3)),s.setIndex(a),s.computeVertexNormals(),s}function ie(e,n,r,i){let a=new t.CylinderGeometry(n,e,r,i*3,6,!0);a.translate(0,r/2,0);let o=a.attributes.position;for(let e=0;e<o.count;e++){let t=o.getX(e),n=o.getY(e),a=o.getZ(e),s=g(n/r),c=.45+.55*Math.abs(Math.sin(Math.atan2(a,t)*i*.5))**.7,l=1+s**1.4*(.4+.32*c);o.setXYZ(e,t*l,Math.max(0,n)*c,a*l)}return a.computeVertexNormals(),a}function Z(e,n,r=40){let i=new t.RingGeometry(e,n,r,1);i.rotateX(-Math.PI/2);let a=i.attributes.position,o=i.attributes.uv;for(let t=0;t<a.count;t++){let r=a.getX(t),i=a.getZ(t),s=Math.hypot(r,i),c=(Math.atan2(i,r)+Math.PI)/(Math.PI*2);o.setXY(t,c,g((s-e)/(n-e)))}return i}function ae(){let e=new t.DodecahedronGeometry(.42,0),n=e.attributes.position;for(let e=0;e<n.count;e++){let t=n.getX(e),r=n.getY(e),i=n.getZ(e),a=.7+(Math.sin(t*17.3+r*29.7+i*43.1)*.5+.5)*.55;n.setXYZ(e,t*a,r*a*1.25,i*a)}return e.computeVertexNormals(),e}function oe(){let e=[-.08,-.48,0,.08,-.48,0,.08,.48,0,-.08,.48,0,0,-.48,-.08,0,-.48,.08,0,.48,.08,0,.48,-.08],n=[0,0,1,0,1,1,0,1,0,0,1,0,1,1,0,1],r=[0,1,2,0,2,3,4,5,6,4,6,7],i=new t.BufferGeometry;return i.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),i.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),i.setIndex(r),i}function se(e=6,n=16){let r=(n+1)*2,i=e*r,a=new Float32Array(i*3),o=new Float32Array(i*2),s=[];for(let t=0;t<e;t++){let e=t*r;for(let t=0;t<=n;t++){let r=t/n,i=(e+t*2)*2;if(o[i+0]=r,o[i+1]=0,o[i+2]=r,o[i+3]=1,t<n){let n=e+t*2;s.push(n,n+1,n+2,n+1,n+3,n+2)}}}let c=new t.BufferGeometry,l=new t.BufferAttribute(a,3);return l.setUsage(t.DynamicDrawUsage),c.setAttribute(`position`,l),c.setAttribute(`uv`,new t.BufferAttribute(o,2)),c.setIndex(s),c}var Q=class e{static _shared=null;static _refCount=0;static acquireSharedAssets(){if(!e._shared){let n=19.5,r=new t.CylinderGeometry(.92,.88,n,20,14,!0);r.translate(0,n/2,0);let i=e=>typeof document>`u`?new t.Texture:e();e._shared={magicCircleTex:i(P),volcanicCracksTex:i(F),flameNoiseTex:i(I),pillarGlowTex:N(),cracksGeo:new t.PlaneGeometry(16,16).rotateX(-Math.PI/2),lavaTrailGeo:new t.PlaneGeometry(18,76).rotateX(-Math.PI/2),circleGeo:new t.PlaneGeometry(10.8,10.8).rotateX(-Math.PI/2),focalRingGeo:Z(.85,1.35,36),lavaBurstGeo:new t.IcosahedronGeometry(1,3),lavaBurstFlashGeo:new t.PlaneGeometry(2,2),baseSplashGeo:Z(1.5,5.1,48),coreGeo:r,mainPillarGeo:X(n,2.1,2.35,32,24),outerTonguesGeo:X(n*.94,2.48,2.95,28,20),baseCrownGeo:ie(2.95,5.15,3.8,16),ribbonsGeo:re(),smokeGeo:new t.IcosahedronGeometry(.92,1),rockGeo:ae(),sparkGeo:oe()}}return e._refCount++,e._shared}static releaseSharedAssets(){if(e._refCount=Math.max(0,e._refCount-1),e._refCount===0&&e._shared){let t=e._shared;t.magicCircleTex.dispose(),t.volcanicCracksTex.dispose(),t.flameNoiseTex.dispose(),t.pillarGlowTex.dispose(),t.cracksGeo.dispose(),t.lavaTrailGeo.dispose(),t.circleGeo.dispose(),t.focalRingGeo.dispose(),t.lavaBurstGeo.dispose(),t.lavaBurstFlashGeo.dispose(),t.baseSplashGeo.dispose(),t.coreGeo.dispose(),t.mainPillarGeo.dispose(),t.outerTonguesGeo.dispose(),t.baseCrownGeo.dispose(),t.ribbonsGeo.dispose(),t.smokeGeo.dispose(),t.rockGeo.dispose(),t.sparkGeo.dispose(),e._shared=null}}constructor(n={}){this.options=Object.assign({},h,n),this.shared=e.acquireSharedAssets(),this.colors=L(this.options.theme),this.time=0,this.circleAngle=0,this.disposed=!1,this.group=new t.Group,this.group.name=`HellfirePillarVFX`,this.originGroup=new t.Group,this.pillarGroup=new t.Group,this.group.add(this.originGroup,this.pillarGroup);let r=this.shared,i=this.colors;this.cracksMat=z(r.volcanicCracksTex,r.flameNoiseTex,i),this.lavaTrailMat=B(r.flameNoiseTex,i),this.circleMat=R(r.magicCircleTex,r.flameNoiseTex,i),this.focalRingMat=ee(i),this.lavaBurstMat=K(r.flameNoiseTex,i),this.lavaBurstSmokeMat=q(r.flameNoiseTex,i),this.lavaBurstFlashMat=J(i),this.baseSplashMat=Y(r.flameNoiseTex,i),this.coreMat=V(r.flameNoiseTex,i),this.mainPillarMat=H(r.flameNoiseTex,i,!1),this.outerTonguesMat=H(r.flameNoiseTex,i,!0),this.baseCrownMat=H(r.flameNoiseTex,i,!1),this.ribbonsMat=U(r.flameNoiseTex,i),this.smokeMat=W(r.flameNoiseTex,i),this.rockMat=G(i),this.lightningMat=te(i),this.sparkMat=ne(i),this._materials=[this.cracksMat,this.lavaTrailMat,this.circleMat,this.focalRingMat,this.lavaBurstMat,this.lavaBurstSmokeMat,this.lavaBurstFlashMat,this.baseSplashMat,this.coreMat,this.mainPillarMat,this.outerTonguesMat,this.baseCrownMat,this.ribbonsMat,this.smokeMat,this.rockMat,this.lightningMat,this.sparkMat],this.cracksMesh=new t.Mesh(r.cracksGeo,this.cracksMat),this.cracksMesh.position.y=.014,this.cracksMesh.renderOrder=1,this.cracksMesh.matrixAutoUpdate=!1,this.cracksMesh.updateMatrix(),this.originGroup.add(this.cracksMesh),this.lavaTrailMesh=new t.Mesh(r.lavaTrailGeo,this.lavaTrailMat),this.lavaTrailMesh.position.y=.024,this.lavaTrailMesh.renderOrder=2,this.lavaTrailMesh.visible=!1,this.lavaTrailMesh.matrixAutoUpdate=!1,this.lavaTrailMesh.updateMatrix(),this.group.add(this.lavaTrailMesh),this.circleMesh=new t.Mesh(r.circleGeo,this.circleMat),this.circleMesh.position.y=.036,this.circleMesh.renderOrder=3,this.originGroup.add(this.circleMesh),this.focalRingMesh=new t.Mesh(r.focalRingGeo,this.focalRingMat),this.focalRingMesh.position.y=.12,this.focalRingMesh.renderOrder=4,this.focalRingMesh.visible=!1,this.originGroup.add(this.focalRingMesh);let a=C(73187);this.lavaBurstLobes=Array.from({length:10},(e,t)=>{let n=t*2.39996+a()*.4;return{angle:n,x:Math.cos(n),z:Math.sin(n),radius:1.3+a()*2.2,reach:2+a()*3,lift:1.4+a()*3.2,width:1.25+a()*.75,height:1.65+a()*.9}}),this.lavaBurst=new t.InstancedMesh(r.lavaBurstGeo,this.lavaBurstMat,this.lavaBurstLobes.length),this.lavaBurst.name=`hellfire-lava-eruption`,this.lavaBurst.instanceMatrix.setUsage(t.DynamicDrawUsage),this.lavaBurst.renderOrder=5,this.lavaBurst.frustumCulled=!1,this.lavaBurst.visible=!1,this.lavaBurstSmoke=new t.InstancedMesh(r.lavaBurstFlashGeo,this.lavaBurstSmokeMat,this.lavaBurstLobes.length),this.lavaBurstSmoke.name=`hellfire-lava-embersmoke`,this.lavaBurstSmoke.instanceMatrix.setUsage(t.DynamicDrawUsage),this.lavaBurstSmoke.renderOrder=5,this.lavaBurstSmoke.frustumCulled=!1,this.lavaBurstSmoke.visible=!1;for(let e=0;e<this.lavaBurstLobes.length;e++)k.setRGB(a(),0,0),this.lavaBurst.setColorAt(e,k),this.lavaBurstSmoke.setColorAt(e,k);if(this.lavaBurstFlash=new t.Mesh(r.lavaBurstFlashGeo,this.lavaBurstFlashMat),this.lavaBurstFlash.name=`hellfire-lava-flash`,this.lavaBurstFlash.position.y=1.65,this.lavaBurstFlash.renderOrder=10,this.lavaBurstFlash.frustumCulled=!1,this.lavaBurstFlash.visible=!1,this.originGroup.add(this.lavaBurst,this.lavaBurstSmoke,this.lavaBurstFlash),this.baseSplashMesh=new t.Mesh(r.baseSplashGeo,this.baseSplashMat),this.baseSplashMesh.position.y=.048,this.baseSplashMesh.renderOrder=4,this.baseSplashMesh.visible=!1,this.pillarGroup.add(this.baseSplashMesh),this.coreMesh=new t.Mesh(r.coreGeo,this.coreMat),this.coreMesh.position.y=-.06,this.coreMesh.renderOrder=5,this.pillarGroup.add(this.coreMesh),this.mainPillarMesh=new t.Mesh(r.mainPillarGeo,this.mainPillarMat),this.mainPillarMesh.position.y=-.06,this.mainPillarMesh.renderOrder=6,this.pillarGroup.add(this.mainPillarMesh),this.outerTonguesMesh=new t.Mesh(r.outerTonguesGeo,this.outerTonguesMat),this.outerTonguesMesh.position.y=-.06,this.outerTonguesMesh.renderOrder=7,this.pillarGroup.add(this.outerTonguesMesh),this.baseCrownMesh=new t.Mesh(r.baseCrownGeo,this.baseCrownMat),this.baseCrownMesh.position.y=-.04,this.baseCrownMesh.renderOrder=8,this.pillarGroup.add(this.baseCrownMesh),this.pillarGlow=null,this.options.useSoftGlow){let e=new t.SpriteMaterial({map:r.pillarGlowTex,color:i.mid,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,opacity:0,toneMapped:!1});this.pillarGlow=new t.Sprite(e),this.pillarGlow.name=`hellfire-pillar-glow`,this.pillarGlow.position.y=10.2,this.pillarGlow.scale.set(12.5,23.4,1),this.pillarGlow.renderOrder=9,this.pillarGroup.add(this.pillarGlow),this._materials.push(e)}this.ribbonsMesh=new t.Mesh(r.ribbonsGeo,this.ribbonsMat),this.ribbonsMesh.renderOrder=8,this.pillarGroup.add(this.ribbonsMesh),this.LIGHTNING_COUNT=6,this.LIGHTNING_SEGS=16,this.lightningGeo=se(this.LIGHTNING_COUNT,this.LIGHTNING_SEGS),this.lightningMesh=new t.Mesh(this.lightningGeo,this.lightningMat),this.lightningMesh.frustumCulled=!1,this.lightningMesh.renderOrder=11,this.lightningMesh.visible=!1,this.pillarGroup.add(this.lightningMesh),this._lightningLastStep=-1,this.MAX_SMOKE=96,this.smokeInst=new t.InstancedMesh(r.smokeGeo,this.smokeMat,this.MAX_SMOKE),this.smokeInst.instanceMatrix.setUsage(t.DynamicDrawUsage),this.smokeInst.frustumCulled=!1,this.smokeInst.setColorAt(0,k.setRGB(1,0,0)),this.smokeInst.instanceColor.setUsage(t.DynamicDrawUsage),this.smokeInst.count=0,this.smokeInst.visible=!1,this.group.add(this.smokeInst);let o=C(4102);this.smokeData=Array.from({length:this.MAX_SMOKE},(e,t)=>{let n=t<16?`wisp`:t<64?`collar`:`mid`;return{tier:n,angle:t/this.MAX_SMOKE*Math.PI*2+(o()-.5)*.5,rad0:n===`wisp`?3.2+o()*2.2:n===`collar`?2.1+o()*2.1:2.6+o()*1.9,y0:n===`wisp`?.25+o()*.5:n===`collar`?.45+o()*1.2:4.2+o()*8.5,radSpeed:n===`collar`?1.4+o()*1.8:.7+o()*1.1,ySpeed:n===`collar`?.7+o()*1.3:2.6+o()*3,maxScale:n===`wisp`?.55+o()*.45:n===`collar`?1.15+o()*1.1:.85+o()*.95,life:n===`collar`?1.15+o()*.85:.95+o()*.75,phase:o(),rotX:o()*6.28,rotY:o()*6.28,rotSpd:(o()-.5)*1.4}}),this.MAX_ROCKS=64,this.rockInst=new t.InstancedMesh(r.rockGeo,this.rockMat,this.MAX_ROCKS),this.rockInst.instanceMatrix.setUsage(t.DynamicDrawUsage),this.rockInst.frustumCulled=!1,this.rockInst.count=0,this.rockInst.visible=!1,this.group.add(this.rockInst);let s=C(8817);this.rockData=Array.from({length:this.MAX_ROCKS},(e,n)=>({angle0:s()*Math.PI*2,rad0:1.5+s()*3.4,radVel:1.4+s()*3.2,vy0:6.2+s()*9.5,orbitSpd:(.8+s()*1.8)*(s()>.25?1:-1),delay:n<32?s()*.32:.32+s()*1.75,life:1.65+s()*1.3,scale:.38+s()*.78,rot0:new t.Vector3(s()*6,s()*6,s()*6),rotSpd:new t.Vector3((s()-.5)*8,(s()-.5)*8,(s()-.5)*8)})),this.MAX_SPARKS=300,this.sparkInst=new t.InstancedMesh(r.sparkGeo,this.sparkMat,this.MAX_SPARKS),this.sparkInst.instanceMatrix.setUsage(t.DynamicDrawUsage),this.sparkInst.frustumCulled=!1,this.sparkInst.renderOrder=10,this.sparkInst.setColorAt(0,k.setRGB(0,0,0)),this.sparkInst.instanceColor.setUsage(t.DynamicDrawUsage),this.sparkInst.count=0,this.sparkInst.visible=!1,this.group.add(this.sparkInst);let c=C(5513);if(this.sparkData=Array.from({length:this.MAX_SPARKS},(e,t)=>{let n=t<72?`implode`:t<220?`vortex`:`trail`;return{kind:n,angle0:c()*Math.PI*2,rad0:n===`implode`?4+c()*4.2:n===`vortex`?1.5+c()*3.5:(c()-.5)*3.6,trailFrac:c(),y0:n===`implode`?.25+c()*3.2:n===`vortex`?.1+c()*2.4:.08,angSpd:(2.2+c()*4)*(c()>.2?1:-1),riseSpd:n===`trail`?2.4+c()*4:7.5+c()*12,life:n===`implode`?.35+c()*.3:n===`trail`?.9+c()*1.15:.75+c()*1.05,phase:c(),size:n===`trail`?.22+c()*.34:.28+c()*.48,stretch:n===`trail`?1.1+c()*1.2:1.5+c()*2}}),this.basePointLight=null,this.midPointLight=null,this.trailPointLight=null,this.options.useLights){let e=m[this.options.theme]||m.hellfire;this.basePointLight=new t.PointLight(e.lightBase,0,22,2),this.midPointLight=new t.PointLight(e.lightMid,0,26,2),this.trailPointLight=new t.PointLight(e.lightBase,0,24,2),this.group.add(this.basePointLight,this.midPointLight,this.trailPointLight)}this.setTime(0)}cast(e=null,t=null){e&&this.group.position.copy(e),typeof t==`number`&&(this.group.rotation.y=t),this.time=0,this.circleAngle=0,this._lightningLastStep=-1,this.group.visible=!0,this.setTime(0)}setTheme(e){let t=m[e];if(!t)return;this.options.theme=e;let n=this.colors;n.char.set(t.char),n.dark.set(t.dark),n.mid.set(t.mid),n.highlight.set(t.highlight),n.coreBody.set(t.coreBody),n.coreHot.set(t.coreHot[0],t.coreHot[1],t.coreHot[2]),n.smokeDark.set(t.smokeDark),n.smokeMid.set(t.smokeMid),n.smokeBounce.set(t.smokeBounce),n.lightning.set(t.lightning[0],t.lightning[1],t.lightning[2]),this.pillarGlow?.material.color.copy(n.mid),n.circleBright.set(t.circleBright),n.circleMid.set(t.circleMid),n.crackHot.set(t.crackHot),n.crackCool.set(t.crackCool),this.basePointLight&&(this.basePointLight.color.set(t.lightBase),this.midPointLight.color.set(t.lightMid),this.trailPointLight.color.set(t.lightBase))}setOptions(e){Object.assign(this.options,e),e.theme&&this.setTheme(e.theme)}getMotion(e){let t=this.options.moveEnabled?27.6*this.options.moveSpeed:0,n=-t*.5,r=t*.5,i=u.STAGE2_END+.08,a=u.STAGE5_END-.14,o=g((e-i)/(a-i));return{startZ:n,endZ:r,z:_(n,r,o*o*(3-2*o)),velNorm:this.options.moveEnabled&&this.options.moveSpeed>.01?7.2*o*(1-o)*Math.min(this.options.moveSpeed,1.6):0,mU:o}}getStageInfo(e=this.time){return e<u.STAGE1_END?{name:`預兆蓄力`,key:`omen`}:e<u.STAGE2_END?{name:`內縮吸氣`,key:`inhale`}:e<u.STAGE3_END?{name:`地獄爆發`,key:`burst`}:e<u.STAGE4_END?{name:`烈焰狂湧`,key:`sustain`}:e<u.STAGE5_END?{name:`蝕刻消散`,key:`dissolve`}:{name:`冷卻待機`,key:`rest`}}getShakeMagnitude(e=.5,t=this.time){if(e<=.001)return 0;if(t>=u.STAGE2_END&&t<u.STAGE4_END){let n=Math.exp(-(t-u.STAGE2_END)*5.2),r=t>=u.STAGE3_END?.08:0;return Math.max(n,r)*e*.48}return 0}_updateLightningBatch(e,t){if(this._lightningLastStep===e)return;this._lightningLastStep=e;let n=this.lightningGeo.attributes.position,r=n.array,i=this.LIGHTNING_SEGS,a=(i+1)*2;for(let n=0;n<this.LIGHTNING_COUNT;n++){let o=C((e+1)*7919+n*104729),s=n*a*3;if(o()<.24){r.fill(0,s,s+a*3);continue}let c=n/this.LIGHTNING_COUNT*Math.PI*2+(o()-.5)*1.4,l=(o()>.5?1:-1)*(1.1+o()*1.5),u=(11.5+o()*7.5)*t,d=.4+o()*2,f=2.35+o()*1.65;for(let e=0;e<=i;e++){let t=e/i,n=c+l*t,a=e===0||e===i?0:(o()-.5)*1.25,p=e===0||e===i?0:(o()-.5)*.26,m=f+t*.95+a,h=Math.cos(n+p)*m,g=Math.sin(n+p)*m,_=d+t*u+(o()-.5)*.35,v=(.055+Math.sin(t*Math.PI)*.06)*(.75+o()*.45),y=-Math.sin(n)*v,b=Math.cos(n)*v,x=s+e*6;r[x+0]=h-y,r[x+1]=_,r[x+2]=g-b,r[x+3]=h+y,r[x+4]=_,r[x+5]=g+b}}n.needsUpdate=!0}update(e){if(this.disposed)return!1;let t=e*this.options.speed;if(this.time+=t,this.options.rotateCircle&&(this.circleAngle+=t*.45),this.time>=u.REST_END){if(this.options.autoLoop)this.time%=u.REST_END;else return this.setTime(u.STAGE5_END),!1}return this.setTime(this.time),this.time<u.STAGE5_END}setTime(e){this.time=e;let t=u.STAGE1_END,n=u.STAGE2_END,r=u.STAGE3_END,i=u.STAGE4_END,a=u.STAGE5_END,o=this.getMotion(e),s=o.startZ,c=o.z;this.group.scale.setScalar(this.options.scale),this.originGroup.position.z=s,this.pillarGroup.position.z=c,this.group.updateWorldMatrix(!0,!1),this.pillarGroup.updateWorldMatrix(!0,!1),this.pillarGroup.getWorldPosition(M);let l=e<a;if(this.circleMesh.visible=l,l){let o=S(g(e/.28),1.3),s=e>=t&&e<n?1-Math.sin((e-t)/(n-t)*Math.PI)*.14:1,c=e>=n&&e<r?1+Math.sin((e-n)/(r-n)*Math.PI)*.08:1;this.circleMesh.scale.setScalar(Math.max(.001,o*s*c)),this.circleMesh.rotation.y=this.options.rotateCircle?this.circleAngle:0;let l=e<t?.45+.45*v(0,t,e):e<n?.9+.15*v(t,n,e):e<i?1.05:1.05*(1-v(i,a-.1,e)),u=v(0,.1,e)*(1-v(a-.55,a,e));this.circleMat.uniforms.uTime.value=e,this.circleMat.uniforms.uEngrave.value=b(g(e/.52)),this.circleMat.uniforms.uHeat.value=Math.max(.08,l),this.circleMat.uniforms.uOpacity.value=u}let m=e>.05&&e<a;if(this.cracksMesh.visible=m,m){let t=e<n?b(g((e-.05)/.72))*.65:.65+y(g((e-n)/.3))*.35,r=e<n?.55+.35*v(.05,n,e):e<i?1.08:1.08*(1-v(i,a-.15,e)),o=v(.05,.25,e)*(1-v(a-.45,a,e));this.cracksMat.uniforms.uTime.value=e,this.cracksMat.uniforms.uSpread.value=t,this.cracksMat.uniforms.uHeat.value=Math.max(.05,r),this.cracksMat.uniforms.uOpacity.value=o}let h=e>=n&&e<a;if(this.lavaTrailMesh.visible=h,h){let t=v(n,n+.16,e)*(1-v(a-.42,a,e)),r=e>i?v(i,a-.05,e):0;this.lavaTrailMat.uniforms.uTime.value=e,this.lavaTrailMat.uniforms.uStartZ.value=s,this.lavaTrailMat.uniforms.uHeadZ.value=c,this.lavaTrailMat.uniforms.uGlobalCool.value=r,this.lavaTrailMat.uniforms.uOpacity.value=t}if(e>=t&&e<n+.06){let r=g((e-t)/(n-t));this.focalRingMesh.visible=!0;let i=_(3.4,.42,x(r));this.focalRingMesh.scale.set(i,1,i),this.focalRingMat.uniforms.uOpacity.value=Math.sin(r*Math.PI)*.82}else this.focalRingMesh.visible=!1;let C=e-n;if(this.lavaBurst.visible=C>=0&&C<d,this.lavaBurstFlash.visible=C>=0&&C<.23,this.lavaBurstSmoke.visible=C>=f&&C<p,this.lavaBurst.visible||this.lavaBurstSmoke.visible){let e=b(C/.5),t=b(C/.36),n=.72+.52*Math.sin(t*Math.PI*.82);this.lavaBurstMat.uniforms.uAge.value=C;let r=v(f,p,C);this.lavaBurstSmokeMat.uniforms.uAge.value=(C-f)/1.46;for(let i=0;i<this.lavaBurstLobes.length;i++){let a=this.lavaBurstLobes[i],o=a.radius+(e+r*.34)*a.reach,s=1.12+a.lift*(t+r*.36);T.set(a.x*o,s,a.z*o),this.lavaBurst.visible&&(O.set(0,-a.angle,-.3-e*.55-r*.38),E.setFromEuler(O),D.set(a.width*(1+e*.4+r*.26),a.height*(n+r*.15),a.width*(.85+r*.25)),w.compose(T,E,D),this.lavaBurst.setMatrixAt(i,w)),this.lavaBurstSmoke.visible&&(D.set(a.width*(1.25+e*.23+r*.63),a.height*(.72+r*.38),1),w.makeScale(D.x,D.y,1).setPosition(T),this.lavaBurstSmoke.setMatrixAt(i,w))}this.lavaBurst.visible&&(this.lavaBurst.instanceMatrix.needsUpdate=!0),this.lavaBurstSmoke.visible&&(this.lavaBurstSmoke.instanceMatrix.needsUpdate=!0)}this.lavaBurstFlash.visible&&(this.lavaBurstFlashMat.uniforms.uAge.value=C,this.lavaBurstFlash.scale.set(7+C*9,4+C*4,1));let N=e>=n&&e<a-.05;if(this.coreMesh.visible=N&&e<i+.72,this.mainPillarMesh.visible=N,this.outerTonguesMesh.visible=N,this.baseCrownMesh.visible=N,this.baseSplashMesh.visible=N,N){let t=S(g((e-n)/.2),.85),r=1+Math.sin(g((e-n)/.28)*Math.PI)*.24,s=1+Math.sin(e*13)*.025,c=e>i?v(i,a-.08,e):0,l=e>i?v(i,i+.7,e):0;if(this.coreMesh.visible){let n=Math.max(.01,r*(1-x(l)*.85));this.coreMesh.scale.set(n,Math.max(.01,t),n),this.coreMat.uniforms.uTime.value=e,this.coreMat.uniforms.uDissolve.value=l}let u=r*s*(1-c*.22);this.mainPillarMesh.scale.set(u,Math.max(.01,t),u),this.mainPillarMat.uniforms.uTime.value=e,this.mainPillarMat.uniforms.uDissolve.value=c,this.mainPillarMat.uniforms.uForwardDrag.value=o.velNorm,this.outerTonguesMesh.scale.set(u*1.03,Math.max(.01,t*.98),u*1.03),this.outerTonguesMat.uniforms.uTime.value=e,this.outerTonguesMat.uniforms.uDissolve.value=g(c*1.1),this.outerTonguesMat.uniforms.uForwardDrag.value=o.velNorm;let d=S(g((e-n)/.22),1.2),f=1-v(i+.1,a-.2,e);this.baseCrownMesh.scale.set(d,Math.max(.01,d*f),d),this.baseCrownMesh.rotation.y=e*.65,this.baseCrownMat.uniforms.uTime.value=e*1.15,this.baseCrownMat.uniforms.uDissolve.value=g(c*1.18);let p=Math.max(.01,d*(.96+.04*Math.sin(e*16)));this.baseSplashMesh.scale.set(p,1,p),this.baseSplashMesh.rotation.y=-e*.45,this.baseSplashMat.uniforms.uTime.value=e,this.baseSplashMat.uniforms.uDissolve.value=g(c*1.08)}let P=e>=n+.03&&e<a-.08;if(this.ribbonsMesh.visible=P,P){let t=S(g((e-(n+.03))/.24),.7),r=e>i?v(i,a-.1,e):0,o=.85+.15*t;this.ribbonsMesh.scale.set(o,Math.max(.01,t),o),this.ribbonsMat.uniforms.uTime.value=e,this.ribbonsMat.uniforms.uSpinTime.value=e-n,this.ribbonsMat.uniforms.uDissolve.value=r}let F=e>=n&&e<i+.35;if(this.lightningMesh.visible=F,F){let t=Math.floor(e*14),r=b(g((Math.max(n,t/14)-n)/.18)),a=e>i?1-v(i,i+.35,e):1;this.lightningMat.uniforms.uOpacity.value=.92*a,this._updateLightningBatch(t,r)}else this.lightningMat.uniforms.uOpacity.value=0,this._lightningLastStep=-1;let I=0;e<t?I=.12+.3*v(0,t,e):e<n?I=.42+.22*v(t,n,e):e<r?I=.72+.28*y(g((e-n)/.14)):e<i?I=.95:e<a&&(I=.95*(1-v(i,a-.1,e)));let L=.93+.07*Math.sin(e*37)*Math.cos(e*23);if(this.pillarGlow){let t=v(n,n+.2,e),r=t*I*(1-v(i,i+.65,e));this.pillarGlow.visible=r>.002,this.pillarGlow.position.y=10.2*t,this.pillarGlow.scale.y=Math.max(.01,23.4*t),this.pillarGlow.material.opacity=.54*r*L}this.basePointLight&&(this.basePointLight.position.set(0,1.8,c),this.midPointLight.position.set(0,8,c),this.trailPointLight.position.set(0,.9,_(s,c,.58)),this.basePointLight.intensity=I*5.2*L,this.midPointLight.intensity=(e>=n?I:0)*4.2*L,this.trailPointLight.intensity=(e>=n?I:0)*(this.options.moveEnabled?2.1:0)*L);let R=g(I);this.smokeMat.uniforms.uLightPower.value=R,this.smokeMat.uniforms.uPillarWorldPos.value.copy(M),this.rockMat.uniforms.uLightPower.value=R,this.rockMat.uniforms.uPillarWorldPos.value.copy(M);let z=this.options.particleMult,B=Math.min(this.MAX_SMOKE,Math.max(12,Math.floor(this.MAX_SMOKE*g(z/2)*1.4))),V=0;if(e>=.08&&e<a)for(let t=0;t<B;t++){let r=this.smokeData[t];if(r.tier===`wisp`){if(e<n+.25){let t=(e-.08+r.phase*r.life)%r.life/r.life,i=_(r.rad0,.9,x(t)),a=r.angle+t*1.4,o=Math.sin(t*Math.PI)*(1-v(n,n+.25,e)),c=r.maxScale*o;c>.02&&(T.set(Math.cos(a)*i,r.y0+t*.8,s+Math.sin(a)*i),O.set(r.rotX+e*r.rotSpd,r.rotY+e*r.rotSpd,0),E.setFromEuler(O),D.set(c*1.2,c*.75,c*1.2),w.compose(T,E,D),this.smokeInst.setMatrixAt(V,w),this.smokeInst.setColorAt(V,k.setRGB(1-o*.92,.75,0)),V++)}}else if(e>=n){let t=e-n+r.phase*r.life,o=Math.floor(t/r.life),s=n+o*r.life-r.phase*r.life;if(s<=i+.05){let c=t-o*r.life,l=g(c/r.life),u=e>i?1-v(i+.15,a,e):1,d=g(v(.62,1,l)+(1-u)*.95),f=b(g(l/.18)),p=r.maxScale*f*(.75+.35*l)*u;if(p>.03&&d<.95){let e=this.getMotion(Math.max(n,s)).z,t=1-Math.exp(-c*1.2),i=r.rad0+r.radSpeed*t*1.8,a=r.y0+r.ySpeed*c*.72,o=r.angle+c*.35;T.set(Math.cos(o)*i,a,e+Math.sin(o)*i),O.set(r.rotX+c*r.rotSpd,r.rotY+c*r.rotSpd*.8,0),E.setFromEuler(O),D.set(p*1.12,p*.88,p*1.12),w.compose(T,E,D),this.smokeInst.setMatrixAt(V,w),this.smokeInst.setColorAt(V,k.setRGB(d,(1-l*.45)*u,0)),V++}}}}this.smokeInst.count=V,this.smokeInst.visible=V>0,V>0&&(this.smokeInst.instanceMatrix.needsUpdate=!0,this.smokeInst.instanceColor.needsUpdate=!0);let H=Math.min(this.MAX_ROCKS,Math.floor(this.MAX_ROCKS*g(z/1.5))),U=0;if(e>n&&e<a)for(let t=0;t<H;t++){let r=this.rockData[t],i=n+r.delay,a=e-i;if(a>0&&a<r.life){let e=a/r.life,t=S(g(e/.1),.8)*(1-v(.76,1,e));if(t>.01){let e=this.getMotion(i).z,n=Math.max(.18,.15+r.vy0*a-4.6*a*a),o=r.rad0+r.radVel*(1-Math.exp(-a*1.35))*1.45,s=r.angle0+r.orbitSpd*a;T.set(Math.cos(s)*o,n,e+Math.sin(s)*o),O.set(r.rot0.x+r.rotSpd.x*a,r.rot0.y+r.rotSpd.y*a,r.rot0.z+r.rotSpd.z*a),E.setFromEuler(O),D.setScalar(r.scale*t),w.compose(T,E,D),this.rockInst.setMatrixAt(U,w),U++}}}this.rockInst.count=U,this.rockInst.visible=U>0,U>0&&(this.rockInst.instanceMatrix.needsUpdate=!0);let W=Math.min(72,Math.floor(72*g(z/1.4))),G=Math.min(148,Math.floor(148*g(z/1.4))),K=Math.min(this.MAX_SPARKS-220,Math.floor((this.MAX_SPARKS-220)*g(z/1.4))),q=0;if(e<a){if(e<n)for(let t=0;t<W;t++){let n=this.sparkData[t],r=(e+n.phase*n.life)%n.life/n.life,i=x(r),a=n.angle0+i*1.6,o=_(n.rad0,.2,i),c=_(n.y0,1.1,i);T.set(Math.cos(a)*o,c,s+Math.sin(a)*o),j.set(-Math.cos(a)*2.2-Math.sin(a)*.7,1.1-n.y0,-Math.sin(a)*2.2+Math.cos(a)*.7).normalize(),E.setFromUnitVectors(A,j);let l=n.size*(1-i*.45);D.set(l*.6,l*n.stretch*(.7+i*1.1),l*.6),w.compose(T,E,D),this.sparkInst.setMatrixAt(q,w),this.sparkInst.setColorAt(q,k.setRGB(.65+i*.35,Math.sin(r*Math.PI)*.88,0)),q++}else{let t=e>i?v(i,a,e):0,r=C;if(C<.62)for(let e=0;e<Math.min(26,W);e++){let t=this.sparkData[e],n=.32+t.phase*.3;if(C>=n)continue;let r=t.riseSpd*.76,i=5.8+t.trailFrac*8.6,a=.85+t.rad0*.18+i*C,o=Math.cos(t.angle0),c=Math.sin(t.angle0);T.set(o*a,.48+t.y0*.28+(r-10*C)*C,s+c*a),j.set(o*i,r-20*C,c*i).normalize(),E.setFromUnitVectors(A,j);let l=1-v(n*.27,n,C),u=t.size*.65*(.55+l*.45);D.set(u*.55,u*(2.7+t.phase*1.8),u*.55),w.compose(T,E,D),this.sparkInst.setMatrixAt(q,w),this.sparkInst.setColorAt(q,k.setRGB(.4+l*.6,l,0)),q++}for(let e=0;e<G;e++){let a=this.sparkData[72+e],o=r+a.phase*a.life,s=Math.floor(o/a.life),c=n+s*a.life-a.phase*a.life;if(c<=i+.12){let e=o-s*a.life,r=g(e/a.life),i=v(0,.12,r)*(1-v(.65,1,r));if(i>.02){let o=this.getMotion(Math.max(n,c)).z,s=a.angle0+a.angSpd*e*(1-t*.4),l=a.rad0+e*(.65+t*1.2),u=a.y0+a.riseSpd*e*(1-t*.35);T.set(Math.cos(s)*l,u,o+Math.sin(s)*l),j.set(-Math.sin(s)*a.angSpd*l*.35+Math.cos(s)*.65,a.riseSpd*(1-t*.35),Math.cos(s)*a.angSpd*l*.35+Math.sin(s)*.65).normalize(),E.setFromUnitVectors(A,j);let d=a.size*(1-r*.6);D.set(d*.65,d*(1+a.stretch*(1-t*.5)),d*.65),w.compose(T,E,D),this.sparkInst.setMatrixAt(q,w),this.sparkInst.setColorAt(q,k.setRGB(g((1-r*.65)*(1-t*.7)),i*.9,0)),q++}}}if(e>=n+.08){let r=e-(n+.08);for(let e=0;e<K;e++){let i=this.sparkData[220+e],o=r+i.phase*i.life,l=Math.floor(o/i.life),u=n+.08+l*i.life-i.phase*i.life;if(u<=a-.35){let e=o-l*i.life,r=g(e/i.life),a=v(0,.14,r)*(1-v(.55,1,r))*(1-t*.7);if(a>.02){let o=_(s,this.getMotion(Math.max(n,u)).z,i.trailFrac),l=i.rad0+Math.sin(e*3.5+i.angle0)*.45,d=i.y0+i.riseSpd*e;T.set(l,d,o+Math.cos(e*2.8+i.angle0)*.3),j.set(Math.cos(e*3.5+i.angle0)*.35,i.riseSpd,-Math.sin(e*2.8+i.angle0)*.25).normalize(),E.setFromUnitVectors(A,j);let f=i.size*(1-r*.65);D.set(f*.65,f*i.stretch,f*.65),w.compose(T,E,D),this.sparkInst.setMatrixAt(q,w);let p=1-g((c-o)/24)*.5,m=g((.92-r*.55)*p*(1-t*.65));this.sparkInst.setColorAt(q,k.setRGB(m,a*.88,0)),q++}}}}}}this.sparkInst.count=q,this.sparkInst.visible=q>0,q>0&&(this.sparkInst.instanceMatrix.needsUpdate=!0,this.sparkInst.instanceColor.needsUpdate=!0)}dispose(){if(!this.disposed){this.disposed=!0;for(let e=0;e<this._materials.length;e++)this._materials[e].dispose();this.lightningGeo.dispose(),this.lavaBurst.dispose(),this.lavaBurstSmoke.dispose(),this.smokeInst.dispose(),this.rockInst.dispose(),this.sparkInst.dispose(),this.group.parent&&this.group.parent.remove(this.group),e.releaseSharedAssets()}}};function $(e={}){return{theme:Object.hasOwn(m,e.theme)?e.theme:`hellfire`,size:l(e.size,.25,2,1),speed:l(e.speed,.25,2,1)}}return e.HELLFIRE_THEMES=m,e.HELLFIRE_TIMELINE=u,e.HellfirePillarVFX=Q,e.createHellfirePillarEffect=function(e,n={}){let r=new t.Group;r.name=e.id;let i=$(n),a=u.STAGE5_END,o={...e.lifecycle},s,c=0,l=!1;function d(){r.visible=c<a,r.visible&&(s||c!==0)&&(s||(s=new Q({theme:i.theme,scale:i.size,useSoftGlow:!0}),r.add(s.group)),s.setTime(c))}return{group:r,duration:a,lifecycle:o,get settings(){return i},get elapsed(){return c},get finished(){return l||c>=a},get phase(){return this.finished?`finished`:c<o.start?`starting`:c>=u.STAGE4_END?`ending`:`active`},get particleCount(){return s&&r.visible?s.smokeInst.count+s.rockInst.count+s.sparkInst.count+(s.lavaBurst.visible?s.lavaBurst.count:0)+(s.lavaBurstSmoke.visible?s.lavaBurstSmoke.count:0):0},update(e){l||c>=a||!Number.isFinite(e)||e<=0||(c=Math.min(a,c+e*i.speed),d())},reset(){l||(c=0,s?.cast(),d())},setOptions(e={}){if(l)return;let t=i;i=$({...i,...e}),s&&(i.theme!==t.theme&&s.setTheme(i.theme),s.options.scale=i.size,d())},dispose(){l||(l=!0,r.visible=!1,r.removeFromParent(),s?.dispose(),s=null)}}},e.normalizeHellfirePillarOptions=$,e})({},e),n=t.HELLFIRE_THEMES,r=t.HELLFIRE_TIMELINE,i=t.HellfirePillarVFX,a=t.createHellfirePillarEffect;t.normalizeHellfirePillarOptions;var o={theme:`hellfire`,size:1,speed:1};function s(e={}){return a({id:`hellfire-pillar`,lifecycle:{start:1.15,end:1.1}},{...o,...e})}export{n as HELLFIRE_THEMES,r as HELLFIRE_TIMELINE,i as HellfirePillarVFX,s as default,o as defaultOptions};