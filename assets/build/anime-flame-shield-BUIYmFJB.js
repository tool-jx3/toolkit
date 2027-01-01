import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);let l=.25,u=.35,d=1.45,f=new WeakMap,p=new WeakMap,m=(e,t,n)=>Math.min(n,Math.max(t,e)),h=(e,t,n)=>{let r=m((n-e)/(t-e),0,1);return r*r*(3-2*r)};function g(e,t,n){let r=0,i=n;for(let n=0;n<7;n++){let n=(r+i)*.5,a=n*12;a+2.4*((.3+.085*a)*Math.max(.72,.94+.22*Math.sin(e*8.3-n*3)+.12*Math.sin(e*13+n*3)))>=t?i=n:r=n}return i}let _=(e,t)=>e.coatSpread+(e.coatSpreadGoal-e.coatSpread)*h(0,.07,t),ee=`uniform float uTime,uBloom;uniform vec3 uFire;
float sat(float x){return clamp(x,0.,1.);}float sm(float a,float b,float x){float f=sat((x-a)/(b-a));return f*f*(3.-2.*f);}
float hash31(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float noise3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash31(i),hash31(i+vec3(1,0,0)),f.x),mix(hash31(i+vec3(0,1,0)),hash31(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash31(i+vec3(0,0,1)),hash31(i+vec3(1,0,1)),f.x),mix(hash31(i+vec3(0,1,1)),hash31(i+vec3(1,1,1)),f.x),f.y),f.z);}
`,v=`
vec3 flameColor(float heat,float shade,float tone,out vec3 fireOut,out float emit){
	float fold=shade*.55+tone*.45;
	vec3 smokeColor=mix(vec3(.024,.030,.043),vec3(.13,.15,.185),shade);
	vec3 darkFire=uFire*vec3(.31,.13,.09),midFire=uFire*.78,lightFire=mix(uFire,vec3(1.,.65,.16),.70)*1.25;
	vec3 fire=mix(darkFire,midFire,sm(.43,.47,fold));
	fire=mix(fire,lightFire,sm(.72,.76,fold));
	fire=mix(fire,mix(uFire,vec3(1.,.80,.34),.86)*1.65,sm(.78,.88,tone)*sm(.72,.97,heat));
	fireOut=fire;emit=sm(.22,.70,heat);
	return mix(smokeColor,fire,sm(.13,.47,heat));
}
float toonShade(vec3 n){float l=dot(normalize(n),normalize(vec3(-.42,.82,.53)))*.5+.5;return .28+sm(.35,.40,l)*.35+sm(.70,.75,l)*.37;}
float toneAt(vec3 p){return clamp((noise3(p*2.3+vec3(0.,-uTime*.6,0.))*.7+noise3(p*4.9)*.3-.25)*1.7,0.,1.);}
`;function y(e,n,r){let i=0,a=0,o=!1,s=[],c=new Set;function l(e=!1,n=0){let r=new t.WebGLRenderTarget(1,1,{type:t.HalfFloatType,depthBuffer:e,stencilBuffer:!1,samples:n,resolveDepthBuffer:!1,resolveStencilBuffer:!1});return r.texture.colorSpace=t.LinearSRGBColorSpace,s.push(r),r}let u=l(!0,Math.min(4,e.capabilities.maxSamples||0)),d=l(!0),f=[2,4,8].map(()=>[l(),l()]),p=new t.Scene,m=new t.OrthographicCamera(-1,1,1,-1,0,1),h=new t.Mesh(new t.PlaneGeometry(2,2));h.frustumCulled=!1,p.add(h),s.push(h.geometry);function g(e,n){let r=new t.ShaderMaterial({vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:e,uniforms:n,depthTest:!1,depthWrite:!1,toneMapped:!1});return s.push(r),r}let _=g(`varying vec2 vUv;uniform sampler2D source;uniform vec2 direction;void main(){vec3 c=texture2D(source,vUv).rgb*.227027;c+=(texture2D(source,vUv+direction*1.384615).rgb+texture2D(source,vUv-direction*1.384615).rgb)*.316216;c+=(texture2D(source,vUv+direction*3.230769).rgb+texture2D(source,vUv-direction*3.230769).rgb)*.070270;gl_FragColor=vec4(c,1.);}`,{source:{value:null},direction:{value:new t.Vector2}}),ee=g(`varying vec2 vUv;uniform sampler2D baseImage,tightGlow,mediumGlow,wideGlow;void main(){vec3 c=texture2D(baseImage,vUv).rgb+texture2D(tightGlow,vUv).rgb*.58+texture2D(mediumGlow,vUv).rgb*.25+texture2D(wideGlow,vUv).rgb*.085;gl_FragColor=vec4(max(c,vec3(0.)),1.);
#include <colorspace_fragment>
}`,{baseImage:{value:u.texture},tightGlow:{value:f[0][1].texture},mediumGlow:{value:f[1][1].texture},wideGlow:{value:f[2][1].texture}}),v=new t.MeshBasicMaterial({color:0,side:t.DoubleSide});s.push(v);let y=new t.Vector2,b=new t.Vector4,x=new t.Vector4,S=new t.Color,C=[],w=[],T=new Set;function E(e,t=!1){if(e.visible){if(t||=!!e.userData.animeFlameShield){let t=e.material;if(Array.isArray(t))for(let e of t)e.uniforms?.uBloom&&T.add(e.uniforms.uBloom);else t?.uniforms?.uBloom&&T.add(t.uniforms.uBloom)}else if(e.isMesh){let t=e.material;(Array.isArray(t)?t.some(e=>e.transparent):t.transparent)?(w.push(e),e.visible=!1):(C.push(e,t),e.material=v)}else(e.isLine||e.isPoints||e.isSprite)&&(w.push(e),e.visible=!1);for(let n of e.children)E(n,t)}}function D(t,n){h.material=t,e.setRenderTarget(n),e.render(p,m)}return{renderer:e,scene:n,byScene:r,owners:c,render:function(n,r){if(o)return;let s=e.getRenderTarget(),c=e.getActiveCubeFace(),l=e.getActiveMipmapLevel();e.getDrawingBufferSize(y),function(e,t){(e!==i||t!==a)&&(i=e,a=t,u.setSize(e,t),d.setSize(e,t),f.forEach((n,r)=>{for(let i of n)i.setSize(Math.max(1,Math.ceil(e/2**(r+1))),Math.max(1,Math.ceil(t/2**(r+1))))}))}(s?.width??y.x,s?.height??y.y),e.getViewport(b),e.getScissor(x),e.getClearColor(S);let g=e.getClearAlpha(),v=e.getScissorTest(),O=e.autoClear,k=e.xr.enabled,A=e.toneMapping,j=e.outputColorSpace,M=n.background,N=e.shadowMap.autoUpdate;C.length=0,w.length=0,T.clear();function P(){for(let e=0;e<C.length;e+=2)C[e].material=C[e+1];for(let e of w)e.visible=!0;for(let e of T)e.value=0;C.length=0,w.length=0,T.clear(),n.background=M}try{e.xr.enabled=!1,e.autoClear=!0,e.setScissorTest(!1),e.toneMapping=t.NoToneMapping,e.outputColorSpace=t.SRGBColorSpace,e.shadowMap.autoUpdate=!1,e.setRenderTarget(u),e.render(n,r),E(n);for(let e of T)e.value=1;n.background=null,e.setClearColor(0,1),e.setRenderTarget(d),e.render(n,r),P();let i=d;for(let[e,t]of f)_.uniforms.source.value=i.texture,_.uniforms.direction.value.set(1.6/e.width,0),D(_,e),_.uniforms.source.value=e.texture,_.uniforms.direction.value.set(0,1.6/t.height),D(_,t),i=t;e.setRenderTarget(s,c,l),e.setViewport(b),e.setScissor(x),e.setScissorTest(v),h.material=ee,e.render(p,m)}finally{P(),e.shadowMap.autoUpdate=N,e.setClearColor(S,g),e.autoClear=O,e.xr.enabled=k,e.toneMapping=A,e.outputColorSpace=j,e.setRenderTarget(s,c,l),e.setViewport(b),e.setScissor(x),e.setScissorTest(v)}},dispose(){if(!o){o=!0;for(let e of s)e.dispose();c.clear()}}}}return e.createAnimeFlameShieldEffect=function(e={},n={}){let r=new t.Group,i=new t.Group;r.name=e.id||`anime-flame-shield`,i.name=`flame-flow-local-space`,r.add(i);let a=[`flame-jet`,`nozzle-spiral`,`reserved`,`surface-flow`,`collision-props`,`contact-heat`,`reserved`,`surface-fire-envelope`,`reserved`,`reserved`,`reserved`,`rolling-smoke`,`reserved`,`reserved`,`soot-residue`],o=a.map(e=>{let n=new t.Group;return n.name=e,i.add(n),n}),s=a.map(()=>!0),c={color:/^#[0-9a-f]{6}$/i.test(e.color||``)?e.color:`#ff761f`,size:1,speed:1},b={uTime:{value:0},uBloom:{value:0},uFire:{value:new t.Color(c.color)}},x=new Set,S=new Set,C=new Set,w=new Set,T=new t.Vector3(-3.6,1.65,0),E=new t.Vector3(.65,1.65,0),D=new t.Vector3(1,0,0),O=new t.Vector3(0,0,1),k=new t.Vector3(0,-1,0),A=new t.Vector3,j=new t.Vector3,M=new t.Vector3,N=new t.Quaternion,P=new t.Ray(T,D),te=new t.Sphere(new t.Vector3(.65,1.65,0),1.2),ne=new t.Box3(new t.Vector3(3,.45,-4.7),new t.Vector3(5.4,2.85,-2.3)),F=0,I=1/0,L=!1,R=-1,z=0,re=0,ie=0,B=1,V=null,ae=0,H=-100,oe=0,U=e=>(x.add(e),e);function W(e,n,r={}){let i=new t.ShaderMaterial({uniforms:{...b},vertexShader:ee+e,fragmentShader:ee+n,side:t.DoubleSide,forceSinglePass:!0,toneMapped:!1,...r});return S.add(i),i}function G(e,n,r){let i=new t.Mesh(n,r);return i.name=a[e],i.userData.animeFlameLayer=e,i.frustumCulled=!1,o[e].add(i),i}let K=[{id:`sphere`,center:te.center,shape:0},{id:`cube`,center:new t.Vector3(4.2,1.65,-3.5),shape:1}].map(e=>Object.assign(e,{exposure:0,lastArrival:-100,coatSpread:0,coatSpreadGoal:0,coatRecovery:0,arrivedGeneration:-1,impact:new t.Vector3,normal:new t.Vector3(-1,0,0),incoming:new t.Vector3(1,0,0),frameNormal:new t.Vector3(-1,0,0),frameSide:new t.Vector3(0,0,1),frameUp:new t.Vector3(0,1,0)}));for(let e of K){e.geometry=U(e.shape?new t.BoxGeometry(2.4,2.4,2.4):new t.SphereGeometry(1.2,48,32)),e.mesh=G(4,e.geometry,W(`varying vec3 vP,vN;void main(){vP=position;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,`varying vec3 vP,vN;void main(){float l=max(0.,dot(normalize(vN),normalize(vec3(-.42,.82,.53))));vec3 c=vec3(.12,.125,.13)+vec3(.27,.275,.28)*l;if(uBloom>.5)c=vec3(0.);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,{side:t.FrontSide})),e.mesh.position.copy(e.center),e.mesh.userData.flameTargetId=e.id,e.mesh.userData.isCollisionProp=!0,e.uniforms={tImpact:{value:new t.Vector3},tHeat:{value:0},tSoot:{value:0}};for(let n of[5,14]){let r=W(`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normal*.006,1.);}`,`uniform vec3 tImpact;uniform float tHeat,tSoot;varying vec3 vP;void main(){float local=1.-sm(.35,1.65,length(vP-tImpact));float grain=noise3(vP*7.4);float alpha=local*${n===5?`tHeat*.28`:`tSoot*sm(.27,.61,grain)*.68`};if(alpha<.003)discard;vec3 c=${n===5?`uFire*.3`:`vec3(.018,.015,.014)`};if(uBloom>.5)c=vec3(0.);gl_FragColor=vec4(c,alpha);
#include <colorspace_fragment>
}`,{transparent:!0,depthWrite:!1,side:t.FrontSide});Object.assign(r.uniforms,e.uniforms);let i=G(n,e.geometry,r);i.position.copy(e.center),i.renderOrder=n===5?1:2,e[n===5?`heatMark`:`sootMark`]=i}}function se(){let e=null;for(let t=0;t<K.length;t++){let n=t?P.intersectBox(ne,A):P.intersectSphere(te,A);if(!n)continue;let r=T.distanceTo(n);if(!(r<1e-5||r>10||e&&r>=e.distance)){if(j.copy(n).sub(K[t].center),t){let e=Math.abs(j.x),t=Math.abs(j.y),n=Math.abs(j.z),r=e>=t&&e>=n?0:t>=n?1:2,i=Math.sign(j.getComponent(r));j.set(0,0,0).setComponent(r,i)}else j.normalize();e={index:t,target:K[t],distance:r,point:n.clone(),normal:j.clone()}}}return e}function ce(e){if(A.copy(e).sub(T),A.lengthSq()<1e-10)return;A.normalize();let t=V?.index??-1,n=D.dot(A);N.setFromUnitVectors(D,A),O.applyQuaternion(N).addScaledVector(A,-O.dot(A)).normalize(),D.copy(A),k.crossVectors(D,O).normalize(),E.copy(e),V=se(),(t!==(V?.index??-1)||n<.94)&&B++}V=se();let le=Array.from({length:384},()=>({id:-1,birth:-100,generation:-1,targetIndex:-1,distance:10,delay:10/12,seed:0,arrived:!1,direction:new t.Vector3,side:new t.Vector3,up:new t.Vector3,point:new t.Vector3,normal:new t.Vector3,surfaceSide:new t.Vector3,surfaceUp:new t.Vector3,position:new t.Vector3,velocity:new t.Vector3,heat:0,radius:0,opacity:0,kind:0,age:-1})),q=[],ue=Array.from({length:384},()=>({time:0,record:null})),J=ue.slice(),de=0,et=(e,t)=>e.time<t.time||e.time===t.time&&e.record.id<t.record.id;function tt(e,t){let n=J.pop();if(!n)throw Error(`Flame event capacity exceeded`);n.time=e,n.record=t;let r=q.length;for(q.push(n);r>0;){let e=r-1>>1;if(!et(n,q[e]))break;q[r]=q[e],r=e}q[r]=n}function nt(){let e=q[0],t=q.pop();if(q.length){let e=0;for(;e*2+1<q.length;){let n=e*2+1;if(n+1<q.length&&et(q[n+1],q[n])&&n++,!et(q[n],t))break;q[e]=q[n],e=n}q[e]=t}return e}let Y={a:new Float32Array(256),dir:new Float32Array(256),side:new Float32Array(256),point:new Float32Array(256),normal:new Float32Array(256),surf:new Float32Array(256),dirty:!1};function rt(){for(let e of[`a`,`dir`,`side`,`point`,`normal`,`surf`])Y[e].fill(0);for(let e=0;e<64;e++)Y.a[e*4]=-100;Y.dirty=!0}rt();let X=U(new t.InstancedBufferGeometry);{let e=new t.SphereGeometry(1,24,18);X.index=e.index;for(let[t,n]of Object.entries(e.attributes))X.setAttribute(t,n);e.dispose();for(let[e,n]of[[`aA`,Y.a],[`aDir`,Y.dir],[`aSide`,Y.side],[`aPoint`,Y.point],[`aNormal`,Y.normal],[`aSurf`,Y.surf]])X.setAttribute(e,new t.InstancedBufferAttribute(n,4).setUsage(t.DynamicDrawUsage));X.instanceCount=64}function it(e){let t=le[re++%384];if(t.id=ie++,t.birth=e,t.generation=B,t.targetIndex=V?.index??-1,t.distance=V?.distance??10,t.delay=t.distance/12,t.seed=t.id*.61803398875%1,t.arrived=!1,t.direction.copy(D),t.side.copy(O),t.up.copy(k),V){t.point.copy(V.point),t.normal.copy(V.normal);let e=K[V.index];N.setFromUnitVectors(e.frameNormal,V.normal),e.frameSide.applyQuaternion(N).addScaledVector(V.normal,-e.frameSide.dot(V.normal)).normalize(),e.frameUp.crossVectors(V.normal,e.frameSide).normalize(),e.frameNormal.copy(V.normal),t.surfaceSide.copy(e.frameSide),t.surfaceUp.copy(e.frameUp)}let n=t.id%64*4;Y.a[n]=e,Y.a[n+1]=t.delay,Y.a[n+2]=t.seed,Y.a[n+3]=t.targetIndex;for(let[e,r,i]of[[`dir`,t.direction,!0],[`side`,t.side,!0],[`point`,t.point,!!V],[`normal`,t.normal,!!V],[`surf`,t.surfaceSide,!!V]])Y[e][n]=i?r.x:0,Y[e][n+1]=i?r.y:0,Y[e][n+2]=i?r.z:0;Y.dirty=!0,oe++;for(let e of[`aA`,`aDir`,`aSide`,`aPoint`,`aNormal`,`aSurf`])X.attributes[e].addUpdateRange(n,4);V&&tt(e+g(e,t.distance,t.delay),t)}function at(e,t){let n=K[e.targetIndex],r=t-n.lastArrival,i=n.envelope,a=r+n.coatRecovery;n.exposure+=1/24;let o=a>=d;if(n.coatSpread=o?0:_(n,r),n.uniforms.tImpact.value.copy(e.point).sub(n.center),o)n.coatSpreadGoal=0,n.coatRecovery=0,i.tImpact.value.copy(n.uniforms.tImpact.value),i.tNormal.value.copy(e.normal),i.tIncoming.value.copy(e.direction);else{let t=r>u;n.coatSpreadGoal=t?n.coatSpread:Math.min(1,n.coatSpreadGoal+.043),n.coatRecovery=t?a:Math.max(0,n.coatRecovery-.13),i.tImpact.value.lerp(n.uniforms.tImpact.value,.34),i.tNormal.value.lerp(e.normal,.34).normalize(),i.tIncoming.value.lerp(e.direction,.34).normalize()}n.lastArrival=t,n.impact.copy(e.point),n.normal.copy(e.normal),n.incoming.copy(e.direction),e.generation>n.arrivedGeneration&&(n.arrivedGeneration=e.generation,ae++,t>=H&&(H=t))}function ot(e,t){let n=t-e.birth;if(e.age=n,n<0||n>=(e.targetIndex<0?1:2))return e.opacity=0,!1;let r=n-e.delay,i=e.seed*Math.PI*2,a=e.position;if(e.arrived=e.targetIndex>=0&&r>=0,e.targetIndex<0){let t=Math.max(0,n-.55),r=2/.2025,o=n*12-r*t*t,s=12-2*r*t,c=h(.55,1,n),l=m((n-.55)/.45,0,1),u=6*l*(1-l)/.45,d=e.birth*6.7-n*4.5,f=.035+.07*o,p=.07*s;a.copy(T).addScaledVector(e.direction,o),a.addScaledVector(e.side,Math.sin(d)*f+Math.cos(i)*c*.55).addScaledVector(e.up,Math.cos(d*.83)*f*.65+Math.sin(i)*c*.35),A.set(0,1,0).addScaledVector(e.direction,-e.direction.y),a.addScaledVector(A,c*.45),e.velocity.copy(e.direction).multiplyScalar(s),e.velocity.addScaledVector(e.side,-4.5*Math.cos(d)*f+Math.sin(d)*p+Math.cos(i)*u*.55),e.velocity.addScaledVector(e.up,3.735*Math.sin(d*.83)*f*.65+Math.cos(d*.83)*p*.65+Math.sin(i)*u*.35).addScaledVector(A,u*.45),e.radius=(.3+.085*o)*Math.max(.72,.94+.22*Math.sin(e.birth*8.3-n*3)+.12*Math.sin(e.birth*13+n*3))*(1-.45*c),e.heat=1-h(.55,.95,n),e.kind=e.heat<.14?11:0}else if(r<0){let t=Math.min(10,n*12),r=e.birth*6.7-n*4.5,o=Math.max(0,n-.92);a.copy(T).addScaledVector(e.direction,t);let s=.035+.07*t;a.addScaledVector(e.side,Math.sin(r)*s+Math.cos(i)*o*.8).addScaledVector(e.up,Math.cos(r*.83)*s*.65+Math.sin(i)*o*.5),a.y+=o*o*.35,e.velocity.copy(e.direction).multiplyScalar(n<10/12?12:0),e.velocity.y+=o*.7,e.radius=(.3+.085*t)*Math.max(.72,.94+.22*Math.sin(e.birth*8.3-n*3)+.12*Math.sin(e.birth*13+n*3)),e.heat=1-h(.48,1.25,n),e.kind=e.heat<.14?11:0}else{let t=K[e.targetIndex];if(A.copy(e.surfaceSide).multiplyScalar(Math.cos(i)).addScaledVector(e.surfaceUp,Math.sin(i)).normalize(),t.shape){a.copy(e.point).addScaledVector(e.normal,.28),j.copy(e.normal),M.copy(A);let n=r*3.3;for(let e=0;e<4&&n>1e-6;e++){let e=n,r=-1;for(let n=0;n<3;n++){if(Math.abs(j.getComponent(n))>.5||Math.abs(M.getComponent(n))<1e-8)continue;let i=M.getComponent(n),o=((i>0?1.48:-1.48)-(a.getComponent(n)-t.center.getComponent(n)))/i;o>=-1e-7&&o<e&&(e=Math.max(0,o),r=n)}if(a.addScaledVector(M,e),n-=e,r<0)break;let i=Math.sign(M.getComponent(r)),o=Math.abs(M.getComponent(r));M.setComponent(r,0).addScaledVector(j,-o).normalize(),j.set(0,0,0).setComponent(r,i),a.setComponent(r,t.center.getComponent(r)+i*1.48)}a.addScaledVector(j,Math.max(0,r-.65)*.8),e.velocity.copy(M).multiplyScalar(1.6).addScaledVector(j,.7)}else{let n=Math.min(1.9,r*3.7);j.copy(e.normal).multiplyScalar(Math.cos(n)).addScaledVector(A,Math.sin(n)),a.copy(t.center).addScaledVector(j,1.24+.32*h(0,.38,r)+Math.max(0,r-.65)*.8),e.velocity.copy(A).multiplyScalar(1.6).addScaledVector(j,.7)}let n=Math.max(0,r-.25);a.addScaledVector(e.direction,n*2.8),a.y+=r*r*.22,e.velocity.addScaledVector(e.direction,2.8),e.velocity.y+=r*.44,e.radius=(.32+.6*h(0,.65,r)+.12*r)*(.91+.15*Math.sin(i+r*6));let o=Math.min(1.48,2-e.delay-.25);e.heat=1-h(Math.min(.4,o*.3),o,r),e.kind=e.heat<.14?11:3}return e.opacity=(1-(e.targetIndex<0?h(.65,1,n):h(1.25,2,n)))*(.48+.52*h(.04,.25,e.heat)),!0}let st=`${v}
uniform vec3 uTarget[2];
varying vec3 vWP,vN;varying float vHeat,vErode,vSeed;
void main(){
	if(length(vWP-uTarget[0])<1.202)discard;
	vec3 boxDistance=abs(vWP-uTarget[1])-vec3(1.202);
	if(max(boxDistance.x,max(boxDistance.y,boxDistance.z))<0.)discard;
	float n=noise3(vWP*2.8+vec3(vSeed*9.));
	if(n<vErode*1.1)discard;
	vec3 fire;float emit;
	vec3 color=flameColor(vHeat,toonShade(vN),toneAt(vWP),fire,emit);
	if(uBloom>.5)color=fire*emit*.72;
	gl_FragColor=vec4(color,1.);
#include <colorspace_fragment>
}`,ct=[[0,0],[3,3],[11,11]],Z=[];for(let[e,n]of ct){let r=W(`
uniform vec3 uSource;uniform vec3 uTarget[2];
attribute vec4 aA,aDir,aSide,aPoint,aNormal,aSurf;
struct Rec{vec3 pos;float radius,heat,age;bool live,arrived;};
Rec evalRec(){
	Rec r;r.pos=vec3(0.);r.radius=0.;r.heat=1.;r.age=uTime-aA.x;r.live=false;r.arrived=false;
	if(aA.x<-50.||r.age<0.||r.age>=2.)return r;
	float age=r.age,delay=aA.y,phase=aA.z*6.2831853,after=age-delay;
	int ti=int(floor(aA.w+.5));
	vec3 dir=aDir.xyz,side=aSide.xyz,up=cross(dir,side);
	r.live=true;
	if(ti<0){
		// Empty fire never parks at the range limit: drift and erosion end together.
		if(age>=1.){r.live=false;return r;}
		float late=max(0.,age-.55),distance=age*12.-(2./(.45*.45))*late*late;
		float fan=sm(.55,1.,age),roll=aA.x*6.7-age*4.5,spread=.035+.07*distance;
		vec3 p=uSource+dir*distance;
		p+=side*(sin(roll)*spread+cos(phase)*fan*.55)+up*(cos(roll*.83)*spread*.65+sin(phase)*fan*.35);
		p+=(vec3(0.,1.,0.)-dir*dir.y)*fan*.45;
		r.radius=(.30+.085*distance)*max(.72,.94+.22*sin(aA.x*8.3-age*3.)+.12*sin(aA.x*13.+age*3.))*mix(1.,.55,fan);
		r.heat=1.-sm(.55,.95,age);
		r.pos=p;
	}else if(after<0.){
		float distance=min(10.,age*12.),roll=aA.x*6.7-age*4.5,tail=max(0.,age-.92);
		vec3 p=uSource+dir*distance;
		float spread=.035+.07*distance;
		p+=side*(sin(roll)*spread+cos(phase)*tail*.8)+up*(cos(roll*.83)*spread*.65+sin(phase)*tail*.5);
		p.y+=tail*tail*.35;
		r.radius=(.30+.085*distance)*max(.72,.94+.22*sin(aA.x*8.3-age*3.)+.12*sin(aA.x*13.+age*3.));
		r.heat=1.-sm(.48,1.25,age);
		r.pos=p;
	}else{
		r.arrived=true;
		vec3 center=uTarget[ti],normal=aNormal.xyz,surfUp=cross(normal,aSurf.xyz);
		// Distribute births around the full contact tangent plane, including top/bottom.
		// The golden-angle birth phase and different ages prevent a synchronized bead ring.
		vec3 sc=normalize(aSurf.xyz*cos(phase)+surfUp*sin(phase)),p;
		if(ti==0){
			float arc=min(1.9,after*3.7);
			vec3 s2=normal*cos(arc)+sc*sin(arc);
			p=center+s2*(1.24+.32*sm(0.,.38,after)+max(0.,after-.65)*.8);
		}else{
			p=aPoint.xyz+normal*.28;
			vec3 s2=normal,s3=sc;
			float remaining=after*3.3;
			for(int fold=0;fold<4;fold++){
				if(remaining<=1e-6)break;
				float stepLength=remaining;int axis=-1;
				for(int k=0;k<3;k++){
					if(abs(s2[k])>.5||abs(s3[k])<1e-8)continue;
					float v=s3[k],edge=((v>0.?1.48:-1.48)-(p[k]-center[k]))/v;
					if(edge>=-1e-7&&edge<stepLength){stepLength=max(0.,edge);axis=k;}
				}
				p+=s3*stepLength;remaining-=stepLength;
				if(axis<0)break;
				float sgn=sign(s3[axis]),across=abs(s3[axis]);
				s3[axis]=0.;s3=normalize(s3-s2*across);
				s2=vec3(0.);s2[axis]=sgn;
				p[axis]=center[axis]+sgn*1.48;
			}
			p+=s2*max(0.,after-.65)*.8;
		}
		float downstream=max(0.,after-.25);
		p+=dir*downstream*2.8;p.y+=after*after*.22;
		r.radius=(.32+.6*sm(0.,.65,after)+.12*after)*(.91+.15*sin(phase+after*6.));
		float coolEnd=min(1.48,2.-delay-.25);
		r.heat=1.-sm(min(.4,coolEnd*.3),coolEnd,after);
		r.pos=p;
	}
	return r;
}

uniform float uMode;
varying vec3 vWP,vN;varying float vHeat,vErode,vSeed;
vec3 gC;float gR,gStretch;vec3 gDir;
vec3 outsideProps(vec3 p){
	vec3 s=p-uTarget[0];float d=length(s);
	if(d<1.215)p=uTarget[0]+s/max(d,.00001)*1.215;
	vec3 q=p-uTarget[1],a=abs(q);
	if(max(a.x,max(a.y,a.z))<1.215){
		if(a.x>=a.y&&a.x>=a.z)q.x=(q.x<0.?-1.:1.)*1.215;
		else if(a.y>=a.z)q.y=(q.y<0.?-1.:1.)*1.215;
		else q.z=(q.z<0.?-1.:1.)*1.215;
		p=uTarget[1]+q;
	}
	return p;
}
vec3 shapeAt(vec3 u){
	vec3 wp=gC+u*gR;
	float n1=noise3(wp*2.3+vec3(0.,-uTime*.55,0.));
	float n2=noise3(wp*3.7-vec3(uTime*.3)+vec3(3.1));
	float c=sin(wp.x*3.1+uTime*1.3)*sin(wp.y*2.8-uTime*1.1)*sin(wp.z*3.2+uTime*.9);
	vec3 q=u*(1.+(n1-.5)*.55+(n2-.5)*.18+c*.14);
	q+=gDir*dot(q,gDir)*gStretch;
	return outsideProps(gC+q*gR)-gC;
}
void main(){
	Rec r=evalRec();
	bool cold=r.heat<.14;
	bool pass=r.live&&(uMode<0.|| (uMode<1.?(!cold&&!r.arrived):uMode<5.?(!cold&&r.arrived):cold));
	if(!pass){gl_Position=vec4(2.,2.,2.,1.);vWP=vec3(0.);vN=vec3(0.,1.,0.);vHeat=0.;vErode=1.;vSeed=0.;return;}
	gC=r.pos;gR=r.radius;gDir=aDir.xyz;gStretch=r.arrived?0.:(aA.w<-.5?mix(1.1,.1,sm(.55,1.,r.age)):1.1);
	vec3 u=normalize(position);
	vec3 t1=normalize(cross(u,abs(u.y)>.98?vec3(1.,0.,0.):vec3(0.,1.,0.))),t2=cross(u,t1);
	vec3 o=shapeAt(u),dx=shapeAt(normalize(u+t1*.05))-o,dy=shapeAt(normalize(u+t2*.05))-o;
	vec3 p=gC+o;
	vN=normalize(cross(dx,dy));vWP=p;vHeat=r.heat;vErode=aA.w<-.5?sm(.65,1.,r.age):sm(1.25,2.,r.age);vSeed=aA.z;
	gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`,st,{side:t.FrontSide});Object.assign(r.uniforms,{uMode:{value:n},uSource:{value:T},uTarget:{value:[K[0].center,K[1].center]}}),Z.push(G(e,X,r))}let lt=`${v}
uniform float tShape,tCool;
varying vec3 vP,vN;varying float vCover,vHeat,vShow,vOther;
void main(){
	if(max(vShow,vOther)<.5||vCover<.03)discard;
	// The live box coating is continuous. Erosion starts when its fuel cools away.
	float erosion=tShape<.5?1.:sm(.14,.60,tCool);
	if(vCover*1.35<noise3(vP*3.1)*.9*erosion)discard;
	vec3 fire;float emit;
	vec3 color=flameColor(vHeat,toonShade(vN),toneAt(vP+vec3(2.7)),fire,emit);
	if(uBloom>.5)color=fire*emit*.72;
	gl_FragColor=vec4(color,1.);
#include <colorspace_fragment>
}`;for(let e of K){e.envelope={tShape:{value:e.shape},tActive:{value:0},tOpening:{value:0},tCool:{value:0},tNormal:{value:new t.Vector3(-1,0,0)},tIncoming:{value:new t.Vector3(1,0,0)},tImpact:{value:new t.Vector3}};let n=U(e.shape?new t.BoxGeometry(2.4,2.4,2.4,10,10,10):new t.SphereGeometry(1.2,40,28));if(e.shape){let e=n.attributes.position,t=n.attributes.normal;for(let n=0;n<e.count;n++)A.fromBufferAttribute(e,n),A.set(Math.sign(A.x)*(Math.abs(A.x)/1.2)**4,Math.sign(A.y)*(Math.abs(A.y)/1.2)**4,Math.sign(A.z)*(Math.abs(A.z)/1.2)**4).normalize(),t.setXYZ(n,A.x,A.y,A.z)}e.shells=[[7,0],[11,1]].map(([r,i])=>{let a=W(`uniform float tShape,tActive,tOpening,tCool,uEnvMode;uniform vec3 tImpact,tIncoming,tNormal;
varying vec3 vP,vN;varying float vCover,vHeat,vShow,vOther;
void main(){
	vec3 p=position;
	vec3 n=tShape<.5?normalize(p):normal;
	float cover;
	// Continuous backing reaches around the sides to bridge the separated rolling lobes.
	// Only the downstream cap and the receding outer edge remain open.
	if(tShape<.5){float facing=dot(normalize(p),tNormal);cover=sm(.8-tOpening*1.72,1.-tOpening*1.65,facing);}
	else{float along=dot(p-tImpact,tIncoming),radial=length(p-tImpact);cover=(1.-sm(1.7,2.6,along))*(1.-sm(.45+tOpening*2.9,.8+tOpening*3.2,radial));}
	float lift=max(0.,tCool-.25);lift=lift*lift*.3;
	float rolling=sin(p.x*2.3+p.y*3.1-uTime*3.4+sin(p.z*3.))*sin(p.z*2.7-p.y*1.8+uTime*2.6);
float thickness=(.26+pow(.5+rolling*.5,2.)*.36+.08*(.5+.5*sin(p.y*5.+p.z*2.-uTime*4.)))*(.7+tOpening*.3);
	float strength=cover*tActive;
	float heat=(1.-sm(.12,.95,tCool))*(.72+.17*rolling);
	vCover=strength;vHeat=heat;vShow=uEnvMode<.5?step(.14,heat):step(heat,.1399);
	vOther=uEnvMode<0.?step(heat,.1399):0.;
	// Keep the box coating attached where coverage ends; sphere shaping stays unchanged.
	float attachment=tShape<.5?sm(.02,.5,strength):sm(.03,1.,strength);
	vec3 out_=p+n*thickness*attachment+vec3(0.,lift,0.);
	vP=out_;vN=n;
	gl_Position=projectionMatrix*modelViewMatrix*vec4(out_,1.);
}`,lt,{side:t.FrontSide});Object.assign(a.uniforms,e.envelope,{uEnvMode:{value:i}});let o=G(r,n,a);return o.position.copy(e.center),o.visible=!1,o})}function ut(e,n){let r=U(new t.BufferGeometry),i=e*(n+1)*2,a=new Float32Array(i*3),o=[];for(let t=0;t<e;t++)for(let e=0;e<=n;e++){let r=t*(n+1)*2+e*2;for(let i=0;i<2;i++)a.set([e/n,t,i],(r+i)*3);e<n&&o.push(r,r+2,r+1,r+1,r+2,r+3)}return r.setAttribute(`position`,new t.BufferAttribute(new Float32Array(i*3),3)),r.setAttribute(`aRib`,new t.BufferAttribute(a,3)),r.setIndex(o),r}let dt=function(e,n,r,i,a){let o=W(`uniform float rLife;${Object.keys(a).map(e=>`uniform vec3 `+e+`;`).join(``)}attribute vec3 aRib;varying vec2 vUv;varying float vLife;void main(){float f=aRib.x,b=aRib.y,k=aRib.z;vec3 c;${i}vUv=vec2(f,k);vLife=rLife;gl_Position=projectionMatrix*modelViewMatrix*vec4(c,1.);}`,`varying vec2 vUv;varying float vLife;void main(){float a=(1.-sm(.07,.5,abs(vUv.y-.5)))*sin(vUv.x*3.14159)*vLife;if(a<.004)discard;gl_FragColor=vec4(mix(uFire,vec3(1.,.83,.36),.7)*1.5,a);
#include <colorspace_fragment>
}`,{transparent:!0,depthWrite:!1,blending:t.AdditiveBlending});return o.uniforms.rLife={value:0},Object.assign(o.uniforms,a),G(e,ut(n,r),o).renderOrder=5,o}(1,3,24,`float angle=f*6.2831853+uTime*8.+b*2.0943951,rad=.23-f*.12;c=uSource+uDir*f*.7+uSide*cos(angle)*rad+uUpDir*sin(angle)*rad+uUpDir*(k-.5)*.035;`,{uSource:{value:T},uDir:{value:D},uSide:{value:O},uUpDir:{value:k}});function Q(){b.uTime.value=F,i.scale.setScalar(c.size),r.visible=!L&&F<I+2,o.forEach((e,t)=>{e.visible=s[t]&&(R<0||R===t)});let e=R<0&&s[0]&&s[3]&&s[11];for(let t=0;t<Z.length;t++)Z[t].visible=!e||t===0,Z[t].material.uniforms.uMode.value=e&&t===0?-1:ct[t][1];let t=R<0&&s[7]&&s[11];for(let e of K){let n=F-e.lastArrival,r=n+e.coatRecovery,i=n>=0&&r<d,a=e.envelope;for(let n=0;n<e.shells.length;n++){let r=e.shells[n];r.visible=i&&(!t||n===0),r.material.uniforms.uEnvMode.value=t&&n===0?-1:n}i&&(a.tActive.value=1-h(.12,d,r),a.tOpening.value=_(e,n),a.tCool.value=r),e.uniforms.tHeat.value=Math.min(1,e.exposure)*(1-h(.35,1.8,F-e.lastArrival)),e.uniforms.tSoot.value=Math.min(1,e.exposure/2.8),e.heatMark.visible=e.uniforms.tHeat.value>0,e.sootMark.visible=e.uniforms.tSoot.value>0}if(dt.uniforms.rLife.value=Math.max(0,h(0,.06,F)*(Number.isFinite(I)?1-h(I,I+.1,F):1)),o[1].children[0].visible=dt.uniforms.rLife.value>0,Y.dirty){for(let e of[`aA`,`aDir`,`aSide`,`aPoint`,`aNormal`,`aSurf`])X.attributes[e].needsUpdate=!0;Y.dirty=!1}}function en(e={}){if(!L){for(let t of[`size`,`speed`])Number.isFinite(e[t])&&(c[t]=m(e[t],.25,2));typeof e.color==`string`&&/^#[0-9a-f]{6}$/i.test(e.color)&&(c.color=e.color),b.uFire.value.set(c.color),Q()}}let $={group:r,layers:a.slice(),lifecycle:{start:l,end:2},get settings(){return{...c}},get elapsed(){return F},get finished(){return L||F>=I+2},get phase(){return $.finished?`finished`:Number.isFinite(I)?`ending`:F<l?`starting`:`active`},get particleCount(){return 0},setAim:function(e){if(L)return;let t=Array.isArray(e)?e:[e?.x,e?.y,e?.z];t.length<3||!t.slice(0,3).every(Number.isFinite)||(i.updateWorldMatrix(!0,!1),M.set(t[0],t[1],t[2]),i.worldToLocal(M),ce(M),Q())},setOptions:en,dispose:function(){if(!L){L=!0,r.visible=!1;for(let e of w)e.owners.delete($),e.owners.size||(e.dispose(),e.byScene.delete(e.scene));w.clear();for(let e of x)e.dispose();for(let e of S)e.dispose();for(let e of C)e.dispose();r.removeFromParent(),r.clear(),p.delete($)}},update(e){if(L||!Number.isFinite(e)||e<0||$.finished)return;let t=I+2,n=F+e*c.speed,r=Number.isFinite(t)&&n>=t-1e-8?t:Math.min(t,n);if(Number.isFinite(r)&&Number.isSafeInteger(Math.ceil(r*24))){if(r>F){let e=Math.max(z,Math.ceil((r-2)*24)),t=Math.ceil(Math.min(r,I)*24)-1;for(let n=e;n<=t;n++){let e=n/24;e<0||e>=I||it(e)}for(z=Math.max(z,t+1);q.length&&q[0].time<=r;){let e=nt(),t=e.record,n=e.time;J.push(e),r-t.birth>=2||(de++,at(t,n))}}F=r,Math.floor(r*24+1e-8),Q()}},stop(){L||Number.isFinite(I)||(I=F,Q())},hit(){$.stop()},reset(){if(!L){F=0,I=1/0,z=0,re=0,ie=0,B++,H=-100,ae=0,oe=0,de=0,q.length=0,J.length=0,J.push(...ue);for(let e of le)e.birth=-100,e.id=-1,e.opacity=0,e.arrived=!1;for(let e of K)e.exposure=0,e.lastArrival=-100,e.coatSpread=e.coatSpreadGoal=e.coatRecovery=0,e.arrivedGeneration=-1,e.impact.set(0,0,0),e.normal.set(-1,0,0),e.incoming.set(1,0,0),e.frameNormal.set(-1,0,0),e.frameSide.set(0,0,1),e.frameUp.set(0,1,0),e.uniforms.tImpact.value.set(0,0,0);rt();for(let e of[`aA`,`aDir`,`aSide`,`aPoint`,`aNormal`,`aSurf`]){let t=X.attributes[e];t.clearUpdateRanges(),t.addUpdateRange(0,t.array.length)}Q()}},setLayer(e=-1){if(!Number.isInteger(e)||e<-1||e>=o.length)throw RangeError(`Invalid layer index`);R=e,Q()},setLayerVisible(e,t){if(!Number.isInteger(e)||e<0||e>=o.length)throw RangeError(`Invalid layer index`);s[e]=!!t,Q()},render(e,t,n){if(L)return;let r=[];if(t.traverseVisible(e=>{let t=e.userData.animeFlameShield;t&&!t.finished&&r.push(t)}),!r.length){e.render(t,n);return}let i=f.get(e);i||(i=new WeakMap,f.set(e,i));let a=i.get(t);a||(a=y(e,t,i),i.set(t,a));for(let e of r)a.owners.add(e),p.get(e)?.add(a);a.render(t,n)}};return r.userData.animeFlameShield=$,r.userData.layerTypes=a.filter((e,t)=>e!==`reserved`&&t!==4),r.userData.propLayers=[`sphere`,`cube`],r.userData.flameAimTargets=K.map(e=>e.mesh),r.userData.flameAimRoot=i,r.userData.bounds={min:[-4.5,-.8,-7],max:[8,7,4],focus:[1,2.1,-1.5],cardFocus:[-.1,2.05,0]},Object.defineProperty(r.userData,"flameFlowDebug",{get(){let e=[],t=[];for(let n of le)if(n.birth>=0&&F-n.birth<2&&F>=n.birth){if(!ot(n,F))continue;let r={id:n.id,birth:n.birth,generation:n.generation,targetId:n.targetIndex>=0?K[n.targetIndex].id:null,position:n.position.toArray(),velocity:n.velocity.toArray(),heat:n.heat,arrived:n.arrived};e.push(r),n.heat<.14&&t.push({...r,branch:n.id%24})}return i.updateWorldMatrix(!0,!1),{hitTarget:V?.target.id??null,hitPoint:V?.point.toArray()??null,worldHitPoint:V?i.localToWorld(V.point.clone()).toArray():null,source:T.toArray(),aim:E.toArray(),direction:D.toArray(),distance:V?.distance??10,generation:B,contactArrivalCount:ae,lastContactAt:H,worldSource:i.localToWorld(T.clone()).toArray(),worldAim:i.localToWorld(E.clone()).toArray(),targetExposures:Object.fromEntries(K.map(e=>[e.id,e.exposure])),activeContacts:K.filter(e=>F-e.lastArrival<u).map(e=>e.id),birthRecords:e,smoke:{live:t.length,capacity:384,samples:t},volume:{renderer:`instanced-solid-blobs`,gpuRing:64,capacity:384,birthWrites:oe,pendingEvents:q.length,eventsProcessed:de,liveRecords:e.length}}}}),p.set($,w),i.traverse(e=>{e!==i&&(e.updateMatrix(),e.matrixAutoUpdate=!1)}),en(n),$},e})({},e).createAnimeFlameShieldEffect,n={id:`anime-flame-shield`,name:`烈焰繞流`,english:`Anime Flame Flow`,category:`beam`,color:`#ff761f`,description:`火焰撞上圓球或方塊，沿表面翻捲，最後散成濃煙。`,tags:`火焰 圓球 方塊 瞄準 動漫 卡通 繞流 火柱 煙霧 Anime Flame Flow sphere cube aim fire smoke toon`,schools:[`fire`],kind:7,variant:0,seed:261109,duration:6.25,burst:!1,maxParticles:0,defaultDensity:1,previewTime:2,thumbnailTime:2,previewActiveDuration:4,lifecycle:{start:.25,end:2},renderStyle:`toon`},r={color:`#ff761f`,size:1,speed:1};function i(e={}){return t(n,{...r,...e})}export{i as default,r as defaultOptions};