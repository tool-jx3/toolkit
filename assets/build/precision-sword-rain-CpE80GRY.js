import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);function l(e,t,n,r){return typeof e==`number`&&Number.isFinite(e)?Math.min(n,Math.max(t,e)):r}function u(e,t){return typeof e==`string`&&/^#[0-9a-f]{6}$/i.test(e)?e:t}let d=Object.freeze({duration:7,start:2,end:3,firstImpact:2.055,finalImpact:4.005,color:`#5ce1ff`,seed:20261220}),f=d.duration,p=Object.freeze({color:`#5ce1ff`,secondaryColor:`#ffca3a`,size:1,speed:1,swordScale:1.15,domeRadius:1,intensity:1.05,trailLength:1.2,dissolveDrift:1.15,density:1,glowIntensity:1,quality:`high`});function m(e,t,n){return e<t?t:e>n?n:e}function h(e,t,n){return e+(t-e)*n}function g(e,t,n){let r=m((n-e)/(t-e),0,1);return r*r*(3-2*r)}function _(e){let t=1-m(e,0,1);return 1-t*t*t}function v(e){let t=m(e,0,1);return t>=1?1:1-2**(-10*t)}function y(e){let t=parseInt(e.slice(1),16),n=(t>>16&255)/255,r=(t>>8&255)/255,i=(t&255)/255,a=Math.max(n,r,i),o=Math.min(n,r,i),s=(a+o)*.5,c=0,l=0;if(a!==o){let e=a-o;l=s>.5?e/(2-a-o):e/(a+o),c=a===n?(r-i)/e+(r<i?6:0):a===r?(i-n)/e+2:(n-r)/e+4,c/=6}return{h:c,s:l,l:s}}function b(e,t,n){let r=(e%1+1)%1,i=m(t,0,1),a=m(n,0,1),o,s,c;if(i<=1e-4)o=s=c=a;else{let e=a<.5?a*(1+i):a+i-a*i,t=2*a-e,n=n=>{let r=n;return r<0&&(r+=1),r>1&&--r,r<1/6?t+(e-t)*6*r:r<.5?e:r<2/3?t+(e-t)*(2/3-r)*6:t};o=n(r+1/3),s=n(r),c=n(r-1/3)}let l=e=>Math.round(m(e,0,1)*255).toString(16).padStart(2,`0`);return`#`+l(o)+l(s)+l(c)}function x(e,t){let n=u(e,p.color).toLowerCase(),r=u(t,p.secondaryColor).toLowerCase();if(n===`#5ce1ff`&&r===`#ffca3a`)return{core:`#fffdf4`,primary:`#5ce1ff`,accent:`#ffca3a`,deep:`#1d3ce0`,spark:`#ffd046`,dissolveDeep:`#d48212`};let{h:i,s:a,l:o}=y(n),s=a<.08,c;c=n===`#5ce1ff`?`#1d3ce0`:b(s?.62:(i-.032+1)%1,s?.16:m(Math.max(a,.88),.88,1),s?m(o*.34,.12,.28):m(o*.42,.14,.24));let l=b(i,s?0:m(Math.max(a,.94),.94,1),s?m(o+.12,.82,.96):m(o+.09,.54,.64)),d=b(s?i:(i+.025)%1,s?a:m(Math.max(a,.92),.92,1),s?m(o+.08,.76,.94):m(o+.04,.48,.58)),f=b(s?i:(i-.018+1)%1,s?a:m(Math.max(a,.9),.9,1),s?m(o*.45,.2,.38):m(o*.54,.2,.3));return{core:l,primary:n,accent:r,deep:c,spark:d,dissolveDeep:f}}function S(e={}){let t=e.quality===`low`||e.quality===`medium`?e.quality:`high`;return{color:u(e.color,p.color),secondaryColor:u(e.secondaryColor,p.secondaryColor),size:l(e.size,.25,2,p.size),speed:l(e.speed,.25,2,p.speed),swordScale:l(e.swordScale,.45,1.65,p.swordScale),domeRadius:l(e.domeRadius,.5,1.5,p.domeRadius),intensity:l(e.intensity,.4,2,p.intensity),trailLength:l(e.trailLength,.25,2,p.trailLength),dissolveDrift:l(e.dissolveDrift,.25,2.2,p.dissolveDrift),density:l(e.density,.25,1,p.density),glowIntensity:l(e.glowIntensity,0,2.2,p.glowIntensity),quality:t}}function C(e){let t=e>>>0||1;return()=>(t=Math.imul(1664525,t)+0x3c6ef35f>>>0)/4294967296}function w(e,t,n,r,i,a,o,s,c,l,u,d){let f=a+a,p=o+o,m=s+s,h=a*f,g=a*p,_=a*m,v=o*p,y=o*m,b=s*m,x=c*f,S=c*p,C=c*m,w=t*16;e[w]=(1-(v+b))*l,e[w+1]=(g+C)*l,e[w+2]=(_-S)*l,e[w+3]=0,e[w+4]=(g-C)*u,e[w+5]=(1-(h+b))*u,e[w+6]=(y+x)*u,e[w+7]=0,e[w+8]=(_+S)*d,e[w+9]=(y-x)*d,e[w+10]=(1-(h+v))*d,e[w+11]=0,e[w+12]=n,e[w+13]=r,e[w+14]=i,e[w+15]=1}function T(e,t,n,r,i,a,o,s){let c=t*16;e[c]=a*s,e[c+1]=0,e[c+2]=-o*s,e[c+3]=0,e[c+4]=0,e[c+5]=1,e[c+6]=0,e[c+7]=0,e[c+8]=o*s,e[c+9]=0,e[c+10]=a*s,e[c+11]=0,e[c+12]=n,e[c+13]=r,e[c+14]=i,e[c+15]=1}function ee(e,t,n,r,i,a,o,s,c){let l=a*.5,u=o*.5,d=s*.5,f=Math.cos(l),p=Math.sin(l),m=Math.cos(u),h=Math.sin(u),g=Math.cos(d),_=Math.sin(d);w(e,t,n,r,i,p*m*g+f*h*_,f*h*g-p*m*_,f*m*_+p*h*g,f*m*g-p*h*_,c,c,c)}function E(e,t){typeof e.clearUpdateRanges==`function`&&typeof e.addUpdateRange==`function`?(e.clearUpdateRanges(),e.addUpdateRange(0,t)):e.updateRange&&(e.updateRange.offset=0,e.updateRange.count=t),e.needsUpdate=!0}let D=`
float sq(float x) { return x * x; }
vec3 safeNorm(vec3 v) { return v / max(length(v), 1e-5); }
`;function O(e){return e-Math.floor(e)}function te(){let e=1024,n=new Uint8Array(e*e*4);if(typeof document<`u`){let t=document.createElement(`canvas`);t.width=e,t.height=e;let r=t.getContext(`2d`,{willReadFrequently:!0}),i=t=>{let i=r.getImageData(0,0,e,e).data;for(let e=0;e<1048576;e++)n[e*4+t]=i[e*4]},a=(e,t,n=1)=>{r.beginPath(),r.arc(512,512,e*512,0,Math.PI*2),r.lineWidth=t*512,r.strokeStyle=`rgba(255,255,255,${n})`,r.stroke()};r.clearRect(0,0,e,e),r.lineCap=`round`,r.lineJoin=`round`,a(.948,.018,1),a(.918,.011,.88),a(.886,.017,1),a(.854,.011,.88),r.strokeStyle=`rgba(255,255,255,0.72)`,r.lineWidth=3.584;for(let e=0;e<64;e++){let t=e/64*Math.PI*2,n=Math.cos(t),i=Math.sin(t);r.beginPath(),r.moveTo(512+n*.919*512,512+i*.919*512),r.lineTo(512+n*.947*512,512+i*.947*512),r.stroke()}r.strokeStyle=`rgba(255,255,255,0.86)`,r.lineWidth=4.352;for(let e=0;e<48;e++){let t=e/48*Math.PI*2,n=Math.cos(t),i=Math.sin(t);r.beginPath(),r.moveTo(512+n*.855*512,512+i*.855*512),r.lineTo(512+n*.885*512,512+i*.885*512),r.stroke()}a(.712,.013,.98),a(.44,.012,.94),a(.165,.012,.96),r.strokeStyle=`rgba(255,255,255,1.0)`,r.lineWidth=6.912;let o=400.896,s=26.624,c=27.648;for(let e=0;e<20;e++){let t=(e+.5)/20*Math.PI*2,n=e+17,i=O(Math.sin(n*127.1+13.7)*43758.5453),a=O(Math.sin(n*269.5+47.3)*28461.9137),l=O(Math.sin(n*419.2+91.1)*19384.2741);r.save(),r.translate(512+Math.cos(t)*o,512+Math.sin(t)*o),r.rotate(t+Math.PI*.5);let u=(e,t,n,i)=>{r.beginPath(),r.moveTo(e*s,-t*c),r.lineTo(n*s,-i*c),r.stroke()};i>.18&&u(0,-.72,0,.72),a>.35?(u(-.48,.2,0,.72),u(.48,.2,0,.72)):u(-.5,.56,.5,.56),l>.48?u(-.46,-.45,.46,.38):u(-.46,.38,.46,-.45),i>.55?u(-.44,-.58,.44,-.58):a>.5?(r.beginPath(),r.arc(0,.18*c,.28*s,0,Math.PI*2),r.stroke()):(u(-.42,-.18,0,-.68),u(.42,-.18,0,-.68)),r.restore()}for(let e=0;e<6;e++){let t=e/6*Math.PI*2,n=512+Math.cos(t)*.655*512,i=512+Math.sin(t)*.655*512;r.save(),r.globalCompositeOperation=`destination-out`,r.beginPath(),r.arc(n,i,54.272,0,Math.PI*2),r.fillStyle=`#ffffff`,r.fill(),r.restore(),r.strokeStyle=`rgba(255,255,255,1.0)`,r.lineWidth=6.144,r.beginPath(),r.arc(n,i,48.64,0,Math.PI*2),r.stroke(),r.lineWidth=4.352,r.strokeStyle=`rgba(255,255,255,0.84)`,r.beginPath(),r.arc(n,i,26.624,0,Math.PI*2),r.stroke(),r.lineWidth=3.84,r.strokeStyle=`rgba(255,255,255,0.74)`,r.beginPath(),r.moveTo(n-45.056,i),r.lineTo(n+45.056,i),r.moveTo(n,i-45.056),r.lineTo(n,i+45.056),r.stroke(),r.fillStyle=`rgba(255,255,255,1.0)`,r.beginPath(),r.arc(n,i,12.8,0,Math.PI*2),r.fill()}i(0),r.clearRect(0,0,e,e),a(.68,.009,.85),a(.395,.0085,.82);let l=(e,t,n,i,a)=>{r.beginPath();for(let i=0;i<=e;i++){let a=n+i/e*Math.PI*2,o=512+Math.cos(a)*t*512,s=512+Math.sin(a)*t*512;i===0?r.moveTo(o,s):r.lineTo(o,s)}r.lineWidth=i*512,r.strokeStyle=`rgba(255,255,255,${a})`,r.stroke()},u=.675;l(3,u,0,.0115,.96),l(3,u,Math.PI/3,.0115,.96),l(3,u,Math.PI/6,.0085,.72),l(3,u,Math.PI/2,.0085,.72);let d=.435;l(4,d,0,.01,.95),l(4,d,Math.PI/4,.01,.95),r.strokeStyle=`rgba(255,255,255,0.58)`,r.lineWidth=3.328;for(let e=0;e<12;e++){let t=e/12*Math.PI*2;r.beginPath(),r.moveTo(512+Math.cos(t)*.16*512,512+Math.sin(t)*.16*512),r.lineTo(512+Math.cos(t)*.67*512,512+Math.sin(t)*.67*512),r.stroke()}let f=e=>{r.save(),r.translate(512,512),r.rotate(e);let t=r.createLinearGradient(-204.8,0,204.8,0);t.addColorStop(0,`rgba(255,255,255,0)`),t.addColorStop(.5,`rgba(255,255,255,0.95)`),t.addColorStop(1,`rgba(255,255,255,0)`),r.fillStyle=t,r.beginPath(),r.moveTo(-204.8,0),r.lineTo(0,-11.264),r.lineTo(204.8,0),r.lineTo(0,11.264),r.closePath(),r.fill(),r.restore()};f(0),f(Math.PI*.5),i(1),r.clearRect(0,0,e,e);for(let e=0;e<6;e++){let t=e/6*Math.PI*2,n=512+Math.cos(t)*.655*512,i=512+Math.sin(t)*.655*512;r.fillStyle=`rgb(134,134,134)`,r.beginPath(),r.arc(n,i,54.272,0,Math.PI*2),r.fill(),r.fillStyle=`rgb(255,255,255)`,r.beginPath(),r.arc(n,i,15.36,0,Math.PI*2),r.fill()}i(2)}else for(let t=0;t<e;t++){let r=(t+.5)/512-1;for(let i=0;i<e;i++){let a=(i+.5)/512-1,o=Math.hypot(a,r),s=(t*e+i)*4;n[s]=Math.abs(o-.94)<.02||Math.abs(o-.71)<.015?255:0,n[s+1]=Math.abs(o-.44)<.015?255:0,n[s+2]=0}}for(let e=0;e<1048576;e++)n[e*4+3]=255;let r=new t.DataTexture(n,e,e,t.RGBAFormat);return r.colorSpace=t.NoColorSpace,r.wrapS=t.ClampToEdgeWrapping,r.wrapT=t.ClampToEdgeWrapping,r.minFilter=t.LinearMipmapLinearFilter,r.magFilter=t.LinearFilter,r.generateMipmaps=!0,r.anisotropy=4,r.needsUpdate=!0,r}function k(){let e=new Uint8Array(1048576);if(typeof document<`u`){let t=document.createElement(`canvas`);t.width=512,t.height=512;let n=t.getContext(`2d`,{willReadFrequently:!0}),r=t=>{let r=n.getImageData(0,0,512,512).data;for(let n=0;n<262144;n++)e[n*4+t]=r[n*4]};n.clearRect(0,0,512,512),n.lineCap=`round`,n.strokeStyle=`rgba(255,255,255,0.92)`,n.lineWidth=3.84;for(let e=0;e<8;e++){let t=e/8*Math.PI*2+.08,r=(e+1)/8*Math.PI*2-.08;n.beginPath(),n.arc(256,256,215.04,t,r),n.stroke()}n.fillStyle=`rgba(255,255,255,1.0)`;for(let e=0;e<8;e++){let t=e/8*Math.PI*2;n.save(),n.translate(256+Math.cos(t)*.84*256,256+Math.sin(t)*.84*256),n.rotate(t),n.beginPath(),n.moveTo(17.408,0),n.lineTo(0,-7.168),n.lineTo(-17.408,0),n.lineTo(0,7.168),n.closePath(),n.fill(),n.restore()}r(0),n.clearRect(0,0,512,512),n.strokeStyle=`rgba(255,255,255,0.88)`,n.lineWidth=3.072;for(let e=0;e<24;e++){let t=e/24*Math.PI*2+.04,r=(e+.58)/24*Math.PI*2;n.beginPath(),n.arc(256,256,163.84,t,r),n.stroke()}n.strokeStyle=`rgba(255,255,255,0.82)`,n.lineWidth=2.304;for(let e=0;e<32;e++){let t=e/32*Math.PI*2;n.beginPath(),n.moveTo(256+Math.cos(t)*.69*256,256+Math.sin(t)*.69*256),n.lineTo(256+Math.cos(t)*.79*256,256+Math.sin(t)*.79*256),n.stroke()}r(1),n.clearRect(0,0,512,512);let i=C(90421),a=(e,t,r,o,s,c,l)=>{let u=c===0?7:4,d=o/u,f=e,p=t,m=r;for(let e=0;e<u;e++){let t=e/u;m+=(i()-.5)*(c===0?.56:.72);let r=f+Math.cos(m)*d,h=p+Math.sin(m)*d;if(Math.hypot(r-256,h-256)/256>.94)break;if(n.strokeStyle=`rgba(255,255,255,${l*(1-t*.65)})`,n.lineWidth=Math.max(1.1,s*(1-t*.72)),n.beginPath(),n.moveTo(f,p),n.lineTo(r,h),n.stroke(),c<2&&e>=1&&e<=u-2&&i()>.42){let e=i()>.5?1:-1;a(r,h,m+e*(.42+i()*.45),o*(.42+i()*.22),s*.58,c+1,l*.78)}f=r,p=h}};for(let e=0;e<8;e++)a(256,256,e/8*Math.PI*2+(i()-.5)*.28,(.68+i()*.24)*256,4.6+i()*1.8,0,1);for(let e=0;e<5;e++)a(256,256,(e+.5)/5*Math.PI*2+(i()-.5)*.4,(.44+i()*.22)*256,2.8,1,.75);r(2)}for(let t=0;t<262144;t++)e[t*4+3]=255;let n=new t.DataTexture(e,512,512,t.RGBAFormat);return n.colorSpace=t.NoColorSpace,n.wrapS=t.ClampToEdgeWrapping,n.wrapT=t.ClampToEdgeWrapping,n.minFilter=t.LinearMipmapLinearFilter,n.magFilter=t.LinearFilter,n.generateMipmaps=!0,n.anisotropy=4,n.needsUpdate=!0,n}function ne(){let e=new Uint8Array(65536),n=(e,t,n,r)=>{let i=(e%n+n)%n,a=(t%n+n)%n,o=Math.imul(i+37,374761393)+Math.imul(a+91,668265263)+Math.imul(r,0x55fdc781)|0;return(((o=Math.imul(o^o>>>13,0x4bf19f61))^o>>>16)>>>0)/4294967296},r=(e,t,r,i)=>{let a=e*r,o=t*r,s=Math.floor(a),c=Math.floor(o),l=a-s,u=o-c;l=l*l*(3-2*l),u=u*u*(3-2*u);let d=n(s,c,r,i),f=n(s+1,c,r,i),p=n(s,c+1,r,i),m=n(s+1,c+1,r,i);return h(h(d,f,l),h(p,m,l),u)},i=(e,t,n)=>.56*r(e,t,8,n)+.29*r(e,t,16,n+17)+.15*r(e,t,32,n+41);for(let t=0;t<128;t++){let n=t/128;for(let a=0;a<128;a++){let o=a/128,s=(t*128+a)*4;e[s]=Math.round(m(i(o,n,11),0,1)*255),e[s+1]=Math.round(m(i(o,n,73),0,1)*255),e[s+2]=Math.round(m(r(o,n,24,131),0,1)*255),e[s+3]=255}}let a=new t.DataTexture(e,128,128,t.RGBAFormat);return a.colorSpace=t.NoColorSpace,a.wrapS=t.RepeatWrapping,a.wrapT=t.RepeatWrapping,a.minFilter=t.LinearFilter,a.magFilter=t.LinearFilter,a.generateMipmaps=!1,a.needsUpdate=!0,a}function A(e,t,n,r,i,a,o,s,c,l,u,d){let f=e.length/3,p=a[0]-i[0],m=a[1]-i[1],h=a[2]-i[2],g=o[0]-i[0],_=o[1]-i[1],v=o[2]-i[2],y=m*v-h*_,b=h*g-p*v,x=p*_-m*g,S=(i[0]+a[0]+o[0])/3-d[0],C=(i[1]+a[1]+o[1])/3-d[1],w=(i[2]+a[2]+o[2])/3-d[2],T=y*S+b*C+x*w<0;e.push(i[0],i[1],i[2],a[0],a[1],a[2],o[0],o[1],o[2]),t.push(s[0],s[1],c[0],c[1],l[0],l[1]),n.push(u,u,u),T?r.push(f,f+2,f+1):r.push(f,f+1,f+2)}function re(e,t,n,r,i,a,o,s,c,l,u,d,f,p){A(e,t,n,r,i,a,o,c,l,u,f,p),A(e,t,n,r,i,o,s,c,u,d,f,p)}function ie(){let e=[],n=[],r=[],i=[],a=e=>m(-e/2.9,0,1),o=[[-2.9,0,0,1],[-2.74,.098,.068,1],[-2.58,.046,.044,1],[-2.24,.056,.048,1],[-2.14,.15,.075,1],[-2.04,.172,.066,0],[-1.68,.154,.058,0],[-1.12,.132,.052,0],[-.58,.096,.04,0],[-.24,.048,.022,0],[0,0,0,0]],s=(e,t,n)=>[[t,0,e],[0,n,e],[-t,0,e],[0,-n,e]],c=[0,1,0,1];for(let t=0;t<o.length-1;t++){let[l,u,d,f]=o[t],[p,m,h,g]=o[t+1],_=a(l),v=a(p),y=[0,0,(l+p)*.5],b=g;if(u===0&&d===0){let t=[0,0,l],a=s(p,m,h);for(let o=0;o<4;o++){let s=o+1&3;A(e,n,r,i,t,a[s],a[o],[.5,_],[c[s],v],[c[o],v],f,[0,0,(l+p*2)/3])}}else if(m===0&&h===0){let t=s(l,u,d),a=[0,0,p];for(let o=0;o<4;o++){let s=o+1&3;A(e,n,r,i,t[o],t[s],a,[c[o],_],[c[s],_],[1,v],f,[0,0,(l*2+p)/3])}}else{let t=s(l,u,d),a=s(p,m,h);for(let o=0;o<4;o++){let s=o+1&3;re(e,n,r,i,t[o],t[s],a[s],a[o],[c[o],_],[c[s],_],[c[s],v],[c[o],v],b,y)}}}let l=[[.09,-2.14,.092,.074],[.26,-2.1,.068,.056],[.44,-2.02,.036,.034],[.54,-1.94,0,0]];for(let t of[1,-1]){let o=(e,t,n,r)=>[[e,0,t+n],[e,r,t],[e,0,t-n],[e,-r,t]];for(let s=0;s<l.length-1;s++){let[c,u,d,f]=l[s],[p,m,h,g]=l[s+1],_=c*t,v=p*t,y=[(_+v)*.5,0,(u+m)*.5];if(h===0&&g===0){let t=o(_,u,d,f),s=[v,0,m];for(let o=0;o<4;o++){let c=o+1&3;A(e,n,r,i,t[o],t[c],s,[.85,a(t[o][2])],[.85,a(t[c][2])],[1,a(m)],1,[_*.8+v*.2,0,(u*2+m)/3])}}else{let t=o(_,u,d,f),s=o(v,m,h,g);for(let o=0;o<4;o++){let c=o+1&3;re(e,n,r,i,t[o],t[c],s[c],s[o],[.7,a(t[o][2])],[.95,a(t[c][2])],[.95,a(s[c][2])],[.7,a(s[o][2])],1,y)}}}}let u=-2.11,d=.085,f=[0,0,u],p=[[d,0,u],[0,0,-2.0037499999999997],[-.085,0,u],[0,0,u-d*1.25]];for(let t of[1,-1]){let o=[0,t*.095,u];for(let t=0;t<4;t++){let s=t+1&3;A(e,n,r,i,p[t],p[s],o,[1,a(p[t][2])],[1,a(p[s][2])],[1,a(u)],2,f)}}let h=new t.BufferGeometry;return h.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),h.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),h.setAttribute(`aPart`,new t.Float32BufferAttribute(r,1)),h.setIndex(i),h.computeVertexNormals(),h}function ae(){let e=new t.BufferGeometry;return e.setAttribute(`position`,new t.BufferAttribute(new Float32Array([-.5,0,-1.08,.5,0,-1.08,.5,0,.18,-.5,0,.18]),3)),e.setAttribute(`uv`,new t.BufferAttribute(new Float32Array([0,1.08,1,1.08,1,-.18,0,-.18]),2)),e.setIndex([0,1,2,0,2,3]),e}function oe(e=36){let n=[],r=[],i=[],a=[];for(let t of[{zFront:0,zBack:-.26,rIn:.72,rOut:1,id:0},{zFront:-.78,zBack:-.98,rIn:.84,rOut:1.1,id:1}]){let o=n.length/3;for(let a=0;a<=e;a++){let o=a/e,s=o*Math.PI*2,c=Math.cos(s),l=Math.sin(s);n.push(c*t.rIn,l*t.rIn,t.zFront),r.push(o,0),i.push(t.id),n.push(c*t.rOut,l*t.rOut,t.zBack),r.push(o,1),i.push(t.id)}for(let t=0;t<e;t++){let e=o+t*2;a.push(e,e+1,e+2,e+1,e+3,e+2)}}for(let e=0;e<4;e++){let t=n.length/3,o=e/4*Math.PI*2+.35;for(let e=0;e<=10;e++){let t=e/10,a=h(.52,-1.68,t),s=h(.36,1.08,t**.78),c=o+t*.28,l=.085*Math.sin(t**.7*Math.PI),u=Math.cos(c),d=Math.sin(c),f=-d*l,p=u*l;n.push(u*s-f,d*s-p,a),r.push(0,t),i.push(2),n.push(u*s+f,d*s+p,a),r.push(1,t),i.push(2)}for(let e=0;e<10;e++){let n=t+e*2;a.push(n,n+1,n+2,n+1,n+3,n+2)}}let o=new t.BufferGeometry;return o.setAttribute(`position`,new t.Float32BufferAttribute(n,3)),o.setAttribute(`uv`,new t.Float32BufferAttribute(r,2)),o.setAttribute(`aRingId`,new t.Float32BufferAttribute(i,1)),o.setIndex(a),o}function se(){let e=[],n=[],r=[],i=[],a=[0,0,0],o=[0,.145,0],s=[0,-.095,0],c=[[.036,.015,0],[0,.025,.028],[-.036,.015,0],[0,.005,-.028]];for(let t=0;t<4;t++){let l=t+1&3;A(e,n,r,i,c[t],c[l],o,[0,.5],[1,.5],[.5,1],0,a),A(e,n,r,i,c[l],c[t],s,[1,.5],[0,.5],[.5,0],0,a)}let l=new t.BufferGeometry;return l.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),l.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),l.setIndex(i),l.computeVertexNormals(),l}function ce(){let e=[],n=[],r=[],i=[];for(let t=0;t<6;t++){let a=e.length/3,o=t/6*Math.PI*2,s=.22+t%2*.08;for(let i=0;i<=40;i++){let a=i/40,c=h(.06,4.35,a),l=h(2.75,1.35,Math.sin(a*Math.PI*.82))+t%2*.25,u=o+a*Math.PI*2.1,d=Math.cos(u),f=Math.sin(u),p=-f*s*(.45+.55*Math.sin(a*Math.PI)),m=d*s*(.45+.55*Math.sin(a*Math.PI)),g=.12*s;e.push(d*l-p,c-g,f*l-m),n.push(0,a),r.push(t/6),e.push(d*l+p,c+g,f*l+m),n.push(1,a),r.push(t/6)}for(let e=0;e<40;e++){let t=a+e*2;i.push(t,t+1,t+2,t+1,t+3,t+2)}}let a=new t.BufferGeometry;return a.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),a.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),a.setAttribute(`aStrand`,new t.Float32BufferAttribute(r,1)),a.setIndex(i),a}function j(){let e=[],n=[],r=[],i=[],a=[{elevDeg:24,r:14.3,w:.44,tiltX:.07,tiltZ:-.05,segs:64,id:0},{elevDeg:46,r:15.3,w:.48,tiltX:-.08,tiltZ:.07,segs:64,id:1},{elevDeg:68,r:14,w:.4,tiltX:.09,tiltZ:.04,segs:56,id:2}],o=new t.Matrix4,s=new t.Vector3,c=new t.Vector3;for(let l of a){let a=e.length/3,u=l.elevDeg*Math.PI/180,d=Math.cos(u)*l.r,f=Math.sin(u)*l.r,p=Math.sin(u)*l.w*.5,m=Math.cos(u)*l.w*.5;o.makeRotationX(l.tiltX).multiply(new t.Matrix4().makeRotationZ(l.tiltZ));for(let t=0;t<=l.segs;t++){let i=t/l.segs,a=i*Math.PI*2,u=Math.cos(a),h=Math.sin(a);s.set(u*(d+p),f-m,h*(d+p)).applyMatrix4(o),c.set(u*(d-p),f+m,h*(d-p)).applyMatrix4(o),e.push(s.x,s.y,s.z,c.x,c.y,c.z),n.push(i,0,i,1),r.push(l.id,l.id)}for(let e=0;e<l.segs;e++){let t=a+e*2;i.push(t,t+1,t+2,t+1,t+3,t+2)}}for(let t=0;t<6;t++){let a=e.length/3,o=t/6*Math.PI*2+.25,s=14.8+t%2*.65,c=.34;for(let i=0;i<=24;i++){let a=i/24,l=h(.32,1.24,a),u=o+a*.85*(t%2==0?1:-1),d=Math.cos(l)*s,f=Math.sin(l)*s,p=Math.cos(u)*d,m=Math.sin(u)*d,g=Math.sin(a*Math.PI),_=-Math.sin(u)*c*g,v=Math.cos(u)*c*g;e.push(p-_,f-c*.35*g,m-v),n.push(a,0),r.push(3+t),e.push(p+_,f+c*.35*g,m+v),n.push(a,1),r.push(3+t)}for(let e=0;e<24;e++){let t=a+e*2;i.push(t,t+1,t+2,t+1,t+3,t+2)}}let l=new t.BufferGeometry;return l.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),l.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),l.setAttribute(`aArcId`,new t.Float32BufferAttribute(r,1)),l.setIndex(i),l}function M(){let e=new t.BufferGeometry;return e.setAttribute(`position`,new t.BufferAttribute(new Float32Array([-.5,0,-1,.5,0,-1,.5,0,0,-.5,0,0]),3)),e.setAttribute(`uv`,new t.BufferAttribute(new Float32Array([0,1,1,1,1,0,0,0]),2)),e.setIndex([0,1,2,0,2,3]),e}function N(e=36){let n=[],r=[],i=[];for(let t=0;t<=e;t++){let i=t/e,a=i*Math.PI*2,o=Math.cos(a),s=Math.sin(a);n.push(o*.58,s*.58,0),r.push(i,0),n.push(+o,+s,0),r.push(i,1)}for(let t=0;t<e;t++){let e=t*2;i.push(e,e+1,e+2,e+1,e+3,e+2)}let a=new t.BufferGeometry;return a.setAttribute(`position`,new t.Float32BufferAttribute(n,3)),a.setAttribute(`uv`,new t.Float32BufferAttribute(r,2)),a.setIndex(i),a}let P=null;function F(){return P||={refCount:0,portalAtlas:te(),radialAtlas:k(),noiseTex:ne(),baseGeos:{sword:ie(),aura:ae(),cone:oe(36),shard:se(),vortex:ce(),domeArc:j(),axialQuad:M(),unitQuad:new t.PlaneGeometry(1,1),horizQuad:function(){let e=new t.PlaneGeometry(1,1);return e.rotateX(-Math.PI/2),e}(),slashRing:N(36)}},P.refCount++,P}function I(){if(P&&(P.refCount--,P.refCount<=0)){P.portalAtlas.dispose(),P.radialAtlas.dispose(),P.noiseTex.dispose();for(let e of Object.values(P.baseGeos))e.dispose();P=null}}function L(e,n=!1){let r=n?new t.InstancedBufferGeometry:new t.BufferGeometry,i=[];for(let[t,n]of Object.entries(e.attributes))r.setAttribute(t,n),i.push(t);return e.index&&r.setIndex(e.index),r.boundingSphere=new t.Sphere(new t.Vector3(0,6.5,0),26),r.userData._sharedKeys=i,r}let R=`
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`,z=`
vec3 sanitizeFinite(vec3 c) {
  float r = (c.r >= 0.0 && c.r <= 64.0) ? c.r : 0.0;
  float g = (c.g >= 0.0 && c.g <= 64.0) ? c.g : 0.0;
  float b = (c.b >= 0.0 && c.b <= 64.0) ? c.b : 0.0;
  return vec3(r, g, b);
}
`,le=`
uniform sampler2D tInput;
uniform vec2 uTexelSize;
varying vec2 vUv;
${z}
vec3 extractBright(vec3 raw) {
  vec3 c = sanitizeFinite(raw);
  float peak = max(c.r, max(c.g, c.b));
  float w = smoothstep(0.28, 0.86, peak);
  vec3 capped = c / (1.0 + max(0.0, peak - 0.95) * 0.82);
  return capped * w;
}
void main() {
  vec2 h = uTexelSize * 0.5;
  vec3 sum =
    extractBright(texture2D(tInput, vUv + vec2(-h.x, -h.y)).rgb) +
    extractBright(texture2D(tInput, vUv + vec2( h.x, -h.y)).rgb) +
    extractBright(texture2D(tInput, vUv + vec2(-h.x,  h.y)).rgb) +
    extractBright(texture2D(tInput, vUv + vec2( h.x,  h.y)).rgb);
  gl_FragColor = vec4(sum * 0.25, 1.0);
}
`,B=`
uniform sampler2D tBase;
uniform sampler2D tTight;
uniform sampler2D tMid;
uniform sampler2D tWide;
uniform float uGlowStrength;
uniform float uLightBgScale;
varying vec2 vUv;
${z}
void main() {
  vec3 col = sanitizeFinite(texture2D(tBase, vUv).rgb);
  if (uGlowStrength > 0.001) {
    vec3 glow =
      texture2D(tTight, vUv).rgb * 0.44 +
      texture2D(tMid, vUv).rgb * 0.22 +
      texture2D(tWide, vUv).rgb * 0.075;
    col += glow * (uGlowStrength * uLightBgScale);
  }
  float maxC = max(col.r, max(col.g, col.b));
  if (maxC > 0.86) {
    float compressed = 0.86 + (maxC - 0.86) / (1.0 + (maxC - 0.86) * 1.18);
    col *= compressed / maxC;
  }
  col = clamp(col, 0.0, 1.0);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;function V(e,n=640){let r=e&&typeof e.getContext==`function`?e.getContext():null,i=!!e.capabilities?.isWebGL2,a=r&&(i?r.getExtension(`EXT_color_buffer_float`)||r.getExtension(`EXT_color_buffer_half_float`):r.getExtension(`EXT_color_buffer_half_float`)&&r.getExtension(`OES_texture_half_float_linear`))?t.HalfFloatType:t.UnsignedByteType,o=new t.Scene,s=new t.OrthographicCamera(-1,1,1,-1,0,1),c=new t.BufferGeometry;c.setAttribute(`position`,new t.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3)),c.setAttribute(`uv`,new t.Float32BufferAttribute([0,0,2,0,0,2],2));let l=new t.ShaderMaterial({vertexShader:R,fragmentShader:le,uniforms:{tInput:{value:null},uTexelSize:{value:new t.Vector2(1/1280,1/720)}},depthTest:!1,depthWrite:!1,fog:!1,toneMapped:!1}),u=new t.ShaderMaterial({vertexShader:R,fragmentShader:`
uniform sampler2D tInput;
uniform vec2 uOffset;
varying vec2 vUv;
void main() {
  vec3 sum = texture2D(tInput, vUv).rgb * 0.28;
  sum += texture2D(tInput, vUv + vec2(-uOffset.x, -uOffset.y)).rgb * 0.18;
  sum += texture2D(tInput, vUv + vec2( uOffset.x, -uOffset.y)).rgb * 0.18;
  sum += texture2D(tInput, vUv + vec2(-uOffset.x,  uOffset.y)).rgb * 0.18;
  sum += texture2D(tInput, vUv + vec2( uOffset.x,  uOffset.y)).rgb * 0.18;
  gl_FragColor = vec4(sum, 1.0);
}
`,uniforms:{tInput:{value:null},uOffset:{value:new t.Vector2(1/640,1/450)}},depthTest:!1,depthWrite:!1,fog:!1,toneMapped:!1}),d=new t.ShaderMaterial({vertexShader:R,fragmentShader:B,uniforms:{tBase:{value:null},tTight:{value:null},tMid:{value:null},tWide:{value:null},uGlowStrength:{value:1},uLightBgScale:{value:1}},depthTest:!1,depthWrite:!1,fog:!1,toneMapped:!1}),f=new t.Mesh(c,l);f.frustumCulled=!1,o.add(f);let p=0,m=0,h=n,g=null,_=new t.Vector4,v=new t.Vector4,y=new t.Color,b=[],x=[],S=(e,n,r,i=0)=>{let o=new t.WebGLRenderTarget(Math.max(2,e),Math.max(2,n),{type:a,format:t.RGBAFormat,minFilter:t.LinearFilter,magFilter:t.LinearFilter,depthBuffer:r,stencilBuffer:!1,samples:i});return o.texture.colorSpace=t.LinearSRGBColorSpace,o},C=(n,r,o)=>{let s=Math.max(128,o||h);if(g&&p===n&&m===r&&h===s)return;g&&Object.values(g).forEach(e=>e&&e.dispose&&e.dispose()),p=n,m=r,h=s;let c=Math.max(2,p>>1),l=Math.max(2,m>>1),u=Math.max(c,l);if(u>h){let e=h/u;c=Math.max(2,Math.floor(c*e)),l=Math.max(2,Math.floor(l*e))}let d=Math.max(2,c>>1),f=Math.max(2,l>>1),_=Math.max(2,d>>1),v=Math.max(2,f>>1),y=i&&e.capabilities.maxSamples||0,b=e.getPixelRatio?e.getPixelRatio():1,x=a===t.HalfFloatType&&b<1.5?Math.min(2,y):0;g={base:S(p,m,!0,x),vfxOnly:null,t1a:S(c,l,!1),t1b:S(c,l,!1),t2:S(d,f,!1),t3:S(_,v,!1)}},w=(t,n,r=0,i=0)=>{f.material=t,n?e.setRenderTarget(n,r,i):e.setRenderTarget(null),e.render(o,s)};return{async prewarmShaders(){let t=[l,u,d];for(let n=0;n<t.length;n++)f.material=t[n],typeof e.compileAsync==`function`?await e.compileAsync(o,s):typeof e.compile==`function`&&e.compile(o,s)},render(t,n,r,i,a,o,s,c,f,h,T={}){C(Math.max(2,Math.floor(a)),Math.max(2,Math.floor(o)),s);let ee=e.autoClear,E=e.getScissorTest();e.getViewport(_),e.getScissor(v),e.getClearColor(y);let D=e.getClearAlpha();e.setScissorTest(!1);try{e.setRenderTarget(g.base),e.clear(!0,!0,!1),e.render(t,n);let a=g.base.texture,o=p,s=m,_=t.background,v=!!(_&&_.isColor&&Math.max(_.r,_.g,_.b)>.25),C=T.isolateVfx===void 0?v:!!T.isolateVfx;if(C){g.vfxOnly||(g.vfxOnly=S(g.t1a.width,g.t1a.height,!0,0));let i=T.backdropObjects;if(!i){x.length=0;for(let e=0;e<t.children.length;e++){let n=t.children[e];if(n===r)continue;let i=!1,a=r?r.parent:null;for(;a;){if(a===n){i=!0;break}a=a.parent}i||x.push(n)}i=x}b.length=i.length;for(let e=0;e<i.length;e++)b[e]=i[e].visible,i[e].visible=!1;let c=t.background;t.background=null;try{e.setClearColor(0,0),e.setRenderTarget(g.vfxOnly),e.clear(!0,!0,!1),e.render(t,n)}finally{t.background=c;for(let e=0;e<i.length;e++)i[e].visible=b[e];e.setClearColor(y,D)}a=g.vfxOnly.texture,o=g.vfxOnly.width,s=g.vfxOnly.height}l.uniforms.tInput.value=a,l.uniforms.uTexelSize.value.set(1/o,1/s),w(l,g.t1a),u.uniforms.tInput.value=g.t1a.texture,u.uniforms.uOffset.value.set(1.25/g.t1a.width,1.25/g.t1a.height),w(u,g.t1b),u.uniforms.tInput.value=g.t1b.texture,u.uniforms.uOffset.value.set(1.85/g.t1a.width,1.85/g.t1a.height),w(u,g.t2),u.uniforms.tInput.value=g.t2.texture,u.uniforms.uOffset.value.set(1.85/g.t2.width,1.85/g.t2.height),w(u,g.t3),d.uniforms.tBase.value=g.base.texture,d.uniforms.tTight.value=g.t1b.texture,d.uniforms.tMid.value=g.t2.texture,d.uniforms.tWide.value=g.t3.texture,d.uniforms.uGlowStrength.value=i,d.uniforms.uLightBgScale.value=C?.55:1,w(d,c,f,h)}finally{e.setRenderTarget(c,f,h),e.setViewport(_),e.setScissor(v),e.setScissorTest(E),e.setClearColor(y,D),e.autoClear=ee}},dispose(){g&&Object.values(g).forEach(e=>e&&e.dispose&&e.dispose()),c.dispose(),l.dispose(),u.dispose(),d.dispose()}}}let H=new WeakMap;function ue(e,t,n){let r=H.get(e);return r||(r={pipeline:V(e,n),owners:new Set,renderer:e},H.set(e,r)),r.owners.add(t),r}function de(e,t){e&&(e.owners.delete(t),e.owners.size===0&&(e.pipeline.dispose(),H.get(e.renderer)===e&&H.delete(e.renderer)))}return e.PRECISION_SWORD_RAIN=d,e.PRECISION_SWORD_RAIN_DEFAULTS=p,e.PRECISION_SWORD_RAIN_DURATION=f,e.SWORD_COUNT=40,e.clearPrecisionSwordRainCache=function(){if(!P||P.refCount>0)return!1;P.portalAtlas.dispose(),P.radialAtlas.dispose(),P.noiseTex.dispose();for(let e of Object.values(P.baseGeos))e.dispose();return P=null,!0},e.createPrecisionSwordRainEffect=function(e,n){let r=!!(e&&typeof e==`object`&&typeof e.id==`string`),i=r?e:{id:`precision-sword-rain`},a=r?n??{}:e??{},o={start:d.start,end:d.end,...i.lifecycle},s=S(a),c=C(Math.floor(l(a.seed??i.seed,1,0x7fffffff,d.seed))),u=F(),p=new t.Group;p.name=i.id;let y=2.9,b=x(s.color,s.secondaryColor),O={value:new t.Color(b.core)},te={value:new t.Color(b.primary)},k={value:new t.Color(b.accent)},ne={value:new t.Color(b.deep)},A={value:new t.Color(b.spark)},re={value:new t.Color(b.dissolveDeep)},ie={value:s.intensity},ae={value:0},oe={value:u.portalAtlas},se={value:u.radialAtlas},ce={value:u.noiseTex},j=()=>({uTime:ae,uCoreColor:O,uPrimaryColor:te,uAccentColor:k,uDeepColor:ne,uSparkColor:A,uDissolveDeep:re,uIntensity:ie,uNoiseTex:ce}),M=[{count:14,elevMin:21,elevMax:33,rMin:12.4,rMax:14.6,azOffset:0,hitRMin:1.45,hitRMax:2.65},{count:16,elevMin:38,elevMax:55,rMin:13.4,rMax:16,azOffset:.21,hitRMin:.72,hitRMax:1.75},{count:10,elevMin:60,elevMax:78,rMin:12.6,rMax:15,azOffset:.48,hitRMin:.18,hitRMax:.92}],N=Array(40);{let e=Array(40).fill(!1),t=3;for(let n=0;n<40;n++){for(;e[t];)t=(t+1)%40;N[t]=n,e[t]=!0,t=(t+17)%40}}let P=[],R=0,z=new t.Quaternion;for(let e=0;e<M.length;e++){let n=M[e];for(let r=0;r<n.count;r++){let i=R++,a=r/n.count,o=a*Math.PI*2+n.azOffset+(c()-.5)*.1,s=h(n.elevMin,n.elevMax,(r%2==0?.28:.78)+(c()-.5)*.22)*Math.PI/180,l=h(n.rMin,n.rMax,c()),u=Math.cos(s),d=new t.Vector3(Math.cos(o)*u,Math.sin(s),Math.sin(o)*u).normalize(),f=h(n.hitRMin,n.hitRMax,c()),p=o+(c()-.5)*.26,g=new t.Vector3(Math.cos(p)*f,0,Math.sin(p)*f),_=d.clone().multiplyScalar(l),v=g.clone().sub(_).normalize(),b=v.clone().negate(),x=Math.abs(v.y)>.94?new t.Vector3(1,0,0):new t.Vector3(0,1,0),S=new t.Vector3().crossVectors(x,v).normalize(),C=new t.Vector3().crossVectors(v,S).normalize(),w=new t.Matrix4().makeBasis(S,C,v),T=new t.Quaternion().setFromRotationMatrix(w),ee=new t.Quaternion().setFromAxisAngle(v,(c()-.5)*.42);T.premultiply(ee);let E=h(.04,1.56,m((e*.36+a*.58+c()*.08)/1.38,0,1)),D=h(.34,.4,c()),O=N[i],te=2+O*.05,k=.055,ne=te+k,A=h(.42,.72,c()),re=4.04+e*.08+c()*.24,ie=h(1.52,1.76,c()),ae=(c()-.5)*.45,oe=c()*Math.PI*2;z.setFromAxisAngle(S,ae);let se=T.clone().premultiply(z),ce=g.x+b.x*.35,j=Math.max(.28,b.y*.35),M=g.z+b.z*.35,F=h(.9,1.15,c()),I=m(A/y,.1,.36);P.push({id:i,tierIdx:e,fireSlot:O,groundHitPos:g,gx:g.x,gz:g.z,ox:b.x,oy:b.y,oz:b.z,ax:v.x,ay:v.y,az:v.z,sx:S.x,sy:S.y,sz:S.z,ux:C.x,uy:C.y,uz:C.z,qx:T.x,qy:T.y,qz:T.z,qw:T.w,sqx:se.x,sqy:se.y,sqz:se.z,sqw:se.w,slashPosX:ce,slashPosY:j,slashPosZ:M,baseRadius:l,scaleFactor:F,phaseOffset:c()*Math.PI*2,emergeStart:E,emergeDuration:D,invEmergeDuration:1/D,launchTime:te,flightDuration:k,invFlightDuration:1/k,hitTime:ne,embedDepth:A,entryAlongConst:I,dissolveStart:re,dissolveDuration:ie,invDissolveDuration:1/ie,seedVal:c(),slashSpinDir:c()>.5?1:-1,crackRot:oe,crackCos:Math.cos(oe),crackSin:Math.sin(oe),spinSign:i%2==0?1:-1,crackY:.025+i%8*.002,rippleY:.05+i%5*.003})}}let le=[];for(let e=0;e<40;e++){let t=P[e];for(let n=0;n<6;n++){let r=n/6*Math.PI*2+c()*.85,i=h(.45,.92,c()),a=h(.45,1.05,c()),o=1/Math.hypot(Math.cos(r)*i,a,Math.sin(r)*i),s=Math.cos(r)*i*o,l=a*o,u=Math.sin(r)*i*o,d=h(.38,.62,c()),f=c();le.push({swordIdx:e,dx:s,dy:l,dz:u,speed:h(6.8,12.8,c()),life:d,invLife:1/d,hitTime:t.hitTime,endTime:t.hitTime+d,length:h(1.05,1.95,c()),width:h(.15,.24,c()),colorMix:f>.35?.88:.2})}}let B=[];for(let e=0;e<40;e++){let t=P[e],n=Math.max(.08,t.entryAlongConst-.04),r=Math.max(.2,1.05-n);for(let i=0;i<10;i++){let a=h(.2,.98,(i+c()*.65)/10),o=c()*Math.PI*2,s=h(.05,.24,c())*(a>.7&&a<.84?1.85:1),l=Math.cos(o)*s,u=Math.sin(o)*s,d=c()*Math.PI*2,f=h(.45,1.25,c()),p=h(1.5,2.35,c()),g=m((a-n)/r,0,.96),_=t.dissolveStart+t.dissolveDuration*g,v=Math.min(_+p,6.94),y=Math.max(.32,v-_),b=c();B.push({swordIdx:e,alongPos:a,latOffX:t.sx*l+t.ux*u,latOffY:t.sy*l+t.uy*u,latOffZ:t.sz*l+t.uz*u,riseSpeed:h(1.25,2.55,c()),driftVX:Math.cos(d)*f,driftVZ:Math.sin(d)*f,swirlFreq:h(1.4,3,c()),swirlAmp:h(.16,.44,c()),birthTime:_,maxEndTime:v,invEffLife:1/y,scale:h(.55,1.38,c()**.85),rotSpeedX:(c()-.5)*4.2,rotSpeedY:(c()-.5)*4.8,rotSpeedZ:(c()-.5)*3.8,seed:b,seed628:b*6.2831853,seed114:b*11.4,seed47:b*4.7,seed25:b*25})}}let V=[];for(let e=0;e<40;e++){let t=P[e],n=Math.max(.08,t.entryAlongConst-.04),r=Math.max(.2,1.05-n);for(let i=0;i<7;i++){let a=h(.18,.98,(i+c()*.72)/7),o=h(.08,.65,c()),s=c()*Math.PI*2,l=Math.cos(s),u=Math.sin(s),d=h(.38,1.15,c()),f=h(1.7,2.6,c()),p=m((a-n)/r,0,.96),g=t.dissolveStart-.04+t.dissolveDuration*p,_=Math.min(g+f,6.95),v=Math.max(.35,_-g),y=c();V.push({swordIdx:e,alongPos:a,latOffX:(t.sx*l+t.ux*u)*o,latOffY:(t.sy*l+t.uy*u)*o,latOffZ:(t.sz*l+t.uz*u)*o,driftVX:l*d,driftVZ:u*d,riseSpeed:h(1.15,2.35,c()),birthTime:g,maxEndTime:_,invEffLife:1/v,size:h(.2,.46,c()),twinkleFreq:h(4.8,10.5,c()),goldMix:.35+y*.65,seed628:y*6.2831853,seed19:y*19})}}let H=[];for(let e=0;e<120;e++){let e=c()*Math.PI*2,t=h(.08,Math.PI*.46,c()),n=h(4,16.8,c()**.75),r=c(),i=c()*Math.PI*2;H.push({az:e,cosE:Math.cos(t),sinE:Math.sin(t),r:n,orbitSpeed:h(.06,.18,c())*(c()>.5?1:-1),bobAmp:h(.2,.55,c()),bobFreq:h(1,2.4,c()),size:h(.2,.46,c()),phase:i,phase2:i*2,baseMix:r>.48?.75:.15})}let et={},tt=[],nt=[],U=e=>(tt.push(e),e),W=e=>(tt.push(e),e),rt=new t.Sphere(new t.Vector3(0,6.5,0),26),G=(e,n,r,i,a)=>{let o=new t.InstancedMesh(e,n,r);return o.name=i,o.frustumCulled=!0,o.boundingSphere=rt,o.renderOrder=a,o.count=0,o.visible=!1,p.add(o),et[i]=o,nt.push(o),o};function it(e,n,r,i,a){let o=U(L(u.baseGeos.unitQuad,!0)),s=new Float32Array(n*4),c=new t.InstancedBufferAttribute(s,4);c.setUsage(t.DynamicDrawUsage),o.setAttribute(`aPosSize`,c);let l=new Float32Array(n*4),d=new t.InstancedBufferAttribute(l,4);d.setUsage(t.DynamicDrawUsage),o.setAttribute(a,d),o.instanceCount=0;let f=new t.Mesh(o,i);return f.name=e,f.frustumCulled=!0,f.renderOrder=r,f.visible=!1,p.add(f),et[e]=f,{mesh:f,geo:o,posSizeArr:s,posSizeAttr:c,stateArr:l,stateAttr:d}}let at=U(L(u.baseGeos.sword)),ot=new Float32Array(160),st=new t.InstancedBufferAttribute(ot,4);st.setUsage(t.DynamicDrawUsage),at.setAttribute(`aSwordState`,st);let ct=W(new t.ShaderMaterial({uniforms:j(),vertexShader:`
      attribute float aPart;
      attribute vec4 aSwordState;
      varying vec2 vUv;
      varying float vPart;
      varying vec4 vState;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      varying vec3 vWorldPos;

      void main() {
        vUv = uv;
        vPart = aPart;
        vState = aSwordState;
        vLocalPos = position;
        vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        mat3 nMat = mat3(modelMatrix) * mat3(instanceMatrix);
        vec3 nW = nMat * normal;
        vWorldNormal = nW / max(length(nW), 1e-5);
        vec3 vd = cameraPosition - worldPos.xyz;
        vViewDir = vd / max(length(vd), 1e-5);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,fragmentShader:`
      uniform float uTime;
      uniform vec3 uCoreColor;
      uniform vec3 uPrimaryColor;
      uniform vec3 uAccentColor;
      uniform vec3 uDeepColor;
      uniform vec3 uSparkColor;
      uniform vec3 uDissolveDeep;
      uniform float uIntensity;
      uniform sampler2D uNoiseTex;

      varying vec2 vUv;
      varying float vPart;
      varying vec4 vState;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      varying vec3 vWorldPos;

      ${D}

      void main() {
        if (vWorldPos.y < 0.0) discard;

        float reveal = vState.x;
        float dissolveHeadCut = vState.y;
        float chargeFlash = vState.z;
        float seed = vState.w;
        if (reveal <= 0.002 || dissolveHeadCut >= 1.11) discard;

        float along = vUv.y;
        float spineFactor = vUv.x;

        // Branch-gated L1-cached noise lookup: ZERO noise work when sword is fully emerged & intact!
        float n = 0.5;
        if (reveal < 0.999 || dissolveHeadCut > 0.002) {
          n = texture2D(uNoiseTex, vec2(along * 0.96 + seed * 1.37, (vLocalPos.x + vLocalPos.y) * 0.72 - uTime * 0.11)).r;
        }

        float emergeEdgeDist = reveal - along;
        if (reveal < 0.999) {
          if (emergeEdgeDist < (n - 0.5) * 0.05) discard;
        }
        float emergeRim = reveal < 0.995
          ? smoothstep(0.10, 0.0, abs(emergeEdgeDist)) * (1.0 - smoothstep(0.95, 1.0, reveal))
          : 0.0;

        float dissolveRim = 0.0;
        float goldenWash = 0.0;
        if (dissolveHeadCut > 0.002) {
          float noisyCut = dissolveHeadCut + (n - 0.5) * 0.16;
          if (along < noisyCut) discard;
          float dDist = along - noisyCut;
          dissolveRim = smoothstep(0.16, 0.0, dDist);
          goldenWash = smoothstep(0.42, 0.0, dDist);
        }

        vec3 N = safeNorm(vWorldNormal) * (gl_FrontFacing ? 1.0 : -1.0);
        vec3 V = safeNorm(vViewDir);
        float ndl1 = dot(N, vec3(0.4508, 0.7513, 0.4883)) * 0.5 + 0.5;
        float ndl2 = dot(N, vec3(-0.6897, 0.2231, -0.6897)) * 0.5 + 0.5;
        float fres = 1.0 - clamp(abs(dot(N, V)), 0.0, 1.0);
        float fresnel = fres * fres;

        float facetBand = smoothstep(0.26, 0.34, ndl1) * 0.58 + smoothstep(0.64, 0.72, ndl1) * 0.42;
        float rimLight = smoothstep(0.48, 0.92, fresnel);

        float flowWave = 0.5 + 0.5 * sin(along * 15.0 + uTime * 6.5 + seed * 6.28318);
        float tipHot = smoothstep(0.26, 0.0, along);

        vec3 col;
        if (vPart < 0.5) {
          vec3 darkBevel = uDeepColor * 0.34;
          vec3 midBevel = mix(uDeepColor * 0.82, uPrimaryColor * 0.92, facetBand);
          vec3 edgeShade = mix(darkBevel, midBevel, smoothstep(0.08, 0.48, spineFactor));
          float fullerCore = smoothstep(0.76, 0.98, spineFactor);
          col = mix(edgeShade, mix(uPrimaryColor * 1.24, uCoreColor * 1.16, 0.45), fullerCore * (0.62 + 0.18 * flowWave));
          col += uPrimaryColor * (0.24 + 0.20 * ndl2) * rimLight;
          col = mix(col, mix(uPrimaryColor * 1.28, uCoreColor * 1.20, 0.42), tipHot * 0.42);
          float runeZone = smoothstep(0.56, 0.67, along) * smoothstep(0.74, 0.68, along);
          float runeDash = smoothstep(0.55, 0.85, sin(along * 52.0 + seed * 12.0));
          col += uAccentColor * runeZone * runeDash * 0.48;
        } else if (vPart < 1.5) {
          vec3 goldShadow = uAccentColor * 0.24 + uDeepColor * 0.08;
          vec3 goldMid = uAccentColor * 0.90;
          vec3 goldSpec = mix(uAccentColor, uCoreColor, 0.32) * 1.22;
          col = mix(goldShadow, goldMid, facetBand);
          col = mix(col, goldSpec, smoothstep(0.66, 0.94, ndl1) * 0.68 + rimLight * 0.36);
        } else {
          col = mix(uPrimaryColor * 1.08, mix(uPrimaryColor * 1.32, uCoreColor * 1.24, 0.45), 0.50 + 0.45 * rimLight);
        }

        float groundSeam = smoothstep(0.18, 0.0, vWorldPos.y) * smoothstep(0.95, 0.99, reveal);
        col += uAccentColor * groundSeam * 0.55;

        if (!gl_FrontFacing) {
          col = mix(uDissolveDeep * 1.25, uSparkColor * 1.38, 0.58);
        }

        col += mix(uPrimaryColor, uAccentColor, 0.36) * chargeFlash * 0.52;
        col += mix(uPrimaryColor, uCoreColor, 0.38) * emergeRim * 1.15;

        if (goldenWash > 0.001) {
          vec3 deepDissolve = uDissolveDeep * 1.12;
          vec3 brightDissolve = uSparkColor * 1.34;
          vec3 moltenRim = mix(deepDissolve * 1.28, brightDissolve + uCoreColor * 0.18, smoothstep(0.25, 0.85, dissolveRim));
          col = mix(col, mix(deepDissolve, uSparkColor * 1.14, facetBand), goldenWash * 0.72);
          col = mix(col, moltenRim, dissolveRim * 0.96);
        }

        col *= uIntensity;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,side:t.DoubleSide,depthWrite:!0,depthTest:!0,transparent:!1})),lt=G(at,ct,40,`swordBlades3D`,0),ut=U(L(u.baseGeos.aura)),dt=new Float32Array(160),en=new t.InstancedBufferAttribute(dt,4);en.setUsage(t.DynamicDrawUsage),ut.setAttribute(`aAuraState`,en);let tn=G(ut,W(new t.ShaderMaterial({uniforms:j(),vertexShader:`
      attribute vec4 aAuraState;
      varying vec2 vUv;
      varying vec4 vState;
      varying float vViewFactor;
      varying float vWorldY;

      void main() {
        vUv = uv;
        vState = aAuraState;

        mat4 m = modelMatrix * instanceMatrix;
        vec3 tipW = m[3].xyz;
        vec3 axisZ = m[2].xyz;
        float lenZ = length(axisZ);
        vec3 dirZ = axisZ / max(lenZ, 1e-4);
        float widthScale = length(m[0].xyz);

        vec3 spinePos = tipW + axisZ * position.z;
        vec3 toCam = cameraPosition - spinePos;
        toCam /= max(length(toCam), 1e-5);
        vec3 right = cross(dirZ, toCam);
        float sinAngle = length(right);
        vViewFactor = smoothstep(0.14, 0.38, sinAngle);
        right = sinAngle > 1e-4 ? (right / sinAngle) : vec3(1.0, 0.0, 0.0);

        vec3 worldPos = spinePos + right * (position.x * widthScale);
        vWorldY = worldPos.y;
        gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
      }
    `,fragmentShader:`
      uniform float uTime;
      uniform vec3 uCoreColor;
      uniform vec3 uPrimaryColor;
      uniform vec3 uAccentColor;
      uniform vec3 uDeepColor;
      uniform vec3 uSparkColor;
      uniform vec3 uDissolveDeep;
      uniform float uIntensity;
      uniform sampler2D uNoiseTex;

      varying vec2 vUv;
      varying vec4 vState;
      varying float vViewFactor;
      varying float vWorldY;

      ${D}

      void main() {
        if (vWorldY < 0.0) discard;

        float reveal = vState.x;
        float dissolveHeadCut = vState.y;
        float weight = vState.z;
        float seed = vState.w;
        if (reveal <= 0.002 || dissolveHeadCut >= 1.11 || weight <= 0.002 || vViewFactor <= 0.002) discard;

        float along = vUv.y;
        float xDist = abs(vUv.x - 0.5) * 2.0;

        float quadMargin = smoothstep(-0.17, -0.02, along) * smoothstep(1.07, 0.96, along) * smoothstep(1.0, 0.80, xDist);
        if (quadMargin <= 0.002) discard;

        float revealMask = smoothstep(reveal + 0.03, reveal - 0.05, along);

        float dissolveMask = 1.0;
        if (dissolveHeadCut > 0.002) {
          float n = texture2D(uNoiseTex, vec2(along * 0.82 + seed * 1.14, vUv.x * 0.50 - uTime * 0.17)).r;
          float cut = dissolveHeadCut + (n - 0.5) * 0.13;
          dissolveMask = smoothstep(cut - 0.02, cut + 0.06, along);
        }

        float tipTaper = smoothstep(-0.12, 0.24, along);
        float tailTaper = smoothstep(1.04, 0.84, along);
        float bladeWidth = mix(0.018, 0.44, tipTaper) * tailTaper;
        float guardFlare = exp(-sq((along - 0.74) / 0.048)) * 0.72 * smoothstep(0.65, 0.85, reveal);
        float targetHalfW = max(bladeWidth, guardFlare);

        float softAura = exp(-sq(xDist / max(targetHalfW * 0.92, 0.025)));
        float razorEdge = exp(-sq(xDist / max(targetHalfW * 0.34, 0.015)));
        float tipPoint = exp(-sq((along - 0.01) / 0.085)) * exp(-sq(xDist / 0.18));

        float shimmer = 0.84 + 0.16 * sin(along * 22.0 + uTime * 8.5 + seed * 6.28318);
        float alpha = (softAura * 0.34 + razorEdge * 0.22 + tipPoint * 0.46)
          * revealMask * dissolveMask * quadMargin * vViewFactor * shimmer * weight;

        float goldMode = smoothstep(0.01, 0.22, dissolveHeadCut);
        float dEdge = dissolveHeadCut > 0.004
          ? exp(-sq((along - dissolveHeadCut) / 0.075)) * exp(-sq(xDist / 0.46)) * 0.38 * quadMargin * vViewFactor * weight
          : 0.0;
        alpha += dEdge;

        if (alpha < 0.004) discard;

        vec3 baseCol = mix(uDeepColor, uPrimaryColor, smoothstep(0.15, 0.70, softAura));
        baseCol = mix(baseCol, uAccentColor * 1.15, guardFlare * 0.65);
        baseCol = mix(baseCol, mix(uPrimaryColor * 1.26, uCoreColor * 1.14, 0.40), clamp(razorEdge * 0.40 + tipPoint * 0.60, 0.0, 1.0));
        vec3 goldAura = mix(uDissolveDeep * 1.18, uSparkColor * 1.32, smoothstep(0.2, 0.8, softAura + dEdge));
        vec3 col = mix(baseCol, goldAura, goldMode) * uIntensity * 0.78;

        gl_FragColor = vec4(col * alpha, alpha);
        #include <colorspace_fragment>
      }
    `,transparent:!0,depthWrite:!1,depthTest:!0,blending:t.AdditiveBlending,side:t.DoubleSide})),40,`swordSpriteAura`,5),nn=U(L(u.baseGeos.unitQuad)),rn=new Float32Array(160),an=new t.InstancedBufferAttribute(rn,4);an.setUsage(t.DynamicDrawUsage),nn.setAttribute(`aPortalState`,an);let on=G(nn,W(new t.ShaderMaterial({uniforms:{...j(),uPortalAtlas:oe},vertexShader:`
      attribute vec4 aPortalState;
      varying vec2 vUv;
      varying vec4 vState;
      void main() {
        vUv = uv;
        vState = aPortalState;
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,fragmentShader:`
      uniform vec3 uCoreColor;
      uniform vec3 uPrimaryColor;
      uniform vec3 uAccentColor;
      uniform vec3 uDeepColor;
      uniform vec3 uSparkColor;
      uniform vec3 uDissolveDeep;
      uniform float uIntensity;
      uniform sampler2D uPortalAtlas;
      varying vec2 vUv;
      varying vec4 vState;

      void main() {
        float openA = vState.x;
        float spin = vState.y;
        float pulse = vState.z;
        float seed = vState.w;
        if (openA <= 0.004) discard;

        vec2 p = vUv - 0.5;
        float r2 = dot(p, p);
        if (r2 > 0.25) discard;
        float r = sqrt(r2) * 2.0;

        // Counter-rotating golden outer filigree & electric cyan inner sacred geometry (2 mipmapped taps!)
        float aG = spin * 0.55 + seed * 6.2831853;
        float cG = cos(aG), sG = sin(aG);
        vec2 uvGold = vec2(p.x * cG - p.y * sG, p.x * sG + p.y * cG) + 0.5;

        float aC = -spin * 0.95 + seed * 3.1415926;
        float cC = cos(aC), sC = sin(aC);
        vec2 uvCyan = vec2(p.x * cC - p.y * sC, p.x * sC + p.y * cC) + 0.5;

        vec3 texGold = texture2D(uPortalAtlas, uvGold).rgb;
        float rawCyan = texture2D(uPortalAtlas, uvCyan).g;

        float satMask = smoothstep(0.08, 0.42, texGold.b);
        float satJewel = smoothstep(0.62, 0.92, texGold.b);
        float centerRift = exp(-r * r * 20.0);

        float goldLift = smoothstep(0.03, 0.72, texGold.r);
        float goldMask = clamp(goldLift * 1.28, 0.0, 1.38);
        float cyanMask = clamp(smoothstep(0.03, 0.78, rawCyan) * (1.0 - satMask * 0.88) * 1.16 + centerRift * 0.58, 0.0, 1.32);

        float darkDisc = smoothstep(0.954, 0.880, r) * (0.48 + 0.22 * exp(-r * r * 3.2));
        float lineEnergy = clamp(goldMask + cyanMask, 0.0, 1.0);
        float edgeCut = smoothstep(0.995, 0.962, r);
        float alpha = clamp((lineEnergy * 0.98 + darkDisc * 0.72) * edgeCut * openA, 0.0, 0.98);
        if (alpha < 0.006) discard;

        vec3 voidBg = uDeepColor * 0.24;
        vec3 col = mix(voidBg, uPrimaryColor * 1.24, clamp(cyanMask * 0.94, 0.0, 1.0));
        col = mix(col, uAccentColor * 1.22, clamp(goldMask * 0.94, 0.0, 1.0));
        col += uPrimaryColor * (centerRift * 0.42 + rawCyan * centerRift * 0.32);
        col += uCoreColor * (satJewel * 0.26 + exp(-r * r * 68.0) * 0.14);
        col *= uIntensity * (0.96 + pulse * 0.34);

        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }
    `,transparent:!0,depthWrite:!1,depthTest:!0,blending:t.NormalBlending,side:t.DoubleSide})),40,`summonPortals`,3),sn=U(L(u.baseGeos.unitQuad)),cn=new Float32Array(160),ln=new t.InstancedBufferAttribute(cn,4);ln.setUsage(t.DynamicDrawUsage),sn.setAttribute(`aDepthState`,ln);let un=G(sn,W(new t.ShaderMaterial({uniforms:{...j(),uRadialAtlas:se},vertexShader:`
      attribute vec4 aDepthState;
      varying vec2 vUv;
      varying vec4 vState;
      void main() {
        vUv = uv;
        vState = aDepthState;
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,fragmentShader:`
      uniform vec3 uCoreColor;
      uniform vec3 uPrimaryColor;
      uniform vec3 uAccentColor;
      uniform float uIntensity;
      uniform sampler2D uRadialAtlas;
      varying vec2 vUv;
      varying vec4 vState;

      void main() {
        float openA = vState.x;
        float spin = vState.y;
        float pulse = vState.z;
        if (openA <= 0.004) discard;

        vec2 p = vUv - 0.5;
        float r2 = dot(p, p);
        if (r2 > 0.25 || r2 < 0.032) discard;

        float c1 = cos(spin), s1 = sin(spin);
        vec2 uv1 = vec2(p.x * c1 - p.y * s1, p.x * s1 + p.y * c1) + 0.5;
        float c2 = cos(-spin * 1.5), s2 = sin(-spin * 1.5);
        vec2 uv2 = vec2(p.x * c2 - p.y * s2, p.x * s2 + p.y * c2) + 0.5;

        float outerPat = texture2D(uRadialAtlas, uv1).r;
        float innerPat = texture2D(uRadialAtlas, uv2).g;
        float pat = clamp(outerPat * 1.12 + innerPat * 0.88, 0.0, 1.0);
        float alpha = pat * smoothstep(0.25, 0.22, r2) * openA * 0.90;
        if (alpha < 0.005) discard;

        vec3 col = mix(uPrimaryColor * 1.22, uAccentColor * 1.30, clamp(outerPat * 1.1, 0.0, 1.0));
        col += mix(uPrimaryColor, uCoreColor, 0.35) * (outerPat * 0.22 + pulse * 0.30);
        col *= uIntensity * 0.92;
        gl_FragColor = vec4(col * alpha, alpha);
        #include <colorspace_fragment>
      }
    `,transparent:!0,depthWrite:!1,depthTest:!0,blending:t.AdditiveBlending,side:t.DoubleSide})),40,`portalDepthRings`,4),K=it(`tipGlintStars`,40,9,W(new t.ShaderMaterial({uniforms:j(),vertexShader:`
      attribute vec4 aPosSize;
      attribute vec4 aGlintState;
      varying vec2 vUv;
      varying vec4 vState;
      void main() {
        vUv = uv;
        vState = aGlintState;
        vec4 centerW = modelMatrix * vec4(aPosSize.xyz, 1.0);
        float groupScale = length(modelMatrix[0].xyz);
        float s = aPosSize.w * groupScale;
        float c = cos(aGlintState.y);
        float sn = sin(aGlintState.y);
        vec2 rotP = vec2(position.x * c - position.y * sn, position.x * sn + position.y * c) * s;
        vec4 mvPos = viewMatrix * centerW;
        mvPos.xy += rotP;
        gl_Position = projectionMatrix * mvPos;
      }
    `,fragmentShader:`
      uniform vec3 uCoreColor;
      uniform vec3 uPrimaryColor;
      uniform vec3 uAccentColor;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec4 vState;
      void main() {
        float a = vState.x;
        if (a <= 0.004) discard;
        vec2 p = (vUv - 0.5) * 2.0;
        float r2 = dot(p, p);
        if (r2 > 1.0) discard;
        float hSpike = exp(-abs(p.y) * 16.0) * exp(-abs(p.x) * 2.4);
        float vSpike = exp(-abs(p.x) * 16.0) * exp(-abs(p.y) * 2.4);
        float diag = exp(-abs(p.x + p.y) * 14.0) * exp(-abs(p.x - p.y) * 4.8) * 0.30
                   + exp(-abs(p.x - p.y) * 14.0) * exp(-abs(p.x + p.y) * 4.8) * 0.30;
        float core = exp(-r2 * 18.0);
        float shape = (hSpike + vSpike + diag + core * 1.05) * smoothstep(1.0, 0.52, r2);
        float alpha = clamp(shape * a, 0.0, 1.0);
        if (alpha < 0.004) discard;
        vec3 col = mix(uPrimaryColor, uAccentColor, vState.z);
        col = mix(col * 1.20, mix(col * 1.35, uCoreColor * 1.40, 0.42), clamp(core + (hSpike + vSpike) * 0.42, 0.0, 1.0));
        col *= uIntensity;
        gl_FragColor = vec4(col * alpha, alpha);
        #include <colorspace_fragment>
      }
    `,transparent:!0,depthWrite:!1,depthTest:!0,blending:t.AdditiveBlending,side:t.DoubleSide})),`aGlintState`),dn=U(L(u.baseGeos.axialQuad)),er=new Float32Array(160),tr=new t.InstancedBufferAttribute(er,4);tr.setUsage(t.DynamicDrawUsage),dn.setAttribute(`aSightState`,tr);let nr=G(dn,W(new t.ShaderMaterial({uniforms:j(),vertexShader:`
      attribute vec4 aSightState;
      varying vec2 vUv;
      varying vec4 vState;
      void main() {
        vUv = uv;
        vState = aSightState;
        mat4 m = modelMatrix * instanceMatrix;
        vec3 tipW = m[3].xyz;
        vec3 axisZ = m[2].xyz;
        float lenZ = length(axisZ);
        vec3 dirZ = axisZ / max(lenZ, 1e-4);
        float widthScale = length(m[0].xyz);
        vec3 spinePos = tipW + axisZ * position.z;
        vec3 toCam = cameraPosition - spinePos;
        toCam /= max(length(toCam), 1e-5);
        vec3 right = cross(dirZ, toCam);
        float rl = length(right);
        right = rl > 1e-4 ? (right / rl) : vec3(1.0, 0.0, 0.0);
        vec3 worldPos = spinePos + right * (position.x * widthScale);
        gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
      }
    `,fragmentShader:`
      uniform float uTime;
      uniform vec3 uCoreColor;
      uniform vec3 uPrimaryColor;
      uniform vec3 uAccentColor;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec4 vState;
      void main() {
        float a = vState.x;
        float lockBoost = vState.y;
        float seed = vState.w;
        if (a <= 0.003) discard;

        float xDist = abs(vUv.x - 0.5) * 2.0;
        float lineCore = exp(-xDist * xDist * 13.0);
        float endFade = smoothstep(0.0, 0.05, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
        float pulse = 0.62 + 0.38 * sin(vUv.y * 26.0 + uTime * 12.0 + seed * 6.28318);
        float alpha = lineCore * endFade * pulse * a;
        if (alpha < 0.003) discard;

        vec3 col = mix(uPrimaryColor * 1.15, uAccentColor * 1.35, lockBoost);
        col = mix(col, uCoreColor * 1.35, lineCore * (0.38 + lockBoost * 0.42));
        col *= uIntensity * (0.78 + lockBoost * 0.65);
        gl_FragColor = vec4(col * alpha, alpha);
        #include <colorspace_fragment>
      }
    `,transparent:!0,depthWrite:!1,depthTest:!0,blending:t.AdditiveBlending,side:t.DoubleSide})),40,`aimSightlines`,3),rr=U(L(u.baseGeos.horizQuad)),ir=new Float32Array(160),ar=new t.InstancedBufferAttribute(ir,4);ar.setUsage(t.DynamicDrawUsage),rr.setAttribute(`aCrackState`,ar);let or=G(rr,W(new t.ShaderMaterial({uniforms:{...j(),uRadialAtlas:se},vertexShader:`
      attribute vec4 aCrackState;
      varying vec2 vUv;
      varying vec4 vState;
      void main() {
        vUv = uv;
        vState = aCrackState;
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,fragmentShader:`
      uniform vec3 uCoreColor;
      uniform vec3 uPrimaryColor;
      uniform vec3 uAccentColor;
      uniform vec3 uSparkColor;
      uniform vec3 uDissolveDeep;
      uniform float uIntensity;
      uniform sampler2D uRadialAtlas;
      varying vec2 vUv;
      varying vec4 vState;

      void main() {
        float a = vState.x;
        if (a <= 0.004) discard;

        vec2 p = (vUv - 0.5) * 2.0;
        float r2 = dot(p, p);
        if (r2 > 1.0) discard;

        float hot = vState.y;
        float goldShift = vState.z;
        float bakedCrack = texture2D(uRadialAtlas, vUv).b;
        float entryPit = exp(-r2 * 14.0);
        float scorch = exp(-r2 * 4.5) * 0.44;

        float cracks = clamp(bakedCrack * 1.12 + entryPit * 0.90, 0.0, 1.0);
        float alpha = clamp((cracks * 0.92 + scorch * 0.50) * smoothstep(1.0, 0.62, r2) * a, 0.0, 0.94);
        if (alpha < 0.006) discard;

        vec3 scorchCol = vec3(0.04, 0.05, 0.10);
        vec3 hitVein = mix(uPrimaryColor * 1.18, uAccentColor * 1.26, 0.42 + hot * 0.30);
        vec3 goldVein = mix(uDissolveDeep * 1.26, uSparkColor * 1.38, 0.58);
        vec3 veinCol = mix(hitVein, goldVein, goldShift);
        vec3 col = mix(scorchCol, veinCol, clamp(cracks * 1.15, 0.0, 1.0));
        col += uCoreColor * (entryPit * (0.45 + hot * 0.55));
        col *= uIntensity * 0.92;

        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }
    `,transparent:!0,depthWrite:!1,depthTest:!0,blending:t.NormalBlending,side:t.FrontSide})),40,`groundImpactCracks`,1),sr=U(L(u.baseGeos.horizQuad)),cr=new Float32Array(160),lr=new t.InstancedBufferAttribute(cr,4);lr.setUsage(t.DynamicDrawUsage),sr.setAttribute(`aRippleState`,lr);let ur=G(sr,W(new t.ShaderMaterial({uniforms:j(),vertexShader:`
      attribute vec4 aRippleState;
      varying vec2 vUv;
      varying vec4 vState;
      void main() {
        vUv = uv;
        vState = aRippleState;
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,fragmentShader:`
      uniform vec3 uCoreColor;
      uniform vec3 uPrimaryColor;
      uniform vec3 uAccentColor;
      uniform float uIntensity;
      uniform sampler2D uNoiseTex;
      varying vec2 vUv;
      varying vec4 vState;

      ${D}

      void main() {
        float a = vState.x;
        if (a <= 0.004) discard;
        vec2 p = (vUv - 0.5) * 2.0;
        float r2 = dot(p, p);
        if (r2 > 1.0 || r2 < 0.30) discard;
        float r = sqrt(r2);

        float age = vState.y;
        float seed = vState.z;
        vec2 nSample = texture2D(uNoiseTex, vUv * 1.45 + vec2(seed * 1.7, -age * 0.32)).rg;
        float waveR = 0.88 + (nSample.r - 0.5) * 0.045;
        float razorCrest = exp(-sq((r - waveR) / (0.026 + age * 0.016)));
        float innerEcho = exp(-sq((r - (waveR - 0.14)) / 0.018)) * 0.52 * (0.45 + 0.55 * nSample.g);
        float arcAccent = 0.55 + 0.45 * sin((p.x * 2.2 - p.y * 1.8) + seed * 9.0 - age * 4.0);
        float alpha = (razorCrest * arcAccent + innerEcho) * smoothstep(0.99, 0.92, r) * a;
        if (alpha < 0.006) discard;

        vec3 col = mix(uPrimaryColor * 1.45, uAccentColor * 1.44, clamp(innerEcho * 1.05 + age * 0.30, 0.0, 1.0));
        col = mix(col, mix(uPrimaryColor * 1.45, uCoreColor * 1.42, 0.42), clamp(razorCrest * 0.46, 0.0, 1.0));
        col *= uIntensity * 0.96;
        gl_FragColor = vec4(col * alpha, alpha);
        #include <colorspace_fragment>
      }
    `,transparent:!0,depthWrite:!1,depthTest:!0,blending:t.AdditiveBlending,side:t.FrontSide})),40,`groundShockRipples`,2),dr=U(L(u.baseGeos.axialQuad)),ei=new Float32Array(160),ti=new t.InstancedBufferAttribute(ei,4);ti.setUsage(t.DynamicDrawUsage),dr.setAttribute(`aStreakState`,ti);let ni=G(dr,W(new t.ShaderMaterial({uniforms:j(),vertexShader:`
      attribute vec4 aStreakState;
      varying vec2 vUv;
      varying vec4 vState;
      varying float vWorldY;
      void main() {
        vUv = uv;
        vState = aStreakState;
        mat4 m = modelMatrix * instanceMatrix;
        vec3 tipW = m[3].xyz;
        vec3 axisZ = m[2].xyz;
        float lenZ = length(axisZ);
        vec3 dirZ = axisZ / max(lenZ, 1e-4);
        float widthScale = length(m[0].xyz);
        vec3 spinePos = tipW + axisZ * position.z;
        vec3 toCam = cameraPosition - spinePos;
        toCam /= max(length(toCam), 1e-5);
        vec3 right = cross(dirZ, toCam);
        float rl = length(right);
        right = rl > 1e-4 ? (right / rl) : vec3(1.0, 0.0, 0.0);
        vec3 worldPos = spinePos + right * (position.x * widthScale);
        vWorldY = worldPos.y;
        gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
      }
    `,fragmentShader:`
      uniform float uTime;
      uniform vec3 uCoreColor;
      uniform vec3 uPrimaryColor;
      uniform vec3 uAccentColor;
      uniform vec3 uDeepColor;
      uniform float uIntensity;
      uniform sampler2D uNoiseTex;
      varying vec2 vUv;
      varying vec4 vState;
      varying float vWorldY;

      ${D}

      void main() {
        if (vWorldY < 0.0) discard;
        float a = vState.x;
        float seed = vState.w;
        if (a <= 0.004) discard;

        float along = clamp(vUv.y, 0.0, 1.0);
        float xDist = abs(vUv.x - 0.5) * 2.0;

        float widthProf = mix(0.82, 0.24, along) * smoothstep(0.0, 0.035, along);
        float xn = xDist / max(widthProf, 0.05);

        float n = texture2D(uNoiseTex, vec2(along * 0.72 - uTime * 2.2, vUv.x * 1.2 + seed * 1.7)).b;
        float sideLines = exp(-sq((abs(xn) - 0.54) / 0.14)) * 0.58;
        float coreBeam = exp(-xn * xn * 5.6);
        float outerWake = exp(-xn * xn * 2.4) * (0.55 + 0.45 * n);
        float invA = 1.0 - along;
        float lenEnv = smoothstep(0.0, 0.03, along) * invA * (1.0 - 0.16 * along);

        float alpha = (coreBeam * 1.15 + sideLines + outerWake * 0.54) * lenEnv * smoothstep(1.0, 0.85, xDist) * a;
        if (alpha < 0.004) discard;

        vec3 col = mix(uDeepColor * 0.85, uPrimaryColor * 1.32, clamp(outerWake + sideLines, 0.0, 1.0));
        col = mix(col, mix(uPrimaryColor * 1.48, uCoreColor * 1.38, 0.42), clamp(coreBeam * 0.82, 0.0, 1.0));
        col += uAccentColor * smoothstep(0.45, 0.0, along) * coreBeam * 0.30;
        col *= uIntensity * 0.96;

        gl_FragColor = vec4(col * alpha, alpha);
        #include <colorspace_fragment>
      }
    `,transparent:!0,depthWrite:!1,depthTest:!0,blending:t.AdditiveBlending,side:t.DoubleSide})),40,`flightStreakRibbons`,6),ri=U(L(u.baseGeos.cone)),ii=new Float32Array(160),ai=new t.InstancedBufferAttribute(ii,4);ai.setUsage(t.DynamicDrawUsage),ri.setAttribute(`aConeState`,ai);let oi=G(ri,W(new t.ShaderMaterial({uniforms:j(),vertexShader:`
      attribute float aRingId;
      attribute vec4 aConeState;
      varying vec2 vUv;
      varying float vRingId;
      varying vec4 vState;
      varying float vWorldY;
      void main() {
        vUv = uv;
        vRingId = aRingId;
        vState = aConeState;
        vec3 pos = position;
        float age = aConeState.y;
        if (aRingId < 1.5) {
          float ringScale = aRingId > 0.5 ? mix(0.62, 1.18, age) : mix(0.52, 1.28, age);
          pos.xy *= ringScale;
          pos.z -= aRingId * age * 0.42;
        } else {
          pos.xy *= mix(0.56, 1.12, age);
          pos.z *= mix(0.85, 1.30, age);
        }
        vec4 wp = modelMatrix * instanceMatrix * vec4(pos, 1.0);
        vWorldY = wp.y;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,fragmentShader:`
      uniform vec3 uCoreColor;
      uniform vec3 uPrimaryColor;
      uniform vec3 uAccentColor;
      uniform vec3 uDeepColor;
      uniform vec3 uSparkColor;
      uniform vec3 uDissolveDeep;
      uniform float uIntensity;
      varying vec2 vUv;
      varying float vRingId;
      varying vec4 vState;
      varying float vWorldY;

      ${D}

      void main() {
        if (vWorldY < 0.0) discard;
        float a = vState.x;
        float age = vState.y;
        float seed = vState.z;
        if (a <= 0.004) discard;

        float u = vUv.x;
        float v = vUv.y;

        if (vRingId > 1.5) {
          float xDist = abs(u - 0.5) * 2.0;
          float coreLine = exp(-xDist * xDist * 7.5);
          float lenEnv = smoothstep(0.0, 0.14, v) * smoothstep(1.0, 0.25, v);
          float alpha = coreLine * lenEnv * 0.88 * a;
          if (alpha < 0.008) discard;
          vec3 col = mix(uPrimaryColor * 1.45, uCoreColor * 1.65, coreLine * 0.65);
          col = mix(col, uAccentColor * 1.45, smoothstep(0.35, 0.90, v) * 0.45);
          col *= uIntensity * 0.96;
          gl_FragColor = vec4(col * alpha, alpha);
          #include <colorspace_fragment>
          return;
        }

        float spin = age * (vRingId > 0.5 ? -0.95 : 1.15) + seed * 6.28318;
        float sweepWave = 0.5 + 0.5 * sin((u * 6.28318 + spin) * 2.0);
        float crescent = smoothstep(0.04 + age * 0.30, 0.34 + age * 0.26, sweepWave);
        float thickness = mix(0.55, 1.0, sweepWave);

        float innerRazor = exp(-sq((v - 0.16) / (0.075 * thickness + 0.025)));
        float outerBlade = exp(-sq((v - 0.36) / (0.20 * thickness + 0.04))) * 0.58;
        float cleanMask = smoothstep(0.0, 0.06, v) * smoothstep(1.0, 0.68, v);

        float ringWeight = vRingId > 0.5 ? 0.84 : 1.0;
        float alpha = (innerRazor * 1.15 + outerBlade) * mix(0.24, 1.0, crescent) * cleanMask * ringWeight * a;
        if (alpha < 0.008) discard;

        vec3 primaryRingCol = mix(uDeepColor * 0.65 + uPrimaryColor * 1.25, uPrimaryColor * 1.55, clamp(outerBlade + innerRazor * 0.5, 0.0, 1.0));
        vec3 echoRingCol = mix(uAccentColor * 1.38, uSparkColor * 1.58, clamp(innerRazor, 0.0, 1.0));
        vec3 col = vRingId > 0.5 ? echoRingCol : primaryRingCol;
        col = mix(col, uCoreColor * 1.65, clamp(innerRazor * 0.60, 0.0, 1.0));
        col *= uIntensity * 1.02;
        gl_FragColor = vec4(col * alpha, alpha);
        #include <colorspace_fragment>
      }
    `,transparent:!0,depthWrite:!1,depthTest:!0,blending:t.AdditiveBlending,side:t.DoubleSide})),40,`supersonicCones`,7),q=it(`impactCoreFlashes`,40,10,W(new t.ShaderMaterial({uniforms:j(),vertexShader:`
      attribute vec4 aPosSize;
      attribute vec4 aFlashState;
      varying vec2 vUv;
      varying vec4 vState;
      varying float vWorldY;
      void main() {
        vUv = uv;
        vState = aFlashState;
        vec4 cw = modelMatrix * vec4(aPosSize.xyz, 1.0);
        float groupScale = length(modelMatrix[0].xyz);
        float c = cos(aFlashState.y);
        float s = sin(aFlashState.y);
        vec2 rp = vec2(position.x * c - position.y * s, position.x * s + position.y * c) * (aPosSize.w * groupScale);
        vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        vec3 camUp = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vec3 wp = cw.xyz + camRight * rp.x + camUp * rp.y;
        vWorldY = wp.y;
        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
      }
    `,fragmentShader:`
      uniform vec3 uCoreColor;
      uniform vec3 uPrimaryColor;
      uniform vec3 uAccentColor;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec4 vState;
      varying float vWorldY;

      void main() {
        if (vWorldY < 0.0) discard;
        float a = vState.x * smoothstep(0.0, 0.14, vWorldY);
        if (a <= 0.004) discard;
        vec2 p = (vUv - 0.5) * 2.0;
        float r2 = dot(p, p);
        if (r2 > 1.0) discard;
        float r = sqrt(r2);
        float ang = r > 1e-4 ? atan(p.y, p.x) : 0.0;

        float c4 = cos(ang * 4.0);
        float c42 = c4 * c4;
        float c46 = c42 * c42 * c42;
        float c7 = cos(ang * 7.0 + 0.9);
        float c72 = c7 * c7;
        float c74 = c72 * c72;
        float rays = c46 * 0.85 + (c74 * c74) * 0.52;

        float age = vState.z;
        float rayShape = rays * exp(-r * (2.6 + age * 2.2));
        float hotCore = exp(-r2 * (11.0 + age * 8.0));
        float outerHalo = exp(-r2 * 3.8) * 0.34;

        float alpha = (hotCore * 1.05 + rayShape * 0.85 + outerHalo) * smoothstep(1.0, 0.65, r) * a;
        if (alpha < 0.004) discard;

        vec3 col = mix(uPrimaryColor * 1.24, uAccentColor * 1.32, smoothstep(0.18, 0.68, r));
        col = mix(col, mix(uPrimaryColor * 1.42, uCoreColor * 1.45, 0.48), clamp(hotCore * 0.84 + rayShape * 0.28, 0.0, 1.0));
        col *= uIntensity * 0.92;
        gl_FragColor = vec4(col * alpha, alpha);
        #include <colorspace_fragment>
      }
    `,transparent:!0,depthWrite:!1,depthTest:!0,blending:t.AdditiveBlending,side:t.DoubleSide})),`aFlashState`),si=U(L(u.baseGeos.slashRing)),ci=new Float32Array(160),li=new t.InstancedBufferAttribute(ci,4);li.setUsage(t.DynamicDrawUsage),si.setAttribute(`aRingState`,li);let ui=G(si,W(new t.ShaderMaterial({uniforms:j(),vertexShader:`
      attribute vec4 aRingState;
      varying vec2 vUv;
      varying vec4 vState;
      varying float vWorldY;
      void main() {
        vUv = uv;
        vState = aRingState;
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vWorldY = wp.y;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,fragmentShader:`
      uniform vec3 uCoreColor;
      uniform vec3 uPrimaryColor;
      uniform vec3 uAccentColor;
      uniform vec3 uDeepColor;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec4 vState;
      varying float vWorldY;

      ${D}

      void main() {
        if (vWorldY < 0.0) discard;
        float a = vState.x;
        if (a <= 0.004) discard;
        float age = vState.y;
        float spin = vState.z;
        float seed = vState.w;

        float u = fract(vUv.x + spin);
        float end1 = max(0.22, 0.64 - age * 0.36);
        float arc1 = smoothstep(0.06, 0.14, u) * smoothstep(end1, end1 - 0.14, u);
        float u2 = fract(u + 0.54 + seed * 0.08);
        float end2 = max(0.16, 0.38 - age * 0.24);
        float arc2 = smoothstep(0.04, 0.10, u2) * smoothstep(end2, end2 - 0.10, u2) * 0.72;
        float arcMask = max(arc1, arc2);

        float v = vUv.y;
        float sharpEdge = exp(-sq((v - 0.80) / 0.095));
        float colorTrail = smoothstep(0.15, 0.78, v) * smoothstep(1.0, 0.84, v) * 0.52;

        float alpha = arcMask * (sharpEdge * 0.95 + colorTrail) * smoothstep(0.0, 0.18, vWorldY) * a;
        if (alpha < 0.004) discard;

        vec3 tint = mix(uPrimaryColor * 1.25, uAccentColor * 1.32, seed > 0.5 ? 0.68 : 0.18);
        vec3 col = mix(uDeepColor * 0.9, tint, smoothstep(0.15, 0.75, v));
        col = mix(col, uCoreColor * 1.48, sharpEdge * 0.65);
        col *= uIntensity * 0.95;
        gl_FragColor = vec4(col * alpha, alpha);
        #include <colorspace_fragment>
      }
    `,transparent:!0,depthWrite:!1,depthTest:!0,blending:t.AdditiveBlending,side:t.DoubleSide})),40,`impactSlashRings`,8),di=U(L(u.baseGeos.axialQuad)),ea=new Float32Array(960),ta=new t.InstancedBufferAttribute(ea,4);ta.setUsage(t.DynamicDrawUsage),di.setAttribute(`aNeedleState`,ta);let na=G(di,W(new t.ShaderMaterial({uniforms:j(),vertexShader:`
      attribute vec4 aNeedleState;
      varying vec2 vUv;
      varying vec4 vState;
      varying float vWorldY;
      void main() {
        vUv = uv;
        vState = aNeedleState;
        mat4 m = modelMatrix * instanceMatrix;
        vec3 headW = m[3].xyz;
        vec3 axisZ = m[2].xyz;
        float lenZ = length(axisZ);
        vec3 dirZ = axisZ / max(lenZ, 1e-4);
        float wScale = length(m[0].xyz);
        vec3 spinePos = headW + axisZ * position.z;
        vec3 toCam = cameraPosition - spinePos;
        toCam /= max(length(toCam), 1e-5);
        vec3 right = cross(dirZ, toCam);
        float rl = length(right);
        right = rl > 1e-4 ? (right / rl) : vec3(1.0, 0.0, 0.0);
        vec3 worldPos = spinePos + right * (position.x * wScale);
        vWorldY = worldPos.y;
        gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
      }
    `,fragmentShader:`
      uniform vec3 uCoreColor;
      uniform vec3 uPrimaryColor;
      uniform vec3 uSparkColor;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec4 vState;
      varying float vWorldY;
      void main() {
        if (vWorldY < 0.0) discard;
        float a = vState.x;
        if (a <= 0.004) discard;
        float along = clamp(vUv.y, 0.0, 1.0);
        float xDist = abs(vUv.x - 0.5) * 2.0;

        float widthProf = smoothstep(0.0, 0.16, along) * smoothstep(1.0, 0.14, along);
        float xn = xDist / max(widthProf, 0.06);
        float needleCore = exp(-xn * xn * 3.8);
        float headBright = smoothstep(0.58, 0.04, along);

        float alpha = needleCore * smoothstep(1.0, 0.84, xDist) * smoothstep(0.0, 0.04, along) * smoothstep(1.0, 0.85, along) * a;
        if (alpha < 0.005) discard;

        vec3 col = mix(uPrimaryColor * 1.25, uSparkColor * 1.45, vState.y);
        col = mix(col, uCoreColor * 1.70, headBright * 0.72);
        col *= uIntensity * 1.05;
        gl_FragColor = vec4(col * alpha, alpha);
        #include <colorspace_fragment>
      }
    `,transparent:!0,depthWrite:!1,depthTest:!0,blending:t.AdditiveBlending,side:t.DoubleSide})),240,`impactNeedleSparks`,8),ra=U(L(u.baseGeos.vortex)),ia=W(new t.ShaderMaterial({uniforms:{...j(),uAlpha:{value:0},uPower:{value:0},uDissolve:{value:0},uGoldShift:{value:0}},vertexShader:`
      attribute float aStrand;
      varying vec2 vUv;
      varying float vStrand;
      void main() {
        vUv = uv;
        vStrand = aStrand;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,fragmentShader:`
      uniform float uTime;
      uniform vec3 uCoreColor;
      uniform vec3 uPrimaryColor;
      uniform vec3 uAccentColor;
      uniform vec3 uDeepColor;
      uniform vec3 uSparkColor;
      uniform vec3 uDissolveDeep;
      uniform float uIntensity;
      uniform float uAlpha;
      uniform float uPower;
      uniform float uDissolve;
      uniform float uGoldShift;
      uniform sampler2D uNoiseTex;

      varying vec2 vUv;
      varying float vStrand;

      void main() {
        if (uAlpha <= 0.004) discard;
        float xDist = abs(vUv.x - 0.5) * 2.0;
        float v = vUv.y;
        float n = texture2D(uNoiseTex, vec2(v * 0.78 - uTime * (0.22 + uPower * 0.14), vUv.x * 0.34 + vStrand * 0.91)).r;
        float edge = exp(-xDist * xDist * 5.8);
        float ends = smoothstep(0.0, 0.18, v) * smoothstep(1.0, 0.76, v);
        float streak = smoothstep(0.30, 0.84, n);

        float alpha = edge * ends * (0.38 + 0.62 * streak) * uAlpha;
        if (uDissolve > 0.001) {
          alpha *= smoothstep(uDissolve, uDissolve + 0.22, n);
        }
        if (alpha < 0.004) discard;

        vec3 activeCol = mix(uDeepColor * 0.90, uPrimaryColor * 1.12, streak);
        activeCol = mix(activeCol, uAccentColor * 1.22, smoothstep(0.65, 0.95, streak) * 0.48);
        vec3 goldCol = mix(uDissolveDeep * 1.18, uSparkColor * 1.34, streak);
        vec3 col = mix(activeCol, goldCol, uGoldShift);
        col += uCoreColor * exp(-xDist * xDist * 18.0) * (0.18 + uPower * 0.20);
        col *= uIntensity * 0.70;
        gl_FragColor = vec4(col * alpha, alpha);
        #include <colorspace_fragment>
      }
    `,transparent:!0,depthWrite:!1,depthTest:!0,blending:t.AdditiveBlending,side:t.DoubleSide})),J=new t.Mesh(ra,ia);J.name=`centralEnergyVortex`,J.frustumCulled=!0,J.renderOrder=3,J.visible=!1,p.add(J),et.centralEnergyVortex=J;let aa=U(L(u.baseGeos.domeArc)),oa=W(new t.ShaderMaterial({uniforms:{...j(),uAlpha:{value:0},uSweep:{value:0}},vertexShader:`
      attribute float aArcId;
      varying vec2 vUv;
      varying float vArcId;
      void main() {
        vUv = uv;
        vArcId = aArcId;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,fragmentShader:`
      uniform float uTime;
      uniform vec3 uCoreColor;
      uniform vec3 uPrimaryColor;
      uniform vec3 uAccentColor;
      uniform vec3 uDeepColor;
      uniform float uIntensity;
      uniform float uAlpha;
      uniform float uSweep;
      varying vec2 vUv;
      varying float vArcId;

      void main() {
        if (uAlpha <= 0.004) discard;
        float yDist = abs(vUv.y - 0.5) * 2.0;
        float coreLine = exp(-yDist * yDist * 14.0);
        float softBand = exp(-yDist * yDist * 2.8) * 0.40;

        float isOrbital = vArcId < 2.5 ? 1.0 : 0.0;
        float uFlow = fract(vUv.x + uTime * (isOrbital > 0.5 ? 0.044 : 0.024) * (mod(vArcId, 2.0) < 0.5 ? 1.0 : -1.0));
        float dashes = isOrbital > 0.5
          ? smoothstep(0.28, 0.65, sin(uFlow * 25.13272 + vArcId * 2.1))
          : smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
        float sweepMask = smoothstep(uSweep + 0.08, uSweep - 0.04, vUv.x);

        float alpha = clamp(((coreLine * 0.88 + softBand) * mix(0.12, 1.0, dashes)) * sweepMask * uAlpha, 0.0, 0.82);
        if (alpha < 0.005) discard;

        vec3 col = mix(uDeepColor * 0.85, uPrimaryColor * 1.15, smoothstep(0.15, 0.78, coreLine + softBand));
        col = mix(col, uAccentColor * 1.28, isOrbital > 0.5 ? 0.62 : 0.24);
        col += uCoreColor * coreLine * 0.22;
        col *= uIntensity * 0.84;
        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }
    `,transparent:!0,depthWrite:!1,depthTest:!0,blending:t.NormalBlending,side:t.DoubleSide})),Y=new t.Mesh(aa,oa);Y.name=`domeHaloArcs`,Y.frustumCulled=!0,Y.renderOrder=2,Y.visible=!1,p.add(Y),et.domeHaloArcs=Y;let sa=U(L(u.baseGeos.shard)),ca=new Float32Array(1600),la=new t.InstancedBufferAttribute(ca,4);la.setUsage(t.DynamicDrawUsage),sa.setAttribute(`aShardState`,la);let ua=G(sa,W(new t.ShaderMaterial({uniforms:j(),vertexShader:`
      attribute vec4 aShardState;
      varying vec4 vState;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      void main() {
        vState = aShardState;
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vec3 nW = mat3(modelMatrix) * mat3(instanceMatrix) * normal;
        vNormalW = nW / max(length(nW), 1e-5);
        vec3 vd = cameraPosition - wp.xyz;
        vViewDir = vd / max(length(vd), 1e-5);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,fragmentShader:`
      uniform vec3 uCoreColor;
      uniform vec3 uDissolveDeep;
      uniform vec3 uSparkColor;
      uniform float uIntensity;
      varying vec4 vState;
      varying vec3 vNormalW;
      varying vec3 vViewDir;

      ${D}

      void main() {
        float a = vState.x;
        if (a <= 0.005) discard;
        float hotness = vState.y;
        float twinkle = vState.z;
        float seed = vState.w;

        vec3 N = safeNorm(vNormalW) * (gl_FrontFacing ? 1.0 : -1.0);
        vec3 V = safeNorm(vViewDir);
        float ndl = clamp(dot(N, vec3(0.4237, 0.8003, 0.4237)) * 0.5 + 0.5, 0.0, 1.0);
        float glint = ndl * ndl;
        float f = 1.0 - clamp(abs(dot(N, V)), 0.0, 1.0);
        float fresnel = f * sqrt(f);

        vec3 shardShadow = uDissolveDeep * 0.56;
        vec3 shardRich = mix(uDissolveDeep * 1.12, uSparkColor * 1.24, 0.35 + 0.65 * seed);
        vec3 shardBright = mix(uSparkColor * 1.40, uCoreColor * 1.30, 0.22);
        vec3 col = mix(shardShadow, shardRich, 0.30 + 0.70 * ndl);
        col = mix(col, shardBright, hotness * 0.55 + glint * 0.45 * twinkle);
        col += uSparkColor * fresnel * 0.48 * twinkle;
        col *= uIntensity * 0.96;

        gl_FragColor = vec4(col, a);
        #include <colorspace_fragment>
      }
    `,transparent:!0,depthWrite:!1,depthTest:!0,blending:t.NormalBlending,side:t.DoubleSide})),400,`dissolveRimEmbers`,10),X=it(`dissolveSparkDust`,280,9,W(new t.ShaderMaterial({uniforms:j(),vertexShader:`
      attribute vec4 aPosSize;
      attribute vec4 aDustState;
      varying vec2 vUv;
      varying vec4 vState;
      void main() {
        vUv = uv;
        vState = aDustState;
        vec4 cw = modelMatrix * vec4(aPosSize.xyz, 1.0);
        float groupScale = length(modelMatrix[0].xyz);
        vec4 mv = viewMatrix * cw;
        mv.xy += position.xy * (aPosSize.w * groupScale);
        gl_Position = projectionMatrix * mv;
      }
    `,fragmentShader:`
      uniform vec3 uDissolveDeep;
      uniform vec3 uSparkColor;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec4 vState;
      void main() {
        float a = vState.x;
        if (a <= 0.004) discard;
        vec2 p = (vUv - 0.5) * 2.0;
        float r2 = dot(p, p);
        if (r2 > 1.0) discard;
        float orb = exp(-r2 * 5.0);
        float diamond = exp(-(abs(p.x) + abs(p.y)) * 5.6) * 0.72;
        float alpha = (orb * 0.58 + diamond * 0.65) * smoothstep(1.0, 0.38, r2) * a * vState.z;
        if (alpha < 0.004) discard;

        vec3 deepMote = uDissolveDeep * 1.24;
        vec3 col = mix(deepMote, uSparkColor * 1.38, vState.y);
        col += uSparkColor * diamond * 0.45;
        col *= uIntensity * 0.92;
        gl_FragColor = vec4(col * alpha, alpha);
        #include <colorspace_fragment>
      }
    `,transparent:!0,depthWrite:!1,depthTest:!0,blending:t.AdditiveBlending,side:t.DoubleSide})),`aDustState`),Z=it(`ambientStarField`,120,4,W(new t.ShaderMaterial({uniforms:j(),vertexShader:`
      attribute vec4 aPosSize;
      attribute vec4 aStarState;
      varying vec2 vUv;
      varying vec4 vState;
      void main() {
        vUv = uv;
        vState = aStarState;
        vec4 cw = modelMatrix * vec4(aPosSize.xyz, 1.0);
        float groupScale = length(modelMatrix[0].xyz);
        vec4 mv = viewMatrix * cw;
        mv.xy += position.xy * (aPosSize.w * groupScale);
        gl_Position = projectionMatrix * mv;
      }
    `,fragmentShader:`
      uniform vec3 uCoreColor;
      uniform vec3 uPrimaryColor;
      uniform vec3 uSparkColor;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec4 vState;
      void main() {
        float a = vState.x;
        if (a <= 0.004) discard;
        vec2 p = (vUv - 0.5) * 2.0;
        float r2 = dot(p, p);
        if (r2 > 1.0) discard;
        float crossS = exp(-abs(p.y) * 12.0) * exp(-abs(p.x) * 2.8)
                     + exp(-abs(p.x) * 12.0) * exp(-abs(p.y) * 2.8);
        float glow = exp(-r2 * 6.8) * 0.50;
        float alpha = (crossS * 0.70 + glow) * smoothstep(1.0, 0.42, r2) * a * vState.z;
        if (alpha < 0.004) discard;
        vec3 col = mix(uPrimaryColor * 1.12, uSparkColor * 1.32, vState.y);
        col = mix(col, uCoreColor * 1.42, clamp(crossS * 0.55 + glow * 0.42, 0.0, 1.0));
        col *= uIntensity * 0.85;
        gl_FragColor = vec4(col * alpha, alpha);
        #include <colorspace_fragment>
      }
    `,transparent:!0,depthWrite:!1,depthTest:!0,blending:t.AdditiveBlending,side:t.DoubleSide})),`aStarState`),da=lt.instanceMatrix.array,eo=tn.instanceMatrix.array,to=on.instanceMatrix.array,no=un.instanceMatrix.array,ro=nr.instanceMatrix.array,io=or.instanceMatrix.array,ao=ur.instanceMatrix.array,oo=ni.instanceMatrix.array,so=oi.instanceMatrix.array,co=ui.instanceMatrix.array,lo=na.instanceMatrix.array,uo=ua.instanceMatrix.array,es=new Float32Array(40),ts=new Float32Array(40),ns=new Float32Array(40),rs=new Float32Array(40),is=new t.Quaternion,as=new t.Vector3,os=new t.Vector3(0,0,1),ss=0,cs=-1,ls=!0,us=`starting`,ds=!1,Q=!1,ec=0,tc=new t.Vector2,nc=new Set,rc={};function ic(){let e=x(s.color,s.secondaryColor);O.value.set(e.core),te.value.set(e.primary),k.value.set(e.accent),ne.value.set(e.deep),A.value.set(e.spark),re.value.set(e.dissolveDeep),ie.value=s.intensity,p.scale.setScalar(s.size),ls=!0}ic();function $(e,t,n){e.count=n,e.visible=n>0,n>0&&(E(e.instanceMatrix,n*16),E(t,n*4))}function ac(e,t){e.geo.instanceCount=t,e.mesh.visible=t>0,t>0&&(E(e.posSizeAttr,t*4),E(e.stateAttr,t*4))}function oc(e){if(Q||!Number.isFinite(e))return;let n=m(e,0,f);if(!ls&&n===cs)return;if(cs=n,ls=!1,ss=n,ae.value=n,ds=Q||n>=f,us=ds?`finished`:n<o.start?`starting`:n<4?`active`:`ending`,ds||n>=6.97){p.visible=!1,lt.visible=tn.visible=on.visible=un.visible=!1,nr.visible=or.visible=ur.visible=ni.visible=!1,oi.visible=ui.visible=na.visible=ua.visible=!1,J.visible=Y.visible=!1,K.mesh.visible=q.mesh.visible=X.mesh.visible=Z.mesh.visible=!1;return}p.visible=!0,ct.side=n>=4?t.DoubleSide:t.FrontSide;let r=s.domeRadius,i=s.swordScale,a=s.quality===`low`?.45:s.quality===`medium`?.7:1,c=s.density*a,l=s.trailLength,u=s.dissolveDrift,d=g(3.98,4.42,n),b=.28*l,x=1/Math.max(.01,b),S=0,C=0,E=0,D=0,O=0,te=0,k=0,ne=0,A=0,re=0,ie=0,oe=0,se=0,ce=0;for(let e=0;e<40;e++){let t=P[e],a=t.scaleFactor*i,o=y*a;rs[e]=o;let s=t.baseRadius*r,c=t.gx+t.ox*s,u=t.oy*s,f=t.gz+t.oz*s,p=t.embedDepth*a,ee=t.gx+t.ax*p,ae=t.ay*p,j=t.gz+t.az*p;es[e]=ee,ts[e]=ae,ns[e]=j;let M=_((n-t.emergeStart)*t.invEmergeDuration),N=0;if(n>t.dissolveStart){let e=m((n-t.dissolveStart)*t.invDissolveDuration,0,1);N=h(Math.max(.08,t.entryAlongConst-.04),1.12,e*e*(3-2*e))}let F=0,I=0,L=0,R=1,z=0,le=!1,B=!1,V=0,H=o+.45,ue=t.launchTime-.075;if(n<ue){let e=M>=.99?Math.sin(n*2.4+t.phaseOffset)*.08:0,r=M*H+e;F=c+t.ax*r,I=u+t.ay*r,L=f+t.az*r}else if(n<t.launchTime){let e=m((n-ue)*13.333333,0,1),r=H-Math.sin(e*1.5707963)*.42;z=e,F=c+t.ax*r,I=u+t.ay*r,L=f+t.az*r}else if(n<t.hitTime){le=!0;let e=m((n-t.launchTime)*t.invFlightDuration,0,1),r=h(e,e*e*e,.5),i=H-.42,a=c+t.ax*i,o=u+t.ay*i,s=f+t.az*i;F=a+(ee-a)*r,I=o+(ae-o)*r,L=s+(j-s)*r,R=1+Math.sin(e*3.14159265)*.46,z=1}else{B=!0,se++,(V=n-t.hitTime)<.22&&(ce+=Math.exp(-V*14));let e=V<.16?Math.sin(V*48)*Math.exp(-V*26)*.12:0;F=ee+t.ax*e,I=ae+t.ay*e,L=j+t.az*e,z=V<.55?Math.exp(-V*11)*.55:0}if(M>.002&&N<1.11){let e=S*4;w(da,S,F,I,L,t.qx,t.qy,t.qz,t.qw,a,a,a*R),ot[e]=M,ot[e+1]=N,ot[e+2]=z,ot[e+3]=t.seedVal,S++;let n=.88+z*.45;if(le?n=1.38:B&&(n=h(.95,.24,_(m(V*3.571428,0,1)))*(N>.01?1-g(.85,1.11,N):1)),n>.004){let e=C*4;w(eo,C,F,I,L,t.qx,t.qy,t.qz,t.qw,.84*a,1,o*R),dt[e]=M,dt[e+1]=N,dt[e+2]=n,dt[e+3]=t.seedVal,C++}}let de=t.emergeStart>.14?t.emergeStart-.14:0,et=t.launchTime+.015,tt=t.launchTime+.19;if(n>=de&&n<=tt){let e=0,r=0,i=0;if(n<t.emergeStart+.16){let a=m((n-de)*4.166667,0,1);e=_(a),r=h(.25,2.55,v(a))*t.scaleFactor,i=(1-a)*.85}else if(n<et)e=.9+.1*Math.sin(n*4+t.phaseOffset),r=(2.48+z*.42)*t.scaleFactor,i=z*.9;else{let a=m((n-et)*5.714286,0,1);e=1-a*a*a,r=h(2.85,.08,a)*t.scaleFactor,i=(1-a)*.95}if(e>.004){let a=n*(.55+t.seedVal*.35)*t.spinSign,o=E*4;w(to,E,c,u,f,t.qx,t.qy,t.qz,t.qw,r,r,1),rn[o]=e,rn[o+1]=a,rn[o+2]=i,rn[o+3]=t.seedVal,E++;let s=D*4,l=.55*t.scaleFactor,d=r*.82;w(no,D,c+t.ax*l,u+t.ay*l,f+t.az*l,t.qx,t.qy,t.qz,t.qw,d,d,1),cn[s]=e,cn[s+1]=-a*1.45,cn[s+2]=i,cn[s+3]=t.seedVal,D++}}let nt=t.emergeStart+t.emergeDuration*.72;if(n>=nt&&n<=nt+.36||n>=t.launchTime-.16&&n<=t.launchTime+.06){let e=0,r=0,i=.2;if(n>=nt&&n<=nt+.36){let t=Math.sin((n-nt)*2.777778*3.14159265);e=t*.92,r=h(.65,1.65,t)*a,i=.35}if(n>=t.launchTime-.16&&n<=t.launchTime+.06){let o=Math.sin(m((n-(t.launchTime-.16))*4.545455,0,1)*3.14159265),s=o*1.25;s>e&&(e=s,r=h(.85,2.25,o)*a,i=.78)}if(e>.004){let a=O*4;K.posSizeArr[a]=F,K.posSizeArr[a+1]=I,K.posSizeArr[a+2]=L,K.posSizeArr[a+3]=r,K.stateArr[a]=e,K.stateArr[a+1]=t.phaseOffset+n*1.8,K.stateArr[a+2]=i,K.stateArr[a+3]=0,O++}}if(M>.2&&n<t.launchTime+.02){let e=_(m((M-.2)*1.388889,0,1)),n=Math.hypot(F-t.gx,I,L-t.gz),r=Math.max(.2,n*e),i=(.072+z*.088)*t.scaleFactor,a=te*4;w(ro,te,F+t.ax*r,I+t.ay*r,L+t.az*r,t.qx,t.qy,t.qz,t.qw,i,1,r),er[a]=(.26+z*.68)*e,er[a+1]=z,er[a+2]=e,er[a+3]=t.seedVal,te++}if(B&&n<6.65){let e=v(m(V*12.5,0,1)),r=e*(n>t.dissolveStart+.2?1-g(t.dissolveStart+.2,6.55,n):1)*.88;if(r>.005){let n=h(.85,2.05,e)*t.scaleFactor,i=k*4;T(io,k,t.gx,t.crackY,t.gz,t.crackCos,t.crackSin,n),ir[i]=r,ir[i+1]=V<.8?Math.exp(-V*7.5):0,ir[i+2]=d,ir[i+3]=t.seedVal,k++}}if(B&&V<=.44){let e=V*2.272727,n=h(.95,5.2,_(e))*t.scaleFactor,r=t.crackRot+e*.35,i=ne*4;T(ao,ne,t.gx,t.rippleY,t.gz,Math.cos(r),Math.sin(r),n),cr[i]=(1-e)**1.35*.86,cr[i+1]=e,cr[i+2]=t.seedVal,cr[i+3]=0,ne++}let U=0;if(n>=t.launchTime&&n<=t.hitTime+b){let e=n-t.launchTime,r=le?F:t.gx,i=le?I:0,a=le?L:t.gz,o=B?_(m(V*x,0,1)):0,d=le?Math.max(.8,Math.hypot(c-r,u-i,f-a)):Math.max(.25,s*(1-o*.85));U=d;let p=B?(1-o)**1.15*.98:1;if(p>.005&&d>.15){let n=h(.88,.28,o)*t.scaleFactor*(.78+l*.22),s=A*4;w(oo,A,r,i,a,t.qx,t.qy,t.qz,t.qw,n,1,d),ei[s]=p,ei[s+1]=o,ei[s+2]=e,ei[s+3]=t.seedVal,A++}}let W=t.launchTime+.012;if(n>=W&&n<=W+.155&&U>1.8){let e=m((n-W)*6.451613,0,1),r=_(e),i=h(s*.78,s*.34,r),a=B?Math.min(i,Math.max(2.4,U*.8)):Math.max(3.2,i),o=h(.62,1.08,r)*t.scaleFactor,c=re*4;w(so,re,t.gx+t.ox*a,t.oy*a,t.gz+t.oz*a,t.qx,t.qy,t.qz,t.qw,o,o,t.scaleFactor),ii[c]=g(0,.12,e)*(1-e)**1.35,ii[c+1]=e,ii[c+2]=t.seedVal,ii[c+3]=0,re++}if(B&&V<=.16){let e=V*6.25,n=ie*4;q.posSizeArr[n]=t.gx,q.posSizeArr[n+1]=.24,q.posSizeArr[n+2]=t.gz,q.posSizeArr[n+3]=h(2.35,3.3,_(e))*t.scaleFactor,q.stateArr[n]=(1-e)**1.6*.94,q.stateArr[n+1]=t.phaseOffset+e*.35,q.stateArr[n+2]=e,q.stateArr[n+3]=0,ie++}if(B&&V<=.42){let e=V*2.380952,n=h(.7,3.1,_(e))*t.scaleFactor,r=oe*4;w(co,oe,t.slashPosX,t.slashPosY,t.slashPosZ,t.sqx,t.sqy,t.sqz,t.sqw,n,n,1),ci[r]=(1-e)**1.35*.9,ci[r+1]=e,ci[r+2]=t.seedVal+e*.78*t.slashSpinDir,ci[r+3]=t.seedVal,oe++}}$(lt,st,S),$(tn,en,C),$(on,an,E),$(un,ln,D),ac(K,O),$(nr,tr,te),$(or,ar,k),$(ur,lr,ne),$(ni,ti,A),$(oi,ai,re),ac(q,ie),$(ui,li,oe);let j=0;if(n>=2&&n<=4.68){let e=Math.floor(240*c);for(let t=0;t<e;t++){let e=le[t];if(n<e.hitTime||n>e.endTime)continue;let r=P[e.swordIdx],i=n-e.hitTime,a=i*e.invLife,o=Math.exp(-i*3.4),s=.25+e.speed*(1-o)*.2941176,c=r.gx+e.dx*s,l=Math.max(.08,.14+e.dy*s-3.4*i*i),u=r.gz+e.dz*s,d=e.speed*o,f=e.dx*d,p=e.dy*d-6.8*i,m=e.dz*d,g=Math.hypot(f,p,m);g>.01?(f/=g,p/=g,m/=g):(f=e.dx,p=e.dy,m=e.dz),as.set(f,p,m),is.setFromUnitVectors(os,as);let _=e.length*h(1.3,.36,a),v=e.width*h(1.15,.5,a),y=j*4;w(lo,j,c,l,u,is.x,is.y,is.z,is.w,v,1,_),ea[y]=(1-a)**1.12,ea[y+1]=e.colorMix,ea[y+2]=a,ea[y+3]=0,j++}}$(na,ta,j);let M=se*.025,N=0,F=0;if(n>=2&&n<4.05)N=M*.48+Math.min(.16,ce*.1);else if(n>=4.05&&n<6.4){let e=m((n-4.05)*.425532,0,1);N=(1-e*e*(3-2*e))*.52,F=g(.08,.9,e)}if(J.visible=N>.005,J.visible){J.rotation.y=n*(.85+M*1.05);let e=h(.95,1.25,M)*(n>4.05?h(1,1.28,m((n-4.05)*.425532,0,1)):1);J.scale.set(e,1+(n>4.05?(n-4.05)*.12:0),e),ia.uniforms.uAlpha.value=N,ia.uniforms.uPower.value=M,ia.uniforms.uDissolve.value=F,ia.uniforms.uGoldShift.value=d}let I=0;n<2?I=g(0,1.15,n)*.56:n<4.1&&(I=h(.56,0,g(2.9,4.05,n))),Y.visible=I>.004,Y.visible&&(Y.scale.setScalar(r),Y.rotation.y=n*.045,oa.uniforms.uAlpha.value=I,oa.uniforms.uSweep.value=_(m(n*.606061,0,1)));let L=0;if(n>=4&&n<=6.95){let e=Math.floor(400*c);for(let t=0;t<e;t++){let e=B[t];if(n<e.birthTime||n>e.maxEndTime)continue;let r=P[e.swordIdx],a=n-e.birthTime,o=a*e.invEffLife,s=-e.alongPos*rs[e.swordIdx],c=a*(1+.04*a)*u,l=Math.sin(a*e.swirlFreq+e.seed628)*e.swirlAmp*o,d=es[e.swordIdx]+r.ax*s+e.latOffX+e.driftVX*c+l,f=Math.max(.08,ts[e.swordIdx]+r.ay*s+e.latOffY)+e.riseSpeed*c+.18*Math.sin(a*2+e.seed628)*o,p=ns[e.swordIdx]+r.az*s+e.latOffZ+e.driftVZ*c-l*.8,m=g(0,.14,o)*h(1,.58,o*o*o);ee(uo,L,d,f,p,e.seed628+a*e.rotSpeedX,e.seed114+a*e.rotSpeedY,e.seed47+a*e.rotSpeedZ,e.scale*m*i);let _=L*4;ca[_]=g(0,.12,o)*(1-o)**1.22*.96,ca[_+1]=1-g(0,.5,o),ca[_+2]=.65+.35*Math.sin(a*10.5+e.seed25),ca[_+3]=e.seed,L++}}$(ua,la,L);let R=0;if(n>=3.94&&n<=6.96){let e=Math.floor(280*c);for(let t=0;t<e;t++){let e=V[t];if(n<e.birthTime||n>e.maxEndTime)continue;let r=P[e.swordIdx],a=n-e.birthTime,o=a*e.invEffLife,s=-e.alongPos*rs[e.swordIdx],c=a*u,l=es[e.swordIdx]+r.ax*s+e.latOffX+e.driftVX*c+Math.sin(a*1.9+e.seed628)*.32*o,d=Math.max(.08,ts[e.swordIdx]+r.ay*s+e.latOffY)+e.riseSpeed*c,f=ns[e.swordIdx]+r.az*s+e.latOffZ+e.driftVZ*c+Math.cos(a*1.7+e.seed628)*.32*o,p=R*4;X.posSizeArr[p]=l,X.posSizeArr[p+1]=d,X.posSizeArr[p+2]=f,X.posSizeArr[p+3]=e.size*h(.8,1.35,Math.sin(o*3.14159265))*i,X.stateArr[p]=g(0,.15,o)*(1-o)**1.28*.92,X.stateArr[p+1]=e.goldMix,X.stateArr[p+2]=.58+.42*Math.sin(a*e.twinkleFreq+e.seed19),X.stateArr[p+3]=0,R++}}ac(X,R);let z=0,ue=g(0,.85,n)*(1-g(5.2,6.92,n));if(ue>.004&&s.quality!==`low`){let e=Math.floor(120*c),t=r*(n>2&&n<4?h(1,.84,(n-2)*.5):n>=4?h(.84,1.06,(n-4)*.333333):1),i=n>4?(n-4)*.55:0,a=ue*.72,o=d*.85;for(let r=0;r<e;r++){let e=H[r],s=e.az+n*e.orbitSpeed,c=e.r*t,l=e.cosE*c,u=z*4;Z.posSizeArr[u]=Math.cos(s)*l,Z.posSizeArr[u+1]=.5+e.sinE*c+Math.sin(n*e.bobFreq+e.phase)*e.bobAmp+i,Z.posSizeArr[u+2]=Math.sin(s)*l,Z.posSizeArr[u+3]=e.size,Z.stateArr[u]=a,Z.stateArr[u+1]=m(e.baseMix+o,0,1),Z.stateArr[u+2]=.45+.55*Math.sin(n*4.2+e.phase2),Z.stateArr[u+3]=0,z++}}ac(Z,z)}return oc(0),{group:p,layers:et,lifecycle:o,settings:s,duration:f,get elapsed(){return ss},get phase(){return us},get finished(){return ds},seek:oc,update:function(e){if(Q||!(e>0)||!Number.isFinite(e))return;ec++;let t=ss+e*s.speed;oc(t>=f?f:t)},reset:function(){Q||(ec++,ls=!0,oc(0))},setOptions:function(e={}){if(Q)return;ec++;let t=S({...s,...e});Object.assign(s,t),ic(),oc(ss)},prewarm:async function(e,n,r){if(Q||!e||!n)return!1;let i=!!(n.isScene&&r&&r.isCamera),a=i?r:n,o=i?n:r,c=ec,l=ss,u=p.visible,d=null,f=null;try{let n=o||(d=new t.Scene,f=p.parent,d.add(p),d),r=async()=>{typeof e.compileAsync==`function`?await e.compileAsync(n,a):typeof e.compile==`function`&&e.compile(n,a)};if(ls=!0,oc(2.85),await r(),ls=!0,oc(5.15),await r(),s.glowIntensity>.001&&typeof e.getDrawingBufferSize==`function`){let t=s.quality===`low`?360:s.quality===`medium`?480:640,n=ue(e,rc,t);nc.add(n),await n.pipeline.prewarmShaders()}return!0}finally{d&&f?f.add(p):d&&d.remove(p),Q||(ls=!0,ec===c?(oc(l),p.visible=u):oc(ss))}},render:function(e,t,n,r={}){if(Q||!e||!t||!n)return!1;if(!(p.visible&&!ds&&ss>.001&&ss<6.97)||s.glowIntensity<=.001)return e.render(t,n),!1;let i=typeof e.getRenderTarget==`function`?e.getRenderTarget():null,a=typeof e.getActiveCubeFace==`function`?e.getActiveCubeFace():0,o=typeof e.getActiveMipmapLevel==`function`?e.getActiveMipmapLevel():0,c,l;if(i)c=i.width,l=i.height;else if(typeof e.getDrawingBufferSize==`function`)e.getDrawingBufferSize(tc),c=tc.x,l=tc.y;else return e.render(t,n),!1;let u=s.quality===`low`?360:s.quality===`medium`?480:640,d=ue(e,rc,u);return nc.add(d),d.pipeline.render(t,n,p,s.glowIntensity,c,l,u,i,a,o,r),!0},dispose:function(){if(!Q){Q=!0,ss=f,ds=!0,us=`finished`,p.visible=!1;for(let e of nc)de(e,rc);nc.clear();for(let e of nt)e&&typeof e.dispose==`function`&&e.dispose();for(let e of tt)if(e&&typeof e.dispose==`function`){if(e.isBufferGeometry&&e.userData&&e.userData._sharedKeys){for(let t of e.userData._sharedKeys)e.deleteAttribute(t);e.setIndex(null)}e.dispose()}p.parent&&p.parent.remove(p),I()}}}},e.derivePrecisionSwordRainPalette=x,e.normalizePrecisionSwordRainOptions=S,e.prewarmPrecisionSwordRainCache=function(){return F(),I(),!0},e})({},e);t.PRECISION_SWORD_RAIN,t.PRECISION_SWORD_RAIN_DEFAULTS,t.PRECISION_SWORD_RAIN_DURATION,t.SWORD_COUNT;var n=t.clearPrecisionSwordRainCache,r=t.createPrecisionSwordRainEffect,i=t.derivePrecisionSwordRainPalette;t.normalizePrecisionSwordRainOptions;var a=t.prewarmPrecisionSwordRainCache,o={color:`#5ce1ff`,secondaryColor:`#ffca3a`,size:1,speed:1,swordScale:1.15,domeRadius:1,intensity:1.05,trailLength:1.2,dissolveDrift:1.15,density:1,glowIntensity:1,quality:`high`};function s(e={}){return r({id:`precision-sword-rain`,seed:20261220,lifecycle:{start:2,end:3}},{...o,...e})}export{n as clearPrecisionSwordRainCache,s as default,o as defaultOptions,i as derivePrecisionSwordRainPalette,a as prewarmPrecisionSwordRainCache};