import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);function l(e,t,n,r){return typeof e==`number`&&Number.isFinite(e)?Math.min(n,Math.max(t,e)):r}let u=Math.PI*2,{sin:d,cos:f,pow:p,abs:m}=Math,h=(e,n,r)=>new t.Vector3(e,n,r);function g(e={}){return{color:function(e,t){return typeof e==`string`&&/^#[0-9a-f]{6}$/i.test(e)?e:t}(e.color,`#ed173c`),size:l(e.size,.25,2,1),speed:l(e.speed,.25,2,1),detail:l(e.detail,.25,2,1),density:l(e.density,.125,1,.8)}}function _(e){return()=>(e=Math.imul(1664525,e)+0x3c6ef35f>>>0)/4294967296}function v(e){let n=new Uint8Array(262144),r=new Float32Array(65536);for(let t=0;t<r.length;t++)r[t]=e();function i(e,t,n){e*=n,t*=n;let i=e|0,a=t|0,o=n-1,s=i&o,c=i+1&o,l=(a&o)*256,u=(a+1&o)*256;return e-=i,t-=a,e*=e*(3-2*e),t*=t*(3-2*t),(1-t)*(r[s+l]*(1-e)+r[c+l]*e)+t*(r[s+u]*(1-e)+r[c+u]*e)}for(let e=0;e<65536;e++){let t=e%256/256,a=(e>>8)/256,o=r[e],s=t+.042*i(t,a,16)+.011*i(t,a,64)+.004*o,c=a+.038*i(a,t,8)+.015*i(a,t,32)+.004*o,l=i(s,c,64);n[e*4]=255*(.55*i(s,c,4)+.26*i(s,c,8)+.13*i(s,c,16)+.06*l),n[e*4+1]=255*(.52*i(c,s,16)+.28*i(c,s,32)+.2*l),n[e*4+2]=255*(.6*i(t+.008*i(t,a,8),a*.1,128)+.4*o),n[e*4+3]=255*o}let a=new t.DataTexture(n,256,256);return a.wrapS=a.wrapT=t.RepeatWrapping,a.magFilter=t.LinearFilter,a.minFilter=t.LinearMipMapLinearFilter,a.generateMipmaps=!0,a.needsUpdate=!0,a}function y(e){let n=[],r=0,i=0;function a(t,a,o,s,c,l,u=e()){n.push({nx:t,ny:a,kind:o,delay:s,shade:c,vertex:l,salt:u}),r+=(t+1)*(a+1),i+=t*a*6}function o(n,r,i,o,s,c){let l=new t.Quaternion().setFromUnitVectors(h(0,1,0),r.normalize()),m=[h(0,0,0),h(0,0,0)],g=(e,t,r,a=m[0])=>a.set(d(e)*t,r,f(e)*t).multiplyScalar(i).applyQuaternion(l).add(n);for(let t=0;t<c;t++){let n=(t+.45)/c,r=2.39996*t+.19*e()+.16,l=.86+.24*e(),u=(e()-.5)*.17,h=.038+1.19*p(n,1.23),_=(1.63-.58*n)*(.91+.13*e()),v=(1.06-.26*n*n)*(.96+e()*.085),y=o*(.86+.14*e()),b=.043+.34*p(n,.8),x=i>.8?28:16,S=i>.8?15:10,C=new Float64Array(x+1);for(let e=0;e<=x;e++){let t=e/x*2-1;C[e]=.052*d(6*t+r)+.024*d(11*t+r*2)+.014*f(18*t-r)}a(x,S,0,s+.68*(1-n)+e()*.13,n,(e,t,i)=>{let a=e*e,o=t*(1-.43*a*a-.11*a),s=o*o*o*o,c=a*a*a,f=r+_*e*(.39+.68*d(t*1.89))+.25*o,p=(C[i]*l+u*e)*(.26+.74*n)*t*t,x=h*(.07+.67*d(o*1.6)+(.32+.09*n)*s)*(1-.29*a+.09*e-.21*c)+p*n,S=v*o+.24*n*d(o*2.8)-.19*n*s+p-.08*c*t,w=b*(.26+.98*d(o*2.52))*(1-.26*a+.11*e),T=(.87+.14*n)*o+p*.55,E=g(f,w,T,m[1]);return g(f,x,S).lerp(E,1-y),m})}let _=.16,v=Math.PI/6;a(30,5,2,0,_,(e,t)=>{let n=t*Math.PI*.5;return[g((e+1)*Math.PI-v,_*f(n),-.15*d(n))]},.63);for(let t=0;t<6;t++){let n=t*u/6,r=.62+e()*.26;a(5,9,1,s,.72,(e,t)=>{let i=n+e*v*(1-t)*(1+1.4*t),a=.024*e*e*d(t*Math.PI);return[g(i,_+(.05+r-_)*t,.19*d(t*3)-.16*t*t+a),g(i,_+.28*d(t*2.4)+.16*t,.8*t+a,m[1])]})}}let s=h(0,1.97,.03);o(s,h(.08,.76,.74),1,1,.8,31);let c=h(-1.1,1.17,.18),l=h(1.51,1.47,-.08);o(c,h(-.31,.79,.77),.55,.81,1.26,21),o(l,h(.39,1,.17),.62,.12,.98,13);function g(e,n,r,i,o){let s=new t.CubicBezierCurve3(e,n,r,i),c=h(0,0,0),l=h(0,0,0),u=h(0,0,0),p=h(0,0,0),m=-1;return a(o>.015?8:4,14,2,0,o,(e,t)=>{if(t!==m){m=t;let e=s.getTangent(t);c.set(0,0,1).cross(e).normalize(),l.crossVectors(e,c),s.getPoint(t,u)}let n=o*(1-t*.38);return[p.copy(u).addScaledVector(c,n*f(Math.PI*e)).addScaledVector(l,n*d(Math.PI*e))]}),e=>s.getPoint(e)}let _=g(h(0,0,0),h(.23,.86,-.13),h(-.22,1.72,-.16),s,.051),v=g(_(.18),h(-.47,.71,.34),h(-.86,.6,.06),c,.032),y=g(_(.26),h(.65,1,-.48),h(1.13,.72,-.23),l,.033);function b(t,n,r,i){let o=n.clone().sub(t).normalize(),s=o.clone().cross(h(0,.52,1)).normalize().applyAxisAngle(o,i),c=o.clone().cross(s),l=r*(.4+e()*.59);a(8,24,3,.25+e()*.55,e(),(e,i)=>{let a=p(Math.max(0,d(i*Math.PI)),.79),o=r*a*(1+.059*f(22*Math.PI*i)),u=t.clone().lerp(n,i);return u.y+=d(i*Math.PI)*l,u.addScaledVector(s,o*e),u.addScaledVector(c,a*r*(.23*m(e)+.49*e*(i-.46))),[u,t.clone().lerp(u,.15)]})}for(let[e,t,n,r,i,a]of[[_(.4),-1.51,1.84,-.47,.31,-.15],[_(.54),1.43,2.04,-.67,.35,.32],[_(.43),-.58,.77,.82,.31,-.46],[_(.37),.96,.78,.84,.33,.31],[_(.27),-.41,1.09,-1.05,.37,.3],[_(.48),.37,1.54,-1.05,.31,-.31],[y(.71),1.82,1.39,-.23,.21,.31],[y(.57),.85,1.46,.3,.21,-.3],[y(.64),1.59,.67,.47,.21,-.47],[v(.61),-1.57,.8,.48,.23,.4],[v(.53),-1.57,1.34,-.48,.2,-.31],[v(.48),-1.06,.55,.79,.25,.15],[_(.22),.91,.46,-.62,.28,.34],[_(.21),-.5,.31,1.12,.22,-.45]])b(e,h(t,n,r),i,a);for(let t=0;t<68;t++){let n=t*2.4,r=.43+e()*1.36,i=.16+e()*.56,o=.018+e()*.065;a(2,6,4,.04+e()*.63,e(),(e,t)=>{let a=n+.23*t*t,s=r*(.28+.72*p(t,1.72)),c=h(d(a)*s+e*o*(1-t*t)*f(a),i*(1.55*t-.55*t*t),f(a)*s-e*o*(1-t*t)*d(a));return[c,h(c.x*.29,c.y*.2,c.z*.29)]})}for(let t=0;t<12;t++){let n=t*2.4+.5,r=1.13+e()*.97,i=(f(n)<0?1.25:.58)+e()*.91,o=h(d(n)*r,i,f(n)*r*.8),s=g(_(.068),h(.32*o.x,.71,.37*o.z),h(.95*o.x,i*.61,.83*o.z),o,.009);for(let t=0;t<6;t++){let n=s(1-t*.052),r=.021+e()*.024;a(6,4,5,.55+.74*e(),e(),(e,i)=>{let a=r*d(i*Math.PI);return[n.clone().add(h(a*d(e*Math.PI)+i*r*(t%2?1:-1),i*r*2.1,a*f(e*Math.PI))),n]})}}for(let t=0;t<26;t++){let n=.065+.091*e(),r=e();a(7,6,6,1.57+t/26*4.85,r,(e,t)=>{let r=d(.29+t*2.31);return[h(e*n*r,(t-.5)*n*1.94,n*(.48*e*e-.57*t*t+.16*d(e*4)))]})}let x=new Float32Array(r*3),S=new Float32Array(r*3),C=new Float32Array(r*2),w=new Float32Array(r*4),T=r>65535?new Uint32Array(i):new Uint16Array(i),E=0,D=0;for(let{nx:e,ny:t,kind:r,delay:i,shade:a,vertex:o,salt:s}of n)for(let n=0;n<=t;n++)for(let c=0;c<=e;c++,E++){let l=c/e,u=n/t,[d,f=d]=o(2*l-1,u,c);d.toArray(x,3*E),f.toArray(S,3*E),C[E*2]=l,C[E*2+1]=u,w[E*4]=r,w[E*4+1]=i,w[E*4+2]=a,w[E*4+3]=s,c>0&&n>0&&(T[D++]=E-e-2,T[D++]=E-e-1,T[D++]=E,T[D++]=E-e-2,T[D++]=E,T[D++]=E-1)}let O=new t.BufferGeometry;for(let[e,n,r]of[[`position`,x,3],[`folded`,S,3],[`uv`,C,2],[`traits`,w,4]])O.setAttribute(e,new t.BufferAttribute(n,r));return O.setIndex(new t.BufferAttribute(T,1)),O.boundingSphere=new t.Sphere(h(0,1.7,0),3),O}function b(e){e.outputColorSpace&&e.outputColorSpace===t.SRGBColorSpace&&t.ColorManagement.workingColorSpace===t.LinearSRGBColorSpace&&(e.fragmentShader=`#define ROSE_DISPLAY_RGB
`+e.fragmentShader)}let x=`
  #ifndef ROSE_DISPLAY_RGB
    gl_FragColor=sRGBTransferEOTF(gl_FragColor);
    #include <colorspace_fragment>
  #endif
`,S=`
  uniform float clock, detail, roseLight;
  uniform vec3 dye;
  uniform sampler2D paper;
  varying vec2 st;
  varying vec4 data;
`,C=`
  uniform float clock, detail, roseLight;
  uniform vec3 dye;
  uniform sampler2D paper;
  varying vec2 st;
  varying vec4 data;

  varying float ignition;
  varying vec3 surface;
  void main(){
    float k=data.z, seed=data.w;
    vec2 uv=st*vec2(.64,.7)+vec2(seed*4.,seed*2.);
    vec4 ink=texture2D(paper,uv);
    // Evaluate derivatives across the whole fragment quad before any discard.
    vec4 dry=texture2D(paper,uv.yx*vec2(.93,.45));
    vec3 norm=normalize(cross(dFdx(surface),dFdy(surface)));
    float x=st.x*2.-1., t=st.y;
    float noise=ink.r-.5, granules=ink.g-.5;
    float tooth=(ink.a-.5)*.09+(ink.b-.5)*.07;
    float pool=noise+.24*granules+tooth*.54;
    float edge=min(1.-t,(1.-abs(x))*.65);
    float rim=1.-smoothstep(.002,.024,edge+granules*.042+tooth*.1);
    #ifndef ROSE_OPEN
    float fade=smoothstep(6.29,7.85,clock);
    float erode=clamp((surface.y*.13+.35+pool*.73+seed*.22-.18*(1.-t))*.92,.08,.96);
    float burn=clock-ignition+.19*pool+.078*granules;
    if(fade>erode || (clock<2.8 && burn<0.)) discard;
    #endif
    float light=dot(norm,normalize(vec3(-.55,.78,.38)));
    float wet=.55*smoothstep(-.03,.015,pool)+.45*smoothstep(.1,.14,pool);
    vec3 color;
    if(data.x<.5||data.x>5.5){
      float roll=pow(t,3.)*(.83-.53*x*x);
      float shade=.094+.54*pow(t,2.)+.16*light+.24*roll-.11*x*x+.085*cos(x*8.+seed*8.);
      shade+=detail*(noise*.73+.33*(wet-.5)+.07*(ink.b-.5));
      vec3 shadow=dye*.19+vec3(.115,.008,.15);
      vec3 lightDye=mix(dye,vec3(1.,.83,.75),.48);
      color=mix(shadow,dye,smoothstep(.08,.75,shade));
      color=mix(color,lightDye,smoothstep(.7,1.22,shade));
      float stain=smoothstep(.62,.67,dry.r+.22*granules);
      color=mix(color,vec3(.32,.08,.32),.29*stain*(1.-t*.34));
      color+=vec3(.085,.013,.078)*smoothstep(.54,.8,ink.g);
      float fleck=smoothstep(.81,.86,ink.g+.12*tooth+.08*noise);
      color=mix(color,vec3(1.,.78,.6),fleck*.72);
      // Broken strokes of opaque white gouache on top of a translucent wash.
      float sweep=abs(1.-t-.075+.047*x+.03*sin(x*4.+seed*5.)+.033*granules);
      float scuff=(1.-smoothstep(.002,.016,sweep))*smoothstep(.49,.7,dry.b+noise*.4);
      float gleam=smoothstep(.47,.75,dry.r+.29*light+.12*detail);
      float edgeInk=rim*(.13+.87*gleam)+scuff*.85;
      color=mix(color,vec3(1.,.93,.84),clamp(edgeInk*detail,0.,1.));
    }else{
      float vein=1.-smoothstep(.002,.04,abs(x+.018*granules));
      float ribs=abs(fract((t-.32*abs(x))*6.+noise*.27)-.5);
      float gold=abs(data.x-3.)<.5?(.25*vein+.13*(1.-smoothstep(.0,.065,ribs)))*(1.-t):0.;
      float m=.18+pool*.87+.21*light+.13*t+gold+.17*step(.03,pool)+.1*sign(x);
      if(abs(data.x-2.)<.5)m=.32+light*.21+pool*.27;
      if(abs(data.x-4.)<.5)m=.08+t*.23+.26*k+.19*pool;
      vec3 foliage=mix(vec3(.065,.057,.19),vec3(.16,.72,.58),clamp(m,0.,1.));
      color=mix(foliage,vec3(.92,.93,.55),clamp(gold+.36*rim*t+smoothstep(.68,.92,m)*.36,0.,1.));
      if(data.x>4.5)color=mix(vec3(.63,.18,.085),vec3(1.,.89,.54),clamp(.36+.45*light+t*.4,0.,1.));
    }
    color+=tooth*.52;
    #ifndef ROSE_OPEN
    if(clock<2.8){
      float ember=1.-smoothstep(.012,.22,burn);
      vec3 heated=mix(vec3(1.,.22,.056),vec3(1.,.95,.61),1.-smoothstep(.008,.066,burn));
      color=mix(color,heated,ember);
    }
    if(fade>0.) color=mix(color,vec3(1.,.72,.37),.85*(1.-smoothstep(0.,.028,erode-fade)));
    #endif
    gl_FragColor=vec4(clamp(color,0.,1.),1.);
    ${x}
  }
`;function w(){let e=_(93513),n=new t.PlaneGeometry(2,1,1,18),r=new t.InstancedBufferGeometry;r.index=n.index,r.setAttribute(`position`,n.attributes.position),r.setAttribute(`uv`,n.attributes.uv);let i=[],a=[];function o(e,t,n,r,o,s,c,l){i.push(e,t,n,r),a.push(o,s,c,l)}o(0,0,.03,0,.52,1.23,.77,-.1),o(-.17,.02,.08,.07,.33,.78,.62,-.27),o(.13,.02,.09,.11,.34,.92,.65,.22),o(.06,.38,-.04,.23,.48,1.36,.86,.26),o(-.03,.92,.06,.51,.49,1.42,.83,-.34),o(-.12,1.41,-.04,.74,.53,1.49,.97,.22),o(-.07,1.86,.16,.97,.58,1.17,.91,-.19);for(let t of[-1,1])for(let n=0;n<6;n++){let r=(n+1)/6,i=t>0,a=t*r*(i?1.56:1.16),s=(i?.57:.4)+r*.48+r*r*r*.34;o(a,s,(i?-.23:.17)+.12*d(7*r),.5*s+.26*m(a)-.09,.27+.15*e(),.57+.57*e(),.63+.22*e(),t*(.22+.24*e()))}function s(t,n,r,i,a,s,c,l){for(let u=0;u<l;u++){let l=u*2.4,p=i*(.57+.43*e()),m=c+.19*e(),h=t+p*d(l),g=r+p*f(l);o(h,n+.16*e(),g,m,a*(.53+.52*e()),s*(.45+.62*e()),.56+.25*e(),d(l)*a*.93)}}s(0,.02,0,.54,.25,.85,.12,7),s(-1.14,1.08,.27,.31,.32,.96,.82,6),s(1.51,1.36,-.11,.31,.29,.85,1,5),s(-.04,1.88,.2,.52,.37,1.22,.91,8),o(-.29,2.12,.61,1.14,.32,.92,.57,-.11),o(.31,2.17,.65,1.21,.24,.77,.54,.19),o(-.61,2.07,.19,1.22,.32,1.18,.83,-.2),o(.52,2.02,.26,1.28,.36,1.08,.88,.24),o(-.86,2.3,.13,1.46,.18,.8,.62,-.22),o(.81,2.28,.12,1.59,.23,.67,.66,.15),o(-.42,2.38,-.07,1.51,.33,.94,.88,.12),o(.39,2.36,.05,1.58,.24,.86,.72,-.19),o(.09,2.57,.02,1.66,.28,.88,.77,.09);for(let t=0;t<61;t++){let n=.08+e()*1.91,r=t*2.4,i=(.25+e()*.78)*Math.min(1,n*2);o(d(r)*i,Math.max(.06,1.49*n-.24*i),i*f(r),n,.027+e()*.054,.08+.2*e(),.43+.32*e(),d(r)*(.13+e()*.37))}return r.setAttribute(`source`,new t.InstancedBufferAttribute(new Float32Array(i),4)),r.setAttribute(`brush`,new t.InstancedBufferAttribute(new Float32Array(a),4)),r.instanceCount=i.length/4,r.boundingSphere=new t.Sphere(h(0,1.82,0),3.5),r}function T(e,n){let r=new t.PlaneGeometry(2,2),i=new t.InstancedBufferGeometry;i.index=r.index,i.setAttribute(`position`,r.attributes.position),i.setAttribute(`uv`,r.attributes.uv);let a=[],o=_(716);for(let t=0;t<176;t++){let n=t%13==0?1:t%9==0?2:t%4==0?3:0;a.push(n,e(),e(),e()),a.push(4,o(),o(),o());let r=t%7==0?6:t%5==0?7:5;a.push(r,o(),o(),o())}i.setAttribute(`traits`,new t.InstancedBufferAttribute(new Float32Array(a),4)),i.boundingSphere=new t.Sphere(h(0,1.8,0),4);let s=new t.Mesh(i,new t.ShaderMaterial({uniforms:n,transparent:!0,depthWrite:!1,toneMapped:!1,vertexShader:S+`
      attribute vec4 traits;
      varying float strength;
      void main(){
        float type=traits.x, seed=traits.y, k=traits.z;
        // Particle travel is independent of the eight-second bloom and flame clock.
        // Offset each stream into its settled distribution before the fade-in.
        if(type>=4.&&(clock<=.87||clock>=7.91)){
          gl_Position=vec4(2.,2.,2.,1.);return;
        }
        float travel=(type==2.||type==3.)?clock:1.25*clock;
        float drift=3.72+.022*travel;
        float pulse=.84*clock+2.15;
        float angle=0.,span;
        vec3 p;
        if(type<4.){
          float t=fract(drift*(.17+.12*k)+traits.w);
          float a=seed*6.283+1.31*t+.19*drift;
          float r=(.48+1.92*k)*(.58+.54*sin(2.4*t));
          p=vec3(r*sin(a),.07+3.9*t+.19*sin(drift*2.+a),r*.79*cos(a));
          span=.046+.076*seed;
          angle=a+drift;
          strength=smoothstep(.0,.18,t)*(1.-smoothstep(.69,1.,t));
          if(type==1.){
            span=.156+.19*k;
            angle=.28*sin(seed*17.+drift);
            strength*=.06+.94*pow(.5+.5*cos(pulse+seed*34.),3.);
            p.y=p.y*.71+.51;
          }else if(type==2.){
            span=.22+.53*k;
            p.z=-.72-abs(p.z)*.7;
            p.y*=.85;
          }else if(type==3.){
            span=.018+.024*seed;
            p.y=3.42*t+.24;
          }
          strength*=smoothstep(.03,.94,clock)*(1.-smoothstep(6.77,8.,clock));
        }else{
          float beat=.5+.5*sin(pulse+k*7.+seed*17.);
          if(type==4.){
            // A longer path around the outside needs a lower angular speed.
            float arc=3.785+.004*travel;
            float band=traits.w<.25?0.:traits.w<.5?.038:traits.w<.75?.47:.78;
            float f=fract((arc-.26)*.207+band);
            float u=fract(seed+.18*arc);
            float a=band*22.+arc*1.78+u*3.5;
            float spread=.029+.16*(1.-u);
            float r=1.51+.51*sin(f*3.14)+.1*cos(a*2.)+spread*sin(51.*k);
            float y=.12+f*3.24+.35*sin(a+.4)+(u-.5)*.67+spread*cos(41.*k+arc*2.);
            p=vec3(sin(a)*r,y,cos(a)*r*.82);
            strength=sin(f*3.14159)*smoothstep(0.,.12,u)*(1.-smoothstep(.86,1.,u))*(.38+.62*beat);
            span=.04+.085*k*k;
          }else{
            float t=fract(drift*(.195+.12*k)+traits.w);
            float side=seed<.5?-1.:1.;
            float a=side*(.65+1.76*fract(seed*2.)+.29*sin(t*4.+k*8.)+.26*t);
            float r=.66+1.62*(1.-(1.-t)*(1.-t))+.34*sin(k*37.);
            float y=.31+3.37*t+.54*sin(seed*67.)+.17*sin(t*6.+seed*42.);
            span=.12+.16*k;
            strength=smoothstep(0.,.21,t)*(1.-smoothstep(.77,1.,t))*(.54+.46*beat);
            if(type==6.){
              angle=.46*sin(drift*1.6+k*21.);
              span=.22+.18*seed;
              strength*=.19+.81*beat*beat;
            }else if(type==7.){
              span=.21+.26*k;
              strength*=.54;
            }
            p=vec3(r*sin(a),y,.83*r*cos(a));
          }
          strength*=smoothstep(.87,2.38,clock)*(1.-smoothstep(6.44,7.91,clock));
        }
        // Only gold flecks and warm highlights accompany the fire. The rose
        // haze and pink lights enter together after the petals have formed.
        float gold=type==2.?0.:type==3.?1.:smoothstep(.72,.88,type<=4.?k:traits.w);
        strength*=mix(gold,1.,roseLight);
        if(strength<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec4 mv=modelViewMatrix*vec4(p,1.);
        vec2 offset=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*position.xy;
        mv.xy+=offset*span*length(modelMatrix[0].xyz)*(.34+.66*strength);
        gl_Position=projectionMatrix*mv;
        data=traits;
        st=position.xy;
      }
    `,fragmentShader:`
  uniform float clock, detail, roseLight;
  uniform vec3 dye;
  uniform sampler2D paper;
  varying vec2 st;
  varying vec4 data;

      varying float strength;
      void main(){
        float d=length(st),a=0.;
        vec3 color;
        if(data.x<1.5){
          float glint=exp(-7.*d*d)*.27+exp(-21.*d*d)*.53;
          float star=1.-smoothstep(.03,.122,d);
          if(data.x>.5){
            vec2 q=abs(st)*vec2(1.42,1.);
            star=1.-smoothstep(.015,.052,q.x*q.y*6.+.055*(q.x+q.y));
          }
          color=mix(mix(dye,vec3(1.,.68,.22),data.z),vec3(1.,.98,.81),star);
          a=glint+star;
        }else if(data.x<2.5){
          vec4 ink=texture2D(paper,.32*st+data.yz);
          float wash=d+(ink.r-.5)*.72+.22*ink.g;
          color=mix(vec3(.4,.23,.65),dye,data.z);
          a=.52*(1.-smoothstep(.03,.93,wash))*(.51+ink.g);
        }else if(data.x<3.5){
          color=vec3(1.,.77,.41);
          a=1.-smoothstep(.41,.73,abs(st.x)*1.8+abs(st.y));
        }else{
          vec3 blush=mix(vec3(1.,.14,.5),dye,.37);
          vec3 peach=vec3(1.,.6,.22);
          vec3 warm=vec3(1.,.99,.86);
          vec3 tint=mix(blush,peach,smoothstep(.29,.67,data.w));
          float core=1.-smoothstep(.044,.105,d);
          float halo=.36*exp(-5.7*d*d)+.68*exp(-36.*d*d);
          // The type crosses a varying. Use ranges so subpixel rounding
          // cannot turn a gold fleck into a pink orb for a single frame.
          if(data.x<4.5){
            tint=mix(vec3(1.,.29,.47),peach,.26+.74*data.z);
            core=1.-smoothstep(.058,.166,d);
          }else if(abs(data.x-6.)<.5){
            vec2 q=abs(st)*vec2(1.25,1.);
            core=1.-smoothstep(.018,.061,q.x*q.y*4.5+.072*(q.x+q.y));
          }else if(data.x>6.5){
            core=.2*(1.-smoothstep(.08,.25,d));
            halo=.33*exp(-5.3*d*d)+.16*(1.-smoothstep(.28,.37,d));
          }
          color=mix(tint,warm,clamp(core+.42*exp(-56.*d*d),0.,1.));
          a=core+halo;
        }
        gl_FragColor=vec4(color,min(1.,a*strength*(.54+.54*detail)));
        ${x}
      }
    `}));return s.renderOrder=3,s}function E(){let e=new t.PlaneGeometry(1,1,96,1),n=new t.InstancedBufferGeometry;return n.index=e.index,n.setAttribute(`position`,e.attributes.position),n.setAttribute(`uv`,e.attributes.uv),n.setAttribute(`offset`,new t.InstancedBufferAttribute(new Float32Array([0,.038,.47,.78]),1)),n.boundingSphere=new t.Sphere(h(0,1.7,0),3),n}let D;function O(){if(!D){let e=_(20261214);D={paper:v(e),garden:y(e),seed:Math.floor(e()*4294967296),fire:w(),trails:E(),ground:new t.PlaneGeometry(4.7,4.7).rotateX(-Math.PI/2),users:0}}return D.users++,D}return e.createWatercolorRoseEffect=function(e,n={}){let r=new t.Group,i=new t.Group;r.add(i);let a=O(),o=_(a.seed),s={clock:{value:0},roseLight:{value:0},detail:{value:1},dye:{value:new t.Color},paper:{value:a.paper}},c={vertexShader:`
  uniform float clock, detail, roseLight;
  uniform vec3 dye;
  uniform sampler2D paper;
  varying vec2 st;
  varying vec4 data;

  varying float ignition;
  attribute vec3 folded;
  attribute vec4 traits;
  varying vec3 surface;
  void main(){
    st=uv; data=traits;
    float f=smoothstep(traits.y,traits.y+1.34,clock);
    f+=.042*sin(4.0*(clock-traits.y))*f*(1.0-smoothstep(traits.y+1.3,traits.y+2.2,clock));
    float breeze=sin(clock*1.76+position.y*.81)+.34*sin(clock*3.5+position.x);
    vec3 p=mix(folded,position,f);
    p.x+=.042*breeze*p.y;
    p.z+=.028*sin(clock*1.43+p.x)*p.y;
    if(traits.x<1.5||traits.x==3.||traits.x==4.)
      p.y+=.024*f*uv.y*uv.y*sin(clock*2.1+traits.w*6.28);
    #ifndef ROSE_OPEN
    // Fixed ignition coordinates keep the burn front from sliding back as the petals unfurl.
    vec3 origin=mix(folded,position,traits.x<1.5?.12:.82);
    float path=.105+.5*origin.y+.26*length(origin.xz);
    ignition=traits.x>5.5?-1.:path+uv.y*(traits.x<.5?.19:.038)+.044*(traits.w-.5);
    #endif
    if(traits.x>5.5){
      float age=clamp((clock-traits.y)/2.48,0.,1.);
      float seed=traits.w, a=seed*6.283+age*(1.4+traits.z*1.3);
      float spin=age*9.+seed*41., tilt=age*6.38+traits.z*7.;
      p*=smoothstep(0.,.21,age)*(1.-smoothstep(.68,1.,age));
      p.zy=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*p.zy;
      p.xy=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*p.xy;
      float r=.64+1.95*(1.-pow(1.-age,3.))* (.63+.47*traits.z);
      p+=vec3(sin(a)*r,2.24+(.31+seed)*sin(4.2*age)-age*age*1.61,cos(a)*r*.72);
      p.y=max(.065,p.y);
    }
    surface=p;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`,fragmentShader:C,uniforms:s,side:t.DoubleSide,toneMapped:!1},l=new t.Mesh(a.garden,new t.ShaderMaterial(c)),u=new t.Mesh(a.garden,new t.ShaderMaterial({...c,defines:{ROSE_OPEN:1}})),d=T(o,s),f=function(e,n){let r=new t.Mesh(n,new t.ShaderMaterial({uniforms:e,transparent:!0,depthWrite:!1,toneMapped:!1,side:t.DoubleSide,forceSinglePass:!0,vertexShader:S+`
      attribute vec4 source,brush;
      void main(){
        float age=(clock-source.w)/brush.z;
        if(age<=0.||age>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
        float v=uv.y, seed=brush.z*136.+source.x*7.;
        float spark=1.-step(.1,brush.x);
        float rise=smoothstep(0.,.39,age), lift=smoothstep(.43,1.,age);
        float strength=smoothstep(0.,.19,age)*(1.-smoothstep(.61,1.,age));
        float phase=seed-clock*(8.3+brush.z*2.);
        float height=brush.y*(.16+.84*rise-.57*lift)*(.94+.088*sin(phase));
        float sway=min(1.,height*2.);
        float drift=mix(brush.w*v*v*sway*(.43+.57*rise),brush.w*(age+.13*v),spark);
        float width=min(brush.x*(.26+.74*strength),.46*height);
        float bend=sin(v*(5.9+sin(seed)*1.12)+phase)*(.026+.42*v)
                  +.072*v*sin(v*11.+phase*1.61);
        vec3 p=source.xyz;
        p.x+=drift+.043*sin(seed+clock*5.)*age;
        p.y+=height*v+brush.y*(.09*age+.49*lift)+spark*age*(1.25-.29*age);
        p.z+=.083*sin(seed+v*3.2-clock*4.)*v*sway;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        float scale=length(modelMatrix[0].xyz);
        mv.x+=width*(position.x*1.2+bend)*scale;
        mv.y+=height*v*scale*.56*smoothstep(.57,.98,abs(modelViewMatrix[1].z/scale));
        gl_Position=projectionMatrix*mv;
        data=vec4(seed,strength,spark,age);
        st=vec2(position.x*1.2,v);
      }
    `,fragmentShader:`
  uniform float clock, detail, roseLight;
  uniform vec3 dye;
  uniform sampler2D paper;
  varying vec2 st;
  varying vec4 data;

      void main(){
        float seed=data.x, v=st.y, x=st.x;
        vec2 sweep=st*vec2(.36,.64)+vec2(.51*seed,.19*seed-clock*.69);
        vec4 pigment=texture2D(paper,sweep);
        vec4 grain=texture2D(paper,sweep.yx*vec2(.85,1.79));
        float blot=(pigment.r-.5)+.43*(pigment.g-.5);
        float ripple=(grain.r-.5)*.32+.042*(pigment.b-.5);
        float body=sqrt(max(0.,1.-pow(1.-min(1.,v*4.3),2.)))*(1.-v);
        float shoulder=.74*body;
        float d=shoulder-abs(x+ripple)+blot*(.35+.24*v);
        // A second tongue peels away from one side of the brush.
        float fork=.19*body-abs(x-.46*sin(seed)*(.64+.77*v)-ripple)+.36*blot-.77*max(v-.53,0.);
        d=max(d,fork);
        float wet=d+.056*(grain.g-.5);
        float edge=smoothstep(-.034,.008,wet);
        float halo=.44*exp(-3.1*x*x-6.*(v-.34)*(v-.34));
        float cover=smoothstep(0.,.14,v+.056*blot)*(1.-smoothstep(.86,1.,v))*(1.-smoothstep(.93,1.2,abs(x)));
        float stain=detail*(.39*blot+.24*(grain.r-.5)+.17*(grain.g-.5));
        vec3 red=mix(vec3(.91,.013,.14),dye,.36);
        red=mix(vec3(.5,.016,.21),red,smoothstep(-.14,-.043,stain));
        vec3 color=mix(red,vec3(1.,.32,.064),smoothstep(.052,.106,wet+stain));
        color=mix(color,vec3(1.,.69,.09),smoothstep(.153,.201,d+stain-.043*v));
        color=mix(color,vec3(1.,.965,.58),smoothstep(.265,.339,d+.83*stain-.1*v));
        float lace=(1.-smoothstep(.003,.024,abs(wet-.015)))*smoothstep(.43,.68,grain.g);
        color=mix(color,vec3(1.,.94,.76),.93*lace);
        color+=detail*(.27*blot+.136*(pigment.a-.5)+.13*(grain.b-.5));
        color=mix(color,vec3(1.,.76,.25),data.z*.61);
        float alpha=cover*data.y*min(1.,halo+edge*(.73+.37*blot));
        gl_FragColor=vec4(clamp(color,0.,1.),alpha);
        ${x}
      }
    `}));return r.renderOrder=1,r}(s,a.fire),p=function(e,n){return new t.Mesh(n,new t.ShaderMaterial({uniforms:e,transparent:!0,side:t.DoubleSide,forceSinglePass:!0,depthWrite:!1,toneMapped:!1,vertexShader:S+`
      void main(){
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x,.012,position.z,1.);
      }
    `,fragmentShader:`
  uniform float clock, detail, roseLight;
  uniform vec3 dye;
  uniform sampler2D paper;
  varying vec2 st;
  varying vec4 data;

      void main(){
        vec2 p=st-.5;
        vec4 ink=texture2D(paper,st*1.29);
        float r=length(p)*2.;
        float front=smoothstep(.04,1.23,clock);
        float stain=r+.32*(ink.r-.43)+.19*(ink.g-.5);
        float alpha=1.-smoothstep(front*.34,front*.74+.02,stain);
        float wave=fract(clock*.44);
        float line=abs(r-.84*wave+.037*(ink.g-.5));
        float ring=(1.-smoothstep(.002,.012,line))*sin(wave*3.14159)*smoothstep(.22,.62,ink.r);
        vec3 tint=mix(vec3(.08,.035,.17),dye,roseLight*(.32*ink.g+.14*step(ink.r,.38)));
        vec3 color=mix(tint,vec3(1.,.67,.29),ring);
        gl_FragColor=vec4(color,max(.81*alpha,ring)*front*(1.-smoothstep(6.51,7.87,clock)));
        ${x}
      }
    `}))}(s,a.ground),m=function(e,n){let r=new t.Mesh(n,new t.ShaderMaterial({uniforms:e,transparent:!0,depthWrite:!1,side:t.DoubleSide,forceSinglePass:!0,toneMapped:!1,vertexShader:S+`
      attribute float offset;
      void main(){
        st=uv;
        float f=fract((clock-.26)*.207+offset);
        float a=offset*22.+clock*1.78+uv.x*3.5;
        float r=1.51+.51*sin(f*3.14)+.1*cos(a*2.);
        float h=.12+f*3.24+.35*sin(a+.4)+(uv.x-.5)*.67;
        float w=sin(uv.x*3.14)*(.023+.018*offset);
        data=vec4(f,offset,0.,0.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(sin(a)*r,h+w*position.y,cos(a)*r*.82,1.);
      }
    `,fragmentShader:`
  uniform float clock, detail, roseLight;
  uniform vec3 dye;
  uniform sampler2D paper;
  varying vec2 st;
  varying vec4 data;

      void main(){
        float m=sin(st.x*3.14)*sin(data.x*3.14);
        float broken=smoothstep(.12,.58,texture2D(paper,vec2(st.x*1.1,data.y)).g);
        float fade=smoothstep(.41,1.88,clock)*(1.-smoothstep(6.26,7.7,clock));
        float alpha=fade*m*broken*(1.-abs(st.y-.5)*1.54);
        gl_FragColor=vec4(1.,.79,.41,alpha);
        ${x}
      }
    `}));return r.renderOrder=2,r}(s,a.trails);i.add(l,p,m,d,f,u);for(let e of i.children)e.material.onBeforeCompile=b;let h=g(n),v=e?.lifecycle??{start:2.2,end:1.7},y=0,w=!1;function E(e){!w&&Number.isFinite(e)&&(y=s.clock.value=Math.max(0,Math.min(8,e)),s.roseLight.value=t.MathUtils.smoothstep(y,v.start,v.start+.95),r.visible=y<8,u.visible=y>=2.8&&y<=6.29,l.visible=!u.visible&&y<7.68,m.visible=y>.41&&y<7.7,p.visible=y>.04&&y<7.87,d.visible=y>.03,f.visible=y<2.8)}function k(e={}){w||(Object.assign(h,g({...h,...e})),d.geometry.instanceCount=Math.round(h.density*528),i.scale.setScalar(h.size),s.detail.value=h.detail,s.dye.value.set(h.color).convertLinearToSRGB())}return k(),E(0),{group:r,settings:h,lifecycle:v,duration:8,seek:E,setOptions:k,get elapsed(){return y},get phase(){return y>=8?`finished`:y>=8-v.end?`ending`:y>=v.start?`active`:`starting`},get finished(){return y>=8},get particleCount(){return Math.round(528*h.density)},update(e){e>0&&Number.isFinite(e)&&E(y+e*h.speed)},reset(){E(0)},dispose(){if(!w){E(8),w=!0,r.removeFromParent(),d.geometry.dispose();for(let e of i.children)e.material.dispose();--a.users===0&&(a.paper.dispose(),a.garden.dispose(),a.ground.dispose(),a.trails.dispose(),a.fire.dispose(),D=void 0),i.clear(),r.clear()}}}},e.normalizeRoseOptions=g,e})({},e),n=t.createWatercolorRoseEffect,r=(0,t.normalizeRoseOptions)({color:`#ed173c`,size:1,speed:1,detail:1,density:.8});function i(e={}){return n({id:`watercolor-rose`,lifecycle:{start:2.2,end:1.7}},{...r,...e})}export{i as default,r as defaultOptions};