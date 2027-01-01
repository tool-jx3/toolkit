import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);function l(e,t,n,r){return typeof e==`number`&&Number.isFinite(e)?Math.min(n,Math.max(t,e)):r}let u=Object.freeze({colorA:`#00e5ff`,colorB:`#ff0055`,colorC:`#ffcc00`,colorD:`#0066ff`,hueShift:0,saturation:1.25,fireworkCount:36,scale:1,burstSize:1,glowIntensity:1,particleDensity:1,gravityDroop:1,launchSpread:1,speed:1,groundY:0,quality:`high`,seed:20261208,onComplete:null}),d=Object.freeze({openingEnd:.55,firstWaveEnd:1.75,climaxEnd:3.1,finaleEnd:4.35,duration:5}),f=Object.freeze([{id:`ground-launch-flash`,name:`地面發射口火光環`,phase:`0.00–3.58s`,role:`Flat ground-aligned radial mortar ignition ring grounding each launch tube on the floor`},{id:`mortar-muzzle-jet`,name:`砲口噴射氣流錐`,phase:`0.00–3.50s`,role:`Welded slender upward tapered volumetric muzzle thrust cone firing out of each ground launcher`},{id:`mortar-launch-sparks`,name:`發射口濺射火星`,phase:`0.00–3.88s`,role:`Velocity-stretched low-altitude ballistic fountain sparks spraying from mortar launch points`},{id:`rocket-comet-heads`,name:`升空煙火彈彗星核`,phase:`0.00–3.72s`,role:`Incandescent teardrop comet head tracking each shell upward along its curved trajectory`},{id:`rocket-ascent-trails`,name:`升空流光拖尾帶`,phase:`0.00–4.18s`,role:`Curved 3D camera-facing tapered luminous ribbons tracing every rising rocket path`},{id:`rocket-trail-smoke`,name:`升空煙霧流縷`,phase:`0.02–4.58s`,role:`Continuous curved FBM-feathered smoke ribbons trailing softly behind every rising rocket`},{id:`burst-ignition-flash`,name:`爆心瞬發白熱核`,phase:`0.48–4.85s`,role:`Zero-delay incandescent detonation core flash with sustained luminous radiant heart`},{id:`burst-anamorphic-flare`,name:`爆心星芒十字光刺`,phase:`0.48–4.15s`,role:`Sharp anisotropic 6-point diamond lens-star spike snapping rapidly at detonation instant`},{id:`burst-shock-ring`,name:`綻放衝擊光暈環`,phase:`0.48–3.98s`,role:`Brief organic broken translucent atmospheric vapor puff expanding swiftly from epicenter`},{id:`chrysanthemum-rays`,name:`菊花綻放主光針帶`,phase:`0.48–4.98s`,role:`Curved 3D ballistic needle ribbons forming the iconic razor-crisp anime bursts`},{id:`willow-droop-filaments`,name:`垂柳金絲長尾簾`,phase:`0.58–5.00s`,role:`Long slow-fading weeping golden/silver cascades drooping gracefully under gravity`},{id:`pistil-inner-crown`,name:`雙重花蕊內環珠串`,phase:`0.49–4.96s`,role:`Compact contrasting-hue inner pistil shell burst nested inside outer chrysanthemum crowns`},{id:`trail-glitter-stardust`,name:`光跡閃爍星塵微粒`,phase:`0.50–5.00s`,role:`Ultra-fine high-density twinkling glitter powder clinging tightly along hero ray wakes`},{id:`crackle-tip-subbursts`,name:`末梢噼啪二次星爆`,phase:`1.00–5.00s`,role:`Delayed secondary micro-pop spark clusters snapping outward near outer ray tips`},{id:`stylized-crescent-embers`,name:`風格化星月殘火片`,phase:`0.62–5.00s`,role:`Delicate anime pinpoint star glints & rare tiny warm amber crescents drifting through sky`},{id:`burst-illuminated-clouds`,name:`焰光照亮夜空煙雲`,phase:`0.52–5.00s`,role:`Soft painterly volumetric night clouds rim-lit from behind by each overhead firework core`},{id:`sky-ambient-halo`,name:`夜空染彩漫射光暈`,phase:`0.48–4.98s`,role:`Soft localized colored atmospheric sky radiance & warm core glow framing each burst`},{id:`ground-sky-bounce`,name:`地面焰光漫反射影`,phase:`0.48–4.98s`,role:`Soft colored overhead firework light reflection pulsing across the 3D ground plane`}]);function p(e){let t=e>>>0;return()=>{t=t+0x6d2b79f5|0;let e=Math.imul(t^t>>>15,1|t);return(((e=e+Math.imul(e^e>>>7,61|e)^e)^e>>>14)>>>0)/4294967296}}function m(e,t,n){return Math.min(n,Math.max(t,e))}function h(e){if(e===`low`)return .4;if(e===`medium`)return .65;if(e===`auto`){let e=typeof navigator<`u`&&/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent||``),t=typeof navigator<`u`&&navigator.hardwareConcurrency||4;return e||t<=2?.45:t<=4?.7:1}return 1}let g=Object.freeze([{id:0,launchTime:0,flightDur:.48,burstDur:1.55,launchPos:[-13.5,0,-3.8],burstPos:[-20,19.5,-4.5],curveOffset:[-1.8,.5,.6],radius:7.4,palette:4,pistilPalette:0,archetype:`chrysanthemum`,rays:130,willow:0,pistil:48,glitter:260,crackle:72,embers:16,clouds:6},{id:1,launchTime:.03,flightDur:.5,burstDur:1.62,launchPos:[-6.4,0,-1.8],burstPos:[-9.8,16.2,-2.2],curveOffset:[1.5,.4,-.5],radius:8.6,palette:0,pistilPalette:2,archetype:`chrysanthemum`,rays:168,willow:28,pistil:64,glitter:420,crackle:96,embers:18,clouds:6},{id:2,launchTime:.06,flightDur:.52,burstDur:1.65,launchPos:[.4,0,-4.8],burstPos:[1.2,23.8,-5.8],curveOffset:[-1.6,.6,.5],radius:8.2,palette:2,pistilPalette:1,archetype:`willow`,rays:132,willow:112,pistil:52,glitter:300,crackle:96,embers:18,clouds:6},{id:3,launchTime:.1,flightDur:.48,burstDur:1.58,launchPos:[6.8,0,-2],burstPos:[11.6,19.2,-2.6],curveOffset:[-1.4,.4,.6],radius:7.8,palette:3,pistilPalette:0,archetype:`cobalt-needle`,rays:148,willow:0,pistil:52,glitter:280,crackle:76,embers:16,clouds:6},{id:4,launchTime:.14,flightDur:.52,burstDur:1.72,launchPos:[13.2,0,-1.4],burstPos:[21.2,15.8,-2],curveOffset:[1.7,.4,-.5],radius:7.8,palette:2,pistilPalette:2,archetype:`willow`,rays:124,willow:108,pistil:48,glitter:280,crackle:92,embers:18,clouds:6},{id:5,launchTime:.22,flightDur:.54,burstDur:1.62,launchPos:[-2.8,0,1.4],burstPos:[-3.4,13.8,1.8],curveOffset:[1.2,.4,-.4],radius:8.8,palette:1,pistilPalette:2,archetype:`chrysanthemum`,rays:176,willow:24,pistil:72,glitter:420,crackle:96,embers:18,clouds:6},{id:6,launchTime:.3,flightDur:.56,burstDur:1.58,launchPos:[-10.8,0,-6.2],burstPos:[-15.8,25,-7.2],curveOffset:[1.3,.5,.5],radius:6.4,palette:5,pistilPalette:0,archetype:`pastel-crown`,rays:108,willow:0,pistil:40,glitter:240,crackle:64,embers:14,clouds:5},{id:7,launchTime:.38,flightDur:.54,burstDur:1.62,launchPos:[9.8,0,1.2],burstPos:[15.4,13.6,1.4],curveOffset:[-1.4,.4,.4],radius:8,palette:1,pistilPalette:0,archetype:`chrysanthemum`,rays:152,willow:26,pistil:58,glitter:340,crackle:84,embers:16,clouds:6},{id:8,launchTime:.68,flightDur:.56,burstDur:1.68,launchPos:[-15.2,0,-1.6],burstPos:[-23,14.5,-2],curveOffset:[-1.6,.4,.5],radius:7.6,palette:2,pistilPalette:1,archetype:`willow`,rays:118,willow:104,pistil:44,glitter:260,crackle:88,embers:16,clouds:5},{id:9,launchTime:.76,flightDur:.58,burstDur:1.64,launchPos:[-5,0,-6.5],burstPos:[-6.8,25.4,-7.8],curveOffset:[1.5,.5,-.5],radius:7.4,palette:3,pistilPalette:0,archetype:`cobalt-needle`,rays:136,willow:0,pistil:48,glitter:260,crackle:72,embers:16,clouds:5},{id:10,launchTime:.84,flightDur:.56,burstDur:1.68,launchPos:[4.2,0,-6],burstPos:[7.4,24.8,-7],curveOffset:[-1.5,.5,.4],radius:7.6,palette:4,pistilPalette:2,archetype:`chrysanthemum`,rays:136,willow:0,pistil:48,glitter:280,crackle:76,embers:16,clouds:5},{id:11,launchTime:.94,flightDur:.54,burstDur:1.6,launchPos:[14.8,0,-5.2],burstPos:[22.4,22.8,-6.2],curveOffset:[1.6,.5,-.4],radius:7.2,palette:5,pistilPalette:0,archetype:`pastel-crown`,rays:116,willow:0,pistil:42,glitter:260,crackle:68,embers:14,clouds:5},{id:12,launchTime:1.04,flightDur:.58,burstDur:1.72,launchPos:[-.8,0,-2.4],burstPos:[-.6,19.6,-2.8],curveOffset:[1.8,.5,.5],radius:9.2,palette:0,pistilPalette:1,archetype:`chrysanthemum`,rays:174,willow:42,pistil:68,glitter:460,crackle:104,embers:18,clouds:6},{id:13,launchTime:1.14,flightDur:.56,burstDur:1.68,launchPos:[-11.8,0,.8],burstPos:[-17.6,12.6,1],curveOffset:[-1.3,.4,-.5],radius:8.2,palette:1,pistilPalette:2,archetype:`chrysanthemum`,rays:156,willow:28,pistil:60,glitter:360,crackle:88,embers:16,clouds:6},{id:14,launchTime:1.38,flightDur:.6,burstDur:1.72,launchPos:[-13,0,-4.2],burstPos:[-20.4,23.6,-5],curveOffset:[-1.8,.5,.5],radius:8.2,palette:4,pistilPalette:1,archetype:`chrysanthemum`,rays:162,willow:0,pistil:62,glitter:420,crackle:88,embers:18,clouds:6},{id:15,launchTime:1.5,flightDur:.58,burstDur:1.58,launchPos:[-8.2,0,-6.2],burstPos:[-13.2,24.4,-6.8],curveOffset:[1,.4,-.5],radius:6.2,palette:5,pistilPalette:0,archetype:`pastel-crown`,rays:118,willow:0,pistil:46,glitter:320,crackle:68,embers:14,clouds:5},{id:16,launchTime:1.24,flightDur:.64,burstDur:2.02,launchPos:[2.4,0,.8],burstPos:[5.4,14.2,1.2],curveOffset:[-1.5,.5,.6],radius:12,palette:1,pistilPalette:2,archetype:`chrysanthemum`,rays:310,willow:48,pistil:168,glitter:1120,crackle:160,embers:28,clouds:8},{id:17,launchTime:1.44,flightDur:.62,burstDur:2.05,launchPos:[-5.6,0,3],burstPos:[-9.2,13.8,3.6],curveOffset:[1.4,.4,-.6],radius:13.2,palette:0,pistilPalette:4,archetype:`chrysanthemum`,rays:348,willow:56,pistil:164,glitter:2150,crackle:188,embers:30,clouds:9},{id:18,launchTime:1.56,flightDur:.58,burstDur:1.72,launchPos:[8.4,0,-2.6],burstPos:[14.8,22.8,-3],curveOffset:[-1.3,.5,.5],radius:8.8,palette:3,pistilPalette:0,archetype:`cobalt-needle`,rays:204,willow:0,pistil:76,glitter:460,crackle:96,embers:18,clouds:6},{id:19,launchTime:1.62,flightDur:.58,burstDur:1.92,launchPos:[14.2,0,-1],burstPos:[22.8,15.6,-1.4],curveOffset:[1.4,.4,.4],radius:9.4,palette:2,pistilPalette:2,archetype:`willow`,rays:192,willow:148,pistil:78,glitter:540,crackle:128,embers:22,clouds:8},{id:20,launchTime:1.68,flightDur:.62,burstDur:1.68,launchPos:[-1.2,0,-8.5],burstPos:[-1.4,26.8,-9.5],curveOffset:[1.6,.5,.4],radius:8.2,palette:3,pistilPalette:4,archetype:`cobalt-needle`,rays:164,willow:0,pistil:58,glitter:360,crackle:84,embers:16,clouds:5},{id:21,launchTime:1.74,flightDur:.56,burstDur:1.76,launchPos:[-16.2,0,1],burstPos:[-23.4,13,1.2],curveOffset:[-1.3,.3,-.5],radius:7.4,palette:2,pistilPalette:0,archetype:`willow`,rays:124,willow:108,pistil:48,glitter:320,crackle:92,embers:16,clouds:6},{id:22,launchTime:1.82,flightDur:.54,burstDur:1.62,launchPos:[11.6,0,2.8],burstPos:[16.8,10.6,3.4],curveOffset:[-1,.3,.4],radius:6.8,palette:1,pistilPalette:2,archetype:`chrysanthemum`,rays:132,willow:20,pistil:52,glitter:340,crackle:80,embers:14,clouds:5},{id:23,launchTime:1.96,flightDur:.88,burstDur:1.84,launchPos:[-4.2,0,-7.2],burstPos:[-15.8,24.4,-6.2],curveOffset:[2.8,.6,.5],radius:9.2,palette:4,pistilPalette:0,archetype:`chrysanthemum`,rays:178,willow:42,pistil:68,glitter:440,crackle:96,embers:18,clouds:6},{id:24,launchTime:2.02,flightDur:.92,burstDur:1.96,launchPos:[-1,0,-7.8],burstPos:[.4,24.6,-5.8],curveOffset:[-2.4,.6,-.5],radius:12.2,palette:2,pistilPalette:1,archetype:`willow`,rays:210,willow:260,pistil:86,glitter:680,crackle:176,embers:26,clouds:8},{id:25,launchTime:2.1,flightDur:.9,burstDur:1.84,launchPos:[3.2,0,-7],burstPos:[13.2,18.8,-2.4],curveOffset:[-2,.5,.5],radius:10.2,palette:0,pistilPalette:2,archetype:`chrysanthemum`,rays:214,willow:98,pistil:80,glitter:720,crackle:128,embers:22,clouds:6},{id:26,launchTime:2.22,flightDur:.84,burstDur:1.78,launchPos:[7.6,0,-6.4],burstPos:[21.6,20.6,-2.6],curveOffset:[-1.8,.5,-.5],radius:9.4,palette:2,pistilPalette:0,archetype:`willow`,rays:158,willow:180,pistil:62,glitter:460,crackle:124,embers:20,clouds:6},{id:27,launchTime:2.34,flightDur:.8,burstDur:1.74,launchPos:[-9.2,0,-5.6],burstPos:[-22.4,18.4,-2.8],curveOffset:[2.2,.5,.4],radius:9.2,palette:0,pistilPalette:4,archetype:`chrysanthemum`,rays:172,willow:84,pistil:64,glitter:540,crackle:112,embers:20,clouds:6},{id:28,launchTime:2.48,flightDur:.74,burstDur:1.68,launchPos:[.8,0,-1],burstPos:[3.8,17.6,.8],curveOffset:[-1.4,.4,.5],radius:11.2,palette:1,pistilPalette:2,archetype:`chrysanthemum`,rays:236,willow:92,pistil:96,glitter:780,crackle:140,embers:24,clouds:7},{id:29,launchTime:2.62,flightDur:.68,burstDur:1.62,launchPos:[-6.4,0,1.4],burstPos:[-9.4,16.4,1.8],curveOffset:[1.5,.4,-.5],radius:10.6,palette:1,pistilPalette:0,archetype:`chrysanthemum`,rays:218,willow:88,pistil:88,glitter:660,crackle:132,embers:22,clouds:6},{id:30,launchTime:2.72,flightDur:.66,burstDur:1.56,launchPos:[-13.6,0,-1.2],burstPos:[-18.8,21.8,-1.6],curveOffset:[-1.2,.4,.4],radius:9.2,palette:2,pistilPalette:1,archetype:`willow`,rays:142,willow:164,pistil:56,glitter:420,crackle:116,embers:18,clouds:6},{id:31,launchTime:2.8,flightDur:.64,burstDur:1.5,launchPos:[10.4,0,.6],burstPos:[16.8,16.2,1.2],curveOffset:[-1.4,.4,-.4],radius:9.8,palette:2,pistilPalette:0,archetype:`willow`,rays:154,willow:178,pistil:60,glitter:460,crackle:124,embers:20,clouds:6},{id:32,launchTime:2.88,flightDur:.64,burstDur:1.44,launchPos:[4.4,0,-4.4],burstPos:[7.6,25.2,-4.8],curveOffset:[1.3,.4,.5],radius:8.8,palette:3,pistilPalette:0,archetype:`cobalt-needle`,rays:172,willow:56,pistil:64,glitter:420,crackle:104,embers:18,clouds:5},{id:33,launchTime:2.94,flightDur:.62,burstDur:1.38,launchPos:[-4.8,0,-4.6],burstPos:[-7.2,24.8,-5],curveOffset:[-1.4,.4,-.5],radius:8.8,palette:5,pistilPalette:2,archetype:`chrysanthemum`,rays:164,willow:62,pistil:62,glitter:420,crackle:104,embers:18,clouds:5},{id:34,launchTime:3.02,flightDur:.6,burstDur:1.32,launchPos:[0,0,2.2],burstPos:[-.4,15.8,2.6],curveOffset:[1,.3,-.4],radius:11.6,palette:2,pistilPalette:1,archetype:`willow`,rays:196,willow:224,pistil:84,glitter:720,crackle:164,embers:24,clouds:7},{id:35,launchTime:3.12,flightDur:.56,burstDur:1.26,launchPos:[-11,0,2],burstPos:[-14.2,14.8,2.4],curveOffset:[-1.1,.3,.4],radius:8.6,palette:0,pistilPalette:2,archetype:`chrysanthemum`,rays:166,willow:72,pistil:62,glitter:520,crackle:112,embers:18,clouds:5}]),_=Object.freeze([{start:0,end:14},{start:14,end:36}]),v=Object.freeze([17,1,16,24,5,19,28,3,18,25,2,34,12,14,29,0,4,35,20,23,7,26,21,13,27,6,31,22,8,30,15,9,32,10,33,11]),y=new Float32Array(g.length);for(let e=0;e<v.length;e++)y[v[e]]=e;let b=Object.freeze([{id:1,t:.53},{id:12,t:1.62},{id:17,t:2.06},{id:24,t:2.94},{id:34,t:3.62}]);function x(e=36){let t=m(Math.round(Number(e)||36),4,g.length),n=[];for(let e=0;e<b.length;e++){let r=b[e];y[r.id]<t&&n.push(r.t)}return n}let S=null,C=0;function ee(e){if(C++,S)return S;let t=new Uint8Array(262144),n=p(819273),r=new Uint8Array(65536);for(let e=0;e<r.length;e++)r[e]=Math.floor(n()*256);for(let e=0;e<256;e++)for(let n=0;n<256;n++){let i=e*256+n,a=n+37&255,o=e+17&255;t[i*4+0]=r[i],t[i*4+1]=r[o*256+a],t[i*4+2]=r[(e+91&255)*256+(n+53&255)],t[i*4+3]=255}let i=new e.DataTexture(t,256,256,e.RGBAFormat);return i.wrapS=e.RepeatWrapping,i.wrapT=e.RepeatWrapping,i.minFilter=e.LinearFilter,i.magFilter=e.LinearFilter,i.generateMipmaps=!1,i.needsUpdate=!0,S={noiseTex:i}}let w=`
uniform float uTime;
uniform float uFireworkCount;
uniform float uBurstSize;
uniform float uGravityDroop;
uniform float uLaunchSpread;
uniform float uGroundY;
uniform float uUseGround;
uniform float uEmissionPass;
uniform float uMasterFade;
uniform vec3 uPalette[6];

float sm(float a, float b, float x) {
  float d = b - a;
  if (abs(d) < 0.0001) return step(a, x);
  float t = clamp((x - a) / d, 0.0, 1.0);
  return t * t * (3.0 - 2.0 * t);
}

vec3 getPaletteColor(float idx) {
  int i = int(clamp(floor(idx + 0.5), 0.0, 5.0));
  if (i == 0) return uPalette[0];
  if (i == 1) return uPalette[1];
  if (i == 2) return uPalette[2];
  if (i == 3) return uPalette[3];
  if (i == 4) return uPalette[4];
  return uPalette[5];
}

// Analytical rocket position AND exact velocity tangent in 1 evaluation (zero finite differences!)
void evalRocketPosAndVel(vec3 launchPos, vec3 burstPos, vec3 curveOffset, float u, out vec3 pos, out vec3 vel) {
  float t = clamp(u, 0.0, 1.0);
  float omt = max(0.0001, 1.0 - t);
  float yEase = 1.0 - pow(omt, 1.72);
  float dyEase = 1.72 * pow(omt, 0.72);
  float xzEase = 0.58 * t + 0.42 * yEase;
  float dxzEase = 0.58 + 0.42 * dyEase;

  float lx = launchPos.x * uLaunchSpread;
  float lz = launchPos.z * uLaunchSpread;
  float bx = burstPos.x * uLaunchSpread;
  float bz = burstPos.z * uLaunchSpread;
  float ly = uGroundY;
  float by = uGroundY + burstPos.y;

  float ang1 = t * 3.14159265;
  float ang2 = t * 6.28318530;
  float s1 = sin(ang1), c1 = cos(ang1);
  float s2 = sin(ang2), c2 = cos(ang2);
  float cx = curveOffset.x * uLaunchSpread;
  float cz = curveOffset.z * uLaunchSpread;

  pos = vec3(
    mix(lx, bx, xzEase) + cx * s1 + cz * (0.14 * s2),
    mix(ly, by, yEase),
    mix(lz, bz, xzEase) + cz * s1 - cx * (0.14 * s2)
  );
  vel = vec3(
    (bx - lx) * dxzEase + cx * (3.14159265 * c1) + cz * (0.8796459 * c2),
    (by - ly) * dyEase,
    (bz - lz) * dxzEase + cz * (3.14159265 * c1) - cx * (0.8796459 * c2)
  );
}

// Analytical ballistic star position AND exact velocity tangent using ONLY ONE exp()!
void evalStarPosAndVel(vec3 origin, vec3 vel0, float drag, float grav, float age, out vec3 pos, out vec3 vel) {
  float tau = max(0.0, age);
  float e = exp(-drag * tau);
  float invDrag = 1.0 / max(0.001, drag);
  float oneMinusE = 1.0 - e;
  float gEff = grav * uGravityDroop;
  vec3 disp = vel0 * (oneMinusE * invDrag);
  disp.y -= (gEff * invDrag) * (tau - oneMinusE * invDrag);
  pos = origin + disp;
  if (uUseGround > 0.5) {
    pos.y = max(uGroundY + 0.12, pos.y);
  }
  vel = vel0 * e;
  vel.y -= gEff * (oneMinusE * invDrag);
}

vec3 evalStarPosOnly(vec3 origin, vec3 vel0, float drag, float grav, float age) {
  float tau = max(0.0, age);
  float invDrag = 1.0 / max(0.001, drag);
  float oneMinusE = 1.0 - exp(-drag * tau);
  float gEff = grav * uGravityDroop;
  vec3 disp = vel0 * (oneMinusE * invDrag);
  disp.y -= (gEff * invDrag) * (tau - oneMinusE * invDrag);
  vec3 p = origin + disp;
  if (uUseGround > 0.5) {
    p.y = max(uGroundY + 0.12, p.y);
  }
  return p;
}
`,te=new WeakMap;function ne(e,t){let n=0,r=0,i=!1,a=t&&t.getContext?t.getContext():null,o=!!(t&&t.capabilities&&t.capabilities.isWebGL2),s=a&&(o?a.getExtension(`EXT_color_buffer_float`)||a.getExtension(`EXT_color_buffer_half_float`):a.getExtension(`OES_texture_half_float`)&&a.getExtension(`OES_texture_half_float_linear`)&&a.getExtension(`EXT_color_buffer_half_float`))?e.HalfFloatType:e.UnsignedByteType,c={baseCalls:0,baseTriangles:0,totalCalls:0,totalTriangles:0},l=(t,n,r)=>{let i=new e.WebGLRenderTarget(t,n,{type:s,depthBuffer:r,stencilBuffer:!1,minFilter:e.LinearFilter,magFilter:e.LinearFilter});return i.texture.colorSpace=e.LinearSRGBColorSpace,i},u=l(2,2,!0),d=l(2,2,!0),f=l(2,2,!1),p=l(2,2,!1),m=l(2,2,!1),h=l(2,2,!1),g=new e.Scene,_=new e.OrthographicCamera(-1,1,1,-1,0,1),v=new e.PlaneGeometry(2,2),y=new e.Mesh(v);y.frustumCulled=!1,g.add(y);let b=`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,x=new e.ShaderMaterial({depthTest:!1,depthWrite:!1,uniforms:{source:{value:d.texture},stepSize:{value:new e.Vector2}},vertexShader:b,fragmentShader:`
      uniform sampler2D source;
      uniform vec2 stepSize;
      varying vec2 vUv;
      vec3 sampleExtract(vec2 uv) {
        vec3 c = texture2D(source, uv).rgb;
        c = clamp(c, vec3(0.0), vec3(5.6));
        float l = max(c.r, max(c.g, c.b));
        return c * smoothstep(0.14, 0.56, l);
      }
      void main() {
        vec3 c = sampleExtract(vUv) * 0.227027;
        c += (sampleExtract(vUv + stepSize * 1.384615) + sampleExtract(vUv - stepSize * 1.384615)) * 0.316216;
        c += (sampleExtract(vUv + stepSize * 3.230769) + sampleExtract(vUv - stepSize * 3.230769)) * 0.070270;
        gl_FragColor = vec4(c, 1.0);
      }
    `}),S=new e.ShaderMaterial({depthTest:!1,depthWrite:!1,uniforms:{source:{value:f.texture},stepSize:{value:new e.Vector2}},vertexShader:b,fragmentShader:`
      uniform sampler2D source;
      uniform vec2 stepSize;
      varying vec2 vUv;
      void main() {
        vec3 c = texture2D(source, vUv).rgb * 0.227027;
        c += (texture2D(source, vUv + stepSize * 1.384615).rgb + texture2D(source, vUv - stepSize * 1.384615).rgb) * 0.316216;
        c += (texture2D(source, vUv + stepSize * 3.230769).rgb + texture2D(source, vUv - stepSize * 3.230769).rgb) * 0.070270;
        gl_FragColor = vec4(c, 1.0);
      }
    `}),C=new e.ShaderMaterial({depthTest:!1,depthWrite:!1,uniforms:{source:{value:null},halfPixel:{value:new e.Vector2}},vertexShader:b,fragmentShader:`
      uniform sampler2D source;
      uniform vec2 halfPixel;
      varying vec2 vUv;
      void main() {
        vec3 c = texture2D(source, vUv).rgb * 0.28;
        c += texture2D(source, vUv + vec2(-halfPixel.x, -halfPixel.y)).rgb * 0.18;
        c += texture2D(source, vUv + vec2( halfPixel.x, -halfPixel.y)).rgb * 0.18;
        c += texture2D(source, vUv + vec2(-halfPixel.x,  halfPixel.y)).rgb * 0.18;
        c += texture2D(source, vUv + vec2( halfPixel.x,  halfPixel.y)).rgb * 0.18;
        gl_FragColor = vec4(c, 1.0);
      }
    `}),ee=new e.ShaderMaterial({depthTest:!1,depthWrite:!1,uniforms:{baseImage:{value:u.texture},tightGlow:{value:p.texture},mediumGlow:{value:m.texture},wideGlow:{value:h.texture},weights:{value:new e.Vector3(.56,.26,.12)}},vertexShader:b,fragmentShader:`
      uniform sampler2D baseImage, tightGlow, mediumGlow, wideGlow;
      uniform vec3 weights;
      varying vec2 vUv;
      void main() {
        vec3 baseCol = texture2D(baseImage, vUv).rgb;
        vec3 glowCol = texture2D(tightGlow, vUv).rgb * weights.x
                     + texture2D(mediumGlow, vUv).rgb * weights.y
                     + texture2D(wideGlow, vUv).rgb * weights.z;
        vec3 c = baseCol + glowCol;
        float peak = max(c.r, max(c.g, c.b));
        if (peak > 0.96) {
          float over = peak - 0.96;
          float mapped = 0.96 + over / (1.0 + over * 1.18);
          vec3 scaled = c * (mapped / peak);
          float hotCore = smoothstep(2.8, 7.0, peak) * 0.10;
          c = mix(scaled, vec3(mapped), hotCore);
        }
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }
    `}),w=new e.MeshBasicMaterial({color:0,side:e.DoubleSide}),te=new e.Color(0),ne=new e.Vector2,T=new e.Vector4,E=new e.Vector4,D=new e.Frustum,re=new e.Matrix4,O=[],k=new Set,A=[],j=[],M=[];function N(e,t){if(e===n&&t===r)return;n=Math.max(2,e),r=Math.max(2,t);let i=Math.max(2,n>>1),a=Math.max(2,r>>1),o=Math.max(2,n>>2),s=Math.max(2,r>>2),c=Math.max(2,n>>3),l=Math.max(2,r>>3);u.setSize(n,r),d.setSize(i,a),f.setSize(i,a),p.setSize(i,a),m.setSize(o,s),h.setSize(c,l)}function P(e){let t=e.userData&&e.userData.__fwbHook;if(!t||!t.isVisible())return;let n=t.getWorldBoundingSphere();n&&!D.intersectsSphere(n)?j.push(t):A.push(t)}function F(e){k.add(e),e.visible&&e.userData&&e.userData.nonEmissive&&(M.push(e),e.visible=!1)}function I(e){if(e.visible&&!k.has(e)){if(e.userData&&e.userData.noGlowOcclude)O.push({obj:e,kind:`vis`,prev:!0}),e.visible=!1;else if(e.isPoints||e.isLine||e.isSprite)O.push({obj:e,kind:`vis`,prev:!0}),e.visible=!1;else if(e.isMesh){let t=e.material;t&&!Array.isArray(t)&&t.depthWrite===!1?(O.push({obj:e,kind:`vis`,prev:!0}),e.visible=!1):(O.push({obj:e,kind:`mat`,prev:t}),e.material=w)}}}return{render:function(t,n,r,a,o,s,l){if(i)return null;t.getDrawingBufferSize(ne),N(ne.x,ne.y),r.updateMatrixWorld(),re.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),D.setFromProjectionMatrix(re);let v=t.getRenderTarget(),b=t.autoClear,w=t.toneMapping,L=t.getScissorTest();t.getViewport(T),t.getScissor(E),A.length=0,j.length=0,n.traverse(P);for(let e=0;e<j.length;e++)j[e].group.visible=!1;let R=0;for(let e=0;e<A.length;e++)R=Math.max(R,A[e].getGlowIntensity());if(A.length===0&&j.length===0&&l&&(R=o),R<=.001){t.setRenderTarget(v);let e=t.info.render.calls,i=t.info.render.triangles;t.render(n,r);for(let e=0;e<j.length;e++)j[e].group.visible=!0;let a=Math.max(0,t.info.render.calls-e),o=Math.max(0,t.info.render.triangles-i);return c.baseCalls=a,c.baseTriangles=o,c.totalCalls=a,c.totalTriangles=o,c}t.setScissorTest(!1),t.toneMapping=e.NoToneMapping;let z=t.info.autoReset,B=0,V=0,H=t.info.render.calls,U=t.info.render.triangles,W=()=>{z?(B+=t.info.render.calls,V+=t.info.render.triangles):(B+=Math.max(0,t.info.render.calls-H),V+=Math.max(0,t.info.render.triangles-U),H=t.info.render.calls,U=t.info.render.triangles)};for(let e=0;e<A.length;e++)A[e].setEmissionPass(0);s&&(s.value=0),t.setRenderTarget(u),t.autoClear=!0,t.render(n,r),W();let G=B,K=V;if(k.clear(),M.length=0,A.length>0)for(let e=0;e<A.length;e++)A[e].group.traverse(F),A[e].setEmissionPass(1);else a&&(a.traverse(F),s&&(s.value=1));O.length=0,n.traverse(I);let q=n.background;n.background=te,t.setRenderTarget(d),t.render(n,r),W(),n.background=q;for(let e=0;e<O.length;e++){let t=O[e];t.kind===`vis`?t.obj.visible=t.prev:t.obj.material=t.prev}O.length=0;for(let e=0;e<M.length;e++)M[e].visible=!0;M.length=0;for(let e=0;e<A.length;e++)A[e].setEmissionPass(0);s&&(s.value=0),y.material=x,x.uniforms.stepSize.value.set(1/d.width,0),t.setRenderTarget(f),t.render(g,_),W(),y.material=S,S.uniforms.stepSize.value.set(0,1/f.height),t.setRenderTarget(p),t.render(g,_),W(),y.material=C,C.uniforms.source.value=p.texture,C.uniforms.halfPixel.value.set(1.5/p.width,1.5/p.height),t.setRenderTarget(m),t.render(g,_),W(),C.uniforms.source.value=m.texture,C.uniforms.halfPixel.value.set(2.2/m.width,2.2/m.height),t.setRenderTarget(h),t.render(g,_),W(),ee.uniforms.weights.value.set(.56*R,.26*R,.12*R),y.material=ee,t.setRenderTarget(v),t.setViewport(T),t.setScissor(E),t.setScissorTest(L),t.render(g,_),W();for(let e=0;e<j.length;e++)j[e].group.visible=!0;return t.autoClear=b,t.toneMapping=w,c.baseCalls=G,c.baseTriangles=K,c.totalCalls=B,c.totalTriangles=V,c},getLastStats:()=>c,dispose:function(){i||(i=!0,u.dispose(),d.dispose(),f.dispose(),p.dispose(),m.dispose(),h.dispose(),v.dispose(),x.dispose(),S.dispose(),C.dispose(),ee.dispose(),w.dispose())}}}function T(e,t){let n=(t+1)*2,r=new Float32Array(n*3),i=new Float32Array(n*2),a=[];for(let e=0;e<=t;e++){let n=e/t,o=e*2,s=o+1;if(r[o*3]=n,r[o*3+1]=-1,r[o*3+2]=0,r[s*3]=n,r[s*3+1]=1,r[s*3+2]=0,i[o*2]=n,i[o*2+1]=0,i[s*2]=n,i[s*2+1]=1,e<t){let t=(e+1)*2,n=t+1;a.push(o,t,s,s,t,n)}}let o=new e.InstancedBufferGeometry;return o.setAttribute(`position`,new e.BufferAttribute(r,3)),o.setAttribute(`uv`,new e.BufferAttribute(i,2)),o.setIndex(a),o}function E(e){let t=new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),n=new Float32Array([0,0,1,0,1,1,0,1]),r=new e.InstancedBufferGeometry;return r.setAttribute(`position`,new e.BufferAttribute(t,3)),r.setAttribute(`uv`,new e.BufferAttribute(n,2)),r.setIndex([0,1,2,0,2,3]),r}function D(e){let t=1.1547005,n=.5773503,r=new Float32Array([0,0,0,t,0,0,n,1,0,-.5773503,1,0,-1.1547005,0,0,-.5773503,-1,0,n,-1,0]),i=new Float32Array([.5,.5,1.0773502499999998,.5,.78867515,1,.5-n*.5,1,.5-t*.5,.5,.5-n*.5,0,.78867515,0]),a=new e.InstancedBufferGeometry;return a.setAttribute(`position`,new e.BufferAttribute(r,3)),a.setAttribute(`uv`,new e.BufferAttribute(i,2)),a.setIndex([0,1,2,0,2,3,0,3,4,0,4,5,0,5,6,0,6,1]),a}function re(e){let t=1.1547005,n=.5773503,r=new Float32Array([0,0,0,t,0,0,n,0,-1,-.5773503,0,-1,-1.1547005,0,0,-.5773503,0,1,n,0,1]),i=new Float32Array([.5,.5,1.0773502499999998,.5,.78867515,1,.5-n*.5,1,.5-t*.5,.5,.5-n*.5,0,.78867515,0]),a=new e.InstancedBufferGeometry;return a.setAttribute(`position`,new e.BufferAttribute(r,3)),a.setAttribute(`uv`,new e.BufferAttribute(i,2)),a.setIndex([0,1,2,0,2,3,0,3,4,0,4,5,0,5,6,0,6,1]),a}function O(e){return E(e)}function k(e,t=10){let n=new e.CylinderGeometry(.48,.08,1,t,1,!0);n.translate(0,.5,0);let r=new e.InstancedBufferGeometry;return r.setAttribute(`position`,n.attributes.position),r.setAttribute(`normal`,n.attributes.normal),r.setAttribute(`uv`,n.attributes.uv),n.index&&r.setIndex(n.index),r}function A(e,t,n,r=.16){let i=Math.PI*(3-Math.sqrt(5)),a=1-(e+.5)/t*2,o=Math.sqrt(Math.max(0,1-a*a)),s=i*e,c=Math.cos(s)*o+(n()-.5)*r,l=a+(n()-.5)*r,u=Math.sin(s)*o+(n()-.5)*r,d=Math.hypot(c,l,u)||1;return[c/d,l/d,u/d]}function j(e,t,n){let r=new e.Color(t.colorA),i=new e.Color(t.colorB),a=new e.Color(t.colorC),o=new e.Color(t.colorD),s={h:0,s:0,l:0},c={h:0,s:0,l:0},l={h:0,s:0,l:0},u={h:0,s:0,l:0};i.getHSL(s),o.getHSL(c),r.getHSL(l),a.getHSL(u);let d=(e,t,n)=>{let r=t-e;return r>.5&&--r,r<-.5&&(r+=1),((e+r*n)%1+1)%1},f=[r,i,a,o,new e.Color().setHSL(d(s.h,c.h,.52),1,.5),new e.Color().setHSL(d(l.h,u.h,.38),1,.5)],p=(Number(t.hueShift)||0)/360,h=m(Number(t.saturation)||1,.2,1.8),g={h:0,s:0,l:0};for(let e=0;e<6;e++){f[e].getHSL(g);let t=((g.h+p)%1+1)%1,r=m(Math.max(g.s,g.s*h),0,1),i=h>=1?.54:.72;n[e].setHSL(t,r,m(g.l,.08,i))}}function M(e=t,n){let r=!!(e&&typeof e.Scene==`function`&&typeof e.ShaderMaterial==`function`),i=r?e:t,a=r?n||{}:e||{},o={...u,...a},s=p(o.seed>>>0),c=ee(i),l=new i.Group;l.name=`FireworksBloomVFX`;let v=new Map,b=new Map,M=[],N=[],P=[],F=new Set,I=null,L=0,R=-1,z=!1,B=!1,V=!1,H=Array.from({length:6},()=>new i.Color);j(i,o,H);let U={uTime:{value:0},uFireworkCount:{value:36},uBurstSize:{value:o.burstSize},uGravityDroop:{value:o.gravityDroop},uLaunchSpread:{value:o.launchSpread},uGroundY:{value:o.groundY===!1?0:Number(o.groundY)||0},uUseGround:{value:o.groundY===!1?0:1},uEmissionPass:{value:0},uMasterFade:{value:1},uPalette:{value:H},uNoiseTex:{value:c.noiseTex}};new i.Vector3(0,14.5,-2);let W=new i.Sphere(new i.Vector3,46),G=new i.Vector3;function K(e,t,n){return t.frustumCulled=!1,t.userData.layerId=e,n.nonEmissive&&(t.userData.nonEmissive=!0),l.add(t),v.has(e)||(v.set(e,[]),b.set(e,!0)),v.get(e).push(t),M.push({layerId:e,mesh:t,geometry:t.geometry,maxInstances:n.maxInstances||0,scalableByDensity:!!n.scalableByDensity,groundOnly:!!n.groundOnly,minT:n.minT===void 0?0:n.minT,maxT:n.maxT===void 0?d.duration:n.maxT,birthSteps:n.birthSteps||null}),N.push(t.geometry),n.ownMaterial!==!1&&N.push(t.material),t}function q(e){let t={uTime:U.uTime,uFireworkCount:U.uFireworkCount,uBurstSize:U.uBurstSize,uGravityDroop:U.uGravityDroop,uLaunchSpread:U.uLaunchSpread,uGroundY:U.uGroundY,uUseGround:U.uUseGround,uEmissionPass:U.uEmissionPass,uMasterFade:U.uMasterFade,uPalette:U.uPalette,...e.needsNoise?{uNoiseTex:U.uNoiseTex}:{}},n=new i.ShaderMaterial({uniforms:t,vertexShader:w+e.vertexShader,fragmentShader:w+(e.needsNoise?`
uniform sampler2D uNoiseTex;
float vnoise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return texture2D(uNoiseTex, (i + f + 0.5) * (1.0 / 256.0)).r;
}
float fbm2(vec2 p) {
  float v = 0.56 * vnoise2(p);
  v += 0.28 * vnoise2(p * 2.07 + vec2(9.1, 4.7));
  v += 0.16 * vnoise2(p * 4.11 + vec2(2.3, 15.9));
  return v;
}
`:``)+e.fragmentShader,transparent:!0,depthWrite:!1,depthTest:e.depthTest!==!1,blending:e.blending||i.AdditiveBlending,side:e.side===void 0?i.DoubleSide:e.side});return e.shared&&(P.push(n),N.push(n)),n}let J=g.length;function Y(e){let t=[];for(let n=0;n<J;n++)t.push([g[n].launchTime,(n+1)*e]);return t}{let e=function(e){let t=new Float32Array([-1,0,1,1,0,1,1,0,-1,-1,0,-1]),n=new Float32Array([0,0,1,0,1,1,0,1]),r=new e.InstancedBufferGeometry;return r.setAttribute(`position`,new e.BufferAttribute(t,3)),r.setAttribute(`uv`,new e.BufferAttribute(n,2)),r.setIndex([0,1,2,0,2,3]),r}(i),t=new Float32Array(J*3),n=new Float32Array(J),r=new Float32Array(J*2);for(let e=0;e<J;e++){let i=g[e];n[e]=y[i.id],t.set(i.launchPos,e*3),r[e*2+0]=i.launchTime,r[e*2+1]=i.palette}e.setAttribute(`aLaunchPos`,new i.InstancedBufferAttribute(t,3)),e.setAttribute(`aTiming`,new i.InstancedBufferAttribute(r,2)),e.setAttribute(`aShellRank`,new i.InstancedBufferAttribute(n,1)),e.instanceCount=J;let a=q({vertexShader:`
        attribute float aShellRank;
        attribute vec3 aLaunchPos;
        attribute vec2 aTiming;
        varying vec2 vUv;
        varying float vLife;
        varying vec3 vPalCol;
        void main() {
          vUv = uv;
          float age = uTime - aTiming.x;
          float dur = 0.42;
          vLife = age / dur;
          if (aShellRank >= uFireworkCount || age < 0.0 || age > dur) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          vPalCol = getPaletteColor(aTiming.y);
          float rad = mix(1.15, 4.65, 1.0 - pow(1.0 - vLife, 2.3));
          vec3 center = vec3(aLaunchPos.x * uLaunchSpread, uGroundY + 0.04, aLaunchPos.z * uLaunchSpread);
          vec3 wp = center + position * rad;
          gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(wp, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying float vLife;
        varying vec3 vPalCol;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r2 = dot(p, p);
          if (r2 > 1.0) discard;
          float r = sqrt(r2);
          float oml = 1.0 - vLife;
          float core = exp(-r2 * 10.0) * pow(oml, 1.65);
          float ringPos = mix(0.16, 0.88, 1.0 - oml * oml);
          float dr = (r - ringPos) * 9.09;
          float ring = exp(-dr * dr) * oml * 0.92;
          float mask = (core + ring) * uMasterFade;
          vec3 col = mix(vPalCol, vec3(1.0, 0.96, 0.84), clamp(core * 1.25, 0.0, 0.95));
          float emitMul = mix(1.45, 0.94, uEmissionPass);
          gl_FragColor = vec4(col * mask * emitMul, clamp(mask, 0.0, 1.0));
        }
      `}),o=K(`ground-launch-flash`,new i.Mesh(e,a),{maxInstances:J,groundOnly:!0,minT:0,maxT:g[J-1].launchTime+.44,birthSteps:Y(1)});o.renderOrder=3}{let e=k(i,10),t=new Float32Array(J*3),n=new Float32Array(J),r=new Float32Array(J*2);for(let e=0;e<J;e++){let i=g[e];n[e]=y[i.id],t.set(i.launchPos,e*3),r[e*2+0]=i.launchTime,r[e*2+1]=i.palette}e.setAttribute(`aLaunchPos`,new i.InstancedBufferAttribute(t,3)),e.setAttribute(`aTiming`,new i.InstancedBufferAttribute(r,2)),e.setAttribute(`aShellRank`,new i.InstancedBufferAttribute(n,1)),e.instanceCount=J;let a=q({side:i.DoubleSide,vertexShader:`
        attribute float aShellRank;
        attribute vec3 aLaunchPos;
        attribute vec2 aTiming;
        varying vec2 vUv;
        varying float vEnv;
        varying vec3 vPalCol;
        void main() {
          vUv = uv;
          float age = uTime - aTiming.x;
          float dur = 0.34;
          if (aShellRank >= uFireworkCount || age < 0.0 || age > dur) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          float life = age / dur;
          float h = mix(1.35, 6.8, 1.0 - pow(1.0 - life, 2.2));
          float w = mix(0.55, 1.38, life) * (1.0 - life * 0.42);
          vec3 local = vec3(position.x * w, position.y * h, position.z * w);
          vec3 wp = vec3(aLaunchPos.x * uLaunchSpread, uGroundY + 0.03, aLaunchPos.z * uLaunchSpread) + local;
          vec3 wNorm = normalize(mat3(modelMatrix) * normal);
          vec3 vDir = normalize(cameraPosition - (modelMatrix * vec4(wp, 1.0)).xyz);
          vEnv = pow(abs(dot(wNorm, vDir)), 0.7) * pow(1.0 - life, 1.35) * uMasterFade;
          vPalCol = getPaletteColor(aTiming.y);
          gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(wp, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying float vEnv;
        varying vec3 vPalCol;
        void main() {
          float vertical = sm(0.0, 0.14, vUv.y) * (1.0 - sm(0.22, 1.0, vUv.y));
          float alpha = vertical * vEnv;
          if (alpha < 0.004) discard;
          vec3 col = mix(vPalCol, vec3(1.0, 0.96, 0.82), sm(0.0, 0.48, 1.0 - vUv.y));
          float emitMul = mix(1.65, 1.12, uEmissionPass);
          gl_FragColor = vec4(col * alpha * emitMul, clamp(alpha, 0.0, 1.0));
        }
      `}),o=K(`mortar-muzzle-jet`,new i.Mesh(e,a),{maxInstances:J,groundOnly:!0,minT:0,maxT:g[J-1].launchTime+.36,birthSteps:Y(1)});o.renderOrder=4}{let e=J*28,t=O(i),n=new Float32Array(e*3),r=new Float32Array(e),a=new Float32Array(e*3),o=new Float32Array(e*4),c=0;for(let e=0;e<J;e++){let t=g[e];for(let e=0;e<28;e++){let e=s()*Math.PI*2,i=1.8+s()*5.2,l=6.2+s()*9.5;n.set(t.launchPos,c*3),a[c*3+0]=Math.cos(e)*i,a[c*3+1]=l,a[c*3+2]=Math.sin(e)*i,o[c*4+0]=t.launchTime+s()*.04,o[c*4+1]=.36+s()*.36,o[c*4+2]=.075+s()*.095,o[c*4+3]=s()<.65?2:t.palette,r[c]=y[t.id],c++}}t.setAttribute(`aOrigin`,new i.InstancedBufferAttribute(n,3)),t.setAttribute(`aVel`,new i.InstancedBufferAttribute(a,3)),t.setAttribute(`aMeta`,new i.InstancedBufferAttribute(o,4)),t.setAttribute(`aShellRank`,new i.InstancedBufferAttribute(r,1)),t.instanceCount=e;let l=q({vertexShader:`
        attribute float aShellRank;
        attribute vec3 aOrigin;
        attribute vec3 aVel;
        attribute vec4 aMeta;
        varying vec2 vUv;
        varying float vFade;
        varying vec3 vPalCol;
        void main() {
          vUv = uv;
          float age = uTime - aMeta.x;
          float dur = aMeta.y;
          if (aShellRank >= uFireworkCount || age < 0.0 || age > dur) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          float life = age / dur;
          vFade = pow(1.0 - life, 1.35) * uMasterFade;
          vPalCol = getPaletteColor(aMeta.w);
          vec3 orig = vec3(aOrigin.x * uLaunchSpread, uGroundY + 0.08, aOrigin.z * uLaunchSpread);
          vec3 pNow, velNow;
          evalStarPosAndVel(orig, aVel, 1.65, 11.5, age, pNow, velNow);
          float speedLen = length(velNow) * 0.032;
          vec3 forward = speedLen > 0.0005 ? normalize(mat3(modelMatrix) * velNow) : vec3(0.0, 1.0, 0.0);
          vec3 wpCenter = (modelMatrix * vec4(pNow, 1.0)).xyz;
          vec3 viewDir = normalize(cameraPosition - wpCenter);
          vec3 right = cross(forward, viewDir);
          float rLen = length(right);
          right = rLen > 0.001 ? right / rLen : vec3(1.0, 0.0, 0.0);
          float w = aMeta.z * (1.0 - life * 0.55);
          float l = max(w * 2.2, speedLen * 1.45);
          vec3 wp = wpCenter + right * (position.x * w) + forward * (position.y * l * 0.5);
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying float vFade;
        varying vec3 vPalCol;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float d2 = p.x * p.x * 2.25 + p.y * p.y;
          if (d2 > 1.0) discard;
          float core = exp(-d2 * 5.2);
          float a = core * vFade;
          vec3 col = mix(vPalCol, vec3(1.0, 0.97, 0.88), sm(0.35, 0.95, core));
          float emitMul = mix(1.65, 1.19, uEmissionPass);
          gl_FragColor = vec4(col * a * emitMul, clamp(a, 0.0, 1.0));
        }
      `}),u=K(`mortar-launch-sparks`,new i.Mesh(t,l),{maxInstances:e,scalableByDensity:!0,groundOnly:!0,minT:0,maxT:g[J-1].launchTime+.78,birthSteps:Y(28)});u.renderOrder=6}{let e=E(i),t=new Float32Array(J*3),n=new Float32Array(J),r=new Float32Array(J*3),a=new Float32Array(J*3),o=new Float32Array(J*3),s=0;for(let e=0;e<J;e++){let i=g[e];n[e]=y[i.id],s=Math.max(s,i.launchTime+i.flightDur),t.set(i.launchPos,e*3),r.set(i.burstPos,e*3),a.set(i.curveOffset,e*3),o[e*3+0]=i.launchTime,o[e*3+1]=i.flightDur,o[e*3+2]=i.palette}e.setAttribute(`aLaunchPos`,new i.InstancedBufferAttribute(t,3)),e.setAttribute(`aBurstPos`,new i.InstancedBufferAttribute(r,3)),e.setAttribute(`aCurve`,new i.InstancedBufferAttribute(a,3)),e.setAttribute(`aTiming`,new i.InstancedBufferAttribute(o,3)),e.setAttribute(`aShellRank`,new i.InstancedBufferAttribute(n,1)),e.instanceCount=J;let c=q({vertexShader:`
        attribute float aShellRank;
        attribute vec3 aLaunchPos;
        attribute vec3 aBurstPos;
        attribute vec3 aCurve;
        attribute vec3 aTiming;
        varying vec2 vUv;
        varying vec3 vPalCol;
        void main() {
          vUv = uv;
          float age = uTime - aTiming.x;
          float dur = aTiming.y;
          if (aShellRank >= uFireworkCount || age < 0.0 || age > dur) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          float uVal = age / dur;
          vPalCol = getPaletteColor(aTiming.z);
          vec3 p, v;
          evalRocketPosAndVel(aLaunchPos, aBurstPos, aCurve, uVal, p, v);
          vec3 wpCenter = (modelMatrix * vec4(p, 1.0)).xyz;
          vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
          vec3 camUp    = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
          float size = mix(0.50, 0.72, sm(0.75, 1.0, uVal));
          vec3 wp = wpCenter + (camRight * position.x + camUp * position.y) * size;
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying vec3 vPalCol;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r2 = dot(p, p);
          if (r2 > 1.0) discard;
          float core = exp(-r2 * 14.0);
          float halo = exp(-r2 * 3.2) * 0.72;
          vec2 ap = abs(p);
          float star = exp(-ap.x * 14.0 - ap.y * 2.4) * 0.52
                     + exp(-ap.y * 14.0 - ap.x * 2.4) * 0.52;
          float a = (core + halo + star) * uMasterFade;
          vec3 col = mix(vPalCol, vec3(1.0, 0.99, 0.95), clamp(core * 1.25 + star * 0.5, 0.0, 1.0));
          float emitMul = mix(1.95, 1.66, uEmissionPass);
          gl_FragColor = vec4(col * a * emitMul, clamp(a, 0.0, 1.0));
        }
      `}),l=K(`rocket-comet-heads`,new i.Mesh(e,c),{maxInstances:J,minT:0,maxT:s+.02,birthSteps:Y(1)});l.renderOrder=9}{let e=T(i,10),t=new Float32Array(J*3),n=new Float32Array(J),r=new Float32Array(J*3),a=new Float32Array(J*3),o=new Float32Array(J*3),s=0;for(let e=0;e<J;e++){let i=g[e];n[e]=y[i.id],s=Math.max(s,i.launchTime+i.flightDur+.46),t.set(i.launchPos,e*3),r.set(i.burstPos,e*3),a.set(i.curveOffset,e*3),o[e*3+0]=i.launchTime,o[e*3+1]=i.flightDur,o[e*3+2]=i.palette}e.setAttribute(`aLaunchPos`,new i.InstancedBufferAttribute(t,3)),e.setAttribute(`aBurstPos`,new i.InstancedBufferAttribute(r,3)),e.setAttribute(`aCurve`,new i.InstancedBufferAttribute(a,3)),e.setAttribute(`aTiming`,new i.InstancedBufferAttribute(o,3)),e.setAttribute(`aShellRank`,new i.InstancedBufferAttribute(n,1)),e.instanceCount=J;let c=q({vertexShader:`
        attribute float aShellRank;
        attribute vec3 aLaunchPos;
        attribute vec3 aBurstPos;
        attribute vec3 aCurve;
        attribute vec3 aTiming;
        varying vec2 vUv;
        varying float vFade;
        varying vec3 vPalCol;
        void main() {
          vUv = uv;
          float age = uTime - aTiming.x;
          float dur = aTiming.y;
          float linger = 0.45;
          if (aShellRank >= uFireworkCount || age < 0.0 || age > dur + linger) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          vPalCol = getPaletteColor(aTiming.z);
          float headU = min(1.0, age / dur);
          float tailU = max(0.0, (age - dur * 0.72) / dur);
          if (age > dur) {
            tailU = mix(tailU, 1.0, sm(0.0, linger, age - dur));
          }
          float sampleU = mix(tailU, headU, position.x);
          vec3 p, tang;
          evalRocketPosAndVel(aLaunchPos, aBurstPos, aCurve, sampleU, p, tang);

          vec3 wpCenter = (modelMatrix * vec4(p, 1.0)).xyz;
          vec3 wTang = normalize(mat3(modelMatrix) * (tang + vec3(0.0, 0.001, 0.0)));
          vec3 viewDir = normalize(cameraPosition - wpCenter);
          vec3 side = cross(wTang, viewDir);
          float sLen = length(side);
          side = sLen > 0.001 ? side / sLen : vec3(1.0, 0.0, 0.0);

          float postFade = age > dur ? (1.0 - sm(0.0, linger, age - dur)) : 1.0;
          vFade = postFade * sm(0.0, 0.06, headU - tailU) * uMasterFade;
          float width = mix(0.055, 0.225, pow(position.x, 1.35)) * (0.48 + 0.52 * postFade);
          vec3 wp = wpCenter + side * (position.y * width);
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying float vFade;
        varying vec3 vPalCol;
        void main() {
          if (vFade <= 0.002) discard;
          float across = abs(vUv.y * 2.0 - 1.0);
          float ac2 = across * across;
          float core = exp(-ac2 * 9.5);
          float edgeGlow = exp(-ac2 * 2.4) * 0.62;
          float along = pow(vUv.x, 1.2) * (1.0 - sm(0.95, 1.0, vUv.x) * 0.12);
          float shimmer = 0.88 + 0.12 * sin(vUv.x * 38.0 - uTime * 22.0);
          float a = (core + edgeGlow) * along * vFade * shimmer;
          vec3 warmTip = mix(vPalCol, vec3(1.0, 0.99, 0.95), sm(0.38, 1.0, vUv.x) * sm(0.22, 0.88, core));
          float emitMul = mix(1.95, 1.60, uEmissionPass);
          gl_FragColor = vec4(warmTip * a * emitMul, clamp(a, 0.0, 1.0));
        }
      `}),l=K(`rocket-ascent-trails`,new i.Mesh(e,c),{maxInstances:J,minT:0,maxT:s,birthSteps:Y(1)});l.renderOrder=8}{let e=T(i,10),t=new Float32Array(J*3),n=new Float32Array(J),r=new Float32Array(J*3),a=new Float32Array(J*3),o=new Float32Array(J*4),c=0;for(let e=0;e<J;e++){let i=g[e];n[e]=y[i.id],c=Math.max(c,i.launchTime+i.flightDur+.9),t.set(i.launchPos,e*3),r.set(i.burstPos,e*3),a.set(i.curveOffset,e*3),o[e*4+0]=i.launchTime,o[e*4+1]=i.flightDur,o[e*4+2]=i.palette,o[e*4+3]=s()*6.283}e.setAttribute(`aLaunchPos`,new i.InstancedBufferAttribute(t,3)),e.setAttribute(`aBurstPos`,new i.InstancedBufferAttribute(r,3)),e.setAttribute(`aCurve`,new i.InstancedBufferAttribute(a,3)),e.setAttribute(`aTiming`,new i.InstancedBufferAttribute(o,4)),e.setAttribute(`aShellRank`,new i.InstancedBufferAttribute(n,1)),e.instanceCount=J;let l=q({needsNoise:!0,blending:i.NormalBlending,vertexShader:`
        attribute float aShellRank;
        attribute vec3 aLaunchPos;
        attribute vec3 aBurstPos;
        attribute vec3 aCurve;
        attribute vec4 aTiming;
        varying vec2 vUv;
        varying float vAgeFade;
        varying float vSeed;
        varying vec3 vSmokeCol;
        void main() {
          vUv = uv;
          float age = uTime - aTiming.x;
          float dur = aTiming.y;
          float linger = 0.88;
          vSeed = aTiming.w;
          if (aShellRank >= uFireworkCount || age < 0.02 || age > dur + linger || uEmissionPass > 0.5) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          float headU = min(1.0, age / dur);
          float sampleU = position.x * headU;
          float localAge = max(0.0, age - sampleU * dur);
          float smokeAge = clamp(localAge / 0.95, 0.0, 1.0);
          float postFade = age > dur ? (1.0 - sm(0.0, linger, age - dur)) : 1.0;
          vAgeFade = (1.0 - sm(0.28, 1.0, smokeAge)) * postFade * uMasterFade;
          vec3 pal = getPaletteColor(aTiming.z);
          vSmokeCol = mix(vec3(0.20, 0.27, 0.42), pal * 0.55 + vec3(0.30), (1.0 - smokeAge) * 0.52);

          vec3 p, tang;
          evalRocketPosAndVel(aLaunchPos, aBurstPos, aCurve, sampleU, p, tang);
          p.y += localAge * 0.42;
          p.x += sin(aTiming.w + sampleU * 9.0 + localAge * 1.8) * 0.24 * localAge;
          p.z += cos(aTiming.w * 1.3 + sampleU * 7.0 + localAge * 1.5) * 0.20 * localAge;

          vec3 wpCenter = (modelMatrix * vec4(p, 1.0)).xyz;
          vec3 wTang = normalize(mat3(modelMatrix) * (tang + vec3(0.0, 0.001, 0.0)));
          vec3 viewDir = normalize(cameraPosition - wpCenter);
          vec3 side = cross(wTang, viewDir);
          float sLen = length(side);
          side = sLen > 0.001 ? side / sLen : vec3(1.0, 0.0, 0.0);

          float width = mix(0.14, 0.62, sm(0.0, 1.0, smokeAge)) * sm(0.0, 0.08, headU);
          vec3 wp = wpCenter + side * (position.y * width);
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying float vAgeFade;
        varying float vSeed;
        varying vec3 vSmokeCol;
        void main() {
          if (vAgeFade <= 0.003) discard;
          float across = abs(vUv.y * 2.0 - 1.0);
          float oma = max(0.0, 1.0 - across);
          // Single-tap dual-channel texture noise (replaces 4 bilinear taps!)
          vec2 nrg = texture2D(uNoiseTex, (vec2(vUv.x * 6.5 - uTime * 0.35 + vSeed, vUv.y * 2.4 + vSeed * 0.5)) * (1.0 / 32.0)).rg;
          float n = nrg.r * 0.65 + nrg.g * 0.35;
          float wisp = oma * oma * sm(0.16, 0.86, n + oma * 0.35);
          float ends = sm(0.0, 0.08, vUv.x) * (1.0 - sm(0.90, 1.0, vUv.x));
          float alpha = wisp * ends * vAgeFade * 0.19;
          if (alpha < 0.003) discard;
          gl_FragColor = vec4(vSmokeCol, alpha);
        }
      `}),u=K(`rocket-trail-smoke`,new i.Mesh(e,l),{maxInstances:J,nonEmissive:!0,minT:.01,maxT:c,birthSteps:Y(1)});u.renderOrder=2}let X=[...g].sort((e,t)=>e.launchTime+e.flightDur-(t.launchTime+t.flightDur)),Z=X[0].launchTime+X[0].flightDur,Q=X.map((e,t)=>[e.launchTime+e.flightDur,t+1]);{let e=D(i),t=new Float32Array(J*3),n=new Float32Array(J),r=new Float32Array(J*4);for(let e=0;e<J;e++){let i=X[e];n[e]=y[i.id],t.set(i.burstPos,e*3),r[e*4+0]=i.launchTime+i.flightDur,r[e*4+1]=i.burstDur,r[e*4+2]=i.radius,r[e*4+3]=i.palette}e.setAttribute(`aBurstPos`,new i.InstancedBufferAttribute(t,3)),e.setAttribute(`aMeta`,new i.InstancedBufferAttribute(r,4)),e.setAttribute(`aShellRank`,new i.InstancedBufferAttribute(n,1)),e.instanceCount=J;let a=q({vertexShader:`
        attribute float aShellRank;
        attribute vec3 aBurstPos;
        attribute vec4 aMeta;
        varying vec2 vUv;
        varying float vPunchEnv;
        varying float vHeartEnv;
        varying float vPalIdx;
        varying vec3 vPalCol;
        void main() {
          vUv = uv;
          float age = uTime - aMeta.x;
          float maxT = aMeta.y * 0.85;
          if (aShellRank >= uFireworkCount || age < 0.0 || age > maxT) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          float life = age / maxT;
          float punchT = clamp(age / 0.28, 0.0, 1.0);
          vPunchEnv = pow(1.0 - punchT, 2.4) * 1.35 * uMasterFade;
          vHeartEnv = pow(1.0 - life, 1.28) * uMasterFade;
          vPalIdx = aMeta.w;
          vPalCol = getPaletteColor(aMeta.w);
          vec3 bp = vec3(aBurstPos.x * uLaunchSpread, uGroundY + aBurstPos.y, aBurstPos.z * uLaunchSpread);
          vec3 wpCenter = (modelMatrix * vec4(bp, 1.0)).xyz;
          vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
          vec3 camUp    = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
          float sz = aMeta.z * uBurstSize * mix(0.55, 0.88, 1.0 - pow(1.0 - life, 2.2));
          vec3 wp = wpCenter + (camRight * position.x + camUp * position.y) * sz;
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying float vPunchEnv;
        varying float vHeartEnv;
        varying float vPalIdx;
        varying vec3 vPalCol;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r2 = dot(p, p);
          if (r2 > 1.0) discard;
          float punchCore = exp(-r2 * 12.0) * vPunchEnv;
          float ang = atan(p.y, p.x);
          float rayMod = 0.80 + 0.20 * sin(ang * 14.0 + vPalIdx * 2.0);
          float innerWhite = exp(-r2 * 8.2) * vHeartEnv * 0.78 * rayMod;
          float coloredHeart = exp(-r2 * 2.9) * vHeartEnv * 0.68;
          float a = punchCore + innerWhite + coloredHeart;
          vec3 col = mix(vPalCol, vec3(1.0, 0.99, 0.98), clamp(punchCore * 0.72 + innerWhite * 0.30, 0.0, 0.68));
          float emitMul = mix(1.46, 1.05, uEmissionPass);
          gl_FragColor = vec4(col * a * emitMul, clamp(a, 0.0, 1.0));
        }
      `}),o=K(`burst-ignition-flash`,new i.Mesh(e,a),{maxInstances:J,minT:Z,maxT:5,birthSteps:Q});o.renderOrder=12}{let e=E(i),t=new Float32Array(J*3),n=new Float32Array(J),r=new Float32Array(J*4),a=0;for(let e=0;e<J;e++){let i=X[e];n[e]=y[i.id];let o=i.launchTime+i.flightDur;a=Math.max(a,o+.44),t.set(i.burstPos,e*3),r[e*4+0]=o,r[e*4+1]=i.radius,r[e*4+2]=i.palette,r[e*4+3]=(s()-.5)*.35}e.setAttribute(`aBurstPos`,new i.InstancedBufferAttribute(t,3)),e.setAttribute(`aMeta`,new i.InstancedBufferAttribute(r,4)),e.setAttribute(`aShellRank`,new i.InstancedBufferAttribute(n,1)),e.instanceCount=J;let o=q({vertexShader:`
        attribute float aShellRank;
        attribute vec3 aBurstPos;
        attribute vec4 aMeta;
        varying vec2 vUv;
        varying float vEnv;
        varying vec3 vPalCol;
        void main() {
          vUv = uv;
          float age = uTime - aMeta.x;
          float dur = 0.42;
          if (aShellRank >= uFireworkCount || age < 0.0 || age > dur) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          float life = age / dur;
          float oml = 1.0 - life;
          vEnv = oml * oml * uMasterFade;
          vPalCol = getPaletteColor(aMeta.z);
          vec3 bp = vec3(aBurstPos.x * uLaunchSpread, uGroundY + aBurstPos.y, aBurstPos.z * uLaunchSpread);
          vec3 wpCenter = (modelMatrix * vec4(bp, 1.0)).xyz;
          vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
          vec3 camUp    = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
          float c = cos(aMeta.w), s = sin(aMeta.w);
          vec2 rot = vec2(position.x * c - position.y * s, position.x * s + position.y * c);
          float sz = aMeta.y * uBurstSize * mix(1.22, 0.34, sm(0.0, 1.0, life));
          vec3 wp = wpCenter + (camRight * rot.x + camUp * rot.y) * sz;
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying float vEnv;
        varying vec3 vPalCol;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          if (dot(p, p) > 1.0) discard;
          vec2 ap = abs(p);
          float hRay = exp(-ap.y * 34.0 - ap.x * 2.1);
          float vRay = exp(-ap.x * 34.0 - ap.y * 3.2) * 0.72;
          vec2 ad = abs(vec2(p.x - p.y, p.x + p.y)) * 0.70710678;
          float diag = (exp(-ad.y * 42.0 - ad.x * 4.2) + exp(-ad.x * 42.0 - ad.y * 4.2)) * 0.45;
          float star = (hRay + vRay + diag) * vEnv;
          if (star < 0.004) discard;
          vec3 col = mix(vPalCol, vec3(1.0), clamp(star * 0.95, 0.0, 0.95));
          float emitMul = mix(1.50, 1.05, uEmissionPass);
          gl_FragColor = vec4(col * star * emitMul, clamp(star, 0.0, 1.0));
        }
      `}),c=K(`burst-anamorphic-flare`,new i.Mesh(e,o),{maxInstances:J,minT:Z,maxT:a,birthSteps:Q});c.renderOrder=13}{let e=E(i),t=new Float32Array(J*3),n=new Float32Array(J),r=new Float32Array(J*4),a=0;for(let e=0;e<J;e++){let i=X[e];n[e]=y[i.id];let o=i.launchTime+i.flightDur;a=Math.max(a,o+.28),t.set(i.burstPos,e*3),r[e*4+0]=o,r[e*4+1]=i.radius,r[e*4+2]=i.palette,r[e*4+3]=s()*6.283}e.setAttribute(`aBurstPos`,new i.InstancedBufferAttribute(t,3)),e.setAttribute(`aMeta`,new i.InstancedBufferAttribute(r,4)),e.setAttribute(`aShellRank`,new i.InstancedBufferAttribute(n,1)),e.instanceCount=J;let o=q({needsNoise:!0,vertexShader:`
        attribute float aShellRank;
        attribute vec3 aBurstPos;
        attribute vec4 aMeta;
        varying vec2 vUv;
        varying float vLife;
        varying float vFade;
        varying float vSeed;
        varying vec3 vCol;
        void main() {
          vUv = uv;
          float age = uTime - aMeta.x;
          float dur = 0.26;
          if (aShellRank >= uFireworkCount || age < 0.0 || age > dur) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          vLife = age / dur;
          vFade = pow(1.0 - vLife, 2.15) * 0.28 * uMasterFade;
          vSeed = aMeta.w;
          vec3 pal = getPaletteColor(aMeta.z);
          vCol = mix(pal, vec3(1.0), 0.28 * (1.0 - vLife));
          vec3 bp = vec3(aBurstPos.x * uLaunchSpread, uGroundY + aBurstPos.y, aBurstPos.z * uLaunchSpread);
          vec3 wpCenter = (modelMatrix * vec4(bp, 1.0)).xyz;
          vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
          vec3 camUp    = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
          float sz = aMeta.y * uBurstSize * mix(0.18, 0.76, 1.0 - pow(1.0 - vLife, 2.4));
          vec3 wp = wpCenter + (camRight * position.x + camUp * position.y) * sz;
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying float vLife;
        varying float vFade;
        varying float vSeed;
        varying vec3 vCol;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r2 = dot(p, p);
          if (r2 > 1.0) discard;
          float r = sqrt(r2);
          float n = vnoise2(vUv * 4.5 + vec2(vSeed, vLife * 1.4));
          float ringR = mix(0.24, 0.76, 1.0 - pow(1.0 - vLife, 1.8));
          float invThick = 1.0 / mix(0.18, 0.14, vLife);
          float dr = (r - ringR) * invThick;
          float band = exp(-dr * dr) * sm(0.28, 0.85, n);
          float outerSoft = pow(max(0.0, 1.0 - r), 1.6);
          float a = band * outerSoft * vFade;
          float emitMul = mix(1.0, 0.35, uEmissionPass);
          gl_FragColor = vec4(vCol * a * emitMul, clamp(a, 0.0, 1.0));
        }
      `}),c=K(`burst-shock-ring`,new i.Mesh(e,o),{maxInstances:J,minT:Z,maxT:a,birthSteps:Q});c.renderOrder=5}{let e=q({shared:!0,vertexShader:`
        attribute float aShellRank;
        attribute vec3 aOrigin;
        attribute vec3 aVel;
        attribute vec4 aTiming;
        attribute vec4 aStyle;
        varying vec2 vUv;
        varying float vFade;
        varying float vLife;
        varying float vPhase;
        varying vec3 vVividBody;
        varying vec3 vWarmTail;
        void main() {
          vUv = uv;
          float age = uTime - aTiming.x;
          float dur = aTiming.y;
          if (aShellRank >= uFireworkCount || age < 0.0 || age > dur) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          vLife = age / dur;
          vPhase = aStyle.z;
          float strobe = mix(1.0, 0.56 + 0.44 * sin(uTime * 34.0 + vPhase * 5.0), sm(0.56, 0.95, vLife));
          float baseFade = sm(0.0, 0.03, vLife) * (1.0 - sm(0.60, 1.0, vLife)) * strobe * uMasterFade;
          if (baseFade < 0.004) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }

          vec3 dirUnit = normalize(aVel + vec3(0.0001));
          float startJitter = (0.26 + 0.42 * fract(sin(aStyle.z * 91.7) * 43758.5)) * uBurstSize;
          vec3 orig = vec3(aOrigin.x * uLaunchSpread, uGroundY + aOrigin.y, aOrigin.z * uLaunchSpread) + dirUnit * startJitter;
          vec3 vel = aVel * uBurstSize;
          float drag = aTiming.z;
          float grav = aStyle.w > 1.5 ? 4.4 : 3.7;

          float trailDt = min(age, aTiming.w * (1.0 - sm(0.76, 1.0, vLife) * 0.42));
          float sampleAge = max(0.0, age - (1.0 - position.x) * trailDt);
          vec3 p, tang;
          evalStarPosAndVel(orig, vel, drag, grav, sampleAge, p, tang);

          vec3 wpCenter = (modelMatrix * vec4(p, 1.0)).xyz;
          float gMask = mix(1.0, sm(uGroundY + 0.25, uGroundY + 1.50, wpCenter.y), uUseGround);
          vFade = baseFade * gMask;

          float tLen = length(tang);
          vec3 wTang = tLen > 0.0005 ? normalize(mat3(modelMatrix) * (tang / tLen)) : normalize(mat3(modelMatrix) * vel);
          vec3 viewDir = normalize(cameraPosition - wpCenter);
          vec3 side = cross(wTang, viewDir);
          float sLen = length(side);
          side = sLen > 0.001 ? side / sLen : normalize(cross(wTang, vec3(0.0, 1.0, 0.01)));

          float headBulb = 1.0 + 0.62 * sm(0.84, 1.0, position.x);
          float taper = mix(0.18, 1.0, pow(position.x, 0.80)) * headBulb;
          float lifeThin = 1.0 - sm(0.58, 1.0, vLife) * 0.45;
          float width = aStyle.y * uBurstSize * taper * lifeThin;

          vec3 pal = getPaletteColor(aStyle.x);
          vVividBody = pow(max(pal, vec3(0.0)), vec3(1.14)) * 1.32;
          vWarmTail = vVividBody * vec3(0.92, 0.72, 1.04);

          vec3 wp = wpCenter + side * (position.y * width);
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying float vFade;
        varying float vLife;
        varying float vPhase;
        varying vec3 vVividBody;
        varying vec3 vWarmTail;
        void main() {
          if (vFade <= 0.003) discard;
          float across = abs(vUv.y * 2.0 - 1.0);
          float inv = max(0.0, 1.0 - across * across);
          float inv2 = inv * inv;
          float inv4 = inv2 * inv2;
          // Zero-exp algebraic Gaussian profiles matching exp(-10.5*ac2) and 0.52*exp(-2.4*ac2)
          float needleCore = inv4 * inv4 * inv2;
          float softEdge = inv2 * 0.52;

          float bead = 0.78 + 0.22 * sin(vUv.x * 28.0 + vPhase - uTime * 16.0);
          float headFlash = sm(0.82, 1.0, vUv.x) * (1.0 - vLife * 0.35);
          float alongMask = vUv.x * sm(0.0, 0.16, vUv.x) * (1.0 - sm(0.97, 1.0, vUv.x) * 0.22);

          vec3 bodyCol = mix(vWarmTail, vVividBody, sm(0.05, 0.65, vUv.x));
          vec3 tipCol = mix(bodyCol, vec3(1.0, 0.99, 0.97), clamp(headFlash * 0.50 + needleCore * 0.16 * (1.0 - vLife * 0.42), 0.0, 0.60));

          float intensity = (needleCore + softEdge) * alongMask * bead * vFade;
          float emitMul = mix(1.38, 0.62 + 0.38 * headFlash, uEmissionPass);
          gl_FragColor = vec4(tipCol * intensity * emitMul, clamp(intensity, 0.0, 1.0));
        }
      `});for(let t of _){let n=g.slice(t.start,t.end).sort((e,t)=>e.launchTime+e.flightDur-(t.launchTime+t.flightDur)),r=0;for(let e of n)r+=e.rays;let a=T(i,4),o=new Float32Array(r*3),c=new Float32Array(r),l=new Float32Array(r*3),u=new Float32Array(r*4),d=new Float32Array(r*4),f=[],p=1/0,m=0,h=0;for(let e of n){let t=e.launchTime+e.flightDur,n=e.archetype===`cobalt-needle`,r=e.archetype===`willow`,i=e.archetype===`pastel-crown`;p=Math.min(p,t);for(let a=0;a<e.rays;a++){let f=A(a,e.rays,s,n?.09:.16),p=s(),g=n?.78+p*.32:.48+p**.62*.64,_=n?2.4:r?1.82:2.1,v=e.radius*_*g,b=Math.max(.65,4.98-t),x=Math.min(b,e.burstDur*(.78+s()*.3)),S=t+s()*.02;m=Math.max(m,S+x),o.set(e.burstPos,h*3),l[h*3+0]=f[0]*v,l[h*3+1]=f[1]*v,l[h*3+2]=f[2]*v,u[h*4+0]=S,u[h*4+1]=x,u[h*4+2]=_*(.94+s()*.12),u[h*4+3]=n?.64+s()*.22:.76+s()*.3,d[h*4+0]=e.palette,d[h*4+1]=(n?.062:i?.078:.088)*(.75+s()*.5),d[h*4+2]=s()*6.283,d[h*4+3]=n?1:r?2:0,c[h]=y[e.id],h++}f.push([t,h])}a.setAttribute(`aOrigin`,new i.InstancedBufferAttribute(o,3)),a.setAttribute(`aVel`,new i.InstancedBufferAttribute(l,3)),a.setAttribute(`aTiming`,new i.InstancedBufferAttribute(u,4)),a.setAttribute(`aStyle`,new i.InstancedBufferAttribute(d,4)),a.setAttribute(`aShellRank`,new i.InstancedBufferAttribute(c,1)),a.instanceCount=r;let _=K(`chrysanthemum-rays`,new i.Mesh(a,e),{maxInstances:r,scalableByDensity:!0,ownMaterial:!1,minT:p,maxT:m+.02,birthSteps:f});_.renderOrder=10}}{let e=q({shared:!0,vertexShader:`
        attribute float aShellRank;
        attribute vec3 aOrigin;
        attribute vec3 aVel;
        attribute vec4 aTiming;
        attribute vec3 aStyle;
        varying vec2 vUv;
        varying float vFade;
        varying float vPhase;
        varying vec3 vPalCol;
        void main() {
          vUv = uv;
          float age = uTime - aTiming.x;
          float dur = aTiming.y;
          if (aShellRank >= uFireworkCount || age < 0.0 || age > dur) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          float life = age / dur;
          vPhase = aStyle.z;
          float baseFade = sm(0.0, 0.04, life) * (1.0 - sm(0.62, 1.0, life)) * uMasterFade;
          if (baseFade < 0.004) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          vec3 orig = vec3(aOrigin.x * uLaunchSpread, uGroundY + aOrigin.y, aOrigin.z * uLaunchSpread);
          vec3 vel = aVel * uBurstSize;
          float trailDt = min(age, aTiming.w * (1.0 - sm(0.72, 1.0, life) * 0.35));
          float sampleAge = max(0.0, age - (1.0 - position.x) * trailDt);
          vec3 p, tang;
          evalStarPosAndVel(orig, vel, aTiming.z, 5.6, sampleAge, p, tang);

          vec3 wpCenter = (modelMatrix * vec4(p, 1.0)).xyz;
          float gMask = mix(1.0, sm(uGroundY + 0.55, uGroundY + 2.40, wpCenter.y), uUseGround);
          vFade = baseFade * gMask;
          vPalCol = getPaletteColor(aStyle.x) * 1.15;

          float tLen = length(tang);
          vec3 wTang = tLen > 0.0005 ? normalize(mat3(modelMatrix) * (tang / tLen)) : vec3(0.0, -1.0, 0.0);
          vec3 viewDir = normalize(cameraPosition - wpCenter);
          vec3 side = cross(wTang, viewDir);
          float sLen = length(side);
          side = sLen > 0.001 ? side / sLen : vec3(1.0, 0.0, 0.0);

          float taper = mix(0.20, 1.05, pow(position.x, 0.72));
          float width = aStyle.y * uBurstSize * taper * (1.0 - sm(0.65, 1.0, life) * 0.42);
          vec3 wp = wpCenter + side * (position.y * width);
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying float vFade;
        varying float vPhase;
        varying vec3 vPalCol;
        void main() {
          if (vFade <= 0.003) discard;
          float across = abs(vUv.y * 2.0 - 1.0);
          float inv = max(0.0, 1.0 - across * across);
          float inv2 = inv * inv;
          float inv4 = inv2 * inv2;
          float core = inv4 * inv4 * inv;
          float halo = inv2 * 0.48;
          float glitter = 0.76 + 0.24 * sin(vUv.x * 42.0 - uTime * 24.0 + vPhase * 3.0);
          vec3 emberTail = vec3(1.0, 0.44, 0.0);
          vec3 col = mix(emberTail, mix(vPalCol, vec3(1.0, 0.98, 0.86), sm(0.84, 1.0, vUv.x) * 0.55), sm(0.12, 0.80, vUv.x));
          float a = (core + halo) * vUv.x * glitter * vFade;
          float emitMul = mix(1.42, 0.70, uEmissionPass);
          gl_FragColor = vec4(col * a * emitMul, clamp(a, 0.0, 1.0));
        }
      `});for(let t of _){let n=g.slice(t.start,t.end).filter(e=>e.willow>0).sort((e,t)=>e.launchTime+e.flightDur-(t.launchTime+t.flightDur)),r=0;for(let e of n)r+=e.willow;if(r===0)continue;let a=T(i,5),o=new Float32Array(r*3),c=new Float32Array(r),l=new Float32Array(r*3),u=new Float32Array(r*4),d=new Float32Array(r*3),f=[],p=1/0,m=0,h=0;for(let e of n){let t=e.launchTime+e.flightDur;p=Math.min(p,t);for(let n=0;n<e.willow;n++){let r=A(n,e.willow,s,.2),i=1.44+s()*.28,a=.68+s()*.44,f=e.radius*i*a,p=Math.max(.75,4.98-t),g=Math.min(p,(e.burstDur+.42)*(.82+s()*.24)),_=t+s()*.025;m=Math.max(m,_+g),o.set(e.burstPos,h*3),l[h*3+0]=r[0]*f,l[h*3+1]=r[1]*f,l[h*3+2]=r[2]*f,u[h*4+0]=_,u[h*4+1]=g,u[h*4+2]=i,u[h*4+3]=.86+s()*.3,d[h*3+0]=e.archetype===`willow`?2:e.palette,d[h*3+1]=.068+s()*.036,d[h*3+2]=s()*6.283,c[h]=y[e.id],h++}f.push([t,h])}a.setAttribute(`aOrigin`,new i.InstancedBufferAttribute(o,3)),a.setAttribute(`aVel`,new i.InstancedBufferAttribute(l,3)),a.setAttribute(`aTiming`,new i.InstancedBufferAttribute(u,4)),a.setAttribute(`aStyle`,new i.InstancedBufferAttribute(d,3)),a.setAttribute(`aShellRank`,new i.InstancedBufferAttribute(c,1)),a.instanceCount=r;let _=K(`willow-droop-filaments`,new i.Mesh(a,e),{maxInstances:r,scalableByDensity:!0,ownMaterial:!1,minT:p,maxT:m+.02,birthSteps:f});_.renderOrder=10}}{let e=q({shared:!0,vertexShader:`
        attribute float aShellRank;
        attribute vec3 aOrigin;
        attribute vec3 aVel;
        attribute vec3 aTiming;
        attribute vec3 aStyle;
        varying vec2 vUv;
        varying float vFade;
        varying vec3 vPalCol;
        void main() {
          vUv = uv;
          float age = uTime - aTiming.x;
          float dur = aTiming.y;
          if (aShellRank >= uFireworkCount || age < 0.0 || age > dur) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          float life = age / dur;
          float twinkle = 0.78 + 0.22 * sin(uTime * 28.0 + aStyle.z * 4.0);
          vFade = sm(0.0, 0.03, life) * (1.0 - sm(0.55, 1.0, life)) * twinkle * uMasterFade;
          if (vFade < 0.004) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          vPalCol = getPaletteColor(aStyle.x) * 1.15;

          vec3 orig = vec3(aOrigin.x * uLaunchSpread, uGroundY + aOrigin.y, aOrigin.z * uLaunchSpread);
          vec3 vel = aVel * uBurstSize;
          float trailDt = min(age, 0.34);
          float sampleAge = max(0.0, age - (1.0 - position.x) * trailDt);
          vec3 p, tang;
          evalStarPosAndVel(orig, vel, aTiming.z, 2.2, sampleAge, p, tang);

          float tLen = length(tang);
          vec3 wTang = tLen > 0.0005 ? normalize(mat3(modelMatrix) * (tang / tLen)) : normalize(mat3(modelMatrix) * vel);
          vec3 wpCenter = (modelMatrix * vec4(p, 1.0)).xyz;
          vec3 viewDir = normalize(cameraPosition - wpCenter);
          vec3 side = cross(wTang, viewDir);
          float sLen = length(side);
          side = sLen > 0.001 ? side / sLen : vec3(1.0, 0.0, 0.0);
          float width = aStyle.y * uBurstSize * mix(0.24, 1.18, pow(position.x, 1.1)) * (1.0 - life * 0.42);
          vec3 wp = wpCenter + side * (position.y * width);
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying float vFade;
        varying vec3 vPalCol;
        void main() {
          float across = abs(vUv.y * 2.0 - 1.0);
          float inv = max(0.0, 1.0 - across * across);
          float inv2 = inv * inv;
          float inv4 = inv2 * inv2;
          float core = inv4 * inv4;
          float head = sm(0.72, 1.0, vUv.x);
          float a = core * vUv.x * sqrt(vUv.x) * vFade;
          vec3 col = mix(vPalCol, vec3(1.0, 0.99, 0.96), clamp(head * 0.48 + core * 0.22, 0.0, 0.54));
          float emitMul = mix(1.48, 0.74, uEmissionPass);
          gl_FragColor = vec4(col * a * emitMul, clamp(a, 0.0, 1.0));
        }
      `});for(let t of _){let n=g.slice(t.start,t.end).sort((e,t)=>e.launchTime+e.flightDur-(t.launchTime+t.flightDur)),r=0;for(let e of n)r+=e.pistil;let a=T(i,2),o=new Float32Array(r*3),c=new Float32Array(r),l=new Float32Array(r*3),u=new Float32Array(r*3),d=new Float32Array(r*3),f=[],p=1/0,m=0,h=0;for(let e of n){let t=e.launchTime+e.flightDur;p=Math.min(p,t);for(let n=0;n<e.pistil;n++){let r=A(n,e.pistil,s,.18),i=2.85,a=e.radius*(.14+s()**.78*.44)*i,f=Math.max(.55,4.96-t),p=Math.min(f,e.burstDur*(.78+s()*.18));m=Math.max(m,t+.012+p),o.set(e.burstPos,h*3),l[h*3+0]=r[0]*a,l[h*3+1]=r[1]*a,l[h*3+2]=r[2]*a,u[h*3+0]=t+.012,u[h*3+1]=p,u[h*3+2]=i,d[h*3+0]=s()<.55?e.palette:e.pistilPalette,d[h*3+1]=.115+s()*.052,d[h*3+2]=s()*6.283,c[h]=y[e.id],h++}f.push([t,h])}a.setAttribute(`aOrigin`,new i.InstancedBufferAttribute(o,3)),a.setAttribute(`aVel`,new i.InstancedBufferAttribute(l,3)),a.setAttribute(`aTiming`,new i.InstancedBufferAttribute(u,3)),a.setAttribute(`aStyle`,new i.InstancedBufferAttribute(d,3)),a.setAttribute(`aShellRank`,new i.InstancedBufferAttribute(c,1)),a.instanceCount=r;let _=K(`pistil-inner-crown`,new i.Mesh(a,e),{maxInstances:r,scalableByDensity:!0,ownMaterial:!1,minT:p,maxT:m+.02,birthSteps:f});_.renderOrder=11}}{let e=q({shared:!0,vertexShader:`
        attribute float aShellRank;
        attribute vec3 aOrigin;
        attribute vec3 aVel;
        attribute vec4 aMeta;
        attribute vec3 aStyle;
        varying vec2 vUv;
        varying float vFade;
        varying vec3 vPalCol;
        void main() {
          vUv = uv;
          float age = uTime - aMeta.x;
          float dur = aMeta.y;
          if (aShellRank >= uFireworkCount || age < 0.0 || age > dur) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          float life = age / dur;
          float rawTw = 0.5 + 0.5 * sin(uTime * aStyle.y + aStyle.z * 6.0);
          float twinkle = 0.30 + 0.70 * rawTw * rawTw;
          float baseFade = sm(0.0, 0.06, life) * (1.0 - sm(0.58, 1.0, life)) * twinkle * uMasterFade;
          if (baseFade < 0.006) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }

          vec3 orig = vec3(aOrigin.x * uLaunchSpread, uGroundY + aOrigin.y, aOrigin.z * uLaunchSpread);
          vec3 p = evalStarPosOnly(orig, aVel * uBurstSize, aMeta.z, 2.5, age);
          p.x += sin(aStyle.z + age * 4.5) * 0.11 * age;
          p.z += cos(aStyle.z * 1.3 + age * 3.9) * 0.11 * age;

          vec3 wpCenter = (modelMatrix * vec4(p, 1.0)).xyz;
          float gMask = mix(1.0, sm(uGroundY + 0.35, uGroundY + 1.65, wpCenter.y), uUseGround);
          vFade = baseFade * gMask;
          vPalCol = getPaletteColor(aStyle.x) * 1.15;

          vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
          vec3 camUp    = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
          float sz = aMeta.w * uBurstSize * (0.65 + 0.55 * twinkle) * (1.0 - sm(0.70, 1.0, life) * 0.48);
          vec3 wp = wpCenter + (camRight * position.x + camUp * position.y) * sz;
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying float vFade;
        varying vec3 vPalCol;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r2 = dot(p, p);
          if (r2 > 1.0) discard;
          // Fast zero-transcendental algebraic crystal pinpoint matching exp(-10.5*r2) + 0.42*exp(-3.2*r2)!
          float inv = 1.0 - r2;
          float inv2 = inv * inv;
          float inv4 = inv2 * inv2;
          float pinpoint = inv4 * inv4 * inv2;
          float softHalo = inv2 * inv * 0.42;
          float speck = pinpoint + softHalo;
          vec3 col = mix(vPalCol, vec3(1.0, 0.99, 0.99), clamp(pinpoint * 0.48, 0.0, 0.52));
          float a = clamp(speck * vFade, 0.0, 1.0);
          float emitMul = mix(1.65, 0.86, uEmissionPass);
          gl_FragColor = vec4(col * a * emitMul, a);
        }
      `});for(let t of _){let n=g.slice(t.start,t.end).sort((e,t)=>e.launchTime+e.flightDur-(t.launchTime+t.flightDur)),r=0;for(let e of n)r+=e.glitter;let a=O(i),o=new Float32Array(r*3),c=new Float32Array(r),l=new Float32Array(r*3),u=new Float32Array(r*4),d=new Float32Array(r*3),f=[],p=1/0,m=0,h=0;for(let e of n){let t=e.launchTime+e.flightDur,n=e.id===16||e.id===17||e.id===24||e.id===28||e.id===34;p=Math.min(p,t);for(let r=0;r<e.glitter;r++){let i=A(r%e.rays,e.rays,s,n?.068:.11),a=2.35+s()*.9,f=.16+s()**.62*.96,p=e.radius*a*f,g=.015+s()*.22,_=Math.max(.45,4.98-(t+g)),v=Math.min(_,e.burstDur*(.68+s()*.36));m=Math.max(m,t+g+v),o.set(e.burstPos,h*3),l[h*3+0]=i[0]*p,l[h*3+1]=i[1]*p,l[h*3+2]=i[2]*p,u[h*4+0]=t+g,u[h*4+1]=v,u[h*4+2]=a,u[h*4+3]=n?.048+s()*.105:.055+s()*.095,d[h*3+0]=s()<.88?e.palette:e.pistilPalette,d[h*3+1]=18+s()*30,d[h*3+2]=s()*6.283,c[h]=y[e.id],h++}f.push([t,h])}a.setAttribute(`aOrigin`,new i.InstancedBufferAttribute(o,3)),a.setAttribute(`aVel`,new i.InstancedBufferAttribute(l,3)),a.setAttribute(`aMeta`,new i.InstancedBufferAttribute(u,4)),a.setAttribute(`aStyle`,new i.InstancedBufferAttribute(d,3)),a.setAttribute(`aShellRank`,new i.InstancedBufferAttribute(c,1)),a.instanceCount=r;let _=K(`trail-glitter-stardust`,new i.Mesh(a,e),{maxInstances:r,scalableByDensity:!0,ownMaterial:!1,minT:p,maxT:m+.02,birthSteps:f});_.renderOrder=11}}{let e=q({shared:!0,vertexShader:`
        attribute float aShellRank;
        attribute vec3 aOrigin;
        attribute vec3 aMainVel;
        attribute vec3 aPopVel;
        attribute vec4 aMeta;
        varying vec2 vUv;
        varying float vFlash;
        varying float vLife;
        varying vec3 vPalCol;
        void main() {
          vUv = uv;
          float popTime = aMeta.x + aMeta.y;
          float age = uTime - popTime;
          float dur = aMeta.z;
          if (aShellRank >= uFireworkCount || age < 0.0 || age > dur) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          vLife = age / dur;
          vFlash = pow(1.0 - vLife, 1.35) * uMasterFade;
          vPalCol = getPaletteColor(aMeta.w);
          vec3 orig = vec3(aOrigin.x * uLaunchSpread, uGroundY + aOrigin.y, aOrigin.z * uLaunchSpread);
          vec3 popOrigin = evalStarPosOnly(orig, aMainVel * uBurstSize, 2.0, 3.6, aMeta.y);
          vec3 pNow, velNow;
          evalStarPosAndVel(popOrigin, aPopVel * uBurstSize, 3.2, 4.5, age, pNow, velNow);
          float dLen = length(velNow) * 0.04;
          vec3 fwd = dLen > 0.0005 ? normalize(mat3(modelMatrix) * velNow) : vec3(0.0, 1.0, 0.0);
          vec3 wpCenter = (modelMatrix * vec4(pNow, 1.0)).xyz;
          vec3 viewDir = normalize(cameraPosition - wpCenter);
          vec3 side = cross(fwd, viewDir);
          float sLen = length(side);
          side = sLen > 0.001 ? side / sLen : vec3(1.0, 0.0, 0.0);

          float w = 0.072 * uBurstSize * (1.0 - vLife * 0.55);
          float l = max(w * 2.2, dLen * 2.2);
          vec3 wp = wpCenter + side * (position.x * w) + fwd * (position.y * l * 0.5);
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying float vFlash;
        varying float vLife;
        varying vec3 vPalCol;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r2 = p.x * p.x * 1.96 + p.y * p.y;
          if (r2 > 1.0) discard;
          float inv = 1.0 - r2;
          float inv2 = inv * inv;
          float core = inv2 * inv2 * inv;
          vec3 col = mix(vPalCol, vec3(1.0, 0.99, 0.92), clamp(core * 0.62 * (1.0 - vLife * 0.4), 0.0, 0.56));
          float a = core * vFlash;
          float emitMul = mix(1.55, 0.85, uEmissionPass);
          gl_FragColor = vec4(col * a * emitMul, clamp(a, 0.0, 1.0));
        }
      `});for(let t of _){let n=g.slice(t.start,t.end).sort((e,t)=>e.launchTime+e.flightDur-(t.launchTime+t.flightDur)),r=0;for(let e of n)r+=e.crackle;let a=O(i),o=new Float32Array(r*3),c=new Float32Array(r),l=new Float32Array(r*3),u=new Float32Array(r*3),d=new Float32Array(r*4),f=[],p=1/0,m=0,h=0;for(let e=0;e<n.length;e++){let t=n[e],r=t.launchTime+t.flightDur,i=Math.max(4,Math.floor(t.crackle/4));p=Math.min(p,r+.5);for(let e=0;e<t.crackle;e++){let n=e%i,a=A(n*3+t.id,i*3+12,s,.14),f=t.radius*2*(.86+n%3*.08),p=A(e,t.crackle,s,.45),g=2.8+s()*3.4,_=.52+n/i*.4,v=Math.max(.22,4.98-(r+_)),b=Math.min(v,.34+s()*.24);m=Math.max(m,r+_+b),o.set(t.burstPos,h*3),l[h*3+0]=a[0]*f,l[h*3+1]=a[1]*f,l[h*3+2]=a[2]*f,u[h*3+0]=p[0]*g,u[h*3+1]=p[1]*g,u[h*3+2]=p[2]*g,d[h*4+0]=r,d[h*4+1]=_,d[h*4+2]=b,d[h*4+3]=s()<.55?2:t.palette,c[h]=y[t.id],h++}f.push([r+.5,h])}a.setAttribute(`aOrigin`,new i.InstancedBufferAttribute(o,3)),a.setAttribute(`aMainVel`,new i.InstancedBufferAttribute(l,3)),a.setAttribute(`aPopVel`,new i.InstancedBufferAttribute(u,3)),a.setAttribute(`aMeta`,new i.InstancedBufferAttribute(d,4)),a.setAttribute(`aShellRank`,new i.InstancedBufferAttribute(c,1)),a.instanceCount=r;let _=K(`crackle-tip-subbursts`,new i.Mesh(a,e),{maxInstances:r,scalableByDensity:!0,ownMaterial:!1,minT:p,maxT:m+.02,birthSteps:f});_.renderOrder=12}}{let e=0;for(let t of X)e+=t.embers;let t=O(i),n=new Float32Array(e*3),r=new Float32Array(e),a=new Float32Array(e*3),o=new Float32Array(e*4),c=new Float32Array(e*3),l=[],u=0;for(let e of X){let t=e.launchTime+e.flightDur;for(let i=0;i<e.embers;i++){let l=A(i,e.embers,s,.35),d=1.65+s()*.45,f=e.radius*d*(.72+s()*.56),p=.14+s()*.22,m=Math.max(.5,4.98-(t+p)),h=s()<.11;n.set(e.burstPos,u*3),a[u*3+0]=l[0]*f,a[u*3+1]=l[1]*f,a[u*3+2]=l[2]*f,o[u*4+0]=t+p,o[u*4+1]=Math.min(m,(e.burstDur+.45)*(.76+s()*.28)),o[u*4+2]=h?.095+s()*.045:.11+s()*.09,o[u*4+3]=+!h,c[u*3+0]=h||s()<.45?2:e.palette,c[u*3+1]=(s()-.5)*3.4,c[u*3+2]=s()*6.283,r[u]=y[e.id],u++}l.push([t+.12,u])}t.setAttribute(`aOrigin`,new i.InstancedBufferAttribute(n,3)),t.setAttribute(`aVel`,new i.InstancedBufferAttribute(a,3)),t.setAttribute(`aMeta`,new i.InstancedBufferAttribute(o,4)),t.setAttribute(`aStyle`,new i.InstancedBufferAttribute(c,3)),t.setAttribute(`aShellRank`,new i.InstancedBufferAttribute(r,1)),t.instanceCount=e;let d=q({vertexShader:`
        attribute float aShellRank;
        attribute vec3 aOrigin;
        attribute vec3 aVel;
        attribute vec4 aMeta;
        attribute vec3 aStyle;
        varying vec2 vUv;
        varying float vFade;
        varying float vGlyph;
        varying vec3 vTint;
        void main() {
          vUv = uv;
          float age = uTime - aMeta.x;
          float dur = aMeta.y;
          vGlyph = aMeta.w;
          if (aShellRank >= uFireworkCount || age < 0.0 || age > dur) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          float life = age / dur;
          float twinkle = 0.52 + 0.48 * sin(uTime * 12.0 + aStyle.z * 3.0);
          vFade = sm(0.0, 0.12, life) * (1.0 - sm(0.62, 1.0, life)) * twinkle * uMasterFade;
          vTint = vGlyph < 0.5 ? vec3(1.0, 0.58, 0.18) : getPaletteColor(aStyle.x);

          vec3 orig = vec3(aOrigin.x * uLaunchSpread, uGroundY + aOrigin.y, aOrigin.z * uLaunchSpread);
          vec3 p = evalStarPosOnly(orig, aVel * uBurstSize, 1.9, 2.1, age);
          p.x += sin(aStyle.z + age * 2.4) * 0.32 * age;
          p.z += cos(aStyle.z + age * 2.1) * 0.32 * age;

          vec3 wpCenter = (modelMatrix * vec4(p, 1.0)).xyz;
          vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
          vec3 camUp    = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
          float ang = aStyle.z + aStyle.y * age;
          float c = cos(ang), s = sin(ang);
          vec2 rot = vec2(position.x * c - position.y * s, position.x * s + position.y * c);
          float sz = aMeta.z * uBurstSize * (1.0 - sm(0.70, 1.0, life) * 0.52);
          vec3 wp = wpCenter + (camRight * rot.x + camUp * rot.y) * sz;
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying float vFade;
        varying float vGlyph;
        varying vec3 vTint;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r2 = dot(p, p);
          if (r2 > 1.0) discard;
          float shape = 0.0;
          if (vGlyph < 0.5) {
            float outerD = sqrt(r2);
            float innerD = length(p - vec2(0.26, 0.10));
            shape = (1.0 - sm(0.32, 0.72, outerD)) * sm(0.24, 0.52, innerD) * 0.95 + exp(-r2 * 4.5) * 0.35;
          } else {
            vec2 ap = abs(p);
            shape = clamp(exp(-ap.x * 14.0 - ap.y * 2.8) + exp(-ap.y * 14.0 - ap.x * 2.8) + exp(-r2 * 18.0), 0.0, 1.2);
          }
          if (shape < 0.02) discard;
          vec3 col = mix(vTint, vec3(1.0, 0.97, 0.88), clamp(shape * 0.55, 0.0, 0.88));
          float a = shape * vFade;
          float emitMul = mix(1.35, 0.70, uEmissionPass);
          gl_FragColor = vec4(col * a * emitMul, clamp(a, 0.0, 1.0));
        }
      `}),f=K(`stylized-crescent-embers`,new i.Mesh(t,d),{maxInstances:e,scalableByDensity:!0,minT:Z+.12,maxT:5,birthSteps:l});f.renderOrder=11}{let e=0;for(let t of X)e+=t.clouds;let t=D(i),n=new Float32Array(e*3),r=new Float32Array(e),a=new Float32Array(e*3),o=new Float32Array(e*4),c=new Float32Array(e),l=[],u=0;for(let e of X){let t=e.launchTime+e.flightDur;for(let i=0;i<e.clouds;i++){let l=A(i,e.clouds,s,.45),d=e.radius*(.28+s()*.65),f=Math.max(.75,4.98-t);n.set(e.burstPos,u*3),a[u*3+0]=l[0]*d,a[u*3+1]=l[1]*d*.68,a[u*3+2]=l[2]*d-2.6,o[u*4+0]=t+.05,o[u*4+1]=Math.min(f,e.burstDur+.55),o[u*4+2]=e.radius*(.38+s()*.32),o[u*4+3]=s()*6.283,c[u]=e.palette,r[u]=y[e.id],u++}l.push([t+.04,u])}t.setAttribute(`aOrigin`,new i.InstancedBufferAttribute(n,3)),t.setAttribute(`aOffset`,new i.InstancedBufferAttribute(a,3)),t.setAttribute(`aMeta`,new i.InstancedBufferAttribute(o,4)),t.setAttribute(`aPal`,new i.InstancedBufferAttribute(c,1)),t.setAttribute(`aShellRank`,new i.InstancedBufferAttribute(r,1)),t.instanceCount=e;let d=q({needsNoise:!0,blending:i.NormalBlending,vertexShader:`
        attribute float aShellRank;
        attribute vec3 aOrigin;
        attribute vec3 aOffset;
        attribute vec4 aMeta;
        attribute float aPal;
        varying vec2 vUv;
        varying float vLife;
        varying float vEnv;
        varying float vFlashLight;
        varying float vSeed;
        varying vec2 vLitDir;
        varying vec3 vLitCloud;
        void main() {
          vUv = uv;
          float age = uTime - aMeta.x;
          float dur = aMeta.y;
          vSeed = aMeta.w;
          if (aShellRank >= uFireworkCount || age < 0.0 || age > dur || uEmissionPass > 0.5) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          vLife = age / dur;
          vEnv = sm(0.0, 0.16, vLife) * (1.0 - sm(0.45, 1.0, vLife)) * 0.22 * uMasterFade;
          vFlashLight = pow(1.0 - vLife, 1.25);
          vec3 pal = getPaletteColor(aPal);
          vLitCloud = mix(vec3(0.28, 0.40, 0.60), pal * 0.72 + vec3(0.24), 0.58);

          vec3 orig = vec3(aOrigin.x * uLaunchSpread, uGroundY + aOrigin.y, aOrigin.z * uLaunchSpread);
          float expand = mix(0.42, 1.15, 1.0 - pow(1.0 - vLife, 2.0));
          vec3 p = orig + aOffset * uBurstSize * expand + vec3(0.0, age * 0.42, 0.0);
          vec3 wpCenter = (modelMatrix * vec4(p, 1.0)).xyz;
          vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
          vec3 camUp    = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
          vec3 toCore = normalize((modelMatrix * vec4(orig, 1.0)).xyz - wpCenter + vec3(0.0001));
          vLitDir = normalize(vec2(dot(toCore, camRight), dot(toCore, camUp)) + vec2(0.001));

          float ang = aMeta.w + age * 0.10;
          float c = cos(ang), s = sin(ang);
          vec2 rot = vec2(position.x * c - position.y * s, position.x * s + position.y * c);
          float sz = aMeta.z * uBurstSize * mix(0.68, 1.32, sm(0.0, 1.0, vLife));
          vec3 wp = wpCenter + (camRight * rot.x + camUp * rot.y) * sz;
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying float vLife;
        varying float vEnv;
        varying float vFlashLight;
        varying float vSeed;
        varying vec2 vLitDir;
        varying vec3 vLitCloud;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r2 = dot(p, p);
          if (r2 > 1.0) discard;
          // Single-tap dual-channel cloud noise (cuts 67% of cloud texture bandwidth!)
          vec2 nrg = texture2D(uNoiseTex, (vUv * 2.8 + vec2(vSeed, vLife * 0.22)) * (1.0 / 32.0)).rg;
          float n = nrg.r * 0.64 + nrg.g * 0.36;
          float radial = (1.0 - r2);
          radial *= radial;
          float cloudShape = radial * sm(0.18, 0.82, n * 0.72 + radial * 0.65);
          float litSide = sm(-0.45, 0.75, dot(p * inversesqrt(max(r2, 0.0001)), vLitDir));
          vec3 col = mix(vec3(0.09, 0.14, 0.26), vLitCloud, clamp(litSide * (0.38 + 0.62 * vFlashLight), 0.0, 1.0));
          gl_FragColor = vec4(col, cloudShape * vEnv);
        }
      `}),f=K(`burst-illuminated-clouds`,new i.Mesh(t,d),{maxInstances:e,scalableByDensity:!0,nonEmissive:!0,minT:Z+.04,maxT:5,birthSteps:l});f.renderOrder=2}{let e=D(i),t=new Float32Array(J*3),n=new Float32Array(J),r=new Float32Array(J*4);for(let e=0;e<J;e++){let i=X[e];n[e]=y[i.id],t.set(i.burstPos,e*3),r[e*4+0]=i.launchTime+i.flightDur,r[e*4+1]=i.burstDur,r[e*4+2]=i.radius,r[e*4+3]=i.palette}e.setAttribute(`aBurstPos`,new i.InstancedBufferAttribute(t,3)),e.setAttribute(`aMeta`,new i.InstancedBufferAttribute(r,4)),e.setAttribute(`aShellRank`,new i.InstancedBufferAttribute(n,1)),e.instanceCount=J;let a=q({vertexShader:`
        attribute float aShellRank;
        attribute vec3 aBurstPos;
        attribute vec4 aMeta;
        varying vec2 vUv;
        varying float vEnv;
        varying float vIsGold;
        varying vec3 vHazeCol;
        void main() {
          vUv = uv;
          float age = uTime - aMeta.x;
          float dur = aMeta.y;
          if (aShellRank >= uFireworkCount || age < 0.0 || age > dur || uEmissionPass > 0.5) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          float life = age / dur;
          vEnv = sm(0.0, 0.04, life) * pow(1.0 - life, 1.28) * uMasterFade;
          vIsGold = step(1.5, aMeta.w) * step(aMeta.w, 2.5);
          vec3 pal = getPaletteColor(aMeta.w);
          vHazeCol = mix(pal, vec3(1.0, 0.78, 0.36), vIsGold * 0.35);

          vec3 bp = vec3(aBurstPos.x * uLaunchSpread, uGroundY + aBurstPos.y, aBurstPos.z * uLaunchSpread);
          vec3 wpCenter = (modelMatrix * vec4(bp, 1.0)).xyz;
          vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
          vec3 camUp    = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
          // Tightened bounding radius trimming invisible outer <1% tail (-48% fillrate, identical visible halo!)
          float sz = aMeta.z * uBurstSize * mix(0.72, 1.24, 1.0 - (1.0 - life) * (1.0 - life));
          vec3 wp = wpCenter + (camRight * position.x + camUp * position.y) * sz;
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying float vEnv;
        varying float vIsGold;
        varying vec3 vHazeCol;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r2 = dot(p, p);
          if (r2 > 1.0) discard;
          float inv = 1.0 - r2;
          float inv2 = inv * inv;
          float innerGlow = inv2 * inv2 * (0.44 + 0.14 * vIsGold);
          float outerMist = inv2 * inv * (0.32 + 0.14 * vIsGold);
          float a = (innerGlow + outerMist) * vEnv;
          vec3 col = mix(vHazeCol, vec3(1.0, 0.99, 0.98), clamp(innerGlow * 0.30, 0.0, 0.24));
          gl_FragColor = vec4(col * a, clamp(a, 0.0, 1.0));
        }
      `}),o=K(`sky-ambient-halo`,new i.Mesh(e,a),{maxInstances:J,nonEmissive:!0,minT:Z,maxT:5,birthSteps:Q});o.renderOrder=3}{let e=re(i),t=new Float32Array(J*3),n=new Float32Array(J),r=new Float32Array(J*4);for(let e=0;e<J;e++){let i=X[e];n[e]=y[i.id],t.set(i.burstPos,e*3),r[e*4+0]=i.launchTime+i.flightDur,r[e*4+1]=i.burstDur,r[e*4+2]=i.radius,r[e*4+3]=i.palette}e.setAttribute(`aBurstPos`,new i.InstancedBufferAttribute(t,3)),e.setAttribute(`aMeta`,new i.InstancedBufferAttribute(r,4)),e.setAttribute(`aShellRank`,new i.InstancedBufferAttribute(n,1)),e.instanceCount=J;let a=q({vertexShader:`
        attribute float aShellRank;
        attribute vec3 aBurstPos;
        attribute vec4 aMeta;
        varying vec2 vUv;
        varying float vEnv;
        varying vec3 vPalCol;
        void main() {
          vUv = uv;
          float age = uTime - aMeta.x;
          float dur = aMeta.y;
          if (aShellRank >= uFireworkCount || age < 0.0 || age > dur || uEmissionPass > 0.5) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          float life = age / dur;
          vEnv = sm(0.0, 0.05, life) * pow(1.0 - life, 1.4) * 0.22 * uMasterFade;
          vPalCol = getPaletteColor(aMeta.w);
          // Tightened bounding radius trimming invisible outer edge (-62% floor overdraw, identical glow pool!)
          float rad = aMeta.z * 1.48 * uBurstSize;
          vec3 center = vec3(aBurstPos.x * uLaunchSpread, uGroundY + 0.02, aBurstPos.z * uLaunchSpread);
          vec3 wp = center + position * rad;
          gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(wp, 1.0);
        }
      `,fragmentShader:`
        varying vec2 vUv;
        varying float vEnv;
        varying vec3 vPalCol;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r2 = dot(p, p);
          if (r2 > 1.0) discard;
          float inv = 1.0 - r2;
          float pool = inv * inv * inv;
          float a = pool * vEnv;
          gl_FragColor = vec4(vPalCol * a, clamp(a, 0.0, 1.0));
        }
      `}),o=K(`ground-sky-bounce`,new i.Mesh(e,a),{maxInstances:J,nonEmissive:!0,groundOnly:!0,minT:Z,maxT:5,birthSteps:Q});o.renderOrder=1}let ie=1;function ae(){let e=m(Math.round(Number(o.fireworkCount)||36),4,J);U.uFireworkCount.value=e,l.userData.burstShakeTimes=x(e),l.scale.setScalar(m(Number(o.scale)||1,.25,3)),U.uBurstSize.value=m(Number(o.burstSize)||1,.4,2.4),U.uGravityDroop.value=m(Number(o.gravityDroop)||1,.2,2.4),U.uLaunchSpread.value=m(Number(o.launchSpread)||1,.35,2.2);let t=o.groundY!==!1;U.uUseGround.value=+!!t,U.uGroundY.value=t&&Number.isFinite(Number(o.groundY))?Number(o.groundY):0,j(i,o,H),ie=m((Number(o.particleDensity)||1)*h(o.quality),.2,1)}function oe(e){let t=U.uUseGround.value>.5;for(let n=0;n<M.length;n++){let r=M[n];if(!b.get(r.layerId)||r.groundOnly&&!t||e<r.minT||e>r.maxT){r.mesh.visible=!1;continue}let i=r.scalableByDensity?Math.max(1,Math.round(r.maxInstances*ie)):r.maxInstances,a=i;if(r.birthSteps){let t=0,n=r.birthSteps;for(let r=0;r<n.length&&e>=n[r][0];r++)t=n[r][1];a=Math.min(i,t)}a<=0?r.mesh.visible=!1:(r.mesh.visible=!0,r.geometry.instanceCount=a)}}function se(e=L){return R>=0&&!z?`stopping`:e<d.openingEnd?`opening-launch`:e<d.firstWaveEnd?`first-wave`:e<d.climaxEnd?`hero-climax`:e<d.finaleEnd?`grand-finale`:e<d.duration?`stardust-outro`:`finished`}function $(e){L=m(Number(e)||0,0,d.duration),U.uTime.value=L;let t=R>=0?m(1-R/.45,0,1):1;U.uMasterFade.value=t;let n=L>=d.duration-1e-4||R>=.45;z=n,l.visible=!n,n||oe(L),n&&!B&&(B=!0,typeof o.onComplete==`function`&&o.onComplete())}let ce={group:l,isVisible:()=>!V&&l.visible,getGlowIntensity:()=>m(Number(o.glowIntensity)||0,0,2.2),setEmissionPass:e=>{U.uEmissionPass.value=e},getWorldBoundingSphere:function(){l.updateWorldMatrix(!0,!1);let e=Math.max(1,U.uLaunchSpread.value),t=Math.max(1,U.uBurstSize.value),n=U.uGroundY.value;W.center.set(0,n+14.5,-2*e).applyMatrix4(l.matrixWorld),G.setFromMatrixScale(l.matrixWorld);let r=Math.max(G.x,G.y,G.z);return W.radius=(34*e+14*t)*r,W}};l.userData.__fwbHook=ce,ae(),$(0);function le(e,t,n){if(V)return null;let r=te.get(e);return r||(r={composer:ne(i,e),owners:new Set,renderer:e},te.set(e,r)),r.owners.add(ce),F.add(r),I=r,r.composer.render(e,t,n,l,m(Number(o.glowIntensity)||0,0,2.2),U.uEmissionPass,l.visible)}return{group:l,layers:v,layerManifest:f,lifecycle:d,duration:d.duration,settings:o,get elapsed(){return L},get finished(){return z},get phase(){return se()},update:function(e){if(V||z)return;let t=Math.max(0,e)*m(Number(o.speed)||1,.05,4);R>=0&&(R+=t),$(L+t)},setTime:function(e){V||(R=-1,B=!1,$(e))},reset:function(){V||(R=-1,B=!1,$(0))},stop:function(){V||z||(R<0&&(R=0),$(L))},setOptions:function(e={}){V||(Object.assign(o,e),ae(),$(L))},setLayerVisibility:function(e,t){v.has(e)&&(b.set(e,!!t),oe(L))},prewarm:function(e,t,n){if(V||!e||!t)return!1;let r=L,a=R,o=l.visible,s=B,c=M.map(e=>e.mesh.visible),u=M.map(e=>e.geometry.instanceCount),d=null,f=null;try{R=-1,l.visible=!0,U.uTime.value=2.55,U.uMasterFade.value=1;for(let e=0;e<M.length;e++)M[e].mesh.visible=!0,M[e].geometry.instanceCount=Math.min(4,M[e].maxInstances);let r=n||(d=new i.Scene,f=l.parent,d.add(l),d);return typeof e.compile==`function`&&e.compile(r,t),le(e,r,t),!0}finally{d&&f?f.add(l):d&&d.remove(l);for(let e=0;e<M.length;e++)M[e].mesh.visible=c[e],M[e].geometry.instanceCount=u[e];R=a,B=s,$(r),l.visible=o}},render:le,getStats:function(){let e=0,t=0;for(let n=0;n<M.length;n++){let r=M[n].mesh;if(r.visible&&l.visible){e++;let n=r.geometry,i=n.index?n.index.count/3:n.attributes.position?n.attributes.position.count/3:0,a=n.isInstancedBufferGeometry?n.instanceCount||0:1;t+=Math.round(i*a)}}let n=I?I.composer.getLastStats():{baseCalls:0,baseTriangles:0,totalCalls:0,totalTriangles:0};return{layerTypes:f.length,meshes:e,triangles:t,baseCalls:n.baseCalls,baseTriangles:n.baseTriangles,totalCalls:n.totalCalls,totalTriangles:n.totalTriangles,elapsed:L,phase:se(),finished:z}},dispose:function(){if(!V){V=!0,z=!0,l.visible=!1,l.parent&&l.parent.remove(l),delete l.userData.__fwbHook;for(let e of F)e.owners.delete(ce),e.owners.size===0&&(e.composer.dispose(),te.delete(e.renderer));F.clear(),I=null;for(let e of N)e.dispose();N.length=0,P.length=0,M.length=0,v.clear(),b.clear(),C<=0||--C===0&&S&&(S.noiseTex.dispose(),S=null)}}}}let N=Object.freeze({duration:d.duration,start:d.openingEnd,end:Number((d.duration-d.finaleEnd).toFixed(2)),seed:u.seed,color:u.colorA,minFireworkCount:4,maxFireworkCount:g.length,defaultFireworkCount:g.length,burstShakeTimes:Object.freeze(x(g.length))}),P=Object.freeze([{key:`fireworkCount`,label:`煙火數量`,min:4,max:g.length,step:1,default:g.length,unit:`count`,help:`調整 5 秒演出期間從地面發射的煙火總數，會平均分配到各波段。`,meaning:`Total number of firework shells launched across the 5-second show (4–36).`},{key:`burstSize`,label:`綻放半徑`,min:.6,max:1.8,step:.05,default:1,unit:`×`,help:`調整每發煙花在空中綻放的範圍大小。`,meaning:`Firework burst radius multiplier.`},{key:`glowIntensity`,label:`發光光暈`,min:0,max:2.2,step:.05,default:1,unit:`×`,help:`調整煙花綻放時的外擴柔光強度；0 為關閉光暈。`,meaning:`Selective outer glow intensity; 0 turns bloom off.`},{key:`density`,label:`星塵粒子密度`,min:.35,max:1,step:.05,default:1,unit:`%`,help:`調整閃爍星塵與煙雲密度，同時保留完整煙花數量與主光束。`,meaning:`Decorative glitter stardust and cloud density multiplier.`},{key:`gravityDroop`,label:`垂柳下墜度`,min:.4,max:1.8,step:.05,default:1,unit:`×`,help:`調整煙花光束與金絲垂柳受重力下垂的弧度。`,meaning:`Gravity droop intensity for chrysanthemum trails and weeping willow cascades.`},{key:`launchSpread`,label:`升空散布範圍`,min:.5,max:1.8,step:.05,default:1,unit:`×`,help:`拉開或集中地面發射點與高空綻放的橫向寬度。`,meaning:`Horizontal spread of mortar launch tubes and aerial burst positions.`},{key:`hueShift`,label:`色相偏移`,min:-180,max:180,step:5,default:0,unit:`°`,help:`整體旋轉四組煙花配色的色相，快速切換節慶色調。`,meaning:`Global hue rotation in degrees across all firework palettes.`}]);function F(e,t){return typeof e==`string`&&/^#[0-9a-f]{6}$/i.test(e.trim())?e.trim():t}function I(e={}){let t=F(e.color??e.colorA,u.colorA),n=F(e.colorB,u.colorB),r=F(e.colorC,u.colorC),i=F(e.colorD,u.colorD),a=Math.round(l(e.fireworkCount??e.quantity,4,g.length,g.length)),o=l(e.density??e.particleDensity,.35,1,1);return{color:t,colorB:n,colorC:r,colorD:i,fireworkCount:a,size:l(e.size??e.scale,.25,2,1),burstSize:l(e.burstSize,.6,1.8,1),glowIntensity:l(e.glowIntensity,0,2.2,1),density:o,gravityDroop:l(e.gravityDroop,.4,1.8,1),launchSpread:l(e.launchSpread,.5,1.8,1),hueShift:l(e.hueShift,-180,180,0),speed:l(e.speed,.25,2,1)}}return e.FIREWORKS_BLOOM=N,e.FIREWORKS_BLOOM_CONTROLS=P,e.FIREWORKS_BLOOM_DEFAULTS=u,e.FIREWORKS_BLOOM_LAYERS=f,e.FIREWORKS_BLOOM_TIMING=d,e.createFireworksBloomEffect=function(e,n){let r=e&&typeof e==`object`&&typeof e.id==`string`,i=r?e:{id:`fireworks-bloom`,lifecycle:{start:N.start,end:N.end}},a=r?n??{}:e??{},o={start:N.start,end:N.end,...i.lifecycle},s=(e={})=>({detail:1,...I(e)}),c=s(a),l=M(t,{...a,colorA:c.color,colorB:c.colorB,colorC:c.colorC,colorD:c.colorD,fireworkCount:c.fireworkCount,scale:c.size,burstSize:c.burstSize,glowIntensity:c.glowIntensity,particleDensity:c.density,gravityDroop:c.gravityDroop,launchSpread:c.launchSpread,hueShift:c.hueShift,speed:c.speed}),u=l.group;u.name=i.id;function d(e){Number.isFinite(e)&&l.setTime(t.MathUtils.clamp(e,0,l.duration))}function f(){if(l.finished)return`finished`;let e=l.phase;return e===`stopping`||e===`stardust-outro`?`ending`:e===`opening-launch`?`starting`:`active`}return{group:u,layers:l.layers,layerManifest:l.layerManifest,lifecycle:o,get duration(){return l.duration},get settings(){return c},get elapsed(){return l.elapsed},get finished(){return l.finished},get phase(){return f()},update(e){!Number.isFinite(e)||e<=0||l.update(e)},seek:d,setTime:d,reset(){l.reset()},stop(){l.stop()},setLayerVisibility:l.setLayerVisibility,prewarm:l.prewarm,render:l.render,getStats:l.getStats,setOptions(e={}){c=s({...c,...e});let t={...e,colorA:c.color,colorB:c.colorB,colorC:c.colorC,colorD:c.colorD,fireworkCount:c.fireworkCount,scale:c.size,burstSize:c.burstSize,glowIntensity:c.glowIntensity,particleDensity:c.density,gravityDroop:c.gravityDroop,launchSpread:c.launchSpread,hueShift:c.hueShift,speed:c.speed};delete t.size,delete t.color,delete t.density,delete t.detail,delete t.quantity,l.setOptions(t)},dispose(){l.dispose()}}},e.fireworksBloomShakeTimes=x,e.normalizeFireworksBloomOptions=I,e})({},e);t.FIREWORKS_BLOOM,t.FIREWORKS_BLOOM_CONTROLS,t.FIREWORKS_BLOOM_DEFAULTS,t.FIREWORKS_BLOOM_LAYERS,t.FIREWORKS_BLOOM_TIMING;var n=t.createFireworksBloomEffect;t.fireworksBloomShakeTimes,t.normalizeFireworksBloomOptions;var r={color:`#00e5ff`,colorB:`#ff0055`,colorC:`#ffcc00`,colorD:`#0066ff`,fireworkCount:36,size:1,burstSize:1,glowIntensity:1,density:1,gravityDroop:1,launchSpread:1,hueShift:0,speed:1};function i(e={}){return n({id:`fireworks-bloom`,lifecycle:{start:.55,end:.65}},{...r,...e})}export{i as default,r as defaultOptions};