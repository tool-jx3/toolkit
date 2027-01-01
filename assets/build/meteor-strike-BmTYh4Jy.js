import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);let l=Object.freeze({duration:4.8,impactTime:1,maxParticles:483}),u=e=>typeof document>`u`?new t.Texture:e(),d=null,f=0;function p(){if(!d){let e=u(v);try{d={rune:e,crater:u(y)}}catch(t){throw e.dispose(),t}}return f++,d}function m(){--f===0&&(d.rune.dispose(),d.crater.dispose(),d=null)}function h(e){let t=e>>>0;return function(){t|=0,t=t+0x6d2b79f5|0;let e=Math.imul(t^t>>>15,1|t);return(((e=e+Math.imul(e^e>>>7,61|e)^e)^e>>>14)>>>0)/4294967296}}function g(e,n=1e-4){let r=e.attributes.position,i=e.attributes.uv,a=1/n,o=[],s=i?[]:null,c=[],l=new Map,u=e.index?e.index.count:r.count,d=e.index?t=>e.index.getX(t):e=>e;for(let e=0;e<u;e++){let t=d(e),n=r.getX(t),u=r.getY(t),f=r.getZ(t),p=`${Math.round(n*a)}_${Math.round(u*a)}_${Math.round(f*a)}`,m=l.get(p);m===void 0&&(m=o.length/3,l.set(p,m),o.push(n,u,f),i&&s.push(i.getX(t),i.getY(t))),c.push(m)}let f=new t.BufferGeometry;return f.setAttribute(`position`,new t.Float32BufferAttribute(o,3)),s&&f.setAttribute(`uv`,new t.Float32BufferAttribute(s,2)),f.setIndex(c),e.dispose(),f}function _(e,n=new t.Vector3(0,0,0)){let r=e.attributes.position,i=e.index,a=new t.Vector3,o=new t.Vector3,s=new t.Vector3,c=new t.Vector3,l=new t.Vector3,u=new t.Vector3,d=new t.Vector3;if(i){let e=i.array;for(let t=0;t<e.length;t+=3){let i=e[t],f=e[t+1],p=e[t+2];a.fromBufferAttribute(r,i),o.fromBufferAttribute(r,f),s.fromBufferAttribute(r,p),c.subVectors(o,a),l.subVectors(s,a),u.crossVectors(c,l),d.addVectors(a,o).add(s).multiplyScalar(1/3).sub(n),u.dot(d)<0&&(e[t+1]=p,e[t+2]=f)}i.needsUpdate=!0}else{for(let e=0;e<r.count;e+=3)a.fromBufferAttribute(r,e),o.fromBufferAttribute(r,e+1),s.fromBufferAttribute(r,e+2),c.subVectors(o,a),l.subVectors(s,a),u.crossVectors(c,l),d.addVectors(a,o).add(s).multiplyScalar(1/3).sub(n),u.dot(d)<0&&(r.setXYZ(e+1,s.x,s.y,s.z),r.setXYZ(e+2,o.x,o.y,o.z));r.needsUpdate=!0}return e.computeVertexNormals(),e}function v(){let e=1024,n=document.createElement(`canvas`);n.width=e,n.height=e;let r=n.getContext(`2d`);if(!r)throw Error(`Meteor Strike requires a 2D canvas to create its rune texture`);r.clearRect(0,0,e,e),r.save(),r.translate(512,512);let i=r.createRadialGradient(0,0,20,0,0,481.28);i.addColorStop(0,`rgba(255, 190, 90, 0.20)`),i.addColorStop(.55,`rgba(255, 85, 30, 0.14)`),i.addColorStop(.86,`rgba(255, 65, 25, 0.08)`),i.addColorStop(1,`rgba(0, 0, 0, 0.0)`),r.fillStyle=i,r.beginPath(),r.arc(0,0,481.28,0,Math.PI*2),r.fill();for(let e of[{r:460.8,w:6,a:.95},{r:430.08,w:2.5,a:.72},{r:348.16,w:4.5,a:.9},{r:317.44,w:2,a:.65},{r:184.32,w:3.5,a:.85}])r.strokeStyle=`rgba(255, 225, 160, ${e.a})`,r.lineWidth=e.w,r.beginPath(),r.arc(0,0,e.r,0,Math.PI*2),r.stroke();r.strokeStyle=`rgba(255, 175, 95, 0.78)`,r.lineWidth=3;for(let e=0;e<2;e++){r.beginPath();for(let t=0;t<=6;t++){let n=t/6*Math.PI*2+e*Math.PI/6,i=Math.cos(n)*512*.68,a=Math.sin(n)*512*.68;t===0?r.moveTo(i,a):r.lineTo(i,a)}r.stroke()}for(let e=0;e<48;e++){let t=e/48*Math.PI*2,n=e%4==0,i=512*(n?.69:.73),a=512*(n?.83:.8);r.strokeStyle=n?`rgba(255, 240, 195, 0.95)`:`rgba(255, 160, 85, 0.65)`,r.lineWidth=n?4.5:2.2,r.beginPath(),r.moveTo(Math.cos(t)*i,Math.sin(t)*i),r.lineTo(Math.cos(t)*a,Math.sin(t)*a),r.stroke()}for(let e=0;e<8;e++){let t=e/8*Math.PI*2;r.save(),r.rotate(t),r.fillStyle=`rgba(255, 232, 175, 0.92)`,r.beginPath(),r.moveTo(225.28,0),r.lineTo(286.72,-12),r.lineTo(266.24,0),r.lineTo(286.72,12),r.closePath(),r.fill(),r.restore()}r.restore();let a=new t.CanvasTexture(n);return a.anisotropy=8,a.needsUpdate=!0,a}function y(){let e=2048,n=e*.5,r=document.createElement(`canvas`);r.width=e,r.height=e;let i=r.getContext(`2d`);if(!i)throw Error(`Meteor Strike requires a 2D canvas to create its crater texture`);let a=h(991123);i.fillStyle=`rgb(0,0,0)`,i.fillRect(0,0,e,e);let o=i.createRadialGradient(n,n,20,n,n,n*.94);o.addColorStop(0,`rgba(0, 145, 255, 1)`),o.addColorStop(.24,`rgba(0, 175, 240, 1)`),o.addColorStop(.52,`rgba(0, 195, 205, 1)`),o.addColorStop(.78,`rgba(0, 140, 115, 1)`),o.addColorStop(.95,`rgba(0, 0, 0, 1)`),i.fillStyle=o,i.fillRect(0,0,e,e),i.save(),i.translate(n,n);for(let e=0;e<120;e++){let t=e/120*Math.PI*2+(a()-.5)*.12;i.strokeStyle=`rgba(0, ${120+Math.floor(a()*130)}, 0, 0.52)`,i.lineWidth=3+a()*12,i.beginPath(),i.moveTo(Math.cos(t)*(40+a()*140),Math.sin(t)*(40+a()*140)),i.lineTo(Math.cos(t+.05)*(360+a()*540),Math.sin(t+.05)*(360+a()*540)),i.stroke()}for(let e=0;e<280;e++){let e=a()*Math.PI*2,t=Math.sqrt(a())*n*.88,r=12+a()*44;i.fillStyle=`rgba(0, ${95+Math.floor(a()*155)}, 0, 0.25)`,i.beginPath(),i.arc(Math.cos(e)*t,Math.sin(e)*t,r,0,Math.PI*2),i.fill()}let s=(e,t,n,r,o,c)=>{if(c<=0||r<22)return;let l=e,u=t,d=n,f=9+Math.floor(a()*6),p=r/f;i.lineCap=`round`,i.lineJoin=`round`,i.beginPath(),i.moveTo(l,u);for(let e=0;e<f;e++)if(d+=(a()-.5)*.56,l+=Math.cos(d)*p,u+=Math.sin(d)*p,i.lineTo(l,u),e>=1&&e<f-1&&a()<.45&&c>1){let e=a()>.5?1:-1;s(l,u,d+e*(.4+a()*.38),r*(.44+a()*.16),Math.max(.95,o*.54),c-1)}i.strokeStyle=`rgba(185, 0, 0, 0.34)`,i.lineWidth=o*2.05,i.stroke(),i.strokeStyle=`rgba(255, 0, 0, 0.98)`,i.lineWidth=o,i.stroke()};for(let e=0;e<24;e++){let t=e/24*Math.PI*2+(a()-.5)*.18,n=6+a()*22,r=e%2==0;s(Math.cos(t)*n,Math.sin(t)*n,t,r?580+a()*310:290+a()*250,r?2.15+a()*1.25:1.25+a()*.8,r?3:2)}let c=(e,t,n)=>{i.beginPath();for(let t=0;t<=128;t++){let r=t/128*Math.PI*2,a=Math.sin(r*11)*n+Math.cos(r*23+e)*(n*.45),o=Math.cos(r)*(e+a),s=Math.sin(r)*(e+a);t===0?i.moveTo(o,s):i.lineTo(o,s)}i.strokeStyle=`rgba(185, 0, 0, 0.30)`,i.lineWidth=t*2,i.stroke(),i.strokeStyle=`rgba(255, 0, 0, 0.88)`,i.lineWidth=t,i.stroke()};c(135,1.85,14),c(315,1.35,22),i.restore();let l=new t.CanvasTexture(r);return l.anisotropy=8,l.needsUpdate=!0,l}function b(e=2.15){let n=g(new t.IcosahedronGeometry(e,4)),r=n.attributes.position,i=h(40499),a=[],o=Math.PI*(3-Math.sqrt(5));for(let e=0;e<14;e++){let n=1-e/13*2,r=Math.sqrt(Math.max(0,1-n*n)),s=o*e,c=new t.Vector3(Math.cos(s)*r+(i()-.5)*.34,n+(i()-.5)*.34,Math.sin(s)*r+(i()-.5)*.34).normalize();a.push({dir:c,height:.96+i()*.16,bevel:.1+i()*.12,shade:i()})}let s=[];for(let e=0;e<4;e++)s.push({dir:new t.Vector3(i()*2-1,i()*2-1,i()*2-1).normalize(),rad:.36+i()*.2,depth:.1+i()*.08});let c=new Float32Array(r.count*2),l=new t.Vector3,u=new t.Vector3;for(let t=0;t<r.count;t++){l.fromBufferAttribute(r,t),u.copy(l).normalize();let n=99,i=99,o=0;for(let e=0;e<14;e++){let t=u.distanceTo(a[e].dir);t<n?(i=n,n=t,o=e):t<i&&(i=t)}let d=a[o],f=i-n,p=Math.max(0,Math.min(1,1-f/.145)),m=p*p*(3-2*p),h=1/Math.max(.55,u.dot(d.dir))**.34*.92,g=(Math.abs(Math.sin(u.x*4.7+u.y*3.1-u.z*2.4))-.5)*.085+(Math.abs(Math.cos(u.y*6.3-u.z*5.2+u.x*3.8))-.5)*.052,_=0;for(let e=0;e<s.length;e++){let t=s[e],n=u.distanceTo(t.dir)/t.rad;if(n<1.25){if(n<1)_-=Math.cos(n*Math.PI*.5)*t.depth;else{let e=(n-1)/.25;_+=Math.sin(e*Math.PI)*t.depth*.26}}}let v=d.height*(.78+.22*h)+g+_-m*.21;v=Math.max(.68,Math.min(1.24,v)),l.set(u.x*e*v*1.05,u.y*e*v*1.09,u.z*e*v*.95),r.setXYZ(t,l.x,l.y,l.z),c[t*2]=m,c[t*2+1]=d.shade}return r.needsUpdate=!0,n.setAttribute(`aRockData`,new t.BufferAttribute(c,2)),_(n)}function x(){let e=[];for(let n=0;n<=16;n++){let r=n/16,i=-2.15+r*3.25,a=3.05-r**1.55*1.12;e.push(new t.Vector2(a,i))}let n=new t.LatheGeometry(e,40),r=n.attributes.uv;for(let e=0;e<r.count;e++)r.setY(e,1-r.getY(e));return n.computeVertexNormals(),n}function S(e=1,n=2,r=42,i=.28){let a=new t.IcosahedronGeometry(e,n),o=a.attributes.position,s=new t.Vector3,c=new t.Vector3,l=h(r*7919>>>0),u=[];for(let e=0;e<7;e++)u.push({dir:new t.Vector3(l()*2-1,l()*2-1,l()*2-1).normalize(),freq:1.5+l()*2.2,phase:l()*Math.PI*2,amp:(l()>.45?1:-1)*(.28+l()*.44)});let d=.9+l()*.22,f=.88+l()*.24,p=.9+l()*.22;for(let e=0;e<o.count;e++){s.fromBufferAttribute(o,e),c.copy(s).normalize();let t=0;for(let e=0;e<u.length;e++){let n=u[e],r=c.dot(n.dir);t+=Math.sin(r*n.freq+n.phase)*n.amp*.3,r>.35&&(t+=(r-.35)*n.amp*.52)}let n=Math.max(.7,Math.min(1.32,1+t*i));s.set(s.x*n*d,s.y*n*f,s.z*n*p),o.setXYZ(e,s.x,s.y,s.z)}return o.needsUpdate=!0,_(a)}function C(e=1,n=3,r=314,i=.14){let a=g(new t.IcosahedronGeometry(e,n)),o=a.attributes.position,s=new t.Vector3,c=r*1.13,l=r*2.37;for(let e=0;e<o.count;e++){s.fromBufferAttribute(o,e);let t=Math.sin(s.x*2.4+c)*Math.cos(s.y*2.2+l)+.45*Math.sin(s.z*3.8-c)*Math.cos(s.x*3.2+s.y*2.7);s.multiplyScalar(1+t*i*.55),o.setXYZ(e,s.x,s.y,s.z)}return o.needsUpdate=!0,_(a)}function w(e=2.25,n=14.2){let r=[],i=[],a=[];for(let t=0;t<=24;t++){let a=t/24,o=-.6-a*n,s=(1-a**1.28)*(.86+.34*Math.sin(Math.min(1,a*2.4)*Math.PI*.5)),c=Math.max(.06,e*s),l=.16*Math.sin(a*Math.PI)*(1-a*.3);for(let e=0;e<=48;e++){let t=e/48,n=t*Math.PI*2,s=c*(1+l*Math.cos(n*6+a*4.2));r.push(Math.cos(n)*s,o,Math.sin(n)*s),i.push(t,a)}}for(let e=0;e<24;e++)for(let t=0;t<48;t++){let n=e*49+t,r=n+1,i=n+49,o=i+1;a.push(n,r,i),a.push(r,o,i)}let o=new t.BufferGeometry;return o.setAttribute(`position`,new t.Float32BufferAttribute(r,3)),o.setAttribute(`uv`,new t.Float32BufferAttribute(i,2)),o.setIndex(a),o.computeVertexNormals(),o}function T(e=2.45,n=15.8){let r=[],i=[],a=[],o=0;for(let t=0;t<3;t++){let s=t/3*Math.PI*2,c=1.55+t%2*.25;for(let t=0;t<=36;t++){let a=t/36,o=-.85-a*n,l=s+a*Math.PI*2*c,u=e*(1-a*.78)+Math.sin(a*Math.PI)*.45,d=.48*Math.sin(a*Math.PI)*(1-a*.28),f=Math.cos(l)*u,p=Math.sin(l)*u,m=-Math.sin(l)*.65+Math.cos(l)*.45,h=Math.cos(l)*.65+Math.sin(l)*.45;r.push(f-m*d,o+d*.55,p-h*d,f+m*d,o-d*.55,p+h*d),i.push(0,a,1,a)}for(let e=0;e<36;e++){let t=o+e*2,n=t+1,r=t+2,i=t+3;a.push(t,r,n),a.push(n,r,i)}o+=74}let s=new t.BufferGeometry;return s.setAttribute(`position`,new t.Float32BufferAttribute(r,3)),s.setAttribute(`uv`,new t.Float32BufferAttribute(i,2)),s.setIndex(a),s.computeVertexNormals(),s}function E(){let e=[],n=[],r=(t,r,i,a)=>{let o=e.length/3,s=r.clone().multiplyScalar(a),c=i.clone().multiplyScalar(a),l=r.clone().multiplyScalar(-a),u=i.clone().multiplyScalar(-a);e.push(t.x,t.y,t.z,s.x,s.y,s.z,c.x,c.y,c.z,l.x,l.y,l.z,u.x,u.y,u.z),n.push(o,o+1,o+2,o,o+2,o+3,o,o+3,o+4,o,o+4,o+1)},i=new t.Vector3(1,0,0),a=new t.Vector3(0,1,0),o=new t.Vector3(0,0,1);r(new t.Vector3(0,1.85,0),i,o,.22),r(new t.Vector3(0,-1.85,0),i,o,.22),r(new t.Vector3(1.55,0,0),a,o,.2),r(new t.Vector3(-1.55,0,0),a,o,.2),r(new t.Vector3(0,0,.65),i,a,.2),r(new t.Vector3(0,0,-.65),i,a,.2);let s=new t.BufferGeometry;return s.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),s.setIndex(n),_(s)}function D(){let e=new t.BoxGeometry(1.45,1.95,.56,3,4,2),n=e.attributes.position,r=new t.Vector3;for(let e=0;e<n.count;e++){r.fromBufferAttribute(n,e);let t=(r.y+.975)/1.95,i=1-t*.42,a=1-t*.34;r.x*=i,r.z*=a;let o=Math.sin(r.x*5.2+r.y*3.7)*.14+Math.cos(r.y*6.3-r.z*4.5)*.1;r.x+=o*.55,r.z+=o*.45,t>.72&&(r.y+=Math.sin(r.x*4.8)*.26),n.setXYZ(e,r.x,r.y,r.z)}return n.needsUpdate=!0,_(e),e.translate(0,.78,0),e}function O(){let e=new t.ConeGeometry(.42,3.6,5,1,!1);return _(e),e.translate(0,1.8,0),e}function k(){let e=[2.6,5.2,8],n=[6.2,5,3.8],r=[],i=[],a=[],o=[],s=0;for(let c=0;c<e.length;c++){let l=new t.CylinderGeometry(e[c]*1.18,e[c],n[c],36,10,!0);l.translate(0,n[c]*.5+.15,0);let u=l.attributes.position,d=l.attributes.normal,f=l.attributes.uv,p=l.index;for(let e=0;e<u.count;e++)r.push(u.getX(e),u.getY(e),u.getZ(e)),i.push(d.getX(e),d.getY(e),d.getZ(e)),a.push(f.getX(e),f.getY(e));for(let e=0;e<p.count;e++)o.push(p.getX(e)+s);s+=u.count,l.dispose()}let c=new t.BufferGeometry;return c.setAttribute(`position`,new t.Float32BufferAttribute(r,3)),c.setAttribute(`normal`,new t.Float32BufferAttribute(i,3)),c.setAttribute(`uv`,new t.Float32BufferAttribute(a,2)),c.setIndex(o),c}let A={runeVert:`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,runeFrag:`
        uniform sampler2D uMap;
        uniform float uTime;
        uniform float uOpacity;
        uniform float uPulse;
        uniform vec3 uColorBright;
        uniform vec3 uColorMid;
        uniform vec3 uColorCore;
        varying vec2 vUv;

        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r = length(p);
          if (r > 0.99) discard;

          vec4 tex = texture2D(uMap, vUv);
          if (tex.a < 0.02) discard;

          float sweep = 0.85 + 0.15 * sin(uTime * 8.0 - r * 10.0);
          float hot = clamp(tex.r * sweep + uPulse * 0.45, 0.0, 1.2);
          vec3 col = mix(uColorMid * 0.88, uColorBright * 0.95, smoothstep(0.25, 0.72, hot));
          col = mix(col, uColorCore * 1.04, smoothstep(0.75, 1.05, hot));
          float alpha = tex.a * uOpacity * smoothstep(0.99, 0.92, r);
          if (alpha < 0.015) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,meteorVert:`
        attribute vec2 aRockData; // x: geometric tectonic crevice depth (0..1), y: plate shade
        varying vec3 vNormalW;
        varying vec3 vLocalPos;
        varying vec3 vViewDir;
        varying vec2 vRockData;
        void main() {
          vLocalPos = position;
          vRockData = aRockData;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vNormalW = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,meteorFrag:`
        uniform float uTime;
        uniform vec3 uFlightDir;
        uniform vec3 uColorCore;
        uniform vec3 uColorBright;
        uniform vec3 uColorMid;
        uniform vec3 uColorRock;
        uniform vec3 uColorInk;
        varying vec3 vNormalW;
        varying vec3 vLocalPos;
        varying vec3 vViewDir;
        varying vec2 vRockData;
        
      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      float noise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        vec3 u = f * f * (3.0 - 2.0 * f);
        float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
        float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
        float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
        float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
        float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
        float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
        float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
        float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
        float nx00 = mix(n000, n100, u.x);
        float nx10 = mix(n010, n110, u.x);
        float nx01 = mix(n001, n101, u.x);
        float nx11 = mix(n011, n111, u.x);
        float nxy0 = mix(nx00, nx10, u.y);
        float nxy1 = mix(nx01, nx11, u.y);
        return mix(nxy0, nxy1, u.z);
      }

      float fbm3(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * noise3(p);
          p = p * 2.04 + vec3(17.1, 31.7, 11.3);
          a *= 0.5;
        }
        return v;
      }

      float ridgeFbm3(vec3 p) {
        float v = 0.0;
        float a = 0.55;
        for (int i = 0; i < 3; i++) {
          float n = 1.0 - abs(noise3(p) * 2.0 - 1.0);
          v += a * n * n;
          p = p * 2.08 + vec3(13.7, 29.3, 7.9);
          a *= 0.48;
        }
        return v;
      }

      float voronoiEdge(vec2 x) {
        vec2 n = floor(x);
        vec2 f = fract(x);
        float md1 = 8.0;
        float md2 = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = vec2(hash21(n + g), hash21(n + g + vec2(37.2, 17.9)));
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < md1) {
              md2 = md1;
              md1 = d;
            } else if (d < md2) {
              md2 = d;
            }
          }
        }
        return sqrt(md2) - sqrt(md1);
      }
    

        void main() {
          vec3 N = normalize(vNormalW);
          vec3 V = normalize(vViewDir);
          vec3 L = normalize(vec3(0.48, 0.84, 0.42));
          vec3 F = normalize(uFlightDir);

          // Crisp 3-step anime cel-shading on dark chiseled volcanic obsidian plates
          float ndotl = dot(N, L);
          float celShadow = step(-0.12, ndotl);
          float celLit = step(0.42, ndotl);
          float plateTone = 0.84 + vRockData.y * 0.28;

          // Subtle micro-grain rock strata on slab surfaces
          float grain = fbm3(vLocalPos * 3.1 + vec3(2.4, 5.1, 1.3));
          float strata = step(0.56, grain) * 0.14;

          vec3 rockDark = uColorInk * 0.72;
          vec3 rockMid  = uColorRock * 0.82 * plateTone;
          vec3 rockHi   = (uColorRock * 1.24 + vec3(0.08, 0.05, 0.07)) * plateTone;
          vec3 rockCol  = mix(rockDark, rockMid, celShadow);
          rockCol       = mix(rockCol, rockHi, celLit * (0.75 + strata));

          // Atmospheric entry scorch glow on leading hemisphere (keeps dark plates readable!)
          float noseFace = smoothstep(-0.15, 0.90, dot(N, F));
          float fresnel = pow(max(1.0 - max(dot(N, V), 0.0), 0.0001), 2.2);
          rockCol = mix(rockCol, uColorMid * 0.68, noseFace * (0.22 + fresnel * 0.42));

          // Physically recessed magma canyons driven by geometric crevice + jagged organic noise
          float creviceGeo = vRockData.x;
          float crackNoise = fbm3(vLocalPos * 2.6 + vec3(uTime * 0.45, -uTime * 0.75, 0.0));
          float pulse = 0.88 + 0.12 * sin(uTime * 10.0 + vLocalPos.y * 2.8 + vLocalPos.x * 2.1);

          // Main deep tectonic lava rivers + subtle fiery cracks spreading near leading nose
          float magma = clamp((creviceGeo * 1.18 + (crackNoise - 0.46) * 0.34 + noseFace * creviceGeo * 0.28) * pulse, 0.0, 1.3);

          // Crisp cel-stepped molten core: obsidian rock -> deep crimson wall -> vivid orange -> cream-gold core
          vec3 col = rockCol;
          col = mix(col, uColorMid * 0.92, step(0.32, magma));
          col = mix(col, uColorBright * 0.98, step(0.56, magma));
          col = mix(col, uColorCore * 1.08, step(0.84, magma));

          // Superheated rim catchlight strictly along leading atmospheric-entry silhouette edge
          float noseRim = smoothstep(0.45, 0.82, fresnel) * smoothstep(0.10, 0.85, noseFace);
          col = mix(col, uColorBright * 1.02, noseRim * 0.75);
          col = mix(col, uColorCore * 1.05, smoothstep(0.72, 0.92, fresnel) * noseFace * 0.55);

          gl_FragColor = vec4(col, 1.0);
        }
      `,meteorOutlineVert:`
        uniform float uOutlineWidth;
        varying vec3 vNormalW;
        void main() {
          vec3 pos = position + normal * uOutlineWidth;
          vec4 wp = modelMatrix * vec4(pos, 1.0);
          vNormalW = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,meteorOutlineFrag:`
        uniform vec3 uFlightDir;
        uniform vec3 uColorInk;
        uniform vec3 uColorMid;
        varying vec3 vNormalW;
        void main() {
          float nose = smoothstep(0.15, 0.90, dot(normalize(vNormalW), normalize(uFlightDir)));
          vec3 col = mix(uColorInk * 0.34, uColorMid * 0.78, nose * 0.65);
          gl_FragColor = vec4(col, 1.0);
        }
      `,bowShockVert:`
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        
      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      float noise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        vec3 u = f * f * (3.0 - 2.0 * f);
        float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
        float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
        float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
        float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
        float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
        float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
        float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
        float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
        float nx00 = mix(n000, n100, u.x);
        float nx10 = mix(n010, n110, u.x);
        float nx01 = mix(n001, n101, u.x);
        float nx11 = mix(n011, n111, u.x);
        float nxy0 = mix(nx00, nx10, u.y);
        float nxy1 = mix(nx01, nx11, u.y);
        return mix(nxy0, nxy1, u.z);
      }

      float fbm3(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * noise3(p);
          p = p * 2.04 + vec3(17.1, 31.7, 11.3);
          a *= 0.5;
        }
        return v;
      }

      float ridgeFbm3(vec3 p) {
        float v = 0.0;
        float a = 0.55;
        for (int i = 0; i < 3; i++) {
          float n = 1.0 - abs(noise3(p) * 2.0 - 1.0);
          v += a * n * n;
          p = p * 2.08 + vec3(13.7, 29.3, 7.9);
          a *= 0.48;
        }
        return v;
      }

      float voronoiEdge(vec2 x) {
        vec2 n = floor(x);
        vec2 f = fract(x);
        float md1 = 8.0;
        float md2 = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = vec2(hash21(n + g), hash21(n + g + vec2(37.2, 17.9)));
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < md1) {
              md2 = md1;
              md1 = d;
            } else if (d < md2) {
              md2 = d;
            }
          }
        }
        return sqrt(md2) - sqrt(md1);
      }
    

        void main() {
          vUv = uv;
          vec3 pos = position;
          float flutter = (ridgeFbm3(vec3(pos.x * 1.4, pos.y * 1.1 - uTime * 14.0, pos.z * 1.4)) - 0.5) * 0.24 * uv.y;
          pos += normal * flutter;
          vec4 wp = modelMatrix * vec4(pos, 1.0);
          vNormalW = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,bowShockFrag:`
        uniform float uTime;
        uniform vec3 uColorCore;
        uniform vec3 uColorBright;
        uniform vec3 uColorMid;
        uniform vec3 uColorInk;
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        
      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      float noise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        vec3 u = f * f * (3.0 - 2.0 * f);
        float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
        float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
        float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
        float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
        float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
        float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
        float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
        float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
        float nx00 = mix(n000, n100, u.x);
        float nx10 = mix(n010, n110, u.x);
        float nx01 = mix(n001, n101, u.x);
        float nx11 = mix(n011, n111, u.x);
        float nxy0 = mix(nx00, nx10, u.y);
        float nxy1 = mix(nx01, nx11, u.y);
        return mix(nxy0, nxy1, u.z);
      }

      float fbm3(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * noise3(p);
          p = p * 2.04 + vec3(17.1, 31.7, 11.3);
          a *= 0.5;
        }
        return v;
      }

      float ridgeFbm3(vec3 p) {
        float v = 0.0;
        float a = 0.55;
        for (int i = 0; i < 3; i++) {
          float n = 1.0 - abs(noise3(p) * 2.0 - 1.0);
          v += a * n * n;
          p = p * 2.08 + vec3(13.7, 29.3, 7.9);
          a *= 0.48;
        }
        return v;
      }

      float voronoiEdge(vec2 x) {
        vec2 n = floor(x);
        vec2 f = fract(x);
        float md1 = 8.0;
        float md2 = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = vec2(hash21(n + g), hash21(n + g + vec2(37.2, 17.9)));
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < md1) {
              md2 = md1;
              md1 = d;
            } else if (d < md2) {
              md2 = d;
            }
          }
        }
        return sqrt(md2) - sqrt(md1);
      }
    

        void main() {
          // Thin razor-sharp atmospheric compression ring with wind-shredded rear wisps
          float streak = ridgeFbm3(vec3(vUv.x * 10.0, vUv.y * 3.4 - uTime * 13.0, uTime * 1.8));
          float frontBand = smoothstep(0.18, 0.0, vUv.y) * 0.55;
          float mask = (1.0 - vUv.y * 1.18) + (streak - 0.45) * 0.72 + frontBand;
          // Carve crisp anime gaps so it reads as sleek flying plasma arcs, not a solid collar
          float arcGaps = sin(vUv.x * 25.1327 + streak * 3.5) * 0.5 + 0.5;
          mask -= (1.0 - arcGaps) * 0.36 * smoothstep(0.06, 0.45, vUv.y);
          if (mask < 0.44) discard;

          vec3 N = normalize(vNormalW) * (gl_FrontFacing ? 1.0 : -1.0);
          float rim = pow(max(1.0 - abs(dot(N, normalize(vViewDir))), 0.0001), 1.6);

          vec3 col = uColorMid * 0.90;
          col = mix(col, uColorBright * 0.96, step(0.56, mask));
          col = mix(col, uColorCore * 1.05, step(0.84, mask + frontBand * 0.45 + rim * 0.15));
          col = mix(col, uColorInk * 0.45, smoothstep(0.49, 0.44, mask) * 0.80);
          if (!gl_FrontFacing) col *= 0.78;
          gl_FragColor = vec4(col, 1.0);
        }
      `,machConeVert:`
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        
      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      float noise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        vec3 u = f * f * (3.0 - 2.0 * f);
        float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
        float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
        float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
        float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
        float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
        float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
        float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
        float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
        float nx00 = mix(n000, n100, u.x);
        float nx10 = mix(n010, n110, u.x);
        float nx01 = mix(n001, n101, u.x);
        float nx11 = mix(n011, n111, u.x);
        float nxy0 = mix(nx00, nx10, u.y);
        float nxy1 = mix(nx01, nx11, u.y);
        return mix(nxy0, nxy1, u.z);
      }

      float fbm3(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * noise3(p);
          p = p * 2.04 + vec3(17.1, 31.7, 11.3);
          a *= 0.5;
        }
        return v;
      }

      float ridgeFbm3(vec3 p) {
        float v = 0.0;
        float a = 0.55;
        for (int i = 0; i < 3; i++) {
          float n = 1.0 - abs(noise3(p) * 2.0 - 1.0);
          v += a * n * n;
          p = p * 2.08 + vec3(13.7, 29.3, 7.9);
          a *= 0.48;
        }
        return v;
      }

      float voronoiEdge(vec2 x) {
        vec2 n = floor(x);
        vec2 f = fract(x);
        float md1 = 8.0;
        float md2 = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = vec2(hash21(n + g), hash21(n + g + vec2(37.2, 17.9)));
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < md1) {
              md2 = md1;
              md1 = d;
            } else if (d < md2) {
              md2 = d;
            }
          }
        }
        return sqrt(md2) - sqrt(md1);
      }
    

        void main() {
          vUv = uv;
          vec3 pos = position;
          // Continuous 3D local-space turbulent whipping (zero UV seam tears)
          float n = ridgeFbm3(vec3(pos.x * 1.05, pos.y * 0.42 - uTime * 11.5, pos.z * 1.05)) - 0.5;
          pos += normal * (n * 0.48 * smoothstep(0.02, 0.75, uv.y));
          // Slight dynamic anime whip sway toward tail tip
          float whip = uv.y * uv.y * 0.72;
          pos.x += sin(uv.y * 5.5 - uTime * 14.0) * whip;
          pos.z += cos(uv.y * 4.8 - uTime * 12.5) * whip;

          vec4 wp = modelMatrix * vec4(pos, 1.0);
          vNormalW = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,machConeFrag:`
        uniform float uTime;
        uniform vec3 uColorCore;
        uniform vec3 uColorBright;
        uniform vec3 uColorMid;
        uniform vec3 uColorInk;
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        
      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      float noise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        vec3 u = f * f * (3.0 - 2.0 * f);
        float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
        float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
        float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
        float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
        float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
        float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
        float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
        float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
        float nx00 = mix(n000, n100, u.x);
        float nx10 = mix(n010, n110, u.x);
        float nx01 = mix(n001, n101, u.x);
        float nx11 = mix(n011, n111, u.x);
        float nxy0 = mix(nx00, nx10, u.y);
        float nxy1 = mix(nx01, nx11, u.y);
        return mix(nxy0, nxy1, u.z);
      }

      float fbm3(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * noise3(p);
          p = p * 2.04 + vec3(17.1, 31.7, 11.3);
          a *= 0.5;
        }
        return v;
      }

      float ridgeFbm3(vec3 p) {
        float v = 0.0;
        float a = 0.55;
        for (int i = 0; i < 3; i++) {
          float n = 1.0 - abs(noise3(p) * 2.0 - 1.0);
          v += a * n * n;
          p = p * 2.08 + vec3(13.7, 29.3, 7.9);
          a *= 0.48;
        }
        return v;
      }

      float voronoiEdge(vec2 x) {
        vec2 n = floor(x);
        vec2 f = fract(x);
        float md1 = 8.0;
        float md2 = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = vec2(hash21(n + g), hash21(n + g + vec2(37.2, 17.9)));
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < md1) {
              md2 = md1;
              md1 = d;
            } else if (d < md2) {
              md2 = d;
            }
          }
        }
        return sqrt(md2) - sqrt(md1);
      }
    

        void main() {
          // Swirling hand-drawn anime fire licks with deep sculpted flame cutouts
          vec2 flow = vec2(vUv.x * 6.0 + vUv.y * 1.2, vUv.y * 4.4 - uTime * 10.5);
          float n1 = ridgeFbm3(vec3(flow, uTime * 1.4));
          float n2 = fbm3(vec3(vUv.x * 12.0, vUv.y * 6.0 - uTime * 14.0, 2.3));
          float tongues = sin(vUv.x * 37.6991 + n1 * 5.0) * 0.5 + 0.5;

          float erode = (1.0 - vUv.y * 1.16) + (n1 - 0.48) * 0.72 + (tongues - 0.5) * 0.34 * smoothstep(0.04, 0.55, vUv.y);
          // Punch dramatic fiery holes near mid-tail like Studio Trigger / anime Sakuga flames
          float hole = smoothstep(0.30, 0.72, vUv.y) * smoothstep(0.58, 0.78, n2) * 0.36;
          erode -= hole;
          if (erode < 0.36) discard;

          vec3 N = normalize(vNormalW) * (gl_FrontFacing ? 1.0 : -1.0);
          float ndotv = abs(dot(N, normalize(vViewDir)));

          // Rich crimson -> vivid anime orange body; tight cream-gold core ONLY right behind rock
          vec3 col = uColorInk * 0.50;
          col = mix(col, uColorMid * 0.90, step(0.41, erode));
          col = mix(col, uColorBright * 0.95, step(0.62, erode + ndotv * 0.14));
          float hotCore = smoothstep(0.28, 0.0, vUv.y) * 0.52 + erode * 0.42 + ndotv * 0.16;
          col = mix(col, uColorCore * 1.00, step(0.92, hotCore));
          // Crisp dark ink border along cutout flame silhouettes
          col = mix(col, uColorInk * 0.42, smoothstep(0.42, 0.36, erode) * 0.85);
          if (!gl_FrontFacing) col *= 0.74;

          gl_FragColor = vec4(col, 1.0);
        }
      `,fireRibbonVert:`
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormalW;
        void main() {
          vUv = uv;
          vec3 pos = position;
          float wave = sin(uv.y * 8.5 - uTime * 15.0) * 0.24 * uv.y;
          pos.x += wave;
          pos.z += cos(uv.y * 7.2 - uTime * 13.5) * 0.24 * uv.y;
          vec4 wp = modelMatrix * vec4(pos, 1.0);
          vNormalW = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,fireRibbonFrag:`
        uniform float uTime;
        uniform vec3 uColorCore;
        uniform vec3 uColorBright;
        uniform vec3 uColorMid;
        uniform vec3 uColorInk;
        varying vec2 vUv;
        varying vec3 vNormalW;
        
      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      float noise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        vec3 u = f * f * (3.0 - 2.0 * f);
        float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
        float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
        float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
        float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
        float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
        float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
        float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
        float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
        float nx00 = mix(n000, n100, u.x);
        float nx10 = mix(n010, n110, u.x);
        float nx01 = mix(n001, n101, u.x);
        float nx11 = mix(n011, n111, u.x);
        float nxy0 = mix(nx00, nx10, u.y);
        float nxy1 = mix(nx01, nx11, u.y);
        return mix(nxy0, nxy1, u.z);
      }

      float fbm3(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * noise3(p);
          p = p * 2.04 + vec3(17.1, 31.7, 11.3);
          a *= 0.5;
        }
        return v;
      }

      float ridgeFbm3(vec3 p) {
        float v = 0.0;
        float a = 0.55;
        for (int i = 0; i < 3; i++) {
          float n = 1.0 - abs(noise3(p) * 2.0 - 1.0);
          v += a * n * n;
          p = p * 2.08 + vec3(13.7, 29.3, 7.9);
          a *= 0.48;
        }
        return v;
      }

      float voronoiEdge(vec2 x) {
        vec2 n = floor(x);
        vec2 f = fract(x);
        float md1 = 8.0;
        float md2 = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = vec2(hash21(n + g), hash21(n + g + vec2(37.2, 17.9)));
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < md1) {
              md2 = md1;
              md1 = d;
            } else if (d < md2) {
              md2 = d;
            }
          }
        }
        return sqrt(md2) - sqrt(md1);
      }
    

        void main() {
          // Sharp ribbon profile across width (vUv.x) and length (vUv.y)
          float edge = 1.0 - abs(vUv.x * 2.0 - 1.0);
          float streak = ridgeFbm3(vec3(vUv.x * 3.0, vUv.y * 6.5 - uTime * 13.0, uTime * 0.8));
          float mask = edge * 0.85 + streak * 0.48 - vUv.y * 0.55;
          if (mask < 0.36) discard;

          vec3 col = uColorInk * 0.48;
          col = mix(col, uColorMid * 0.90, step(0.41, mask));
          col = mix(col, uColorBright * 0.96, step(0.62, mask));
          col = mix(col, uColorCore * 1.02, step(0.88, mask + (1.0 - vUv.y) * 0.22));
          if (!gl_FrontFacing) col *= 0.84;
          col = min(col, vec3(0.96));
          gl_FragColor = vec4(col, 1.0);
        }
      `,plasmaDomeVert:`
        uniform float uTime;
        uniform float uDissolve;
        varying vec3 vNormalW;
        varying vec3 vLocalPos;
        varying vec3 vViewDir;
        
      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      float noise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        vec3 u = f * f * (3.0 - 2.0 * f);
        float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
        float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
        float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
        float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
        float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
        float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
        float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
        float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
        float nx00 = mix(n000, n100, u.x);
        float nx10 = mix(n010, n110, u.x);
        float nx01 = mix(n001, n101, u.x);
        float nx11 = mix(n011, n111, u.x);
        float nxy0 = mix(nx00, nx10, u.y);
        float nxy1 = mix(nx01, nx11, u.y);
        return mix(nxy0, nxy1, u.z);
      }

      float fbm3(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * noise3(p);
          p = p * 2.04 + vec3(17.1, 31.7, 11.3);
          a *= 0.5;
        }
        return v;
      }

      float ridgeFbm3(vec3 p) {
        float v = 0.0;
        float a = 0.55;
        for (int i = 0; i < 3; i++) {
          float n = 1.0 - abs(noise3(p) * 2.0 - 1.0);
          v += a * n * n;
          p = p * 2.08 + vec3(13.7, 29.3, 7.9);
          a *= 0.48;
        }
        return v;
      }

      float voronoiEdge(vec2 x) {
        vec2 n = floor(x);
        vec2 f = fract(x);
        float md1 = 8.0;
        float md2 = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = vec2(hash21(n + g), hash21(n + g + vec2(37.2, 17.9)));
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < md1) {
              md2 = md1;
              md1 = d;
            } else if (d < md2) {
              md2 = d;
            }
          }
        }
        return sqrt(md2) - sqrt(md1);
      }
    

        void main() {
          vLocalPos = position;
          float disp = (ridgeFbm3(position * 2.6 + vec3(0.0, -uTime * 3.0, 0.0)) - 0.5) * 0.22;
          vec3 pos = position + normal * disp;
          vec4 wp = modelMatrix * vec4(pos, 1.0);
          vNormalW = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,plasmaDomeFrag:`
        uniform float uTime;
        uniform float uDissolve;
        uniform float uPeak;
        uniform vec3 uColorCore;
        uniform vec3 uColorBright;
        uniform vec3 uColorMid;
        uniform vec3 uColorInk;
        varying vec3 vNormalW;
        varying vec3 vLocalPos;
        varying vec3 vViewDir;
        
      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      float noise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        vec3 u = f * f * (3.0 - 2.0 * f);
        float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
        float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
        float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
        float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
        float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
        float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
        float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
        float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
        float nx00 = mix(n000, n100, u.x);
        float nx10 = mix(n010, n110, u.x);
        float nx01 = mix(n001, n101, u.x);
        float nx11 = mix(n011, n111, u.x);
        float nxy0 = mix(nx00, nx10, u.y);
        float nxy1 = mix(nx01, nx11, u.y);
        return mix(nxy0, nxy1, u.z);
      }

      float fbm3(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * noise3(p);
          p = p * 2.04 + vec3(17.1, 31.7, 11.3);
          a *= 0.5;
        }
        return v;
      }

      float ridgeFbm3(vec3 p) {
        float v = 0.0;
        float a = 0.55;
        for (int i = 0; i < 3; i++) {
          float n = 1.0 - abs(noise3(p) * 2.0 - 1.0);
          v += a * n * n;
          p = p * 2.08 + vec3(13.7, 29.3, 7.9);
          a *= 0.48;
        }
        return v;
      }

      float voronoiEdge(vec2 x) {
        vec2 n = floor(x);
        vec2 f = fract(x);
        float md1 = 8.0;
        float md2 = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = vec2(hash21(n + g), hash21(n + g + vec2(37.2, 17.9)));
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < md1) {
              md2 = md1;
              md1 = d;
            } else if (d < md2) {
              md2 = d;
            }
          }
        }
        return sqrt(md2) - sqrt(md1);
      }
    

        void main() {
          vec2 cellUv = vec2(atan(vLocalPos.z, vLocalPos.x) * 3.2, vLocalPos.y * 5.0 - uTime * 1.5);
          float vEdge = voronoiEdge(cellUv);
          float n = fbm3(vLocalPos * 2.4 + vec3(0.0, -uTime * 2.2, 0.0));
          float cut = (n * 0.75 + smoothstep(0.0, 0.25, vEdge) * 0.25) - uDissolve;
          if (cut < 0.0 || vLocalPos.y < -0.01) discard;

          vec3 N = normalize(vNormalW) * (gl_FrontFacing ? 1.0 : -1.0);
          vec3 V = normalize(vViewDir);
          float ndotv = abs(dot(N, V));
          float fresnel = pow(max(1.0 - ndotv, 0.0001), 2.0);
          float crackGlow = smoothstep(0.14, 0.02, vEdge);

          float coreBand = ndotv * 0.62 + crackGlow * 0.42 + cut * 0.28;
          vec3 col = uColorMid * 0.84;
          col = mix(col, uColorBright * 0.88, step(0.36, coreBand));
          col = mix(col, uColorCore * (0.94 + uPeak * 0.14), step(0.66, coreBand));
          col = mix(col, uColorInk * 0.55, smoothstep(0.58, 0.76, fresnel) * 0.86);
          if (!gl_FrontFacing) col *= 0.78;

          gl_FragColor = vec4(col, 1.0);
        }
      `,skyPillarVert:`
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vNormalW = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,skyPillarFrag:`
        uniform float uTime;
        uniform float uDissolve;
        uniform vec3 uColorCore;
        uniform vec3 uColorBright;
        uniform vec3 uColorMid;
        uniform vec3 uColorInk;
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        
      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      float noise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        vec3 u = f * f * (3.0 - 2.0 * f);
        float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
        float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
        float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
        float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
        float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
        float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
        float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
        float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
        float nx00 = mix(n000, n100, u.x);
        float nx10 = mix(n010, n110, u.x);
        float nx01 = mix(n001, n101, u.x);
        float nx11 = mix(n011, n111, u.x);
        float nxy0 = mix(nx00, nx10, u.y);
        float nxy1 = mix(nx01, nx11, u.y);
        return mix(nxy0, nxy1, u.z);
      }

      float fbm3(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * noise3(p);
          p = p * 2.04 + vec3(17.1, 31.7, 11.3);
          a *= 0.5;
        }
        return v;
      }

      float ridgeFbm3(vec3 p) {
        float v = 0.0;
        float a = 0.55;
        for (int i = 0; i < 3; i++) {
          float n = 1.0 - abs(noise3(p) * 2.0 - 1.0);
          v += a * n * n;
          p = p * 2.08 + vec3(13.7, 29.3, 7.9);
          a *= 0.48;
        }
        return v;
      }

      float voronoiEdge(vec2 x) {
        vec2 n = floor(x);
        vec2 f = fract(x);
        float md1 = 8.0;
        float md2 = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = vec2(hash21(n + g), hash21(n + g + vec2(37.2, 17.9)));
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < md1) {
              md2 = md1;
              md1 = d;
            } else if (d < md2) {
              md2 = d;
            }
          }
        }
        return sqrt(md2) - sqrt(md1);
      }
    

        void main() {
          float streak = ridgeFbm3(vec3(vUv.x * 9.0, vUv.y * 2.8 - uTime * 6.0, uTime * 0.7));
          float bands = sin(vUv.y * 22.0 - uTime * 18.0) * 0.5 + 0.5;
          float vertFade = smoothstep(0.0, 0.07, vUv.y) * smoothstep(1.0, 0.55, vUv.y);
          vec3 N = normalize(vNormalW) * (gl_FrontFacing ? 1.0 : -1.0);
          float facing = abs(dot(N, normalize(vViewDir)));
          float mask = (streak * 0.74 + bands * 0.26) * vertFade * smoothstep(0.06, 0.42, facing) - uDissolve * 0.86;
          if (mask < 0.14) discard;

          vec3 col = uColorInk * 0.65;
          col = mix(col, uColorMid * 0.84, step(0.18, mask));
          col = mix(col, uColorBright * 0.90, step(0.36, mask));
          col = mix(col, uColorCore * 1.04, step(0.62, mask + facing * 0.14));
          if (!gl_FrontFacing) col *= 0.80;

          gl_FragColor = vec4(col, 1.0);
        }
      `,shockwaveVert:`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,shockwaveFrag:`
        uniform float uTime;
        uniform float uProgress;
        uniform float uThickness;
        uniform float uOpacity;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform vec3 uColorInk;
        varying vec2 vUv;
        
      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      float noise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        vec3 u = f * f * (3.0 - 2.0 * f);
        float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
        float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
        float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
        float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
        float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
        float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
        float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
        float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
        float nx00 = mix(n000, n100, u.x);
        float nx10 = mix(n010, n110, u.x);
        float nx01 = mix(n001, n101, u.x);
        float nx11 = mix(n011, n111, u.x);
        float nxy0 = mix(nx00, nx10, u.y);
        float nxy1 = mix(nx01, nx11, u.y);
        return mix(nxy0, nxy1, u.z);
      }

      float fbm3(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * noise3(p);
          p = p * 2.04 + vec3(17.1, 31.7, 11.3);
          a *= 0.5;
        }
        return v;
      }

      float ridgeFbm3(vec3 p) {
        float v = 0.0;
        float a = 0.55;
        for (int i = 0; i < 3; i++) {
          float n = 1.0 - abs(noise3(p) * 2.0 - 1.0);
          v += a * n * n;
          p = p * 2.08 + vec3(13.7, 29.3, 7.9);
          a *= 0.48;
        }
        return v;
      }

      float voronoiEdge(vec2 x) {
        vec2 n = floor(x);
        vec2 f = fract(x);
        float md1 = 8.0;
        float md2 = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = vec2(hash21(n + g), hash21(n + g + vec2(37.2, 17.9)));
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < md1) {
              md2 = md1;
              md1 = d;
            } else if (d < md2) {
              md2 = d;
            }
          }
        }
        return sqrt(md2) - sqrt(md1);
      }
    

        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r = length(p);
          if (r > 0.99) discard;

          float ang = atan(p.y, p.x);
          float jag = (noise2(vec2(ang * 5.0 + uTime * 2.0, r * 6.0)) - 0.5) * 0.06;
          float radius = mix(0.08, 0.94, uProgress);
          float dist = abs((r + jag) - radius);
          float ring = smoothstep(uThickness, uThickness * 0.28, dist);
          if (ring < 0.05) discard;

          vec3 col = mix(uColorInk * 0.55, uColorB * 0.86, step(0.22, ring));
          col = mix(col, uColorA * 0.96, step(0.62, ring));
          float alpha = ring * uOpacity * smoothstep(0.99, 0.86, r);
          if (alpha < 0.02) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,machCollarVert:`
        uniform float uTime;
        varying vec3 vNormalW;
        varying vec3 vLocalPos;
        varying vec3 vViewDir;
        
      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      float noise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        vec3 u = f * f * (3.0 - 2.0 * f);
        float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
        float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
        float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
        float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
        float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
        float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
        float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
        float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
        float nx00 = mix(n000, n100, u.x);
        float nx10 = mix(n010, n110, u.x);
        float nx01 = mix(n001, n101, u.x);
        float nx11 = mix(n011, n111, u.x);
        float nxy0 = mix(nx00, nx10, u.y);
        float nxy1 = mix(nx01, nx11, u.y);
        return mix(nxy0, nxy1, u.z);
      }

      float fbm3(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * noise3(p);
          p = p * 2.04 + vec3(17.1, 31.7, 11.3);
          a *= 0.5;
        }
        return v;
      }

      float ridgeFbm3(vec3 p) {
        float v = 0.0;
        float a = 0.55;
        for (int i = 0; i < 3; i++) {
          float n = 1.0 - abs(noise3(p) * 2.0 - 1.0);
          v += a * n * n;
          p = p * 2.08 + vec3(13.7, 29.3, 7.9);
          a *= 0.48;
        }
        return v;
      }

      float voronoiEdge(vec2 x) {
        vec2 n = floor(x);
        vec2 f = fract(x);
        float md1 = 8.0;
        float md2 = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = vec2(hash21(n + g), hash21(n + g + vec2(37.2, 17.9)));
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < md1) {
              md2 = md1;
              md1 = d;
            } else if (d < md2) {
              md2 = d;
            }
          }
        }
        return sqrt(md2) - sqrt(md1);
      }
    

        void main() {
          vLocalPos = position;
          float n = (ridgeFbm3(position * 2.2 + vec3(0.0, uTime * 2.4, 0.0)) - 0.5) * 0.07;
          vec3 pos = position + normal * n;
          vec4 wp = modelMatrix * vec4(pos, 1.0);
          vNormalW = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,machCollarFrag:`
        uniform float uTime;
        uniform float uDissolve;
        uniform vec3 uColorAirWhite;
        uniform vec3 uColorAirShadow;
        uniform vec3 uColorBright;
        uniform vec3 uColorInk;
        varying vec3 vNormalW;
        varying vec3 vLocalPos;
        varying vec3 vViewDir;
        
      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      float noise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        vec3 u = f * f * (3.0 - 2.0 * f);
        float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
        float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
        float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
        float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
        float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
        float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
        float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
        float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
        float nx00 = mix(n000, n100, u.x);
        float nx10 = mix(n010, n110, u.x);
        float nx01 = mix(n001, n101, u.x);
        float nx11 = mix(n011, n111, u.x);
        float nxy0 = mix(nx00, nx10, u.y);
        float nxy1 = mix(nx01, nx11, u.y);
        return mix(nxy0, nxy1, u.z);
      }

      float fbm3(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * noise3(p);
          p = p * 2.04 + vec3(17.1, 31.7, 11.3);
          a *= 0.5;
        }
        return v;
      }

      float ridgeFbm3(vec3 p) {
        float v = 0.0;
        float a = 0.55;
        for (int i = 0; i < 3; i++) {
          float n = 1.0 - abs(noise3(p) * 2.0 - 1.0);
          v += a * n * n;
          p = p * 2.08 + vec3(13.7, 29.3, 7.9);
          a *= 0.48;
        }
        return v;
      }

      float voronoiEdge(vec2 x) {
        vec2 n = floor(x);
        vec2 f = fract(x);
        float md1 = 8.0;
        float md2 = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = vec2(hash21(n + g), hash21(n + g + vec2(37.2, 17.9)));
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < md1) {
              md2 = md1;
              md1 = d;
            } else if (d < md2) {
              md2 = d;
            }
          }
        }
        return sqrt(md2) - sqrt(md1);
      }
    

        void main() {
          float erode = ridgeFbm3(vLocalPos * 1.45 + vec3(0.0, uTime * 1.2, 0.0));
          if (erode < uDissolve) discard;

          vec3 N = normalize(vNormalW) * (gl_FrontFacing ? 1.0 : -1.0);
          vec3 V = normalize(vViewDir);
          vec3 L = normalize(vec3(0.45, 0.85, 0.40));
          float ndotl = dot(N, L);
          float cel = step(-0.08, ndotl) * 0.65 + step(0.40, ndotl) * 0.35;
          float underFire = smoothstep(0.18, -0.52, N.y);
          float rim = smoothstep(0.54, 0.72, pow(max(1.0 - abs(dot(N, V)), 0.0001), 2.0));

          vec3 col = mix(uColorAirShadow * 0.84, uColorAirWhite * 0.88, cel);
          col = mix(col, uColorBright * 0.84, underFire * 0.36);
          col = mix(col, uColorInk * 0.50, rim * 0.76);
          if (!gl_FrontFacing) col *= 0.82;
          col = min(col, vec3(0.88));
          gl_FragColor = vec4(col, 1.0);
        }
      `,toonCloudVert:`
        attribute vec4 aCloudParams; // x: heat(0..1), y: dissolve(0..1), z: seed, w: mode(0=fire/smoke, 1=dust)
        uniform float uTime;
        varying vec3 vNormalW;
        varying vec3 vLocalPos;
        varying vec3 vViewDir;
        varying vec4 vParams;
        
      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      float noise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        vec3 u = f * f * (3.0 - 2.0 * f);
        float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
        float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
        float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
        float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
        float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
        float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
        float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
        float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
        float nx00 = mix(n000, n100, u.x);
        float nx10 = mix(n010, n110, u.x);
        float nx01 = mix(n001, n101, u.x);
        float nx11 = mix(n011, n111, u.x);
        float nxy0 = mix(nx00, nx10, u.y);
        float nxy1 = mix(nx01, nx11, u.y);
        return mix(nxy0, nxy1, u.z);
      }

      float fbm3(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * noise3(p);
          p = p * 2.04 + vec3(17.1, 31.7, 11.3);
          a *= 0.5;
        }
        return v;
      }

      float ridgeFbm3(vec3 p) {
        float v = 0.0;
        float a = 0.55;
        for (int i = 0; i < 3; i++) {
          float n = 1.0 - abs(noise3(p) * 2.0 - 1.0);
          v += a * n * n;
          p = p * 2.08 + vec3(13.7, 29.3, 7.9);
          a *= 0.48;
        }
        return v;
      }

      float voronoiEdge(vec2 x) {
        vec2 n = floor(x);
        vec2 f = fract(x);
        float md1 = 8.0;
        float md2 = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = vec2(hash21(n + g), hash21(n + g + vec2(37.2, 17.9)));
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < md1) {
              md2 = md1;
              md1 = d;
            } else if (d < md2) {
              md2 = d;
            }
          }
        }
        return sqrt(md2) - sqrt(md1);
      }
    

        void main() {
          vParams = aCloudParams;
          float seed = aCloudParams.z;
          // Sharp ridge-noise sculptural churning for hand-drawn jagged anime smoke silhouette
          float n = ridgeFbm3(position * 1.65 + vec3(seed * 1.7, -uTime * 1.35, seed * 0.9));
          vec3 displaced = position + normal * ((n - 0.42) * 0.42);
          vLocalPos = displaced;

          vec4 wp = modelMatrix * instanceMatrix * vec4(displaced, 1.0);
          mat3 instNMat = mat3(modelMatrix) * mat3(instanceMatrix);
          vNormalW = normalize(instNMat * normal);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,toonCloudFrag:`
        uniform float uTime;
        uniform vec3 uColorCore;
        uniform vec3 uColorBright;
        uniform vec3 uColorMid;
        uniform vec3 uColorInk;
        uniform vec3 uColorSmokeMid;
        uniform vec3 uColorSmokeDark;
        uniform vec3 uColorDustLight;
        uniform vec3 uColorDustDark;
        varying vec3 vNormalW;
        varying vec3 vLocalPos;
        varying vec3 vViewDir;
        varying vec4 vParams;
        
      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      float noise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        vec3 u = f * f * (3.0 - 2.0 * f);
        float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
        float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
        float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
        float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
        float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
        float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
        float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
        float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
        float nx00 = mix(n000, n100, u.x);
        float nx10 = mix(n010, n110, u.x);
        float nx01 = mix(n001, n101, u.x);
        float nx11 = mix(n011, n111, u.x);
        float nxy0 = mix(nx00, nx10, u.y);
        float nxy1 = mix(nx01, nx11, u.y);
        return mix(nxy0, nxy1, u.z);
      }

      float fbm3(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * noise3(p);
          p = p * 2.04 + vec3(17.1, 31.7, 11.3);
          a *= 0.5;
        }
        return v;
      }

      float ridgeFbm3(vec3 p) {
        float v = 0.0;
        float a = 0.55;
        for (int i = 0; i < 3; i++) {
          float n = 1.0 - abs(noise3(p) * 2.0 - 1.0);
          v += a * n * n;
          p = p * 2.08 + vec3(13.7, 29.3, 7.9);
          a *= 0.48;
        }
        return v;
      }

      float voronoiEdge(vec2 x) {
        vec2 n = floor(x);
        vec2 f = fract(x);
        float md1 = 8.0;
        float md2 = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = vec2(hash21(n + g), hash21(n + g + vec2(37.2, 17.9)));
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < md1) {
              md2 = md1;
              md1 = d;
            } else if (d < md2) {
              md2 = d;
            }
          }
        }
        return sqrt(md2) - sqrt(md1);
      }
    

        void main() {
          float heat = vParams.x;
          float dissolve = vParams.y;
          float seed = vParams.z;
          float isDust = vParams.w;

          // Sharp alpha-cutout angular dissolve (zero muddy soft fading!)
          float erodeNoise = ridgeFbm3(vLocalPos * 2.05 + vec3(seed * 0.5, -uTime * 0.85, seed * 0.3));
          if (dissolve > 0.01 && erodeNoise < dissolve) discard;

          vec3 N = normalize(vNormalW) * (gl_FrontFacing ? 1.0 : -1.0);
          vec3 V = normalize(vViewDir);
          vec3 L = normalize(vec3(0.50, 0.82, 0.38));

          float ndotl = dot(N, L);
          float celLight = step(-0.14, ndotl) * 0.55 + step(0.36, ndotl) * 0.45;
          float underBounce = smoothstep(0.15, -0.60, N.y);
          float ndotv = abs(dot(N, V));
          float inkRim = smoothstep(0.52, 0.72, pow(max(1.0 - ndotv, 0.0001), 2.0)) * smoothstep(0.35, -0.35, ndotl);

          vec3 col;
          if (isDust > 0.5) {
            col = mix(uColorDustDark * 0.78, uColorDustLight * 0.84, celLight);
            col = mix(col, uColorMid * 0.75, underBounce * heat * 0.45);
          } else {
            vec3 smokeBase = mix(uColorSmokeDark * 0.78, uColorSmokeMid * 0.84, celLight);
            vec3 fireBand = mix(uColorMid * 0.84, uColorBright * 0.88, step(0.45, celLight + underBounce * 0.45));
            fireBand = mix(fireBand, uColorCore * 0.92, step(0.84, heat + celLight * 0.25));
            float fireMask = smoothstep(0.18, 0.78, heat + underBounce * 0.42 * heat);
            col = mix(smokeBase, fireBand, fireMask);
            col = mix(col, uColorBright * 0.86, underBounce * heat * 0.55);
          }

          // Hand-drawn dark ink border on backlit rim
          col = mix(col, uColorInk * 0.45, inkRim * 0.86);
          if (!gl_FrontFacing) col *= 0.78;
          col = min(col, vec3(0.88));
          gl_FragColor = vec4(col, 1.0);
        }
      `,rockInstVert:`
        attribute float aHeat;
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        varying float vHeat;
        void main() {
          vHeat = aHeat;
          vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vNormalW = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,rockInstFrag:`
        uniform vec3 uColorRock;
        uniform vec3 uColorBright;
        uniform vec3 uColorMid;
        uniform vec3 uColorInk;
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        varying float vHeat;

        void main() {
          vec3 N = normalize(vNormalW);
          vec3 V = normalize(vViewDir);
          vec3 L = normalize(vec3(0.50, 0.82, 0.42));
          float ndotl = dot(N, L);
          float cel = step(-0.10, ndotl) * 0.62 + step(0.42, ndotl) * 0.38;
          float underGlow = smoothstep(0.18, -0.58, N.y) * vHeat;
          float rim = smoothstep(0.60, 0.80, pow(max(1.0 - max(dot(N, V), 0.0), 0.0001), 2.1));

          vec3 col = mix(uColorRock * 0.36, uColorRock * 0.88, cel);
          col = mix(col, uColorMid * 0.88, step(0.18, underGlow));
          col = mix(col, uColorBright * 0.94, step(0.54, underGlow));
          col = mix(col, uColorInk * 0.48, rim * 0.80);
          gl_FragColor = vec4(col, 1.0);
        }
      `,starSpikeVert:`
        attribute float aFlash;
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        varying float vFlash;
        void main() {
          vFlash = aFlash;
          vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vNormalW = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,starSpikeFrag:`
        uniform vec3 uColorCore;
        uniform vec3 uColorBright;
        uniform vec3 uColorMid;
        uniform vec3 uColorInk;
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        varying float vFlash;

        void main() {
          vec3 N = normalize(vNormalW);
          vec3 V = normalize(vViewDir);
          float ndotv = max(dot(N, V), 0.0);
          float rim = smoothstep(0.55, 0.80, pow(max(1.0 - ndotv, 0.0001), 2.0));

          vec3 col = mix(uColorMid * 0.88, uColorBright * 0.95, step(0.28, ndotv));
          col = mix(col, uColorCore * (0.98 + vFlash * 0.10), step(0.52, ndotv + vFlash * 0.25));
          col = mix(col, uColorInk * 0.55, rim * 0.72);
          gl_FragColor = vec4(col, 1.0);
        }
      `,craterVert:`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,craterFrag:`
        uniform sampler2D uCraterMap;
        uniform float uTime;
        uniform float uHeat;
        uniform float uAppear;
        uniform float uDissolve;
        uniform vec3 uColorCore;
        uniform vec3 uColorBright;
        uniform vec3 uColorMid;
        uniform vec3 uColorRock;
        uniform vec3 uColorInk;
        varying vec2 vUv;
        
      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      float noise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        vec3 u = f * f * (3.0 - 2.0 * f);
        float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
        float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
        float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
        float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
        float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
        float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
        float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
        float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
        float nx00 = mix(n000, n100, u.x);
        float nx10 = mix(n010, n110, u.x);
        float nx01 = mix(n001, n101, u.x);
        float nx11 = mix(n011, n111, u.x);
        float nxy0 = mix(nx00, nx10, u.y);
        float nxy1 = mix(nx01, nx11, u.y);
        return mix(nxy0, nxy1, u.z);
      }

      float fbm3(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * noise3(p);
          p = p * 2.04 + vec3(17.1, 31.7, 11.3);
          a *= 0.5;
        }
        return v;
      }

      float ridgeFbm3(vec3 p) {
        float v = 0.0;
        float a = 0.55;
        for (int i = 0; i < 3; i++) {
          float n = 1.0 - abs(noise3(p) * 2.0 - 1.0);
          v += a * n * n;
          p = p * 2.08 + vec3(13.7, 29.3, 7.9);
          a *= 0.48;
        }
        return v;
      }

      float voronoiEdge(vec2 x) {
        vec2 n = floor(x);
        vec2 f = fract(x);
        float md1 = 8.0;
        float md2 = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = vec2(hash21(n + g), hash21(n + g + vec2(37.2, 17.9)));
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < md1) {
              md2 = md1;
              md1 = d;
            } else if (d < md2) {
              md2 = d;
            }
          }
        }
        return sqrt(md2) - sqrt(md1);
      }
    

        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r = length(p);
          if (r > 0.99) discard;

          vec3 data = texture2D(uCraterMap, vUv).rgb;
          float crackHeat = data.r;
          float rockTex   = data.g;
          float scorch    = data.b;

          // Radial fracture burst-in on impact
          float appearEdge = uAppear * 1.12;
          if (r > appearEdge) discard;

          float radialMask = smoothstep(0.99, 0.84, r);
          float baseCoverage = scorch * 0.82 + crackHeat * 1.15;
          if (baseCoverage < 0.07) discard;

          // Procedural + texture erosion field for organic texture-driven dissolve (NO plain alpha fade!)
          float nLow  = noise2(vUv * 11.0 + vec2(1.7, 3.1));
          float nHigh = noise2(vUv * 28.0 - vec2(4.3, 2.2));
          float dissolveNoise = nLow * 0.52 + nHigh * 0.28 + rockTex * 0.20;
          float radialStay = (1.0 - r) * 0.36;
          float crackStay = smoothstep(0.18, 0.72, crackHeat) * 0.20;
          float dissolveField = clamp(dissolveNoise * 0.62 + radialStay + crackStay, 0.0, 1.0);

          float cutDelta = dissolveField - uDissolve * 1.08;
          if (uDissolve > 0.001 && cutDelta < 0.0) discard;

          // Hairline lava cracks break apart along high-frequency texture noise as they dissolve
          float crackErode = smoothstep(uDissolve * 0.92, uDissolve * 0.92 + 0.14, nHigh * 0.55 + nLow * 0.25 + (1.0 - r) * 0.35);
          float breathe = 0.86 + 0.14 * sin(uTime * 5.0 - r * 9.0 + rockTex * 4.5);
          float lava = clamp(crackHeat * (0.24 + uHeat * 1.08) * breathe * crackErode, 0.0, 1.25);

          vec3 col = mix(uColorRock * 0.32, uColorRock * 0.76, step(0.46, rockTex));
          col = mix(col, uColorMid * 0.86, step(0.22, lava));
          col = mix(col, uColorBright * 0.92, step(0.48, lava));
          col = mix(col, uColorCore * 1.04, step(0.84, lava));

          // Crisp ash/ember cel frontier right along the receding texture dissolve edge
          if (uDissolve > 0.001) {
            float rimMask = smoothstep(0.065, 0.0, cutDelta);
            vec3 rimCol = mix(uColorInk * 0.55, uColorBright * 0.88, smoothstep(0.15, 0.55, crackHeat + uHeat * 0.35));
            col = mix(col, rimCol, rimMask * 0.85);
          }

          float edgeSoft = smoothstep(0.0, 0.025, cutDelta + (1.0 - step(0.001, uDissolve)));
          float alpha = smoothstep(0.06, 0.22, baseCoverage) * radialMask * edgeSoft;
          if (alpha < 0.02) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,heatHazeVert:`
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec3 pos = position;
          float wave = sin(uv.y * 14.0 - uTime * 6.5 + uv.x * 12.5663706) * 0.18 * uv.y;
          pos.x += wave;
          pos.z += cos(uv.y * 11.0 - uTime * 5.2 + uv.x * 6.2831853) * 0.16 * uv.y;
          vec4 wp = modelMatrix * vec4(pos, 1.0);
          vNormalW = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,heatHazeFrag:`
        uniform float uTime;
        uniform float uIntensity;
        uniform vec3 uColorHeat;
        uniform vec3 uColorCore;
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        
      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      float noise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        vec3 u = f * f * (3.0 - 2.0 * f);
        float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
        float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
        float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
        float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
        float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
        float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
        float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
        float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
        float nx00 = mix(n000, n100, u.x);
        float nx10 = mix(n010, n110, u.x);
        float nx01 = mix(n001, n101, u.x);
        float nx11 = mix(n011, n111, u.x);
        float nxy0 = mix(nx00, nx10, u.y);
        float nxy1 = mix(nx01, nx11, u.y);
        return mix(nxy0, nxy1, u.z);
      }

      float fbm3(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * noise3(p);
          p = p * 2.04 + vec3(17.1, 31.7, 11.3);
          a *= 0.5;
        }
        return v;
      }

      float ridgeFbm3(vec3 p) {
        float v = 0.0;
        float a = 0.55;
        for (int i = 0; i < 3; i++) {
          float n = 1.0 - abs(noise3(p) * 2.0 - 1.0);
          v += a * n * n;
          p = p * 2.08 + vec3(13.7, 29.3, 7.9);
          a *= 0.48;
        }
        return v;
      }

      float voronoiEdge(vec2 x) {
        vec2 n = floor(x);
        vec2 f = fract(x);
        float md1 = 8.0;
        float md2 = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = vec2(hash21(n + g), hash21(n + g + vec2(37.2, 17.9)));
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < md1) {
              md2 = md1;
              md1 = d;
            } else if (d < md2) {
              md2 = d;
            }
          }
        }
        return sqrt(md2) - sqrt(md1);
      }
    

        void main() {
          float ripple = sin(vUv.y * 22.0 - uTime * 9.5 + noise2(vec2(vUv.x * 8.0, vUv.y * 4.0 - uTime * 2.0)) * 4.5);
          float band = smoothstep(0.45, 0.92, ripple);
          float vFade = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
          float grazing = smoothstep(0.05, 0.55, max(dot(normalize(vNormalW), normalize(vViewDir)), 0.0));
          float alpha = band * vFade * grazing * uIntensity * 0.30;
          if (alpha < 0.015) discard;
          vec3 col = mix(uColorHeat, uColorCore * 0.92, band * 0.45);
          gl_FragColor = vec4(col, alpha);
        }
      `,accentStreakVert:`
        attribute float aAlpha;
        attribute vec3 aColor;
        varying float vAlpha;
        varying vec3 vColor;
        void main() {
          vAlpha = aAlpha;
          vColor = aColor;
          vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,accentStreakFrag:`
        varying float vAlpha;
        varying vec3 vColor;
        void main() {
          if (vAlpha < 0.01) discard;
          gl_FragColor = vec4(vColor * vAlpha, vAlpha);
        }
      `};var j=class{constructor(e,n={}){this.scene=e,this.root=new t.Group,this.root.name=`MeteorStrikeVFX_Root`,this.duration=l.duration,this.impactTime=l.impactTime,this.time=0,this.playing=!0,this.loop=!0,this.speed=1,this.startPos=n.startPos?n.startPos.clone():new t.Vector3(-15,34,-11),this.targetPos=n.targetPos?n.targetPos.clone():new t.Vector3(0,0,0),this.flightDir=new t.Vector3().subVectors(this.targetPos,this.startPos).normalize(),this._mat4=new t.Matrix4,this._pos=new t.Vector3,this._quat=new t.Quaternion,this._scale=new t.Vector3,this._euler=new t.Euler,this._up=new t.Vector3(0,1,0),this._dir=new t.Vector3,this._zeroMat=new t.Matrix4().makeScale(0,0,0),this._geometries=[],this._materials=[],this._textures=p(),this.uColors={core:{value:new t.Color(0xfff4c4)},bright:{value:new t.Color(0xff9a2e)},mid:{value:new t.Color(0xe63b22)},ink:{value:new t.Color(2626342)},rock:{value:new t.Color(3813947)},smokeMid:{value:new t.Color(5982814)},smokeDark:{value:new t.Color(2497836)},dustLight:{value:new t.Color(0xb69c84)},dustDark:{value:new t.Color(5390906)},airWhite:{value:new t.Color(0xf4f7ff)},airShadow:{value:new t.Color(8952251)},heatHaze:{value:new t.Color(0xffb45c)}},this.envDarkness=0;try{this._buildStage1Targeting(),this._buildStage2Meteor(),this._buildStage3ExplosionMeshes(),this._buildStage5CraterAndHeat(),this._buildInstancedSystems(),this.seek(0),this.scene.add(this.root)}catch(e){throw this.dispose(),e}}_trackGeo(e){return this._geometries.push(e),e}_trackMat(e){return this._materials.push(e),e}_buildStage1Targeting(){let e=this._textures.rune,n=this._trackGeo(new t.CircleGeometry(10.8,72));n.rotateX(-Math.PI/2),this.runeOuterMat=this._trackMat(new t.ShaderMaterial({vertexShader:A.runeVert,fragmentShader:A.runeFrag,uniforms:{uMap:{value:e},uTime:{value:0},uOpacity:{value:0},uPulse:{value:0},uColorBright:this.uColors.bright,uColorMid:this.uColors.mid,uColorCore:this.uColors.core},transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.FrontSide})),this.runeOuterMesh=new t.Mesh(n,this.runeOuterMat),this.runeOuterMesh.position.y=.045,this.runeOuterMesh.renderOrder=2,this.root.add(this.runeOuterMesh);let r=this._trackGeo(new t.CircleGeometry(6.2,64));r.rotateX(-Math.PI/2),this.runeInnerMat=this._trackMat(this.runeOuterMat.clone()),this.runeInnerMat.uniforms={uMap:{value:e},uTime:{value:0},uOpacity:{value:0},uPulse:{value:0},uColorBright:this.uColors.bright,uColorMid:this.uColors.mid,uColorCore:this.uColors.core},this.runeInnerMesh=new t.Mesh(r,this.runeInnerMat),this.runeInnerMesh.position.y=.06,this.runeInnerMesh.renderOrder=3,this.root.add(this.runeInnerMesh)}_buildStage2Meteor(){this.meteorGroup=new t.Group,this.root.add(this.meteorGroup);let e=this._trackGeo(b(2.15));this.meteorMat=this._trackMat(new t.ShaderMaterial({vertexShader:A.meteorVert,fragmentShader:A.meteorFrag,uniforms:{uTime:{value:0},uFlightDir:{value:this.flightDir.clone()},uColorCore:this.uColors.core,uColorBright:this.uColors.bright,uColorMid:this.uColors.mid,uColorRock:this.uColors.rock,uColorInk:this.uColors.ink},side:t.FrontSide})),this.meteorCoreMesh=new t.Mesh(e,this.meteorMat),this.meteorGroup.add(this.meteorCoreMesh),this.meteorOutlineMat=this._trackMat(new t.ShaderMaterial({vertexShader:A.meteorOutlineVert,fragmentShader:A.meteorOutlineFrag,uniforms:{uOutlineWidth:{value:.085},uFlightDir:{value:this.flightDir.clone()},uColorInk:this.uColors.ink,uColorMid:this.uColors.mid},side:t.BackSide,depthWrite:!0})),this.meteorOutlineMesh=new t.Mesh(e,this.meteorOutlineMat),this.meteorCoreMesh.add(this.meteorOutlineMesh),this.meteorAeroGroup=new t.Group,this.meteorAeroGroup.quaternion.setFromUnitVectors(this._up,this.flightDir),this.meteorGroup.add(this.meteorAeroGroup);let n=this._trackGeo(x());this.bowShockMat=this._trackMat(new t.ShaderMaterial({vertexShader:A.bowShockVert,fragmentShader:A.bowShockFrag,uniforms:{uTime:{value:0},uColorCore:this.uColors.core,uColorBright:this.uColors.bright,uColorMid:this.uColors.mid,uColorInk:this.uColors.ink},transparent:!1,depthWrite:!0,blending:t.NormalBlending,side:t.DoubleSide})),this.bowShockMesh=new t.Mesh(n,this.bowShockMat),this.meteorAeroGroup.add(this.bowShockMesh);let r=this._trackGeo(w(2.25,14.2));this.machConeMat=this._trackMat(new t.ShaderMaterial({vertexShader:A.machConeVert,fragmentShader:A.machConeFrag,uniforms:{uTime:{value:0},uColorCore:this.uColors.core,uColorBright:this.uColors.bright,uColorMid:this.uColors.mid,uColorInk:this.uColors.ink},transparent:!1,depthWrite:!0,blending:t.NormalBlending,side:t.DoubleSide})),this.machConeMesh=new t.Mesh(r,this.machConeMat),this.meteorAeroGroup.add(this.machConeMesh);let i=this._trackGeo(T(2.45,15.8));this.fireRibbonMat=this._trackMat(new t.ShaderMaterial({vertexShader:A.fireRibbonVert,fragmentShader:A.fireRibbonFrag,uniforms:{uTime:{value:0},uColorCore:this.uColors.core,uColorBright:this.uColors.bright,uColorMid:this.uColors.mid,uColorInk:this.uColors.ink},transparent:!1,depthWrite:!0,blending:t.NormalBlending,side:t.DoubleSide})),this.fireRibbonMesh=new t.Mesh(i,this.fireRibbonMat),this.meteorAeroGroup.add(this.fireRibbonMesh),this.meteorShardCount=7;let a=this._trackGeo(S(.36,1,888,.36)),o=new Float32Array(this.meteorShardCount);o.fill(.9),a.setAttribute(`aHeat`,new t.InstancedBufferAttribute(o,1)),this.meteorShardMat=this._trackMat(new t.ShaderMaterial({vertexShader:A.rockInstVert,fragmentShader:A.rockInstFrag,uniforms:{uColorRock:this.uColors.rock,uColorBright:this.uColors.bright,uColorMid:this.uColors.mid,uColorInk:this.uColors.ink},side:t.FrontSide})),this.meteorShardsInstanced=new t.InstancedMesh(a,this.meteorShardMat,this.meteorShardCount),this.meteorShardsInstanced.frustumCulled=!1,this.meteorAeroGroup.add(this.meteorShardsInstanced);let s=h(60123);this.meteorShardSeeds=[];for(let e=0;e<this.meteorShardCount;e++)this.meteorShardSeeds.push({ang:e/this.meteorShardCount*Math.PI*2+(s()-.5)*.4,rad:2.35+s()*1.45,yOff:-1.45-s()*4.8,scale:.55+s()*.85,orbitSpeed:(s()>.5?1:-1)*(1.8+s()*2.4),spinX:(s()-.5)*8,spinY:(s()-.5)*8,spinZ:(s()-.5)*8})}_buildStage3ExplosionMeshes(){this.blastGroup=new t.Group,this.root.add(this.blastGroup);let e=this._trackGeo(new t.SphereGeometry(1,36,22,0,Math.PI*2,0,Math.PI*.54));this.plasmaDomeMat=this._trackMat(new t.ShaderMaterial({vertexShader:A.plasmaDomeVert,fragmentShader:A.plasmaDomeFrag,uniforms:{uTime:{value:0},uDissolve:{value:0},uPeak:{value:1},uColorCore:this.uColors.core,uColorBright:this.uColors.bright,uColorMid:this.uColors.mid,uColorInk:this.uColors.ink},transparent:!1,depthWrite:!0,blending:t.NormalBlending,side:t.DoubleSide})),this.plasmaDomeMesh=new t.Mesh(e,this.plasmaDomeMat),this.plasmaDomeMesh.renderOrder=6,this.blastGroup.add(this.plasmaDomeMesh);let n=this._trackGeo(new t.CylinderGeometry(2.7,1.45,34,32,10,!0));n.translate(0,17,0),this.skyPillarMat=this._trackMat(new t.ShaderMaterial({vertexShader:A.skyPillarVert,fragmentShader:A.skyPillarFrag,uniforms:{uTime:{value:0},uDissolve:{value:0},uColorCore:this.uColors.core,uColorBright:this.uColors.bright,uColorMid:this.uColors.mid,uColorInk:this.uColors.ink},transparent:!1,depthWrite:!0,blending:t.NormalBlending,side:t.DoubleSide})),this.skyPillarMesh=new t.Mesh(n,this.skyPillarMat),this.skyPillarMesh.renderOrder=5,this.blastGroup.add(this.skyPillarMesh);let r=this._trackGeo(new t.CircleGeometry(21,96));r.rotateX(-Math.PI/2),this.shockOuterMat=this._trackMat(new t.ShaderMaterial({vertexShader:A.shockwaveVert,fragmentShader:A.shockwaveFrag,uniforms:{uTime:{value:0},uProgress:{value:0},uThickness:{value:.11},uOpacity:{value:0},uColorA:this.uColors.core,uColorB:this.uColors.bright,uColorInk:this.uColors.ink},transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.FrontSide})),this.shockOuterMesh=new t.Mesh(r,this.shockOuterMat),this.shockOuterMesh.position.y=.075,this.shockOuterMesh.renderOrder=4,this.blastGroup.add(this.shockOuterMesh);let i=this._trackGeo(new t.CircleGeometry(14.5,80));i.rotateX(-Math.PI/2),this.shockInnerMat=this._trackMat(new t.ShaderMaterial({vertexShader:A.shockwaveVert,fragmentShader:A.shockwaveFrag,uniforms:{uTime:{value:0},uProgress:{value:0},uThickness:{value:.07},uOpacity:{value:0},uColorA:this.uColors.core,uColorB:this.uColors.mid,uColorInk:this.uColors.ink},transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.FrontSide})),this.shockInnerMesh=new t.Mesh(i,this.shockInnerMat),this.shockInnerMesh.position.y=.095,this.shockInnerMesh.renderOrder=5,this.blastGroup.add(this.shockInnerMesh);let a=this._trackGeo(new t.TorusGeometry(1,.14,16,64));a.rotateX(Math.PI/2),this.machCollarMat=this._trackMat(new t.ShaderMaterial({vertexShader:A.machCollarVert,fragmentShader:A.machCollarFrag,uniforms:{uTime:{value:0},uDissolve:{value:0},uColorAirWhite:this.uColors.airWhite,uColorAirShadow:this.uColors.airShadow,uColorBright:this.uColors.bright,uColorInk:this.uColors.ink},transparent:!1,depthWrite:!0,blending:t.NormalBlending,side:t.DoubleSide})),this.machCollarMesh=new t.Mesh(a,this.machCollarMat),this.machCollarMesh.position.y=.16,this.machCollarMesh.renderOrder=6,this.blastGroup.add(this.machCollarMesh)}_buildStage5CraterAndHeat(){let e=this._textures.crater,n=this._trackGeo(new t.CircleGeometry(12.8,96));n.rotateX(-Math.PI/2),this.craterMat=this._trackMat(new t.ShaderMaterial({vertexShader:A.craterVert,fragmentShader:A.craterFrag,uniforms:{uCraterMap:{value:e},uTime:{value:0},uHeat:{value:1},uAppear:{value:1},uDissolve:{value:0},uColorCore:this.uColors.core,uColorBright:this.uColors.bright,uColorMid:this.uColors.mid,uColorRock:this.uColors.rock,uColorInk:this.uColors.ink},transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.FrontSide})),this.craterMesh=new t.Mesh(n,this.craterMat),this.craterMesh.position.y=.025,this.craterMesh.renderOrder=1,this.root.add(this.craterMesh);let r=this._trackGeo(k());this.heatHazeMat=this._trackMat(new t.ShaderMaterial({vertexShader:A.heatHazeVert,fragmentShader:A.heatHazeFrag,uniforms:{uTime:{value:0},uIntensity:{value:0},uColorHeat:this.uColors.heatHaze,uColorCore:this.uColors.core},transparent:!0,depthWrite:!1,blending:t.NormalBlending,side:t.FrontSide})),this.heatHazeMesh=new t.Mesh(r,this.heatHazeMat),this.heatHazeMesh.renderOrder=7,this.root.add(this.heatHazeMesh)}_buildInstancedSystems(){let e=h(772026);this.cloudCount=192;let n=this._trackGeo(C(1,3,314,.14));this.cloudParamsArray=new Float32Array(this.cloudCount*4),this.cloudParamsAttr=new t.InstancedBufferAttribute(this.cloudParamsArray,4),n.setAttribute(`aCloudParams`,this.cloudParamsAttr),this.toonCloudMat=this._trackMat(new t.ShaderMaterial({vertexShader:A.toonCloudVert,fragmentShader:A.toonCloudFrag,uniforms:{uTime:{value:0},uColorCore:this.uColors.core,uColorBright:this.uColors.bright,uColorMid:this.uColors.mid,uColorInk:this.uColors.ink,uColorSmokeMid:this.uColors.smokeMid,uColorSmokeDark:this.uColors.smokeDark,uColorDustLight:this.uColors.dustLight,uColorDustDark:this.uColors.dustDark},transparent:!1,depthWrite:!0,blending:t.NormalBlending,side:t.DoubleSide})),this.cloudInstanced=new t.InstancedMesh(n,this.toonCloudMat,this.cloudCount),this.cloudInstanced.frustumCulled=!1,this.root.add(this.cloudInstanced),this.trailSeeds=[];for(let t=0;t<30;t++)this.trailSeeds.push({u:t/30,ang:e()*Math.PI*2,radial:.4+e()*1.4,baseScale:.75+e()*1.15,seed:e()*20,rotSpeed:(e()-.5)*3.5});this.ringSmokeSeeds=[];for(let t=0;t<46;t++){let n=t/46*Math.PI*2+(e()-.5)*.14;this.ringSmokeSeeds.push({ang:n,speed:8.5+e()*6.5,baseScale:1.45+e()*1.65,lift:.8+e()*2.4,delay:e()*.1,seed:e()*30})}this.mushroomSeeds=[];for(let t=0;t<52;t++){let n=t>=18;this.mushroomSeeds.push({isCap:n,ang:e()*Math.PI*2,capRadius:n?1.8+e()*5.8:.5+e()*1.8,heightTarget:n?9.5+e()*6.2:1.5+t/18*9,baseScale:n?1.9+e()*2.1:1.35+e()*1.1,delay:n?.04+e()*.18:e()*.14,seed:e()*40})}this.residualSmokeSeeds=[];for(let t=0;t<28;t++){let t=e()*Math.PI*2,n=1+e()*8.2;this.residualSmokeSeeds.push({x:Math.cos(t)*n,z:Math.sin(t)*n,phase:e(),speed:1.2+e()*1.4,driftX:(e()-.5)*1.4,driftZ:(e()-.5)*1.4,baseScale:.75+e()*1.05,seed:e()*50})}this.slabCount=28;let r=this._trackGeo(D());this.slabHeatArray=new Float32Array(this.slabCount),this.slabHeatAttr=new t.InstancedBufferAttribute(this.slabHeatArray,1),r.setAttribute(`aHeat`,this.slabHeatAttr),this.rockInstMat=this._trackMat(new t.ShaderMaterial({vertexShader:A.rockInstVert,fragmentShader:A.rockInstFrag,uniforms:{uColorRock:this.uColors.rock,uColorBright:this.uColors.bright,uColorMid:this.uColors.mid,uColorInk:this.uColors.ink},side:t.FrontSide})),this.slabInstanced=new t.InstancedMesh(r,this.rockInstMat,this.slabCount),this.slabInstanced.frustumCulled=!1,this.root.add(this.slabInstanced),this.slabSeeds=[];for(let t=0;t<this.slabCount;t++){let n=t/this.slabCount*Math.PI*2+(e()-.5)*.14;this.slabSeeds.push({ang:n,radius:7.4+e()*2.5,sx:.9+e()*.9,sy:.85+e()*1.15,sz:.8+e()*.8,tilt:.42+e()*.42,delay:e()*.09})}let i=this.impactTime+Math.min(...this.slabSeeds.map(e=>e.delay));this.rotationSwitchTime=(Math.floor(i*60)+2)/60,this.debrisCount=36;let a=this._trackGeo(S(.45,1,555,.34));this.debrisHeatArray=new Float32Array(this.debrisCount),this.debrisHeatAttr=new t.InstancedBufferAttribute(this.debrisHeatArray,1),a.setAttribute(`aHeat`,this.debrisHeatAttr),this.debrisInstanced=new t.InstancedMesh(a,this.rockInstMat,this.debrisCount),this.debrisInstanced.frustumCulled=!1,this.root.add(this.debrisInstanced),this.debrisSeeds=[];for(let t=0;t<this.debrisCount;t++){let t=e()*Math.PI*2,n=6.5+e()*11.5,r=12+e()*12.5,i=24.5,a=2*r/i;this.debrisSeeds.push({ang:t,r0:1+e()*2.8,rSpeed:n,vY:r,g:i,tLand:a,delay:e()*.08,scale:.45+e()*1.1,spinX:(e()-.5)*14,spinY:(e()-.5)*14,spinZ:(e()-.5)*14,dustScale:.85+e()*.85,seed:e()*80})}this.starCount=18;let o=this._trackGeo(E());this.starFlashArray=new Float32Array(this.starCount),this.starFlashAttr=new t.InstancedBufferAttribute(this.starFlashArray,1),o.setAttribute(`aFlash`,this.starFlashAttr),this.starSpikeMat=this._trackMat(new t.ShaderMaterial({vertexShader:A.starSpikeVert,fragmentShader:A.starSpikeFrag,uniforms:{uColorCore:this.uColors.core,uColorBright:this.uColors.bright,uColorMid:this.uColors.mid,uColorInk:this.uColors.ink},side:t.FrontSide})),this.starInstanced=new t.InstancedMesh(o,this.starSpikeMat,this.starCount),this.starInstanced.frustumCulled=!1,this.root.add(this.starInstanced),this.starSeeds=[];for(let t=0;t<this.starCount;t++){let n=t/this.starCount*Math.PI*2+(e()-.5)*.25;this.starSeeds.push({ang:n,rStart:2+e()*3.5,rEnd:7.5+e()*9.5,yStart:1+e()*3,yEnd:3.5+e()*9.5,delay:e()*.14,life:.26+e()*.22,scale:.75+e()*1.25,rotZ:(e()-.5)*.8})}this.spikeCount=24;let s=this._trackGeo(O());this.spikeFlashArray=new Float32Array(this.spikeCount),this.spikeFlashAttr=new t.InstancedBufferAttribute(this.spikeFlashArray,1),s.setAttribute(`aFlash`,this.spikeFlashAttr),this.spikeInstanced=new t.InstancedMesh(s,this.starSpikeMat,this.spikeCount),this.spikeInstanced.frustumCulled=!1,this.root.add(this.spikeInstanced),this.spikeSeeds=[];for(let n=0;n<this.spikeCount;n++){let r=n/this.spikeCount*Math.PI*2+(e()-.5)*.2,i=.22+e()*.92,a=new t.Vector3(Math.cos(r)*Math.cos(i),Math.sin(i),Math.sin(r)*Math.cos(i)).normalize();this.spikeSeeds.push({dir:a,maxLen:2.2+e()*2.4,width:.65+e()*.85,delay:e()*.07,life:.34+e()*.2})}this.accentCount=178;let c=this._trackGeo(new t.BoxGeometry(.08,1,.08));this.accentAlphaArray=new Float32Array(this.accentCount),this.accentColorArray=new Float32Array(this.accentCount*3),this.accentAlphaAttr=new t.InstancedBufferAttribute(this.accentAlphaArray,1),this.accentColorAttr=new t.InstancedBufferAttribute(this.accentColorArray,3),c.setAttribute(`aAlpha`,this.accentAlphaAttr),c.setAttribute(`aColor`,this.accentColorAttr),this.accentMat=this._trackMat(new t.ShaderMaterial({vertexShader:A.accentStreakVert,fragmentShader:A.accentStreakFrag,transparent:!0,depthWrite:!1,blending:t.AdditiveBlending,side:t.FrontSide})),this.accentInstanced=new t.InstancedMesh(c,this.accentMat,this.accentCount),this.accentInstanced.frustumCulled=!1,this.root.add(this.accentInstanced),this.suctionSeeds=[];for(let n=0;n<48;n++){let n=e()*Math.PI*2,r=.05+e()*.65;this.suctionSeeds.push({dir:new t.Vector3(Math.cos(n)*Math.cos(r),Math.sin(r),Math.sin(n)*Math.cos(r)).normalize(),dist:9+e()*9,phase:e(),len:1.4+e()*2.2})}this.speedLineSeeds=[];for(let t=0;t<40;t++)this.speedLineSeeds.push({ang:e()*Math.PI*2,rad:1.4+e()*3.4,offset:(e()-.5)*14,len:2.2+e()*4,speed:1.2+e()*.8});this.emberSeeds=[];for(let t=0;t<90;t++){let t=e()*Math.PI*2;this.emberSeeds.push({ang:t,r0:.6+e()*8.8,riseSpeed:2+e()*4.2,swirl:(e()-.5)*2.6,phase:e(),size:.14+e()*.24,isHot:e()>.35})}}play(){this.playing=!0}pause(){this.playing=!1}replay(){this.time=0,this.playing=!0,this._evaluate()}seek(e){this.time=Math.max(0,Math.min(this.duration,e)),this._evaluate()}update(e){this.playing&&(this.time+=e*this.speed,this.time>=this.duration&&(this.loop?this.time%=this.duration:(this.time=this.duration,this.playing=!1))),this._evaluate()}getStageInfo(){let e=this.time;return e<.85?{id:1,label:`① 預告鎖定與高空墜落`}:e<1?{id:2,label:`② 撞擊前內吸蓄力`}:e<1.45?{id:3,label:`③ 瞬間引爆與碎岩沖天`}:e<2.85?{id:4,label:`④ 3D 塑形蕈狀雲煙`}:e<3.55?{id:5,label:`⑤ 細裂焦坑與熱浪餘燼`}:{id:6,label:`⑥ 火山裂紋紋理消散`}}_setCloudInstance(e,t,n,r,i,a,o,s,c,l,u,d,f,p){this._pos.set(t,n,r),this._euler.set(i,a,o),this._quat.setFromEuler(this._euler),this._scale.set(s,c,l),this._mat4.compose(this._pos,this._quat,this._scale),this.cloudInstanced.setMatrixAt(e,this._mat4);let m=e*4;this.cloudParamsArray[m]=u,this.cloudParamsArray[m+1]=d,this.cloudParamsArray[m+2]=f,this.cloudParamsArray[m+3]=p}_hideCloudInstance(e){this.cloudInstanced.setMatrixAt(e,this._zeroMat),this.cloudParamsArray[e*4+1]=1}_setAccentInstance(e,t,n,r,i,a,o,s,c){if(a<=.01){this.accentInstanced.setMatrixAt(e,this._zeroMat),this.accentAlphaArray[e]=0;return}this._quat.setFromUnitVectors(this._up,n),this._scale.set(r,i,r),this._mat4.compose(t,this._quat,this._scale),this.accentInstanced.setMatrixAt(e,this._mat4),this.accentAlphaArray[e]=a;let l=e*3;this.accentColorArray[l]=o,this.accentColorArray[l+1]=s,this.accentColorArray[l+2]=c}_evaluate(){let e=this.time,t=this.impactTime,n=e-t;if(this._euler.order=e>=this.rotationSwitchTime?`YXZ`:`XYZ`,e>=.8&&e<t){let t=(e-.8)/.2;this.envDarkness=t**1.8*.56}else this.envDarkness=n>=0&&n<.35?(1-n/.35)*.42:0;let r=e<1.08;if(this.runeOuterMesh.visible=r,this.runeInnerMesh.visible=r,r){let t=Math.min(1,e/.22),n=e>.84?Math.min(1,(e-.84)/.16):0,r=1-n*.76,i=e>1?Math.max(0,1-(e-1)/.08):1,a=(.45+.55*(1-(1-t)**3))*r,o=(.35+.65*t)*(1-n*.82);this.runeOuterMesh.scale.setScalar(Math.max(.001,a)),this.runeOuterMesh.rotation.y=e*(.9+n*4.5),this.runeOuterMat.uniforms.uTime.value=e,this.runeOuterMat.uniforms.uOpacity.value=t*i*.92,this.runeOuterMat.uniforms.uPulse.value=n,this.runeInnerMesh.scale.setScalar(Math.max(.001,o)),this.runeInnerMesh.rotation.y=-e*(1.6+n*6),this.runeInnerMat.uniforms.uTime.value=e,this.runeInnerMat.uniforms.uOpacity.value=t*i*.96,this.runeInnerMat.uniforms.uPulse.value=n}let i=e<1.015;if(this.meteorGroup.visible=i,i){let n=Math.min(1,e/t)**2.05;this.meteorGroup.position.lerpVectors(this.startPos,this.targetPos,n);let r=Math.min(1,e/.14);this.meteorGroup.scale.setScalar(Math.max(.001,r)),this.meteorCoreMesh.rotation.set(e*1.85,e*2.45,e*1.35),this.meteorMat.uniforms.uTime.value=e,this.bowShockMat.uniforms.uTime.value=e,this.bowShockMesh.rotation.y=-e*3.8;let i=1+Math.sin(e*42)*.025;this.bowShockMesh.scale.set(i,1,i),this.machConeMat.uniforms.uTime.value=e,this.machConeMesh.rotation.y=e*2.6,this.fireRibbonMat.uniforms.uTime.value=e,this.fireRibbonMesh.rotation.y=-e*7.2;for(let t=0;t<this.meteorShardCount;t++){let n=this.meteorShardSeeds[t],r=n.ang+e*n.orbitSpeed,i=Math.sin(e*7+t*1.7)*.35;this._pos.set(Math.cos(r)*n.rad,n.yOff+i,Math.sin(r)*n.rad),this._euler.set(e*n.spinX,e*n.spinY,e*n.spinZ),this._quat.setFromEuler(this._euler),this._scale.setScalar(n.scale),this._mat4.compose(this._pos,this._quat,this._scale),this.meteorShardsInstanced.setMatrixAt(t,this._mat4)}this.meteorShardsInstanced.instanceMatrix.needsUpdate=!0}if(this.blastGroup.visible=n>=0&&n<1.55,this.blastGroup.visible){let t=n/.68;if(this.plasmaDomeMesh.visible=t<1,this.plasmaDomeMesh.visible){let n=1-(1-Math.min(1,t*1.45))**3,r=1.6+n*8.6,i=(1.4+n*6.8)*(1-Math.max(0,t-.55)*.35);this.plasmaDomeMesh.scale.set(r,i,r),this.plasmaDomeMat.uniforms.uTime.value=e,this.plasmaDomeMat.uniforms.uDissolve.value=Math.max(0,(t-.25)/.75),this.plasmaDomeMat.uniforms.uPeak.value=Math.max(0,1-t*2.2)}let r=n/.56;if(this.skyPillarMesh.visible=r<1,this.skyPillarMesh.visible){let t=Math.sin(Math.min(1,r)*Math.PI*.55)*1.65*(1-r*.45),i=.35+Math.min(1,r*3.2)*.95;this.skyPillarMesh.scale.set(Math.max(.05,t),i,Math.max(.05,t)),this.skyPillarMesh.rotation.y=n*3.2,this.skyPillarMat.uniforms.uTime.value=e,this.skyPillarMat.uniforms.uDissolve.value=Math.max(0,(r-.2)/.8)}let i=n/.78;if(this.shockOuterMesh.visible=i<1,this.shockOuterMesh.visible){let t=1-(1-i)**3;this.shockOuterMat.uniforms.uTime.value=e,this.shockOuterMat.uniforms.uProgress.value=t,this.shockOuterMat.uniforms.uOpacity.value=(1-i)**1.35*.92}let a=(n-.04)/.58;if(this.shockInnerMesh.visible=a>0&&a<1,this.shockInnerMesh.visible){let t=1-(1-a)**2.6;this.shockInnerMat.uniforms.uTime.value=e,this.shockInnerMat.uniforms.uProgress.value=t,this.shockInnerMat.uniforms.uOpacity.value=(1-a)**1.5*.62}let o=n/.82;if(this.machCollarMesh.visible=o<1,this.machCollarMesh.visible){let t=2.4+(1-(1-o)**3.2)*17.5,r=Math.max(.15,(1-o*.65)*1.45);this.machCollarMesh.scale.set(t,r,t),this.machCollarMesh.rotation.y=n*1.1,this.machCollarMat.uniforms.uTime.value=e,this.machCollarMat.uniforms.uDissolve.value=Math.max(0,(o-.28)/.72)*.95}}if(n>=0){let t=Math.exp(-n*.55),r=e>3.55?Math.min(1,(e-3.55)/1.25):0;this.craterMesh.visible=r<.995;let i=Math.min(1,n/.16);this.craterMesh.scale.setScalar(Math.max(.001,.58+.42*(1-(1-i)**3))),this.craterMat.uniforms.uTime.value=e,this.craterMat.uniforms.uHeat.value=t,this.craterMat.uniforms.uAppear.value=i,this.craterMat.uniforms.uDissolve.value=r;let a=Math.min(1,Math.max(0,(n-.35)/.45))*(e>3.85?Math.max(0,1-(e-3.85)/.9):1)*(.45+t*.55);this.heatHazeMesh.visible=a>.01,this.heatHazeMat.uniforms.uTime.value=e,this.heatHazeMat.uniforms.uIntensity.value=a}else this.craterMesh.visible=!1,this.heatHazeMesh.visible=!1;this.toonCloudMat.uniforms.uTime.value=e;for(let n=0;n<30;n++){let r=this.trailSeeds[n];if(e<1.48){let i=Math.min(1,e/t),a=r.u*.96;if(i>=a){let i=e-a**(1/2.05)*t,o=.56;if(i>=0&&i<o){let e=i/o,t=this._pos.lerpVectors(this.startPos,this.targetPos,a),s=r.radial*(.6+e*1.4),c=t.x+Math.cos(r.ang+i*2)*s,l=t.y+e*1.6,u=t.z+Math.sin(r.ang+i*2)*s,d=r.baseScale*(.55+e*1.15),f=Math.max(0,1-e*1.35),p=Math.max(0,(e-.35)/.65)*.98;this._setCloudInstance(n,c,l,u,i*r.rotSpeed,r.ang,i*1.4,d,d,d,f,p,r.seed,0)}else this._hideCloudInstance(n)}else this._hideCloudInstance(n)}else this._hideCloudInstance(n)}for(let e=0;e<46;e++){let t=30+e,r=this.ringSmokeSeeds[e],i=n-r.delay,a=1.65;if(i>0&&i<a){let e=i/a,n=1-(1-e)**2.6,o=2.6+n*r.speed*1.18,s=.6+Math.sin(Math.min(1,e*1.4)*Math.PI*.62)*r.lift+e*.9,c=r.baseScale*(.42+n*1.05),l=Math.max(0,1-e*1.85),u=Math.max(0,(e-.38)/.62)*.98;this._setCloudInstance(t,Math.cos(r.ang)*o,s,Math.sin(r.ang)*o,e*2.2,r.ang,e*1.5,c*1.15,c*.85,c*1.15,l,u,r.seed,0)}else this._hideCloudInstance(t)}for(let e=0;e<52;e++){let t=76+e,r=this.mushroomSeeds[e],i=n-r.delay,a=2.45;if(i>0&&i<a){let e=i/a,n=1-(1-e)**2.3,o=r.isCap?r.capRadius*(.28+n*1.05):r.capRadius*(.75+e*.45),s=.9+n*r.heightTarget,c=r.baseScale*(.38+n*.95),l=Math.max(0,(1-e*1.55)*(r.isCap?.95:1)),u=Math.max(0,(e-.42)/.58)*.98;this._setCloudInstance(t,Math.cos(r.ang+e*.45)*o,s,Math.sin(r.ang+e*.45)*o,e*1.6,r.ang,e*1.2,c,c*(r.isCap?.82:1.08),c,l,u,r.seed,0)}else this._hideCloudInstance(t)}for(let e=0;e<this.debrisCount;e++){let t=128+e,r=this.debrisSeeds[e],i=n-(r.delay+r.tLand),a=.88;if(i>0&&i<a){let e=i/a,n=1-(1-e)**2.4,o=r.r0+r.rSpeed*r.tLand,s=Math.cos(r.ang)*(o+n*1.1),c=Math.sin(r.ang)*(o+n*1.1),l=.25+n*1.45,u=r.dustScale*(.35+n*1.05),d=Math.max(0,(e-.28)/.72)*.98;this._setCloudInstance(t,s,l,c,e*2.5,r.ang,e*1.8,u*1.2,u*.78,u*1.2,.25,d,r.seed,1)}else this._hideCloudInstance(t)}let a=n>.65&&e<4.78,o=e>3.7?Math.min(1,(e-3.7)/1.05):0;for(let e=0;e<28;e++){let t=164+e;if(a){let r=this.residualSmokeSeeds[e],i=(n*.42+r.phase)%1,a=.3+i*6.4,s=r.x+r.driftX*i,c=r.z+r.driftZ*i,l=r.baseScale*(.45+Math.sin(i*Math.PI)*.85),u=Math.max(Math.max(0,(i-.55)/.45),o)*.98;u<.96?this._setCloudInstance(t,s,a,c,i*2,r.seed,i*1.4,l,l,l,.12*(1-i),u,r.seed,0):this._hideCloudInstance(t)}else this._hideCloudInstance(t)}this.cloudInstanced.instanceMatrix.needsUpdate=!0,this.cloudParamsAttr.needsUpdate=!0;let s=e>3.75?Math.min(1,e-3.75):0,c=n>=0?Math.exp(-n*.65):0;for(let e=0;e<this.slabCount;e++){let t=this.slabSeeds[e],r=n-t.delay;if(r>0&&s<.99){let n=Math.min(1,r/.14),i=n<1?1+Math.sin(n*Math.PI)*.24:1,a=s*s*2.6,o=1-s*.82,l=Math.cos(t.ang)*t.radius,u=Math.sin(t.ang)*t.radius,d=-.35+n*.35-a;this._pos.set(l,d,u),this._euler.set(0,-t.ang+Math.PI*.5,0,`YXZ`),this._euler.x=-t.tilt*n,this._quat.setFromEuler(this._euler),this._scale.set(t.sx*o,t.sy*n*i*o,t.sz*o),this._mat4.compose(this._pos,this._quat,this._scale),this.slabInstanced.setMatrixAt(e,this._mat4),this.slabHeatArray[e]=c}else this.slabInstanced.setMatrixAt(e,this._zeroMat),this.slabHeatArray[e]=0}this.slabInstanced.instanceMatrix.needsUpdate=!0,this.slabHeatAttr.needsUpdate=!0;for(let e=0;e<this.debrisCount;e++){let t=this.debrisSeeds[e],r=n-t.delay,i=t.tLand+1.15;if(r>0&&r<i){let n,a,o=1;if(r<t.tLand){let e=r/t.tLand,i=4*e*(1-e),o=t.vY*t.vY/(2*t.g);n=Math.max(.15,o*i**.86),a=t.r0+t.rSpeed*r}else{let e=r-t.tLand,i=.55;if(e<i){let r=e/i;n=.16+Math.sin(r*Math.PI)*(t.vY*.14),a=t.r0+t.rSpeed*t.tLand+t.rSpeed*.35*e,o=.55}else n=.16,a=t.r0+t.rSpeed*t.tLand+t.rSpeed*.35*i,o=0}let s=r>i-.38?Math.max(.001,(i-r)/.38):1;this._pos.set(Math.cos(t.ang)*a,n,Math.sin(t.ang)*a),this._euler.set(r*t.spinX*o,r*t.spinY*o,r*t.spinZ*o),this._quat.setFromEuler(this._euler),this._scale.setScalar(t.scale*s),this._mat4.compose(this._pos,this._quat,this._scale),this.debrisInstanced.setMatrixAt(e,this._mat4),this.debrisHeatArray[e]=Math.max(0,1-r*.9)}else this.debrisInstanced.setMatrixAt(e,this._zeroMat),this.debrisHeatArray[e]=0}this.debrisInstanced.instanceMatrix.needsUpdate=!0,this.debrisHeatAttr.needsUpdate=!0;for(let e=0;e<this.starCount;e++){let t=this.starSeeds[e],r=n-t.delay;if(r>0&&r<t.life){let n=r/t.life,i=Math.sin(n*Math.PI),a=t.rStart+(t.rEnd-t.rStart)*(1-(1-n)**2.4),o=t.yStart+(t.yEnd-t.yStart)*(1-(1-n)**2);this._pos.set(Math.cos(t.ang)*a,o,Math.sin(t.ang)*a),this._euler.set(0,-t.ang+Math.PI*.5,t.rotZ+n*.6),this._quat.setFromEuler(this._euler);let s=t.scale*i**.72;this._scale.setScalar(Math.max(.001,s)),this._mat4.compose(this._pos,this._quat,this._scale),this.starInstanced.setMatrixAt(e,this._mat4),this.starFlashArray[e]=i}else this.starInstanced.setMatrixAt(e,this._zeroMat),this.starFlashArray[e]=0}this.starInstanced.instanceMatrix.needsUpdate=!0,this.starFlashAttr.needsUpdate=!0;for(let e=0;e<this.spikeCount;e++){let t=this.spikeSeeds[e],r=n-t.delay;if(r>0&&r<t.life){let n=r/t.life,i=1-(1-n)**3,a=Math.max(.001,1-n**1.8);this._pos.copy(t.dir).multiplyScalar(1.2+i*3.8),this._quat.setFromUnitVectors(this._up,t.dir),this._scale.set(t.width*a,t.maxLen*(.4+i*.9)*a,t.width*a),this._mat4.compose(this._pos,this._quat,this._scale),this.spikeInstanced.setMatrixAt(e,this._mat4),this.spikeFlashArray[e]=1-n}else this.spikeInstanced.setMatrixAt(e,this._zeroMat),this.spikeFlashArray[e]=0}this.spikeInstanced.instanceMatrix.needsUpdate=!0,this.spikeFlashAttr.needsUpdate=!0;for(let n=0;n<48;n++){let r=this.suctionSeeds[n];if(e>=.78&&e<t){let t=(e-.78)/.22,i=(t*1.45+r.phase)%1,a=r.dist*(1-i);this._pos.copy(r.dir).multiplyScalar(a),this._pos.y+=.3,this._dir.copy(r.dir).negate();let o=Math.sin(i*Math.PI)*t*.78;this._setAccentInstance(n,this._pos,this._dir,.55,r.len*(.6+t*.9),o,1,.78,.45)}else this._setAccentInstance(n,this._pos,this._up,0,0,0,0,0,0)}for(let n=0;n<40;n++){let r=48+n,i=this.speedLineSeeds[n];if(e<t){let n=(e/t)**2.05,a=this._pos.lerpVectors(this.startPos,this.targetPos,n),o=(e*5.2*i.speed+i.offset)%12-6,s=Math.cos(i.ang)*i.rad,c=Math.sin(i.ang)*i.rad;a.x+=s-this.flightDir.x*o,a.y+=c*.4-this.flightDir.y*o,a.z+=c-this.flightDir.z*o;let l=Math.min(1,e/.15)*.52;this._setAccentInstance(r,a,this.flightDir,.42,i.len,l,1,.74,.36)}else this._setAccentInstance(r,this._pos,this._up,0,0,0,0,0,0)}let l=e>4?Math.max(0,1-(e-4)/.78):1;for(let e=0;e<90;e++){let t=88+e,r=this.emberSeeds[e];if(n>=0&&l>.01){let e=(n*.48+r.phase)%1,i=r.ang+e*r.swirl*3,a=r.r0*(.85+e*.35),o=.25+e*r.riseSpeed*3.2;this._pos.set(Math.cos(i)*a,o,Math.sin(i)*a),this._dir.set(-Math.sin(i)*.25,1,Math.cos(i)*.25).normalize();let s=Math.sin(e*Math.PI)*l*.85;r.isHot?this._setAccentInstance(t,this._pos,this._dir,r.size*5,r.size*2.2,s,1,.85,.42):this._setAccentInstance(t,this._pos,this._dir,r.size*4.5,r.size*1.9,s,.98,.42,.16)}else this._setAccentInstance(t,this._pos,this._up,0,0,0,0,0,0)}this.accentInstanced.instanceMatrix.needsUpdate=!0,this.accentAlphaAttr.needsUpdate=!0,this.accentColorAttr.needsUpdate=!0}dispose(){if(this._textures){this.root.removeFromParent(),this.root.traverse(e=>{e.isInstancedMesh&&e.dispose()}),this.root.clear();for(let e of this._geometries)e.dispose();for(let e of this._materials)e.dispose();m(),this._geometries.length=0,this._materials.length=0,this._textures=null}}};let M=e=>typeof e==`number`&&Number.isFinite(e)?t.MathUtils.clamp(e,.25,2):1;function N(e={}){return{size:M(e.size),speed:M(e.speed)}}return e.METEOR_STRIKE=l,e.MeteorStrikeVFX=j,e.createMeteorStrikeEffect=function(e,n={}){let r=new t.Group;r.name=e.id;let{duration:i,maxParticles:a}=l,o={start:.2,end:2,...e.lifecycle},s=N(n),c=null,u=0,d=!1;r.scale.setScalar(s.size);function f(e){if(d||!Number.isFinite(e))return;let n=t.MathUtils.clamp(e,0,i);n>0&&n<i?((c??=new j(r)).seek(n),c.root.visible=!0):c&&(c.root.visible=!1),u=n,r.visible=u<i}return{group:r,lifecycle:o,duration:i,particleCount:a,get settings(){return s},get elapsed(){return u},get phase(){return this.finished?`finished`:u<o.start?`starting`:u>=i-o.end?`ending`:`active`},get finished(){return d||u>=i},seek:f,prewarm:function(e,n,i=r.parent?.isScene?r.parent:void 0){if(d||u!==0||!e?.isWebGLRenderer||!n?.isCamera||e.getRenderTarget()!==null||e.xr.isPresenting||e.getContext().isContextLost())return!1;let a=r.visible,o=c?.root.visible??!1;c??=new j(r);let s=e.autoClear,{calls:f,triangles:p,lines:m,points:h}=e.info.render,g=new t.WebGLRenderTarget(16,16),_=[];try{e.compile(r,n,i),e.setRenderTarget(g),e.autoClear=!0,r.visible=c.root.visible=!0,c.root.traverse(e=>{e.isMesh&&e.frustumCulled&&(_.push(e),e.frustumCulled=!1)});for(let t of[.22,.985,l.impactTime+.46])c.seek(t),r.updateWorldMatrix(!0,!0),e.render(r,n)}finally{try{for(let e of _)e.frustumCulled=!0;c.seek(0)}finally{r.visible=a,c.root.visible=o,e.autoClear=s,Object.assign(e.info.render,{calls:f,triangles:p,lines:m,points:h});try{e.setRenderTarget(null)}finally{g.dispose()}}}return!0},update(e){!this.finished&&Number.isFinite(e)&&e>0&&f(u+e*s.speed)},reset(){f(0)},setOptions(e={}){d||(s=N({...s,...e}),r.scale.setScalar(s.size))},dispose(){d||(d=!0,r.visible=!1,r.removeFromParent(),c?.dispose(),c=null)}}},e.normalizeMeteorStrikeOptions=N,e})({},e);t.METEOR_STRIKE,t.MeteorStrikeVFX;var n=t.createMeteorStrikeEffect;t.normalizeMeteorStrikeOptions;var r={size:1,speed:1};function i(e={}){return n({id:`meteor-strike`,lifecycle:{start:.2,end:2}},{...r,...e})}export{i as default,r as defaultOptions};