import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);let l=Object.freeze({plasmaLife:.14,ejectionLife:.5,glintLife:.5,flareLife:.075,pressureLife:1,compressionStart:3.47,compressionScale:.65/3,coreFlashLife:.06,duration:5.15,lowerRadius:2.3,upperRadius:6.21,baseY:.04,height:4.4,centerY:2.24,chains:12,maxLinks:48,chainStart:.45,chainEnd:.85,chainBend:1.05,chainSettle:.4,orbStart:1.15,burst:3.65,settle:.036,attack:.012,overshoot:1.1,restRadius:.2,blastRadius:4.2,blastExpand:.08,breakTravel:.12,orbWarp:.125,blastPieces:252,blastLife:1.3,warpLife:1.5,warpCycles:10,warpPower:.495,warpRadius:4.2,waveRadius:10.6,waveWidth:4.3,waveExpand:.8,waveLife:.8,waveHeight:.18,arcGroups:6,arcLife:.16,fragmentScale:.5,fragmentImpulse:6.4,fragmentSpread:.6,auraTrail:.56,inkTrail:.84,auraCount:16,inkCount:12,inkMinRadius:7.8,inkRadius:10.1,inkCoreRadius:.72,inkTurnsMin:1,inkTurnsMax:2,inkLead:.18,inkPullLead:.28,fieldArcs:36,fieldLife:1.3}),u=[[1.35,.38],[1.85,.58],[2.3,.8],[2.7,1.02],[3.05,1.24],[3.35,1.45]],d=Object.freeze(u.flatMap(([e,t],n)=>Array.from({length:5},(r,i)=>Object.freeze([e+((u[n+1]?.[0]??3.65)-e)*i/5,(u[n-1]?.[1]??.2)+(t-(u[n-1]?.[1]??.2))*(i+1)/5])))),f=e=>Math.max(0,Math.min(1,e)),p=(e,t,n)=>{let r=f((n-e)/(t-e));return r*r*(3-2*r)};function m(e,t,n={}){if(e>=l.burst){let r=Math.round((e-l.burst)*1e6),i=11e4+t%5*11e3,a=r+t*19e3;return n.event=1e3+Math.floor(a/i),n.age=a%i/1e6,n.duration=.045+t%3*.01,n.alpha=+(r<25e3||n.age<n.duration)*(1-p(.9,l.fieldLife,r/1e6)),n}let r=143e3+t%7*9e3,i=65e4+t*17e3,a=Math.round(Math.min(e,l.burst)*1e6),o=Math.floor((a-i)/r);return n.event=Math.max(0,o),n.age=(a-i-o*r)/1e6,n.duration=.07+(t+Math.max(0,o)*3)%5*.01,n.alpha=+(o>=0&&n.age<n.duration),n}function h(e,t={}){let n=Number.isFinite(e)?Math.max(0,e):0,r=l.restRadius,i=0,a=Math.min(n,l.compressionStart),o=Math.max(0,n-l.orbStart)*.36,s=d,c=s.length,u=l.attack,m=u+l.settle,h=n>=l.compressionStart;for(let e=0;e<c;e++){let t=s[e],c=t[0],d=t[1];if(n>=c-.044&&(o+=.03*p(c-.044,c+.012,n)),a>=c){let e=a-c,t=d*l.overshoot;if(e<u){let n=f(e/u);r+=(t-r)*(1-(1-n)**3),h||(i=Math.sin(n*Math.PI*.5))}else if(e<m){let n=f((e-u)/l.settle);r=t+(d-t)*(1-(1-n)**2),h||(i=1-p(0,1,n))}else r=d}if(h&&n>=c){let e=n-c;i=e<u?Math.sin(f(e/u)*Math.PI*.5):e<m?1-p(0,1,f((e-u)/l.settle)):0}}if(h){let e=f((n-l.compressionStart)/(l.burst-l.compressionStart));r*=1-(1-l.compressionScale)*e*(.35+.65*e)}t.radius=r*p(l.orbStart,l.orbStart+.12,n),t.beat=i,t.flow=o,t.orbAlive=p(l.orbStart,l.orbStart+.1,n)*+(n<l.burst);let g=s[c-1][1],_=n-l.burst;if(_<=0)return t.blastRadius=g,t.jetTravel=0,t.jetFade=1,t.warpFade=+(_===0),t.warpKick=0,t.waveRadius=g,t;t.blastRadius=g+(l.blastRadius-g)*(1-(1-f(_/l.blastExpand))**3),t.jetTravel=1.25*(1-(1-f((_-l.blastExpand)/(l.blastLife-l.blastExpand)))**3),t.jetFade=(1-f((_-.25)/(l.blastLife-.25)))**2;let v=f(_/l.warpLife);return t.warpFade=(1-v)**1.25,t.warpKick=_<l.warpLife?Math.sin(v*Math.PI*2*l.warpCycles)*Math.exp(-v*3):0,t.waveRadius=g+(l.waveRadius-g)*(1-(1-f(_/l.waveExpand))**5),t}function g(e,t,n={}){e=Math.round(e*1e6)/1e6;let r=19e4+t*13e3,i=Math.round(l.orbStart*1e6)+t*27e3,a=Math.round(Math.min(e,l.burst)*1e6),o=Math.floor((a-i)/r),s=(a-i-o*r)/1e6,c=(50+((o*7+t*3)%5+5)%5*10)/1e3;return n.event=Math.max(0,o),n.age=s,n.duration=c,n.alpha=e>=l.burst?1-p(.04,l.arcLife,e-l.burst):+(o>=0&&s<c),n.flash=e>=l.burst?1-p(.012,.04,e-l.burst):0,n}function _(e){let t=f((e-l.chainEnd)/l.chainSettle);return Math.exp(-1.6*t)*Math.cos(t*Math.PI*2)*(1-p(.75,1,t))}function v(e,t,n,r=[0,0,0]){for(let n=0;n<3;n++)r[n]=e.start[n]+(e.end[n]-e.start[n])*t;let i=_(n),a=Math.sin(t*Math.PI)*l.chainBend*i,o=Math.sin(t*Math.PI*2)*.16*i;return r[0]+=Math.cos(e.angle)*a-Math.sin(e.angle)*o,r[2]+=Math.sin(e.angle)*a+Math.cos(e.angle)*o,r}function y(e,t){return e.impactTime+Math.abs(t-e.impactU)/Math.max(e.impactU,1-e.impactU)*l.breakTravel}function ee(e){let t=e>>>0,n=()=>(t=t*1664525+0x3c6ef35f>>>0)/4294967296,r=[],i=Math.PI*2;for(let e=0;e<l.chains;e++){let t=(e+.5)*i/l.chains+(n()-.5)*.08,a=e%2,o=a?l.upperRadius:l.lowerRadius,s=a?l.lowerRadius:l.upperRadius,c=Math.sqrt(.04+n()*(.82*.82-.04))*o,u=t+(n()-.5)*.1,p=Math.sqrt(.04+n()*(.82*.82-.04))*s,m={tier:a,angle:t,phase:n()*i,start:[0,l.baseY+a*l.height,0],end:[0,l.baseY+(1-a)*l.height,0],parameters:[],fragments:[],length:0,count:0,pitch:0};for(let e=0;e<=20;e++){let n=e/20,r=c+(.82*o-c)*n,i=p+(.82*s-p)*n;m.start[0]=Math.cos(t)*r,m.start[2]=Math.sin(t)*r,m.end[0]=Math.cos(u)*i,m.end[2]=Math.sin(u)*i;let a=m.end[0]-m.start[0],d=m.end[1]-m.start[1],h=m.end[2]-m.start[2],g=f(-(m.start[0]*a+(m.start[1]-l.centerY)*d+m.start[2]*h)/(a*a+d*d+h*h));if(Math.hypot(m.start[0]+a*g,m.start[1]+d*g-l.centerY,m.start[2]+h*g)>=1.98)break}m.length=Math.hypot(...m.end.map((e,t)=>e-m.start[t])),m.count=Math.min(l.maxLinks,Math.max(16,Math.ceil(m.length/.18)+1)),m.pitch=m.length/(m.count-1);for(let e=0;e<m.count;e++)m.parameters.push(e/(m.count-1));let h=m.end.map((e,t)=>e-m.start[t]);m.impactU=f(-(m.start[0]*h[0]+(m.start[1]-l.centerY)*h[1]+m.start[2]*h[2])/(m.length*m.length));let g=v(m,m.impactU,l.burst),_=Math.hypot(g[0],g[1]-l.centerY,g[2]),y=f((_-d.at(-1)[1])/(l.blastRadius-d.at(-1)[1]));m.impactTime=l.burst+l.blastExpand*(1-Math.cbrt(1-y)),r.push(m)}for(let e of r)for(let t=0;t<e.count;){let r=Math.min(e.count-t,[1,2,3,5][Math.floor(n()*4)]),i=[.55,.75,1,1.25,1.5][Math.floor(n()*5)];e.fragments.push({first:t,count:r,center:(t+(r-1)*.5)/(e.count-1),scale:i}),t+=r}return r}let b=Object.freeze([[[-.5,-.8,-.5,.8],[-.5,.8,.5,.8],[-.5,.15,.35,.15],[.35,.15,.35,-.3]],[[-.5,.8,.5,.8],[.5,.8,-.4,0],[-.4,0,.45,-.15],[.45,-.15,-.4,-.8]],[[0,-.8,0,.75],[-.55,.45,0,.1],[.55,.65,0,.1],[-.55,.45,-.55,.8]],[[-.55,-.35,0,.8],[0,.8,.55,-.35],[.55,-.35,-.55,-.35],[0,-.35,0,-.8]],[[-.5,-.7,-.5,.1],[-.5,.1,.05,.7],[0,-.7,0,0],[0,0,.55,.6]],[[-.45,.8,.35,.35],[.35,.35,-.35,-.1],[-.35,-.1,.45,-.8]],[[-.55,-.8,.55,-.8],[.55,-.8,.55,.75],[.55,.75,-.5,.75],[-.5,.75,-.5,-.3],[-.5,-.3,.15,-.3],[.15,-.3,.15,.25]],[[0,.8,.5,.2],[.5,.2,0,-.4],[0,-.4,-.5,.2],[-.5,.2,0,.8],[0,-.4,.3,-.8]],[[-.5,.6,.05,0],[.05,0,-.5,-.6],[-.5,-.6,-.5,.6],[.05,0,.55,.6],[.55,.6,.55,-.6],[.55,-.6,.05,0]],[[-.45,-.8,-.45,.8],[.45,-.8,.45,.8],[-.45,.5,.45,.5],[-.45,0,.45,0],[-.45,-.5,.45,-.5]],[[-.55,-.6,-.35,.8],[-.2,-.7,0,.7],[.15,-.8,.35,.6],[.5,-.8,.6,.5]],[[-.55,.7,.55,.7],[.55,.7,0,.1],[0,.1,-.55,.7],[0,.1,0,-.8],[-.4,-.35,0,-.6]],[[-.5,.8,-.5,-.65],[-.5,-.65,.35,-.65],[.35,-.65,.35,.1],[.35,.1,-.05,.1],[-.05,.1,-.05,.55]],[[-.5,-.8,-.5,.8],[-.5,.8,.4,.5],[.4,.5,-.5,.1],[-.5,.1,.55,-.8]],[[-.55,.8,-.1,.45],[-.1,.45,-.5,.05],[-.5,.05,-.1,-.45],[.05,.45,.5,.05],[.5,.05,.1,-.45],[.1,-.45,.55,-.8]],[[0,.8,-.5,.35],[-.5,.35,0,-.1],[0,-.1,.5,.35],[.5,.35,0,.8],[0,-.1,0,-.8],[-.4,-.5,.4,-.5]],[[-.5,-.8,.5,.8],[-.5,.8,.5,-.8],[-.5,.8,-.5,.35],[.5,-.8,.5,-.35]],[[-.5,.65,.5,.65],[.5,.65,.1,.1],[.1,.1,.5,-.65],[.5,-.65,-.5,-.65],[-.5,-.65,-.1,-.1],[-.1,-.1,-.5,.65]],[[0,.8,0,-.8],[-.55,.45,0,.1],[.55,.45,0,.1],[-.55,-.2,0,-.55],[.55,-.2,0,-.55]],[[-.5,.8,.1,.8],[.1,.8,.5,.35],[.5,.35,-.4,.35],[-.4,.35,-.4,-.35],[-.4,-.35,.4,-.35],[.4,-.35,.4,-.8]],[[-.5,.75,-.1,.75],[-.1,.75,.4,.15],[.4,.15,0,-.65],[0,-.65,-.5,-.65],[-.5,-.65,-.5,.1],[-.5,.1,.4,.15]],[[-.5,.8,.45,.35],[.45,.35,-.5,-.1],[-.5,-.1,.45,-.55],[-.5,-.55,.1,-.8]],[[-.5,-.8,-.5,.4],[-.5,.4,0,.8],[0,.8,.5,.4],[.5,.4,.5,-.8],[0,-.5,0,.35],[-.5,-.1,.5,-.1]],[[-.55,.7,.55,.7],[-.55,.2,.55,.2],[-.55,-.3,.55,-.3],[-.55,-.8,.55,-.8],[.35,-.8,-.1,-.3]]].map(e=>Object.freeze(e.map(e=>Object.freeze(e))))),x=null;function te(e){if(x&&x.THREE===e)return x.refs++,x;x&&=(x.noiseTex.dispose(),x.glyphTex.dispose(),null);let t=new Uint8Array(65536),n=(e,t,n)=>{let r=(e%n+n)%n,i=(t%n+n)%n,a=Math.imul(r,374761393)+Math.imul(i,668265263)+Math.imul(n,0x55fdc781)|0;return a=Math.imul(a^a>>>13,0x4bf19f61),((a^=a>>>16)>>>0)/0xffffffff},r=(e,t,r)=>{let i=Math.floor(e),a=Math.floor(t),o=e-i,s=t-a,c=o*o*(3-2*o),l=s*s*(3-2*s),u=n(i,a,r),d=n(i+1,a,r),f=n(i,a+1,r),p=n(i+1,a+1,r);return u+(d-u)*c+(f+(p-f)*c-(u+(d-u)*c))*l},i=0x9e3779b9;for(let e=0;e<65536;e++)i=Math.imul(i,1664525)+0x3c6ef35f>>>0,t[e]=i>>>24;let a=new Uint8Array(262144);for(let e=0;e<256;e++){let n=e/256;for(let i=0;i<256;i++){let o=i/256,s=(e*256+i)*4,c=i+37&255,l=e+17&255,u=r(o*16,n*16,16),d=r(o*32+3.1,n*32+3.1,32),f=r(o*64-1.7,n*64-1.7,64),p=u*.57+d*.29+f*.14;a[s]=t[e*256+i],a[s+1]=t[l*256+c],a[s+2]=Math.max(0,Math.min(255,Math.round(p*255))),a[s+3]=Math.max(0,Math.min(255,Math.round((d*.6+f*.4)*255)))}}let o=new e.DataTexture(a,256,256,e.RGBAFormat);o.wrapS=o.wrapT=e.RepeatWrapping,o.minFilter=o.magFilter=e.LinearFilter,o.generateMipmaps=!1,o.needsUpdate=!0;let s=b.length,c=32*s,l=new Uint8Array(c*32*4);for(let e=0;e<s;e++){let t=b[e];for(let n=0;n<32;n++){let r=((n+.5)/32*2-1)*1.25;for(let i=0;i<32;i++){let a=((i+.5)/32*2-1)*1.25,o=10;for(let e=0;e<t.length;e++){let n=t[e],i=n[0],s=n[1],c=n[2]-i,l=n[3]-s,u=c*c+l*l,d=u>1e-8?Math.max(0,Math.min(1,((a-i)*c+(r-s)*l)/u)):0,f=a-(i+c*d),p=r-(s+l*d),m=Math.hypot(f,p);m<o&&(o=m)}let s=Math.max(0,Math.min(255,Math.round(Math.min(1,o/.55)*255))),u=(n*c+e*32+i)*4;l[u]=s,l[u+1]=s,l[u+2]=s,l[u+3]=255}}}let u=new e.DataTexture(l,c,32,e.RGBAFormat);return u.wrapS=u.wrapT=e.ClampToEdgeWrapping,u.minFilter=u.magFilter=e.LinearFilter,u.generateMipmaps=!1,u.needsUpdate=!0,x={THREE:e,noiseTex:o,glyphTex:u,refs:1}}function S(e,t={}){let n=(e,t,n,r)=>typeof e==`number`&&Number.isFinite(e)?Math.min(n,Math.max(t,e)):r;return{color:typeof t.color==`string`&&/^#[0-9a-f]{6}$/i.test(t.color)?t.color:e?.color??`#8300ff`,size:n(t.size,e?.sizeRange?.min??.25,e?.sizeRange?.max??2,e?.sizeRange?.default??1),speed:n(t.speed,.25,2,1),density:n(t.density,.125,1,e?.defaultDensity??.5),detail:n(t.detail,e?.detailRange?.min??.25,e?.detailRange?.max??2,e?.detailRange?.default??1)}}return e.DARKCHAIN=l,e.DARKCHAIN_BEATS=d,e.DARKCHAIN_GLYPHS=b,e.createDarkchainDetonationEffect=function(e,n={}){let r=e?.seed??829645,i=Number.isFinite(e?.duration)&&e.duration>0?e.duration:l.duration,a={start:Math.max(.001,Number(e?.lifecycle?.start)||l.chainStart),end:Math.max(.001,Number(e?.lifecycle?.end)||1.35)},o=Math.min(1024,Math.max(1,e?.maxParticles??384)),s=new t.Group;s.name=e?.id??`darkchain-detonation`;let c=S(e,n),u=0,f=!1,p=`starting`,v=0,b=new Set,C=new Set,w=[],T=[],E=[],D={uTime:{value:0},uColor:{value:new t.Color(c.color)},uSize:{value:c.size},uDetail:{value:c.detail},uDensity:{value:c.density}},O=`
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;function ne(e,n,r={},i=!0){let a=new t.ShaderMaterial({uniforms:{...D,...r},vertexShader:`uniform float uSize;
`+n,fragmentShader:`uniform float uDetail;
`+e,transparent:!0,depthWrite:!1,side:t.DoubleSide,blending:i?t.AdditiveBlending:t.NormalBlending});return a.userData.ownLifecycle=!0,a.forceSinglePass=!0,C.add(a),a}function re(e,n,r=1){b.add(e);let i=new t.Mesh(e,n);return i.frustumCulled=!1,i.renderOrder=r,s.add(i),i}function ie(e,n,i,a,o=1){let s=new t.InstancedBufferGeometry;e.index&&s.setIndex(e.index.clone());for(let t of Object.keys(e.attributes))s.setAttribute(t,e.attributes[t].clone());e.dispose();let c=new Float32Array(n*4),l=r+w.length*311>>>0;for(let e=0;e<c.length;e++)l=l*1664525+0x3c6ef35f>>>0,c[e]=l/4294967296;return s.setAttribute(`seed`,new t.InstancedBufferAttribute(c,4)),w.push({geometry:s,weight:i,maximum:n}),re(s,a,o)}function k(e,n,r){let i=new t.InstancedBufferGeometry;i.setIndex(e.index.clone());for(let[t,n]of Object.entries(e.attributes))i.setAttribute(t,n.clone());e.dispose();for(let[e,[r,a]]of Object.entries(n))i.setAttribute(e,new t.InstancedBufferAttribute(r,a));return i.instanceCount=r,i}let A=ee(r),j={},M=te(t),{noiseTex:ae,glyphTex:oe}=M,se=!1,ce=()=>{se||(se=!0,--M.refs<=0&&(ae.dispose(),oe.dispose(),x===M&&(x=null)))},N={uJetTravel:{value:0},uJetFade:{value:1},uWarpKick:{value:0},uWarpFade:{value:0},uChainTension:{value:1},uFlow:{value:0},uOrbRadius:{value:0},uBeat:{value:0},uOrbAlive:{value:0},uBlastRadius:{value:d.at(-1)[1]},uWaveRadius:{value:d.at(-1)[1]},uNoiseTex:{value:ae}},le=Object.entries(l).map(([e,t])=>`const float DC_${e}=${Number(t).toFixed(6)};`).join(`
`),ue=d.at(-1)[1],de=`const float DC_coreReleaseRadius=${h(l.burst).radius.toFixed(6)};const float DC_releaseRadius=${ue.toFixed(6)};uniform float uJetTravel,uJetFade,uWarpKick,uWarpFade,uTime,uChainTension,uFlow,uOrbRadius,uBeat,uOrbAlive,uBlastRadius,uWaveRadius;uniform sampler2D uNoiseTex;const float TAU=6.28318530718;${le}
    float hash21(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
    float ign(vec2 fc){return fract(52.9829189*fract(dot(fc,vec2(.06711056,.00583715))));}
    float noise21(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return texture2D(uNoiseTex,(i+f+.5)/256.0).r;}
    float mist(vec2 p){return texture2D(uNoiseTex,p*(1.0/16.0)).b;}
    float charge(){return smoothstep(DC_orbStart,DC_burst,uTime);}
    float noise3(vec3 x){vec3 p=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);vec2 uv=(p.xy+vec2(37.0,17.0)*p.z)+f.xy;vec2 rg=texture2D(uNoiseTex,(uv+.5)/256.0).rg;return mix(rg.x,rg.y,f.z);}
  `,P=(e,t,n=!0,r={})=>ne(de+`uniform vec3 uColor;
`+e,de+t,{...N,...r},n),F=(e,n,r={})=>{let i=P(e,n,!1,r);return i.blending=t.CustomBlending,i.blendEquation=t.AddEquation,i.blendSrc=t.OneFactor,i.blendDst=t.OneMinusSrcAlphaFactor,i},I=(e,t,n,r,i,a)=>{let o=re(e,t,r);return o.name=n,E.push({object:o,start:i,end:a}),o},et=`uniform sampler2D uGlyphAtlas;varying vec2 vDisk;varying float vTier;
    vec2 lineAA(float d,float w,float aa){float dist=abs(d);float k=dist/(w*3.4+aa*1.5);return vec2(1.0-smoothstep(w,w+aa,dist),exp(-k*sqrt(k)));}
    vec2 segAA(vec2 p,vec2 a,vec2 b,float w,float aa){vec2 v=b-a;return lineAA(length(p-a-v*clamp(dot(p-a,v)/max(dot(v,v),.000001),0.0,1.0)),w,aa);}
    vec2 sampleGlyph(vec2 cellUv,float glyph,float aa){
      vec2 clamped=cellUv*(1.0/1.25)*.5+.5;
      if(clamped.x<=0.0||clamped.x>=1.0||clamped.y<=0.0||clamped.y>=1.0)return vec2(0.0);
      float u=(glyph+clamp(clamped.x,.015,.985))*(1.0/24.0);
      float d=texture2D(uGlyphAtlas,vec2(u,clamp(clamped.y,.015,.985))).r*.55;
      return lineAA(d,.065,aa);
    }
    void main(){
      float r=length(vDisk);if(r>1.0)discard;
      float a=atan(vDisk.y,vDisk.x),turn=uTime*.44*(vTier*2.0-1.0);
      float life=smoothstep(0.0,.18,uTime)*(1.0-smoothstep(DC_burst+.08,DC_burst+.60,uTime))*smoothstep(-.04,.12,uTime/.35-fract(a/TAU+.5)*.35);
      if(life<.002)discard;
      float aa=max(length(fwidth(vDisk))*.7071,.001);
      vec2 edge=r>.86?lineAA(r-.965,.0035,aa)+lineAA(r-.935,.0025,aa)*.8:vec2(0.0);
      vec2 frame=lineAA(r-.84,.0025,aa);
      vec2 hub=r<.28?lineAA(r-.23,.0025,aa)+lineAA(r-.205,.0018,aa)*.7:vec2(0.0);
      vec2 ornament=lineAA(r-.30,.0015,aa)+lineAA(r-.545,.0015,aa)+lineAA(r-.615,.0015,aa);
      vec2 glyphs=vec2(0.0);

      float s3=TAU/3.0,k3=floor((a-1.57079633)/s3+.5),ang3=k3*s3;
      float c3=cos(ang3),sn3=sin(ang3);
      vec2 p3=vec2(c3*vDisk.x+sn3*vDisk.y,-sn3*vDisk.x+c3*vDisk.y);
      vec2 mp3=vec2(abs(p3.x),p3.y);
      frame=max(frame,segAA(mp3,vec2(0.0,.84),vec2(.72746134,-.42),.0025,aa));
      frame=max(frame,segAA(p3,vec2(0.0,.23),vec2(0.0,.84),.002,aa));
      if(r<.855){
        float corner=length(p3-vec2(0.0,.84));
        if(corner>.28&&corner<.46){
          float inFrame=1.0-smoothstep(.838,.845,r);
          frame=max(frame,(lineAA(corner-.34,.002,aa)+lineAA(corner-.395,.002,aa))*inFrame);
          if(corner>.34&&corner<.395){
            float ta=atan(p3.y-.84,p3.x);
            ornament=max(ornament,lineAA(sin(ta*24.0),.07,max(aa*24.0,.004))*smoothstep(.348,.353,corner)*(1.0-smoothstep(.381,.387,corner))*inFrame);
          }
        }
      }
      float small=length(p3-vec2(0.0,.42));
      if(small<.16){
        hub=max(hub,lineAA(small-.115,.003,aa));
        ornament=max(ornament,lineAA(small-.095,.0015,aa));
        if(small<.115){
          float nodeAngle=1.57079633+ang3,rot=nodeAngle+turn;
          vec2 nodePos=vec2(cos(nodeAngle),sin(nodeAngle))*.42;
          vec2 q=vDisk-nodePos;
          float cr=cos(rot),sr=sin(rot);q=vec2(cr*q.x+sr*q.y,-sr*q.x+cr*q.y);
          vec2 symbol=lineAA(length(q-vec2(.012,0.0))-.035,.004,aa)*(1.0-smoothstep(.05,.055,q.x));
          symbol=max(symbol,segAA(q,vec2(-.018,-.025),vec2(-.05,-.065),.004,aa));
          symbol=max(symbol,segAA(q,vec2(-.01,.03),vec2(-.045,.065),.004,aa));
          symbol=max(symbol,segAA(q,vec2(.04,0.0),vec2(.073,0.0),.004,aa));
          glyphs=max(glyphs,symbol);
        }
      }

      if(r<.22||(r>.56&&r<.84)){
        float s6=TAU/6.0,k6=floor(a/s6)+.5,ang6=k6*s6;
        float c6=cos(ang6),sn6=sin(ang6);
        vec2 p6=vec2(c6*vDisk.x+sn6*vDisk.y,-sn6*vDisk.x+c6*vDisk.y);
        if(r<.22){
          hub=max(hub,segAA(p6,vec2(0.0,0.0),vec2(.195,0.0),.0018,aa));
        }else{
          vec2 local=vec2(p6.x-.63,p6.y);
          ornament=max(ornament,lineAA(abs(local.x)+abs(local.y)-.032,.0018,aa));
          ornament=max(ornament,segAA(p6,vec2(.667,0.0),vec2(.79,0.0),.0014,aa));
          ornament=max(ornament,lineAA(length(p6-vec2(.79,0.0))-.012,.0017,aa));
        }
      }

      vec2 runes=vec2(0.0);
      if(abs(r-.885)<.045){
        float letterPosition=fract((a+turn*.35)/TAU+.5)*60.0,letterIndex=floor(letterPosition);
        float glyph=mod(letterIndex*7.0+floor(letterIndex/24.0)*5.0+vTier*11.0,24.0);
        runes=sampleGlyph(vec2((fract(letterPosition)-.5)*2.0,(r-.885)/.035),glyph,max(aa/.035,.01));
      }
      vec2 ticks=vec2(0.0);
      if(r>.238&&r<.264){
        ticks=lineAA(sin(a*48.0),.08,max(aa*48.0/max(r,.1),.005))*smoothstep(.242,.245,r)*(1.0-smoothstep(.258,.261,r));
      }
      if(abs(r-.579)<.027){
        float innerPosition=fract((a-turn*.35)/TAU+.5)*48.0,innerIndex=floor(innerPosition);
        float iglyph=mod(innerIndex*11.0+floor(innerIndex/24.0)*7.0+vTier*5.0,24.0);
        vec2 script=sampleGlyph(vec2((fract(innerPosition)-.5)*2.0,(r-.579)/.019),iglyph,max(aa/.019,.01));
        ornament=max(ornament,script*.8);
      }
      vec2 ink=edge*.8+frame*.60+hub*.65+glyphs*.80+runes*.42+(ticks*.35+ornament*.45)*min(uDetail,1.25);
      float dim=1.0-smoothstep(DC_orbStart,DC_orbStart+.35,uTime)*.35;
      float core=smoothstep(.08,.30,ink.x),halo=clamp(ink.y*.8-ink.x*.45,0.0,1.0)*dim;
      float alpha=max(core,halo*.85)*life;if(alpha<.002)discard;
      float hue=smoothstep(-.75,.75,dot(vDisk,vec2(.8,.6)));
      vec3 black=vec3(.00012,.00008,.0002),corona=mix(vec3(1.0,.002,.035),uColor,hue)*(.90+uBeat*.14);
      gl_FragColor=vec4(mix(corona,black,core),alpha);${O}}`,tt=k(new t.CircleGeometry(1.005,32),{aTier:[new Float32Array([0,1]),1]},2),nt=P(et,`attribute float aTier;varying vec2 vDisk;varying float vTier;
    void main(){vDisk=position.xy;vTier=aTier;float t=clamp(uTime/DC_chainStart,0.0,1.0),pop=1.0-pow(1.0-t,3.0)+sin(t*3.14159265)*.18;vec3 p=vec3(position.x*mix(DC_lowerRadius,DC_upperRadius,aTier)*pop,DC_baseY+aTier*DC_height,position.y*mix(DC_lowerRadius,DC_upperRadius,aTier)*pop);gl_Position=projectionMatrix*modelViewMatrix*vec4(p*uSize,1.0);}`,!1,{uGlyphAtlas:{value:oe}});nt.addEventListener(`dispose`,ce),I(tt,nt,`darkchain-sigil`,1,0,l.burst+.6);let L=l.chains*l.maxLinks,R={aLink:[new Float32Array(L*4),4],aBreak:[new Float32Array(L*4),4],aStart:[new Float32Array(L*4),4],aEnd:[new Float32Array(L*3),3],aShock:[new Float32Array(L*3),3]},z=0;for(let e of A)for(let t=0;t<e.fragments.length;t++){let n=e.fragments[t];for(let r=n.first;r<n.first+n.count;r++,z++)R.aLink[0].set([e.parameters[r],r,e.pitch/.18,e.angle],z*4),R.aBreak[0].set([n.center,t,e.phase,n.scale],z*4),R.aStart[0].set([...e.start,e.phase],z*4),R.aEnd[0].set(e.end,z*3),R.aShock[0].set([e.impactU,e.impactTime,Math.max(e.impactU,1-e.impactU)],z*3)}let rt=k(new t.PlaneGeometry(1,1),R,z);rt.userData.darkchainLayout=A;let it=`uniform float uHalo;varying float vAlive,vAlong,vFlight;varying vec2 vLink;
    void main(){vec2 radii=vec2(.078,.1209),q=vLink/radii;float r=length(q);if(r<.001)discard;
      float d=(r-1.0)*r/max(length(vLink/(radii*radii)),.00001),aa=max(fwidth(d),.0005);
      float body=1.0-smoothstep(.017,.019+aa,abs(d));
      float running=1.0-step(DC_burst,uTime),head=fract(uFlow*.8),band=exp(-pow((vAlong-head)*22.0,2.0));
      float hit=step(0.0,vFlight)*(1.0-smoothstep(.008,.046,vFlight)),hot=band*(.02+uBeat*.02)*running+hit*.12;
      if(uHalo<.5){
        float cov=body*vAlive;
        if(cov<.001||(cov<.999&&ign(gl_FragCoord.xy)>cov))discard;
        float light=.2+.8*max(0.0,dot(normalize(q),normalize(vec2(-.3,.8))));
        vec3 color=vec3(.00035)+vec3(.0008)*light+vec3(.0015)*hit;
        gl_FragColor=vec4(color,1.0);
      }else{
        float cardFade=(1.0-smoothstep(.125,.145,abs(vLink.x)))*(1.0-smoothstep(.180,.205,abs(vLink.y)));
        float halo=exp(-pow(abs(d)/.040,2.0))*(1.0-body)*cardFade,alpha=halo*(.72+hot*.35)*vAlive*(.75+.25*min(uDetail,1.5));
        if(alpha<.003)discard;gl_FragColor=vec4(uColor,alpha);
      }
      ${O}
    }`;for(let e=0;e<2;e++){let n=P(it,`attribute vec4 aLink,aStart,aBreak;attribute vec3 aEnd,aShock;uniform float uHalo;varying float vAlive,vAlong,vFlight;varying vec2 vLink;
    vec3 pathCurved(float u){vec3 radial=vec3(cos(aLink.w),0.0,sin(aLink.w)),side=vec3(-sin(aLink.w),0.0,cos(aLink.w));return mix(aStart.xyz,aEnd,u)+(radial*sin(u*3.14159265)*DC_chainBend+side*sin(u*TAU)*.16)*uChainTension;}
    vec3 spinFragment(vec3 v,vec3 axis,float angle){float c=cos(angle),s=sin(angle);return v*c+cross(axis,v)*s+axis*dot(axis,v)*(1.0-c);}
    void main(){
      float u=aLink.x;
      float reach=mix(-.025,1.025,smoothstep(DC_chainStart,DC_chainEnd,uTime)),grow=smoothstep(u-.02,u+.02,reach)*step(DC_chainStart,uTime);
      vAlive=grow*(1.0-smoothstep(4.35,4.98,uTime));
      if(vAlive<.005){gl_Position=vec4(0.0,0.0,2.0,1.0);return;}
      vAlong=u;vLink=position.xy*vec2(.29,.41);
      vec3 span=aEnd-aStart.xyz;
      vec3 center,up;float stretch;
      if(abs(uChainTension)<.00001){
        center=aStart.xyz+span*u;up=normalize(span);stretch=1.0;
      }else{
        center=pathCurved(u);
        float u1=min(1.0,u+.002),u0=max(0.0,u-.002);
        vec3 delta=pathCurved(u1)-pathCurved(u0);
        up=normalize(delta);stretch=length(delta)/((u1-u0)*length(span));
      }
      float hitTime=aShock.y+abs(aBreak.x-aShock.x)/aShock.z*DC_breakTravel;vFlight=uTime-hitTime;
      vec3 p=center;vec3 upDir=up;float fragmentScale=1.0;
      if(vFlight>0.0){
        float flight=vFlight,seed=hash21(vec2(aBreak.y*17.1+aBreak.z*31.7,aBreak.y+.37));
        float spin=flight*(4.0+seed*5.0);
        fragmentScale=mix(1.0,aBreak.w*DC_fragmentScale,smoothstep(0.0,.08,flight));
        vec3 chunk=abs(uChainTension)<.00001?aStart.xyz+span*aBreak.x:pathCurved(aBreak.x);
        vec3 radial=chunk-vec3(0.0,DC_centerY,0.0);
        vec3 axis=normalize(vec3(cos(seed*TAU),.35,sin(seed*TAU)));
        p=chunk+spinFragment((center-chunk)*fragmentScale,axis,spin)+normalize(radial)*((DC_fragmentImpulse+seed*DC_fragmentSpread)/sqrt(aBreak.w))*(1.0-exp(-flight*2.2))/2.2+vec3(0.0,-1.4*flight*flight,0.0);
        upDir=spinFragment(up,axis,spin);
      }
      vec4 mv=modelViewMatrix*vec4(p*uSize,1.0);vec3 direction=(modelViewMatrix*vec4(upDir,0.0)).xyz;
      float perspective=1.0-step(.5,projectionMatrix[3][3]);vec2 projected=direction.xy-mv.xy*(direction.z/mv.z)*perspective;
      vec2 heading=normalize(projected+vec2(.000001,0.0)),across=vec2(heading.y,-heading.x);
      float foreshorten=clamp(length(projected)/max(length(direction),.000001),.22,1.0),narrow=mix(1.0,.58,mod(aLink.y,2.0));
      float scale=uSize*length(modelViewMatrix[0].xyz)*aLink.z*fragmentScale*grow;
      mv.xy+=(across*vLink.x*narrow+heading*vLink.y*stretch*foreshorten)*scale;
      gl_Position=projectionMatrix*mv;
    }`,e===1,{uHalo:{value:e}});n.side=t.FrontSide,e||(n.transparent=!1,n.depthWrite=!0),I(rt,n,e?`darkchain-chain-glow`:`darkchain-chain-body`,e?3:0,l.chainStart,5)}let B=new Float32Array(A.length*2*4),V=new Float32Array(A.length*2);A.forEach((e,t)=>{B.set([...e.start,0],t*8),B.set([...e.end,1],t*8+4),V[t*2]=y(e,e.fragments[0].center),V[t*2+1]=y(e,e.fragments.at(-1).center)}),I(k(new t.PlaneGeometry(1,1),{aAnchor:[B,4],aRelease:[V,1]},A.length*2),P(`varying vec2 vUv;varying float vSealLife;void main(){vec2 p=(vUv-.5)*2.0;float r=length(p);if(r>1.0)discard;float a=atan(p.y,p.x),ring=exp(-pow((r-.62)*18.0,2.0)),rays=pow(.5+.5*cos(a*6.0),12.0)*exp(-pow((r-.76)*10.0,2.0));float alpha=(ring*.7+rays*.4+exp(-r*r*9.0)*.25)*vSealLife;if(alpha<.003)discard;gl_FragColor=vec4(mix(uColor,vec3(.8,.62,1.0),ring*.25),alpha);${O}}`,`attribute vec4 aAnchor;attribute float aRelease;varying vec2 vUv;varying float vSealLife;void main(){float arrival=mix(DC_chainStart,DC_chainEnd-.02,aAnchor.w);vSealLife=smoothstep(arrival,arrival+.12,uTime)*(1.0-smoothstep(aRelease,aRelease+.08,uTime))*(.55+step(aRelease,uTime)*.45);if(vSealLife<.003){gl_Position=vec4(0.0,0.0,2.0,1.0);return;}vUv=uv;vec3 p=aAnchor.xyz+vec3(position.x*.4,.007,position.y*.4);gl_Position=projectionMatrix*modelViewMatrix*vec4(p*uSize,1.0);}`),`darkchain-root-seals`,3,l.chainStart,l.burst+l.blastExpand+l.breakTravel+.08);let at=new t.SphereGeometry(1,40,24),H=P(`varying vec3 vLocal,vNormal,vView;
    void main(){if(uOrbAlive<.003||(uOrbAlive<.999&&ign(gl_FragCoord.xy)>uOrbAlive))discard;
      vec3 p=normalize(vLocal);float energyTime=max(0.0,uTime-DC_orbStart),turn=-energyTime*.90;
      float ct=cos(turn),st=sin(turn);p.xz=vec2(ct*p.x+st*p.z,-st*p.x+ct*p.z);
      float tilt=sin(energyTime*1.4)*.28,cl=cos(tilt),sl=sin(tilt);p.yz=vec2(cl*p.y+sl*p.z,-sl*p.y+cl*p.z);
      vec3 churn=vec3(sin(p.y*3.1+energyTime*2.1),sin(p.z*2.7-energyTime*1.7),cos(p.x*3.4+energyTime*1.9))*.24;
      float field=noise3(p*2.35+churn+vec3(.4+energyTime*.16,energyTime*.32,1.7-energyTime*.21)),fine=noise3(p*4.3-churn*.7+vec3(6.2,1.3+energyTime*.23,-energyTime*.28));
      field+=(fine-.5)*.07;float aa=max(fwidth(field),.0015),boundary=abs(field-.515);
      float membrane=smoothstep(.36,.405,field)*(1.0-smoothstep(.505,.52,field));
      float edge=1.0-smoothstep(.003,.009+aa,boundary);
      float diffusion=exp(-boundary*38.0),pulse=.72+uBeat*.38;
      float hue=smoothstep(-.7,.7,p.x*.7+p.y*.4+sin(uFlow*.3)*.25);
      vec3 violet=uColor,crimson=vec3(1.0,.002,.035),energy=mix(crimson,violet,hue);
      vec3 color=vec3(.0008,.0003,.002)+uColor*.006;
      color+=energy*(membrane*.19+diffusion*.34)*pulse;
      color+=energy*1.35*edge*(1.05+uBeat*.55);
      float folded=dot(p,vec3(.7,.45,.4))+.21*abs(p.y*3.0-.4)-.19*abs(p.z*4.0+.7)-.12;
      float fissure=(1.0-smoothstep(.002,.006+fwidth(folded),abs(folded)))*smoothstep(.56,.68,fine);
      color+=mix(energy,vec3(1.0,.30,.38),.15)*fissure*(.10+uBeat*.4)*min(uDetail,1.25);
      vec3 surface=normalize(vLocal);float facing=abs(dot(normalize(vNormal),normalize(vView)));
      float outlineWave=sin(dot(surface,vec3(5.0,7.0,-4.0))-energyTime*6.0)+.35*sin(dot(surface,vec3(-8.0,3.0,6.0))+energyTime*9.0);
      float width=clamp(.52+outlineWave*.475,.20,.78),band=1.0-smoothstep(width-.09,width+.035,facing);
      color=mix(color,vec3(.00010,.00006,.00016),band);
      gl_FragColor=vec4(color,1.0);${O}}`,`varying vec3 vLocal,vNormal,vView;void main(){vLocal=position;float warp=1.0+DC_orbWarp*sin(position.y*7.0+uFlow*2.0)*sin(position.x*5.0-position.z*4.0);vec3 p=position*uOrbRadius*warp+vec3(0.0,DC_centerY,0.0);vec4 mv=modelViewMatrix*vec4(p*uSize,1.0);vNormal=normalize(normalMatrix*normal);vView=-mv.xyz;gl_Position=projectionMatrix*mv;}`,!1);H.side=t.FrontSide,H.transparent=!1,H.depthWrite=!0,I(at,H,`darkchain-orb-body`,0,l.orbStart,l.burst);let ot=P(`varying vec2 vHalo;void main(){float r=length(vHalo)*1.45;
      if(uTime>=DC_burst){float age=uTime-DC_burst,fade=1.0-smoothstep(.008,DC_coreFlashLife,age),light=exp(-r*r*5.5)*(1.0-smoothstep(.65,1.2,r));if(light*fade<.003)discard;vec3 corona=mix(vec3(.8,.001,.06),uColor,smoothstep(.12,.85,r));vec3 hot=mix(corona,vec3(1.0,.42,.68),1.0-smoothstep(.08,.36,r));gl_FragColor=vec4(hot*8.0,light*fade*.95);${O} return;}if(uOrbAlive<.003||r>1.45)discard;float glow=exp(-pow((r-.98)/.20,2.0))*(1.0-smoothstep(1.18,1.45,r));float alpha=glow*(.52+uBeat*.18)*uOrbAlive*(.8+.2*min(uDetail,1.5));if(alpha<.003)discard;gl_FragColor=vec4(uColor,alpha);${O}}`,`varying vec2 vHalo;void main(){vHalo=uv*2.0-1.0;vec4 center=modelViewMatrix*vec4(vec3(0.0,DC_centerY,0.0)*uSize,1.0);center.xy+=position.xy*(uTime>=DC_burst?DC_releaseRadius:uOrbRadius)*2.9*uSize*length(modelViewMatrix[0].xyz);gl_Position=projectionMatrix*center;}`,!0);ot.side=t.FrontSide,I(new t.PlaneGeometry(1,1),ot,`darkchain-orb-halo`,2,l.orbStart,l.burst+l.coreFlashLife);let st=new Float32Array(24),U=new Float32Array(24),W={};for(let e=0;e<6;e++)for(let t=0;t<2;t++)st.set([e,t],(e*2+t)*2);I(k(new t.PlaneGeometry(1,1,12,1),{aArc:[st,2]},12),P(`varying vec2 vUv;varying float vAlpha,vFlash,vFork;
    void main(){float q=abs(vUv.y*2.0-1.0),tip=smoothstep(0.0,.06,vUv.x)*(1.0-smoothstep(.83,1.0,vUv.x));
      float alpha=(1.0-smoothstep(.42,1.0,q))*tip*vAlpha*mix(1.0,.7,vFork);if(alpha<.003)discard;
      vec3 color=mix(uColor,vec3(.94,.83,1.0),(.46+vFlash*.4)*(1.0-smoothstep(.12,.65,q)));
      gl_FragColor=vec4(color*(1.0+vFlash*.35),alpha);${O}}`,`attribute vec2 aArc;uniform vec4 uArcs[6];uniform float uArcSeed;varying vec2 vUv;varying float vAlpha,vFlash,vFork;
    vec3 arcPoint(float u,float event,float fork){
      float seed=uArcSeed+aArc.x*19.0+event*13.0,longitude=aArc.x*TAU/6.0+hash21(vec2(seed,1.0))*.75,latitude=(hash21(vec2(seed,2.0))-.5)*1.65;
      float cl=cos(latitude);vec3 axis=vec3(cos(longitude)*cl,sin(latitude),sin(longitude)*cl),side=normalize(cross(axis,vec3(0.0,1.0,0.0))),up=cross(side,axis);
      float tilt=hash21(vec2(seed,3.0))*TAU;vec3 along=side*cos(tilt)+up*sin(tilt),across=cross(along,axis);
      float v=mix(u,.5+u*.36,fork),k=v*12.0,index=floor(k),jitter=mix(hash21(vec2(seed,index)),hash21(vec2(seed,index+1.0)),fract(k))-.5;
      return normalize(axis+along*((v-.5)*1.40)+across*(jitter*.32*sin(v*3.14159265)+fork*u*.46));
    }
    void main(){vUv=uv;vec4 state=uArcs[int(aArc.x)];vAlpha=state.x;vFlash=state.z;vFork=aArc.y;
      if(vAlpha<.001){gl_Position=vec4(0.0,0.0,2.0,1.0);return;}
      float b=max(0.0,uTime-DC_burst),radius=uOrbRadius*(1.035+smoothstep(0.0,.16,b)*.58);
      vec3 center=vec3(0.0,DC_centerY,0.0);
      vec3 p0=arcPoint(uv.x,state.y,aArc.y)*radius+center;
      float du=uv.x<.99?.006:-.006;
      vec3 p1=arcPoint(uv.x+du,state.y,aArc.y)*radius+center;
      vec4 mv=modelViewMatrix*vec4(p0*uSize,1.0),mv1=modelViewMatrix*vec4(p1*uSize,1.0);
      vec2 tangent=normalize((mv1.xy-mv.xy)*sign(du)+vec2(.00001,0.0));float width=mix(.052,.024,aArc.y)*(.8+state.z*.7);
      mv.xy+=vec2(-tangent.y,tangent.x)*position.y*width*uSize*length(modelViewMatrix[0].xyz);gl_Position=projectionMatrix*mv;
    }`,!0,{uArcs:{value:U},uArcSeed:{value:(r>>>0)%4093}}),`darkchain-orb-arcs`,4,l.orbStart,l.burst+l.arcLife);let ct=new Float32Array(l.fieldArcs*4),G=new Float32Array(l.fieldArcs*4),K={};for(let e=0;e<l.fieldArcs;e++)for(let t=0;t<2;t++)ct.set([e,t],(e*2+t)*2);I(k(new t.PlaneGeometry(1,1,20,1),{aField:[ct,2]},l.fieldArcs*2),P(`varying vec2 vUv;varying float vAlpha,vFieldRed;
    void main(){float q=abs(vUv.y*2.0-1.0),tip=mix(.7,1.0,smoothstep(0.0,.08,vUv.x)*(1.0-smoothstep(.92,1.0,vUv.x)));
      float core=1.0-smoothstep(.28,.36,q),edge=exp(-pow((q-.43)*15.0,2.0)),corona=exp(-q*q*3.5);
      float alpha=max(core,max(edge,corona*.55))*vAlpha*tip;if(alpha<.005)discard;
      vec3 coronaColor=mix(mix(uColor,vec3(.67,.12,1.0),.25),vec3(.35,.0007,.01225),vFieldRed);
      vec3 color=mix(coronaColor*(.45+edge*.95),vec3(.0002,.0001,.0004),core);
      gl_FragColor=vec4(color,alpha);${O}}`,`attribute vec2 aField;uniform vec4 uField[36];uniform float uFieldSeed;varying vec2 vUv;varying float vAlpha,vFieldRed;
    vec3 fieldPoint(float u,float event,float fork){
      float seed=uFieldSeed+aField.x*31.7+event*17.3;
      if(uTime>=DC_burst){
        float latitude=1.0-2.0*(aField.x+.5)/DC_fieldArcs,longitude=aField.x*2.39996323;
        float rLat=sqrt(max(0.0,1.0-latitude*latitude));
        vec3 direction=vec3(cos(longitude)*rLat,latitude,sin(longitude)*rLat);
        vec3 side=normalize(cross(direction,vec3(0.0,1.0,0.0))),up=cross(side,direction);
        float v=mix(u,.38+u*.52,fork),k=v*6.0,j=floor(k),age=max(0.0,uTime-DC_burst);
        float jitter=mix(hash21(vec2(seed,j)),hash21(vec2(seed,j+1.0)),fract(k))-.5;
        float distance=3.1+hash21(vec2(aField.x,uFieldSeed))*2.05,reach=mix(1.6,distance,1.0-pow(1.0-clamp(age/.10,0.0,1.0),3.0));
        float tilt=hash21(vec2(seed,8.0))*TAU;vec3 along=normalize(side*cos(tilt)+up*sin(tilt)+direction*.25),across=cross(direction,along);
        float span=.48+hash21(vec2(seed,9.0))*.62;
        return vec3(0.0,DC_centerY,0.0)+direction*reach+along*((v-.5)*span)+across*(jitter*.24+fork*u*.22);
      }
      float angle=(aField.x+.5)*TAU/DC_fieldArcs+(hash21(vec2(seed,1.0))-.5)*.36;
      float v=mix(u,.35+u*.38,fork),k=v*20.0,j=floor(k);
      float jag=mix(hash21(vec2(seed,j)),hash21(vec2(seed,j+1.0)),fract(k))-.5;
      float bend=sin(v*3.14159265),r=DC_lowerRadius*mix(sqrt(.015+hash21(vec2(seed,2.0))*.88),sqrt(.015+hash21(vec2(seed,3.0))*.88),v);
      angle+=v*(hash21(vec2(seed,4.0))-.5)*1.1+jag*.38*bend+fork*u*.38;
      return vec3(cos(angle)*r,DC_baseY+v*DC_height,sin(angle)*r);
    }
    void main(){vUv=uv;vec4 state=uField[int(aField.x)];vAlpha=state.x;vFieldRed=step(DC_burst,uTime)*step(.5,hash21(vec2(aField.x,uFieldSeed+47.0)));
      if(vAlpha<.001){gl_Position=vec4(0.0,0.0,2.0,1.0);return;}
      vec4 mv=modelViewMatrix*vec4(fieldPoint(uv.x,state.y,aField.y)*uSize,1.0);
      float du=uv.x<.996?.004:-.004;
      vec4 other=modelViewMatrix*vec4(fieldPoint(uv.x+du,state.y,aField.y)*uSize,1.0);
      vec3 velocity=(other.xyz-mv.xyz)*sign(du);
      float perspective=1.0-step(.5,projectionMatrix[3][3]);vec2 tangent=normalize(velocity.xy-mv.xy*(velocity.z/mv.z)*perspective+vec2(.00001,0.0));
      float width=mix(.11,.055,aField.y)*(.85+hash21(vec2(aField.x,state.y))*.35)*(1.0+step(DC_burst,uTime)*.25);
      mv.xy+=vec2(-tangent.y,tangent.x)*position.y*width*uSize*length(modelViewMatrix[0].xyz);gl_Position=projectionMatrix*mv;
    }`,!1,{uField:{value:G},uFieldSeed:{value:(r>>>0)%4093}}),`darkchain-field-lightning`,4,.65,l.burst+l.fieldLife);function q(e,t){let n=[],i=(r>>>0^t)>>>0,a=()=>(i=Math.imul(i,1664525)+0x3c6ef35f>>>0)/4294967296;for(let t=0;t<e;t++)n.push([(t+a()*.65)/e,a(),a(),a()]);return n}let lt=q(l.auraCount,3742535),ut=q(l.inkCount,8004561),J=l.auraCount+l.inkCount,dt=new Float32Array(J*4),en=new Float32Array(J*4);for(let e=0;e<l.auraCount;e++){let t=lt[e];dt.set(t,e*4),en.set([.32,l.auraTrail,.065+t[3]*.025,0],e*4)}for(let e=0;e<l.inkCount;e++){let t=ut[e],n=l.auraCount+e;dt.set(t,n*4),en.set([.65,l.inkTrail,.08+t[3]*.03,1],n*4)}let tn=k(new t.PlaneGeometry(1,1,18,1),{aAura:[dt,4],aRibbon:[en,4]},J);tn.userData.auraSeeds=lt,tn.userData.streamSeeds=ut,I(tn,P(`varying vec2 vUv,vCoreOffset;varying float vSeed,vKind,vLife;
    void main(){
      float u=vUv.x,q=vUv.y*2.0-1.0,travel=uTime*mix(.6,.9,vKind);
      float grain=noise21(vec2(u*17.0-travel,vSeed*27.0));
      float profile=pow(max(1e-4,sin(u*3.14159265)),.82)*(.84-u*.18);
      float edge=profile*(.91+grain*.07),aa=max(fwidth(q)*1.2,.012);
      float body=1.0-smoothstep(edge-aa,edge+aa,abs(q));
      if(body<.003)discard;
      float hairs=noise21(vec2(u*2.0-travel*.15,q*31.0+vSeed*39.0));
      float dry=smoothstep(.42,.72,hairs)*smoothstep(.04,.28,u)*smoothstep(.02,.20,abs(q));
      body*=1.0-dry*.08*min(uDetail,1.0);
      float gap=vKind<.5?smoothstep(.85,1.10,length(vCoreOffset)):smoothstep(.82,1.02,length(vCoreOffset));
      float alpha=body*vLife*gap*.98;if(alpha<.003)discard;
      float rim=(1.0-smoothstep(.012,.065,abs(q-edge*.88)))*smoothstep(.36,.68,grain);
      float b=max(0.0,uTime-DC_burst);
      float flash=step(DC_burst,uTime)*(1.0-smoothstep(mix(.008,.01,vKind),mix(.065,.07,vKind),b));
      vec3 tint=mix(vec3(1.0,.003,.012),uColor,smoothstep(.25,.75,fract(vSeed*3.17)));
      float pigment=smoothstep(.16,.48,vSeed)*smoothstep(.06,.78,u);
      vec3 ink=mix(vec3(.00015,.0001,.0003),tint*.045,pigment);
      float edgeBoost=vKind<.5?(.035+flash*.10):(.04+u*u*u*.06+flash*.12);
      vec3 edgeCol=tint*rim*edgeBoost*min(uDetail,1.5);
      gl_FragColor=vec4(ink+edgeCol,alpha);${O}}`,`attribute vec4 aAura,aRibbon;varying vec2 vUv,vCoreOffset;varying float vSeed,vKind,vLife;
    float inkProgress(float time,float start){float q=(min(time,DC_burst)-start)/(DC_burst-start);return DC_inkPullLead*q+(1.0-DC_inkPullLead)*pow(max(0.0,q),2.0);}
    float inkTime(float progress,float start){float a=1.0-DC_inkPullLead,q=progress<0.0?progress/DC_inkPullLead:(-DC_inkPullLead+sqrt(DC_inkPullLead*DC_inkPullLead+4.0*a*progress))/(2.0*a);return start+q*(DC_burst-start);}
    vec3 inkPoint(float sampleTime,vec4 seed,float start){
      float q=clamp((sampleTime-start)/(DC_burst-start),0.0,1.0),pull=clamp(inkProgress(sampleTime,start),0.0,1.0);
      float budget=mix(DC_inkTurnsMin,DC_inkTurnsMax,seed.z),turns=DC_inkLead*q+(budget-DC_inkLead)*q*q,angle=seed.x*TAU+TAU*turns;
      float r=mix(mix(DC_inkMinRadius,DC_inkRadius,seed.w),DC_inkCoreRadius,pull);
      float baseLatitude=(seed.y*2.0-1.0)*.96,tilt=.2+seed.w*.25;
      float latitude=baseLatitude*cos(tilt)+sqrt(1.0-baseLatitude*baseLatitude)*sin(tilt)*sin(angle+seed.z*TAU);
      float side=sqrt(max(0.0,1.0-latitude*latitude));
      vec3 direction=vec3(cos(angle)*side,latitude,sin(angle)*side);
      vec3 center=vec3(0.0,DC_centerY,0.0),p=center+direction*r;
      return p+direction*(1.0-exp(-max(0.0,sampleTime-DC_burst)*18.0))*.85;
    }
    void main(){
      float start=aRibbon.x,span=aRibbon.y,width=aRibbon.z,kind=aRibbon.w,b=max(0.0,uTime-DC_burst);
      float life=kind<.5
        ?smoothstep(.32,.65,uTime)*(1.0-smoothstep(.04,.24,b))*(.60+.40*charge())
        :smoothstep(.65,1.15,uTime)*(1.0-smoothstep(.025,.16,b))*(.60+.40*charge());
      vLife=life;
      if(life<.003){gl_Position=vec4(0.0,0.0,2.0,1.0);return;}
      vUv=uv;vSeed=aAura.z;vKind=kind;
      float turnBudget=mix(DC_inkTurnsMin,DC_inkTurnsMax,aAura.z);
      float headQ=clamp((uTime-start)/(DC_burst-start),0.0,1.0),headTurn=DC_inkLead*headQ+(turnBudget-DC_inkLead)*headQ*headQ;
      float tailTurn=max(0.0,headTurn-.30),a=turnBudget-DC_inkLead;
      float tailQ=(-DC_inkLead+sqrt(DC_inkLead*DC_inkLead+4.0*a*tailTurn))/(2.0*a);
      float headProgress=inkProgress(uTime,start),minimumProgress=DC_inkPullLead*tailQ+(1.0-DC_inkPullLead)*tailQ*tailQ;
      float tailProgress=max(minimumProgress,headProgress-span*.75*min(1.0,.85/turnBudget));
      float progress=mix(tailProgress,headProgress,uv.x);
      float sampleTime=inkTime(progress,start)+b;
      vec4 mv=modelViewMatrix*vec4(inkPoint(sampleTime,aAura,start)*uSize,1.0);
      vec4 next=modelViewMatrix*vec4(inkPoint(sampleTime+.004,aAura,start)*uSize,1.0);
      float perspective=1.0-step(.5,projectionMatrix[3][3]);
      vec3 velocity=next.xyz-mv.xyz;vec2 tangent=normalize(velocity.xy-mv.xy*(velocity.z/mv.z)*perspective+vec2(.00001,0.0));
      float scale=uSize*length(modelViewMatrix[0].xyz);
      mv.xy+=vec2(-tangent.y,tangent.x)*position.y*width*scale;
      vec4 core=modelViewMatrix*vec4(0.0,DC_centerY*uSize,0.0,1.0);
      vCoreOffset=(mv.xy-core.xy*(mv.z/core.z))/(mix(.3,1.45,charge())*scale);
      gl_Position=projectionMatrix*mv;
    }`,!1),`darkchain-black-aura`,2,.32,l.burst+.24);let nn=`uniform float uShardMode;varying vec2 vUv;varying float vAlpha,vSeed,vHot;
    void main(){vec2 p=(vUv*2.0-1.0)*mix(2.2,1.0,uShardMode);float shape=abs(p.x)+abs(p.y);
      float maxShape=mix(2.15,1.9,uShardMode);if(shape>maxShape)discard;
      float core=1.0-smoothstep(mix(.82,.68,uShardMode),mix(1.0,.76,uShardMode),shape);
      float halo=exp(-shape*shape*mix(.52,2.1,uShardMode))*(1.0-smoothstep(mix(1.65,1.55,uShardMode),maxShape,shape));
      float alpha=max(core,halo*mix(.98,.90,uShardMode))*vAlpha;if(alpha<.003)discard;
      vec3 corona=mix(uColor,vec3(1.0,.002,.035),step(mix(.65,.5,uShardMode),vSeed));
      vec3 color=mix(corona*(mix(1.65,1.35,uShardMode)+vHot*mix(.45,.30,uShardMode)),vec3(.00010,.00006,.00016),core);gl_FragColor=vec4(color,alpha);${O}}`,rn=ie(new t.PlaneGeometry(1,1),Math.round(o*2/3),2/3,P(nn,`attribute vec4 seed;varying vec2 vUv;varying float vAlpha,vSeed,vHot;
    void main(){float q=fract(max(0.0,uTime-DC_orbStart)*.55+charge()*charge()*.35+seed.x);
      vAlpha=smoothstep(DC_orbStart,1.4,uTime)*smoothstep(0.0,.12,q)*(1.0-smoothstep(.88,1.0,q))*.8;
      if(vAlpha<.003){gl_Position=vec4(0.0,0.0,2.0,1.0);return;}
      vUv=uv;vSeed=seed.z;float a=seed.y*TAU+(1.0-q)*2.4,r=mix(3.5,.08,pow(max(q,1e-4),.8));
      vec3 p=vec3(cos(a)*r,DC_centerY+(seed.w-.5)*3.7*(1.0-q),sin(a)*r);vHot=(.2+charge()*.5)*q*q*q;
      vec4 mv=modelViewMatrix*vec4(p*uSize,1.0);float size=(.035+seed.z*.065)*2.2;float dr=-3.42*.8*pow(max(q,.001),-.2);
      vec3 velocity=vec3(cos(a)*dr+sin(a)*r*2.4,-(seed.w-.5)*3.7,sin(a)*dr-cos(a)*r*2.4);
      vec3 viewVelocity=(modelViewMatrix*vec4(velocity*uSize,0.0)).xyz;float perspective=1.0-step(.5,projectionMatrix[3][3]);
      vec2 heading=normalize(viewVelocity.xy-mv.xy*(viewVelocity.z/mv.z)*perspective+vec2(.00001,0.0)),side=vec2(-heading.y,heading.x);
      mv.xy+=(side*position.x*.6+heading*position.y*1.6)*size*uSize*length(modelViewMatrix[0].xyz);gl_Position=projectionMatrix*mv;}`,!1,{uShardMode:{value:0}}),5);rn.name=`darkchain-inward-particles`,E.push({object:rn,start:l.orbStart,end:l.burst});let an=ie(new t.PlaneGeometry(1,1),Math.round(o/3),1/3,P(nn,`attribute vec4 seed;varying vec2 vUv;varying float vAlpha,vSeed,vHot;
    void main(){float b=max(0.0,uTime-DC_burst);vAlpha=smoothstep(0.0,.035,b)*(1.0-smoothstep(.35,1.15,b));
      if(vAlpha<.003){gl_Position=vec4(0.0,0.0,2.0,1.0);return;}
      vUv=uv;vSeed=seed.z;float radius=DC_releaseRadius+(2.6+seed.x*.4)*(1.0-exp(-b*3.2));
      vec3 direction=normalize(vec3(cos(seed.y*TAU),seed.w*1.7-.85,sin(seed.y*TAU)));vec3 p=vec3(0.0,DC_centerY,0.0)+direction*radius;p.y-=b*b*.45;
      vHot=(1.0-smoothstep(.05,.65,b))*.85;vec4 mv=modelViewMatrix*vec4(p*uSize,1.0);
      vec3 velocity=direction*(2.6+seed.x*.4)*3.2*exp(-b*3.2)+vec3(0.0,-b*.9,0.0);
      vec3 viewVelocity=(modelViewMatrix*vec4(velocity*uSize,0.0)).xyz;float perspective=1.0-step(.5,projectionMatrix[3][3]);
      vec2 heading=normalize(viewVelocity.xy-mv.xy*(viewVelocity.z/mv.z)*perspective+vec2(.00001,0.0)),side=vec2(-heading.y,heading.x);
      mv.xy+=(side*position.x*.7+heading*position.y*1.8*(.9+.3*seed.x))*(.06+seed.z*.15)*uSize*length(modelViewMatrix[0].xyz);gl_Position=projectionMatrix*mv;}`,!1,{uShardMode:{value:1}}),5);an.name=`darkchain-debris`,E.push({object:an,start:l.burst,end:5});let on=new t.PlaneGeometry(1,1,1,10),sn=new Float32Array(l.blastPieces*4),cn=new Float32Array(l.blastPieces*4),ln=new Float32Array(l.blastPieces);for(let e=0;e<l.blastPieces;e++){let t=e*17%29/29,n=1-2*(e+.5)/l.blastPieces,i=e*2.399963229728653+r*.001,a=Math.sqrt(1-n*n);sn.set([Math.cos(i)*a,n,Math.sin(i)*a,t],e*4);let o=e%28%5==0;ln[e]=o?1:.35+t*.15,cn.set([(o?3.4+t*.3:2+t*.7)*.2,(o?.38+t*.06:.12+t*.06)*.25,e*1.73,(e%2?1:-1)*(.8+t)],e*4)}let un=k(on,{aBurst:[sn,4],aShape:[cn,4],aStrength:[ln,1]},l.blastPieces),dn=F(`varying vec2 vUv;varying float vSeed,vStrength;
    void main(){float t=uTime-DC_burst,u=vUv.y,q=(vUv.x-.5)*2.0,flash=1.0-smoothstep(.006,.035,t),life=uJetFade;
      float flow=mist(vec2(u*13.0-t*30.0,vSeed*19.0)),edgeLimit=.78+flow*.20;
      float coverage=1.0-smoothstep(edgeLimit-.15,edgeLimit,abs(q));
      float slit=(1.0-smoothstep(.025,.10,abs(q+.24)))*smoothstep(.48,.76,flow)*smoothstep(.025,.08,t);
      float inkAlpha=coverage*(1.0-slit*.82)*life*smoothstep(0.0,.055,u)*vStrength;if(inkAlpha<.003)discard;
      float fray=exp(-pow((q-edgeLimit+.075)*25.0,2.0))*smoothstep(.38,.67,flow);
      float thread=(1.0-smoothstep(.025,.09,abs(q+sin(u*7.0-t*40.0+vSeed*6.0)*.34)))*flow;
      float glowAlpha=inkAlpha*(fray*.30+thread*.07*min(uDetail,1.5)+flash*.72*smoothstep(.25,.80,u));
      vec3 ink=vec3(.0003,.0001,.0007)+uColor*(.001+flow*.002);
      vec3 edgeColor=mix(uColor,vec3(.75,.001,.045),step(.78,vSeed)*.8);
      vec3 glow=mix(edgeColor,vec3(.94,.80,1.0),flash*.75);
      gl_FragColor=vec4(ink,1.0);${O}vec3 inkOut=gl_FragColor.rgb;
      gl_FragColor=vec4(glow,1.0);${O}vec3 glowOut=gl_FragColor.rgb;
      gl_FragColor=vec4(inkOut*inkAlpha+glowOut*glowAlpha,inkAlpha);
    }`,`attribute vec4 aBurst,aShape;attribute float aStrength;varying vec2 vUv;varying float vSeed,vStrength;
    void main(){if(uJetFade<.003){gl_Position=vec4(0.0,0.0,2.0,1.0);return;}
      float t=max(0.0,uTime-DC_burst),u=uv.y;vUv=uv;vSeed=aBurst.w;vStrength=aStrength;
      float shrink=.45+.55*uJetFade,stretch=1.0+.16*smoothstep(0.0,.035,t);
      float head=uBlastRadius*mix(.84,1.0,aBurst.w)+uJetTravel;
      float jetLength=min(aShape.x*stretch,head-.12)*shrink;
      vec3 axis=aBurst.xyz,side=normalize(cross(axis,abs(axis.y)>.9?vec3(1.0,0.0,0.0):vec3(0.0,1.0,0.0))),up=cross(side,axis);
      float bend=sin(u*3.14159265),wave=u*8.0-t*38.0+aShape.z;
      vec3 p=axis*(head-(1.0-u)*jetLength)+side*sin(wave)*bend*(.045+aBurst.w*.045)*shrink+up*sin(wave*.67+aShape.w)*bend*.035*shrink+vec3(0.0,DC_centerY,0.0);
      vec4 mv=modelViewMatrix*vec4(p*uSize,1.0);vec2 direction=(modelViewMatrix*vec4(axis,0.0)).xy,screenSide=normalize(vec2(-direction.y,direction.x)+vec2(.00001,0.0));
      float profile=pow(max(1e-4,sin(u*3.14159265)),.65)*(1.0-u*.72);
      mv.xy+=screenSide*position.x*aShape.y*profile*shrink*uSize*length(modelViewMatrix[0].xyz);gl_Position=projectionMatrix*mv;}
  `);dn.side=t.DoubleSide,I(un,dn,`darkchain-blast`,4,l.burst,l.burst+l.blastLife);let er=new Float32Array(16),tr=new Float32Array(16),nr=[[.42,.15,-.55],[-.72,1.82,.32],[1.14,3.75,-.28],[-.24,5.16,1.03]];for(let e=0;e<4;e++){er.set([e%2?.12:-.15,t.MathUtils.degToRad([128,106,140,116][e]),t.MathUtils.degToRad([30,23,35,26][e]),e*.006],e*4);let n=new t.Quaternion().setFromEuler(new t.Euler(...nr[e]));tr.set([n.x,n.y,n.z,n.w],e*4)}I(k(new t.PlaneGeometry(1,1,24,6),{aPressureShape:[er,4],aPressureRotation:[tr,4]},4),F(`varying vec2 vPressureUV;varying vec3 vPressureLocal;varying float vPressureAge;
    void main(){float globalAge=uTime-DC_burst,t=vPressureAge;if(t<0.0||globalAge>=DC_pressureLife)discard;
      float u=vPressureUV.x,v=vPressureUV.y;
      vec3 flow=vPressureLocal*exp(-t*1.3);
      float coarse=noise3(flow*1.05),grain=noise3(flow*3.1);
      float erosion=smoothstep(.30,DC_pressureLife,globalAge);
      float holes=smoothstep(.31+erosion*.48,.53+erosion*.43,coarse*.8+grain*.2);
      if(holes<.003)discard;
      float sideGrain=noise3(vec3(u*7.0,v*.8-t*3.0,2.7));
      float sideCut=.08+(1.0-v)*.10+(grain-.5)*.12;
      float ends=smoothstep(sideCut,sideCut+.13,u)*(1.0-smoothstep(1.0-sideCut-.16,1.0-sideCut,u));
      ends*=smoothstep(.24,.55,sideGrain)*(1.0-smoothstep(.90+(grain-.5)*.10,1.0,v));
      if(ends<.003)discard;
      float fade=pow(max(1e-4,1.0-smoothstep(.18,DC_pressureLife,globalAge)),1.15);
      float commonMask=ends*holes*fade;
      float surface=smoothstep(0.0,.16,v)*(1.0-smoothstep(.84,1.0,v));
      float bodyAlpha=surface*.88*commonMask;
      float rim=.88+(grain-.5)*.10,crest=exp(-pow((v-rim)/.065,2.0));
      float glowAlpha=crest*.35*commonMask*smoothstep(.65,.78,v)*(1.0-smoothstep(.92,1.0,v));
      if(bodyAlpha<.003&&glowAlpha<.003)discard;
      vec3 bodyCol=vec3(.00018,.00008,.00024);
      vec3 energy=mix(uColor,vec3(.95,.002,.055),smoothstep(.25,.75,coarse));
      energy=pow(max(energy/max(max(energy.r,energy.g),max(energy.b,.001)),vec3(1e-4)),vec3(1.3))*2.25;
      gl_FragColor=vec4(bodyCol,1.0);${O}vec3 bodyOut=gl_FragColor.rgb;
      gl_FragColor=vec4(energy,1.0);${O}vec3 glowOut=gl_FragColor.rgb;
      gl_FragColor=vec4(bodyOut*bodyAlpha+glowOut*glowAlpha,bodyAlpha);
    }`,`attribute vec4 aPressureShape,aPressureRotation;
    varying vec2 vPressureUV;varying vec3 vPressureLocal;varying float vPressureAge;
    float pressureRadius(float t){
      if(t<.08){float q=clamp(t/.08,0.0,1.0);return mix(DC_coreReleaseRadius,4.2,1.0-pow(1.0-q,3.0));}
      float q=clamp((t-.08)/(DC_pressureLife-.08),0.0,1.0);return 4.2+.4*(1.0-(1.0-q)*(1.0-q));
    }
    vec3 pressureRotate(vec3 p,vec4 q){return p+2.0*cross(q.xyz,cross(q.xyz,p)+q.w*p);}
    void main(){float globalAge=uTime-DC_burst,age=max(0.0,globalAge-aPressureShape.w);
      if(globalAge<aPressureShape.w||globalAge>=DC_pressureLife){gl_Position=vec4(0.0,0.0,2.0,1.0);return;}
      float radius=pressureRadius(age),catchup=smoothstep(.045,DC_pressureLife*.92,age);
      float inner=mix(DC_coreReleaseRadius*.28,radius-.10,catchup),u=uv.x,v=uv.y;
      float angle=(u-.5)*aPressureShape.y+aPressureShape.x;
      float latitude=(v-.5)*aPressureShape.z;
      float r=mix(inner,radius,v);
      vec3 direction=vec3(cos(angle)*cos(latitude),sin(latitude),sin(angle)*cos(latitude));
      vec3 local=pressureRotate(direction*r,aPressureRotation);
      vPressureUV=uv;vPressureLocal=local;vPressureAge=globalAge-aPressureShape.w;
      gl_Position=projectionMatrix*modelViewMatrix*vec4((local*1.12+vec3(0.0,DC_centerY,0.0))*uSize,1.0);}
  `),`darkchain-energy-surface`,5,l.burst,l.burst+l.pressureLife);let rr=new Float32Array(128),ir=new Float32Array(128);for(let e=0;e<32;e++){let t=(r+e*43)%127/127,n=1-2*(e+.5)/32,i=e*2.39996323+t*.24,a=Math.sqrt(1-n*n);rr.set([Math.cos(i)*a,n,Math.sin(i)*a,2.7+t*2],e*4),ir.set([t,e%5==0?.46:.1+t*.09,e%3*.004,e%5==0?1:.65],e*4)}I(k(new t.PlaneGeometry(1,1,12,1),{aEjectDirection:[rr,4],aEjectSeed:[ir,4]},32),P(`varying vec2 vEject;varying vec4 vEjectSeed;varying float vEjectAge;
    void main(){float age=(uTime-DC_burst)/DC_ejectionLife,t=vEjectAge;if(t<0.0||age>=1.0)discard;
      float u=vEject.x,v=(vEject.y-.5)*2.0;
      float grain=noise3(vec3(u*6.0-t*18.0,v*2.0,vEjectSeed.x*17.0));
      float width=.14+.12*grain;
      float filament=1.0-smoothstep(width*.3,width,abs(v));
      float glow=exp(-v*v*9.0)*.35+exp(-v*v*4.0)*.35*(1.0-smoothstep(.15,.65,u));
      float ends=smoothstep(0.0,.05,u)*(1.0-smoothstep(.80,1.0,u));
      float breaks=smoothstep(.13+smoothstep(.45,1.0,age)*.65,.36+smoothstep(.45,1.0,age)*.65,grain);
      float fade=(1.0-clamp(age,0.0,1.0));fade*=fade;
      float heat=1.0-smoothstep(.025,.095,age);
      vec3 energy=mix(uColor,vec3(1.0,.001,.055),vEjectSeed.x);
      vec3 color=mix(energy*2.4,vec3(1.0,.55,.76)*3.0,filament*heat*(1.0-u)*(1.0-u));
      float separate=smoothstep(.18,.45,age),tailOnly=1.0-smoothstep(.27,.42,u),sparkMix=separate*tailOnly,sparks=0.0;
      if(sparkMix>.001){
        for(int j=0;j<4;j++){
          float fj=float(j);
          float seed=hash21(vec2(vEjectSeed.x*53.0,fj+11.0));
          float scatter=hash21(vec2(vEjectSeed.x*71.0,fj+29.0));
          float sizeSeed=hash21(vec2(vEjectSeed.x*97.0,fj+47.0));
          float released=max(0.0,age-(.18+sizeSeed*.09));
          float drift=1.0-exp(-released*(3.0+scatter*3.0));
          float center=.045+seed*.19+drift*(scatter-.4)*.09;
          float lateral=(scatter*2.0-1.0)*.66*drift;
          float halfLength=mix(.038,.008+.017*sizeSeed,separate),halfWidth=.075+sizeSeed*.13;
          vec2 spark=vec2((u-center)/halfLength,(v-lateral)/halfWidth);
          float solid=1.0-smoothstep(.15,1.0,length(spark));
          float halo=exp(-dot(spark,spark)*.85)*.55;
          sparks+=(solid+halo)*(.65+sizeSeed*.55)*smoothstep(0.0,.055,released);
        }
      }
      float line=(filament+glow)*breaks;
      float alpha=mix(line,sparks,sparkMix)*ends*fade*vEjectSeed.w;
      if(alpha<.003)discard;gl_FragColor=vec4(color,alpha);${O}}
  `,`attribute vec4 aEjectDirection,aEjectSeed;
    varying vec2 vEject;varying vec4 vEjectSeed;varying float vEjectAge;
    void main(){float age=(uTime-DC_burst)/DC_ejectionLife-aEjectSeed.z,t=max(age,0.0),u=uv.x;
      if(age<0.0||age>=1.0){gl_Position=vec4(0.0,0.0,2.0,1.0);return;}
      float tip=1.0+aEjectDirection.w*(1.0-exp(-t*34.0));
      float root=tip*smoothstep(.15,1.0,t),r=mix(root,tip,u);
      vec3 local=aEjectDirection.xyz*r;
      vec4 mv=modelViewMatrix*vec4((local+vec3(0.0,DC_centerY,0.0))*uSize,1.0);
      vec3 velocity=mat3(modelViewMatrix)*aEjectDirection.xyz;
      float projectedLength=length(velocity.xy);
      vec2 across=projectedLength>.001?vec2(-velocity.y,velocity.x)/projectedLength:vec2(1.0,0.0);
      float envelope=.28+.72*pow(max(1e-4,sin(u*3.14159265)),.65);
      float width=aEjectSeed.y*envelope*(1.0-.55*smoothstep(.04,1.0,t));
      mv.xy+=across*(uv.y-.5)*width*4.0*uSize*length(modelViewMatrix[0].xyz);
      vEject=uv;vEjectSeed=aEjectSeed;vEjectAge=age;gl_Position=projectionMatrix*mv;}
  `,!0),`darkchain-core-ejection`,6,l.burst,l.burst+l.ejectionLife);let ar=P(`varying vec3 vPlasmaLocal,vPlasmaNormal,vPlasmaView;
    void main(){float t=uTime-DC_burst;if(t<0.0||t>=DC_plasmaLife)discard;
      vec3 flow=vPlasmaLocal*(1.7-t*5.0);
      float coarse=noise3(flow),grain=noise3(flow*2.1+vec3(t*12.0,0.0,0.0));
      float tear=smoothstep(.035,DC_plasmaLife,t),field=coarse*.75+grain*.25;
      float coverage=1.0-smoothstep(field-.06,field+.06,tear);
      float fade=1.0-smoothstep(.075,DC_plasmaLife,t);
      float facing=abs(dot(normalize(vPlasmaNormal),normalize(vPlasmaView)));
      float fissure=1.0-smoothstep(.025,.11,abs(field-.52));
      float heat=1.0-smoothstep(.015,.055,t);
      float rim=pow(max(1e-4,1.0-facing),.65);
      vec3 red=vec3(.95,.002,.045),violet=uColor*1.35;
      vec3 energy=mix(vec3(.035,.0005,.085),red,smoothstep(.04,.46,rim));
      energy=mix(energy,violet,smoothstep(.28,.60,rim));
      vec3 color=energy*(.65+.55*smoothstep(.25,.75,field));
      color=mix(color,vec3(2.8,1.1,1.6),heat*pow(max(facing,1e-4),10.0)*.85);
      color+=energy*fissure*(1.0-heat)*.45;
      float projectedRadius=sqrt(max(0.0,1.0-facing*facing))*1.14;
      float radialOpacity=smoothstep(.55,.82,projectedRadius)*(1.0-smoothstep(.80,1.08,projectedRadius));
      float corona=exp(-pow((projectedRadius-.88)/.16,2.0))*smoothstep(.56,.74,projectedRadius)*(1.0-smoothstep(.92,1.12,projectedRadius));
      float alpha=coverage*fade*(radialOpacity*.52+corona*.22);
      color+=mix(red,violet,smoothstep(.68,.90,projectedRadius))*corona*.65;
      if(alpha<.003)discard;
      gl_FragColor=vec4(color,alpha);${O}}
  `,`varying vec3 vPlasmaLocal,vPlasmaNormal,vPlasmaView;
    void main(){float t=max(0.0,uTime-DC_burst),q=clamp(t/.055,0.0,1.0);
      float radius=mix(DC_coreReleaseRadius*.92,2.15,1.0-pow(1.0-q,3.0));
      vec3 n=normalize(position);float grain=noise3(n*3.3+vec3(t*9.0,0.0,-t*7.0));
      float lobes=sin(n.x*8.0+n.y*3.0)*sin(n.z*7.0-n.y*5.0);
      vec3 local=n*radius*(.88+grain*.23+lobes*.08);
      vec4 mv=modelViewMatrix*vec4((local*1.14+vec3(0.0,DC_centerY,0.0))*uSize,1.0);
      vPlasmaLocal=local;vPlasmaNormal=normalize(normalMatrix*normal);vPlasmaView=-mv.xyz;
      gl_Position=projectionMatrix*mv;}
  `,!1);ar.side=t.FrontSide,I(new t.SphereGeometry(1,20,14),ar,`darkchain-release-plasma`,3,l.burst,l.burst+l.plasmaLife);let or=new Float32Array(80);for(let e=0;e<20;e++)or.set([e,(r+e*31)%113/113,(r+e*67)%127/127,(r+e*17)%97/97],e*4);I(k(new t.PlaneGeometry(1,1),{aGlint:[or,4]},20),P(`varying vec2 vGlintUV;varying vec4 vGlintSeed;varying float vGlintAlpha;
    void main(){vec2 p=abs(vGlintUV*2.0-1.0);float shape;
      if(vGlintSeed.x<2.0){float along=vGlintSeed.x<.5?p.x:p.y,across=vGlintSeed.x<.5?p.y:p.x;float o=max(1e-4,1.0-along);float taper=.012+.48*pow(o,2.8);shape=exp(-pow(across/taper,2.0)*3.0)*pow(o,1.4);}
      else shape=exp(-p.x*28.0-p.y*3.0)+exp(-p.y*28.0-p.x*3.0)+exp(-dot(p,p)*18.0)*.35;
      float alpha=shape*vGlintAlpha;if(alpha<.003)discard;
      vec3 color=mix(uColor,vec3(1.0,.005,.06),vGlintSeed.y)*2.2;
      color=mix(color,vec3(2.5,1.2,1.8),exp(-dot(p,p)*16.0)*.85);
      if(vGlintSeed.x<2.0)color*=5.4;gl_FragColor=vec4(color,alpha);${O}}
  `,`attribute vec4 aGlint;varying vec2 vGlintUV;varying vec4 vGlintSeed;varying float vGlintAlpha;
    void main(){float t=uTime-DC_burst;vGlintUV=uv;vGlintSeed=aGlint;vec3 local=vec3(0.0);float span,width;
      if(aGlint.x<2.0){float life=1.0-smoothstep(.015,DC_flareLife,t);vGlintAlpha=life;span=mix(4.0,12.5,1.0-exp(-max(t,0.0)*70.0));width=1.2;}
      else{float delay=.045+aGlint.y*.07,age=max(0.0,t-delay),y=1.0-2.0*(aGlint.x-1.5)/18.0,angle=aGlint.x*2.39996323+aGlint.y;
        vec3 dir=vec3(cos(angle)*sqrt(max(0.0,1.0-y*y)),y,sin(angle)*sqrt(max(0.0,1.0-y*y)));
        float travel=1.0-exp(-age*10.0);local=dir*mix(1.8,3.6+aGlint.z*2.6,travel);
        float s=max(0.0,sin(age*(28.0+aGlint.w*30.0)+1.0));float flicker=s*s;flicker*=flicker;
        vGlintAlpha=step(delay,t)*(1.0-smoothstep(.23,DC_glintLife,t))*(.18+.82*flicker);
        span=(.13+aGlint.z*.21)*(1.0-age*.6);width=span;}
      if(vGlintAlpha<.003){gl_Position=vec4(0.0,0.0,2.0,1.0);return;}
      vec4 mv=modelViewMatrix*vec4((local+vec3(0.0,DC_centerY,0.0))*uSize,1.0);
      vec2 p=position.xy;if(aGlint.x<2.0){if(aGlint.x<.5)p*=vec2(span,width);else p*=vec2(width,span*.76);}else p*=span;
      mv.xy+=p*uSize*length(modelViewMatrix[0].xyz);gl_Position=projectionMatrix*mv;}
  `,!0),`darkchain-impact-glints`,7,l.burst,l.burst+Math.max(l.glintLife,l.flareLife));let sr=q(24,8004561),cr=new Float32Array(96);for(let e=0;e<24;e++)cr.set(sr[e],e*4);I(k(new t.PlaneGeometry(1,1),{aSmoke:[cr,4]},24),P(`varying vec2 vSmokeUV,vSmokeOffset;varying float vSmokeSeed,vSmokeAge,vSmokeLife;
    void main(){vec2 p=vSmokeUV*2.0-1.0;float radial=length(p);if(radial>.98)discard;
      float cloud=mist(p*2.4+vec2(vSmokeSeed*31.0-vSmokeAge*.38,vSmokeAge*.28));
      float billow=1.0-smoothstep(.28+cloud*.24,.86+cloud*.10,radial);
      float texture=.35+.65*smoothstep(.20,.75,cloud);
      float centerGap=.10+.90*smoothstep(.8,2.3,length(vSmokeOffset));
      float alpha=billow*texture*vSmokeLife*centerGap*.34;if(alpha<.003)discard;
      vec3 black=vec3(.00025,.00012,.00035),red=vec3(.075,.0007,.004),purple=vec3(.027,.0007,.065);
      vec3 pigment=vSmokeSeed<.34?black:(vSmokeSeed<.67?red:purple);
      vec3 color=mix(black,pigment,smoothstep(.18,.72,cloud));
      gl_FragColor=vec4(color,alpha);${O}}
  `,`attribute vec4 aSmoke;varying vec2 vSmokeUV,vSmokeOffset;varying float vSmokeSeed,vSmokeAge,vSmokeLife;
    void main(){float age=uTime-DC_burst;
      float life=smoothstep(.06,.32,age)*pow(max(1e-4,1.0-smoothstep(.62,DC_duration-DC_burst,age)),.65);
      vSmokeLife=life;
      if(age<.06||uTime>=DC_duration||life<.003){gl_Position=vec4(0.0,0.0,2.0,1.0);return;}
      vSmokeAge=age;vSmokeSeed=aSmoke.z;vSmokeUV=uv;
      float q=clamp(age/(DC_duration-DC_burst),0.0,1.0),travel=1.0-pow(1.0-q,3.0);
      float angle=aSmoke.x*TAU,latitude=(aSmoke.y*2.0-1.0)*.85,side=sqrt(1.0-latitude*latitude);
      vec3 direction=vec3(cos(angle)*side,latitude,sin(angle)*side);
      vec3 p=vec3(0.0,DC_centerY,0.0)+direction*mix(1.9,4.1,travel);p.y+=q*(.25+aSmoke.w*.5);
      vec4 mv=modelViewMatrix*vec4(p*uSize,1.0),center=modelViewMatrix*vec4(0.0,DC_centerY*uSize,0.0,1.0);
      float span=mix(1.6,2.8,travel)*(.75+aSmoke.w*.45),scale=uSize*length(modelViewMatrix[0].xyz);
      float turn=aSmoke.z*TAU+age*(aSmoke.w-.5)*.45,ct=cos(turn),st=sin(turn);
      vec2 card=vec2(ct*position.x+st*position.y,-st*position.x+ct*position.y);
      mv.xy+=card*span*scale;
      vSmokeOffset=(mv.xy-center.xy*(mv.z/center.z))/max(scale,.0001);
      gl_Position=projectionMatrix*mv;}
  `,!1),`darkchain-after-smoke`,3,l.burst+.06,l.duration);let lr=F(`varying vec2 vLens;varying float vLensAmp;
    void main(){
      float r=length(vLens);if(r>=1.0)discard;
      float feather=1.0-smoothstep(.08,1.0,r);
      float kick=uWarpKick;
      float ringPos=clamp(.52+kick*.28,.18,.88);
      float shell=exp(-pow((r-ringPos)/.14,2.0));
      float innerRim=exp(-pow((r-ringPos+.045)/.055,2.0));
      float outerRim=exp(-pow((r-ringPos-.045)/.055,2.0));
      float ripple=noise21(vLens*3.2+vec2(uTime*1.8,-uTime*1.3));
      float darkAlpha=shell*feather*vLensAmp*.16*(.75+.25*ripple);
      float glowAlpha=(innerRim+outerRim)*feather*vLensAmp*.12*(.65+.35*ripple);
      if(darkAlpha<.003&&glowAlpha<.003)discard;
      vec3 chroma=mix(uColor,vec3(.95,.02,.18),clamp(.5+.5*sign(kick)*(outerRim-innerRim),0.0,1.0));
      gl_FragColor=vec4(vec3(.0003,.0001,.0008),1.0);${O}vec3 darkOut=gl_FragColor.rgb;
      gl_FragColor=vec4(chroma*1.3,1.0);${O}vec3 glowOut=gl_FragColor.rgb;
      gl_FragColor=vec4(darkOut*darkAlpha+glowOut*glowAlpha,darkAlpha);
    }`,`varying vec2 vLens;varying float vLensAmp;
    void main(){
      float amp=uWarpFade*smoothstep(0.0,.12,abs(uWarpKick));
      vLensAmp=amp;
      if(amp<.004){gl_Position=vec4(0.0,0.0,2.0,1.0);return;}
      vLens=position.xy*2.0;
      vec4 center=modelViewMatrix*vec4(0.0,DC_centerY*uSize,0.0,1.0);
      float scale=uSize*length(modelViewMatrix[0].xyz);
      center.xy+=position.xy*(DC_warpRadius*2.0)*scale;
      gl_Position=projectionMatrix*center;
    }`);lr.side=t.FrontSide,I(new t.CircleGeometry(.5,24),lr,`darkchain-impact-refraction`,6,l.burst,l.burst+l.warpLife);let ur=[],dr=[],ei=[],Y=[[0,-.5],[0,.5],[.24,.5],[1,0],[.24,-.5],[0,-.5]];for(let e=0;e<=96;e++){let t=e/96*Math.PI*2;for(let[e,n]of Y){let r=l.waveRadius-l.waveWidth*(1-e);ur.push(Math.cos(t)*r,l.centerY+n*l.waveHeight,Math.sin(t)*r),dr.push(e,n)}}for(let e=0;e<96;e++)for(let t=0;t<Y.length-1;t++){let n=e*Y.length+t,r=n+Y.length;ei.push(n,r,n+1,r,r+1,n+1)}let X=new t.BufferGeometry;X.setAttribute(`position`,new t.Float32BufferAttribute(ur,3)),X.setAttribute(`uv`,new t.Float32BufferAttribute(dr,2)),X.setIndex(ei);let ti=I(X,P(`varying float vAcross,vHeight;varying vec2 vRing;
    void main(){float t=max(0.0,uTime-DC_burst),life=1.0-smoothstep(.08,DC_waveLife,t);if(life<.003)discard;
      float across=clamp(vAcross,0.0,1.0);vec2 direction=normalize(vRing);
      float tears=noise21(direction*6.0+vec2(1.7,3.1));
      float tearsMask=smoothstep(.31,.49,tears);if(tearsMask<.003)discard;
      float bristles=noise3(vec3(direction*110.0,across*.85));
      float edge=.57+.27*noise21(direction*16.0+vec2(2.3,5.1))+.16*bristles;
      float broken=tearsMask*(1.0-smoothstep(edge-.025,edge,across));
      if(broken<.003)discard;
      float grain=noise3(vec3(direction*18.0,across*4.0-t*.5));
      float brush=.68+.32*smoothstep(.20,.72,grain),dry=smoothstep(.42,.70,bristles);
      float pressure=pow(max(1e-4,smoothstep(0.0,.82,across)),.75),trailingFade=smoothstep(0.0,.24,across);
      float inkOpacity=(.65+pressure*.33)*brush*(1.0-dry*.32)*trailingFade*broken;
      float alpha=life*inkOpacity;if(alpha<.003)discard;
      gl_FragColor=vec4(vec3(.0002,.0001,.0004),alpha);${O}}`,`varying float vAcross,vHeight;varying vec2 vRing;
    void main(){float t=max(0.0,uTime-DC_burst),shrink=1.0-smoothstep(.32,DC_waveLife,t);vAcross=uv.x;vHeight=uv.y;
      float width=min(uWaveRadius*.8,DC_waveWidth)*shrink,r=uWaveRadius-width*(1.0-uv.x);vec2 direction=normalize(position.xz);vRing=direction;
      vec3 p=vec3(direction.x*r,DC_centerY+uv.y*DC_waveHeight*shrink,direction.y*r);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p*uSize,1.0);}`,!1),`darkchain-shock-ring`,7,l.burst,l.burst+l.waveLife);ti.material.side=t.FrontSide;let Z={aGround0:[[],3],aGround1:[[],3],aGround2:[[],3],aGroundTiming:[[],4]},ni=(r>>>0^6527681)>>>0,ri=()=>(ni=Math.imul(ni,1664525)+0x3c6ef35f>>>0)/4294967296,ii=Array.from({length:6},(e,t)=>{let n=t*Math.PI/3,r=.75+ri()*.35,i=.15;return{start:[Math.cos(n)*8,i,Math.sin(n)*8],low:[Math.cos(n+r)*8*.86,i,Math.sin(n+r)*8*.86],high:[Math.cos(n+r*1.35)*1.2,i,Math.sin(n+r*1.35)*1.2],duration:1.15+ri()*.3}});for(let e of ii)Z.aGround0[0].push(...e.start),Z.aGround1[0].push(...e.low),Z.aGround2[0].push(...e.high),Z.aGroundTiming[0].push(0,e.duration,e.duration,.65+ri()*.35);for(let e of Object.values(Z))e[0]=new Float32Array(e[0]);let ai=Math.max(...ii.map(e=>e.duration))/.325,oi=[],si=[],ci=[],li=[],ui=[],di=[1/7,2/7,3/7,4/7,5/7,6/7,1];for(let e=0;e<di.length;e++){let t=e*4,n=+(e===6),r=di[e];for(let[e,t,i,a]of[[-.5,-.5,0,0],[.5,-.5,1,0],[.5,.5,1,1],[-.5,.5,0,1]])oi.push(e,t,0),si.push(i,a),ci.push(r),li.push(n);ui.push(t,t+1,t+2,t,t+2,t+3)}let Q=new t.BufferGeometry;Q.setIndex(ui),Q.setAttribute(`position`,new t.Float32BufferAttribute(oi,3)),Q.setAttribute(`uv`,new t.Float32BufferAttribute(si,2)),Q.setAttribute(`aTrailSample`,new t.Float32BufferAttribute(ci,1)),Q.setAttribute(`aIsHead`,new t.Float32BufferAttribute(li,1));let ea=k(Q,Z,6);ea.userData.groundPaths=ii,I(ea,P(`varying vec2 vGroundUv,vGroundOffset;varying float vGroundFade,vGroundSeed,vGroundAlphaScale;
    void main(){vec2 q=vGroundUv*2.0-1.0;if(dot(q,q)>1.12)discard;
      float noise=mist(q*2.2+vec2(vGroundSeed*17.0,-uTime*.48));
      float soft=1.0-smoothstep(.30,1.0,length(q)+.14*(noise-.5));
      soft*=1.0-smoothstep(.88,1.0,max(abs(q.x),abs(q.y)));
      float cloud=mix(.68,1.0,smoothstep(.18,.72,noise)*clamp(uDetail,0.0,1.0));
      float clearCore=.24+.76*smoothstep(.35,1.25,length(vGroundOffset));
      float alpha=soft*cloud*vGroundFade*clearCore*vGroundAlphaScale;if(alpha<.002)discard;
      float edge=smoothstep(.10,.78,1.0-soft);
      float redBlend=smoothstep(.28,.72,.5+.4*sin(q.x*1.7+q.y*.7+vGroundSeed*6.28318)+.1*(noise-.5));
      vec3 edgePigment=mix(vec3(.018,.0005,.030),vec3(.030,.0004,.003),redBlend);
      gl_FragColor=vec4(edgePigment*edge,alpha);${O}}`,`attribute vec3 aGround0,aGround1,aGround2;attribute vec4 aGroundTiming;attribute float aTrailSample,aIsHead;
    varying vec2 vGroundUv,vGroundOffset;varying float vGroundFade,vGroundSeed,vGroundAlphaScale;
    vec3 smokePoint(float age){float t=clamp(age,0.0,1.0),ground=clamp(t/.60,0.0,1.0);
      float p=ground*ground*(3.0-2.0*ground),q=1.0-p;
      vec3 point=q*q*q*aGround0+3.0*q*q*p*aGround1+3.0*q*p*p*aGround2+p*p*p*vec3(0.0,DC_centerY,0.0);
      point.y=mix(aGround0.y,DC_centerY,smoothstep(.60,1.0,t));return point;}
    void main(){float clock=uTime*.325,elapsed=clock-aGroundTiming.x,head=elapsed/aGroundTiming.z;
      float fade,width,angle;vec3 pt;
      if(aIsHead>.5){
        float progress=clamp(head,0.0,1.0),absorb=1.0-smoothstep(.86,1.0,progress);
        fade=step(0.0,elapsed)*smoothstep(0.0,.13,progress)*absorb*(1.0-smoothstep(DC_burst,DC_burst+.6,uTime));
        vGroundAlphaScale=.40;
        if(fade<.002){gl_Position=vec4(0.0,0.0,2.0,1.0);return;}
        pt=smokePoint(progress);
        width=(2.145+aGroundTiming.w*.91)*(.65+.35*sin(progress*3.14159))*mix(.2,1.0,absorb);
        angle=aGroundTiming.w*6.28318+clock*.32;
      }else{
        float lag=(1.0-aTrailSample)*.23,age=head-lag;
        float absorb=1.0-smoothstep(.86,1.0,age);
        float tailFade=smoothstep(0.0,.30,aTrailSample)*(1.0-smoothstep(.85,1.0,aTrailSample));
        fade=smoothstep(0.0,.13,age)*absorb*smoothstep(0.0,.10,head)*tailFade*(1.0-smoothstep(DC_duration-.4,DC_duration,uTime));
        vGroundAlphaScale=.26;
        if(fade<.002){gl_Position=vec4(0.0,0.0,2.0,1.0);return;}
        pt=smokePoint(age);
        float headAge=clamp(head,0.0,1.0);
        width=(2.145+aGroundTiming.w*.91)*.8*(.65+.35*sin(headAge*3.14159))*mix(.2,1.0,1.0-smoothstep(.86,1.0,headAge));
        angle=aGroundTiming.w*6.28318+aTrailSample*1.7+clock*.32;
      }
      vGroundFade=fade;vGroundUv=uv;vGroundSeed=aGroundTiming.w;
      vec4 center=modelViewMatrix*vec4(pt*uSize,1.0),core=modelViewMatrix*vec4(0.0,DC_centerY*uSize,0.0,1.0);
      float scale=uSize*length(modelViewMatrix[0].xyz),ca=cos(angle),sa=sin(angle);
      vec2 card=vec2(ca*position.x+sa*position.y,-sa*position.x+ca*position.y)*width;
      vGroundOffset=(center.xy-core.xy)/max(scale,.001)+card;
      center.xy+=card*scale;gl_Position=projectionMatrix*center;}`,!1),`darkchain-ground-smoke`,1,0,Math.min(l.duration,ai+1.04));let ta=l.burst+l.arcLife,na=l.burst+l.fieldLife;T.push(()=>{let e=Math.round(D.uTime.value*1e6)/1e6;if(h(e,j),N.uJetTravel.value=j.jetTravel,N.uJetFade.value=j.jetFade,N.uWarpKick.value=j.warpKick,N.uWarpFade.value=j.warpFade,N.uChainTension.value=_(e),N.uFlow.value=j.flow,N.uOrbRadius.value=j.radius,N.uBeat.value=j.beat,N.uOrbAlive.value=j.orbAlive,N.uBlastRadius.value=j.blastRadius,N.uWaveRadius.value=j.waveRadius,e>=l.orbStart&&e<ta)for(let t=0;t<l.arcGroups;t++)g(e,t,W),U[t*4]=W.alpha,U[t*4+1]=W.event,U[t*4+2]=W.flash,U[t*4+3]=W.age;if(e>=.65&&e<na)for(let t=0;t<l.fieldArcs;t++)m(e,t,K),G[t*4]=K.alpha,G[t*4+1]=K.event,G[t*4+2]=K.age,G[t*4+3]=K.duration;for(let t=0;t<E.length;t++){let n=E[t];n.object.visible=e>=n.start&&e<n.end}});function $(){p=u+1e-9>=i?`finished`:u+1e-9>=i-a.end?`ending`:u+1e-9>=a.start?`active`:`starting`,s.visible=p!==`finished`}function ra(t={}){if(f)return;c=S(e,{...c,...t}),D.uColor.value.set(c.color),D.uSize.value=c.size,D.uDetail.value=c.detail,D.uDensity.value=c.density;let n=Math.max(1,Math.round(o*c.density)),r=n;v=0;for(let e=w.length-1;e>=0;e--){let t=w[e],i=e===0?r:Math.min(t.maximum,Math.round(n*t.weight));t.geometry.instanceCount=i,r-=i,v+=i}$()}function ia(){if(!f){u=0,p=`starting`,D.uTime.value=0;for(let e=0;e<T.length;e++)T[e]();$()}}return ra(c),ia(),{group:s,duration:i,update:function(e){if(!(f||!Number.isFinite(e)||e<0||p===`finished`)){u+=e*c.speed,D.uTime.value=u;for(let e=0;e<T.length;e++)T[e]();$()}},seek:function(e){if(!(f||!Number.isFinite(e)||e<0)){u=Math.min(i,e),D.uTime.value=u;for(let e=0;e<T.length;e++)T[e]();$()}},setOptions:ra,reset:ia,dispose:function(){if(!f){f=!0,p=`finished`,s.visible=!1,s.removeFromParent();for(let e of b)e.dispose();for(let e of C)e.dispose();b.clear(),C.clear(),s.clear()}},stop:function(){},hit:function(){},prewarm:function(e,n){if(f||!e||!n)return;let r=[];s.traverse(e=>{r.push([e,e.visible]),e.visible=!0});let i=D.uTime.value,a=e.getRenderTarget(),o=e.getActiveCubeFace(),c=e.getActiveMipmapLevel(),l=e.autoClear,u=e.xr.enabled,d=new t.WebGLRenderTarget(1,1);try{D.uTime.value=3.68,s.updateWorldMatrix(!0,!0);for(let e=0;e<T.length;e++)T[e]();e.xr.enabled=!1,e.compile(s,n),e.setRenderTarget(d),e.autoClear=!0,e.render(s,n)}finally{D.uTime.value=i;for(let e=0;e<T.length;e++)T[e]();for(let[e,t]of r)e.visible=t;e.setRenderTarget(a,o,c),e.autoClear=l,e.xr.enabled=u,d.dispose()}},get settings(){return{...c}},get particleCount(){return v},get elapsed(){return u},get phase(){return p},get finished(){return p===`finished`},get lifecycle(){return{...a}}}},e.darkchainArcState=g,e.darkchainBreakTime=y,e.darkchainFieldArcState=m,e.darkchainFragmentSpeed=function(e,t=0){return(l.fragmentImpulse+t*l.fragmentSpread)/Math.sqrt(e)},e.darkchainInkState=function(e,t,n=.32,r={}){let i=l.burst-n,a=f((e-n)/i),o=l.inkTurnsMin+(l.inkTurnsMax-l.inkTurnsMin)*t[2];r.turns=l.inkLead*a+(o-l.inkLead)*a*a,r.angularSpeed=(l.inkLead+2*(o-l.inkLead)*a)/i,r.pull=a*(l.inkPullLead+(1-l.inkPullLead)*a);let s=l.inkMinRadius+(l.inkRadius-l.inkMinRadius)*t[3];r.radius=s+(l.inkCoreRadius-s)*r.pull,r.inwardSpeed=(s-l.inkCoreRadius)*(l.inkPullLead+2*(1-l.inkPullLead)*a)/i;let c=(t[0]+r.turns)*Math.PI*2,u=(t[1]*2-1)*.96,d=.2+t[3]*.25,p=u*Math.cos(d)+Math.sqrt(1-u*u)*Math.sin(d)*Math.sin(c+t[2]*Math.PI*2),m=Math.sqrt(1-p*p);return r.x=Math.cos(c)*m*r.radius,r.y=l.centerY+p*r.radius,r.z=Math.sin(c)*m*r.radius,r},e.darkchainLayout=ee,e.darkchainState=h,e.darkchainTension=_,e.normalizeDarkchainDetonationOptions=S,e.sampleDarkchainChain=v,e})({},e);t.DARKCHAIN,t.DARKCHAIN_BEATS,t.DARKCHAIN_GLYPHS;var n=t.createDarkchainDetonationEffect;t.darkchainArcState,t.darkchainBreakTime,t.darkchainFieldArcState,t.darkchainFragmentSpeed,t.darkchainInkState,t.darkchainLayout,t.darkchainState,t.darkchainTension,t.normalizeDarkchainDetonationOptions,t.sampleDarkchainChain;var r={color:`#8300ff`,size:1,speed:1,density:.5,detail:1};function i(e={}){return n({id:`darkchain-detonation`,lifecycle:{start:.45,end:1.35}},{...r,...e})}export{i as default,r as defaultOptions};