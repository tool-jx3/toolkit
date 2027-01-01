import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);function l(e,t,n,r){return typeof e==`number`&&Number.isFinite(e)?Math.min(n,Math.max(t,e)):r}let u=4.5,d=2.5,f={high:{label:`高 (桌面)`,textureSize:512,starSize:256,arrowCount:110,maxArrows:180,maxShockwaves:200,maxStars:190,maxDust:140,maxSparks:280,bloomEnabled:!0},medium:{label:`中 (平衡)`,textureSize:512,starSize:128,arrowCount:80,maxArrows:120,maxShockwaves:130,maxStars:120,maxDust:84,maxSparks:160,bloomEnabled:!0},low:{label:`低 (行動)`,textureSize:256,starSize:128,arrowCount:50,maxArrows:80,maxShockwaves:85,maxStars:80,maxDust:44,maxSparks:88,bloomEnabled:!1}},p={celestial:{name:`星穹聖光`,accentCss:`#38bdf8`,accent2Css:`#fbbf24`,accentSoft:`rgba(56, 189, 248, 0.28)`,ink:726576,primary:959977,secondary:0xf59e0b,core:0xe0f7ff,dustDark:2503754,dustLight:8032944,crackCore:3718648,crackEdge:725538},crimson:{name:`猩紅業火`,accentCss:`#f87171`,accent2Css:`#f59e0b`,accentSoft:`rgba(239, 68, 68, 0.30)`,ink:2361613,primary:0xdc2626,secondary:0xf97316,core:0xffe8cc,dustDark:3350564,dustLight:8542558,crackCore:0xf97316,crackEdge:1705992},astral:{name:`星靈幻紫`,accentCss:`#c084fc`,accent2Css:`#f472b6`,accentSoft:`rgba(168, 85, 247, 0.30)`,ink:1772334,primary:9647082,secondary:0xec4899,core:0xf7e6ff,dustDark:2891842,dustLight:8152734,crackCore:0xe879f9,crackEdge:1444132},emerald:{name:`蒼翠風暴`,accentCss:`#34d399`,accent2Css:`#2dd4bf`,accentSoft:`rgba(16, 185, 129, 0.28)`,ink:467996,primary:366185,secondary:3003583,core:0xdcfef5,dustDark:1979696,dustLight:6394246,crackCore:3462041,crackEdge:465429}},m={theme:`celestial`,quality:`high`,arrowCount:110,radius:5.2,slantDeg:20,maxArrows:180,maxShockwaves:200,maxStars:190,maxDust:140,maxSparks:280};function h(e=`celestial`){let n=typeof e==`string`?p[e]||p.celestial:e;return{ink:{value:new t.Color(n.ink)},primary:{value:new t.Color(n.primary)},secondary:{value:new t.Color(n.secondary)},core:{value:new t.Color(n.core)},dustDark:{value:new t.Color(n.dustDark)},dustLight:{value:new t.Color(n.dustLight)},crackCore:{value:new t.Color(n.crackCore)},crackEdge:{value:new t.Color(n.crackEdge)}}}function g(e,t){let n=typeof t==`string`?p[t]||p.celestial:t;return e.ink.value.setHex(n.ink),e.primary.value.setHex(n.primary),e.secondary.value.setHex(n.secondary),e.core.value.setHex(n.core),e.dustDark.value.setHex(n.dustDark),e.dustLight.value.setHex(n.dustLight),e.crackCore.value.setHex(n.crackCore),e.crackEdge.value.setHex(n.crackEdge),n}function _(e){let t=e>>>0;return function(){t|=0,t=t+0x6d2b79f5|0;let e=Math.imul(t^t>>>15,1|t);return(((e=e+Math.imul(e^e>>>7,61|e)^e)^e>>>14)>>>0)/4294967296}}function v(e){return e<0?0:e>1?1:e}function y(e,t,n){let r=v((n-e)/(t-e));return r*r*(3-2*r)}function b(e){return 1-(1-v(e))**3}function x(e){let t=v(e);return 1+2.70158*(t-1)**3+1.70158*(t-1)**2}function S(e){let t=v(e);return t*t*t}function C(e,t=1024){let n=document.createElement(`canvas`);n.width=e,n.height=e;let r=n.getContext(`2d`),i=e/t;return i!==1&&r.scale(i,i),{canvas:n,ctx:r,size:t,half:t*.5,pixelSize:e}}function w(e,t,n,r,i,a=!1){e.lineCap=`round`,e.lineJoin=`round`,e.strokeStyle=`rgba(0, 0, 0, 1)`,e.lineWidth=n,e.beginPath(),t(e),e.stroke(),e.strokeStyle=a?`rgba(0, 40, 255, 1)`:`rgba(0, 255, 0, 1)`,e.lineWidth=r,e.beginPath(),t(e),e.stroke(),i>0&&(e.strokeStyle=a?`rgba(210, 80, 255, 1)`:`rgba(255, 255, 0, 1)`,e.lineWidth=i,e.beginPath(),t(e),e.stroke())}function T(e=512,n=4){let{canvas:r,ctx:i,size:a,half:o}=C(e,1024);i.clearRect(0,0,a,a),w(i,e=>e.arc(o,o,456,0,Math.PI*2),20,11,4,!1),w(i,e=>e.arc(o,o,422,0,Math.PI*2),14,7,2.5,!0),w(i,e=>e.arc(o,o,366,0,Math.PI*2),16,8,3,!1);for(let e=0;e<24;e++){let t=e/24*Math.PI*2;i.save(),i.translate(o,o),i.rotate(t);let n=e%4;w(i,e=>{n===0?(e.moveTo(380,-9),e.lineTo(410,0),e.lineTo(380,9),e.moveTo(392,-6),e.lineTo(392,6)):n===1?(e.moveTo(382,-8),e.lineTo(408,8),e.moveTo(382,8),e.lineTo(408,-8)):n===2?(e.moveTo(380,0),e.lineTo(410,0),e.moveTo(395,-10),e.lineTo(395,10)):(e.moveTo(382,-7),e.lineTo(408,-7),e.lineTo(395,9),e.closePath())},9,4.5,1.8,e%2==1),i.restore()}for(let e=0;e<12;e++){let t=e/12*Math.PI*2;i.save(),i.translate(o,o),i.rotate(t),w(i,e=>{e.moveTo(438,0),e.lineTo(456,-12),e.lineTo(476,0),e.lineTo(456,12),e.closePath()},10,5,2,!0),i.restore()}let s=new t.CanvasTexture(r);return s.anisotropy=n,s.needsUpdate=!0,s}function E(e=512,n=4){let{canvas:r,ctx:i,size:a,half:o}=C(e,1024);i.clearRect(0,0,a,a),w(i,e=>e.arc(o,o,344,0,Math.PI*2),16,8,3,!0);for(let e=0;e<2;e++){let t=e*Math.PI/3;w(i,e=>{for(let n=0;n<=3;n++){let r=t+n*Math.PI*2/3,i=o+Math.cos(r)*336,a=o+Math.sin(r)*336;n===0?e.moveTo(i,a):e.lineTo(i,a)}},18,9,3.2,e===1)}for(let e=0;e<6;e++){let t=e/6*Math.PI*2,n=o+Math.cos(t)*336,r=o+Math.sin(t)*336;w(i,e=>e.arc(n,r,26,0,Math.PI*2),11,5.5,2,!1)}let s=new t.CanvasTexture(r);return s.anisotropy=n,s.needsUpdate=!0,s}function D(e=512,n=4){let{canvas:r,ctx:i,size:a,half:o}=C(e,1024);i.clearRect(0,0,a,a),w(i,e=>e.arc(o,o,224,0,Math.PI*2),15,7.5,2.5,!1),w(i,e=>e.arc(o,o,138,0,Math.PI*2),12,6,2,!0),w(i,e=>{for(let t=0;t<=16;t++){let n=t/16*Math.PI*2,r=t%2==0?216:94,i=o+Math.cos(n)*r,a=o+Math.sin(n)*r;t===0?e.moveTo(i,a):e.lineTo(i,a)}},15,7,2.5,!1),w(i,e=>{e.moveTo(o,o-54),e.lineTo(o+54,o),e.lineTo(o,o+54),e.lineTo(o-54,o),e.closePath()},12,6,2.5,!0);let s=new t.CanvasTexture(r);return s.anisotropy=n,s.needsUpdate=!0,s}function O(e=512,n=4){let{canvas:r,ctx:i,size:a,half:o}=C(e,1024);i.clearRect(0,0,a,a);for(let e=0;e<4;e++){let t=e*Math.PI/2+.14,n=(e+1)*Math.PI/2-.14;w(i,e=>e.arc(o,o,456,t,n),22,11,3.8,!1)}w(i,e=>e.arc(o,o,412,0,Math.PI*2),12,6,2,!0);for(let e=0;e<8;e++){let t=e/8*Math.PI*2;i.save(),i.translate(o,o),i.rotate(t),w(i,e=>{e.moveTo(476,-14),e.lineTo(436,0),e.lineTo(476,14)},14,7,2.5,e%2==0),i.restore()}for(let e=0;e<32;e++){if(e%4==0)continue;let t=e/32*Math.PI*2;i.save(),i.translate(o,o),i.rotate(t),w(i,e=>{e.moveTo(412,0),e.lineTo(434,0)},8,3.5,1,!1),i.restore()}let s=new t.CanvasTexture(r);return s.anisotropy=n,s.needsUpdate=!0,s}function k(e=512,n=4){let{canvas:r,ctx:i,size:a,half:o}=C(e,1024);i.clearRect(0,0,a,a),w(i,e=>e.arc(o,o,310,0,Math.PI*2),14,7,2.2,!1),w(i,e=>{for(let t=0;t<=8;t++){let n=t/8*Math.PI*2+Math.PI/8,r=o+Math.cos(n)*304,i=o+Math.sin(n)*304;t===0?e.moveTo(r,i):e.lineTo(r,i)}},14,6.5,2.2,!0);for(let e=0;e<4;e++){let t=e*Math.PI/2;i.save(),i.translate(o,o),i.rotate(t),w(i,e=>{e.moveTo(95,0),e.lineTo(290,0)},12,5.5,2,!1),i.restore()}w(i,e=>e.arc(o,o,86,0,Math.PI*2),14,7,2.5,!0);let s=new t.CanvasTexture(r);return s.anisotropy=n,s.needsUpdate=!0,s}function A(e=512,n=4){let{canvas:r,ctx:i,size:a,half:o}=C(e,1024),s=_(918273);i.clearRect(0,0,a,a);let c=a*.42,l=i.createRadialGradient(o,o,0,o,o,a*.24);l.addColorStop(0,`rgba(220, 255, 80, 0.92)`),l.addColorStop(.28,`rgba(130, 230, 40, 0.72)`),l.addColorStop(.62,`rgba(20, 150, 10, 0.34)`),l.addColorStop(1,`rgba(0, 0, 0, 0.0)`),i.fillStyle=l,i.beginPath(),i.arc(o,o,a*.24,0,Math.PI*2),i.fill();function u(e,t,n){if(e.length<2)return;let r=[],a=[],o=e.length;for(let n=0;n<o;n++){let i=e[n],s=e[Math.max(0,n-1)],c=e[Math.min(o-1,n+1)],l=c.x-s.x,u=c.y-s.y,d=Math.hypot(l,u)||1;l/=d,u/=d;let f=-u,p=l,m=t*(1-n/(o-1))**1.35;r.push({x:i.x+f*m,y:i.y+p*m}),a.push({x:i.x-f*m,y:i.y-p*m})}i.fillStyle=n,i.beginPath(),i.moveTo(r[0].x,r[0].y);for(let e=1;e<o;e++)i.lineTo(r[e].x,r[e].y);for(let e=o-1;e>=0;e--)i.lineTo(a[e].x,a[e].y);i.closePath(),i.fill()}function d(e,t,n,r,i){let a=[{x:e,y:t}],l=e,u=t,d=n,f=r/i;for(let e=1;e<=i;e++){d+=(s()-.5)*.42;let e=l+Math.cos(d)*f,t=u+Math.sin(d)*f,n=Math.hypot(e-o,t-o);if(n>c){let r=c/n;e=o+(e-o)*r,t=o+(t-o)*r,a.push({x:e,y:t});break}l=e,u=t,a.push({x:l,y:u})}return a}let f=[],p=[];for(let e=0;e<16;e++){let t=e/16*Math.PI*2+(s()-.5)*.24,n=a*(.18+s()*.22),r=8+Math.floor(s()*5),i=8+s()*14,c=d(o+Math.cos(t)*i,o+Math.sin(t)*i,t,n,r),l=7.5+s()*5.5;f.push({pts:c,baseW:l});let u=s()>.35?2:1;for(let e=0;e<u;e++){let r=c[Math.min(c.length-2,Math.max(2,Math.floor(c.length*(.28+s()*.42))))],i=t+(e%2==0?1:-1)*(.35+s()*.55),a=n*(.26+s()*.28),o=d(r.x,r.y,i,a,5);p.push({pts:o,baseW:l*(.45+s()*.15)})}}f.forEach(({pts:e,baseW:t})=>u(e,t*1.45,`rgba(0, 235, 30, 0.94)`)),p.forEach(({pts:e,baseW:t})=>u(e,t*1.35,`rgba(0, 215, 25, 0.88)`)),f.forEach(({pts:e,baseW:t})=>u(e,t*.52,`rgba(255, 120, 255, 0.98)`)),p.forEach(({pts:e,baseW:t})=>u(e,t*.42,`rgba(235, 90, 220, 0.92)`));for(let e=0;e<42;e++){let e=s()*Math.PI*2,t=a*(.06+s()*.2),n=o+Math.cos(e)*t,r=o+Math.sin(e)*t,c=3+s()*6;i.fillStyle=`rgba(0, 200, 140, 0.78)`,i.beginPath();for(let e=0;e<5;e++){let t=e/5*Math.PI*2+s()*.5,a=c*(.6+s()*.5),o=n+Math.cos(t)*a,l=r+Math.sin(t)*a;e===0?i.moveTo(o,l):i.lineTo(o,l)}i.closePath(),i.fill()}let m=new t.CanvasTexture(r);return m.anisotropy=n,m.needsUpdate=!0,m}function j(e=256){let{canvas:n,ctx:r,size:i,half:a}=C(e,512);r.clearRect(0,0,i,i);let o=r.createRadialGradient(a,a,0,a,a,a*.48);o.addColorStop(0,`rgba(255, 255, 255, 0.95)`),o.addColorStop(.35,`rgba(255, 255, 255, 0.35)`),o.addColorStop(1,`rgba(255, 255, 255, 0.0)`),r.fillStyle=o,r.fillRect(0,0,i,i);function s(e,t,n){r.save(),r.translate(a,a),r.rotate(e);let i=r.createLinearGradient(0,-t,0,t);i.addColorStop(0,`rgba(255,255,255,0)`),i.addColorStop(.5,`rgba(255,255,255,0.95)`),i.addColorStop(1,`rgba(255,255,255,0)`),r.fillStyle=i,r.beginPath(),r.moveTo(0,-t),r.lineTo(n,0),r.lineTo(0,t),r.lineTo(-n,0),r.closePath(),r.fill(),r.restore()}s(0,a*.92,18),s(Math.PI*.5,a*.92,18),s(Math.PI*.25,a*.52,10),s(-Math.PI*.25,a*.52,10);let c=new t.CanvasTexture(n);return c.generateMipmaps=!1,c.minFilter=t.LinearFilter,c.needsUpdate=!0,c}function M(e){let n=0,r=e.map(({geo:e,partId:t})=>{let r=e.index?e.toNonIndexed():e.clone();return r.attributes.normal||r.computeVertexNormals(),n+=r.attributes.position.count,{g:r,partId:t}}),i=new Float32Array(n*3),a=new Float32Array(n*3),o=new Float32Array(n),s=0;for(let{g:e,partId:t}of r){let n=e.attributes.position.count;i.set(e.attributes.position.array,s*3),a.set(e.attributes.normal.array,s*3),o.fill(t,s,s+n),s+=n,e.dispose()}let c=new t.BufferGeometry;return c.setAttribute(`position`,new t.BufferAttribute(i,3)),c.setAttribute(`normal`,new t.BufferAttribute(a,3)),c.setAttribute(`aPartId`,new t.BufferAttribute(o,1)),c.computeBoundingSphere(),c}function N(e=!1){let n=[],r=new t.ConeGeometry(.135,.62,4,1);r.rotateX(Math.PI),r.translate(0,-.05,0),n.push({geo:r,partId:1});let i=new t.ConeGeometry(.135,.22,4,1);i.translate(0,.37,0),n.push({geo:i,partId:1});let a=new t.CylinderGeometry(.032,.046,1.66,6,1);a.translate(0,1.08,0),n.push({geo:a,partId:0});let o=new t.CylinderGeometry(.072,.072,.08,6,1);if(o.translate(0,.44,0),n.push({geo:o,partId:2}),e)for(let e=-1;e<=1;e+=2){let r=new t.BoxGeometry(.46,.09,.045);r.rotateZ(e*.42),r.translate(e*.24,.56,0),n.push({geo:r,partId:2})}for(let e=0;e<3;e++){let r=e/3*Math.PI*2,i=new t.BoxGeometry(.018,.52,.16),a=i.attributes.position;for(let e=0;e<a.count;e++){let t=a.getY(e);a.getZ(e)>0&&a.setY(e,t+.18)}i.computeVertexNormals(),i.translate(0,1.62,.09),i.rotateY(r),n.push({geo:i,partId:2})}return M(n)}function P(){let e=new t.PlaneGeometry(.24,1,1,1);e.translate(0,.5,0);let n=new t.PlaneGeometry(.24,1,1,1);n.rotateY(Math.PI*.5),n.translate(0,.5,0);let r=e.toNonIndexed(),i=n.toNonIndexed(),a=r.attributes.position.count,o=a+i.attributes.position.count,s=new Float32Array(o*3),c=new Float32Array(o*2);s.set(r.attributes.position.array,0),s.set(i.attributes.position.array,a*3),c.set(r.attributes.uv.array,0),c.set(i.attributes.uv.array,a*2),r.dispose(),i.dispose(),e.dispose(),n.dispose();let l=new t.BufferGeometry;return l.setAttribute(`position`,new t.BufferAttribute(s,3)),l.setAttribute(`uv`,new t.BufferAttribute(c,2)),l.computeBoundingSphere(),l}function F(e,n,r,i,a,o){let s=[],c=[],l=[];for(let u=0;u<=44;u++){let d=u/44,f=d*r,p=t.MathUtils.lerp(e,n,d),m=o+d*Math.PI*2*i,h=a*Math.sin(d*Math.PI),g=Math.cos(m)*p,_=Math.sin(m)*p;if(s.push(g,f-h*.5,_),s.push(g,f+h*.5,_),c.push(d,0),c.push(d,1),u<44){let e=u*2;l.push(e,e+1,e+2),l.push(e+1,e+3,e+2)}}let u=new t.BufferGeometry;return u.setAttribute(`position`,new t.Float32BufferAttribute(s,3)),u.setAttribute(`uv`,new t.Float32BufferAttribute(c,2)),u.setIndex(l),u.computeVertexNormals(),u.computeBoundingSphere(),u}function I(e,n){let r=new t.BufferGeometry,i=Object.keys(e.attributes);for(let t=0;t<i.length;t++){let n=i[t];r.setAttribute(n,e.attributes[n])}return e.index&&r.setIndex(e.index),r.setAttribute(`aInstData`,n),r.boundingSphere=e.boundingSphere?e.boundingSphere.clone():null,r._sharedAttrKeys=i,r._hasSharedIndex=!!e.index,r}function L(e){if(e){if(e._sharedAttrKeys)for(let t=0;t<e._sharedAttrKeys.length;t++)e.deleteAttribute(e._sharedAttrKeys[t]);e._hasSharedIndex&&e.setIndex(null),e.dispose()}}function R(e={}){let n=e.textureSize||512,r=e.starSize||256,i=e.anisotropy||4,a=e=>typeof document>`u`?new t.Texture:e(),o={skyOuter:a(()=>T(n,i)),skyMid:a(()=>E(n,i)),skyInner:a(()=>D(n,i)),groundOuter:a(()=>O(n,i)),groundInner:a(()=>k(n,i)),cracks:a(()=>A(n,i)),starburst:a(()=>j(r))},s=new t.CircleGeometry(1,48);s.rotateX(-Math.PI*.5);let c=new t.CircleGeometry(3,48);c.rotateX(-Math.PI*.5);let l=new t.CircleGeometry(1,28);l.rotateX(-Math.PI*.5);let u=N(!0);u.scale(2.55,2.55,2.55);let d=new t.CylinderGeometry(2.45,1.45,22,24,1,!0);d.translate(0,9.6,0);let f={circle:s,crack:c,arrow:N(!1),trail:P(),shockwave:l,star:new t.PlaneGeometry(1,1),dust:new t.IcosahedronGeometry(.45,1),spark:function(){let e=new t.OctahedronGeometry(.11,0);return e.scale(.45,1.9,.45),e.computeBoundingSphere(),e}(),giantArrow:u,helix1:F(.75,1.55,5.4,2.2,.34,0),helix2:F(.95,1.85,5.4,2,.28,Math.PI),pillar:d};return{textures:o,geometries:f,textureSize:n,starSize:r,estimatedTextureVramMB:(6*n*n*4*1.333+r*r*4)/1048576,dispose(){Object.values(o).forEach(e=>e&&e.dispose()),Object.values(f).forEach(e=>e&&e.dispose())}}}function z(e,n=!1){return new t.ShaderMaterial({transparent:!0,depthWrite:!0,side:t.DoubleSide,blending:t.NormalBlending,uniforms:{uInk:e.ink,uPrimary:e.primary,uSecondary:e.secondary,uCore:e.core,uLightDir:{value:new t.Vector3(.45,.82,.35).normalize()},uGiantAlpha:{value:1},uGiantDissolve:{value:0},uIsGiant:{value:+!!n}},vertexShader:`
      attribute float aPartId;
      #ifdef USE_INSTANCING
        attribute vec4 aInstData;
      #endif
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying float vPartId;
      varying float vLocalY;
      varying vec4 vInstData;

      void main() {
        vPartId = aPartId;
        vLocalY = position.y;
        #ifdef USE_INSTANCING
          vInstData = aInstData;
          vec4 localPos = instanceMatrix * vec4(position, 1.0);
          vec3 norm = mat3(instanceMatrix) * normal;
        #else
          vInstData = vec4(1.0, 0.0, 0.0, 0.0);
          vec4 localPos = vec4(position, 1.0);
          vec3 norm = normal;
        #endif

        vec4 worldPos = modelMatrix * localPos;
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * norm);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,fragmentShader:`
      uniform vec3 uInk;
      uniform vec3 uPrimary;
      uniform vec3 uSecondary;
      uniform vec3 uCore;
      uniform vec3 uLightDir;
      uniform float uGiantAlpha;
      uniform float uGiantDissolve;
      uniform float uIsGiant;

      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying float vPartId;
      varying float vLocalY;
      varying vec4 vInstData;

      void main() {
        float alpha = uIsGiant > 0.5 ? uGiantAlpha : vInstData.x;
        float dissolve = uIsGiant > 0.5 ? uGiantDissolve : vInstData.y;
        if (alpha <= 0.01) discard;

        float heightNorm = clamp((vLocalY + 0.4) / 2.4, 0.0, 1.0);
        float dissolveMask = heightNorm - dissolve * 1.18;
        if (dissolve > 0.01 && dissolveMask < 0.0) discard;

        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndl = dot(N, uLightDir) * 0.5 + 0.5;
        float fresnel = 1.0 - max(dot(N, V), 0.0);

        vec3 baseMid = uPrimary;
        vec3 baseHi = uCore;
        if (vPartId > 1.5) {
          baseMid = uSecondary;
          baseHi = mix(uSecondary, uCore, 0.55);
        } else if (vPartId > 0.5) {
          baseMid = mix(uPrimary, uCore, 0.25);
          baseHi = uCore;
        }

        vec3 col;
        if (ndl > 0.72) {
          col = mix(baseMid, baseHi, 0.65);
        } else if (ndl > 0.36) {
          col = baseMid;
        } else {
          col = mix(uInk, baseMid, 0.45);
        }

        float inkRim = smoothstep(0.60, 0.78, fresnel);
        col = mix(col, uInk, inkRim * 0.85);

        float coreRidge = smoothstep(0.76, 0.94, max(dot(N, V), 0.0)) * step(0.4, vPartId);
        col = mix(col, uCore * 1.06, coreRidge * 0.55);

        if (dissolve > 0.01 && dissolveMask < 0.14) {
          col = mix(uSecondary, uCore, 0.65) * 1.08;
        }

        gl_FragColor = vec4(col, alpha);
      }
    `})}function B(e){return new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,uniforms:{uInk:e.ink,uPrimary:e.primary,uSecondary:e.secondary,uCore:e.core},vertexShader:`
      #ifdef USE_INSTANCING
        attribute vec4 aInstData;
      #endif
      varying vec2 vUv;
      varying vec4 vInstData;
      void main() {
        vUv = uv;
        #ifdef USE_INSTANCING
          vInstData = aInstData;
          vec4 localPos = instanceMatrix * vec4(position, 1.0);
        #else
          vInstData = vec4(1.0, 0.0, 0.0, 0.0);
          vec4 localPos = vec4(position, 1.0);
        #endif
        gl_Position = projectionMatrix * modelViewMatrix * localPos;
      }
    `,fragmentShader:`
      uniform vec3 uInk;
      uniform vec3 uPrimary;
      uniform vec3 uSecondary;
      uniform vec3 uCore;
      varying vec2 vUv;
      varying vec4 vInstData;

      void main() {
        float alphaIn = vInstData.x;
        if (alphaIn <= 0.01) discard;

        float distFromCenter = abs(vUv.x - 0.5) * 2.0;
        float halfW = mix(0.95, 0.05, pow(vUv.y, 0.85));
        if (distFromCenter > halfW) discard;

        float normX = distFromCenter / max(halfW, 0.001);
        float lengthFade = (1.0 - smoothstep(0.35, 1.0, vUv.y)) * smoothstep(0.0, 0.06, vUv.y);

        vec3 col = uPrimary;
        if (normX < 0.28) {
          col = mix(uPrimary, uCore, 0.72);
        } else if (normX > 0.78) {
          col = mix(uInk, uPrimary, 0.35);
        }

        col = mix(col, uSecondary, smoothstep(0.45, 0.95, vUv.y) * 0.45);

        float outAlpha = alphaIn * lengthFade * 0.82;
        if (outAlpha <= 0.01) discard;
        gl_FragColor = vec4(col, outAlpha);
      }
    `})}function V(e,n,r=!1){return new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,polygonOffset:r,polygonOffsetFactor:r?-2:0,polygonOffsetUnits:r?-2:0,uniforms:{uMap:{value:n},uInk:e.ink,uPrimary:e.primary,uSecondary:e.secondary,uCore:e.core,uOpacity:{value:0},uPulse:{value:0}},vertexShader:`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,fragmentShader:`
      uniform sampler2D uMap;
      uniform vec3 uInk;
      uniform vec3 uPrimary;
      uniform vec3 uSecondary;
      uniform vec3 uCore;
      uniform float uOpacity;
      uniform float uPulse;
      varying vec2 vUv;

      void main() {
        if (uOpacity <= 0.005) discard;

        float r = length(vUv - 0.5);
        float radialSafety = 1.0 - smoothstep(0.46, 0.495, r);
        if (radialSafety <= 0.005) discard;

        vec4 tex = texture2D(uMap, vUv);
        if (tex.a <= 0.02) discard;

        vec3 col = uInk;
        col = mix(col, uPrimary, tex.g);
        col = mix(col, uSecondary, tex.b);
        col = mix(col, uCore * (0.98 + uPulse * 0.14), tex.r * 0.85);

        float finalAlpha = tex.a * uOpacity * radialSafety;
        gl_FragColor = vec4(col, finalAlpha);
      }
    `})}function H(e,n){return new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.FrontSide,blending:t.NormalBlending,polygonOffset:!0,polygonOffsetFactor:-4,polygonOffsetUnits:-4,uniforms:{uMap:{value:n},uCrackCore:e.crackCore,uCrackEdge:e.crackEdge,uSecondary:e.secondary,uCore:e.core,uReveal:{value:0},uOpacity:{value:0},uHeat:{value:1}},vertexShader:`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,fragmentShader:`
      uniform sampler2D uMap;
      uniform vec3 uCrackCore;
      uniform vec3 uCrackEdge;
      uniform vec3 uSecondary;
      uniform vec3 uCore;
      uniform float uReveal;
      uniform float uOpacity;
      uniform float uHeat;
      varying vec2 vUv;

      void main() {
        if (uOpacity <= 0.005 || uReveal <= 0.005) discard;

        vec2 centered = vUv - 0.5;
        float dist = length(centered);

        float edgeFade = 1.0 - smoothstep(0.41, 0.47, dist);
        if (edgeFade <= 0.005) discard;

        float angle = atan(centered.y, centered.x);
        float jag = sin(angle * 11.0) * 0.022 + cos(angle * 7.0 + 1.4) * 0.016;
        float revealRadius = uReveal * 0.48 + jag;
        float revealMask = 1.0 - smoothstep(revealRadius - 0.04, revealRadius + 0.01, dist);
        if (revealMask <= 0.005) discard;

        vec4 tex = texture2D(uMap, vUv);
        if (tex.a <= 0.015) discard;

        vec3 hotCore = mix(uCrackCore, uCore, 0.45) * (0.85 + 0.25 * uHeat);
        vec3 cooledCore = mix(uCrackEdge, uSecondary, 0.25);
        vec3 coreCol = mix(cooledCore, hotCore, uHeat);

        vec3 col = mix(uCrackEdge, coreCol, smoothstep(0.18, 0.78, tex.r));
        float finalAlpha = tex.a * edgeFade * revealMask * uOpacity;
        if (finalAlpha <= 0.01) discard;

        gl_FragColor = vec4(col, finalAlpha);
      }
    `})}function U(e){return new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,polygonOffset:!0,polygonOffsetFactor:-3,polygonOffsetUnits:-3,uniforms:{uInk:e.ink,uPrimary:e.primary,uSecondary:e.secondary,uCore:e.core},vertexShader:`
      attribute vec4 aInstData;
      varying vec2 vUv;
      varying vec4 vInstData;
      void main() {
        vUv = uv;
        vInstData = aInstData;
        vec4 localPos = instanceMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * modelViewMatrix * localPos;
      }
    `,fragmentShader:`
      uniform vec3 uInk;
      uniform vec3 uPrimary;
      uniform vec3 uSecondary;
      uniform vec3 uCore;
      varying vec2 vUv;
      varying vec4 vInstData;

      void main() {
        float alphaIn = vInstData.y;
        if (alphaIn <= 0.01) discard;

        float r = length(vUv - 0.5) * 2.0;
        if (r > 0.98) discard;

        float thickness = vInstData.z;
        float outerEdge = 0.95;
        float innerEdge = max(0.05, outerEdge - thickness);

        if (r < innerEdge || r > outerEdge) discard;

        float bandT = (r - innerEdge) / max(outerEdge - innerEdge, 0.001);
        vec3 accent = mix(uPrimary, uSecondary, vInstData.w);

        vec3 col = accent;
        if (bandT > 0.88) {
          col = mix(uInk, accent, 0.35);
        } else if (bandT > 0.62) {
          col = mix(accent, uCore, 0.65);
        }

        float innerSoft = smoothstep(0.0, 0.25, bandT);
        float outAlpha = alphaIn * innerSoft * 0.88;
        if (outAlpha <= 0.01) discard;
        gl_FragColor = vec4(col, outAlpha);
      }
    `})}function W(e){return new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,uniforms:{uInk:e.ink,uPrimary:e.primary,uSecondary:e.secondary,uCore:e.core,uTime:{value:0},uOpacity:{value:0}},vertexShader:`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,fragmentShader:`
      uniform vec3 uInk;
      uniform vec3 uPrimary;
      uniform vec3 uSecondary;
      uniform vec3 uCore;
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;

      void main() {
        if (uOpacity <= 0.01) discard;

        float scrollU = fract(vUv.x * 3.0 - uTime * 2.8);
        float slashMask = smoothstep(0.08, 0.16, scrollU) * (1.0 - smoothstep(0.72, 0.88, scrollU));
        float edgeY = 1.0 - abs(vUv.y - 0.5) * 2.0;
        float endFade = smoothstep(0.0, 0.12, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x));

        float shape = slashMask * smoothstep(0.05, 0.22, edgeY) * endFade;
        if (shape <= 0.08) discard;

        vec3 col = uPrimary;
        if (edgeY > 0.62) {
          col = mix(uPrimary, uCore, 0.65);
        } else if (edgeY < 0.28) {
          col = mix(uInk, uSecondary, 0.45);
        }

        gl_FragColor = vec4(col, shape * uOpacity * 0.82);
      }
    `})}function G(e){return new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.NormalBlending,uniforms:{uInk:e.ink,uPrimary:e.primary,uSecondary:e.secondary,uCore:e.core,uTime:{value:0},uOpacity:{value:0}},vertexShader:`
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,fragmentShader:`
      uniform vec3 uInk;
      uniform vec3 uPrimary;
      uniform vec3 uSecondary;
      uniform vec3 uCore;
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        if (uOpacity <= 0.01) discard;

        float stripes = sin(vUv.x * 6.283185 * 14.0 + uTime * 3.0) * 0.5 + 0.5;
        float fastStreaks = sin(vUv.x * 6.283185 * 22.0 - vUv.y * 8.0 + uTime * 10.0) * 0.5 + 0.5;
        float band = step(0.46, stripes * 0.65 + fastStreaks * 0.35);

        vec3 V = normalize(cameraPosition - vWorldPos);
        float edgeRim = 1.0 - abs(dot(normalize(vWorldNormal), V));
        float rimWeight = mix(0.25, 1.0, smoothstep(0.15, 0.72, edgeRim));
        float vFade = smoothstep(0.0, 0.08, vUv.y) * (1.0 - smoothstep(0.58, 1.0, vUv.y));

        float alpha = band * rimWeight * vFade * uOpacity * 0.68;
        if (alpha <= 0.015) discard;

        vec3 col = mix(uPrimary, uSecondary, smoothstep(0.2, 0.85, vUv.y));
        col = mix(col, uCore, smoothstep(0.65, 0.95, edgeRim) * 0.55);

        gl_FragColor = vec4(col, alpha);
      }
    `})}function K(e){return new t.ShaderMaterial({transparent:!0,depthWrite:!1,blending:t.NormalBlending,uniforms:{uDustDark:e.dustDark,uDustLight:e.dustLight,uPrimary:e.primary,uLightDir:{value:new t.Vector3(.4,.88,.3).normalize()}},vertexShader:`
      attribute vec4 aInstData;
      varying vec3 vWorldNormal;
      varying vec4 vInstData;
      void main() {
        vInstData = aInstData;
        vec4 localPos = instanceMatrix * vec4(position, 1.0);
        vec3 norm = mat3(instanceMatrix) * normal;
        vWorldNormal = normalize(mat3(modelMatrix) * norm);
        gl_Position = projectionMatrix * modelViewMatrix * localPos;
      }
    `,fragmentShader:`
      uniform vec3 uDustDark;
      uniform vec3 uDustLight;
      uniform vec3 uPrimary;
      uniform vec3 uLightDir;
      varying vec3 vWorldNormal;
      varying vec4 vInstData;

      void main() {
        float alpha = vInstData.x;
        if (alpha <= 0.01) discard;

        float ndl = dot(normalize(vWorldNormal), uLightDir) * 0.5 + 0.5;
        float litBand = step(0.48, ndl);
        vec3 col = mix(uDustDark, uDustLight, litBand);
        col = mix(col, uPrimary, vInstData.y * 0.28);

        gl_FragColor = vec4(col, alpha * 0.82);
      }
    `})}function q(e,n=null){return new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:t.AdditiveBlending,uniforms:{uMap:{value:n},uHasMap:{value:+!!n},uPrimary:e.primary,uSecondary:e.secondary,uCore:e.core},vertexShader:`
      uniform float uHasMap;
      attribute vec4 aInstData;
      varying vec2 vUv;
      varying vec4 vInstData;
      void main() {
        vUv = uv;
        vInstData = aInstData;
        vec4 localPos = instanceMatrix * vec4(position, 1.0);
        if (uHasMap > 0.5) {
          vec4 center = modelViewMatrix * instanceMatrix[3];
          float scale = length(modelViewMatrix[0].xyz) * length(instanceMatrix[0].xyz);
          gl_Position = projectionMatrix * vec4(center.xy + position.xy * scale, center.zw);
        } else {
          gl_Position = projectionMatrix * modelViewMatrix * localPos;
        }
      }
    `,fragmentShader:`
      uniform sampler2D uMap;
      uniform float uHasMap;
      uniform vec3 uPrimary;
      uniform vec3 uSecondary;
      uniform vec3 uCore;
      varying vec2 vUv;
      varying vec4 vInstData;

      void main() {
        float alpha = vInstData.x;
        if (alpha <= 0.01) discard;

        float mask = 1.0;
        if (uHasMap > 0.5) {
          mask = texture2D(uMap, vUv).a;
          if (mask <= 0.02) discard;
        }

        vec3 tint = mix(uPrimary, uSecondary, vInstData.y);
        vec3 col = mix(tint, uCore, vInstData.z);
        col = min(col * 0.82, vec3(0.85));

        gl_FragColor = vec4(col * alpha * mask, alpha * mask);
      }
    `})}var J=class{constructor(e,n,r={}){this.scene=e,this.shared=n,this.config={...m,...r},this.themeU=h(this.config.theme),this.root=new t.Group,this.scene.add(this.root),this.targetCenter=new t.Vector3(0,0,0),this.seed=r.seed??202611,this.time=0,this.isPlaying=!1,this.activeArrowCount=0,this._dummyMat=new t.Matrix4,this._pos=new t.Vector3,this._scale=new t.Vector3,this._quat=new t.Quaternion,this._wobbleQuat=new t.Quaternion,this._axis=new t.Vector3,this._dir=new t.Vector3,this._down=new t.Vector3(0,-1,0),this._up=new t.Vector3(0,1,0),this._giantQuat=new t.Quaternion,this._identityQuat=new t.Quaternion,this._giantWobbleAxis=new t.Vector3(1,0,0),this.MAX_ARROWS=this.config.maxArrows,this.MAX_SHOCKWAVES=this.config.maxShockwaves,this.MAX_STARS=this.config.maxStars,this.MAX_DUST=this.config.maxDust,this.MAX_SPARKS=this.config.maxSparks;let{textures:i,geometries:a}=n;this._materials=[],this._wrapperGeometries=[],this.skyOuterMat=V(this.themeU,i.skyOuter,!1),this.skyMidMat=V(this.themeU,i.skyMid,!1),this.skyInnerMat=V(this.themeU,i.skyInner,!1),this._materials.push(this.skyOuterMat,this.skyMidMat,this.skyInnerMat),this.skyOuterMesh=new t.Mesh(a.circle,this.skyOuterMat),this.skyMidMesh=new t.Mesh(a.circle,this.skyMidMat),this.skyInnerMesh=new t.Mesh(a.circle,this.skyInnerMat),this.root.add(this.skyOuterMesh,this.skyMidMesh,this.skyInnerMesh),this.groundOuterMat=V(this.themeU,i.groundOuter,!0),this.groundInnerMat=V(this.themeU,i.groundInner,!0),this._materials.push(this.groundOuterMat,this.groundInnerMat),this.groundOuterMesh=new t.Mesh(a.circle,this.groundOuterMat),this.groundInnerMesh=new t.Mesh(a.circle,this.groundInnerMat),this.groundOuterMesh.position.y=.03,this.groundInnerMesh.position.y=.04,this.root.add(this.groundOuterMesh,this.groundInnerMesh),this.crackMat=H(this.themeU,i.cracks),this._materials.push(this.crackMat),this.crackMesh=new t.Mesh(a.crack,this.crackMat),this.crackMesh.position.y=.02,this.crackMesh.visible=!1,this.root.add(this.crackMesh),this.arrowInstData=new Float32Array(this.MAX_ARROWS*4);let o=new t.InstancedBufferAttribute(this.arrowInstData,4);o.setUsage(t.DynamicDrawUsage);let s=I(a.arrow,o);this._wrapperGeometries.push(s),this.arrowMat=z(this.themeU,!1),this._materials.push(this.arrowMat),this.arrowMesh=new t.InstancedMesh(s,this.arrowMat,this.MAX_ARROWS),this.arrowMesh.instanceMatrix.setUsage(t.DynamicDrawUsage),this.arrowMesh.count=0,this.arrowMesh.visible=!1,this.arrowMesh.frustumCulled=!1,this.root.add(this.arrowMesh),this.trailInstData=new Float32Array(this.MAX_ARROWS*4);let c=new t.InstancedBufferAttribute(this.trailInstData,4);c.setUsage(t.DynamicDrawUsage);let l=I(a.trail,c);this._wrapperGeometries.push(l),this.trailMat=B(this.themeU),this._materials.push(this.trailMat),this.trailMesh=new t.InstancedMesh(l,this.trailMat,this.MAX_ARROWS),this.trailMesh.instanceMatrix.setUsage(t.DynamicDrawUsage),this.trailMesh.count=0,this.trailMesh.visible=!1,this.trailMesh.frustumCulled=!1,this.root.add(this.trailMesh),this.swInstData=new Float32Array(this.MAX_SHOCKWAVES*4);let u=new t.InstancedBufferAttribute(this.swInstData,4);u.setUsage(t.DynamicDrawUsage);let d=I(a.shockwave,u);this._wrapperGeometries.push(d),this.swMat=U(this.themeU),this._materials.push(this.swMat),this.swMesh=new t.InstancedMesh(d,this.swMat,this.MAX_SHOCKWAVES),this.swMesh.instanceMatrix.setUsage(t.DynamicDrawUsage),this.swMesh.count=0,this.swMesh.visible=!1,this.swMesh.frustumCulled=!1,this.root.add(this.swMesh),this.starInstData=new Float32Array(this.MAX_STARS*4);let f=new t.InstancedBufferAttribute(this.starInstData,4);f.setUsage(t.DynamicDrawUsage);let p=I(a.star,f);this._wrapperGeometries.push(p),this.starMat=q(this.themeU,i.starburst),this._materials.push(this.starMat),this.starMesh=new t.InstancedMesh(p,this.starMat,this.MAX_STARS),this.starMesh.instanceMatrix.setUsage(t.DynamicDrawUsage),this.starMesh.count=0,this.starMesh.visible=!1,this.starMesh.frustumCulled=!1,this.root.add(this.starMesh),this.dustInstData=new Float32Array(this.MAX_DUST*4);let g=new t.InstancedBufferAttribute(this.dustInstData,4);g.setUsage(t.DynamicDrawUsage);let _=I(a.dust,g);this._wrapperGeometries.push(_),this.dustMat=K(this.themeU),this._materials.push(this.dustMat),this.dustMesh=new t.InstancedMesh(_,this.dustMat,this.MAX_DUST),this.dustMesh.instanceMatrix.setUsage(t.DynamicDrawUsage),this.dustMesh.count=0,this.dustMesh.visible=!1,this.dustMesh.frustumCulled=!1,this.root.add(this.dustMesh),this.sparkInstData=new Float32Array(this.MAX_SPARKS*4);let v=new t.InstancedBufferAttribute(this.sparkInstData,4);v.setUsage(t.DynamicDrawUsage);let y=I(a.spark,v);this._wrapperGeometries.push(y),this.sparkMat=q(this.themeU,null),this._materials.push(this.sparkMat),this.sparkMesh=new t.InstancedMesh(y,this.sparkMat,this.MAX_SPARKS),this.sparkMesh.instanceMatrix.setUsage(t.DynamicDrawUsage),this.sparkMesh.count=0,this.sparkMesh.visible=!1,this.sparkMesh.frustumCulled=!1,this.root.add(this.sparkMesh),this.giantGroup=new t.Group,this.giantGroup.visible=!1,this.root.add(this.giantGroup),this.giantArrowMat=z(this.themeU,!0),this._materials.push(this.giantArrowMat),this.giantArrowMesh=new t.Mesh(a.giantArrow,this.giantArrowMat),this.giantGroup.add(this.giantArrowMesh),this.helixMat=W(this.themeU),this._materials.push(this.helixMat),this.helix1=new t.Mesh(a.helix1,this.helixMat),this.helix2=new t.Mesh(a.helix2,this.helixMat),this.giantGroup.add(this.helix1,this.helix2),this.pillarMat=G(this.themeU),this._materials.push(this.pillarMat),this.pillarMesh=new t.Mesh(a.pillar,this.pillarMat),this.pillarMesh.visible=!1,this.root.add(this.pillarMesh),this.arrows=[],this.dustSpecs=[],this.sparkSpecs=[],this.rebuildSpecs()}setTheme(e){return this.config.theme=typeof e==`string`?e:`custom`,g(this.themeU,e)}setConfig(e){Object.assign(this.config,e),e.theme&&this.setTheme(e.theme),this.rebuildSpecs()}play(e=this.targetCenter.x,t=this.targetCenter.z,n=!0){this.castAt(e,t,n),this.time=0,this.isPlaying=!0,this.root.visible=!0}stop(){this.isPlaying=!1,this.root.visible=!1,this.activeArrowCount=0}update(e,t,n=1){return this.isPlaying?(this.time+=e*n,this.time>=u?(this.stop(),!1):(this.evaluate(this.time),!0)):!1}rebuildSpecs(){let e=_(this.seed),n=Math.min(this.MAX_ARROWS,Math.max(10,Math.round(this.config.arrowCount))),r=this.config.radius,i=t.MathUtils.degToRad(this.config.slantDeg),a=new t.Vector3(Math.sin(i),-Math.cos(i),.12*Math.sin(i)).normalize();this.arrows=[];for(let i=0;i<n;i++){let o=i*2.3999632+(e()-.5)*.35,s=(.12+Math.sqrt(v((i+.5)/n+(e()-.5)*.08))*.88)*r,c=Math.cos(o)*s,l=Math.sin(o)*s,u=.46+i%3*.44+e()*.52,d=.24+e()*.14,f=u+d,p=a.clone();p.x+=(e()-.5)*.055,p.z+=(e()-.5)*.055,p.normalize();let m=new t.Quaternion().setFromUnitVectors(this._down,p),h=new t.Vector3().crossVectors(p,this._up);h.lengthSq()<1e-4?h.set(1,0,0):h.normalize(),this.arrows.push({impactPos:new t.Vector3(c,0,l),dir:p,quat:m,wobbleAxis:h,spawnTime:u,flightDur:d,impactTime:f,flightDist:(14.5+e()*2.4)/Math.max(.25,-p.y),scale:.82+e()*.42,wobbleAmp:.07+e()*.06,wobbleFreq:34+e()*14,dissolveStart:3.35+e()*.52,dissolveDur:.52+e()*.22,useSecondarySw:e()>.62})}let o=a.clone().negate().normalize(),s=Math.abs(o.y)<.99?new t.Vector3(0,1,0):new t.Vector3(1,0,0),c=new t.Vector3().crossVectors(o,s).normalize(),l=new t.Vector3().crossVectors(o,c).normalize(),u=Math.hypot(a.x,a.z),f=u>.001?a.x/u:0,p=u>.001?a.z/u:0,m=Math.max(16,Math.round(this.MAX_DUST*.3)),h=this.MAX_DUST-m,g=Math.round(m*.46);this.dustSpecs=[];for(let t=0;t<this.MAX_DUST;t++)if(t>=h){let n=t-h,r=n/m*Math.PI*2+(e()-.5)*.22;if(n<g){let t=6.5+e()*6.5,n=1.4+e()*2.6,i=c.x*Math.cos(r)+l.x*Math.sin(r),a=c.y*Math.cos(r)+l.y*Math.sin(r),s=c.z*Math.cos(r)+l.z*Math.sin(r),u=.2+e()*.9;this.dustSpecs.push({ox:o.x*u+i*.45,oy:Math.max(.22,o.y*u+a*.45),oz:o.z*u+s*.45,vx:o.x*t+i*n,vy:o.y*t+a*n,vz:o.z*t+s*n,spawnTime:d+e()*.07,life:.72+e()*.52,maxScale:1.05+e()*1.15,rotSpeed:(e()-.5)*3.2})}else{let t=4.2+e()*5.2,n=(3.4+e()*3.2)*u;this.dustSpecs.push({ox:Math.cos(r)*(.6+e()*.7)+f*.35*u,oy:.22,oz:Math.sin(r)*(.6+e()*.7)+p*.35*u,vx:Math.cos(r)*t+f*n,vy:.7+e()*1.9,vz:Math.sin(r)*t+p*n,spawnTime:d+e()*.08,life:.75+e()*.55,maxScale:1.15+e()*1.15,rotSpeed:(e()-.5)*3})}}else{let r=this.arrows[t%n],i=e()*Math.PI*2,a=.8+e()*1.9;this.dustSpecs.push({ox:r.impactPos.x,oy:.22,oz:r.impactPos.z,vx:Math.cos(i)*a,vy:.45+e()*1.1,vz:Math.sin(i)*a,spawnTime:r.impactTime,life:.38+e()*.3,maxScale:.45+e()*.5,rotSpeed:(e()-.5)*4})}let y=Math.round(this.MAX_SPARKS*.15),b=Math.round(this.MAX_SPARKS*.68),x=this.MAX_SPARKS-b,S=Math.round(x*.6);this.sparkSpecs=[];for(let t=0;t<this.MAX_SPARKS;t++)if(t<y){let t=e()*Math.PI*2,n=e()*r*.95;this.sparkSpecs.push({type:`rise`,ox:Math.cos(t)*n,oy:.1,oz:Math.sin(t)*n,vx:(e()-.5)*.4,vy:3.5+e()*4.5,vz:(e()-.5)*.4,spawnTime:.08+e()*1.4,life:.65+e()*.55,scale:.7+e()*.7,colorMix:e(),coreMix:e()*.6})}else if(t<b){let r=this.arrows[(t-y)%n],i=e()*Math.PI*2,a=2+e()*4.2;this.sparkSpecs.push({type:`burst`,ox:r.impactPos.x,oy:.12,oz:r.impactPos.z,vx:Math.cos(i)*a,vy:3.2+e()*4.5,vz:Math.sin(i)*a,spawnTime:r.impactTime,life:.28+e()*.25,scale:.55+e()*.55,colorMix:e(),coreMix:.4+e()*.5})}else{let n=t-b,r=e()*Math.PI*2;if(n<S){let t=9+e()*10.5,n=1.6+e()*4.4,i=c.x*Math.cos(r)+l.x*Math.sin(r),a=c.y*Math.cos(r)+l.y*Math.sin(r),s=c.z*Math.cos(r)+l.z*Math.sin(r);this.sparkSpecs.push({type:`burst`,ox:o.x*.35+i*.4,oy:Math.max(.18,o.y*.35+a*.4),oz:o.z*.35+s*.4,vx:o.x*t+i*n,vy:o.y*t+a*n,vz:o.z*t+s*n,spawnTime:d,life:.45+e()*.45,scale:.9+e()*.95,colorMix:e(),coreMix:.6+e()*.4})}else{let t=4.2+e()*7,n=(5+e()*6)*u;this.sparkSpecs.push({type:`burst`,ox:(e()-.5)*.6,oy:.22,oz:(e()-.5)*.6,vx:Math.cos(r)*t+f*n,vy:3.8+e()*5.8,vz:Math.sin(r)*t+p*n,spawnTime:d,life:.45+e()*.42,scale:.85+e()*.85,colorMix:e(),coreMix:.5+e()*.45})}}}castAt(e,t,n=!0){this.targetCenter.set(e,0,t),this.root.position.set(e,0,t),n&&(this.seed=this.seed+7919>>>0,this.rebuildSpecs())}evaluate(e){this.time=e;let n=this.config.radius,r=t.MathUtils.degToRad(this.config.slantDeg),i=14.5,a=this._dir.set(Math.sin(r),-Math.cos(r),.12*Math.sin(r)).normalize(),o=i/Math.max(.25,-a.y),s=-a.x*o,c=-a.z*o,l=x(v(e/.45)),u=S(v((e-3.35)/.85)),f=Math.max(.001,l*(1-u*.72)),p=y(0,.22,e)*(1-u),m=Math.sin(e*9)*.5+.5,h=n*1.18,g=p>.005;this.skyOuterMesh.visible=g,this.skyMidMesh.visible=g,this.skyInnerMesh.visible=g,g&&(this.skyOuterMesh.position.set(s,i,c),this.skyMidMesh.position.set(s,14.15,c),this.skyInnerMesh.position.set(s,13.8,c),this.skyOuterMesh.scale.setScalar(h*f),this.skyMidMesh.scale.setScalar(h*.96*f),this.skyInnerMesh.scale.setScalar(h*.88*f),this.skyOuterMesh.rotation.y=e*.65,this.skyMidMesh.rotation.y=-e*1.15,this.skyInnerMesh.rotation.y=e*1.85,this.skyOuterMat.uniforms.uOpacity.value=p*.92,this.skyMidMat.uniforms.uOpacity.value=p*.88,this.skyInnerMat.uniforms.uOpacity.value=p*.95,this.skyOuterMat.uniforms.uPulse.value=m,this.skyMidMat.uniforms.uPulse.value=m,this.skyInnerMat.uniforms.uPulse.value=m);let _=x(v(e/.36)),C=S(v((e-3.45)/.85)),w=Math.max(.001,n*1.06*_*(1-C*.35)),T=y(0,.18,e)*(1-C),E=T>.005;this.groundOuterMesh.visible=E,this.groundInnerMesh.visible=E,E&&(this.groundOuterMesh.scale.setScalar(w),this.groundInnerMesh.scale.setScalar(w*.92),this.groundOuterMesh.rotation.y=-e*.42,this.groundInnerMesh.rotation.y=e*.85,this.groundOuterMat.uniforms.uOpacity.value=T*.86,this.groundInnerMat.uniforms.uOpacity.value=T*.82,this.groundOuterMat.uniforms.uPulse.value=m,this.groundInnerMat.uniforms.uPulse.value=m);let D=0,O=0,k=0,A=0,j=this.arrows.length;for(let t=0;t<j;t++){let n=this.arrows[t];if(!(e<n.spawnTime||e>n.dissolveStart+n.dissolveDur)){if(e<n.impactTime){let t=v((e-n.spawnTime)/n.flightDur),r=n.flightDist*(1-t);this._pos.copy(n.impactPos).addScaledVector(n.dir,-r),this._scale.set(n.scale,n.scale*(1+.18*t),n.scale),this._dummyMat.compose(this._pos,n.quat,this._scale),this.arrowMesh.setMatrixAt(D,this._dummyMat);let i=y(0,.14,t);this.arrowInstData[D*4]=i,this.arrowInstData[D*4+1]=0,D++;let a=(2.8+2.4*t)*n.scale;this._scale.set(n.scale*1.1,a,n.scale*1.1),this._dummyMat.compose(this._pos,n.quat,this._scale),this.trailMesh.setMatrixAt(O,this._dummyMat),this.trailInstData[O*4]=i*.92,O++}else{let t=e-n.impactTime,r=Math.sin(t*n.wobbleFreq)*n.wobbleAmp*Math.exp(-t*9.5);this._wobbleQuat.setFromAxisAngle(n.wobbleAxis,r),this._quat.copy(n.quat).premultiply(this._wobbleQuat),this._pos.copy(n.impactPos),this._scale.setScalar(n.scale),this._dummyMat.compose(this._pos,this._quat,this._scale),this.arrowMesh.setMatrixAt(D,this._dummyMat);let i=v((e-n.dissolveStart)/n.dissolveDur);if(this.arrowInstData[D*4]=1-S(i),this.arrowInstData[D*4+1]=i,D++,t<.11){let e=t/.11,r=(1-e)*2.4*n.scale;this._scale.set(n.scale,Math.max(.01,r),n.scale),this._dummyMat.compose(n.impactPos,n.quat,this._scale),this.trailMesh.setMatrixAt(O,this._dummyMat),this.trailInstData[O*4]=(1-e)*.72,O++}if(t<.34&&k<this.MAX_SHOCKWAVES){let e=t/.34,r=(.35+b(e)*1.15)*n.scale;this._pos.set(n.impactPos.x,.05,n.impactPos.z),this._scale.setScalar(r),this._dummyMat.compose(this._pos,this._quat.identity(),this._scale),this.swMesh.setMatrixAt(k,this._dummyMat),this.swInstData[k*4]=e,this.swInstData[k*4+1]=(1-e)*.85,this.swInstData[k*4+2]=.24*(1-e*.45),this.swInstData[k*4+3]=+!!n.useSecondarySw,k++}if(t<.18&&A<this.MAX_STARS){let e=t/.18,r=(.65+b(e)*1.15)*n.scale;this._pos.set(n.impactPos.x,.32,n.impactPos.z),this._scale.setScalar(r),this._dummyMat.compose(this._pos,this._identityQuat,this._scale),this.starMesh.setMatrixAt(A,this._dummyMat),this.starInstData[A*4]=(1-e)*.88,this.starInstData[A*4+1]=n.useSecondarySw?.7:.15,this.starInstData[A*4+2]=.72,A++}}}}let M=2.12,N=0;if(this._giantQuat.setFromUnitVectors(this._down,a),this._giantWobbleAxis.crossVectors(a,this._up),this._giantWobbleAxis.lengthSq()<1e-4?this._giantWobbleAxis.set(1,0,0):this._giantWobbleAxis.normalize(),e>=M&&e<=4.43){this.giantGroup.visible=!0,N=1;let t=18.5/Math.max(.25,-a.y);if(e<d){let n=v((e-M)/.3799999999999999),r=t*(1-n**1.35);this.giantGroup.position.copy(a).multiplyScalar(-r),this.giantGroup.quaternion.copy(this._giantQuat),this.giantArrowMat.uniforms.uGiantAlpha.value=y(0,.14,n),this.giantArrowMat.uniforms.uGiantDissolve.value=0,this.helix1.visible=!0,this.helix2.visible=!0,this.helix1.scale.setScalar(1),this.helix2.scale.setScalar(1),this.helix1.rotation.y=e*8.5,this.helix2.rotation.y=-e*6.8,this.helixMat.uniforms.uTime.value=e,this.helixMat.uniforms.uOpacity.value=y(0,.25,n)*.92}else{let t=e-d,n=Math.sin(t*42)*.075*Math.exp(-t*6.5);this._wobbleQuat.setFromAxisAngle(this._giantWobbleAxis,n),this.giantGroup.position.set(0,0,0),this.giantGroup.quaternion.copy(this._giantQuat).premultiply(this._wobbleQuat);let r=v((e-3.75)/.68);if(this.giantArrowMat.uniforms.uGiantAlpha.value=1-S(r),this.giantArrowMat.uniforms.uGiantDissolve.value=r,t<.55){let n=t/.55;this.helix1.visible=!0,this.helix2.visible=!0,this.helix1.rotation.y=e*7,this.helix2.rotation.y=-e*5.8;let r=1+b(n)*.65;this.helix1.scale.set(r,1,r),this.helix2.scale.set(r,1,r),this.helixMat.uniforms.uTime.value=e,this.helixMat.uniforms.uOpacity.value=(1-n)*.85}else this.helix1.visible=!1,this.helix2.visible=!1,this.helix1.scale.setScalar(1),this.helix2.scale.setScalar(1)}}else this.giantGroup.visible=!1;if(e>=d){let t=e-d;if(t<.85){let r=t/.85;this.pillarMesh.visible=!0,this.pillarMesh.position.set(0,0,0),this.pillarMesh.quaternion.copy(this._giantQuat);let i=(.55+b(r)*1.15)*(n/5.2);this.pillarMesh.scale.set(i,1+r*.25,i),this.pillarMat.uniforms.uTime.value=e,this.pillarMat.uniforms.uOpacity.value=Math.sin(v(r*3.5)*Math.PI*.5)*(1-y(.32,1,r))}else this.pillarMesh.visible=!1;let r=b(v(t/.28)),i=1-S(v((e-3.6)/.85)),o=1-y(.45,1.65,t);if(this.crackMesh.visible=i>.005,this.crackMesh.visible&&(this.crackMesh.scale.setScalar(n/5.2*1.25),this.crackMat.uniforms.uReveal.value=r,this.crackMat.uniforms.uOpacity.value=i*.96,this.crackMat.uniforms.uHeat.value=o),t<.78&&k<this.MAX_SHOCKWAVES){let e=t/.78,r=.8+b(e)*n*1.32;this._pos.set(a.x*.65*b(e),.06,a.z*.65*b(e)),this._scale.setScalar(r),this._dummyMat.compose(this._pos,this._quat.identity(),this._scale),this.swMesh.setMatrixAt(k,this._dummyMat),this.swInstData[k*4]=e,this.swInstData[k*4+1]=(1-e)*.95,this.swInstData[k*4+2]=.28*(1-e*.45),this.swInstData[k*4+3]=0,k++}for(let e=0;e<2;e++){let r=e*.08,i=.66+e*.14;if(t>=r&&t<r+i&&k<this.MAX_SHOCKWAVES){let o=(t-r)/i,s=.9+b(o)*n*(.95-e*.18),c=.45+b(o)*(4.6+e*2.8);this._pos.copy(a).multiplyScalar(-c),this._scale.setScalar(s),this._dummyMat.compose(this._pos,this._giantQuat,this._scale),this.swMesh.setMatrixAt(k,this._dummyMat),this.swInstData[k*4]=o,this.swInstData[k*4+1]=(1-o)*.9,this.swInstData[k*4+2]=(.24-e*.05)*(1-o*.4),this.swInstData[k*4+3]=+(e===1),k++}}if(t<.32&&A<this.MAX_STARS){let e=t/.32,n=2+b(e)*4.4;this._pos.copy(a).multiplyScalar(-1.05),this._scale.setScalar(n),this._dummyMat.compose(this._pos,this._identityQuat,this._scale),this.starMesh.setMatrixAt(A,this._dummyMat),this.starInstData[A*4]=(1-e)*.95,this.starInstData[A*4+1]=.35,this.starInstData[A*4+2]=.85,A++}}else this.pillarMesh.visible=!1,this.crackMesh.visible=!1;let P=0;for(let t=0;t<this.dustSpecs.length;t++){let n=this.dustSpecs[t],r=e-n.spawnTime;if(r<0||r>n.life)continue;let i=r/n.life,a=1-Math.exp(-r*3.4);this._pos.set(n.ox+n.vx*a*.55,Math.max(.18,n.oy+n.vy*a*.55),n.oz+n.vz*a*.55);let o=n.maxScale*(.35+b(i)*.85)*(1-y(.65,1,i)*.35);this._axis.set(.4,1,.25).normalize(),this._quat.setFromAxisAngle(this._axis,r*n.rotSpeed),this._scale.setScalar(o),this._dummyMat.compose(this._pos,this._quat,this._scale),this.dustMesh.setMatrixAt(P,this._dummyMat),this.dustInstData[P*4]=y(0,.12,i)*(1-y(.42,1,i)),this.dustInstData[P*4+1]=1-y(0,.35,i),P++}let F=0,I=14.5;for(let t=0;t<this.sparkSpecs.length;t++){let n=this.sparkSpecs[t],r=e-n.spawnTime;if(r<0||r>n.life)continue;let i=r/n.life,a=n.vx,o=n.vy,s=n.vz;if(n.type===`rise`)this._pos.set(n.ox+a*r+Math.sin(r*7+t)*.14,n.oy+o*r,n.oz+s*r+Math.cos(r*6+t)*.14);else{let e=n.ox+a*r,t=Math.max(.06,n.oy+o*r-.5*I*r*r),i=n.oz+s*r;o=n.vy-I*r,this._pos.set(e,t,i)}this._axis.set(a,o,s),this._axis.lengthSq()>1e-4?(this._axis.normalize(),this._quat.setFromUnitVectors(this._up,this._axis)):this._quat.identity();let c=n.scale*(1-i*.65);this._scale.set(c,c*(1+Math.min(1.2,Math.hypot(a,o,s)*.08)),c),this._dummyMat.compose(this._pos,this._quat,this._scale),this.sparkMesh.setMatrixAt(F,this._dummyMat),this.sparkInstData[F*4]=y(0,.1,i)*(1-y(.45,1,i)),this.sparkInstData[F*4+1]=n.colorMix,this.sparkInstData[F*4+2]=n.coreMix,F++}this.activeArrowCount=D+N,this.arrowMesh.count=D,this.arrowMesh.visible=D>0,D>0&&(this.arrowMesh.instanceMatrix.needsUpdate=!0,this.arrowMesh.geometry.attributes.aInstData.needsUpdate=!0),this.trailMesh.count=O,this.trailMesh.visible=O>0,O>0&&(this.trailMesh.instanceMatrix.needsUpdate=!0,this.trailMesh.geometry.attributes.aInstData.needsUpdate=!0),this.swMesh.count=k,this.swMesh.visible=k>0,k>0&&(this.swMesh.instanceMatrix.needsUpdate=!0,this.swMesh.geometry.attributes.aInstData.needsUpdate=!0),this.starMesh.count=A,this.starMesh.visible=A>0,A>0&&(this.starMesh.instanceMatrix.needsUpdate=!0,this.starMesh.geometry.attributes.aInstData.needsUpdate=!0),this.dustMesh.count=P,this.dustMesh.visible=P>0,P>0&&(this.dustMesh.instanceMatrix.needsUpdate=!0,this.dustMesh.geometry.attributes.aInstData.needsUpdate=!0),this.sparkMesh.count=F,this.sparkMesh.visible=F>0,F>0&&(this.sparkMesh.instanceMatrix.needsUpdate=!0,this.sparkMesh.geometry.attributes.aInstData.needsUpdate=!0)}dispose(){this.root.removeFromParent();for(let e=0;e<this._materials.length;e++)this._materials[e].dispose();for(let e=0;e<this._wrapperGeometries.length;e++)L(this._wrapperGeometries[e]);this.arrowMesh.dispose(),this.trailMesh.dispose(),this.swMesh.dispose(),this.starMesh.dispose(),this.dustMesh.dispose(),this.sparkMesh.dispose(),this._materials.length=0,this._wrapperGeometries.length=0}};let Y=null,X=0;function Z(e,t={}){return{size:l(t.size,.25,2,1),speed:l(t.speed,.25,2,1),quantity:Math.round(l(t.quantity,e.quantity.min,e.quantity.max,e.quantity.default)),spread:l(t.spread,e.spread.min,e.spread.max,e.spread.default)}}return e.createCelestialArrowRainEffect=function(e,n={}){let r=new t.Group;r.name=e.id;let i=new t.Group;r.add(i);let a=Z(e,n),o=null,s=0,c=!1;r.scale.setScalar(a.size);let l={start:.46,end:1.15,...e.lifecycle},d=()=>({arrowCount:a.quantity,radius:m.radius*a.spread}),p=()=>{o||(Y??=R(f.high),o=new J(i,Y,{...d(),seed:e.seed}),X++)};function h(){s>0&&s<u?(p(),o.root.visible=!0,o.evaluate(s)):o&&(o.root.visible=!1)}return{group:r,lifecycle:l,get settings(){return a},get elapsed(){return s},get duration(){return u},get particleCount(){return m.maxShockwaves+m.maxStars+m.maxDust+m.maxSparks},get phase(){return c||s>=u?`finished`:s<l.start?`starting`:s>=u-l.end?`ending`:`active`},get finished(){return c||s>=u},update(e){c||s>=u||!Number.isFinite(e)||e<=0||(s=Math.min(u,s+e*a.speed),r.visible=s<u,h())},reset(){c||(s=0,r.visible=!0,h())},setOptions(t={}){if(c)return;let n=a;a=Z(e,{...a,...t}),r.scale.setScalar(a.size),o&&(n.quantity!==a.quantity||n.spread!==a.spread)&&(o.setConfig(d()),h())},dispose(){c||(c=!0,r.visible=!1,r.removeFromParent(),i.removeFromParent(),o&&(o.dispose(),o=null,--X===0&&(Y.dispose(),Y=null)))}}},e.normalizeCelestialArrowRainOptions=Z,e})({},e),n=t.createCelestialArrowRainEffect;t.normalizeCelestialArrowRainOptions;var r={id:`celestial-arrow-rain`,name:`星穹箭雨`,english:`Celestial Arrow Rain`,category:`area`,kind:2,variant:21,schools:[`light`,`arcane`],color:`#0ea5e9`,seed:202611,duration:4.5,burst:!0,maxParticles:810,lifecycle:{start:.46,end:1.15},previewTime:2.63,thumbnailTime:2.63,quantity:{min:10,max:180,default:110,label:`箭雨數量`,unit:`支`,help:`調整落下的小箭數量；最後一支巨箭固定出現。`},spread:{min:.5,max:1.5,default:1,label:`落點散布範圍`,help:`調整箭雨落點、法陣與地面光波的範圍。`},description:`藍金法陣召來斜落的箭雨，最後一支巨箭擊地，激起光柱與裂紋。`,tags:`星穹 星光 聖光 魔法 巨箭 箭雨 藍金 落擊 地裂 法陣 celestial arrow rain gold blue magic impact`},i={size:1,speed:1,quantity:110,spread:1};function a(e={}){return n(r,{...i,...e})}export{a as default,i as defaultOptions};