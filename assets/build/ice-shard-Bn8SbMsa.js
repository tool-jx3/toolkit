import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);let l=Object.freeze({duration:4.8,launchTime:.85,impactTime:2.15,sublimationStart:3.35,activeCutoff:4.78,startX:-4.2,impactX:3.6,flightY:1.42,seed:27561}),u=l.duration,d=Object.freeze({color:`#4ee8ff`,secondaryColor:`#8b5cf6`,size:1,speed:1,intensity:1.05,crystalSharpness:1.15,trailIntensity:1,impactScale:1,density:1,glowIntensity:1,quality:`high`}),f=Object.freeze({high:Object.freeze({chipCount:48,dustCount:210,shrapnelCount:64,vaporCount:34,streamSegs:18,ribbonSegs:30}),medium:Object.freeze({chipCount:34,dustCount:140,shrapnelCount:44,vaporCount:24,streamSegs:16,ribbonSegs:24}),low:Object.freeze({chipCount:22,dustCount:88,shrapnelCount:28,vaporCount:16,streamSegs:12,ribbonSegs:18})});function p(e,t,n,r){let i=Number(e);return Number.isFinite(i)?i<t?t:i>n?n:i:r}function m(e,t){if(typeof e==`string`){let t=e.trim();if(/^#[0-9a-f]{6}$/i.test(t))return t.toLowerCase()}return t}function h(e,t,n){return e<t?t:e>n?n:e}function g(e){let t=parseInt(e.slice(1),16),n=(t>>16&255)/255,r=(t>>8&255)/255,i=(t&255)/255,a=Math.max(n,r,i),o=Math.min(n,r,i),s=(a+o)*.5,c=0,l=0;if(a!==o){let e=a-o;l=s>.5?e/(2-a-o):e/(a+o),c=a===n?(r-i)/e+(r<i?6:0):a===r?(i-n)/e+2:(n-r)/e+4,c/=6}return{h:c,s:l,l:s}}function _(e,t,n){let r=(e%1+1)%1,i=h(t,0,1),a=h(n,0,1),o,s,c;if(i<=1e-4)o=s=c=a;else{let e=a<.5?a*(1+i):a+i-a*i,t=2*a-e,n=n=>{let r=n;return r<0&&(r+=1),r>1&&--r,r<1/6?t+(e-t)*6*r:r<.5?e:r<2/3?t+(e-t)*(2/3-r)*6:t};o=n(r+1/3),s=n(r),c=n(r-1/3)}let l=e=>Math.round(h(e,0,1)*255).toString(16).padStart(2,`0`);return`#`+l(o)+l(s)+l(c)}function v(e,t){let n=m(e,d.color),r=m(t,d.secondaryColor);if(n===`#4ee8ff`)return{core:`#f2fdff`,primary:`#4ee8ff`,mid:`#1070e8`,deep:`#061b4d`,accent:r};let{h:i,s:a,l:o}=g(n),s=a<.08,c=i>=.2&&i<=.68,l=s?i:(i+.035)%1,u=s?0:h(a*.85,.55,.92),f=s?.97:h(Math.max(o+.28,.84),.84,.93),p=s?.6:(i+(c?.045:-.04)+1)%1,v=s?.08:h(Math.max(a,.84),.84,.96),y=s?h(o*.58,.28,.54):h(o*.74,.36,.48),b=s?.62:(i+(c?.07:-.06)+1)%1,x=s?.12:h(Math.max(a,.8),.8,.92),S=s?h(o*.22,.08,.18):h(o*.28,.12,.17);return{core:_(l,u,f),primary:n,mid:_(p,v,y),deep:_(b,x,S),accent:r}}function y(e={}){let t=e.quality===`low`||e.quality===`medium`?e.quality:`high`;return{color:m(e.color??e.colorPrimary,d.color),secondaryColor:m(e.secondaryColor??e.colorAccent,d.secondaryColor),size:p(e.size,.25,2,d.size),speed:p(e.speed,.2,2.5,d.speed),intensity:p(e.intensity,.45,1.85,d.intensity),crystalSharpness:p(e.crystalSharpness,.4,1.85,d.crystalSharpness),trailIntensity:p(e.trailIntensity,0,1.8,d.trailIntensity),impactScale:p(e.impactScale,.5,1.7,d.impactScale),density:p(e.density,.25,1,d.density),glowIntensity:p(e.glowIntensity,0,2.2,d.glowIntensity),quality:t}}function b(e){let t=e>>>0;return()=>(t=Math.imul(1664525,t)+0x3c6ef35f>>>0)/4294967296}function x(e){return e<0?0:e>1?1:e}function S(e){let{launchTime:t,impactTime:n}=l;if(e<=t)return 0;if(e>=n)return 1;let r=(e-t)/(n-t);return .34*(1-(1-r)**2.25)+.66*r**1.38}function C(e){let{startX:t,impactX:n}=l;return t+(n-t)*S(e)}function w(e,t,n,r){let i=e+2,a=new Float32Array(i*i),o=new Float32Array(i*i),s=r?new Float32Array(i*i):null;for(let c=0;c<i;c++){let l=c-1,u=(l+e)%e,d=l-u;for(let l=0;l<i;l++){let f=l-1,p=(f+e)%e,m=f-p,h=u*e+p,g=c*i+l;a[g]=t[h]+m,o[g]=n[h]+d,s&&(s[g]=r[h])}}return{stride:i,padX:a,padY:o,padH:s}}let T=1024,E=102.3,D=(()=>{let e=new Float32Array(T);for(let t=0;t<T;t++)e[t]=Math.exp(-(t/E));return e})(),O=new Float64Array(3);function k(e,t,n,r,i,a){let o=n|0,s=r|0,c=n-(n>=0||n===o?o:o-1),l=r-(r>=0||r===s?s:s-1),u=c*i,d=l*a,f=u|0,p=d|0,m=u-f,h=d-p,g=m*m*(3-2*m),_=h*h*(3-2*h),v=f+1===i?0:f+1,y=p*t,b=(p+1===a?0:p+1)*t,x=e[f+y],S=e[v+y],C=e[f+b],w=e[v+b],T=x+(S-x)*g;return T+(C+(w-C)*g-T)*_}function ee(e,t,n,r,i,a,o){let s=(t|0)*n+(e|0),c=99,l=99,u=.5;for(let o=0;o<3;o++){let d=s+o*n;for(let n=0;n<3;n++){let o=d+n,s=r[o]-e,f=i[o]-t,p=s*s+f*f;p<c?(l=c,c=p,u=a[o]):p<l&&(l=p)}}o[0]=c,o[1]=l,o[2]=u}function A(e,t,n,r,i,a){let o=(t|0)*n+(e|0),s=99,c=99;for(let a=0;a<3;a++){let l=o+a*n;for(let n=0;n<3;n++){let a=l+n,o=r[a]-e,u=i[a]-t,d=o*o+u*u;d<s?(c=s,s=d):d<c&&(c=d)}}a[0]=s,a[1]=c}function te(e){let n=1/256,r=b(e^999068119),i=new Float32Array(65536);for(let e=0;e<i.length;e++)i[e]=r();let a=new Float32Array(36),o=new Float32Array(36);for(let e=0;e<6;e++)for(let t=0;t<6;t++){let n=e*6+t;a[n]=t+.14+r()*.72,o[n]=e+.14+r()*.72}let{stride:s,padX:c,padY:l}=w(6,a,o,null),u=O,d=D,f=new Uint8Array(262144);for(let e=0;e<256;e++){let t=e*n,r=e*256,a=t*6;for(let e=0;e<256;e++){let o=e*n,p=(k(i,256,o,t,4,4)-.5)*.28,m=(k(i,256,o+.37,t+.61,4,4)-.5)*.28,h=o+p,g=t+m,_=.54*k(i,256,h,g,4,4)+.31*k(i,256,h*1.1+.13,g*1.1+.29,8,8)+.15*k(i,256,h+.41,g+.19,16,16);A(o*6,a,s,c,l,u);let v=0;if(u[1]-u[0]<1.55){let e=(Math.sqrt(u[1])-Math.sqrt(u[0]))*13.5;e<10&&(v=d[e*102.3|0])}let y=1-Math.abs(k(i,256,h,g,10,10)*2-1),b=x(v*.78+y*y*.32),S=x(.58*k(i,256,o,t,3,18)+.28*k(i,256,o+.23,t+.51,6,36)+.14*k(i,256,o+.67,t+.11,12,48)),C=x(.65*k(i,256,o+.17,t+.43,16,16)+.35*k(i,256,o+.53,t+.89,32,32)),w=(r+e)*4;f[w]=_*255+.5|0,f[w+1]=b*255+.5|0,f[w+2]=S*255+.5|0,f[w+3]=C*255+.5|0}}let p=new t.DataTexture(f,256,256,t.RGBAFormat);return p.wrapS=t.RepeatWrapping,p.wrapT=t.RepeatWrapping,p.magFilter=t.LinearFilter,p.minFilter=t.LinearFilter,p.generateMipmaps=!1,p.needsUpdate=!0,p}function ne(e){let n=1/512,r=b(e^0x6c4e29b3),i=new Float32Array(16384);for(let e=0;e<i.length;e++)i[e]=r();let a=(e,t,n)=>{let r=n-1,a=(e-Math.floor(e))*n,o=(t-Math.floor(t))*n,s=a|0,c=o|0,l=a-s,u=o-c,d=l*l*(3-2*l),f=u*u*(3-2*u),p=s&r&127,m=s+1&r&127,h=(c&r&127)*128,g=(c+1&r&127)*128,_=i[p+h],v=i[m+h],y=i[p+g],b=i[m+g],x=_+(v-_)*d;return x+(y+(b-y)*d-x)*f},o=1/128,s=new Float32Array(16384),c=new Float32Array(16384),l=new Float32Array(16384),u=new Float32Array(16384),d=new Float32Array(16384);for(let e=0;e<128;e++){let t=e*o,n=e*128;for(let e=0;e<128;e++){let r=e*o,i=n+e;s[i]=(a(r,t,4)-.5)*.24+(a(r+.31,t+.17,8)-.5)*.09,c[i]=(a(r+.53,t+.29,4)-.5)*.24+(a(r+.71,t+.63,8)-.5)*.09,l[i]=(a(r+.19,t+.83,16)-.5)*.04,u[i]=(a(r+.47,t+.11,16)-.5)*.04,d[i]=a(r,t,16)*.55+a(r+.37,t+.61,32)*.45}}let f=new Float32Array(25),p=new Float32Array(25),m=new Float32Array(25);for(let e=0;e<5;e++)for(let t=0;t<5;t++){let n=e*5+t;f[n]=t+.1+r()*.8,p[n]=e+.1+r()*.8,m[n]=.2+r()*.8}let h=w(5,f,p,m),g=new Float32Array(121),_=new Float32Array(121);for(let e=0;e<11;e++)for(let t=0;t<11;t++){let n=e*11+t;g[n]=t+.12+r()*.76,_[n]=e+.12+r()*.76}let v=w(11,g,_,null),y=new Float32Array(81),S=new Float32Array(81),C=new Float32Array(81);for(let e=0;e<9;e++)for(let t=0;t<9;t++){let n=e*9+t;y[n]=t+.14+r()*.72,S[n]=e+.14+r()*.72,C[n]=.25+r()*.75}let T=w(9,y,S,C),k=h.stride,te=h.padX,ne=h.padY,j=h.padH,M=v.stride,N=v.padX,re=v.padY,P=T.stride,F=T.padX,ie=T.padY,I=T.padH,L=D,R=E,z=new Uint8Array(1048576);for(let e=0;e<512;e++){let t=e*n,i=e*512,a=e*.25,o=a|0,f=o+1&127,p=a-o,m=o*128,h=f*128;for(let e=0;e<512;e++){let a=e*n,o=e*.25,f=o|0,g=f+1&127,_=o-f,v=m+f,y=m+g,b=h+f,S=h+g,C=s[v]+(s[y]-s[v])*_,w=C+(s[b]+(s[S]-s[b])*_-C)*p,T=c[v]+(c[y]-c[v])*_,E=T+(c[b]+(c[S]-c[b])*_-T)*p,D=a+w;D<0?D+=1:D>=1&&--D;let B=t+E;B<0?B+=1:B>=1&&--B,ee(D*5,B*5,k,te,ne,j,O);let V=O[2],H=0,U=1;if(O[1]-O[0]<.44){let e=Math.sqrt(O[1])-Math.sqrt(O[0]),t=e*48;if(t<10&&(H=L[t*R|0]),e<.12){let t=e<=0?0:e*8.33333333;U=t*t*(3-2*t)}}let ae=l[v]+(l[y]-l[v])*_,W=ae+(l[b]+(l[S]-l[b])*_-ae)*p,G=u[v]+(u[y]-u[v])*_,oe=G+(u[b]+(u[S]-u[b])*_-G)*p,se=D+W;se<0?se+=1:se>=1&&--se;let ce=B+oe;ce<0?ce+=1:ce>=1&&--ce,A(se*11,ce*11,M,N,re,O);let K=0;if(O[1]-O[0]<.56){let e=(Math.sqrt(O[1])-Math.sqrt(O[0]))*38;e<10&&(K=L[e*R|0])}let q=a+w*.12;q<0?q+=1:q>=1&&--q;let J=t+E*.12;J<0?J+=1:J>=1&&--J,ee(q*9,J*9,P,F,ie,I,O);let Y=O[2],le=1,ue=0;if(O[1]-O[0]<.86){let e=Math.sqrt(O[1])-Math.sqrt(O[0]);if(e<.14){let t=e<=0?0:e*7.14285714;le=t*t*(3-2*t)}let t=e*24;t<10&&(ue=L[t*R|0]*.25)}let de=d[v]+(d[y]-d[v])*_,et=de+(d[b]+(d[S]-d[b])*_-de)*p,tt=x(V*.5+U*.34+et*.16-K*.18),nt=x(H*.98+K*(.42+.28*V)),rt=x(Y*.58+le*.32+ue),it=r(),at=x(it>.984?.76+(it-.984)*15:et*et*.25),ot=(i+e)*4;z[ot]=tt*255+.5|0,z[ot+1]=nt*255+.5|0,z[ot+2]=rt*255+.5|0,z[ot+3]=at*255+.5|0}}let B=new t.DataTexture(z,512,512,t.RGBAFormat);return B.wrapS=t.RepeatWrapping,B.wrapT=t.RepeatWrapping,B.magFilter=t.LinearFilter,B.minFilter=t.LinearMipmapLinearFilter,B.generateMipmaps=!0,B.needsUpdate=!0,B}function j(e){let t=0;for(let n=0;n<e.length;n+=9){let r=e[n],i=e[n+1],a=e[n+2],o=e[n+3],s=e[n+4],c=e[n+5],l=e[n+6],u=e[n+7],d=e[n+8],f=s*d-c*u,p=c*l-o*d,m=o*u-s*l;t+=r*f+i*p+a*m}return t/6}function M(e,n,r,i,a,o,s=null){if(j(e)<0)for(let t=0;t<e.length;t+=9){for(let n=0;n<3;n++){let r=e[t+3+n];e[t+3+n]=e[t+6+n],e[t+6+n]=r}let c=t/9*6;for(let e=0;e<2;e++){let t=n[c+2+e];n[c+2+e]=n[c+4+e],n[c+4+e]=t}if(s)for(let e=0;e<2;e++){let t=s[c+2+e];s[c+2+e]=s[c+4+e],s[c+4+e]=t}let l=t/3,u=e=>{let t=e[l+1];e[l+1]=e[l+2],e[l+2]=t};u(r),u(i),a&&u(a),o&&u(o)}let c=new Float32Array(e.length);for(let t=0;t<e.length;t+=9){let n=e[t],r=e[t+1],i=e[t+2],a=e[t+3],o=e[t+4],s=e[t+5],l=e[t+6],u=e[t+7],d=e[t+8],f=a-n,p=o-r,m=s-i,h=l-n,g=u-r,_=d-i,v=p*_-m*g,y=m*h-f*_,b=f*g-p*h,x=Math.hypot(v,y,b)||1;v/=x,y/=x,b/=x,c[t]=v,c[t+1]=y,c[t+2]=b,c[t+3]=v,c[t+4]=y,c[t+5]=b,c[t+6]=v,c[t+7]=y,c[t+8]=b}let l=new t.BufferGeometry;return l.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),l.setAttribute(`normal`,new t.BufferAttribute(c,3)),l.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),l.setAttribute(`aRidge`,new t.Float32BufferAttribute(r,1)),l.setAttribute(`aAxial`,new t.Float32BufferAttribute(i,1)),s&&l.setAttribute(`aFacetUv`,new t.Float32BufferAttribute(s,2)),a&&l.setAttribute(`aPart`,new t.Float32BufferAttribute(a,1)),o&&l.setAttribute(`aSeed`,new t.Float32BufferAttribute(o,1)),l}function N(e,{xMin:n=-1.25,xMax:r=1.55,rings:i=null,sides:a=8,twist:o=0,offset:s=[0,0,0],rotEuler:c=[0,0,0],part:l=0,seedVal:u=0}){let d=[{x:n,ry:0,rz:0,ridge:1,axial:0},{x:n+(r-n)*.16,ry:.215,rz:.195,ridge:.55,axial:.16},{x:n+(r-n)*.34,ry:.34,rz:.295,ridge:.95,axial:.36},{x:n+(r-n)*.62,ry:.285,rz:.245,ridge:.72,axial:.62},{x:n+(r-n)*.84,ry:.135,rz:.115,ridge:.85,axial:.84},{x:r,ry:0,rz:0,ridge:1,axial:1}],f=i||d,p=new t.Quaternion().setFromEuler(new t.Euler(c[0],c[1],c[2],`XYZ`)),m=new t.Vector3(s[0],s[1],s[2]),h=new t.Vector3,g=f.map((e,t)=>{let n=[],r=t/(f.length-1),i=o*r;for(let t=0;t<a;t++){let o=t/a*Math.PI*2+i,s=a>=6?1+(t%2==0?.15:-.08):1,c=e.x,l=Math.cos(o)*e.ry*s,u=Math.sin(o)*e.rz*s;h.set(c,l,u).applyQuaternion(p).add(m),n.push([h.x,h.y,h.z,r,t/a,e.ridge,e.axial])}return n}),_=[],v=[],y=[],b=[],x=[],S=(e,t,n,r,i,a)=>{_.push(e[0],e[1],e[2],t[0],t[1],t[2],n[0],n[1],n[2]),v.push(e[3],e[4],t[3],t[4],n[3],n[4]),y.push(e[5],t[5],n[5]),b.push(e[6],t[6],n[6]),x.push(r[0],r[1],i[0],i[1],a[0],a[1])};for(let e=0;e<f.length-1;e++){let t=g[e],n=g[e+1],r=f[e].ry<=1e-5&&f[e].rz<=1e-5,i=f[e+1].ry<=1e-5&&f[e+1].rz<=1e-5;for(let e=0;e<a;e++){let o=(e+1)%a;r&&!i?S(t[0],n[e],n[o],[0,.5],[1,0],[1,1]):!r&&i?S(t[e],n[0],t[o],[0,0],[1,.5],[0,1]):!r&&!i&&(S(t[e],n[e],n[o],[0,0],[1,0],[1,1]),S(t[e],n[o],t[o],[0,0],[1,1],[0,1]))}}if(j(_)<0)for(let e=0;e<_.length;e+=9){for(let t=0;t<3;t++){let n=_[e+3+t];_[e+3+t]=_[e+6+t],_[e+6+t]=n}let t=e/9*6;for(let e=0;e<2;e++){let n=v[t+2+e];v[t+2+e]=v[t+4+e],v[t+4+e]=n;let r=x[t+2+e];x[t+2+e]=x[t+4+e],x[t+4+e]=r}let n=e/3,r=y[n+1];y[n+1]=y[n+2],y[n+2]=r;let i=b[n+1];b[n+1]=b[n+2],b[n+2]=i}let C=_.length/3;for(let t=0;t<_.length;t++)e.pos.push(_[t]);for(let t=0;t<v.length;t++)e.uv.push(v[t]);for(let t=0;t<y.length;t++)e.ridge.push(y[t]);for(let t=0;t<b.length;t++)e.axial.push(b[t]);if(e.facetUv)for(let t=0;t<x.length;t++)e.facetUv.push(x[t]);if(e.part)for(let t=0;t<C;t++)e.part.push(l);if(e.seed)for(let t=0;t<C;t++)e.seed.push(u)}function re(){let e={pos:[],uv:[],ridge:[],axial:[],facetUv:[],part:[],seed:[]},t=[0,Math.PI*2/3,Math.PI*4/3];for(let n=0;n<3;n++){let r=t[n]+.35,i=Math.cos(r),a=Math.sin(r),o=(e,t,n)=>[e,i*t-a*n,a*t+i*n],s=[o(-.55,.13,0),o(-1.18,.13,0),o(-1.78,.08,0),o(-1.26,.42,0),o(-2.08,.66,0),o(-1.72,.36,0),o(-2.14,.28,0),o(-1.22,.31,.036),o(-1.22,.31,-.036)],c=[.42,.24,.08,.26,.04,.14,.02,.25,.25],l=[.9,.25,.7,.95,1,.85,1,.45,.45],u=[[.5,0],[.5,.42],[.5,.12],[.5,0],[0,0],[.5,.06],[0,0],[.5,.5],[.5,.5]],d=[[0,3,7],[3,4,7],[4,5,7],[5,6,7],[6,2,7],[2,1,7],[1,0,7],[3,0,8],[4,3,8],[5,4,8],[6,5,8],[2,6,8],[1,2,8],[0,1,8]],f=[],p=[],m=[],h=[],g=[];for(let[e,t,n]of d){let r=s[e],i=s[t],a=s[n];f.push(r[0],r[1],r[2],i[0],i[1],i[2],a[0],a[1],a[2]),p.push(c[e],l[e],c[t],l[t],c[n],l[n]),m.push(l[e],l[t],l[n]),h.push(c[e],c[t],c[n]),g.push(u[e][0],u[e][1],u[t][0],u[t][1],u[n][0],u[n][1])}if(j(f)<0)for(let e=0;e<f.length;e+=9){for(let t=0;t<3;t++){let n=f[e+3+t];f[e+3+t]=f[e+6+t],f[e+6+t]=n}let t=e/9*6;for(let e=0;e<2;e++){let n=g[t+2+e];g[t+2+e]=g[t+4+e],g[t+4+e]=n}let n=e/3,r=m[n+1];m[n+1]=m[n+2],m[n+2]=r;let i=h[n+1];h[n+1]=h[n+2],h[n+2]=i}let _=f.length/3;for(let t=0;t<f.length;t++)e.pos.push(f[t]);for(let t=0;t<p.length;t++)e.uv.push(p[t]);for(let t=0;t<m.length;t++)e.ridge.push(m[t]);for(let t=0;t<h.length;t++)e.axial.push(h[t]);for(let t=0;t<g.length;t++)e.facetUv.push(g[t]);for(let t=0;t<_;t++)e.part.push(n),e.seed.push(n/3)}return M(e.pos,e.uv,e.ridge,e.axial,e.part,e.seed,e.facetUv)}function P(){let e={pos:[],uv:[],ridge:[],axial:[],facetUv:[],part:[],seed:[]};N(e,{sides:8,twist:.08,part:0,seedVal:.15,rings:[{x:-1.92,ry:0,rz:0,ridge:1,axial:0},{x:-1.48,ry:.115,rz:.105,ridge:.45,axial:.12},{x:-.78,ry:.148,rz:.136,ridge:.55,axial:.3},{x:-.18,ry:.172,rz:.158,ridge:.65,axial:.45},{x:.14,ry:.252,rz:.228,ridge:1,axial:.55},{x:.54,ry:.236,rz:.208,ridge:.9,axial:.66},{x:1.18,ry:.128,rz:.112,ridge:.85,axial:.82},{x:1.96,ry:0,rz:0,ridge:1,axial:1}]});for(let t=0;t<4;t++){let n=Math.PI*.5*t+Math.PI*.25;N(e,{sides:6,offset:[.06,Math.cos(n)*.19,Math.sin(n)*.19],rotEuler:[n,Math.sin(n)*.28,-Math.cos(n)*.28],part:0,seedVal:.3+t*.15,rings:[{x:-.62,ry:0,rz:0,ridge:1,axial:.34},{x:-.18,ry:.068,rz:.052,ridge:.85,axial:.48},{x:.18,ry:.072,rz:.056,ridge:.92,axial:.58},{x:.58,ry:0,rz:0,ridge:1,axial:.72}]})}return N(e,{sides:6,part:1,seedVal:.9,rings:[{x:-1.1,ry:0,rz:0,ridge:1,axial:.18},{x:.1,ry:.072,rz:.072,ridge:1,axial:.54},{x:1.15,ry:.058,rz:.058,ridge:1,axial:.82},{x:2,ry:0,rz:0,ridge:1,axial:1}]}),M(e.pos,e.uv,e.ridge,e.axial,e.part,e.seed,e.facetUv)}function F(){let e={pos:[],uv:[],ridge:[],axial:[],facetUv:[],part:[],seed:[]},t=[{len:1.68,rad:.078,x:-.22,ang:.42,r:.72,tilt:-.04},{len:1.46,rad:.07,x:-.68,ang:2.02,r:.68,tilt:.03},{len:1.56,rad:.074,x:-.44,ang:3.64,r:.76,tilt:-.03},{len:1.32,rad:.064,x:-.96,ang:5.2,r:.64,tilt:.04}];for(let n=0;n<t.length;n++){let r=t[n],i=r.len*.5;N(e,{sides:6,twist:.06,offset:[r.x,Math.cos(r.ang)*r.r,Math.sin(r.ang)*r.r],rotEuler:[r.ang,r.tilt,r.tilt*.6],part:n,seedVal:(n+.5)/t.length,rings:[{x:-i*.96,ry:0,rz:0,ridge:.95,axial:0},{x:-i*.22,ry:r.rad*.86,rz:r.rad*.76,ridge:.65,axial:.36},{x:i*.3,ry:r.rad,rz:r.rad*.88,ridge:.95,axial:.65},{x:i*1.14,ry:0,rz:0,ridge:1,axial:1}]})}return M(e.pos,e.uv,e.ridge,e.axial,e.part,e.seed,e.facetUv)}function ie(){let e=[{geo:P(),mode:0},{geo:F(),mode:1},{geo:re(),mode:2}],n=0;for(let t of e)n+=t.geo.attributes.position.count;let r=new Float32Array(n*3),i=new Float32Array(n*3),a=new Float32Array(n*2),o=new Float32Array(n),s=new Float32Array(n),c=new Float32Array(n*2),l=new Float32Array(n),u=new Float32Array(n),d=new Float32Array(n),f=0;for(let t of e){let e=t.geo,n=e.attributes.position.count;r.set(e.attributes.position.array,f*3),i.set(e.attributes.normal.array,f*3),a.set(e.attributes.uv.array,f*2),o.set(e.attributes.aRidge.array,f),s.set(e.attributes.aAxial.array,f),c.set(e.attributes.aFacetUv.array,f*2),l.set(e.attributes.aPart.array,f),u.set(e.attributes.aSeed.array,f),d.fill(t.mode,f,f+n),f+=n,e.dispose()}let p=new t.BufferGeometry;return p.setAttribute(`position`,new t.BufferAttribute(r,3)),p.setAttribute(`normal`,new t.BufferAttribute(i,3)),p.setAttribute(`uv`,new t.BufferAttribute(a,2)),p.setAttribute(`aRidge`,new t.BufferAttribute(o,1)),p.setAttribute(`aAxial`,new t.BufferAttribute(s,1)),p.setAttribute(`aFacetUv`,new t.BufferAttribute(c,2)),p.setAttribute(`aPart`,new t.BufferAttribute(l,1)),p.setAttribute(`aSeed`,new t.BufferAttribute(u,1)),p.setAttribute(`aCrystalMode`,new t.BufferAttribute(d,1)),p}function I(e,n=12,r=!1){let i=e/Math.cos(Math.PI/n),a=[0,0,0],o=[.5,.5],s=[];for(let t=0;t<n;t++){let s=t/n*Math.PI*2,c=Math.cos(s)*i,l=Math.sin(s)*i;r?a.push(c,0,-l):a.push(c,l,0),o.push(.5+c/(e*2),.5+l/(e*2))}for(let e=0;e<n;e++)s.push(0,1+e,1+(e+1)%n);let c=new t.BufferGeometry;return c.setAttribute(`position`,new t.Float32BufferAttribute(a,3)),c.setAttribute(`uv`,new t.Float32BufferAttribute(o,2)),c.setIndex(s),c}function L(e){let n=b(e^0x714ab29),r=[],i=[],a=[],o=[],s=[],c=[],l=[],u=[],d=new t.Vector3(1,0,0),f=new t.Quaternion,p=new t.Vector3,m=new t.Vector3,h=new t.Vector3,g={pos:[],uv:[],ridge:[],axial:[],facetUv:[]};N(g,{sides:8,twist:.06,rings:[{x:-.06,ry:0,rz:0,ridge:.5,axial:0},{x:.08,ry:.145,rz:.13,ridge:.65,axial:.12},{x:.34,ry:.158,rz:.138,ridge:.9,axial:.38},{x:.68,ry:.098,rz:.086,ridge:.92,axial:.7},{x:1,ry:0,rz:0,ridge:1,axial:1}]});let _=M(g.pos,g.uv,g.ridge,g.axial,null,null,g.facetUv),v=_.attributes.position.array,y=_.attributes.normal.array,x=_.attributes.uv.array,S=_.attributes.aRidge.array,C=_.attributes.aAxial.array,w=_.attributes.aFacetUv.array,T=_.attributes.position.count,E=[{dir:[.44,.9,.04],len:3.72,rad:1.48,base:[-.08,-.02,0],delay:0},{dir:[.24,.92,.36],len:2.95,rad:1.18,base:[.1,-.02,.18],delay:.002},{dir:[.3,.88,-.4],len:2.82,rad:1.14,base:[.06,-.02,-.2],delay:.003},{dir:[-.46,.8,.38],len:2.38,rad:1.04,base:[-.28,-.02,.24],delay:.004},{dir:[-.52,.78,-.34],len:2.25,rad:1,base:[-.3,-.02,-.22],delay:.005},{dir:[.68,.62,.42],len:2.48,rad:1.02,base:[.28,-.02,.26],delay:.004},{dir:[.66,.64,-.44],len:2.35,rad:.96,base:[.26,-.02,-.26],delay:.005},{dir:[-.08,.74,.68],len:2.18,rad:.92,base:[-.05,-.02,.36],delay:.006},{dir:[-.12,.76,-.66],len:2.22,rad:.94,base:[-.08,-.02,-.36],delay:.007},{dir:[-.74,.66,.05],len:2.05,rad:.9,base:[-.4,-.02,.04],delay:.008},{dir:[.92,.36,.14],len:1.82,rad:.82,base:[.42,-.01,.12],delay:.006},{dir:[.82,.38,-.44],len:1.62,rad:.78,base:[.36,-.01,-.32],delay:.008},{dir:[.48,.34,.82],len:1.56,rad:.74,base:[.24,-.01,.52],delay:.009},{dir:[-.36,.36,.86],len:1.52,rad:.72,base:[-.24,-.01,.54],delay:.01},{dir:[-.88,.4,.26],len:1.58,rad:.76,base:[-.52,-.01,.22],delay:.011},{dir:[-.82,.38,-.42],len:1.48,rad:.72,base:[-.48,-.01,-.32],delay:.012},{dir:[-.22,.34,-.92],len:1.54,rad:.74,base:[-.14,-.01,-.56],delay:.01},{dir:[.44,.36,-.84],len:1.64,rad:.76,base:[.26,-.01,-.48],delay:.008}],D=E.length;for(let e=0;e<D;e++){let g=E[e];p.set(g.dir[0],g.dir[1],g.dir[2]).normalize();let _=g.len,b=g.rad,O=g.delay;f.setFromUnitVectors(d,p);let k=new t.Quaternion().setFromAxisAngle(p,n()*Math.PI*2);f.premultiply(k);for(let t=0;t<T;t++)m.set(v[t*3]*_,v[t*3+1]*b,v[t*3+2]*b).applyQuaternion(f),m.x+=g.base[0],m.y+=g.base[1],m.z+=g.base[2],h.set(y[t*3]/_,y[t*3+1]/b,y[t*3+2]/b).normalize().applyQuaternion(f),r.push(m.x,m.y,m.z),i.push(h.x,h.y,h.z),a.push(x[t*2],x[t*2+1]),o.push(S[t]),s.push(C[t]),c.push(w[t*2],w[t*2+1]),l.push(p.x,p.y,p.z),u.push(_,O,e/D,b)}_.dispose();let O=new t.BufferGeometry;return O.setAttribute(`position`,new t.Float32BufferAttribute(r,3)),O.setAttribute(`normal`,new t.Float32BufferAttribute(i,3)),O.setAttribute(`uv`,new t.Float32BufferAttribute(a,2)),O.setAttribute(`aRidge`,new t.Float32BufferAttribute(o,1)),O.setAttribute(`aAxial`,new t.Float32BufferAttribute(s,1)),O.setAttribute(`aFacetUv`,new t.Float32BufferAttribute(c,2)),O.setAttribute(`aDir`,new t.Float32BufferAttribute(l,3)),O.setAttribute(`aMeta`,new t.Float32BufferAttribute(u,4)),O}function R(){let e=[],n=[],r=[],i=[];for(let t=0;t<=12;t++){let i=t/12,a=2.04-i*2.75,o=.012+i**.78*.46,s=.78*Math.max(.001,i)**-.22*.46;for(let t=0;t<=20;t++){let c=t/20,l=c*Math.PI*2,u=Math.cos(l),d=Math.sin(l);e.push(a,u*o,d*o);let f=s,p=2.75,m=Math.hypot(f,p)||1;n.push(f/m,p/m*u,p/m*d),r.push(i,c)}}for(let e=0;e<12;e++)for(let t=0;t<20;t++){let n=e*21+t,r=n+21;i.push(n,n+1,r,n+1,r+1,r)}let a=new t.BufferGeometry;return a.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),a.setAttribute(`normal`,new t.Float32BufferAttribute(n,3)),a.setAttribute(`uv`,new t.Float32BufferAttribute(r,2)),a.setIndex(i),a}function z(e,n=28){let r=b(e^1680627),i=[],a=[],o=[],s=[];for(let e=0;e<16;e++){let t=i.length/3,c=e/16*Math.PI*2+(r()-.5)*.25,l=1.65+r()*.95,u=r()*.22,d=(e%2==0?1:-1)*(1.1+r()*.7);for(let t=0;t<=n;t++){let r=t/n;for(let t=0;t<2;t++)i.push(r,t*2-1,e),a.push(r,t),o.push(c,l,u,d)}for(let e=0;e<n;e++){let n=t+e*2;s.push(n,n+1,n+2,n+1,n+3,n+2)}}let c=new t.BufferGeometry;return c.setAttribute(`position`,new t.Float32BufferAttribute(i,3)),c.setAttribute(`uv`,new t.Float32BufferAttribute(a,2)),c.setAttribute(`aMeta`,new t.Float32BufferAttribute(o,4)),c.setIndex(s),c}function B(e=48){let n=[],r=[],i=[],a=[],o=[{id:0,phase:0,rad:.52},{id:1,phase:Math.PI,rad:.52},{id:2,phase:Math.PI*.5,rad:.3},{id:3,phase:Math.PI*1.5,rad:.3},{id:4,phase:0,rad:0}];for(let t of o)for(let o=0;o<2;o++){let s=n.length/3;for(let a=0;a<=e;a++){let s=a/e;for(let e=0;e<2;e++)n.push(s,e*2-1,t.id),r.push(s,e),i.push(t.id,o,t.phase,t.rad)}for(let t=0;t<e;t++){let e=s+t*2;a.push(e,e+1,e+2,e+1,e+3,e+2)}}let s=new t.BufferGeometry;return s.setAttribute(`position`,new t.Float32BufferAttribute(n,3)),s.setAttribute(`uv`,new t.Float32BufferAttribute(r,2)),s.setAttribute(`aMeta`,new t.Float32BufferAttribute(i,4)),s.setIndex(a),s}function V(){let e=[],n=[],r=[],i=[];for(let t=0;t<2;t++){let a=e.length/3,o=t===0?.58:.72,s=t===0?.24:-.18;for(let i=0;i<=32;i++){let a=i/32,c=a*Math.PI*2,l=Math.cos(c),u=Math.sin(c);e.push(s*.35,l*o,u*o),n.push(0,a),r.push(t),e.push(-s,+l,+u),n.push(1,a),r.push(t)}for(let e=0;e<32;e++){let t=a+e*2;i.push(t,t+1,t+2,t+1,t+3,t+2)}}let a=new t.BufferGeometry;return a.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),a.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),a.setAttribute(`aRing`,new t.Float32BufferAttribute(r,1)),a.setIndex(i),a}function H(e){let n=b(e^5340361),r=[],i=[],a=[],o=[],s=[],c=[],l=new t.Vector3,u=new t.Vector3,d=new t.Vector3,f=new t.Vector3;for(let e=0;e<32;e++){let t=e*2.39996323+(n()-.5)*.18,p=-.32+e/31*1.24,m=Math.sqrt(Math.max(.06,1-p*p*.72));l.set(Math.cos(t)*m,p,Math.sin(t)*m).normalize(),f.set(+(Math.abs(l.y)>.85),Math.abs(l.y)>.85?0:1,0),u.crossVectors(l,f).normalize(),d.crossVectors(l,u).normalize();let h=1.95+n()*2.35,g=.036+n()*.044,_=2.8+n()*3.2,v=n(),y=[{u:0,w:.12},{u:.22,w:1},{u:1,w:0}];for(let e of[u,d]){let t=r.length/3;for(let t of y){r.push(e.x,e.y,e.z,-e.x,-e.y,-e.z),i.push(t.u,1,t.u,0),s.push(t.w,t.w);for(let e=0;e<2;e++)a.push(l.x,l.y,l.z),o.push(h,g,_,v)}c.push(t,t+1,t+2,t+1,t+3,t+2,t+2,t+3,t+4,t+3,t+5,t+4)}}let p=new t.BufferGeometry;return p.setAttribute(`position`,new t.Float32BufferAttribute(r,3)),p.setAttribute(`uv`,new t.Float32BufferAttribute(i,2)),p.setAttribute(`aDir`,new t.Float32BufferAttribute(a,3)),p.setAttribute(`aMeta`,new t.Float32BufferAttribute(o,4)),p.setAttribute(`aProfile`,new t.Float32BufferAttribute(s,1)),p.setIndex(c),p}function U(){let e=[],n=[],r=[],i=[],a=[{id:0,spin:5.2,span:Math.PI*1.18,tiltX:.42,tiltZ:.28,r0:.72,r1:1},{id:1,spin:-4.6,span:Math.PI*1.05,tiltX:-.68,tiltZ:.54,r0:.76,r1:1},{id:2,spin:6.1,span:Math.PI*.92,tiltX:1.15,tiltZ:-.45,r0:.8,r1:1}],o=new t.Quaternion,s=new t.Vector3;for(let c of a){o.setFromEuler(new t.Euler(c.tiltX,0,c.tiltZ,`XYZ`));let a=e.length/3;for(let t=0;t<=22;t++){let i=t/22,a=i*c.span,l=Math.sin(i*Math.PI),u=(c.r0+c.r1)*.5,d=(c.r1-c.r0)*.5*(.25+.75*l),f=u-d,p=u+d,m=Math.cos(a),h=Math.sin(a);s.set(m*f,l*.06,h*f).applyQuaternion(o),e.push(s.x,s.y,s.z),n.push(i,0),r.push(c.id,c.spin,c.span,c.tiltX),s.set(m*p,-l*.06,h*p).applyQuaternion(o),e.push(s.x,s.y,s.z),n.push(i,1),r.push(c.id,c.spin,c.span,c.tiltX)}for(let e=0;e<22;e++){let t=a+e*2;i.push(t,t+1,t+2,t+1,t+3,t+2)}}let c=new t.BufferGeometry;return c.setAttribute(`position`,new t.Float32BufferAttribute(e,3)),c.setAttribute(`uv`,new t.Float32BufferAttribute(n,2)),c.setAttribute(`aMeta`,new t.Float32BufferAttribute(r,4)),c.setIndex(i),c}function ae(e,n){let r=b(n),i=new t.PlaneGeometry(1,1),a=new t.InstancedBufferGeometry;a.setIndex(i.index.clone()),a.setAttribute(`position`,i.attributes.position.clone()),a.setAttribute(`uv`,i.attributes.uv.clone()),i.dispose();let o=new Float32Array(e*4),s=new Float32Array(e*4);for(let t=0;t<e;t++)o[t*4]=r(),o[t*4+1]=r(),o[t*4+2]=r(),o[t*4+3]=r(),s[t*4]=t/e,s[t*4+1]=r(),s[t*4+2]=r(),s[t*4+3]=r();return a.setAttribute(`aSeed`,new t.InstancedBufferAttribute(o,4)),a.setAttribute(`aExtra`,new t.InstancedBufferAttribute(s,4)),a.instanceCount=e,a}function W(){let e={pos:[],uv:[],ridge:[],axial:[],facetUv:[]};return N(e,{sides:6,twist:.14,rings:[{x:-.68,ry:0,rz:0,ridge:1,axial:0},{x:-.14,ry:.21,rz:.165,ridge:.75,axial:.38},{x:.24,ry:.185,rz:.15,ridge:.88,axial:.66},{x:.84,ry:0,rz:0,ridge:1,axial:1}]}),M(e.pos,e.uv,e.ridge,e.axial,null,null,e.facetUv)}function G(e,n,r){let i=b(r^2276147),a=b(r^4513109),o=W(),s=new t.InstancedBufferGeometry;for(let e of Object.keys(o.attributes))s.setAttribute(e,o.attributes[e].clone());o.dispose();let c=e+n,l=new Float32Array(c*4),u=new Float32Array(c*4),d=new Float32Array(c);for(let t=0;t<e;t++)l[t*4]=i(),l[t*4+1]=i(),l[t*4+2]=i(),l[t*4+3]=i(),u[t*4]=t/e,u[t*4+1]=i(),u[t*4+2]=i(),u[t*4+3]=i(),d[t]=0;for(let t=0;t<n;t++){let r=e+t;l[r*4]=a(),l[r*4+1]=a(),l[r*4+2]=a(),l[r*4+3]=a(),u[r*4]=t/n,u[r*4+1]=a(),u[r*4+2]=a(),u[r*4+3]=a(),d[r]=1}return s.setAttribute(`aSeed`,new t.InstancedBufferAttribute(l,4)),s.setAttribute(`aExtra`,new t.InstancedBufferAttribute(u,4)),s.setAttribute(`aShardMode`,new t.InstancedBufferAttribute(d,1)),s.instanceCount=c,s}function oe(e){let n=new t.InstancedBufferGeometry;n.index=e.index;for(let t of Object.keys(e.attributes))n.attributes[t]=e.attributes[t];return n.instanceCount=e.instanceCount,n}function se(e){let n=new t.BufferGeometry;n.index=e.index;for(let t of Object.keys(e.attributes))n.attributes[t]=e.attributes[t];return n}function ce(e){e&&(e.attributes={},e.index=null,e.dispose())}function K(e,n){let r=[{kind:0,geo:z(e,n.streamSegs)},{kind:1,geo:V()},{kind:2,geo:R()},{kind:3,geo:B(n.ribbonSegs)},{kind:4,geo:H(e)},{kind:5,geo:U()}],i=0,a=0;for(let e of r)i+=e.geo.attributes.position.count,a+=e.geo.index.count;let o=new Float32Array(i*3),s=new Float32Array(i*2),c=new Float32Array(i*3),l=new Float32Array(i*4),u=new Float32Array(i*2),d=i>65535?new Uint32Array(a):new Uint16Array(a),f=[],p=0,m=0;for(let e of r){let t=e.geo,n=t.attributes.position.count,r=t.index.count;if(o.set(t.attributes.position.array,p*3),s.set(t.attributes.uv.array,p*2),t.attributes.normal?c.set(t.attributes.normal.array,p*3):t.attributes.aDir&&c.set(t.attributes.aDir.array,p*3),t.attributes.aMeta)l.set(t.attributes.aMeta.array,p*4);else if(t.attributes.aRing){let e=t.attributes.aRing.array;for(let t=0;t<n;t++)l[(p+t)*4]=e[t]}let i=t.attributes.aProfile?t.attributes.aProfile.array:null;for(let t=0;t<n;t++)u[(p+t)*2]=e.kind,u[(p+t)*2+1]=i?i[t]:1;let a=t.index.array;for(let e=0;e<r;e++)d[m+e]=a[e]+p;f.push({start:m,count:r}),p+=n,m+=r,t.dispose()}let h=new t.BufferGeometry;return h.setAttribute(`position`,new t.BufferAttribute(o,3)),h.setAttribute(`uv`,new t.BufferAttribute(s,2)),h.setAttribute(`aDir`,new t.BufferAttribute(c,3)),h.setAttribute(`aMeta`,new t.BufferAttribute(l,4)),h.setAttribute(`aKindProfile`,new t.BufferAttribute(u,2)),h.setIndex(new t.BufferAttribute(d,1)),h.userData.ranges=f,h}function q(e,n){let r=b(n^3394628),i=new t.PlaneGeometry(1,1),a=new t.InstancedBufferGeometry;a.setIndex(i.index.clone()),a.setAttribute(`position`,i.attributes.position.clone()),a.setAttribute(`uv`,i.attributes.uv.clone()),i.dispose();let o=8+e,s=new Float32Array(o*4),c=new Float32Array(o*4),l=new Float32Array(o);for(let e=0;e<7;e++)c[e*4]=e,l[e]=2;l[7]=1;for(let t=0;t<e;t++){let n=8+t;s[n*4]=r(),s[n*4+1]=r(),s[n*4+2]=r(),s[n*4+3]=r(),c[n*4]=t/e,c[n*4+1]=r(),c[n*4+2]=r(),c[n*4+3]=r(),l[n]=0}return a.setAttribute(`aSeed`,new t.InstancedBufferAttribute(s,4)),a.setAttribute(`aExtra`,new t.InstancedBufferAttribute(c,4)),a.setAttribute(`aBillKind`,new t.InstancedBufferAttribute(l,1)),a.instanceCount=o,a}function J(){let e=new t.PlaneGeometry(1,1,1,1);e.rotateX(-Math.PI/2);let n=I(5.5,12,!0),r=e.attributes.position.count,i=n.attributes.position.count,a=e.index.count,o=n.index.count,s=new Float32Array((r+i)*3),c=new Float32Array((r+i)*2),l=new Float32Array(r+i),u=new Uint16Array(a+o);s.set(e.attributes.position.array,0),s.set(n.attributes.position.array,r*3),c.set(e.attributes.uv.array,0),c.set(n.attributes.uv.array,r*2),l.fill(0,0,r),l.fill(1,r,r+i),u.set(e.index.array,0);let d=n.index.array;for(let e=0;e<o;e++)u[a+e]=d[e]+r;e.dispose(),n.dispose();let f=new t.BufferGeometry;return f.setAttribute(`position`,new t.BufferAttribute(s,3)),f.setAttribute(`uv`,new t.BufferAttribute(c,2)),f.setAttribute(`aGroundPart`,new t.BufferAttribute(l,1)),f.setIndex(new t.BufferAttribute(u,1)),f.userData.ranges=[{start:0,count:a},{start:a,count:o}],f}let Y=`
uniform float uTime;
uniform float uFlightProgress;
uniform float uHeadX;
uniform float uFlightY;
uniform float uIntensity;
uniform float uCrystalSharpness;
uniform float uTrailIntensity;
uniform float uImpactScale;
uniform float uDensity;
uniform float uGlowIntensity;
uniform sampler2D uNoiseTex;
uniform sampler2D uGroundTex;
uniform vec3 uColorCore;
uniform vec3 uColorPrimary;
uniform vec3 uColorMid;
uniform vec3 uColorDeep;
uniform vec3 uColorAccent;
`,le=`
${Y}
varying vec2 vUv;
varying float vFade;

void main() {
  vUv = uv;
  float openT = smoothstep(0.0, 0.24, uTime);
  float recoil = smoothstep(0.84, 0.96, uTime) * 0.22;
  float scale = mix(0.25, 1.0, 1.0 - pow(1.0 - openT, 3.0)) + recoil;
  float fadeOut = 1.0 - smoothstep(1.02, 1.48, uTime);
  vFade = smoothstep(0.0, 0.08, uTime) * fadeOut;

  // Plane lies in YZ facing +X at launch origin
  vec3 p = vec3(position.z, position.x * scale, position.y * scale);
  // Subtle launch kick recoil backward along -X
  p.x -= smoothstep(0.84, 1.25, uTime) * 0.45;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`,ue=`
${Y}
varying vec2 vUv;
varying float vFade;

float segDist(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

void main() {
  if (vFade < 0.004) discard;
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  if (r > 0.98) discard;

  // Counter-rotating outer & inner rune coordinates
  float rotOut = uTime * 0.88;
  float rotIn = -uTime * 1.35;
  vec2 pOut = mat2(cos(rotOut), -sin(rotOut), sin(rotOut), cos(rotOut)) * p;
  vec2 pIn  = mat2(cos(rotIn),  -sin(rotIn),  sin(rotIn),  cos(rotIn))  * p;

  float aOut = atan(pOut.y, pOut.x);
  float aIn  = atan(pIn.y,  pIn.x);

  // Fold into 6-fold rotational symmetry for razor-crisp variable-weight crystalline filigree
  float sector = 3.14159265 / 3.0;
  float aFold = abs(mod(aIn + sector * 0.5, sector) - sector * 0.5);
  vec2 pf = vec2(cos(aFold), sin(aFold)) * r;

  // Tapered main crystalline spokes (thicker near inner ring, razor-needle at tips!)
  float stemW = mix(0.015, 0.004, clamp((r - 0.16) / 0.72, 0.0, 1.0));
  float stem = 1.0 - smoothstep(stemW, stemW + 0.009, segDist(pf, vec2(0.18, 0.0), vec2(0.87, 0.0)));
  float barb1 = 1.0 - smoothstep(0.004, 0.013, segDist(pf, vec2(0.42, 0.0), vec2(0.58, 0.13)));
  float barb2 = 1.0 - smoothstep(0.003, 0.011, segDist(pf, vec2(0.62, 0.0), vec2(0.75, 0.10)));
  // Delicate inner hexagonal crystal lattice + diamond corner star nodes
  float hexOuter = 1.0 - smoothstep(0.005, 0.014, segDist(pf, vec2(0.52, 0.0), vec2(0.52 * cos(sector * 0.5), 0.52 * sin(sector * 0.5))));
  float hexInner = 1.0 - smoothstep(0.004, 0.012, segDist(pf, vec2(0.32, 0.0), vec2(0.32 * cos(sector * 0.5), 0.32 * sin(sector * 0.5))));
  vec2 nodeD = pf - vec2(0.52, 0.0);
  float diamondNode = 1.0 - smoothstep(0.022, 0.036, abs(nodeD.x) * 1.15 + abs(nodeD.y) * 1.55);

  // Hairline dual arcane rings with precision segmented rune arc ticks
  float outerRing = exp(-pow((r - 0.89) * 86.0, 2.0));
  float outerHair = exp(-pow((r - 0.84) * 110.0, 2.0)) * 0.65;
  float midRing   = exp(-pow((r - 0.68) * 95.0, 2.0)) * 0.72;
  float innerRing = exp(-pow((r - 0.24) * 78.0, 2.0)) * 0.85;
  float ticks = smoothstep(0.35, 0.65, cos(aOut * 12.0)) * smoothstep(0.69, 0.72, r) * (1.0 - smoothstep(0.81, 0.84, r));
  float runeBands = ticks * smoothstep(0.15, 0.65, sin(aOut * 24.0 + r * 12.0));

  float frostNoise = texture2D(uNoiseTex, pIn * 0.85 + vec2(0.5, uTime * 0.12)).r;
  float dissolveT = smoothstep(0.95, 1.46, uTime);
  float dissolveMask = smoothstep(dissolveT - 0.14, dissolveT + 0.08, frostNoise * 0.65 + (1.0 - r) * 0.35);

  float lineMask = clamp(
    max(max(stem, max(barb1, barb2)),
        max(max(hexOuter * 0.88, hexInner * 0.72),
            max(diamondNode, max(outerRing, max(outerHair, max(midRing, innerRing))))))
    + runeBands * 0.36,
    0.0, 1.0
  );
  // Subtle dark-sapphire backing glaze + calibrated single-pass Level-2 optical bloom halo around filigree rings!
  float rimGlaze = exp(-pow((r - 0.78) * 9.5, 2.0)) * 0.22 + exp(-r * r * 7.5) * 0.20;
  float edgeClamp = 1.0 - smoothstep(0.89, 0.975, r);
  float opticalGlow = (exp(-pow((r - 0.87) * 11.5, 2.0)) * 0.54 + exp(-pow((r - 0.24) * 9.0, 2.0)) * 0.44 + exp(-r * r * 4.2) * 0.28) * edgeClamp * uGlowIntensity;
  float launchPulse = exp(-pow((uTime - 0.85) * 9.5, 2.0)) * 0.72;

  vec3 baseDark = mix(uColorDeep, uColorMid, 0.40);
  vec3 lineCol = mix(uColorMid, uColorPrimary, 0.68 + 0.32 * outerRing);
  lineCol = mix(lineCol, uColorCore, clamp(stem * 0.45 + diamondNode * 0.85 + innerRing * 0.6 + launchPulse * 0.65, 0.0, 1.0));
  lineCol += uColorAccent * smoothstep(0.68, 0.94, r) * 0.22;

  vec3 col = mix(baseDark, lineCol * (1.22 + launchPulse + uGlowIntensity * 0.18), lineMask);
  col += uColorPrimary * opticalGlow * 0.84;
  float maxC = max(col.r, max(col.g, col.b));
  if (maxC > 0.94) col *= (0.94 + (maxC - 0.94) / (1.0 + (maxC - 0.94) * 1.15)) / maxC;
  float alpha = clamp((lineMask * 0.96 + rimGlaze * (0.55 + 0.45 * frostNoise) + opticalGlow * 0.54) * vFade * dissolveMask, 0.0, 1.0);
  if (alpha < 0.005) discard;

  gl_FragColor = vec4(col * uIntensity, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`,de=`
${Y}
uniform vec3 uDartLayerMask;
attribute float aRidge;
attribute float aAxial;
attribute vec2 aFacetUv;
attribute float aPart;
attribute float aSeed;
attribute float aCrystalMode;

varying vec3 vWorldNormal;
varying vec3 vWorldPos;
varying vec3 vLocalPos;
varying vec2 vUv;
varying vec2 vFacetUv;
varying float vRidge;
varying float vAxial;
varying float vPart;
varying float vReveal;
varying float vMode;

void main() {
  vUv = uv;
  vFacetUv = aFacetUv;
  vRidge = aRidge;
  vAxial = aAxial;
  vPart = aPart;
  vMode = aCrystalMode;

  float layerVis = aCrystalMode < 0.5 ? uDartLayerMask.x : (aCrystalMode < 1.5 ? uDartLayerMask.y : uDartLayerMask.z);
  float t = uTime;
  float impactFade = 1.0 - smoothstep(2.145, 2.160, t);
  if (layerVis < 0.5 || impactFade < 0.01) {
    vReveal = 0.0;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  vec3 p = position;
  vec3 n = normal;
  float forge = smoothstep(0.10, 0.68, t);
  vReveal = impactFade;

  if (aCrystalMode < 0.5) {
    // Hero Lance: crystallize back-to-front + sleek supersonic axial elongation during flight
    float grow = 1.0 - pow(1.0 - forge, 2.6);
    float flyStretch = 1.0 + smoothstep(0.85, 1.18, t) * (1.0 - smoothstep(2.06, 2.15, t)) * 0.12;
    p.x *= mix(0.28, flyStretch, grow);
    p.yz *= mix(0.18, 1.0, smoothstep(0.10, 0.56, t));
    float roll = smoothstep(0.85, 2.15, t) * 1.55 + sin(t * 2.8) * 0.05;
    float c = cos(roll), s = sin(roll);
    p.yz = mat2(c, -s, s, c) * p.yz;
    n.yz = mat2(c, -s, s, c) * n.yz;
    float dtLaunch = (t - 0.87) * 18.0;
    p.x += exp(-(dtLaunch * dtLaunch)) * 0.16;
  } else if (aCrystalMode < 1.5) {
    // 4 Slender Needle Companion Spurs: assemble -> lock into aerodynamic V-echelon -> slow spiral orbit
    float stagger = aPart * 0.06;
    float appear = smoothstep(0.16 + stagger, 0.52 + stagger, t);
    float spread = mix(1.75, 1.0, smoothstep(0.32 + stagger, 0.72, t));
    float spin = t * 1.15 + smoothstep(0.85, 2.15, t) * 3.9 + aPart * 0.4;
    float c = cos(spin), s = sin(spin);
    p.yz *= spread * mix(0.2, 1.0, appear);
    p.x = mix(p.x - 0.55, p.x, appear);
    p.yz = mat2(c, -s, s, c) * p.yz;
    n.yz = mat2(c, -s, s, c) * n.yz;
    vReveal *= appear;
  } else {
    // 3 Sleek Crystalline Fletching Wings: unfurl crisply at forge & lock along arrow tail
    float unfurl = smoothstep(0.22, 0.70, t);
    float easeUnfurl = 1.0 - pow(1.0 - unfurl, 2.8);
    p.yz *= mix(0.15, 1.0, easeUnfurl);
    p.x = mix(p.x + 0.45, p.x, easeUnfurl);
    float roll = smoothstep(0.85, 2.15, t) * 1.55 + sin(t * 2.8) * 0.05;
    float c = cos(roll), s = sin(roll);
    p.yz = mat2(c, -s, s, c) * p.yz;
    n.yz = mat2(c, -s, s, c) * n.yz;
    vReveal *= smoothstep(0.20, 0.34, t);
  }

  vLocalPos = p;
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vWorldPos = wp.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * n);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,et=`
${Y}
varying vec3 vWorldNormal;
varying vec3 vWorldPos;
varying vec3 vLocalPos;
varying vec2 vUv;
varying vec2 vFacetUv;
varying float vRidge;
varying float vAxial;
varying float vPart;
varying float vReveal;
varying float vMode;

void main() {
  if (vReveal < 0.01) discard;

  float forgeFront = smoothstep(0.10, 0.68, uTime) * 1.25;
  if (vAxial > forgeFront) discard;
  float fbD = (vAxial - forgeFront) * 15.0;
  float freezeBand = exp(-(fbD * fbD)) * (1.0 - smoothstep(0.68, 0.85, uTime));

  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(cameraPosition - vWorldPos);
  float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
  float omNdv = 1.0 - ndv;
  float fresnel = omNdv * omNdv * omNdv * sqrt(max(omNdv, 1e-4));

  vec3 L1 = vec3(0.3812, 0.7805, 0.5083);
  vec3 L2 = vec3(-0.7195, -0.2199, -0.6596);
  float diff1 = max(dot(N, L1), 0.0);
  float diff2 = max(dot(N, L2), 0.0);
  float lightVal = clamp(diff1 * 0.88 + diff2 * 0.16 + 0.03, 0.0, 1.0);

  vec3 H1 = normalize(L1 + V);
  vec3 H2 = normalize(L2 + V);
  float spec = pow(max(dot(N, H1), 0.0), 42.0) * 1.35 + pow(max(dot(N, H2), 0.0), 32.0) * 0.45;
  float sharpSpec = smoothstep(0.35, 0.72, spec);

  vec3 refrDir = refract(-V, N, 0.76);
  vec2 crackUv = vec2(vLocalPos.x * 0.85 + refrDir.x * 0.18, (vLocalPos.y + vLocalPos.z) * 1.25 + refrDir.y * 0.18);
  float crack = texture2D(uNoiseTex, crackUv).g;
  float internalVeins = smoothstep(0.76, 0.94, crack);

  float sharpStep = clamp(0.14 - (uCrystalSharpness - 1.0) * 0.07, 0.04, 0.22);
  float band1 = smoothstep(0.24, 0.24 + sharpStep, lightVal);
  float band2 = smoothstep(0.64, 0.64 + sharpStep, lightVal);
  vec3 col = mix(uColorDeep * 0.85, uColorMid, band1);
  col = mix(col, uColorPrimary, band2 * 0.62);

  float edgeLat = min(vFacetUv.y, 1.0 - vFacetUv.y);
  float facetCenter = smoothstep(0.05, 0.26, edgeLat);
  col *= mix(1.0, 0.78, facetCenter * (1.0 - band2) * (1.0 - vAxial * 0.35));

  float ridgeLine = (1.0 - smoothstep(0.0, 0.058, edgeLat)) * (0.16 + 0.42 * fresnel + 0.42 * diff1);
  float diagPlane = smoothstep(0.70, 0.92, texture2D(uNoiseTex, vec2(vLocalPos.x * 0.65 + vLocalPos.y * 0.55 + refrDir.x * 0.22, vLocalPos.z * 0.95 - vLocalPos.x * 0.35)).g);

  float tipHeat = pow(smoothstep(0.72, 1.0, vAxial), 1.65);
  col += uColorPrimary * (internalVeins * 0.34 + diagPlane * 0.24) * (1.0 + tipHeat * 0.85);
  col = mix(col, uColorAccent, fresnel * 0.30 * (1.0 - tipHeat));
  col += uColorPrimary * fresnel * (0.62 * uCrystalSharpness);

  float coreAccent = clamp(
    sharpSpec * 0.88 +
    ridgeLine * 0.48 * uCrystalSharpness +
    tipHeat * 0.66 +
    freezeBand * 0.92,
    0.0, 0.94
  );
  col = mix(col, uColorCore, coreAccent);

  float lsD = (uTime - 0.74) * 14.0;
  float lockShimmer = exp(-(lsD * lsD)) * (0.4 + 0.6 * vAxial);
  col += uColorCore * lockShimmer * 0.45;

  if (vMode < 0.5 && vPart > 0.5) {
    col = mix(uColorPrimary, uColorCore, 0.65 + 0.35 * tipHeat) * (1.28 + 0.26 * uGlowIntensity);
  }
  col += (uColorPrimary * fresnel * 0.44 + uColorCore * (tipHeat * 0.24 + sharpSpec * 0.14)) * uGlowIntensity;
  float maxC = max(col.r, max(col.g, col.b));
  if (maxC > 0.94) col *= (0.94 + (maxC - 0.94) / (1.0 + (maxC - 0.94) * 1.15)) / maxC;

  gl_FragColor = vec4(col * uIntensity, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`,tt=`
${Y}
uniform vec3 uEnergyMaskA; // x=conv, y=launchRings, z=machCone
uniform vec3 uEnergyMaskB; // x=ribbons, y=needleRays, z=shatterArcs
attribute vec3 aDir;
attribute vec4 aMeta;
attribute vec2 aKindProfile; // x=kind (0..5), y=profile

varying vec2 vUv;
varying float vFade;
varying float vKind;
varying float vAux1;
varying float vAux2;
varying vec3 vWorldNormal;
varying vec3 vWorldPos;

void main() {
  vUv = uv;
  float kind = aKindProfile.x;
  vKind = kind;
  vAux1 = 0.0;
  vAux2 = 0.0;
  vWorldNormal = vec3(0.0, 1.0, 0.0);
  vWorldPos = vec3(0.0);

  float vis = 0.0;
  if (kind < 0.5) vis = uEnergyMaskA.x;
  else if (kind < 1.5) vis = uEnergyMaskA.y;
  else if (kind < 2.5) vis = uEnergyMaskA.z;
  else if (kind < 3.5) vis = uEnergyMaskB.x;
  else if (kind < 4.5) vis = uEnergyMaskB.y;
  else vis = uEnergyMaskB.z;

  if (vis < 0.5) {
    vFade = 0.0;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  float baseX = ${l.startX.toFixed(2)};
  float impX  = ${l.impactX.toFixed(2)};
  float baseY = ${l.flightY.toFixed(2)};

  if (kind < 0.5) {
    // Kind 0: Act 1 Inward Convergence Energy Filaments
    float u = position.x;
    float side = position.y;
    float ang0 = aMeta.x;
    float rad0 = aMeta.y;
    float delay = aMeta.z;
    float curl = aMeta.w;

    float localT = clamp((uTime - delay) / 0.62, 0.0, 1.0);
    float easeIn = localT * localT;
    float headU = clamp(localT * 1.45, 0.0, 1.0);
    float tailU = clamp(localT * 1.45 - 0.58, 0.0, 1.0);
    float s = mix(1.0 - headU, 1.0 - tailU, u);

    float r = rad0 * pow(s, 1.15);
    float a = ang0 + (1.0 - s) * curl + uTime * 2.2;
    float x = baseX - 0.30 - pow(s, 1.32) * 1.30 + (1.0 - s) * 0.65;
    vec3 center = vec3(x, baseY + cos(a) * r, sin(a) * r);

    vec3 tang = normalize(vec3(1.1, -sin(a) * curl - cos(a), cos(a) * curl - sin(a)));
    vec4 mv = modelViewMatrix * vec4(center, 1.0);
    vec3 viewTang = normalize((modelViewMatrix * vec4(tang, 0.0)).xyz + vec3(1e-4, 0.0, 0.0));
    vec2 perp = normalize(vec2(-viewTang.y, viewTang.x) + vec2(0.0, 1e-4));

    float w = (0.024 + 0.082 * sin(u * 3.14159265)) * (0.45 + 0.55 * s);
    mv.xy += perp * side * w * length(modelMatrix[1].xyz);

    vFade = smoothstep(0.02, 0.14, uTime - delay) * (1.0 - smoothstep(0.70, 0.85, uTime)) * (1.0 - easeIn * 0.18);
    gl_Position = projectionMatrix * mv;
    return;
  }

  if (kind < 1.5) {
    // Kind 1: Dual Launch Shockwave Rings at forge origin
    float ring = aMeta.x;
    vAux1 = ring;
    float delay = ring * 0.06;
    float age = max(0.0, uTime - (0.83 + delay));
    float life = clamp(age / (0.56 - ring * 0.08), 0.0, 1.0);
    float ease = 1.0 - pow(1.0 - life, 2.6);

    float scale = mix(0.42, 2.35 + ring * 0.55, ease);
    vec3 p = vec3(
      baseX + position.x * (1.0 - life * 0.4) - life * (0.45 + ring * 0.35),
      baseY + position.y * scale,
      position.z * scale
    );
    vFade = smoothstep(0.0, 0.06, life) * (1.0 - smoothstep(0.35, 1.0, life));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    return;
  }

  if (kind < 2.5) {
    // Kind 2: Razor-Tight Aerodynamic Mach-Frost Slipstream Veil on flying dart
    float launchIn = smoothstep(0.78, 0.92, uTime);
    float impactOut = 1.0 - smoothstep(2.145, 2.160, uTime);
    vFade = launchIn * impactOut;
    if (vFade < 0.005) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    float dtP = (uTime - 0.88) * 10.0;
    float punch = 1.0 + exp(-(dtP * dtP)) * 0.28;
    float yzScale = mix(0.45, punch, launchIn);
    vec3 p = vec3(uHeadX + position.x, uFlightY + position.y * yzScale, position.z * yzScale);
    vec4 wp = modelMatrix * vec4(p, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * aDir);
    gl_Position = projectionMatrix * viewMatrix * wp;
    return;
  }

  if (kind < 3.5) {
    // Kind 3: Twin 3D Helical Frost Ribbons + Central Slipstream
    float u = position.x;
    float side = position.y;
    float id = aMeta.x;
    float orth = aMeta.y;
    float phase = aMeta.z;
    float baseRad = aMeta.w;
    vAux1 = id;

    float postImpact = max(0.0, uTime - 2.15);
    float trailMaxLen = id > 3.5 ? 4.4 : (id > 1.5 ? 4.1 : 5.2);
    float traveled = max(0.0, uHeadX - baseX);
    float activeLen = min(traveled, trailMaxLen);

    float shrinkAfterHit = smoothstep(0.0, 0.72, postImpact);
    float frontX = uHeadX - (id > 3.5 ? 0.15 : 0.48);
    float tailX = max(baseX, frontX - activeLen * (1.0 - shrinkAfterHit * 0.55));
    float x = mix(frontX, tailX, u);

    float twistRate = id > 1.5 ? 2.45 : 1.55;
    float spinSign = mod(id, 2.0) < 0.5 ? 1.0 : -1.0;
    float a = phase + x * twistRate * spinSign - uTime * (id > 1.5 ? 3.2 : 2.1);

    float radEnv = smoothstep(0.0, 0.14, u) * (1.0 + u * 0.65) * (1.0 + shrinkAfterHit * 0.38);
    float r = baseRad * radEnv;
    vec3 center = vec3(x, uFlightY + cos(a) * r, sin(a) * r);

    vec3 radDir = id > 3.5 ? vec3(0.0, 1.0, 0.0) : normalize(vec3(0.0, cos(a), sin(a)));
    vec3 tanDir = id > 3.5 ? vec3(0.0, 0.0, 1.0) : normalize(vec3(0.0, -sin(a), cos(a)));
    vec3 widthDir = orth < 0.5 ? radDir : tanDir;

    float baseWidth = id > 3.5 ? 0.24 : (id > 1.5 ? 0.14 : 0.23);
    float width = baseWidth * smoothstep(0.0, 0.10, u) * pow(max(0.0, 1.0 - u), 0.75);
    vec3 p = center + widthDir * side * width;

    float launchVis = smoothstep(0.84, 0.94, uTime);
    float tailDie = 1.0 - smoothstep(2.20, 2.95, uTime);
    vFade = launchVis * tailDie * clamp(activeLen / 0.85, 0.0, 1.0) * uTrailIntensity;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    return;
  }

  if (kind < 4.5) {
    // Kind 4: 32 Staggered Impact Radial Needle Rays
    float age = uTime - 2.15;
    float dur = 0.21 + aMeta.w * 0.14;
    if (age < 0.0 || age >= dur) {
      vFade = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    float life = clamp(age / dur, 0.0, 1.0);
    float innerDist = (0.12 + life * aMeta.z * 0.48) * uImpactScale;
    float rayLen = aMeta.x * (0.70 + (1.0 - pow(1.0 - life, 2.4)) * 0.58) * (1.0 - life * 0.58) * uImpactScale;
    float dist = innerDist + uv.x * rayLen;
    float wid = aMeta.y * aKindProfile.y * pow(max(0.0, 1.0 - life), 1.65) * uImpactScale;

    vec3 p = vec3(impX, baseY, 0.0) + aDir * dist + position * wid;
    float f = 1.0 - smoothstep(0.18, 0.96, life);
    vFade = f * f;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    return;
  }

  // Kind 5: 3 Counter-Rotating Silky Shattered Frost Crescent Slash Arcs
  vAux1 = aMeta.x;
  float age = uTime - (2.152 + aMeta.x * 0.022);
  float dur = 0.78 + aMeta.x * 0.10;
  if (age < 0.0 || age > dur) {
    vFade = 0.0;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  float life = age / dur;
  vAux2 = life;
  float ease = 1.0 - pow(1.0 - life, 2.8);
  float scale = mix(0.82, 2.85 + aMeta.x * 0.34, ease) * uImpactScale;

  float spin = age * aMeta.y;
  float c = cos(spin), s = sin(spin);
  vec3 lp = position * scale;
  lp.xz = mat2(c, -s, s, c) * lp.xz;
  vec3 p = vec3(impX, baseY, 0.0) + lp;

  vFade = smoothstep(0.0, 0.04, life) * (1.0 - smoothstep(0.38, 1.0, life));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`,nt=`
${Y}
varying vec2 vUv;
varying float vFade;
varying float vKind;
varying float vAux1;
varying float vAux2;
varying vec3 vWorldNormal;
varying vec3 vWorldPos;

void main() {
  if (vFade < 0.005) discard;
  vec3 col = vec3(0.0);
  float alpha = 0.0;

  if (vKind < 0.5) {
    // Kind 0: Convergence Streams + single-pass optical bloom halo
    float across = abs(vUv.y * 2.0 - 1.0);
    float core = exp(-across * across * 18.0);
    float halo = exp(-across * across * 4.2);
    float skirt = exp(-across * across * 1.9) * 0.24 * uGlowIntensity;
    float tip = smoothstep(0.0, 0.16, vUv.x) * (1.0 - smoothstep(0.72, 1.0, vUv.x));
    col = mix(uColorMid, uColorPrimary, clamp(halo + skirt, 0.0, 1.0));
    col = mix(col, uColorCore, core * 0.90);
    col *= uIntensity * (1.48 + 0.24 * uGlowIntensity);
    alpha = (core + halo * (0.42 + 0.16 * uGlowIntensity) + skirt) * tip * vFade;
  } else if (vKind < 1.5) {
    // Kind 1: Launch Shockwave Rings
    float across = vUv.x;
    float band = sin(across * 3.14159265);
    float rD = (across - 0.82) * 14.0;
    float rim = exp(-(rD * rD));
    float sD = (across - 0.80) * 5.2;
    float rimGlow = exp(-(sD * sD)) * 0.30 * uGlowIntensity;
    float n = texture2D(uNoiseTex, vec2(vUv.y * 3.0 + vAux1 * 0.4, across * 1.5 - uTime * 1.4)).g;
    float erode = smoothstep(0.18 + (1.0 - vFade) * 0.45, 0.78, n + rim * 0.45);
    col = mix(uColorMid, uColorPrimary, clamp(0.55 + rim * 0.45 + rimGlow, 0.0, 1.0));
    col = mix(col, uColorCore, rim * 0.85);
    col *= uIntensity * (1.18 + 0.24 * uGlowIntensity);
    alpha = (band * 0.55 + rim * 0.78 + rimGlow) * erode * vFade;
  } else if (vKind < 2.5) {
    // Kind 2: Mach-Frost Bow Cone
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(1.0 - abs(dot(N, V)), 2.35);
    float streak1 = texture2D(uNoiseTex, vec2(vUv.x * 2.2 - uTime * 4.4, vUv.y * 3.0)).b;
    float streak2 = texture2D(uNoiseTex, vec2(vUv.x * 3.6 - uTime * 6.2, vUv.y * 2.0 + 0.37)).g;
    float streakCut = smoothstep(0.32, 0.84, streak1);
    float chevronMod = 0.04 * cos(vUv.y * 37.6991 + uTime * 4.0);
    float sr1 = (vUv.x - 0.16 + chevronMod) * 18.0;
    float sr2 = (vUv.x - 0.44 + chevronMod * 1.4) * 15.0;
    float shockRing = (exp(-(sr1 * sr1)) + exp(-(sr2 * sr2)) * 0.55) * (0.30 + 0.70 * streakCut);
    float axialViewFade = mix(0.38, 1.0, smoothstep(0.05, 0.65, 1.0 - abs(V.x)));
    float tipMask = smoothstep(0.0, 0.08, vUv.x) * (1.0 - smoothstep(0.48, 1.0, vUv.x));
    float edgeMask = (fresnel * streakCut * (0.72 + 0.20 * uGlowIntensity) + shockRing * (0.58 + 0.16 * uGlowIntensity)) * axialViewFade;
    alpha = clamp(edgeMask * tipMask * vFade * 0.54, 0.0, 1.0);
    col = mix(uColorMid, uColorPrimary, clamp(fresnel * 0.68 + streakCut * 0.45, 0.0, 1.0));
    col = mix(col, uColorCore, clamp(shockRing * 0.74 + streak2 * 0.25, 0.0, 1.0));
    col *= uIntensity * (1.16 + 0.26 * uGlowIntensity);
  } else if (vKind < 3.5) {
    // Kind 3: Helical Frost Ribbons + Central Slipstream + soft cyan bloom skirt
    float u = vUv.x;
    float across = abs(vUv.y * 2.0 - 1.0);
    float streak = texture2D(uNoiseTex, vec2(u * 2.8 - uTime * 2.2 + vAux1 * 0.23, vUv.y * 1.4)).b;
    float crack  = texture2D(uNoiseTex, vec2(u * 2.2 - uTime * 1.4, vUv.y * 1.2 + vAux1 * 0.31)).g;
    float edgeFade = 1.0 - smoothstep(0.32, 1.0, across);
    float coreLine = exp(-across * across * 16.0);
    float glowSkirt = exp(-across * across * 3.6) * 0.26 * uGlowIntensity;
    float erode = smoothstep(u * 0.62 - 0.08, u * 0.62 + 0.34, streak * 0.65 + crack * 0.45 + (1.0 - across) * 0.22);
    float alongFade = smoothstep(0.0, 0.08, u) * pow(max(0.0, 1.0 - u), 1.35);
    col = mix(uColorMid, uColorPrimary, clamp((1.0 - u) * 0.75 + coreLine * 0.45 + glowSkirt, 0.0, 1.0));
    col = mix(col, uColorAccent, u * 0.28);
    col = mix(col, uColorCore, coreLine * (1.0 - u * 0.75) * (vAux1 > 3.5 ? 0.85 : 0.58));
    col *= uIntensity * (1.06 + 0.22 * uGlowIntensity);
    alpha = clamp((edgeFade * 0.55 + coreLine * 0.64 + glowSkirt) * erode * alongFade * vFade, 0.0, 1.0) * 0.90;
  } else if (vKind < 4.5) {
    // Kind 4: Impact Radial Needle Rays
    if (vFade < 0.025) discard;
    float across = abs(vUv.y * 2.0 - 1.0);
    float core = exp(-across * across * 11.0);
    float aura = exp(-across * across * 3.0) * 0.32 * uGlowIntensity;
    float tip = smoothstep(0.0, 0.12, vUv.x) * (1.0 - smoothstep(0.55, 1.0, vUv.x));
    vec3 tint = mix(uColorMid, uColorPrimary, clamp(vFade * 1.15, 0.0, 1.0));
    col = mix(tint, uColorCore, clamp(core * 0.78 * vFade + (1.0 - vUv.x) * 0.38 * vFade, 0.0, 1.0));
    col *= uIntensity * (1.42 + 0.28 * uGlowIntensity);
    alpha = (core + aura) * tip * vFade;
    if (alpha < 0.02) discard;
  } else {
    // Kind 5: Shattered Frost Crescent Slash Arcs
    float headCut = smoothstep(vAux2 * 0.72, vAux2 * 0.72 + 0.16, vUv.x);
    float tipMask = headCut * (1.0 - smoothstep(0.82, 1.0, vUv.x));
    float across = abs(vUv.y * 2.0 - 1.0);
    float streak = texture2D(uNoiseTex, vec2(vUv.x * 2.4 - vAux2 * 2.2 + vAux1 * 0.27, vUv.y * 1.1)).b;
    float mist   = texture2D(uNoiseTex, vec2(vUv.x * 1.5 - vAux2 * 1.2, vUv.y * 0.9 + vAux1 * 0.35)).r;
    float bD = (vUv.y - 0.78) * 12.0;
    float bladeRim = exp(-(bD * bD));
    float gD = (vUv.y - 0.76) * 4.8;
    float bladeGlow = exp(-(gD * gD)) * 0.28 * uGlowIntensity;
    float bodyRibbon = (1.0 - smoothstep(0.18, 1.0, across)) * smoothstep(0.20 + vAux2 * 0.35, 0.78, streak * 0.62 + mist * 0.38 + bladeRim * 0.5);
    col = mix(uColorMid, uColorPrimary, clamp(0.45 + bladeRim * 0.55 + streak * 0.25 + bladeGlow, 0.0, 1.0));
    col = mix(col, uColorCore, bladeRim * 0.88);
    col += uColorAccent * (1.0 - vUv.y) * 0.24;
    col *= uIntensity * (1.26 + 0.24 * uGlowIntensity);
    alpha = (bodyRibbon * 0.52 + bladeRim * 0.88 + bladeGlow) * tipMask * vFade;
  }

  if (alpha < 0.005) discard;
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`,rt=`
${Y}
attribute vec4 aSeed;
attribute vec4 aExtra;
varying vec2 vUv;
varying float vFade;
varying float vSeed;
varying float vLife;

void main() {
  vUv = uv;
  vSeed = aSeed.w;

  if (aExtra.x > uDensity) {
    vFade = 0.0;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  bool isImpact = aExtra.x > 0.60;
  float born, lifeDur;
  vec3 p;
  vec2 scaleXY;
  float spin;

  if (!isImpact) {
    float frac = aExtra.x / 0.60;
    born = mix(0.86, 2.12, frac);
    lifeDur = 1.05 + aSeed.z * 0.65;
    float age = uTime - born;
    if (age <= 0.0 || age >= lifeDur) {
      vFade = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    float life = age / lifeDur;
    vLife = life;
    float spawnX = mix(${l.startX.toFixed(2)}, ${l.impactX.toFixed(2)}, 0.34 * (1.0 - pow(1.0 - frac, 2.25)) + 0.66 * pow(frac, 1.38));
    float ang = aSeed.x * 6.283185 + life * 0.85;
    float rad = 0.18 + life * (0.42 + aSeed.y * 0.42);
    p = vec3(
      spawnX - life * (0.55 + aSeed.w * 0.45),
      max(0.22, uFlightY + cos(ang) * rad * 0.65 - life * life * 0.46),
      sin(ang) * rad * 0.78
    );
    float sBase = (0.42 + life * 0.82) * (0.72 + aSeed.z * 0.48);
    // Elongated aerodynamic slipstream aspect (2.3:1) -> sleek vapor wisps!
    scaleXY = vec2(sBase * 2.25, sBase * 0.72);
    spin = (aSeed.w - 0.5) * 0.28;
    vFade = smoothstep(0.0, 0.15, life) * (1.0 - smoothstep(0.32, 1.0, life)) * 0.32 * (0.35 + 0.65 * uTrailIntensity);
  } else {
    float frac = (aExtra.x - 0.60) / 0.40;
    born = 2.16 + frac * 0.18;
    lifeDur = 1.40 + aSeed.z * 0.85;
    float age = uTime - born;
    if (age <= 0.0 || age >= lifeDur) {
      vFade = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    float life = age / lifeDur;
    vLife = life;
    float ease = 1.0 - pow(1.0 - life, 2.4);
    float ang = aSeed.x * 6.283185;
    float reach = (0.75 + aSeed.w * 2.15) * ease * uImpactScale;
    // Low swirling cold-air mist hugging ground crater & rising gently through crystal spires
    p = vec3(
      ${l.impactX.toFixed(2)} + cos(ang) * reach,
      max(0.20, 0.45 + aSeed.y * 1.15 - life * 0.32),
      sin(ang) * reach
    );
    float sBase = (0.58 + ease * 1.25) * (0.72 + aSeed.z * 0.45) * uImpactScale;
    scaleXY = vec2(sBase * 1.85, sBase * 0.76);
    spin = (aSeed.w - 0.5) * 0.38 + life * (aSeed.x > 0.5 ? 0.25 : -0.25);
    vFade = smoothstep(0.0, 0.12, life) * (1.0 - smoothstep(0.32, 1.0, life)) * 0.34;
  }

  vec2 rotPos = mat2(cos(spin), -sin(spin), sin(spin), cos(spin)) * (position.xy * scaleXY);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  mv.xy += rotPos * length(modelMatrix[1].xyz);
  gl_Position = projectionMatrix * mv;
}
`,it=`
${Y}
varying vec2 vUv;
varying float vFade;
varying float vSeed;
varying float vLife;

void main() {
  if (vFade < 0.004) discard;
  vec2 q = vUv * 2.0 - 1.0;
  float r = length(q);
  if (r > 1.0) discard;

  float n1 = texture2D(uNoiseTex, vec2(vUv.x * 0.8 - vLife * 0.35 + vSeed, vUv.y * 1.4)).r;
  float streak = texture2D(uNoiseTex, vec2(vUv.x * 1.6 - vLife * 0.55 + vSeed * 1.7, vUv.y * 2.2)).b;
  float density = n1 * 0.58 + streak * 0.42;

  float radial = pow(max(0.0, 1.0 - r), 1.65);
  float wisp = smoothstep(0.28 + vLife * 0.25, 0.82, density + (1.0 - r) * 0.22);
  float alpha = radial * wisp * vFade;
  if (alpha < 0.004) discard;

  float lit = clamp(0.42 + (-q.y * 0.28 + density * 0.45), 0.0, 1.0);
  vec3 col = mix(uColorDeep * 1.30, uColorMid * 1.15, lit);
  col = mix(col, uColorPrimary, smoothstep(0.62, 1.0, lit) * 0.55);
  gl_FragColor = vec4(col * (0.85 + 0.22 * uIntensity), alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`,at=`
${Y}
uniform vec2 uShardLayerMask; // x = trailingIceChips, y = impactIceShrapnel
attribute float aRidge;
attribute float aAxial;
attribute vec2 aFacetUv;
attribute vec4 aSeed;
attribute vec4 aExtra;
attribute float aShardMode; // 0.0 = trailing chips, 1.0 = impact shrapnel

varying vec3 vWorldNormal;
varying vec3 vWorldPos;
varying vec2 vFacetUv;
varying float vRidge;
varying float vFade;
varying float vGlint;

mat3 rotAxisAngle(vec3 axis, float angle) {
  float s = sin(angle), c = cos(angle), oc = 1.0 - c;
  return mat3(
    oc*axis.x*axis.x + c,        oc*axis.x*axis.y - axis.z*s, oc*axis.z*axis.x + axis.y*s,
    oc*axis.x*axis.y + axis.z*s, oc*axis.y*axis.y + c,        oc*axis.y*axis.z - axis.x*s,
    oc*axis.z*axis.x - axis.y*s, oc*axis.y*axis.z + axis.x*s, oc*axis.z*axis.z + c
  );
}

void main() {
  vRidge = aRidge;
  vFacetUv = aFacetUv;
  float layerVis = aShardMode < 0.5 ? uShardLayerMask.x : uShardLayerMask.y;
  if (layerVis < 0.5 || aExtra.x > uDensity) {
    vFade = 0.0;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  vec3 center;
  float shardScale;
  float age;
  float life;

  if (aShardMode < 0.5) {
    // Trailing tumbling ice chips flaking off during flight (0.86s -> 2.14s)
    float frac = aExtra.x;
    float born = mix(0.86, 2.13, frac);
    float dur = 0.95 + aSeed.z * 0.65;
    age = uTime - born;
    if (age <= 0.0 || age >= dur) {
      vFade = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    life = age / dur;
    float spawnX = mix(${l.startX.toFixed(2)}, ${l.impactX.toFixed(2)}, 0.34 * (1.0 - pow(1.0 - frac, 2.25)) + 0.66 * pow(frac, 1.38)) - 0.35;
    float ang = aSeed.x * 6.283185;
    float outSpd = 0.55 + aSeed.y * 1.40;
    float yPos = uFlightY + cos(ang) * (0.28 + outSpd * age * 0.55) - 2.35 * age * age;
    if (yPos < 0.06) yPos = 0.06 + abs(yPos - 0.06) * 0.28;
    center = vec3(
      spawnX - age * (0.75 + aSeed.w * 1.15),
      yPos,
      sin(ang) * (0.28 + outSpd * age)
    );
    shardScale = (0.11 + aSeed.w * 0.17) * smoothstep(0.0, 0.06, life) * (1.0 - smoothstep(0.68, 1.0, life));
    vFade = 1.0 - smoothstep(0.75, 1.0, life);
  } else {
    // Impact high-velocity ballistic shrapnel bursting cleanly outward from flash perimeter (no dark center stub!)
    float born = 2.168 + aSeed.w * 0.040;
    float dur = 1.55 + aSeed.z * 0.72;
    age = uTime - born;
    if (age <= 0.0 || age >= dur) {
      vFade = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    life = age / dur;
    float phi = aSeed.x * 6.283185;
    float cosTheta = -0.25 + aSeed.y * 1.22;
    float sinTheta = sqrt(max(0.0, 1.0 - cosTheta * cosTheta));
    vec3 velDir = normalize(vec3(cos(phi) * sinTheta * 0.92 + 0.12, cosTheta + 0.32, sin(phi) * sinTheta));
    float v0 = (4.8 + aExtra.y * 5.8) * uImpactScale;
    float dragT = (1.0 - exp(-age * 1.15)) / 1.15;
    vec3 rawPos = vec3(${l.impactX.toFixed(2)}, uFlightY, 0.0) + velDir * (0.38 * uImpactScale + v0 * dragT);
    rawPos.y -= 4.9 * age * age;
    if (rawPos.y < 0.05) {
      float under = 0.05 - rawPos.y;
      rawPos.y = 0.05 + under * 0.24 * exp(-age * 1.4);
    }
    center = rawPos;
    shardScale = (0.14 + aExtra.z * 0.24) * uImpactScale * (1.0 - smoothstep(0.72, 1.0, life));
    vFade = 1.0 - smoothstep(0.78, 1.0, life);
  }

  vec3 rotAxis = normalize(vec3(aSeed.x - 0.5, aSeed.y - 0.5, aSeed.z - 0.5) + vec3(0.01, 0.2, 0.03));
  float spinAng = aExtra.w * 6.28 + age * (4.5 + aSeed.w * 7.5);
  mat3 R = rotAxisAngle(rotAxis, spinAng);

  vec3 localP = R * (position * shardScale);
  vec3 localN = R * normal;
  vGlint = pow(max(0.0, sin(uTime * 12.0 + aSeed.x * 41.0)), 10.0);

  vec4 wp = modelMatrix * vec4(center + localP, 1.0);
  vWorldPos = wp.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * localN);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,ot=`
${Y}
varying vec3 vWorldNormal;
varying vec3 vWorldPos;
varying vec2 vFacetUv;
varying float vRidge;
varying float vFade;
varying float vGlint;

void main() {
  if (vFade < 0.02) discard;
  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(cameraPosition - vWorldPos);
  vec3 L1 = normalize(vec3(0.42, 0.86, 0.56));
  float fresnel = pow(1.0 - abs(dot(N, V)), 3.0);
  float lit = clamp(max(dot(N, L1), 0.0) * 0.90 + 0.04, 0.0, 1.0);
  vec3 H1 = normalize(L1 + V);
  float spec = smoothstep(0.38, 0.72, pow(max(dot(N, H1), 0.0), 34.0));

  float edgeLat = min(vFacetUv.y, 1.0 - vFacetUv.y);
  float bevel = (1.0 - smoothstep(0.0, 0.11, edgeLat)) * 0.45;

  vec3 col = mix(uColorDeep * 0.88, uColorMid, smoothstep(0.22, 0.40, lit));
  col = mix(col, uColorPrimary, smoothstep(0.60, 0.80, lit) * 0.65 + fresnel * 0.55);
  col = mix(col, uColorCore, clamp(spec * 0.85 + bevel * 0.42 + vGlint * 0.65, 0.0, 0.92));
  gl_FragColor = vec4(col * uIntensity, vFade);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`,st=`
${Y}
uniform vec3 uBillboardMask; // x=dust, y=starburstCore, z=opticalAura
attribute vec4 aSeed;
attribute vec4 aExtra;
attribute float aBillKind;

varying vec2 vUv;
varying float vFade;
varying float vBillKind;
varying float vAux1;
varying float vAux2;

void main() {
  vUv = uv;
  vBillKind = aBillKind;
  vAux1 = 0.0;
  vAux2 = 0.0;

  float t = uTime;
  float baseX = ${l.startX.toFixed(2)};
  float impX  = ${l.impactX.toFixed(2)};
  float baseY = ${l.flightY.toFixed(2)};

  // Kind 2: 7 Volumetric Level-2 Optical Aura Sprites (replaces 6-pass HalfFloat FBO blur!)
  if (aBillKind > 1.5) {
    if (uBillboardMask.z < 0.5 || uGlowIntensity <= 0.001) {
      vFade = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    float id = aExtra.x;
    vec3 p = vec3(0.0);
    vec2 scaleXY = vec2(0.0);
    float fade = 0.0;
    float coreBias = 0.22;

    if (id < 0.5) {
      // Aura 0: Act 1 Cast Sigil & Cryo-Forge Optical Halo
      if (t >= 0.02 && t <= 1.48) {
        float lp = exp(-pow((t - 0.85) * 9.0, 2.0));
        float env = smoothstep(0.02, 0.24, t) * (1.0 - smoothstep(1.00, 1.46, t));
        p = vec3(baseX, baseY, 0.0);
        scaleXY = vec2(3.55 + lp * 1.25);
        fade = env * (0.38 + lp * 0.30);
        coreBias = 0.26 + lp * 0.36;
      }
    } else if (id < 1.5) {
      // Aura 1: Moving Dart Crystal Lance & Companion Cluster Optical Glow
      if (t >= 0.14 && t <= 2.16) {
        float env = smoothstep(0.14, 0.55, t) * (1.0 - smoothstep(2.14, 2.16, t));
        p = vec3(uHeadX + 0.22, uFlightY, 0.0);
        scaleXY = vec2(3.25, 2.05);
        fade = env * 0.36;
        coreBias = 0.30;
      }
    } else if (id < 2.5) {
      // Aura 2: Mid-Trail Luminous Slipstream Halo
      if (t >= 0.88 && t <= 2.75 && uTrailIntensity > 0.01) {
        float env = smoothstep(0.88, 1.16, t) * (1.0 - smoothstep(2.18, 2.72, t)) * (0.35 + 0.65 * uTrailIntensity);
        p = vec3(max(baseX, uHeadX - 1.85), uFlightY, 0.0);
        scaleXY = vec2(4.45, 1.52);
        fade = env * 0.24;
        coreBias = 0.16;
      }
    } else if (id < 3.5) {
      // Aura 3: Instant Impact Flash Optical Bloom (tight + mid + wide lens radiance)
      float age = t - 2.148;
      if (age >= 0.0 && age <= 0.64) {
        float env = smoothstep(0.0, 0.015, age) * exp(-age * 5.8);
        p = vec3(impX, baseY, 0.0);
        scaleXY = vec2((4.5 + (1.0 - exp(-age * 16.0)) * 2.3) * uImpactScale);
        fade = env * 0.60;
        coreBias = 0.56 * exp(-age * 7.5);
      }
    } else if (id < 4.5) {
      // Aura 4: Crystal Bloom Crown Spire Atmospheric Illumination
      float age = t - 2.15;
      if (age >= 0.0 && age <= 2.22) {
        float env = smoothstep(0.0, 0.14, age) * (1.0 - smoothstep(1.15, 2.18, age));
        p = vec3(impX, 1.65 * uImpactScale, 0.0);
        scaleXY = vec2(4.85, 4.35) * uImpactScale;
        fade = env * 0.32;
        coreBias = 0.20;
      }
    } else if (id < 5.5) {
      // Aura 5: Obsidian Crater Ground Radiance Bounce
      float age = t - 2.15;
      if (age >= 0.0 && age <= 2.52) {
        float env = smoothstep(0.0, 0.16, age) * (1.0 - smoothstep(1.30, 2.48, age));
        p = vec3(impX, 0.38, 0.0);
        scaleXY = vec2(5.85, 2.65) * uImpactScale;
        fade = env * 0.28;
        coreBias = 0.16;
      }
    } else {
      // Aura 6: Launch Recoil Shock Flash Halo
      float age = t - 0.82;
      if (age >= 0.0 && age <= 0.58) {
        float env = smoothstep(0.0, 0.025, age) * exp(-age * 6.5);
        p = vec3(baseX + 0.35, baseY, 0.0);
        scaleXY = vec2(3.65 + age * 2.3);
        fade = env * 0.38;
        coreBias = 0.36;
      }
    }

    if (fade < 0.004) {
      vFade = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    vFade = fade;
    vAux1 = coreBias;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    mv.xy += position.xy * scaleXY * length(modelMatrix[1].xyz);
    gl_Position = projectionMatrix * mv;
    return;
  }

  // Kind 1: Instant Impact Starburst Core (t = 2.15s..2.57s, ZERO impact frame!)
  if (aBillKind > 0.5) {
    float age = t - 2.15;
    if (uBillboardMask.y < 0.5 || age < 0.0 || age > 0.42) {
      vFade = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    vFade = 1.0;
    vAux1 = age;
    float scale = (3.45 + (1.0 - exp(-age * 26.0)) * 1.45) * uImpactScale;
    vec4 mv = modelViewMatrix * vec4(impX, baseY, 0.0, 1.0);
    mv.xy += position.xy * scale * length(modelMatrix[1].xyz);
    gl_Position = projectionMatrix * mv;
    return;
  }

  // Kind 0: Sparkling Diamond Starlight Dust & Delicate Ice Crystal Micro-Glints
  if (uBillboardMask.x < 0.5 || aExtra.x > uDensity) {
    vFade = 0.0;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vAux1 = step(0.78, aSeed.w);

  vec3 p;
  float sz;
  if (aExtra.x < 0.22) {
    float local = clamp((t - aSeed.y * 0.25) / 1.15, 0.0, 1.0);
    float a = aSeed.x * 6.283185 + t * 1.4;
    float r = (0.35 + aSeed.z * 1.65) * (1.0 - local * 0.35);
    p = vec3(baseX + (aSeed.w - 0.5) * 1.2, uFlightY + cos(a) * r, sin(a) * r);
    sz = 0.085 + aSeed.w * 0.135;
    vFade = smoothstep(0.06, 0.25, t) * (1.0 - smoothstep(1.05, 1.55, t));
  } else if (aExtra.x < 0.60) {
    float frac = (aExtra.x - 0.22) / 0.38;
    float born = mix(0.86, 2.13, frac);
    float dur = 1.25 + aSeed.z * 0.95;
    float age = t - born;
    if (age <= 0.0 || age >= dur) {
      vFade = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    float life = age / dur;
    float spawnX = mix(baseX, impX, 0.34 * (1.0 - pow(1.0 - frac, 2.25)) + 0.66 * pow(frac, 1.38));
    float a = aSeed.x * 6.283185 + age * 0.8;
    float rad = 0.24 + aSeed.y * 0.82 + life * 0.48;
    p = vec3(
      spawnX - age * (0.25 + aSeed.w * 0.45),
      max(0.14, uFlightY + cos(a) * rad - life * 0.62),
      sin(a) * rad
    );
    sz = (0.075 + aSeed.w * 0.145) * sin(life * 3.14159265);
    vFade = smoothstep(0.0, 0.12, life) * (1.0 - smoothstep(0.65, 1.0, life)) * (0.4 + 0.6 * uTrailIntensity);
  } else {
    float frac = (aExtra.x - 0.60) / 0.40;
    float born = 2.16 + frac * 0.95;
    float dur = 1.45 + aSeed.z * 0.95;
    float age = t - born;
    if (age <= 0.0 || age >= dur) {
      vFade = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    float life = age / dur;
    float ease = 1.0 - pow(1.0 - life, 2.2);
    float phi = aSeed.x * 6.283185;
    float elev = (aSeed.y - 0.25) * 1.25;
    float dist = (0.55 + aSeed.z * 2.85) * ease * uImpactScale;
    p = vec3(
      impX + cos(phi) * cos(elev) * dist + sin(t * 2.1 + aSeed.w * 12.0) * 0.14,
      max(0.14, uFlightY + sin(elev) * dist + life * 0.40 - life * life * 0.95),
      sin(phi) * cos(elev) * dist + cos(t * 1.9 + aSeed.x * 11.0) * 0.14
    );
    sz = (0.08 + aSeed.w * 0.155) * uImpactScale;
    vFade = smoothstep(0.0, 0.10, life) * (1.0 - smoothstep(0.55, 1.0, life)) * (1.0 - smoothstep(4.45, 4.74, t));
  }

  vAux2 = 0.42 + 0.58 * pow(0.5 + 0.5 * sin(t * (8.0 + aSeed.z * 9.0) + aSeed.x * 37.0), 4.0);
  float spin = aExtra.w * 6.28 + t * (aSeed.y > 0.5 ? 1.1 : -1.1);
  vec2 rotPos = mat2(cos(spin), -sin(spin), sin(spin), cos(spin)) * position.xy;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  mv.xy += rotPos * sz * length(modelMatrix[1].xyz);
  gl_Position = projectionMatrix * mv;
}
`,ct=`
${Y}
varying vec2 vUv;
varying float vFade;
varying float vBillKind;
varying float vAux1;
varying float vAux2;

void main() {
  if (vFade < 0.004) discard;
  vec2 p = vUv * 2.0 - 1.0;
  float r2 = dot(p, p);
  if (r2 > 0.98) discard;
  float r = sqrt(r2);

  if (vBillKind > 1.5) {
    // Kind 2: Calibrated Multi-Tier Level-2 Volumetric Optical Aura (tight + mid + wide)
    float tight = exp(-r2 * 14.0) * 0.54;
    float mid   = exp(-r2 * 4.8)  * 0.28;
    float wide  = exp(-r2 * 1.9)  * 0.14;
    float edgeMask = 1.0 - smoothstep(0.62, 0.98, r);
    float glowMask = (tight + mid + wide) * edgeMask;
    float alpha = clamp(glowMask * vFade * uGlowIntensity, 0.0, 0.92);
    if (alpha < 0.004) discard;
    vec3 col = mix(uColorMid, uColorPrimary, clamp(tight * 1.25 + mid * 1.15, 0.0, 1.0));
    col = mix(col, uColorCore, clamp(tight * vAux1 * 1.35, 0.0, 0.80));
    gl_FragColor = vec4(col * uIntensity * 1.16, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    return;
  }

  if (vBillKind > 0.5) {
    // Kind 1: Impact Starburst Core + single-pass optical lens bloom
    float age = vAux1;
    float peakEnv = 1.0 - smoothstep(0.02, 0.28, age);
    float coreEnv = 1.0 - smoothstep(0.015, 0.18, age);
    float sHoriz = exp(-abs(p.y) * 48.0 - abs(p.x) * 3.0);
    float sVert  = exp(-abs(p.x) * 48.0 - abs(p.y) * 9.5) * 0.65;
    vec2 p45 = vec2(p.x + p.y, p.x - p.y) * 0.70710678;
    float sDiag = (exp(-abs(p45.y) * 44.0 - abs(p45.x) * 8.5) + exp(-abs(p45.x) * 44.0 - abs(p45.y) * 8.5)) * 0.55;
    float core   = exp(-r2 * 52.0);
    float innerAura = exp(-r2 * 18.0) * (0.46 + 0.22 * uGlowIntensity);
    float sD = (r - (0.18 + age * 2.15)) * 28.0;
    float shockRing = exp(-(sD * sD)) * (1.0 - smoothstep(0.08, 0.30, age));
    float edgeFade = 1.0 - smoothstep(0.70, 0.96, r);
    float intensityMask = (core * 1.35 * coreEnv + (sHoriz * 1.05 + sVert + sDiag) * peakEnv + innerAura * peakEnv + shockRing * 0.88) * edgeFade;
    if (intensityMask < 0.008) discard;
    vec3 col = mix(uColorMid, uColorPrimary, clamp(innerAura * 1.3 + sDiag + shockRing, 0.0, 1.0));
    col = mix(col, uColorCore, clamp(core * 1.25 + (sHoriz + sVert) * 0.82, 0.0, 1.0));
    gl_FragColor = vec4(col * uIntensity * (1.38 + 0.22 * uGlowIntensity), clamp(intensityMask, 0.0, 1.0));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    return;
  }

  // Kind 0: Diamond Starlight Dust & Ice Micro-Glints
  float shape;
  if (vAux1 > 0.5) {
    float a = atan(p.y, p.x);
    float sec = 1.04719755;
    float af = abs(mod(a + 0.5235988, sec) - 0.5235988);
    vec2 q = vec2(cos(af), sin(af)) * r;
    float ray = exp(-abs(q.y) * 26.0) * exp(-q.x * 2.2);
    float core = exp(-r2 * 30.0);
    shape = clamp(ray * 0.78 + core, 0.0, 1.0) * (1.0 - smoothstep(0.75, 1.0, r));
  } else {
    float star = exp(-abs(p.x) * 22.0 - abs(p.y) * 2.4) + exp(-abs(p.y) * 22.0 - abs(p.x) * 2.4);
    float core = exp(-r2 * 36.0);
    shape = clamp(star * 0.85 + core, 0.0, 1.0) * (1.0 - smoothstep(0.72, 1.0, r));
  }
  float microGlow = exp(-r2 * 8.0) * 0.20 * uGlowIntensity * (1.0 - smoothstep(0.68, 0.98, r));
  float alpha = (shape + microGlow) * vFade * vAux2;
  if (alpha < 0.006) discard;
  vec3 col = mix(uColorPrimary, uColorCore, clamp(shape * 0.78 + vAux2 * 0.35, 0.0, 1.0));
  gl_FragColor = vec4(col * uIntensity * (1.34 + 0.22 * uGlowIntensity), clamp(alpha, 0.0, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`,lt=`
${Y}
attribute float aRidge;
attribute float aAxial;
attribute vec2 aFacetUv;
attribute vec3 aDir;
attribute vec4 aMeta; // x = len, y = delay, z = idFrac, w = radScale

varying vec3 vWorldNormal;
varying vec3 vWorldPos;
varying vec3 vLocalPos;
varying vec2 vFacetUv;
varying float vRidge;
varying float vAxial;
varying float vSublimate;
varying float vBurstFlash;
varying float vSeed;

void main() {
  vRidge = aRidge;
  vAxial = aAxial;
  vFacetUv = aFacetUv;
  vSeed = aMeta.z;

  float age = uTime - (2.146 + aMeta.y);
  if (age < 0.0 || uTime > 4.38) {
    vSublimate = 2.0;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  // Explosive cohesive crystal spire eruption directly out of the frozen ground (0.14s snap-out!)
  float eruptT = clamp(age / 0.14, 0.0, 1.0);
  float overshoot = 1.0 + sin(eruptT * 3.14159265) * 0.09;
  float grow = (1.0 - pow(1.0 - eruptT, 3.2)) * overshoot;

  // Sublimation dissolve during Act 4 (3.26s -> 4.35s)
  float subT = smoothstep(3.26 + aMeta.z * 0.22, 4.16 + aMeta.z * 0.18, uTime);
  vSublimate = subT;
  vBurstFlash = exp(-age * 8.0);

  vec3 p = position * uImpactScale;
  // Scale vertically & radially out of ground base so spire roots stay locked to y = 0.0!
  p.y *= grow;
  p.xz *= mix(0.35, 1.0, grow) * (1.0 - subT * 0.42);
  p.y = max(-0.04, p.y - subT * subT * 0.45 * aMeta.x * uImpactScale);

  vLocalPos = p;
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vWorldPos = wp.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,ut=`
${Y}
varying vec3 vWorldNormal;
varying vec3 vWorldPos;
varying vec3 vLocalPos;
varying vec2 vFacetUv;
varying float vRidge;
varying float vAxial;
varying float vSublimate;
varying float vBurstFlash;
varying float vSeed;

void main() {
  if (vSublimate > 0.99) discard;

  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(cameraPosition - vWorldPos);
  float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
  float fresnel = pow(1.0 - ndv, 3.15);

  float fbm = texture2D(uNoiseTex, vLocalPos.xy * 0.62 + vec2(vSeed, vLocalPos.z * 0.42)).r;
  float crack = texture2D(uNoiseTex, vLocalPos.xy * 1.15 + vec2(vLocalPos.z * 0.85, vSeed * 2.1)).g;

  // Act 4 Sublimation erosion: crystals fracture & glow electric-cyan along dissolving edges!
  float erodeThreshold = vSublimate * 1.25 - (1.0 - vAxial) * 0.24;
  float maskVal = fbm * 0.66 + crack * 0.34;
  if (vSublimate > 0.01 && maskVal < erodeThreshold) discard;
  float subEdge = vSublimate > 0.01 ? exp(-abs(maskVal - erodeThreshold) * 20.0) : 0.0;

  // High-contrast 4-tier jewel shading matching hero dart!
  vec3 L1 = normalize(vec3(0.42, 0.86, 0.56));
  vec3 L2 = normalize(vec3(-0.70, -0.18, -0.68));
  float lightVal = clamp(max(dot(N, L1), 0.0) * 0.88 + max(dot(N, L2), 0.0) * 0.16 + 0.03, 0.0, 1.0);
  vec3 H1 = normalize(L1 + V);
  float spec = smoothstep(0.34, 0.70, pow(max(dot(N, H1), 0.0), 40.0));

  float sharpStep = clamp(0.14 - (uCrystalSharpness - 1.0) * 0.07, 0.04, 0.22);
  float band1 = smoothstep(0.24, 0.24 + sharpStep, lightVal);
  float band2 = smoothstep(0.64, 0.64 + sharpStep, lightVal);
  vec3 col = mix(uColorDeep * 0.84, uColorMid, band1);
  col = mix(col, uColorPrimary, band2 * 0.64);

  // Darker grounded sapphire root transitioning into luminous translucent tips
  float rootDark = smoothstep(0.0, 0.35, vAxial);
  col *= mix(0.76, 1.0, rootDark);

  // Delicate specular-modulated longitudinal prism bevel ONLY (ZERO horizontal wireframe bands!)
  float edgeLat = min(vFacetUv.y, 1.0 - vFacetUv.y);
  float diff1 = max(dot(N, L1), 0.0);
  float ridgeLine = (1.0 - smoothstep(0.0, 0.055, edgeLat)) * (0.15 + 0.40 * fresnel + 0.45 * diff1);

  // Subtle diagonal internal crystal cleavage + hairline refracted fracture veins + aurora Fresnel
  float diagCleavage = smoothstep(0.72, 0.94, texture2D(uNoiseTex, vec2(vLocalPos.y * 0.70 + vLocalPos.x * 0.45, vLocalPos.z * 0.80 - vLocalPos.y * 0.30 + vSeed)).g);
  col += uColorPrimary * (smoothstep(0.74, 0.93, crack) * (0.36 + vSublimate * 0.85) + diagCleavage * 0.22);
  col = mix(col, uColorAccent, fresnel * 0.26);
  col += uColorPrimary * fresnel * 0.64 * uCrystalSharpness;

  float tipGleam = pow(smoothstep(0.74, 1.0, vAxial), 1.6);
  col = mix(col, uColorCore, clamp(spec * 0.84 + ridgeLine * 0.48 + tipGleam * 0.54 + vBurstFlash * 0.42, 0.0, 0.92));

  // Vivid electric-cyan + white sublimation rim glow + single-pass optical glow rim lift!
  col += (uColorPrimary * 1.45 + uColorCore * 0.95) * subEdge;
  col += (uColorPrimary * fresnel * 0.34 + uColorCore * (tipGleam * 0.16 + subEdge * 0.22)) * uGlowIntensity;
  float maxC = max(col.r, max(col.g, col.b));
  if (maxC > 0.94) col *= (0.94 + (maxC - 0.94) / (1.0 + (maxC - 0.94) * 1.15)) / maxC;

  gl_FragColor = vec4(col * uIntensity, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`,dt=`
${Y}
uniform vec2 uGroundMask; // x=groundRimeWake, y=impactGroundFrostSeal
attribute float aGroundPart;

varying float vGroundPart;
varying vec2 vCoord;
varying vec2 vSurfUv;
varying vec3 vLocalView;
varying vec4 vTimeA;
varying vec4 vTimeB;
varying vec2 vTimeC;

void main() {
  vGroundPart = aGroundPart;
  vTimeB = vec4(0.0);
  vTimeC = vec2(0.0);

  float vis = aGroundPart < 0.5 ? uGroundMask.x : uGroundMask.y;
  if (vis < 0.5) {
    vCoord = vec2(0.0);
    vSurfUv = vec2(0.0);
    vLocalView = vec3(0.0, 1.0, 0.0);
    vTimeA = vec4(0.0);
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  vec4 wp;
  if (aGroundPart < 0.5) {
    // Part 0: Dynamic active-bounds tight quad for Act 1 cast frost + Act 2 glacial wake
    float xMin, xMax, zHalf;
    if (uTime < 0.84) {
      xMin = -5.85;
      xMax = -2.55;
      zHalf = 1.68;
    } else {
      float leadX = min(5.10, uHeadX + 1.35);
      float tailX = uTime < 1.30 ? -5.85 : max(-5.75, uHeadX - 7.95);
      xMin = tailX;
      xMax = leadX;
      zHalf = 2.15;
    }
    float wx = mix(xMin, xMax, uv.x);
    float wz = (uv.y * 2.0 - 1.0) * zHalf;
    vCoord = vec2(wx, wz);
    vSurfUv = vCoord * 0.18;
    wp = modelMatrix * vec4(wx, 0.024, wz, 1.0);

    float castGrow = smoothstep(0.08, 0.78, uTime);
    float castFade = (1.0 - smoothstep(0.86, 1.28, uTime)) * smoothstep(0.08, 0.20, uTime);
    float wakeActiveFade = 1.0 - smoothstep(2.14, 2.34, uTime);
    float hasWake = (uTime >= 0.84 && uTrailIntensity > 0.01) ? 1.0 : 0.0;
    vTimeA = vec4(castGrow, castFade, wakeActiveFade, hasWake);
  } else {
    // Part 1: Fitted 12-gon disc for Obsidian-Sapphire Glacial Crater & Astrolabe Frost Seal
    vec2 p2 = uv * 2.0 - 1.0;
    vCoord = p2;
    vSurfUv = p2 * 0.95 + 0.5;
    vec3 lp = position * uImpactScale + vec3(${l.impactX.toFixed(2)}, 0.028, 0.0);
    wp = modelMatrix * vec4(lp, 1.0);

    float age = uTime - 2.150;
    float freezeExpand = age > 0.0 ? (1.0 - exp(-age * 8.4)) : 0.0;
    float coolFade = age > 0.0 ? (1.0 - smoothstep(1.36, 2.52, age)) : 0.0;
    float subProgress = smoothstep(1.22, 2.50, age);
    float runePower = mix(0.58, 1.0, exp(-max(0.0, age) * 1.1));
    vTimeA = vec4(freezeExpand, coolFade, subProgress, runePower);

    float waveR1 = clamp(age * 1.52, 0.0, 0.88);
    float waveR2 = clamp(max(0.0, age - 0.045) * 1.08, 0.0, 0.80);
    float shock1Env = age > 0.0 ? (1.0 - smoothstep(0.10, 0.48, age)) : 0.0;
    float shock2Env = age > 0.045 ? (1.0 - smoothstep(0.16, 0.56, age)) : 0.0;
    vTimeB = vec4(waveR1, waveR2, shock1Env, shock2Env);

    float freezeFlashEnv = 1.0 - smoothstep(0.14, 0.62, age);
    float coreFlashEnv = 0.38 + 0.62 * (1.0 - smoothstep(0.14, 0.95, age));
    vTimeC = vec2(freezeFlashEnv, coreFlashEnv);
  }

  vec3 dCam = cameraPosition - wp.xyz;
  vLocalView = vec3(
    dot(modelMatrix[0].xyz, dCam),
    dot(modelMatrix[1].xyz, dCam),
    dot(modelMatrix[2].xyz, dCam)
  );
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,en=`
${Y}
varying float vGroundPart;
varying vec2 vCoord;
varying vec2 vSurfUv;
varying vec3 vLocalView;
varying vec4 vTimeA;
varying vec4 vTimeB;
varying vec2 vTimeC;

float segDist2D(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

void main() {
  // High-resolution surface fetch (silky per-pixel bilinear bevels computed ONLY after early-discard!)
  vec4 gSurf = texture2D(uGroundTex, vSurfUv);
  float crystalFacet = gSurf.b;
  float h0 = gSurf.r;

  if (vGroundPart < 0.5) {
    // --- PART 0: Act 1 Cast Frost Reflection + Act 2 Glacial Spearhead Wake ---
    float worldX = vCoord.x;
    float worldZ = vCoord.y;
    float absZ = abs(worldZ);
    float safePlane = (1.0 - smoothstep(2.25, 2.95, absZ))
                    * smoothstep(-5.70, -4.85, worldX)
                    * (1.0 - smoothstep(4.30, 5.05, worldX));
    if (safePlane < 0.004) discard;

    vec4 nSamp = texture2D(uNoiseTex, vCoord * 0.18 + vec2(0.13, 0.41));
    float fbmLo = nSamp.r;
    float fbmHi = nSamp.a;

    float castMask = 0.0, castRim = 0.0, castRing = 0.0, castSpokes = 0.0, castOuterHalo = 0.0;
    if (vTimeA.y > 0.004) {
      vec2 cp = vec2(worldX + 4.20, worldZ);
      float cr = length(cp);
      if (cr < 1.72) {
        float ca = atan(cp.y, cp.x);
        float sec6 = 1.04719755;
        float castTri = 1.0 - abs(mod(ca + 0.5235988, sec6) * 1.9098593 - 1.0);
        float castRadius = (1.35 * vTimeA.x) * (0.58 + 0.34 * castTri + (crystalFacet - 0.5) * 0.20);
        float cMargin = castRadius - cr;
        castMask = smoothstep(0.0, 0.08, cMargin) * vTimeA.y;
        castOuterHalo = exp(-max(0.0, -cMargin) * 10.5) * smoothstep(-0.30, 0.0, cMargin) * vTimeA.y * 0.34 * uGlowIntensity;
        if (castMask > 0.004) {
          castRim = smoothstep(0.0, 0.03, cMargin) * (1.0 - smoothstep(0.03, 0.12, cMargin)) * castMask;
          float r1 = (cr - 0.84 * vTimeA.x) * 36.0;
          float r2 = (cr - 0.42 * vTimeA.x) * 44.0;
          castRing = (exp(-(r1 * r1)) * 0.78 + exp(-(r2 * r2)) * 0.58) * castMask;
          float castAf = abs(mod(ca + uTime * 0.45 + 0.5235988, sec6) - 0.5235988) * max(0.22, cr);
          castSpokes = exp(-castAf * 48.0) * smoothstep(0.10, 0.32, cr) * castMask;
        }
      }
    }

    float wakeAlpha = 0.0, wakeBodyMask = 0.0, wakeRimGlow = 0.0, outerWakeHalo = 0.0;
    float wakeSpineCrack = 0.0, wakeSpineShadow = 0.0, wakeSpineBloom = 0.0;
    float wakeChevCrack = 0.0, wakeHotFront = 0.0, wakeSubRim = 0.0;

    if (vTimeA.w > 0.5) {
      float leadX = uHeadX + 0.55;
      float tailX = max(-4.75, uHeadX - 7.10);
      float activeLen = max(1.10, leadX - tailX);
      float sRaw = (worldX - tailX) / activeLen;
      float sWarped = sRaw + (fbmLo - 0.5) * 0.14 + (crystalFacet - 0.5) * 0.08;

      if (sWarped > 0.004 && sWarped < 0.996) {
        float spearEnv = pow(sWarped, 0.62) * pow(1.0 - sWarped, 0.82) * 2.95;
        float organicHalfZ = (1.18 * spearEnv) * (0.50 + 0.72 * fbmLo) + (crystalFacet - 0.35) * 0.42 * spearEnv;
        float latFrac = absZ / max(0.06, organicHalfZ);

        if (latFrac < 1.32) {
          float meltCoord = clamp((worldX + 4.65) * 0.1190476, 0.0, 1.0) + (fbmLo - 0.5) * 0.24 + (crystalFacet - 0.5) * 0.14;
          float subT = smoothstep(1.92 + meltCoord * 0.95, 2.86 + meltCoord * 0.95, uTime);
          float subMask = 1.0 - subT;
          if (subMask > 0.004) {
            wakeSubRim = subT > 0.02 ? exp(-abs(subT - 0.5) * 14.0) * subMask : 0.0;
            float edgeVal = (1.0 - latFrac) + (crystalFacet - 0.5) * 0.26;
            float shardCut = smoothstep(0.0, 0.12, edgeVal);
            wakeBodyMask = shardCut * smoothstep(0.0, 0.12, spearEnv) * subMask;
            // Pure optical Gaussian outer glow using smooth spear envelope (ZERO Voronoi crease lines!)
            float smoothHalfZ = (1.18 * spearEnv) * (0.52 + 0.68 * fbmLo);
            float smoothEdge = 1.0 - absZ / max(0.08, smoothHalfZ);
            outerWakeHalo = exp(-max(0.0, -smoothEdge) * 7.5) * smoothstep(-0.42, 0.04, smoothEdge)
                          * smoothstep(0.0, 0.14, spearEnv) * subMask * 0.30 * uGlowIntensity * (0.35 + 0.65 * uTrailIntensity);
            if (wakeBodyMask > 0.004) {
              wakeRimGlow = shardCut * (1.0 - smoothstep(0.08, 0.26, (1.0 - latFrac) + (crystalFacet - 0.5) * 0.20)) * subMask;
              float spineWarp = (fbmLo - 0.5) * 0.26 + (h0 - 0.5) * 0.14;
              float spineDist = abs(worldZ + spineWarp);
              wakeSpineShadow = exp(-spineDist * 11.0) * wakeBodyMask;
              wakeSpineCrack  = exp(-spineDist * 56.0) * wakeBodyMask * (0.65 + 0.35 * gSurf.g);
              wakeSpineBloom  = exp(-spineDist * 14.0) * wakeBodyMask;

              float chevCoord = absZ * 1.45 + worldX * 0.92 + (fbmHi - 0.5) * 0.45;
              float chevLine = exp(-abs(fract(chevCoord * 0.85) - 0.5) * 34.0) * smoothstep(0.14, 0.42, absZ);
              wakeChevCrack = chevLine * wakeBodyMask * (0.45 + 0.55 * crystalFacet);

              if (vTimeA.z > 0.004) {
                float behindHead = max(0.0, (uHeadX + 0.25) - worldX);
                float machVDist = abs(absZ - behindHead * 0.40);
                float machVLine = exp(-machVDist * 28.0) * exp(-behindHead * 0.85) * wakeBodyMask;
                vec2 hVec = vec2((worldX - uHeadX) * 1.15, worldZ * 1.9);
                wakeHotFront = (exp(-dot(hVec, hVec)) * 0.48 + machVLine * 0.82) * vTimeA.z;
              }
              wakeAlpha = wakeBodyMask * (0.76 + 0.24 * gSurf.g + wakeRimGlow * 0.30) * (0.35 + 0.65 * uTrailIntensity);
            }
          }
        }
      }
    }

    float outerHalo = max(outerWakeHalo, castOuterHalo) * safePlane;
    float bodyAlpha = clamp(max(castMask * 0.84 + castRing * 0.55, wakeAlpha), 0.0, 1.0) * safePlane;
    float finalAlpha = clamp(max(bodyAlpha, outerHalo), 0.0, 1.0);
    if (finalAlpha < 0.008) discard;

    vec3 wakeHaloCol = mix(uColorMid, uColorPrimary, 0.72) * 1.16;
    // Fast path for pure outer glow skirt pixels (0 extra texture fetches!)
    if (bodyAlpha < 0.01) {
      gl_FragColor = vec4(wakeHaloCol * uIntensity, outerHalo * 0.88);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      return;
    }

    float totalMask = clamp(max(castMask, wakeBodyMask), 0.0, 1.0) * safePlane;
    vec3 V = normalize(vLocalView);
    vec2 viewXZ = V.xz / max(0.38, abs(V.y) + 0.38);

    float deepCrack1 = texture2D(uGroundTex, (vCoord - viewXZ * 0.24) * 0.18 + vec2(0.19, 0.37)).g;
    float deepCrack2 = texture2D(uGroundTex, (vCoord - viewXZ * 0.48) * 0.28 + vec2(0.61, 0.13)).g;

    // Silky per-pixel bilinear bevel normal (ZERO 2x2 quad stairstep artifacts!)
    float hX = texture2D(uGroundTex, vSurfUv + vec2(0.0035, 0.0)).r;
    float hY = texture2D(uGroundTex, vSurfUv + vec2(0.0, 0.0035)).r;
    vec3 N_ice = normalize(vec3((h0 - hX) * 1.45, 1.0, (h0 - hY) * 1.45));
    vec3 L1 = vec3(0.3812, 0.7805, 0.4901);
    vec3 L_dart = normalize(vec3(uHeadX - worldX, uFlightY + 0.45, -worldZ));
    float specKey  = pow(max(dot(N_ice, normalize(L1 + V)), 0.0), 34.0) * 0.44;
    float specDart = pow(max(dot(N_ice, normalize(L_dart + V)), 0.0), 28.0) * exp(-length(vec2(uHeadX - worldX, worldZ)) * 0.42) * 0.40;

    float spkSeed = texture2D(uGroundTex, vCoord * 0.65 + vec2(0.31, 0.77)).a;
    float spkPhase = 0.5 + 0.5 * sin(dot(vCoord * 16.0, viewXZ) + uTime * 4.2 + h0 * 18.0);
    float spkP2 = spkPhase * spkPhase;
    float microSparkle = smoothstep(0.76, 0.95, spkSeed) * (spkP2 * spkP2 * spkPhase) * totalMask;

    vec3 col = mix(uColorDeep * 0.34, uColorDeep * 0.78, clamp(h0 * 0.65 + crystalFacet * 0.35, 0.0, 1.0));
    col *= (1.0 - wakeSpineShadow * 0.48);
    col = mix(col, uColorMid * 0.72, clamp(crystalFacet * 0.42 + h0 * 0.25, 0.0, 1.0));
    col += uColorMid * deepCrack1 * 0.55 * totalMask;
    col += uColorPrimary * deepCrack2 * 0.32 * totalMask;
    col += uColorAccent * smoothstep(0.62, 0.94, h0) * 0.20 * totalMask;

    float cyanLines = clamp(
      gSurf.g * 0.76 + wakeSpineCrack * 1.05 + wakeChevCrack * 0.58 + wakeRimGlow * 0.72 +
      wakeSubRim * 0.95 + wakeHotFront * 0.75 + castRing * 0.92 + castSpokes * 0.78 + castRim * 0.68,
      0.0, 1.0
    );
    col = mix(col, uColorPrimary * 1.08, cyanLines);

    float whiteAccent = clamp(
      wakeSpineCrack * 0.78 + gSurf.g * gSurf.g * 0.42 + wakeHotFront * 0.48 +
      castRing * 0.52 + specKey + specDart + microSparkle * 1.25 + wakeSubRim * 0.65,
      0.0, 0.92
    );
    col = mix(col, uColorCore, whiteAccent);

    // Calibrated single-pass optical bloom skirt along wake spine, shock front & cast rings
    float wakeOptical = (wakeSpineBloom * 0.34 + wakeHotFront * 0.46 + wakeRimGlow * 0.32 + castRing * 0.46) * uGlowIntensity;
    col += uColorPrimary * wakeOptical * 0.56;
    // Seamless blend into outer cyan halo across the razor perimeter (ZERO dark seam!)
    col = mix(wakeHaloCol, col, smoothstep(0.02, 0.42, totalMask));
    float maxC = max(col.r, max(col.g, col.b));
    if (maxC > 0.94) col *= (0.94 + (maxC - 0.94) / (1.0 + (maxC - 0.94) * 1.15)) / maxC;

    gl_FragColor = vec4(col * uIntensity, clamp(finalAlpha * 0.92, 0.0, 1.0));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    return;
  }

  // --- PART 1: Post-Explosion Obsidian-Sapphire Glacial Crater & Astrolabe Frost Seal ---
  float coolFade = vTimeA.y;
  if (coolFade < 0.005) discard;
  vec2 p = vCoord;
  float r = length(p);
  if (r > 0.95) discard;

  float safeOuter = 1.0 - smoothstep(0.78, 0.93, r);
  vec4 nSamp = texture2D(uNoiseTex, p * 0.65 + 0.5);
  float fbmLo = nSamp.r;
  float fbmMid = nSamp.a;

  float a = atan(p.y, p.x);
  float sec6  = 1.04719755;
  float sec12 = 0.52359878;
  float aShifted = a + 0.14;
  float tri6  = pow(1.0 - abs(mod(aShifted + 0.5235988, sec6) * 1.9098593 - 1.0), 1.35);
  float tri12 = pow(1.0 - abs(mod(aShifted + 0.2617994, sec12) * 3.8197186 - 1.0), 1.60);
  float starReach = (0.37 + 0.24 * tri6 + 0.10 * tri12 + (crystalFacet - 0.5) * 0.12 + (h0 - 0.5) * 0.08 + (fbmLo - 0.5) * 0.07) * vTimeA.x;
  float smoothStarReach = (0.39 + 0.24 * tri6 + 0.10 * tri12 + (fbmLo - 0.5) * 0.07) * vTimeA.x;

  float edgeMargin = starReach - r;
  float smoothEdgeMargin = smoothStarReach - r;
  float iceField = smoothstep(0.0, 0.028, edgeMargin) * safeOuter;
  // Pure optical Gaussian Level-2 outer cyan aura using smooth star envelope (ZERO Voronoi crease lines!)
  float outerStarHalo = exp(-max(0.0, -smoothEdgeMargin) * 20.0) * smoothstep(-0.18, 0.02, smoothEdgeMargin) * safeOuter * 0.36 * uGlowIntensity;
  float freezeFrontFlash = 0.0;
  if (vTimeC.x > 0.004) {
    float efD = edgeMargin * 34.0;
    freezeFrontFlash = exp(-(efD * efD)) * vTimeC.x * safeOuter * (0.45 + 0.55 * crystalFacet);
  }

  float shockWave = 0.0;
  float shockGlow = 0.0;
  if (vTimeB.z > 0.004 || vTimeB.w > 0.004) {
    float d1 = (r - vTimeB.x) * 44.0;
    float d2 = (r - vTimeB.y) * 36.0;
    float g1 = (r - vTimeB.x) * 14.0;
    float g2 = (r - vTimeB.y) * 12.0;
    float shock1 = exp(-(d1 * d1)) * vTimeB.z * (1.0 - smoothstep(0.66, 0.86, r));
    float shock2 = exp(-(d2 * d2)) * vTimeB.w * (0.45 + 0.55 * crystalFacet) * (1.0 - smoothstep(0.60, 0.82, r));
    shockWave = clamp(shock1 * 0.92 + shock2 * 0.58, 0.0, 1.0);
    shockGlow = (exp(-(g1 * g1)) * vTimeB.z * 0.44 + exp(-(g2 * g2)) * vTimeB.w * 0.30) * (1.0 - smoothstep(0.68, 0.90, r));
  }

  if (iceField < 0.005 && outerStarHalo < 0.008 && freezeFrontFlash < 0.005 && shockWave < 0.005 && shockGlow * uGlowIntensity < 0.01) discard;

  // Fast path for pure outer starlight halo skirt pixels (ZERO parallax, astrolabe or bevel cost!)
  if (iceField < 0.005 && freezeFrontFlash < 0.005 && shockWave < 0.005) {
    float subHalo = 1.0 - smoothstep(0.0, 0.72, vTimeA.z);
    float hAlpha = clamp((outerStarHalo * subHalo + shockGlow * 0.48 * uGlowIntensity) * coolFade, 0.0, 0.88);
    if (hAlpha < 0.008) discard;
    vec3 haloCol = mix(uColorMid, uColorPrimary, 0.76) * (1.22 * uIntensity);
    gl_FragColor = vec4(haloCol, hAlpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    return;
  }

  float crackWarp = (fbmMid - 0.5) * 0.30 + (h0 - 0.5) * 0.14;
  float afPrimary   = abs(mod(aShifted + crackWarp + 0.5235988, sec6) - 0.5235988) * max(0.18, r);
  float afSecondary = abs(mod(aShifted + 0.5235988 - crackWarp * 0.8 + 0.5235988, sec6) - 0.5235988) * max(0.22, r);
  float faultChasm = (exp(-afPrimary * 28.0) + exp(-afSecondary * 34.0) * 0.65) * smoothstep(0.04, 0.16, r) * iceField;
  float mainFault  = exp(-afPrimary * 135.0) * smoothstep(0.03, 0.12, r) * (1.0 - smoothstep(0.58, 0.84, r)) * iceField;
  float subFault   = exp(-afSecondary * 155.0) * smoothstep(0.16, 0.28, r) * (1.0 - smoothstep(0.50, 0.78, r)) * 0.78 * iceField;
  float faultBloom = (exp(-afPrimary * 32.0) * 0.34 + exp(-afSecondary * 40.0) * 0.24) * smoothstep(0.03, 0.14, r) * (1.0 - smoothstep(0.56, 0.82, r)) * iceField;

  float subMask = 1.0;
  float subRim = 0.0;
  if (vTimeA.z > 0.005) {
    float subField = h0 * 0.36 + crystalFacet * 0.24 + (1.0 - r) * 0.44 + (mainFault + subFault) * 0.14;
    float subThreshold = vTimeA.z * 1.12;
    subMask = smoothstep(subThreshold - 0.045, subThreshold + 0.045, subField);
    subRim = exp(-abs(subField - subThreshold) * 38.0) * iceField * (1.0 - smoothstep(0.88, 1.0, vTimeA.z));
    if (subMask < 0.005 && subRim < 0.005 && shockWave < 0.005) discard;
  }

  float outerCrystalRim = smoothstep(0.0, 0.014, edgeMargin) * (1.0 - smoothstep(0.014, 0.052, edgeMargin)) * safeOuter * (0.55 + 0.45 * crystalFacet);

  float rStress = r + (h0 - 0.5) * 0.042 + (fbmLo - 0.5) * 0.038;
  float sr1 = (rStress - 0.22) * 115.0;
  float sr2 = (rStress - 0.41) * 110.0;
  float sr3 = (rStress - 0.59) * 100.0;
  float sRing1 = exp(-(sr1 * sr1)) * smoothstep(0.25, 0.68, crystalFacet);
  float sRing2 = exp(-(sr2 * sr2)) * smoothstep(0.28, 0.72, h0);
  float sRing3 = exp(-(sr3 * sr3)) * smoothstep(0.32, 0.76, crystalFacet);
  float stressRings = clamp(sRing1 * 0.90 + sRing2 * 0.72 + sRing3 * 0.55, 0.0, 1.0) * iceField;

  float arcaneRune = 0.0;
  float runeGemAccent = 0.0;
  if (iceField > 0.005 && r > 0.17 && r < 0.72) {
    vec2 pm = p + (h0 - 0.5) * 0.011;
    float rm = length(pm);
    float am = atan(pm.y, pm.x) + 0.14;
    float aFold = abs(mod(am + 0.5235988, sec6) - 0.5235988);
    vec2 pf = vec2(cos(aFold), sin(aFold)) * rm;
    float aFoldB = abs(mod(am + 1.04719755, sec6) - 0.5235988);
    vec2 pfB = vec2(cos(aFoldB), sin(aFoldB)) * rm;

    float dRo = (rm - 0.560) * 235.0;
    float dRi = (rm - 0.522) * 245.0;
    float dRm = (rm - 0.355) * 250.0;
    float dRc = (rm - 0.220) * 220.0;
    float railOuter = exp(-(dRo * dRo));
    float railInner = exp(-(dRi * dRi)) * 0.85;
    float railMid   = exp(-(dRm * dRm)) * 0.72;
    float railCore  = exp(-(dRc * dRc)) * 0.88;
    float fineTicks = smoothstep(0.55, 0.85, cos(am * 36.0)) * smoothstep(0.522, 0.526, rm) * (1.0 - smoothstep(0.556, 0.560, rm)) * 0.55;
    float majorTicks = smoothstep(0.86, 0.96, cos(am * 12.0)) * smoothstep(0.515, 0.520, rm) * (1.0 - smoothstep(0.565, 0.570, rm)) * 0.90;

    float hexPrimary  = 1.0 - smoothstep(0.0018, 0.0052, segDist2D(pf,  vec2(0.522, 0.0), vec2(0.452065, 0.2610)));
    float starPrimary = 1.0 - smoothstep(0.0018, 0.0052, segDist2D(pf,  vec2(0.522, 0.0), vec2(0.190526, 0.1100)));
    float hexInner    = 1.0 - smoothstep(0.0016, 0.0046, segDist2D(pfB, vec2(0.355, 0.0), vec2(0.307439, 0.1775)));
    float compassAxis  = 1.0 - smoothstep(0.0018, 0.0050, segDist2D(pf, vec2(0.220, 0.0), vec2(0.685, 0.0)));
    float compassBarb1 = 1.0 - smoothstep(0.0016, 0.0046, segDist2D(pf, vec2(0.560, 0.0), vec2(0.635, 0.068)));
    float compassBarb2 = 1.0 - smoothstep(0.0015, 0.0044, segDist2D(pf, vec2(0.620, 0.0), vec2(0.672, 0.044)));
    vec2 dNode = pf - vec2(0.541, 0.0);
    float starNode = 1.0 - smoothstep(0.011, 0.020, abs(dNode.x) * 1.10 + abs(dNode.y) * 1.75);

    float rp = vTimeA.w * iceField;
    arcaneRune = clamp(
      max(max(railOuter, max(railInner, max(railMid, railCore))),
          max(max(hexPrimary * 0.90, max(starPrimary * 0.86, hexInner * 0.72)),
              max(compassAxis * 0.78, max(compassBarb1 * 0.74, max(compassBarb2 * 0.70, starNode)))))
      + fineTicks + majorTicks,
      0.0, 1.0
    ) * rp;
    runeGemAccent = starNode * rp;
  }

  vec3 V = normalize(vLocalView);
  vec2 viewXZ = V.xz / max(0.38, abs(V.y) + 0.38);

  float deepCrack1 = iceField > 0.005 ? texture2D(uGroundTex, (p - viewXZ * 0.052) * 0.95 + vec2(0.58, 0.43)).g : 0.0;
  float deepCrack2 = (iceField > 0.005 && r < 0.72) ? texture2D(uGroundTex, (p - viewXZ * 0.105) * 1.55 + vec2(0.21, 0.77)).g : 0.0;

  // Silky per-pixel bilinear bevel normal (ZERO 2x2 quad specular dots!)
  float hX = texture2D(uGroundTex, vSurfUv + vec2(0.0035, 0.0)).r;
  float hY = texture2D(uGroundTex, vSurfUv + vec2(0.0, 0.0035)).r;
  vec3 N_ice = normalize(vec3((h0 - hX) * 1.45, 1.0, (h0 - hY) * 1.45));
  vec3 L1 = vec3(0.3812, 0.7805, 0.4901);
  vec3 L_bloom = normalize(vec3(-p.x * 2.4, 1.35, -p.y * 2.4));
  float specKey   = pow(max(dot(N_ice, normalize(L1 + V)), 0.0), 34.0) * 0.48 * iceField;
  float specBloom = pow(max(dot(N_ice, normalize(L_bloom + V)), 0.0), 26.0) * exp(-r * 1.65) * 0.42 * iceField;

  float spkSeed = texture2D(uGroundTex, p * 3.1 + 0.5).a;
  float spkPhase = 0.5 + 0.5 * sin(dot(p * 32.0, viewXZ) + uTime * 3.8 + h0 * 18.0);
  float spkP2 = spkPhase * spkPhase;
  float microSparkle = smoothstep(0.74, 0.94, spkSeed) * (spkP2 * spkP2 * spkPhase) * iceField * subMask;

  float pitDepth = exp(-r * r * 11.0);
  vec3 col = mix(uColorDeep * 0.24, uColorDeep * 0.72, clamp(h0 * 0.58 + crystalFacet * 0.26 + (1.0 - pitDepth) * 0.28, 0.0, 1.0));
  col *= (1.0 - faultChasm * 0.62);
  col = mix(col, uColorMid * 0.68, clamp(crystalFacet * 0.42 * (1.0 - pitDepth * 0.55), 0.0, 1.0));
  col += uColorMid * deepCrack1 * 0.58 * iceField;
  col += uColorPrimary * deepCrack2 * 0.40 * exp(-r * 1.35) * iceField;
  col += uColorAccent * smoothstep(0.60, 0.92, h0) * 0.22 * iceField;

  float crackNetwork = clamp(mainFault * 1.15 + subFault * 0.88 + stressRings * 0.82 + gSurf.g * 0.55, 0.0, 1.0);
  float cyanEnergy = clamp(crackNetwork * 0.86 + arcaneRune * 0.96 + outerCrystalRim * 0.85 + freezeFrontFlash * 1.10 + shockWave * 1.02 + subRim * 1.15, 0.0, 1.0);
  col = mix(col, uColorPrimary * 1.12, cyanEnergy);

  float coreFlash = exp(-r * r * 28.0) * vTimeC.y;
  float whiteCore = clamp(
    coreFlash * 0.86 + mainFault * 0.84 + subFault * 0.52 + runeGemAccent * 0.92 +
    arcaneRune * 0.34 + outerCrystalRim * 0.35 + freezeFrontFlash * 0.78 + shockWave * 0.84 +
    specKey + specBloom + microSparkle * 1.35 + subRim * 0.82,
    0.0, 0.94
  );
  col = mix(col, uColorCore, whiteCore);

  // Calibrated single-pass optical bloom skirts around faults, astrolabe, shockwaves & impact pit
  float craterOptical = (faultBloom + shockGlow + outerCrystalRim * 0.34 + coreFlash * 0.48 + subRim * 0.40) * uGlowIntensity;
  col += uColorPrimary * craterOptical * 0.54;
  // Seamless perimeter blend into outer cyan optical halo (ZERO dark outline seam!)
  vec3 starHaloCol = mix(uColorMid, uColorPrimary, 0.76) * 1.20;
  col = mix(starHaloCol, col, smoothstep(0.02, 0.48, iceField * subMask));
  float maxC = max(col.r, max(col.g, col.b));
  if (maxC > 0.94) col *= (0.94 + (maxC - 0.94) / (1.0 + (maxC - 0.94) * 1.15)) / maxC;

  float bodyCraterAlpha = (iceField * (0.78 + 0.22 * clamp(crackNetwork + arcaneRune + pitDepth, 0.0, 1.0)) * subMask);
  float alpha = clamp(
    max(bodyCraterAlpha, outerStarHalo * subMask) +
    freezeFrontFlash * 0.82 +
    shockWave * 0.88 +
    shockGlow * 0.46 * uGlowIntensity +
    subRim * 0.85,
    0.0, 1.0
  ) * coolFade;
  if (alpha < 0.008) discard;
  gl_FragColor = vec4(col * uIntensity, clamp(alpha * 0.94, 0.0, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`,tn=new Map,X=new Map,Z=[],nn=[];function rn(e,t){let n=`${e}:${t}`,r=X.get(n);if(!r){let i=f[t];r={key:n,refCount:0,profile:i,geos:{castFrostSigil:I(2.2,12,!1),dartCrystalAssembly:ie(),energyAdditiveAssembly:K(e,i),cryoVaporPlumes:ae(i.vaporCount,e^1157666),batchedIceShards:G(i.chipCount,i.shrapnelCount,e),additiveBillboards:q(i.dustCount,e),groundFrostAssembly:J(),impactCrystalBloom:L(e)}},X.set(n,r)}return r.refCount++,r}function an(e){if(e&&(e.refCount=Math.max(0,e.refCount-1),e.refCount===0)){for(let t of Object.values(e.geos))t.dispose();X.delete(e.key)}}function on(){for(let e of X.values())if(e.refCount===0){for(let t of Object.values(e.geos))t.dispose();X.delete(e.key)}for(let e of tn.values())e.refCount===0&&(e.texture.dispose(),e.groundTexture?.dispose(),tn.delete(e.seed))}return e.FROSTCRYSTAL_DART_DEFAULTS=d,e.FROSTCRYSTAL_DART_DURATION=u,e.FROSTCRYSTAL_DART_TIMING=l,e.clearFrostcrystalDartCache=on,e.createFrostcrystalDartEffect=function(e,n){var r;let i=!!(e&&typeof e==`object`&&typeof e.id==`string`),a=i?e:{id:`ice-shard`},o=i?n??{}:e??{},s=y(o),c=Math.floor(p(o.seed??a?.seed,1,0x7fffffff,l.seed)),u=o.frustumCulled!==void 0&&!!o.frustumCulled,d=o.toneMapped!==void 0&&!!o.toneMapped,m=typeof o.onLaunch==`function`?o.onLaunch:null,h=typeof o.onImpact==`function`?o.onImpact:null,g=typeof o.onComplete==`function`?o.onComplete:null,_=!1,b=!1,x=!1,w=new t.Group;w.name=a.id;let T=new t.Group;T.name=`FrostcrystalDartRoot`,w.add(T);let E=new t.Group;E.name=`DartFlightAnchor`;let D=new t.Group;D.name=`CastForgeAnchor`;let O=new t.Group;O.name=`ImpactGroundCrystalAnchor`;let k=((r=tn.get(c))||(r={texture:te(c),groundTexture:ne(c),refCount:0,seed:c},tn.set(c,r)),r.refCount++,r),ee=v(s.color,s.secondaryColor),A={uTime:{value:0},uFlightProgress:{value:0},uHeadX:{value:l.startX},uFlightY:{value:l.flightY},uIntensity:{value:s.intensity},uCrystalSharpness:{value:s.crystalSharpness},uTrailIntensity:{value:s.trailIntensity},uImpactScale:{value:s.impactScale},uDensity:{value:s.density},uGlowIntensity:{value:s.glowIntensity},uDartLayerMask:{value:new t.Vector3(1,1,1)},uShardLayerMask:{value:new t.Vector2(1,1)},uEnergyMaskA:{value:new t.Vector3(1,1,1)},uEnergyMaskB:{value:new t.Vector3(1,1,1)},uBillboardMask:{value:new t.Vector3(1,1,1)},uGroundMask:{value:new t.Vector2(1,1)},uNoiseTex:{value:k.texture},uGroundTex:{value:k.groundTexture},uColorCore:{value:new t.Color(ee.core)},uColorPrimary:{value:new t.Color(ee.primary)},uColorMid:{value:new t.Color(ee.mid)},uColorDeep:{value:new t.Color(ee.deep)},uColorAccent:{value:new t.Color(ee.accent)}},j=null,M=[],N=[],re=null,P=null,F=null,ie=null,I=null,L=null,R=null,z=null,B=null,V=null,H=null,U=null,ae=f[s.quality],W={},G={},K=!0,q=(e,n,r,{transparent:i=!0,depthWrite:a=!1,blending:o=t.AdditiveBlending,side:s=t.DoubleSide}={})=>{let c=new t.ShaderMaterial({vertexShader:n,fragmentShader:r,uniforms:A,transparent:i,depthWrite:a,depthTest:!0,fog:!1,blending:o,side:s,toneMapped:d});return c.customProgramCacheKey=()=>`fcd-v3-${e}-${d?`tm`:`ntm`}`,M.push(c),c},J=e=>{let n=j,r=M,i=N;M=[],N=[],j=rn(c,e),ae=j.profile;let a=j.geos;ie=a.energyAdditiveAssembly.userData.ranges,U=a.groundFrostAssembly.userData.ranges,T.clear(),D.clear(),E.clear(),O.clear(),D.position.set(l.startX,l.flightY,0),E.position.set(l.startX,l.flightY,0),O.position.set(l.impactX,0,0),T.add(D,E,O);let o=(e,n,r,i,a)=>{let o=new t.Mesh(r,i);return o.name=e,o.renderOrder=a,o.frustumCulled=u,n.add(o),W[e]=o,e in G||(G[e]=!0),o},s=(e,t)=>{W[e]=t,e in G||(G[e]=!0)};o(`castFrostSigil`,D,a.castFrostSigil,q(`sigil`,le,ue,{blending:t.NormalBlending}),4),re=o(`heroCrystalLance`,E,a.dartCrystalAssembly,q(`dartsolid`,de,et,{transparent:!1,depthWrite:!0,blending:t.NoBlending,side:t.FrontSide}),1),s(`companionCrystalCluster`,re),s(`crystalFletchingWings`,re),o(`impactCrystalBloom`,O,a.impactCrystalBloom,q(`bloomcrown`,lt,ut,{transparent:!1,depthWrite:!0,blending:t.NoBlending,side:t.FrontSide}),2),H=se(a.groundFrostAssembly),N.push(H),V=o(`groundRimeWake`,T,H,q(`groundfrost`,dt,en,{blending:t.NormalBlending}),3),s(`impactGroundFrostSeal`,V),I=oe(a.cryoVaporPlumes),N.push(I),o(`cryoVaporPlumes`,T,I,q(`vapor`,rt,it,{blending:t.NormalBlending}),5),R=oe(a.batchedIceShards),N.push(R),L=o(`trailingIceChips`,T,R,q(`shards`,at,ot,{transparent:!0,depthWrite:!0,blending:t.NormalBlending,side:t.FrontSide}),2),s(`impactIceShrapnel`,L),F=se(a.energyAdditiveAssembly),N.push(F),P=o(`chargeConvergenceStreams`,T,F,q(`energyadd`,tt,nt,{blending:t.AdditiveBlending}),8),s(`launchShockRings`,P),s(`machFrostBowCone`,P),s(`helicalFrostRibbons`,P),s(`impactNeedleRays`,P),s(`shatteredFrostArcs`,P),B=oe(a.additiveBillboards),N.push(B),z=o(`snowflakeGlitterDust`,T,B,q(`billboards`,st,ct,{blending:t.AdditiveBlending}),14),s(`impactStarburstCore`,z);for(let e of i)ce(e);for(let e of r)e.dispose();n&&an(n)};J(s.quality);let Y=0,X=!1,Z=0;function nn(){w.scale.setScalar(s.size),A.uIntensity.value=s.intensity,A.uCrystalSharpness.value=s.crystalSharpness,A.uTrailIntensity.value=s.trailIntensity,A.uImpactScale.value=s.impactScale,A.uDensity.value=s.density,A.uGlowIntensity.value=s.glowIntensity;let e=v(s.color,s.secondaryColor);A.uColorCore.value.set(e.core),A.uColorPrimary.value.set(e.primary),A.uColorMid.value.set(e.mid),A.uColorDeep.value.set(e.deep),A.uColorAccent.value.set(e.accent)}function sn(e,t){let n=W[e];n&&(n.visible=!!(t&&G[e]))}function cn(){for(let e of Object.keys(G))if(!G[e]){K=!1;return}K=!0}function Q(){let{duration:e,launchTime:t,impactTime:n,sublimationStart:r,activeCutoff:i,flightY:a}=l;Y=Math.max(0,Math.min(e,Y));let o=Y,c=S(o),u=C(o);A.uTime.value=o,A.uFlightProgress.value=c,A.uHeadX.value=u;let d=Math.sin(c*Math.PI)*.16;E.position.set(u,a+d,0),A.uFlightY.value=a+d;let f=X||o>=e;$.elapsed=o,$.finished=f,$.phase=f?`finished`:o<t?`starting`:o<r?`active`:`ending`;let p=!X&&!f&&o>5e-4&&o<i;if(w.visible=p,p){let e=ae,t=s.density;sn(`castFrostSigil`,o<=1.47);let n=o>=.1&&o<=2.16&&G.heroCrystalLance,r=o>=.15&&o<=2.16&&G.companionCrystalCluster,i=o>=.2&&o<=2.16&&G.crystalFletchingWings;A.uDartLayerMask.value.set(+!!n,+!!r,+!!i),re&&(re.visible=!!(n||r||i)),sn(`impactCrystalBloom`,o>=2.146&&o<=4.38);let a=o>=.1&&o<=3.85&&(o<=1.25||s.trailIntensity>.01)&&G.groundRimeWake,c=o>=2.15&&o<=4.72&&G.impactGroundFrostSeal;A.uGroundMask.value.set(+!!a,+!!c),V&&H&&U&&(!a&&!c?V.visible=!1:(V.visible=!0,a&&!c?H.setDrawRange(U[0].start,U[0].count):!a&&c?H.setDrawRange(U[1].start,U[1].count):H.setDrawRange(U[0].start,U[0].count+U[1].count)));let l=o>=.86&&o<=4.35&&G.cryoVaporPlumes;if(sn(`cryoVaporPlumes`,l),l&&I){let n=Math.min(e.vaporCount,Math.ceil(e.vaporCount*t)+1);if(o<2.16){let t=Math.min(1,Math.max(0,(o-.86)/1.26)+.03);I.instanceCount=Math.min(n,Math.ceil(e.vaporCount*.6*t)+1)}else I.instanceCount=n}let u=o>=.86&&o<=3.78&&G.trailingIceChips,d=o>=2.168&&o<=4.48&&G.impactIceShrapnel;if(A.uShardLayerMask.value.set(+!!u,+!!d),L&&(L.visible=!!(u||d),L.visible&&R)){if(d)R.instanceCount=e.chipCount+Math.min(e.shrapnelCount,Math.ceil(e.shrapnelCount*t)+1);else{let n=Math.min(t,Math.max(0,(o-.86)/1.27)+.03);R.instanceCount=Math.min(e.chipCount,Math.ceil(e.chipCount*n)+1)}}let f=o>=.01&&o<=.86&&G.chargeConvergenceStreams,p=o>=.83&&o<=1.4&&G.launchShockRings,m=o>=.78&&o<=2.16&&G.machFrostBowCone,h=o>=.84&&o<=2.96&&s.trailIntensity>.01&&G.helicalFrostRibbons,g=o>=2.15&&o<=2.52&&G.impactNeedleRays,_=o>=2.152&&o<=3.1&&G.shatteredFrostArcs;if(A.uEnergyMaskA.value.set(+!!f,+!!p,+!!m),A.uEnergyMaskB.value.set(+!!h,+!!g,+!!_),P&&F&&ie){let e=-1,t=-1;if(f&&(e=0,t=0),p&&(e<0&&(e=1),t=1),m&&(e<0&&(e=2),t=2),h&&(e<0&&(e=3),t=3),g&&(e<0&&(e=4),t=4),_&&(e<0&&(e=5),t=5),e<0)P.visible=!1;else{P.visible=!0;let n=ie[e].start,r=ie[t].start+ie[t].count;F.setDrawRange(n,r-n)}}let v=o>=.06&&o<=4.74&&G.snowflakeGlitterDust,y=o>=2.15&&o<=2.57&&G.impactStarburstCore,b=K&&s.glowIntensity>.001&&o>=.02&&o<=4.68;if(A.uBillboardMask.value.set(+!!v,+!!y,+!!b),z&&B&&(z.visible=!!(v||y||b),z.visible)){if(!v)B.instanceCount=y?8:7;else{let n=Math.min(e.dustCount,Math.ceil(e.dustCount*t)+1),r=n;if(o<.86)r=Math.min(n,Math.ceil(e.dustCount*.22)+1);else if(o<2.16){let t=Math.min(1,(o-.86)/1.27+.03);r=Math.min(n,Math.ceil(e.dustCount*(.22+.38*t))+1)}else{let t=Math.min(1,(o-2.16)/.95+.03);r=Math.min(n,Math.ceil(e.dustCount*(.6+.4*t))+1)}B.instanceCount=8+r}}}}let $={group:w,layers:W,duration:l.duration,lifecycle:{start:l.launchTime,end:Number((l.duration-l.sublimationStart).toFixed(4))},settings:s,elapsed:0,phase:`starting`,finished:!1,_uGlowIntensity:A.uGlowIntensity,getActiveLocalBounds:function(e,t){let n=Y,r=Math.max(1,s.impactScale);if(n<.85)e.set(-6.4,-.2,-2.6),t.set(-1.8,4.3,2.6);else if(n<2.145){let n=A.uHeadX.value;e.set(Math.max(-6.4,n-8.5),-.2,-2.8),t.set(Math.min(5.5,n+2.2),4.3,2.8)}else n<3.85?(e.set(-5.6,-.2,-5.8*r),t.set(3.6+6*r,4.8*r+1.8,5.8*r)):(e.set(3.6-5.8*r,-.2,-5.8*r),t.set(3.6+5.8*r,4.6*r+1.6,5.8*r))},aim(e,t,{scaleToDistance:n=!0,groundY:r}={}){if(X||!e||!t)return $;let i=e.x??e[0]??0,a=e.y??e[1]??0,o=e.z??e[2]??0,c=t.x??t[0]??0,u=t.y??t[1]??0,d=t.z??t[2]??0,f=r===void 0?Math.min(a,u):r,p=c-i,m=d-o,h=Math.hypot(p,m),g=l.impactX-l.startX,_=h>1e-4?Math.atan2(-m,p):0,v=n&&h>1e-4?Math.max(.25,Math.min(4,h/g)):s.size,y=l.startX*v;return w.position.set(i-Math.cos(_)*y,f,o+Math.sin(_)*y),w.rotation.set(0,_,0),w.scale.setScalar(v),w.updateMatrixWorld(!0),$},recycle(e=null){if(X)return $;if(Z++,Y=0,_=!1,b=!1,x=!1,e&&typeof e==`object`){`onLaunch`in e&&(m=typeof e.onLaunch==`function`?e.onLaunch:null),`onImpact`in e&&(h=typeof e.onImpact==`function`?e.onImpact:null),`onComplete`in e&&(g=typeof e.onComplete==`function`?e.onComplete:null);let t={...e,...!(`color`in e)&&`colorPrimary`in e?{color:e.colorPrimary}:{},...!(`secondaryColor`in e)&&`colorAccent`in e?{secondaryColor:e.colorAccent}:{}},n=y({...s,...t}),r=n.quality!==s.quality;s=n,$.settings=s,r&&J(s.quality),nn()}return Q(),$},update(e){if(X||!(e>0)||!Number.isFinite(e))return;Z++;let t=Y;Y=Math.min(l.duration,Y+e*s.speed),Q(),m&&!_&&t<l.launchTime&&Y>=l.launchTime&&(_=!0,m($)),h&&!b&&t<l.impactTime&&Y>=l.impactTime&&(b=!0,h($)),g&&!x&&Y>=l.duration&&(x=!0,g($))},seek(e){!X&&Number.isFinite(e)&&(Z++,Y=Math.max(0,Math.min(l.duration,e)),_=Y>=l.launchTime,b=Y>=l.impactTime,x=Y>=l.duration,Q())},reset(){X||(Z++,Y=0,_=!1,b=!1,x=!1,Q())},setLayerVisible(e,t){if(e===null){for(let e of Object.keys(W))G[e]=!0;K=!0}else e in W&&(G[e]=!!t,cn());Q()},setOptions(e={}){if(X)return;Z++,`onLaunch`in e&&(m=typeof e.onLaunch==`function`?e.onLaunch:null),`onImpact`in e&&(h=typeof e.onImpact==`function`?e.onImpact:null),`onComplete`in e&&(g=typeof e.onComplete==`function`?e.onComplete:null);let t={...e,...!(`color`in e)&&`colorPrimary`in e?{color:e.colorPrimary}:{},...!(`secondaryColor`in e)&&`colorAccent`in e?{secondaryColor:e.colorAccent}:{}},n=y({...s,...t}),r=n.quality!==s.quality;s=n,$.settings=s,r&&J(s.quality),nn(),Q()},async prewarm(e,n,r){if(X||!e||!n)return!1;let i=Z,a=Y,o=w.visible,s=null,c=null;try{Y=2.25,Q(),A.uDartLayerMask.value.set(1,1,1),A.uShardLayerMask.value.set(1,1),A.uEnergyMaskA.value.set(1,1,1),A.uEnergyMaskB.value.set(1,1,1),A.uBillboardMask.value.set(1,1,1),A.uGroundMask.value.set(1,1),F&&F.setDrawRange(0,1/0),H&&H.setDrawRange(0,1/0),B&&(B.instanceCount=8+ae.dustCount);for(let e of Object.values(W))e.visible=!0;w.visible=!0;let i=r||(s=new t.Scene,c=w.parent,s.add(w),s);return typeof e.compileAsync==`function`?await e.compileAsync(i,n):typeof e.compile==`function`&&e.compile(i,n),!0}finally{s&&c?c.add(w):s&&s.remove(w),X||(Z===i?(Y=a,Q(),w.visible=o):Q())}},dispose({releaseCache:e=!1}={}){if(!X){X=!0,Y=l.duration,$.elapsed=Y,$.finished=!0,$.phase=`finished`,w.visible=!1,w.removeFromParent();for(let e of N)ce(e);N=[];for(let e of M)e.dispose();M=[],j&&an(j),function(e){e&&(e.refCount=Math.max(0,e.refCount-1),e.refCount===0&&(e.texture.dispose(),e.groundTexture.dispose(),tn.delete(e.seed)))}(k),e&&on(),T.clear(),w.clear()}}};return nn(),Q(),$},e.deriveFrostcrystalDartPalette=v,e.evalDartHeadX=C,e.evalFlightProgress=S,e.normalizeFrostcrystalDartOptions=y,e.renderFrostcrystalEffects=function(e,t,n,r,{glowIntensity:i}={}){if(!e||!t||!n)return!1;let a=Array.isArray(r)?r:r?[r]:[];Z.length=0,nn.length=0;let o=0;for(let e=0;e<a.length;e++){let t=a[e];if(!t||t.finished||!t.group||!t.group.visible)continue;let n=i===void 0?t.settings?.glowIntensity??1:i;n>o&&(o=n),Z.push(t)}if(i!==void 0&&Z.length>0){for(let e=0;e<Z.length;e++){let t=Z[e]._uGlowIntensity;nn[e]=t?t.value:1,t&&(t.value=i)}try{e.render(t,n)}finally{for(let e=0;e<Z.length;e++){let t=Z[e]._uGlowIntensity;t&&(t.value=nn[e])}}}else e.render(t,n);return Z.length>0&&o>.001},e})({},e),n=t.FROSTCRYSTAL_DART_DEFAULTS;t.FROSTCRYSTAL_DART_DURATION;var r=t.FROSTCRYSTAL_DART_TIMING,i=t.clearFrostcrystalDartCache,a=t.createFrostcrystalDartEffect,o=t.deriveFrostcrystalDartPalette;t.evalDartHeadX,t.evalFlightProgress;var s=t.normalizeFrostcrystalDartOptions;t.renderFrostcrystalEffects;var c={color:`#4ee8ff`,secondaryColor:`#8b5cf6`,size:1,speed:1,intensity:1.05,crystalSharpness:1.15,trailIntensity:1,impactScale:1,density:1,glowIntensity:1,quality:`high`};function l(e={}){return a({id:`ice-shard`,seed:27561,lifecycle:{start:.85,end:1.45}},{...c,...e})}export{n as FROSTCRYSTAL_DART_DEFAULTS,r as FROSTCRYSTAL_DART_TIMING,i as clearFrostcrystalDartCache,l as default,c as defaultOptions,o as deriveFrostcrystalDartPalette,s as normalizeFrostcrystalDartOptions};